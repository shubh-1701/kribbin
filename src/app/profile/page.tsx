"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ExternalLink,
  MapPin,
  Share2,
  Sliders,
  Sparkles,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useKribbin } from "@/components/KribbinProvider";
import { LocationPicker } from "@/components/location/LocationPicker";
import { TrustBadges } from "@/components/ui/TrustBadges";
import { ListingPulseBanner } from "@/components/ListingPulseBanner";
import {
  COOKING_LABELS,
  DIET_LABELS,
  DRINKING_LABELS,
  SLEEP_LABELS,
  SMOKING_LABELS,
  WORK_MODE_LABELS,
} from "@/lib/constants";

export default function ProfilePage() {
  const { currentUser, profiles, updateLocationAndSync, showToast } = useKribbin();
  const [editingLocation, setEditingLocation] = useState(false);
  const sampleHostListing =
    currentUser.listing ?? profiles.find((p) => p.listing)?.listing;

  const cardPath = `/card/${currentUser.username}`;

  const handleCopyShare = () => {
    const url = `${window.location.origin}${cardPath}`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(url).catch(() => {});
    }
    showToast(`Copied WhatsApp card link: ${cardPath}`);
  };

  return (
    <AppShell>
      <div className="max-w-2xl mx-auto space-y-5">
        {/* Profile Header Card */}
        <section className="bg-white rounded-2xl border border-zinc-200 p-5 space-y-4 shadow-2xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <img
                src={currentUser.avatar_url}
                alt={currentUser.full_name}
                className="w-16 h-16 rounded-2xl object-cover border border-zinc-200"
              />
              <div>
                <h1 className="text-xl font-extrabold text-zinc-900">
                  {currentUser.full_name}, {currentUser.age}
                </h1>
                <p className="text-xs text-zinc-500 flex items-center gap-1.5 flex-wrap mt-0.5">
                  <MapPin className="w-3.5 h-3.5 text-[#E85D4A]" aria-hidden="true" />
                  <span>
                    {currentUser.locality}, {currentUser.city} · From{" "}
                    {currentUser.hometown}
                  </span>
                  <button
                    type="button"
                    onClick={() => setEditingLocation((v) => !v)}
                    className="text-[11px] font-bold text-[#E85D4A] hover:underline"
                  >
                    {editingLocation ? "Close" : "Change location"}
                  </button>
                </p>
              </div>
            </div>

            <Link
              href="/onboarding"
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-10 rounded-xl border border-zinc-200 hover:bg-zinc-50 text-xs font-bold text-zinc-800"
            >
              <Sliders className="w-3.5 h-3.5 text-[#E85D4A]" aria-hidden="true" />
              <span>Edit Quiz & Verifications</span>
            </Link>
          </div>

          <TrustBadges
            verification={currentUser.verification}
            zeroBrokerage={currentUser.lifestyle.zero_brokerage_only}
          />

          {editingLocation && (
            <div className="rounded-2xl border border-zinc-200 bg-zinc-50/60 p-4">
              <LocationPicker
                city={currentUser.city}
                locality={currentUser.locality}
                lat={currentUser.lat}
                lng={currentUser.lng}
                radiusKm={currentUser.commute_radius_km}
                showRadius
                onChange={(loc) => {
                  updateLocationAndSync(loc);
                }}
                onNotice={showToast}
              />
            </div>
          )}

          <p className="text-sm text-zinc-700">{currentUser.bio}</p>

          {/* Shareable WhatsApp Card CTA */}
          <div className="rounded-2xl bg-gradient-to-r from-[#FFF1EF] to-emerald-50/70 border border-zinc-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-xs font-extrabold text-zinc-900 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-[#E85D4A]" aria-hidden="true" />
                <span>Shareable WhatsApp Flatmate Card</span>
              </p>
              <p className="text-[11px] text-zinc-600 mt-0.5">
                Dynamic @vercel/og preview at{" "}
                <code className="font-mono text-zinc-900">
                  kribbin.app{cardPath}
                </code>
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Link
                href={cardPath}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-white border border-zinc-200 text-xs font-bold text-zinc-800 hover:bg-zinc-50"
              >
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Preview Card</span>
              </Link>
              <button
                type="button"
                onClick={handleCopyShare}
                className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
              >
                <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Share WhatsApp</span>
              </button>
            </div>
          </div>
        </section>

        {/* 7-Day Listing Pulse Manager */}
        {sampleHostListing && (
          <ListingPulseBanner listing={sampleHostListing} />
        )}

        {/* Lifestyle Summary */}
        <section className="bg-white rounded-2xl border border-zinc-200 p-5 space-y-3 shadow-2xs">
          <h2 className="text-sm font-extrabold text-zinc-900">
            Your Lifestyle Preferences
          </h2>
          <div className="flex flex-wrap gap-2">
            {[
              `Budget ₹${currentUser.lifestyle.budget_min_inr.toLocaleString("en-IN")}–₹${currentUser.lifestyle.budget_max_inr.toLocaleString("en-IN")}`,
              DIET_LABELS[currentUser.lifestyle.diet],
              COOKING_LABELS[currentUser.lifestyle.cooking_setup],
              SLEEP_LABELS[currentUser.lifestyle.sleep_schedule],
              WORK_MODE_LABELS[currentUser.lifestyle.work_mode],
              SMOKING_LABELS[currentUser.lifestyle.smoking],
              DRINKING_LABELS[currentUser.lifestyle.drinking],
              `Cleanliness ${currentUser.lifestyle.cleanliness_level}/5`,
            ].map((pill) => (
              <span
                key={pill}
                className="px-3 py-1 rounded-full bg-zinc-100 text-zinc-800 text-xs font-semibold"
              >
                {pill}
              </span>
            ))}
          </div>
        </section>
      </div>
    </AppShell>
  );
}
