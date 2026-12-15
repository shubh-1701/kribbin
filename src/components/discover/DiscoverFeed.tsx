"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  Calendar,
  ChevronRight,
  Heart,
  Home,
  MapPin,
  RefreshCw,
  Send,
  Share2,
  SlidersHorizontal,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { useKribbin } from "@/components/KribbinProvider";
import { calculateCompatibilityScore } from "@/lib/compatibility";
import { evaluateListingPulse } from "@/lib/expiry";
import {
  isSameCityOrNearby,
  resolveCoordinates,
} from "@/lib/geo";
import { formatDisplayDate } from "@/lib/utils";
import {
  COOKING_LABELS,
  DIET_LABELS,
  DRINKING_LABELS,
  MOVE_IN_LABELS,
  SLEEP_LABELS,
  SMOKING_LABELS,
  WORK_MODE_LABELS,
} from "@/lib/constants";
import { TrustBadges } from "@/components/ui/TrustBadges";
import { VideoTourPlayer } from "@/components/discover/VideoTourPlayer";
import { TrueOutflowCard } from "@/components/discover/TrueOutflowCard";
import { CompatibilityModal } from "@/components/discover/CompatibilityModal";
import { FiltersDialog } from "@/components/discover/FiltersDialog";
import { LocationPicker } from "@/components/location/LocationPicker";
import { Dialog } from "@/components/ui/Dialog";
import { ListingPulseBanner } from "@/components/ListingPulseBanner";
import type { KribbinUserProfile, PromptAnswer } from "@/types/kribbin";

