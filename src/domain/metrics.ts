import type { DeskId, FeedbackRecord, SupportCase } from "./types";
import { isCaseOverdue } from "./workflow";

export interface DeskMetricRow {
  deskId: DeskId;
  distinctStudents: number;
  caseCount: number;
  suppressed: boolean;
  suppressionReason?: string;
  medianFirstResponseHours: number | null;
  overdueRatePct: number | null;
  reopenRatePct: number | null;
  confirmedHelpPct: number | null;
}

export interface OperationalMetricsReport {
  suppressedOverall: boolean;
  suppressionNotice: string | null;
  distinctStudents: number;
  totalCases: number;
  acknowledgedCount: number;
  medianFirstResponseHours: number | null;
  activeCount: number;
  overdueActiveCount: number;
  overdueActiveRatePct: number | null;
  feedbackReachedCount: number;
  reopenedDistinctCount: number;
  reopenRatePct: number | null;
  answeredFeedbackCount: number;
  yesFeedbackCount: number;
  confirmedHelpRatePct: number | null;
  feedbackResponseRatePct: number | null;
  deskBreakdown: DeskMetricRow[];
}

const MINIMUM_CELL_STUDENTS = 5;

function computeMedian(values: number[]): number | null {
  if (values.length === 0) {
    return null;
  }
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) {
    return Math.round(sorted[mid]! * 10) / 10;
  }
  return Math.round(((sorted[mid - 1]! + sorted[mid]!) / 2) * 10) / 10;
}

function pct(numerator: number, denominator: number): number | null {
  if (denominator <= 0) {
    return null;
  }
  return Math.round((numerator / denominator) * 1000) / 10;
}

