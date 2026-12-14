"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AlertCircle, CheckCircle2, Eye, ShieldCheck } from "lucide-react";
import { formatIstDateTime } from "@/adapters/clock";
import {
  CLARIFICATION_OPTIONS,
  evaluateAdaptiveClarification,
  getRecommendationsForChoice,
} from "@/domain/support";
import type {
  CapsuleSectionId,
  ClarificationChoice,
  DeskId,
  SupportCase,
} from "@/domain/types";
import { DESK_BY_ID } from "@/fixtures/services";
import { useAppState } from "@/state/store";

const CAPSULE_SECTION_LABELS: Record<CapsuleSectionId, string> = {
  requested_adjustment: "Requested adjustment",
  availability: "Availability window",
  preferred_contact: "Preferred contact method",
};

export default function SupportFinderPage() {
  const {
    state,
    activeStudent,
    roleSwitchEpoch,
    saveCapsule,
    submitSupportRequests,
    shareSuggestionForReview,
  } = useAppState();

  const [selectedChoice, setSelectedChoice] = useState<ClarificationChoice | null>(null);
  const [selectedDesks, setSelectedDesks] = useState<Record<DeskId, boolean>>({
    academic_flexibility: false,
    faculty_mentor: false,
    financial_aid: false,
    first_year_support: false,
    communication_lab: false,
    career_mentor: false,
    counselling: false,
  });
  const [customActions, setCustomActions] = useState<Partial<Record<DeskId, string>>>({});
  const [grantSectionsByDesk, setGrantSectionsByDesk] = useState<
    Partial<Record<DeskId, CapsuleSectionId[]>>
  >({});

  const existingCapsule = state.capsules[activeStudent.id];
  const [capsuleOpen, setCapsuleOpen] = useState(false);
  const [requestedAdjustment, setRequestedAdjustment] = useState(
    existingCapsule?.requestedAdjustment ?? "Lab deadline flexibility for this week"
  );
  const [availability, setAvailability] = useState(
    existingCapsule?.availability ?? "Tue & Thu, 2:00 PM – 4:00 PM IST"
  );
  const [preferredContact, setPreferredContact] = useState(
    existingCapsule?.preferredContact ?? "Campus portal message"
  );
  const [capsuleSavedMsg, setCapsuleSavedMsg] = useState<string | null>(null);

  const [submissionToken, setSubmissionToken] = useState<string>(() =>
    `tok_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [createdCases, setCreatedCases] = useState<SupportCase[]>([]);
  const [reviewMessage, setReviewMessage] = useState<string | null>(null);

  useEffect(() => {
    setSelectedChoice(null);
    setSelectedDesks({
      academic_flexibility: false,
      faculty_mentor: false,
      financial_aid: false,
      first_year_support: false,
      communication_lab: false,
      career_mentor: false,
      counselling: false,
    });
    setCustomActions({});
    setGrantSectionsByDesk({});
    setValidationError(null);
    setCreatedCases([]);
    setReviewMessage(null);
    setSubmissionToken(`tok_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`);
  }, [activeStudent.id, roleSwitchEpoch]);

  const recommendation = useMemo(
    () => getRecommendationsForChoice(selectedChoice),
    [selectedChoice]
  );

  const adaptiveEval = useMemo(() => evaluateAdaptiveClarification(), []);

  const selectedDeskSpecs = recommendation.desks.filter((d) => selectedDesks[d.deskId]);

  const toggleDesk = (deskId: DeskId) => {
    setValidationError(null);
    setCreatedCases([]);
    setSelectedDesks((prev) => ({ ...prev, [deskId]: !prev[deskId] }));
  };

  const toggleGrantSection = (deskId: DeskId, sectionId: CapsuleSectionId) => {
    setGrantSectionsByDesk((prev) => {
      const current = prev[deskId] ?? [];
      const exists = current.includes(sectionId);
      const next = exists
        ? current.filter((s) => s !== sectionId)
        : [...current, sectionId];
      return { ...prev, [deskId]: next };
    });
  };

  const handleSaveCapsule = () => {
    saveCapsule({
      requestedAdjustment,
      availability,
      preferredContact,
    });
    setCapsuleSavedMsg("Capsule saved privately. Each recipient section starts unchecked.");
  };

  const handleSubmit = () => {
    if (isSubmitting) {
      return;
    }
    if (selectedDeskSpecs.length === 0) {
      setValidationError("Select at least one support desk to create a request.");
      return;
    }
    setIsSubmitting(true);
    setValidationError(null);

    const hasAnyGrants = selectedDeskSpecs.some(
      (d) => (grantSectionsByDesk[d.deskId]?.length ?? 0) > 0
    );
    if (hasAnyGrants && !state.capsules[activeStudent.id]) {
      saveCapsule({ requestedAdjustment, availability, preferredContact });
    }

    const items = selectedDeskSpecs.map((spec) => ({
      deskId: spec.deskId,
      action: customActions[spec.deskId]?.trim() || spec.suggestedAction,
      isHabitRestricted:
        selectedChoice === "habit_support" && spec.deskId === "counselling",
    }));

    const res = submitSupportRequests({
      items,
      submissionToken,
      grantSectionsByDesk:
        selectedChoice === "habit_support" ? {} : grantSectionsByDesk,
    });

    setIsSubmitting(false);
    if (!res.ok) {
      setValidationError(res.message);
      return;
    }
    if (res.createdCases.length > 0) {
      setCreatedCases(res.createdCases);
    } else {
      setValidationError(res.message);
    }
  };

  const mySuggestions = state.suggestions.filter(
    (s) => s.studentId === activeStudent.id
  );

  return (
    <div className="space-y-6">
      <section className="rounded-[14px] border border-[#d5e0dd] bg-white p-6">
        <h1 className="text-3xl font-bold tracking-tight text-[#123b3b]">
          Find practical support
        </h1>
        <p className="mt-2 text-base text-[#334b4a]">
          Which kind of support would be useful right now? This question is optional, nothing is
          preselected, and your choice stays private unless you send a request.
        </p>

        <div className="mt-4 rounded-[10px] border border-[#e3ece9] bg-[#f6f8f7] p-3 text-xs text-[#334b4a]">
          <strong className="text-[#123b3b]">Transparent clarification rule:</strong>{" "}
          {adaptiveEval.useAdaptiveQuestion
            ? `Illustrative margin-gain check shows +${adaptiveEval.expectedMarginGain} practical margin for targeted routing; neutral choices below cover every desk directly.`
            : adaptiveEval.fallbackReason}
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {CLARIFICATION_OPTIONS.map((opt) => {
            const active = selectedChoice === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setSelectedChoice(opt.id);
                  setSelectedDesks({
                    academic_flexibility: false,
                    faculty_mentor: false,
                    financial_aid: false,
                    first_year_support: false,
                    communication_lab: false,
                    career_mentor: false,
                    counselling: false,
                  });
                  setCreatedCases([]);
                  setValidationError(null);
                }}
                className={
                  active
                    ? "min-h-[44px] rounded-[12px] border-2 border-[#006b5a] bg-[#e1f4ec] p-4 text-left"
                    : "min-h-[44px] rounded-[12px] border border-[#d5e0dd] bg-white p-4 text-left hover:bg-[#f6f8f7]"
                }
              >
                <p className="text-sm font-semibold text-[#123b3b]">{opt.label}</p>
                <p className="mt-1 text-xs text-[#334b4a]">{opt.description}</p>
              </button>
            );
          })}
        </div>
      </section>

      {recommendation.officialGuidanceOnly ? (
        <section
          aria-label="Official anti-ragging and grievance route"
          className="rounded-[14px] border-2 border-[#b91c1c] bg-[#fef2f2] p-6"
        >
          <h2 className="text-xl font-bold text-[#991b1b]">
            Official institutional grievance and anti-ragging route
          </h2>
          <p className="mt-2 text-base text-[#123b3b]">{recommendation.guidanceBanner}</p>
          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-[#334b4a]">
            <li>Anti-Ragging Committee &amp; Campus Proctor Office (official institutional channel)</li>
            <li>Internal Complaints Committee (ICC) for harassment concerns</li>
            <li>
              For immediate danger in India, open{" "}
              <Link href="/urgent" className="font-semibold text-[#b91c1c] underline">
                Urgent help
              </Link>{" "}
              and call 112 directly.
            </li>
          </ul>
        </section>
      ) : (
        <>
          <section className="rounded-[14px] border border-[#d5e0dd] bg-white p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-xl font-semibold text-[#123b3b]">
                  Your options
                </h2>
                <p className="mt-1 text-sm text-[#334b4a]">{recommendation.guidanceBanner}</p>
              </div>
              <button
                type="button"
                onClick={() => setCapsuleOpen((v) => !v)}
                className="min-h-[44px] rounded-[10px] border border-[#bfd0cb] bg-[#f6f8f7] px-3.5 py-2 text-sm font-medium text-[#123b3b] hover:bg-[#e1f4ec]"
              >
                {capsuleOpen ? "Hide Context Capsule" : "Prepare reusable Context Capsule (optional)"}
              </button>
            </div>

            {capsuleOpen && (
              <div className="mt-4 rounded-[12px] border border-[#bfe0d6] bg-[#f6f8f7] p-4">
                <h3 className="text-base font-semibold text-[#123b3b]">
                  One Story, Every Desk · Context Capsule
                </h3>
                <p className="mt-1 text-xs text-[#334b4a]">
                  Write structured practical context once. Every recipient and section stays
                  unchecked until you grant it below. Never includes raw check-ins, counselling
                  notes, or habit details.
                </p>
                <div className="mt-3 grid gap-3 md:grid-cols-3">
                  <div>
                    <label htmlFor="cap-adj" className="block text-xs font-semibold text-[#123b3b]">
                      Requested adjustment
                    </label>
                    <input
                      id="cap-adj"
                      type="text"
                      value={requestedAdjustment}
                      onChange={(e) => setRequestedAdjustment(e.target.value)}
                      maxLength={200}
                      className="mt-1 min-h-[44px] w-full rounded-[10px] border border-[#bfd0cb] bg-white px-3 py-2 text-sm text-[#123b3b]"
                    />
                  </div>
                  <div>
                    <label htmlFor="cap-avail" className="block text-xs font-semibold text-[#123b3b]">
                      Availability
                    </label>
                    <input
                      id="cap-avail"
                      type="text"
                      value={availability}
                      onChange={(e) => setAvailability(e.target.value)}
                      maxLength={120}
                      className="mt-1 min-h-[44px] w-full rounded-[10px] border border-[#bfd0cb] bg-white px-3 py-2 text-sm text-[#123b3b]"
                    />
                  </div>
                  <div>
                    <label htmlFor="cap-contact" className="block text-xs font-semibold text-[#123b3b]">
                      Preferred contact method
                    </label>
                    <input
                      id="cap-contact"
                      type="text"
                      value={preferredContact}
                      onChange={(e) => setPreferredContact(e.target.value)}
                      maxLength={120}
                      className="mt-1 min-h-[44px] w-full rounded-[10px] border border-[#bfd0cb] bg-white px-3 py-2 text-sm text-[#123b3b]"
                    />
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={handleSaveCapsule}
                    className="min-h-[44px] rounded-[10px] bg-[#006b5a] px-4 py-2 text-sm font-semibold text-white hover:bg-[#005547]"
                  >
                    Save capsule
                  </button>
                  {capsuleSavedMsg && (
                    <span className="text-xs font-semibold text-[#006b5a]">
                      {capsuleSavedMsg}
                    </span>
                  )}
                </div>
              </div>
            )}

            <div className="mt-5 grid gap-4 md:grid-cols-2">
              {recommendation.desks.map((spec) => {
                const desk = DESK_BY_ID[spec.deskId];
                const checked = selectedDesks[spec.deskId];
                const chosenGrants = grantSectionsByDesk[spec.deskId] ?? [];

                return (
                  <div
                    key={spec.deskId}
                    className={
                      checked
                        ? "rounded-[12px] border-2 border-[#006b5a] bg-[#e1f4ec]/40 p-4"
                        : "rounded-[12px] border border-[#d5e0dd] bg-white p-4"
                    }
                  >
                    <div className="flex items-start justify-between gap-3">
                      <label className="flex cursor-pointer items-start gap-3">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleDesk(spec.deskId)}
                          className="mt-1 h-5 w-5 accent-[#006b5a]"
                        />
                        <div>
                          <span className="text-base font-bold text-[#123b3b]">
                            {desk.name}
                          </span>
                          {spec.optInOnly && (
                            <span className="ml-2 rounded-full border border-[#bfd0cb] bg-[#f6f8f7] px-2 py-0.5 text-xs font-medium text-[#334b4a]">
                              Opt-in only
                            </span>
                          )}
                          <p className="mt-1 text-sm text-[#334b4a]">{desk.purpose}</p>
                        </div>
                      </label>
                    </div>

                    <dl className="mt-3 space-y-1.5 border-t border-[#e3ece9] pt-3 text-xs text-[#334b4a]">
                      <div>
                        <dt className="inline font-semibold text-[#123b3b]">What you can request: </dt>
                        <dd className="inline">{desk.whatYouCanRequest}</dd>
                      </div>
                      <div>
                        <dt className="inline font-semibold text-[#123b3b]">What happens next: </dt>
                        <dd className="inline">{desk.whatHappensNext}</dd>
                      </div>
                      <div>
                        <dt className="inline font-semibold text-[#123b3b]">Response target: </dt>
                        <dd className="inline">{desk.fictionalResponseTarget}</dd>
                      </div>
                      <div>
                        <dd className="text-[#334b4a]">{desk.disclaimer}</dd>
                      </div>
                    </dl>

                    {checked && (
                      <div className="mt-3 space-y-3 border-t border-[#bfd0cb] pt-3">
                        <div>
                          <label
                            htmlFor={`action-${spec.deskId}`}
                            className="block text-xs font-semibold text-[#123b3b]"
                          >
                            Selected action for this desk
                          </label>
                          <input
                            id={`action-${spec.deskId}`}
                            type="text"
                            value={customActions[spec.deskId] ?? spec.suggestedAction}
                            onChange={(e) =>
                              setCustomActions((prev) => ({
                                ...prev,
                                [spec.deskId]: e.target.value,
                              }))
                            }
                            maxLength={200}
                            className="mt-1 min-h-[44px] w-full rounded-[10px] border border-[#bfd0cb] bg-white px-3 py-2 text-sm text-[#123b3b]"
                          />
                        </div>

                        {spec.deskId !== "counselling" && selectedChoice !== "habit_support" && (
                          <div className="rounded-[10px] border border-[#d5e0dd] bg-white p-3">
                            <p className="text-xs font-semibold text-[#123b3b]">
                              Optional Context Capsule sections for {desk.name} (all unchecked by default)
                            </p>
                            <div className="mt-2 flex flex-wrap gap-3">
                              {(Object.keys(CAPSULE_SECTION_LABELS) as CapsuleSectionId[]).map(
                                (sec) => (
                                  <label
                                    key={sec}
                                    className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 text-xs text-[#334b4a]"
                                  >
                                    <input
                                      type="checkbox"
                                      checked={chosenGrants.includes(sec)}
                                      onChange={() => toggleGrantSection(spec.deskId, sec)}
                                      className="h-4 w-4 accent-[#006b5a]"
                                    />
                                    {CAPSULE_SECTION_LABELS[sec]}
                                  </label>
                                )
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          <section
            aria-label="Sharing preview and confirmation"
            className="rounded-[14px] border border-[#d5e0dd] bg-white p-6"
          >
            <div className="flex items-center gap-2">
              <Eye className="h-5 w-5 text-[#006b5a]" aria-hidden="true" />
              <h2 className="text-xl font-semibold text-[#123b3b]">
                Per-recipient sharing preview
              </h2>
            </div>
            <p className="mt-1 text-sm text-[#334b4a]">
              Review exactly what each selected desk receives. Background sharing stays off by
              default, and private check-ins, family details, and attendance series are never sent
              automatically.
            </p>

            {selectedDeskSpecs.length === 0 ? (
              <p className="mt-4 rounded-[10px] border border-[#e3ece9] bg-[#f6f8f7] p-4 text-sm text-[#334b4a]">
                Select one or more desks above to preview the exact fields each recipient receives.
              </p>
            ) : (
              <div className="mt-4 grid gap-4 md:grid-cols-2">
                {selectedDeskSpecs.map((spec) => {
                  const desk = DESK_BY_ID[spec.deskId];
                  const grants = grantSectionsByDesk[spec.deskId] ?? [];
                  const actionText = customActions[spec.deskId]?.trim() || spec.suggestedAction;
                  return (
                    <div
                      key={spec.deskId}
                      className="rounded-[12px] border border-[#bfe0d6] bg-[#f6f8f7] p-4 text-sm"
                    >
                      <p className="font-bold text-[#123b3b]">Recipient: {desk.name}</p>
                      <ul className="mt-2 space-y-1 text-xs text-[#123b3b]">
                        <li>
                          <strong>Student reference:</strong> {activeStudent.referenceCode}
                        </li>
                        <li>
                          <strong>Requested service:</strong> {desk.name}
                        </li>
                        <li>
                          <strong>Selected action:</strong> {actionText}
                        </li>
                        <li>
                          <strong>Optional background:</strong>{" "}
                          {grants.length === 0
                            ? "Off (not shared)"
                            : grants.map((g) => CAPSULE_SECTION_LABELS[g]).join(", ")}
                        </li>
                      </ul>
                      <p className="mt-2 border-t border-[#d5e0dd] pt-2 text-xs text-[#334b4a]">
                        Stays private: check-in answers, reason labels, other desks&apos; requests,
                        and attendance charts.
                      </p>
                    </div>
                  );
                })}
              </div>
            )}

            {validationError && (
              <div
                role="alert"
                className="mt-4 flex items-center gap-2 rounded-[10px] border border-[#fecaca] bg-[#fef2f2] p-3 text-sm font-medium text-[#b91c1c]"
              >
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                {validationError}
              </div>
            )}

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleSubmit}
                className="min-h-[44px] rounded-[10px] bg-[#006b5a] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#005547] disabled:opacity-60"
              >
                Confirm and send selected requests
              </button>

              {selectedDeskSpecs.length === 1 &&
                selectedDeskSpecs[0]!.deskId !== "counselling" &&
                selectedChoice !== "habit_support" && (
                  <button
                    type="button"
                    onClick={() => {
                      const dId = selectedDeskSpecs[0]!.deskId;
                      const actionText =
                        customActions[dId]?.trim() || selectedDeskSpecs[0]!.suggestedAction;
                      const res = shareSuggestionForReview({
                        deskId: dId,
                        actionLabel: actionText,
                        explanation: "Student explicitly requested Support Officer review before sending.",
                      });
                      setReviewMessage(res.message);
                    }}
                    className="min-h-[44px] rounded-[10px] border border-[#bfd0cb] bg-white px-4 py-2.5 text-sm font-medium text-[#123b3b] hover:bg-[#f6f8f7]"
                  >
                    Share suggestion for Support Officer review first
                  </button>
                )}
            </div>

            {reviewMessage && (
              <p className="mt-3 text-sm font-medium text-[#006b5a]">{reviewMessage}</p>
            )}

            {createdCases.length > 0 && (
              <div
                role="status"
                className="mt-5 rounded-[12px] border border-[#bfe0d6] bg-[#e1f4ec] p-4"
              >
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-[#006b5a]" aria-hidden="true" />
                  <h3 className="text-base font-bold text-[#123b3b]">
                    {createdCases.length} independent request{createdCases.length === 1 ? "" : "s"} submitted
                  </h3>
                </div>
                <div className="mt-3 grid gap-3 md:grid-cols-2">
                  {createdCases.map((c) => (
                    <div key={c.id} className="rounded-[10px] bg-white p-3 text-sm">
                      <p className="font-bold text-[#123b3b]">{c.reference}</p>
                      <p className="text-xs text-[#334b4a]">
                        Owner team: {DESK_BY_ID[c.deskId].name}
                      </p>
                      <p className="text-xs text-[#334b4a]">
                        Follow-up target: {formatIstDateTime(c.dueAt)}
                      </p>
                    </div>
                  ))}
                </div>
                <div className="mt-3">
                  <Link
                    href="/requests"
                    className="inline-flex min-h-[44px] items-center rounded-[10px] bg-[#006b5a] px-4 py-2 text-sm font-semibold text-white hover:bg-[#005547]"
                  >
                    Track in My requests
                  </Link>
                </div>
              </div>
            )}
          </section>
        </>
      )}

      {mySuggestions.length > 0 && (
        <section className="rounded-[14px] border border-[#d5e0dd] bg-white p-5">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-[#006b5a]" aria-hidden="true" />
            <h2 className="text-lg font-semibold text-[#123b3b]">
              Suggestions shared for Support Officer review
            </h2>
          </div>
          <div className="mt-3 space-y-2">
            {mySuggestions.map((s) => (
              <div
                key={s.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-[#e3ece9] bg-[#f6f8f7] p-3 text-sm"
              >
                <div>
                  <p className="font-semibold text-[#123b3b]">
                    {DESK_BY_ID[s.proposedDeskId ?? s.deskId].name} · {s.actionLabel}
                  </p>
                  <p className="text-xs text-[#334b4a]">
                    Review status: {s.state.replace(/_/g, " ")}
                    {s.officerNote ? ` — Officer note: ${s.officerNote}` : ""}
                  </p>
                </div>
                {(s.state === "approved" || s.state === "redirect_proposed") && (
                  <button
                    type="button"
                    onClick={() => {
                      const targetDesk = s.proposedDeskId ?? s.deskId;
                      const res = submitSupportRequests({
                        items: [{ deskId: targetDesk, action: s.actionLabel }],
                        submissionToken: `sug_confirm_${s.id}`,
                        grantSectionsByDesk: {},
                      });
                      if (res.createdCases.length > 0) {
                        setCreatedCases(res.createdCases);
                      }
                    }}
                    className="min-h-[44px] rounded-[10px] bg-[#006b5a] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#005547]"
                  >
                    Confirm and submit request
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
