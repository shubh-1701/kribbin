"use client";

import React, { useState } from "react";
import { ChevronDown, ChevronUp, IndianRupee, ShieldCheck } from "lucide-react";
import type { FlatListing } from "@/types/kribbin";

export function TrueOutflowCard({ listing }: { listing: FlatListing }) {
  const [expanded, setExpanded] = useState(true);
  const [setupSplitInr, setSetupSplitInr] = useState<number>(
    listing.setup_furniture_split_inr ?? 0
  );

  const baseRent = listing.monthly_rent_inr;
  const cookMaid = listing.cook_maid_monthly_split_inr ?? 0;
  const utilities = listing.estimated_utilities_inr ?? 1800;
  const estimatedMonthlyTotal = baseRent + cookMaid + utilities;

  const depositSplit = Math.round(
    listing.security_deposit_inr / listing.deposit_split_count
  );
  const totalMoveIn = depositSplit + setupSplitInr + listing.brokerage_inr;
  const logistics = listing.logistics_badges ?? [
    "RO Drinking Water",
    "2-Wheeler Parking",
    "Power Backup",
  ];

  return (
    <div className="rounded-2xl border border-zinc-200/90 bg-white overflow-hidden">
      <button
        type="button"
        aria-expanded={expanded}
        onClick={() => setExpanded((prev) => !prev)}
        className="w-full px-3.5 py-3 flex items-center justify-between gap-2 text-left hover:bg-zinc-50/80 transition-colors"
      >
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-7 h-7 rounded-lg bg-[#FFF1EF] text-[#E85D4A] flex items-center justify-center shrink-0">
            <IndianRupee className="w-4 h-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-extrabold text-zinc-900 truncate">
              True Monthly Outflow &amp; Setup
            </p>
            <p className="text-[11px] text-zinc-500 truncate">
              Est. Total ~₹{estimatedMonthlyTotal.toLocaleString("en-IN")}/mo ·
              Move-in ₹{totalMoveIn.toLocaleString("en-IN")}
            </p>
          </div>
        </div>

        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-zinc-600 shrink-0">
          <span>{expanded ? "Hide" : "Details"}</span>
          {expanded ? (
            <ChevronUp className="w-4 h-4" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-4 h-4" aria-hidden="true" />
          )}
        </span>
      </button>

      {expanded && (
        <div className="px-3.5 pb-3.5 pt-2 border-t border-zinc-100 space-y-3">
          {/* Monthly Outflow Math */}
          <div className="rounded-xl bg-[#FAFAFA] border border-zinc-200/70 p-3 space-y-1.5 text-xs">
            <div className="flex items-center justify-between text-zinc-600">
              <span>Base Rent</span>
              <span className="font-semibold text-zinc-900">
                ₹{baseRent.toLocaleString("en-IN")}
              </span>
            </div>
            <div className="flex items-center justify-between text-zinc-600">
              <span>Maid / Cook Split</span>
              <span className="font-semibold text-zinc-900">
                + ₹{cookMaid.toLocaleString("en-IN")}
              </span>
            </div>
            <div className="flex items-center justify-between text-zinc-600">
              <span>Est. Utilities &amp; Wi-Fi</span>
              <span className="font-semibold text-zinc-900">
                + ₹{utilities.toLocaleString("en-IN")}
              </span>
            </div>
            <div className="pt-1.5 border-t border-zinc-200/80 flex items-center justify-between font-extrabold text-zinc-900">
              <span>Estimated Monthly Total</span>
              <span className="text-[#E85D4A]">
                ~₹{estimatedMonthlyTotal.toLocaleString("en-IN")}/mo
              </span>
            </div>
          </div>

          {/* One-time Move-in Costs */}
          <div className="rounded-xl bg-emerald-50/50 border border-emerald-200/70 p-3 space-y-2 text-xs">
            <p className="text-[11px] font-bold uppercase tracking-wide text-emerald-800">
              One-Time Move-In Costs
            </p>
            <div className="flex items-center justify-between text-zinc-700">
              <span>Security Deposit Split ({listing.deposit_split_count}-way)</span>
              <span className="font-bold text-zinc-900">
                ₹{depositSplit.toLocaleString("en-IN")}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2 text-zinc-700">
              <label
                htmlFor={`setup-split-${listing.id}`}
                className="text-xs text-zinc-700"
              >
                Setup / Furniture Split (editable)
              </label>
              <div className="flex items-center gap-1">
                <span className="text-zinc-500 font-semibold">₹</span>
                <input
                  id={`setup-split-${listing.id}`}
                  type="number"
                  min={0}
                  max={100000}
                  step={500}
                  value={setupSplitInr}
                  onChange={(e) =>
                    setSetupSplitInr(Math.max(0, Number(e.target.value) || 0))
                  }
                  className="w-24 h-7 rounded-lg border border-zinc-300 bg-white px-2 text-right text-xs font-bold text-zinc-900"
                />
              </div>
            </div>
            <div className="flex items-center justify-between text-zinc-700">
              <span className="inline-flex items-center gap-1">
                <ShieldCheck
                  className="w-3.5 h-3.5 text-emerald-600"
                  aria-hidden="true"
                />
                <span>Brokerage</span>
              </span>
              <span className="font-bold text-emerald-700">
                ₹{listing.brokerage_inr.toLocaleString("en-IN")}
              </span>
            </div>
          </div>

          {/* Quick Indian House Logistics Badges */}
          <div className="flex flex-wrap gap-1.5">
            {logistics.map((badge) => (
              <span
                key={badge}
                className="px-2.5 py-1 rounded-full bg-zinc-100 border border-zinc-200/70 text-[11px] font-semibold text-zinc-700"
              >
                {badge}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
