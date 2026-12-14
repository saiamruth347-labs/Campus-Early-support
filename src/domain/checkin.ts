import type { CheckInEntry, CheckInScale } from "./types";

export type CheckInItemKey =
  | "stress"
  | "overwhelm"
  | "connection"
  | "routine"
  | "financialStrain";

export interface CheckInQuestionMeta {
  key: CheckInItemKey;
  label: string;
  prompt: string;
  directionHint: string;
  optionalNote: string;
  positiveWhen: "lower" | "higher";
}

export const CHECK_IN_QUESTIONS: CheckInQuestionMeta[] = [
  {
    key: "stress",
    label: "Stress",
    prompt: "How high has your stress felt this week?",
    directionHint: "Lower means less stress; Higher means more stress.",
    optionalNote: "Private to you.",
    positiveWhen: "lower",
  },
  {
    key: "overwhelm",
    label: "Overwhelm",
    prompt: "How overloaded have tasks and deadlines felt?",
    directionHint: "Lower means manageable; Higher means more overloaded.",
    optionalNote: "Private to you.",
    positiveWhen: "lower",
  },
  {
    key: "connection",
    label: "Connection",
    prompt: "How connected have you felt to peers or campus life?",
    directionHint: "Lower means less connected; Higher means more connected.",
    optionalNote: "Different direction from stress.",
    positiveWhen: "higher",
  },
  {
    key: "routine",
    label: "Routine",
    prompt: "How steady has your daily sleep, meals, and study routine felt?",
    directionHint: "Lower means less steady; Higher means steadier routine.",
    optionalNote: "Different direction from stress.",
    positiveWhen: "higher",
  },
  {
    key: "financialStrain",
    label: "Financial strain (optional)",
    prompt: "How much financial or travel cost pressure have you felt this week?",
    directionHint: "Lower means less strain; Higher means more strain. Skip anytime.",
    optionalNote: "Always private. Never inferred from other signals.",
    positiveWhen: "lower",
  },
];

export function isCompleteCheckIn(entry: CheckInEntry): boolean {
  return (
    entry.stress !== null &&
    entry.overwhelm !== null &&
    entry.connection !== null &&
    entry.routine !== null &&
    entry.financialStrain !== null
  );
}

export function isStableCheckIn(entry: CheckInEntry): boolean {
  if (!isCompleteCheckIn(entry)) {
    return false;
  }
  const stressOk = entry.stress !== "high";
  const overwhelmOk = entry.overwhelm !== "high";
  const financialOk = entry.financialStrain !== "high";
  const connectionOk = entry.connection !== "low";
  const routineOk = entry.routine !== "low";
  return stressOk && overwhelmOk && financialOk && connectionOk && routineOk;
}

export function shouldUseShortCheckInForm(
  entries: CheckInEntry[],
  currentWeek: number,
  studentRequestedAllFive: boolean
): boolean {
  if (studentRequestedAllFive) {
    return false;
  }
  const priorEntries = [...entries]
    .filter((e) => e.week < currentWeek)
    .sort((a, b) => b.week - a.week);
  if (priorEntries.length < 2) {
    return false;
  }
  return isStableCheckIn(priorEntries[0]!) && isStableCheckIn(priorEntries[1]!);
}

export interface ItemSelfReportTrend {
  key: CheckInItemKey;
  label: string;
  earlierCount: number;
  latestWeek: number | null;
  latestValue: CheckInScale | null;
  earlierMedian: CheckInScale | null;
  direction: "unchanged" | "increased" | "decreased" | "insufficient";
  summary: string;
}

const SCALE_ORDER: Record<CheckInScale, number> = {
  low: 1,
  medium: 2,
  high: 3,
};

const ORDER_TO_SCALE: Record<number, CheckInScale> = {
  1: "low",
  2: "medium",
  3: "high",
};

export function computeSelfReportTrends(entries: CheckInEntry[]): ItemSelfReportTrend[] {
  const sorted = [...entries].sort((a, b) => a.week - b.week);

  return CHECK_IN_QUESTIONS.map((meta) => {
    const valid = sorted
      .filter((e) => e[meta.key] !== null)
      .map((e) => ({
        week: e.week,
        value: e[meta.key] as CheckInScale,
      }));

    if (valid.length < 5) {
      return {
        key: meta.key,
        label: meta.label,
        earlierCount: Math.max(0, valid.length - 1),
        latestWeek: valid.length > 0 ? valid[valid.length - 1]!.week : null,
        latestValue: valid.length > 0 ? valid[valid.length - 1]!.value : null,
        earlierMedian: null,
        direction: "insufficient",
        summary: `Needs at least 4 earlier answered weeks and 1 later week (${valid.length}/5 answered).`,
      };
    }

    const earlier = valid.slice(0, valid.length - 1);
    const latest = valid[valid.length - 1]!;
    const sortedEarlierRanks = earlier
      .map((item) => SCALE_ORDER[item.value])
      .sort((a, b) => a - b);
    const midIndex = Math.floor(sortedEarlierRanks.length / 2);
    const medianRank = sortedEarlierRanks[midIndex] ?? 2;
    const earlierMedian = ORDER_TO_SCALE[medianRank] ?? "medium";
    const latestRank = SCALE_ORDER[latest.value];

    let direction: ItemSelfReportTrend["direction"] = "unchanged";
    if (latestRank > medianRank) {
      direction = "increased";
    } else if (latestRank < medianRank) {
      direction = "decreased";
    }

    return {
      key: meta.key,
      label: meta.label,
      earlierCount: earlier.length,
      latestWeek: latest.week,
      latestValue: latest.value,
      earlierMedian,
      direction,
      summary: `Week ${latest.week} is ${latest.value} compared with earlier median ${earlierMedian} (${earlier.length} earlier weeks).`,
    };
  });
}
