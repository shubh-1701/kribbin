"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Linkedin,
  Lock,
  LogOut,
  Mail,
  Phone,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Dialog } from "@/components/ui/Dialog";
import { useKribbin } from "@/components/KribbinProvider";
import {
  createSupabaseBrowserClient,
  fetchSupabaseOAuthProviders,
} from "@/lib/supabase/client";
import { isValidPhoneNumber, normalizeIndianPhone } from "@/lib/utils";

interface AuthDialogProps {
  open: boolean;
  onClose: () => void;
}

export function AuthDialog({ open, onClose }: AuthDialogProps) {
  const {
    currentUser,
    supabaseAuthUserId,
    signOutSupabase,
    syncProfileToSupabase,
    showToast,
  } = useKribbin();

  const [authMode, setAuthMode] = useState<
    "signup" | "signin" | "magic" | "phone"
  >("signup");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("+91 ");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [magicLinkSent, setMagicLinkSent] = useState(false);
  const [forgotMode, setForgotMode] = useState(false);
  const [resetEmailSent, setResetEmailSent] = useState(false);
  const [otpVerifyType, setOtpVerifyType] = useState<"email" | "signup">(
    "email"
  );
  const [phoneOtpSent, setPhoneOtpSent] = useState(false);
  const [emailOtpCode, setEmailOtpCode] = useState("");
  const [phoneOtpCode, setPhoneOtpCode] = useState("");
  const [enabledOAuth, setEnabledOAuth] = useState<{
    google: boolean;
    linkedin_oidc: boolean;
    phone: boolean;
  }>({ google: false, linkedin_oidc: false, phone: false });

  // Check Supabase /auth/v1/settings to detect which external OAuth providers are enabled
  useEffect(() => {
    if (!open) return;
    fetchSupabaseOAuthProviders().then(setEnabledOAuth);
  }, [open]);

  const handleOAuth = async (provider: "google" | "linkedin_oidc") => {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      showToast(
        "Supabase keys not configured — using local demo mode."
      );
      onClose();
      return;
    }

    if (!enabledOAuth[provider]) {
      showToast(
        `${provider === "google" ? "Google" : "LinkedIn OIDC"} needs Client ID/Secret in Supabase → Providers. Use Email & Password below right now!`
      );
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

  const ensureInitialProfile = async (
    supabase: NonNullable<ReturnType<typeof createSupabaseBrowserClient>>,
    userId: string,
    displayName: string
  ) => {
    const slug = displayName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "")
      .slice(0, 16);
    const username = `${slug || "member"}_${userId.slice(0, 4)}`;
    await supabase.from("profiles").upsert(
      {
        id: userId,
        username,
        full_name: displayName,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "id", ignoreDuplicates: true }
    );
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (authMode !== "phone" && !email.trim()) return;
    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      showToast("Supabase keys missing in .env.local.");
      return;
    }

    setSubmitting(true);

    if (authMode === "phone") {
      const formattedPhone = normalizeIndianPhone(phone);
      if (!isValidPhoneNumber(formattedPhone)) {
        setSubmitting(false);
        showToast(
          "Enter a valid 10-digit Indian mobile number (e.g. +91 98765 43210)."
        );
        return;
      }

      try {
        const phoneCheckRes = await fetch("/api/auth/check-phone", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ phone: formattedPhone }),
        });
        const phoneCheck = (await phoneCheckRes.json().catch(() => null)) as {
          valid?: boolean;
          registered?: boolean;
          reason?: string;
        } | null;

        if (!phoneCheckRes.ok || phoneCheck?.valid === false) {
          setSubmitting(false);
          showToast(
            phoneCheck?.reason ?? "Enter a valid registered mobile number."
          );
          return;
        }
        if (!phoneCheck?.registered) {
          setSubmitting(false);
          showToast(
            "This mobile number is not registered yet. Please Create Account first!"
          );
          return;
        }
      } catch {
        setSubmitting(false);
        showToast("Unable to verify registered mobile number right now.");
        return;
      }

      if (!enabledOAuth.phone) {
        setSubmitting(false);
        showToast(
          "Phone SMS OTP needs Twilio or MSG91 configured in Supabase → Providers → Phone."
        );
        return;
      }

      const { error } = await supabase.auth.signInWithOtp({
        phone: formattedPhone,
        options: {
          shouldCreateUser: false,
        },
      });
      setSubmitting(false);
      if (error) {
        const msg = error.message.toLowerCase();
        showToast(
          msg.includes("signups not allowed")
            ? "This mobile number is not registered yet. Please Create Account first!"
            : error.message
        );
        return;
      }
      setPhone(formattedPhone);
      setPhoneOtpSent(true);
      setPhoneOtpCode("");
      showToast(`6-digit SMS OTP sent to ${formattedPhone}!`);
      return;
    }

    if (authMode === "magic") {
      const { error } = await supabase.auth.signInWithOtp({
        email: email.trim(),
        options: {
          shouldCreateUser: false,
          emailRedirectTo: `${window.location.origin}/auth/callback?next=/onboarding`,
        },
      });
      setSubmitting(false);
      if (error) {
        const msg = error.message.toLowerCase();
        showToast(
          msg.includes("signups not allowed")
            ? "No registered account found for this email — use Create Account first."
            : error.message
        );
        return;
      }
      setOtpVerifyType("email");
      setMagicLinkSent(true);
      setEmailOtpCode("");
      showToast(`Sign-in link / OTP sent to ${email.trim()}!`);
      return;
    }

    if (authMode === "signup") {
      const formattedPhone = normalizeIndianPhone(phone);
      if (!isValidPhoneNumber(formattedPhone)) {
        setSubmitting(false);
        showToast(
          "Enter a valid 10-digit Indian mobile number (e.g. +91 98765 43210)."
        );
        return;
      }

      try {
        const [valRes, phoneRes] = await Promise.all([
          fetch("/api/auth/validate-email", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: email.trim() }),
          }),
          fetch("/api/auth/check-phone", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ phone: formattedPhone }),
          }),
        ]);
        if (!valRes.ok) {
          const valBody = (await valRes.json().catch(() => null)) as {
            reason?: string;
          } | null;
          setSubmitting(false);
          showToast(
            valBody?.reason ?? "Please enter a valid real email address."
          );
          return;
        }
        const phoneBody = (await phoneRes.json().catch(() => null)) as {
          registered?: boolean;
        } | null;
        if (phoneBody?.registered) {
          setSubmitting(false);
          showToast(
            "This mobile number is already registered. Use Sign In or Phone OTP."
          );
          return;
        }
      } catch {
        // Allow Supabase check if validation endpoints are momentarily unavailable
      }

      const displayName =
        fullName.trim() || email.trim().split("@")[0] || "Kribbin Member";
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: { full_name: displayName, phone: formattedPhone },
          emailRedirectTo: `${window.location.origin}/auth/callback?next=/onboarding`,
        },
      });
      setSubmitting(false);
      if (error) {
        showToast(error.message);
        return;
      }

      if (
        data.user &&
        Array.isArray(data.user.identities) &&
        data.user.identities.length === 0
      ) {
        showToast(
          "An account with this email already exists. Switch to Sign In."
        );
        return;
      }

      if (data.user && data.session) {
        await ensureInitialProfile(supabase, data.user.id, displayName);
        await syncProfileToSupabase();
        showToast("Account created! Complete your profile in Onboarding.");
        onClose();
      } else {
        setOtpVerifyType("signup");
        setEmailOtpCode("");
        setMagicLinkSent(true);
        showToast("Check your email for the confirmation link or 6-digit code!");
      }
      return;
    }

    // Sign in with password
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    setSubmitting(false);
    if (error) {
      showToast(error.message);
      return;
    }
    showToast("Signed in to Kribbin!");
    onClose();
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      showToast("Enter your account email address first.");
      return;
    }
    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      showToast("Supabase keys missing in .env.local.");
      return;
    }
    setSubmitting(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
    });
    setSubmitting(false);
    if (error) {
      showToast(error.message);
      return;
    }
    setResetEmailSent(true);
    showToast(`Password reset link sent to ${email.trim()}!`);
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      titleId="auth-dialog-title"
      title={
        supabaseAuthUserId
          ? `Signed in as ${currentUser.full_name}`
          : "Sign in or Create Account"
      }
      subtitle="Verify your identity to save matches, post rooms, and chat live"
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
                Live Account Connected
              </p>
              <p className="text-emerald-700 mt-0.5">
                {currentUser.verification.linkedin_verified
                  ? "LinkedIn OIDC verified · Synced to Postgres"
                  : "Session active · Synced to Postgres"}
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
          {/* Mode Tabs */}
          <div className="grid grid-cols-4 gap-1 bg-zinc-100 p-1 rounded-xl text-[11px] font-bold">
            {[
              { id: "signup" as const, label: "Create Account" },
              { id: "signin" as const, label: "Sign In" },
              { id: "magic" as const, label: "Email Link" },
              { id: "phone" as const, label: "Phone OTP" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setMagicLinkSent(false);
                  setPhoneOtpSent(false);
                  setForgotMode(false);
                  setResetEmailSent(false);
                  setAuthMode(tab.id);
                }}
                className={`py-2 rounded-lg transition-colors ${
                  authMode === tab.id
                    ? "bg-white text-zinc-900 shadow-xs"
                    : "text-zinc-500 hover:text-zinc-800"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {forgotMode ? (
            resetEmailSent ? (
              <div className="space-y-3">
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3.5 text-xs text-emerald-800 space-y-1">
                  <p className="font-bold">
                    Password reset email sent to{" "}
                    <span className="underline">{email}</span>
                  </p>
                  <p className="text-emerald-700">
                    Open your inbox and click the reset link to set a new
                    password.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setForgotMode(false);
                    setResetEmailSent(false);
                    setAuthMode("signin");
                  }}
                  className="w-full h-11 rounded-xl border border-zinc-200 text-xs font-bold text-zinc-800 hover:bg-zinc-50"
                >
                  Back to Sign In
                </button>
              </div>
            ) : (
              <form onSubmit={handleForgotPassword} className="space-y-3">
                <p className="text-xs text-zinc-600">
                  Enter your registered email address and we’ll send a password
                  reset link.
                </p>
                <div>
                  <label
                    htmlFor="auth-reset-email"
                    className="block text-xs font-semibold text-zinc-700 mb-1"
                  >
                    Email Address
                  </label>
                  <input
                    id="auth-reset-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@razorpay.com"
                    className="kribbin-input w-full h-11 rounded-xl border border-zinc-200 px-3 text-sm"
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex-1 h-11 rounded-xl bg-[#E85D4A] hover:bg-[#D44B38] text-white text-xs font-bold disabled:opacity-60"
                  >
                    {submitting ? "Sending..." : "Send Reset Link"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setForgotMode(false);
                      setResetEmailSent(false);
                    }}
                    className="px-3 h-11 rounded-xl border border-zinc-200 text-xs font-semibold text-zinc-700 hover:bg-zinc-50"
                  >
                    Back
                  </button>
                </div>
              </form>
            )
          ) : phoneOtpSent ? (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const supabase = createSupabaseBrowserClient();
                if (!supabase || !/^\d{6}$/.test(phoneOtpCode.trim())) {
                  showToast("Enter the 6-digit SMS OTP code.");
                  return;
                }
                setSubmitting(true);
                const { data, error } = await supabase.auth.verifyOtp({
                  phone,
                  token: phoneOtpCode.trim(),
                  type: "sms",
                });
                setSubmitting(false);
                if (error) {
                  showToast(error.message);
                  return;
                }
                if (data.user) {
                  await ensureInitialProfile(
                    supabase,
                    data.user.id,
                    "Kribbin Member"
                  );
                }
                await syncProfileToSupabase();
                showToast("Phone OTP verified! Signed in to Kribbin.");
                onClose();
              }}
              className="space-y-3"
            >
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-800 font-semibold">
                SMS OTP sent to <span className="underline">{phone}</span>.
              </div>
              <div>
                <label
                  htmlFor="auth-phone-otp"
                  className="block text-xs font-semibold text-zinc-700 mb-1"
                >
                  6-Digit SMS OTP
                </label>
                <input
                  id="auth-phone-otp"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  pattern="\d{6}"
                  required
                  value={phoneOtpCode}
                  onChange={(e) =>
                    setPhoneOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))
                  }
                  placeholder="123456"
                  className="kribbin-input w-full h-11 rounded-xl border border-zinc-200 px-3 text-sm tracking-widest font-mono"
                />
              </div>
              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={submitting || phoneOtpCode.trim().length !== 6}
                  className="flex-1 h-11 rounded-xl bg-[#E85D4A] hover:bg-[#D44B38] text-white text-xs font-bold disabled:opacity-60"
                >
                  {submitting ? "Verifying..." : "Verify SMS OTP"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPhoneOtpSent(false);
                    setPhoneOtpCode("");
                  }}
                  className="px-3 h-11 rounded-xl border border-zinc-200 text-xs font-semibold text-zinc-700 hover:bg-zinc-50"
                >
                  Change Number
                </button>
              </div>
            </form>
          ) : magicLinkSent ? (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const supabase = createSupabaseBrowserClient();
                if (!supabase || !/^\d{6}$/.test(emailOtpCode.trim())) {
                  showToast("Enter the 6-digit OTP code from your email.");
                  return;
                }
                setSubmitting(true);
                const { data, error } = await supabase.auth.verifyOtp({
                  email: email.trim(),
                  token: emailOtpCode.trim(),
                  type: otpVerifyType,
                });
                setSubmitting(false);
                if (error) {
                  showToast(error.message);
                  return;
                }
                if (otpVerifyType === "signup" && data.user) {
                  const displayName =
                    fullName.trim() ||
                    email.trim().split("@")[0] ||
                    "Kribbin Member";
                  await ensureInitialProfile(
                    supabase,
                    data.user.id,
                    displayName
                  );
                }
                await syncProfileToSupabase();
                showToast(
                  otpVerifyType === "signup"
                    ? "Email confirmed! Complete your profile in Onboarding."
                    : "Email OTP verified! Signed in to Kribbin."
                );
                onClose();
              }}
              className="space-y-3"
            >
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-800 space-y-1">
                <p className="font-bold">
                  {otpVerifyType === "signup"
                    ? "Verification email sent to "
                    : "Sign-in link sent to "}
                  <span className="underline">{email}</span>!
                </p>
                <p className="text-emerald-700">
                  Click the confirmation link inside your email, or enter the
                  6-digit code below if shown.
                </p>
              </div>
              <div>
                <label
                  htmlFor="auth-email-otp"
                  className="block text-xs font-semibold text-zinc-700 mb-1"
                >
                  6-Digit Email OTP
                </label>
                <input
                  id="auth-email-otp"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  pattern="\d{6}"
                  required
                  value={emailOtpCode}
                  onChange={(e) =>
                    setEmailOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))
                  }
                  placeholder="123456"
                  className="kribbin-input w-full h-11 rounded-xl border border-zinc-200 px-3 text-sm tracking-widest font-mono"
                />
              </div>
              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={submitting || emailOtpCode.trim().length !== 6}
                  className="flex-1 h-11 rounded-xl bg-[#E85D4A] hover:bg-[#D44B38] text-white text-xs font-bold disabled:opacity-60"
                >
                  {submitting ? "Verifying..." : "Verify 6-Digit OTP"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMagicLinkSent(false);
                    setEmailOtpCode("");
                  }}
                  className="px-3 h-11 rounded-xl border border-zinc-200 text-xs font-semibold text-zinc-700 hover:bg-zinc-50"
                >
                  Change Email
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleEmailAuth} className="space-y-3">
              {authMode === "signup" && (
                <div>
                  <label
                    htmlFor="auth-fullname"
                    className="block text-xs font-semibold text-zinc-700 mb-1"
                  >
                    Full Name
                  </label>
                  <input
                    id="auth-fullname"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Aarav Sharma"
                    className="kribbin-input w-full h-11 rounded-xl border border-zinc-200 px-3 text-sm"
                  />
                </div>
              )}

              {authMode === "phone" ? (
                <div>
                  <label
                    htmlFor="auth-phone"
                    className="block text-xs font-semibold text-zinc-700 mb-1"
                  >
                    Registered Mobile Number (India +91)
                  </label>
                  <input
                    id="auth-phone"
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="kribbin-input w-full h-11 rounded-xl border border-zinc-200 px-3 text-sm"
                  />
                  <p className="text-[11px] text-zinc-500 mt-1">
                    {enabledOAuth.phone
                      ? "Only mobile numbers linked to verified accounts can log in."
                      : "Registered numbers checked · Twilio / MSG91 SMS gateway setup needed in Supabase → Providers → Phone."}
                  </p>
                </div>
              ) : (
                <>
                  <div>
                    <label
                      htmlFor="auth-email"
                      className="block text-xs font-semibold text-zinc-700 mb-1"
                    >
                      Email Address
                    </label>
                    <input
                      id="auth-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@razorpay.com"
                      className="kribbin-input w-full h-11 rounded-xl border border-zinc-200 px-3 text-sm"
                    />
                  </div>
                  {authMode === "signup" && (
                    <div>
                      <label
                        htmlFor="auth-signup-phone"
                        className="block text-xs font-semibold text-zinc-700 mb-1"
                      >
                        Mobile Number (India +91)
                      </label>
                      <input
                        id="auth-signup-phone"
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+91 98765 43210"
                        className="kribbin-input w-full h-11 rounded-xl border border-zinc-200 px-3 text-sm"
                      />
                    </div>
                  )}
                </>
              )}

              {(authMode === "signup" || authMode === "signin") && (
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label
                      htmlFor="auth-password"
                      className="block text-xs font-semibold text-zinc-700"
                    >
                      Password (min 6 characters)
                    </label>
                    {authMode === "signin" && (
                      <button
                        type="button"
                        onClick={() => {
                          setForgotMode(true);
                          setResetEmailSent(false);
                        }}
                        className="text-[11px] font-bold text-[#E85D4A] hover:underline"
                      >
                        Forgot password?
                      </button>
                    )}
                  </div>
                  <input
                    id="auth-password"
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="kribbin-input w-full h-11 rounded-xl border border-zinc-200 px-3 text-sm"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full h-11 rounded-xl bg-[#E85D4A] hover:bg-[#D44B38] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 disabled:opacity-60"
              >
                {authMode === "magic" ? (
                  <Mail className="w-4 h-4" aria-hidden="true" />
                ) : authMode === "phone" ? (
                  <Phone className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Lock className="w-4 h-4" aria-hidden="true" />
                )}
                <span>
                  {submitting
                    ? "Please wait..."
                    : authMode === "signup"
                      ? "Create Account & Continue"
                      : authMode === "signin"
                        ? "Sign In"
                        : authMode === "phone"
                          ? enabledOAuth.phone
                            ? "Send 6-Digit SMS OTP"
                            : "Phone OTP (Setup needed)"
                          : "Send Email OTP / Link"}
                </span>
              </button>
            </form>
          )}

          <div className="relative flex items-center py-1">
            <div className="flex-grow border-t border-zinc-200" />
            <span className="shrink mx-3 text-[11px] font-semibold uppercase text-zinc-400">
              Social Sign-In
            </span>
            <div className="flex-grow border-t border-zinc-200" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleOAuth("linkedin_oidc")}
              className={`h-10 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors ${
                enabledOAuth.linkedin_oidc
                  ? "bg-[#0A66C2] hover:bg-[#0855A1] text-white"
                  : "bg-zinc-100 text-zinc-600 border border-zinc-200"
              }`}
            >
              <Linkedin className="w-4 h-4" aria-hidden="true" />
              <span>
                LinkedIn {enabledOAuth.linkedin_oidc ? "" : "(Setup needed)"}
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleOAuth("google")}
              className={`h-10 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors ${
                enabledOAuth.google
                  ? "bg-white hover:bg-zinc-50 border border-zinc-200 text-zinc-900"
                  : "bg-zinc-100 text-zinc-600 border border-zinc-200"
              }`}
            >
              <Sparkles className="w-4 h-4 text-[#E85D4A]" aria-hidden="true" />
              <span>Google {enabledOAuth.google ? "" : "(Setup needed)"}</span>
            </button>
          </div>

          <div className="flex items-center justify-between gap-2 text-[11px] text-zinc-500">
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" aria-hidden="true" />
              <span>Shareable /card links remain public.</span>
            </span>
            <span className="flex items-center gap-2 shrink-0">
              <Link href="/privacy" className="hover:text-zinc-800 underline">
                Privacy
              </Link>
              <Link href="/terms" className="hover:text-zinc-800 underline">
                Terms
              </Link>
            </span>
          </div>
        </div>
      )}
    </Dialog>
  );
}
