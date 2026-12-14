import { describe, expect, it } from "vitest";
import { analyzeAttendance } from "@/domain/attendance";
import {
  computeSelfReportTrends,
  isStableCheckIn,
  shouldUseShortCheckInForm,
} from "@/domain/checkin";
import { parseAttendanceCsv } from "@/domain/integration";
import { computeOperationalMetrics } from "@/domain/metrics";
import {
  canAccess,
  projectCasesForRole,
  projectSuggestionsForRole,
} from "@/domain/permissions";
import {
  evaluateAdaptiveClarification,
  getRecommendationsForChoice,
} from "@/domain/support";
import { applyCaseTransition, canSendReminder } from "@/domain/workflow";
import {
  getLmsObservationsForStudent,
  VERIFICATION_ATTENDANCE_BY_STUDENT,
} from "@/fixtures/students";
import {
  SYNTHETIC_OPERATIONS_CASES,
  SYNTHETIC_OPERATIONS_FEEDBACKS,
} from "@/fixtures/operations";
import {
  advanceIsoHours,
  advanceIsoMinutes,
  INITIAL_DEMO_CLOCK_ISO,
} from "@/adapters/clock";
import {
  createActiveLmsConsent,
  processDeliveryBatch,
  revokeLmsConsent,
} from "@/adapters/lmsAdapter";
import { DemoWorkflowAdapter } from "@/adapters/workflowAdapter";
import type {
  AttendanceObservation,
  CapsuleGrant,
  CheckInEntry,
  ContextCapsule,
  DeliveryRecord,
  SupportCase,
} from "@/domain/types";

