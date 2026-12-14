"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { advanceIsoHours, advanceIsoMinutes } from "@/adapters/clock";
import {
  createActiveLmsConsent,
  createDeclinedLmsConsent,
  hasActiveLmsConsent,
  importSimulatedLmsObservations,
  processDeliveryBatch,
  revokeLmsConsent,
} from "@/adapters/lmsAdapter";
import { clearAppState, createInitialAppState, loadAppState, saveAppState } from "@/adapters/storage";
import { DemoWorkflowAdapter, type SubmitRequestItem } from "@/adapters/workflowAdapter";
import { analyzeAttendance, type AttendanceAnalysis } from "@/domain/attendance";
import { computeSelfReportTrends, type ItemSelfReportTrend } from "@/domain/checkin";
import { buildEvidenceSummary, type EvidenceSummary } from "@/domain/evidence";
import type {
  AppState,
  AttendanceObservation,
  CapsuleGrant,
  CapsuleSectionId,
  CheckInEntry,
  CheckInScale,
  ContextCapsule,
  DatasetId,
  DeliveryRecord,
  DeskId,
  FeedbackAnswer,
  RoleId,
  SourceMode,
  StudentProfile,
  SuggestionReviewItem,
  SupportCase,
} from "@/domain/types";
import { getStudentsForDataset } from "@/fixtures/students";

export type PresenterShortcutId =
  | "fresh_start"
  | "trend_visible"
  | "two_requests_submitted"
  | "awaiting_feedback"
  | "reopened";

interface ActionResult {
  ok: boolean;
  message: string;
}

interface AppContextValue {
  hydrated: boolean;
  state: AppState;
  students: StudentProfile[];
  activeStudent: StudentProfile;
  lmsConsentActive: boolean;
  activeObservations: AttendanceObservation[];
  attendanceAnalysis: AttendanceAnalysis;
  studentCheckIns: CheckInEntry[];
  checkInTrends: ItemSelfReportTrend[];
  studentCases: SupportCase[];
  evidenceSummary: EvidenceSummary;
  roleSwitchEpoch: number;
  liveAnnouncement: string;
  announce: (msg: string) => void;
  setActiveStudent: (studentId: string) => void;
  setActiveRole: (role: RoleId) => void;
  setActiveDeskFilter: (deskId: DeskId) => void;
  setDatasetId: (datasetId: DatasetId) => void;
  setSourceMode: (mode: SourceMode) => void;
  togglePresenterMode: (open?: boolean) => void;
  dismissTour: () => void;
  reopenTour: () => void;
  advanceClockHours: (hours: number) => void;
  advanceClockMinutes: (minutes: number) => void;
  allowLmsConsent: () => void;
  declineLmsConsent: () => void;
  disconnectLmsConsent: () => void;
  saveCheckIn: (input: {
    week: number;
    stress: CheckInScale | null;
    overwhelm: CheckInScale | null;
    connection: CheckInScale | null;
    routine: CheckInScale | null;
    financialStrain: CheckInScale | null;
    showAllFiveRequested: boolean;
  }) => ActionResult;
  deleteCheckIn: (entryId: string) => void;
  saveCapsule: (input: {
    requestedAdjustment: string;
    availability: string;
    preferredContact: string;
  }) => ContextCapsule;
  submitSupportRequests: (params: {
    items: SubmitRequestItem[];
    submissionToken: string;
    grantSectionsByDesk: Partial<Record<DeskId, CapsuleSectionId[]>>;
  }) => { ok: boolean; message: string; createdCases: SupportCase[] };
  acceptCase: (caseId: string, ownerId: string, dueAt: string) => ActionResult;
  proposeOutcome: (caseId: string, outcomeText: string, dueAt?: string) => ActionResult;
  submitFeedback: (caseId: string, answer: FeedbackAnswer) => ActionResult;
  proposeTransfer: (
    caseId: string,
    targetDeskId: DeskId,
    reason: string,
    includeCapsuleReference?: boolean
  ) => ActionResult;
  approveTransfer: (caseId: string) => ActionResult;
  declineTransfer: (caseId: string) => ActionResult;
  sendReminder: (caseId: string) => ActionResult;
  revokeGrant: (grantId: string) => void;
  recordCapsuleAccess: (params: {
    grantId: string;
    result: "allowed" | "denied_expired" | "denied_revoked" | "denied_role";
    sectionsViewed: CapsuleSectionId[];
  }) => void;
  shareSuggestionForReview: (params: {
    deskId: DeskId;
    actionLabel: string;
    explanation: string;
  }) => ActionResult;
  reviewSuggestion: (params: {
    suggestionId: string;
    decision: "approve" | "redirect" | "dismiss";
    note: string;
    proposedDeskId?: DeskId;
  }) => ActionResult;
  triggerUrgentHandoff: (note: string) => void;
  acknowledgeUrgentHandoff: (handoffId: string, staffName: string) => void;
  toggleIntegrationPause: () => void;
  queueSimulatedEvent: (week: number, value: number, simulateFail: boolean) => void;
  retryDeliveries: () => ActionResult;
  commitCsvObservations: (observations: AttendanceObservation[]) => ActionResult;
  toggleOperationsInsightsDataset: (enabled: boolean) => void;
  applyPresenterShortcut: (shortcut: PresenterShortcutId) => void;
  resetDemo: () => void;
  exportCurrentStudentJson: () => string;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppStateProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState>(() => createInitialAppState());
  const stateRef = useRef<AppState>(state);
  const [hydrated, setHydrated] = useState(false);
  const [roleSwitchEpoch, setRoleSwitchEpoch] = useState(0);
  const [liveAnnouncement, setLiveAnnouncement] = useState("");

