"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Clock, RotateCcw, SlidersHorizontal, X } from "lucide-react";
import { formatIstDateTime } from "@/adapters/clock";
import type { DatasetId, DeskId, RoleId } from "@/domain/types";
import { SERVICE_DESKS } from "@/fixtures/services";
import { useAppState, type PresenterShortcutId } from "@/state/store";
import { ConfirmDialog } from "./ConfirmDialog";

const ROLE_OPTIONS: { id: RoleId; label: string }[] = [
  { id: "student", label: "Student" },
  { id: "desk_staff", label: "Desk staff" },
  { id: "instructor", label: "Instructor" },
  { id: "support_officer", label: "Support officer" },
  { id: "on_call", label: "On-call" },
  { id: "services_manager", label: "Services manager" },
  { id: "admin", label: "Admin" },
];

const SHORTCUTS: { id: PresenterShortcutId; label: string; route: string }[] = [
  { id: "fresh_start", label: "Fresh start", route: "/" },
  { id: "trend_visible", label: "Trend visible", route: "/" },
  { id: "two_requests_submitted", label: "Two requests submitted", route: "/requests" },
  { id: "awaiting_feedback", label: "Awaiting feedback", route: "/requests" },
  { id: "reopened", label: "Reopened", route: "/requests" },
];

