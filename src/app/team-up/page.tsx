import React, { Suspense } from "react";
import { AppShell } from "@/components/AppShell";
import { TeamUpBoard } from "@/components/team-up/TeamUpBoard";

export default function TeamUpPage() {
  return (
    <AppShell>
      <Suspense
        fallback={
          <div className="max-w-3xl mx-auto p-6 bg-white rounded-2xl border border-zinc-200 text-sm text-zinc-500">
            Loading Team Up squads...
          </div>
        }
      >
        <TeamUpBoard />
      </Suspense>
    </AppShell>
  );
}
