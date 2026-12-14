export const INITIAL_DEMO_CLOCK_ISO = "2026-12-15T04:30:00.000Z";

export interface DemoClock {
  now(): Date;
  nowIso(): string;
  advanceHours(hours: number): string;
  advanceMinutes(minutes: number): string;
  reset(): string;
}

export function createClock(initialIso: string = INITIAL_DEMO_CLOCK_ISO): DemoClock {
  let currentMs = Date.parse(initialIso);
  if (Number.isNaN(currentMs)) {
    currentMs = Date.parse(INITIAL_DEMO_CLOCK_ISO);
  }
  return {
    now() {
      return new Date(currentMs);
    },
    nowIso() {
      return new Date(currentMs).toISOString();
    },
    advanceHours(hours: number) {
      currentMs += Math.round(hours * 60 * 60 * 1000);
      return new Date(currentMs).toISOString();
    },
    advanceMinutes(minutes: number) {
      currentMs += Math.round(minutes * 60 * 1000);
      return new Date(currentMs).toISOString();
    },
    reset() {
      currentMs = Date.parse(INITIAL_DEMO_CLOCK_ISO);
      return new Date(currentMs).toISOString();
    },
  };
}

export function advanceIsoHours(iso: string, hours: number): string {
  const base = Date.parse(iso);
  return new Date(base + Math.round(hours * 60 * 60 * 1000)).toISOString();
}

export function advanceIsoMinutes(iso: string, minutes: number): string {
  const base = Date.parse(iso);
  return new Date(base + Math.round(minutes * 60 * 1000)).toISOString();
}

export function formatIstDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return "Invalid date";
  }
  return (
    new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    }).format(date) + " IST"
  );
}

export function formatIstDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return "Invalid date";
  }
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function getIstWeekdayAndMinutes(iso: string): { weekday: number; minutes: number } {
  const date = new Date(iso);
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Kolkata",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);

  const weekdayStr = parts.find((p) => p.type === "weekday")?.value ?? "Mon";
  const hourStr = parts.find((p) => p.type === "hour")?.value ?? "0";
  const minuteStr = parts.find((p) => p.type === "minute")?.value ?? "0";

  const weekdayMap: Record<string, number> = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
  };
  const hour = Number.parseInt(hourStr, 10) % 24;
  const minute = Number.parseInt(minuteStr, 10);
  return {
    weekday: weekdayMap[weekdayStr] ?? 1,
    minutes: hour * 60 + minute,
  };
}

export function formatElapsedSince(fromIso: string, nowIso: string): string {
  const diffMs = Math.max(0, Date.parse(nowIso) - Date.parse(fromIso));
  const totalMinutes = Math.floor(diffMs / 60000);
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;
  if (days > 0) {
    return `${days}d ${hours}h`;
  }
  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }
  return `${minutes}m`;
}