  useEffect(() => {
    const loaded = loadAppState();
    stateRef.current = loaded;
    setState(loaded);
    setHydrated(true);
  }, []);

  const commitNextState = useCallback((next: AppState) => {
    stateRef.current = next;
    saveAppState(next);
    setState(next);
  }, []);

  const updateState = useCallback(
    (updater: (prev: AppState) => AppState) => {
      const next = updater(stateRef.current);
      commitNextState(next);
    },
    [commitNextState]
  );

  const announce = useCallback((msg: string) => {
    setLiveAnnouncement(msg);
  }, []);

  const students = useMemo(() => getStudentsForDataset(state.datasetId), [state.datasetId]);

  const activeStudent = useMemo(
    () => students.find((s) => s.id === state.activeStudentId) ?? students[0]!,
    [students, state.activeStudentId]
  );

  const activeConsent = state.consents[activeStudent.id];
  const lmsConsentActive = useMemo(
    () => hasActiveLmsConsent(activeConsent, state.clockIso),
    [activeConsent, state.clockIso]
  );

  const activeObservations = useMemo(() => {
    if (state.sourceMode === "institutional") {
      return [];
    }
    if (state.sourceMode === "student_submitted") {
      return (state.importedObservations[activeStudent.id] ?? []).filter(
        (o) => o.source === "student_csv"
      );
    }
    if (!lmsConsentActive) {
      return [];
    }
    return state.importedObservations[activeStudent.id] ?? [];
  }, [state.sourceMode, state.importedObservations, activeStudent.id, lmsConsentActive]);

  const attendanceAnalysis = useMemo(
    () => analyzeAttendance(activeObservations),
    [activeObservations]
  );

  const studentCheckIns = useMemo(
    () =>
      [...(state.checkIns[activeStudent.id] ?? [])].sort((a, b) => a.week - b.week),
    [state.checkIns, activeStudent.id]
  );

  const checkInTrends = useMemo(
    () => computeSelfReportTrends(studentCheckIns),
    [studentCheckIns]
  );

  const studentCases = useMemo(
    () =>
      state.cases
        .filter((c) => c.studentId === activeStudent.id && c.sourceDataset === state.datasetId)
        .sort((a, b) => Date.parse(b.openedAt) - Date.parse(a.openedAt)),
    [state.cases, activeStudent.id, state.datasetId]
  );

  const evidenceSummary = useMemo(
    () =>
      buildEvidenceSummary({
        hasLmsConsent: lmsConsentActive || state.sourceMode === "student_submitted",
        observations: activeObservations,
        analysis: attendanceAnalysis,
        checkIns: studentCheckIns,
        checkInTrends,
        studentCases,
      }),
    [
      lmsConsentActive,
      state.sourceMode,
      activeObservations,
      attendanceAnalysis,
      studentCheckIns,
      checkInTrends,
      studentCases,
    ]
  );

  const setActiveStudent = useCallback(
    (studentId: string) => {
      updateState((prev) => ({
        ...prev,
        activeStudentId: studentId,
      }));
      setRoleSwitchEpoch((n) => n + 1);
      announce("Switched simulated student profile.");
    },
    [updateState, announce]
  );

  const setActiveRole = useCallback(
    (role: RoleId) => {
      updateState((prev) => ({
        ...prev,
        activeRole: role,
      }));
      setRoleSwitchEpoch((n) => n + 1);
      announce(`Switched simulated role to ${role.replace(/_/g, " ")}.`);
    },
    [updateState, announce]
  );

  const setActiveDeskFilter = useCallback(
    (deskId: DeskId) => {
      updateState((prev) => ({
        ...prev,
        activeDeskFilter: deskId,
      }));
    },
    [updateState]
  );

  const setDatasetId = useCallback(
    (datasetId: DatasetId) => {
      const targetStudents = getStudentsForDataset(datasetId);
      updateState((prev) => ({
        ...prev,
        datasetId,
        activeStudentId: targetStudents[0]!.id,
      }));
      setRoleSwitchEpoch((n) => n + 1);
      announce(`Switched synthetic dataset to ${datasetId}.`);
    },
    [updateState, announce]
  );

  const setSourceMode = useCallback(
    (mode: SourceMode) => {
      if (mode === "institutional") {
        announce("Institutional mode remains disabled until authorised campus setup.");
        return;
      }
      updateState((prev) => ({
        ...prev,
        sourceMode: mode,
      }));
      announce(`Source mode set to ${mode.replace(/_/g, " ")}.`);
    },
    [updateState, announce]
  );

