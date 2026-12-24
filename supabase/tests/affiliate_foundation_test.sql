-- ============================================================================
-- WPCarePoint Affiliate Partner Programme — Rollback-Safe SQL Verification
-- Task: WPCP-P2.63-V01
-- Run against a test/local Supabase PostgreSQL database after applying the
-- 3 migrations under supabase/migrations/. Wrapped in BEGIN ... ROLLBACK so
-- zero test data persists.
-- ============================================================================

BEGIN;

DO $$
DECLARE
  v_admin uuid := gen_random_uuid();
  v_user_a uuid := gen_random_uuid();
  v_user_b uuid := gen_random_uuid();
  v_aff_a public.affiliates;
  v_aff_b public.affiliates;
  v_ref public.affiliate_referrals;
  v_res jsonb;
  v_payout public.affiliate_payout_requests;
  v_failed boolean := false;
BEGIN
  -- 1. Seed minimal synthetic auth.users inside transaction
  INSERT INTO auth.users (id, email) VALUES
    (v_admin, 'aff-test-admin@example.invalid'),
    (v_user_a, 'aff-test-a@example.invalid'),
    (v_user_b, 'aff-test-b@example.invalid');

  INSERT INTO public.affiliate_admins (user_id, label)
  VALUES (v_admin, 'SQL Test Admin');

  -- 2. Create affiliate A & B profiles as respective authenticated users
  PERFORM set_config('request.jwt.claims', json_build_object('sub', v_user_a, 'role', 'authenticated')::text, true);
  v_aff_a := public.affiliate_create_profile('Partner A', 'PARTNERA');

  PERFORM set_config('request.jwt.claims', json_build_object('sub', v_user_b, 'role', 'authenticated')::text, true);
  v_aff_b := public.affiliate_create_profile('Partner B', 'PARTNERB');

  ASSERT v_aff_a.referral_code <> v_aff_b.referral_code, 'Referral codes must be unique';

  -- 3. Market validation: reject BDT with US, USD with BD/IN/PK
  ASSERT public.affiliate_validate_market_country('BDT', 'BD') = true, 'BDT+BD should pass';
  ASSERT public.affiliate_validate_market_country('BDT', 'US') = false, 'BDT+US must fail';
  ASSERT public.affiliate_validate_market_country('USD', 'BD') = false, 'USD+BD must fail';
  ASSERT public.affiliate_validate_market_country('USD', 'IN') = false, 'USD+IN must fail';
  ASSERT public.affiliate_validate_market_country('USD', 'PK') = false, 'USD+PK must fail';
  ASSERT public.affiliate_validate_market_country('USD', 'GB') = true, 'USD+GB should pass';

  -- 4. Affiliate A submits valid USD referral
  PERFORM set_config('request.jwt.claims', json_build_object('sub', v_user_a, 'role', 'authenticated')::text, true);
  v_ref := public.affiliate_submit_referral('Acme UK Ltd', 'GB', 'USD', 1000.00, true);
  ASSERT v_ref.status = 'pending', 'Submitted referral must start pending';

  -- 5. Non-admin approval MUST be rejected
  v_failed := false;
  BEGIN
    PERFORM public.affiliate_admin_approve_referral(v_ref.id, 1000.00, 'Unauthorized attempt');
  EXCEPTION WHEN OTHERS THEN
    v_failed := true;
  END;
  ASSERT v_failed, 'Non-admin referral approval must fail';

  -- 6. Admin approves referral -> exactly-once balance credit (10% Starter = $100.00)
  PERFORM set_config('request.jwt.claims', json_build_object('sub', v_admin, 'role', 'authenticated')::text, true);
  v_res := public.affiliate_admin_approve_referral(v_ref.id, 1200.00, 'Confirmed amount');
  ASSERT (v_res -> 'commission' ->> 'commission_amount')::numeric = 120.00, 'Expected 10% of 1200 = 120.00';
  ASSERT (v_res ->> 'balance_after')::numeric = 120.00, 'Expected USD balance 120.00';

  -- 7. Duplicate approval MUST be rejected
  v_failed := false;
  BEGIN
    PERFORM public.affiliate_admin_approve_referral(v_ref.id, 1200.00, 'Double credit attempt');
  EXCEPTION WHEN OTHERS THEN
    v_failed := true;
  END;
  ASSERT v_failed, 'Duplicate referral approval must fail';

  -- 8. Payout below minimum ($50) rejected; valid $60 request succeeds without debit
  PERFORM set_config('request.jwt.claims', json_build_object('sub', v_user_a, 'role', 'authenticated')::text, true);
  v_failed := false;
  BEGIN
    PERFORM public.affiliate_create_payout_request('USD', 40.00, 'PayPal', 'partner-a@example.invalid');
  EXCEPTION WHEN OTHERS THEN
    v_failed := true;
  END;
  ASSERT v_failed, 'USD payout below 50 must fail';

  v_payout := public.affiliate_create_payout_request('USD', 60.00, 'PayPal', 'partner-a@example.invalid');
  SELECT available_balance_usd INTO v_aff_a.available_balance_usd FROM public.affiliates WHERE id = v_aff_a.id;
  ASSERT v_aff_a.available_balance_usd = 120.00, 'Requested payout must not debit balance yet';

  -- 9. Admin approves payout (still no debit), then completes payout (debit once)
  PERFORM set_config('request.jwt.claims', json_build_object('sub', v_admin, 'role', 'authenticated')::text, true);
  v_payout := public.affiliate_admin_approve_payout(v_payout.id, 'Approved batch');
  SELECT available_balance_usd INTO v_aff_a.available_balance_usd FROM public.affiliates WHERE id = v_aff_a.id;
  ASSERT v_aff_a.available_balance_usd = 120.00, 'Approved payout must not debit balance before paid confirmation';

  v_res := public.affiliate_admin_complete_payout(v_payout.id, 'TXN-TEST-001', 'Paid');
  ASSERT (v_res ->> 'balance_after')::numeric = 60.00, 'Expected remaining USD balance 60.00';
  ASSERT (v_res ->> 'total_paid')::numeric = 60.00, 'Expected total paid USD 60.00';

  -- 10. Ledger immutability check
  v_failed := false;
  BEGIN
    UPDATE public.affiliate_balance_ledger SET amount = 999.00 WHERE affiliate_id = v_aff_a.id;
  EXCEPTION WHEN OTHERS THEN
    v_failed := true;
  END;
  ASSERT v_failed, 'Ledger UPDATE must be blocked by immutability trigger';

  -- 11. Lifetime floor protection check (50 referrals -> min 15%, override 10% rejected)
  UPDATE public.affiliates SET lifetime_approved_referrals = 50 WHERE id = v_aff_a.id;
  v_failed := false;
  BEGIN
    PERFORM public.affiliate_admin_set_tier_override(v_aff_a.id, 'starter', 0.1000, NULL, 'Invalid downgrade');
  EXCEPTION WHEN OTHERS THEN
    v_failed := true;
  END;
  ASSERT v_failed, 'Override lower than lifetime floor must fail';

  RAISE NOTICE 'All affiliate SQL assertions passed cleanly (rolling back synthetic rows).';
END;
$$;

ROLLBACK;
