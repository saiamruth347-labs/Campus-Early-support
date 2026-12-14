"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Download, ExternalLink, Lock, RotateCcw, ShieldOff } from "lucide-react";
import { formatIstDateTime } from "@/adapters/clock";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { DESK_BY_ID } from "@/fixtures/services";
import { useAppState } from "@/state/store";

export default function PrivacyCentrePage() {
  const {
    state,
    activeStudent,
    lmsConsentActive,
    studentCheckIns,
    disconnectLmsConsent,
    revokeGrant,
    deleteCheckIn,
    resetDemo,
    exportCurrentStudentJson,
  } = useAppState();

  const [confirmAction, setConfirmAction] = useState<
    null | { kind: "lms" } | { kind: "grant"; grantId: string } | { kind: "reset" }
  >(null);
  const [exportPreview, setExportPreview] = useState<string | null>(null);

  const consent = state.consents[activeStudent.id];
  const myGrants = state.capsuleGrants.filter((g) => g.studentId === activeStudent.id);
  const myAccessLogs = state.capsuleAccessLogs.filter(
    (l) => l.studentId === activeStudent.id
  );

  const handleDownloadJson = () => {
    const json = exportCurrentStudentJson();
    setExportPreview(json);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${activeStudent.referenceCode.toLowerCase()}-demo-export.json`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <section className="rounded-[14px] border border-[#d5e0dd] bg-white p-6">
        <div className="flex items-center gap-2">
          <Lock className="h-5 w-5 text-[#006b5a]" aria-hidden="true" />
          <h1 className="text-3xl font-bold tracking-tight text-[#123b3b]">
            Privacy Centre
          </h1>
        </div>
        <p className="mt-2 text-base text-[#334b4a]">
          Manage permissions, sharing grants, scoped deletions, and local exports for{" "}
          {activeStudent.displayName} ({activeStudent.referenceCode}). Local changes affect only this
          browser session; no server-side erasure is claimed here.
        </p>
      </section>

      <section className="rounded-[14px] border border-[#d5e0dd] bg-white p-6">
        <h2 className="text-xl font-semibold text-[#123b3b]">Source permissions</h2>
        <div className="mt-3 rounded-[12px] border border-[#e3ece9] bg-[#f6f8f7] p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-base font-bold text-[#123b3b]">
                Campus LMS · Simulation (Read-only weekly attendance %)
              </p>
              <p className="mt-1 text-sm text-[#334b4a]">
                Status:{" "}
                <strong className="text-[#123b3b]">
                  {lmsConsentActive
                    ? "Active"
                    : consent?.status === "declined"
                    ? "Declined"
                    : consent?.status === "revoked"
                    ? "Disconnected"
                    : "Not connected"}
                </strong>
                {consent ? ` · Updated ${formatIstDateTime(consent.decidedAt)}` : ""}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                href="/lms-consent"
                className="inline-flex min-h-[44px] items-center rounded-[10px] border border-[#bfd0cb] bg-white px-4 py-2 text-sm font-medium text-[#123b3b] hover:bg-[#e1f4ec]"
              >
                Open consent screen
              </Link>
              {lmsConsentActive && (
                <button
                  type="button"
                  onClick={() => setConfirmAction({ kind: "lms" })}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] border border-[#fecaca] bg-[#fef2f2] px-4 py-2 text-sm font-semibold text-[#b91c1c] hover:bg-[#fee2e2]"
                >
                  <ShieldOff className="h-4 w-4" aria-hidden="true" />
                  Disconnect LMS
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="rounded-[14px] border border-[#d5e0dd] bg-white p-6">
        <h2 className="text-xl font-semibold text-[#123b3b]">
          Context Capsule recipient grants
        </h2>
        <p className="mt-1 text-sm text-[#334b4a]">
          Revoking one grant stops only that recipient&apos;s access without affecting other active
          desks.
        </p>

        {myGrants.length === 0 ? (
          <p className="mt-3 rounded-[10px] border border-[#e3ece9] bg-[#f6f8f7] p-4 text-sm text-[#334b4a]">
            No Context Capsule sharing grants created for {activeStudent.displayName}.
          </p>
        ) : (
          <div className="mt-4 space-y-3">
            {myGrants.map((g) => {
              const expired = Date.parse(state.clockIso) > Date.parse(g.expiresAt);
              const active = g.revokedAt === null && !expired;
              return (
                <div
                  key={g.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-[#e3ece9] bg-[#f6f8f7] p-4 text-sm"
                >
                  <div>
                    <p className="font-bold text-[#123b3b]">
                      {DESK_BY_ID[g.recipientDeskId].name} ·{" "}
                      {active ? "Active" : g.revokedAt ? "Revoked" : "Expired"}
                    </p>
                    <p className="mt-0.5 text-xs text-[#334b4a]">
                      Sections: {g.sectionIds.join(", ")} · Expires{" "}
                      {formatIstDateTime(g.expiresAt)}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Link
                      href={`/capsule-preview?grantId=${encodeURIComponent(g.id)}`}
                      className="inline-flex min-h-[44px] items-center gap-1 rounded-[10px] border border-[#bfd0cb] bg-white px-3 py-2 text-xs font-medium text-[#123b3b] hover:bg-[#e1f4ec]"
                    >
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      Preview link
                    </Link>
                    {active && (
                      <button
                        type="button"
                        onClick={() => setConfirmAction({ kind: "grant", grantId: g.id })}
                        className="min-h-[44px] rounded-[10px] border border-[#fecaca] bg-[#fef2f2] px-3 py-2 text-xs font-semibold text-[#b91c1c] hover:bg-[#fee2e2]"
                      >
                        Revoke grant
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {myAccessLogs.length > 0 && (
          <div className="mt-5 border-t border-[#e3ece9] pt-4">
            <h3 className="text-sm font-semibold text-[#123b3b]">Capsule preview access log</h3>
            <ul className="mt-2 space-y-1.5 text-xs text-[#334b4a]">
              {myAccessLogs.map((log) => (
                <li
                  key={log.id}
                  className="flex flex-wrap justify-between gap-2 rounded-[8px] bg-[#f6f8f7] px-3 py-2"
                >
                  <span>
                    Role: {log.actorRole.replace(/_/g, " ")} · Desk:{" "}
                    {DESK_BY_ID[log.recipientDeskId].name} · Result: {log.result}
                  </span>
                  <span>{formatIstDateTime(log.accessedAt)}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <section className="rounded-[14px] border border-[#d5e0dd] bg-white p-6">
        <h2 className="text-xl font-semibold text-[#123b3b]">
          Export and deletion scopes
        </h2>
        <p className="mt-1 text-sm text-[#334b4a]">
          Deleting a check-in removes only that entry. Revoking sharing affects only the selected
          recipient. Resetting the demo clears all synthetic session state.
        </p>

        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleDownloadJson}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-[10px] bg-[#006b5a] px-4 py-2 text-sm font-semibold text-white hover:bg-[#005547]"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Export {activeStudent.displayName}&apos;s JSON data
          </button>

          {studentCheckIns.length > 0 && (
            <button
              type="button"
              onClick={() => deleteCheckIn(studentCheckIns[studentCheckIns.length - 1]!.id)}
              className="min-h-[44px] rounded-[10px] border border-[#bfd0cb] bg-white px-4 py-2 text-sm font-medium text-[#123b3b] hover:bg-[#f6f8f7]"
            >
              Delete latest check-in ({studentCheckIns[studentCheckIns.length - 1]!.weekLabel})
            </button>
          )}

          <button
            type="button"
            onClick={() => setConfirmAction({ kind: "reset" })}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] border border-[#fecaca] bg-[#fef2f2] px-4 py-2 text-sm font-semibold text-[#b91c1c] hover:bg-[#fee2e2]"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Reset entire synthetic demo
          </button>
        </div>

        {exportPreview && (
          <div className="mt-4">
            <h3 className="text-xs font-semibold uppercase text-[#334b4a]">
              Exported JSON preview ({activeStudent.referenceCode} only)
            </h3>
            <pre className="mt-1 max-h-64 overflow-auto rounded-[10px] border border-[#d5e0dd] bg-[#f6f8f7] p-3 text-xs text-[#123b3b]">
              {exportPreview}
            </pre>
          </div>
        )}
      </section>

      <ConfirmDialog
        open={confirmAction !== null}
        title={
          confirmAction?.kind === "lms"
            ? "Disconnect simulated LMS?"
            : confirmAction?.kind === "grant"
            ? "Revoke this sharing grant?"
            : "Reset entire synthetic demo?"
        }
        description={
          confirmAction?.kind === "lms"
            ? "Clears imported attendance copies and dependent charts in this session while keeping submitted requests intact."
            : confirmAction?.kind === "grant"
            ? "Stops this recipient from viewing your Context Capsule sections. Other active grants stay unchanged."
            : "Clears all local sessionStorage state for this demo app only."
        }
        confirmLabel="Confirm"
        tone="danger"
        onCancel={() => setConfirmAction(null)}
        onConfirm={() => {
          if (confirmAction?.kind === "lms") {
            disconnectLmsConsent();
          } else if (confirmAction?.kind === "grant") {
            revokeGrant(confirmAction.grantId);
          } else if (confirmAction?.kind === "reset") {
            resetDemo();
          }
          setConfirmAction(null);
        }}
      />
    </div>
  );
}
