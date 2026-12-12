-- ============================================================================
-- Kribbin: Complete Supabase PostgreSQL Schema, RLS, Realtime & Storage
-- Run this file once in the Supabase SQL Editor.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. PROFILES
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username TEXT UNIQUE,
  full_name TEXT NOT NULL,
  age INT CHECK (age IS NULL OR (age BETWEEN 18 AND 65)),
  gender TEXT,
  hometown TEXT,
  city TEXT,
  locality TEXT,
  bio TEXT DEFAULT '',
  avatar_url TEXT,
  mode TEXT NOT NULL DEFAULT 'seeker' CHECK (mode IN ('host', 'seeker')),
  company_or_college TEXT,
  job_title TEXT,
  is_work_verified BOOLEAN NOT NULL DEFAULT FALSE,
  is_linkedin_verified BOOLEAN NOT NULL DEFAULT FALSE,
  is_digilocker_verified BOOLEAN NOT NULL DEFAULT FALSE,
  -- Stores budget_min, budget_max, diet, cooking_setup, sleep_schedule, work_mode,
  -- smoking, drinking, guests_policy, pets, cleanliness_score, move_in_timeline
  lifestyle JSONB NOT NULL DEFAULT '{}'::jsonb,
  -- Array of 3 { prompt_id, question, answer } Hinge-style prompts
  prompts JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_profiles_city_mode ON public.profiles (city, mode);
CREATE INDEX IF NOT EXISTS idx_profiles_username ON public.profiles (username);

-- ----------------------------------------------------------------------------
-- 2. LISTINGS (Vacant Rooms / Flats with 7-Day Pulse Tracking)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.listings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  host_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  bhk_type TEXT,
  room_type TEXT,
  locality TEXT,
  city TEXT,
  landmark TEXT,
  monthly_rent INT NOT NULL CHECK (monthly_rent >= 0),
  maid_cook_split INT NOT NULL DEFAULT 0,
  utilities_est INT NOT NULL DEFAULT 0,
  security_deposit INT NOT NULL DEFAULT 0,
  deposit_split_count INT NOT NULL DEFAULT 2 CHECK (deposit_split_count >= 1),
  setup_cost INT NOT NULL DEFAULT 0,
  lock_in_months INT NOT NULL DEFAULT 3,
  zero_brokerage BOOLEAN NOT NULL DEFAULT TRUE,
  move_in_date DATE,
  amenities TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  logistics TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  photo_urls TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  video_tour_url TEXT,
  video_duration_sec INT CHECK (video_duration_sec IS NULL OR video_duration_sec <= 60),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'expired', 'paused')),
  last_verified_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '7 days'),
  renewal_token UUID NOT NULL DEFAULT gen_random_uuid(),
  renewal_reminder_sent_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_listings_status_city ON public.listings (status, city, monthly_rent);
CREATE INDEX IF NOT EXISTS idx_listings_expiry ON public.listings (status, expires_at);
CREATE INDEX IF NOT EXISTS idx_listings_host ON public.listings (host_id);

-- ----------------------------------------------------------------------------
-- 3. SWIPES (Likes / Passes with Prompt & Photo Icebreakers)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.swipes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  swiper_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  target_user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  listing_id UUID REFERENCES public.listings(id) ON DELETE SET NULL,
  action TEXT NOT NULL CHECK (action IN ('like', 'pass')),
  liked_target_type TEXT CHECK (liked_target_type IS NULL OR liked_target_type IN ('profile', 'prompt', 'photo', 'listing')),
  liked_target_ref TEXT,
  icebreaker_note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (swiper_id <> target_user_id),
  UNIQUE (swiper_id, target_user_id)
);

CREATE INDEX IF NOT EXISTS idx_swipes_target ON public.swipes (target_user_id, action);

-- ----------------------------------------------------------------------------
-- 4. MATCHES & REAL-TIME CHAT MESSAGES (with 2-Slot Visit Cards & Checklist)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.matches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_a_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  user_b_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  listing_id UUID REFERENCES public.listings(id) ON DELETE SET NULL,
  compatibility_score INT CHECK (compatibility_score IS NULL OR (compatibility_score BETWEEN 0 AND 100)),
  seed_prompt_question TEXT,
  seed_prompt_answer TEXT,
  seed_icebreaker_note TEXT,
  move_in_checklist JSONB NOT NULL DEFAULT '[]'::jsonb,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'archived', 'blocked')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_message_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_a_id, user_b_id)
);

