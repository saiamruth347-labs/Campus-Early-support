export type RoleId =
  | "student"
  | "instructor"
  | "desk_staff"
  | "support_officer"
  | "on_call"
  | "services_manager"
  | "admin";

export type DeskId =
  | "academic_flexibility"
  | "faculty_mentor"
  | "financial_aid"
  | "first_year_support"
  | "communication_lab"
  | "career_mentor"
  | "counselling";

export type SourceMode = "demo" | "student_submitted" | "institutional";

export type DatasetId = "primary" | "verification";

export type CheckInScale = "low" | "medium" | "high";

export type ClarificationChoice =
  | "family_responsibilities"
  | "settling_in"
  | "money_travel"
  | "interview_practice"
  | "habit_support"
  | "something_else"
  | "not_sure"
  | "skip"
  | "ragging_harassment";

export type CaseState =
  | "Submitted"
  | "In progress"
  | "Awaiting student feedback"
  | "Confirmed and closed"
  | "Reopened"
  | "Awaiting transfer approval";

export type FeedbackAnswer = "Yes" | "Partly" | "No";

export type CapsuleSectionId =
  | "requested_adjustment"
  | "availability"
  | "preferred_contact";

export type DeliveryStatus = "delivered" | "paused" | "failed" | "retrying" | "rejected";

export type SuggestionState =
  | "pending_review"
  | "approved"
  | "redirect_proposed"
  | "dismissed";

export interface StudentProfile {
  id: string;
  referenceCode: string;
  displayName: string;
  programme: string;
  yearLabel: string;
  scenarioId: string;
  presenterStory: string;
  lmsAccountLabel: string;
  courseCode: string;
}

export interface AttendanceObservation {
  sourceEventId: string;
  studentId: string;
  week: number;
  weekLabel: string;
  weekStartIso: string;
  metric: "attendance_pct";
  value: number | null;
  scheduledSessions: number;
  attendedSessions: number | null;
  source: "lms_sim" | "student_csv" | "demo_seed";
  eligibility: "eligible" | "holiday" | "no_scheduled_classes" | "missing";
}

export interface ConsentRecord {
  id: string;
  studentId: string;
  purpose: string;
  source: "campus_lms_sim";
  recipient: "Campus Early Support";
  fields: string[];
  excludedFields: string[];
  status: "active" | "declined" | "revoked";
  grantedAt: string | null;
  decidedAt: string;
  expiresAt: string | null;
  revokedAt: string | null;
}

export interface CheckInEntry {
  id: string;
  studentId: string;
  week: number;
  weekLabel: string;
  stress: CheckInScale | null;
  overwhelm: CheckInScale | null;
  connection: CheckInScale | null;
  routine: CheckInScale | null;
  financialStrain: CheckInScale | null;
  showAllFiveRequested: boolean;
  createdAt: string;
  editedAt: string;
}

export interface ContextCapsule {
  id: string;
  studentId: string;
  requestedAdjustment: string;
  availability: string;
  preferredContact: string;
  updatedAt: string;
}

export interface CapsuleGrant {
  id: string;
  capsuleId: string;
  studentId: string;
  recipientDeskId: DeskId;
  caseId: string;
  sectionIds: CapsuleSectionId[];
  grantedAt: string;
  expiresAt: string;
  revokedAt: string | null;
}

export interface CapsuleAccessLog {
  id: string;
  grantId: string;
  studentId: string;
  actorRole: RoleId;
  recipientDeskId: DeskId;
  accessedAt: string;
  result: "allowed" | "denied_expired" | "denied_revoked" | "denied_role";
  sectionsViewed: CapsuleSectionId[];
}

export interface CaseTransferProposal {
  proposedDeskId: DeskId;
  proposedReason: string;
  proposedByRole: RoleId;
  proposedAt: string;
  previousState: Exclude<CaseState, "Awaiting transfer approval">;
  previousDeskId: DeskId;
  previousOwnerId: string | null;
  includeCapsuleReference: boolean;
}

