"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  BarChart3,
  CheckCircle2,
  ExternalLink,
  Pause,
  Play,
  RefreshCw,
  Shield,
  Upload,
} from "lucide-react";
import { advanceIsoHours, formatIstDateTime } from "@/adapters/clock";
import { parseAttendanceCsv, type CsvParseResult } from "@/domain/integration";
import { computeOperationalMetrics } from "@/domain/metrics";
import {
  projectCasesForRole,
  projectSuggestionsForRole,
  projectUrgentHandoffsForRole,
} from "@/domain/permissions";
import type { DeskId } from "@/domain/types";
import { isCaseOverdue } from "@/domain/workflow";
import {
  SYNTHETIC_OPERATIONS_CASES,
  SYNTHETIC_OPERATIONS_FEEDBACKS,
} from "@/fixtures/operations";
import { DESK_BY_ID, SERVICE_DESKS } from "@/fixtures/services";
import { useAppState } from "@/state/store";

export default function StaffWorkspacePage() {
  const {
    state,
    activeStudent,
    roleSwitchEpoch,
    setActiveDeskFilter,
    setSourceMode,
    acceptCase,
    proposeOutcome,
    proposeTransfer,
    reviewSuggestion,
    acknowledgeUrgentHandoff,
    toggleIntegrationPause,
    queueSimulatedEvent,
    retryDeliveries,
    commitCsvObservations,
    toggleOperationsInsightsDataset,
  } = useAppState();

  const [selectedCaseId, setSelectedCaseId] = useState<string | null>(null);
  const [ownerInput, setOwnerInput] = useState<string>("");
  const [dueDateInput, setDueDateInput] = useState<string>("");
  const [outcomeInput, setOutcomeInput] = useState<string>("");
  const [transferDeskInput, setTransferDeskInput] = useState<DeskId>("faculty_mentor");
  const [transferReasonInput, setTransferReasonInput] = useState<string>("");
  const [includeCapsuleRef, setIncludeCapsuleRef] = useState(false);
  const [actionMsg, setActionMsg] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const [officerNote, setOfficerNote] = useState<string>("");
  const [officerRedirectDesk, setOfficerRedirectDesk] = useState<DeskId>("financial_aid");

  const [csvText, setCsvText] = useState<string>(
    `student_ref,week,week_start,scheduled_sessions,attended_sessions\n${activeStudent.referenceCode},1,2026-11-02,10,9\n${activeStudent.referenceCode},2,2026-11-09,10,9\n${activeStudent.referenceCode},3,2026-11-16,10,9\n${activeStudent.referenceCode},4,2026-11-23,10,9\n${activeStudent.referenceCode},5,2026-11-30,10,7`
  );
  const [csvPreview, setCsvPreview] = useState<CsvParseResult | null>(null);
  const [integrationMsg, setIntegrationMsg] = useState<string | null>(null);

  useEffect(() => {
    setSelectedCaseId(null);
    setOwnerInput("");
    setOutcomeInput("");
    setTransferReasonInput("");
    setActionMsg(null);
    setActionError(null);
    setOfficerNote("");
    setCsvPreview(null);
    setIntegrationMsg(null);
  }, [state.activeRole, state.activeDeskFilter, roleSwitchEpoch]);

  const projectedCases = useMemo(
    () =>
      projectCasesForRole({
        context: {
          role: state.activeRole,
          activeStudentId: activeStudent.id,
          assignedDeskId: state.activeDeskFilter,
          nowIso: state.clockIso,
        },
        cases: state.cases,
        grants: state.capsuleGrants,
        capsules: state.capsules,
      }),
    [state.activeRole, state.activeDeskFilter, state.clockIso, state.cases, state.capsuleGrants, state.capsules, activeStudent.id]
  );

  const selectedCase = projectedCases.find((c) => c.id === selectedCaseId) ?? projectedCases[0] ?? null;
  const selectedCaseKey = selectedCase?.id ?? null;
  const selectedCaseDeskId = selectedCase?.deskId ?? null;
  const selectedCaseOwnerId = selectedCase?.ownerId ?? null;

  useEffect(() => {
    if (selectedCaseKey && selectedCaseDeskId) {
      const desk = DESK_BY_ID[selectedCaseDeskId];
      setOwnerInput(selectedCaseOwnerId ?? desk.defaultOwnerId);
      setDueDateInput(advanceIsoHours(state.clockIso, 48).slice(0, 16));
      setOutcomeInput("");
      const otherDesk =
        SERVICE_DESKS.find(
          (d) => d.id !== selectedCaseDeskId && d.id !== "counselling"
        )?.id ?? "faculty_mentor";
      setTransferDeskInput(otherDesk);
    }
  }, [selectedCaseKey, selectedCaseDeskId, selectedCaseOwnerId, state.clockIso]);

  const projectedSuggestions = useMemo(
    () => projectSuggestionsForRole(state.activeRole, state.suggestions),
    [state.activeRole, state.suggestions]
  );

  const projectedHandoffs = useMemo(
    () => projectUrgentHandoffsForRole(state.activeRole, state.urgentHandoffs),
    [state.activeRole, state.urgentHandoffs]
  );

  const metricsReport = useMemo(() => {
    if (state.activeRole !== "services_manager") {
      return null;
    }
    if (state.operationsInsightsDatasetActive) {
      return computeOperationalMetrics({
        cases: SYNTHETIC_OPERATIONS_CASES,
        feedbacks: SYNTHETIC_OPERATIONS_FEEDBACKS,
        nowIso: state.clockIso,
      });
    }
    return computeOperationalMetrics({
      cases: state.cases,
      feedbacks: state.feedbacks,
      nowIso: state.clockIso,
    });
  }, [
    state.activeRole,
    state.operationsInsightsDatasetActive,
    state.cases,
    state.feedbacks,
    state.clockIso,
  ]);

  if (state.activeRole === "student") {
    return (
      <section className="rounded-[14px] border border-[#d5e0dd] bg-white p-6">
        <h1 className="text-2xl font-bold text-[#123b3b]">Student role active</h1>
        <p className="mt-2 text-sm text-[#334b4a]">
          Switch to a staff, instructor, support officer, on-call, services manager, or admin role
          in the Presenter bar to inspect simulated role projections.
        </p>
        <div className="mt-4">
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center rounded-[10px] bg-[#006b5a] px-4 py-2 text-sm font-semibold text-white hover:bg-[#005547]"
          >
            Return to Student Home
          </Link>
        </div>
      </section>
    );
  }

  return (
    <div className="space-y-6">
      <section className="rounded-[14px] border border-[#d5e0dd] bg-white p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Shield className="h-5 w-5 text-[#006b5a]" aria-hidden="true" />
              <h1 className="text-2xl font-bold text-[#123b3b]">
                Simulated role workspace · {state.activeRole.replace(/_/g, " ")}
              </h1>
            </div>
            <p className="mt-1 text-sm text-[#334b4a]">
              Simulated client-side access projection: records are filtered centrally before
              rendering. Private check-ins, underlying student stories, and other desks&apos; cases
              are withheld.
            </p>
          </div>

          {state.activeRole === "desk_staff" && (
            <div>
              <label htmlFor="staff-desk-filter" className="block text-xs font-semibold uppercase text-[#334b4a]">
                Assigned desk queue
              </label>
              <select
                id="staff-desk-filter"
                value={state.activeDeskFilter}
                onChange={(e) => setActiveDeskFilter(e.target.value as DeskId)}
                className="mt-1 min-h-[44px] rounded-[10px] border border-[#bfd0cb] bg-white px-3 py-2 text-sm text-[#123b3b]"
              >
                {SERVICE_DESKS.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </section>

      {(state.activeRole === "desk_staff" || state.activeRole === "instructor") && (
        <div className="grid gap-6 lg:grid-cols-[1fr_1.3fr]">
          <section className="rounded-[14px] border border-[#d5e0dd] bg-white p-5">
            <h2 className="text-lg font-semibold text-[#123b3b]">
              {state.activeRole === "instructor"
                ? `Approved adjustments (${activeStudent.courseCode})`
                : `${DESK_BY_ID[state.activeDeskFilter].name} queue`}
            </h2>
            {projectedCases.length === 0 ? (
              <p className="mt-3 rounded-[10px] border border-[#e3ece9] bg-[#f6f8f7] p-4 text-sm text-[#334b4a]">
                No permitted requests currently in this view.
              </p>
            ) : (
              <ul className="mt-3 space-y-2">
                {projectedCases.map((c) => {
                  const active = selectedCase?.id === c.id;
                  const overdue = isCaseOverdue(
                    {
                      ...c,
                      studentId: "",
                      lastReminderAt: null,
                      resolutionVersion: 0,
                      submissionToken: "",
                      capsuleId: null,
                      sourceDataset: "primary",
                    },
                    state.clockIso
                  );
                  return (
                    <li key={c.id}>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedCaseId(c.id);
                          setActionMsg(null);
                          setActionError(null);
                        }}
                        className={
                          active
                            ? "min-h-[44px] w-full rounded-[12px] border-2 border-[#006b5a] bg-[#e1f4ec]/60 p-3.5 text-left"
                            : "min-h-[44px] w-full rounded-[12px] border border-[#d5e0dd] bg-white p-3.5 text-left hover:bg-[#f6f8f7]"
                        }
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-[#123b3b]">{c.reference}</span>
                          <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-[#123b3b]">
                            {c.state}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-[#334b4a]">
                          {c.studentReference} · {c.action}
                        </p>
                        {overdue && (
                          <p className="mt-1 text-xs font-semibold text-[#b91c1c]">
                            Overdue follow-up
                          </p>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section className="rounded-[14px] border border-[#d5e0dd] bg-white p-5">
            {!selectedCase ? (
              <p className="text-sm text-[#334b4a]">
                Select a request from the queue to inspect permitted context and take action.
              </p>
            ) : (
              <div className="space-y-5">
                <div className="border-b border-[#e3ece9] pb-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-xl font-bold text-[#123b3b]">
                      {selectedCase.reference} · {selectedCase.studentReference}
                    </h2>
                    <span className="rounded-full bg-[#e1f4ec] px-3 py-0.5 text-xs font-semibold text-[#123b3b]">
                      {selectedCase.state} (v{selectedCase.version})
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-[#334b4a]">{selectedCase.action}</p>
                  <p className="mt-1 text-xs text-[#334b4a]">
                    Opened: {formatIstDateTime(selectedCase.openedAt)} · Due:{" "}
                    {formatIstDateTime(selectedCase.dueAt)}
                  </p>
                </div>

                <div className="rounded-[10px] border border-[#e3ece9] bg-[#f6f8f7] p-4 text-sm">
                  <p className="font-semibold text-[#123b3b]">Permitted context</p>
                  {selectedCase.permittedCapsuleSections ? (
                    <div className="mt-2 space-y-1 text-xs text-[#123b3b]">
                      {selectedCase.permittedCapsuleSections.requestedAdjustment && (
                        <p>
                          <strong>Adjustment:</strong>{" "}
                          {selectedCase.permittedCapsuleSections.requestedAdjustment}
                        </p>
                      )}
                      {selectedCase.permittedCapsuleSections.availability && (
                        <p>
                          <strong>Availability:</strong>{" "}
                          {selectedCase.permittedCapsuleSections.availability}
                        </p>
                      )}
                      {selectedCase.permittedCapsuleSections.preferredContact && (
                        <p>
                          <strong>Preferred contact:</strong>{" "}
                          {selectedCase.permittedCapsuleSections.preferredContact}
                        </p>
                      )}
                      <Link
                        href={`/capsule-preview?grantId=${encodeURIComponent(
                          selectedCase.permittedCapsuleSections.grantId
                        )}`}
                        className="mt-2 inline-flex min-h-[44px] items-center gap-1 font-semibold text-[#006b5a] hover:underline"
                      >
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        Open scoped capsule preview
                      </Link>
                    </div>
                  ) : (
                    <p className="mt-1 text-xs text-[#334b4a]">
                      No optional Context Capsule fields shared with this desk. Attendance series,
                      private check-ins, and personal reasons stay hidden.
                    </p>
                  )}
                </div>

                {state.activeRole === "instructor" ? (
                  <p className="rounded-[10px] border border-[#e3ece9] bg-[#f6f8f7] p-3 text-xs text-[#334b4a]">
                    Instructor scope is read-only for approved academic adjustments. Family reasons,
                    financial details, check-ins, and counselling are unavailable.
                  </p>
                ) : (
                  <div className="space-y-4">
                    {(selectedCase.state === "Submitted" || selectedCase.state === "Reopened") && (
                      <div className="rounded-[12px] border border-[#d5e0dd] p-4">
                        <h3 className="text-sm font-bold text-[#123b3b]">Accept request</h3>
                        <div className="mt-3 grid gap-3 sm:grid-cols-2">
                          <div>
                            <label htmlFor="owner-select" className="block text-xs font-semibold text-[#334b4a]">
                              Assign owner
                            </label>
                            <select
                              id="owner-select"
                              value={ownerInput}
                              onChange={(e) => setOwnerInput(e.target.value)}
                              className="mt-1 min-h-[44px] w-full rounded-[10px] border border-[#bfd0cb] bg-white px-3 py-2 text-sm text-[#123b3b]"
                            >
                              {DESK_BY_ID[selectedCase.deskId].staffOwners.map((o) => (
                                <option key={o.id} value={o.id}>
                                  {o.name} ({o.title})
                                </option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label htmlFor="due-input" className="block text-xs font-semibold text-[#334b4a]">
                              Follow-up due date (UTC input)
                            </label>
                            <input
                              id="due-input"
                              type="datetime-local"
                              value={dueDateInput}
                              onChange={(e) => setDueDateInput(e.target.value)}
                              className="mt-1 min-h-[44px] w-full rounded-[10px] border border-[#bfd0cb] bg-white px-3 py-2 text-sm text-[#123b3b]"
                            />
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const isoDue = dueDateInput
                              ? new Date(`${dueDateInput}:00Z`).toISOString()
                              : advanceIsoHours(state.clockIso, 48);
                            const res = acceptCase(selectedCase.id, ownerInput, isoDue);
                            if (res.ok) {
                              setActionMsg(res.message);
                              setActionError(null);
                            } else {
                              setActionError(res.message);
                              setActionMsg(null);
                            }
                          }}
                          className="mt-3 min-h-[44px] rounded-[10px] bg-[#006b5a] px-4 py-2 text-sm font-semibold text-white hover:bg-[#005547]"
                        >
                          Accept and set In progress
                        </button>
                      </div>
                    )}

                    {selectedCase.state === "In progress" && (
                      <div className="rounded-[12px] border border-[#d5e0dd] p-4">
                        <h3 className="text-sm font-bold text-[#123b3b]">
                          Record proposed outcome for student confirmation
                        </h3>
                        <label htmlFor="outcome-text" className="mt-2 block text-xs font-semibold text-[#334b4a]">
                          Specific action taken or offered
                        </label>
                        <textarea
                          id="outcome-text"
                          rows={3}
                          value={outcomeInput}
                          onChange={(e) => setOutcomeInput(e.target.value)}
                          placeholder="e.g., Lab submission extended to Friday. The second assessment still needs review."
                          className="mt-1 w-full rounded-[10px] border border-[#bfd0cb] bg-white p-3 text-sm text-[#123b3b]"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const res = proposeOutcome(selectedCase.id, outcomeInput);
                            if (res.ok) {
                              setActionMsg(res.message);
                              setActionError(null);
                              setOutcomeInput("");
                            } else {
                              setActionError(res.message);
                              setActionMsg(null);
                            }
                          }}
                          className="mt-3 min-h-[44px] rounded-[10px] bg-[#006b5a] px-4 py-2 text-sm font-semibold text-white hover:bg-[#005547]"
                        >
                          Send outcome to student
                        </button>
                      </div>
                    )}

                    {(selectedCase.state === "Submitted" ||
                      selectedCase.state === "In progress" ||
                      selectedCase.state === "Reopened") &&
                      !selectedCase.isHabitRestricted && (
                        <div className="rounded-[12px] border border-[#d5e0dd] p-4">
                          <h3 className="text-sm font-bold text-[#123b3b]">
                            Propose redirect to another desk (requires student approval)
                          </h3>
                          <div className="mt-2 grid gap-3 sm:grid-cols-2">
                            <select
                              aria-label="Target desk for redirect"
                              value={transferDeskInput}
                              onChange={(e) => setTransferDeskInput(e.target.value as DeskId)}
                              className="min-h-[44px] rounded-[10px] border border-[#bfd0cb] bg-white px-3 py-2 text-sm text-[#123b3b]"
                            >
                              {SERVICE_DESKS.filter(
                                (d) => d.id !== selectedCase.deskId && d.id !== "counselling"
                              ).map((d) => (
                                <option key={d.id} value={d.id}>
                                  {d.name}
                                </option>
                              ))}
                            </select>
                            <input
                              type="text"
                              value={transferReasonInput}
                              onChange={(e) => setTransferReasonInput(e.target.value)}
                              placeholder="Short practical reason"
                              className="min-h-[44px] rounded-[10px] border border-[#bfd0cb] bg-white px-3 py-2 text-sm text-[#123b3b]"
                            />
                          </div>
                          <label className="mt-2 inline-flex min-h-[44px] cursor-pointer items-center gap-2 text-xs text-[#334b4a]">
                            <input
                              type="checkbox"
                              checked={includeCapsuleRef}
                              onChange={(e) => setIncludeCapsuleRef(e.target.checked)}
                              className="h-4 w-4 accent-[#006b5a]"
                            />
                            Retain capsule reference (student must still grant fresh consent)
                          </label>
                          <div>
                            <button
                              type="button"
                              onClick={() => {
                                const res = proposeTransfer(
                                  selectedCase.id,
                                  transferDeskInput,
                                  transferReasonInput,
                                  includeCapsuleRef
                                );
                                if (res.ok) {
                                  setActionMsg(res.message);
                                  setActionError(null);
                                  setTransferReasonInput("");
                                } else {
                                  setActionError(res.message);
                                  setActionMsg(null);
                                }
                              }}
                              className="mt-2 min-h-[44px] rounded-[10px] border border-[#bfd0cb] bg-white px-4 py-2 text-sm font-medium text-[#123b3b] hover:bg-[#e1f4ec]"
                            >
                              Propose transfer
                            </button>
                          </div>
                        </div>
                      )}
                  </div>
                )}

                {actionMsg && (
                  <p role="status" className="flex items-center gap-1.5 text-sm font-medium text-[#006b5a]">
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    {actionMsg}
                  </p>
                )}
                {actionError && (
                  <p role="alert" className="flex items-center gap-1.5 text-sm font-medium text-[#b91c1c]">
                    <AlertCircle className="h-4 w-4" aria-hidden="true" />
                    {actionError}
                  </p>
                )}
              </div>
            )}
          </section>
        </div>
      )}

      {state.activeRole === "support_officer" && (
        <section className="rounded-[14px] border border-[#d5e0dd] bg-white p-6">
          <h2 className="text-xl font-semibold text-[#123b3b]">
            Consented suggestion review queue
          </h2>
          <p className="mt-1 text-sm text-[#334b4a]">
            Only suggestions explicitly shared by students appear here. Counselling and habit
            requests are excluded. Approving returns the suggestion to the student for final
            confirmation.
          </p>
          {projectedSuggestions.length === 0 ? (
            <p className="mt-4 rounded-[10px] border border-[#e3ece9] bg-[#f6f8f7] p-4 text-sm text-[#334b4a]">
              No consented suggestions waiting for review.
            </p>
          ) : (
            <div className="mt-4 space-y-4">
              {projectedSuggestions.map((s) => (
                <div key={s.id} className="rounded-[12px] border border-[#d5e0dd] bg-[#f6f8f7] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-bold text-[#123b3b]">
                      {s.studentReference} · {DESK_BY_ID[s.deskId].name}
                    </p>
                    <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-[#123b3b]">
                      {s.state.replace(/_/g, " ")}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-[#334b4a]">{s.actionLabel}</p>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <input
                      type="text"
                      value={officerNote}
                      onChange={(e) => setOfficerNote(e.target.value)}
                      placeholder="Officer note or dismissal reason"
                      className="min-h-[44px] rounded-[10px] border border-[#bfd0cb] bg-white px-3 py-2 text-sm text-[#123b3b]"
                    />
                    <select
                      aria-label="Redirect desk option"
                      value={officerRedirectDesk}
                      onChange={(e) => setOfficerRedirectDesk(e.target.value as DeskId)}
                      className="min-h-[44px] rounded-[10px] border border-[#bfd0cb] bg-white px-3 py-2 text-sm text-[#123b3b]"
                    >
                      {SERVICE_DESKS.filter((d) => d.id !== "counselling").map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => reviewSuggestion({ suggestionId: s.id, decision: "approve", note: officerNote || "Approved for student submission" })}
                      className="min-h-[44px] rounded-[10px] bg-[#006b5a] px-4 py-2 text-xs font-semibold text-white hover:bg-[#005547]"
                    >
                      Approve suggestion
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        reviewSuggestion({
                          suggestionId: s.id,
                          decision: "redirect",
                          note: officerNote || "Suggested alternate desk",
                          proposedDeskId: officerRedirectDesk,
                        })
                      }
                      className="min-h-[44px] rounded-[10px] border border-[#bfd0cb] bg-white px-4 py-2 text-xs font-semibold text-[#123b3b] hover:bg-[#e1f4ec]"
                    >
                      Propose redirect
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        reviewSuggestion({
                          suggestionId: s.id,
                          decision: "dismiss",
                          note: officerNote || "Not needed right now",
                        })
                      }
                      className="min-h-[44px] rounded-[10px] border border-[#fecaca] bg-[#fef2f2] px-4 py-2 text-xs font-semibold text-[#b91c1c]"
                    >
                      Dismiss suggestion
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {state.activeRole === "on_call" && (
        <section className="rounded-[14px] border border-[#d5e0dd] bg-white p-6">
          <h2 className="text-xl font-semibold text-[#123b3b]">
            Simulated On-Call handoffs
          </h2>
          <p className="mt-1 text-sm text-[#334b4a]">
            On-call sees only explicit simulated urgent handoffs. Routine desk cases and check-ins
            are unavailable.
          </p>
          {projectedHandoffs.length === 0 ? (
            <p className="mt-4 rounded-[10px] border border-[#e3ece9] bg-[#f6f8f7] p-4 text-sm text-[#334b4a]">
              No simulated urgent handoffs in this session.
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {projectedHandoffs.map((h) => (
                <div
                  key={h.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-[#fecaca] bg-[#fef2f2] p-4 text-sm"
                >
                  <div>
                    <p className="font-bold text-[#991b1b]">
                      {h.studentReference} · {h.note}
                    </p>
                    <p className="text-xs text-[#334b4a]">
                      {formatIstDateTime(h.createdAt)} ·{" "}
                      {h.acknowledgedBy
                        ? `Simulated acknowledgement by ${h.acknowledgedBy}`
                        : "Pending simulated acknowledgement"}
                    </p>
                  </div>
                  {!h.acknowledgedBy && (
                    <button
                      type="button"
                      onClick={() => acknowledgeUrgentHandoff(h.id, "Duty Officer (Sim)")}
                      className="min-h-[44px] rounded-[10px] bg-[#b91c1c] px-4 py-2 text-xs font-semibold text-white hover:bg-[#991b1b]"
                    >
                      Acknowledge (Sim)
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {state.activeRole === "services_manager" && metricsReport && (
        <section className="rounded-[14px] border border-[#d5e0dd] bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-[#006b5a]" aria-hidden="true" />
              <h2 className="text-xl font-semibold text-[#123b3b]">
                Services Manager aggregate insights
              </h2>
            </div>
            <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-[10px] border border-[#bfd0cb] bg-[#f6f8f7] px-3.5 py-2 text-xs font-semibold text-[#123b3b]">
              <input
                type="checkbox"
                checked={state.operationsInsightsDatasetActive}
                onChange={(e) => toggleOperationsInsightsDataset(e.target.checked)}
                className="h-4 w-4 accent-[#006b5a]"
              />
              Use larger synthetic operations dataset (12 students)
            </label>
          </div>
          <p className="mt-1 text-sm text-[#334b4a]">
            Synthetic operational view only — never real impact. Habit requests are excluded, and
            any breakdown with fewer than 5 distinct students is suppressed alongside complementary
            cells.
          </p>

          {metricsReport.suppressedOverall ? (
            <div
              role="status"
              className="mt-4 rounded-[12px] border border-[#bfd0cb] bg-[#f6f8f7] p-5 text-sm font-medium text-[#123b3b]"
            >
              {metricsReport.suppressionNotice}
            </div>
          ) : (
            <>
              <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                <div className="rounded-[10px] border border-[#e3ece9] bg-[#f6f8f7] p-3">
                  <p className="text-xs text-[#334b4a]">Median first response</p>
                  <p className="mt-1 text-lg font-bold text-[#123b3b]">
                    {metricsReport.medianFirstResponseHours !== null
                      ? `${metricsReport.medianFirstResponseHours}h`
                      : "N/A"}
                  </p>
                  <p className="text-xs text-[#334b4a]">n = {metricsReport.acknowledgedCount} ack</p>
                </div>
                <div className="rounded-[10px] border border-[#e3ece9] bg-[#f6f8f7] p-3">
                  <p className="text-xs text-[#334b4a]">Overdue active</p>
                  <p className="mt-1 text-lg font-bold text-[#123b3b]">
                    {metricsReport.overdueActiveRatePct !== null
                      ? `${metricsReport.overdueActiveRatePct}%`
                      : "N/A"}
                  </p>
                  <p className="text-xs text-[#334b4a]">
                    {metricsReport.overdueActiveCount}/{metricsReport.activeCount} active
                  </p>
                </div>
                <div className="rounded-[10px] border border-[#e3ece9] bg-[#f6f8f7] p-3">
                  <p className="text-xs text-[#334b4a]">Reopen rate</p>
                  <p className="mt-1 text-lg font-bold text-[#123b3b]">
                    {metricsReport.reopenRatePct !== null
                      ? `${metricsReport.reopenRatePct}%`
                      : "N/A"}
                  </p>
                  <p className="text-xs text-[#334b4a]">
                    {metricsReport.reopenedDistinctCount}/{metricsReport.feedbackReachedCount} reached
                  </p>
                </div>
                <div className="rounded-[10px] border border-[#e3ece9] bg-[#f6f8f7] p-3">
                  <p className="text-xs text-[#334b4a]">Confirmed Yes</p>
                  <p className="mt-1 text-lg font-bold text-[#123b3b]">
                    {metricsReport.confirmedHelpRatePct !== null
                      ? `${metricsReport.confirmedHelpRatePct}%`
                      : "N/A"}
                  </p>
                  <p className="text-xs text-[#334b4a]">
                    {metricsReport.yesFeedbackCount}/{metricsReport.answeredFeedbackCount} answered
                  </p>
                </div>
                <div className="rounded-[10px] border border-[#e3ece9] bg-[#f6f8f7] p-3">
                  <p className="text-xs text-[#334b4a]">Feedback response rate</p>
                  <p className="mt-1 text-lg font-bold text-[#123b3b]">
                    {metricsReport.feedbackResponseRatePct !== null
                      ? `${metricsReport.feedbackResponseRatePct}%`
                      : "N/A"}
                  </p>
                  <p className="text-xs text-[#334b4a]">
                    {metricsReport.distinctStudents} distinct students
                  </p>
                </div>
              </div>

              <div className="mt-5 overflow-x-auto rounded-[10px] border border-[#d5e0dd]">
                <table className="w-full min-w-[540px] text-left text-xs">
                  <thead className="bg-[#f6f8f7] font-semibold uppercase text-[#123b3b]">
                    <tr>
                      <th className="px-3 py-2">Desk</th>
                      <th className="px-3 py-2">Students</th>
                      <th className="px-3 py-2">Cases</th>
                      <th className="px-3 py-2">Median response</th>
                      <th className="px-3 py-2">Confirmed Yes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e3ece9]">
                    {metricsReport.deskBreakdown.map((row) => (
                      <tr key={row.deskId}>
                        <td className="px-3 py-2 font-semibold text-[#123b3b]">
                          {DESK_BY_ID[row.deskId].name}
                        </td>
                        {row.suppressed ? (
                          <td colSpan={4} className="px-3 py-2 text-[#334b4a]">
                            {row.suppressionReason}
                          </td>
                        ) : (
                          <>
                            <td className="px-3 py-2">{row.distinctStudents}</td>
                            <td className="px-3 py-2">{row.caseCount}</td>
                            <td className="px-3 py-2">
                              {row.medianFirstResponseHours !== null
                                ? `${row.medianFirstResponseHours}h`
                                : "—"}
                            </td>
                            <td className="px-3 py-2">
                              {row.confirmedHelpPct !== null ? `${row.confirmedHelpPct}%` : "—"}
                            </td>
                          </>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>
      )}

      {state.activeRole === "admin" && (
        <div className="space-y-6">
          <section className="rounded-[14px] border border-[#d5e0dd] bg-white p-6">
            <h2 className="text-xl font-semibold text-[#123b3b]">
              Simulated Integration Layer &amp; Source Modes
            </h2>
            <p className="mt-1 text-sm text-[#334b4a]">
              Explicit local adapter modes with no network calls. Institutional mode remains
              disabled until authorised campus configuration exists.
            </p>

            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setSourceMode("demo")}
                className={
                  state.sourceMode === "demo"
                    ? "min-h-[44px] rounded-[10px] bg-[#006b5a] px-4 py-2 text-xs font-semibold text-white"
                    : "min-h-[44px] rounded-[10px] border border-[#bfd0cb] bg-white px-4 py-2 text-xs font-medium text-[#123b3b]"
                }
              >
                Demo mode (synthetic fixtures)
              </button>
              <button
                type="button"
                onClick={() => setSourceMode("student_submitted")}
                className={
                  state.sourceMode === "student_submitted"
                    ? "min-h-[44px] rounded-[10px] bg-[#006b5a] px-4 py-2 text-xs font-semibold text-white"
                    : "min-h-[44px] rounded-[10px] border border-[#bfd0cb] bg-white px-4 py-2 text-xs font-medium text-[#123b3b]"
                }
              >
                Student-submitted mode (CSV)
              </button>
              <button
                type="button"
                disabled
                title="Disabled until authorised institutional configuration exists"
                className="min-h-[44px] cursor-not-allowed rounded-[10px] border border-[#d5e0dd] bg-[#f6f8f7] px-4 py-2 text-xs font-medium text-[#64748b]"
              >
                Institutional mode (Disabled)
              </button>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-[#e3ece9] pt-4">
              <button
                type="button"
                onClick={toggleIntegrationPause}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] border border-[#bfd0cb] bg-white px-3.5 py-2 text-xs font-semibold text-[#123b3b] hover:bg-[#f6f8f7]"
              >
                {state.integrationPaused ? (
                  <>
                    <Play className="h-3.5 w-3.5 text-[#006b5a]" aria-hidden="true" />
                    Resume delivery queue
                  </>
                ) : (
                  <>
                    <Pause className="h-3.5 w-3.5 text-[#b45309]" aria-hidden="true" />
                    Pause delivery queue
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => queueSimulatedEvent(7, 69, true)}
                className="min-h-[44px] rounded-[10px] border border-[#bfd0cb] bg-white px-3.5 py-2 text-xs font-medium text-[#123b3b] hover:bg-[#f6f8f7]"
              >
                Simulate transient failure (Week 7)
              </button>
              <button
                type="button"
                onClick={() => queueSimulatedEvent(8, 84, false)}
                className="min-h-[44px] rounded-[10px] border border-[#bfd0cb] bg-white px-3.5 py-2 text-xs font-medium text-[#123b3b] hover:bg-[#f6f8f7]"
              >
                Queue Week 8 event
              </button>
              <button
                type="button"
                onClick={() => {
                  const res = retryDeliveries();
                  setIntegrationMsg(res.message);
                }}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] bg-[#006b5a] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#005547]"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Retry queue (rechecks consent)
              </button>
            </div>

            {integrationMsg && (
              <p role="status" className="mt-3 text-xs font-semibold text-[#006b5a]">
                {integrationMsg}
              </p>
            )}

            <p className="mt-3 text-xs text-[#334b4a]">
              Stored cursor: {state.deliveryCursor} · Queue status:{" "}
              {state.integrationPaused ? "Paused" : "Active"}
            </p>

            {state.deliveryLog.length > 0 && (
              <div className="mt-3 max-h-48 overflow-auto rounded-[10px] border border-[#d5e0dd]">
                <table className="w-full min-w-[520px] text-left text-xs">
                  <thead className="bg-[#f6f8f7] font-semibold uppercase text-[#123b3b]">
                    <tr>
                      <th className="px-3 py-2">Event ID</th>
                      <th className="px-3 py-2">Source</th>
                      <th className="px-3 py-2">Attempt</th>
                      <th className="px-3 py-2">State</th>
                      <th className="px-3 py-2">Detail</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e3ece9]">
                    {state.deliveryLog.map((d) => (
                      <tr key={d.id}>
                        <td className="px-3 py-2 font-mono">{d.sourceEventId}</td>
                        <td className="px-3 py-2">{d.source}</td>
                        <td className="px-3 py-2">{d.attempt}</td>
                        <td className="px-3 py-2 font-semibold">{d.status}</td>
                        <td className="px-3 py-2">{d.errorMessage ?? "Delivered"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="rounded-[14px] border border-[#d5e0dd] bg-white p-6">
            <h2 className="flex items-center gap-2 text-xl font-semibold text-[#123b3b]">
              <Upload className="h-5 w-5 text-[#006b5a]" aria-hidden="true" />
              Optional CSV import (Student-submitted mode)
            </h2>
            <p className="mt-1 text-sm text-[#334b4a]">
              Accepts only columns{" "}
              <code>student_ref,week,week_start,scheduled_sessions,attended_sessions</code>.
              Rejects sensitive columns, formulas, and counts where attended exceeds scheduled.
            </p>
            <textarea
              aria-label="CSV input"
              rows={5}
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              className="mt-3 w-full rounded-[10px] border border-[#bfd0cb] bg-[#f6f8f7] p-3 font-mono text-xs text-[#123b3b]"
            />
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() =>
                  setCsvPreview(
                    parseAttendanceCsv(
                      csvText,
                      activeStudent.id,
                      activeStudent.referenceCode
                    )
                  )
                }
                className="min-h-[44px] rounded-[10px] border border-[#bfd0cb] bg-white px-4 py-2 text-xs font-semibold text-[#123b3b] hover:bg-[#e1f4ec]"
              >
                Preview and validate CSV
              </button>
              {csvPreview && csvPreview.validObservations.length > 0 && !csvPreview.headerError && (
                <button
                  type="button"
                  onClick={() => {
                    const res = commitCsvObservations(csvPreview.validObservations);
                    setIntegrationMsg(res.message);
                  }}
                  className="min-h-[44px] rounded-[10px] bg-[#006b5a] px-4 py-2 text-xs font-semibold text-white hover:bg-[#005547]"
                >
                  Commit {csvPreview.validObservations.length} valid rows
                </button>
              )}
            </div>

            {csvPreview && (
              <div className="mt-3 text-xs">
                {csvPreview.headerError ? (
                  <p role="alert" className="font-semibold text-[#b91c1c]">
                    {csvPreview.headerError}
                  </p>
                ) : (
                  <div className="overflow-x-auto rounded-[10px] border border-[#d5e0dd]">
                    <table className="w-full min-w-[460px] text-left">
                      <thead className="bg-[#f6f8f7] font-semibold uppercase text-[#123b3b]">
                        <tr>
                          <th className="px-3 py-2">Row</th>
                          <th className="px-3 py-2">Week</th>
                          <th className="px-3 py-2">Computed %</th>
                          <th className="px-3 py-2">Validation</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#e3ece9]">
                        {csvPreview.rows.map((r) => (
                          <tr key={r.rowNumber}>
                            <td className="px-3 py-2">{r.rowNumber}</td>
                            <td className="px-3 py-2">{r.week ?? "—"}</td>
                            <td className="px-3 py-2">
                              {r.computedPct !== null ? `${r.computedPct}%` : r.eligibility ?? "—"}
                            </td>
                            <td className="px-3 py-2">
                              {r.error ? (
                                <span className="font-semibold text-[#b91c1c]">{r.error}</span>
                              ) : (
                                <span className="font-semibold text-[#006b5a]">Valid</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </section>

          <section className="rounded-[14px] border border-[#d5e0dd] bg-white p-6">
            <h2 className="text-lg font-semibold text-[#123b3b]">
              Redacted audit metadata ({state.auditEvents.length} events)
            </h2>
            <p className="mt-1 text-xs text-[#334b4a]">
              Admin sees opaque record references and actor roles only — no private check-in
              answers or personal narratives.
            </p>
            <div className="mt-3 max-h-48 overflow-auto rounded-[10px] border border-[#d5e0dd]">
              <table className="w-full min-w-[460px] text-left text-xs">
                <thead className="bg-[#f6f8f7] font-semibold uppercase text-[#123b3b]">
                  <tr>
                    <th className="px-3 py-2">Role</th>
                    <th className="px-3 py-2">Action</th>
                    <th className="px-3 py-2">Opaque ID</th>
                    <th className="px-3 py-2">Time (IST)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e3ece9]">
                  {state.auditEvents.map((a) => (
                    <tr key={a.id}>
                      <td className="px-3 py-2">{a.actorRole}</td>
                      <td className="px-3 py-2">{a.action}</td>
                      <td className="px-3 py-2 font-mono">{a.opaqueRecordId}</td>
                      <td className="px-3 py-2">{formatIstDateTime(a.occurredAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
