-- ============================================================================
-- WPCarePoint Unified Customer Account & Affiliate Resubmission Workflow
-- Task: WPCP-P2.67-V01 (Stage 2 Local Repository Only)
-- ============================================================================
-- Backwards-compatible migration extending P2.63-P2.66:
--   1. Adds 'resubmit_required' status to public.affiliate_applications.
--   2. Adds audience_description, applicant_resubmission_instructions, and
--      previous_application_id (immutable resubmission chain preserving prior
--      submissions verbatim).
--   3. Preserves single-role architecture: customer_profiles.account_type
--      remains strictly locked to 'customer'. Affiliate approval ONLY attaches
--      an affiliate entitlement row in public.affiliates.
--   4. Adds admin-only RPC affiliate_admin_request_resubmission().
--   5. Updates customer_get_my_affiliate_status() to expose 'resubmit_required',
--      applicant-safe resubmission instructions, and redacted submission
--      history (NEVER admin_internal_note or reviewed_by).
--   6. Updates customer_submit_affiliate_application() to accept optional
--      p_audience_description and link resubmissions to prior rows.
--   7. Updates affiliate_admin_list_applications() to expose new fields and
--      prioritise pending_review and resubmit_required applications.
--   8. Re-asserts revocations preventing client self-provisioning bypasses.
--
-- Rollback guidance (only if needed before live resubmissions exist):
--   - Drop affiliate_admin_request_resubmission(uuid, text, text).
--   - Re-apply the P2.66 definitions of customer_get_my_affiliate_status(),
--     customer_submit_affiliate_application(), and affiliate_admin_list_applications().
--   - Leave additive columns intact so historical application rows are never lost.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Widen public.affiliate_applications status CHECK constraint idempotently
-- ----------------------------------------------------------------------------
DO $$
DECLARE
  v_conname text;
BEGIN
  FOR v_conname IN
    SELECT c.conname
    FROM pg_constraint c
    JOIN pg_class t ON t.oid = c.conrelid
    JOIN pg_namespace n ON n.oid = t.relnamespace
    WHERE n.nspname = 'public'
      AND t.relname = 'affiliate_applications'
      AND c.contype = 'c'
      AND pg_get_constraintdef(c.oid) ILIKE '%status%'
      AND pg_get_constraintdef(c.oid) ILIKE '%pending_review%'
  LOOP
    EXECUTE format('ALTER TABLE public.affiliate_applications DROP CONSTRAINT %I', v_conname);
  END LOOP;
END;
$$;

ALTER TABLE public.affiliate_applications
  ADD CONSTRAINT affiliate_applications_status_chk
  CHECK (status IN ('pending_review', 'resubmit_required', 'approved', 'rejected', 'withdrawn'));

-- ----------------------------------------------------------------------------
-- 2. Additive columns for audience details, resubmission instructions & history
-- ----------------------------------------------------------------------------
ALTER TABLE public.affiliate_applications
  ADD COLUMN IF NOT EXISTS audience_description text
    CHECK (audience_description IS NULL OR char_length(audience_description) <= 2000);

ALTER TABLE public.affiliate_applications
  ADD COLUMN IF NOT EXISTS applicant_resubmission_instructions text
    CHECK (applicant_resubmission_instructions IS NULL OR char_length(applicant_resubmission_instructions) <= 1000);

ALTER TABLE public.affiliate_applications
  ADD COLUMN IF NOT EXISTS previous_application_id uuid
    REFERENCES public.affiliate_applications(id) ON DELETE SET NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint c
    JOIN pg_class t ON t.oid = c.conrelid
    JOIN pg_namespace n ON n.oid = t.relnamespace
    WHERE n.nspname = 'public'
      AND t.relname = 'affiliate_applications'
      AND c.conname = 'affiliate_applications_resubmit_chk'
  ) THEN
    ALTER TABLE public.affiliate_applications
      ADD CONSTRAINT affiliate_applications_resubmit_chk CHECK (
        (status = 'resubmit_required'
          AND reviewed_at IS NOT NULL
          AND applicant_resubmission_instructions IS NOT NULL)
        OR (status <> 'resubmit_required')
      );
  END IF;
END;
$$;

CREATE INDEX IF NOT EXISTS idx_affiliate_applications_prev_app
  ON public.affiliate_applications (previous_application_id)
  WHERE previous_application_id IS NOT NULL;

-- ----------------------------------------------------------------------------
-- 3. Re-assert single-role and self-provisioning security invariants
-- ----------------------------------------------------------------------------
REVOKE EXECUTE ON FUNCTION public.affiliate_create_profile(text, text) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.affiliate_generate_referral_code(text) FROM PUBLIC, anon, authenticated;

