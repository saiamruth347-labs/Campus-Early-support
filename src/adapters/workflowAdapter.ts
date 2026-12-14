import { advanceIsoHours } from "./clock";
import type {
  CaseEvent,
  DatasetId,
  DeskId,
  FeedbackAnswer,
  FeedbackRecord,
  RoleId,
  SupportCase,
} from "@/domain/types";
import { applyCaseTransition } from "@/domain/workflow";

export interface SubmitRequestItem {
  deskId: DeskId;
  action: string;
  isHabitRestricted?: boolean;
  capsuleId?: string | null;
}

export interface SubmitRequestsInput {
  existingCases: SupportCase[];
  studentId: string;
  studentReference: string;
  items: SubmitRequestItem[];
  submissionToken: string;
  nowIso: string;
  datasetId: DatasetId;
}

export interface SubmitRequestsResult {
  ok: boolean;
  error?: string;
  createdCases: SupportCase[];
  createdEvents: CaseEvent[];
  skippedDuplicates: number;
}

export interface AdapterMutationResult {
  ok: boolean;
  error?: string;
  updatedCase?: SupportCase;
  event?: CaseEvent;
  feedback?: FeedbackRecord;
  revokeGrantForCase?: boolean;
}

export const DemoWorkflowAdapter = {
  submit(input: SubmitRequestsInput): SubmitRequestsResult {
    const {
      existingCases,
      studentId,
      studentReference,
      items,
      submissionToken,
      nowIso,
      datasetId,
    } = input;

    if (items.length === 0) {
      return {
        ok: false,
        error: "Select at least one support desk before submitting.",
        createdCases: [],
        createdEvents: [],
        skippedDuplicates: 0,
      };
    }

    const createdCases: SupportCase[] = [];
    const createdEvents: CaseEvent[] = [];
    let skippedDuplicates = 0;

    let runningCount = existingCases.length;

    for (const item of items) {
      const alreadyExists = existingCases.some(
        (c) => c.submissionToken === submissionToken && c.deskId === item.deskId
      );
      if (alreadyExists) {
        skippedDuplicates += 1;
        continue;
      }
      if (createdCases.some((c) => c.deskId === item.deskId)) {
        skippedDuplicates += 1;
        continue;
      }

      runningCount += 1;
      const numericPart = String(100 + runningCount);
      const prefix = datasetId === "verification" ? "CES-V" : "CES";
      const reference = `${prefix}-${numericPart}`;
      const caseId = `case_${studentId}_${item.deskId}_${runningCount}_${Date.parse(nowIso)}`;
      const dueAt = advanceIsoHours(nowIso, 48);

      const newCase: SupportCase = {
        id: caseId,
        reference,
        studentId,
        studentReference,
        deskId: item.deskId,
        ownerId: null,
        action: item.action.trim().slice(0, 200),
        state: "Submitted",
        isHabitRestricted: Boolean(item.isHabitRestricted),
        openedAt: nowIso,
        dueAt,
        firstResponseAt: null,
        lastReminderAt: null,
        latestOutcome: null,
        resolutionVersion: 0,
        reopenedCount: 0,
        version: 1,
        submissionToken,
        transferProposal: null,
        capsuleId: item.isHabitRestricted ? null : (item.capsuleId ?? null),
        sourceDataset: datasetId,
      };

      const newEvent: CaseEvent = {
        id: `evt_${caseId}_submitted`,
        caseId,
        actorRole: "student",
        eventType: "submitted",
        safeSummary: `Submitted request to ${item.deskId.replace(/_/g, " ")}.`,
        occurredAt: nowIso,
        submissionToken,
      };

      createdCases.push(newCase);
      createdEvents.push(newEvent);
    }

    return {
      ok: true,
      createdCases,
      createdEvents,
      skippedDuplicates,
    };
  },

  accept(params: {
    supportCase: SupportCase;
    actorRole: RoleId;
    ownerId: string;
    dueAt: string;
    nowIso: string;
    expectedVersion: number;
  }): AdapterMutationResult {
    return applyCaseTransition({
      supportCase: params.supportCase,
      actorRole: params.actorRole,
      action: "accept",
      ownerId: params.ownerId,
      dueAt: params.dueAt,
      nowIso: params.nowIso,
      expectedVersion: params.expectedVersion,
      eventId: `evt_${params.supportCase.id}_acc_${params.expectedVersion}_${Date.parse(params.nowIso)}`,
    });
  },

  proposeOutcome(params: {
    supportCase: SupportCase;
    actorRole: RoleId;
    outcomeText: string;
    dueAt?: string;
    nowIso: string;
    expectedVersion: number;
  }): AdapterMutationResult {
    return applyCaseTransition({
      supportCase: params.supportCase,
      actorRole: params.actorRole,
      action: "propose_outcome",
      outcomeText: params.outcomeText,
      dueAt: params.dueAt,
      nowIso: params.nowIso,
      expectedVersion: params.expectedVersion,
      eventId: `evt_${params.supportCase.id}_out_${params.expectedVersion}_${Date.parse(params.nowIso)}`,
    });
  },

  submitFeedback(params: {
    supportCase: SupportCase;
    actorRole: RoleId;
    answer: FeedbackAnswer;
    nowIso: string;
    expectedVersion: number;
  }): AdapterMutationResult {
    const action =
      params.answer === "Yes"
        ? "feedback_yes"
        : params.answer === "Partly"
        ? "feedback_partly"
        : "feedback_no";

    const res = applyCaseTransition({
      supportCase: params.supportCase,
      actorRole: params.actorRole,
      action,
      nowIso: params.nowIso,
      expectedVersion: params.expectedVersion,
      eventId: `evt_${params.supportCase.id}_fb_${params.expectedVersion}_${Date.parse(params.nowIso)}`,
    });

    if (!res.ok || !res.updatedCase) {
      return res;
    }

    const feedback: FeedbackRecord = {
      id: `fb_${params.supportCase.id}_v${params.supportCase.resolutionVersion}_${Date.parse(params.nowIso)}`,
      caseId: params.supportCase.id,
      studentId: params.supportCase.studentId,
      resolutionVersion: params.supportCase.resolutionVersion,
      answer: params.answer,
      answeredAt: params.nowIso,
    };

    return {
      ...res,
      feedback,
    };
  },

  proposeTransfer(params: {
    supportCase: SupportCase;
    actorRole: RoleId;
    targetDeskId: DeskId;
    transferReason: string;
    includeCapsuleReference?: boolean;
    nowIso: string;
    expectedVersion: number;
  }): AdapterMutationResult {
    return applyCaseTransition({
      supportCase: params.supportCase,
      actorRole: params.actorRole,
      action: "propose_transfer",
      targetDeskId: params.targetDeskId,
      transferReason: params.transferReason,
      includeCapsuleReference: params.includeCapsuleReference,
      nowIso: params.nowIso,
      expectedVersion: params.expectedVersion,
      eventId: `evt_${params.supportCase.id}_tp_${params.expectedVersion}_${Date.parse(params.nowIso)}`,
    });
  },

  approveTransfer(params: {
    supportCase: SupportCase;
    actorRole: RoleId;
    nowIso: string;
    expectedVersion: number;
  }): AdapterMutationResult {
    return applyCaseTransition({
      supportCase: params.supportCase,
      actorRole: params.actorRole,
      action: "approve_transfer",
      nowIso: params.nowIso,
      expectedVersion: params.expectedVersion,
      eventId: `evt_${params.supportCase.id}_ta_${params.expectedVersion}_${Date.parse(params.nowIso)}`,
    });
  },

  declineTransfer(params: {
    supportCase: SupportCase;
    actorRole: RoleId;
    nowIso: string;
    expectedVersion: number;
  }): AdapterMutationResult {
    return applyCaseTransition({
      supportCase: params.supportCase,
      actorRole: params.actorRole,
      action: "decline_transfer",
      nowIso: params.nowIso,
      expectedVersion: params.expectedVersion,
      eventId: `evt_${params.supportCase.id}_td_${params.expectedVersion}_${Date.parse(params.nowIso)}`,
    });
  },

  remind(params: {
    supportCase: SupportCase;
    actorRole: RoleId;
    nowIso: string;
    expectedVersion: number;
  }): AdapterMutationResult {
    return applyCaseTransition({
      supportCase: params.supportCase,
      actorRole: params.actorRole,
      action: "remind",
      nowIso: params.nowIso,
      expectedVersion: params.expectedVersion,
      eventId: `evt_${params.supportCase.id}_rem_${params.expectedVersion}_${Date.parse(params.nowIso)}`,
    });
  },

  getTimeline(caseEvents: CaseEvent[], caseId: string): CaseEvent[] {
    return caseEvents
      .filter((e) => e.caseId === caseId)
      .sort((a, b) => Date.parse(a.occurredAt) - Date.parse(b.occurredAt));
  },
};
