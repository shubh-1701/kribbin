import test from "node:test";
import assert from "node:assert/strict";
import {
  evaluateListingPulse,
  LISTING_PULSE_MS,
  renewListingRecord,
  runListingExpirySweep,
} from "../expiry";
import type { FlatListing } from "@/types/kribbin";

function makeListing(daysAgo: number): FlatListing {
  const now = new Date("2026-12-11T12:00:00.000Z");
  const verifiedAt = new Date(now.getTime() - daysAgo * 24 * 60 * 60 * 1000);
  const expiresAt = new Date(verifiedAt.getTime() + LISTING_PULSE_MS);

  return {
    id: `listing-${daysAgo}d`,
    host_user_id: "user-1",
    title: "Sunlit room in Indiranagar",
    city: "Bengaluru",
    locality: "Indiranagar",
    lat: 12.9784,
    lng: 77.6408,
    room_type: "private",
    bhk_type: "2BHK",
    monthly_rent_inr: 19500,
    security_deposit_inr: 60000,
    deposit_split_count: 2,
    lock_in_months: 3,
    brokerage_inr: 0,
    available_from: "2027-01-01",
    amenities: ["Wi-Fi", "Cook/Maid"],
    photos: [],
    status: "active",
    last_verified_at: verifiedAt.toISOString(),
    expires_at: expiresAt.toISOString(),
  };
}

test("7-day expiry sweep expires listings >= 7 days old and flags 6.5-day listings for reminder", () => {
  const now = new Date("2026-12-11T12:00:00.000Z");
  const fresh = makeListing(2);
  const warning = makeListing(6.5);
  const stale = makeListing(7.2);

  const sweep = runListingExpirySweep([fresh, warning, stale], now);

  assert.deepEqual(sweep.expiredIds, ["listing-7.2d"]);
  assert.deepEqual(sweep.reminderIds, ["listing-6.5d"]);
  assert.equal(sweep.updatedListings.find((l) => l.id === "listing-7.2d")?.status, "expired");
  assert.equal(sweep.updatedListings.find((l) => l.id === "listing-2d")?.status, "active");
});

test("1-tap renewal resets status to active and pushes expires_at 7 days forward", () => {
  const now = new Date("2026-12-11T12:00:00.000Z");
  const expired = { ...makeListing(9), status: "expired" as const };
  const renewed = renewListingRecord(expired, now);

  assert.equal(renewed.status, "active");
  assert.equal(renewed.last_verified_at, now.toISOString());

  const pulse = evaluateListingPulse(renewed, now);
  assert.equal(pulse.isExpired, false);
  assert.equal(pulse.daysRemaining, 7);
});
