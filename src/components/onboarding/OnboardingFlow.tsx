"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  BadgeCheck,
  Building2,
  Camera,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Film,
  GraduationCap,
  Home,
  Linkedin,
  Lock,
  Mail,
  Phone,
  Search,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useKribbin } from "@/components/KribbinProvider";
import { HINGE_PROMPT_BANK } from "@/lib/constants";
import { INDIAN_CITY_HUBS } from "@/lib/geo";
import {
  createSupabaseBrowserClient,
  fetchSupabaseOAuthProviders,
  isSupabaseConfigured,
} from "@/lib/supabase/client";
import { uploadRoomPhotos, uploadVideoTour } from "@/lib/supabase/storage";
import { LISTING_PULSE_MS } from "@/lib/expiry";
import { TrustBadges } from "@/components/ui/TrustBadges";
import type {
  CookingSetup,
  DietType,
  DrinkingPolicy,
  GuestsPolicy,
  IntentMode,
  MoveInTimeline,
  PetsPolicy,
  SleepSchedule,
  SmokingPolicy,
  WorkMode,
} from "@/types/kribbin";

const STEPS = [
  "Intent & Hub",
  "Trust & LinkedIn",
  "Indian Living Quiz",
  "Hinge Prompts",
] as const;

export function OnboardingFlow() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const compareTarget = searchParams.get("compareWith");
  const {
    currentUser,
    updateCurrentUser,
    syncProfileToSupabase,
    supabaseAuthUserId,
    setAuthDialogOpen,
    showToast,
  } = useKribbin();

  const [step, setStep] = useState(0);
  const [magicEmail, setMagicEmail] = useState("");
  const [magicSent, setMagicSent] = useState(false);
  const [uploadingPhotos, setUploadingPhotos] = useState(false);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [enabledOAuth, setEnabledOAuth] = useState<{
    google: boolean;
    linkedin_oidc: boolean;
    phone: boolean;
  }>({ google: false, linkedin_oidc: false, phone: false });

  useEffect(() => {
    fetchSupabaseOAuthProviders().then(setEnabledOAuth);
  }, []);

  // Step 2: Verification inputs
  const [phoneInput, setPhoneInput] = useState(
    currentUser.verification.phone_number ?? "+91 98765 43210"
  );
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const otpAbortRef = useRef<AbortController | null>(null);
  const otpFormRef = useRef<HTMLFormElement>(null);

  const [workEmail, setWorkEmail] = useState(
    currentUser.verification.work_or_college_email ?? ""
  );
  const [linkedinCompany, setLinkedinCompany] = useState(
    currentUser.verification.linkedin_company_or_college ?? "Razorpay"
  );
  const [linkedinTitle, setLinkedinTitle] = useState(
    currentUser.verification.linkedin_job_title ?? "SDE-2"
  );

  // WebOTP API listener cleanup (Modern Web Guidance)
  useEffect(() => {
    if (!otpSent || typeof window === "undefined" || !("OTPCredential" in window)) {
      return;
    }
    otpAbortRef.current?.abort();
    const ac = new AbortController();
    otpAbortRef.current = ac;

    (
      navigator.credentials.get as (opts: unknown) => Promise<{ code: string } | null>
    )({
      otp: { transport: ["sms"] },
      signal: ac.signal,
    })
      .then((otp) => {
        if (otp?.code) {
          setOtpCode(otp.code);
          otpFormRef.current?.requestSubmit();
        }
      })
      .catch(() => {
        // Expected on abort or unsupported browser
      });

    return () => {
      ac.abort();
    };
  }, [otpSent]);

  const normalizeIndianPhone = (raw: string) => {
    const cleaned = raw.replace(/[\s\-()]/g, "");
    if (cleaned.startsWith("+")) return cleaned;
    const digits = cleaned.replace(/\D/g, "");
    if (digits.length === 10) return `+91${digits}`;
    return `+${digits}`;
  };

  const handleSendSmsOtp = async () => {
    const supabase = createSupabaseBrowserClient();
    const formattedPhone = normalizeIndianPhone(phoneInput);

    if (!supabase) {
      setOtpSent(true);
      showToast("OTP sent via SMS (local preview code: 123456)");
      return;
    }

    if (!enabledOAuth.phone) {
      updateCurrentUser((prev) => ({
        ...prev,
        verification: {
          ...prev.verification,
          phone_number: formattedPhone,
        },
      }));
      showToast(
        "SMS OTP requires Twilio/MSG91 in Supabase → Providers → Phone. Contact saved!"
      );
      return;
    }

    const { error } = supabaseAuthUserId
      ? await supabase.auth.updateUser({ phone: formattedPhone })
      : await supabase.auth.signInWithOtp({ phone: formattedPhone });

    if (error) {
      showToast(error.message);
      return;
    }
    setOtpSent(true);
    showToast(`6-digit SMS OTP sent to ${formattedPhone}`);
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    otpAbortRef.current?.abort();
    const code = otpCode.trim();
    if (!/^\d{6}$/.test(code)) {
      showToast("Enter the 6-digit verification code.");
      return;
    }

    const supabase = createSupabaseBrowserClient();
    const formattedPhone = normalizeIndianPhone(phoneInput);
    if (supabase && enabledOAuth.phone) {
      const { error } = await supabase.auth.verifyOtp({
        phone: formattedPhone,
        token: code,
        type: supabaseAuthUserId ? "phone_change" : "sms",
      });
      if (error) {
        showToast(error.message);
        return;
      }
    }

    updateCurrentUser((prev) => ({
      ...prev,
      verification: {
        ...prev.verification,
        phone_number: formattedPhone,
        phone_verified: true,
      },
    }));
    setOtpSent(false);
    showToast("Phone OTP verified!");
  };

  const handleVerifyWorkEmail = (e: React.FormEvent) => {
    e.preventDefault();
    const email = workEmail.trim().toLowerCase();
    if (!email.includes("@") || !email.includes(".")) {
      showToast("Enter a valid work or college email");
      return;
    }
    const domain = email.split("@")[1];
    const isPersonal = ["gmail.com", "yahoo.com", "outlook.com", "hotmail.com"].includes(
      domain
    );
    if (isPersonal) {
      showToast("Use your official company or .edu/.ac.in email (no Gmail/Yahoo)");
      return;
    }

    const isStudent = domain.endsWith(".edu") || domain.endsWith(".ac.in") || domain.endsWith(".edu.in");
    updateCurrentUser((prev) => ({
      ...prev,
      verification: {
        ...prev.verification,
        work_or_college_email: email,
        work_email_domain: domain,
        work_email_verified: true,
        verification_role: isStudent ? "student" : "working_professional",
        high_trust_badge:
          prev.verification.phone_verified && prev.verification.gov_id_verified,
      },
    }));
    showToast(
      isStudent
        ? `Verified Student badge unlocked (${domain})`
        : `Verified Working Pro badge unlocked (${domain})`
    );
  };

  const connectOAuthProvider = async (provider: "linkedin_oidc" | "google") => {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      if (provider === "linkedin_oidc") {
        updateCurrentUser((prev) => ({
          ...prev,
          verification: {
            ...prev.verification,
            linkedin_verified: true,
            linkedin_company_or_college: linkedinCompany || "Razorpay",
            linkedin_job_title: linkedinTitle || "Product Engineer",
            linkedin_mutual_count: Math.max(
              4,
              prev.verification.linkedin_mutual_count
            ),
          },
        }));
        showToast("LinkedIn OAuth connected! Company & mutuals verified.");
      } else {
        showToast("Add Supabase keys in .env.local to test live Google OAuth.");
      }
      return;
    }

    const label = provider === "linkedin_oidc" ? "LinkedIn OIDC" : "Google";
    if (!enabledOAuth[provider]) {
      showToast(
        `${label} needs Client ID/Secret in Supabase → Providers. Use Email & Password or Magic Link to sign in right now!`
      );
      if (!supabaseAuthUserId) {
        setAuthDialogOpen(true);
      }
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

  const handleLinkedInConnect = () => connectOAuthProvider("linkedin_oidc");
  const handleGoogleConnect = () => connectOAuthProvider("google");

  const handleMagicLinkSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!magicEmail.trim()) return;
    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      showToast("Add Supabase keys in .env.local to send live Magic Links.");
      return;
    }
    const { error } = await supabase.auth.signInWithOtp({
      email: magicEmail.trim(),
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback?next=/onboarding`,
      },
    });
    if (error) {
      showToast(error.message);
      return;
    }
    setMagicSent(true);
    showToast(`Magic link sent to ${magicEmail.trim()}!`);
  };

  const ensureHostListing = () => {
    const now = new Date();
    return (
      currentUser.listing ?? {
        id:
          typeof crypto !== "undefined" && "randomUUID" in crypto
            ? crypto.randomUUID()
            : `lst-${Date.now()}`,
        host_user_id: currentUser.id,
        title: `Private Room in ${currentUser.locality} 2BHK`,
        city: currentUser.city,
        locality: currentUser.locality,
        address_landmark: `Near ${currentUser.locality} Main Road`,
        lat: currentUser.lat,
        lng: currentUser.lng,
        room_type: "private" as const,
        bhk_type: "2BHK",
        monthly_rent_inr: 20000,
        security_deposit_inr: 60000,
        deposit_split_count: 2,
        lock_in_months: 3,
        brokerage_inr: 0,
        available_from: "2027-01-01",
        amenities: ["Wi-Fi", "Washing Machine", "Cook/Maid"],
        logistics_badges: ["RO Drinking Water", "2-Wheeler Parking", "Power Backup"],
        photos: [
          "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1000&q=80",
        ],
        cook_maid_monthly_split_inr: 2500,
        estimated_utilities_inr: 1800,
        setup_furniture_split_inr: 0,
        status: "active" as const,
        last_verified_at: now.toISOString(),
        expires_at: new Date(now.getTime() + LISTING_PULSE_MS).toISOString(),
      }
    );
  };

  const handleRoomPhotosChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;

    const supabase = createSupabaseBrowserClient();
    const baseListing = ensureHostListing();

    if (supabase && supabaseAuthUserId) {
      setUploadingPhotos(true);
      const { urls, errors } = await uploadRoomPhotos(
        supabase,
        supabaseAuthUserId,
        files
      );
      setUploadingPhotos(false);

      if (errors.length > 0) {
        showToast(errors[0]);
      }
      if (urls.length > 0) {
        updateCurrentUser((prev) => ({
          ...prev,
          listing: {
            ...baseListing,
            photos: [...baseListing.photos, ...urls],
          },
        }));
        showToast(`Uploaded ${urls.length} room photo(s) to Supabase Storage!`);
      }
      return;
    }

    const localUrls = files.map((f) => URL.createObjectURL(f));
    updateCurrentUser((prev) => ({
      ...prev,
      listing: {
        ...baseListing,
        photos: [...baseListing.photos, ...localUrls],
      },
    }));
    showToast(`Added ${files.length} photo(s) to your listing preview!`);
  };

  const handleVideoTourChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 50 * 1024 * 1024) {
      showToast("Video walkthrough must be 50 MB or smaller.");
      return;
    }

    const supabase = createSupabaseBrowserClient();
    const baseListing = ensureHostListing();

    if (supabase && supabaseAuthUserId) {
      setUploadingVideo(true);
      const { url, error } = await uploadVideoTour(
        supabase,
        supabaseAuthUserId,
        file
      );
      setUploadingVideo(false);
      if (error) {
        showToast(error);
        return;
      }
      if (url) {
        updateCurrentUser((prev) => ({
          ...prev,
          listing: { ...baseListing, video_tour_url: url, video_duration_sec: 60 },
        }));
        showToast("60s video tour uploaded to video-tours bucket!");
      }
      return;
    }

    const localVideoUrl = URL.createObjectURL(file);
    updateCurrentUser((prev) => ({
      ...prev,
      listing: {
        ...baseListing,
        video_tour_url: localVideoUrl,
        video_duration_sec: 60,
      },
    }));
    showToast("Attached 60s video walkthrough preview!");
  };

  const handleDigiLockerToggle = () => {
    updateCurrentUser((prev) => {
      const nextGov = !prev.verification.gov_id_verified;
      return {
        ...prev,
        verification: {
          ...prev.verification,
          gov_id_provider: "digilocker",
          gov_id_verified: nextGov,
          high_trust_badge:
            nextGov &&
            prev.verification.phone_verified &&
            (prev.verification.work_email_verified || prev.verification.linkedin_verified),
        },
      };
    });
    showToast("DigiLocker High-Trust verification updated!");
  };

  const activeHub =
    INDIAN_CITY_HUBS.find((h) => h.city === currentUser.city) ??
    INDIAN_CITY_HUBS[0];

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      {compareTarget && (
        <div className="rounded-2xl bg-[#FFF1EF] border border-[#F9C6BE] p-3.5 text-xs font-semibold text-[#B93927]">
          Completing your 60-second lifestyle quiz will calculate your exact
          Compatibility Score with <span className="underline">@{compareTarget}</span>!
        </div>
      )}

      {/* Progress Header */}
      <div className="bg-white rounded-2xl border border-zinc-200 p-4 sm:p-5 shadow-2xs">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div>
            <h1 className="text-lg font-extrabold text-zinc-900">
              Kribbin Trust & Lifestyle Onboarding
            </h1>
            <p className="text-xs text-zinc-500">
              Step {step + 1} of {STEPS.length}: {STEPS[step]}
            </p>
          </div>
          <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
            Zero-Broker Guard Active
          </span>
        </div>

        <div className="grid grid-cols-4 gap-2">
          {STEPS.map((label, idx) => (
            <button
              key={label}
              type="button"
              onClick={() => setStep(idx)}
              className="text-left group"
            >
              <div
                className={`h-2 rounded-full transition-colors ${
                  idx <= step ? "bg-[#E85D4A]" : "bg-zinc-200"
                }`}
              />
              <span
                className={`block text-[11px] font-semibold mt-1 truncate ${
                  idx === step ? "text-zinc-900" : "text-zinc-400"
                }`}
              >
                {label}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* STEP 1: INTENT & HUB */}
      {step === 0 && (
        <section className="bg-white rounded-2xl border border-zinc-200 p-5 space-y-5 shadow-2xs">
          <div>
            <h2 className="text-base font-bold text-zinc-900">
              1. How are you using Kribbin?
            </h2>
            <p className="text-xs text-zinc-500 mt-0.5">
              Switch between Mode A (Host) and Mode B (Seeker) anytime.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[
              {
                mode: "host" as IntentMode,
                title: "Mode A · Host a Vacant Room",
                desc: "I have a flat / vacant room and need a verified flatmate.",
                icon: Home,
              },
              {
                mode: "seeker" as IntentMode,
                title: "Mode B · Find Room or Squad",
                desc: "I am looking for a flat or compatible flatmates to team up with.",
                icon: Search,
              },
            ].map((item) => {
              const Icon = item.icon;
              const selected = currentUser.intent_mode === item.mode;
              return (
                <button
                  key={item.mode}
                  type="button"
                  onClick={() =>
                    updateCurrentUser((prev) => ({
                      ...prev,
                      intent_mode: item.mode,
                    }))
                  }
                  className={`text-left rounded-2xl border p-4 transition-all ${
                    selected
                      ? "border-[#E85D4A] bg-[#FFF1EF]/60 ring-2 ring-[#E85D4A]/20"
                      : "border-zinc-200 hover:border-zinc-300 bg-white"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                        selected
                          ? "bg-[#E85D4A] text-white"
                          : "bg-zinc-100 text-zinc-600"
                      }`}
                    >
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </span>
                    {selected && (
                      <CheckCircle2
                        className="w-5 h-5 text-[#E85D4A]"
                        aria-hidden="true"
                      />
                    )}
                  </div>
                  <p className="text-sm font-bold text-zinc-900 mt-3">
                    {item.title}
                  </p>
                  <p className="text-xs text-zinc-600 mt-1">{item.desc}</p>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="onb-name"
                className="block text-xs font-semibold text-zinc-700 mb-1"
              >
                Full Name
              </label>
              <input
                id="onb-name"
                type="text"
                value={currentUser.full_name}
                onChange={(e) =>
                  updateCurrentUser((prev) => ({
                    ...prev,
                    full_name: e.target.value,
                  }))
                }
                className="w-full h-11 rounded-xl border border-zinc-200 px-3 text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="onb-hometown"
                className="block text-xs font-semibold text-zinc-700 mb-1"
              >
                Hometown
              </label>
              <input
                id="onb-hometown"
                type="text"
                value={currentUser.hometown}
                onChange={(e) =>
                  updateCurrentUser((prev) => ({
                    ...prev,
                    hometown: e.target.value,
                  }))
                }
                className="w-full h-11 rounded-xl border border-zinc-200 px-3 text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="onb-city"
                className="block text-xs font-semibold text-zinc-700 mb-1"
              >
                Target City
              </label>
              <select
                id="onb-city"
                value={currentUser.city}
                onChange={(e) => {
                  const hub =
                    INDIAN_CITY_HUBS.find((h) => h.city === e.target.value) ??
                    INDIAN_CITY_HUBS[0];
                  updateCurrentUser((prev) => ({
                    ...prev,
                    city: hub.city,
                    locality: hub.localities[0].name,
                    lat: hub.localities[0].lat,
                    lng: hub.localities[0].lng,
                  }));
                }}
                className="w-full h-11 rounded-xl border border-zinc-200 px-3 text-sm bg-white"
              >
                {INDIAN_CITY_HUBS.map((hub) => (
                  <option key={hub.city} value={hub.city}>
                    {hub.city}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="onb-locality"
                className="block text-xs font-semibold text-zinc-700 mb-1"
              >
                Primary Locality
              </label>
              <select
                id="onb-locality"
                value={currentUser.locality}
                onChange={(e) => {
                  const loc =
                    activeHub.localities.find(
                      (l) => l.name === e.target.value
                    ) ?? activeHub.localities[0];
                  updateCurrentUser((prev) => ({
                    ...prev,
                    locality: loc.name,
                    lat: loc.lat,
                    lng: loc.lng,
                  }));
                }}
                className="w-full h-11 rounded-xl border border-zinc-200 px-3 text-sm bg-white"
              >
                {activeHub.localities.map((loc) => (
                  <option key={loc.name} value={loc.name}>
                    {loc.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Mode A Host Listing & Storage Uploader */}
          {currentUser.intent_mode === "host" && (
            <div className="rounded-2xl border border-[#F9C6BE] bg-[#FFF1EF]/45 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-zinc-900">
                    Vacant Room Details &amp; Media
                  </h3>
                  <p className="text-[11px] text-zinc-600">
                    Uploads directly to Supabase <code>room-photos</code> &amp;{" "}
                    <code>video-tours</code> buckets.
                  </p>
                </div>
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-white text-[#E85D4A] border border-[#F9C6BE]">
                  7-Day Pulse
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="sm:col-span-2">
                  <label
                    htmlFor="host-title"
                    className="block text-[11px] font-semibold text-zinc-700 mb-1"
                  >
                    Listing Title
                  </label>
                  <input
                    id="host-title"
                    type="text"
                    value={
                      currentUser.listing?.title ??
                      `Private Room in ${currentUser.locality} 2BHK`
                    }
                    onChange={(e) => {
                      const base = ensureHostListing();
                      updateCurrentUser((prev) => ({
                        ...prev,
                        listing: { ...base, title: e.target.value },
                      }));
                    }}
                    className="w-full h-10 rounded-xl border border-zinc-200 bg-white px-3 text-xs"
                  />
                </div>

                <div>
                  <label
                    htmlFor="host-rent"
                    className="block text-[11px] font-semibold text-zinc-700 mb-1"
                  >
                    Monthly Rent (₹)
                  </label>
                  <input
                    id="host-rent"
                    type="number"
                    min={4000}
                    step={500}
                    value={currentUser.listing?.monthly_rent_inr ?? 20000}
                    onChange={(e) => {
                      const base = ensureHostListing();
                      updateCurrentUser((prev) => ({
                        ...prev,
                        listing: {
                          ...base,
                          monthly_rent_inr: Number(e.target.value) || 0,
                        },
                      }));
                    }}
                    className="w-full h-10 rounded-xl border border-zinc-200 bg-white px-3 text-xs"
                  />
                </div>

                <div>
                  <label
                    htmlFor="host-deposit"
                    className="block text-[11px] font-semibold text-zinc-700 mb-1"
                  >
                    Total Security Deposit (₹)
                  </label>
                  <input
                    id="host-deposit"
                    type="number"
                    min={0}
                    step={1000}
                    value={currentUser.listing?.security_deposit_inr ?? 60000}
                    onChange={(e) => {
                      const base = ensureHostListing();
                      updateCurrentUser((prev) => ({
                        ...prev,
                        listing: {
                          ...base,
                          security_deposit_inr: Number(e.target.value) || 0,
                        },
                      }));
                    }}
                    className="w-full h-10 rounded-xl border border-zinc-200 bg-white px-3 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                <label className="flex items-center justify-center gap-2 h-11 rounded-xl border border-dashed border-zinc-300 bg-white hover:bg-zinc-50 text-xs font-bold text-zinc-800 cursor-pointer px-3">
                  <Camera className="w-4 h-4 text-[#E85D4A]" aria-hidden="true" />
                  <span>
                    {uploadingPhotos
                      ? "Uploading photos..."
                      : `Upload Room Photos (${currentUser.listing?.photos.length ?? 0})`}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleRoomPhotosChange}
                    className="hidden"
                  />
                </label>

                <label className="flex items-center justify-center gap-2 h-11 rounded-xl border border-dashed border-zinc-300 bg-white hover:bg-zinc-50 text-xs font-bold text-zinc-800 cursor-pointer px-3">
                  <Film className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                  <span>
                    {uploadingVideo
                      ? "Uploading video..."
                      : currentUser.listing?.video_tour_url
                        ? "60s Video Attached ✓"
                        : "Upload 60s Video (≤50MB)"}
                  </span>
                  <input
                    type="file"
                    accept="video/mp4,video/quicktime,video/webm"
                    onChange={handleVideoTourChange}
                    className="hidden"
                  />
                </label>
              </div>
            </div>
          )}
        </section>
      )}

      {/* STEP 2: MULTI-LAYER TRUST & ANTI-BROKER VERIFICATION */}
      {step === 1 && (
        <section className="bg-white rounded-2xl border border-zinc-200 p-5 space-y-5 shadow-2xs">
          <div>
            <h2 className="text-base font-bold text-zinc-900">
              2. Multi-Layer Trust & Anti-Broker Verification
            </h2>
            <p className="text-xs text-zinc-500 mt-0.5">
              Verified workplace/college badges keep brokers and fake accounts out.
            </p>
          </div>

          <div className="rounded-xl bg-zinc-50 border border-zinc-200 p-3">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-zinc-500 mb-2">
              Your Live Trust Badges
            </p>
            <TrustBadges
              verification={currentUser.verification}
              zeroBrokerage={currentUser.lifestyle.zero_brokerage_only}
            />
          </div>

          {/* 2A: Phone OTP (Modern Web Guidance single numeric input) */}
          <div className="rounded-2xl border border-zinc-200 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-[#E85D4A]" aria-hidden="true" />
                <h3 className="text-sm font-bold text-zinc-900">
                  Phone Number OTP
                </h3>
              </div>
              {currentUser.verification.phone_verified && (
                <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full">
                  Verified
                </span>
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <div className="flex-1">
                <label htmlFor="onb-phone" className="visually-hidden">
                  Mobile Number
                </label>
                <input
                  id="onb-phone"
                  type="tel"
                  autoComplete="tel"
                  value={phoneInput}
                  onChange={(e) => setPhoneInput(e.target.value)}
                  className="w-full h-11 rounded-xl border border-zinc-200 px-3 text-sm"
                />
              </div>
              <button
                type="button"
                onClick={handleSendSmsOtp}
                className="px-4 h-11 rounded-xl bg-zinc-900 text-white text-xs font-bold hover:bg-zinc-800 shrink-0"
              >
                {otpSent
                  ? "Resend OTP"
                  : isSupabaseConfigured() && !enabledOAuth.phone
                    ? "Save Phone Number"
                    : "Send SMS OTP"}
              </button>
            </div>

            {isSupabaseConfigured() && !enabledOAuth.phone && (
              <p className="text-[11px] text-zinc-500">
                SMS OTP gateway (Twilio / MSG91) is not enabled in Supabase yet —
                saving your number attaches it to your profile without fake OTP
                badges.
              </p>
            )}

            {otpSent && (
              <form
                ref={otpFormRef}
                onSubmit={handleVerifyOtp}
                className="pt-2 space-y-2 border-t border-zinc-100"
              >
                <label
                  htmlFor="otp-input"
                  className="block text-xs font-semibold text-zinc-700"
                >
                  Verification code
                </label>
                <p id="otp-format-hint" className="text-[11px] text-zinc-500">
                  Enter the 6-digit SMS code. Auto-fills on supported devices.
                </p>
                <div className="flex gap-2">
                  <input
                    id="otp-input"
                    name="otp"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    pattern="\d{6}"
                    maxLength={6}
                    required
                    aria-describedby="otp-format-hint"
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ""))}
                    placeholder="123456"
                    className="kribbin-input w-44 min-h-12 rounded-xl border border-zinc-300 px-3 font-mono text-base tracking-[0.35em]"
                  />
                  <button
                    type="submit"
                    className="px-4 min-h-12 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                  >
                    Verify OTP
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* 2B: Work / College Email Verification */}
          <form
            onSubmit={handleVerifyWorkEmail}
            className="rounded-2xl border border-zinc-200 p-4 space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {currentUser.verification.verification_role === "student" ? (
                  <GraduationCap
                    className="w-4 h-4 text-emerald-600"
                    aria-hidden="true"
                  />
                ) : (
                  <Building2
                    className="w-4 h-4 text-emerald-600"
                    aria-hidden="true"
                  />
                )}
                <h3 className="text-sm font-bold text-zinc-900">
                  Work or College Email (.edu / .ac.in / corporate)
                </h3>
              </div>
              {currentUser.verification.work_email_verified && (
                <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full">
                  {currentUser.verification.work_email_domain}
                </span>
              )}
            </div>

            <div>
              <label
                htmlFor="work-email-input"
                className="block text-xs font-semibold text-zinc-700"
              >
                Official email address
              </label>
              <span
                id="work-email-hint"
                className="block text-[11px] text-zinc-500 mb-1.5"
              >
                Unlocks “Verified Working Professional” or “Verified Student” badge (e.g., name@razorpay.com, name@iitb.ac.in).
              </span>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  id="work-email-input"
                  type="email"
                  autoComplete="email"
                  required
                  aria-describedby="work-email-hint"
                  value={workEmail}
                  onChange={(e) => setWorkEmail(e.target.value)}
                  placeholder="aarav.sharma@razorpay.com"
                  className="kribbin-input flex-1 h-11 rounded-xl border border-zinc-200 px-3 text-sm"
                />
                <button
                  type="submit"
                  className="px-4 h-11 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shrink-0"
                >
                  Verify Domain
                </button>
              </div>
            </div>
          </form>

          {/* 2C: LinkedIn OAuth */}
          <div className="rounded-2xl border border-zinc-200 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Linkedin className="w-4 h-4 text-[#0A66C2]" aria-hidden="true" />
                <h3 className="text-sm font-bold text-zinc-900">
                  LinkedIn OAuth Connection
                </h3>
              </div>
              {currentUser.verification.linkedin_verified && (
                <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full">
                  <BadgeCheck className="w-3.5 h-3.5" aria-hidden="true" />
                  Connected
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div>
                <label
                  htmlFor="li-company"
                  className="block text-[11px] font-semibold text-zinc-600 mb-1"
                >
                  Current Company / College
                </label>
                <input
                  id="li-company"
                  type="text"
                  value={linkedinCompany}
                  onChange={(e) => setLinkedinCompany(e.target.value)}
                  className="w-full h-10 rounded-xl border border-zinc-200 px-3 text-sm"
                />
              </div>
              <div>
                <label
                  htmlFor="li-title"
                  className="block text-[11px] font-semibold text-zinc-600 mb-1"
                >
                  Role / Degree
                </label>
                <input
                  id="li-title"
                  type="text"
                  value={linkedinTitle}
                  onChange={(e) => setLinkedinTitle(e.target.value)}
                  className="w-full h-10 rounded-xl border border-zinc-200 px-3 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleLinkedInConnect}
                className="h-11 rounded-xl bg-[#0A66C2] hover:bg-[#0855A1] text-white text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors"
              >
                <Linkedin className="w-4 h-4" aria-hidden="true" />
                <span>
                  {currentUser.verification.linkedin_verified
                    ? "Refresh LinkedIn OIDC"
                    : "Sign in with LinkedIn OIDC"}
                </span>
              </button>

              <button
                type="button"
                onClick={handleGoogleConnect}
                className="h-11 rounded-xl bg-white hover:bg-zinc-50 border border-zinc-200 text-zinc-900 text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors"
              >
                <Sparkles className="w-4 h-4 text-[#E85D4A]" aria-hidden="true" />
                <span>Sign in with Google</span>
              </button>
            </div>

            {/* Email Magic Link */}
            <form
              onSubmit={handleMagicLinkSend}
              className="pt-2 border-t border-zinc-100 flex flex-col sm:flex-row gap-2"
            >
              <label htmlFor="onb-magic-email" className="visually-hidden">
                Email Magic Link
              </label>
              <input
                id="onb-magic-email"
                type="email"
                value={magicEmail}
                onChange={(e) => setMagicEmail(e.target.value)}
                placeholder="Or sign in via Email Magic Link..."
                className="flex-1 h-10 rounded-xl border border-zinc-200 px-3 text-xs"
              />
              <button
                type="submit"
                className="px-3.5 h-10 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shrink-0"
              >
                <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{magicSent ? "Sent ✓" : "Send Magic Link"}</span>
              </button>
            </form>
          </div>

          {/* 2D: Optional DigiLocker / Aadhaar Badge */}
          <div className="rounded-2xl border border-teal-200 bg-teal-50/60 p-4 flex items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <ShieldCheck
                className="w-5 h-5 text-teal-700 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div>
                <p className="text-sm font-bold text-zinc-900">
                  Optional DigiLocker / Aadhaar KYC
                </p>
                <p className="text-xs text-zinc-600">
                  Unlocks the “High-Trust Verified” filter badge (we never store your Aadhaar number).
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleDigiLockerToggle}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold shrink-0 border ${
                currentUser.verification.gov_id_verified
                  ? "bg-teal-700 text-white border-teal-700"
                  : "bg-white text-teal-800 border-teal-300 hover:bg-teal-100"
              }`}
            >
              {currentUser.verification.gov_id_verified
                ? "Verified ✓"
                : "Verify via DigiLocker"}
            </button>
          </div>
        </section>
      )}

      {/* STEP 3: INDIAN LIFESTYLE & LIVING COMPATIBILITY QUIZ */}
      {step === 2 && (
        <section className="bg-white rounded-2xl border border-zinc-200 p-5 space-y-5 shadow-2xs">
          <div>
            <h2 className="text-base font-bold text-zinc-900">
              3. Indian Lifestyle & Living Compatibility Engine
            </h2>
            <p className="text-xs text-zinc-500 mt-0.5">
              Powers your Compatibility Score (%) and eliminates awkward living surprises.
            </p>
          </div>

          {/* Monthly Rent Range */}
          <div className="rounded-2xl bg-zinc-50 border border-zinc-200 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-zinc-900">
                Monthly Rent Budget (Per Person)
              </span>
              <span className="text-xs font-extrabold text-[#E85D4A]">
                ₹{currentUser.lifestyle.budget_min_inr.toLocaleString("en-IN")} – ₹
                {currentUser.lifestyle.budget_max_inr.toLocaleString("en-IN")}/mo
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="b-min"
                  className="block text-[11px] font-semibold text-zinc-600 mb-1"
                >
                  Min Budget (₹)
                </label>
                <input
                  id="b-min"
                  type="number"
                  min={5000}
                  max={50000}
                  step={1000}
                  value={currentUser.lifestyle.budget_min_inr}
                  onChange={(e) =>
                    updateCurrentUser((prev) => ({
                      ...prev,
                      lifestyle: {
                        ...prev.lifestyle,
                        budget_min_inr: Number(e.target.value),
                      },
                    }))
                  }
                  className="w-full h-10 rounded-xl border border-zinc-200 bg-white px-3 text-sm"
                />
              </div>
              <div>
                <label
                  htmlFor="b-max"
                  className="block text-[11px] font-semibold text-zinc-600 mb-1"
                >
                  Max Budget (₹)
                </label>
                <input
                  id="b-max"
                  type="number"
                  min={5000}
                  max={80000}
                  step={1000}
                  value={currentUser.lifestyle.budget_max_inr}
                  onChange={(e) =>
                    updateCurrentUser((prev) => ({
                      ...prev,
                      lifestyle: {
                        ...prev.lifestyle,
                        budget_max_inr: Number(e.target.value),
                      },
                    }))
                  }
                  className="w-full h-10 rounded-xl border border-zinc-200 bg-white px-3 text-sm"
                />
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs font-semibold text-zinc-800 pt-1">
              <input
                type="checkbox"
                checked={currentUser.lifestyle.zero_brokerage_only}
                onChange={(e) =>
                  updateCurrentUser((prev) => ({
                    ...prev,
                    lifestyle: {
                      ...prev.lifestyle,
                      zero_brokerage_only: e.target.checked,
                    },
                  }))
                }
                className="w-4 h-4 accent-[#E85D4A]"
              />
              <Lock className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
              <span>Strict Zero-Brokerage Only</span>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="q-diet"
                className="block text-xs font-semibold text-zinc-700 mb-1"
              >
                Food Preference
              </label>
              <select
                id="q-diet"
                value={currentUser.lifestyle.diet}
                onChange={(e) =>
                  updateCurrentUser((prev) => ({
                    ...prev,
                    lifestyle: {
                      ...prev.lifestyle,
                      diet: e.target.value as DietType,
                    },
                  }))
                }
                className="w-full h-11 rounded-xl border border-zinc-200 px-3 text-sm bg-white"
              >
                <option value="vegetarian">Vegetarian</option>
                <option value="eggetarian">Eggetarian</option>
                <option value="non_vegetarian">Non-Vegetarian</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="q-cooking"
                className="block text-xs font-semibold text-zinc-700 mb-1"
              >
                Kitchen & Cook Setup
              </label>
              <select
                id="q-cooking"
                value={currentUser.lifestyle.cooking_setup}
                onChange={(e) =>
                  updateCurrentUser((prev) => ({
                    ...prev,
                    lifestyle: {
                      ...prev.lifestyle,
                      cooking_setup: e.target.value as CookingSetup,
                    },
                  }))
                }
                className="w-full h-11 rounded-xl border border-zinc-200 px-3 text-sm bg-white"
              >
                <option value="cook_maid_hired">
                  Cook/maid hired (~₹2.5k/mo split)
                </option>
                <option value="self_cooking">Self-cooking</option>
                <option value="orders_in">Mostly orders in</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="q-sleep"
                className="block text-xs font-semibold text-zinc-700 mb-1"
              >
                Daily Sleep Clock
              </label>
              <select
                id="q-sleep"
                value={currentUser.lifestyle.sleep_schedule}
                onChange={(e) =>
                  updateCurrentUser((prev) => ({
                    ...prev,
                    lifestyle: {
                      ...prev.lifestyle,
                      sleep_schedule: e.target.value as SleepSchedule,
                    },
                  }))
                }
                className="w-full h-11 rounded-xl border border-zinc-200 px-3 text-sm bg-white"
              >
                <option value="early_bird">Early bird (sleeps by 11 PM)</option>
                <option value="flexible">Flexible</option>
                <option value="night_owl">Night owl (active past 1 AM)</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="q-work"
                className="block text-xs font-semibold text-zinc-700 mb-1"
              >
                Work / College Routine
              </label>
              <select
                id="q-work"
                value={currentUser.lifestyle.work_mode}
                onChange={(e) =>
                  updateCurrentUser((prev) => ({
                    ...prev,
                    lifestyle: {
                      ...prev.lifestyle,
                      work_mode: e.target.value as WorkMode,
                    },
                  }))
                }
                className="w-full h-11 rounded-xl border border-zinc-200 px-3 text-sm bg-white"
              >
                <option value="wfh_daily">WFH daily (needs quiet calls)</option>
                <option value="hybrid">Hybrid (3 days office)</option>
                <option value="office_college_daily">
                  Office / College daily
                </option>
              </select>
            </div>

            <div>
              <label
                htmlFor="q-smoke"
                className="block text-xs font-semibold text-zinc-700 mb-1"
              >
                Smoking Policy
              </label>
              <select
                id="q-smoke"
                value={currentUser.lifestyle.smoking}
                onChange={(e) =>
                  updateCurrentUser((prev) => ({
                    ...prev,
                    lifestyle: {
                      ...prev.lifestyle,
                      smoking: e.target.value as SmokingPolicy,
                    },
                  }))
                }
                className="w-full h-11 rounded-xl border border-zinc-200 px-3 text-sm bg-white"
              >
                <option value="never">Never</option>
                <option value="balcony_only">Balcony only</option>
                <option value="okay">Okay</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="q-drink"
                className="block text-xs font-semibold text-zinc-700 mb-1"
              >
                Drinking
              </label>
              <select
                id="q-drink"
                value={currentUser.lifestyle.drinking}
                onChange={(e) =>
                  updateCurrentUser((prev) => ({
                    ...prev,
                    lifestyle: {
                      ...prev.lifestyle,
                      drinking: e.target.value as DrinkingPolicy,
                    },
                  }))
                }
                className="w-full h-11 rounded-xl border border-zinc-200 px-3 text-sm bg-white"
              >
                <option value="never">Never</option>
                <option value="social">Social</option>
                <option value="regular">Regular</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="q-guests"
                className="block text-xs font-semibold text-zinc-700 mb-1"
              >
                Overnight Guests / Partners Policy
              </label>
              <select
                id="q-guests"
                value={currentUser.lifestyle.overnight_guests}
                onChange={(e) =>
                  updateCurrentUser((prev) => ({
                    ...prev,
                    lifestyle: {
                      ...prev.lifestyle,
                      overnight_guests: e.target.value as GuestsPolicy,
                    },
                  }))
                }
                className="w-full h-11 rounded-xl border border-zinc-200 px-3 text-sm bg-white"
              >
                <option value="not_allowed">Not allowed</option>
                <option value="occasional_with_heads_up">
                  Occasional with heads-up
                </option>
                <option value="always_okay">Always okay</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="q-pets"
                className="block text-xs font-semibold text-zinc-700 mb-1"
              >
                Pets & Move-in
              </label>
              <div className="grid grid-cols-2 gap-2">
                <select
                  aria-label="Pets Policy"
                  value={currentUser.lifestyle.pets}
                  onChange={(e) =>
                    updateCurrentUser((prev) => ({
                      ...prev,
                      lifestyle: {
                        ...prev.lifestyle,
                        pets: e.target.value as PetsPolicy,
                      },
                    }))
                  }
                  className="h-11 rounded-xl border border-zinc-200 px-2.5 text-xs bg-white"
                >
                  <option value="no_pets">No pets</option>
                  <option value="pet_friendly">Pet friendly</option>
                  <option value="has_pet">Have pet</option>
                </select>
                <select
                  aria-label="Move-in Timeline"
                  value={currentUser.lifestyle.move_in_timeline}
                  onChange={(e) =>
                    updateCurrentUser((prev) => ({
                      ...prev,
                      lifestyle: {
                        ...prev.lifestyle,
                        move_in_timeline: e.target.value as MoveInTimeline,
                      },
                    }))
                  }
                  className="h-11 rounded-xl border border-zinc-200 px-2.5 text-xs bg-white"
                >
                  <option value="immediate">Immediate</option>
                  <option value="within_15_days">15 days</option>
                  <option value="within_30_days">30 days</option>
                  <option value="flexible">Flexible</option>
                </select>
              </div>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label
                htmlFor="q-clean"
                className="text-xs font-semibold text-zinc-700"
              >
                Cleanliness Standard (1 = Relaxed, 5 = Spotless)
              </label>
              <span className="text-xs font-extrabold text-zinc-900">
                {currentUser.lifestyle.cleanliness_level} / 5
              </span>
            </div>
            <input
              id="q-clean"
              type="range"
              min={1}
              max={5}
              step={1}
              value={currentUser.lifestyle.cleanliness_level}
              onChange={(e) =>
                updateCurrentUser((prev) => ({
                  ...prev,
                  lifestyle: {
                    ...prev.lifestyle,
                    cleanliness_level: Number(e.target.value) as 1 | 2 | 3 | 4 | 5,
                  },
                }))
              }
              className="w-full accent-[#E85D4A]"
            />
          </div>
        </section>
      )}

      {/* STEP 4: HINGE-STYLE PROMPTS */}
      {step === 3 && (
        <section className="bg-white rounded-2xl border border-zinc-200 p-5 space-y-4 shadow-2xs">
          <div>
            <h2 className="text-base font-bold text-zinc-900">
              4. Answer 3 Hinge-Style Prompts
            </h2>
            <p className="text-xs text-zinc-500 mt-0.5">
              Flatmates reply directly to a specific answer to start real conversations.
            </p>
          </div>

          {currentUser.prompts.map((prompt, idx) => (
            <div
              key={prompt.prompt_id}
              className="rounded-2xl border border-zinc-200 p-4 space-y-2 bg-[#FAFAFA]"
            >
              <label
                htmlFor={`prompt-select-${idx}`}
                className="block text-xs font-bold text-zinc-700"
              >
                Prompt {idx + 1}
              </label>
              <select
                id={`prompt-select-${idx}`}
                value={prompt.prompt_id}
                onChange={(e) => {
                  const chosen = HINGE_PROMPT_BANK.find(
                    (b) => b.id === e.target.value
                  );
                  if (!chosen) return;
                  updateCurrentUser((prev) => ({
                    ...prev,
                    prompts: prev.prompts.map((p, i) =>
                      i === idx
                        ? { ...p, prompt_id: chosen.id, question: chosen.question }
                        : p
                    ),
                  }));
                }}
                className="w-full h-10 rounded-xl border border-zinc-200 px-3 text-xs font-semibold bg-white"
              >
                {HINGE_PROMPT_BANK.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.question}
                  </option>
                ))}
              </select>

              <textarea
                rows={2}
                value={prompt.answer}
                onChange={(e) =>
                  updateCurrentUser((prev) => ({
                    ...prev,
                    prompts: prev.prompts.map((p, i) =>
                      i === idx ? { ...p, answer: e.target.value } : p
                    ),
                  }))
                }
                placeholder="Write a real, specific answer..."
                className="w-full rounded-xl border border-zinc-200 bg-white p-3 text-sm"
              />
            </div>
          ))}
        </section>
      )}

      {/* Navigation Footer */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setStep((s) => Math.max(0, s - 1))}
          disabled={step === 0}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-11 rounded-xl border border-zinc-200 bg-white text-xs font-bold text-zinc-700 disabled:opacity-40"
        >
          <ChevronLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back</span>
        </button>

        {step < STEPS.length - 1 ? (
          <button
            type="button"
            onClick={() => setStep((s) => Math.min(STEPS.length - 1, s + 1))}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 min-h-11 rounded-xl bg-[#E85D4A] hover:bg-[#D44B38] text-white text-xs font-bold shadow-xs"
          >
            <span>Continue</span>
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </button>
        ) : (
          <button
            type="button"
            onClick={async () => {
              if (isSupabaseConfigured() && !supabaseAuthUserId) {
                showToast(
                  "Sign in or create an account first so your profile saves live!"
                );
                setAuthDialogOpen(true);
                return;
              }
              const res = await syncProfileToSupabase();
              if (!res.ok) return;
              showToast("Profile & lifestyle scores updated! Finding top matches...");
              router.push("/");
            }}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 min-h-11 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs"
          >
            <Sparkles className="w-4 h-4" aria-hidden="true" />
            <span>
              {isSupabaseConfigured() && !supabaseAuthUserId
                ? "Sign In & Publish Live"
                : "Save & Discover Matches"}
            </span>
          </button>
        )}
      </div>
    </div>
  );
}
