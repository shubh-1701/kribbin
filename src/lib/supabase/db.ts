import type { SupabaseClient } from "@supabase/supabase-js";
import { resolveCoordinates } from "@/lib/geo";
import type {
  ChatMessage,
  FlatListing,
  KribbinUserProfile,
  LifestylePreferences,
  MatchThread,
  MoveInChecklistItem,
  ShortlistedFlat,
  ShortlistStatus,
  TeamUpSquad,
} from "@/types/kribbin";

interface RawLifestyleJson {
  budget_min?: number;
  budget_max?: number;
  preferred_gender?: LifestylePreferences["preferred_gender"];
  move_in_timeline?: LifestylePreferences["move_in_timeline"];
  zero_brokerage_only?: boolean;
  diet?: LifestylePreferences["diet"];
  cooking_setup?: LifestylePreferences["cooking_setup"];
  cook_split_inr?: number;
  sleep_schedule?: LifestylePreferences["sleep_schedule"];
  work_mode?: LifestylePreferences["work_mode"];
  smoking?: LifestylePreferences["smoking"];
  drinking?: LifestylePreferences["drinking"];
  guests_policy?: LifestylePreferences["overnight_guests"];
  pets?: LifestylePreferences["pets"];
  cleanliness_score?: LifestylePreferences["cleanliness_level"];
  lat?: number;
  lng?: number;
  commute_radius_km?: number;
}

interface RawListingRow {
  id: string;
  host_id: string;
  title: string;
  bhk_type: string | null;
  room_type: string | null;
  locality: string | null;
  city: string | null;
  landmark: string | null;
  monthly_rent: number;
  maid_cook_split: number;
  utilities_est: number;
  security_deposit: number;
  deposit_split_count: number;
  setup_cost: number;
  lock_in_months: number;
  zero_brokerage: boolean;
  move_in_date: string | null;
  amenities: string[] | null;
  logistics: string[] | null;
  photo_urls: string[] | null;
  video_tour_url: string | null;
  video_duration_sec: number | null;
  status: "active" | "expired" | "paused";
  last_verified_at: string;
  expires_at: string;
}

interface RawProfileRow {
  id: string;
  username: string | null;
  full_name: string;
  age: number | null;
  gender: string | null;
  hometown: string | null;
  city: string | null;
  locality: string | null;
  bio: string | null;
  avatar_url: string | null;
  mode: string | null;
  company_or_college: string | null;
  job_title: string | null;
  is_work_verified: boolean | null;
  is_linkedin_verified: boolean | null;
  is_digilocker_verified: boolean | null;
  lifestyle: RawLifestyleJson | null;
  prompts: KribbinUserProfile["prompts"] | null;
  listings?: RawListingRow[];
}

function mapRawListing(
  activeRaw: RawListingRow,
  fallbackCity: string,
  fallbackLocality: string,
  fallbackCoords?: { lat: number; lng: number }
): FlatListing {
  const city = activeRaw.city ?? fallbackCity;
  const locality = activeRaw.locality ?? fallbackLocality;
  const coords = fallbackCoords ?? resolveCoordinates(city, locality);
  return {
    id: activeRaw.id,
    host_user_id: activeRaw.host_id,
    title: activeRaw.title,
    city,
    locality,
    address_landmark: activeRaw.landmark ?? undefined,
    lat: coords.lat,
    lng: coords.lng,
    room_type: activeRaw.room_type === "shared" ? "shared" : "private",
    bhk_type: activeRaw.bhk_type ?? "2BHK",
    monthly_rent_inr: activeRaw.monthly_rent,
    security_deposit_inr: activeRaw.security_deposit,
    deposit_split_count: activeRaw.deposit_split_count ?? 2,
    lock_in_months: activeRaw.lock_in_months ?? 3,
    brokerage_inr: activeRaw.zero_brokerage ? 0 : activeRaw.monthly_rent,
    available_from: activeRaw.move_in_date ?? "2027-01-01",
    amenities: activeRaw.amenities ?? [],
    logistics_badges: activeRaw.logistics ?? [],
    photos: activeRaw.photo_urls ?? [],
    video_tour_url: activeRaw.video_tour_url ?? undefined,
    video_duration_sec: activeRaw.video_duration_sec ?? undefined,
    cook_maid_monthly_split_inr: activeRaw.maid_cook_split ?? 0,
    estimated_utilities_inr: activeRaw.utilities_est ?? 0,
    setup_furniture_split_inr: activeRaw.setup_cost ?? 0,
    status: activeRaw.status,
    last_verified_at: activeRaw.last_verified_at,
    expires_at: activeRaw.expires_at,
  };
}

