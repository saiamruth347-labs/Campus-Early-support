import type {
  CapsuleGrant,
  CapsuleSectionId,
  ContextCapsule,
  DeskId,
  RoleId,
  SuggestionReviewItem,
  SupportCase,
  UrgentHandoffEvent,
} from "./types";

export interface AccessContext {
  role: RoleId;
  activeStudentId?: string;
  assignedDeskId?: DeskId;
  nowIso: string;
}

export type ResourceKind =
  | "student_checkins"
  | "student_attendance_trend"
  | "case_detail"
  | "capsule_grant"
  | "suggestion_review"
  | "urgent_handoff"
  | "aggregate_metrics"
  | "demo_admin";

export function canAccess(
  context: AccessContext,
  resource: ResourceKind,
  target?: {
    studentId?: string;
    supportCase?: SupportCase;
    grant?: CapsuleGrant;
  }
): boolean {
  const { role, activeStudentId, assignedDeskId, nowIso } = context;

  if (resource === "student_checkins" || resource === "student_attendance_trend") {
    return role === "student" && target?.studentId === activeStudentId;
  }

  if (resource === "case_detail") {
    const c = target?.supportCase;
    if (!c) {
      return false;
    }
    if (role === "student") {
      return c.studentId === activeStudentId;
    }
    if (c.isHabitRestricted) {
      return role === "desk_staff" && assignedDeskId === "counselling" && c.deskId === "counselling";
    }
    if (role === "desk_staff") {
      return c.deskId === assignedDeskId;
    }
    if (role === "instructor") {
      return c.deskId === "academic_flexibility";
    }
    if (role === "support_officer") {
      return false;
    }
    return false;
  }

  if (resource === "capsule_grant") {
    const g = target?.grant;
    if (!g) {
      return false;
    }
    if (g.revokedAt !== null) {
      return false;
    }
    if (Date.parse(nowIso) > Date.parse(g.expiresAt)) {
      return false;
    }
    if (role === "student") {
      return g.studentId === activeStudentId;
    }
    if (role === "desk_staff") {
      return g.recipientDeskId === assignedDeskId;
    }
    if (role === "instructor") {
      return g.recipientDeskId === "academic_flexibility";
    }
    return false;
  }

  if (resource === "suggestion_review") {
    return role === "support_officer";
  }

  if (resource === "urgent_handoff") {
    return role === "on_call";
  }

  if (resource === "aggregate_metrics") {
    return role === "services_manager";
  }

  if (resource === "demo_admin") {
    return role === "admin";
  }

  return false;
}

export interface ProjectedCaseView {
  id: string;
  reference: string;
  studentReference: string;
  deskId: DeskId;
  ownerId: string | null;
  action: string;
  state: SupportCase["state"];
  openedAt: string;
  dueAt: string;
  firstResponseAt: string | null;
  latestOutcome: string | null;
  version: number;
  reopenedCount: number;
  transferProposal: SupportCase["transferProposal"];
  isHabitRestricted: boolean;
  permittedCapsuleSections: {
    grantId: string;
    sectionIds: CapsuleSectionId[];
    requestedAdjustment?: string;
    availability?: string;
    preferredContact?: string;
  } | null;
}

export function projectCasesForRole(params: {
  context: AccessContext;
  cases: SupportCase[];
  grants: CapsuleGrant[];
  capsules: Record<string, ContextCapsule>;
}): ProjectedCaseView[] {
  const { context, cases, grants, capsules } = params;

  const visibleCases = cases.filter((c) =>
    canAccess(context, "case_detail", { supportCase: c })
  );

  return visibleCases.map((c) => {
    const matchingGrant = grants.find(
      (g) =>
        g.caseId === c.id &&
        canAccess(context, "capsule_grant", { grant: g })
    );

    let permittedCapsuleSections: ProjectedCaseView["permittedCapsuleSections"] = null;
    if (matchingGrant && !c.isHabitRestricted) {
      const capsule = capsules[matchingGrant.capsuleId];
      if (capsule) {
        permittedCapsuleSections = {
          grantId: matchingGrant.id,
          sectionIds: matchingGrant.sectionIds,
          requestedAdjustment: matchingGrant.sectionIds.includes("requested_adjustment")
            ? capsule.requestedAdjustment
            : undefined,
          availability: matchingGrant.sectionIds.includes("availability")
            ? capsule.availability
            : undefined,
          preferredContact: matchingGrant.sectionIds.includes("preferred_contact")
            ? capsule.preferredContact
            : undefined,
        };
      }
    }

    const maskedAction =
      context.role === "instructor"
        ? `Approved academic adjustment request (${c.reference})`
        : c.action;

    return {
      id: c.id,
      reference: c.reference,
      studentReference: c.studentReference,
      deskId: c.deskId,
      ownerId: c.ownerId,
      action: maskedAction,
      state: c.state,
      openedAt: c.openedAt,
      dueAt: c.dueAt,
      firstResponseAt: c.firstResponseAt,
      latestOutcome: c.latestOutcome,
      version: c.version,
      reopenedCount: c.reopenedCount,
      transferProposal: c.transferProposal,
      isHabitRestricted: c.isHabitRestricted,
      permittedCapsuleSections,
    };
  });
}

export function projectSuggestionsForRole(
  role: RoleId,
  suggestions: SuggestionReviewItem[]
): SuggestionReviewItem[] {
  if (role !== "support_officer") {
    return [];
  }
  return suggestions.filter(
    (s) => s.reviewConsent && s.deskId !== "counselling"
  );
}

export function projectUrgentHandoffsForRole(
  role: RoleId,
  handoffs: UrgentHandoffEvent[]
): UrgentHandoffEvent[] {
  if (role !== "on_call") {
    return [];
  }
  return handoffs;
}