describe("Attendance Engine (A3 & A16)", () => {
  it("computes Rahul baseline 94%, onset W5, crossing W6, latest 69%, and sustained change", () => {
    const rahulObs = getLmsObservationsForStudent("primary", "stu_rahul");
    const result = analyzeAttendance(rahulObs);
    expect(result.baseline).toBe(94);
    expect(result.possibleOnsetWeek).toBe(5);
    expect(result.firstCrossingWeek).toBe(6);
    expect(result.latestObservation?.value).toBe(69);
    expect(result.deltaFromBaseline).toBe(-25);
    expect(result.status).toBe("Sustained change");
    const followUpSteps = result.steps.filter((s) => s.phase === "followup");
    expect(followUpSteps.map((s) => s.nextS)).toEqual([4, 17, 39]);
  });

  it("handles Meera insufficient evidence, Kavya steady, Arjun steady", () => {
    expect(analyzeAttendance(getLmsObservationsForStudent("primary", "stu_meera")).status).toBe(
      "Insufficient evidence"
    );
    expect(analyzeAttendance(getLmsObservationsForStudent("primary", "stu_kavya")).status).toBe(
      "No sustained change"
    );
    expect(analyzeAttendance(getLmsObservationsForStudent("primary", "stu_arjun")).status).toBe(
      "No sustained change"
    );
  });

  it("never marks a single extreme dip as sustained change (verification dataset Rohan)", () => {
    const rohanObs = VERIFICATION_ATTENDANCE_BY_STUDENT.stu_rohan!;
    const result = analyzeAttendance(rohanObs);
    expect(result.status).not.toBe("Sustained change");
    const singleExtreme: AttendanceObservation[] = rohanObs.slice(0, 5);
    const singleDipRes = analyzeAttendance(singleExtreme);
    expect(singleDipRes.currentS).toBeGreaterThanOrEqual(15);
    expect(singleDipRes.status).toBe("Possible change");
  });

  it("resets running sum across missing post-baseline week and accepts 0% when scheduled", () => {
    const obs: AttendanceObservation[] = [
      {
        sourceEventId: "e1",
        studentId: "s1",
        week: 1,
        weekLabel: "Week 1",
        weekStartIso: INITIAL_DEMO_CLOCK_ISO,
        metric: "attendance_pct",
        value: 90,
        scheduledSessions: 5,
        attendedSessions: 5,
        source: "lms_sim",
        eligibility: "eligible",
      },
      {
        sourceEventId: "e2",
        studentId: "s1",
        week: 2,
        weekLabel: "Week 2",
        weekStartIso: INITIAL_DEMO_CLOCK_ISO,
        metric: "attendance_pct",
        value: 90,
        scheduledSessions: 5,
        attendedSessions: 4,
        source: "lms_sim",
        eligibility: "eligible",
      },
      {
        sourceEventId: "e3",
        studentId: "s1",
        week: 3,
        weekLabel: "Week 3",
        weekStartIso: INITIAL_DEMO_CLOCK_ISO,
        metric: "attendance_pct",
        value: 90,
        scheduledSessions: 5,
        attendedSessions: 5,
        source: "lms_sim",
        eligibility: "eligible",
      },
      {
        sourceEventId: "e4",
        studentId: "s1",
        week: 4,
        weekLabel: "Week 4",
        weekStartIso: INITIAL_DEMO_CLOCK_ISO,
        metric: "attendance_pct",
        value: 90,
        scheduledSessions: 5,
        attendedSessions: 4,
        source: "lms_sim",
        eligibility: "eligible",
      },
      {
        sourceEventId: "e5",
        studentId: "s1",
        week: 5,
        weekLabel: "Week 5",
        weekStartIso: INITIAL_DEMO_CLOCK_ISO,
        metric: "attendance_pct",
        value: 0,
        scheduledSessions: 5,
        attendedSessions: 0,
        source: "lms_sim",
        eligibility: "eligible",
      },
      {
        sourceEventId: "e6",
        studentId: "s1",
        week: 6,
        weekLabel: "Week 6",
        weekStartIso: INITIAL_DEMO_CLOCK_ISO,
        metric: "attendance_pct",
        value: null,
        scheduledSessions: 5,
        attendedSessions: null,
        source: "lms_sim",
        eligibility: "missing",
      },
      {
        sourceEventId: "e7",
        studentId: "s1",
        week: 7,
        weekLabel: "Week 7",
        weekStartIso: INITIAL_DEMO_CLOCK_ISO,
        metric: "attendance_pct",
        value: 85,
        scheduledSessions: 5,
        attendedSessions: 4,
        source: "lms_sim",
        eligibility: "eligible",
      },
    ];
    const result = analyzeAttendance(obs);
    expect(result.limitedContinuity).toBe(true);
    expect(result.gapWeeks).toEqual([6]);
    expect(result.currentS).toBe(2);
    expect(result.status).toBe("Possible change");
  });

  it("handles recovery and recurrence without losing historical episode", () => {
    const mk = (week: number, value: number): AttendanceObservation => ({
      sourceEventId: `rec-${week}`,
      studentId: "s_rec",
      week,
      weekLabel: `Week ${week}`,
      weekStartIso: INITIAL_DEMO_CLOCK_ISO,
      metric: "attendance_pct",
      value,
      scheduledSessions: 10,
      attendedSessions: Math.round(value / 10),
      source: "lms_sim",
      eligibility: "eligible",
    });
    const recoveryObs = [
      mk(1, 92),
      mk(2, 92),
      mk(3, 92),
      mk(4, 92),
      mk(5, 75),
      mk(6, 70),
      mk(7, 90),
      mk(8, 91),
    ];
    const recovered = analyzeAttendance(recoveryObs);
    expect(recovered.status).toBe("Recovering");
    expect(recovered.currentS).toBe(0);
    expect(recovered.historicalEpisodes.length).toBe(1);

    const recurrent = analyzeAttendance([...recoveryObs, mk(9, 70), mk(10, 68)]);
    expect(recurrent.status).toBe("Sustained change");
    expect(recurrent.historicalEpisodes.length).toBe(1);
    expect(recurrent.firstCrossingWeek).toBe(9);
  });
});

