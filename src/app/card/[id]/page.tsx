import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  MapPin,
  Share2,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { CURRENT_DEMO_USER, MOCK_PROFILES } from "@/lib/mock-data";
import {
  COOKING_LABELS,
  DIET_LABELS,
  SLEEP_LABELS,
  SMOKING_LABELS,
  WORK_MODE_LABELS,
} from "@/lib/constants";
import { TrustBadges } from "@/components/ui/TrustBadges";
import { AppShell } from "@/components/AppShell";
import { getAppBaseUrl } from "@/lib/url";
import { createSupabasePublicServerClient } from "@/lib/supabase/server";
import { fetchProfileByUsernameOrId } from "@/lib/supabase/db";

async function resolveProfile(idOrUsername: string) {
  const supabase = createSupabasePublicServerClient();
  if (supabase) {
    const live = await fetchProfileByUsernameOrId(supabase, idOrUsername);
    if (live) return live;
  }

  const all = [CURRENT_DEMO_USER, ...MOCK_PROFILES];
  return (
    all.find(
      (p) =>
        p.username.toLowerCase() === idOrUsername.toLowerCase() ||
        p.id === idOrUsername
    ) ?? MOCK_PROFILES[0]
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const profile = await resolveProfile(id);
  const rent = profile.listing
    ? `₹${profile.listing.monthly_rent_inr.toLocaleString("en-IN")}/mo`
    : `Budget ₹${profile.lifestyle.budget_max_inr.toLocaleString("en-IN")}/mo`;

  const title = `${profile.full_name} in ${profile.locality}, ${profile.city} (${rent}) · Kribbin`;
  const description = `Verified via ${profile.verification.linkedin_company_or_college ?? "LinkedIn"} · ${DIET_LABELS[profile.lifestyle.diet]} · ${WORK_MODE_LABELS[profile.lifestyle.work_mode]}. Check your Compatibility Score on Kribbin.`;
  const baseUrl = getAppBaseUrl();
  const cardUrl = `${baseUrl}/card/${profile.username}`;
  const ogImageUrl = `${baseUrl}/api/og/${profile.username}`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      url: cardUrl,
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImageUrl],
    },
  };
}

export default async function ShareableCardPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const profile = await resolveProfile(id);

  const baseUrl = getAppBaseUrl();
  const cardUrl = `${baseUrl}/card/${profile.username}`;
  const shareText = `Check out ${profile.full_name}'s verified Kribbin flatmate card in ${profile.locality}, ${profile.city}: ${cardUrl}`;

  return (
    <AppShell>
      <div className="max-w-xl mx-auto space-y-4">
        <div className="rounded-2xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 flex items-center justify-between gap-2 text-xs font-semibold text-emerald-800">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
            Verified Public Flatmate Card · Zero Brokerage
          </span>
          <span className="font-mono text-[11px]">
            kribbin.app/card/{profile.username}
          </span>
        </div>

        <article className="bg-white rounded-2xl border border-zinc-200 overflow-hidden shadow-sm">
          {profile.listing?.photos[0] && (
            <div className="aspect-[16/10] w-full bg-zinc-100 relative">
              <img
                src={profile.listing.photos[0]}
                alt={profile.listing.title}
                className="w-full h-full object-cover"
              />
              <span className="absolute bottom-3 left-3 px-3 py-1.5 rounded-xl bg-zinc-950/80 text-white text-sm font-extrabold">
                ₹{profile.listing.monthly_rent_inr.toLocaleString("en-IN")}/mo
              </span>
            </div>
          )}

          <div className="p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <img
                  src={profile.avatar_url}
                  alt={profile.full_name}
                  className="w-14 h-14 rounded-2xl object-cover border border-zinc-200"
                />
                <div>
                  <h1 className="text-xl font-extrabold text-zinc-900 flex items-center gap-1.5">
                    <span>
                      {profile.full_name}, {profile.age}
                    </span>
                    {profile.verification.linkedin_verified && (
                      <BadgeCheck
                        className="w-5 h-5 text-emerald-600"
                        aria-hidden="true"
                      />
                    )}
                  </h1>
                  <p className="text-xs text-zinc-500 flex items-center gap-1 mt-0.5">
                    <MapPin
                      className="w-3.5 h-3.5 text-[#E85D4A]"
                      aria-hidden="true"
                    />
                    <span>
                      {profile.locality}, {profile.city} · From {profile.hometown}
                    </span>
                  </p>
                </div>
              </div>
            </div>

            <TrustBadges
              verification={profile.verification}
              zeroBrokerage={
                profile.listing
                  ? profile.listing.brokerage_inr === 0
                  : profile.lifestyle.zero_brokerage_only
              }
            />

            {profile.listing && (
              <div className="rounded-xl bg-zinc-50 border border-zinc-200/80 p-3.5">
                <p className="text-sm font-bold text-zinc-900">
                  {profile.listing.title}
                </p>
                <p className="text-xs text-zinc-500 mt-0.5">
                  {profile.listing.bhk_type} · {profile.listing.address_landmark}
                </p>
              </div>
            )}

            <p className="text-sm text-zinc-700 leading-relaxed">{profile.bio}</p>

            <div className="flex flex-wrap gap-1.5">
              {[
                DIET_LABELS[profile.lifestyle.diet],
                COOKING_LABELS[profile.lifestyle.cooking_setup],
                WORK_MODE_LABELS[profile.lifestyle.work_mode],
                SLEEP_LABELS[profile.lifestyle.sleep_schedule],
                SMOKING_LABELS[profile.lifestyle.smoking],
              ].map((habit) => (
                <span
                  key={habit}
                  className="px-2.5 py-1 rounded-full bg-zinc-100 text-zinc-800 text-xs font-medium"
                >
                  {habit}
                </span>
              ))}
            </div>

            {profile.prompts[0] && (
              <div className="rounded-2xl bg-[#FAFAFA] border border-zinc-200 p-4">
                <p className="text-[11px] font-bold uppercase text-zinc-500">
                  {profile.prompts[0].question}
                </p>
                <p className="text-sm font-semibold text-zinc-900 mt-1">
                  “{profile.prompts[0].answer}”
                </p>
              </div>
            )}

            {/* Viral Loop Funnel CTA */}
            <div className="pt-2 flex flex-col sm:flex-row gap-2.5">
              <Link
                href={`/onboarding?compareWith=${profile.username}`}
                className="flex-1 h-12 rounded-xl bg-[#E85D4A] hover:bg-[#D44B38] text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 shadow-sm transition-colors"
              >
                <Sparkles className="w-4 h-4" aria-hidden="true" />
                <span>Check Your Compatibility Score</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>

              <a
                href={`https://wa.me/?text=${encodeURIComponent(shareText)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="h-12 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5"
              >
                <Share2 className="w-4 h-4" aria-hidden="true" />
                <span>Share on WhatsApp</span>
              </a>
            </div>
          </div>
        </article>
      </div>
    </AppShell>
  );
}
