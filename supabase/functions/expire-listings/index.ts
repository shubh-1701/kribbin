// Supabase Edge Function: Scheduled 7-Day Listing Expiry & Renewal Pulse
// Deploy with: supabase functions deploy expire-listings
// Schedule via pg_cron or Supabase Scheduled Functions every hour.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

Deno.serve(async (req: Request) => {
  try {
    const authHeader = req.headers.get("Authorization");
    const cronSecret = Deno.env.get("CRON_SECRET");
    if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, serviceRoleKey);

    // 1. Run PostgreSQL atomic sweep (marks >7d active listings as 'expired')
    const { data: sweepStats, error: rpcError } = await supabase.rpc(
      "expire_stale_listings"
    );

    if (rpcError) {
      throw rpcError;
    }

    // 2. Fetch hosts whose listings expire within 24h to trigger 1-tap WhatsApp/Push renewal
    const { data: dueListings } = await supabase
      .from("listings")
      .select(
        "id, title, locality, renewal_token, host:profiles!host_id(full_name)"
      )
      .eq("status", "active")
      .lte("expires_at", new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString())
      .not("renewal_reminder_sent_at", "is", null)
      .limit(100);

    const appUrl = Deno.env.get("NEXT_PUBLIC_APP_URL") ?? "https://kribbin.app";
    const notifications = (dueListings ?? []).map((item) => ({
      listingId: item.id,
      oneTapRenewUrl: `${appUrl}/api/listings/${item.id}/renew?token=${item.renewal_token}`,
      message: `Kribbin Pulse: Is your room "${item.title}" in ${item.locality} still available? Tap once to keep it live for 7 more days.`,
    }));

    return new Response(
      JSON.stringify({
        ok: true,
        ranAt: new Date().toISOString(),
        sweepStats,
        queuedNotifications: notifications.length,
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({
        ok: false,
        error: err instanceof Error ? err.message : "Unknown error",
      }),
      {
        status: 500,
        headers: { "Content-Type": "application/json" },
      }
    );
  }
});
