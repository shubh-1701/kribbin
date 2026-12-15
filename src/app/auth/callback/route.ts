import { NextResponse } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import {
  createSupabaseAdminClient,
  createSupabaseServerClient,
} from "@/lib/supabase/server";
import { isValidPhoneNumber, normalizeIndianPhone } from "@/lib/utils";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const rawNext = searchParams.get("next") ?? "/onboarding";
  const next =
    rawNext.startsWith("/") && !rawNext.startsWith("//")
      ? rawNext
      : "/onboarding";

  const supabase = await createSupabaseServerClient();
  if (supabase && (code || (tokenHash && type))) {
    const authResult = code
      ? await supabase.auth.exchangeCodeForSession(code)
      : await supabase.auth.verifyOtp({
          token_hash: tokenHash!,
          type: type!,
        });

    if (!authResult.error && authResult.data.user) {
      const user = authResult.data.user;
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

      // Check if profile already exists so returning OAuth logins don't overwrite user edits or badges
      const { data: existingProfile } = await supabase
        .from("profiles")
        .select("id, full_name, avatar_url, is_linkedin_verified")
        .eq("id", user.id)
        .maybeSingle();

      if (existingProfile) {
        await supabase
          .from("profiles")
          .update({
            full_name: existingProfile.full_name || rawName,
            avatar_url: existingProfile.avatar_url || avatarUrl,
            is_linkedin_verified:
              Boolean(existingProfile.is_linkedin_verified) || hasLinkedInIdentity,
            updated_at: new Date().toISOString(),
          })
          .eq("id", user.id);
      } else {
        await supabase.from("profiles").insert({
          id: user.id,
          username: uniqueUsername,
          full_name: rawName,
          avatar_url: avatarUrl,
          is_linkedin_verified: hasLinkedInIdentity,
          updated_at: new Date().toISOString(),
        });
      }

      // Best-effort: link registered mobile number onto auth.users.phone for confirmed accounts
      if (!user.phone && typeof meta.phone === "string") {
        const normalized = normalizeIndianPhone(meta.phone);
        if (isValidPhoneNumber(normalized)) {
          const admin = createSupabaseAdminClient();
          if (admin) {
            await admin.auth.admin
              .updateUserById(user.id, { phone: normalized })
              .catch(() => {});
          }
        }
      }

      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  return NextResponse.redirect(`${origin}/onboarding?authError=oauth_failed`);
}
