"use client";

import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  CURRENT_DEMO_USER,
  MOCK_MATCHES,
  MOCK_PROFILES,
  MOCK_SQUADS,
} from "@/lib/mock-data";
import { renewListingRecord } from "@/lib/expiry";
import { calculateCompatibilityScore } from "@/lib/compatibility";
import {
  createSupabaseBrowserClient,
  isSupabaseConfigured,
} from "@/lib/supabase/client";
import {
  fetchCurrentUserProfile,
  fetchLiveDiscoveryProfiles,
  fetchLiveSquads,
  fetchMatchThreadsForUser,
  joinSquadInSupabase,
  persistMatchChecklist,
  persistMatchMessage,
  persistShortlistedFlat,
  persistShortlistedFlatComment,
  persistShortlistedFlatStatus,
  persistShortlistedFlatVotes,
  persistSquadCreate,
  persistSquadMessage,
  persistVisitAcceptance,
  recordSwipeToSupabase,
  renewListingInSupabase,
  upsertOnboardingProfile,
} from "@/lib/supabase/db";
import type {
  ChatMessage,
  DiscoveryFilters,
  KribbinUserProfile,
  MatchThread,
  MoveInChecklistItem,
  ShortlistedFlat,
  ShortlistStatus,
  SquadChatMessage,
  TeamUpSquad,
} from "@/types/kribbin";

export function createDefaultMoveInChecklist(
  verifiedPair: boolean = true
): MoveInChecklistItem[] {
  return [
    {
      id: "chk-1",
      label: "ID & Work/College Verification Exchanged",
      hint: "LinkedIn & DigiLocker badges verified in-app",
      completed: verifiedPair,
    },
    {
      id: "chk-2",
      label: "Landlord / Society Approval Confirmed",
      hint: "Owner NOC & MyGate/NoBrokerHood tenant entry approved",
      completed: false,
    },
    {
      id: "chk-3",
      label: "Security Deposit & Rent Split Agreed",
      hint: "Zero brokerage, deposit split & lock-in terms finalized",
      completed: false,
    },
    {
      id: "chk-4",
      label: "Digital Rental Agreement & Police Verification Initiated",
      hint: "e-Stamp 11-month agreement + local police tenant form",
      completed: false,
    },
    {
      id: "chk-5",
      label: "Shared Flat Expense Group Created (Cook/Maid, Wi-Fi, Electricity)",
      hint: "Splitwise + flat WhatsApp group active",
      completed: false,
    },
  ];
}

interface KribbinContextValue {
  currentUser: KribbinUserProfile;
  updateCurrentUser: (
    updater: (prev: KribbinUserProfile) => KribbinUserProfile
  ) => void;
  profiles: KribbinUserProfile[];
  swipedIds: Record<string, "like" | "pass">;
  likeProfile: (params: {
    targetUser: KribbinUserProfile;
    targetType: "prompt" | "photo" | "listing";
    promptQuestion?: string;
    promptAnswer?: string;
    icebreakerComment: string;
  }) => { matched: boolean; matchId?: string };
  passProfile: (userId: string) => void;
  resetFeed: () => void;
  matches: MatchThread[];
  sendMessage: (
    matchId: string,
    body: string,
    type?: ChatMessage["message_type"],
    metadata?: ChatMessage["metadata"]
  ) => void;
  confirmVisitSlot: (
    matchId: string,
    messageId: string,
    slotIndex?: number
  ) => void;
  toggleChecklistItem: (matchId: string, itemId: string) => void;
  squads: TeamUpSquad[];
  createSquad: (
    squad: Omit<
      TeamUpSquad,
      "id" | "creator_id" | "members" | "messages" | "shortlisted_flats"
    >
  ) => void;
  joinSquad: (
    squadId: string,
    contributionInr: number,
    introNote?: string
  ) => void;
  sendSquadMessage: (squadId: string, body: string) => void;
  addShortlistedFlat: (
    squadId: string,
    input: {
      title: string;
      locality: string;
      link_url?: string;
      total_rent_inr: number;
      listing_source: "owner" | "broker";
      status: ShortlistStatus;
    }
  ) => void;
  voteShortlistedFlat: (
    squadId: string,
    flatId: string,
    direction: "up" | "down"
  ) => void;
  updateShortlistedFlatStatus: (
    squadId: string,
    flatId: string,
    status: ShortlistStatus
  ) => void;
  addShortlistedFlatComment: (
    squadId: string,
    flatId: string,
    body: string
  ) => void;
  renewListing: (listingId: string) => Promise<void>;
  filters: DiscoveryFilters;
  setFilters: React.Dispatch<React.SetStateAction<DiscoveryFilters>>;
  toastMessage: string | null;
  showToast: (msg: string) => void;
  supabaseAuthUserId: string | null;
  isLiveMode: boolean;
  usingSampleDemo: boolean;
  enableSampleDemo: () => void;
  authDialogOpen: boolean;
  setAuthDialogOpen: (open: boolean) => void;
  updateLocationAndSync: (next: {
    city: string;
    locality: string;
    lat: number;
    lng: number;
    radiusKm?: number;
  }) => Promise<void>;
  syncProfileToSupabase: () => Promise<{ ok: boolean; error?: string }>;
  signOutSupabase: () => Promise<void>;
}