  const togglePresenterMode = useCallback(
    (open?: boolean) => {
      updateState((prev) => ({
        ...prev,
        presenterMode: typeof open === "boolean" ? open : !prev.presenterMode,
      }));
    },
    [updateState]
  );

  const dismissTour = useCallback(() => {
    updateState((prev) => ({
      ...prev,
      tourDismissedByStudent: {
        ...prev.tourDismissedByStudent,
        [activeStudent.id]: true,
      },
    }));
  }, [updateState, activeStudent.id]);

  const reopenTour = useCallback(() => {
    updateState((prev) => ({
      ...prev,
      tourDismissedByStudent: {
        ...prev.tourDismissedByStudent,
        [activeStudent.id]: false,
      },
    }));
  }, [updateState, activeStudent.id]);

  const advanceClockHours = useCallback(
    (hours: number) => {
      updateState((prev) => ({
        ...prev,
        clockIso: advanceIsoHours(prev.clockIso, hours),
      }));
      announce(`Advanced simulated clock by ${hours} hours.`);
    },
    [updateState, announce]
  );

  const advanceClockMinutes = useCallback(
    (minutes: number) => {
      updateState((prev) => ({
        ...prev,
        clockIso: advanceIsoMinutes(prev.clockIso, minutes),
      }));
      announce(`Advanced simulated clock by ${minutes} minutes.`);
    },
    [updateState, announce]
  );

  const allowLmsConsent = useCallback(() => {
    updateState((prev) => {
      const consent = createActiveLmsConsent(activeStudent.id, prev.clockIso);
      const imported = importSimulatedLmsObservations({
        datasetId: prev.datasetId,
        studentId: activeStudent.id,
        sourceMode: prev.sourceMode,
        consent,
        nowIso: prev.clockIso,
        startingCursor: prev.deliveryCursor,
        existingProcessedIds: prev.processedEventIds,
      });
      return {
        ...prev,
        consents: {
          ...prev.consents,
          [activeStudent.id]: consent,
        },
        importedObservations: {
          ...prev.importedObservations,
          [activeStudent.id]: imported.observations,
        },
        deliveryLog: [...prev.deliveryLog, ...imported.deliveries],
        deliveryCursor: imported.nextCursor,
        processedEventIds: imported.processedEventIds,
        auditEvents: [
          ...prev.auditEvents,
          {
            id: `aud_lms_allow_${Date.parse(prev.clockIso)}`,
            actorRole: "student",
            action: "lms_consent_allowed",
            opaqueRecordId: activeStudent.referenceCode,
            occurredAt: prev.clockIso,
            result: "success",
          },
        ],
      };
    });
    announce("Simulated LMS read-only attendance access allowed.");
  }, [updateState, activeStudent, announce]);

  const declineLmsConsent = useCallback(() => {
    updateState((prev) => {
      const consent = createDeclinedLmsConsent(activeStudent.id, prev.clockIso);
      const nextImported = { ...prev.importedObservations };
      delete nextImported[activeStudent.id];
      return {
        ...prev,
        consents: {
          ...prev.consents,
          [activeStudent.id]: consent,
        },
        importedObservations: nextImported,
        auditEvents: [
          ...prev.auditEvents,
          {
            id: `aud_lms_decline_${Date.parse(prev.clockIso)}`,
            actorRole: "student",
            action: "lms_consent_declined",
            opaqueRecordId: activeStudent.referenceCode,
            occurredAt: prev.clockIso,
            result: "success",
          },
        ],
      };
    });
    announce("Simulated LMS access declined. Manual support remains open.");
  }, [updateState, activeStudent, announce]);

  const disconnectLmsConsent = useCallback(() => {
    updateState((prev) => {
      const existing = prev.consents[activeStudent.id];
      const revoked = revokeLmsConsent(existing, activeStudent.id, prev.clockIso);
      const nextImported = { ...prev.importedObservations };
      delete nextImported[activeStudent.id];
      return {
        ...prev,
        consents: {
          ...prev.consents,
          [activeStudent.id]: revoked,
        },
        importedObservations: nextImported,
        auditEvents: [
          ...prev.auditEvents,
          {
            id: `aud_lms_revoke_${Date.parse(prev.clockIso)}`,
            actorRole: "student",
            action: "lms_consent_disconnected",
            opaqueRecordId: activeStudent.referenceCode,
            occurredAt: prev.clockIso,
            result: "success",
          },
        ],
      };
    });
    announce("LMS access disconnected and imported attendance copies cleared.");
  }, [updateState, activeStudent, announce]);

