import Link from "next/link";
import type { Metadata } from "next";
import { KribbinLogo } from "@/components/ui/KribbinLogo";

export const metadata: Metadata = {
  title: "Terms of Service — Kribbin",
  description:
    "Terms of Service and Zero-Brokerage community guidelines for Kribbin.",
};

export default function TermsOfServicePage() {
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
            Terms of Service
          </h1>
          <p className="text-xs text-zinc-500">
            Effective Date: December 12, 2026
          </p>
        </div>

        <section className="space-y-2 text-sm text-zinc-700 leading-relaxed">
          <h2 className="text-base font-bold text-zinc-900">
            1. Zero-Brokerage & Authentic Listings Policy
          </h2>
          <p>
            Kribbin is built strictly for students, interns, and working
            professionals seeking peer-to-peer flatmates and shared rooms
            without brokerage fees. Posting commercial brokerage listings,
            misleading rent/deposit figures, or fake profiles is prohibited and
            results in account removal.
          </p>
        </section>

        <section className="space-y-2 text-sm text-zinc-700 leading-relaxed">
          <h2 className="text-base font-bold text-zinc-900">
            2. 7-Day Listing Pulse
          </h2>
          <p>
            Active room listings automatically expire after 7 days unless
            renewed by the host via the 1-tap renewal check so seekers never
            waste time on occupied rooms.
          </p>
        </section>

        <section className="space-y-2 text-sm text-zinc-700 leading-relaxed">
          <h2 className="text-base font-bold text-zinc-900">
            3. User Responsibility & Safety
          </h2>
          <p>
            While Kribbin provides multi-layer identity checks, you are
            responsible for verifying rental agreements, society approvals, and
            property ownership before transferring any security deposit or rent.
          </p>
        </section>

        <section className="space-y-2 text-sm text-zinc-700 leading-relaxed">
          <h2 className="text-base font-bold text-zinc-900">4. Contact</h2>
          <p>
            Questions regarding these terms can be sent to{" "}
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
          <span>Kribbin — Zero-Brokerage Flatmate Platform</span>
          <Link href="/privacy" className="font-semibold hover:text-zinc-900">
            Privacy Policy
          </Link>
        </footer>
      </main>
    </div>
  );
}
