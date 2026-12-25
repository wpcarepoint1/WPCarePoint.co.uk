-- ============================================================================
-- Rollback-Safe SQL Verification Test: Affiliate Marketing Toolkit (P2.69)
-- ============================================================================
-- Run manually against a staging / local PostgreSQL instance with P2.63-P2.69
-- migrations applied. Everything executes inside BEGIN ... ROLLBACK so zero
-- persistent data is left behind.
-- ============================================================================

BEGIN;

DO $$
DECLARE
  v_admin_uid uuid;
  v_partner_uid uuid;
  v_customer_uid uuid;
  v_toolkit jsonb;
  v_admin_data jsonb;
  v_campaign jsonb;
  v_campaign_id uuid;
  v_summary jsonb;
  v_err boolean;
  v_affiliate_id uuid;
BEGIN
  v_admin_uid := '11111111-1111-4111-8111-111111110269'::uuid;
  v_partner_uid := '22222222-2222-4222-8222-222222220269'::uuid;
  v_customer_uid := '33333333-3333-4333-8333-333333330269'::uuid;

  -- 1. Seed isolated auth users
  INSERT INTO auth.users (id, email)
  VALUES
    (v_admin_uid, 'admin-p269-test@example.invalid'),
    (v_partner_uid, 'partner-p269-test@example.invalid'),
    (v_customer_uid, 'customer-p269-test@example.invalid')
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.affiliate_admins (user_id, email)
  VALUES (v_admin_uid, 'admin-p269-test@example.invalid')
  ON CONFLICT (user_id) DO NOTHING;

  INSERT INTO public.affiliates (user_id, referral_code, display_name, is_active)
  VALUES (v_partner_uid, 'MKTPARTNER269', 'Marketing Test Partner', true)
  RETURNING id INTO v_affiliate_id;

  -- 2. Unapproved customer CANNOT read marketing toolkit
  PERFORM set_config('request.jwt.claims', json_build_object('sub', v_customer_uid, 'role', 'authenticated')::text, true);
  v_err := false;
  BEGIN
    PERFORM public.affiliate_get_marketing_toolkit();
  EXCEPTION WHEN insufficient_privilege THEN
    v_err := true;
  END;
  ASSERT v_err, 'Unapproved customer must be blocked from affiliate_get_marketing_toolkit()';

  -- 3. Non-admin partner CANNOT invoke admin marketing RPC
  PERFORM set_config('request.jwt.claims', json_build_object('sub', v_partner_uid, 'role', 'authenticated')::text, true);
  v_err := false;
  BEGIN
    PERFORM public.affiliate_admin_list_marketing_data();
  EXCEPTION WHEN insufficient_privilege THEN
    v_err := true;
  END;
  ASSERT v_err, 'Non-admin affiliate must be blocked from affiliate_admin_list_marketing_data()';

  -- 4. Approved active partner receives ONLY published content, non-archived resources,
  --    and published date-eligible campaigns with ZERO admin_internal_note keys
  v_toolkit := public.affiliate_get_marketing_toolkit();
  ASSERT jsonb_typeof(v_toolkit->'content') = 'array', 'Toolkit content must be array';
  ASSERT jsonb_typeof(v_toolkit->'resources') = 'array', 'Toolkit resources must be array';
  ASSERT jsonb_typeof(v_toolkit->'campaigns') = 'array', 'Toolkit campaigns must be array';
  ASSERT NOT (v_toolkit::text LIKE '%admin_internal_note%'), 'admin_internal_note must NEVER leak to affiliates';
  ASSERT NOT (v_toolkit::text LIKE '%woocommerce-health-review-draft%'), 'Draft campaigns must NEVER appear to affiliates';

  -- 5. Workflow breakdown extension inside affiliate_get_my_conversion_summary
  INSERT INTO public.affiliate_conversions (
    affiliate_id, referral_code, workflow_type, submission_reference, idempotency_key,
    landing_path, attributed_at, status
  )
  VALUES
    (v_affiliate_id, 'MKTPARTNER269', 'consultation_booking', 'BOOK-P269-TEST-01', 'idem-book-p269-test-01', '/book-appointment/', now(), 'pending_verification'),
    (v_affiliate_id, 'MKTPARTNER269', 'carebot_lead', 'LEAD-P269-TEST-01', 'idem-lead-p269-test-01', '/services/', now(), 'verified');

  v_summary := public.affiliate_get_my_conversion_summary(30);
  ASSERT (v_summary->'workflow_breakdown'->>'consultation_booking')::integer = 1, 'consultation_booking count must equal 1';
  ASSERT (v_summary->'workflow_breakdown'->>'carebot_lead')::integer = 1, 'carebot_lead count must equal 1';
  ASSERT (v_summary->'workflow_breakdown'->>'account_registration')::integer = 0, 'account_registration count must equal 0';

  -- 6. Admin can see drafts, create campaign, validate date range, and pause campaign with audit log
  PERFORM set_config('request.jwt.claims', json_build_object('sub', v_admin_uid, 'role', 'authenticated')::text, true);
  v_admin_data := public.affiliate_admin_list_marketing_data();
  ASSERT (v_admin_data->'campaigns')::text LIKE '%woocommerce-health-review-draft%', 'Admin must see draft campaigns';

  v_err := false;
  BEGIN
    PERFORM public.affiliate_admin_upsert_campaign(
      p_slug => 'invalid-dates-campaign',
      p_title => 'Invalid Dates Campaign',
      p_description => 'Testing reversed start and end dates validation.',
      p_starts_at => now() + interval '10 days',
      p_ends_at => now() - interval '1 day',
      p_promotional_copy => 'Copy placeholder text: {{REFERRAL_URL}}',
      p_status => 'draft'
    );
  EXCEPTION WHEN OTHERS THEN
    v_err := true;
  END;
  ASSERT v_err, 'Reversed campaign dates must be rejected';

  v_campaign := public.affiliate_admin_upsert_campaign(
    p_slug => 'spring-speed-test-p269',
    p_title => 'Spring Speed Review Test',
    p_description => 'Focus campaign for Core Web Vitals checks with genuine route.',
    p_supported_services => ARRAY['WordPress Speed Optimisation'],
    p_starts_at => now() - interval '1 hour',
    p_ends_at => now() + interval '7 days',
    p_promotional_copy => 'Review WPCarePoint speed services: {{REFERRAL_URL}}',
    p_destination_paths => ARRAY['/wordpress-speed-optimisation/'],
    p_status => 'published',
    p_admin_internal_note => 'Private admin note — must stay hidden'
  );
  v_campaign_id := (v_campaign->>'id')::uuid;

  PERFORM public.affiliate_admin_set_campaign_status(v_campaign_id, 'paused', 'P2.69 rollback test');

  -- 7. Paused campaign must immediately disappear from partner toolkit
  PERFORM set_config('request.jwt.claims', json_build_object('sub', v_partner_uid, 'role', 'authenticated')::text, true);
  v_toolkit := public.affiliate_get_marketing_toolkit();
  ASSERT NOT ((v_toolkit->'campaigns')::text LIKE '%spring-speed-test-p269%'), 'Paused campaign must be hidden from affiliates';

  RAISE NOTICE 'WPCP-P2.69-V01 marketing toolkit SQL checks PASSED.';
END;
$$;

ROLLBACK;