const KribbinContext = createContext<KribbinContextValue | null>(null);

export const DEFAULT_FILTERS: DiscoveryFilters = {
  city: "All Cities",
  locality: "All Localities",
  radiusKm: 15,
  nearbyOnly: true,
  preferredGender: "any",
  maxBudgetInr: 40000,
  moveInTimeline: "any",
  verifiedOnly: false,
  highTrustOnly: false,
  showSquads: true,
  zeroBrokerageOnly: true,
};

export function KribbinProvider({ children }: { children: React.ReactNode }) {
  const isLiveMode = isSupabaseConfigured();
  const [usingSampleDemo, setUsingSampleDemo] = useState(false);
  const [authDialogOpen, setAuthDialogOpen] = useState(false);
  const [currentUser, setCurrentUser] =
    useState<KribbinUserProfile>(CURRENT_DEMO_USER);
  const [profiles, setProfiles] = useState<KribbinUserProfile[]>(
    isLiveMode ? [] : MOCK_PROFILES
  );
  const [swipedIds, setSwipedIds] = useState<Record<string, "like" | "pass">>(
    {}
  );
  const [matches, setMatches] = useState<MatchThread[]>(
    isLiveMode ? [] : MOCK_MATCHES
  );
  const [squads, setSquads] = useState<TeamUpSquad[]>(
    isLiveMode ? [] : MOCK_SQUADS
  );
  const [filters, setFilters] = useState<DiscoveryFilters>(DEFAULT_FILTERS);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [supabaseAuthUserId, setSupabaseAuthUserId] = useState<string | null>(
    null
  );

  const showToast = (msg: string) => {
    setToastMessage(msg);
  };

  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(() => setToastMessage(null), 3500);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  // Hydrate Supabase session + live DB records + Realtime channels
  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    const hydrateForUser = async (userId: string | null) => {
      setSupabaseAuthUserId(userId);
      if (userId) {
        const ownProfile = await fetchCurrentUserProfile(supabase, userId);
        if (ownProfile) {
          setCurrentUser(ownProfile);
        }
        const liveMatches = await fetchMatchThreadsForUser(supabase, userId);
        setMatches(liveMatches ?? []);
      } else {
        setMatches([]);
      }
      const [liveProfiles, liveSquads] = await Promise.all([
        fetchLiveDiscoveryProfiles(supabase, userId ?? undefined),
        fetchLiveSquads(supabase),
      ]);
      setUsingSampleDemo(false);
      setProfiles(liveProfiles ?? []);
      setSquads(liveSquads ?? []);
    };

    supabase.auth.getUser().then(({ data }) => {
      hydrateForUser(data.user?.id ?? null);
    });

    const { data: authSub } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        hydrateForUser(session?.user?.id ?? null);
      }
    );

    const channel = supabase
      .channel("kribbin-realtime")
      // 1. Live messages & visit_invite / visit_confirmed cards
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "messages" },
        (payload) => {
          if (payload.eventType === "INSERT") {
            const incoming = payload.new as ChatMessage;
            setMatches((prev) =>
              prev.map((m) => {
                if (m.id !== incoming.match_id) return m;
                if (m.messages.some((msg) => msg.id === incoming.id)) return m;
                return {
                  ...m,
                  last_message_at: incoming.created_at,
                  messages: [...m.messages, incoming],
                };
              })
            );
          } else if (payload.eventType === "UPDATE") {
            const updated = payload.new as ChatMessage;
            setMatches((prev) =>
              prev.map((m) =>
                m.id !== updated.match_id
                  ? m
                  : {
                      ...m,
                      messages: m.messages.map((msg) =>
                        msg.id === updated.id ? { ...msg, ...updated } : msg
                      ),
                    }
              )
            );
          }
        }
      )
      // 2. Mutual match notifications & live Move-In Checklist JSONB sync
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "matches" },
        (payload) => {
          if (payload.eventType === "INSERT") {
            const row = payload.new as {
              user_a_id: string;
              user_b_id: string;
            };
            if (
              supabaseAuthUserId &&
              (row.user_a_id === supabaseAuthUserId ||
                row.user_b_id === supabaseAuthUserId)
            ) {
              showToast("It's a Match! New flatmate chat unlocked.");
              fetchMatchThreadsForUser(supabase, supabaseAuthUserId).then(
                (live) => {
                  if (live && live.length > 0) setMatches(live);
                }
              );
            }
          } else if (payload.eventType === "UPDATE") {
            const updated = payload.new as {
              id: string;
              move_in_checklist?: MoveInChecklistItem[];
            };
            if (Array.isArray(updated.move_in_checklist)) {
              setMatches((prev) =>
                prev.map((m) =>
                  m.id === updated.id
                    ? { ...m, move_in_checklist: updated.move_in_checklist }
                    : m
                )
              );
            }
          }
        }
      )
      // 3. Squad group chat messages
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "squad_messages" },
        (payload) => {
          const incoming = payload.new as {
            id: string;
            squad_id: string;
            sender_id: string;
            body: string;
            created_at: string;
          };
          setSquads((prev) =>
            prev.map((sq) => {
              if (sq.id !== incoming.squad_id) return sq;
              if ((sq.messages ?? []).some((m) => m.id === incoming.id)) {
                return sq;
              }
              const sender = sq.members.find(
                (m) => m.user.id === incoming.sender_id
              )?.user;
              const msg: SquadChatMessage = {
                id: incoming.id,
                squad_id: incoming.squad_id,
                sender_id: incoming.sender_id,
                sender_name: sender?.full_name ?? "Squad Member",
                sender_avatar: sender?.avatar_url,
                body: incoming.body,
                created_at: incoming.created_at,
              };
              return { ...sq, messages: [...(sq.messages ?? []), msg] };
            })
          );
        }
      )
      // 4. Shortlisted flats board (new flats, status updates, and votes)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "shortlisted_flats" },
        (payload) => {
          const row = payload.new as {
            id: string;
            squad_id: string;
            added_by_id: string;
            title: string;
            locality: string;
            link_url?: string;
            total_rent: number;
            listing_source: "owner" | "broker";
            status: ShortlistStatus;
            upvotes: string[];
            downvotes: string[];
            created_at: string;
          };

          if (!row?.squad_id) return;

          setSquads((prev) =>
            prev.map((sq) => {
              if (sq.id !== row.squad_id) return sq;
              const existing = sq.shortlisted_flats ?? [];
              const memberCount = Math.max(1, sq.members.length);

              if (payload.eventType === "INSERT") {
                if (existing.some((f) => f.id === row.id)) return sq;
                const adder = sq.members.find(
                  (m) => m.user.id === row.added_by_id
                )?.user;
                const mapped: ShortlistedFlat = {
                  id: row.id,
                  squad_id: row.squad_id,
                  added_by_id: row.added_by_id,
                  added_by_name: adder?.full_name ?? "Squad Member",
                  title: row.title,
                  locality: row.locality,
                  link_url: row.link_url,
                  total_rent_inr: row.total_rent,
                  per_person_split_inr: Math.round(
                    row.total_rent / memberCount
                  ),
                  listing_source: row.listing_source,
                  status: row.status,
                  upvotes: row.upvotes ?? [],
                  downvotes: row.downvotes ?? [],
                  comments: [],
                  created_at: row.created_at,
                };
                return { ...sq, shortlisted_flats: [mapped, ...existing] };
              }

              if (payload.eventType === "UPDATE") {
                return {
                  ...sq,
                  shortlisted_flats: existing.map((f) =>
                    f.id === row.id
                      ? {
                          ...f,
                          status: row.status,
                          upvotes: row.upvotes ?? f.upvotes,
                          downvotes: row.downvotes ?? f.downvotes,
                        }
                      : f
                  ),
                };
              }

              return sq;
            })
          );
        }
      )
      .subscribe();

    return () => {
      authSub.subscription.unsubscribe();
      supabase.removeChannel(channel);
    };
  }, [supabaseAuthUserId]);

  const updateCurrentUser = (
    updater: (prev: KribbinUserProfile) => KribbinUserProfile
  ) => {
    setCurrentUser((prev) => updater(prev));
  };

  const enableSampleDemo = () => {
    setUsingSampleDemo(true);
    setProfiles(MOCK_PROFILES);
    setMatches(MOCK_MATCHES);
    setSquads(MOCK_SQUADS);
    showToast("Showing sample preview cards. Sign in & complete onboarding to post live!");
  };

  const syncProfileToSupabase = async (): Promise<{
    ok: boolean;
    error?: string;
  }> => {
    const supabase = createSupabaseBrowserClient();
    if (!supabase || !supabaseAuthUserId) {
      return {
        ok: false,
        error: "Please sign in first so your profile saves to your real account.",
      };
    }
    const { error } = await upsertOnboardingProfile(
      supabase,
      supabaseAuthUserId,
      currentUser
    );
    if (error) {
      showToast(`Supabase sync note: ${error}`);
      return { ok: false, error };
    }
    const [ownProfile, liveProfiles] = await Promise.all([
      fetchCurrentUserProfile(supabase, supabaseAuthUserId),
      fetchLiveDiscoveryProfiles(supabase, supabaseAuthUserId),
    ]);
    if (ownProfile) {
      setCurrentUser(ownProfile);
    }
    if (liveProfiles) {
      setProfiles(liveProfiles);
    }
    return { ok: true };
  };

  const updateLocationAndSync: KribbinContextValue["updateLocationAndSync"] =
    async (next) => {
      const nextRadius = next.radiusKm ?? currentUser.commute_radius_km;
      const updatedProfile: KribbinUserProfile = {
        ...currentUser,
        city: next.city,
        locality: next.locality,
        lat: next.lat,
        lng: next.lng,
        commute_radius_km: nextRadius,
        listing: currentUser.listing
          ? {
              ...currentUser.listing,
              city: next.city,
              locality: next.locality,
              lat: next.lat,
              lng: next.lng,
            }
          : undefined,
      };
      setCurrentUser(updatedProfile);
      setFilters((prev) => ({
        ...prev,
        city: next.city || "All Cities",
        locality: "All Localities",
        radiusKm: nextRadius,
        nearbyOnly: true,
      }));

      const supabase = createSupabaseBrowserClient();
      if (supabase && supabaseAuthUserId) {
        const { error } = await upsertOnboardingProfile(
          supabase,
          supabaseAuthUserId,
          updatedProfile
        );
        if (error) {
          showToast(`Location updated locally (${error})`);
          return;
        }
        const liveProfiles = await fetchLiveDiscoveryProfiles(
          supabase,
          supabaseAuthUserId
        );
        if (liveProfiles) {
          setProfiles(liveProfiles);
        }
      }
    };

  const signOutSupabase = async () => {
    const supabase = createSupabaseBrowserClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    setSupabaseAuthUserId(null);
    showToast("Signed out");
  };

  const likeProfile: KribbinContextValue["likeProfile"] = ({
    targetUser,
    targetType,
    promptQuestion,
    promptAnswer,
    icebreakerComment,
  }) => {
    setSwipedIds((prev) => ({ ...prev, [targetUser.id]: "like" }));
    const supabase = createSupabaseBrowserClient();
    if (supabase && supabaseAuthUserId) {
      recordSwipeToSupabase(supabase, {
        actorUserId: supabaseAuthUserId,
        targetUserId: targetUser.id,
        targetListingId: targetUser.listing?.id,
        action: "like",
        likedTargetType: targetType,
        likedTargetRef: promptQuestion,
        icebreakerComment,
      }).catch(() => {});
    }

    const compatibility = calculateCompatibilityScore({
      userLifestyle: currentUser.lifestyle,
      candidateLifestyle: targetUser.lifestyle,
      candidateListing: targetUser.listing,
    });

    const isMutual = compatibility.overallScore >= 65;
    if (!isMutual) {
      showToast(`Sent like to ${targetUser.full_name.split(" ")[0]}!`);
      return { matched: false };
    }

    const existing = matches.find((m) => m.partner.id === targetUser.id);
    if (existing) {
      return { matched: true, matchId: existing.id };
    }

    const matchId = `m-${Date.now()}`;
    const nowIso = new Date().toISOString();
    const seedQuestion =
      promptQuestion ??
      targetUser.prompts[0]?.question ??
      "Compatibility Intro";
    const seedAnswer =
      promptAnswer ?? targetUser.prompts[0]?.answer ?? targetUser.bio;

    const newMatch: MatchThread = {
      id: matchId,
      partner: targetUser,
      listing: targetUser.listing,
      seed_prompt_question: seedQuestion,
      seed_prompt_answer: seedAnswer,
      seed_icebreaker_comment: icebreakerComment,
      compatibility_score: compatibility.overallScore,
      created_at: nowIso,
      last_message_at: nowIso,
      move_in_checklist: createDefaultMoveInChecklist(
        Boolean(targetUser.verification.linkedin_verified)
      ),
      messages: [
        {
          id: `msg-${Date.now()}-1`,
          match_id: matchId,
          sender_id: currentUser.id,
          message_type: "icebreaker_seed",
          body: icebreakerComment,
          created_at: nowIso,
        },
        {
          id: `msg-${Date.now()}-2`,
          match_id: matchId,
          sender_id: targetUser.id,
          message_type: "text",
          body: `Hey ${currentUser.full_name.split(" ")[0]}! Thanks for the thoughtful note — we're a ${compatibility.overallScore}% match! Want to schedule a quick flat/video tour?`,
          created_at: new Date(Date.now() + 500).toISOString(),
        },
      ],
    };

    setMatches((prev) => [newMatch, ...prev]);
    showToast(
      `It's a Match with ${targetUser.full_name.split(" ")[0]}! Chat unlocked.`
    );
    return { matched: true, matchId };
  };

  const passProfile = (userId: string) => {
    setSwipedIds((prev) => ({ ...prev, [userId]: "pass" }));
    const supabase = createSupabaseBrowserClient();
    if (supabase && supabaseAuthUserId) {
      recordSwipeToSupabase(supabase, {
        actorUserId: supabaseAuthUserId,
        targetUserId: userId,
        action: "pass",
      }).catch(() => {});
    }
  };

  const resetFeed = () => {
    setSwipedIds({});
    showToast("Feed refreshed with active verified listings");
  };

  const sendMessage: KribbinContextValue["sendMessage"] = (
    matchId,
    body,
    type = "text",
    metadata
  ) => {
    const newMsg: ChatMessage = {
      id:
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : `msg-${Date.now()}`,
      match_id: matchId,
      sender_id: currentUser.id,
      message_type: type,
      body,
      metadata,
      created_at: new Date().toISOString(),
    };

    setMatches((prev) =>
      prev.map((m) =>
        m.id === matchId
          ? {
              ...m,
              last_message_at: newMsg.created_at,
              messages: [...m.messages, newMsg],
            }
          : m
      )
    );

    const supabase = createSupabaseBrowserClient();
    if (supabase && supabaseAuthUserId) {
      persistMatchMessage(supabase, newMsg).catch(() => {});
    }
  };

  const confirmVisitSlot = (
    matchId: string,
    messageId: string,
    slotIndex: number = 0
  ) => {
    let updatedMetadata: ChatMessage["metadata"] | undefined;

    setMatches((prev) =>
      prev.map((m) => {
        if (m.id !== matchId) return m;
        return {
          ...m,
          messages: m.messages.map((msg) => {
            if (msg.id !== messageId) return msg;
            const chosenSlot = msg.metadata?.proposed_slots?.[slotIndex];
            updatedMetadata = {
              ...msg.metadata,
              accepted_slot_index: slotIndex,
              accepted_slot: chosenSlot,
              date_label: chosenSlot?.date_label ?? msg.metadata?.date_label,
              time_slot: chosenSlot?.time_slot ?? msg.metadata?.time_slot,
              status: "confirmed",
            };
            return {
              ...msg,
              message_type: "visit_confirmed",
              metadata: updatedMetadata,
            };
          }),
        };
      })
    );

    const supabase = createSupabaseBrowserClient();
    if (supabase && supabaseAuthUserId && updatedMetadata) {
      persistVisitAcceptance(supabase, messageId, updatedMetadata).catch(
        () => {}
      );
    }

    showToast("Visit slot accepted! Added to match timeline.");
  };

  const toggleChecklistItem = (matchId: string, itemId: string) => {
    let completedAfter = 0;
    let totalAfter = 5;

    setMatches((prev) =>
      prev.map((m) => {
        if (m.id !== matchId) return m;
        const base =
          m.move_in_checklist ??
          createDefaultMoveInChecklist(
            Boolean(m.partner.verification.linkedin_verified)
          );
        const nextList = base.map((item) =>
          item.id === itemId ? { ...item, completed: !item.completed } : item
        );
        completedAfter = nextList.filter((i) => i.completed).length;
        totalAfter = nextList.length;
        const supabase = createSupabaseBrowserClient();
        if (supabase && supabaseAuthUserId) {
          persistMatchChecklist(supabase, matchId, nextList).catch(() => {});
        }
        return {
          ...m,
          move_in_checklist: nextList,
        };
      })
    );

    if (completedAfter === totalAfter) {
      showToast("5/5 Milestones done — You are Move-In Ready!");
    }
  };

  const createSquad: KribbinContextValue["createSquad"] = (input) => {
    const squadId =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `sq-${Date.now()}`;
    const newSquad: TeamUpSquad = {
      ...input,
      id: squadId,
      creator_id: currentUser.id,
      members: [
        {
          user: currentUser,
          role: "leader",
          budget_contribution_inr: currentUser.lifestyle.budget_max_inr,
        },
      ],
      messages: [
        {
          id: `sq-msg-${Date.now()}`,
          squad_id: squadId,
          sender_id: currentUser.id,
          sender_name: currentUser.full_name,
          sender_avatar: currentUser.avatar_url,
          body: `Squad created! Pooling ₹${input.combined_budget_inr.toLocaleString("en-IN")}/mo for a ${input.target_bhk} in ${input.target_localities.join(", ")}.`,
          created_at: new Date().toISOString(),
        },
      ],
      shortlisted_flats: [],
    };
    setSquads((prev) => [newSquad, ...prev]);
    const supabase = createSupabaseBrowserClient();
    if (supabase && supabaseAuthUserId) {
      persistSquadCreate(
        supabase,
        newSquad,
        supabaseAuthUserId,
        currentUser.lifestyle.budget_max_inr
      ).catch(() => {});
    }
    showToast("Flat-Hunt Squad created! Workspace unlocked.");
  };

  const joinSquad: KribbinContextValue["joinSquad"] = (
    squadId,
    contributionInr,
    introNote
  ) => {
    const nowIso = new Date().toISOString();
    const targetSquad = squads.find((sq) => sq.id === squadId);
    const supabase = createSupabaseBrowserClient();
    if (
      supabase &&
      supabaseAuthUserId &&
      !usingSampleDemo &&
      targetSquad &&
      !targetSquad.members.some((m) => m.user.id === currentUser.id) &&
      targetSquad.members.length < targetSquad.max_members
    ) {
      joinSquadInSupabase(supabase, {
        squadId,
        userId: supabaseAuthUserId,
        contributionInr,
        newCombinedBudget: targetSquad.combined_budget_inr + contributionInr,
        introNote,
      }).catch(() => {});
    }

    setSquads((prev) =>
      prev.map((sq) => {
        if (sq.id !== squadId) return sq;
        if (sq.members.some((m) => m.user.id === currentUser.id)) return sq;
        if (sq.members.length >= sq.max_members) return sq;

        const nextMemberCount = sq.members.length + 1;
        const leader =
          sq.members.find((m) => m.role === "leader")?.user ??
          sq.members[0]?.user;

        const newMessages: SquadChatMessage[] = [...(sq.messages ?? [])];
        if (introNote?.trim()) {
          newMessages.push({
            id: `sq-msg-${Date.now()}-intro`,
            squad_id: squadId,
            sender_id: currentUser.id,
            sender_name: currentUser.full_name,
            sender_avatar: currentUser.avatar_url,
            body: introNote.trim(),
            created_at: nowIso,
          });
        }
        if (leader && (!isLiveMode || usingSampleDemo)) {
          newMessages.push({
            id: `sq-msg-${Date.now()}-welcome`,
            squad_id: squadId,
            sender_id: leader.id,
            sender_name: leader.full_name,
            sender_avatar: leader.avatar_url,
            body: `Welcome ${currentUser.full_name.split(" ")[0]}! Great having your verified profile in the squad — check out the Shortlisted Flats tab to vote on our top picks.`,
            created_at: new Date(Date.now() + 400).toISOString(),
          });
        }

        const updatedFlats = (sq.shortlisted_flats ?? []).map((flat) => ({
          ...flat,
          per_person_split_inr: Math.round(
            flat.total_rent_inr / nextMemberCount
          ),
        }));

        return {
          ...sq,
          combined_budget_inr: sq.combined_budget_inr + contributionInr,
          members: [
            ...sq.members,
            {
              user: currentUser,
              role: "member",
              budget_contribution_inr: contributionInr,
            },
          ],
          messages: newMessages,
          shortlisted_flats: updatedFlats,
        };
      })
    );
    showToast("Joined Squad! Squad Group Chat & Shortlist Board unlocked.");
  };

  const sendSquadMessage: KribbinContextValue["sendSquadMessage"] = (
    squadId,
    body
  ) => {
    if (!body.trim()) return;
    const msg: SquadChatMessage = {
      id: `sq-msg-${Date.now()}`,
      squad_id: squadId,
      sender_id: currentUser.id,
      sender_name: currentUser.full_name,
      sender_avatar: currentUser.avatar_url,
      body: body.trim(),
      created_at: new Date().toISOString(),
    };

    setSquads((prev) =>
      prev.map((sq) =>
        sq.id === squadId
          ? { ...sq, messages: [...(sq.messages ?? []), msg] }
          : sq
      )
    );
    const supabase = createSupabaseBrowserClient();
    if (supabase && supabaseAuthUserId) {
      persistSquadMessage(
        supabase,
        squadId,
        supabaseAuthUserId,
        body.trim()
      ).catch(() => {});
    }
  };

  const addShortlistedFlat: KribbinContextValue["addShortlistedFlat"] = (
    squadId,
    input
  ) => {
    setSquads((prev) =>
      prev.map((sq) => {
        if (sq.id !== squadId) return sq;
        const memberCount = Math.max(1, sq.members.length);
        const flat: ShortlistedFlat = {
          id:
            typeof crypto !== "undefined" && "randomUUID" in crypto
              ? crypto.randomUUID()
              : `sf-${Date.now()}`,
          squad_id: squadId,
          added_by_id: currentUser.id,
          added_by_name: currentUser.full_name,
          title: input.title,
          locality: input.locality,
          link_url: input.link_url?.trim() || undefined,
          total_rent_inr: input.total_rent_inr,
          per_person_split_inr: Math.round(input.total_rent_inr / memberCount),
          listing_source: input.listing_source,
          status: input.status,
          upvotes: [currentUser.id],
          downvotes: [],
          comments: [],
          created_at: new Date().toISOString(),
        };
        const supabase = createSupabaseBrowserClient();
        if (supabase && supabaseAuthUserId) {
          persistShortlistedFlat(supabase, flat, supabaseAuthUserId).catch(
            () => {}
          );
        }
        return {
          ...sq,
          shortlisted_flats: [flat, ...(sq.shortlisted_flats ?? [])],
        };
      })
    );
    showToast("Added flat to Squad Shortlist Board!");
  };

  const voteShortlistedFlat: KribbinContextValue["voteShortlistedFlat"] = (
    squadId,
    flatId,
    direction
  ) => {
    setSquads((prev) =>
      prev.map((sq) => {
        if (sq.id !== squadId) return sq;
        return {
          ...sq,
          shortlisted_flats: (sq.shortlisted_flats ?? []).map((flat) => {
            if (flat.id !== flatId) return flat;
            const hasUp = flat.upvotes.includes(currentUser.id);
            const hasDown = flat.downvotes.includes(currentUser.id);
            let upvotes = flat.upvotes.filter((id) => id !== currentUser.id);
            let downvotes = flat.downvotes.filter(
              (id) => id !== currentUser.id
            );

            if (direction === "up" && !hasUp) {
              upvotes = [...upvotes, currentUser.id];
            } else if (direction === "down" && !hasDown) {
              downvotes = [...downvotes, currentUser.id];
            }

            const supabase = createSupabaseBrowserClient();
            if (supabase && supabaseAuthUserId) {
              persistShortlistedFlatVotes(
                supabase,
                flatId,
                upvotes,
                downvotes
              ).catch(() => {});
            }

            return { ...flat, upvotes, downvotes };
          }),
        };
      })
    );
  };

  const updateShortlistedFlatStatus: KribbinContextValue["updateShortlistedFlatStatus"] =
    (squadId, flatId, status) => {
      setSquads((prev) =>
        prev.map((sq) =>
          sq.id !== squadId
            ? sq
            : {
                ...sq,
                shortlisted_flats: (sq.shortlisted_flats ?? []).map((flat) =>
                  flat.id === flatId ? { ...flat, status } : flat
                ),
              }
        )
      );
      const supabase = createSupabaseBrowserClient();
      if (supabase && supabaseAuthUserId) {
        persistShortlistedFlatStatus(supabase, flatId, status).catch(() => {});
      }
      showToast("Updated flat shortlist status");
    };

  const addShortlistedFlatComment: KribbinContextValue["addShortlistedFlatComment"] =
    (squadId, flatId, body) => {
      if (!body.trim()) return;
      const supabase = createSupabaseBrowserClient();
      if (supabase && supabaseAuthUserId) {
        persistShortlistedFlatComment(
          supabase,
          flatId,
          supabaseAuthUserId,
          body.trim()
        ).catch(() => {});
      }
      setSquads((prev) =>
        prev.map((sq) =>
          sq.id !== squadId
            ? sq
            : {
                ...sq,
                shortlisted_flats: (sq.shortlisted_flats ?? []).map((flat) =>
                  flat.id !== flatId
                    ? flat
                    : {
                        ...flat,
                        comments: [
                          ...flat.comments,
                          {
                            id: `sfc-${Date.now()}`,
                            author_id: currentUser.id,
                            author_name: currentUser.full_name,
                            body: body.trim(),
                            created_at: new Date().toISOString(),
                          },
                        ],
                      }
                ),
              }
        )
      );
    };

  const renewListing = async (listingId: string) => {
    const supabase = createSupabaseBrowserClient();
    if (supabase && supabaseAuthUserId) {
      await renewListingInSupabase(supabase, listingId, supabaseAuthUserId).catch(
        () => {}
      );
    }

    try {
      await fetch(`/api/listings/${listingId}/renew`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: currentUser.id }),
      });
    } catch {
      // Optimistic local state still updates cleanly
    }

    setProfiles((prev) =>
      prev.map((p) =>
        p.listing?.id === listingId
          ? { ...p, listing: renewListingRecord(p.listing) }
          : p
      )
    );
    setCurrentUser((prev) =>
      prev.listing?.id === listingId
        ? { ...prev, listing: renewListingRecord(prev.listing) }
        : prev
    );
    showToast("Listing renewed for 7 more days!");
  };

  const value = useMemo<KribbinContextValue>(
    () => ({
      currentUser,
      updateCurrentUser,
      profiles,
      swipedIds,
      likeProfile,
      passProfile,
      resetFeed,
      matches,
      sendMessage,
      confirmVisitSlot,
      toggleChecklistItem,
      squads,
      createSquad,
      joinSquad,
      sendSquadMessage,
      addShortlistedFlat,
      voteShortlistedFlat,
      updateShortlistedFlatStatus,
      addShortlistedFlatComment,
      renewListing,
      filters,
      setFilters,
      toastMessage,
      showToast,
      supabaseAuthUserId,
      isLiveMode,
      usingSampleDemo,
      enableSampleDemo,
      authDialogOpen,
      setAuthDialogOpen,
      updateLocationAndSync,
      syncProfileToSupabase,
      signOutSupabase,
    }),
    [
      currentUser,
      profiles,
      swipedIds,
      matches,
      squads,
      filters,
      toastMessage,
      supabaseAuthUserId,
      isLiveMode,
      usingSampleDemo,
      authDialogOpen,
    ]
  );

  return (
    <KribbinContext.Provider value={value}>
      {children}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 bg-zinc-900 text-white text-sm font-medium px-4 py-2.5 rounded-full shadow-lg border border-zinc-700/60 whitespace-nowrap"
        >
          {toastMessage}
        </div>
      )}
    </KribbinContext.Provider>
  );
}

export function useKribbin() {
  const ctx = useContext(KribbinContext);
  if (!ctx) {
    throw new Error("useKribbin must be used inside KribbinProvider");
  }
  return ctx;
}
