-- ============================================================================
-- WPCarePoint Unified Customer Account & Resubmission Workflow — SQL Test
-- Task: WPCP-P2.67-V01 (Rollback-safe PostgreSQL verification script)
-- ============================================================================
-- Run manually against a staging Supabase PostgreSQL database AFTER applying
-- migrations 000100 through 000600. Wrapped in BEGIN ... ROLLBACK so zero
-- permanent rows remain.
-- ============================================================================

BEGIN;

DO $$
DECLARE
  v_customer_uid uuid := '11111111-1111-4111-8111-111111111191';
  v_admin_uid    uuid := '22222222-2222-4222-8222-222222222292';
  v_app1_res jsonb;
  v_app2_res jsonb;
  v_status jsonb;
  v_admin_res jsonb;
  v_app1_id uuid;
  v_app2_id uuid;
  v_account_type text;
  v_row_count integer;
  v_failed boolean;
BEGIN
  -- 1. Seed minimal auth users (if auth.users table accepts test inserts)
  INSERT INTO auth.users (id, email, raw_user_meta_data)
  VALUES
    (v_customer_uid, 'p267-customer@example.invalid', '{"full_name":"Unified Customer"}'::jsonb),
    (v_admin_uid,    'p267-admin@example.invalid',    '{"full_name":"Test Admin"}'::jsonb)
  ON CONFLICT (id) DO NOTHING;

  -- Register admin strictly in affiliate_admin_users
  INSERT INTO public.affiliate_admin_users (user_id, note)
  VALUES (v_admin_uid, 'P2.67 rollback test admin')
  ON CONFLICT (user_id) DO NOTHING;

  -- 2. Act as normal customer
  PERFORM set_config('request.jwt.claim.sub', v_customer_uid::text, true);
  PERFORM set_config('request.jwt.claim.role', 'authenticated', true);

  -- Verify single-role profile lock
  PERFORM public.customer_ensure_profile('Unified Customer');
  SELECT account_type INTO v_account_type
  FROM public.customer_profiles
  WHERE user_id = v_customer_uid;

  IF v_account_type <> 'customer' THEN
    RAISE EXCEPTION 'FAIL: expected account_type = customer, got %', v_account_type;
  END IF;

  -- Verify self-provisioning bypass remains blocked
  v_failed := false;
  BEGIN
    PERFORM public.affiliate_create_profile('Self Bypass', 'GB');
  EXCEPTION WHEN insufficient_privilege THEN
    v_failed := true;
  END;
  -- Note: when running as DB owner in SQL editor, check ACL directly:
  IF has_function_privilege('authenticated', 'public.affiliate_create_profile(text, text)', 'EXECUTE') THEN
    RAISE EXCEPTION 'FAIL: authenticated must NOT have EXECUTE on affiliate_create_profile';
  END IF;
  IF has_function_privilege('authenticated', 'public.affiliate_generate_referral_code(text)', 'EXECUTE') THEN
    RAISE EXCEPTION 'FAIL: authenticated must NOT have EXECUTE on affiliate_generate_referral_code';
  END IF;

  -- Submit initial application with audience description
  v_app1_res := public.customer_submit_affiliate_application(
    'Unified Customer',
    'GB',
    'USD',
    ARRAY['website_blog', 'youtube_video'],
    'I publish WordPress maintenance tutorials and agency reviews.',
    'I want to recommend WPCarePoint care plans to my readers.',
    true,
    'https://example.invalid',
    'Over 4,000 monthly UK small-business WordPress site owners and freelancers.'
  );
  v_app1_id := (v_app1_res ->> 'id')::uuid;

  IF (v_app1_res ->> 'status') <> 'pending_review' THEN
    RAISE EXCEPTION 'FAIL: expected pending_review, got %', v_app1_res ->> 'status';
  END IF;

  -- Verify duplicate pending application is blocked
  v_failed := false;
  BEGIN
    PERFORM public.customer_submit_affiliate_application(
      'Unified Customer', 'GB', 'USD', ARRAY['website_blog'],
      'Duplicate attempt experience text.',
      'Duplicate attempt reason text.',
      true, NULL, 'Audience description for duplicate test.'
    );
  EXCEPTION WHEN OTHERS THEN
    v_failed := true;
  END;
  IF NOT v_failed THEN
    RAISE EXCEPTION 'FAIL: duplicate pending application must be rejected';
  END IF;

  -- Verify non-admin cannot request resubmission
  v_failed := false;
  BEGIN
    PERFORM public.affiliate_admin_request_resubmission(
      v_app1_id,
      'Please add links to your tutorial channel.',
      'Internal note'
    );
  EXCEPTION WHEN OTHERS THEN
    v_failed := true;
  END;
  IF NOT v_failed THEN
    RAISE EXCEPTION 'FAIL: non-admin must NOT request resubmission';
  END IF;

  -- 3. Act as admin: request resubmission with private internal note
  PERFORM set_config('request.jwt.claim.sub', v_admin_uid::text, true);
  v_admin_res := public.affiliate_admin_request_resubmission(
    v_app1_id,
    'Please share a direct URL to your primary WordPress tutorial channel.',
    'SECRET-INTERNAL-NOTE-NEVER-LEAK'
  );

  IF (v_admin_res ->> 'status') <> 'resubmit_required' THEN
    RAISE EXCEPTION 'FAIL: expected resubmit_required, got %', v_admin_res ->> 'status';
  END IF;

  -- 4. Back to customer: verify status, safe instructions, and ZERO internal note leak
  PERFORM set_config('request.jwt.claim.sub', v_customer_uid::text, true);
  v_status := public.customer_get_my_affiliate_status();

  IF (v_status ->> 'status') <> 'resubmit_required' THEN
    RAISE EXCEPTION 'FAIL: customer status should be resubmit_required, got %', v_status ->> 'status';
  END IF;
  IF (v_status ->> 'account_type') <> 'customer' THEN
    RAISE EXCEPTION 'FAIL: customer account_type must stay customer';
  END IF;
  IF (v_status ->> 'can_apply')::boolean IS NOT TRUE THEN
    RAISE EXCEPTION 'FAIL: resubmit_required should allow resubmission (can_apply=true)';
  END IF;
  IF (v_status ->> 'can_access_dashboard')::boolean IS TRUE THEN
    RAISE EXCEPTION 'FAIL: resubmit_required must NOT unlock affiliate dashboard';
  END IF;
  IF v_status::text ILIKE '%SECRET-INTERNAL-NOTE-NEVER-LEAK%' THEN
    RAISE EXCEPTION 'FAIL: admin_internal_note leaked to applicant!';
  END IF;
  IF v_status::text ILIKE '%reviewed_by%' THEN
    RAISE EXCEPTION 'FAIL: reviewed_by leaked to applicant!';
  END IF;

  -- 5. Resubmit and confirm previous application row is preserved and linked
  v_app2_res := public.customer_submit_affiliate_application(
    'Unified Customer',
    'GB',
    'USD',
    ARRAY['website_blog', 'youtube_video'],
    'I publish WordPress maintenance tutorials and agency reviews with 50+ guides.',
    'I want to recommend WPCarePoint care plans to my readers.',
    true,
    'https://tutorials.example.invalid',
    'Over 4,500 monthly UK WordPress site owners and freelancers.'
  );
  v_app2_id := (v_app2_res ->> 'id')::uuid;

  IF (v_app2_res ->> 'previous_application_id')::uuid <> v_app1_id THEN
    RAISE EXCEPTION 'FAIL: resubmitted application must link previous_application_id';
  END IF;

  SELECT count(*) INTO v_row_count
  FROM public.affiliate_applications
  WHERE user_id = v_customer_uid;

  IF v_row_count <> 2 THEN
    RAISE EXCEPTION 'FAIL: expected 2 preserved application rows, found %', v_row_count;
  END IF;

  -- 6. Admin approves resubmission & verifies account_type stays 'customer'
  PERFORM set_config('request.jwt.claim.sub', v_admin_uid::text, true);
  PERFORM public.affiliate_admin_approve_application(v_app2_id, 'Verified tutorial channel.');

  SELECT account_type INTO v_account_type
  FROM public.customer_profiles
  WHERE user_id = v_customer_uid;

  IF v_account_type <> 'customer' THEN
    RAISE EXCEPTION 'FAIL: approval must NEVER change account_type from customer';
  END IF;

  -- Confirm customer now sees approved entitlement + full redacted history
  PERFORM set_config('request.jwt.claim.sub', v_customer_uid::text, true);
  v_status := public.customer_get_my_affiliate_status();

  IF (v_status ->> 'status') <> 'approved'
     OR (v_status ->> 'can_access_dashboard')::boolean IS NOT TRUE
     OR (v_status ->> 'account_type') <> 'customer' THEN
    RAISE EXCEPTION 'FAIL: approved customer should unlock affiliate entitlement while remaining customer';
  END IF;

  IF jsonb_array_length(v_status -> 'application_history') <> 2 THEN
    RAISE EXCEPTION 'FAIL: application_history should contain both preserved submissions';
  END IF;

  RAISE NOTICE 'PASS: WPCP-P2.67-V01 unified account & resubmission checks succeeded.';
END;
$$;

ROLLBACK;
