"use client";

import React, { useState } from "react";
import { CheckCircle2, Clock, RefreshCw, Sparkles } from "lucide-react";
import { evaluateListingPulse } from "@/lib/expiry";
import { useKribbin } from "@/components/KribbinProvider";
import type { FlatListing } from "@/types/kribbin";

export function ListingPulseBanner({ listing }: { listing: FlatListing }) {
  const { renewListing } = useKribbin();
  const [renewing, setRenewing] = useState(false);
  const pulse = evaluateListingPulse(listing);

  const handleRenew = async () => {
    setRenewing(true);
    await renewListing(listing.id);
    setRenewing(false);
  };

  return (
    <section
      aria-label="7-Day Listing Pulse"
      className={`rounded-xl border px-3 py-2 transition-colors ${
        pulse.isExpired
          ? "bg-red-50 border-red-200"
          : pulse.isExpiringSoon
            ? "bg-amber-50 border-amber-200"
            : "bg-emerald-50/70 border-emerald-200"
      }`}
    >
      <div className="flex items-center justify-between gap-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${
              pulse.isExpired
                ? "bg-red-100 text-red-700"
                : pulse.isExpiringSoon
                  ? "bg-amber-100 text-amber-700"
                  : "bg-emerald-100 text-emerald-700"
            }`}
          >
            {pulse.isExpired || pulse.isExpiringSoon ? (
              <Clock className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
            )}
          </span>

          <p className="text-xs text-zinc-700 truncate">
            <strong className="font-bold text-zinc-900">7-Day Pulse:</strong>{" "}
            {pulse.isExpired
              ? `"${listing.title}" expired`
              : pulse.isExpiringSoon
                ? `Expires in ${pulse.hoursRemaining}h · "${listing.title}"`
                : `Active (${pulse.daysRemaining}d left) · Zero-ghost verified`}
          </p>
        </div>

        <button
          type="button"
          onClick={handleRenew}
          disabled={renewing}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-8 rounded-lg text-[11px] font-bold bg-zinc-900 hover:bg-zinc-800 text-white shadow-2xs transition-colors disabled:opacity-60 shrink-0"
        >
          {renewing ? (
            <RefreshCw className="w-3 h-3 animate-spin" aria-hidden="true" />
          ) : (
            <Sparkles className="w-3 h-3" aria-hidden="true" />
          )}
          <span>{renewing ? "Renewing..." : "Renew for 7 Days"}</span>
        </button>
      </div>
    </section>
  );
}
