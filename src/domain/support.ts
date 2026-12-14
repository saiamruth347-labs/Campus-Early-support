import type { ClarificationChoice, DeskId } from "./types";

export interface ClarificationOption {
  id: ClarificationChoice;
  label: string;
  description: string;
}

export const CLARIFICATION_OPTIONS: ClarificationOption[] = [
  {
    id: "family_responsibilities",
    label: "Family responsibilities",
    description: "Caring duties, travel home, or temporary family commitments.",
  },
  {
    id: "settling_in",
    label: "Settling into college",
    description: "Hostel life, new city, language comfort, or finding campus groups.",
  },
  {
    id: "money_travel",
    label: "Money or travel costs",
    description: "Commute costs, hostel fees, books, or unexpected expenses.",
  },
  {
    id: "interview_practice",
    label: "Interview practice",
    description: "Mock interviews, technical communication, or career readiness.",
  },
  {
    id: "habit_support",
    label: "A habit I want help with",
    description: "Private one-to-one counselling support only. Never shared elsewhere.",
  },
  {
    id: "something_else",
    label: "Something else",
    description: "Browse all practical services without choosing a topic.",
  },
  {
    id: "not_sure",
    label: "I'm not sure",
    description: "Explore available support options at your own pace.",
  },
  {
    id: "skip",
    label: "Skip",
    description: "Go straight to available desks without answering.",
  },
  {
    id: "ragging_harassment",
    label: "Ragging or harassment",
    description: "View the official institutional anti-ragging and grievance route.",
  },
];

export interface DeskSuggestionSpec {
  deskId: DeskId;
  suggestedAction: string;
  optInOnly: boolean;
}

export interface ClarificationRecommendation {
  choice: ClarificationChoice;
  officialGuidanceOnly: boolean;
  strictlyPrivateCounsellingOnly: boolean;
  desks: DeskSuggestionSpec[];
  guidanceBanner: string;
}

export function getRecommendationsForChoice(
  choice: ClarificationChoice | null
): ClarificationRecommendation {
  if (choice === "ragging_harassment") {
    return {
      choice,
      officialGuidanceOnly: true,
      strictlyPrivateCounsellingOnly: false,
      desks: [],
      guidanceBanner:
        "Use the institution's official Anti-Ragging Committee, Internal Complaints Committee (ICC), or official campus grievance portal. Campus Early Support does not replace formal grievance reporting.",
    };
  }

  if (choice === "habit_support") {
    return {
      choice,
      officialGuidanceOnly: false,
      strictlyPrivateCounsellingOnly: true,
      desks: [
        {
          deskId: "counselling",
          suggestedAction: "Private confidential Counselling session",
          optInOnly: true,
        },
      ],
      guidanceBanner:
        "Habit support is handled exclusively as a private Counselling request. It cannot be transferred, shared via capsules, or shown in general reviews.",
    };
  }

  if (choice === "family_responsibilities") {
    return {
      choice,
      officialGuidanceOnly: false,
      strictlyPrivateCounsellingOnly: false,
      desks: [
        {
          deskId: "academic_flexibility",
          suggestedAction: "Request deadline or assessment flexibility",
          optInOnly: false,
        },
        {
          deskId: "faculty_mentor",
          suggestedAction: "Request a short check-in with a Faculty Mentor",
          optInOnly: false,
        },
        {
          deskId: "financial_aid",
          suggestedAction: "Explore temporary financial or travel assistance",
          optInOnly: false,
        },
      ],
      guidanceBanner:
        "Practical academic, mentoring, and financial options are shown below. Optional Counselling remains separate and unchecked.",
    };
  }

  if (choice === "settling_in") {
    return {
      choice,
      officialGuidanceOnly: false,
      strictlyPrivateCounsellingOnly: false,
      desks: [
        {
          deskId: "first_year_support",
          suggestedAction:
            "Explore orientation, group activities, hostel guidance, or language practice",
          optInOnly: false,
        },
        {
          deskId: "counselling",
          suggestedAction: "Optional one-to-one Counselling conversation",
          optInOnly: true,
        },
      ],
      guidanceBanner:
        "First-year orientation, hostel, and language practice options are available immediately. Counselling is optional and unchecked by default.",
    };
  }

  if (choice === "money_travel") {
    return {
      choice,
      officialGuidanceOnly: false,
      strictlyPrivateCounsellingOnly: false,
      desks: [
        {
          deskId: "financial_aid",
          suggestedAction:
            "Explore scholarships, emergency funds, or hostel and transport assistance",
          optInOnly: false,
        },
      ],
      guidanceBanner:
        "No bank details or proof of hardship are required to submit an initial Financial Aid inquiry.",
    };
  }

  if (choice === "interview_practice") {
    return {
      choice,
      officialGuidanceOnly: false,
      strictlyPrivateCounsellingOnly: false,
      desks: [
        {
          deskId: "communication_lab",
          suggestedAction: "Book a Communication Lab interview practice session",
          optInOnly: false,
        },
        {
          deskId: "career_mentor",
          suggestedAction: "Request a Career Mentor mock interview and review",
          optInOnly: false,
        },
      ],
      guidanceBanner:
        "Skill-building and career coaching desks are open regardless of attendance patterns.",
    };
  }

  const fallbackChoice: ClarificationChoice = choice ?? "skip";
  return {
    choice: fallbackChoice,
    officialGuidanceOnly: false,
    strictlyPrivateCounsellingOnly: false,
    desks: [
      {
        deskId: "academic_flexibility",
        suggestedAction: "Ask about deadline or assessment flexibility",
        optInOnly: false,
      },
      {
        deskId: "financial_aid",
        suggestedAction: "Explore scholarships, emergency funds, or transport support",
        optInOnly: false,
      },
      {
        deskId: "first_year_support",
        suggestedAction: "Orientation, hostel guidance, groups, or language practice",
        optInOnly: false,
      },
      {
        deskId: "faculty_mentor",
        suggestedAction: "Request a conversation with a Faculty Mentor",
        optInOnly: false,
      },
      {
        deskId: "communication_lab",
        suggestedAction: "Schedule a Communication Lab session",
        optInOnly: false,
      },
      {
        deskId: "career_mentor",
        suggestedAction: "Schedule a Career Mentor review or mock interview",
        optInOnly: false,
      },
      {
        deskId: "counselling",
        suggestedAction: "Optional confidential Counselling request",
        optInOnly: true,
      },
    ],
    guidanceBanner:
      "Browse any practical campus desk below and select only what feels useful right now.",
  };
}

