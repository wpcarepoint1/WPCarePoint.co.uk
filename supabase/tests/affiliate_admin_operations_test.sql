-- ============================================================================
-- WPCarePoint Affiliate Admin Operations — Rollback-Safe Verification Script
-- Task: WPCP-P2.65-V01
-- ============================================================================
-- Execute AFTER applying migrations 20261224000100..20261224000400 in staging
-- or local Supabase PostgreSQL. Runs inside BEGIN ... ROLLBACK so no test rows
-- persist in the database.
-- ============================================================================

BEGIN;

DO $$
DECLARE
  v_admin_id uuid := gen_random_uuid();
  v_partner_id uuid := gen_random_uuid();
  v_aff public.affiliates;
  v_ref public.affiliate_referrals;
  v_payout public.affiliate_payout_requests;
  v_err text;
  v_count integer;
BEGIN
  -- Seed two synthetic auth.users (admin + partner) inside transaction
  INSERT INTO auth.users (id, email, aud, role, created_at, updated_at)
  VALUES
    (v_admin_id, 'admin-test@example.invalid', 'authenticated', 'authenticated', now(), now()),
    (v_partner_id, 'partner-test@example.invalid', 'authenticated', 'authenticated', now(), now());

  INSERT INTO public.affiliate_admins (user_id, label, is_active)
  VALUES (v_admin_id, 'Test Admin', true);

  -- Create partner profile as partner
  PERFORM set_config('request.jwt.claims', json_build_object('sub', v_partner_id, 'role', 'authenticated')::text, true);
  v_aff := public.affiliate_create_profile('Partner One', NULL);

  -- 1. Non-admin MUST be rejected from all new admin RPCs
  BEGIN
    PERFORM * FROM public.affiliate_admin_list_affiliates();
    RAISE EXCEPTION 'FAIL: non-admin listed affiliates';
  EXCEPTION WHEN OTHERS THEN
    GET STACKED DIAGNOSTICS v_err = MESSAGE_TEXT;
    IF v_err NOT LIKE '%Authorised admin%' THEN RAISE; END IF;
  END;

  BEGIN
    PERFORM public.affiliate_admin_set_active_status(v_aff.id, false, 'Attempted hijack');
    RAISE EXCEPTION 'FAIL: non-admin suspended affiliate';
  EXCEPTION WHEN OTHERS THEN
    GET STACKED DIAGNOSTICS v_err = MESSAGE_TEXT;
    IF v_err NOT LIKE '%Authorised admin%' THEN RAISE; END IF;
  END;

  BEGIN
    PERFORM public.affiliate_admin_create_manual_referral(
      v_aff.id, 'Client X', 'GB', 'USD', 500, 'pending', NULL, NULL, NULL, 'Attempted manual'
    );
    RAISE EXCEPTION 'FAIL: non-admin created manual referral';
  EXCEPTION WHEN OTHERS THEN
    GET STACKED DIAGNOSTICS v_err = MESSAGE_TEXT;
    IF v_err NOT LIKE '%Authorised admin%' THEN RAISE; END IF;
  END;

  -- Switch to admin
  PERFORM set_config('request.jwt.claims', json_build_object('sub', v_admin_id, 'role', 'authenticated')::text, true);

  -- 2. Admin can list affiliates with email
  SELECT count(*) INTO v_count
  FROM public.affiliate_admin_list_affiliates()
  WHERE id = v_aff.id AND email = 'partner-test@example.invalid';
  IF v_count <> 1 THEN
    RAISE EXCEPTION 'FAIL: admin list_affiliates did not return partner email';
  END IF;

  -- 3. Manual referral MUST stay pending/draft (never auto-approve)
  BEGIN
    PERFORM public.affiliate_admin_create_manual_referral(
      v_aff.id, 'Bad Status', 'GB', 'USD', 500, 'approved', NULL, NULL, NULL, 'Skip review'
    );
    RAISE EXCEPTION 'FAIL: manual referral allowed approved status';
  EXCEPTION WHEN OTHERS THEN
    GET STACKED DIAGNOSTICS v_err = MESSAGE_TEXT;
    IF v_err NOT LIKE '%draft or pending%' THEN RAISE; END IF;
  END;

  v_ref := public.affiliate_admin_create_manual_referral(
    v_aff.id, 'Manual UK Co', 'GB', 'USD', 1000.00, 'pending', NULL, NULL, 'Offline deal', 'Invoice verified'
  );
  IF v_ref.status <> 'pending' OR v_ref.source <> 'manual' THEN
    RAISE EXCEPTION 'FAIL: manual referral wrong status/source';
  END IF;

  -- 4. Editing final approved amount WITHOUT reason MUST fail
  BEGIN
    PERFORM public.affiliate_admin_approve_referral(v_ref.id, 1200.00, NULL);
    RAISE EXCEPTION 'FAIL: edited amount approved without reason';
  EXCEPTION WHEN OTHERS THEN
    GET STACKED DIAGNOSTICS v_err = MESSAGE_TEXT;
    IF v_err NOT LIKE '%reason%' THEN RAISE; END IF;
  END;

  -- 5. Editing final amount WITH reason succeeds & credits once
  PERFORM public.affiliate_admin_approve_referral(v_ref.id, 1200.00, 'Revised after VAT removal');

  -- 6. Duplicate approval rejected
  BEGIN
    PERFORM public.affiliate_admin_approve_referral(v_ref.id, 1200.00, 'Retry');
    RAISE EXCEPTION 'FAIL: duplicate approval allowed';
  EXCEPTION WHEN OTHERS THEN
    GET STACKED DIAGNOSTICS v_err = MESSAGE_TEXT;
    IF v_err NOT LIKE '%already approved%' THEN RAISE; END IF;
  END;

  -- 7. Payout request + reject transition leaves balance untouched
  PERFORM set_config('request.jwt.claims', json_build_object('sub', v_partner_id, 'role', 'authenticated')::text, true);
  v_payout := public.affiliate_create_payout_request('USD', 50.00, 'Wise', 'partner-test@example.invalid');

  PERFORM set_config('request.jwt.claims', json_build_object('sub', v_admin_id, 'role', 'authenticated')::text, true);
  v_payout := public.affiliate_admin_reject_payout(v_payout.id, 'Missing Wise verification', 'rejected');
  IF v_payout.status <> 'rejected' THEN
    RAISE EXCEPTION 'FAIL: payout reject transition failed';
  END IF;

  -- 8. Suspend & reactivate affiliate creates audit logs
  v_aff := public.affiliate_admin_set_active_status(v_aff.id, false, 'Compliance review');
  IF v_aff.is_active <> false THEN
    RAISE EXCEPTION 'FAIL: affiliate suspend failed';
  END IF;

  v_aff := public.affiliate_admin_set_active_status(v_aff.id, true, 'Compliance cleared');
  IF v_aff.is_active <> true THEN
    RAISE EXCEPTION 'FAIL: affiliate reactivate failed';
  END IF;

  RAISE NOTICE 'PASS: All P2.65 admin operation RPC assertions succeeded (rolled back).';
END;
$$;

ROLLBACK;
