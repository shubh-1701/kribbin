import type { FlatListing } from "@/types/kribbin";

export const LISTING_PULSE_DAYS = 7;
export const LISTING_PULSE_MS = LISTING_PULSE_DAYS * 24 * 60 * 60 * 1000;
export const RENEWAL_WARNING_HOURS = 24;

export interface ListingPulseInfo {
  status: FlatListing["status"];
  isExpired: boolean;
  isExpiringSoon: boolean;
  daysRemaining: number;
  hoursRemaining: number;
  progressPercent: number; // 100% fresh -> 0% expired
  badgeLabel: string;
}

/**
 * Evaluates a listing's 7-day freshness pulse against `now`.
 */
export function evaluateListingPulse(
  listing: Pick<FlatListing, "status" | "last_verified_at" | "expires_at">,
  now: Date = new Date()
): ListingPulseInfo {
  const verifiedAt = new Date(listing.last_verified_at).getTime();
  const expiresAt = listing.expires_at
    ? new Date(listing.expires_at).getTime()
    : verifiedAt + LISTING_PULSE_MS;
  const nowMs = now.getTime();

  const remainingMs = Math.max(0, expiresAt - nowMs);
  const hoursRemaining = Math.ceil(remainingMs / (1000 * 60 * 60));
  const daysRemaining = Math.ceil(remainingMs / (1000 * 60 * 60 * 24));
  const isExpired = listing.status === "expired" || remainingMs === 0;
  const isExpiringSoon = !isExpired && hoursRemaining <= RENEWAL_WARNING_HOURS;
  const progressPercent = isExpired
    ? 0
    : Math.max(4, Math.min(100, Math.round((remainingMs / LISTING_PULSE_MS) * 100)));

  let badgeLabel = `Verified ${daysRemaining}d left`;
  if (isExpired) {
    badgeLabel = "Pulse expired · Tap to renew";
  } else if (isExpiringSoon) {
    badgeLabel = `Expires in ${hoursRemaining}h · Tap Still Available`;
  } else if (daysRemaining === LISTING_PULSE_DAYS) {
    badgeLabel = "Verified today · 7d active";
  }

  return {
    status: isExpired ? "expired" : listing.status,
    isExpired,
    isExpiringSoon,
    daysRemaining,
    hoursRemaining,
    progressPercent,
    badgeLabel,
  };
}

/**
 * Marks stale active listings older than 7 days as `expired` and returns
 * updated listings alongside IDs that need a WhatsApp/push 1-tap reminder.
 */
export function runListingExpirySweep(
  listings: FlatListing[],
  now: Date = new Date()
): {
  updatedListings: FlatListing[];
  expiredIds: string[];
  reminderIds: string[];
} {
  const expiredIds: string[] = [];
  const reminderIds: string[] = [];

  const updatedListings = listings.map((listing) => {
    if (listing.status !== "active") {
      return listing;
    }
    const pulse = evaluateListingPulse(listing, now);
    if (pulse.isExpired) {
      expiredIds.push(listing.id);
      return { ...listing, status: "expired" as const };
    }
    if (pulse.isExpiringSoon) {
      reminderIds.push(listing.id);
    }
    return listing;
  });

  return { updatedListings, expiredIds, reminderIds };
}

/**
 * Applies the 1-tap "Still Available" renewal to a listing, resetting its
 * 7-day pulse window from `now`.
 */
export function renewListingRecord(
  listing: FlatListing,
  now: Date = new Date()
): FlatListing {
  const nowIso = now.toISOString();
  const nextExpiryIso = new Date(now.getTime() + LISTING_PULSE_MS).toISOString();

  return {
    ...listing,
    status: "active",
    last_verified_at: nowIso,
    expires_at: nextExpiryIso,
  };
}
