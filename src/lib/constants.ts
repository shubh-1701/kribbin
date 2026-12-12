import type {
  CookingSetup,
  DietType,
  DrinkingPolicy,
  GuestsPolicy,
  MoveInTimeline,
  PetsPolicy,
  SleepSchedule,
  SmokingPolicy,
  WorkMode,
} from "@/types/kribbin";

export const HINGE_PROMPT_BANK = [
  {
    id: "ideal_sunday",
    question: "My ideal Sunday in the flat looks like...",
  },
  {
    id: "non_negotiable",
    question: "Non-negotiable house rule for me is...",
  },
  {
    id: "best_thing_i_bring",
    question: "The best thing I bring to a shared flat is...",
  },
  {
    id: "green_flag",
    question: "My biggest flatmate green flag...",
  },
] as const;

export const DIET_LABELS: Record<DietType, string> = {
  vegetarian: "Vegetarian",
  eggetarian: "Eggetarian",
  non_vegetarian: "Non-Veg",
};

export const COOKING_LABELS: Record<CookingSetup, string> = {
  cook_maid_hired: "Cook/maid hired",
  self_cooking: "Self-cooking",
  orders_in: "Orders in",
};

export const SLEEP_LABELS: Record<SleepSchedule, string> = {
  early_bird: "Early bird",
  flexible: "Flexible sleep",
  night_owl: "Night owl",
};

export const WORK_MODE_LABELS: Record<WorkMode, string> = {
  wfh_daily: "WFH daily",
  hybrid: "Hybrid (3d office)",
  office_college_daily: "Office/College daily",
};

export const SMOKING_LABELS: Record<SmokingPolicy, string> = {
  never: "Non-smoker",
  balcony_only: "Balcony only",
  okay: "Smoker friendly",
};

export const DRINKING_LABELS: Record<DrinkingPolicy, string> = {
  never: "Teetotaler",
  social: "Social drinker",
  regular: "Regular",
};

export const GUESTS_LABELS: Record<GuestsPolicy, string> = {
  not_allowed: "No overnight guests",
  occasional_with_heads_up: "Guests w/ heads up",
  always_okay: "Guests welcome",
};

export const PETS_LABELS: Record<PetsPolicy, string> = {
  no_pets: "No pets",
  pet_friendly: "Pet friendly",
  has_pet: "Has a pet",
};

export const MOVE_IN_LABELS: Record<MoveInTimeline, string> = {
  immediate: "Immediate",
  within_15_days: "Within 15 days",
  within_30_days: "Within 30 days",
  flexible: "Flexible",
};

export const CORPORATE_EDU_DOMAIN_EXAMPLES = [
  "@razorpay.com",
  "@swiggy.in",
  "@flipkart.com",
  "@iitb.ac.in",
  "@iimb.ac.in",
  "@bits-pilani.ac.in",
  "@zeptonow.com",
];