export function mapRawProfile(row: RawProfileRow): KribbinUserProfile {
  const l = (row.lifestyle ?? {}) as RawLifestyleJson;
  const listings = Array.isArray(row.listings) ? row.listings : [];
  const activeRaw = listings.find((item) => item.status === "active");

  const city = row.city ?? "Bengaluru";
  const locality = row.locality ?? "HSR Layout";
  const resolved = resolveCoordinates(city, locality);
  const lat = typeof l.lat === "number" ? l.lat : resolved.lat;
  const lng = typeof l.lng === "number" ? l.lng : resolved.lng;

  return {
    id: row.id,
    username: row.username ?? row.id.slice(0, 8),
    full_name: row.full_name,
    age: row.age ?? 24,
    gender: (row.gender as KribbinUserProfile["gender"]) ?? "other",
    hometown: row.hometown ?? "India",
    intent_mode: row.mode === "host" ? "host" : "seeker",
    city,
    locality,
    lat,
    lng,
    commute_radius_km:
      typeof l.commute_radius_km === "number" ? l.commute_radius_km : 10,
    bio: row.bio ?? "",
    avatar_url:
      row.avatar_url ??
      "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=800&q=80",
    prompts: Array.isArray(row.prompts) ? row.prompts : [],
    verification: {
      phone_verified: true,
      work_email_verified: Boolean(row.is_work_verified),
      linkedin_verified: Boolean(row.is_linkedin_verified),
      linkedin_company_or_college: row.company_or_college ?? undefined,
      linkedin_job_title: row.job_title ?? undefined,
      linkedin_mutual_count: 0,
      gov_id_verified: Boolean(row.is_digilocker_verified),
      high_trust_badge: Boolean(
        row.is_digilocker_verified &&
          (row.is_work_verified || row.is_linkedin_verified)
      ),
    },
    lifestyle: {
      budget_min_inr: l.budget_min ?? 15000,
      budget_max_inr: l.budget_max ?? 25000,
      preferred_gender: l.preferred_gender ?? "any",
      move_in_timeline: l.move_in_timeline ?? "within_30_days",
      zero_brokerage_only: l.zero_brokerage_only ?? true,
      diet: l.diet ?? "vegetarian",
      cooking_setup: l.cooking_setup ?? "cook_maid_hired",
      cook_split_inr: l.cook_split_inr,
      sleep_schedule: l.sleep_schedule ?? "flexible",
      work_mode: l.work_mode ?? "hybrid",
      smoking: l.smoking ?? "never",
      drinking: l.drinking ?? "social",
      overnight_guests: l.guests_policy ?? "occasional_with_heads_up",
      pets: l.pets ?? "pet_friendly",
      cleanliness_level: l.cleanliness_score ?? 4,
    },
    listing: activeRaw
      ? mapRawListing(activeRaw, city, locality, { lat, lng })
      : undefined,
  };
}

export async function fetchProfileByUsernameOrId(
  supabase: SupabaseClient,
  idOrUsername: string
): Promise<KribbinUserProfile | null> {
  const isUuid =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      idOrUsername
    );
  const query = supabase
    .from("profiles")
    .select("*, listings(*)")
    .limit(1);

  const { data, error } = isUuid
    ? await query.eq("id", idOrUsername).maybeSingle()
    : await query.ilike("username", idOrUsername).maybeSingle();

  if (error || !data) return null;
  return mapRawProfile(data as RawProfileRow);
}

export async function fetchCurrentUserProfile(
  supabase: SupabaseClient,
  authUserId: string
): Promise<KribbinUserProfile | null> {
  const { data, error } = await supabase
    .from("profiles")
    .select("*, listings(*)")
    .eq("id", authUserId)
    .single();

  if (error || !data) return null;
  return mapRawProfile(data as RawProfileRow);
}

/**
 * Persists onboarding profile, verification flags, lifestyle JSONB, prompts JSONB, and optional listing.
 */