-- ----------------------------------------------------------------------------
-- 4. RPC: customer_get_my_affiliate_status()
--    Single-role ('customer') + safe applicant subset + redacted history.
--    NEVER exposes admin_internal_note or reviewed_by.
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.customer_get_my_affiliate_status()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_affiliate public.affiliates;
  v_app public.affiliate_applications;
  v_app_payload jsonb := NULL;
  v_history_payload jsonb := '[]'::jsonb;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  -- Latest application (applicant-safe columns ONLY — zero internal notes or reviewer UUID)
  SELECT * INTO v_app
  FROM public.affiliate_applications
  WHERE user_id = v_uid
  ORDER BY created_at DESC, id DESC
  LIMIT 1;

  IF FOUND THEN
    v_app_payload := jsonb_build_object(
      'id', v_app.id,
      'applicant_name', v_app.applicant_name,
      'applicant_email', v_app.applicant_email,
      'country_code', v_app.country_code,
      'preferred_market', v_app.preferred_market,
      'website_url', v_app.website_url,
      'promotion_channels', v_app.promotion_channels,
      'audience_description', v_app.audience_description,
      'relevant_experience', v_app.relevant_experience,
      'application_reason', v_app.application_reason,
      'terms_accepted', v_app.terms_accepted,
      'terms_accepted_at', v_app.terms_accepted_at,
      'status', v_app.status,
      'reviewed_at', v_app.reviewed_at,
      'applicant_resubmission_instructions', v_app.applicant_resubmission_instructions,
      'applicant_rejection_reason', v_app.applicant_rejection_reason,
      'resubmission_allowed', v_app.resubmission_allowed,
      'previous_application_id', v_app.previous_application_id,
      'created_at', v_app.created_at,
      'updated_at', v_app.updated_at
    );
  END IF;

  -- Redacted submission history (up to 10 most recent; applicant-safe fields only)
  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'id', h.id,
        'status', h.status,
        'preferred_market', h.preferred_market,
        'country_code', h.country_code,
        'created_at', h.created_at,
        'reviewed_at', h.reviewed_at,
        'applicant_resubmission_instructions', h.applicant_resubmission_instructions,
        'applicant_rejection_reason', h.applicant_rejection_reason,
        'previous_application_id', h.previous_application_id
      )
      ORDER BY h.created_at DESC, h.id DESC
    ),
    '[]'::jsonb
  )
  INTO v_history_payload
  FROM (
    SELECT
      id,
      status,
      preferred_market,
      country_code,
      created_at,
      reviewed_at,
      applicant_resubmission_instructions,
      applicant_rejection_reason,
      previous_application_id
    FROM public.affiliate_applications
    WHERE user_id = v_uid
    ORDER BY created_at DESC, id DESC
    LIMIT 10
  ) h;

  -- Authoritative affiliate entitlement check (does NOT change account_type)
  SELECT * INTO v_affiliate
  FROM public.affiliates
  WHERE user_id = v_uid;

  IF FOUND THEN
    IF v_affiliate.is_active THEN
      RETURN jsonb_build_object(
        'account_type', 'customer',
        'status', 'approved',
        'can_apply', false,
        'can_access_dashboard', true,
        'application', v_app_payload,
        'application_history', v_history_payload,
        'affiliate', jsonb_build_object(
          'id', v_affiliate.id,
          'referral_code', v_affiliate.referral_code,
          'display_name', v_affiliate.display_name,
          'is_active', v_affiliate.is_active
        )
      );
    ELSE
      RETURN jsonb_build_object(
        'account_type', 'customer',
        'status', 'suspended',
        'can_apply', false,
        'can_access_dashboard', false,
        'application', v_app_payload,
        'application_history', v_history_payload,
        'affiliate', NULL
      );
    END IF;
  END IF;

  IF v_app.id IS NOT NULL THEN
    IF v_app.status = 'pending_review' THEN
      RETURN jsonb_build_object(
        'account_type', 'customer',
        'status', 'pending_review',
        'can_apply', false,
        'can_access_dashboard', false,
        'application', v_app_payload,
        'application_history', v_history_payload,
        'affiliate', NULL
      );
    ELSIF v_app.status = 'resubmit_required' THEN
      RETURN jsonb_build_object(
        'account_type', 'customer',
        'status', 'resubmit_required',
        'can_apply', true,
        'can_access_dashboard', false,
        'application', v_app_payload,
        'application_history', v_history_payload,
        'affiliate', NULL
      );
    ELSIF v_app.status = 'rejected' THEN
      RETURN jsonb_build_object(
        'account_type', 'customer',
        'status', 'rejected',
        'can_apply', v_app.resubmission_allowed,
        'can_access_dashboard', false,
        'application', v_app_payload,
        'application_history', v_history_payload,
        'affiliate', NULL
      );
    END IF;
  END IF;

  RETURN jsonb_build_object(
    'account_type', 'customer',
    'status', 'not_applied',
    'can_apply', true,
    'can_access_dashboard', false,
    'application', v_app_payload,
    'application_history', v_history_payload,
    'affiliate', NULL
  );