export type SupportIntentKey =
  | "academic_flexibility"
  | "financial_aid"
  | "first_year_support"
  | "career_mentor";

export interface AdaptiveCandidateQuestion {
  id: string;
  prompt: string;
  answers: {
    id: string;
    label: string;
    priorWeight: number;
    scoreDelta: Record<SupportIntentKey, number>;
  }[];
}

export const ADAPTIVE_CANDIDATE_QUESTIONS: AdaptiveCandidateQuestion[] = [
  {
    id: "practical_focus",
    prompt: "Which practical barrier feels most immediate this week?",
    answers: [
      {
        id: "deadlines_classes",
        label: "Keeping up with labs, deadlines, or missed sessions",
        priorWeight: 0.35,
        scoreDelta: {
          academic_flexibility: 0.55,
          financial_aid: 0.1,
          first_year_support: 0.1,
          career_mentor: 0.05,
        },
      },
      {
        id: "commute_fees",
        label: "Travel, hostel, or unexpected day-to-day costs",
        priorWeight: 0.25,
        scoreDelta: {
          academic_flexibility: 0.05,
          financial_aid: 0.65,
          first_year_support: 0.1,
          career_mentor: 0.0,
        },
      },
      {
        id: "campus_navigation",
        label: "Finding my footing in campus routines or groups",
        priorWeight: 0.2,
        scoreDelta: {
          academic_flexibility: 0.1,
          financial_aid: 0.05,
          first_year_support: 0.6,
          career_mentor: 0.05,
        },
      },
      {
        id: "skip",
        label: "Skip",
        priorWeight: 0.2,
        scoreDelta: {
          academic_flexibility: 0,
          financial_aid: 0,
          first_year_support: 0,
          career_mentor: 0,
        },
      },
    ],
  },
];

function computeMargin(scores: Record<SupportIntentKey, number>): number {
  const vals = Object.values(scores).sort((a, b) => b - a);
  return Math.round(((vals[0] ?? 0) - (vals[1] ?? 0)) * 1000) / 1000;
}

export interface AdaptiveQuestionEvaluation {
  useAdaptiveQuestion: boolean;
  question: AdaptiveCandidateQuestion | null;
  currentMargin: number;
  expectedMarginGain: number;
  fallbackReason: string;
}

export function evaluateAdaptiveClarification(
  priorScores: Record<SupportIntentKey, number> = {
    academic_flexibility: 0.25,
    financial_aid: 0.25,
    first_year_support: 0.25,
    career_mentor: 0.25,
  }
): AdaptiveQuestionEvaluation {
  const currentMargin = computeMargin(priorScores);
  let bestQuestion: AdaptiveCandidateQuestion | null = null;
  let bestGain = 0;

  for (const question of ADAPTIVE_CANDIDATE_QUESTIONS) {
    let weightedPostMargin = 0;
    for (const ans of question.answers) {
      if (ans.id === "skip") {
        weightedPostMargin += ans.priorWeight * currentMargin;
        continue;
      }
      const nextScores: Record<SupportIntentKey, number> = {
        academic_flexibility:
          priorScores.academic_flexibility + ans.scoreDelta.academic_flexibility,
        financial_aid: priorScores.financial_aid + ans.scoreDelta.financial_aid,
        first_year_support:
          priorScores.first_year_support + ans.scoreDelta.first_year_support,
        career_mentor: priorScores.career_mentor + ans.scoreDelta.career_mentor,
      };
      weightedPostMargin += ans.priorWeight * computeMargin(nextScores);
    }
    const gain = Math.round((weightedPostMargin - currentMargin) * 1000) / 1000;
    if (gain > bestGain) {
      bestGain = gain;
      bestQuestion = question;
    }
  }

  if (bestQuestion && bestGain > 0) {
    return {
      useAdaptiveQuestion: true,
      question: bestQuestion,
      currentMargin,
      expectedMarginGain: bestGain,
      fallbackReason: "",
    };
  }

  return {
    useAdaptiveQuestion: false,
    question: null,
    currentMargin,
    expectedMarginGain: 0,
    fallbackReason: "No candidate question improved top-two service margin; showing neutral A5 prompt.",
  };
}