export async function upsertOnboardingProfile(
  supabase: SupabaseClient,
  authUserId: string,
  profile: KribbinUserProfile
): Promise<{ error?: string }> {
  const slug = profile.full_name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 18);
  const resolvedUsername =
    !profile.username || profile.username === "aarav_sharma"
      ? `${slug || "member"}_${authUserId.slice(0, 6)}`
      : profile.username;

  const { error: profileErr } = await supabase.from("profiles").upsert(
    {
      id: authUserId,
      username: resolvedUsername,
      full_name: profile.full_name,
      age: profile.age,
      gender: profile.gender,
      hometown: profile.hometown,
      city: profile.city,
      locality: profile.locality,
      bio: profile.bio,
      avatar_url: profile.avatar_url,
      mode: profile.intent_mode,
      company_or_college:
        profile.verification.linkedin_company_or_college ?? null,
      job_title: profile.verification.linkedin_job_title ?? null,
      is_work_verified: profile.verification.work_email_verified,
      is_linkedin_verified: profile.verification.linkedin_verified,
      is_digilocker_verified: profile.verification.gov_id_verified,
      lifestyle: {
        budget_min: profile.lifestyle.budget_min_inr,
        budget_max: profile.lifestyle.budget_max_inr,
        preferred_gender: profile.lifestyle.preferred_gender,
        move_in_timeline: profile.lifestyle.move_in_timeline,
        zero_brokerage_only: profile.lifestyle.zero_brokerage_only,
        diet: profile.lifestyle.diet,
        cooking_setup: profile.lifestyle.cooking_setup,
        cook_split_inr: profile.lifestyle.cook_split_inr,
        sleep_schedule: profile.lifestyle.sleep_schedule,
        work_mode: profile.lifestyle.work_mode,
        smoking: profile.lifestyle.smoking,
        drinking: profile.lifestyle.drinking,
        guests_policy: profile.lifestyle.overnight_guests,
        pets: profile.lifestyle.pets,
        cleanliness_score: profile.lifestyle.cleanliness_level,
        lat: profile.lat,
        lng: profile.lng,
        commute_radius_km: profile.commute_radius_km,
      },
      prompts: profile.prompts,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "id" }
  );
  if (profileErr) return { error: profileErr.message };

  if (profile.intent_mode === "host" && profile.listing) {
    const isUuid =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        profile.listing.id
      );
    const listingId = isUuid
      ? profile.listing.id
      : typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : profile.listing.id;

    const { error: listErr } = await supabase.from("listings").upsert(
      {
        id: listingId,
        host_id: authUserId,
        title: profile.listing.title,
        bhk_type: profile.listing.bhk_type,
        room_type: profile.listing.room_type,
        locality: profile.listing.locality,
        city: profile.listing.city,
        landmark: profile.listing.address_landmark ?? null,
        monthly_rent: profile.listing.monthly_rent_inr,
        maid_cook_split: profile.listing.cook_maid_monthly_split_inr ?? 0,
        utilities_est: profile.listing.estimated_utilities_inr ?? 0,
        security_deposit: profile.listing.security_deposit_inr,
        deposit_split_count: profile.listing.deposit_split_count,
        setup_cost: profile.listing.setup_furniture_split_inr ?? 0,
        lock_in_months: profile.listing.lock_in_months,
        zero_brokerage: profile.listing.brokerage_inr === 0,
        move_in_date: profile.listing.available_from,
        amenities: profile.listing.amenities,
        logistics: profile.listing.logistics_badges ?? [],
        photo_urls: profile.listing.photos,
        video_tour_url: profile.listing.video_tour_url ?? null,
        video_duration_sec: profile.listing.video_duration_sec ?? null,
        status:
          profile.listing.status === "filled"
            ? "paused"
            : profile.listing.status,
        last_verified_at: profile.listing.last_verified_at,
      },
      { onConflict: "id" }
    );
    if (listErr) return { error: listErr.message };
  }

  return {};
}

/**
 * Fetches active listings joined with profiles, excluding users the current user
 * has already swiped on in `swipes`. Falls back to null if DB has zero active rows.
 */