describe("Check-in & Adaptive Form (A4 & B3)", () => {
  const mkCheckIn = (
    week: number,
    overrides: Partial<CheckInEntry> = {}
  ): CheckInEntry => ({
    id: `ci-${week}`,
    studentId: "stu_rahul",
    week,
    weekLabel: `Week ${week}`,
    stress: "low",
    overwhelm: "low",
    connection: "high",
    routine: "high",
    financialStrain: "low",
    showAllFiveRequested: false,
    createdAt: INITIAL_DEMO_CLOCK_ISO,
    editedAt: INITIAL_DEMO_CLOCK_ISO,
    ...overrides,
  });

  it("does not treat skipped answers as stable", () => {
    const skipped = mkCheckIn(5, { financialStrain: null });
    expect(isStableCheckIn(skipped)).toBe(false);
    expect(shouldUseShortCheckInForm([skipped, mkCheckIn(6)], 7, false)).toBe(false);
  });

  it("shortens to Connection and Routine after two complete stable weeks", () => {
    expect(shouldUseShortCheckInForm([mkCheckIn(5), mkCheckIn(6)], 7, false)).toBe(true);
    expect(shouldUseShortCheckInForm([mkCheckIn(5), mkCheckIn(6)], 7, true)).toBe(false);
  });

  it("computes per-item self-report trends from 4 earlier + 1 later week", () => {
    const entries = [
      mkCheckIn(1, { stress: "low" }),
      mkCheckIn(2, { stress: "low" }),
      mkCheckIn(3, { stress: "low" }),
      mkCheckIn(4, { stress: "low" }),
      mkCheckIn(5, { stress: "high" }),
    ];
    const trends = computeSelfReportTrends(entries);
    const stressTrend = trends.find((t) => t.key === "stress");
    expect(stressTrend?.direction).toBe("increased");
    expect(stressTrend?.earlierMedian).toBe("low");
  });
});

describe("Support Clarification & Adaptive Gain (A5 & B3)", () => {
  it("keeps ragging/harassment on official route and habit on private Counselling only", () => {
    const ragging = getRecommendationsForChoice("ragging_harassment");
    expect(ragging.officialGuidanceOnly).toBe(true);
    expect(ragging.desks).toHaveLength(0);

    const habit = getRecommendationsForChoice("habit_support");
    expect(habit.strictlyPrivateCounsellingOnly).toBe(true);
    expect(habit.desks.map((d) => d.deskId)).toEqual(["counselling"]);
  });

  it("evaluates adaptive margin gain deterministically", () => {
    const evalRes = evaluateAdaptiveClarification();
    expect(evalRes.useAdaptiveQuestion).toBe(true);
    expect(evalRes.expectedMarginGain).toBeGreaterThan(0);
  });
});

