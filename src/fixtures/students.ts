import type { AttendanceObservation, DatasetId, StudentProfile } from "@/domain/types";

const WEEK_DATES = [
  "2026-11-02T04:30:00.000Z",
  "2026-11-09T04:30:00.000Z",
  "2026-11-16T04:30:00.000Z",
  "2026-11-23T04:30:00.000Z",
  "2026-11-30T04:30:00.000Z",
  "2026-12-07T04:30:00.000Z",
  "2026-12-14T04:30:00.000Z",
];

function buildWeeklyObservations(
  studentId: string,
  percentages: number[]
): AttendanceObservation[] {
  return percentages.map((pct, index) => {
    const week = index + 1;
    const scheduled = 10;
    const attended = Math.round((pct / 100) * scheduled);
    return {
      sourceEventId: `lms-${studentId}-w${week}`,
      studentId,
      week,
      weekLabel: `Week ${week}`,
      weekStartIso: WEEK_DATES[index] ?? "2026-12-14T04:30:00.000Z",
      metric: "attendance_pct",
      value: pct,
      scheduledSessions: scheduled,
      attendedSessions: attended,
      source: "lms_sim",
      eligibility: "eligible",
    };
  });
}

export const PRIMARY_STUDENTS: StudentProfile[] = [
  {
    id: "stu_rahul",
    referenceCode: "STU-1041",
    displayName: "Rahul",
    programme: "B.Tech Computer Science",
    yearLabel: "Second Year",
    scenarioId: "rahul_family_care",
    presenterStory: "Caring for a sick family member — chooses flexibility and aid independently",
    lmsAccountLabel: "rahul.1041@campus-demo.edu.in (Synthetic)",
    courseCode: "CS204 · Data Structures Lab",
  },
  {
    id: "stu_meera",
    referenceCode: "STU-1088",
    displayName: "Meera",
    programme: "B.A. Economics",
    yearLabel: "First Year",
    scenarioId: "meera_first_year",
    presenterStory: "First year away from home, hostel and language adjustment — insufficient evidence, immediate help",
    lmsAccountLabel: "meera.1088@campus-demo.edu.in (Synthetic)",
    courseCode: "EC102 · Microeconomics",
  },
  {
    id: "stu_kavya",
    referenceCode: "STU-1056",
    displayName: "Kavya",
    programme: "B.Com Honours",
    yearLabel: "Third Year",
    scenarioId: "kavya_costs",
    presenterStory: "Unexpected travel and hostel costs — steady attendance, voluntary financial request",
    lmsAccountLabel: "kavya.1056@campus-demo.edu.in (Synthetic)",
    courseCode: "CM301 · Corporate Accounting",
  },
  {
    id: "stu_arjun",
    referenceCode: "STU-1072",
    displayName: "Arjun",
    programme: "B.Tech Information Technology",
    yearLabel: "Final Year",
    scenarioId: "arjun_interview",
    presenterStory: "Strong coder seeking interview practice — Communication Lab and Career Mentor without any warning",
    lmsAccountLabel: "arjun.1072@campus-demo.edu.in (Synthetic)",
    courseCode: "IT402 · Systems Design",
  },
];

export const PRIMARY_ATTENDANCE_BY_STUDENT: Record<string, AttendanceObservation[]> = {
  stu_rahul: buildWeeklyObservations("stu_rahul", [95, 93, 94, 94, 87, 78, 69]),
  stu_meera: buildWeeklyObservations("stu_meera", [89, 90]),
  stu_kavya: buildWeeklyObservations("stu_kavya", [91, 93, 92, 92, 92, 91, 93]),
  stu_arjun: buildWeeklyObservations("stu_arjun", [96, 95, 93, 96, 95, 94, 96]),
};

export const VERIFICATION_STUDENTS: StudentProfile[] = [
  {
    id: "stu_devika",
    referenceCode: "STU-2104",
    displayName: "Devika",
    programme: "B.Sc. Physics",
    yearLabel: "Second Year",
    scenarioId: "verif_steady",
    presenterStory: "Verification profile: steady ~81% attendance without alert",
    lmsAccountLabel: "devika.2104@campus-demo.edu.in (Synthetic)",
    courseCode: "PH201 · Optics",
  },
  {
    id: "stu_vikram",
    referenceCode: "STU-2119",
    displayName: "Vikram",
    programme: "B.Tech Mechanical",
    yearLabel: "Third Year",
    scenarioId: "verif_sustained",
    presenterStory: "Verification profile: sustained change from 91% baseline to 68%",
    lmsAccountLabel: "vikram.2119@campus-demo.edu.in (Synthetic)",
    courseCode: "ME305 · Thermodynamics",
  },
  {
    id: "stu_nandini",
    referenceCode: "STU-2133",
    displayName: "Nandini",
    programme: "B.Des Product Design",
    yearLabel: "First Year",
    scenarioId: "verif_insufficient",
    presenterStory: "Verification profile: 3 weeks only (insufficient evidence)",
    lmsAccountLabel: "nandini.2133@campus-demo.edu.in (Synthetic)",
    courseCode: "DS103 · Studio Foundations",
  },
  {
    id: "stu_rohan",
    referenceCode: "STU-2147",
    displayName: "Rohan",
    programme: "BBA Management",
    yearLabel: "Second Year",
    scenarioId: "verif_single_dip",
    presenterStory: "Verification profile: single extreme dip at Week 5 followed by 94% (Possible change, not sustained)",
    lmsAccountLabel: "rohan.2147@campus-demo.edu.in (Synthetic)",
    courseCode: "MG204 · Operations",
  },
];

export const VERIFICATION_ATTENDANCE_BY_STUDENT: Record<string, AttendanceObservation[]> = {
  stu_devika: buildWeeklyObservations("stu_devika", [80, 82, 81, 81, 79, 80, 81]),
  stu_vikram: buildWeeklyObservations("stu_vikram", [90, 92, 91, 91, 82, 74, 68]),
  stu_nandini: buildWeeklyObservations("stu_nandini", [85, 86, 84]),
  stu_rohan: buildWeeklyObservations("stu_rohan", [94, 92, 95, 93, 70, 94, 93]),
};

export function getStudentsForDataset(datasetId: DatasetId): StudentProfile[] {
  return datasetId === "verification" ? VERIFICATION_STUDENTS : PRIMARY_STUDENTS;
}

export function getLmsObservationsForStudent(
  datasetId: DatasetId,
  studentId: string
): AttendanceObservation[] {
  const source =
    datasetId === "verification"
      ? VERIFICATION_ATTENDANCE_BY_STUDENT
      : PRIMARY_ATTENDANCE_BY_STUDENT;
  return source[studentId] ? [...source[studentId]!] : [];
}
