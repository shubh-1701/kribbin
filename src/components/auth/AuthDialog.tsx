"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  Linkedin,
  LogOut,
  Mail,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Dialog } from "@/components/ui/Dialog";
import { useKribbin } from "@/components/KribbinProvider";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

interface AuthDialogProps {
  open: boolean;
  onClose: () => void;
}

export function AuthDialog({ open, onClose }: AuthDialogProps) {
  const {
    currentUser,
    supabaseAuthUserId,
    signOutSupabase,
    showToast,
  } = useKribbin();
  const [email, setEmail] = useState("");
  const [sendingEmail, setSendingEmail] = useState(false);
  const [magicLinkSent, setMagicLinkSent] = useState(false);

  const handleOAuth = async (provider: "google" | "linkedin_oidc") => {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      showToast(
        "Supabase keys not set in .env.local yet — running in interactive demo mode!"
      );
      onClose();
      return;
    }

    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=/onboarding`,
      },
    });
    if (error) {
      showToast(error.message);
    }
  };

  const handleMagicLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      showToast(
        "Add NEXT_PUBLIC_SUPABASE_URL & ANON_KEY to .env.local to send live Magic Links."
      );
      return;
    }

    setSendingEmail(true);
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback?next=/onboarding`,
      },
    });
    setSendingEmail(false);

    if (error) {
      showToast(error.message);
      return;
    }

    setMagicLinkSent(true);
    showToast(`Magic link sent to ${email.trim()}!`);
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      titleId="auth-dialog-title"
      title={
        supabaseAuthUserId
          ? `Signed in as ${currentUser.full_name}`
          : "Sign in to Kribbin"
      }
      subtitle="Verify your identity to save matches, upload rooms, and chat live"
    >
      {supabaseAuthUserId ? (
        <div className="space-y-4">
          <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 flex items-center gap-3">
            <CheckCircle2
              className="w-5 h-5 text-emerald-600 shrink-0"
              aria-hidden="true"
            />
            <div className="text-xs">
              <p className="font-bold text-emerald-900">
                Supabase Auth Connected
              </p>
              <p className="text-emerald-700 mt-0.5">
                {currentUser.verification.linkedin_verified
                  ? "LinkedIn OIDC verified · Synced to profiles"
                  : "Session active · Synced to profiles"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={async () => {
              await signOutSupabase();
              onClose();
            }}
            className="w-full h-11 rounded-xl border border-zinc-200 hover:bg-zinc-50 text-xs font-bold text-zinc-800 inline-flex items-center justify-center gap-2"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => handleOAuth("linkedin_oidc")}
              className="w-full h-11 rounded-xl bg-[#0A66C2] hover:bg-[#0855A1] text-white text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <Linkedin className="w-4 h-4" aria-hidden="true" />
              <span>Continue with LinkedIn (Auto-Verifies Work)</span>
            </button>

            <button
              type="button"
              onClick={() => handleOAuth("google")}
              className="w-full h-11 rounded-xl bg-white hover:bg-zinc-50 border border-zinc-200 text-zinc-900 text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <Sparkles className="w-4 h-4 text-[#E85D4A]" aria-hidden="true" />
              <span>Continue with Google</span>
            </button>
          </div>

          <div className="relative flex items-center py-1">
            <div className="flex-grow border-t border-zinc-200" />
            <span className="shrink mx-3 text-[11px] font-semibold uppercase text-zinc-400">
              Or Email Magic Link
            </span>
            <div className="flex-grow border-t border-zinc-200" />
          </div>

          {magicLinkSent ? (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3.5 text-xs text-emerald-800 font-semibold">
              Check your inbox ({email}) and click the Magic Link to sign in.
            </div>
          ) : (
            <form onSubmit={handleMagicLink} className="space-y-2.5">
              <label
                htmlFor="magic-link-email"
                className="block text-xs font-semibold text-zinc-700"
              >
                Email Address (work, college, or personal)
              </label>
              <div className="flex gap-2">
                <input
                  id="magic-link-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@razorpay.com"
                  className="kribbin-input flex-1 h-11 rounded-xl border border-zinc-200 px-3 text-sm"
                />
                <button
                  type="submit"
                  disabled={sendingEmail}
                  className="px-4 h-11 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-bold inline-flex items-center gap-1.5 shrink-0 disabled:opacity-60"
                >
                  <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{sendingEmail ? "Sending..." : "Send Link"}</span>
                </button>
              </div>
            </form>
          )}

          <p className="text-[11px] text-zinc-500 flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" aria-hidden="true" />
            <span>Shareable /card links remain public without login.</span>
          </p>
        </div>
      )}
    </Dialog>
  );
}
