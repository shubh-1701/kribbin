"use client";

import React, { useState } from "react";
import { Compass, Loader2, MapPin } from "lucide-react";
import { INDIAN_CITY_HUBS, resolveCoordinates } from "@/lib/geo";

export interface LocationValue {
  city: string;
  locality: string;
  lat: number;
  lng: number;
  radiusKm?: number;
}

interface LocationPickerProps {
  city: string;
  locality: string;
  lat: number;
  lng: number;
  radiusKm?: number;
  showRadius?: boolean;
  onChange: (next: LocationValue) => void;
  onNotice?: (message: string) => void;
}

export function LocationPicker({
  city,
  locality,
  lat,
  lng,
  radiusKm = 15,
  showRadius = false,
  onChange,
  onNotice,
}: LocationPickerProps) {
  const matchedHub = INDIAN_CITY_HUBS.find(
    (h) => h.city.toLowerCase() === city.trim().toLowerCase()
  );
  const matchedLoc = matchedHub?.localities.find(
    (l) => l.name.toLowerCase() === locality.trim().toLowerCase()
  );

  const [customCityMode, setCustomCityMode] = useState(!matchedHub && Boolean(city));
  const [customLocalityMode, setCustomLocalityMode] = useState(
    Boolean(matchedHub && !matchedLoc && locality)
  );
  const [detectingGps, setDetectingGps] = useState(false);

  const handleDetectGps = () => {
    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      onNotice?.("Browser location detection is unavailable — enter your city below.");
      return;
    }

    setDetectingGps(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const nextLat = Math.round(pos.coords.latitude * 10000) / 10000;
        const nextLng = Math.round(pos.coords.longitude * 10000) / 10000;
        try {
          const res = await fetch(
            `/api/geo/reverse?lat=${encodeURIComponent(
              String(nextLat)
            )}&lng=${encodeURIComponent(String(nextLng))}`
          );
          if (res.ok) {
            const data = (await res.json()) as {
              city: string;
              locality: string;
              lat: number;
              lng: number;
            };
            const isKnownHub = INDIAN_CITY_HUBS.some(
              (h) => h.city.toLowerCase() === data.city.toLowerCase()
            );
            const hubObj = INDIAN_CITY_HUBS.find(
              (h) => h.city.toLowerCase() === data.city.toLowerCase()
            );
            const isKnownLoc = hubObj?.localities.some(
              (l) => l.name.toLowerCase() === data.locality.toLowerCase()
            );
            setCustomCityMode(!isKnownHub);
            setCustomLocalityMode(Boolean(isKnownHub && !isKnownLoc));
            onChange({
              city: data.city,
              locality: data.locality,
              lat: nextLat,
              lng: nextLng,
              radiusKm,
            });
            onNotice?.(`Location set to ${data.locality}, ${data.city}`);
            setDetectingGps(false);
            return;
          }
        } catch {
          // Fall through to preserving coordinates
        }
        onChange({ city, locality, lat: nextLat, lng: nextLng, radiusKm });
        onNotice?.("GPS coordinates updated.");
        setDetectingGps(false);
      },
      (err) => {
        setDetectingGps(false);
        onNotice?.(
          err.code === err.PERMISSION_DENIED
            ? "Location permission denied — pick or type your city & area below."
            : "Could not detect GPS location — pick or type your city & area below."
        );
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 60000 }
    );
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-700">
          <MapPin className="w-3.5 h-3.5 text-[#E85D4A]" aria-hidden="true" />
          <span>
            Active Location:{" "}
            <strong className="text-zinc-900">
              {locality ? `${locality}, ` : ""}
              {city}
            </strong>
          </span>
        </div>

        <button
          type="button"
          onClick={handleDetectGps}
          disabled={detectingGps}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-bold text-zinc-800 disabled:opacity-60"
        >
          {detectingGps ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin text-[#E85D4A]" aria-hidden="true" />
          ) : (
            <Compass className="w-3.5 h-3.5 text-[#E85D4A]" aria-hidden="true" />
          )}
          <span>{detectingGps ? "Detecting..." : "Use Current Location"}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label
            htmlFor="loc-city-select"
            className="block text-xs font-semibold text-zinc-700 mb-1"
          >
            City
          </label>
          <select
            id="loc-city-select"
            value={customCityMode ? "__custom__" : matchedHub?.city ?? "__custom__"}
            onChange={(e) => {
              if (e.target.value === "__custom__") {
                setCustomCityMode(true);
                setCustomLocalityMode(true);
                return;
              }
              setCustomCityMode(false);
              setCustomLocalityMode(false);
              const hub =
                INDIAN_CITY_HUBS.find((h) => h.city === e.target.value) ??
                INDIAN_CITY_HUBS[0];
              onChange({
                city: hub.city,
                locality: hub.localities[0].name,
                lat: hub.localities[0].lat,
                lng: hub.localities[0].lng,
                radiusKm,
              });
            }}
            className="w-full h-11 rounded-xl border border-zinc-200 px-3 text-sm bg-white"
          >
            {INDIAN_CITY_HUBS.map((hub) => (
              <option key={hub.city} value={hub.city}>
                {hub.city}
              </option>
            ))}
            <option value="__custom__">Other / Custom City...</option>
          </select>

          {customCityMode && (
            <input
              type="text"
              aria-label="Custom City Name"
              value={city}
              onChange={(e) =>
                onChange({
                  city: e.target.value,
                  locality,
                  lat,
                  lng,
                  radiusKm,
                })
              }
              placeholder="e.g. Jaipur, Chandigarh, Kochi"
              className="mt-2 w-full h-10 rounded-xl border border-zinc-200 px-3 text-xs bg-white"
            />
          )}
        </div>

        <div>
          <label
            htmlFor="loc-locality-select"
            className="block text-xs font-semibold text-zinc-700 mb-1"
          >
            Locality / Area
          </label>
          {!customCityMode && matchedHub ? (
            <>
              <select
                id="loc-locality-select"
                value={
                  customLocalityMode
                    ? "__custom__"
                    : matchedLoc?.name ?? "__custom__"
                }
                onChange={(e) => {
                  if (e.target.value === "__custom__") {
                    setCustomLocalityMode(true);
                    return;
                  }
                  setCustomLocalityMode(false);
                  const loc =
                    matchedHub.localities.find(
                      (l) => l.name === e.target.value
                    ) ?? matchedHub.localities[0];
                  onChange({
                    city: matchedHub.city,
                    locality: loc.name,
                    lat: loc.lat,
                    lng: loc.lng,
                    radiusKm,
                  });
                }}
                className="w-full h-11 rounded-xl border border-zinc-200 px-3 text-sm bg-white"
              >
                {matchedHub.localities.map((loc) => (
                  <option key={loc.name} value={loc.name}>
                    {loc.name}
                  </option>
                ))}
                <option value="__custom__">Other Locality / Sector...</option>
              </select>

              {customLocalityMode && (
                <input
                  type="text"
                  aria-label="Custom Locality Name"
                  value={locality}
                  onChange={(e) => {
                    const coords = resolveCoordinates(
                      matchedHub.city,
                      e.target.value
                    );
                    onChange({
                      city: matchedHub.city,
                      locality: e.target.value,
                      lat: coords.lat,
                      lng: coords.lng,
                      radiusKm,
                    });
                  }}
                  placeholder="Type area / sector name"
                  className="mt-2 w-full h-10 rounded-xl border border-zinc-200 px-3 text-xs bg-white"
                />
              )}
            </>
          ) : (
            <input
              id="loc-locality-select"
              type="text"
              value={locality}
              onChange={(e) =>
                onChange({
                  city,
                  locality: e.target.value,
                  lat,
                  lng,
                  radiusKm,
                })
              }
              placeholder="e.g. Malviya Nagar, Sector 17"
              className="w-full h-11 rounded-xl border border-zinc-200 px-3 text-sm bg-white"
            />
          )}
        </div>
      </div>

      {showRadius && (
        <div className="rounded-xl border border-zinc-200 bg-zinc-50/70 p-3">
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="font-semibold text-zinc-700">
              Nearby Search Radius
            </span>
            <span className="font-bold text-[#E85D4A]">Within {radiusKm} km</span>
          </div>
          <input
            type="range"
            aria-label="Nearby Search Radius"
            min={2}
            max={25}
            step={1}
            value={radiusKm}
            onChange={(e) =>
              onChange({
                city,
                locality,
                lat,
                lng,
                radiusKm: Number(e.target.value),
              })
            }
            className="w-full accent-[#E85D4A]"
          />
        </div>
      )}
    </div>
  );
}
