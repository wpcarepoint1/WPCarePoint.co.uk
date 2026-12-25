-- ============================================================================
-- WPCarePoint Affiliate Programme — Forward-Only Decommission Migration
-- Task: WPCP-P2.69-V02
-- Supersedes: WPCP-P2.69-V01 (Affiliate Marketing Toolkit)
--
-- Purpose:
--   1. Decouples public.customer_profiles and customer RPCs completely from all
--      legacy affiliate functions, GUCs, and admin helpers.
--   2. Safely locks down and disables ALL client/API access to every affiliate
--      table introduced in migrations 000100–000800 WITHOUT dropping tables or
--      destroying potential historical/financial records in live databases.
--   3. Revokes EXECUTE from PUBLIC, anon, and authenticated on every affiliate
--      RPC and helper function.
--   4. Preserves normal Supabase Auth customer accounts (public.customer_profiles)
--      and single-role customer profile management intact.
--
-- Safety notes:
--   - Does NOT modify or rewrite historical migrations 000100–000800.
--   - Does NOT execute DROP TABLE or DELETE on any historical affiliate table.
--   - Fully idempotent: safe to run whether all or a subset of 000100–000800
--     were previously applied.
--   - Requires explicit owner sign-off and verified backups before any future
--     archival export or physical table drop in a live Supabase environment.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Standalone neutral timestamp helper for public.customer_profiles
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.customer_set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  NEW.updated_at := timezone('utc', now());
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.customer_set_updated_at() FROM PUBLIC, anon, authenticated;

-- ----------------------------------------------------------------------------
-- 2. Decouple public.customer_profiles triggers & policies from affiliate code
-- ----------------------------------------------------------------------------
DO $$
BEGIN
  IF to_regclass('public.customer_profiles') IS NOT NULL THEN
    DROP TRIGGER IF EXISTS trg_customer_profiles_updated_at ON public.customer_profiles;
    CREATE TRIGGER trg_customer_profiles_updated_at
      BEFORE UPDATE ON public.customer_profiles
      FOR EACH ROW EXECUTE FUNCTION public.customer_set_updated_at();

    -- Guard protected identity/role/status fields without calling affiliate_is_admin()
    CREATE OR REPLACE FUNCTION public.customer_guard_profile_update()
    RETURNS trigger
    LANGUAGE plpgsql
    SET search_path = public, pg_temp
    AS $fn$
    BEGIN
      IF current_setting('app.customer_trusted_rpc', true) = 'on' THEN
        RETURN NEW;
      END IF;

      IF NEW.user_id IS DISTINCT FROM OLD.user_id
         OR NEW.email IS DISTINCT FROM OLD.email
         OR NEW.account_type IS DISTINCT FROM OLD.account_type
         OR NEW.account_status IS DISTINCT FROM OLD.account_status THEN
        RAISE EXCEPTION 'Protected customer account fields cannot be modified directly.';
      END IF;

      RETURN NEW;
    END;
    $fn$;

    REVOKE ALL ON FUNCTION public.customer_guard_profile_update() FROM PUBLIC, anon, authenticated;

    DROP TRIGGER IF EXISTS trg_customer_profiles_guard ON public.customer_profiles;
    CREATE TRIGGER trg_customer_profiles_guard
      BEFORE UPDATE ON public.customer_profiles
      FOR EACH ROW EXECUTE FUNCTION public.customer_guard_profile_update();

    -- Ensure strict self-only RLS with zero dependency on public.affiliate_is_admin()
    ALTER TABLE public.customer_profiles ENABLE ROW LEVEL SECURITY;

    DROP POLICY IF EXISTS customer_profiles_select_own_or_admin ON public.customer_profiles;
    DROP POLICY IF EXISTS customer_profiles_select_own ON public.customer_profiles;
    CREATE POLICY customer_profiles_select_own
      ON public.customer_profiles
      FOR SELECT
      TO authenticated
      USING (user_id = auth.uid());

    DROP POLICY IF EXISTS customer_profiles_update_own ON public.customer_profiles;
    CREATE POLICY customer_profiles_update_own
      ON public.customer_profiles
      FOR UPDATE
      TO authenticated
      USING (user_id = auth.uid())
      WITH CHECK (user_id = auth.uid());

    REVOKE ALL ON TABLE public.customer_profiles FROM PUBLIC, anon, authenticated;
    GRANT SELECT ON TABLE public.customer_profiles TO authenticated;
    GRANT UPDATE (full_name, country_code, company_name, website_url)
      ON TABLE public.customer_profiles TO authenticated;
  END IF;
END;
$$;

-- ----------------------------------------------------------------------------
-- 3. Standalone customer profile RPCs (decoupled from app.affiliate_trusted_rpc)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.customer_ensure_profile(
  p_full_name text DEFAULT NULL
)
RETURNS public.customer_profiles
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_email text;
  v_meta_name text;
  v_resolved_name text;
  v_profile public.customer_profiles;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  SELECT
    u.email,
    COALESCE(
      NULLIF(btrim(p_full_name), ''),
      NULLIF(btrim(u.raw_user_meta_data ->> 'full_name'), ''),
      NULLIF(btrim(u.raw_user_meta_data ->> 'name'), ''),
      split_part(COALESCE(u.email, 'customer'), '@', 1)
    )
  INTO v_email, v_meta_name
  FROM auth.users u
  WHERE u.id = v_uid;

  IF v_email IS NULL OR btrim(v_email) = '' THEN
    RAISE EXCEPTION 'Authenticated user record does not contain a verified email address.';
  END IF;

  v_resolved_name := left(COALESCE(NULLIF(btrim(v_meta_name), ''), 'Customer'), 120);

  PERFORM set_config('app.customer_trusted_rpc', 'on', true);

  INSERT INTO public.customer_profiles (
    user_id,
    email,
    full_name,
    account_type,
    account_status
  )
  VALUES (
    v_uid,
    lower(btrim(v_email)),
    v_resolved_name,
    'customer',
    'active'
  )
  ON CONFLICT (user_id) DO UPDATE
    SET email = EXCLUDED.email
  RETURNING * INTO v_profile;

  RETURN v_profile;
