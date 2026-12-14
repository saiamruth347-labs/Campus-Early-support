import type { AttendanceObservation } from "./types";

export interface CsvPreviewRow {
  rowNumber: number;
  studentRef: string;
  week: number | null;
  weekStart: string;
  scheduledSessions: number | null;
  attendedSessions: number | null;
  computedPct: number | null;
  eligibility: AttendanceObservation["eligibility"] | null;
  error: string | null;
}

export interface CsvParseResult {
  headerError: string | null;
  rows: CsvPreviewRow[];
  validObservations: AttendanceObservation[];
}

const ALLOWED_HEADERS = [
  "student_ref",
  "week",
  "week_start",
  "scheduled_sessions",
  "attended_sessions",
];

function startsWithFormulaPrefix(value: string): boolean {
  const trimmed = value.trim();
  return (
    trimmed.startsWith("=") ||
    trimmed.startsWith("+") ||
    trimmed.startsWith("-") ||
    trimmed.startsWith("@")
  );
}

export function parseAttendanceCsv(
  csvText: string,
  targetStudentId: string,
  expectedStudentRef: string
): CsvParseResult {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length < 2) {
    return {
      headerError: "Provide a header row and at least one weekly observation row.",
      rows: [],
      validObservations: [],
    };
  }

  const headers = lines[0]!.split(",").map((h) => h.trim().toLowerCase());
  const unknownHeaders = headers.filter((h) => !ALLOWED_HEADERS.includes(h));
  if (unknownHeaders.length > 0) {
    return {
      headerError: `Rejected disallowed or sensitive column(s): ${unknownHeaders.join(", ")}. Allowed columns: ${ALLOWED_HEADERS.join(", ")}.`,
      rows: [],
      validObservations: [],
    };
  }

  for (const required of ALLOWED_HEADERS) {
    if (!headers.includes(required)) {
      return {
        headerError: `Missing required column "${required}". Expected: ${ALLOWED_HEADERS.join(", ")}.`,
        rows: [],
        validObservations: [],
      };
    }
  }

  const colIndex = new Map<string, number>();
  headers.forEach((h, idx) => colIndex.set(h, idx));

  const seenWeeks = new Set<number>();
  const rows: CsvPreviewRow[] = [];
  const validObservations: AttendanceObservation[] = [];

  for (let i = 1; i < lines.length; i += 1) {
    const cells = lines[i]!.split(",").map((c) => c.trim());
    const rowNumber = i + 1;

    if (cells.some((cell) => startsWithFormulaPrefix(cell))) {
      rows.push({
        rowNumber,
        studentRef: cells[colIndex.get("student_ref")!] ?? "",
        week: null,
        weekStart: cells[colIndex.get("week_start")!] ?? "",
        scheduledSessions: null,
        attendedSessions: null,
        computedPct: null,
        eligibility: null,
        error: "Rejected potential spreadsheet formula (=, +, -, @ prefix).",
      });
      continue;
    }

    const studentRef = cells[colIndex.get("student_ref")!] ?? "";
    const weekRaw = cells[colIndex.get("week")!] ?? "";
    const weekStart = cells[colIndex.get("week_start")!] ?? "";
    const scheduledRaw = cells[colIndex.get("scheduled_sessions")!] ?? "";
    const attendedRaw = cells[colIndex.get("attended_sessions")!] ?? "";

    const week = Number(weekRaw);
    const scheduled = Number(scheduledRaw);
    const attended = Number(attendedRaw);

    if (studentRef !== expectedStudentRef) {
      rows.push({
        rowNumber,
        studentRef,
        week: Number.isInteger(week) ? week : null,
        weekStart,
        scheduledSessions: Number.isInteger(scheduled) ? scheduled : null,
        attendedSessions: Number.isInteger(attended) ? attended : null,
        computedPct: null,
        eligibility: null,
        error: `Student reference must match active synthetic reference (${expectedStudentRef}).`,
      });
      continue;
    }

    if (!Number.isInteger(week) || week < 1 || week > 52) {
      rows.push({
        rowNumber,
        studentRef,
        week: null,
        weekStart,
        scheduledSessions: null,
        attendedSessions: null,
        computedPct: null,
        eligibility: null,
        error: "Week must be an integer between 1 and 52.",
      });
      continue;
    }

    if (seenWeeks.has(week)) {
      rows.push({
        rowNumber,
        studentRef,
        week,
        weekStart,
        scheduledSessions: null,
        attendedSessions: null,
        computedPct: null,
        eligibility: null,
        error: `Duplicate week ${week} in CSV upload.`,
      });
      continue;
    }
    seenWeeks.add(week);

    if (!/^\d{4}-\d{2}-\d{2}$/.test(weekStart) || Number.isNaN(Date.parse(`${weekStart}T00:00:00Z`))) {
      rows.push({
        rowNumber,
        studentRef,
        week,
        weekStart,
        scheduledSessions: null,
        attendedSessions: null,
        computedPct: null,
        eligibility: null,
        error: "week_start must be a valid YYYY-MM-DD date.",
      });
      continue;
    }

    if (
      !Number.isInteger(scheduled) ||
      scheduled < 0 ||
      !Number.isInteger(attended) ||
      attended < 0
    ) {
      rows.push({
        rowNumber,
        studentRef,
        week,
        weekStart,
        scheduledSessions: null,
        attendedSessions: null,
        computedPct: null,
        eligibility: null,
        error: "scheduled_sessions and attended_sessions must be nonnegative integers.",
      });
      continue;
    }

    if (attended > scheduled) {
      rows.push({
        rowNumber,
        studentRef,
        week,
        weekStart,
        scheduledSessions: scheduled,
        attendedSessions: attended,
        computedPct: null,
        eligibility: null,
        error: "attended_sessions cannot exceed scheduled_sessions.",
      });
      continue;
    }

    const eligibility: AttendanceObservation["eligibility"] =
      scheduled === 0 ? "no_scheduled_classes" : "eligible";
    const computedPct =
      scheduled === 0 ? null : Math.round((attended / scheduled) * 100);

    rows.push({
      rowNumber,
      studentRef,
      week,
      weekStart,
      scheduledSessions: scheduled,
      attendedSessions: attended,
      computedPct,
      eligibility,
      error: null,
    });

    validObservations.push({
      sourceEventId: `csv-${targetStudentId}-w${week}-${weekStart}`,
      studentId: targetStudentId,
      week,
      weekLabel: `Week ${week}`,
      weekStartIso: `${weekStart}T04:30:00.000Z`,
      metric: "attendance_pct",
      value: computedPct,
      scheduledSessions: scheduled,
      attendedSessions: scheduled === 0 ? null : attended,
      source: "student_csv",
      eligibility,
    });
  }

  return {
    headerError: null,
    rows,
    validObservations,
  };
}
