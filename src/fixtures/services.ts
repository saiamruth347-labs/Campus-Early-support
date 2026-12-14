import type { DeskId, ServiceDeskInfo } from "@/domain/types";

export const SERVICE_DESKS: ServiceDeskInfo[] = [
  {
    id: "academic_flexibility",
    name: "Academic Flexibility Desk",
    category: "academic",
    purpose:
      "Coordinate temporary assignment extensions, lab make-up slots, or assessment schedule adjustments.",
    whatYouCanRequest:
      "Short deadline extensions, rescheduled lab evaluations, or a review of missed practicals.",
    whatHappensNext:
      "An academic coordinator reviews your request and replies with a concrete scheduling option.",
    fictionalResponseTarget: "Fictional target: within 1 working day",
    disclaimer: "Submitting a request opens a conversation; extensions are not guaranteed automatically.",
    defaultOwnerId: "staff_anita",
    staffOwners: [
      { id: "staff_anita", name: "Anita Rao", title: "Academic Coordinator" },
      { id: "staff_suresh", name: "Suresh Nair", title: "Lab Scheduling Advisor" },
    ],
    hoursLabel: "Mon–Fri · 09:00–17:00 IST",
    weekdaysOpen: [1, 2, 3, 4, 5],
    openMinutesIst: 540,
    closeMinutesIst: 1020,
    outOfHoursGuidance:
      "Submit your request anytime; the desk processes new requests on the next working morning at 09:00 IST.",
    locationLabel: "Academic Block A · Room 104 (Simulated)",
  },
  {
    id: "faculty_mentor",
    name: "Faculty Mentor Desk",
    category: "academic",
    purpose:
      "Connect with a departmental mentor for study planning, course pacing, or catching up after missed weeks.",
    whatYouCanRequest:
      "A 20-minute catch-up plan, weekly study pacing guidance, or help prioritising coursework.",
    whatHappensNext:
      "A faculty mentor from your department offers two upcoming slot choices.",
    fictionalResponseTarget: "Fictional target: within 2 working days",
    disclaimer: "Mentors see only your student reference and selected request unless you share more.",
    defaultOwnerId: "staff_karthik",
    staffOwners: [
      { id: "staff_karthik", name: "Prof. Karthik Iyer", title: "Department Mentor" },
      { id: "staff_leela", name: "Dr. Leela Krishnan", title: "Undergraduate Advisor" },
    ],
    hoursLabel: "Mon–Fri · 09:30–16:30 IST",
    weekdaysOpen: [1, 2, 3, 4, 5],
    openMinutesIst: 570,
    closeMinutesIst: 990,
    outOfHoursGuidance:
      "You can request a mentor slot after hours; confirmation arrives during mentoring hours.",
    locationLabel: "Faculty Wing B · Room 212 (Simulated)",
  },
  {
    id: "financial_aid",
    name: "Financial Aid Desk",
    category: "financial",
    purpose:
      "Provide information on emergency stipends, fee instalment options, hostel waivers, and travel assistance.",
    whatYouCanRequest:
      "An exploratory conversation on emergency funds, fee deferrals, or commute/hostel relief.",
    whatHappensNext:
      "A financial aid advisor shares eligible scheme options without requiring bank details upfront.",
    fictionalResponseTarget: "Fictional target: within 2 working days",
    disclaimer:
      "Submitting an inquiry starts an eligibility check only; no award is promised upfront.",
    defaultOwnerId: "staff_priya",
    staffOwners: [
      { id: "staff_priya", name: "Priya Deshmukh", title: "Financial Aid Officer" },
      { id: "staff_farhan", name: "Farhan Siddiqui", title: "Scholarships Advisor" },
    ],
    hoursLabel: "Mon–Fri · 09:30–17:00 IST",
    weekdaysOpen: [1, 2, 3, 4, 5],
    openMinutesIst: 570,
    closeMinutesIst: 1020,
    outOfHoursGuidance:
      "Fee-extension and emergency fund inquiries queued outside working hours are picked up at 09:30 IST.",
    locationLabel: "Student Services Pavilion · Counter 3 (Simulated)",
  },
  {
    id: "first_year_support",
    name: "First-Year Support Desk",
    category: "first_year",
    purpose:
      "Help new students settle into campus life, hostel logistics, peer activity groups, and language comfort.",
    whatYouCanRequest:
      "Orientation walkthroughs, hostel guidance, peer study circles, or spoken-English/local language practice.",
    whatHappensNext:
      "A first-year transition coordinator shares upcoming group timetables and hostel help options.",
    fictionalResponseTarget: "Fictional target: within 1 working day",
    disclaimer:
      "Participation in groups is always optional; no automatic buddy matching is ever triggered.",
    defaultOwnerId: "staff_neha",
    staffOwners: [
      { id: "staff_neha", name: "Neha Kulkarni", title: "First-Year Coordinator" },
      { id: "staff_thomas", name: "Thomas George", title: "Hostel Liaison" },
    ],
    hoursLabel: "Mon–Sat · 09:00–17:30 IST",
    weekdaysOpen: [1, 2, 3, 4, 5, 6],
    openMinutesIst: 540,
    closeMinutesIst: 1050,
    outOfHoursGuidance:
      "Check upcoming orientation workshops in the Resource Directory or queue a request for tomorrow morning.",
    locationLabel: "Student Activity Centre · Ground Floor (Simulated)",
  },
  {
    id: "communication_lab",
    name: "Communication Lab",
    category: "career",
    purpose:
      "Practice technical explanations, presentation clarity, and interview communication in a low-pressure setting.",
    whatYouCanRequest:
      "A 30-minute interview speaking practice or technical explanation feedback session.",
    whatHappensNext:
      "A lab coach confirms a practice slot and shares optional warm-up prompts.",
    fictionalResponseTarget: "Fictional target: within 2 working days",
    disclaimer: "Open to every student regardless of attendance history.",
    defaultOwnerId: "staff_roshni",
    staffOwners: [
      { id: "staff_roshni", name: "Roshni Verma", title: "Communication Coach" },
    ],
    hoursLabel: "Mon–Fri · 10:00–18:00 IST",
    weekdaysOpen: [1, 2, 3, 4, 5],
    openMinutesIst: 600,
    closeMinutesIst: 1080,
    outOfHoursGuidance:
      "Slot requests logged outside lab hours are scheduled at the next 10:00 IST opening.",
    locationLabel: "Library Annex · Studio 2 (Simulated)",
  },
  {
    id: "career_mentor",
    name: "Career Mentor Desk",
    category: "career",
    purpose:
      "Offer mock interviews, resume feedback, and placement preparation sessions.",
    whatYouCanRequest:
      "A mock technical or HR interview, CV review, or internship preparation check-in.",
    whatHappensNext:
      "A career mentor proposes available practice slots and preparation checklist.",
    fictionalResponseTarget: "Fictional target: within 2 working days",
    disclaimer: "Practice reviews are coaching sessions and do not evaluate grades.",
    defaultOwnerId: "staff_varun",
    staffOwners: [
      { id: "staff_varun", name: "Varun Menon", title: "Career Coach" },
    ],
    hoursLabel: "Mon–Fri · 10:30–18:00 IST",
    weekdaysOpen: [1, 2, 3, 4, 5],
    openMinutesIst: 630,
    closeMinutesIst: 1080,
    outOfHoursGuidance:
      "Career Mentor sessions open at 10:30 IST on weekdays; submitted requests are queued automatically.",
    locationLabel: "Placement Cell · Room 12 (Simulated)",
  },
  {
    id: "counselling",
    name: "Private Counselling Desk",
    category: "counselling",
    purpose:
      "Provide confidential one-to-one counselling conversations by explicit student request only.",
    whatYouCanRequest:
      "An initial private appointment with a campus counsellor.",
    whatHappensNext:
      "Only assigned Counselling staff see this request. It is never transferred or included in general analytics.",
    fictionalResponseTarget: "Fictional target: within 1 working day",
    disclaimer:
      "Always opt-in. For immediate safety concerns in India, use Urgent Help and call 112 directly.",
    defaultOwnerId: "staff_asha",
    staffOwners: [
      { id: "staff_asha", name: "Dr. Asha Sen", title: "Campus Counsellor" },
    ],
    hoursLabel: "Mon–Fri · 09:00–17:00 IST",
    weekdaysOpen: [1, 2, 3, 4, 5],
    openMinutesIst: 540,
    closeMinutesIst: 1020,
    outOfHoursGuidance:
      "This demo cannot contact staff after hours. Use Urgent Help for immediate safety guidance (Call 112 in India).",
    locationLabel: "Wellness Wing · Private Suite 1 (Simulated)",
  },
];

export const DESK_BY_ID: Record<DeskId, ServiceDeskInfo> = Object.fromEntries(
  SERVICE_DESKS.map((d) => [d.id, d])
) as Record<DeskId, ServiceDeskInfo>;