  const saveCheckIn = useCallback(
    (input: {
      week: number;
      stress: CheckInScale | null;
      overwhelm: CheckInScale | null;
      connection: CheckInScale | null;
      routine: CheckInScale | null;
      financialStrain: CheckInScale | null;
      showAllFiveRequested: boolean;
    }): ActionResult => {
      updateState((prev) => {
        const list = [...(prev.checkIns[activeStudent.id] ?? [])];
        const existingIdx = list.findIndex((e) => e.week === input.week);
        const entry: CheckInEntry = {
          id: existingIdx >= 0 ? list[existingIdx]!.id : `ci_${activeStudent.id}_w${input.week}`,
          studentId: activeStudent.id,
          week: input.week,
          weekLabel: `Week ${input.week}`,
          stress: input.stress,
          overwhelm: input.overwhelm,
          connection: input.connection,
          routine: input.routine,
          financialStrain: input.financialStrain,
          showAllFiveRequested: input.showAllFiveRequested,
          createdAt: existingIdx >= 0 ? list[existingIdx]!.createdAt : prev.clockIso,
          editedAt: prev.clockIso,
        };
        if (existingIdx >= 0) {
          list[existingIdx] = entry;
        } else {
          list.push(entry);
        }
        return {
          ...prev,
          checkIns: {
            ...prev.checkIns,
            [activeStudent.id]: list,
          },
        };
      });
      announce("Check-in saved privately for you.");
      return { ok: true, message: "Saved for you" };
    },
    [updateState, activeStudent.id, announce]
  );

  const deleteCheckIn = useCallback(
    (entryId: string) => {
      updateState((prev) => {
        const list = (prev.checkIns[activeStudent.id] ?? []).filter((e) => e.id !== entryId);
        return {
          ...prev,
          checkIns: {
            ...prev.checkIns,
            [activeStudent.id]: list,
          },
        };
      });
      announce("Private check-in entry deleted.");
    },
    [updateState, activeStudent.id, announce]
  );

  const saveCapsule = useCallback(
    (input: {
      requestedAdjustment: string;
      availability: string;
      preferredContact: string;
    }): ContextCapsule => {
      const capsule: ContextCapsule = {
        id: `cap_${activeStudent.id}`,
        studentId: activeStudent.id,
        requestedAdjustment: input.requestedAdjustment.trim().slice(0, 220),
        availability: input.availability.trim().slice(0, 120),
        preferredContact: input.preferredContact.trim().slice(0, 120),
        updatedAt: state.clockIso,
      };
      updateState((prev) => ({
        ...prev,
        capsules: {
          ...prev.capsules,
          [activeStudent.id]: capsule,
        },
      }));
      announce("Context capsule saved.");
      return capsule;
    },
    [activeStudent.id, state.clockIso, updateState, announce]
  );

  const submitSupportRequests = useCallback(
    (params: {
      items: SubmitRequestItem[];
      submissionToken: string;
      grantSectionsByDesk: Partial<Record<DeskId, CapsuleSectionId[]>>;
    }) => {
      const prev = stateRef.current;
      const currentCapsule = prev.capsules[activeStudent.id];
      const itemsWithCapsule = params.items.map((item) => {
        const sections = params.grantSectionsByDesk[item.deskId] ?? [];
        return {
          ...item,
          capsuleId:
            !item.isHabitRestricted && sections.length > 0 && currentCapsule
              ? currentCapsule.id
              : null,
        };
      });

      const res = DemoWorkflowAdapter.submit({
        existingCases: prev.cases,
        studentId: activeStudent.id,
        studentReference: activeStudent.referenceCode,
        items: itemsWithCapsule,
        submissionToken: params.submissionToken,
        nowIso: prev.clockIso,
        datasetId: prev.datasetId,
      });

      if (!res.ok) {
        const message = res.error ?? "Select at least one desk.";
        announce(message);
        return { ok: false, message, createdCases: [] };
      }

      if (res.createdCases.length === 0 && res.skippedDuplicates > 0) {
        const message = "Duplicate submission prevented; your existing requests are already recorded.";
        announce(message);
        return { ok: true, message, createdCases: [] };
      }

      const newGrants: CapsuleGrant[] = [];
      if (currentCapsule) {
        for (const created of res.createdCases) {
          const sections = params.grantSectionsByDesk[created.deskId] ?? [];
          if (!created.isHabitRestricted && sections.length > 0) {
            newGrants.push({
              id: `grant_${created.id}`,
              capsuleId: currentCapsule.id,
              studentId: activeStudent.id,
              recipientDeskId: created.deskId,
              caseId: created.id,
              sectionIds: sections,
              grantedAt: prev.clockIso,
              expiresAt: advanceIsoHours(prev.clockIso, 168),
              revokedAt: null,
            });
          }
        }
      }

      const message = `Created ${res.createdCases.length} independent request${res.createdCases.length === 1 ? "" : "s"}.`;
      const next: AppState = {
        ...prev,
        cases: [...prev.cases, ...res.createdCases],
        caseEvents: [...prev.caseEvents, ...res.createdEvents],
        capsuleGrants: [...prev.capsuleGrants, ...newGrants],
        auditEvents: [
          ...prev.auditEvents,
          ...res.createdCases.map((c) => ({
            id: `aud_sub_${c.id}`,
            actorRole: "student" as RoleId,
            action: "case_submitted",
            opaqueRecordId: c.reference,
            occurredAt: prev.clockIso,
            result: "success" as const,
          })),
        ],
      };
      commitNextState(next);
      announce(message);
      return { ok: true, message, createdCases: res.createdCases };
    },
    [activeStudent, announce, commitNextState]
  );

