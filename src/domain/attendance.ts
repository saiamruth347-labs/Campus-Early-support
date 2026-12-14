import type { AttendanceObservation } from "./types";

export interface AttendanceParams {
  baselineWeeks: number;
  slack: number;
  threshold: number;
  recoveryTolerance: number;
  recoveryConsecutive: number;
}

export const DEFAULT_ATTENDANCE_PARAMS: AttendanceParams = {
  baselineWeeks: 4,
  slack: 3,
  threshold: 15,
  recoveryTolerance: 3,
  recoveryConsecutive: 2,
};

export type AttendanceStatusLabel =
  | "Insufficient evidence"
  | "No sustained change"
  | "Possible change"
  | "Sustained change"
  | "Recovering";

export interface AttendanceStepDetail {
  week: number;
  weekLabel: string;
  observed: number | null;
  eligibility: AttendanceObservation["eligibility"];
  phase: "baseline" | "followup" | "excluded" | "gap";
  previousS: number;
  delta: number | null;
  nextS: number;
  note: string;
}

export interface HistoricalEpisode {
  onsetWeek: number | null;
  firstCrossingWeek: number | null;
  peakS: number;
  recoveredAtWeek: number;
}

export interface AttendanceAnalysis {
  status: AttendanceStatusLabel;
  baseline: number | null;
  baselineWeeksUsed: number[];
  latestObservation: { week: number; weekLabel: string; value: number } | null;
  deltaFromBaseline: number | null;
  currentS: number;
  possibleOnsetWeek: number | null;
  firstCrossingWeek: number | null;
  limitedContinuity: boolean;
  gapWeeks: number[];
  excludedCount: number;
  invalidRejectedCount: number;
  deduplicatedCount: number;
  consecutiveAdverseWeeks: number;
  historicalEpisodes: HistoricalEpisode[];
  steps: AttendanceStepDetail[];
  plainExplanation: string;
  chartPoints: {
    week: number;
    weekLabel: string;
    value: number | null;
    baseline: number | null;
    isGap: boolean;
    isOnset: boolean;
    isCrossing: boolean;
  }[];
}