export async function fetchLiveDiscoveryProfiles(
  supabase: SupabaseClient,
  currentUserId?: string
): Promise<KribbinUserProfile[] | null> {
  let swipedSet = new Set<string>();
  if (currentUserId) {
    const { data: swipes } = await supabase
      .from("swipes")
      .select("target_user_id")
      .eq("swiper_id", currentUserId);
    swipedSet = new Set((swipes ?? []).map((s) => s.target_user_id as string));
  }

  // Fetch active listings joined with their host profiles
  const { data: listingRows, error: listError } = await supabase
    .from("listings")
    .select("*, host:profiles!host_id(*)")
    .eq("status", "active")
    .order("last_verified_at", { ascending: false })
    .limit(50);

  if (listError) {
    return null;
  }

  const profilesById = new Map<string, KribbinUserProfile>();

  for (const row of listingRows ?? []) {
    const hostRaw = row.host as RawProfileRow | null;
    if (!hostRaw) continue;
    if (currentUserId && hostRaw.id === currentUserId) continue;
    if (swipedSet.has(hostRaw.id)) continue;

    const mapped = mapRawProfile(hostRaw);
    mapped.listing = mapRawListing(
      row as RawListingRow,
      mapped.city,
      mapped.locality
    );
    profilesById.set(mapped.id, mapped);
  }

  // Also include active seekers from `profiles` who haven't been swiped yet
  const { data: seekerRows } = await supabase
    .from("profiles")
    .select("*")
    .eq("mode", "seeker")
    .limit(30);

  for (const raw of (seekerRows ?? []) as RawProfileRow[]) {
    if (currentUserId && raw.id === currentUserId) continue;
    if (swipedSet.has(raw.id)) continue;
    if (!profilesById.has(raw.id)) {
      profilesById.set(raw.id, mapRawProfile(raw));
    }
  }

  const combined = Array.from(profilesById.values());
  return combined.length > 0 ? combined : null;
}

export async function recordSwipeToSupabase(
  supabase: SupabaseClient,
  params: {
    actorUserId: string;
    targetUserId: string;
    targetListingId?: string;
    action: "like" | "pass";
    likedTargetType?: "prompt" | "photo" | "listing" | "profile";
    likedTargetRef?: string;
    icebreakerComment?: string;
  }
) {
  await supabase.from("swipes").upsert(
    {
      swiper_id: params.actorUserId,
      target_user_id: params.targetUserId,
      listing_id: params.targetListingId ?? null,
      action: params.action,
      liked_target_type: params.likedTargetType ?? null,
      liked_target_ref: params.likedTargetRef ?? null,
      icebreaker_note: params.icebreakerComment ?? null,
    },
    { onConflict: "swiper_id,target_user_id" }
  );
}

export async function renewListingInSupabase(
  supabase: SupabaseClient,
  listingId: string,
  userId?: string | null
) {
  const now = new Date();
  const nextExpiry = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  let query = supabase
    .from("listings")
    .update({
      status: "active",
      last_verified_at: now.toISOString(),
      expires_at: nextExpiry.toISOString(),
    })
    .eq("id", listingId);

  if (userId) {
    query = query.eq("host_id", userId);
  }

  await query;
}

export async function persistMatchMessage(
  supabase: SupabaseClient,
  message: ChatMessage
) {
  await supabase.from("messages").insert({
    id: message.id,
    match_id: message.match_id,
    sender_id: message.sender_id,
    message_type: message.message_type,
    body: message.body,
    metadata: message.metadata ?? {},
  });
}

export async function persistVisitAcceptance(
  supabase: SupabaseClient,
  messageId: string,
  metadata: ChatMessage["metadata"]
) {
  await supabase
    .from("messages")
    .update({
      message_type: "visit_confirmed",
      metadata: metadata ?? {},
    })
    .eq("id", messageId);
}

export async function persistMatchChecklist(
  supabase: SupabaseClient,
  matchId: string,
  checklist: MoveInChecklistItem[]
) {
  await supabase
    .from("matches")
    .update({ move_in_checklist: checklist })
    .eq("id", matchId);
}

export async function persistSquadMessage(
  supabase: SupabaseClient,
  squadId: string,
  senderId: string,
  body: string
) {
  await supabase.from("squad_messages").insert({
    squad_id: squadId,
    sender_id: senderId,
    body,
  });
}

export async function persistShortlistedFlat(
  supabase: SupabaseClient,
  flat: ShortlistedFlat,
  addedById: string
) {
  await supabase.from("shortlisted_flats").insert({
    id: flat.id,
    squad_id: flat.squad_id,
    added_by_id: addedById,
    title: flat.title,
    locality: flat.locality,
    link_url: flat.link_url ?? null,
    total_rent: flat.total_rent_inr,
    listing_source: flat.listing_source,
    status: flat.status,
    upvotes: flat.upvotes,
    downvotes: flat.downvotes,
  });
}

