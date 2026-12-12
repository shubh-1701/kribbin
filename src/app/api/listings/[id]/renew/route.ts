import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { LISTING_PULSE_MS } from "@/lib/expiry";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const url = new URL(request.url);
  const token = url.searchParams.get("token");

  let bodyUserId: string | null = null;
  try {
    const body = (await request.json()) as { userId?: string };
    bodyUserId = body.userId ?? null;
  } catch {
    // Empty body is fine for 1-tap GET/POST token links
  }

  const admin = createSupabaseAdminClient();
  if (admin) {
    const { data, error } = await admin.rpc("renew_listing_pulse", {
      p_listing_id: id,
      p_user_id: bodyUserId,
      p_renewal_token: token,
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({
      ok: true,
      source: "supabase",
      listing: data,
    });
  }

  const now = new Date();
  return NextResponse.json({
    ok: true,
    source: "local-demo",
    listingId: id,
    status: "active",
    last_verified_at: now.toISOString(),
    expires_at: new Date(now.getTime() + LISTING_PULSE_MS).toISOString(),
    message: "Listing renewed for 7 days via 1-Tap Kribbin Pulse.",
  });
}

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  return POST(request, context);
}
