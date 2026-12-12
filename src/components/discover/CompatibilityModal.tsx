"use client";

import React from "react";
import { AlertTriangle, CheckCircle2, Sparkles } from "lucide-react";
import { Dialog } from "@/components/ui/Dialog";
import {
  COOKING_LABELS,
  DIET_LABELS,
  DRINKING_LABELS,
  GUESTS_LABELS,
  SLEEP_LABELS,
  SMOKING_LABELS,
  WORK_MODE_LABELS,
} from "@/lib/constants";
import { formatCompactInr } from "@/lib/utils";
import type {
  CompatibilityDimensionScore,
  CompatibilityResult,
  KribbinUserProfile,
} from "@/types/kribbin";

interface CompatibilityModalProps {
  open: boolean;
  onClose: () => void;
  currentUser: KribbinUserProfile;
  candidate: KribbinUserProfile;
  compatibility: CompatibilityResult;
}

function getComparisonPair(
  key: CompatibilityDimensionScore["key"],
  you: KribbinUserProfile,
  candidate: KribbinUserProfile
): { youLabel: string; candidateLabel: string } {
  switch (key) {
    case "budget": {
      const youStr = `${formatCompactInr(you.lifestyle.budget_min_inr)}–${formatCompactInr(you.lifestyle.budget_max_inr)}`;
      const candStr = candidate.listing
        ? `${formatCompactInr(candidate.listing.monthly_rent_inr)}/mo`
        : `${formatCompactInr(candidate.lifestyle.budget_min_inr)}–${formatCompactInr(candidate.lifestyle.budget_max_inr)}`;
      return { youLabel: youStr, candidateLabel: candStr };
    }
    case "routine":
      return {
        youLabel: `${WORK_MODE_LABELS[you.lifestyle.work_mode]} · ${SLEEP_LABELS[you.lifestyle.sleep_schedule]}`,
        candidateLabel: `${WORK_MODE_LABELS[candidate.lifestyle.work_mode]} · ${SLEEP_LABELS[candidate.lifestyle.sleep_schedule]}`,
      };
    case "food":
      return {
        youLabel: `${DIET_LABELS[you.lifestyle.diet]} · ${COOKING_LABELS[you.lifestyle.cooking_setup]}`,
        candidateLabel: `${DIET_LABELS[candidate.lifestyle.diet]} · ${COOKING_LABELS[candidate.lifestyle.cooking_setup]}`,
      };
    case "smoking_drinking":
      return {
        youLabel: `${SMOKING_LABELS[you.lifestyle.smoking]} · ${DRINKING_LABELS[you.lifestyle.drinking]}`,
        candidateLabel: `${SMOKING_LABELS[candidate.lifestyle.smoking]} · ${DRINKING_LABELS[candidate.lifestyle.drinking]}`,
      };
    case "cleanliness":
      return {
        youLabel: `${you.lifestyle.cleanliness_level}/5 Clean · ${GUESTS_LABELS[you.lifestyle.overnight_guests]}`,
        candidateLabel: `${candidate.lifestyle.cleanliness_level}/5 Clean · ${GUESTS_LABELS[candidate.lifestyle.overnight_guests]}`,
      };
  }
}

export function CompatibilityModal({
  open,
  onClose,
  currentUser,
  candidate,
  compatibility,
}: CompatibilityModalProps) {
  const firstName = candidate.full_name.split(" ")[0];

  return (
    <Dialog
      open={open}
      onClose={onClose}
      titleId="compatibility-modal-title"
      title={`You vs. ${firstName} · ${compatibility.overallScore}% Match`}
      subtitle="Weighted across 5 Indian flatmate compatibility dimensions"
    >
      <div className="space-y-4">
        <div className="rounded-2xl bg-gradient-to-br from-[#FFF1EF] to-emerald-50/70 border border-zinc-200 p-4 flex items-center justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
              You vs. {candidate.full_name}
            </p>
            <p className="text-sm font-semibold text-zinc-900 mt-1">
              {compatibility.summaryLine}
            </p>
          </div>
          <div className="w-16 h-16 rounded-2xl bg-white border border-zinc-200 shadow-xs flex flex-col items-center justify-center shrink-0">
            <span className="text-xl font-extrabold text-[#E85D4A]">
              {compatibility.overallScore}%
            </span>
            <span className="text-[10px] font-semibold text-zinc-500">Match</span>
          </div>
        </div>

        <div className="space-y-3">
          {compatibility.breakdown.map((dim) => {
            const pair = getComparisonPair(dim.key, currentUser, candidate);
            return (
              <div
                key={dim.key}
                className="rounded-2xl border border-zinc-200/80 p-3.5 bg-white space-y-2.5"
              >
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-zinc-900">
                    {dim.label}{" "}
                    <span className="text-zinc-400 font-normal">
                      ({Math.round(dim.weight * 100)}%)
                    </span>
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] ${
                      dim.status === "aligned"
                        ? "bg-emerald-50 text-emerald-700"
                        : dim.status === "moderate"
                          ? "bg-amber-50 text-amber-700"
                          : "bg-red-50 text-red-700"
                    }`}
                  >
                    {dim.status === "aligned" ? (
                      <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                    ) : dim.status === "clash" ? (
                      <AlertTriangle className="w-3 h-3" aria-hidden="true" />
                    ) : (
                      <Sparkles className="w-3 h-3" aria-hidden="true" />
                    )}
                    <span>{dim.score}%</span>
                  </span>
                </div>

                {/* Progress Bar */}
                <div className="h-2 rounded-full bg-zinc-100 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      dim.status === "aligned"
                        ? "bg-emerald-500"
                        : dim.status === "moderate"
                          ? "bg-amber-500"
                          : "bg-red-500"
                    }`}
                    style={{ width: `${dim.score}%` }}
                  />
                </div>

                {/* Side-by-side You vs Candidate comparison */}
                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div className="rounded-xl bg-[#FAFAFA] border border-zinc-200/70 px-2.5 py-1.5">
                    <span className="block text-[10px] font-semibold uppercase text-zinc-400">
                      You
                    </span>
                    <span className="font-semibold text-zinc-800">
                      {pair.youLabel}
                    </span>
                  </div>
                  <div className="rounded-xl bg-[#FAFAFA] border border-zinc-200/70 px-2.5 py-1.5">
                    <span className="block text-[10px] font-semibold uppercase text-zinc-400">
                      {firstName}
                    </span>
                    <span className="font-semibold text-zinc-800">
                      {pair.candidateLabel}
                    </span>
                  </div>
                </div>

                <p className="text-[11px] text-zinc-500">{dim.reason}</p>
              </div>
            );
          })}
        </div>
      </div>
    </Dialog>
  );
}
