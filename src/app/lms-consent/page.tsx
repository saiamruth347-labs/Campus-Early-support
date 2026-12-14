"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, CheckCircle2, Lock, ShieldAlert, ShieldCheck, XCircle } from "lucide-react";
import { formatIstDateTime } from "@/adapters/clock";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { useAppState } from "@/state/store";

export default function LmsConsentPage() {
  const router = useRouter();
  const {
    state,
    activeStudent,
    lmsConsentActive,
    allowLmsConsent,
    declineLmsConsent,
    disconnectLmsConsent,
  } = useAppState();

  const [confirmDisconnectOpen, setConfirmDisconnectOpen] = useState(false);
  const existingConsent = state.consents[activeStudent.id];

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/"
          className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium text-[#006b5a] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Home
        </Link>
      </div>

      <section className="rounded-[14px] border-2 border-[#123b3b] bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#d5e0dd] pb-4">
          <div className="flex items-center gap-2.5">
            <div className="rounded-[10px] bg-[#123b3b] p-2 text-white">
              <Lock className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-[#006b5a]">
                Separate source consent screen · No password or real OAuth
              </p>
              <h1 className="text-2xl font-bold text-[#123b3b]">
                Campus LMS · Simulation
              </h1>
            </div>
          </div>

          <span className="rounded-full border border-[#bfd0cb] bg-[#f6f8f7] px-3 py-1 text-xs font-semibold text-[#123b3b]">
            {lmsConsentActive
              ? "Active connection"
              : existingConsent?.status === "declined"
              ? "Declined"
              : existingConsent?.status === "revoked"
              ? "Disconnected"
              : "Not connected"}
          </span>
        </div>

        <div className="mt-5 grid gap-5 md:grid-cols-2">
          <div className="space-y-4">
            <div className="rounded-[10px] border border-[#e3ece9] bg-[#f6f8f7] p-4">
              <h2 className="text-sm font-semibold text-[#123b3b]">Connection details</h2>
              <dl className="mt-2 space-y-2 text-sm">
                <div>
                  <dt className="text-xs text-[#334b4a]">Fictional LMS account</dt>
                  <dd className="font-medium text-[#123b3b]">{activeStudent.lmsAccountLabel}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[#334b4a]">Requesting application</dt>
                  <dd className="font-medium text-[#123b3b]">Campus Early Support (Student view)</dd>
                </div>
                <div>
                  <dt className="text-xs text-[#334b4a]">Purpose</dt>
                  <dd className="font-medium text-[#123b3b]">
                    Compare your weekly attendance percentage against your own earlier pattern.
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#334b4a]">Duration</dt>
                  <dd className="font-medium text-[#123b3b]">
                    90 days in this simulation (or until you disconnect)
                  </dd>
                </div>
              </dl>
            </div>

            {existingConsent && (
              <div className="rounded-[10px] border border-[#d5e0dd] bg-white p-4 text-sm">
                <p className="font-semibold text-[#123b3b]">Latest consent record</p>
                <p className="mt-1 text-[#334b4a]">
                  Decision:{" "}
                  <strong className="text-[#123b3b]">{existingConsent.status}</strong> · Recorded at{" "}
                  {formatIstDateTime(existingConsent.decidedAt)}
                </p>
                {existingConsent.revokedAt && (
                  <p className="mt-1 text-xs text-[#334b4a]">
                    Disconnected at {formatIstDateTime(existingConsent.revokedAt)}
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="space-y-4">
            <div className="rounded-[10px] border border-[#bfe0d6] bg-[#e1f4ec]/50 p-4">
              <h2 className="flex items-center gap-1.5 text-sm font-semibold text-[#123b3b]">
                <CheckCircle2 className="h-4 w-4 text-[#006b5a]" aria-hidden="true" />
                Included field (read-only)
              </h2>
              <ul className="mt-2 list-disc pl-5 text-sm text-[#123b3b]">
                <li>Weekly attendance percentage per scheduled week</li>
              </ul>
            </div>

            <div className="rounded-[10px] border border-[#e3ece9] bg-[#f6f8f7] p-4">
              <h2 className="flex items-center gap-1.5 text-sm font-semibold text-[#123b3b]">
                <XCircle className="h-4 w-4 text-[#334b4a]" aria-hidden="true" />
                Explicitly excluded
              </h2>
              <ul className="mt-2 list-disc pl-5 text-sm text-[#334b4a]">
                <li>Course grades or marks</li>
                <li>LMS messages or discussion posts</li>
                <li>Browsing activity or login timestamps</li>
                <li>Contacts or personal notes</li>
              </ul>
            </div>

            <div className="rounded-[10px] border border-[#e3ece9] bg-white p-4 text-xs text-[#334b4a]">
              <p className="font-semibold text-[#123b3b]">How withdrawal works</p>
              <p className="mt-1">
                You can disconnect anytime from Home or Privacy. Disconnecting stops new simulated
                imports, clears imported attendance copies and dependent trend displays, and leaves
                your submitted support requests intact.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#d5e0dd] pt-5">
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => {
                allowLmsConsent();
                router.push("/");
              }}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-[10px] bg-[#006b5a] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#005547]"
            >
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              Allow read-only attendance
            </button>
            <button
              type="button"
              onClick={() => {
                declineLmsConsent();
                router.push("/");
              }}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-[10px] border border-[#bfd0cb] bg-white px-5 py-2.5 text-sm font-medium text-[#123b3b] hover:bg-[#f6f8f7]"
            >
              Decline and keep manual support
            </button>
          </div>

          {lmsConsentActive && (
            <button
              type="button"
              onClick={() => setConfirmDisconnectOpen(true)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-[10px] border border-[#fecaca] bg-[#fef2f2] px-4 py-2.5 text-sm font-semibold text-[#b91c1c] hover:bg-[#fee2e2]"
            >
              <ShieldAlert className="h-4 w-4" aria-hidden="true" />
              Disconnect LMS
            </button>
          )}
        </div>
      </section>

      <ConfirmDialog
        open={confirmDisconnectOpen}
        title="Disconnect simulated LMS access?"
        description="This stops any new simulated imports and clears imported attendance copies and trend displays for your profile. Any support requests you already submitted remain intact."
        confirmLabel="Disconnect and clear trend"
        tone="danger"
        onCancel={() => setConfirmDisconnectOpen(false)}
        onConfirm={() => {
          disconnectLmsConsent();
          setConfirmDisconnectOpen(false);
          router.push("/");
        }}
      />
    </div>
  );
}