export function PresenterMenu() {
  const router = useRouter();
  const {
    state,
    students,
    activeStudent,
    setActiveStudent,
    setActiveRole,
    setActiveDeskFilter,
    setDatasetId,
    togglePresenterMode,
    advanceClockHours,
    advanceClockMinutes,
    applyPresenterShortcut,
    resetDemo,
  } = useAppState();

  const [pendingShortcut, setPendingShortcut] = useState<{
    id: PresenterShortcutId;
    label: string;
    route: string;
  } | null>(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  if (!state.presenterMode) {
    return null;
  }

  return (
    <aside
      aria-label="Presenter simulation controls"
      className="no-print border-b border-[#c5d6d1] bg-[#edf3f1] px-4 py-4"
    >
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#d5e0dd] pb-3">
          <div className="flex flex-wrap items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-[#123b3b]" aria-hidden="true" />
            <span className="text-sm font-semibold text-[#123b3b]">
              Presenter controls
            </span>
            <span className="rounded-full border border-[#b9d0c9] bg-white px-2.5 py-0.5 text-xs font-medium text-[#334b4a]">
              Simulation only: any user can switch simulated roles here. Staff views never show student stories.
            </span>
          </div>
          <button
            type="button"
            onClick={() => togglePresenterMode(false)}
            className="min-h-[44px] rounded-[10px] border border-[#c5d6d1] bg-white px-3 py-1.5 text-sm font-medium text-[#123b3b] hover:bg-[#f6f8f7]"
          >
            <span className="inline-flex items-center gap-1.5">
              <X className="h-4 w-4" aria-hidden="true" />
              Hide presenter bar
            </span>
          </button>
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="presenter-student" className="block text-xs font-semibold uppercase tracking-wide text-[#334b4a]">
              Simulated student
            </label>
            <select
              id="presenter-student"
              value={activeStudent.id}
              onChange={(e) => setActiveStudent(e.target.value)}
              className="mt-1 min-h-[44px] w-full rounded-[10px] border border-[#bfd0cb] bg-white px-3 py-2 text-sm text-[#123b3b]"
            >
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.displayName} ({s.referenceCode})
                </option>
              ))}
            </select>
            <p className="mt-1.5 text-xs text-[#334b4a]">
              Presenter story: {activeStudent.presenterStory}
            </p>
          </div>

          <div>
            <label htmlFor="presenter-role" className="block text-xs font-semibold uppercase tracking-wide text-[#334b4a]">
              Simulated role
            </label>
            <select
              id="presenter-role"
              value={state.activeRole}
              onChange={(e) => {
                const nextRole = e.target.value as RoleId;
                setActiveRole(nextRole);
                if (nextRole === "student") {
                  router.push("/");
                } else {
                  router.push("/staff");
                }
              }}
              className="mt-1 min-h-[44px] w-full rounded-[10px] border border-[#bfd0cb] bg-white px-3 py-2 text-sm text-[#123b3b]"
            >
              {ROLE_OPTIONS.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.label}
                </option>
              ))}
            </select>

            {state.activeRole === "desk_staff" && (
              <div className="mt-2">
                <label htmlFor="presenter-desk" className="block text-xs font-semibold uppercase tracking-wide text-[#334b4a]">
                  Assigned desk
                </label>
                <select
                  id="presenter-desk"
                  value={state.activeDeskFilter}
                  onChange={(e) => setActiveDeskFilter(e.target.value as DeskId)}
                  className="mt-1 min-h-[44px] w-full rounded-[10px] border border-[#bfd0cb] bg-white px-3 py-2 text-sm text-[#123b3b]"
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

          <div>
            <span className="block text-xs font-semibold uppercase tracking-wide text-[#334b4a]">
              Simulated demo clock (IST)
            </span>
            <p className="mt-1 flex items-center gap-1.5 text-sm font-medium text-[#123b3b]">
              <Clock className="h-4 w-4 text-[#006b5a]" aria-hidden="true" />
              {formatIstDateTime(state.clockIso)}
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => advanceClockHours(48)}
                className="min-h-[44px] rounded-[10px] border border-[#bfd0cb] bg-white px-3 py-1.5 text-xs font-semibold text-[#123b3b] hover:bg-[#e1f4ec]"
              >
                +48 hours
              </button>
              <button
                type="button"
                onClick={() => advanceClockMinutes(47 * 60 + 59)}
                className="min-h-[44px] rounded-[10px] border border-[#bfd0cb] bg-white px-3 py-1.5 text-xs font-medium text-[#123b3b] hover:bg-[#f6f8f7]"
              >
                +47h 59m
              </button>
              <button
                type="button"
                onClick={() => advanceClockMinutes(1)}
                className="min-h-[44px] rounded-[10px] border border-[#bfd0cb] bg-white px-3 py-1.5 text-xs font-medium text-[#123b3b] hover:bg-[#f6f8f7]"
              >
                +1m
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="presenter-dataset" className="block text-xs font-semibold uppercase tracking-wide text-[#334b4a]">
              Synthetic dataset
            </label>
            <select
              id="presenter-dataset"
              value={state.datasetId}
              onChange={(e) => setDatasetId(e.target.value as DatasetId)}
              className="mt-1 min-h-[44px] w-full rounded-[10px] border border-[#bfd0cb] bg-white px-3 py-2 text-sm text-[#123b3b]"
            >
              <option value="primary">Primary (Rahul, Meera, Kavya, Arjun)</option>
              <option value="verification">Verification (Devika, Vikram, Nandini, Rohan)</option>
            </select>
            <div className="mt-2">
              <button
                type="button"
                onClick={() => setConfirmResetOpen(true)}
                className="min-h-[44px] w-full rounded-[10px] border border-[#d6b6b6] bg-white px-3 py-1.5 text-xs font-semibold text-[#991b1b] hover:bg-[#fef2f2]"
              >
                <span className="inline-flex items-center justify-center gap-1.5">
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Reset demo
                </span>
              </button>
            </div>
          </div>
        </div>

        <div className="mt-4 border-t border-[#d5e0dd] pt-3">
          <span className="mr-3 text-xs font-semibold uppercase tracking-wide text-[#334b4a]">
            Presenter shortcuts:
          </span>
          <div className="mt-2 flex flex-wrap gap-2">
            {SHORTCUTS.map((sc) => (
              <button
                key={sc.id}
                type="button"
                onClick={() => setPendingShortcut(sc)}
                className="min-h-[44px] rounded-[10px] border border-[#bfd0cb] bg-white px-3 py-1.5 text-xs font-medium text-[#123b3b] hover:bg-[#e1f4ec]"
              >
                {sc.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={pendingShortcut !== null}
        title={`Load "${pendingShortcut?.label}" checkpoint?`}
        description="This replaces your current synthetic session state by replaying valid demo actions up to this stage."
        confirmLabel="Load checkpoint"
        onCancel={() => setPendingShortcut(null)}
        onConfirm={() => {
          if (pendingShortcut) {
            applyPresenterShortcut(pendingShortcut.id);
            router.push(pendingShortcut.route);
            setPendingShortcut(null);
          }
        }}
      />

      <ConfirmDialog
        open={confirmResetOpen}
        title="Reset synthetic demo?"
        description="This clears only this application's synthetic session storage and returns to Rahul at 15 Dec 2026, 10:00 IST with no consent and no requests."
        confirmLabel="Reset demo"
        tone="danger"
        onCancel={() => setConfirmResetOpen(false)}
        onConfirm={() => {
          resetDemo();
          setConfirmResetOpen(false);
          router.push("/");
        }}
      />
    </aside>
  );
}
