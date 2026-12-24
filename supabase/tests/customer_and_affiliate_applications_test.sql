-- ============================================================================
-- WPCarePoint Customer Account Portal & Affiliate Applications — SQL Test
-- Task: WPCP-P2.66-V01 (Rollback-Safe Live Supabase Verification Script)
-- ============================================================================
-- Execute inside Supabase SQL Editor or psql AFTER applying migrations
-- 20261224000100 through 20261224000500. Always rolls back cleanly.
-- ============================================================================

BEGIN;

DO $$
DECLARE
  v_customer_uid uuid;
  v_admin_uid uuid;
  v_profile public.customer_profiles;
  v_status jsonb;
  v_app jsonb;
  v_approved jsonb;
  v_app_id uuid;
  v_failed boolean := false;
BEGIN
  -- 1. Confirm self-provisioning bypass affiliate_create_profile is revoked from authenticated
  IF has_function_privilege('authenticated', 'public.affiliate_create_profile(text, text)', 'EXECUTE') THEN
    RAISE EXCEPTION 'SECURITY FAILURE: authenticated still has EXECUTE on affiliate_create_profile()';
  END IF;

  -- 2. Confirm direct client INSERT/UPDATE/DELETE on affiliate_applications is revoked
  IF has_table_privilege('authenticated', 'public.affiliate_applications', 'INSERT')
     OR has_table_privilege('authenticated', 'public.affiliate_applications', 'UPDATE')
     OR has_table_privilege('authenticated', 'public.affiliate_applications', 'DELETE') THEN
    RAISE EXCEPTION 'SECURITY FAILURE: authenticated has direct write privilege on affiliate_applications';
  END IF;

  -- 3. Confirm direct client SELECT/INSERT/DELETE on customer_profiles is properly locked
  IF has_table_privilege('authenticated', 'public.customer_profiles', 'INSERT')
     OR has_table_privilege('authenticated', 'public.customer_profiles', 'DELETE') THEN
    RAISE EXCEPTION 'SECURITY FAILURE: authenticated has direct INSERT/DELETE on customer_profiles';
  END IF;

  -- 4. Test real flow if at least 1 admin & 1 non-admin auth.users rows exist
  SELECT a.user_id INTO v_admin_uid
  FROM public.affiliate_admins a
  WHERE a.is_active = true
  LIMIT 1;

  SELECT u.id INTO v_customer_uid
  FROM auth.users u
  WHERE (v_admin_uid IS NULL OR u.id <> v_admin_uid)
    AND NOT EXISTS (SELECT 1 FROM public.affiliates af WHERE af.user_id = u.id)
    AND NOT EXISTS (SELECT 1 FROM public.affiliate_applications ap WHERE ap.user_id = u.id AND ap.status = 'pending_review')
  LIMIT 1;

  IF v_customer_uid IS NULL OR v_admin_uid IS NULL THEN
    RAISE NOTICE 'Privilege assertions PASSED. Skipping synthetic user flow (no separate customer + admin auth.users rows found).';
    RETURN;
  END IF;

  -- Simulate normal customer session
  PERFORM set_config('request.jwt.claims', jsonb_build_object('sub', v_customer_uid, 'role', 'authenticated')::text, true);
  PERFORM set_config('role', 'authenticated', true);

  v_profile := public.customer_ensure_profile('Test Customer');
  IF v_profile.account_type <> 'customer' OR v_profile.account_status <> 'active' THEN
    RAISE EXCEPTION 'Customer profile default mismatch';
  END IF;

  -- Verify idempotent second call returns same user_id
  v_profile := public.customer_ensure_profile('Ignored Duplicate Call');
  IF v_profile.user_id <> v_customer_uid THEN
    RAISE EXCEPTION 'Idempotent customer_ensure_profile failed';
  END IF;

  -- Submit pending application
  v_app := public.customer_submit_affiliate_application(
    'Test Customer',
    'GB',
    'USD',
    ARRAY['WordPress Blog', 'Newsletter'],
    'Over five years writing WordPress optimisation guides for UK SMBs.',
    'Want to recommend WPCarePoint care plans to my readers.',
    true,
    'https://example.co.uk'
  );
  v_app_id := (v_app ->> 'id')::uuid;

  IF (v_app ->> 'status') <> 'pending_review' THEN
    RAISE EXCEPTION 'Expected pending_review status on submit';
  END IF;

  -- Confirm duplicate pending submission fails
  BEGIN
    PERFORM public.customer_submit_affiliate_application(
      'Test Customer', 'GB', 'USD', ARRAY['Blog'],
      'Ten plus characters of experience here.',
      'Second duplicate application attempt should fail.',
      true, NULL
    );
  EXCEPTION WHEN others THEN
    v_failed := true;
  END;
  IF NOT v_failed THEN
    RAISE EXCEPTION 'Duplicate pending application was not blocked!';
  END IF;

  -- Confirm customer CANNOT approve own application
  v_failed := false;
  BEGIN
    PERFORM public.affiliate_admin_approve_application(v_app_id, 'Self approval attempt');
  EXCEPTION WHEN others THEN
    v_failed := true;
  END;
  IF NOT v_failed THEN
    RAISE EXCEPTION 'Non-admin customer approved their own application!';
  END IF;

  -- Confirm status view stays pending_review with zero affiliate access
  v_status := public.customer_get_my_affiliate_status();
  IF (v_status ->> 'status') <> 'pending_review' OR (v_status ->> 'can_access_dashboard')::boolean IS NOT FALSE THEN
    RAISE EXCEPTION 'Pending customer should not access affiliate dashboard';
  END IF;

  -- Switch to admin session & approve
  PERFORM set_config('request.jwt.claims', jsonb_build_object('sub', v_admin_uid, 'role', 'authenticated')::text, true);
  v_approved := public.affiliate_admin_approve_application(v_app_id, 'Verified UK publisher');
  IF (v_approved ->> 'status') <> 'approved' OR (v_approved ->> 'referral_code') IS NULL THEN
    RAISE EXCEPTION 'Admin approval failed to issue referral code';
  END IF;

  -- Confirm duplicate approval fails cleanly
  v_failed := false;
  BEGIN
    PERFORM public.affiliate_admin_approve_application(v_app_id, 'Duplicate approval');
  EXCEPTION WHEN others THEN
    v_failed := true;
  END;
  IF NOT v_failed THEN
    RAISE EXCEPTION 'Duplicate admin approval was not blocked!';
  END IF;

  -- Verify customer now sees approved status
  PERFORM set_config('request.jwt.claims', jsonb_build_object('sub', v_customer_uid, 'role', 'authenticated')::text, true);
  v_status := public.customer_get_my_affiliate_status();
  IF (v_status ->> 'status') <> 'approved' OR (v_status ->> 'can_access_dashboard')::boolean IS NOT TRUE THEN
    RAISE EXCEPTION 'Approved customer could not access dashboard status';
  END IF;

  RAISE NOTICE 'ALL P2.66 CUSTOMER & AFFILIATE APPLICATION SQL TESTS PASSED (rolling back)';
END;
$$;

ROLLBACK;
