import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/onboarding";

  const supabase = await createSupabaseServerClient();
  if (code && supabase) {
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error && data.user) {
      const user = data.user;
      const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
      const provider = user.app_metadata?.provider as string | undefined;
      const hasLinkedInIdentity =
        provider === "linkedin_oidc" ||
        (user.identities ?? []).some((i) => i.provider === "linkedin_oidc");

      const rawName =
        (meta.full_name as string | undefined) ??
        (meta.name as string | undefined) ??
        user.email?.split("@")[0] ??
        "Kribbin User";

      const avatarUrl =
        (meta.avatar_url as string | undefined) ??
        (meta.picture as string | undefined) ??
        null;

      const baseUsername = rawName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "_")
        .replace(/^_+|_+$/g, "")
        .slice(0, 18);
      const uniqueUsername = `${baseUsername || "member"}_${user.id.slice(0, 4)}`;

      // Upsert initial profile row and mark is_linkedin_verified when signed in via LinkedIn OIDC
      await supabase.from("profiles").upsert(
        {
          id: user.id,
          username: uniqueUsername,
          full_name: rawName,
          avatar_url: avatarUrl,
          is_linkedin_verified: hasLinkedInIdentity,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "id" }
      );

      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  return NextResponse.redirect(`${origin}/onboarding?authError=oauth_failed`);
}