export async function persistShortlistedFlatStatus(
  supabase: SupabaseClient,
  flatId: string,
  status: ShortlistStatus
) {
  await supabase
    .from("shortlisted_flats")
    .update({ status })
    .eq("id", flatId);
}

export async function persistShortlistedFlatVotes(
  supabase: SupabaseClient,
  flatId: string,
  upvotes: string[],
  downvotes: string[]
) {
  await supabase
    .from("shortlisted_flats")
    .update({ upvotes, downvotes })
    .eq("id", flatId);
}

export async function persistShortlistedFlatComment(
  supabase: SupabaseClient,
  flatId: string,
  authorId: string,
  body: string
) {
  await supabase.from("squad_shortlist_comments").insert({
    flat_id: flatId,
    author_id: authorId,
    body,
  });
}

export async function persistSquadCreate(
  supabase: SupabaseClient,
  squad: TeamUpSquad,
  creatorId: string,
  contributionInr: number
) {
  const { data } = await supabase
    .from("squads")
    .insert({
      id: squad.id,
      creator_id: creatorId,
      squad_name: squad.squad_name,
      tagline: squad.tagline,
      city: squad.city,
      target_localities: squad.target_localities,
      target_bhk: squad.target_bhk,
      combined_budget: squad.combined_budget_inr,
      max_members: squad.max_members,
      move_in_timeline: squad.move_in_timeline,
      target_move_in_date: squad.target_move_in_date ?? null,
      status: squad.status,
    })
    .select("id")
    .single();

  if (data?.id) {
    await supabase.from("squad_members").insert({
      squad_id: data.id,
      user_id: creatorId,
      role: "leader",
      budget_contribution: contributionInr,
      status: "accepted",
    });
  }
}

export async function joinSquadInSupabase(
  supabase: SupabaseClient,
  params: {
    squadId: string;
    userId: string;
    contributionInr: number;
    newCombinedBudget: number;
    introNote?: string;
  }
) {
  await supabase.from("squad_members").upsert(
    {
      squad_id: params.squadId,
      user_id: params.userId,
      role: "member",
      budget_contribution: params.contributionInr,
      status: "accepted",
    },
    { onConflict: "squad_id,user_id" }
  );

  await supabase
    .from("squads")
    .update({ combined_budget: params.newCombinedBudget })
    .eq("id", params.squadId);

  if (params.introNote?.trim()) {
    await supabase.from("squad_messages").insert({
      squad_id: params.squadId,
      sender_id: params.userId,
      body: params.introNote.trim(),
    });
  }
}

