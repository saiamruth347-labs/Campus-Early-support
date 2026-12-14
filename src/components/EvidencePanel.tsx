"use client";

import React, { useState } from "react";
import { ChevronDown, ChevronUp, Info } from "lucide-react";
import type { EvidenceSummary } from "@/domain/evidence";

interface EvidencePanelProps {
  evidence: EvidenceSummary;
}

export function EvidencePanel({ evidence }: EvidencePanelProps) {
  const [expanded, setExpanded] = useState(false);

  return (
    <section
      aria-label="Evidence details"
      className="rounded-[14px] border border-[#d5e0dd] bg-white p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <Info className="h-5 w-5 text-[#006b5a]" aria-hidden="true" />
          <div>
            <h2 className="text-lg font-semibold text-[#123b3b]">
              Why am I seeing this?
            </h2>
            <p className="text-xs text-[#334b4a]">
              Available evidence label:{" "}
              <strong className="text-[#123b3b]">{evidence.confidenceLabel}</strong> —{" "}
              {evidence.confidenceRuleNote}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          aria-expanded={expanded}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] border border-[#d5e0dd] bg-[#f6f8f7] px-3.5 py-2 text-sm font-medium text-[#123b3b] hover:bg-[#e1f4ec]"
        >
          {expanded ? "Hide evidence breakdown" : "Why am I seeing this?"}
          {expanded ? (
            <ChevronUp className="h-4 w-4" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-4 w-4" aria-hidden="true" />
          )}
        </button>
      </div>

      {expanded && (
        <div className="mt-4 space-y-4 border-t border-[#e3ece9] pt-4 text-sm">
          {evidence.overlapNote && (
            <div className="rounded-[10px] border border-[#bfe0d6] bg-[#e1f4ec]/60 p-3 text-[#123b3b]">
              {evidence.overlapNote}
            </div>
          )}

          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded-[10px] border border-[#e3ece9] bg-[#f6f8f7] p-3.5">
              <h3 className="text-sm font-semibold text-[#123b3b]">Observed facts</h3>
              <ul className="mt-2 list-disc space-y-1.5 pl-4 text-xs text-[#334b4a]">
                {evidence.observedFacts.map((fact) => (
                  <li key={fact}>{fact}</li>
                ))}
              </ul>
            </div>
            <div className="rounded-[10px] border border-[#e3ece9] bg-[#f6f8f7] p-3.5">
              <h3 className="text-sm font-semibold text-[#123b3b]">What is unknown</h3>
              <ul className="mt-2 list-disc space-y-1.5 pl-4 text-xs text-[#334b4a]">
                {evidence.unknowns.map((u) => (
                  <li key={u}>{u}</li>
                ))}
              </ul>
            </div>
            <div className="rounded-[10px] border border-[#e3ece9] bg-[#f6f8f7] p-3.5">
              <h3 className="text-sm font-semibold text-[#123b3b]">
                Alternative explanations
              </h3>
              <ul className="mt-2 list-disc space-y-1.5 pl-4 text-xs text-[#334b4a]">
                {evidence.alternativeExplanations.map((alt) => (
                  <li key={alt}>{alt}</li>
                ))}
              </ul>
            </div>
          </div>

          {evidence.observations.length > 0 && (
            <div className="overflow-x-auto rounded-[10px] border border-[#d5e0dd]" role="region" aria-label="Evidence observations table">
              <table className="w-full min-w-[540px] text-left text-xs">
                <thead className="bg-[#f6f8f7] font-semibold uppercase text-[#123b3b]">
                  <tr>
                    <th className="px-3 py-2">Source</th>
                    <th className="px-3 py-2">Week</th>
                    <th className="px-3 py-2">Value</th>
                    <th className="px-3 py-2">Baseline</th>
                    <th className="px-3 py-2">Direction</th>
                    <th className="px-3 py-2">Caveat</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e3ece9]">
                  {evidence.observations.map((row) => (
                    <tr key={`${row.source}-${row.week}`}>
                      <td className="px-3 py-2">{row.source}</td>
                      <td className="px-3 py-2 font-medium">{row.weekLabel}</td>
                      <td className="px-3 py-2">{row.valueLabel}</td>
                      <td className="px-3 py-2">{row.baselineLabel}</td>
                      <td className="px-3 py-2">{row.direction}</td>
                      <td className="px-3 py-2">{row.caveat}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {evidence.trendSinceRequests.length > 0 && (
            <div className="rounded-[10px] border border-[#d5e0dd] bg-[#f6f8f7] p-3.5">
              <h3 className="text-sm font-semibold text-[#123b3b]">
                Your trend since this request
              </h3>
              {evidence.trendSinceRequests.map((tr) => (
                <div key={tr.caseReference} className="mt-2 text-xs text-[#334b4a]">
                  <p className="font-semibold text-[#123b3b]">{tr.caseReference}</p>
                  <p className="mt-0.5">
                    Before:{" "}
                    {tr.beforeObservations.map((b) => `${b.weekLabel}: ${b.value}%`).join(", ")} ·{" "}
                    After:{" "}
                    {tr.afterObservations
                      .map((a) => `${a.weekLabel}: ${a.missing ? "Missing" : `${a.value}%`}`)
                      .join(", ")}
                  </p>
                  <p className="mt-0.5">{tr.note}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