  const mutateCase = useCallback(
    (
      caseId: string,
      fn: (target: SupportCase, prev: AppState) => ReturnType<typeof DemoWorkflowAdapter.accept>
    ): ActionResult => {
      const prev = stateRef.current;
      const idx = prev.cases.findIndex((c) => c.id === caseId);
      if (idx < 0) {
        const result: ActionResult = { ok: false, message: "Case not found." };
        announce(result.message);
        return result;
      }
      const target = prev.cases[idx]!;
      const res = fn(target, prev);
      if (!res.ok || !res.updatedCase) {
        const result: ActionResult = { ok: false, message: res.error ?? "Update failed." };
        announce(result.message);
        return result;
      }
      const nextCases = [...prev.cases];
      nextCases[idx] = res.updatedCase;
      const nextGrants = res.revokeGrantForCase
        ? prev.capsuleGrants.map((g) =>
            g.caseId === caseId && g.revokedAt === null
              ? { ...g, revokedAt: prev.clockIso }
              : g
          )
        : prev.capsuleGrants;

      const next: AppState = {
        ...prev,
        cases: nextCases,
        caseEvents: res.event ? [...prev.caseEvents, res.event] : prev.caseEvents,
        feedbacks: res.feedback ? [...prev.feedbacks, res.feedback] : prev.feedbacks,
        capsuleGrants: nextGrants,
        auditEvents: [
          ...prev.auditEvents,
          {
            id: `aud_${caseId}_${res.updatedCase.version}_${Date.parse(prev.clockIso)}`,
            actorRole: prev.activeRole,
            action: res.event?.eventType ?? "case_updated",
            opaqueRecordId: res.updatedCase.reference,
            occurredAt: prev.clockIso,
            result: "success",
          },
        ],
      };
      commitNextState(next);
      const result: ActionResult = { ok: true, message: res.event?.safeSummary ?? "Updated." };
      announce(result.message);
      return result;
    },
    [announce, commitNextState]
  );

  const acceptCase = useCallback(
    (caseId: string, ownerId: string, dueAt: string) =>
      mutateCase(caseId, (target, prev) =>
        DemoWorkflowAdapter.accept({
          supportCase: target,
          actorRole: prev.activeRole,
          ownerId,
          dueAt,
          nowIso: prev.clockIso,
          expectedVersion: target.version,
        })
      ),
    [mutateCase]
  );

  const proposeOutcome = useCallback(
    (caseId: string, outcomeText: string, dueAt?: string) =>
      mutateCase(caseId, (target, prev) =>
        DemoWorkflowAdapter.proposeOutcome({
          supportCase: target,
          actorRole: prev.activeRole,
          outcomeText,
          dueAt,
          nowIso: prev.clockIso,
          expectedVersion: target.version,
        })
      ),
    [mutateCase]
  );

  const submitFeedback = useCallback(
    (caseId: string, answer: FeedbackAnswer) =>
      mutateCase(caseId, (target, prev) =>
        DemoWorkflowAdapter.submitFeedback({
          supportCase: target,
          actorRole: prev.activeRole,
          answer,
          nowIso: prev.clockIso,
          expectedVersion: target.version,
        })
      ),
    [mutateCase]
  );

  const proposeTransfer = useCallback(
    (
      caseId: string,
      targetDeskId: DeskId,
      reason: string,
      includeCapsuleReference?: boolean
    ) =>
      mutateCase(caseId, (target, prev) =>
        DemoWorkflowAdapter.proposeTransfer({
          supportCase: target,
          actorRole: prev.activeRole,
          targetDeskId,
          transferReason: reason,
          includeCapsuleReference,
          nowIso: prev.clockIso,
          expectedVersion: target.version,
        })
      ),
    [mutateCase]
  );

  const approveTransfer = useCallback(
    (caseId: string) =>
      mutateCase(caseId, (target, prev) =>
        DemoWorkflowAdapter.approveTransfer({
          supportCase: target,
          actorRole: prev.activeRole,
          nowIso: prev.clockIso,
          expectedVersion: target.version,
        })
      ),
    [mutateCase]
  );

  const declineTransfer = useCallback(
    (caseId: string) =>
      mutateCase(caseId, (target, prev) =>
        DemoWorkflowAdapter.declineTransfer({
          supportCase: target,
          actorRole: prev.activeRole,
          nowIso: prev.clockIso,
          expectedVersion: target.version,
        })
      ),
    [mutateCase]
  );

  const sendReminder = useCallback(
    (caseId: string) =>
      mutateCase(caseId, (target, prev) =>
        DemoWorkflowAdapter.remind({
          supportCase: target,
          actorRole: prev.activeRole,
          nowIso: prev.clockIso,
          expectedVersion: target.version,
        })
      ),
    [mutateCase]
  );