export async function fetchLiveSquads(
  supabase: SupabaseClient
): Promise<TeamUpSquad[] | null> {
  const { data: rows, error } = await supabase
    .from("squads")
    .select(
      `
      *,
      members:squad_members(*, profile:profiles(*)),
      messages:squad_messages(*, sender:profiles!sender_id(full_name, avatar_url)),
      shortlists:shortlisted_flats(*, added_by:profiles!added_by_id(full_name), comments:squad_shortlist_comments(*, author:profiles!author_id(full_name)))
    `
    )
    .in("status", ["forming", "active"])
    .order("created_at", { ascending: false })
    .limit(25);

  if (error || !rows || rows.length === 0) {
    return null;
  }

  interface RawSquadMember {
    status?: string;
    role?: string;
    budget_contribution?: number;
    profile?: RawProfileRow | null;
  }
  interface RawSquadMessage {
    id: string;
    sender_id: string;
    body: string;
    created_at: string;
    is_system?: boolean;
    sender?: { full_name?: string; avatar_url?: string } | null;
  }
  interface RawShortlistComment {
    id: string;
    author_id: string;
    body: string;
    created_at: string;
    author?: { full_name?: string } | null;
  }
  interface RawShortlistFlat {
    id: string;
    added_by_id: string;
    title: string;
    locality: string;
    link_url?: string | null;
    total_rent: number;
    listing_source?: string;
    status?: string;
    upvotes?: string[];
    downvotes?: string[];
    created_at: string;
    added_by?: { full_name?: string } | null;
    comments?: RawShortlistComment[];
  }

  return rows.map((row) => {
    const rawMembers = (Array.isArray(row.members)
      ? row.members
      : []) as RawSquadMember[];
    const members = rawMembers
      .filter((m): m is RawSquadMember & { profile: RawProfileRow } =>
        Boolean(m.status === "accepted" && m.profile)
      )
      .map((m) => ({
        user: mapRawProfile(m.profile),
        role: (m.role === "leader" ? "leader" : "member") as "leader" | "member",
        budget_contribution_inr: m.budget_contribution ?? 15000,
      }));

    const rawMsgs = (Array.isArray(row.messages)
      ? row.messages
      : []) as RawSquadMessage[];
    const messages = rawMsgs
      .map((msg) => ({
        id: msg.id,
        squad_id: row.id as string,
        sender_id: msg.sender_id,
        sender_name: msg.sender?.full_name ?? "Squad Member",
        sender_avatar: msg.sender?.avatar_url ?? undefined,
        body: msg.body,
        created_at: msg.created_at,
        is_system: Boolean(msg.is_system),
      }))
      .sort(
        (a, b) =>
          new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
      );

    const memberCount = Math.max(1, members.length);
    const rawFlats = (Array.isArray(row.shortlists)
      ? row.shortlists
      : []) as RawShortlistFlat[];
    const shortlisted_flats: ShortlistedFlat[] = rawFlats.map((f) => {
      const rawComments = Array.isArray(f.comments) ? f.comments : [];
      return {
        id: f.id,
        squad_id: row.id as string,
        added_by_id: f.added_by_id,
        added_by_name: f.added_by?.full_name ?? "Squad Member",
        title: f.title,
        locality: f.locality,
        link_url: f.link_url ?? undefined,
        total_rent_inr: f.total_rent,
        per_person_split_inr: Math.round(f.total_rent / memberCount),
        listing_source: f.listing_source === "broker" ? "broker" : "owner",
        status: (f.status as ShortlistStatus) ?? "to_visit",
        upvotes: Array.isArray(f.upvotes) ? f.upvotes : [],
        downvotes: Array.isArray(f.downvotes) ? f.downvotes : [],
        comments: rawComments.map((c) => ({
          id: c.id,
          author_id: c.author_id,
          author_name: c.author?.full_name ?? "Squad Member",
          body: c.body,
          created_at: c.created_at,
        })),
        created_at: f.created_at,
      };
    });

    return {
      id: row.id as string,
      creator_id: row.creator_id as string,
      squad_name: row.squad_name as string,
      tagline: row.tagline as string,
      city: row.city as string,
      target_localities: Array.isArray(row.target_localities)
        ? (row.target_localities as string[])
        : [],
      target_bhk: row.target_bhk === "3BHK" ? "3BHK" : "2BHK",
      combined_budget_inr: row.combined_budget as number,
      max_members: row.max_members === 2 ? 2 : 3,
      move_in_timeline:
        (row.move_in_timeline as TeamUpSquad["move_in_timeline"]) ??
        "within_30_days",
      target_move_in_date:
        (row.target_move_in_date as string | null) ?? undefined,
      status: (row.status as TeamUpSquad["status"]) ?? "forming",
      members,
      messages,
      shortlisted_flats,
    } satisfies TeamUpSquad;
  });
}

export async function fetchMatchThreadsForUser(
  supabase: SupabaseClient,
  userId: string
): Promise<MatchThread[] | null> {
  const { data: matchRows, error } = await supabase
    .from("matches")
    .select(
      `
      *,
      user_a:profiles!user_a_id(*),
      user_b:profiles!user_b_id(*),
      messages(*)
    `
    )
    .or(`user_a_id.eq.${userId},user_b_id.eq.${userId}`)
    .order("last_message_at", { ascending: false });

  if (error || !matchRows || matchRows.length === 0) {
    return null;
  }

  return matchRows.map((row) => {
    const partnerRaw = (
      row.user_a_id === userId ? row.user_b : row.user_a
    ) as RawProfileRow;
    const partner = mapRawProfile(partnerRaw);
    const msgs = Array.isArray(row.messages)
      ? (row.messages as ChatMessage[]).sort(
          (a, b) =>
            new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
        )
      : [];

    return {
      id: row.id,
      partner,
      seed_prompt_question: row.seed_prompt_question ?? "Matched on Kribbin",
      seed_prompt_answer: row.seed_prompt_answer ?? partner.bio,
      seed_icebreaker_comment: row.seed_icebreaker_note ?? "",
      compatibility_score: row.compatibility_score ?? 88,
      created_at: row.created_at,
      last_message_at: row.last_message_at,
      messages: msgs,
      move_in_checklist: Array.isArray(row.move_in_checklist)
        ? row.move_in_checklist
        : undefined,
    } satisfies MatchThread;
  });
}
