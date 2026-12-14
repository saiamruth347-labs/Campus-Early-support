import { INITIAL_DEMO_CLOCK_ISO } from "./clock";
import type { AppState } from "@/domain/types";

export const APP_STORAGE_KEY = "campus_early_support_demo_v1";
export const APP_SCHEMA_VERSION = 1;

let memoryFallbackState: AppState | null = null;

export function createInitialAppState(): AppState {
  return {
    schemaVersion: APP_SCHEMA_VERSION,
    clockIso: INITIAL_DEMO_CLOCK_ISO,
    datasetId: "primary",
    sourceMode: "demo",
    activeStudentId: "stu_rahul",
    activeRole: "student",
    activeDeskFilter: "academic_flexibility",
    presenterMode: false,
    tourDismissedByStudent: {},
    consents: {},
    importedObservations: {},
    checkIns: {},
    capsules: {},
    capsuleGrants: [],
    capsuleAccessLogs: [],
    cases: [],
    caseEvents: [],
    feedbacks: [],
    suggestions: [],
    urgentHandoffs: [],
    auditEvents: [],
    integrationPaused: false,
    deliveryLog: [],
    deliveryCursor: 0,
    processedEventIds: [],
    operationsInsightsDatasetActive: false,
  };
}

export function loadAppState(): AppState {
  if (typeof window === "undefined") {
    return memoryFallbackState ?? createInitialAppState();
  }
  try {
    const raw = window.sessionStorage.getItem(APP_STORAGE_KEY);
    if (!raw) {
      return memoryFallbackState ?? createInitialAppState();
    }
    const parsed = JSON.parse(raw) as Partial<AppState>;
    if (!parsed || parsed.schemaVersion !== APP_SCHEMA_VERSION) {
      return createInitialAppState();
    }
    const base = createInitialAppState();
    const merged: AppState = {
      ...base,
      ...parsed,
      schemaVersion: APP_SCHEMA_VERSION,
    };
    memoryFallbackState = merged;
    return merged;
  } catch {
    return memoryFallbackState ?? createInitialAppState();
  }
}

export function saveAppState(state: AppState): boolean {
  memoryFallbackState = state;
  if (typeof window === "undefined") {
    return true;
  }
  try {
    window.sessionStorage.setItem(APP_STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function clearAppState(): AppState {
  const fresh = createInitialAppState();
  memoryFallbackState = fresh;
  if (typeof window !== "undefined") {
    try {
      window.sessionStorage.removeItem(APP_STORAGE_KEY);
    } catch {
      return fresh;
    }
  }
  return fresh;
}