  const revokeGrant = useCallback(
    (grantId: string) => {
      updateState((prev) => ({
        ...prev,
        capsuleGrants: prev.capsuleGrants.map((g) =>
          g.id === grantId ? { ...g, revokedAt: prev.clockIso } : g
        ),
      }));
      announce("Recipient sharing grant revoked.");
    },
    [updateState, announce]
  );

  const recordCapsuleAccess = useCallback(
    (params: {
      grantId: string;
      result: "allowed" | "denied_expired" | "denied_revoked" | "denied_role";
      sectionsViewed: CapsuleSectionId[];
    }) => {
      updateState((prev) => {
        const grant = prev.capsuleGrants.find((g) => g.id === params.grantId);
        if (!grant) {
          return prev;
        }
        return {
          ...prev,
          capsuleAccessLogs: [
            ...prev.capsuleAccessLogs,
            {
              id: `cal_${params.grantId}_${Date.parse(prev.clockIso)}_${prev.capsuleAccessLogs.length}`,
              grantId: params.grantId,
              studentId: grant.studentId,
              actorRole: prev.activeRole,
              recipientDeskId: grant.recipientDeskId,
              accessedAt: prev.clockIso,
              result: params.result,
              sectionsViewed: params.sectionsViewed,
            },
          ],
        };
      });
    },
    [updateState]
  );

  const shareSuggestionForReview = useCallback(
    (params: { deskId: DeskId; actionLabel: string; explanation: string }): ActionResult => {
      if (params.deskId === "counselling") {
        return {
          ok: false,
          message: "Counselling choices are always private and never routed to general review.",
        };
      }
      updateState((prev) => {
        const item: SuggestionReviewItem = {
          id: `sug_${activeStudent.id}_${Date.parse(prev.clockIso)}_${prev.suggestions.length}`,
          studentId: activeStudent.id,
          studentReference: activeStudent.referenceCode,
          deskId: params.deskId,
          actionLabel: params.actionLabel,
          evidenceRefs: lmsConsentActive ? ["attendance_trend"] : ["manual_choice"],
          explanation: params.explanation.slice(0, 200),
          reviewConsent: true,
          state: "pending_review",
          officerNote: null,
          proposedDeskId: null,
          createdAt: prev.clockIso,
          reviewedAt: null,
        };
        return {
          ...prev,
          suggestions: [...prev.suggestions, item],
        };
      });
      announce("Suggestion shared for Support Officer review.");
      return { ok: true, message: "Shared for officer review. No request was sent yet." };
    },
    [updateState, activeStudent, lmsConsentActive, announce]
  );

  const reviewSuggestion = useCallback(
    (params: {
      suggestionId: string;
      decision: "approve" | "redirect" | "dismiss";
      note: string;
      proposedDeskId?: DeskId;
    }): ActionResult => {
      if (params.note.trim().length < 4) {
        return { ok: false, message: "Provide a brief reason or note for the student." };
      }
      updateState((prev) => ({
        ...prev,
        suggestions: prev.suggestions.map((s) => {
          if (s.id !== params.suggestionId) {
            return s;
          }
          return {
            ...s,
            state:
              params.decision === "approve"
                ? "approved"
                : params.decision === "redirect"
                ? "redirect_proposed"
                : "dismissed",
            officerNote: params.note.trim().slice(0, 200),
            proposedDeskId:
              params.decision === "redirect" ? (params.proposedDeskId ?? s.deskId) : null,
            reviewedAt: prev.clockIso,
          };
        }),
      }));
      announce("Suggestion review decision saved.");
      return { ok: true, message: "Review recorded." };
    },
    [updateState, announce]
  );

  const triggerUrgentHandoff = useCallback(
    (note: string) => {
      updateState((prev) => ({
        ...prev,
        urgentHandoffs: [
          ...prev.urgentHandoffs,
          {
            id: `urg_${Date.parse(prev.clockIso)}_${prev.urgentHandoffs.length}`,
            studentId: activeStudent.id,
            studentReference: activeStudent.referenceCode,
            createdAt: prev.clockIso,
            note: note.trim().slice(0, 200) || "Requested simulated urgent callback",
            acknowledgedBy: null,
            acknowledgedAt: null,
          },
        ],
      }));
      announce("Simulated urgent handoff created. Nobody was notified externally.");
    },
    [updateState, activeStudent, announce]
  );

  const acknowledgeUrgentHandoff = useCallback(
    (handoffId: string, staffName: string) => {
      updateState((prev) => ({
        ...prev,
        urgentHandoffs: prev.urgentHandoffs.map((h) =>
          h.id === handoffId
            ? { ...h, acknowledgedBy: staffName, acknowledgedAt: prev.clockIso }
            : h
        ),
      }));
      announce("Simulated on-call handoff acknowledged.");
    },
    [updateState, announce]
  );

  const toggleIntegrationPause = useCallback(() => {
    updateState((prev) => ({
      ...prev,
      integrationPaused: !prev.integrationPaused,
    }));
  }, [updateState]);

