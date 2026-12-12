"use client";

import React, { useState } from "react";
import {
  BadgeCheck,
  Calendar,
  MapPin,
  Sparkles,
  UserCheck,
  Users,
} from "lucide-react";
import { Dialog } from "@/components/ui/Dialog";
import { calculateCompatibilityScore } from "@/lib/compatibility";
import { MOVE_IN_LABELS } from "@/lib/constants";
import type { KribbinUserProfile, TeamUpSquad } from "@/types/kribbin";

interface SquadDetailDrawerProps {
  squad: TeamUpSquad | null;
  open: boolean;
  onClose: () => void;
  currentUser: KribbinUserProfile;
  onJoinWithNote: (squadId: string, introNote: string) => void;
  onOpenWorkspace: (squadId: string) => void;
}

export function SquadDetailDrawer({
  squad,
  open,
  onClose,
  currentUser,
  onJoinWithNote,
  onOpenWorkspace,
}: SquadDetailDrawerProps) {
  const [introNote, setIntroNote] = useState(
    `Hey team! I'm ${currentUser.full_name.split(" ")[0]} (${currentUser.verification.linkedin_job_title ?? "Verified Pro"} at ${currentUser.verification.linkedin_company_or_college ?? "Kribbin"}), non-smoker & clean. Looking around ${currentUser.locality} — would love to pool budgets for a ${squad?.target_bhk ?? "3BHK"}!`
  );

  if (!squad) {
    return null;
  }

  const isMember = squad.members.some((m) => m.user.id === currentUser.id);
  const spotsLeft = Math.max(0, squad.max_members - squad.members.length);

  const handleSubmitJoin = (e: React.FormEvent) => {
    e.preventDefault();
    onJoinWithNote(squad.id, introNote);
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      titleId="squad-detail-title"
      title={squad.squad_name}
      subtitle={`${squad.members.length} / ${squad.max_members} Verified members · ${
        spotsLeft > 0
          ? `${spotsLeft} spot${spotsLeft > 1 ? "s" : ""} remaining`
          : "Squad full"
      }`}
    >
      <div className="space-y-4">
        {/* Squad Summary Card */}
        <div className="rounded-2xl bg-gradient-to-br from-[#FFF1EF] to-emerald-50/70 border border-zinc-200 p-4 space-y-2">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white text-emerald-700 border border-emerald-200 text-[11px] font-bold">
              <Users className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                {squad.members.length} / {squad.max_members} Verified members
              </span>
            </span>
            <span className="text-xs font-extrabold text-[#E85D4A]">
              ₹{squad.combined_budget_inr.toLocaleString("en-IN")}/mo pooled
            </span>
          </div>
          <p className="text-sm font-bold text-zinc-900">{squad.tagline}</p>
          <div className="flex flex-wrap items-center gap-3 text-[11px] text-zinc-600">
            <span className="inline-flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-[#E85D4A]" aria-hidden="true" />
              {squad.target_localities.join(", ")} ({squad.city})
            </span>
            <span className="inline-flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
              Move-in:{" "}
              {squad.target_move_in_date ??
                MOVE_IN_LABELS[squad.move_in_timeline]}
            </span>
          </div>
        </div>

        {/* Member Mini-Profiles with Individual Compatibility % */}
        <div className="space-y-2.5">
          <h2 className="text-xs font-extrabold uppercase tracking-wider text-zinc-500">
            Current Squad Members
          </h2>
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
                className="rounded-2xl border border-zinc-200 bg-white p-3.5 flex items-start justify-between gap-3"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <img
                    src={user.avatar_url}
                    alt={user.full_name}
                    className="w-11 h-11 rounded-xl object-cover shrink-0 border border-zinc-200"
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <p className="text-sm font-bold text-zinc-900">
                        {user.full_name}, {user.age}
                      </p>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-zinc-100 text-zinc-600">
                        {role === "leader" ? "Squad Lead" : "Member"}
                      </span>
                    </div>

                    {user.verification.linkedin_verified && (
                      <p className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 mt-0.5">
                        <BadgeCheck
                          className="w-3.5 h-3.5 shrink-0"
                          aria-hidden="true"
                        />
                        <span>
                          {user.verification.linkedin_company_or_college} ·{" "}
                          {user.verification.linkedin_job_title}
                        </span>
                      </p>
                    )}

                    <p className="text-[11px] text-zinc-500 mt-1">
                      Budget share: ₹
                      {budget_contribution_inr.toLocaleString("en-IN")}/mo ·
                      Move-in: {MOVE_IN_LABELS[user.lifestyle.move_in_timeline]}
                    </p>
                  </div>
                </div>

                {compat ? (
                  <div className="shrink-0 rounded-xl bg-emerald-50 border border-emerald-200 px-2.5 py-1.5 text-center">
                    <span className="block text-sm font-extrabold text-emerald-700 leading-none">
                      {compat.overallScore}%
                    </span>
                    <span className="block text-[10px] font-semibold text-emerald-700/80 mt-0.5">
                      Match
                    </span>
                  </div>
                ) : (
                  <span className="shrink-0 text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#FFF1EF] text-[#E85D4A]">
                    You
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {/* Join CTA or Open Workspace */}
        {isMember ? (
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenWorkspace(squad.id);
            }}
            className="w-full h-11 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5"
          >
            <UserCheck className="w-4 h-4" aria-hidden="true" />
            <span>Open Squad Workspace (Chat &amp; Shortlist)</span>
          </button>
        ) : spotsLeft > 0 ? (
          <form
            onSubmit={handleSubmitJoin}
            className="rounded-2xl border border-[#F9C6BE] bg-[#FFF1EF]/50 p-4 space-y-3"
          >
            <div>
              <label
                htmlFor="squad-join-note"
                className="block text-xs font-bold text-zinc-900 mb-1"
              >
                Short Intro Note to Squad
              </label>
              <textarea
                id="squad-join-note"
                rows={3}
                required
                value={introNote}
                onChange={(e) => setIntroNote(e.target.value)}
                placeholder="Introduce your workplace/college, target move-in date, and budget contribution..."
                className="w-full rounded-xl border border-zinc-200 bg-white p-3 text-xs focus:outline-none focus:ring-2 focus:ring-[#E85D4A]"
              />
            </div>

            <button
              type="submit"
              className="w-full h-11 rounded-xl bg-[#E85D4A] hover:bg-[#D44B38] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 shadow-xs"
            >
              <Sparkles className="w-4 h-4" aria-hidden="true" />
              <span>
                Request to Join Squad (+₹
                {currentUser.lifestyle.budget_max_inr.toLocaleString("en-IN")}
                /mo)
              </span>
            </button>
          </form>
        ) : (
          <p className="text-center text-xs font-semibold text-zinc-500 py-2">
            This squad is already at full capacity ({squad.max_members}/
            {squad.max_members} members).
          </p>
        )}
      </div>
    </Dialog>
  );
}
