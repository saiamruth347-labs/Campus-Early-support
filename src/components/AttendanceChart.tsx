"use client";

import React, { useEffect, useState } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceDot,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Calculator, Table2 } from "lucide-react";
import type { AttendanceAnalysis } from "@/domain/attendance";

interface AttendanceChartProps {
  analysis: AttendanceAnalysis;
}

export function AttendanceChart({ analysis }: AttendanceChartProps) {
  const [showTable, setShowTable] = useState(false);
  const [showMath, setShowMath] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const onsetPoint = analysis.chartPoints.find((p) => p.isOnset && p.value !== null);
  const crossingPoint = analysis.chartPoints.find((p) => p.isCrossing && p.value !== null);

  return (
    <div className="rounded-[14px] border border-[#d5e0dd] bg-white p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl font-semibold text-[#123b3b]">
              Weekly attendance pattern
            </h2>
            <span className="rounded-full border border-[#c5d6d1] bg-[#f6f8f7] px-2.5 py-0.5 text-xs font-semibold text-[#123b3b]">
              {analysis.status}
            </span>
          </div>
          <p className="mt-1.5 text-base text-[#334b4a]">{analysis.plainExplanation}</p>
        </div>

        <button
          type="button"
          onClick={() => setShowTable((v) => !v)}
          aria-pressed={showTable}
          className="min-h-[44px] shrink-0 rounded-[10px] border border-[#d5e0dd] bg-white px-3.5 py-2 text-sm font-medium text-[#123b3b] hover:bg-[#f6f8f7]"
        >
          <span className="inline-flex items-center gap-1.5">
            <Table2 className="h-4 w-4 text-[#006b5a]" aria-hidden="true" />
            {showTable ? "Show as chart" : "Show as table"}
          </span>
        </button>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-[10px] border border-[#e3ece9] bg-[#f6f8f7] p-3">
          <p className="text-xs font-medium text-[#334b4a]">Personal baseline</p>
          <p className="mt-0.5 text-lg font-bold text-[#123b3b]">
            {analysis.baseline !== null ? `${analysis.baseline}%` : "Needs 4 weeks"}
          </p>
        </div>
        <div className="rounded-[10px] border border-[#e3ece9] bg-[#f6f8f7] p-3">
          <p className="text-xs font-medium text-[#334b4a]">Latest observation</p>
          <p className="mt-0.5 text-lg font-bold text-[#123b3b]">
            {analysis.latestObservation
              ? `${analysis.latestObservation.value}% (${analysis.latestObservation.weekLabel})`
              : "None"}
          </p>
        </div>
        <div className="rounded-[10px] border border-[#e3ece9] bg-[#f6f8f7] p-3">
          <p className="text-xs font-medium text-[#334b4a]">Possible onset</p>
          <p className="mt-0.5 text-lg font-bold text-[#123b3b]">
            {analysis.possibleOnsetWeek ? `Week ${analysis.possibleOnsetWeek}` : "None"}
          </p>
        </div>
        <div className="rounded-[10px] border border-[#e3ece9] bg-[#f6f8f7] p-3">
          <p className="text-xs font-medium text-[#334b4a]">Threshold crossing</p>
          <p className="mt-0.5 text-lg font-bold text-[#123b3b]">
            {analysis.firstCrossingWeek ? `Week ${analysis.firstCrossingWeek}` : "None"}
          </p>
        </div>
      </div>

      {!showTable ? (
        <div className="mt-5">
          <div className="h-64 w-full" aria-label="Weekly attendance chart from 0% to 100%">
            {mounted ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={analysis.chartPoints}
                  margin={{ top: 16, right: 20, left: 4, bottom: 8 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2ece9" />
                  <XAxis
                    dataKey="weekLabel"
                    tick={{ fill: "#334b4a", fontSize: 12 }}
                    stroke="#bfd0cb"
                  />
                  <YAxis
                    domain={[0, 100]}
                    unit="%"
                    tick={{ fill: "#334b4a", fontSize: 12 }}
                    stroke="#bfd0cb"
                  />
                  <Tooltip
                    formatter={(val: unknown) =>
                      typeof val === "number" ? [`${val}%`, "Attendance"] : ["Missing", "Attendance"]
                    }
                  />
                  {analysis.baseline !== null && (
                    <ReferenceLine
                      y={analysis.baseline}
                      stroke="#64748b"
                      strokeDasharray="5 5"
                      label={{
                        value: `Baseline ${analysis.baseline}%`,
                        position: "insideTopLeft",
                        fill: "#334b4a",
                        fontSize: 12,
                      }}
                    />
                  )}
                  <Line
                    type="monotone"
                    dataKey="value"
                    name="Weekly attendance (%)"
                    stroke="#006b5a"
                    strokeWidth={3}
                    connectNulls={false}
                    dot={{ r: 5, fill: "#006b5a", stroke: "#ffffff", strokeWidth: 2 }}
                    activeDot={{ r: 7 }}
                  />
                  {onsetPoint && onsetPoint.value !== null && (
                    <ReferenceDot
                      x={onsetPoint.weekLabel}
                      y={onsetPoint.value}
                      r={7}
                      fill="#b45309"
                      stroke="#ffffff"
                      strokeWidth={2}
                    />
                  )}
                  {crossingPoint && crossingPoint.value !== null && (
                    <ReferenceDot
                      x={crossingPoint.weekLabel}
                      y={crossingPoint.value}
                      r={8}
                      fill="#123b3b"
                      stroke="#ffffff"
                      strokeWidth={2}
                    />
                  )}
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center rounded-[10px] bg-[#f6f8f7] text-sm text-[#334b4a]">
                Preparing chart...
              </div>
            )}
          </div>
          <div className="mt-2 flex flex-wrap gap-4 text-xs text-[#334b4a]">
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#006b5a]" />
              Weekly attendance (%)
            </span>
            {analysis.baseline !== null && (
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-0.5 w-4 border-t-2 border-dashed border-[#64748b]" />
                Personal baseline ({analysis.baseline}%)
              </span>
            )}
            {analysis.possibleOnsetWeek && (
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#b45309]" />
                Estimated onset (Week {analysis.possibleOnsetWeek})
              </span>
            )}
            {analysis.firstCrossingWeek && (
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#123b3b]" />
                First threshold crossing (Week {analysis.firstCrossingWeek})
              </span>
            )}
          </div>
        </div>
      ) : (
        <div className="mt-5 overflow-x-auto rounded-[10px] border border-[#d5e0dd]" role="region" aria-label="Weekly attendance data table">
          <table className="w-full min-w-[460px] text-left text-sm">
            <caption className="sr-only">Weekly attendance percentages and baseline comparison</caption>
            <thead className="bg-[#f6f8f7] text-xs font-semibold uppercase tracking-wide text-[#123b3b]">
              <tr>
                <th className="px-4 py-2.5">Week</th>
                <th className="px-4 py-2.5">Attendance</th>
                <th className="px-4 py-2.5">Baseline</th>
                <th className="px-4 py-2.5">Marker</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e3ece9]">
              {analysis.chartPoints.map((pt) => {
                const markers: string[] = [];
                if (analysis.baselineWeeksUsed.includes(pt.week)) {
                  markers.push("Baseline window");
                }
                if (pt.isOnset) {
                  markers.push("Possible onset");
                }
                if (pt.isCrossing) {
                  markers.push("First crossing");
                }
                if (pt.isGap) {
                  markers.push("Missing / excluded");
                }
                return (
                  <tr key={pt.week}>
                    <td className="px-4 py-2.5 font-medium text-[#123b3b]">{pt.weekLabel}</td>
                    <td className="px-4 py-2.5">
                      {pt.value !== null ? `${pt.value}%` : "No eligible observation"}
                    </td>
                    <td className="px-4 py-2.5">
                      {pt.baseline !== null ? `${pt.baseline}%` : "—"}
                    </td>
                    <td className="px-4 py-2.5 text-xs text-[#334b4a]">
                      {markers.length > 0 ? markers.join(" · ") : "Follow-up"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <div className="mt-4 border-t border-[#e3ece9] pt-4">
        <button
          type="button"
          onClick={() => setShowMath((v) => !v)}
          aria-expanded={showMath}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] border border-[#d5e0dd] bg-[#f6f8f7] px-3.5 py-2 text-sm font-medium text-[#123b3b] hover:bg-[#e1f4ec]"
        >
          <Calculator className="h-4 w-4 text-[#006b5a]" aria-hidden="true" />
          {showMath ? "Hide calculation details" : "How was this calculated?"}
        </button>

        {showMath && (
          <div className="mt-3 rounded-[10px] border border-[#d5e0dd] bg-[#f6f8f7] p-4 text-sm">
            <p className="font-medium text-[#123b3b]">
              Illustrative rule (unvalidated demo parameters)
            </p>
            <p className="mt-1 text-[#334b4a]">
              First 4 eligible weeks set personal baseline B ={" "}
              {analysis.baseline !== null ? `${analysis.baseline}%` : "not yet available"}. For each
              subsequent eligible week, running sum S = max(0, previous S + B − observed − 3),
              threshold = 15. A single week dip is never labelled sustained; at least two consecutive
              adverse weeks and S ≥ 15 are required. Nothing here creates a request or shares data.
            </p>
            <div className="mt-3 overflow-x-auto rounded-[10px] border border-[#d5e0dd] bg-white">
              <table className="w-full min-w-[520px] text-left text-xs">
                <thead className="bg-[#f6f8f7] font-semibold uppercase text-[#123b3b]">
                  <tr>
                    <th className="px-3 py-2">Week</th>
                    <th className="px-3 py-2">Observed</th>
                    <th className="px-3 py-2">Prev S</th>
                    <th className="px-3 py-2">Next S</th>
                    <th className="px-3 py-2">Step detail</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e3ece9]">
                  {analysis.steps.map((step) => (
                    <tr key={step.week}>
                      <td className="px-3 py-2 font-medium">{step.weekLabel}</td>
                      <td className="px-3 py-2">
                        {step.observed !== null ? `${step.observed}%` : "—"}
                      </td>
                      <td className="px-3 py-2">{step.previousS}</td>
                      <td className="px-3 py-2 font-semibold text-[#123b3b]">{step.nextS}</td>
                      <td className="px-3 py-2">{step.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