END;
$$;

REVOKE ALL ON FUNCTION public.customer_ensure_profile(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.customer_ensure_profile(text) TO authenticated;

CREATE OR REPLACE FUNCTION public.customer_update_profile(
  p_full_name text,
  p_country_code text DEFAULT NULL,
  p_company_name text DEFAULT NULL,
  p_website_url text DEFAULT NULL
)
RETURNS public.customer_profiles
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_name text := btrim(COALESCE(p_full_name, ''));
  v_country text := NULLIF(upper(btrim(COALESCE(p_country_code, ''))), '');
  v_company text := NULLIF(btrim(COALESCE(p_company_name, '')), '');
  v_url text := NULLIF(btrim(COALESCE(p_website_url, '')), '');
  v_profile public.customer_profiles;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  IF char_length(v_name) < 2 OR char_length(v_name) > 120 THEN
    RAISE EXCEPTION 'Full name must be between 2 and 120 characters.';
  END IF;

  IF v_country IS NOT NULL AND v_country !~ '^[A-Z]{2}$' THEN
    RAISE EXCEPTION 'Country code must be a valid 2-letter ISO code.';
  END IF;

  IF v_url IS NOT NULL AND (v_url !~ '^https?://' OR char_length(v_url) > 500) THEN
    RAISE EXCEPTION 'Website URL must start with http:// or https://.';
  END IF;

  PERFORM public.customer_ensure_profile(v_name);

  PERFORM set_config('app.customer_trusted_rpc', 'on', true);

  UPDATE public.customer_profiles
  SET
    full_name = v_name,
    country_code = v_country,
    company_name = left(v_company, 160),
    website_url = v_url
  WHERE user_id = v_uid
  RETURNING * INTO v_profile;

  RETURN v_profile;
END;
$$;

REVOKE ALL ON FUNCTION public.customer_update_profile(text, text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.customer_update_profile(text, text, text, text) TO authenticated;

-- ----------------------------------------------------------------------------
-- 4. Lock down ALL affiliate tables (preserve rows safely, zero client access)
--    Explicitly covers all 13 affiliate-exclusive tables from 000100–000800.
-- ----------------------------------------------------------------------------
DO $$
DECLARE
  v_table text;
  v_tables text[] := ARRAY[
    'affiliate_settings',
    'affiliate_admins',
    'affiliates',
    'affiliate_clicks',
    'affiliate_referrals',
    'affiliate_payout_requests',
    'affiliate_balance_ledger',
    'affiliate_admin_audit_logs',
    'affiliate_applications',
    'affiliate_conversions',
    'affiliate_marketing_content',
    'affiliate_marketing_resources',
    'affiliate_campaigns'
  ];
  v_policy record;
BEGIN
  FOREACH v_table IN ARRAY v_tables LOOP
    IF to_regclass('public.' || v_table) IS NOT NULL THEN
      EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', v_table);
      EXECUTE format('ALTER TABLE public.%I FORCE ROW LEVEL SECURITY', v_table);
      EXECUTE format('REVOKE ALL ON TABLE public.%I FROM PUBLIC, anon, authenticated', v_table);

      FOR v_policy IN
        SELECT policyname
        FROM pg_policies
        WHERE schemaname = 'public'
          AND tablename = v_table
      LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', v_policy.policyname, v_table);
      END LOOP;

      EXECUTE format(
        'COMMENT ON TABLE public.%I IS %L',
        v_table,
        'DECOMMISSIONED (WPCP-P2.69-V02): WPCarePoint affiliate programme retired. Client/API access revoked; rows preserved read-only for owner archive review.'
      );
    END IF;
  END LOOP;
END;
$$;

-- ----------------------------------------------------------------------------
-- 5. Revoke EXECUTE on ALL affiliate RPCs & helper functions
-- ----------------------------------------------------------------------------
DO $$
DECLARE
  v_fn record;
BEGIN
  FOR v_fn IN
    SELECT
      p.oid,
      n.nspname AS schema_name,
      p.proname AS func_name,
      pg_get_function_identity_arguments(p.oid) AS args
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND (
        p.proname LIKE 'affiliate\_%' ESCAPE '\'
        OR p.proname IN (
          'customer_get_my_affiliate_status',
          'customer_submit_affiliate_application'
        )
      )
  LOOP
    EXECUTE format(
      'REVOKE ALL ON FUNCTION %I.%I(%s) FROM PUBLIC, anon, authenticated',
      v_fn.schema_name,
      v_fn.func_name,
      v_fn.args
    );
  END LOOP;
END;
$$;

-- ============================================================================
-- Future Owner Archive / Rollback Notes (NOT executed automatically):
--   - Before any future physical DROP of affiliate tables, export verified
--     pg_dump backups for all 13 public.affiliate_* / public.affiliates tables.
--   - If the owner ever needs read-only historical reporting inside Supabase
--     SQL Editor, use the project owner / postgres role directly.
--   - Do NOT re-grant anon/authenticated access inside WPCarePoint.
-- ============================================================================