describe("Workflow State Machine, Deduplication, 48h Cooldown & Transfers (A6, A7, A9, A17)", () => {
  it("deduplicates submissions by submissionToken + deskId", () => {
    const first = DemoWorkflowAdapter.submit({
      existingCases: [],
      studentId: "stu_rahul",
      studentReference: "STU-1041",
      items: [
        { deskId: "academic_flexibility", action: "Lab extension" },
        { deskId: "financial_aid", action: "Travel assistance" },
      ],
      submissionToken: "tok-1",
      nowIso: INITIAL_DEMO_CLOCK_ISO,
      datasetId: "primary",
    });
    expect(first.createdCases).toHaveLength(2);
    const second = DemoWorkflowAdapter.submit({
      existingCases: first.createdCases,
      studentId: "stu_rahul",
      studentReference: "STU-1041",
      items: [
        { deskId: "academic_flexibility", action: "Lab extension" },
        { deskId: "financial_aid", action: "Travel assistance" },
      ],
      submissionToken: "tok-1",
      nowIso: INITIAL_DEMO_CLOCK_ISO,
      datasetId: "primary",
    });
    expect(second.createdCases).toHaveLength(0);
    expect(second.skippedDuplicates).toBe(2);
  });

  it("enforces exact 48h reminder boundary using injected clock", () => {
    const sub = DemoWorkflowAdapter.submit({
      existingCases: [],
      studentId: "stu_rahul",
      studentReference: "STU-1041",
      items: [{ deskId: "academic_flexibility", action: "Lab extension" }],
      submissionToken: "tok-rem",
      nowIso: INITIAL_DEMO_CLOCK_ISO,
      datasetId: "primary",
    });
    const c0 = sub.createdCases[0]!;
    const rem1 = DemoWorkflowAdapter.remind({
      supportCase: c0,
      actorRole: "student",
      nowIso: INITIAL_DEMO_CLOCK_ISO,
      expectedVersion: c0.version,
    });
    expect(rem1.ok).toBe(true);
    const c1 = rem1.updatedCase!;

    const at47h59m = advanceIsoMinutes(advanceIsoHours(INITIAL_DEMO_CLOCK_ISO, 47), 59);
    expect(canSendReminder(c1, at47h59m).allowed).toBe(false);
    const failRem = DemoWorkflowAdapter.remind({
      supportCase: c1,
      actorRole: "student",
      nowIso: at47h59m,
      expectedVersion: c1.version,
    });
    expect(failRem.ok).toBe(false);

    const at48h00m = advanceIsoHours(INITIAL_DEMO_CLOCK_ISO, 48);
    expect(canSendReminder(c1, at48h00m).allowed).toBe(true);
    const okRem = DemoWorkflowAdapter.remind({
      supportCase: c1,
      actorRole: "student",
      nowIso: at48h00m,
      expectedVersion: c1.version,
    });
    expect(okRem.ok).toBe(true);
  });

  it("handles decline vs approve transfer while keeping case ID and blocking habit transfer", () => {
    const sub = DemoWorkflowAdapter.submit({
      existingCases: [],
      studentId: "stu_rahul",
      studentReference: "STU-1041",
      items: [
        { deskId: "academic_flexibility", action: "Deadline query" },
        { deskId: "counselling", action: "Habit support", isHabitRestricted: true },
      ],
      submissionToken: "tok-tr",
      nowIso: INITIAL_DEMO_CLOCK_ISO,
      datasetId: "primary",
    });
    const acad = sub.createdCases[0]!;
    const habit = sub.createdCases[1]!;

    const blockedHabitTransfer = applyCaseTransition({
      supportCase: habit,
      actorRole: "desk_staff",
      action: "propose_transfer",
      targetDeskId: "faculty_mentor",
      transferReason: "Test",
      nowIso: INITIAL_DEMO_CLOCK_ISO,
      expectedVersion: habit.version,
      eventId: "e-block",
    });
    expect(blockedHabitTransfer.ok).toBe(false);

    const proposed1 = DemoWorkflowAdapter.proposeTransfer({
      supportCase: acad,
      actorRole: "desk_staff",
      targetDeskId: "faculty_mentor",
      transferReason: "Study plan focus",
      nowIso: INITIAL_DEMO_CLOCK_ISO,
      expectedVersion: acad.version,
    });
    expect(proposed1.ok).toBe(true);
    const declined = DemoWorkflowAdapter.declineTransfer({
      supportCase: proposed1.updatedCase!,
      actorRole: "student",
      nowIso: INITIAL_DEMO_CLOCK_ISO,
      expectedVersion: proposed1.updatedCase!.version,
    });
    expect(declined.ok).toBe(true);
    expect(declined.updatedCase!.deskId).toBe("academic_flexibility");
    expect(declined.updatedCase!.state).toBe("Submitted");

    const proposed2 = DemoWorkflowAdapter.proposeTransfer({
      supportCase: declined.updatedCase!,
      actorRole: "desk_staff",
      targetDeskId: "faculty_mentor",
      transferReason: "Department mentor best suited",
      nowIso: INITIAL_DEMO_CLOCK_ISO,
      expectedVersion: declined.updatedCase!.version,
    });
    const approved = DemoWorkflowAdapter.approveTransfer({
      supportCase: proposed2.updatedCase!,
      actorRole: "student",
      nowIso: INITIAL_DEMO_CLOCK_ISO,
      expectedVersion: proposed2.updatedCase!.version,
    });
    expect(approved.ok).toBe(true);
    expect(approved.updatedCase!.id).toBe(acad.id);
    expect(approved.updatedCase!.deskId).toBe("faculty_mentor");
    expect(approved.revokeGrantForCase).toBe(true);
  });
});