  const queueSimulatedEvent = useCallback(
    (week: number, value: number, simulateFail: boolean) => {
      updateState((prev) => {
        const nextCursor = prev.deliveryCursor + 1;
        const record: DeliveryRecord = {
          id: `del_sim_${Date.parse(prev.clockIso)}_${prev.deliveryLog.length}`,
          sourceEventId: `lms-${activeStudent.id}-w${week}`,
          studentId: activeStudent.id,
          week,
          value,
          eligibility: "eligible",
          source: "lms_sim",
          status: prev.integrationPaused
            ? "paused"
            : simulateFail
            ? "failed"
            : "retrying",
          attempt: 1,
          queuedAt: prev.clockIso,
          nextRetryAt: advanceIsoMinutes(prev.clockIso, 15),
          processedAt: null,
          cursor: nextCursor,
          errorMessage: simulateFail
            ? "Simulated transient delivery timeout"
            : prev.integrationPaused
            ? "Paused in local queue"
            : null,
        };
        return {
          ...prev,
          deliveryLog: [...prev.deliveryLog, record],
        };
      });
    },
    [updateState, activeStudent.id]
  );

  const retryDeliveries = useCallback((): ActionResult => {
    const prev = stateRef.current;
    if (prev.integrationPaused) {
      const msg = "Queue is paused. Resume delivery before retrying.";
      announce(msg);
      return { ok: false, message: msg };
    }
    const consent = prev.consents[activeStudent.id];
    const existingObs = prev.importedObservations[activeStudent.id] ?? [];
    const res = processDeliveryBatch({
      deliveries: prev.deliveryLog,
      existingObservations: existingObs,
      processedEventIds: prev.processedEventIds,
      consent,
      integrationPaused: prev.integrationPaused,
      nowIso: prev.clockIso,
      cursor: prev.deliveryCursor,
    });
    const summary = `Processed queue: ${res.deduplicatedCount} deduplicated, ${res.rejectedCount} rejected by consent check.`;
    const next: AppState = {
      ...prev,
      deliveryLog: res.deliveries,
      importedObservations: {
        ...prev.importedObservations,
        [activeStudent.id]: res.observations,
      },
      processedEventIds: res.processedEventIds,
      deliveryCursor: res.cursor,
    };
    commitNextState(next);
    announce(summary);
    return { ok: true, message: summary };
  }, [activeStudent.id, announce, commitNextState]);

  const commitCsvObservations = useCallback(
    (observations: AttendanceObservation[]): ActionResult => {
      if (observations.length === 0) {
        return { ok: false, message: "No valid observations to import." };
      }
      updateState((prev) => {
        const existing = prev.importedObservations[activeStudent.id] ?? [];
        const byWeek = new Map<number, AttendanceObservation>();
        for (const o of existing) {
          byWeek.set(o.week, o);
        }
        for (const o of observations) {
          byWeek.set(o.week, o);
        }
        return {
          ...prev,
          sourceMode: "student_submitted",
          importedObservations: {
            ...prev.importedObservations,
            [activeStudent.id]: Array.from(byWeek.values()).sort(
              (a, b) => a.week - b.week
            ),
          },
        };
      });
      return {
        ok: true,
        message: `Imported ${observations.length} validated synthetic rows in Student-submitted mode.`,
      };
    },
    [updateState, activeStudent.id]
  );

  const toggleOperationsInsightsDataset = useCallback(
    (enabled: boolean) => {
      updateState((prev) => ({
        ...prev,
        operationsInsightsDatasetActive: enabled,
      }));
    },
    [updateState]
  );

