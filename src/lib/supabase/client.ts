import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
      !process.env.NEXT_PUBLIC_SUPABASE_URL.includes("your-project")
  );
}

let browserClient: SupabaseClient | null = null;

export function createSupabaseBrowserClient(): SupabaseClient | null {
  if (!isSupabaseConfigured()) {
    return null;
  }
  if (!browserClient) {
    browserClient = createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );
  }
  return browserClient;
}

export async function fetchSupabaseOAuthProviders(): Promise<{
  google: boolean;
  linkedin_oidc: boolean;
  phone: boolean;
}> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anon || url.includes("your-project")) {
    return { google: false, linkedin_oidc: false, phone: false };
  }
  try {
    const res = await fetch(`${url}/auth/v1/settings`, {
      headers: { apikey: anon },
    });
    if (!res.ok) return { google: false, linkedin_oidc: false, phone: false };
    const data = (await res.json()) as { external?: Record<string, boolean> };
    return {
      google: Boolean(data?.external?.google),
      linkedin_oidc: Boolean(
        data?.external?.linkedin_oidc || data?.external?.linkedin
      ),
      phone: Boolean(data?.external?.phone),
    };
  } catch {
    return { google: false, linkedin_oidc: false, phone: false };
  }
}