CREATE TABLE IF NOT EXISTS public.messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  match_id UUID NOT NULL REFERENCES public.matches(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  message_type TEXT NOT NULL DEFAULT 'text' CHECK (
    message_type IN ('text', 'icebreaker_seed', 'visit_request', 'visit_invite', 'visit_confirmed', 'system')
  ),
  body TEXT NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_messages_match_created ON public.messages (match_id, created_at ASC);

-- ----------------------------------------------------------------------------
-- 5. TEAM-UP SQUADS & COLLABORATIVE FLAT SHORTLIST BOARD
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.squads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  creator_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  squad_name TEXT NOT NULL,
  tagline TEXT NOT NULL,
  city TEXT NOT NULL,
  target_localities TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  target_bhk TEXT NOT NULL DEFAULT '2BHK',
  combined_budget INT NOT NULL CHECK (combined_budget >= 10000),
  max_members INT NOT NULL DEFAULT 3 CHECK (max_members BETWEEN 2 AND 3),
  move_in_timeline TEXT NOT NULL DEFAULT 'within_30_days',
  target_move_in_date TEXT,
  status TEXT NOT NULL DEFAULT 'forming' CHECK (status IN ('forming', 'active', 'matched', 'archived')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.squad_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  squad_id UUID NOT NULL REFERENCES public.squads(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('leader', 'member')),
  budget_contribution INT NOT NULL DEFAULT 15000,
  status TEXT NOT NULL DEFAULT 'accepted' CHECK (status IN ('invited', 'accepted', 'left')),
  joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (squad_id, user_id)
);

CREATE TABLE IF NOT EXISTS public.squad_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  squad_id UUID NOT NULL REFERENCES public.squads(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  body TEXT NOT NULL,
  is_system BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_squad_messages_squad ON public.squad_messages (squad_id, created_at ASC);

CREATE TABLE IF NOT EXISTS public.shortlisted_flats (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  squad_id UUID NOT NULL REFERENCES public.squads(id) ON DELETE CASCADE,
  added_by_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  locality TEXT NOT NULL,
  link_url TEXT,
  total_rent INT NOT NULL CHECK (total_rent >= 4000),
  listing_source TEXT NOT NULL DEFAULT 'owner' CHECK (listing_source IN ('owner', 'broker')),
  status TEXT NOT NULL DEFAULT 'to_visit' CHECK (status IN ('to_visit', 'visited', 'top_pick')),
  upvotes UUID[] NOT NULL DEFAULT ARRAY[]::UUID[],
  downvotes UUID[] NOT NULL DEFAULT ARRAY[]::UUID[],
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.squad_shortlist_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  flat_id UUID NOT NULL REFERENCES public.shortlisted_flats(id) ON DELETE CASCADE,
  author_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  body TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 6. 7-DAY AUTO-EXPIRY & 1-TAP RENEWAL FUNCTIONS
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.sync_listing_expiry()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF TG_OP = 'INSERT' OR NEW.last_verified_at IS DISTINCT FROM OLD.last_verified_at THEN
    NEW.expires_at := NEW.last_verified_at + INTERVAL '7 days';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_listing_expiry ON public.listings;
CREATE TRIGGER trg_sync_listing_expiry
BEFORE INSERT OR UPDATE ON public.listings
FOR EACH ROW
EXECUTE FUNCTION public.sync_listing_expiry();

CREATE OR REPLACE FUNCTION public.expire_stale_listings()
RETURNS TABLE(expired_count INTEGER, reminder_candidates INTEGER)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_expired INTEGER := 0;
  v_reminders INTEGER := 0;
BEGIN
  WITH expired_rows AS (
    UPDATE public.listings
    SET status = 'expired'
    WHERE status = 'active'
      AND last_verified_at <= NOW() - INTERVAL '7 days'
    RETURNING id
  )
  SELECT COUNT(*) INTO v_expired FROM expired_rows;

  WITH reminder_rows AS (
    UPDATE public.listings
    SET renewal_reminder_sent_at = NOW()
    WHERE status = 'active'
      AND expires_at <= NOW() + INTERVAL '24 hours'
      AND (renewal_reminder_sent_at IS NULL OR renewal_reminder_sent_at < last_verified_at)
    RETURNING id
  )
  SELECT COUNT(*) INTO v_reminders FROM reminder_rows;

  RETURN QUERY SELECT v_expired, v_reminders;
END;
$$;

CREATE OR REPLACE FUNCTION public.renew_listing_pulse(
  p_listing_id UUID,
  p_user_id UUID DEFAULT NULL,
  p_renewal_token UUID DEFAULT NULL
)
RETURNS public.listings
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_updated public.listings;
BEGIN
  UPDATE public.listings
  SET status = 'active',
      last_verified_at = NOW(),
      expires_at = NOW() + INTERVAL '7 days',
      renewal_reminder_sent_at = NULL,
      renewal_token = gen_random_uuid()
  WHERE id = p_listing_id
    AND (
      (p_user_id IS NOT NULL AND host_id = p_user_id)
      OR (p_renewal_token IS NOT NULL AND renewal_token = p_renewal_token)
    )
  RETURNING * INTO v_updated;

  IF v_updated.id IS NULL THEN
    RAISE EXCEPTION 'Listing not found or unauthorized renewal';
  END IF;

  RETURN v_updated;
END;
$$;

-- Auto-create match when two users mutually like each other
CREATE OR REPLACE FUNCTION public.handle_mutual_swipe()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_reciprocal public.swipes;
  v_user_a UUID;
  v_user_b UUID;
  v_match_id UUID;
BEGIN
  IF NEW.action <> 'like' THEN
    RETURN NEW;
  END IF;

  SELECT * INTO v_reciprocal
  FROM public.swipes
  WHERE swiper_id = NEW.target_user_id
    AND target_user_id = NEW.swiper_id
    AND action = 'like'
  LIMIT 1;

  IF v_reciprocal.id IS NOT NULL THEN
    IF NEW.swiper_id < NEW.target_user_id THEN
      v_user_a := NEW.swiper_id;
      v_user_b := NEW.target_user_id;
    ELSE
      v_user_a := NEW.target_user_id;
      v_user_b := NEW.swiper_id;
    END IF;

    INSERT INTO public.matches (
      user_a_id,
      user_b_id,
      listing_id,
      seed_prompt_question,
      seed_icebreaker_note
    )
    VALUES (
      v_user_a,
      v_user_b,
      COALESCE(NEW.listing_id, v_reciprocal.listing_id),
      NEW.liked_target_ref,
      NEW.icebreaker_note
    )
    ON CONFLICT (user_a_id, user_b_id) DO NOTHING
    RETURNING id INTO v_match_id;

    IF v_match_id IS NOT NULL AND NEW.icebreaker_note IS NOT NULL THEN
      INSERT INTO public.messages (match_id, sender_id, message_type, body)
      VALUES (v_match_id, NEW.swiper_id, 'icebreaker_seed', NEW.icebreaker_note);
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_handle_mutual_swipe ON public.swipes;
CREATE TRIGGER trg_handle_mutual_swipe
AFTER INSERT OR UPDATE ON public.swipes
FOR EACH ROW
EXECUTE FUNCTION public.handle_mutual_swipe();

-- ----------------------------------------------------------------------------
-- 7. ROW-LEVEL SECURITY (RLS) POLICIES
-- ----------------------------------------------------------------------------
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.listings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.swipes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.squads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.squad_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.squad_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shortlisted_flats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.squad_shortlist_comments ENABLE ROW LEVEL SECURITY;

-- Profiles: public read for discovery & /card/[id], self-write
CREATE POLICY "Profiles are publicly readable"
  ON public.profiles FOR SELECT USING (TRUE);
CREATE POLICY "Users insert own profile"
  ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "Users update own profile"
  ON public.profiles FOR UPDATE USING (auth.uid() = id);

-- Listings: active listings publicly readable, host manages own listings
CREATE POLICY "Active listings readable by everyone"
  ON public.listings FOR SELECT USING (status = 'active' OR auth.uid() = host_id);
CREATE POLICY "Hosts manage own listings"
  ON public.listings FOR ALL USING (auth.uid() = host_id) WITH CHECK (auth.uid() = host_id);

-- Swipes: participants read/write their own swipes
CREATE POLICY "Users manage own swipes"
  ON public.swipes FOR ALL
  USING (auth.uid() = swiper_id OR auth.uid() = target_user_id)
  WITH CHECK (auth.uid() = swiper_id);

-- Matches & Messages: only match participants
CREATE POLICY "Participants view matches"
  ON public.matches FOR SELECT
  USING (auth.uid() = user_a_id OR auth.uid() = user_b_id);
CREATE POLICY "Participants update match checklist"
  ON public.matches FOR UPDATE
  USING (auth.uid() = user_a_id OR auth.uid() = user_b_id);
CREATE POLICY "Authenticated users create matches"
  ON public.matches FOR INSERT
  WITH CHECK (auth.uid() = user_a_id OR auth.uid() = user_b_id);

CREATE POLICY "Match participants read messages"
  ON public.messages FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.matches m
      WHERE m.id = messages.match_id
        AND (m.user_a_id = auth.uid() OR m.user_b_id = auth.uid())
    )
  );
CREATE POLICY "Match participants send messages"
  ON public.messages FOR INSERT
  WITH CHECK (
    auth.uid() = sender_id AND EXISTS (
      SELECT 1 FROM public.matches m
      WHERE m.id = messages.match_id
        AND (m.user_a_id = auth.uid() OR m.user_b_id = auth.uid())
    )
  );

CREATE POLICY "Match participants update messages"
  ON public.messages FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.matches m
      WHERE m.id = messages.match_id
        AND (m.user_a_id = auth.uid() OR m.user_b_id = auth.uid())
    )
  );