  const applyPresenterShortcut = useCallback(
    (shortcut: PresenterShortcutId) => {
      const fresh = createInitialAppState();
      if (shortcut === "fresh_start") {
        commitNextState(fresh);
        setRoleSwitchEpoch((n) => n + 1);
        announce("Reset to Fresh start.");
        return;
      }

      const consent = createActiveLmsConsent("stu_rahul", fresh.clockIso);
      const imported = importSimulatedLmsObservations({
        datasetId: "primary",
        studentId: "stu_rahul",
        sourceMode: "demo",
        consent,
        nowIso: fresh.clockIso,
        startingCursor: 0,
        existingProcessedIds: [],
      });

      let nextState: AppState = {
        ...fresh,
        presenterMode: true,
        tourDismissedByStudent: { stu_rahul: true },
        consents: { stu_rahul: consent },
        importedObservations: { stu_rahul: imported.observations },
        deliveryLog: imported.deliveries,
        deliveryCursor: imported.nextCursor,
        processedEventIds: imported.processedEventIds,
      };

      if (shortcut === "trend_visible") {
        commitNextState(nextState);
        setRoleSwitchEpoch((n) => n + 1);
        announce("Loaded Trend visible checkpoint for Rahul.");
        return;
      }

      const sub = DemoWorkflowAdapter.submit({
        existingCases: [],
        studentId: "stu_rahul",
        studentReference: "STU-1041",
        items: [
          {
            deskId: "academic_flexibility",
            action: "Request deadline or assessment flexibility",
          },
          {
            deskId: "financial_aid",
            action: "Explore temporary financial or travel assistance",
          },
        ],
        submissionToken: "shortcut-rahul-two",
        nowIso: nextState.clockIso,
        datasetId: "primary",
      });

      nextState = {
        ...nextState,
        cases: sub.createdCases,
        caseEvents: sub.createdEvents,
      };

      if (shortcut === "two_requests_submitted") {
        commitNextState(nextState);
        setRoleSwitchEpoch((n) => n + 1);
        announce("Loaded Two requests submitted checkpoint.");
        return;
      }

      const acadCase = nextState.cases[0]!;
      const t1 = advanceIsoHours(nextState.clockIso, 2);
      const acc = DemoWorkflowAdapter.accept({
        supportCase: acadCase,
        actorRole: "desk_staff",
        ownerId: "staff_anita",
        dueAt: advanceIsoHours(t1, 48),
        nowIso: t1,
        expectedVersion: acadCase.version,
      });
      const t2 = advanceIsoHours(t1, 3);
      const out = DemoWorkflowAdapter.proposeOutcome({
        supportCase: acc.updatedCase!,
        actorRole: "desk_staff",
        outcomeText: "Lab submission extended to Friday. The second assessment still needs review.",
        dueAt: advanceIsoHours(t2, 48),
        nowIso: t2,
        expectedVersion: acc.updatedCase!.version,
      });

      nextState = {
        ...nextState,
        clockIso: t2,
        cases: [out.updatedCase!, nextState.cases[1]!],
        caseEvents: [...nextState.caseEvents, acc.event!, out.event!],
      };

      if (shortcut === "awaiting_feedback") {
        commitNextState(nextState);
        setRoleSwitchEpoch((n) => n + 1);
        announce("Loaded Awaiting feedback checkpoint.");
        return;
      }

      const t3 = advanceIsoHours(t2, 1);
      const fb = DemoWorkflowAdapter.submitFeedback({
        supportCase: out.updatedCase!,
        actorRole: "student",
        answer: "Partly",
        nowIso: t3,
        expectedVersion: out.updatedCase!.version,
      });

      nextState = {
        ...nextState,
        clockIso: t3,
        cases: [fb.updatedCase!, nextState.cases[1]!],
        caseEvents: [...nextState.caseEvents, fb.event!],
        feedbacks: [fb.feedback!],
      };

      commitNextState(nextState);
      setRoleSwitchEpoch((n) => n + 1);
      announce("Loaded Reopened checkpoint.");
    },
    [announce, commitNextState]
  );

  const resetDemo = useCallback(() => {
    const fresh = clearAppState();
    stateRef.current = fresh;
    setState(fresh);
    setRoleSwitchEpoch((n) => n + 1);
    announce("Synthetic demo state reset.");
  }, [announce]);

  const exportCurrentStudentJson = useCallback(() => {
    const payload = {
      exportedAtIst: state.clockIso,
      simulationNotice:
        "Synthetic demo export containing only the current student's local session records.",
      student: {
        id: activeStudent.id,
        referenceCode: activeStudent.referenceCode,
        displayName: activeStudent.displayName,
        programme: activeStudent.programme,
      },
      lmsConsent: state.consents[activeStudent.id] ?? null,
      attendanceObservations: activeObservations,
      privateCheckIns: studentCheckIns,
      contextCapsule: state.capsules[activeStudent.id] ?? null,
      capsuleGrants: state.capsuleGrants.filter((g) => g.studentId === activeStudent.id),
      requests: studentCases,
      feedbacks: state.feedbacks.filter((f) => f.studentId === activeStudent.id),
    };
    return JSON.stringify(payload, null, 2);
  }, [state, activeStudent, activeObservations, studentCheckIns, studentCases]);

  const value: AppContextValue = {
    hydrated,
    state,
    students,
    activeStudent,
    lmsConsentActive,
    activeObservations,
    attendanceAnalysis,
    studentCheckIns,
    checkInTrends,
    studentCases,
    evidenceSummary,
    roleSwitchEpoch,
    liveAnnouncement,
    announce,
    setActiveStudent,
    setActiveRole,
    setActiveDeskFilter,
    setDatasetId,
    setSourceMode,
    togglePresenterMode,
    dismissTour,
    reopenTour,
    advanceClockHours,
    advanceClockMinutes,
    allowLmsConsent,
    declineLmsConsent,
    disconnectLmsConsent,
    saveCheckIn,
    deleteCheckIn,
    saveCapsule,
    submitSupportRequests,
    acceptCase,
    proposeOutcome,
    submitFeedback,
    proposeTransfer,
    approveTransfer,
    declineTransfer,
    sendReminder,
    revokeGrant,
    recordCapsuleAccess,
    shareSuggestionForReview,
    reviewSuggestion,
    triggerUrgentHandoff,
    acknowledgeUrgentHandoff,
    toggleIntegrationPause,
    queueSimulatedEvent,
    retryDeliveries,
    commitCsvObservations,
    toggleOperationsInsightsDataset,
    applyPresenterShortcut,
    resetDemo,
    exportCurrentStudentJson,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useAppState(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error("useAppState must be used within AppStateProvider");
  }
  return ctx;
}
