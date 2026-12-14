import type {
  AttendanceObservation,
  ConsentRecord,
  DatasetId,
  DeliveryRecord,
  SourceMode,
} from "@/domain/types";
import { getLmsObservationsForStudent } from "@/fixtures/students";

export function createActiveLmsConsent(
  studentId: string,
  nowIso: string
): ConsentRecord {
  const expiresMs = Date.parse(nowIso) + 90 * 24 * 60 * 60 * 1000;
  return {
    id: `con_${studentId}_${Date.parse(nowIso)}`,
    studentId,
    purpose: "Display weekly attendance pattern against your own baseline",
    source: "campus_lms_sim",
    recipient: "Campus Early Support",
    fields: ["Weekly scheduled & attended percentage (read-only)"],
    excludedFields: ["Grades", "Messages", "Browsing activity", "Contacts"],
    status: "active",
    grantedAt: nowIso,
    decidedAt: nowIso,
    expiresAt: new Date(expiresMs).toISOString(),
    revokedAt: null,
  };
}

export function createDeclinedLmsConsent(
  studentId: string,
  nowIso: string
): ConsentRecord {
  return {
    id: `con_${studentId}_${Date.parse(nowIso)}`,
    studentId,
    purpose: "Display weekly attendance pattern against your own baseline",
    source: "campus_lms_sim",
    recipient: "Campus Early Support",
    fields: ["Weekly scheduled & attended percentage (read-only)"],
    excludedFields: ["Grades", "Messages", "Browsing activity", "Contacts"],
    status: "declined",
    grantedAt: null,
    decidedAt: nowIso,
    expiresAt: null,
    revokedAt: null,
  };
}

export function revokeLmsConsent(
  existing: ConsentRecord | undefined,
  studentId: string,
  nowIso: string
): ConsentRecord {
  if (!existing) {
    return {
      id: `con_${studentId}_revoked`,
      studentId,
      purpose: "Display weekly attendance pattern against your own baseline",
      source: "campus_lms_sim",
      recipient: "Campus Early Support",
      fields: ["Weekly scheduled & attended percentage (read-only)"],
      excludedFields: ["Grades", "Messages", "Browsing activity", "Contacts"],
      status: "revoked",
      grantedAt: null,
      decidedAt: nowIso,
      expiresAt: null,
      revokedAt: nowIso,
    };
  }
  return {
    ...existing,
    status: "revoked",
    revokedAt: nowIso,
  };
}

export function hasActiveLmsConsent(
  consent: ConsentRecord | undefined,
  nowIso: string
): boolean {
  if (!consent || consent.status !== "active" || consent.revokedAt !== null) {
    return false;
  }
  if (consent.expiresAt && Date.parse(nowIso) > Date.parse(consent.expiresAt)) {
    return false;
  }
  return true;
}

export function importSimulatedLmsObservations(params: {
  datasetId: DatasetId;
  studentId: string;
  sourceMode: SourceMode;
  consent: ConsentRecord | undefined;
  nowIso: string;
  startingCursor: number;
  existingProcessedIds: string[];
}): {
  observations: AttendanceObservation[];
  deliveries: DeliveryRecord[];
  nextCursor: number;
  processedEventIds: string[];
} {
  const {
    datasetId,
    studentId,
    sourceMode,
    consent,
    nowIso,
    startingCursor,
    existingProcessedIds,
  } = params;

  if (sourceMode !== "demo" || !hasActiveLmsConsent(consent, nowIso)) {
    return {
      observations: [],
      deliveries: [],
      nextCursor: startingCursor,
      processedEventIds: existingProcessedIds,
    };
  }

  const fixtureObs = getLmsObservationsForStudent(datasetId, studentId);
  const processedSet = new Set(existingProcessedIds);
  let cursor = startingCursor;
  const deliveries: DeliveryRecord[] = [];
  const observations: AttendanceObservation[] = [];

  for (const obs of fixtureObs) {
    if (!processedSet.has(obs.sourceEventId)) {
      cursor += 1;
      processedSet.add(obs.sourceEventId);
      deliveries.push({
        id: `del_${obs.sourceEventId}_${cursor}`,
        sourceEventId: obs.sourceEventId,
        studentId,
        week: obs.week,
        value: obs.value,
        eligibility: obs.eligibility,
        source: "lms_sim",
        status: "delivered",
        attempt: 1,
        queuedAt: nowIso,
        nextRetryAt: null,
        processedAt: nowIso,
        cursor,
        errorMessage: null,
      });
    }
    observations.push(obs);
  }

  return {
    observations,
    deliveries,
    nextCursor: cursor,
    processedEventIds: Array.from(processedSet),
  };
}