export function analyzeAttendance(
  rawObservations: AttendanceObservation[],
  params: AttendanceParams = DEFAULT_ATTENDANCE_PARAMS
): AttendanceAnalysis {
  const seenIds = new Set<string>();
  let deduplicatedCount = 0;
  let invalidRejectedCount = 0;
  let excludedCount = 0;

  const uniqueObs: AttendanceObservation[] = [];
  for (const obs of rawObservations) {
    if (seenIds.has(obs.sourceEventId)) {
      deduplicatedCount += 1;
      continue;
    }
    seenIds.add(obs.sourceEventId);
    if (
      obs.value !== null &&
      (Number.isNaN(obs.value) || !Number.isFinite(obs.value) || obs.value < 0 || obs.value > 100)
    ) {
      invalidRejectedCount += 1;
      continue;
    }
    uniqueObs.push(obs);
  }

  uniqueObs.sort((a, b) => a.week - b.week);

  const byWeek = new Map<number, AttendanceObservation>();
  for (const obs of uniqueObs) {
    if (!byWeek.has(obs.week)) {
      byWeek.set(obs.week, obs);
    } else {
      const existing = byWeek.get(obs.week)!;
      if (existing.eligibility !== "eligible" && obs.eligibility === "eligible") {
        byWeek.set(obs.week, obs);
      }
      deduplicatedCount += 1;
    }
  }

  const ordered = Array.from(byWeek.values()).sort((a, b) => a.week - b.week);
  const eligibleObs = ordered.filter(
    (o) => o.eligibility === "eligible" && o.value !== null
  );

  for (const obs of ordered) {
    if (obs.eligibility === "holiday" || obs.eligibility === "no_scheduled_classes") {
      excludedCount += 1;
    }
  }

  const steps: AttendanceStepDetail[] = [];

  if (eligibleObs.length < params.baselineWeeks) {
    for (const obs of ordered) {
      steps.push({
        week: obs.week,
        weekLabel: obs.weekLabel,
        observed: obs.eligibility === "eligible" ? obs.value : null,
        eligibility: obs.eligibility,
        phase: obs.eligibility === "eligible" ? "baseline" : "excluded",
        previousS: 0,
        delta: null,
        nextS: 0,
        note:
          obs.eligibility === "eligible"
            ? `Baseline candidate (${obs.value}%)`
            : `Excluded (${obs.eligibility.replace(/_/g, " ")})`,
      });
    }
    const latest = eligibleObs.length > 0 ? eligibleObs[eligibleObs.length - 1]! : null;
    return {
      status: "Insufficient evidence",
      baseline: null,
      baselineWeeksUsed: eligibleObs.map((o) => o.week),
      latestObservation: latest
        ? { week: latest.week, weekLabel: latest.weekLabel, value: latest.value! }
        : null,
      deltaFromBaseline: null,
      currentS: 0,
      possibleOnsetWeek: null,
      firstCrossingWeek: null,
      limitedContinuity: false,
      gapWeeks: [],
      excludedCount,
      invalidRejectedCount,
      deduplicatedCount,
      consecutiveAdverseWeeks: 0,
      historicalEpisodes: [],
      steps,
      plainExplanation: `Only ${eligibleObs.length} usable week${eligibleObs.length === 1 ? "" : "s"} recorded so far. At least ${params.baselineWeeks} baseline weeks and 1 follow-up week are needed before comparing against a personal pattern. Support is still available right away.`,
      chartPoints: ordered.map((o) => ({
        week: o.week,
        weekLabel: o.weekLabel,
        value: o.eligibility === "eligible" ? o.value : null,
        baseline: null,
        isGap: o.eligibility !== "eligible" || o.value === null,
        isOnset: false,
        isCrossing: false,
      })),
    };
  }

  const baselineSlice = eligibleObs.slice(0, params.baselineWeeks);
  const baselineSum = baselineSlice.reduce((acc, o) => acc + (o.value ?? 0), 0);
  const baseline = Math.round((baselineSum / params.baselineWeeks) * 10) / 10;
  const baselineWeeksUsed = baselineSlice.map((o) => o.week);
  const lastBaselineWeek = baselineSlice[baselineSlice.length - 1]!.week;

  const followUpEligible = eligibleObs.slice(params.baselineWeeks);
  if (followUpEligible.length === 0) {
    for (const obs of ordered) {
      steps.push({
        week: obs.week,
        weekLabel: obs.weekLabel,
        observed: obs.eligibility === "eligible" ? obs.value : null,
        eligibility: obs.eligibility,
        phase: baselineWeeksUsed.includes(obs.week) ? "baseline" : "excluded",
        previousS: 0,
        delta: null,
        nextS: 0,
        note: baselineWeeksUsed.includes(obs.week)
          ? `Baseline week (${obs.value}%)`
          : `Excluded (${obs.eligibility.replace(/_/g, " ")})`,
      });
    }
    const latest = baselineSlice[baselineSlice.length - 1]!;
    return {
      status: "Insufficient evidence",
      baseline,
      baselineWeeksUsed,
      latestObservation: {
        week: latest.week,
        weekLabel: latest.weekLabel,
        value: latest.value!,
      },
      deltaFromBaseline: 0,
      currentS: 0,
      possibleOnsetWeek: null,
      firstCrossingWeek: null,
      limitedContinuity: false,
      gapWeeks: [],
      excludedCount,
      invalidRejectedCount,
      deduplicatedCount,
      consecutiveAdverseWeeks: 0,
      historicalEpisodes: [],
      steps,
      plainExplanation: `Personal baseline is ${baseline}% from ${params.baselineWeeks} weeks. At least 1 follow-up week is needed to compare changes.`,
      chartPoints: ordered.map((o) => ({
        week: o.week,
        weekLabel: o.weekLabel,
        value: o.eligibility === "eligible" ? o.value : null,
        baseline,
        isGap: o.eligibility !== "eligible" || o.value === null,
        isOnset: false,
        isCrossing: false,
      })),
    };
  }

  let s = 0;
  let consecutiveAdverse = 0;
  let recoveryStreak = 0;
  let activeSustained = false;
  let inRecoveryDisplay = false;
  let possibleOnsetWeek: number | null = null;
  let firstCrossingWeek: number | null = null;
  let peakS = 0;
  let limitedContinuity = false;
  const gapWeeks: number[] = [];
  const historicalEpisodes: HistoricalEpisode[] = [];

  const minWeek = ordered[0]!.week;
  const maxWeek = ordered[ordered.length - 1]!.week;

  for (let w = minWeek; w <= maxWeek; w += 1) {
    const obs = byWeek.get(w);

    if (w <= lastBaselineWeek) {
      if (!obs) {
        steps.push({
          week: w,
          weekLabel: `Week ${w}`,
          observed: null,
          eligibility: "missing",
          phase: "gap",
          previousS: 0,
          delta: null,
          nextS: 0,
          note: "Missing week before baseline completed",
        });
        continue;
      }
      steps.push({
        week: obs.week,
        weekLabel: obs.weekLabel,
        observed: obs.eligibility === "eligible" ? obs.value : null,
        eligibility: obs.eligibility,
        phase: obs.eligibility === "eligible" ? "baseline" : "excluded",
        previousS: 0,
        delta: null,
        nextS: 0,
        note:
          obs.eligibility === "eligible"
            ? `Baseline week (${obs.value}%)`
            : `Excluded (${obs.eligibility.replace(/_/g, " ")})`,
      });
      continue;
    }

    if (!obs || obs.eligibility === "missing" || obs.value === null) {
      limitedContinuity = true;
      gapWeeks.push(w);
      s = 0;
      consecutiveAdverse = 0;
      recoveryStreak = 0;
      possibleOnsetWeek = null;
      firstCrossingWeek = null;
      activeSustained = false;
      inRecoveryDisplay = false;
      steps.push({
        week: w,
        weekLabel: obs?.weekLabel ?? `Week ${w}`,
        observed: null,
        eligibility: "missing",
        phase: "gap",
        previousS: 0,
        delta: null,
        nextS: 0,
        note: "Missing observation: running sum reset to 0 (limited continuity)",
      });
      continue;
    }

    if (obs.eligibility === "holiday" || obs.eligibility === "no_scheduled_classes") {
      steps.push({
        week: obs.week,
        weekLabel: obs.weekLabel,
        observed: null,
        eligibility: obs.eligibility,
        phase: "excluded",
        previousS: s,
        delta: null,
        nextS: s,
        note: `Excluded (${obs.eligibility.replace(/_/g, " ")}) — accumulator preserved at ${s}`,
      });
      continue;
    }

    const observed = obs.value;
    const prevS = s;

    if (activeSustained && observed >= baseline - params.recoveryTolerance) {
      recoveryStreak += 1;
      if (recoveryStreak >= params.recoveryConsecutive) {
        historicalEpisodes.push({
          onsetWeek: possibleOnsetWeek,
          firstCrossingWeek,
          peakS,
          recoveredAtWeek: obs.week,
        });
        s = 0;
        consecutiveAdverse = 0;
        recoveryStreak = 0;
        activeSustained = false;
        inRecoveryDisplay = true;
        possibleOnsetWeek = null;
        firstCrossingWeek = null;
        peakS = 0;
        steps.push({
          week: obs.week,
          weekLabel: obs.weekLabel,
          observed,
          eligibility: obs.eligibility,
          phase: "followup",
          previousS: prevS,
          delta: Math.round((baseline - observed - params.slack) * 10) / 10,
          nextS: 0,
          note: `Observed ${observed}% (>= ${baseline - params.recoveryTolerance}% for ${params.recoveryConsecutive} weeks): episode archived, accumulator reset`,
        });
        continue;
      }
    } else if (observed < baseline - params.recoveryTolerance) {
      recoveryStreak = 0;
    }

    const rawDelta = Math.round((baseline - observed - params.slack) * 10) / 10;
    const nextS = Math.round(Math.max(0, prevS + rawDelta) * 10) / 10;

    if (prevS === 0 && nextS > 0) {
      possibleOnsetWeek = obs.week;
      inRecoveryDisplay = false;
    }
    if (nextS === 0) {
      possibleOnsetWeek = null;
      firstCrossingWeek = null;
      consecutiveAdverse = 0;
      peakS = 0;
      activeSustained = false;
    } else {
      if (rawDelta > 0) {
        consecutiveAdverse += 1;
      } else {
        consecutiveAdverse = 0;
      }
      if (nextS > peakS) {
        peakS = nextS;
      }
      if (firstCrossingWeek === null && nextS >= params.threshold) {
        firstCrossingWeek = obs.week;
      }
      if (nextS >= params.threshold && consecutiveAdverse >= 2) {
        activeSustained = true;
      }
    }

    s = nextS;
    steps.push({
      week: obs.week,
      weekLabel: obs.weekLabel,
      observed,
      eligibility: obs.eligibility,
      phase: "followup",
      previousS: prevS,
      delta: rawDelta,
      nextS,
      note: `max(0, ${prevS} + ${baseline} - ${observed} - ${params.slack}) = ${nextS}`,
    });
  }

  let status: AttendanceStatusLabel = "No sustained change";
  if (activeSustained) {
    status = "Sustained change";
  } else if (inRecoveryDisplay) {
    status = "Recovering";
  } else if (s > 0 || (historicalEpisodes.length > 0 && s > 0)) {
    status = "Possible change";
  }

  const latest = followUpEligible[followUpEligible.length - 1]!;
  const deltaFromBaseline = Math.round((latest.value! - baseline) * 10) / 10;
  const absDrop = Math.round((baseline - latest.value!) * 10) / 10;

  let plainExplanation = "";
  if (status === "Sustained change") {
    plainExplanation = `Your recent attendance is ${latest.value}% compared with your earlier ${baseline}% pattern (${absDrop > 0 ? `${absDrop} percentage points lower` : "unchanged"}). The pattern crossed the illustrative threshold of ${params.threshold} at week ${firstCrossingWeek}, with a possible shift starting around week ${possibleOnsetWeek}. Only you know what is behind this change.`;
  } else if (status === "Possible change") {
    plainExplanation = `Your recent attendance is ${latest.value}% compared with your earlier ${baseline}% pattern. There is preliminary change (running total ${s}), not a sustained multi-week shift.`;
  } else if (status === "Recovering") {
    plainExplanation = `Your recent attendance (${latest.value}%) has returned within ${params.recoveryTolerance} percentage points of your ${baseline}% baseline for two consecutive weeks. Earlier episode history is preserved without active alerts.`;
  } else {
    plainExplanation = `Your recent attendance (${latest.value}%) stays close to your personal baseline of ${baseline}%. No sustained change is active.`;
  }

  if (limitedContinuity) {
    plainExplanation += ` Note: ${gapWeeks.length} missing week${gapWeeks.length === 1 ? "" : "s"} reset the running calculation, so continuity is limited.`;
  }

  const chartPoints: AttendanceAnalysis["chartPoints"] = [];
  for (let w = minWeek; w <= maxWeek; w += 1) {
    const obs = byWeek.get(w);
    const isGap = !obs || obs.eligibility !== "eligible" || obs.value === null;
    chartPoints.push({
      week: w,
      weekLabel: obs?.weekLabel ?? `Week ${w}`,
      value: isGap ? null : obs.value,
      baseline,
      isGap,
      isOnset: possibleOnsetWeek === w,
      isCrossing: firstCrossingWeek === w,
    });
  }

  return {
    status,
    baseline,
    baselineWeeksUsed,
    latestObservation: {
      week: latest.week,
      weekLabel: latest.weekLabel,
      value: latest.value!,
    },
    deltaFromBaseline,
    currentS: s,
    possibleOnsetWeek,
    firstCrossingWeek,
    limitedContinuity,
    gapWeeks,
    excludedCount,
    invalidRejectedCount,
    deduplicatedCount,
    consecutiveAdverseWeeks: consecutiveAdverse,
    historicalEpisodes,
    steps,
    plainExplanation,
    chartPoints,
  };
}
