import { NextResponse } from "next/server";
import { findNearestHubLocation } from "@/lib/geo";

interface NominatimAddress {
  suburb?: string;
  neighbourhood?: string;
  quarter?: string;
  city_district?: string;
  town?: string;
  city?: string;
  state_district?: string;
  state?: string;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const lat = Number(searchParams.get("lat"));
  const lng = Number(searchParams.get("lng"));

  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return NextResponse.json(
      { error: "Valid lat and lng query parameters are required." },
      { status: 400 }
    );
  }

  const nearestHub = findNearestHubLocation(lat, lng);

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
        String(lat)
      )}&lon=${encodeURIComponent(String(lng))}&zoom=14&addressdetails=1`,
      {
        headers: {
          "User-Agent": "KribbinApp/1.0 (https://kribbin.vercel.app)",
          "Accept-Language": "en",
        },
        signal: controller.signal,
      }
    );
    clearTimeout(timeout);

    if (res.ok) {
      const payload = (await res.json()) as { address?: NominatimAddress };
      const addr = payload.address;
      if (addr) {
        const rawCity =
          addr.city ||
          addr.town ||
          addr.state_district ||
          addr.state ||
          nearestHub.city;
        // Map common NCR / Bengaluru names cleanly when close to metro hubs
        const city =
          nearestHub.distanceKm <= 35 &&
          ["Gurugram", "Gurgaon", "Noida", "New Delhi", "Delhi"].some((n) =>
            rawCity.toLowerCase().includes(n.toLowerCase())
          )
            ? "Delhi NCR"
            : nearestHub.distanceKm <= 35 &&
                rawCity.toLowerCase().includes("bangalore")
              ? "Bengaluru"
              : rawCity;

        const locality =
          addr.suburb ||
          addr.neighbourhood ||
          addr.quarter ||
          addr.city_district ||
          (nearestHub.distanceKm <= 25 ? nearestHub.locality : rawCity);

        return NextResponse.json({
          city,
          locality,
          lat,
          lng,
          source: "nominatim",
        });
      }
    }
  } catch {
    // Fall back to nearest metro hub if reverse geocoding times out
  }

  return NextResponse.json({
    city: nearestHub.city,
    locality: nearestHub.locality,
    lat,
    lng,
    source: "hub-fallback",
  });
}
