-- ============================================================================
-- РУХ ПДР — Security Hardening Migration for Supabase RLS, Grants & Admin RPCs
-- Project: rukh-pdr (PostgreSQL 17 / Supabase)
-- Purpose:
--   1. Enforce least-privilege table grants (revoke all anon + TRUNCATE/write
--      privileges on public.user_profiles, public.user_pdr_state, public.admin_audit_logs).
--   2. Enable & FORCE Row Level Security (RLS) on all three public tables.
--   3. Move admin verification into private.is_rukh_admin() checking server-controlled
--      auth.users.email_confirmed_at & raw_app_meta_data->>'provider' = 'google'
--      instead of user-editable JWT user_metadata->>'email_verified'.
--   4. Revoke PUBLIC and anon EXECUTE grants on all public RPC / trigger functions.
--   5. Ensure admin_list_users() and admin_moderate_user() enforce server-side
--      private.is_rukh_admin() checks (42501 Forbidden for non-admin users).
-- ============================================================================

BEGIN;

-- 1. Ensure private schema exists and authenticated role can call helper functions
CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC, anon;
GRANT USAGE ON SCHEMA private TO authenticated;

-- 2. Server-authoritative admin check (never trusts user-editable user_metadata)
CREATE OR REPLACE FUNCTION private.is_rukh_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM auth.users u
    WHERE u.id = (SELECT auth.uid())
      AND u.deleted_at IS NULL
      AND u.email_confirmed_at IS NOT NULL
      AND lower(coalesce(u.email, '')) = 'voroncakvasil724@gmail.com'
      AND coalesce(u.raw_app_meta_data ->> 'provider', '') = 'google'
      AND coalesce((SELECT auth.jwt() -> 'app_metadata' ->> 'provider'), '') = 'google'
  );
$$;

REVOKE ALL ON FUNCTION private.is_rukh_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.is_rukh_admin() TO authenticated;

-- Keep public.is_rukh_admin() as a thin authenticated-only wrapper for backward compatibility
CREATE OR REPLACE FUNCTION public.is_rukh_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = ''
AS $$
  SELECT private.is_rukh_admin();
$$;

REVOKE ALL ON FUNCTION public.is_rukh_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_rukh_admin() TO authenticated;

-- 3. Revoke excessive default table grants (especially anon:* and *:TRUNCATE)
REVOKE ALL ON TABLE public.user_profiles FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.user_pdr_state FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.admin_audit_logs FROM PUBLIC, anon, authenticated;

-- Grant strictly minimum privileges required by PostgREST + RLS
GRANT SELECT ON TABLE public.user_profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.user_pdr_state TO authenticated;
GRANT SELECT ON TABLE public.admin_audit_logs TO authenticated;

-- 4. Enable & FORCE Row Level Security on all user/admin tables
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_profiles FORCE ROW LEVEL SECURITY;

ALTER TABLE public.user_pdr_state ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_pdr_state FORCE ROW LEVEL SECURITY;

ALTER TABLE public.admin_audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_audit_logs FORCE ROW LEVEL SECURITY;

-- 5. Recreate explicit least-privilege RLS policies referencing private.is_rukh_admin()
DROP POLICY IF EXISTS "Users or admin can view profiles" ON public.user_profiles;
CREATE POLICY "Users or admin can view profiles"
  ON public.user_profiles
  FOR SELECT
  TO authenticated
  USING (((SELECT auth.uid()) = user_id) OR private.is_rukh_admin());

DROP POLICY IF EXISTS "Users or admin can view PDR state" ON public.user_pdr_state;
CREATE POLICY "Users or admin can view PDR state"
  ON public.user_pdr_state
  FOR SELECT
  TO authenticated
  USING (((SELECT auth.uid()) = user_id) OR private.is_rukh_admin());

DROP POLICY IF EXISTS "Active users can insert their own PDR state" ON public.user_pdr_state;
CREATE POLICY "Active users can insert their own PDR state"
  ON public.user_pdr_state
  FOR INSERT
  TO authenticated
  WITH CHECK (
    ((SELECT auth.uid()) = user_id)
    AND (NOT private.is_current_user_blocked())
  );

DROP POLICY IF EXISTS "Active users can update their own PDR state" ON public.user_pdr_state;
CREATE POLICY "Active users can update their own PDR state"
  ON public.user_pdr_state
  FOR UPDATE
  TO authenticated
  USING (
    ((SELECT auth.uid()) = user_id)
    AND (NOT private.is_current_user_blocked())
  )
  WITH CHECK (
    ((SELECT auth.uid()) = user_id)
    AND (NOT private.is_current_user_blocked())
  );

DROP POLICY IF EXISTS "Admin can delete PDR state" ON public.user_pdr_state;
CREATE POLICY "Admin can delete PDR state"
  ON public.user_pdr_state
  FOR DELETE
  TO authenticated
  USING (private.is_rukh_admin());

DROP POLICY IF EXISTS "Only admin can read audit logs" ON public.admin_audit_logs;
CREATE POLICY "Only admin can read audit logs"
  ON public.admin_audit_logs
  FOR SELECT
  TO authenticated
  USING (private.is_rukh_admin());

-- 6. Revoke unnecessary PUBLIC / anon EXECUTE grants on trigger & RPC functions
REVOKE ALL ON FUNCTION public.set_user_pdr_state_updated_at() FROM PUBLIC, anon, authenticated;

REVOKE ALL ON FUNCTION public.get_my_account_profile() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_account_profile() TO authenticated;

REVOKE ALL ON FUNCTION public.admin_list_users() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_list_users() TO authenticated;

REVOKE ALL ON FUNCTION public.admin_moderate_user(uuid, text, integer, timestamp with time zone, text)
  FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_moderate_user(uuid, text, integer, timestamp with time zone, text)
  TO authenticated;

COMMIT;
