"use client";

import React, { useState } from "react";
import { CheckCircle2, Eye, ShieldCheck, X } from "lucide-react";

interface OnboardingTourProps {
  studentName: string;
  onDismiss: () => void;
}

const STEPS = [
  {
    title: "1. Voluntary participation",
    body: "Connecting attendance or saving a weekly check-in is always optional. You can request practical campus help without connecting any LMS data.",
    icon: ShieldCheck,
  },
  {
    title: "2. You choose who sees what",
    body: "Each campus desk sees only your synthetic reference and the action you select. Private check-ins and background details stay off by default.",
    icon: Eye,
  },
  {
    title: "3. Outcome confirmation stays with you",
    body: "A request is not finished just because a desk replies. You confirm whether the help actually worked, or reopen it under the same ID.",
    icon: CheckCircle2,
  },
];

export function OnboardingTour({ studentName, onDismiss }: OnboardingTourProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const current = STEPS[stepIndex]!;
  const Icon = current.icon;

  return (
    <section
      aria-label="Quick orientation tour"
      className="mb-6 rounded-[14px] border border-[#bfe0d6] bg-[#e1f4ec]/70 p-5"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 rounded-[10px] bg-white p-2 text-[#006b5a]">
            <Icon className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-[#006b5a]">
              Welcome, {studentName} · Step {stepIndex + 1} of {STEPS.length}
            </p>
            <h2 className="mt-1 text-lg font-semibold text-[#123b3b]">{current.title}</h2>
            <p className="mt-1 text-base text-[#334b4a]">{current.body}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Skip orientation tour"
          className="min-h-[44px] min-w-[44px] rounded-[10px] p-2 text-[#334b4a] hover:bg-white/70"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {STEPS.map((s, idx) => (
            <button
              key={s.title}
              type="button"
              onClick={() => setStepIndex(idx)}
              aria-label={`Go to step ${idx + 1}`}
              className={
                idx === stepIndex
                  ? "h-2.5 w-8 rounded-full bg-[#006b5a]"
                  : "h-2.5 w-2.5 rounded-full bg-[#9ec9bc]"
              }
            />
          ))}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onDismiss}
            className="min-h-[44px] rounded-[10px] border border-[#bfd8cf] bg-white px-4 py-2 text-sm font-medium text-[#123b3b] hover:bg-[#f6f8f7]"
          >
            Skip tour
          </button>
          {stepIndex < STEPS.length - 1 ? (
            <button
              type="button"
              onClick={() => setStepIndex((i) => i + 1)}
              className="min-h-[44px] rounded-[10px] bg-[#006b5a] px-4 py-2 text-sm font-medium text-white hover:bg-[#005547]"
            >
              Next
            </button>
          ) : (
            <button
              type="button"
              onClick={onDismiss}
              className="min-h-[44px] rounded-[10px] bg-[#006b5a] px-4 py-2 text-sm font-medium text-white hover:bg-[#005547]"
            >
              Finish tour
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
