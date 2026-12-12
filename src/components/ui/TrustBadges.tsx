"use client";

import React from "react";
import {
  BadgeCheck,
  Building2,
  GraduationCap,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import type { VerificationStatus } from "@/types/kribbin";

interface TrustBadgesProps {
  verification: VerificationStatus;
  zeroBrokerage?: boolean;
  compact?: boolean;
}

export function TrustBadges({
  verification,
  zeroBrokerage = false,
  compact = false,
}: TrustBadgesProps) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {verification.linkedin_verified && (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/80">
          <BadgeCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>
            {verification.linkedin_company_or_college ?? "LinkedIn Verified"}
            {!compact && verification.linkedin_job_title
              ? ` · ${verification.linkedin_job_title}`
              : ""}
          </span>
        </span>
      )}

      {verification.work_email_verified && (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-50/70 text-emerald-800 border border-emerald-200/70">
          {verification.verification_role === "student" ? (
            <GraduationCap className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          ) : (
            <Building2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          )}
          <span>
            {verification.verification_role === "student"
              ? "Verified Student"
              : "Verified Pro"}
          </span>
        </span>
      )}

      {verification.gov_id_verified && (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-teal-50 text-teal-800 border border-teal-200">
          <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>
            High-Trust{" "}
            {verification.gov_id_provider === "aadhaar" ? "Aadhaar" : "DigiLocker"}
          </span>
        </span>
      )}

      {!compact && verification.linkedin_mutual_count > 0 && (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-zinc-100 text-zinc-700">
          <Users className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{verification.linkedin_mutual_count} LinkedIn mutuals</span>
        </span>
      )}

      {zeroBrokerage && (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-[#FFF1EF] text-[#C84331] border border-[#F9C6BE]">
          <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Zero Brokerage</span>
        </span>
      )}
    </div>
  );
}
