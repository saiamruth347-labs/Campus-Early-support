import { advanceIsoHours } from "@/adapters/clock";
import type {
  CaseEvent,
  CaseState,
  DeskId,
  FeedbackAnswer,
  RoleId,
  SupportCase,
} from "./types";

export type WorkflowAction =
  | "accept"
  | "propose_outcome"
  | "feedback_yes"
  | "feedback_partly"
  | "feedback_no"
  | "propose_transfer"
  | "approve_transfer"
  | "decline_transfer"
  | "remind";

export const REMINDER_COOLDOWN_HOURS = 48;
export const REMINDER_COOLDOWN_MS = REMINDER_COOLDOWN_HOURS * 60 * 60 * 1000;

export interface WorkflowTransitionResult {
  ok: boolean;
  error?: string;
  updatedCase?: SupportCase;
  event?: CaseEvent;
  revokeGrantForCase?: boolean;
}

const ALLOWED_TRANSITIONS: Record<
  CaseState,
  Partial<Record<WorkflowAction, RoleId[]>>
> = {
  Submitted: {
    accept: ["desk_staff"],
    propose_transfer: ["desk_staff", "support_officer"],
    remind: ["student"],
  },
  "In progress": {
    propose_outcome: ["desk_staff"],
    propose_transfer: ["desk_staff", "support_officer"],
    remind: ["student"],
  },
  "Awaiting student feedback": {
    feedback_yes: ["student"],
    feedback_partly: ["student"],
    feedback_no: ["student"],
  },
  "Confirmed and closed": {},
  Reopened: {
    accept: ["desk_staff"],
    propose_transfer: ["desk_staff", "support_officer"],
    remind: ["student"],
  },
  "Awaiting transfer approval": {
    approve_transfer: ["student"],
    decline_transfer: ["student"],
    remind: ["student"],
  },
};

export function isActionAllowed(
  state: CaseState,
  actorRole: RoleId,
  action: WorkflowAction
): boolean {
  const allowedRoles = ALLOWED_TRANSITIONS[state]?.[action];
  return Array.isArray(allowedRoles) && allowedRoles.includes(actorRole);
}

export function getNextReminderAllowedAt(lastReminderAt: string | null): string | null {
  if (!lastReminderAt) {
    return null;
  }
  return advanceIsoHours(lastReminderAt, REMINDER_COOLDOWN_HOURS);
}

export function canSendReminder(
  supportCase: SupportCase,
  nowIso: string
): { allowed: boolean; nextAllowedAt: string | null; reason?: string } {
  if (
    supportCase.state === "Confirmed and closed" ||
    supportCase.state === "Awaiting student feedback"
  ) {
    return {
      allowed: false,
      nextAllowedAt: null,
      reason: "Reminders apply only to active cases awaiting desk action.",
    };
  }
  if (!supportCase.lastReminderAt) {
    return { allowed: true, nextAllowedAt: null };
  }
  const elapsedMs = Date.parse(nowIso) - Date.parse(supportCase.lastReminderAt);
  const nextAllowedAt = advanceIsoHours(
    supportCase.lastReminderAt,
    REMINDER_COOLDOWN_HOURS
  );
  if (elapsedMs < REMINDER_COOLDOWN_MS) {
    return {
      allowed: false,
      nextAllowedAt,
      reason: "At least 48 hours must pass between follow-up reminders for this case.",
    };
  }
  return { allowed: true, nextAllowedAt };
}

export function isCaseOverdue(supportCase: SupportCase, nowIso: string): boolean {
  if (supportCase.state === "Confirmed and closed") {
    return false;
  }
  return Date.parse(nowIso) > Date.parse(supportCase.dueAt);
}

