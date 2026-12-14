import type { AttendanceAnalysis } from "./attendance";
import type { ItemSelfReportTrend } from "./checkin";
import type { AttendanceObservation, CheckInEntry, SupportCase } from "./types";

export type EvidenceStrengthLabel =
  | "Insufficient evidence"
  | "Weak evidence"
  | "Moderate evidence"
  | "Strong evidence";

export interface EvidenceRow {
  source: string;
  week: number;
  weekLabel: string;
  valueLabel: string;
  baselineLabel: string;
  direction: string;
  caveat: string;
}

export interface TrendSinceRequestSummary {
  caseReference: string;
  requestWeek: number;
  beforeObservations: { weekLabel: string; value: number }[];
  afterObservations: { weekLabel: string; value: number | null; missing: boolean }[];
  note: string;
}

export interface EvidenceSummary {
  confidenceLabel: EvidenceStrengthLabel;
  confidenceRuleNote: string;
  observations: EvidenceRow[];
  observedFacts: string[];
  unknowns: string[];
  alternativeExplanations: string[];
  overlapNote: string | null;
  trendSinceRequests: TrendSinceRequestSummary[];
}

export function buildEvidenceSummary(params: {
  hasLmsConsent: boolean;
  observations: AttendanceObservation[];
  analysis: AttendanceAnalysis;
  checkIns: CheckInEntry[];
  checkInTrends: ItemSelfReportTrend[];
  studentCases: SupportCase[];
}): EvidenceSummary {
  const {
    hasLmsConsent,
    observations,
    analysis,
    checkIns,
    checkInTrends,
    studentCases,
  } = params;

  const rows: EvidenceRow[] = [];
  if (hasLmsConsent) {
    const ordered = [...observations].sort((a, b) => a.week - b.week);
    for (const obs of ordered) {
      const valueLabel =
        obs.eligibility === "eligible" && obs.value !== null
          ? `${obs.value}%`
          : obs.eligibility.replace(/_/g, " ");
      let direction = "Baseline period";
      if (analysis.baseline !== null && !analysis.baselineWeeksUsed.includes(obs.week)) {
        if (obs.eligibility !== "eligible" || obs.value === null) {
          direction = "Not comparable (missing or excluded)";
        } else if (obs.value < analysis.baseline - 3) {
          direction = `${Math.round((analysis.baseline - obs.value) * 10) / 10} pp below baseline`;
        } else if (obs.value > analysis.baseline + 3) {
          direction = `${Math.round((obs.value - analysis.baseline) * 10) / 10} pp above baseline`;
        } else {
          direction = "Within 3 pp of baseline";
        }
      }
      rows.push({
        source: obs.source === "student_csv" ? "Student CSV" : "Campus LMS (Simulation)",
        week: obs.week,
        weekLabel: obs.weekLabel,
        valueLabel,
        baselineLabel: analysis.baseline !== null ? `${analysis.baseline}%` : "Pending",
        direction,
        caveat:
          obs.eligibility === "eligible"
            ? analysis.limitedContinuity && analysis.gapWeeks.some((g) => g < obs.week)
              ? "After missing week gap"
              : "Scheduled sessions recorded"
            : "Excluded from baseline and running sum",
      });
    }
  }

  const nonFinancialChangedTrends = checkInTrends.filter(
    (t) =>
      t.key !== "financialStrain" &&
      (t.direction === "increased" || t.direction === "decreased")
  );
  const hasAttendanceShift =
    hasLmsConsent &&
    (analysis.status === "Sustained change" || analysis.status === "Possible change");

  let confidenceLabel: EvidenceStrengthLabel = "Insufficient evidence";
  let confidenceRuleNote =
    "Illustrative label describing available evidence only, never a personal probability.";

  if (!hasLmsConsent && checkIns.length === 0) {
    confidenceLabel = "Insufficient evidence";
    confidenceRuleNote =
      "No consented attendance stream or weekly check-in history is connected. Support remains fully available.";
  } else if (hasLmsConsent && analysis.status === "Insufficient evidence") {
    confidenceLabel = "Insufficient evidence";
    confidenceRuleNote =
      "Fewer than 4 baseline weeks and 1 follow-up week are available in the consented attendance stream.";
  } else if (
    hasLmsConsent &&
    analysis.status === "Sustained change" &&
    nonFinancialChangedTrends.length > 0
  ) {
    confidenceLabel = "Strong evidence";
    confidenceRuleNote =
      "Repeated, time-aligned observations appear across two independent consented sources (attendance and self-report). Illustrative only.";
  } else if (
    hasLmsConsent &&
    (analysis.status === "Sustained change" || analysis.status === "No sustained change")
  ) {
    confidenceLabel = "Moderate evidence";
    confidenceRuleNote =
      "Repeated weekly observations come from one consented source (attendance).";
  } else if (hasAttendanceShift || nonFinancialChangedTrends.length > 0) {
    confidenceLabel = "Weak evidence";
    confidenceRuleNote =
      "Only preliminary or single-week directional observations are available so far.";
  } else {
    confidenceLabel = "Insufficient evidence";
  }

  const observedFacts: string[] = [];
  if (hasLmsConsent && analysis.baseline !== null && analysis.latestObservation) {
    observedFacts.push(
      `Personal baseline across weeks ${analysis.baselineWeeksUsed.join(", ")} is ${analysis.baseline}%.`
    );
    observedFacts.push(
      `Latest eligible observation (${analysis.latestObservation.weekLabel}) is ${analysis.latestObservation.value}%.`
    );
    if (analysis.possibleOnsetWeek !== null) {
      observedFacts.push(
        `Running calculation first became positive at week ${analysis.possibleOnsetWeek}; threshold crossing occurred at ${analysis.firstCrossingWeek ? `week ${analysis.firstCrossingWeek}` : "none yet"}.`
      );
    }
    if (analysis.limitedContinuity) {
      observedFacts.push(
        `Missing week gap(s) at week ${analysis.gapWeeks.join(", ")} reset the running sum.`
      );
    }
  } else {
    observedFacts.push("No attendance observations are currently connected.");
  }

  for (const trend of nonFinancialChangedTrends) {
    observedFacts.push(`Private check-in item "${trend.label}": ${trend.summary}`);
  }

  const unknowns: string[] = [
    "Attendance percentages alone do not show whether classes were rescheduled or moved.",
    "The system has no timetable, commuting, caregiving, or medical context unless you share it.",
    "Recording delays or unmarked sessions in an LMS feed cannot be distinguished from absences without verification.",
  ];

  const alternativeExplanations: string[] = [
    "A timetable or lab batch change could alter recorded attendance in those weeks.",
    "Temporary travel, caring duties, or illness at home may reduce attendance for a short period.",
    "Course faculty upload delays can temporarily leave an eligible week incomplete.",
  ];

  let overlapNote: string | null = null;
  if (hasLmsConsent && analysis.possibleOnsetWeek !== null && checkIns.length > 0) {
    const overlappingCheckIns = checkIns.filter(
      (c) =>
        c.week >= (analysis.possibleOnsetWeek ?? 99) &&
        (c.stress === "high" || c.overwhelm === "high" || c.routine === "low" || c.connection === "low")
    );
    if (overlappingCheckIns.length > 0) {
      overlapNote = `These changes happened in the same weeks (weeks ${overlappingCheckIns
        .map((c) => c.week)
        .join(", ")}). Co-occurrence does not establish cause.`;
    }
  }

  const trendSinceRequests: TrendSinceRequestSummary[] = [];
  if (hasLmsConsent && observations.length > 0) {
    const eligibleObs = observations
      .filter((o) => o.eligibility === "eligible" && o.value !== null)
      .sort((a, b) => a.week - b.week);

    for (const c of studentCases) {
      const openedMs = Date.parse(c.openedAt);
      const before = eligibleObs.filter((o) => Date.parse(o.weekStartIso) < openedMs);
      const after = observations
        .filter((o) => Date.parse(o.weekStartIso) >= openedMs)
        .sort((a, b) => a.week - b.week);

      if (before.length >= 1 && after.some((a) => a.eligibility === "eligible" && a.value !== null)) {
        const requestWeek = before[before.length - 1]!.week;
        trendSinceRequests.push({
          caseReference: c.reference,
          requestWeek,
          beforeObservations: before.slice(-2).map((o) => ({
            weekLabel: o.weekLabel,
            value: o.value!,
          })),
          afterObservations: after.map((o) => ({
            weekLabel: o.weekLabel,
            value: o.eligibility === "eligible" ? o.value : null,
            missing: o.eligibility !== "eligible" || o.value === null,
          })),
          note: "Observed dates before and after request submission. A change after a request does not prove the request caused recovery.",
        });
      }
    }
  }

  return {
    confidenceLabel,
    confidenceRuleNote,
    observations: rows,
    observedFacts,
    unknowns,
    alternativeExplanations,
    overlapNote,
    trendSinceRequests,
  };
}