export function DiscoverFeed() {
  const {
    currentUser,
    profiles,
    swipedIds,
    likeProfile,
    passProfile,
    resetFeed,
    filters,
    setFilters,
    updateLocationAndSync,
    squads,
    showToast,
    isLiveMode,
    usingSampleDemo,
    enableSampleDemo,
    setAuthDialogOpen,
    supabaseAuthUserId,
  } = useKribbin();

  const [showFilters, setShowFilters] = useState(false);
  const [showLocationEditor, setShowLocationEditor] = useState(false);
  const [showScoreModal, setShowScoreModal] = useState(false);

  // Inline prompt reply state (per prompt card)
  const [activePromptReply, setActivePromptReply] = useState<{
    profileId: string;
    prompt: PromptAnswer;
  } | null>(null);
  const [inlinePromptText, setInlinePromptText] = useState("");

  // General "Like + Note" modal draft (from sticky bottom bar or swipe right)
  const [icebreakerDraft, setIcebreakerDraft] = useState<{
    profile: KribbinUserProfile;
    targetType: "prompt" | "photo" | "listing";
    prompt?: PromptAnswer;
  } | null>(null);
  const [commentText, setCommentText] = useState("");

  const demoExpiringListing = useMemo(
    () =>
      currentUser.listing ??
      profiles.find(
        (p) => p.listing && evaluateListingPulse(p.listing).isExpiringSoon
      )?.listing,
    [currentUser.listing, profiles]
  );

  const anchorCity =
    filters.city !== "All Cities" ? filters.city : currentUser.city;
  const anchorLocality =
    filters.city !== "All Cities" && filters.locality !== "All Localities"
      ? filters.locality
      : currentUser.locality;
  const anchorCoords = useMemo(() => {
    if (filters.city !== "All Cities") {
      if (filters.locality !== "All Localities") {
        return resolveCoordinates(filters.city, filters.locality);
      }
      if (filters.city.trim().toLowerCase() === currentUser.city.trim().toLowerCase()) {
        return { lat: currentUser.lat, lng: currentUser.lng };
      }
      return resolveCoordinates(filters.city, undefined);
    }
    return { lat: currentUser.lat, lng: currentUser.lng };
  }, [
    filters.city,
    filters.locality,
    currentUser.city,
    currentUser.lat,
    currentUser.lng,
  ]);

  const visibleCandidates = useMemo(() => {
    return profiles
      .filter((p) => !swipedIds[p.id])
      .map((profile) => ({
        profile,
        proximity: isSameCityOrNearby(
          { city: anchorCity, lat: anchorCoords.lat, lng: anchorCoords.lng },
          { city: profile.city, lat: profile.lat, lng: profile.lng },
          filters.radiusKm
        ),
      }))
      .filter(({ profile: p, proximity }) => {
        if (filters.nearbyOnly && !proximity.matched) {
          return false;
        }
        if (filters.city !== "All Cities" && !proximity.sameCity && proximity.km > filters.radiusKm) {
          return false;
        }
        if (
          filters.city !== "All Cities" &&
          filters.locality !== "All Localities" &&
          p.locality.toLowerCase() !== filters.locality.toLowerCase() &&
          proximity.km > filters.radiusKm
        ) {
          return false;
        }
        if (
          filters.preferredGender !== "any" &&
          p.gender !== filters.preferredGender
        ) {
          return false;
        }
        const price = p.listing?.monthly_rent_inr ?? p.lifestyle.budget_max_inr;
        if (price > filters.maxBudgetInr) return false;
        if (
          filters.moveInTimeline !== "any" &&
          p.lifestyle.move_in_timeline !== filters.moveInTimeline
        ) {
          return false;
        }
        if (
          filters.verifiedOnly &&
          !p.verification.linkedin_verified &&
          !p.verification.work_email_verified
        ) {
          return false;
        }
        if (filters.highTrustOnly && !p.verification.high_trust_badge) {
          return false;
        }
        if (p.listing) {
          const pulse = evaluateListingPulse(p.listing);
          if (pulse.isExpired) return false;
          if (filters.zeroBrokerageOnly && p.listing.brokerage_inr > 0) {
            return false;
          }
        }
        return true;
      })
      .map(({ profile, proximity }) => ({
        profile,
        distanceKm: proximity.km,
        sameCity: proximity.sameCity,
        compatibility: calculateCompatibilityScore({
          userLifestyle: currentUser.lifestyle,
          candidateLifestyle: profile.lifestyle,
          candidateListing: profile.listing,
        }),
      }))
      .sort((a, b) => {
        const scoreDiff = b.compatibility.overallScore - a.compatibility.overallScore;
        if (Math.abs(scoreDiff) >= 3) return scoreDiff;
        if (a.sameCity !== b.sameCity) return a.sameCity ? -1 : 1;
        return a.distanceKm - b.distanceKm;
      });
  }, [profiles, swipedIds, filters, anchorCity, anchorCoords, currentUser.lifestyle]);

  const currentCard = visibleCandidates[0];

  const handleOpenLikeComposer = (
    profile: KribbinUserProfile,
    targetType: "prompt" | "photo" | "listing",
    prompt?: PromptAnswer
  ) => {
    setCommentText(
      prompt
        ? `Replying to "${prompt.question}" — our habits align really well!`
        : profile.listing
          ? `Interested in the ${profile.listing.locality} room! Zero-brokerage & our schedules align.`
          : `Hey ${profile.full_name.split(" ")[0]}! Would love to connect about flat-hunting.`
    );
    setIcebreakerDraft({ profile, targetType, prompt });
  };

  const handleConfirmLike = (e: React.FormEvent) => {
    e.preventDefault();
    if (!icebreakerDraft) return;

    likeProfile({
      targetUser: icebreakerDraft.profile,
      targetType: icebreakerDraft.targetType,
      promptQuestion: icebreakerDraft.prompt?.question,
      promptAnswer: icebreakerDraft.prompt?.answer,
      icebreakerComment:
        commentText.trim() || "Hey! Really liked your profile & house vibe.",
    });
    setIcebreakerDraft(null);
    setCommentText("");
  };

  const handleOpenInlinePromptReply = (
    profileId: string,
    prompt: PromptAnswer
  ) => {
    setInlinePromptText(
      `Replying to "${prompt.question}" — this matches my vibe too!`
    );
    setActivePromptReply({ profileId, prompt });
  };

  const handleSendInlinePromptReply = (
    e: React.FormEvent,
    profile: KribbinUserProfile,
    prompt: PromptAnswer
  ) => {
    e.preventDefault();
    if (!inlinePromptText.trim()) return;
    likeProfile({
      targetUser: profile,
      targetType: "prompt",
      promptQuestion: prompt.question,
      promptAnswer: prompt.answer,
      icebreakerComment: inlinePromptText.trim(),
    });
    setActivePromptReply(null);
    setInlinePromptText("");
  };

  const handleShareWhatsApp = (profile: KribbinUserProfile) => {
    const shareUrl = `${window.location.origin}/card/${profile.username}`;
    const text = `Check out ${profile.full_name}'s verified Kribbin flatmate card in ${profile.locality}, ${profile.city}: ${shareUrl}`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(shareUrl).catch(() => {});
    }
    showToast(`Copied card link /card/${profile.username} for WhatsApp!`);
    window.open(
      `https://wa.me/?text=${encodeURIComponent(text)}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  return (
    <div className="max-w-xl mx-auto space-y-4">
      {/* Top Action Bar */}
      <div className="flex items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-zinc-900">
            Discover Flatmates &amp; Rooms
          </h1>
          <p className="text-xs text-zinc-500">
            {visibleCandidates.length} active verified match
            {visibleCandidates.length === 1 ? "" : "es"} · Updated via 7-day pulse
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowFilters(true)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-10 rounded-xl bg-white border border-zinc-200 text-xs font-bold text-zinc-800 hover:bg-zinc-50 shadow-2xs"
        >
          <SlidersHorizontal
            className="w-4 h-4 text-[#E85D4A]"
            aria-hidden="true"
          />
          <span>Filters</span>
          {filters.city !== "All Cities" && (
            <span className="px-1.5 py-0.5 rounded-full bg-[#FFF1EF] text-[#E85D4A] text-[10px]">
              {filters.city}
            </span>
          )}
        </button>
      </div>

      {/* Location & Nearby Filter Bar */}
      <div className="rounded-2xl bg-white border border-zinc-200 px-3.5 py-2.5 shadow-2xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-7 h-7 rounded-lg bg-[#FFF1EF] text-[#E85D4A] flex items-center justify-center shrink-0">
              <MapPin className="w-4 h-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-bold text-zinc-900 truncate">
                {anchorLocality ? `${anchorLocality}, ` : ""}
                {anchorCity}
              </p>
              <p className="text-[11px] text-zinc-500">
                {filters.nearbyOnly
                  ? `Showing flatmates in ${anchorCity} or within ${filters.radiusKm} km`
                  : "Showing flatmates across all cities"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowLocationEditor((v) => !v)}
            className="px-3 py-1.5 rounded-xl border border-zinc-200 bg-zinc-50 hover:bg-zinc-100 text-xs font-bold text-zinc-800 shrink-0"
          >
            {showLocationEditor ? "Done" : "Add / Change Location"}
          </button>
        </div>

        {showLocationEditor && (
          <div className="pt-2 border-t border-zinc-100">
            <LocationPicker
              city={anchorCity}
              locality={anchorLocality}
              lat={anchorCoords.lat}
              lng={anchorCoords.lng}
              radiusKm={filters.radiusKm}
              showRadius
              onChange={(loc) => {
                updateLocationAndSync(loc);
              }}
              onNotice={showToast}
            />
          </div>
        )}
      </div>

      {/* 7-Day Listing Pulse Demo Banner */}
      {demoExpiringListing && <ListingPulseBanner listing={demoExpiringListing} />}

      {/* Optional Team-Up Squad Strip */}
      {filters.showSquads && squads.length > 0 && (
        <div className="rounded-2xl bg-white border border-zinc-200 p-3.5 flex items-center justify-between gap-3 shadow-2xs">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-[#FFF1EF] text-[#E85D4A] flex items-center justify-center shrink-0">
              <Users className="w-5 h-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-bold text-zinc-900 truncate">
                Team-Up Squad: {squads[0].tagline}
              </p>
              <p className="text-[11px] text-zinc-500 truncate">
                {squads[0].members.length}/{squads[0].max_members} Verified members ·{" "}
                {squads[0].target_localities.join(", ")}
              </p>
            </div>
          </div>
          <Link
            href={`/team-up?squad=${squads[0].id}`}
            className="inline-flex items-center gap-1 text-xs font-bold text-[#E85D4A] hover:underline shrink-0"
          >
            <span>Explore</span>
            <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        </div>
      )}

      {/* Main Card Stack */}
      <AnimatePresence mode="wait">
        {currentCard ? (
          <motion.article
            key={currentCard.profile.id}
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, x: -90, rotate: -3 }}
            transition={{ type: "spring", stiffness: 280, damping: 24 }}
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.45}
            onDragEnd={(_, info) => {
              if (info.offset.x < -110) {
                setActivePromptReply(null);
                passProfile(currentCard.profile.id);
              } else if (info.offset.x > 110) {
                handleOpenLikeComposer(currentCard.profile, "listing");
              }
            }}
            className="swipe-card-surface bg-white rounded-2xl border border-zinc-200 shadow-sm overflow-hidden"
          >
            {/* Header Strip: Name, Age, Intent, Clickable Compatibility % */}
            <div className="p-4 sm:p-5 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <img
                    src={currentCard.profile.avatar_url}
                    alt={currentCard.profile.full_name}
                    className="w-13 h-13 rounded-2xl object-cover border border-zinc-200 bg-zinc-100"
                  />
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-lg font-extrabold text-zinc-900">
                        {currentCard.profile.full_name}, {currentCard.profile.age}
                      </h2>
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-zinc-100 text-zinc-700">
                        {currentCard.profile.intent_mode === "host"
                          ? "Has Vacant Room"
                          : "Flat Seeker"}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-500 flex items-center gap-1 mt-0.5">
                      <MapPin
                        className="w-3.5 h-3.5 text-[#E85D4A]"
                        aria-hidden="true"
                      />
                      <span>
                        {currentCard.profile.locality}, {currentCard.profile.city} ·{" "}
                        {currentCard.distanceKm <= 25
                          ? `${currentCard.distanceKm} km away`
                          : currentCard.sameCity
                            ? "Same City"
                            : `${currentCard.distanceKm} km away`}
                      </span>
                    </p>
                  </div>
                </div>

                {/* Upgrade 2: Clickable Compatibility Breakdown Trigger */}
                <button
                  type="button"
                  onClick={() => setShowScoreModal(true)}
                  aria-label={`Open compatibility breakdown: ${currentCard.compatibility.overallScore}% match`}
                  className="shrink-0 rounded-2xl bg-emerald-50 hover:bg-emerald-100 active:scale-95 border border-emerald-200 px-3 py-2 text-right transition-all cursor-pointer shadow-2xs"
                >
                  <span className="block text-base font-extrabold text-emerald-700 leading-none">
                    {currentCard.compatibility.overallScore}%
                  </span>
                  <span className="block text-[10px] font-bold text-emerald-700/85 mt-0.5 underline decoration-dotted underline-offset-2">
                    Match Breakdown
                  </span>
                </button>
              </div>

              <p className="text-xs font-semibold text-emerald-800 bg-emerald-50/70 border border-emerald-200/70 rounded-xl px-3 py-2">
                {currentCard.compatibility.summaryLine}
              </p>

              <TrustBadges
                verification={currentCard.profile.verification}
                zeroBrokerage={
                  currentCard.profile.listing
                    ? currentCard.profile.listing.brokerage_inr === 0
                    : currentCard.profile.lifestyle.zero_brokerage_only
                }
              />
            </div>

            {/* Mode A Listing Media + Above-the-Fold Overlay + True Monthly Outflow */}
            {currentCard.profile.listing && (
              <div className="px-4 sm:px-5 pb-4 space-y-3">
                <VideoTourPlayer
                  photos={currentCard.profile.listing.photos}
                  videoUrl={currentCard.profile.listing.video_tour_url}
                  durationSec={currentCard.profile.listing.video_duration_sec}
                  title={currentCard.profile.listing.title}
                  monthlyRentInr={currentCard.profile.listing.monthly_rent_inr}
                  roomTypeLabel={
                    currentCard.profile.listing.room_type === "private"
                      ? "Private Room"
                      : "Shared Room"
                  }
                  bhkType={currentCard.profile.listing.bhk_type}
                  onSendPhotoReply={(photoIdx, comment) => {
                    likeProfile({
                      targetUser: currentCard.profile,
                      targetType: "photo",
                      promptQuestion: `Room Photo ${photoIdx + 1} · ${currentCard.profile.listing?.title}`,
                      promptAnswer: currentCard.profile.listing?.address_landmark,
                      icebreakerComment: comment,
                    });
                  }}
                />

                <div className="rounded-2xl bg-zinc-50 border border-zinc-200/80 p-3.5 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-zinc-900">
                        {currentCard.profile.listing.title}
                      </h3>
                      <p className="text-xs text-zinc-500 mt-0.5">
                        {currentCard.profile.listing.bhk_type} ·{" "}
                        {currentCard.profile.listing.room_type === "private"
                          ? "Private Room"
                          : "Shared Room"}{" "}
                        · {currentCard.profile.listing.address_landmark}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="text-lg font-extrabold text-zinc-900">
                        ₹
                        {currentCard.profile.listing.monthly_rent_inr.toLocaleString(
                          "en-IN"
                        )}
                      </span>
                      <span className="block text-[11px] text-zinc-500">
                        /month per person
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-1 text-center">
                    <div className="rounded-xl bg-white border border-zinc-200/70 p-2">
                      <span className="block text-[10px] text-zinc-500">
                        Deposit Split
                      </span>
                      <span className="text-xs font-bold text-zinc-900">
                        ₹
                        {Math.round(
                          currentCard.profile.listing.security_deposit_inr /
                            currentCard.profile.listing.deposit_split_count
                        ).toLocaleString("en-IN")}
                      </span>
                    </div>
                    <div className="rounded-xl bg-white border border-zinc-200/70 p-2">
                      <span className="block text-[10px] text-zinc-500">
                        Lock-in
                      </span>
                      <span className="text-xs font-bold text-zinc-900">
                        {currentCard.profile.listing.lock_in_months} months
                      </span>
                    </div>
                    <div className="rounded-xl bg-white border border-zinc-200/70 p-2">
                      <span className="block text-[10px] text-zinc-500">
                        Move-in
                      </span>
                      <span className="text-xs font-bold text-zinc-900 flex items-center justify-center gap-1">
                        <Calendar
                          className="w-3 h-3 text-[#E85D4A]"
                          aria-hidden="true"
                        />
                        {formatDisplayDate(
                          currentCard.profile.listing.available_from
                        )}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {currentCard.profile.listing.amenities.map((amenity) => (
                      <span
                        key={amenity}
                        className="px-2.5 py-1 rounded-full bg-white border border-zinc-200 text-[11px] font-medium text-zinc-700"
                      >
                        {amenity}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Upgrade 3: Collapsible True Monthly Outflow & Indian House Logistics Card */}
                <TrueOutflowCard listing={currentCard.profile.listing} />
              </div>
            )}

            {/* Bio & Habit Pills */}
            <div className="px-4 sm:px-5 pb-4 space-y-3">
              <p className="text-sm text-zinc-700 leading-relaxed">
                {currentCard.profile.bio}
              </p>

              <div className="flex flex-wrap gap-1.5">
                {[
                  DIET_LABELS[currentCard.profile.lifestyle.diet],
                  COOKING_LABELS[currentCard.profile.lifestyle.cooking_setup],
                  SLEEP_LABELS[currentCard.profile.lifestyle.sleep_schedule],
                  WORK_MODE_LABELS[currentCard.profile.lifestyle.work_mode],
                  SMOKING_LABELS[currentCard.profile.lifestyle.smoking],
                  DRINKING_LABELS[currentCard.profile.lifestyle.drinking],
                  `Cleanliness ${currentCard.profile.lifestyle.cleanliness_level}/5`,
                  MOVE_IN_LABELS[currentCard.profile.lifestyle.move_in_timeline],
                ].map((pill) => (
                  <span
                    key={pill}
                    className="px-2.5 py-1 rounded-full bg-zinc-100 text-zinc-700 text-xs font-medium"
                  >
                    {pill}
                  </span>
                ))}
              </div>
            </div>

            {/* Upgrade 4: Hinge-Style Prompts with Bottom-Right Like & Reply + Inline Composer */}
            <div className="px-4 sm:px-5 pb-5 space-y-2.5">
              {currentCard.profile.prompts.map((prompt) => {
                const isReplying =
                  activePromptReply?.profileId === currentCard.profile.id &&
                  activePromptReply.prompt.prompt_id === prompt.prompt_id;

                return (
                  <div
                    key={prompt.prompt_id}
                    className={`relative rounded-2xl border p-4 pb-12 transition-colors ${
                      isReplying
                        ? "bg-[#FFF1EF]/45 border-[#E85D4A]/60"
                        : "bg-[#FAFAFA] border-zinc-200/90 hover:border-[#E85D4A]/40"
                    }`}
                  >
                    <p className="text-[11px] font-bold uppercase tracking-wide text-zinc-500">
                      {prompt.question}
                    </p>
                    <p className="text-sm font-semibold text-zinc-900 mt-1.5 leading-snug">
                      “{prompt.answer}”
                    </p>

                    {!isReplying ? (
                      <button
                        type="button"
                        onClick={() =>
                          handleOpenInlinePromptReply(
                            currentCard.profile.id,
                            prompt
                          )
                        }
                        aria-label={`Like and reply to prompt: ${prompt.question}`}
                        className="absolute bottom-3 right-3 inline-flex items-center gap-1 px-2.5 py-1.5 min-h-9 rounded-full bg-white border border-zinc-200 hover:border-[#E85D4A] hover:bg-[#FFF1EF] text-[#E85D4A] text-[11px] font-bold shadow-2xs transition-colors"
                      >
                        <Heart
                          className="w-3.5 h-3.5 fill-current"
                          aria-hidden="true"
                        />
                        <span>Like &amp; Reply</span>
                      </button>
                    ) : (
                      <form
                        onSubmit={(e) =>
                          handleSendInlinePromptReply(
                            e,
                            currentCard.profile,
                            prompt
                          )
                        }
                        className="mt-3 pt-3 border-t border-[#F9C6BE] space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-bold text-[#B93927]">
                            Replying to: {prompt.question}
                          </span>
                          <button
                            type="button"
                            onClick={() => setActivePromptReply(null)}
                            aria-label="Cancel prompt reply"
                            className="text-zinc-500 hover:text-zinc-900 p-1 rounded-full"
                          >
                            <X className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                        <div className="flex flex-col sm:flex-row gap-2">
                          <label
                            htmlFor={`inline-reply-${prompt.prompt_id}`}
                            className="visually-hidden"
                          >
                            Reply to {prompt.question}
                          </label>
                          <input
                            id={`inline-reply-${prompt.prompt_id}`}
                            type="text"
                            required
                            autoFocus
                            value={inlinePromptText}
                            onChange={(e) => setInlinePromptText(e.target.value)}
                            placeholder="Write an icebreaker note..."
                            className="flex-1 h-10 rounded-xl border border-zinc-200 bg-white px-3 text-xs focus:outline-none focus:ring-2 focus:ring-[#E85D4A]"
                          />
                          <button
                            type="submit"
                            className="inline-flex items-center justify-center gap-1.5 px-4 h-10 rounded-xl bg-[#E85D4A] hover:bg-[#D44B38] text-white text-xs font-bold shrink-0"
                          >
                            <Send className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Send Like</span>
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                );
              })}
            </div>
          </motion.article>
        ) : isLiveMode && profiles.length === 0 && !usingSampleDemo ? (
          <div className="bg-white rounded-2xl border border-zinc-200 p-8 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-[#FFF1EF] text-[#E85D4A] flex items-center justify-center mx-auto">
              <Sparkles className="w-6 h-6" aria-hidden="true" />
            </div>
            <h2 className="text-lg font-extrabold text-zinc-900">
              Be the first verified member in your city
            </h2>
            <p className="text-sm text-zinc-600 max-w-md mx-auto">
              Live database mode is active with zero ghost listings. Create your
              verified Kribbin profile or list a vacant room to appear in Discovery.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
              <Link
                href="/onboarding"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#E85D4A] hover:bg-[#D44B38] text-white text-xs font-bold shadow-xs"
              >
                <span>Create Profile / Post Room</span>
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </Link>
              {!supabaseAuthUserId && (
                <button
                  type="button"
                  onClick={() => setAuthDialogOpen(true)}
                  className="px-4 py-2.5 rounded-xl border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-bold text-zinc-800"
                >
                  Sign In / Sign Up
                </button>
              )}
              <button
                type="button"
                onClick={enableSampleDemo}
                className="px-4 py-2.5 rounded-xl border border-zinc-200 bg-zinc-50 hover:bg-zinc-100 text-xs font-semibold text-zinc-700"
              >
                Preview Sample Cards
              </button>
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-zinc-200 p-8 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-[#FFF1EF] text-[#E85D4A] flex items-center justify-center mx-auto">
              <Home className="w-6 h-6" aria-hidden="true" />
            </div>
            <h2 className="text-lg font-extrabold text-zinc-900">
              No flatmates left near {anchorCity}
            </h2>
            <p className="text-sm text-zinc-600 max-w-sm mx-auto">
              Only flatmates in {anchorCity} or within {filters.radiusKm} km are
              shown. Change your location, widen the radius, or reload skipped
              cards.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowLocationEditor(true)}
                className="px-4 py-2.5 rounded-xl border border-zinc-200 text-xs font-bold text-zinc-800 hover:bg-zinc-50"
              >
                Change Location
              </button>
              <button
                type="button"
                onClick={() =>
                  setFilters((prev) => ({
                    ...prev,
                    radiusKm: 25,
                  }))
                }
                className="px-4 py-2.5 rounded-xl border border-zinc-200 text-xs font-bold text-zinc-800 hover:bg-zinc-50"
              >
                Widen to 25 km
              </button>
              <button
                type="button"
                onClick={resetFeed}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#E85D4A] text-white text-xs font-bold hover:bg-[#D44B38]"
              >
                <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Reload Feed</span>
              </button>
            </div>
          </div>
        )}
      </AnimatePresence>

      {/* Upgrade 5: Sticky Floating Action Bar */}
      {currentCard && (
        <div
          aria-label="Quick Profile Actions"
          className="sticky bottom-[4.75rem] md:bottom-4 z-20 px-3 py-2.5 rounded-2xl bg-white/85 backdrop-blur-md border border-zinc-200/90 shadow-lg flex items-center justify-between gap-2"
        >
          <button
            type="button"
            onClick={() => {
              setActivePromptReply(null);
              passProfile(currentCard.profile.id);
            }}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-11 rounded-xl bg-white border border-zinc-200 hover:bg-zinc-100 text-sm font-bold text-zinc-700 transition-colors"
          >
            <X className="w-4 h-4" aria-hidden="true" />
            <span>Pass</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleShareWhatsApp(currentCard.profile)}
              aria-label="Share on WhatsApp"
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 min-h-11 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-xs font-bold text-white transition-colors"
            >
              <Share2 className="w-4 h-4" aria-hidden="true" />
              <span className="hidden sm:inline">WhatsApp Card</span>
            </button>

            <button
              type="button"
              onClick={() =>
                handleOpenLikeComposer(currentCard.profile, "listing")
              }
              className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 min-h-11 rounded-xl bg-[#E85D4A] hover:bg-[#D44B38] text-sm font-bold text-white shadow-sm transition-colors"
            >
              <Heart className="w-4 h-4 fill-current" aria-hidden="true" />
              <span>Like + Note</span>
            </button>
          </div>
        </div>
      )}

      {/* Modals */}
      {currentCard && (
        <CompatibilityModal
          open={showScoreModal}
          onClose={() => setShowScoreModal(false)}
          currentUser={currentUser}
          candidate={currentCard.profile}
          compatibility={currentCard.compatibility}
        />
      )}

      <FiltersDialog open={showFilters} onClose={() => setShowFilters(false)} />

      <Dialog
        open={Boolean(icebreakerDraft)}
        onClose={() => setIcebreakerDraft(null)}
        titleId="icebreaker-dialog-title"
        title={
          icebreakerDraft
            ? `Send a note to ${icebreakerDraft.profile.full_name.split(" ")[0]}`
            : "Send a note"
        }
        subtitle="Thoughtful icebreakers get 3x higher flatmate reply rates"
      >
        {icebreakerDraft && (
          <form onSubmit={handleConfirmLike} className="space-y-4">
            {icebreakerDraft.prompt && (
              <div className="rounded-xl bg-[#FAFAFA] border border-zinc-200 p-3">
                <p className="text-[11px] font-bold uppercase text-zinc-500">
                  {icebreakerDraft.prompt.question}
                </p>
                <p className="text-sm font-semibold text-zinc-900 mt-1">
                  “{icebreakerDraft.prompt.answer}”
                </p>
              </div>
            )}

            <div>
              <label
                htmlFor="icebreaker-comment"
                className="block text-xs font-semibold text-zinc-700 mb-1"
              >
                Your icebreaker message
              </label>
              <textarea
                id="icebreaker-comment"
                rows={3}
                required
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                className="w-full rounded-xl border border-zinc-200 p-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#E85D4A]"
                placeholder="Say hi, share your move-in timeline or workplace..."
              />
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setIcebreakerDraft(null)}
                className="px-4 py-2.5 rounded-xl text-xs font-bold text-zinc-600 hover:bg-zinc-100"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#E85D4A] hover:bg-[#D44B38] text-xs font-bold text-white"
              >
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Send Like &amp; Unlock Match</span>
              </button>
            </div>
          </form>
        )}
      </Dialog>
    </div>
  );
}
