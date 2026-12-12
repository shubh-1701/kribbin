# Kribbin — Verified Flat & Flatmate Matching Platform (India)

Kribbin ("Hinge for flatmates") is a mobile-first, full-stack Next.js application built for students and young working professionals across Bengaluru, Mumbai, Delhi NCR, Pune, Hyderabad, and Indore.

## Key Features & Deliverables

1. **PostgreSQL / Supabase Database Schema** ([001_kribbin_schema.sql](supabase/migrations/001_kribbin_schema.sql))
   - `profiles`, `listings`, `swipes`, `matches`, `messages`, `squads`, `squad_members`, `squad_messages`, `squad_shortlists`, and `squad_shortlist_comments`.
   - Atomic SQL functions `expire_stale_listings()` and `renew_listing_pulse()`, Row Level Security (RLS), Realtime publications, and `listing-media` Storage bucket & policies.

2. **Weighted Compatibility Score Engine** ([src/lib/compatibility.ts](src/lib/compatibility.ts))
   - Calculates a weighted `0–100%` score across **Budget & Zero-Brokerage (25%)**, **Food & Kitchen Setup (20%)**, **Work & Daily Routine (20%)**, **Smoking & Drinking (20%)**, and **Cleanliness & House Rules (15%)**.

3. **7-Day Auto-Expiry Pulse & 1-Tap Renewal**
   - Scheduled Supabase Edge Function: [supabase/functions/expire-listings/index.ts](supabase/functions/expire-listings/index.ts)
   - Next.js Cron endpoint: `POST /api/cron/expire-listings`
   - 1-Tap Renewal endpoint: `POST /api/listings/[id]/renew`
   - In-app 7-Day Listing Pulse banner: [src/components/ListingPulseBanner.tsx](src/components/ListingPulseBanner.tsx)

4. **Responsive Mobile-First UI**
   - **Discover Feed** (`/`): Framer Motion swipeable cards, Compatibility Breakdown modal, 60s Video Tour toggle, Hinge-style interactive prompt icebreakers, and Advanced Filters modal.
   - **Onboarding & Trust Quiz** (`/onboarding`): Mode A (Host) vs Mode B (Seeker), single-input `one-time-code` Phone OTP, `.edu`/`.ac.in`/corporate email verification, LinkedIn OAuth, DigiLocker/Aadhaar badge, Indian Lifestyle Quiz, and 3 Hinge prompts.
   - **Team Up Mode** (`/team-up`): Form 2–3 person Flat-Hunt Squads with pooled budget, interactive Commute Radar map, and joint host pitching.
   - **Real-Time Matches & Chat** (`/matches`): Prompt-seeded conversations + in-chat **Schedule Flat Visit / Video Tour** widget.
   - **Shareable WhatsApp Cards & `@vercel/og` Images** (`/card/[id]` + `/api/og/[id]`): Dynamic Open Graph card previews with a *"Check Your Compatibility Score"* onboarding funnel.

## Local Development

```bash
cp .env.example .env.local
npm install
npm run dev
```

Runs out of the box in rich demo mode without Supabase credentials; add `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` in `.env.local` to connect live PostgreSQL, LinkedIn OAuth, and Realtime chat.
