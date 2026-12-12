import type {
  CompatibilityDimensionScore,
  CompatibilityResult,
  CookingSetup,
  DietType,
  DrinkingPolicy,
  FlatListing,
  LifestylePreferences,
  SleepSchedule,
  SmokingPolicy,
  WorkMode,
} from "@/types/kribbin";

/**
 * Weighted Indian-living Compatibility Score Engine.
 *
 * Weights sum to 100%:
 * - Budget & Rent Alignment: 25%
 * - Food & Kitchen Setup:    20%
 * - Work & Daily Routine:    20%
 * - Smoking & Drinking:      20%
 * - Cleanliness & Guests:    15%
 */
export const COMPATIBILITY_WEIGHTS = {
  budget: 0.25,
  food: 0.2,
  routine: 0.2,
  smoking_drinking: 0.2,
  cleanliness: 0.15,
} as const;

export interface CompatibilityInput {
  userLifestyle: LifestylePreferences;
  candidateLifestyle: LifestylePreferences;
  candidateListing?: Pick<FlatListing, "monthly_rent_inr" | "brokerage_inr">;
}

function clampScore(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

function scoreBudget(
  user: LifestylePreferences,
  candidate: LifestylePreferences,
  listing?: Pick<FlatListing, "monthly_rent_inr" | "brokerage_inr">
): CompatibilityDimensionScore {
  // If candidate has an active Mode A listing, evaluate the actual listing rent against user's budget range.
  if (listing) {
    if (user.zero_brokerage_only && listing.brokerage_inr > 0) {
      return {
        key: "budget",
        label: "Budget & Zero Brokerage",
        weight: COMPATIBILITY_WEIGHTS.budget,
        score: 15,
        weightedPoints: 15 * COMPATIBILITY_WEIGHTS.budget,
        reason: "Listing includes brokerage while you require zero brokerage",
        status: "clash",
      };
    }

    const rent = listing.monthly_rent_inr;
    if (rent >= user.budget_min_inr && rent <= user.budget_max_inr) {
      return {
        key: "budget",
        label: "Budget & Rent",
        weight: COMPATIBILITY_WEIGHTS.budget,
        score: 100,
        weightedPoints: 100 * COMPATIBILITY_WEIGHTS.budget,
        reason: `Rent ₹${rent.toLocaleString("en-IN")}/mo fits right in your budget`,
        status: "aligned",
      };
    }

    const diff =
      rent > user.budget_max_inr ? rent - user.budget_max_inr : user.budget_min_inr - rent;
    const toleranceRatio = diff / Math.max(user.budget_max_inr, 10000);
    const score = clampScore(100 - toleranceRatio * 220);

    return {
      key: "budget",
      label: "Budget & Rent",
      weight: COMPATIBILITY_WEIGHTS.budget,
      score,
      weightedPoints: score * COMPATIBILITY_WEIGHTS.budget,
      reason:
        rent > user.budget_max_inr
          ? `₹${diff.toLocaleString("en-IN")}/mo above your cap`
          : `₹${diff.toLocaleString("en-IN")}/mo below your min range`,
      status: score >= 70 ? "moderate" : "clash",
    };
  }

  // Seeker-to-Seeker budget overlap calculation (for Team Up or Mode B matching)
  const overlapMin = Math.max(user.budget_min_inr, candidate.budget_min_inr);
  const overlapMax = Math.min(user.budget_max_inr, candidate.budget_max_inr);

  if (overlapMax >= overlapMin) {
    const unionSpan =
      Math.max(user.budget_max_inr, candidate.budget_max_inr) -
      Math.min(user.budget_min_inr, candidate.budget_min_inr);
    const overlapSpan = overlapMax - overlapMin;
    const overlapRatio = unionSpan > 0 ? overlapSpan / unionSpan : 1;
    const score = clampScore(78 + overlapRatio * 22);
    return {
      key: "budget",
      label: "Budget Overlap",
      weight: COMPATIBILITY_WEIGHTS.budget,
      score,
      weightedPoints: score * COMPATIBILITY_WEIGHTS.budget,
      reason: `Shared ₹${overlapMin.toLocaleString("en-IN")}–₹${overlapMax.toLocaleString("en-IN")}/mo range`,
      status: "aligned",
    };
  }

  const gap = overlapMin - overlapMax;
  const score = clampScore(75 - (gap / Math.max(user.budget_max_inr, 10000)) * 180);
  return {
    key: "budget",
    label: "Budget Overlap",
    weight: COMPATIBILITY_WEIGHTS.budget,
    score,
    weightedPoints: score * COMPATIBILITY_WEIGHTS.budget,
    reason: `Budget ranges differ by ₹${gap.toLocaleString("en-IN")}/mo`,
    status: score >= 60 ? "moderate" : "clash",
  };
}

const DIET_MATRIX: Record<DietType, Record<DietType, number>> = {
  vegetarian: { vegetarian: 100, eggetarian: 70, non_vegetarian: 35 },
  eggetarian: { vegetarian: 75, eggetarian: 100, non_vegetarian: 85 },
  non_vegetarian: { vegetarian: 45, eggetarian: 85, non_vegetarian: 100 },
};

const COOKING_MATRIX: Record<CookingSetup, Record<CookingSetup, number>> = {
  cook_maid_hired: { cook_maid_hired: 100, self_cooking: 72, orders_in: 55 },
  self_cooking: { cook_maid_hired: 72, self_cooking: 100, orders_in: 65 },
  orders_in: { cook_maid_hired: 55, self_cooking: 65, orders_in: 100 },
};

function scoreFoodAndKitchen(
  user: LifestylePreferences,
  candidate: LifestylePreferences
): CompatibilityDimensionScore {
  const dietScore = DIET_MATRIX[user.diet][candidate.diet];
  const kitchenScore = COOKING_MATRIX[user.cooking_setup][candidate.cooking_setup];
  const score = clampScore(dietScore * 0.6 + kitchenScore * 0.4);

  const dietLabel: Record<DietType, string> = {
    vegetarian: "Veg",
    eggetarian: "Eggetarian",
    non_vegetarian: "Non-Veg",
  };
  const cookLabel: Record<CookingSetup, string> = {
    cook_maid_hired: "cook/maid setup",
    self_cooking: "self-cooking",
    orders_in: "orders in",
  };

  let reason = "";
  if (user.diet === candidate.diet && user.cooking_setup === candidate.cooking_setup) {
    reason = `Both ${dietLabel[user.diet]} & prefer ${cookLabel[user.cooking_setup]}`;
  } else if (score >= 70) {
    reason = `Compatible kitchen (${dietLabel[candidate.diet]}, ${cookLabel[candidate.cooking_setup]})`;
  } else {
    reason = `Diet/kitchen mismatch (${dietLabel[user.diet]} vs ${dietLabel[candidate.diet]})`;
  }

  return {
    key: "food",
    label: "Food & Kitchen",
    weight: COMPATIBILITY_WEIGHTS.food,
    score,
    weightedPoints: score * COMPATIBILITY_WEIGHTS.food,
    reason,
    status: score >= 80 ? "aligned" : score >= 60 ? "moderate" : "clash",
  };
}

const SLEEP_MATRIX: Record<SleepSchedule, Record<SleepSchedule, number>> = {
  early_bird: { early_bird: 100, flexible: 80, night_owl: 42 },
  flexible: { early_bird: 80, flexible: 100, night_owl: 80 },
  night_owl: { early_bird: 42, flexible: 80, night_owl: 100 },
};

const WORK_MATRIX: Record<WorkMode, Record<WorkMode, number>> = {
  wfh_daily: { wfh_daily: 90, hybrid: 85, office_college_daily: 75 },
  hybrid: { wfh_daily: 85, hybrid: 100, office_college_daily: 90 },
  office_college_daily: { wfh_daily: 75, hybrid: 90, office_college_daily: 100 },
};

function scoreRoutine(
  user: LifestylePreferences,
  candidate: LifestylePreferences
): CompatibilityDimensionScore {
  const sleepScore = SLEEP_MATRIX[user.sleep_schedule][candidate.sleep_schedule];
  const workScore = WORK_MATRIX[user.work_mode][candidate.work_mode];
  const score = clampScore(sleepScore * 0.55 + workScore * 0.45);

  const wfhCompatible =
    (user.work_mode === "wfh_daily" || user.work_mode === "hybrid") &&
    (candidate.work_mode === "wfh_daily" || candidate.work_mode === "hybrid");

  let reason = "";
  if (user.sleep_schedule === candidate.sleep_schedule && wfhCompatible) {
    reason = "Same sleep clock & WFH-compatible Wi-Fi/hall routine";
  } else if (user.sleep_schedule === candidate.sleep_schedule) {
    reason = `Both ${user.sleep_schedule.replace("_", " ")} schedules`;
  } else if (score >= 70) {
    reason = wfhCompatible ? "WFH-compatible & flexible hours" : "Complementary daily routines";
  } else {
    reason = "Early bird vs night owl sleep clash";
  }

  return {
    key: "routine",
    label: "Work & Routine",
    weight: COMPATIBILITY_WEIGHTS.routine,
    score,
    weightedPoints: score * COMPATIBILITY_WEIGHTS.routine,
    reason,
    status: score >= 80 ? "aligned" : score >= 62 ? "moderate" : "clash",
  };
}

const SMOKING_MATRIX: Record<SmokingPolicy, Record<SmokingPolicy, number>> = {
  never: { never: 100, balcony_only: 48, okay: 15 },
  balcony_only: { never: 55, balcony_only: 100, okay: 82 },
  okay: { never: 20, balcony_only: 82, okay: 100 },
};

const DRINKING_MATRIX: Record<DrinkingPolicy, Record<DrinkingPolicy, number>> = {
  never: { never: 100, social: 68, regular: 30 },
  social: { never: 70, social: 100, regular: 78 },
  regular: { never: 35, social: 80, regular: 100 },
};

function scoreSmokingAndDrinking(
  user: LifestylePreferences,
  candidate: LifestylePreferences
): CompatibilityDimensionScore {
  const smokeScore = SMOKING_MATRIX[user.smoking][candidate.smoking];
  const drinkScore = DRINKING_MATRIX[user.drinking][candidate.drinking];
  const score = clampScore(smokeScore * 0.6 + drinkScore * 0.4);

  let reason = "";
  if (user.smoking === "never" && candidate.smoking === "never") {
    reason =
      user.drinking === candidate.drinking
        ? "Both non-smokers & aligned on drinking"
        : "Both non-smokers";
  } else if (score >= 80) {
    reason = "Aligned smoking & drinking boundaries";
  } else if (score >= 55) {
    reason = "Slightly different smoking/drinking habits";
  } else {
    reason = "Smoking/drinking preference conflict";
  }

  return {
    key: "smoking_drinking",
    label: "Smoking & Drinking",
    weight: COMPATIBILITY_WEIGHTS.smoking_drinking,
    score,
    weightedPoints: score * COMPATIBILITY_WEIGHTS.smoking_drinking,
    reason,
    status: score >= 80 ? "aligned" : score >= 55 ? "moderate" : "clash",
  };
}

function scoreCleanlinessAndHouseRules(
  user: LifestylePreferences,
  candidate: LifestylePreferences
): CompatibilityDimensionScore {
  const diff = Math.abs(user.cleanliness_level - candidate.cleanliness_level);
  // 0 diff -> 100, 1 -> 85, 2 -> 60, 3 -> 35, 4 -> 15
  const cleanScoreMap = [100, 85, 60, 35, 15];
  const cleanScore = cleanScoreMap[diff] ?? 50;

  let guestScore = 100;
  if (user.overnight_guests !== candidate.overnight_guests) {
    if (
      (user.overnight_guests === "not_allowed" && candidate.overnight_guests === "always_okay") ||
      (user.overnight_guests === "always_okay" && candidate.overnight_guests === "not_allowed")
    ) {
      guestScore = 35;
    } else {
      guestScore = 75;
    }
  }

  let petScore = 100;
  if (
    (user.pets === "no_pets" && candidate.pets === "has_pet") ||
    (user.pets === "has_pet" && candidate.pets === "no_pets")
  ) {
    petScore = 20;
  } else if (user.pets !== candidate.pets) {
    petScore = 82;
  }

  const score = clampScore(cleanScore * 0.55 + guestScore * 0.25 + petScore * 0.2);

  let reason = "";
  if (diff <= 1 && guestScore >= 75 && petScore >= 80) {
    reason = `Cleanliness ${candidate.cleanliness_level}/5 & compatible guest/pet rules`;
  } else if (petScore < 50) {
    reason = "Pet policy mismatch";
  } else if (diff >= 2) {
    reason = `Cleanliness gap (you: ${user.cleanliness_level}/5 vs ${candidate.cleanliness_level}/5)`;
  } else {
    reason = "Minor guest policy difference";
  }

  return {
    key: "cleanliness",
    label: "Cleanliness & Rules",
    weight: COMPATIBILITY_WEIGHTS.cleanliness,
    score,
    weightedPoints: score * COMPATIBILITY_WEIGHTS.cleanliness,
    reason,
    status: score >= 78 ? "aligned" : score >= 55 ? "moderate" : "clash",
  };
}

/**
 * Computes weighted compatibility percentage (0-100) and human-readable
 * breakdown across budget, food, routine, smoking/drinking, and cleanliness.
 */
export function calculateCompatibilityScore(input: CompatibilityInput): CompatibilityResult {
  const { userLifestyle, candidateLifestyle, candidateListing } = input;

  const dimensions: CompatibilityDimensionScore[] = [
    scoreBudget(userLifestyle, candidateLifestyle, candidateListing),
    scoreFoodAndKitchen(userLifestyle, candidateLifestyle),
    scoreRoutine(userLifestyle, candidateLifestyle),
    scoreSmokingAndDrinking(userLifestyle, candidateLifestyle),
    scoreCleanlinessAndHouseRules(userLifestyle, candidateLifestyle),
  ];

  const totalWeighted = dimensions.reduce((sum, item) => sum + item.weightedPoints, 0);
  const overallScore = clampScore(totalWeighted);

  const highlights = dimensions
    .filter((d) => d.status === "aligned")
    .map((d) => d.reason);

  const cautions = dimensions
    .filter((d) => d.status === "clash")
    .map((d) => d.reason);

  const topFragments = dimensions
    .slice()
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((d) => {
      switch (d.key) {
        case "budget":
          return "same budget";
        case "smoking_drinking":
          return userLifestyle.smoking === "never" && candidateLifestyle.smoking === "never"
            ? "both non-smokers"
            : "aligned social habits";
        case "routine":
          return "WFH-compatible";
        case "food":
          return "compatible kitchen";
        case "cleanliness":
          return "aligned cleanliness";
      }
    });

  const summaryLine = `${overallScore}% Match: ${topFragments
    .map((s, idx) => (idx === 0 ? s.charAt(0).toUpperCase() + s.slice(1) : s))
    .join(", ")}`;

  return {
    overallScore,
    summaryLine,
    highlights,
    cautions,
    breakdown: dimensions,
    isHighCompatibility: overallScore >= 80,
  };
}
