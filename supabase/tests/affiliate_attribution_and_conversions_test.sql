-- ============================================================================
-- WPCarePoint Affiliate Attribution & Conversion Integration — SQL Tests
-- Task: WPCP-P2.68-V01 (Rollback-Safe: Execute Inside Single Transaction)
-- ============================================================================
-- Run against a staging Supabase PostgreSQL instance AFTER applying
-- migrations 000100 through 000700. Every mutation rolls back cleanly.
-- ============================================================================

BEGIN;

DO $$
DECLARE
  v_admin_uid uuid := '00000000-0000-4000-8000-00000000a001';
  v_partner_uid uuid := '00000000-0000-4000-8000-00000000b001';
  v_customer_uid uuid := '00000000-0000-4000-8000-00000000c001';
  v_other_uid uuid := '00000000-0000-4000-8000-00000000d001';
  v_affiliate_id uuid;
  v_val jsonb;
  v_rec jsonb;
  v_dup jsonb;
  v_conv_id uuid;
  v_summary jsonb;
  v_promoted jsonb;
  v_referral_id uuid;
  v_blocked boolean := false;
BEGIN
  -- Seed minimal auth users in staging/local transaction only
  INSERT INTO auth.users (id, email)
  VALUES
    (v_admin_uid, 'admin-p268@example.invalid'),
    (v_partner_uid, 'partner-p268@example.invalid'),
    (v_customer_uid, 'customer-p268@example.invalid'),
    (v_other_uid, 'other-p268@example.invalid')
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.affiliate_admins (user_id, note)
  VALUES (v_admin_uid, 'P2.68 SQL test admin')
  ON CONFLICT (user_id) DO NOTHING;

  -- Active affiliate owned by v_partner_uid
  INSERT INTO public.affiliates (user_id, referral_code, display_name, is_active)
  VALUES (v_partner_uid, 'TESTP268', 'Test Partner P268', true)
  RETURNING id INTO v_affiliate_id;

  -- 1. Validate active vs invalid vs unknown codes
  v_val := public.affiliate_validate_referral_code('TESTP268');
  ASSERT (v_val->>'valid')::boolean = true, 'Expected active code to validate true';

  v_val := public.affiliate_validate_referral_code('bad');
  ASSERT (v_val->>'valid')::boolean = false, 'Expected short code to validate false';

  v_val := public.affiliate_validate_referral_code('DOESNOTEXIST1');
  ASSERT (v_val->>'valid')::boolean = false AND v_val->>'reason' = 'unknown_code',
    'Expected unknown code to return unknown_code';

  -- 2. Block self-referral when signed-in affiliate submits with own code
  PERFORM set_config('request.jwt.claims', json_build_object('sub', v_partner_uid::text, 'role', 'authenticated')::text, true);
  v_rec := public.affiliate_record_conversion(
    'TESTP268',
    'consultation_booking',
    'WPC-APT-SELF1',
    'idem-self-00001',
    now(),
    '/book-appointment/',
    'USD',
    'GB',
    NULL
  );
  ASSERT (v_rec->>'recorded')::boolean = false AND v_rec->>'reason' = 'self_referral_blocked',
    'Expected self-referral to be blocked';

  -- 3. Block expired attribution (older than 30 days)
  PERFORM set_config('request.jwt.claims', json_build_object('sub', v_customer_uid::text, 'role', 'authenticated')::text, true);
  v_rec := public.affiliate_record_conversion(
    'TESTP268',
    'consultation_booking',
    'WPC-APT-EXP01',
    'idem-exp-00001',
    now() - interval '31 days',
    '/book-appointment/',
    'USD',
    'GB',
    NULL
  );
  ASSERT (v_rec->>'recorded')::boolean = false AND v_rec->>'reason' = 'attribution_expired',
    'Expected 31-day attribution to expire';

  -- 4. Valid conversion records as pending_verification (NEVER auto-approved)
  v_rec := public.affiliate_record_conversion(
    'TESTP268',
    'consultation_booking',
    'WPC-APT-12345-ABCD',
    'consultation_booking:WPC-APT-12345-ABCD',
    now() - interval '2 days',
    '/book-appointment/',
    'USD',
    'GB',
    NULL
  );
  ASSERT (v_rec->>'recorded')::boolean = true AND v_rec->>'status' = 'pending_verification',
    'Expected valid conversion to enter pending_verification';
  v_conv_id := (v_rec->>'conversion_id')::uuid;

  -- 5. Duplicate idempotency returns duplicate=true without creating new row
  v_dup := public.affiliate_record_conversion(
    'TESTP268',
    'consultation_booking',
    'WPC-APT-12345-ABCD',
    'consultation_booking:WPC-APT-12345-ABCD',
    now() - interval '1 day',
    '/book-appointment/',
    'USD',
    'GB',
    NULL
  );
  ASSERT (v_dup->>'duplicate')::boolean = true AND (v_dup->>'conversion_id')::uuid = v_conv_id,
    'Expected duplicate submission to return original conversion_id';

  -- 6. Partner summary exposes redacted fields only (no customer_user_id or admin notes)
  PERFORM set_config('request.jwt.claims', json_build_object('sub', v_partner_uid::text, 'role', 'authenticated')::text, true);
  v_summary := public.affiliate_get_my_conversion_summary(30);
  ASSERT (v_summary->>'attributed_leads')::integer = 1, 'Expected 1 attributed lead';
  ASSERT (v_summary->>'pending_conversions')::integer = 1, 'Expected 1 pending conversion';
  ASSERT NOT ((v_summary->'recent_activity'->0) ? 'customer_user_id'),
    'Partner summary MUST NOT expose customer_user_id';
  ASSERT NOT ((v_summary->'recent_activity'->0) ? 'admin_internal_note'),
    'Partner summary MUST NOT expose admin_internal_note';

  -- 7. Unapproved/other account cannot read partner summary or admin review queue
  PERFORM set_config('request.jwt.claims', json_build_object('sub', v_other_uid::text, 'role', 'authenticated')::text, true);
  v_blocked := false;
  BEGIN
    PERFORM public.affiliate_get_my_conversion_summary(30);
  EXCEPTION WHEN insufficient_privilege THEN
    v_blocked := true;
  END;
  ASSERT v_blocked = true, 'Expected non-affiliate account to be blocked from summary';

  v_blocked := false;
  BEGIN
    PERFORM public.affiliate_admin_list_conversions();
  EXCEPTION WHEN insufficient_privilege THEN
    v_blocked := true;
  END;
  ASSERT v_blocked = true, 'Expected non-admin account to be blocked from admin conversion list';

  -- 8. Admin marks conversion commission_eligible and promotes to pending referral
  PERFORM set_config('request.jwt.claims', json_build_object('sub', v_admin_uid::text, 'role', 'authenticated')::text, true);
  PERFORM public.affiliate_admin_review_conversion(v_conv_id, 'commission_eligible', 'Verified genuine project', 'Internal check ok');
  v_promoted := public.affiliate_admin_promote_conversion_to_referral(
    v_conv_id,
    'Acme UK Ltd',
    'GB',
    'USD',
    1200.00,
    'Promoted from consultation booking'
  );
  v_referral_id := (v_promoted->'referral'->>'id')::uuid;
  ASSERT (v_promoted->'referral'->>'status') = 'pending',
    'Promoted referral must enter pending status, NOT auto-approved';

  -- 9. Second promote attempt must fail (duplicate protection)
  v_blocked := false;
  BEGIN
    PERFORM public.affiliate_admin_promote_conversion_to_referral(
      v_conv_id,
      'Acme UK Ltd',
      'GB',
      'USD',
      1200.00,
      'Duplicate attempt'
    );
  EXCEPTION WHEN others THEN
    v_blocked := true;
  END;
  ASSERT v_blocked = true, 'Expected duplicate promotion to be blocked';

  -- 10. Audit logs captured both review & promotion
  ASSERT (
    SELECT count(*)
    FROM public.affiliate_admin_audit_logs
    WHERE entity_type = 'conversion' AND entity_id = v_conv_id
  ) >= 2, 'Expected conversion audit log entries';
END;
$$;

ROLLBACK;
