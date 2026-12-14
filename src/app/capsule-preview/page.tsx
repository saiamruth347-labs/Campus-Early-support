"use client";

import React, { Suspense, useEffect, useRef } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, Printer, ShieldAlert, ShieldCheck } from "lucide-react";
import { formatIstDateTime } from "@/adapters/clock";
import { canAccess } from "@/domain/permissions";
import { DESK_BY_ID } from "@/fixtures/services";
import { useAppState } from "@/state/store";

function CapsulePreviewContent() {
  const searchParams = useSearchParams();
  const grantId = searchParams.get("grantId") ?? "";
  const { state, activeStudent, recordCapsuleAccess } = useAppState();
  const loggedRef = useRef<string>("");

  const grant = state.capsuleGrants.find((g) => g.id === grantId);
  const capsule = grant ? state.capsules[grant.studentId] : undefined;
  const linkedCase = grant ? state.cases.find((c) => c.id === grant.caseId) : undefined;

  const isExpired = grant ? Date.parse(state.clockIso) > Date.parse(grant.expiresAt) : false;
  const isRevoked = grant ? grant.revokedAt !== null : false;
  const isPermittedRole = grant
    ? canAccess(
        {
          role: state.activeRole,
          activeStudentId: activeStudent.id,
          assignedDeskId: state.activeDeskFilter,
          nowIso: state.clockIso,
        },
        "capsule_grant",
        { grant }
      )
    : false;

  const accessAllowed = Boolean(
    grant &&
      capsule &&
      (!linkedCase || !linkedCase.isHabitRestricted) &&
      !isExpired &&
      !isRevoked &&
      isPermittedRole
  );

  useEffect(() => {
    if (!grant) {
      return;
    }
    const key = `${grant.id}_${state.activeRole}_${state.clockIso}_${accessAllowed}`;
    if (loggedRef.current === key) {
      return;
    }
    loggedRef.current = key;
    const result = accessAllowed
      ? "allowed"
      : isRevoked
      ? "denied_revoked"
      : isExpired
      ? "denied_expired"
      : "denied_role";
    recordCapsuleAccess({
      grantId: grant.id,
      result,
      sectionsViewed: accessAllowed ? grant.sectionIds : [],
    });
  }, [grant, state.activeRole, state.clockIso, accessAllowed, isRevoked, isExpired, recordCapsuleAccess]);

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <Link
          href={state.activeRole === "student" ? "/requests" : "/staff"}
          className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium text-[#006b5a] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back
        </Link>

        {accessAllowed && (
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] border border-[#bfd0cb] bg-white px-4 py-2 text-sm font-semibold text-[#123b3b] hover:bg-[#e1f4ec]"
          >
            <Printer className="h-4 w-4 text-[#006b5a]" aria-hidden="true" />
            Print approved preview
          </button>
        )}
      </div>

      {!grant ? (
        <section className="rounded-[14px] border border-[#d5e0dd] bg-white p-6">
          <h1 className="text-2xl font-bold text-[#123b3b]">Preview link unavailable</h1>
          <p className="mt-2 text-sm text-[#334b4a]">
            No matching session grant was found. In demo mode, preview links work only inside the
            current browser session without storing personal data in the URL.
          </p>
        </section>
      ) : !accessAllowed ? (
        <section
          role="alert"
          className="rounded-[14px] border-2 border-[#b91c1c] bg-[#fef2f2] p-6"
        >
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-5 w-5 text-[#b91c1c]" aria-hidden="true" />
            <h1 className="text-2xl font-bold text-[#991b1b]">Access denied</h1>
          </div>
          <p className="mt-2 text-sm text-[#123b3b]">
            {isRevoked
              ? "This Context Capsule grant has been revoked by the student."
              : isExpired
              ? `This preview link expired at ${formatIstDateTime(grant.expiresAt)}.`
              : "Your current simulated role or assigned desk is not permitted to open this grant."}
          </p>
        </section>
      ) : (
        <section className="print-only-surface rounded-[14px] border border-[#d5e0dd] bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#d5e0dd] pb-4">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-[#006b5a]" aria-hidden="true" />
              <div>
                <h1 className="text-2xl font-bold text-[#123b3b]">
                  Approved Context Capsule Preview
                </h1>
                <p className="text-xs text-[#334b4a]">
                  Session-simulated internal preview · Recipient:{" "}
                  {DESK_BY_ID[grant.recipientDeskId].name} · Expires{" "}
                  {formatIstDateTime(grant.expiresAt)}
                </p>
              </div>
            </div>
            <span className="rounded-full bg-[#e1f4ec] px-3 py-1 text-xs font-semibold text-[#123b3b]">
              {linkedCase?.reference ?? grant.caseId}
            </span>
          </div>

          <div className="mt-4 rounded-[10px] border border-[#f59e0b]/40 bg-[#fffbeb] p-3 text-xs text-[#334b4a]">
            Warning: downloaded or printed copies cannot be revoked automatically. Unapproved fields
            and private check-ins are excluded and never printed.
          </div>

          <dl className="mt-5 space-y-4 text-sm">
            {grant.sectionIds.includes("requested_adjustment") && capsule && (
              <div className="rounded-[10px] border border-[#e3ece9] bg-[#f6f8f7] p-4">
                <dt className="text-xs font-semibold uppercase text-[#334b4a]">
                  Requested adjustment
                </dt>
                <dd className="mt-1 font-medium text-[#123b3b]">
                  {capsule.requestedAdjustment}
                </dd>
              </div>
            )}
            {grant.sectionIds.includes("availability") && capsule && (
              <div className="rounded-[10px] border border-[#e3ece9] bg-[#f6f8f7] p-4">
                <dt className="text-xs font-semibold uppercase text-[#334b4a]">Availability</dt>
                <dd className="mt-1 font-medium text-[#123b3b]">{capsule.availability}</dd>
              </div>
            )}
            {grant.sectionIds.includes("preferred_contact") && capsule && (
              <div className="rounded-[10px] border border-[#e3ece9] bg-[#f6f8f7] p-4">
                <dt className="text-xs font-semibold uppercase text-[#334b4a]">
                  Preferred contact method
                </dt>
                <dd className="mt-1 font-medium text-[#123b3b]">{capsule.preferredContact}</dd>
              </div>
            )}
          </dl>
        </section>
      )}
    </div>
  );
}

export default function CapsulePreviewPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-[14px] border border-[#d5e0dd] bg-white p-6 text-sm text-[#334b4a]">
          Checking session grant...
        </div>
      }
    >
      <CapsulePreviewContent />
    </Suspense>
  );
}
