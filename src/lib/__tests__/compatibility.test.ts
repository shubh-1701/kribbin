import test from "node:test";
import assert from "node:assert/strict";
import { calculateCompatibilityScore } from "../compatibility";
import type { LifestylePreferences } from "@/types/kribbin";

const baseLifestyle: LifestylePreferences = {
  budget_min_inr: 15000,
  budget_max_inr: 22000,
  preferred_gender: "any",
  move_in_timeline: "within_30_days",
  zero_brokerage_only: true,
  diet: "vegetarian",
  cooking_setup: "cook_maid_hired",
  cook_split_inr: 2500,
  sleep_schedule: "early_bird",
  work_mode: "wfh_daily",
  smoking: "never",
  drinking: "social",
  overnight_guests: "occasional_with_heads_up",
  pets: "pet_friendly",
  cleanliness_level: 4,
};

test("identical lifestyle preferences and matching listing rent yields >= 95% score", () => {
  const result = calculateCompatibilityScore({
    userLifestyle: baseLifestyle,
    candidateLifestyle: { ...baseLifestyle },
    candidateListing: { monthly_rent_inr: 18500, brokerage_inr: 0 },
  });

  assert.ok(result.overallScore >= 95, `Expected >=95, got ${result.overallScore}`);
  assert.equal(result.isHighCompatibility, true);
  assert.equal(result.cautions.length, 0);
  assert.match(result.summaryLine, /% Match:/);
});

test("zero brokerage violation and lifestyle clashes reduce compatibility score", () => {
  const clashLifestyle: LifestylePreferences = {
    ...baseLifestyle,
    diet: "non_vegetarian",
    cooking_setup: "orders_in",
    sleep_schedule: "night_owl",
    smoking: "okay",
    drinking: "regular",
    cleanliness_level: 1,
    pets: "has_pet",
  };

  const result = calculateCompatibilityScore({
    userLifestyle: { ...baseLifestyle, pets: "no_pets" },
    candidateLifestyle: clashLifestyle,
    candidateListing: { monthly_rent_inr: 34000, brokerage_inr: 17000 },
  });

  assert.ok(result.overallScore < 50, `Expected <50, got ${result.overallScore}`);
  assert.equal(result.isHighCompatibility, false);
  assert.ok(result.cautions.length >= 3);
});

test("seeker-to-seeker budget overlap scores high when ranges overlap", () => {
  const seekerB: LifestylePreferences = {
    ...baseLifestyle,
    budget_min_inr: 18000,
    budget_max_inr: 25000,
  };

  const result = calculateCompatibilityScore({
    userLifestyle: baseLifestyle,
    candidateLifestyle: seekerB,
  });

  const budgetDim = result.breakdown.find((d) => d.key === "budget");
  assert.ok(budgetDim);
  assert.equal(budgetDim.status, "aligned");
  assert.ok(budgetDim.score >= 80);
});
