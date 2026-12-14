"use client";

import React, { useState } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowLeft, PhoneCall, ShieldAlert } from "lucide-react";
import { formatIstDateTime } from "@/adapters/clock";
import { useAppState } from "@/state/store";

export default function UrgentHelpPage() {
  const { state, activeStudent, triggerUrgentHandoff } = useAppState();
  const [note, setNote] = useState("");
  const [submittedNotice, setSubmittedNotice] = useState<string | null>(null);

  const myHandoffs = state.urgentHandoffs.filter(
    (h) => h.studentId === activeStudent.id
  );

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/"
          className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium text-[#006b5a] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to portal
        </Link>
      </div>

      <section className="rounded-[14px] border-2 border-[#b91c1c] bg-[#fef2f2] p-6">
        <div className="flex items-start gap-3">
          <AlertTriangle className="mt-0.5 h-6 w-6 shrink-0 text-[#b91c1c]" aria-hidden="true" />
          <div>
            <h1 className="text-2xl font-bold text-[#991b1b]">Urgent help</h1>
            <p className="mt-2 text-base font-semibold text-[#123b3b]">
              This demo cannot contact emergency services or campus staff.
            </p>
            <p className="mt-2 text-base text-[#123b3b]">
              For immediate danger in India, <strong>Call 112 directly.</strong>
            </p>
            <p className="mt-2 text-sm text-[#334b4a]">
              Urgent help is always reachable without LMS consent, a check-in, or signing in. No
              automatic messages or escalations are triggered from your data.
            </p>
          </div>
        </div>

        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <div className="rounded-[10px] border border-[#fecaca] bg-white p-4">
            <h2 className="flex items-center gap-2 text-base font-bold text-[#991b1b]">
              <PhoneCall className="h-4 w-4" aria-hidden="true" />
              Immediate safety in India
            </h2>
            <p className="mt-1 text-sm text-[#334b4a]">
              Call <strong>112</strong> directly from your phone for emergency police, medical, or
              fire response. In an institutional deployment, verified 24/7 campus security and
              warden numbers would appear here after safeguarding review.
            </p>
          </div>

          <div className="rounded-[10px] border border-[#fecaca] bg-white p-4">
            <h2 className="flex items-center gap-2 text-base font-bold text-[#123b3b]">
              <ShieldAlert className="h-4 w-4 text-[#b91c1c]" aria-hidden="true" />
              Simulated on-call handoff (demo only)
            </h2>
            <p className="mt-1 text-xs text-[#334b4a]">
              This button creates an isolated fictional on-call event inside the local session only.
              It does not dial or notify anyone.
            </p>
            <label htmlFor="urgent-note" className="mt-3 block text-xs font-semibold text-[#123b3b]">
              Optional note for simulated log
            </label>
            <input
              id="urgent-note"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={180}
              placeholder="e.g., Requesting simulated callback"
              className="mt-1 min-h-[44px] w-full rounded-[10px] border border-[#d5e0dd] px-3 py-2 text-sm text-[#123b3b]"
            />
            <button
              type="button"
              onClick={() => {
                triggerUrgentHandoff(note);
                setNote("");
                setSubmittedNotice("Simulation only. Nobody was notified.");
              }}
              className="mt-3 min-h-[44px] rounded-[10px] bg-[#b91c1c] px-4 py-2 text-sm font-semibold text-white hover:bg-[#991b1b]"
            >
              Create simulated on-call event
            </button>

            {submittedNotice && (
              <p role="status" className="mt-2 text-sm font-semibold text-[#991b1b]">
                {submittedNotice}
              </p>
            )}
          </div>
        </div>
      </section>

      {myHandoffs.length > 0 && (
        <section className="rounded-[14px] border border-[#d5e0dd] bg-white p-5">
          <h2 className="text-lg font-semibold text-[#123b3b]">
            Simulated on-call events in this session
          </h2>
          <ul className="mt-3 space-y-2 text-sm">
            {myHandoffs.map((h) => (
              <li
                key={h.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-[#e3ece9] bg-[#f6f8f7] p-3"
              >
                <span>
                  <strong>{h.studentReference}:</strong> {h.note} (Simulation only. Nobody was
                  notified.)
                </span>
                <span className="text-xs text-[#334b4a]">{formatIstDateTime(h.createdAt)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
