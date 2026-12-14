"use client";

import React, { useState } from "react";
import Link from "next/link";
import { AlertCircle, Bell, CheckCircle2, Clock, ExternalLink, RefreshCw } from "lucide-react";
import { formatElapsedSince, formatIstDateTime } from "@/adapters/clock";
import { DemoWorkflowAdapter } from "@/adapters/workflowAdapter";
import { canSendReminder, isCaseOverdue } from "@/domain/workflow";
import { DESK_BY_ID } from "@/fixtures/services";
import { useAppState } from "@/state/store";

export default function RequestsPage() {
  const {
    state,
    activeStudent,
    studentCases,
    submitFeedback,
    approveTransfer,
    declineTransfer,
    sendReminder,
    revokeGrant,
  } = useAppState();

  const [statusFeedback, setStatusFeedback] = useState<Record<string, string>>({});

  return (
    <div className="space-y-6">
      <section className="rounded-[14px] border border-[#d5e0dd] bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-[#123b3b]">
              My requests
            </h1>
            <p className="mt-1 text-base text-[#334b4a]">
              Track each request independently for {activeStudent.displayName} ({activeStudent.referenceCode}).
              Only you can confirm whether the help worked.
            </p>
          </div>
          <Link
            href="/support"
            className="inline-flex min-h-[44px] items-center rounded-[10px] bg-[#006b5a] px-4 py-2 text-sm font-semibold text-white hover:bg-[#005547]"
          >
            New request
          </Link>
        </div>
      </section>

      {studentCases.length === 0 ? (
        <section className="rounded-[14px] border border-[#d5e0dd] bg-white p-6">
          <h2 className="text-lg font-semibold text-[#123b3b]">No submitted requests yet</h2>
          <p className="mt-1 text-sm text-[#334b4a]">
            When you confirm one or more desks in Find support, each desk receives its own request ID
            and timeline here.
          </p>
        </section>
      ) : (
        <div className="space-y-5">
          {studentCases.map((c) => {
            const desk = DESK_BY_ID[c.deskId];
            const ownerName =
              desk.staffOwners.find((o) => o.id === c.ownerId)?.name ?? "Awaiting desk assignment";
            const timeline = DemoWorkflowAdapter.getTimeline(state.caseEvents, c.id);
            const overdue = isCaseOverdue(c, state.clockIso);
            const reminderCheck = canSendReminder(c, state.clockIso);
            const activeGrants = state.capsuleGrants.filter(
              (g) =>
                g.caseId === c.id &&
                g.revokedAt === null &&
                Date.parse(state.clockIso) <= Date.parse(g.expiresAt)
            );
            const caseFeedbackMsg = statusFeedback[c.id];

            return (
              <article
                key={c.id}
                aria-label={`Request ${c.reference}`}
                className="rounded-[14px] border border-[#d5e0dd] bg-white p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#e3ece9] pb-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-xl font-bold text-[#123b3b]">{c.reference}</h2>
                      <span className="rounded-full border border-[#bfe0d6] bg-[#e1f4ec] px-3 py-0.5 text-xs font-semibold text-[#123b3b]">
                        {c.state}
                      </span>
                      {overdue && (
                        <span className="rounded-full border border-[#fecaca] bg-[#fef2f2] px-3 py-0.5 text-xs font-semibold text-[#b91c1c]">
                          Overdue follow-up
                        </span>
                      )}
                      {c.reopenedCount > 0 && (
                        <span className="rounded-full border border-[#d5e0dd] bg-[#f6f8f7] px-2.5 py-0.5 text-xs font-medium text-[#334b4a]">
                          Reopened {c.reopenedCount}×
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-sm font-medium text-[#123b3b]">
                      {desk.name} · {c.action}
                    </p>
                  </div>

                  <div className="text-right text-xs text-[#334b4a]">
                    <p>Owner: {ownerName}</p>
                    <p className="mt-0.5">
                      Elapsed: {formatElapsedSince(c.openedAt, state.clockIso)}
                    </p>
                    <p className="mt-0.5">Due: {formatIstDateTime(c.dueAt)}</p>
                  </div>
                </div>

                {c.latestOutcome && (
                  <div className="mt-4 rounded-[10px] border border-[#d5e0dd] bg-[#f6f8f7] p-4">
                    <p className="text-xs font-semibold uppercase text-[#334b4a]">
                      Latest proposed outcome from desk
                    </p>
                    <p className="mt-1 text-base font-medium text-[#123b3b]">
                      {c.latestOutcome}
                    </p>
                  </div>
                )}

                {c.state === "Awaiting student feedback" && (
                  <div className="mt-4 rounded-[12px] border-2 border-[#006b5a] bg-[#e1f4ec]/50 p-4">
                    <h3 className="text-base font-bold text-[#123b3b]">
                      Did you get the help you needed?
                    </h3>
                    <p className="mt-1 text-sm text-[#334b4a]">
                      Yes confirms and closes this request. Partly or No reopens it under {c.reference}{" "}
                      with a renewed due date and preserves your history.
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {(["Yes", "Partly", "No"] as const).map((ans) => (
                        <button
                          key={ans}
                          type="button"
                          onClick={() => {
                            const res = submitFeedback(c.id, ans);
                            setStatusFeedback((prev) => ({
                              ...prev,
                              [c.id]: res.message,
                            }));
                          }}
                          className={
                            ans === "Yes"
                              ? "min-h-[44px] rounded-[10px] bg-[#006b5a] px-4 py-2 text-sm font-semibold text-white hover:bg-[#005547]"
                              : "min-h-[44px] rounded-[10px] border border-[#bfd0cb] bg-white px-4 py-2 text-sm font-semibold text-[#123b3b] hover:bg-[#f6f8f7]"
                          }
                        >
                          {ans}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {c.state === "Awaiting transfer approval" && c.transferProposal && (
                  <div className="mt-4 rounded-[12px] border-2 border-[#b45309] bg-[#fffbeb] p-4">
                    <h3 className="text-base font-bold text-[#123b3b]">
                      Transfer proposal requires your approval
                    </h3>
                    <p className="mt-1 text-sm text-[#334b4a]">
                      Proposed desk:{" "}
                      <strong>{DESK_BY_ID[c.transferProposal.proposedDeskId].name}</strong>
                    </p>
                    <p className="mt-1 text-sm text-[#334b4a]">
                      Reason: {c.transferProposal.proposedReason}
                    </p>
                    <p className="mt-1 text-xs text-[#334b4a]">
                      If you approve, {c.reference} moves to the new team and the old desk&apos;s
                      context grant is revoked. If you decline, your previous desk and access remain.
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const res = approveTransfer(c.id);
                          setStatusFeedback((prev) => ({ ...prev, [c.id]: res.message }));
                        }}
                        className="min-h-[44px] rounded-[10px] bg-[#006b5a] px-4 py-2 text-sm font-semibold text-white hover:bg-[#005547]"
                      >
                        Approve transfer
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const res = declineTransfer(c.id);
                          setStatusFeedback((prev) => ({ ...prev, [c.id]: res.message }));
                        }}
                        className="min-h-[44px] rounded-[10px] border border-[#bfd0cb] bg-white px-4 py-2 text-sm font-medium text-[#123b3b] hover:bg-[#f6f8f7]"
                      >
                        Decline and keep current desk
                      </button>
                    </div>
                  </div>
                )}

                {c.state === "Confirmed and closed" && (
                  <div className="mt-4 flex items-center gap-2 rounded-[10px] bg-[#e1f4ec] p-3 text-sm font-medium text-[#123b3b]">
                    <CheckCircle2 className="h-4 w-4 text-[#006b5a]" aria-hidden="true" />
                    Confirmed and closed by you.
                  </div>
                )}

                {c.state !== "Confirmed and closed" && c.state !== "Awaiting student feedback" && (
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-[#e3ece9] bg-[#f6f8f7] p-3">
                    <div className="flex items-center gap-2 text-xs text-[#334b4a]">
                      <Clock className="h-4 w-4 text-[#006b5a]" aria-hidden="true" />
                      {reminderCheck.allowed
                        ? c.lastReminderAt
                          ? "48 hours have passed since your last reminder."
                          : "You can send a polite follow-up reminder."
                        : `Next reminder allowed at ${formatIstDateTime(reminderCheck.nextAllowedAt!)}`}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const res = sendReminder(c.id);
                        setStatusFeedback((prev) => ({
                          ...prev,
                          [c.id]: res.message,
                        }));
                      }}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] border border-[#bfd0cb] bg-white px-3.5 py-2 text-xs font-semibold text-[#123b3b] hover:bg-[#e1f4ec]"
                    >
                      <Bell className="h-3.5 w-3.5 text-[#006b5a]" aria-hidden="true" />
                      Send reminder
                    </button>
                  </div>
                )}

                {caseFeedbackMsg && (
                  <p
                    role="status"
                    className="mt-3 flex items-center gap-1.5 text-sm font-medium text-[#123b3b]"
                  >
                    <AlertCircle className="h-4 w-4 text-[#006b5a]" aria-hidden="true" />
                    {caseFeedbackMsg}
                  </p>
                )}

                {activeGrants.length > 0 && (
                  <div className="mt-4 rounded-[10px] border border-[#d5e0dd] bg-[#f6f8f7] p-3">
                    <p className="text-xs font-semibold text-[#123b3b]">
                      Active Context Capsule sharing for {c.reference}
                    </p>
                    {activeGrants.map((g) => (
                      <div
                        key={g.id}
                        className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[#334b4a]"
                      >
                        <span>
                          Sections: {g.sectionIds.join(", ")} · Expires{" "}
                          {formatIstDateTime(g.expiresAt)}
                        </span>
                        <div className="flex flex-wrap gap-2">
                          <Link
                            href={`/capsule-preview?grantId=${encodeURIComponent(g.id)}`}
                            className="inline-flex min-h-[44px] items-center gap-1 rounded-[10px] border border-[#bfd0cb] bg-white px-3 py-1.5 font-medium text-[#123b3b] hover:bg-[#e1f4ec]"
                          >
                            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                            Session preview link
                          </Link>
                          <button
                            type="button"
                            onClick={() => revokeGrant(g.id)}
                            className="min-h-[44px] rounded-[10px] border border-[#fecaca] bg-[#fef2f2] px-3 py-1.5 font-semibold text-[#b91c1c] hover:bg-[#fee2e2]"
                          >
                            Revoke sharing
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="mt-4 border-t border-[#e3ece9] pt-4">
                  <h3 className="flex items-center gap-1.5 text-sm font-semibold text-[#123b3b]">
                    <RefreshCw className="h-4 w-4 text-[#006b5a]" aria-hidden="true" />
                    Activity timeline
                  </h3>
                  <ol className="mt-2 space-y-2 text-xs text-[#334b4a]">
                    {timeline.map((evt) => (
                      <li
                        key={evt.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-[8px] bg-[#f6f8f7] px-3 py-2"
                      >
                        <span>
                          <strong className="text-[#123b3b]">
                            {evt.actorRole.replace(/_/g, " ")}:
                          </strong>{" "}
                          {evt.safeSummary}
                        </span>
                        <span>{formatIstDateTime(evt.occurredAt)}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
