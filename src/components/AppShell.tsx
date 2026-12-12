"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Compass,
  LogIn,
  MessageCircleHeart,
  ShieldCheck,
  UserCircle2,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useKribbin } from "@/components/KribbinProvider";
import { KribbinLogo } from "@/components/ui/KribbinLogo";
import { AuthDialog } from "@/components/auth/AuthDialog";

const NAV_ITEMS = [
  { href: "/", label: "Discover", icon: Compass },
  { href: "/team-up", label: "Team Up", icon: Users },
  { href: "/matches", label: "Matches", icon: MessageCircleHeart },
  { href: "/profile", label: "Profile", icon: UserCircle2 },
] as const;

export function AppShell({
  children,
  headerActions,
}: {
  children: React.ReactNode;
  headerActions?: React.ReactNode;
}) {
  const pathname = usePathname();
  const {
    matches,
    currentUser,
    supabaseAuthUserId,
    authDialogOpen,
    setAuthDialogOpen,
  } = useKribbin();

  return (
    <div className="min-h-[100dvh] flex flex-col bg-[#FAFAFA]">
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-zinc-200/80">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
          <Link
            href="/"
            className="flex items-center gap-2.5 bg-transparent group"
          >
            <span className="inline-flex items-center justify-center bg-transparent shrink-0">
              <KribbinLogo
                size={38}
                className="group-hover:scale-105 transition-transform"
              />
            </span>
            <div className="leading-tight flex items-center">
              <span className="font-extrabold text-xl tracking-tight text-[#262432]">
                Kribbin
              </span>
              <span className="hidden sm:inline-flex items-center gap-1 ml-2.5 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                <ShieldCheck className="w-3 h-3" aria-hidden="true" />
                Zero Brokerage
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav
            aria-label="Primary"
            className="hidden md:flex items-center gap-1 bg-zinc-100/80 p-1 rounded-full border border-zinc-200/70"
          >
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "relative inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-sm font-semibold transition-colors",
                    isActive
                      ? "bg-white text-zinc-900 shadow-xs"
                      : "text-zinc-600 hover:text-zinc-900"
                  )}
                >
                  <Icon className="w-4 h-4" aria-hidden="true" />
                  <span>{item.label}</span>
                  {item.href === "/matches" && matches.length > 0 && (
                    <span className="ml-0.5 px-1.5 py-0.2 rounded-full text-[11px] bg-[#E85D4A] text-white font-bold">
                      {matches.length}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            {headerActions}
            <button
              type="button"
              onClick={() => setAuthDialogOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-800 transition-colors"
            >
              <LogIn className="w-3.5 h-3.5 text-[#E85D4A]" aria-hidden="true" />
              <span>{supabaseAuthUserId ? "Account" : "Sign In"}</span>
            </button>
            <Link
              href="/onboarding"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-800 transition-colors"
            >
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span>
                {currentUser.intent_mode === "host" ? "Mode A: Host" : "Mode B: Seeker"}
              </span>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-5xl mx-auto px-3 sm:px-4 pt-4 pb-24 md:pb-10">
        {children}
      </main>

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="Mobile Bottom Navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-zinc-200 px-2 py-1.5"
      >
        <div className="grid grid-cols-4 gap-1 max-w-md mx-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "relative flex flex-col items-center justify-center min-h-12 rounded-xl text-[11px] font-semibold transition-colors",
                  isActive
                    ? "text-[#E85D4A] bg-[#FFF1EF]"
                    : "text-zinc-500 hover:text-zinc-900"
                )}
              >
                <Icon className="w-5 h-5 mb-0.5" aria-hidden="true" />
                <span>{item.label}</span>
                {item.href === "/matches" && matches.length > 0 && (
                  <span className="absolute top-1.5 right-4 min-w-4 h-4 px-1 rounded-full bg-[#E85D4A] text-white text-[10px] font-bold flex items-center justify-center">
                    {matches.length}
                  </span>
                )}
              </Link>
            );
          })}
        </div>
      </nav>
      <AuthDialog
        open={authDialogOpen}
        onClose={() => setAuthDialogOpen(false)}
      />
    </div>
  );
}
