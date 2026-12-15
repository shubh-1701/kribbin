export type IntentMode = "host" | "seeker";
export type Gender = "male" | "female" | "non_binary" | "other";
export type PreferredGender = "male" | "female" | "any";
export type VerificationRole = "student" | "working_professional";
export type GovIdProvider = "digilocker" | "aadhaar";
export type DietType = "vegetarian" | "eggetarian" | "non_vegetarian";
export type CookingSetup = "cook_maid_hired" | "self_cooking" | "orders_in";
export type SleepSchedule = "early_bird" | "flexible" | "night_owl";
export type WorkMode = "wfh_daily" | "hybrid" | "office_college_daily";
export type SmokingPolicy = "never" | "balcony_only" | "okay";
export type DrinkingPolicy = "never" | "social" | "regular";
export type GuestsPolicy = "not_allowed" | "occasional_with_heads_up" | "always_okay";
export type PetsPolicy = "no_pets" | "pet_friendly" | "has_pet";
export type MoveInTimeline = "immediate" | "within_15_days" | "within_30_days" | "flexible";
export type RoomType = "private" | "shared";
export type ListingStatus = "active" | "paused" | "expired" | "filled";

export interface PromptAnswer {
  prompt_id: string;
  question: string;
  answer: string;
}

export interface VerificationStatus {
  phone_number?: string;
  phone_verified: boolean;
  work_or_college_email?: string;
  work_email_domain?: string;
  work_email_verified: boolean;
  verification_role?: VerificationRole;
  linkedin_verified: boolean;
  linkedin_company_or_college?: string;
  linkedin_job_title?: string;
  linkedin_profile_url?: string;
  linkedin_mutual_count: number;
  gov_id_provider?: GovIdProvider;
  gov_id_verified: boolean;
  high_trust_badge: boolean;
}

export interface LifestylePreferences {
  budget_min_inr: number;
  budget_max_inr: number;
  preferred_gender: PreferredGender;
  move_in_timeline: MoveInTimeline;
  zero_brokerage_only: boolean;
  diet: DietType;
  cooking_setup: CookingSetup;
  cook_split_inr?: number;
  sleep_schedule: SleepSchedule;
  work_mode: WorkMode;
  smoking: SmokingPolicy;
  drinking: DrinkingPolicy;
  overnight_guests: GuestsPolicy;
  pets: PetsPolicy;
  cleanliness_level: 1 | 2 | 3 | 4 | 5;
}

export interface FlatListing {
  id: string;
  host_user_id: string;
  title: string;
  city: string;
  locality: string;
  address_landmark?: string;
  lat: number;
  lng: number;
  room_type: RoomType;
  bhk_type: string;
  monthly_rent_inr: number;
  security_deposit_inr: number;
  deposit_split_count: number;
  lock_in_months: number;
  brokerage_inr: number;
  available_from: string;
  amenities: string[];
  photos: string[];
  video_tour_url?: string;
  video_duration_sec?: number;
  cook_maid_monthly_split_inr?: number;
  estimated_utilities_inr?: number;
  setup_furniture_split_inr?: number;
  logistics_badges?: string[];
  status: ListingStatus;
  last_verified_at: string;
  expires_at: string;
  renewal_token?: string;
}

export interface KribbinUserProfile {
  id: string;
  username: string;
  full_name: string;
  age: number;
  gender: Gender;
  hometown: string;
  intent_mode: IntentMode;
  city: string;
  locality: string;
  lat: number;
  lng: number;
  commute_radius_km: number;
  bio: string;
  avatar_url: string;
  prompts: PromptAnswer[];
  verification: VerificationStatus;
  lifestyle: LifestylePreferences;
  listing?: FlatListing;
}

export type ShortlistStatus = "to_visit" | "visited" | "top_pick";

export interface SquadChatMessage {
  id: string;
  squad_id: string;
  sender_id: string;
  sender_name: string;
  sender_avatar?: string;
  body: string;
  created_at: string;
  is_system?: boolean;
}

export interface ShortlistedFlatComment {
  id: string;
  author_id: string;
  author_name: string;
  body: string;
  created_at: string;
}

export interface ShortlistedFlat {
  id: string;
  squad_id: string;
  added_by_id: string;
  added_by_name: string;
  title: string;
  locality: string;
  link_url?: string;
  total_rent_inr: number;
  per_person_split_inr: number;
  listing_source: "owner" | "broker";
  status: ShortlistStatus;
  upvotes: string[];
  downvotes: string[];
  comments: ShortlistedFlatComment[];
  created_at: string;
}

export interface TeamUpSquad {
  id: string;
  creator_id: string;
  squad_name: string;
  tagline: string;
  city: string;
  target_localities: string[];
  target_bhk: "2BHK" | "3BHK";
  combined_budget_inr: number;
  max_members: 2 | 3;
  move_in_timeline: MoveInTimeline;
  target_move_in_date?: string;
  status: "forming" | "active" | "matched" | "archived";
  members: Array<{
    user: KribbinUserProfile;
    role: "leader" | "member";
    budget_contribution_inr: number;
  }>;
  messages?: SquadChatMessage[];
  shortlisted_flats?: ShortlistedFlat[];
}

export interface CompatibilityDimensionScore {
  key: "budget" | "food" | "routine" | "smoking_drinking" | "cleanliness";
  label: string;
  weight: number;
  score: number; // 0..100
  weightedPoints: number;
  reason: string;
  status: "aligned" | "moderate" | "clash";
}

export interface CompatibilityResult {
  overallScore: number; // 0..100
  summaryLine: string;
  highlights: string[];
  cautions: string[];
  breakdown: CompatibilityDimensionScore[];
  isHighCompatibility: boolean;
}

export interface VisitSlotOption {
  date_label: string;
  time_slot: string;
}

export interface MoveInChecklistItem {
  id: string;
  label: string;
  hint: string;
  completed: boolean;
}

export interface MatchThread {
  id: string;
  partner: KribbinUserProfile;
  listing?: FlatListing;
  squad?: TeamUpSquad;
  seed_prompt_question: string;
  seed_prompt_answer: string;
  seed_icebreaker_comment: string;
  compatibility_score: number;
  created_at: string;
  last_message_at: string;
  messages: ChatMessage[];
  move_in_checklist?: MoveInChecklistItem[];
}

export interface ChatMessage {
  id: string;
  match_id: string;
  sender_id: string;
  message_type:
    | "text"
    | "icebreaker_seed"
    | "visit_request"
    | "visit_invite"
    | "visit_confirmed"
    | "system";
  body: string;
  metadata?: {
    tour_mode?: "in_person" | "video_tour";
    date_label?: string;
    time_slot?: string;
    proposed_slots?: VisitSlotOption[];
    accepted_slot_index?: number;
    accepted_slot?: VisitSlotOption;
    locality?: string;
    status?: "pending" | "confirmed" | "rescheduled";
  };
  created_at: string;
}

export interface DiscoveryFilters {
  city: string;
  locality: string;
  radiusKm: number;
  nearbyOnly: boolean;
  preferredGender: PreferredGender;
  maxBudgetInr: number;
  moveInTimeline: MoveInTimeline | "any";
  verifiedOnly: boolean;
  highTrustOnly: boolean;
  showSquads: boolean;
  zeroBrokerageOnly: boolean;
}