-- Squads & Members
CREATE POLICY "Squads readable by everyone"
  ON public.squads FOR SELECT USING (TRUE);
CREATE POLICY "Creators manage squads"
  ON public.squads FOR ALL USING (auth.uid() = creator_id) WITH CHECK (auth.uid() = creator_id);

CREATE POLICY "Squad members readable by everyone"
  ON public.squad_members FOR SELECT USING (TRUE);
CREATE POLICY "Users manage own squad membership"
  ON public.squad_members FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Squad Workspace (Chat & Shortlist Board): accepted squad members only
CREATE POLICY "Squad members access group chat"
  ON public.squad_messages FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.squad_members sm
      WHERE sm.squad_id = squad_messages.squad_id
        AND sm.user_id = auth.uid()
        AND sm.status = 'accepted'
    )
  )
  WITH CHECK (
    auth.uid() = sender_id AND EXISTS (
      SELECT 1 FROM public.squad_members sm
      WHERE sm.squad_id = squad_messages.squad_id
        AND sm.user_id = auth.uid()
        AND sm.status = 'accepted'
    )
  );

CREATE POLICY "Squad members manage shortlisted flats"
  ON public.shortlisted_flats FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.squad_members sm
      WHERE sm.squad_id = shortlisted_flats.squad_id
        AND sm.user_id = auth.uid()
        AND sm.status = 'accepted'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.squad_members sm
      WHERE sm.squad_id = shortlisted_flats.squad_id
        AND sm.user_id = auth.uid()
        AND sm.status = 'accepted'
    )
  );