export function applyCaseTransition(params: {
  supportCase: SupportCase;
  actorRole: RoleId;
  action: WorkflowAction;
  nowIso: string;
  expectedVersion: number;
  ownerId?: string;
  dueAt?: string;
  outcomeText?: string;
  targetDeskId?: DeskId;
  transferReason?: string;
  includeCapsuleReference?: boolean;
  eventId: string;
}): WorkflowTransitionResult {
  const {
    supportCase,
    actorRole,
    action,
    nowIso,
    expectedVersion,
    ownerId,
    dueAt,
    outcomeText,
    targetDeskId,
    transferReason,
    includeCapsuleReference,
    eventId,
  } = params;

  if (supportCase.version !== expectedVersion) {
    return {
      ok: false,
      error: "Stale update detected. Refresh the case before applying changes.",
    };
  }

  if (!isActionAllowed(supportCase.state, actorRole, action)) {
    return {
      ok: false,
      error: `Action "${action}" is not permitted for ${actorRole} when case is "${supportCase.state}".`,
    };
  }

  if (action === "accept") {
    if (!ownerId || ownerId.trim().length === 0) {
      return { ok: false, error: "Select an assigned staff owner before accepting." };
    }
    const chosenDueAt = dueAt && dueAt.trim().length > 0 ? dueAt : supportCase.dueAt;
    const dueMs = Date.parse(chosenDueAt);
    if (Number.isNaN(dueMs) || dueMs < Date.parse(nowIso)) {
      return { ok: false, error: "Due date must be valid and not in the past." };
    }
    const updatedCase: SupportCase = {
      ...supportCase,
      state: "In progress",
      ownerId: ownerId.trim(),
      dueAt: new Date(dueMs).toISOString(),
      firstResponseAt: supportCase.firstResponseAt ?? nowIso,
      version: supportCase.version + 1,
    };
    return {
      ok: true,
      updatedCase,
      event: {
        id: eventId,
        caseId: supportCase.id,
        actorRole,
        eventType: "accepted",
        safeSummary: `Assigned desk accepted case (${ownerId.trim()}).`,
        occurredAt: nowIso,
      },
    };
  }

  if (action === "propose_outcome") {
    const cleanOutcome = (outcomeText ?? "").trim();
    if (cleanOutcome.length < 6) {
      return {
        ok: false,
        error: "Provide a specific proposed outcome (at least 6 characters).",
      };
    }
    if (cleanOutcome.length > 400) {
      return {
        ok: false,
        error: "Proposed outcome must stay within 400 characters.",
      };
    }
    let nextDueAt = supportCase.dueAt;
    if (dueAt && dueAt.trim().length > 0) {
      const dueMs = Date.parse(dueAt);
      if (Number.isNaN(dueMs) || dueMs < Date.parse(nowIso)) {
        return { ok: false, error: "Due date must be valid and not in the past." };
      }
      nextDueAt = new Date(dueMs).toISOString();
    }
    const updatedCase: SupportCase = {
      ...supportCase,
      state: "Awaiting student feedback",
      latestOutcome: cleanOutcome,
      dueAt: nextDueAt,
      resolutionVersion: supportCase.resolutionVersion + 1,
      version: supportCase.version + 1,
    };
    return {
      ok: true,
      updatedCase,
      event: {
        id: eventId,
        caseId: supportCase.id,
        actorRole,
        eventType: "outcome_proposed",
        safeSummary: `Desk recorded proposed outcome (attempt ${updatedCase.resolutionVersion}): ${cleanOutcome}`,
        occurredAt: nowIso,
      },
    };
  }

  if (action === "feedback_yes") {
    const updatedCase: SupportCase = {
      ...supportCase,
      state: "Confirmed and closed",
      version: supportCase.version + 1,
    };
    return {
      ok: true,
      updatedCase,
      event: {
        id: eventId,
        caseId: supportCase.id,
        actorRole,
        eventType: "feedback_yes",
        safeSummary: "Student confirmed the help met their need. Case closed.",
        occurredAt: nowIso,
      },
    };
  }

  if (action === "feedback_partly" || action === "feedback_no") {
    const answerLabel: FeedbackAnswer = action === "feedback_partly" ? "Partly" : "No";
    const renewedDueAt = advanceIsoHours(nowIso, 48);
    const updatedCase: SupportCase = {
      ...supportCase,
      state: "Reopened",
      dueAt: renewedDueAt,
      reopenedCount: supportCase.reopenedCount + 1,
      version: supportCase.version + 1,
    };
    return {
      ok: true,
      updatedCase,
      event: {
        id: eventId,
        caseId: supportCase.id,
        actorRole,
        eventType: "feedback_reopened",
        safeSummary: `Student selected "${answerLabel}" on outcome check. Case reopened under same ID with renewed due date.`,
        occurredAt: nowIso,
      },
    };
  }

  if (action === "propose_transfer") {
    if (supportCase.isHabitRestricted) {
      return {
        ok: false,
        error:
          "Private habit Counselling requests cannot be transferred or redirected to another desk.",
      };
    }
    if (!targetDeskId || targetDeskId === supportCase.deskId) {
      return {
        ok: false,
        error: "Select a different target desk to propose a transfer.",
      };
    }
    if (targetDeskId === "counselling") {
      return {
        ok: false,
        error: "Counselling always requires a direct explicit student choice, not a staff transfer.",
      };
    }
    const cleanReason = (transferReason ?? "").trim();
    if (cleanReason.length < 5) {
      return {
        ok: false,
        error: "Provide a concise practical reason for proposing this transfer.",
      };
    }
    const previousState = supportCase.state as Exclude<
      CaseState,
      "Awaiting transfer approval"
    >;
    const updatedCase: SupportCase = {
      ...supportCase,
      state: "Awaiting transfer approval",
      transferProposal: {
        proposedDeskId: targetDeskId,
        proposedReason: cleanReason.slice(0, 200),
        proposedByRole: actorRole,
        proposedAt: nowIso,
        previousState,
        previousDeskId: supportCase.deskId,
        previousOwnerId: supportCase.ownerId,
        includeCapsuleReference: Boolean(includeCapsuleReference && supportCase.capsuleId),
      },
      version: supportCase.version + 1,
    };
    return {
      ok: true,
      updatedCase,
      event: {
        id: eventId,
        caseId: supportCase.id,
        actorRole,
        eventType: "transfer_proposed",
        safeSummary: `Staff proposed transfer to ${targetDeskId.replace(/_/g, " ")}. Awaiting student approval.`,
        occurredAt: nowIso,
      },
    };
  }

  if (action === "approve_transfer") {
    if (!supportCase.transferProposal) {
      return { ok: false, error: "No pending transfer proposal found." };
    }
    const proposal = supportCase.transferProposal;
    const updatedCase: SupportCase = {
      ...supportCase,
      deskId: proposal.proposedDeskId,
      ownerId: null,
      state: "Submitted",
      dueAt: advanceIsoHours(nowIso, 48),
      transferProposal: null,
      capsuleId: proposal.includeCapsuleReference ? supportCase.capsuleId : null,
      version: supportCase.version + 1,
    };
    return {
      ok: true,
      updatedCase,
      revokeGrantForCase: true,
      event: {
        id: eventId,
        caseId: supportCase.id,
        actorRole,
        eventType: "transfer_approved",
        safeSummary: `Student approved transfer to ${proposal.proposedDeskId.replace(/_/g, " ")}. Previous desk grant revoked.`,
        occurredAt: nowIso,
      },
    };
  }

  if (action === "decline_transfer") {
    if (!supportCase.transferProposal) {
      return { ok: false, error: "No pending transfer proposal found." };
    }
    const proposal = supportCase.transferProposal;
    const updatedCase: SupportCase = {
      ...supportCase,
      state: proposal.previousState,
      deskId: proposal.previousDeskId,
      ownerId: proposal.previousOwnerId,
      transferProposal: null,
      version: supportCase.version + 1,
    };
    return {
      ok: true,
      updatedCase,
      event: {
        id: eventId,
        caseId: supportCase.id,
        actorRole,
        eventType: "transfer_declined",
        safeSummary: "Student declined transfer. Previous desk, owner, and access restored.",
        occurredAt: nowIso,
      },
    };
  }

  if (action === "remind") {
    const check = canSendReminder(supportCase, nowIso);
    if (!check.allowed) {
      return { ok: false, error: check.reason };
    }
    const updatedCase: SupportCase = {
      ...supportCase,
      lastReminderAt: nowIso,
      version: supportCase.version + 1,
    };
    return {
      ok: true,
      updatedCase,
      event: {
        id: eventId,
        caseId: supportCase.id,
        actorRole,
        eventType: "reminder_sent",
        safeSummary: "Student sent a polite follow-up reminder.",
        occurredAt: nowIso,
      },
    };
  }

  return { ok: false, error: "Unsupported workflow action." };
}
