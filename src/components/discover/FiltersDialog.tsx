"use client";

import React from "react";
import { MapPin, RotateCcw, ShieldCheck } from "lucide-react";
import { Dialog } from "@/components/ui/Dialog";
import { INDIAN_CITY_HUBS } from "@/lib/geo";
import { DEFAULT_FILTERS, useKribbin } from "@/components/KribbinProvider";
import type { MoveInTimeline, PreferredGender } from "@/types/kribbin";

interface FiltersDialogProps {
  open: boolean;
  onClose: () => void;
}

export function FiltersDialog({ open, onClose }: FiltersDialogProps) {
  const { filters, setFilters } = useKribbin();
  const activeHub = INDIAN_CITY_HUBS.find((h) => h.city === filters.city);

  return (
    <Dialog
      open={open}
      onClose={onClose}
      titleId="filters-modal-title"
      title="Discovery Filters"
      subtitle="Zero-brokerage, radius & verified identity controls"
    >
      <div className="space-y-5">
        {/* City & Locality */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="filter-city"
              className="block text-xs font-semibold text-zinc-700 mb-1"
            >
              City Hub
            </label>
            <select
              id="filter-city"
              value={filters.city}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  city: e.target.value,
                  locality: "All Localities",
                }))
              }
              className="w-full h-11 rounded-xl border border-zinc-200 px-3 text-sm bg-white"
            >
              <option value="All Cities">All Metro Hubs</option>
              {INDIAN_CITY_HUBS.map((hub) => (
                <option key={hub.city} value={hub.city}>
                  {hub.city}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="filter-locality"
              className="block text-xs font-semibold text-zinc-700 mb-1"
            >
              Locality
            </label>
            <select
              id="filter-locality"
              value={filters.locality}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, locality: e.target.value }))
              }
              disabled={!activeHub}
              className="w-full h-11 rounded-xl border border-zinc-200 px-3 text-sm bg-white disabled:bg-zinc-50 disabled:text-zinc-400"
            >
              <option value="All Localities">All Localities</option>
              {activeHub?.localities.map((loc) => (
                <option key={loc.name} value={loc.name}>
                  {loc.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Commute Radius Visualizer */}
        <div className="rounded-2xl border border-zinc-200 p-3.5 bg-zinc-50/70">
          <div className="flex items-center justify-between mb-2">
            <label
              htmlFor="filter-radius"
              className="text-xs font-semibold text-zinc-800 inline-flex items-center gap-1.5"
            >
              <MapPin className="w-4 h-4 text-[#E85D4A]" aria-hidden="true" />
              <span>Commute Radius Filter</span>
            </label>
            <span className="text-xs font-bold text-[#E85D4A]">
              Within {filters.radiusKm} km
            </span>
          </div>
          <input
            id="filter-radius"
            type="range"
            min={2}
            max={25}
            step={1}
            value={filters.radiusKm}
            onChange={(e) =>
              setFilters((prev) => ({
                ...prev,
                radiusKm: Number(e.target.value),
              }))
            }
            className="w-full accent-[#E85D4A]"
          />
          <div className="mt-2 flex items-center justify-between text-[11px] text-zinc-500">
            <span>2 km walk/auto</span>
            <span>10 km metro/bike</span>
            <span>25 km citywide</span>
          </div>
        </div>

        {/* Budget Cap */}
        <div>
          <div className="flex items-center justify-between mb-1">
            <label
              htmlFor="filter-budget"
              className="text-xs font-semibold text-zinc-700"
            >
              Max Monthly Rent / Share
            </label>
            <span className="text-xs font-bold text-zinc-900">
              Up to ₹{filters.maxBudgetInr.toLocaleString("en-IN")}/mo
            </span>
          </div>
          <input
            id="filter-budget"
            type="range"
            min={8000}
            max={55000}
            step={1000}
            value={filters.maxBudgetInr}
            onChange={(e) =>
              setFilters((prev) => ({
                ...prev,
                maxBudgetInr: Number(e.target.value),
              }))
            }
            className="w-full accent-[#E85D4A]"
          />
        </div>

        {/* Gender Preference & Move-in Timeline */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="filter-gender"
              className="block text-xs font-semibold text-zinc-700 mb-1"
            >
              Flatmate Gender Preference
            </label>
            <select
              id="filter-gender"
              value={filters.preferredGender}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  preferredGender: e.target.value as PreferredGender,
                }))
              }
              className="w-full h-11 rounded-xl border border-zinc-200 px-3 text-sm bg-white"
            >
              <option value="any">Any</option>
              <option value="male">Male</option>
              <option value="female">Female</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="filter-movein"
              className="block text-xs font-semibold text-zinc-700 mb-1"
            >
              Move-in Timeline
            </label>
            <select
              id="filter-movein"
              value={filters.moveInTimeline}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  moveInTimeline: e.target.value as MoveInTimeline | "any",
                }))
              }
              className="w-full h-11 rounded-xl border border-zinc-200 px-3 text-sm bg-white"
            >
              <option value="any">Any Timeline</option>
              <option value="immediate">Immediate</option>
              <option value="within_15_days">Within 15 days</option>
              <option value="within_30_days">Within 30 days</option>
              <option value="flexible">Flexible</option>
            </select>
          </div>
        </div>

        {/* Trust & Squad Toggles */}
        <div className="space-y-2.5 pt-1">
          {[
            {
              key: "nearbyOnly" as const,
              label: "Only Nearby or Same City Flatmates",
              desc: "Match strictly within your city or selected commute radius",
            },
            {
              key: "verifiedOnly" as const,
              label: "LinkedIn / Work-Email Verified Only",
              desc: "Hide unverified profiles to eliminate broker spam",
            },
            {
              key: "highTrustOnly" as const,
              label: "High-Trust DigiLocker / Aadhaar Badge Only",
              desc: "Only show government ID verified flatmates",
            },
            {
              key: "showSquads" as const,
              label: "Include Team-Up Co-Hunting Squads",
              desc: "Show verified 2-3 person squads pooling rent",
            },
            {
              key: "zeroBrokerageOnly" as const,
              label: "Strict Zero-Brokerage Filter",
              desc: "Filter out any listing with brokerage fee > ₹0",
            },
          ].map((toggle) => (
            <label
              key={toggle.key}
              className="flex items-center justify-between gap-3 rounded-xl border border-zinc-200 p-3 cursor-pointer hover:bg-zinc-50"
            >
              <div>
                <p className="text-xs font-semibold text-zinc-900 flex items-center gap-1.5">
                  <ShieldCheck
                    className="w-3.5 h-3.5 text-emerald-600"
                    aria-hidden="true"
                  />
                  <span>{toggle.label}</span>
                </p>
                <p className="text-[11px] text-zinc-500 mt-0.5">{toggle.desc}</p>
              </div>
              <input
                type="checkbox"
                checked={filters[toggle.key]}
                onChange={(e) =>
                  setFilters((prev) => ({
                    ...prev,
                    [toggle.key]: e.target.checked,
                  }))
                }
                className="w-5 h-5 accent-[#E85D4A] rounded"
              />
            </label>
          ))}
        </div>

        <div className="flex items-center justify-between gap-3 pt-2">
          <button
            type="button"
            onClick={() => setFilters(DEFAULT_FILTERS)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-zinc-600 hover:bg-zinc-100"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl text-sm font-bold bg-[#E85D4A] hover:bg-[#D44B38] text-white shadow-xs"
          >
            Apply Filters
          </button>
        </div>
      </div>
    </Dialog>
  );
}