describe("Permissions, Suppression & Integration Layer (B1, B2, B4, B5)", () => {
  it("isolates habit cases from non-counselling roles and revokes/expires grants independently", () => {
    const habitCase: SupportCase = {
      id: "c_hab",
      reference: "CES-999",
      studentId: "stu_rahul",
      studentReference: "STU-1041",
      deskId: "counselling",
      ownerId: null,
      action: "Private habit counselling",
      state: "Submitted",
      isHabitRestricted: true,
      openedAt: INITIAL_DEMO_CLOCK_ISO,
      dueAt: advanceIsoHours(INITIAL_DEMO_CLOCK_ISO, 48),
      firstResponseAt: null,
      lastReminderAt: null,
      latestOutcome: null,
      resolutionVersion: 0,
      reopenedCount: 0,
      version: 1,
      submissionToken: "t-hab",
      transferProposal: null,
      capsuleId: null,
      sourceDataset: "primary",
    };

    expect(
      projectCasesForRole({
        context: { role: "desk_staff", assignedDeskId: "academic_flexibility", nowIso: INITIAL_DEMO_CLOCK_ISO },
        cases: [habitCase],
        grants: [],
        capsules: {},
      })
    ).toHaveLength(0);

    expect(
      projectCasesForRole({
        context: { role: "desk_staff", assignedDeskId: "counselling", nowIso: INITIAL_DEMO_CLOCK_ISO },
        cases: [habitCase],
        grants: [],
        capsules: {},
      })
    ).toHaveLength(1);

    const capsule: ContextCapsule = {
      id: "cap1",
      studentId: "stu_rahul",
      requestedAdjustment: "Lab reschedule",
      availability: "Tue/Thu 2-4 PM",
      preferredContact: "Campus portal",
      updatedAt: INITIAL_DEMO_CLOCK_ISO,
    };
    const gActive: CapsuleGrant = {
      id: "g1",
      capsuleId: "cap1",
      studentId: "stu_rahul",
      recipientDeskId: "academic_flexibility",
      caseId: "c1",
      sectionIds: ["requested_adjustment"],
      grantedAt: INITIAL_DEMO_CLOCK_ISO,
      expiresAt: advanceIsoHours(INITIAL_DEMO_CLOCK_ISO, 24),
      revokedAt: null,
    };
    const gRevoked: CapsuleGrant = {
      ...gActive,
      id: "g2",
      recipientDeskId: "financial_aid",
      revokedAt: INITIAL_DEMO_CLOCK_ISO,
    };
    expect(
      canAccess(
        { role: "desk_staff", assignedDeskId: "academic_flexibility", nowIso: INITIAL_DEMO_CLOCK_ISO },
        "capsule_grant",
        { grant: gActive }
      )
    ).toBe(true);
    expect(
      canAccess(
        { role: "desk_staff", assignedDeskId: "financial_aid", nowIso: INITIAL_DEMO_CLOCK_ISO },
        "capsule_grant",
        { grant: gRevoked }
      )
    ).toBe(false);
    expect(
      canAccess(
        {
          role: "desk_staff",
          assignedDeskId: "academic_flexibility",
          nowIso: advanceIsoHours(INITIAL_DEMO_CLOCK_ISO, 25),
        },
        "capsule_grant",
        { grant: gActive }
      )
    ).toBe(false);
    expect(
      projectSuggestionsForRole("support_officer", [
        {
          id: "s1",
          studentId: "stu_rahul",
          studentReference: "STU-1041",
          deskId: "counselling",
          actionLabel: "Habit",
          evidenceRefs: [],
          explanation: "x",
          reviewConsent: true,
          state: "pending_review",
          officerNote: null,
          proposedDeskId: null,
          createdAt: INITIAL_DEMO_CLOCK_ISO,
          reviewedAt: null,
        },
      ])
    ).toHaveLength(0);
    expect(capsule.id).toBe("cap1");
  });

  it("suppresses operational metrics below 5 distinct students and applies complementary suppression", () => {
    const smallReport = computeOperationalMetrics({
      cases: SYNTHETIC_OPERATIONS_CASES.slice(0, 3),
      feedbacks: [],
      nowIso: INITIAL_DEMO_CLOCK_ISO,
    });
    expect(smallReport.suppressedOverall).toBe(true);

    const largeReport = computeOperationalMetrics({
      cases: SYNTHETIC_OPERATIONS_CASES,
      feedbacks: SYNTHETIC_OPERATIONS_FEEDBACKS,
      nowIso: INITIAL_DEMO_CLOCK_ISO,
    });
    expect(largeReport.suppressedOverall).toBe(false);
    const suppressedDesks = largeReport.deskBreakdown.filter((d) => d.suppressed);
    expect(suppressedDesks.length).toBeGreaterThanOrEqual(2);
  });

  it("blocks duplicate events and rejects queued deliveries after consent revocation", () => {
    const active = createActiveLmsConsent("stu_rahul", INITIAL_DEMO_CLOCK_ISO);
    const queued: DeliveryRecord[] = [
      {
        id: "d1",
        sourceEventId: "evt_dup",
        studentId: "stu_rahul",
        week: 8,
        value: 88,
        eligibility: "eligible",
        source: "lms_sim",
        status: "failed",
        attempt: 1,
        queuedAt: INITIAL_DEMO_CLOCK_ISO,
        nextRetryAt: null,
        processedAt: null,
        cursor: 7,
        errorMessage: "Transient timeout",
      },
    ];
    const firstRetry = processDeliveryBatch({
      deliveries: queued,
      existingObservations: [],
      processedEventIds: [],
      consent: active,
      integrationPaused: false,
      nowIso: INITIAL_DEMO_CLOCK_ISO,
      cursor: 7,
    });
    expect(firstRetry.observations).toHaveLength(1);

    const dupRetry = processDeliveryBatch({
      deliveries: [{ ...queued[0]!, status: "failed" }],
      existingObservations: firstRetry.observations,
      processedEventIds: firstRetry.processedEventIds,
      consent: active,
      integrationPaused: false,
      nowIso: INITIAL_DEMO_CLOCK_ISO,
      cursor: firstRetry.cursor,
    });
    expect(dupRetry.deduplicatedCount).toBe(1);
    expect(dupRetry.observations).toHaveLength(1);

    const revoked = revokeLmsConsent(active, "stu_rahul", INITIAL_DEMO_CLOCK_ISO);
    const afterRevoke = processDeliveryBatch({
      deliveries: [{ ...queued[0]!, id: "d2", sourceEventId: "evt_new", status: "paused" }],
      existingObservations: firstRetry.observations,
      processedEventIds: firstRetry.processedEventIds,
      consent: revoked,
      integrationPaused: false,
      nowIso: INITIAL_DEMO_CLOCK_ISO,
      cursor: firstRetry.cursor,
    });
    expect(afterRevoke.rejectedCount).toBe(1);
    expect(afterRevoke.observations).toHaveLength(1);
  });

  it("validates CSV imports and rejects formulas, sensitive columns, and invalid counts", () => {
    const goodCsv = [
      "student_ref,week,week_start,scheduled_sessions,attended_sessions",
      "STU-1041,1,2026-11-02,10,9",
      "STU-1041,2,2026-11-09,0,0",
    ].join("\n");
    const parsed = parseAttendanceCsv(goodCsv, "stu_rahul", "STU-1041");
    expect(parsed.headerError).toBeNull();
    expect(parsed.validObservations).toHaveLength(2);
    expect(parsed.validObservations[1]!.eligibility).toBe("no_scheduled_classes");

    const badHeader = parseAttendanceCsv(
      "student_ref,week,week_start,scheduled_sessions,attended_sessions,diagnosis\nSTU-1041,1,2026-11-02,10,9,none",
      "stu_rahul",
      "STU-1041"
    );
    expect(badHeader.headerError).not.toBeNull();

    const formulaCsv = parseAttendanceCsv(
      "student_ref,week,week_start,scheduled_sessions,attended_sessions\nSTU-1041,1,2026-11-02,10,=SUM(1,2)",
      "stu_rahul",
      "STU-1041"
    );
    expect(formulaCsv.rows[0]!.error).not.toBeNull();
    expect(formulaCsv.validObservations).toHaveLength(0);
  });
});
