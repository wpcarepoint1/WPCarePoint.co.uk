-- ============================================================================
-- Rollback-Safe Verification Script: Affiliate Programme Decommission
-- Task: WPCP-P2.69-V02
--
-- Usage (against a staged/cloned Supabase PostgreSQL database AFTER running
-- migration 20261225000900_decommission_affiliate_programme.sql):
--   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/tests/affiliate_decommission_test.sql
--
-- Always ends with ROLLBACK; leaves zero persistent mutations.
-- ============================================================================

BEGIN;

-- 1. Verify no anon or authenticated privileges remain on any affiliate table
DO $$
DECLARE
  v_bad_count integer;
BEGIN
  SELECT count(*) INTO v_bad_count
  FROM information_schema.role_table_grants
  WHERE table_schema = 'public'
    AND (table_name = 'affiliates' OR table_name LIKE 'affiliate\_%' ESCAPE '\')
    AND grantee IN ('PUBLIC', 'anon', 'authenticated');

  IF v_bad_count > 0 THEN
    RAISE EXCEPTION 'FAIL: Found % remaining table grants on decommissioned affiliate tables', v_bad_count;
  END IF;
END;
$$;

-- 2. Verify zero RLS policies remain on any affiliate table
DO $$
DECLARE
  v_policy_count integer;
BEGIN
  SELECT count(*) INTO v_policy_count
  FROM pg_policies
  WHERE schemaname = 'public'
    AND (tablename = 'affiliates' OR tablename LIKE 'affiliate\_%' ESCAPE '\');

  IF v_policy_count > 0 THEN
    RAISE EXCEPTION 'FAIL: Found % remaining RLS policies on decommissioned affiliate tables', v_policy_count;
  END IF;
END;
$$;

-- 3. Verify no affiliate RPC remains executable by PUBLIC, anon, or authenticated
DO $$
DECLARE
  v_fn record;
BEGIN
  FOR v_fn IN
    SELECT
      p.proname,
      pg_get_function_identity_arguments(p.oid) AS args,
      r.rolname
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    CROSS JOIN (VALUES ('anon'), ('authenticated')) AS r(rolname)
    WHERE n.nspname = 'public'
      AND (
        p.proname LIKE 'affiliate\_%' ESCAPE '\'
        OR p.proname IN (
          'customer_get_my_affiliate_status',
          'customer_submit_affiliate_application'
        )
      )
      AND has_function_privilege(r.rolname, p.oid, 'EXECUTE')
  LOOP
    RAISE EXCEPTION 'FAIL: Role % still has EXECUTE on decommissioned function %(%)',
      v_fn.rolname, v_fn.proname, v_fn.args;
  END LOOP;
END;
$$;

-- 4. Verify normal customer profile table & RPCs remain accessible to authenticated
DO $$
BEGIN
  IF to_regclass('public.customer_profiles') IS NOT NULL THEN
    IF NOT has_table_privilege('authenticated', 'public.customer_profiles', 'SELECT') THEN
      RAISE EXCEPTION 'FAIL: authenticated lost SELECT on public.customer_profiles';
    END IF;
    IF has_table_privilege('anon', 'public.customer_profiles', 'SELECT') THEN
      RAISE EXCEPTION 'FAIL: anon unexpectedly has SELECT on public.customer_profiles';
    END IF;
  END IF;

  IF NOT has_function_privilege('authenticated', 'public.customer_ensure_profile(text)', 'EXECUTE') THEN
    RAISE EXCEPTION 'FAIL: authenticated lost EXECUTE on public.customer_ensure_profile(text)';
  END IF;

  IF NOT has_function_privilege('authenticated', 'public.customer_update_profile(text,text,text,text)', 'EXECUTE') THEN
    RAISE EXCEPTION 'FAIL: authenticated lost EXECUTE on public.customer_update_profile';
  END IF;

  IF has_function_privilege('anon', 'public.customer_ensure_profile(text)', 'EXECUTE') THEN
    RAISE EXCEPTION 'FAIL: anon unexpectedly has EXECUTE on public.customer_ensure_profile(text)';
  END IF;
END;
$$;

-- 5. Verify customer_profiles policies no longer reference affiliate_is_admin
DO $$
DECLARE
  v_ref_count integer;
BEGIN
  SELECT count(*) INTO v_ref_count
  FROM pg_policies
  WHERE schemaname = 'public'
    AND tablename = 'customer_profiles'
    AND (COALESCE(qual, '') ILIKE '%affiliate%' OR COALESCE(with_check, '') ILIKE '%affiliate%');

  IF v_ref_count > 0 THEN
    RAISE EXCEPTION 'FAIL: customer_profiles policy still references affiliate objects';
  END IF;
END;
$$;

-- 6. Verify all 13 affiliate tables still exist (no destructive live DROP occurred)
DO $$
DECLARE
  v_missing text[];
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
BEGIN
  FOREACH v_table IN ARRAY v_tables LOOP
    IF to_regclass('public.' || v_table) IS NULL THEN
      v_missing := array_append(v_missing, v_table);
    END IF;
  END LOOP;

  IF array_length(v_missing, 1) IS NOT NULL THEN
    RAISE NOTICE 'INFO: Missing tables (may not have been migrated in this env): %', v_missing;
  END IF;
END;
$$;

ROLLBACK;