export function processDeliveryBatch(params: {
  deliveries: DeliveryRecord[];
  existingObservations: AttendanceObservation[];
  processedEventIds: string[];
  consent: ConsentRecord | undefined;
  integrationPaused: boolean;
  nowIso: string;
  cursor: number;
}): {
  deliveries: DeliveryRecord[];
  observations: AttendanceObservation[];
  processedEventIds: string[];
  cursor: number;
  rejectedCount: number;
  deduplicatedCount: number;
} {
  const {
    deliveries,
    existingObservations,
    processedEventIds,
    consent,
    integrationPaused,
    nowIso,
    cursor,
  } = params;

  if (integrationPaused) {
    return {
      deliveries,
      observations: existingObservations,
      processedEventIds,
      cursor,
      rejectedCount: 0,
      deduplicatedCount: 0,
    };
  }

  const consentActive = hasActiveLmsConsent(consent, nowIso);
  const processedSet = new Set(processedEventIds);
  const obsMap = new Map<string, AttendanceObservation>();
  for (const o of existingObservations) {
    obsMap.set(o.sourceEventId, o);
  }

  let nextCursor = cursor;
  let rejectedCount = 0;
  let deduplicatedCount = 0;

  const updatedDeliveries = deliveries.map((d) => {
    if (d.status !== "paused" && d.status !== "failed" && d.status !== "retrying") {
      return d;
    }

    if (!consentActive) {
      rejectedCount += 1;
      return {
        ...d,
        status: "rejected" as const,
        attempt: d.attempt + 1,
        processedAt: nowIso,
        errorMessage: "Rejected: LMS consent is inactive or withdrawn at processing time.",
      };
    }

    if (processedSet.has(d.sourceEventId)) {
      deduplicatedCount += 1;
      return {
        ...d,
        status: "delivered" as const,
        attempt: d.attempt + 1,
        processedAt: nowIso,
        errorMessage: "Deduplicated: sourceEventId already imported.",
      };
    }

    if (d.attempt >= 3 && d.status === "failed") {
      return {
        ...d,
        status: "failed" as const,
        errorMessage: "Retry limit reached (3 attempts).",
      };
    }

    nextCursor += 1;
    processedSet.add(d.sourceEventId);
    obsMap.set(d.sourceEventId, {
      sourceEventId: d.sourceEventId,
      studentId: d.studentId,
      week: d.week,
      weekLabel: `Week ${d.week}`,
      weekStartIso: nowIso,
      metric: "attendance_pct",
      value: d.value,
      scheduledSessions: 10,
      attendedSessions: d.value !== null ? Math.round((d.value / 100) * 10) : null,
      source: d.source,
      eligibility: d.eligibility,
    });

    return {
      ...d,
      status: "delivered" as const,
      attempt: d.attempt + 1,
      processedAt: nowIso,
      cursor: nextCursor,
      errorMessage: null,
    };
  });

  return {
    deliveries: updatedDeliveries,
    observations: Array.from(obsMap.values()).sort((a, b) => a.week - b.week),
    processedEventIds: Array.from(processedSet),
    cursor: nextCursor,
    rejectedCount,
    deduplicatedCount,
  };
}
