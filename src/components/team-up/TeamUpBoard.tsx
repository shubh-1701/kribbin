"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  BadgeCheck,
  Calendar,
  Plus,
  Send,
  Sparkles,
  UserPlus,
  Users,
} from "lucide-react";
import { useKribbin } from "@/components/KribbinProvider";
import { calculateCompatibilityScore } from "@/lib/compatibility";
import { MOVE_IN_LABELS } from "@/lib/constants";
import { TrustBadges } from "@/components/ui/TrustBadges";
import { CommuteRadiusMap } from "@/components/team-up/CommuteRadiusMap";
import { SquadDetailDrawer } from "@/components/team-up/SquadDetailDrawer";
import { SquadWorkspace } from "@/components/team-up/SquadWorkspace";
import { Dialog } from "@/components/ui/Dialog";
import { INDIAN_CITY_HUBS } from "@/lib/geo";
import type { MoveInTimeline } from "@/types/kribbin";

export function TeamUpBoard() {
  const searchParams = useSearchParams();
  const initialSquadId = searchParams.get("squad");

  const {
    currentUser,
    profiles,
    squads,
    createSquad,
    joinSquad,
    likeProfile,
    showToast,
  } = useKribbin();

  const [detailSquadId, setDetailSquadId] = useState<string | null>(
    initialSquadId
  );
  const [activeWorkspaceId, setActiveWorkspaceId] = useState<string | null>(
    null
  );

  useEffect(() => {
    if (initialSquadId) {
      setDetailSquadId(initialSquadId);
    }
  }, [initialSquadId]);

  const [showBuilder, setShowBuilder] = useState(false);
  const [squadName, setSquadName] = useState("HSR / Indiranagar Product Trio");
  const [city, setCity] = useState(currentUser.city);
  const [locality, setLocality] = useState(currentUser.locality);
  const [targetBhk, setTargetBhk] = useState<"2BHK" | "3BHK">("3BHK");
  const [maxMembers, setMaxMembers] = useState<2 | 3>(3);
  const [radiusKm, setRadiusKm] = useState(6);
  const [moveIn, setMoveIn] = useState<MoveInTimeline>("within_15_days");

  const detailSquad = useMemo(
    () => squads.find((s) => s.id === detailSquadId) ?? null,
    [squads, detailSquadId]
  );

  const activeWorkspaceSquad = useMemo(() => {
    if (activeWorkspaceId) {
      return squads.find((s) => s.id === activeWorkspaceId) ?? null;
    }
    return (
      squads.find((s) =>
        s.members.some((m) => m.user.id === currentUser.id)
      ) ?? null
    );
  }, [squads, activeWorkspaceId, currentUser.id]);

  const seekerMatches = useMemo(() => {
    return profiles
      .filter((p) => p.intent_mode === "seeker")
      .map((profile) => ({
        profile,
        compatibility: calculateCompatibilityScore({
          userLifestyle: currentUser.lifestyle,
          candidateLifestyle: profile.lifestyle,
        }),
      }))
      .sort((a, b) => b.compatibility.overallScore - a.compatibility.overallScore);
  }, [profiles, currentUser.lifestyle]);

  const hostListings = useMemo(
    () => profiles.filter((p) => p.intent_mode === "host" && p.listing),
    [profiles]
  );

  const handleCreateSquad = (e: React.FormEvent) => {
    e.preventDefault();
    const pooled = currentUser.lifestyle.budget_max_inr * maxMembers;
    const roleLabel =
      currentUser.verification.verification_role === "student"
        ? "Verified Students"
        : "Verified Pros";
    createSquad({
      squad_name: squadName.trim() || `${locality} Squad`,
      tagline: `${maxMembers} ${roleLabel} pooling ₹${pooled.toLocaleString("en-IN")}/mo for a ${targetBhk} in ${locality}`,
      city,
      target_localities: [locality],
      target_bhk: targetBhk,
      combined_budget_inr: pooled,
      max_members: maxMembers,
      move_in_timeline: moveIn,
      target_move_in_date: "1 Jan 2027",
      status: "forming",
    });
    setShowBuilder(false);
  };

  const handleJoinWithNote = (squadId: string, introNote: string) => {
    joinSquad(squadId, currentUser.lifestyle.budget_max_inr, introNote);
    setDetailSquadId(null);
    setActiveWorkspaceId(squadId);
  };

  const activeHub =
    INDIAN_CITY_HUBS.find((h) => h.city === city) ?? INDIAN_CITY_HUBS[0];

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-zinc-900">
            Team Up Mode · Co-Hunting Squads
          </h1>
          <p className="text-xs text-zinc-500 mt-0.5">
            Match with 1–2 compatible seekers first, pool budgets, and shortlist owner flats together.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowBuilder(true)}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-11 rounded-xl bg-[#E85D4A] hover:bg-[#D44B38] text-white text-xs font-bold shadow-xs"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Form Flat-Hunt Squad</span>
        </button>
      </div>

      {/* Dedicated Squad Workspace (Once Joined) */}
      {activeWorkspaceSquad && (
        <SquadWorkspace
          squad={activeWorkspaceSquad}
          onCloseWorkspace={
            activeWorkspaceId ? () => setActiveWorkspaceId(null) : undefined
          }
        />
      )}

      {/* Commute Radar Map */}
      <div className="space-y-2">
        <CommuteRadiusMap
          city={city}
          selectedLocality={locality}
          radiusKm={radiusKm}
          onSelectLocality={(loc) => setLocality(loc)}
        />
        <div className="flex items-center justify-between gap-3 bg-white rounded-xl border border-zinc-200 px-3.5 py-2">
          <div className="flex items-center gap-2">
            <label
              htmlFor="sq-city-filter"
              className="text-xs font-semibold text-zinc-700"
            >
              Hub:
            </label>
            <select
              id="sq-city-filter"
              value={city}
              onChange={(e) => {
                const hub =
                  INDIAN_CITY_HUBS.find((h) => h.city === e.target.value) ??
                  INDIAN_CITY_HUBS[0];
                setCity(hub.city);
                setLocality(hub.localities[0].name);
              }}
              className="text-xs font-bold text-zinc-900 bg-transparent"
            >
              {INDIAN_CITY_HUBS.map((h) => (
                <option key={h.city} value={h.city}>
                  {h.city}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-2">
            <label
              htmlFor="sq-radius"
              className="text-xs font-semibold text-zinc-600"
            >
              Radius: {radiusKm} km
            </label>
            <input
              id="sq-radius"
              type="range"
              min={2}
              max={15}
              value={radiusKm}
              onChange={(e) => setRadiusKm(Number(e.target.value))}
              className="w-28 accent-[#E85D4A]"
            />
          </div>
        </div>
      </div>

      {/* Active Flat-Hunt Squad Cards */}
      <section className="space-y-3">
        <h2 className="text-sm font-extrabold text-zinc-900 uppercase tracking-wider">
          Active Flat-Hunt Squads
        </h2>
        <div className="grid grid-cols-1 gap-3">
          {squads.map((squad) => {
            const isMember = squad.members.some(
              (m) => m.user.id === currentUser.id
            );
            const spotsLeft = Math.max(
              0,
              squad.max_members - squad.members.length
            );

            return (
              <article
                key={squad.id}
                className="bg-white rounded-2xl border border-zinc-200 p-4 sm:p-5 shadow-2xs space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold">
                        <BadgeCheck className="w-3.5 h-3.5" aria-hidden="true" />
                        {squad.members.length} / {squad.max_members} Verified members
                      </span>
                      <span className="text-xs font-semibold text-zinc-500">
                        {squad.city} · {squad.target_bhk}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-zinc-500">
                        <Calendar className="w-3 h-3 text-[#E85D4A]" aria-hidden="true" />
                        {squad.target_move_in_date ??
                          MOVE_IN_LABELS[squad.move_in_timeline]}
                      </span>
                    </div>
                    <h3 className="text-base font-extrabold text-zinc-900 mt-1.5">
                      {squad.tagline}
                    </h3>
                    <p className="text-xs text-zinc-500 mt-0.5">
                      Target localities: {squad.target_localities.join(", ")}
                    </p>
                  </div>

                  <div className="rounded-xl bg-[#FFF1EF] border border-[#F9C6BE] px-3.5 py-2 text-left sm:text-right shrink-0">
                    <span className="block text-[10px] font-bold uppercase text-[#C84331]">
                      Pooled Budget
                    </span>
                    <span className="text-lg font-extrabold text-zinc-900">
                      ₹{squad.combined_budget_inr.toLocaleString("en-IN")}/mo
                    </span>
                  </div>
                </div>

                {/* Members Mini-Profiles with Individual Compatibility % */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {squad.members.map(({ user, role, budget_contribution_inr }) => {
                    const isSelf = user.id === currentUser.id;
                    const compat = isSelf
                      ? null
                      : calculateCompatibilityScore({
                          userLifestyle: currentUser.lifestyle,
                          candidateLifestyle: user.lifestyle,
                        });

                    return (
                      <div
                        key={user.id}
                        className="rounded-xl border border-zinc-200/80 p-3 flex items-center justify-between gap-2.5 bg-[#FAFAFA]"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <img
                            src={user.avatar_url}
                            alt={user.full_name}
                            className="w-10 h-10 rounded-xl object-cover shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-zinc-900 truncate">
                              {user.full_name} ·{" "}
                              {role === "leader" ? "Lead" : "Member"}
                            </p>
                            <p className="text-[11px] text-emerald-700 font-semibold truncate">
                              {user.verification.linkedin_company_or_college} · ₹
                              {budget_contribution_inr.toLocaleString("en-IN")}
                              /mo
                            </p>
                            <p className="text-[10px] text-zinc-500 truncate">
                              Move-in:{" "}
                              {MOVE_IN_LABELS[user.lifestyle.move_in_timeline]}
                            </p>
                          </div>
                        </div>

                        {compat ? (
                          <span className="shrink-0 px-2 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-[11px] font-extrabold text-emerald-700">
                            {compat.overallScore}%
                          </span>
                        ) : (
                          <span className="shrink-0 px-2 py-1 rounded-lg bg-[#FFF1EF] text-[10px] font-bold text-[#E85D4A]">
                            You
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-zinc-100">
                  <span className="text-xs text-zinc-500 font-medium">
                    {spotsLeft > 0
                      ? `${spotsLeft} spot${spotsLeft > 1 ? "s" : ""} remaining (${squad.members.length}/${squad.max_members})`
                      : "Squad full & ready to pitch landlords"}
                  </span>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setDetailSquadId(squad.id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-bold text-zinc-800"
                    >
                      <span>Squad Details</span>
                    </button>

                    {isMember ? (
                      <button
                        type="button"
                        onClick={() => setActiveWorkspaceId(squad.id)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                      >
                        <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Open Workspace</span>
                      </button>
                    ) : (
                      spotsLeft > 0 && (
                        <button
                          type="button"
                          onClick={() => setDetailSquadId(squad.id)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-bold"
                        >
                          <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Request to Join Squad</span>
                        </button>
                      )
                    )}

                    {hostListings[0] && (
                      <button
                        type="button"
                        onClick={() => {
                          likeProfile({
                            targetUser: hostListings[0],
                            targetType: "listing",
                            icebreakerComment: `Squad Pitch (${squad.tagline}): Can our verified squad schedule a tour for your ${hostListings[0].locality} flat?`,
                          });
                        }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#E85D4A] hover:bg-[#D44B38] text-white text-xs font-bold"
                      >
                        <Send className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Pitch Host</span>
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Compatible Co-Hunters to Invite */}
      <section className="space-y-3">
        <h2 className="text-sm font-extrabold text-zinc-900 uppercase tracking-wider">
          Compatible Mode B Co-Hunters
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {seekerMatches.map(({ profile, compatibility }) => (
            <div
              key={profile.id}
              className="bg-white rounded-2xl border border-zinc-200 p-4 space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <img
                    src={profile.avatar_url}
                    alt={profile.full_name}
                    className="w-11 h-11 rounded-xl object-cover"
                  />
                  <div>
                    <p className="text-sm font-bold text-zinc-900">
                      {profile.full_name}, {profile.age}
                    </p>
                    <p className="text-xs text-zinc-500">
                      {profile.locality} · ₹
                      {profile.lifestyle.budget_max_inr.toLocaleString("en-IN")}
                      /mo cap
                    </p>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-extrabold border border-emerald-200">
                  {compatibility.overallScore}%
                </span>
              </div>

              <TrustBadges verification={profile.verification} compact />

              <button
                type="button"
                onClick={() =>
                  showToast(
                    `Invited ${profile.full_name.split(" ")[0]} to team up for a 2BHK!`
                  )
                }
                className="w-full py-2 rounded-xl border border-zinc-200 hover:bg-zinc-50 text-xs font-bold text-zinc-800 inline-flex items-center justify-center gap-1.5"
              >
                <Users
                  className="w-3.5 h-3.5 text-[#E85D4A]"
                  aria-hidden="true"
                />
                <span>Invite to Squad</span>
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Squad Detail & Request-to-Join Drawer */}
      <SquadDetailDrawer
        squad={detailSquad}
        open={Boolean(detailSquad)}
        onClose={() => setDetailSquadId(null)}
        currentUser={currentUser}
        onJoinWithNote={handleJoinWithNote}
        onOpenWorkspace={(id) => setActiveWorkspaceId(id)}
      />

      {/* Squad Builder Modal */}
      <Dialog
        open={showBuilder}
        onClose={() => setShowBuilder(false)}
        titleId="squad-builder-title"
        title="Build a Flat-Hunt Squad"
        subtitle="Pool your verified profiles to unlock 2BHK/3BHK owner flats"
      >
        <form onSubmit={handleCreateSquad} className="space-y-4">
          <div>
            <label
              htmlFor="sq-name"
              className="block text-xs font-semibold text-zinc-700 mb-1"
            >
              Squad Name
            </label>
            <input
              id="sq-name"
              type="text"
              required
              value={squadName}
              onChange={(e) => setSquadName(e.target.value)}
              className="w-full h-11 rounded-xl border border-zinc-200 px-3 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="sq-city"
                className="block text-xs font-semibold text-zinc-700 mb-1"
              >
                City
              </label>
              <select
                id="sq-city"
                value={city}
                onChange={(e) => {
                  const hub =
                    INDIAN_CITY_HUBS.find((h) => h.city === e.target.value) ??
                    INDIAN_CITY_HUBS[0];
                  setCity(hub.city);
                  setLocality(hub.localities[0].name);
                }}
                className="w-full h-11 rounded-xl border border-zinc-200 px-3 text-sm bg-white"
              >
                {INDIAN_CITY_HUBS.map((h) => (
                  <option key={h.city} value={h.city}>
                    {h.city}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="sq-locality"
                className="block text-xs font-semibold text-zinc-700 mb-1"
              >
                Locality
              </label>
              <select
                id="sq-locality"
                value={locality}
                onChange={(e) => setLocality(e.target.value)}
                className="w-full h-11 rounded-xl border border-zinc-200 px-3 text-sm bg-white"
              >
                {activeHub.localities.map((l) => (
                  <option key={l.name} value={l.name}>
                    {l.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="sq-bhk"
                className="block text-xs font-semibold text-zinc-700 mb-1"
              >
                Flat Size
              </label>
              <select
                id="sq-bhk"
                value={targetBhk}
                onChange={(e) =>
                  setTargetBhk(e.target.value as "2BHK" | "3BHK")
                }
                className="w-full h-11 rounded-xl border border-zinc-200 px-3 text-sm bg-white"
              >
                <option value="2BHK">2BHK</option>
                <option value="3BHK">3BHK</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="sq-size"
                className="block text-xs font-semibold text-zinc-700 mb-1"
              >
                Squad Size
              </label>
              <select
                id="sq-size"
                value={maxMembers}
                onChange={(e) =>
                  setMaxMembers(Number(e.target.value) as 2 | 3)
                }
                className="w-full h-11 rounded-xl border border-zinc-200 px-3 text-sm bg-white"
              >
                <option value={2}>2 Flatmates</option>
                <option value={3}>3 Flatmates</option>
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="sq-movein"
              className="block text-xs font-semibold text-zinc-700 mb-1"
            >
              Move-in Timeline
            </label>
            <select
              id="sq-movein"
              value={moveIn}
              onChange={(e) => setMoveIn(e.target.value as MoveInTimeline)}
              className="w-full h-11 rounded-xl border border-zinc-200 px-3 text-sm bg-white"
            >
              <option value="immediate">Immediate</option>
              <option value="within_15_days">Within 15 days</option>
              <option value="within_30_days">Within 30 days</option>
              <option value="flexible">Flexible</option>
            </select>
          </div>

          <button
            type="submit"
            className="w-full h-11 rounded-xl bg-[#E85D4A] hover:bg-[#D44B38] text-white text-sm font-bold inline-flex items-center justify-center gap-1.5"
          >
            <Sparkles className="w-4 h-4" aria-hidden="true" />
            <span>Publish Squad Card</span>
          </button>
        </form>
      </Dialog>
    </div>
  );
}