END;
$$;

REVOKE ALL ON FUNCTION public.customer_get_my_affiliate_status() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.customer_get_my_affiliate_status() TO authenticated;

-- ----------------------------------------------------------------------------
-- 5. RPC: customer_submit_affiliate_application()
--    Accepts optional p_audience_description and preserves previous application
--    history when resubmitting from resubmit_required or allowed rejection.
-- ----------------------------------------------------------------------------
DROP FUNCTION IF EXISTS public.customer_submit_affiliate_application(
  text, text, text, text[], text, text, boolean, text
);

CREATE OR REPLACE FUNCTION public.customer_submit_affiliate_application(
  p_applicant_name text,
  p_country_code text,
  p_preferred_market text,
  p_promotion_channels text[],
  p_relevant_experience text,
  p_application_reason text,
  p_terms_accepted boolean,
  p_website_url text DEFAULT NULL,
  p_audience_description text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_profile public.customer_profiles;
  v_name text := btrim(COALESCE(p_applicant_name, ''));
  v_country text := upper(btrim(COALESCE(p_country_code, '')));
  v_market text := upper(btrim(COALESCE(p_preferred_market, '')));
  v_url text := NULLIF(btrim(COALESCE(p_website_url, '')), '');
  v_audience text := NULLIF(btrim(COALESCE(p_audience_description, '')), '');
  v_exp text := btrim(COALESCE(p_relevant_experience, ''));
  v_reason text := btrim(COALESCE(p_application_reason, ''));
  v_channels text[];
  v_last_app public.affiliate_applications;
  v_prev_id uuid := NULL;
  v_action text := 'application_submitted';
  v_created public.affiliate_applications;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  IF COALESCE(p_terms_accepted, false) IS NOT TRUE THEN
    RAISE EXCEPTION 'You must agree to the affiliate programme terms to apply.';
  END IF;

  IF char_length(v_name) < 2 OR char_length(v_name) > 120 THEN
    RAISE EXCEPTION 'Applicant name must be between 2 and 120 characters.';
  END IF;

  IF NOT public.affiliate_validate_market_country(v_market, v_country) THEN
    RAISE EXCEPTION 'Invalid market/country combination: BDT requires BD; USD excludes BD, IN, and PK.';
  END IF;

  IF v_url IS NOT NULL AND (v_url !~ '^https?://' OR char_length(v_url) > 500) THEN
    RAISE EXCEPTION 'Website URL must start with http:// or https://.';
  END IF;

  IF v_audience IS NOT NULL AND (char_length(v_audience) < 10 OR char_length(v_audience) > 2000) THEN
    RAISE EXCEPTION 'Audience or business description must be between 10 and 2,000 characters.';
  END IF;

  SELECT COALESCE(array_agg(DISTINCT btrim(ch)), ARRAY[]::text[])
  INTO v_channels
  FROM unnest(COALESCE(p_promotion_channels, ARRAY[]::text[])) AS ch
  WHERE btrim(ch) <> '';

  IF array_length(v_channels, 1) IS NULL OR array_length(v_channels, 1) < 1 OR array_length(v_channels, 1) > 10 THEN
    RAISE EXCEPTION 'Select between 1 and 10 promotion channels.';
  END IF;

  IF char_length(v_exp) < 10 OR char_length(v_exp) > 2000 THEN
    RAISE EXCEPTION 'Please describe your relevant experience (10-2000 characters).';
  END IF;

  IF char_length(v_reason) < 10 OR char_length(v_reason) > 2000 THEN
    RAISE EXCEPTION 'Please share your reason for applying (10-2000 characters).';
  END IF;

  -- Ensure normal customer profile exists first (always account_type = 'customer')
  v_profile := public.customer_ensure_profile(v_name);

  IF v_profile.account_status <> 'active' THEN
    RAISE EXCEPTION 'Your customer account is not active and cannot submit an application.';
  END IF;

  -- Block if user already has an affiliate entitlement row (active or suspended)
  IF EXISTS (SELECT 1 FROM public.affiliates WHERE user_id = v_uid) THEN
    RAISE EXCEPTION 'An affiliate record already exists for this account.';
  END IF;

  -- Block duplicate pending applications
  IF EXISTS (
    SELECT 1 FROM public.affiliate_applications
    WHERE user_id = v_uid AND status = 'pending_review'
  ) THEN
    RAISE EXCEPTION 'You already have an affiliate application under review.';
  END IF;

  -- Inspect previous latest application to enforce resubmission policy and link history
  SELECT * INTO v_last_app
  FROM public.affiliate_applications
  WHERE user_id = v_uid
  ORDER BY created_at DESC, id DESC
  LIMIT 1;

  IF FOUND THEN
    IF v_last_app.status = 'rejected' AND v_last_app.resubmission_allowed IS NOT TRUE THEN
      RAISE EXCEPTION 'Re-application is currently closed for this account. Contact WPCarePoint support if you believe this should be reviewed.';
    END IF;

    IF v_last_app.status IN ('resubmit_required', 'rejected', 'withdrawn') THEN
      v_prev_id := v_last_app.id;
      v_action := 'application_resubmitted';
    END IF;
  END IF;

  -- Preserve the previous row verbatim; insert a brand-new pending_review row linked via previous_application_id
  INSERT INTO public.affiliate_applications (
    user_id,
    applicant_name,
    applicant_email,
    country_code,
    preferred_market,
    website_url,
    promotion_channels,
    audience_description,
    relevant_experience,
    application_reason,
    terms_accepted,
    terms_accepted_at,
    status,
    previous_application_id
  )
  VALUES (
    v_uid,
    v_name,
    v_profile.email,
    v_country,
    v_market,
    v_url,
    v_channels,
    v_audience,
    v_exp,
    v_reason,
    true,
    now(),
    'pending_review',
    v_prev_id
  )
  RETURNING * INTO v_created;

  -- Record non-sensitive audit entry
  INSERT INTO public.affiliate_admin_audit_logs (
    actor_user_id,
    action,
    entity_type,
    entity_id,
    summary,
    before_state,
    after_state
  )
  VALUES (
    v_uid,
    v_action,
    'application',
    v_created.id,
    CASE
      WHEN v_prev_id IS NOT NULL THEN
        format('Affiliate application resubmitted by %s (%s / %s)', v_name, v_market, v_country)
      ELSE
        format('Affiliate application submitted by %s (%s / %s)', v_name, v_market, v_country)
    END,
    CASE
      WHEN v_prev_id IS NOT NULL THEN
        jsonb_build_object('previous_application_id', v_prev_id, 'previous_status', v_last_app.status)
      ELSE NULL
    END,
    jsonb_build_object(
      'user_id', v_uid,
      'status', 'pending_review',
      'preferred_market', v_market,
      'country_code', v_country,
      'previous_application_id', v_prev_id
    )
  );

  RETURN jsonb_build_object(
    'id', v_created.id,
    'status', v_created.status,
    'preferred_market', v_created.preferred_market,
    'country_code', v_created.country_code,
    'previous_application_id', v_created.previous_application_id,
    'created_at', v_created.created_at
  );
END;
$$;

REVOKE ALL ON FUNCTION public.customer_submit_affiliate_application(
  text, text, text, text[], text, text, boolean, text, text
) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.customer_submit_affiliate_application(
  text, text, text, text[], text, text, boolean, text, text
) TO authenticated;

-- ----------------------------------------------------------------------------
-- 6. Admin RPC: affiliate_admin_request_resubmission()
--    Moves pending_review -> resubmit_required with applicant-safe instructions
--    and optional private internal note. Logs immutable audit entry.
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.affiliate_admin_request_resubmission(
  p_application_id uuid,
  p_applicant_instructions text,
  p_admin_internal_note text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_admin_uid uuid := auth.uid();
  v_app public.affiliate_applications;
  v_instructions text := btrim(COALESCE(p_applicant_instructions, ''));
  v_note text := NULLIF(btrim(COALESCE(p_admin_internal_note, '')), '');
BEGIN
  IF NOT public.affiliate_is_admin() THEN
    RAISE EXCEPTION 'Forbidden: Affiliate administrator privileges required.';
  END IF;

  IF char_length(v_instructions) < 10 OR char_length(v_instructions) > 1000 THEN
    RAISE EXCEPTION 'Provide applicant-safe resubmission instructions (10-1000 characters).';
  END IF;

  SELECT * INTO v_app
  FROM public.affiliate_applications
  WHERE id = p_application_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Affiliate application not found.';
  END IF;

  IF v_app.status <> 'pending_review' THEN
    RAISE EXCEPTION 'Resubmission can only be requested from status "pending_review". Current status: "%".', v_app.status;
  END IF;

  UPDATE public.affiliate_applications
  SET
    status = 'resubmit_required',
    affiliate_id = NULL,
    reviewed_by = v_admin_uid,
    reviewed_at = now(),
    applicant_resubmission_instructions = v_instructions,
    applicant_rejection_reason = NULL,
    admin_internal_note = left(v_note, 1500),
    resubmission_allowed = true
  WHERE id = v_app.id
  RETURNING * INTO v_app;

  INSERT INTO public.affiliate_admin_audit_logs (
    actor_user_id,
    action,
    entity_type,
    entity_id,
    summary,
    before_state,
    after_state
  )
  VALUES (
    v_admin_uid,
    'application_resubmission_requested',
    'application',
    v_app.id,
    format('Requested resubmission for %s', v_app.applicant_name),
    jsonb_build_object('status', 'pending_review'),
    jsonb_build_object(
      'status', 'resubmit_required',
      'resubmission_allowed', true,
      'applicant_resubmission_instructions', v_instructions,
      'internal_note_present', v_note IS NOT NULL
    )
  );

  RETURN jsonb_build_object(
    'application_id', v_app.id,
    'status', v_app.status,
    'resubmission_allowed', true,
    'reviewed_at', v_app.reviewed_at
  );
END;
$$;

REVOKE ALL ON FUNCTION public.affiliate_admin_request_resubmission(uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.affiliate_admin_request_resubmission(uuid, text, text) TO authenticated;

-- ----------------------------------------------------------------------------
-- 7. Admin RPC: affiliate_admin_list_applications()
--    Drops and recreates because RETURNS TABLE adds new columns.
-- ----------------------------------------------------------------------------
DROP FUNCTION IF EXISTS public.affiliate_admin_list_applications();

CREATE OR REPLACE FUNCTION public.affiliate_admin_list_applications()
RETURNS TABLE (
  id uuid,
  user_id uuid,
  applicant_name text,
  applicant_email text,
  country_code text,
  preferred_market text,
  website_url text,
  promotion_channels text[],
  audience_description text,
  relevant_experience text,
  application_reason text,
  terms_accepted boolean,
  terms_accepted_at timestamptz,
  status text,
  affiliate_id uuid,
  affiliate_referral_code text,
  affiliate_is_active boolean,
  reviewed_by uuid,
  reviewed_at timestamptz,
  admin_internal_note text,
  applicant_resubmission_instructions text,
  applicant_rejection_reason text,
  resubmission_allowed boolean,
  previous_application_id uuid,
  customer_account_status text,
  customer_company_name text,
  created_at timestamptz,
  updated_at timestamptz
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NOT public.affiliate_is_admin() THEN
    RAISE EXCEPTION 'Forbidden: Affiliate administrator privileges required.';
  END IF;

  RETURN QUERY
  SELECT
    app.id,
    app.user_id,
    app.applicant_name,
    app.applicant_email,
    app.country_code,
    app.preferred_market,
    app.website_url,
    app.promotion_channels,
    app.audience_description,
    app.relevant_experience,
    app.application_reason,
    app.terms_accepted,
    app.terms_accepted_at,
    app.status,
    app.affiliate_id,
    aff.referral_code AS affiliate_referral_code,
    aff.is_active AS affiliate_is_active,
    app.reviewed_by,
    app.reviewed_at,
    app.admin_internal_note,
    app.applicant_resubmission_instructions,
    app.applicant_rejection_reason,
    app.resubmission_allowed,
    app.previous_application_id,
    cp.account_status AS customer_account_status,
    cp.company_name AS customer_company_name,
    app.created_at,
    app.updated_at
  FROM public.affiliate_applications app
  LEFT JOIN public.affiliates aff ON aff.id = app.affiliate_id
  LEFT JOIN public.customer_profiles cp ON cp.user_id = app.user_id
  ORDER BY
    CASE
      WHEN app.status = 'pending_review' THEN 0
      WHEN app.status = 'resubmit_required' THEN 1
      ELSE 2
    END,
    app.created_at DESC;
END;
$$;

REVOKE ALL ON FUNCTION public.affiliate_admin_list_applications() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.affiliate_admin_list_applications() TO authenticated;
