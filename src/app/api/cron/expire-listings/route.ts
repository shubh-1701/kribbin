import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { LISTING_PULSE_MS, runListingExpirySweep } from "@/lib/expiry";
import { MOCK_PROFILES } from "@/lib/mock-data";

const UNCONFIRMED_USER_TTL_MS = 24 * 60 * 60 * 1000;

async function cleanupUnconfirmedAuthUsers(
  admin: NonNullable<ReturnType<typeof createSupabaseAdminClient>>
): Promise<number> {
  let deletedCount = 0;
  const cutoffMs = Date.now() - UNCONFIRMED_USER_TTL_MS;

  for (let page = 1; page <= 5; page += 1) {
    const { data, error } = await admin.auth.admin.listUsers({
      page,
      perPage: 100,
    });
    if (error || !data?.users?.length) break;

    for (const user of data.users) {
      const isConfirmed = Boolean(
        user.email_confirmed_at || user.phone_confirmed_at
      );
      const createdAtMs = Date.parse(user.created_at);
      if (!isConfirmed && Number.isFinite(createdAtMs) && createdAtMs < cutoffMs) {
        const { error: delErr } = await admin.auth.admin.deleteUser(user.id);
        if (!delErr) deletedCount += 1;
      }
    }

    if (data.users.length < 100) break;
  }

  return deletedCount;
}

export async function GET(request: Request) {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = request.headers.get("authorization");
  const isProd = process.env.NODE_ENV === "production";

  if ((cronSecret || isProd) && authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const timestamp = new Date().toISOString();
  const admin = createSupabaseAdminClient();

  if (admin) {
    const sevenDaysAgoIso = new Date(Date.now() - LISTING_PULSE_MS).toISOString();
    const { data, error } = await admin
      .from("listings")
      .update({ status: "expired" })
      .eq("status", "active")
      .lt("last_verified_at", sevenDaysAgoIso)
      .select("id");

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const deletedUnconfirmedUsers = await cleanupUnconfirmedAuthUsers(admin);

    return NextResponse.json({
      success: true,
      expiredCount: data?.length ?? 0,
      deletedUnconfirmedUsers,
      timestamp,
    });
  }

  // Fallback simulation against seed listings when Supabase service role env is not configured
  const listings = MOCK_PROFILES.flatMap((p) => (p.listing ? [p.listing] : []));
  const sweep = runListingExpirySweep(listings, new Date());

  return NextResponse.json({
    success: true,
    source: "local-simulation",
    expiredCount: sweep.expiredIds.length,
    timestamp,
    reminderCount: sweep.reminderIds.length,
    reminderIds: sweep.reminderIds,
  });
}

export async function POST(request: Request) {
  return GET(request);
}
