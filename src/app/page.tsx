"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, ClipboardCheck, FileCheck2, Lock, ShieldCheck } from "lucide-react";
import { AttendanceChart } from "@/components/AttendanceChart";
import { EvidencePanel } from "@/components/EvidencePanel";
import { OnboardingTour } from "@/components/OnboardingTour";
import { DESK_BY_ID } from "@/fixtures/services";
import { useAppState } from "@/state/store";

export default function HomePage() {
  const {
    hydrated,
    state,
    activeStudent,
    lmsConsentActive,
    attendanceAnalysis,
    studentCases,
    evidenceSummary,
    dismissTour,
  } = useAppState();

  const showTour =
    hydrated && !state.tourDismissedByStudent[activeStudent.id] && state.activeRole === "student";

  const activeConsent = state.consents[activeStudent.id];
  const hasVisibleAttendance =
    (state.sourceMode === "demo" && lmsConsentActive) ||
    (state.sourceMode === "student_submitted" &&
      (state.importedObservations[activeStudent.id]?.length ?? 0) > 0);

  if (state.activeRole !== "student") {
    return (
      <div className="rounded-[14px] border border-[#d5e0dd] bg-white p-6">
        <h1 className="text-2xl font-bold text-[#123b3b]">
          Active simulated role: {state.activeRole.replace(/_/g, " ")}
        </h1>
        <p className="mt-2 text-base text-[#334b4a]">
          You are currently viewing the simulation as a non-student role. Open the dedicated role workspace to view only permitted records for this role.
        </p>
        <div className="mt-4">
          <Link
            href="/staff"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-[10px] bg-[#006b5a] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#005547]"
          >
            Go to Role workspace
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {showTour && (
        <OnboardingTour studentName={activeStudent.displayName} onDismiss={dismissTour} />
      )}

      <section className="rounded-[14px] border border-[#d5e0dd] bg-white p-6">
        <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-[#006b5a]">
              {activeStudent.programme} · {activeStudent.yearLabel}
            </p>
            <h1 className="mt-1 text-3xl font-bold tracking-tight text-[#123b3b]">
              Hello, {activeStudent.displayName}
            </h1>
            <p className="mt-2 text-base text-[#334b4a]">
              Would anything make this week easier? You can ask any campus support desk directly,
              whether or not you connect attendance data or complete a check-in.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Link
                href="/support"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-[10px] bg-[#006b5a] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#005547]"
              >
                Find support
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/check-in"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-[10px] border border-[#bfd0cb] bg-white px-4 py-2.5 text-sm font-medium text-[#123b3b] hover:bg-[#f6f8f7]"
              >
                <ClipboardCheck className="h-4 w-4 text-[#006b5a]" aria-hidden="true" />
                Check in
              </Link>
              <Link
                href="/lms-consent"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-[10px] border border-[#bfd0cb] bg-white px-4 py-2.5 text-sm font-medium text-[#123b3b] hover:bg-[#f6f8f7]"
              >
                <Lock className="h-4 w-4 text-[#006b5a]" aria-hidden="true" />
                Review LMS access
              </Link>
            </div>
          </div>

          <div className="rounded-[12px] border border-[#d5e0dd] bg-[#f6f8f7] p-4">
            <h2 className="text-sm font-semibold text-[#123b3b]">Your next step</h2>
            <p className="mt-1.5 text-sm text-[#334b4a]">
              {studentCases.length > 0
                ? `You have ${studentCases.length} support request${studentCases.length === 1 ? "" : "s"} in your tracker. Check replies or confirm whether the help worked.`
                : hasVisibleAttendance
                ? "Your weekly pattern is visible below. Only you decide whether to share context or ask a desk for practical help."
                : "No LMS data is connected. You can review LMS access optionally or go straight to Find support."}
            </p>
            <div className="mt-3">
              <Link
                href={studentCases.length > 0 ? "/requests" : "/support"}
                className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-[#006b5a] hover:underline"
              >
                {studentCases.length > 0 ? "Open My requests" : "Browse support options"}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {!hasVisibleAttendance ? (
        <section
          aria-label="Attendance connection status"
          className="rounded-[14px] border border-[#d5e0dd] bg-white p-6"
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="max-w-2xl">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-[#006b5a]" aria-hidden="true" />
                <h2 className="text-xl font-semibold text-[#123b3b]">
                  Attendance access is off
                </h2>
              </div>
              <p className="mt-2 text-base text-[#334b4a]">
                {activeConsent?.status === "declined"
                  ? "You declined simulated LMS attendance access. No attendance values or alerts are shown, and all support desks remain available manually."
                  : activeConsent?.status === "revoked"
                  ? "You disconnected simulated LMS access. Imported attendance copies were cleared, while your submitted requests remain intact."
                  : "Before you give consent, Campus Early Support cannot see or show any attendance numbers. If you allow read-only weekly attendance percentages, you can compare recent weeks against your own earlier pattern."}
              </p>
              <p className="mt-2 text-sm text-[#334b4a]">
                Scope if allowed: read-only weekly attendance percentage only. Grades, messages,
                browsing, and contacts are excluded.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/lms-consent"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-[10px] bg-[#006b5a] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#005547]"
              >
                Review LMS access
              </Link>
              <Link
                href="/support"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-[10px] border border-[#bfd0cb] bg-white px-4 py-2.5 text-sm font-medium text-[#123b3b] hover:bg-[#f6f8f7]"
              >
                Continue without LMS
              </Link>
            </div>
          </div>
        </section>
      ) : (
        <>
          <AttendanceChart analysis={attendanceAnalysis} />
          <EvidencePanel evidence={evidenceSummary} />
        </>
      )}

      {studentCases.length > 0 && (
        <section className="rounded-[14px] border border-[#d5e0dd] bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <FileCheck2 className="h-5 w-5 text-[#006b5a]" aria-hidden="true" />
              <h2 className="text-lg font-semibold text-[#123b3b]">Recent requests</h2>
            </div>
            <Link
              href="/requests"
              className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-[#006b5a] hover:underline"
            >
              View all requests
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
          <div className="mt-3 grid gap-3 md:grid-cols-2">
            {studentCases.slice(0, 4).map((c) => (
              <div
                key={c.id}
                className="rounded-[10px] border border-[#e3ece9] bg-[#f6f8f7] p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-[#123b3b]">{c.reference}</span>
                  <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-[#123b3b]">
                    {c.state}
                  </span>
                </div>
                <p className="mt-1 text-sm text-[#334b4a]">
                  {DESK_BY_ID[c.deskId].name} · {c.action}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
