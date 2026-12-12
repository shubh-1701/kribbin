-- ============================================================================
-- Kribbin Migration 002: Schema/Table Grants & RLS Update Policies
-- Fixes "permission denied for table profiles" for authenticated/anon roles
-- and ensures squad budget updates work for joining members.
-- ============================================================================

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

GRANT SELECT ON
  public.profiles,
  public.listings,
  public.squads,
  public.squad_members,
  public.shortlisted_flats
TO anon;

GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO service_role;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated, service_role;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO anon, authenticated, service_role;

DROP POLICY IF EXISTS "Users update own profile" ON public.profiles;
CREATE POLICY "Users update own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Squad members update squad summary" ON public.squads;
CREATE POLICY "Squad members update squad summary"
  ON public.squads FOR UPDATE
  USING (
    auth.uid() = creator_id
    OR EXISTS (
      SELECT 1 FROM public.squad_members sm
      WHERE sm.squad_id = squads.id AND sm.user_id = auth.uid()
    )
  )
  WITH CHECK (
    auth.uid() = creator_id
    OR EXISTS (
      SELECT 1 FROM public.squad_members sm
      WHERE sm.squad_id = squads.id AND sm.user_id = auth.uid()
    )
  );