export interface SupportCase {
  id: string;
  reference: string;
  studentId: string;
  studentReference: string;
  deskId: DeskId;
  ownerId: string | null;
  action: string;
  state: CaseState;
  isHabitRestricted: boolean;
  openedAt: string;
  dueAt: string;
  firstResponseAt: string | null;
  lastReminderAt: string | null;
  latestOutcome: string | null;
  resolutionVersion: number;
  reopenedCount: number;
  version: number;
  submissionToken: string;
  transferProposal: CaseTransferProposal | null;
  capsuleId: string | null;
  sourceDataset: DatasetId;
}

export interface CaseEvent {
  id: string;
  caseId: string;
  actorRole: RoleId;
  eventType:
    | "submitted"
    | "accepted"
    | "outcome_proposed"
    | "feedback_yes"
    | "feedback_reopened"
    | "reminder_sent"
    | "transfer_proposed"
    | "transfer_approved"
    | "transfer_declined";
  safeSummary: string;
  occurredAt: string;
  submissionToken?: string;
}

export interface FeedbackRecord {
  id: string;
  caseId: string;
  studentId: string;
  resolutionVersion: number;
  answer: FeedbackAnswer;
  answeredAt: string;
}

export interface SuggestionReviewItem {
  id: string;
  studentId: string;
  studentReference: string;
  deskId: DeskId;
  actionLabel: string;
  evidenceRefs: string[];
  explanation: string;
  reviewConsent: boolean;
  state: SuggestionState;
  officerNote: string | null;
  proposedDeskId: DeskId | null;
  createdAt: string;
  reviewedAt: string | null;
}

export interface AuditEvent {
  id: string;
  actorRole: RoleId;
  action: string;
  opaqueRecordId: string;
  occurredAt: string;
  result: "success" | "blocked" | "rejected";
}

export interface UrgentHandoffEvent {
  id: string;
  studentId: string;
  studentReference: string;
  createdAt: string;
  note: string;
  acknowledgedBy: string | null;
  acknowledgedAt: string | null;
}

export interface DeliveryRecord {
  id: string;
  sourceEventId: string;
  studentId: string;
  week: number;
  value: number | null;
  eligibility: AttendanceObservation["eligibility"];
  source: "lms_sim" | "student_csv";
  status: DeliveryStatus;
  attempt: number;
  queuedAt: string;
  nextRetryAt: string | null;
  processedAt: string | null;
  cursor: number;
  errorMessage: string | null;
}

export interface ServiceDeskInfo {
  id: DeskId;
  name: string;
  category: "academic" | "financial" | "first_year" | "career" | "counselling";
  purpose: string;
  whatYouCanRequest: string;
  whatHappensNext: string;
  fictionalResponseTarget: string;
  disclaimer: string;
  defaultOwnerId: string;
  staffOwners: { id: string; name: string; title: string }[];
  hoursLabel: string;
  weekdaysOpen: number[];
  openMinutesIst: number;
  closeMinutesIst: number;
  outOfHoursGuidance: string;
  locationLabel: string;
}

export interface AppState {
  schemaVersion: number;
  clockIso: string;
  datasetId: DatasetId;
  sourceMode: SourceMode;
  activeStudentId: string;
  activeRole: RoleId;
  activeDeskFilter: DeskId;
  presenterMode: boolean;
  tourDismissedByStudent: Record<string, boolean>;
  consents: Record<string, ConsentRecord>;
  importedObservations: Record<string, AttendanceObservation[]>;
  checkIns: Record<string, CheckInEntry[]>;
  capsules: Record<string, ContextCapsule>;
  capsuleGrants: CapsuleGrant[];
  capsuleAccessLogs: CapsuleAccessLog[];
  cases: SupportCase[];
  caseEvents: CaseEvent[];
  feedbacks: FeedbackRecord[];
  suggestions: SuggestionReviewItem[];
  urgentHandoffs: UrgentHandoffEvent[];
  auditEvents: AuditEvent[];
  integrationPaused: boolean;
  deliveryLog: DeliveryRecord[];
  deliveryCursor: number;
  processedEventIds: string[];
  operationsInsightsDatasetActive: boolean;
}