export function computeOperationalMetrics(params: {
  cases: SupportCase[];
  feedbacks: FeedbackRecord[];
  nowIso: string;
}): OperationalMetricsReport {
  const { cases, feedbacks, nowIso } = params;
  const visibleCases = cases.filter((c) => !c.isHabitRestricted);
  const visibleCaseIds = new Set(visibleCases.map((c) => c.id));
  const visibleFeedbacks = feedbacks.filter((f) => visibleCaseIds.has(f.caseId));

  const distinctStudents = new Set(visibleCases.map((c) => c.studentId)).size;

  if (distinctStudents < MINIMUM_CELL_STUDENTS) {
    return {
      suppressedOverall: true,
      suppressionNotice: `Aggregate metrics suppressed: only ${distinctStudents} distinct student${distinctStudents === 1 ? "" : "s"} present (minimum ${MINIMUM_CELL_STUDENTS} required to prevent re-identification).`,
      distinctStudents,
      totalCases: visibleCases.length,
      acknowledgedCount: 0,
      medianFirstResponseHours: null,
      activeCount: 0,
      overdueActiveCount: 0,
      overdueActiveRatePct: null,
      feedbackReachedCount: 0,
      reopenedDistinctCount: 0,
      reopenRatePct: null,
      answeredFeedbackCount: 0,
      yesFeedbackCount: 0,
      confirmedHelpRatePct: null,
      feedbackResponseRatePct: null,
      deskBreakdown: [],
    };
  }

  const responseHours: number[] = [];
  for (const c of visibleCases) {
    if (c.firstResponseAt) {
      const hrs =
        (Date.parse(c.firstResponseAt) - Date.parse(c.openedAt)) / (1000 * 60 * 60);
      if (hrs >= 0) {
        responseHours.push(hrs);
      }
    }
  }

  const activeCases = visibleCases.filter((c) => c.state !== "Confirmed and closed");
  const overdueActiveCount = activeCases.filter((c) => isCaseOverdue(c, nowIso)).length;

  const feedbackReachedCases = visibleCases.filter((c) => c.resolutionVersion > 0);
  const reopenedDistinctCount = feedbackReachedCases.filter(
    (c) => c.reopenedCount > 0
  ).length;

  const yesFeedbackCount = visibleFeedbacks.filter((f) => f.answer === "Yes").length;

  const desks = Array.from(new Set(visibleCases.map((c) => c.deskId))) as DeskId[];
  const rawRows: DeskMetricRow[] = desks.map((deskId) => {
    const deskCases = visibleCases.filter((c) => c.deskId === deskId);
    const deskStudents = new Set(deskCases.map((c) => c.studentId)).size;
    const deskCaseIds = new Set(deskCases.map((c) => c.id));
    const deskFeedbacks = visibleFeedbacks.filter((f) => deskCaseIds.has(f.caseId));
    const deskResponseHours = deskCases
      .filter((c) => c.firstResponseAt !== null)
      .map(
        (c) =>
          (Date.parse(c.firstResponseAt!) - Date.parse(c.openedAt)) / (1000 * 60 * 60)
      )
      .filter((h) => h >= 0);

    const deskActive = deskCases.filter((c) => c.state !== "Confirmed and closed");
    const deskOverdue = deskActive.filter((c) => isCaseOverdue(c, nowIso)).length;
    const deskReached = deskCases.filter((c) => c.resolutionVersion > 0);
    const deskReopened = deskReached.filter((c) => c.reopenedCount > 0).length;
    const deskYes = deskFeedbacks.filter((f) => f.answer === "Yes").length;

    const tooSmall = deskStudents < MINIMUM_CELL_STUDENTS;
    return {
      deskId,
      distinctStudents: tooSmall ? 0 : deskStudents,
      caseCount: tooSmall ? 0 : deskCases.length,
      suppressed: tooSmall,
      suppressionReason: tooSmall
        ? `Suppressed (< ${MINIMUM_CELL_STUDENTS} distinct students)`
        : undefined,
      medianFirstResponseHours: tooSmall ? null : computeMedian(deskResponseHours),
      overdueRatePct: tooSmall ? null : pct(deskOverdue, deskActive.length),
      reopenRatePct: tooSmall ? null : pct(deskReopened, deskReached.length),
      confirmedHelpPct: tooSmall ? null : pct(deskYes, deskFeedbacks.length),
    };
  });

  const suppressedIndices = rawRows
    .map((r, idx) => (r.suppressed ? idx : -1))
    .filter((idx) => idx >= 0);

  if (suppressedIndices.length === 1 && rawRows.length > 1) {
    let smallestVisibleIdx = -1;
    let smallestCount = Number.POSITIVE_INFINITY;
    for (let i = 0; i < rawRows.length; i += 1) {
      if (!rawRows[i]!.suppressed && rawRows[i]!.distinctStudents < smallestCount) {
        smallestCount = rawRows[i]!.distinctStudents;
        smallestVisibleIdx = i;
      }
    }
    if (smallestVisibleIdx >= 0) {
      rawRows[smallestVisibleIdx] = {
        ...rawRows[smallestVisibleIdx]!,
        distinctStudents: 0,
        caseCount: 0,
        suppressed: true,
        suppressionReason: "Complementary suppression applied to protect small cell",
        medianFirstResponseHours: null,
        overdueRatePct: null,
        reopenRatePct: null,
        confirmedHelpPct: null,
      };
    }
  }

  return {
    suppressedOverall: false,
    suppressionNotice: null,
    distinctStudents,
    totalCases: visibleCases.length,
    acknowledgedCount: responseHours.length,
    medianFirstResponseHours: computeMedian(responseHours),
    activeCount: activeCases.length,
    overdueActiveCount,
    overdueActiveRatePct: pct(overdueActiveCount, activeCases.length),
    feedbackReachedCount: feedbackReachedCases.length,
    reopenedDistinctCount,
    reopenRatePct: pct(reopenedDistinctCount, feedbackReachedCases.length),
    answeredFeedbackCount: visibleFeedbacks.length,
    yesFeedbackCount,
    confirmedHelpRatePct: pct(yesFeedbackCount, visibleFeedbacks.length),
    feedbackResponseRatePct: pct(visibleFeedbacks.length, feedbackReachedCases.length),
    deskBreakdown: rawRows,
  };
}
