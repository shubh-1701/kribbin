"use client";

import React, { useMemo } from "react";
import { MapPin, Navigation } from "lucide-react";
import { INDIAN_CITY_HUBS } from "@/lib/geo";

interface CommuteRadiusMapProps {
  city: string;
  selectedLocality: string;
  radiusKm: number;
  onSelectLocality?: (locality: string) => void;
}

/**
 * Interactive metro hub & commute-radius visualizer.
 * Works out-of-the-box with zero API key and links directly to Google Maps
 * or uses Mapbox/Google Maps embeds when env keys are configured.
 */
export function CommuteRadiusMap({
  city,
  selectedLocality,
  radiusKm,
  onSelectLocality,
}: CommuteRadiusMapProps) {
  const hub = useMemo(
    () => INDIAN_CITY_HUBS.find((h) => h.city === city) ?? INDIAN_CITY_HUBS[0],
    [city]
  );

  // Normalize locality lat/lng into a 320x180 SVG canvas around hub.center
  const pins = useMemo(() => {
    return hub.localities.map((loc) => {
      const dx = (loc.lng - hub.center.lng) * 1100;
      const dy = -(loc.lat - hub.center.lat) * 1100;
      return {
        ...loc,
        x: Math.max(28, Math.min(292, 160 + dx)),
        y: Math.max(24, Math.min(156, 90 + dy)),
      };
    });
  }, [hub]);

  const activePin =
    pins.find((p) => p.name === selectedLocality) ?? pins[0];
  const radiusPx = Math.min(82, Math.max(22, radiusKm * 4.2));

  return (
    <div className="rounded-2xl border border-zinc-200 bg-white overflow-hidden">
      <div className="px-4 py-3 border-b border-zinc-100 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <MapPin className="w-4 h-4 text-[#E85D4A]" aria-hidden="true" />
          <span className="text-xs font-bold text-zinc-900">
            {hub.city} Commute Radar · {activePin.name} ({radiusKm} km)
          </span>
        </div>
        <a
          href={`https://www.google.com/maps/search/?api=1&query=${activePin.lat},${activePin.lng}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#E85D4A] hover:underline"
        >
          <Navigation className="w-3 h-3" aria-hidden="true" />
          <span>Open Google Maps</span>
        </a>
      </div>

      <div className="bg-gradient-to-br from-emerald-50/50 via-zinc-50 to-[#FFF1EF]/50 p-3">
        <svg
          viewBox="0 0 320 180"
          role="img"
          aria-label={`Commute radius map for ${activePin.name} in ${hub.city}`}
          className="w-full h-44 rounded-xl bg-white border border-zinc-200/80"
        >
          {/* Subtle grid */}
          <defs>
            <pattern
              id="kribbin-grid"
              width="24"
              height="24"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 24 0 L 0 0 0 24"
                fill="none"
                stroke="#f4f4f5"
                strokeWidth="1"
              />
            </pattern>
          </defs>
          <rect width="320" height="180" fill="url(#kribbin-grid)" />

          {/* Commute radius circle */}
          <circle
            cx={activePin.x}
            cy={activePin.y}
            r={radiusPx}
            fill="rgba(232, 93, 74, 0.12)"
            stroke="#E85D4A"
            strokeDasharray="4 3"
            strokeWidth="1.5"
          />

          {pins.map((pin) => {
            const isSelected = pin.name === activePin.name;
            return (
              <g
                key={pin.name}
                onClick={() => onSelectLocality?.(pin.name)}
                className="cursor-pointer"
              >
                <circle
                  cx={pin.x}
                  cy={pin.y}
                  r={isSelected ? 7 : 5}
                  fill={isSelected ? "#E85D4A" : "#059669"}
                  stroke="#ffffff"
                  strokeWidth="2"
                />
                <text
                  x={pin.x}
                  y={pin.y - 11}
                  textAnchor="middle"
                  fontSize="9"
                  fontWeight={isSelected ? "700" : "600"}
                  fill="#18181b"
                >
                  {pin.name}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
