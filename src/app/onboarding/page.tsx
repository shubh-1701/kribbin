import React, { Suspense } from "react";
import { AppShell } from "@/components/AppShell";
import { OnboardingFlow } from "@/components/onboarding/OnboardingFlow";

export default function OnboardingPage() {
  return (
    <AppShell>
      <Suspense
        fallback={
          <div className="max-w-2xl mx-auto p-6 bg-white rounded-2xl border border-zinc-200 text-sm text-zinc-500">
            Loading onboarding quiz...
          </div>
        }
      >
        <OnboardingFlow />
      </Suspense>
    </AppShell>
  );
}
