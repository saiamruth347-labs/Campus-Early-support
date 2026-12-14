"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, Lock, Trash2 } from "lucide-react";
import { formatIstDateTime } from "@/adapters/clock";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import {
  CHECK_IN_QUESTIONS,
  shouldUseShortCheckInForm,
  type CheckInItemKey,
} from "@/domain/checkin";
import type { CheckInScale } from "@/domain/types";
import { useAppState } from "@/state/store";

const SCALE_CHOICES: { value: CheckInScale | null; label: string }[] = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
  { value: null, label: "Skip" },
];

export default function CheckInPage() {
  const {
    activeStudent,
    studentCheckIns,
    checkInTrends,
    saveCheckIn,
    deleteCheckIn,
    roleSwitchEpoch,
  } = useAppState();

  const [selectedWeek, setSelectedWeek] = useState(7);
  const [stress, setStress] = useState<CheckInScale | null>(null);
  const [overwhelm, setOverwhelm] = useState<CheckInScale | null>(null);
  const [connection, setConnection] = useState<CheckInScale | null>(null);
  const [routine, setRoutine] = useState<CheckInScale | null>(null);
  const [financialStrain, setFinancialStrain] = useState<CheckInScale | null>(null);
  const [showAllFiveRequested, setShowAllFiveRequested] = useState(false);
  const [savedBanner, setSavedBanner] = useState<string | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  useEffect(() => {
    setSavedBanner(null);
  }, [selectedWeek, activeStudent.id, roleSwitchEpoch]);

  useEffect(() => {
    const existing = studentCheckIns.find((e) => e.week === selectedWeek);
    if (existing) {
      setStress(existing.stress);
      setOverwhelm(existing.overwhelm);
      setConnection(existing.connection);
      setRoutine(existing.routine);
      setFinancialStrain(existing.financialStrain);
      setShowAllFiveRequested(existing.showAllFiveRequested);
    } else {
      setStress(null);
      setOverwhelm(null);
      setConnection(null);
      setRoutine(null);
      setFinancialStrain(null);
      setShowAllFiveRequested(false);
    }
  }, [selectedWeek, activeStudent.id, roleSwitchEpoch, studentCheckIns]);

  const useShortForm = shouldUseShortCheckInForm(
    studentCheckIns,
    selectedWeek,
    showAllFiveRequested
  );

  const visibleQuestions = useShortForm
    ? CHECK_IN_QUESTIONS.filter((q) => q.key === "connection" || q.key === "routine")
    : CHECK_IN_QUESTIONS;

  const valueMap: Record<CheckInItemKey, CheckInScale | null> = {
    stress,
    overwhelm,
    connection,
    routine,
    financialStrain,
  };

  const setAnswer = (key: CheckInItemKey, value: CheckInScale | null) => {
    setSavedBanner(null);
    if (key === "stress") setStress(value);
    if (key === "overwhelm") setOverwhelm(value);
    if (key === "connection") setConnection(value);
    if (key === "routine") setRoutine(value);
    if (key === "financialStrain") setFinancialStrain(value);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const res = saveCheckIn({
      week: selectedWeek,
      stress: useShortForm ? null : stress,
      overwhelm: useShortForm ? null : overwhelm,
      connection,
      routine,
      financialStrain: useShortForm ? null : financialStrain,
      showAllFiveRequested,
    });
    if (res.ok) {
      setSavedBanner(res.message);
    }
  };

  return (
    <div className="space-y-6">
      <section className="rounded-[14px] border border-[#d5e0dd] bg-white p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <Lock className="h-5 w-5 text-[#006b5a]" aria-hidden="true" />
              <h1 className="text-3xl font-bold tracking-tight text-[#123b3b]">
                Optional weekly check-in
              </h1>
            </div>
            <p className="mt-2 text-base text-[#334b4a]">
              Private to {activeStudent.displayName}. You can skip any question or skip checking in
              altogether. No individual answers appear in staff screens or desk exports.
            </p>
          </div>

          <div>
            <label htmlFor="checkin-week" className="block text-xs font-semibold uppercase text-[#334b4a]">
              Demo week
            </label>
            <select
              id="checkin-week"
              value={selectedWeek}
              onChange={(e) => setSelectedWeek(Number(e.target.value))}
              className="mt-1 min-h-[44px] rounded-[10px] border border-[#bfd0cb] bg-white px-3 py-2 text-sm text-[#123b3b]"
            >
              {[1, 2, 3, 4, 5, 6, 7].map((w) => (
                <option key={w} value={w}>
                  Week {w} {w === 7 ? "(Current demo week)" : ""}
                </option>
              ))}
            </select>
          </div>
        </div>

        {useShortForm && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-[#bfe0d6] bg-[#e1f4ec]/60 p-4">
            <p className="text-sm text-[#123b3b]">
              Your two previous complete check-ins were steady, so only Connection and Routine are
              shown first.
            </p>
            <button
              type="button"
              onClick={() => setShowAllFiveRequested(true)}
              className="min-h-[44px] rounded-[10px] border border-[#006b5a] bg-white px-4 py-2 text-sm font-semibold text-[#006b5a] hover:bg-[#e1f4ec]"
            >
              Show all five
            </button>
          </div>
        )}

        <form onSubmit={handleSave} className="mt-6 space-y-5">
          {visibleQuestions.map((q) => {
            const currentVal = valueMap[q.key];
            return (
              <fieldset
                key={q.key}
                className="rounded-[12px] border border-[#d5e0dd] bg-[#f6f8f7] p-4"
              >
                <legend className="px-1 text-base font-semibold text-[#123b3b]">
                  {q.label}
                </legend>
                <p className="mt-1 text-sm text-[#334b4a]">{q.prompt}</p>
                <p className="mt-0.5 text-xs text-[#334b4a]">
                  {q.directionHint} · {q.optionalNote}
                </p>

                <div className="mt-3 flex flex-wrap gap-2">
                  {SCALE_CHOICES.map((choice) => {
                    const selected = currentVal === choice.value;
                    return (
                      <button
                        key={choice.label}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => setAnswer(q.key, choice.value)}
                        className={
                          selected
                            ? "min-h-[44px] min-w-[84px] rounded-[10px] border-2 border-[#006b5a] bg-[#006b5a] px-4 py-2 text-sm font-semibold text-white"
                            : "min-h-[44px] min-w-[84px] rounded-[10px] border border-[#bfd0cb] bg-white px-4 py-2 text-sm font-medium text-[#123b3b] hover:bg-[#e1f4ec]"
                        }
                      >
                        {choice.label}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            );
          })}

          <div className="flex flex-wrap items-center gap-4">
            <button
              type="submit"
              className="min-h-[44px] rounded-[10px] bg-[#006b5a] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#005547]"
            >
              Save check-in for Week {selectedWeek}
            </button>

            {savedBanner && (
              <span
                role="status"
                className="inline-flex items-center gap-1.5 rounded-[10px] bg-[#e1f4ec] px-3.5 py-2 text-sm font-semibold text-[#123b3b]"
              >
                <CheckCircle2 className="h-4 w-4 text-[#006b5a]" aria-hidden="true" />
                {savedBanner}
              </span>
            )}
          </div>
        </form>
      </section>

      <section className="rounded-[14px] border border-[#d5e0dd] bg-white p-6">
        <h2 className="text-xl font-semibold text-[#123b3b]">Private check-in history</h2>
        <p className="mt-1 text-sm text-[#334b4a]">
          Skipped answers stay recorded as null (Skipped) and are never treated as stable or zero.
        </p>

        {studentCheckIns.length === 0 ? (
          <p className="mt-4 rounded-[10px] border border-[#e3ece9] bg-[#f6f8f7] p-4 text-sm text-[#334b4a]">
            No check-ins saved yet for {activeStudent.displayName}.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto rounded-[10px] border border-[#d5e0dd]" role="region" aria-label="Private check-in history table">
            <table className="w-full min-w-[620px] text-left text-sm">
              <thead className="bg-[#f6f8f7] text-xs font-semibold uppercase text-[#123b3b]">
                <tr>
                  <th className="px-3 py-2.5">Week</th>
                  <th className="px-3 py-2.5">Stress</th>
                  <th className="px-3 py-2.5">Overwhelm</th>
                  <th className="px-3 py-2.5">Connection</th>
                  <th className="px-3 py-2.5">Routine</th>
                  <th className="px-3 py-2.5">Financial</th>
                  <th className="px-3 py-2.5">Updated</th>
                  <th className="px-3 py-2.5">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e3ece9]">
                {studentCheckIns.map((entry) => (
                  <tr key={entry.id}>
                    <td className="px-3 py-2.5 font-semibold text-[#123b3b]">{entry.weekLabel}</td>
                    <td className="px-3 py-2.5">{entry.stress ?? "Skipped (null)"}</td>
                    <td className="px-3 py-2.5">{entry.overwhelm ?? "Skipped (null)"}</td>
                    <td className="px-3 py-2.5">{entry.connection ?? "Skipped (null)"}</td>
                    <td className="px-3 py-2.5">{entry.routine ?? "Skipped (null)"}</td>
                    <td className="px-3 py-2.5">{entry.financialStrain ?? "Skipped (null)"}</td>
                    <td className="px-3 py-2.5 text-xs">{formatIstDateTime(entry.editedAt)}</td>
                    <td className="px-3 py-2.5">
                      <button
                        type="button"
                        onClick={() => setPendingDeleteId(entry.id)}
                        className="inline-flex min-h-[44px] items-center gap-1 rounded-[10px] border border-[#fecaca] bg-[#fef2f2] px-3 py-1.5 text-xs font-semibold text-[#b91c1c] hover:bg-[#fee2e2]"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="rounded-[14px] border border-[#d5e0dd] bg-white p-6">
        <h2 className="text-xl font-semibold text-[#123b3b]">
          Per-item self-report trends (private)
        </h2>
        <p className="mt-1 text-sm text-[#334b4a]">
          Each item is tracked separately without combining answers into a wellbeing score.
          Financial strain remains strictly private.
        </p>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {checkInTrends.map((t) => (
            <div
              key={t.key}
              className="rounded-[10px] border border-[#e3ece9] bg-[#f6f8f7] p-3.5"
            >
              <p className="text-sm font-semibold text-[#123b3b]">{t.label}</p>
              <p className="mt-1 text-xs text-[#334b4a]">{t.summary}</p>
            </div>
          ))}
        </div>
      </section>

      <ConfirmDialog
        open={pendingDeleteId !== null}
        title="Delete this private check-in entry?"
        description="This removes only the selected check-in entry from your local session."
        confirmLabel="Delete entry"
        tone="danger"
        onCancel={() => setPendingDeleteId(null)}
        onConfirm={() => {
          if (pendingDeleteId) {
            deleteCheckIn(pendingDeleteId);
            setPendingDeleteId(null);
          }
        }}
      />
    </div>
  );
}
