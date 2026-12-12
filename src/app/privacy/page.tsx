import Link from "next/link";
import type { Metadata } from "next";
import { KribbinLogo } from "@/components/ui/KribbinLogo";

export const metadata: Metadata = {
  title: "Privacy Policy — Kribbin",
  description:
    "How Kribbin collects, verifies, and protects profile, lifestyle, and flat listing information.",
};

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-[#FAFAFA] text-zinc-900 py-10 px-4">
      <main className="max-w-3xl mx-auto bg-white rounded-2xl border border-zinc-200 p-6 sm:p-10 shadow-xs space-y-6">
        <header className="flex items-center justify-between border-b border-zinc-100 pb-5">
          <Link href="/" className="inline-flex items-center gap-2.5">
            <KribbinLogo size={36} />
            <span className="font-extrabold text-xl tracking-tight text-[#262432]">
              Kribbin
            </span>
          </Link>
          <Link
            href="/"
            className="text-xs font-bold text-[#E85D4A] hover:underline"
          >
            Back to Discover
          </Link>
        </header>

        <div className="space-y-2">
          <h1 className="text-2xl font-extrabold tracking-tight text-zinc-900">
            Privacy Policy
          </h1>
          <p className="text-xs text-zinc-500">
            Effective Date: December 12, 2026
          </p>
        </div>

        <section className="space-y-2 text-sm text-zinc-700 leading-relaxed">
          <h2 className="text-base font-bold text-zinc-900">
            1. Information We Collect
          </h2>
          <p>
            When you create a Kribbin account via Email, Phone OTP, Google, or
            LinkedIn OpenID Connect, we collect your name, email address,
            optional profile avatar, and basic verified workplace or college
            details you choose to share for flatmate trust matching.
          </p>
          <p>
            If you list a room or complete lifestyle matching, we store your
            budget range, locality preferences, living habits, prompts, and
            uploaded room photos or walkthrough videos.
          </p>
        </section>

        <section className="space-y-2 text-sm text-zinc-700 leading-relaxed">
          <h2 className="text-base font-bold text-zinc-900">
            2. How We Use Your Data
          </h2>
          <p>
            Your information is used strictly to compute flatmate compatibility
            scores, verify anti-broker identity badges, power real-time match and
            squad chats, and enforce our 7-day listing freshness pulse so stale
            listings automatically expire.
          </p>
          <p>
            We never sell personal contact information to brokers, third-party
            real estate portals, or ad networks.
          </p>
        </section>

        <section className="space-y-2 text-sm text-zinc-700 leading-relaxed">
          <h2 className="text-base font-bold text-zinc-900">
            3. Government ID & Verification Data
          </h2>
          <p>
            Kribbin does not store raw Aadhaar numbers or government ID document
            copies. Verification states are stored solely as boolean trust badges
            on your profile.
          </p>
        </section>

        <section className="space-y-2 text-sm text-zinc-700 leading-relaxed">
          <h2 className="text-base font-bold text-zinc-900">
            4. Data Deletion & Contact
          </h2>
          <p>
            You can update or delete your profile and active listings at any
            time, or request full account deletion by emailing{" "}
            <a
              href="mailto:shubhamkumar5509@gmail.com"
              className="text-[#E85D4A] font-semibold underline"
            >
              shubhamkumar5509@gmail.com
            </a>
            .
          </p>
        </section>

        <footer className="pt-4 border-t border-zinc-100 flex items-center justify-between text-xs text-zinc-500">
          <span>Kribbin — Verified Flat & Flatmate Matching</span>
          <Link href="/terms" className="font-semibold hover:text-zinc-900">
            Terms of Service
          </Link>
        </footer>
      </main>
    </div>
  );
}