CREATE POLICY "Squad members comment on shortlists"
  ON public.squad_shortlist_comments FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.shortlisted_flats sl
      JOIN public.squad_members sm ON sm.squad_id = sl.squad_id
      WHERE sl.id = squad_shortlist_comments.flat_id
        AND sm.user_id = auth.uid()
        AND sm.status = 'accepted'
    )
  )
  WITH CHECK (
    auth.uid() = author_id AND EXISTS (
      SELECT 1 FROM public.shortlisted_flats sl
      JOIN public.squad_members sm ON sm.squad_id = sl.squad_id
      WHERE sl.id = squad_shortlist_comments.flat_id
        AND sm.user_id = auth.uid()
        AND sm.status = 'accepted'
    )
  );

-- ----------------------------------------------------------------------------
-- 8. REALTIME PUBLICATIONS
-- ----------------------------------------------------------------------------
ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
ALTER PUBLICATION supabase_realtime ADD TABLE public.matches;
ALTER PUBLICATION supabase_realtime ADD TABLE public.listings;
ALTER PUBLICATION supabase_realtime ADD TABLE public.squad_messages;
ALTER PUBLICATION supabase_realtime ADD TABLE public.shortlisted_flats;
ALTER PUBLICATION supabase_realtime ADD TABLE public.squad_shortlist_comments;

-- ----------------------------------------------------------------------------
-- 9. STORAGE BUCKETS & POLICIES (`room-photos` & `video-tours`)
-- ----------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public)
VALUES
  ('room-photos', 'room-photos', TRUE),
  ('video-tours', 'video-tours', TRUE)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Public read access for room-photos and video-tours"
  ON storage.objects FOR SELECT
  USING (bucket_id IN ('room-photos', 'video-tours'));

CREATE POLICY "Authenticated users upload own room media"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id IN ('room-photos', 'video-tours')
    AND auth.role() = 'authenticated'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "Users delete own room media"
  ON storage.objects FOR DELETE
  USING (
    bucket_id IN ('room-photos', 'video-tours')
    AND (storage.foldername(name))[1] = auth.uid()::text
  );
