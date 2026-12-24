-- ============================================================================
-- WPCarePoint Customer Account Portal & Affiliate Application Workflow
-- Task: WPCP-P2.66-V01 (Stage 2 Local Repository Only)
-- ============================================================================
-- Backwards-compatible migration extending P2.63-P2.65:
--   1. Creates public.customer_profiles (default account_type = 'customer').
--   2. Creates public.affiliate_applications (pending_review -> approved/rejected).
--   3. Widens affiliate_admin_audit_logs.entity_type CHECK to allow
--      'customer' and 'application'.
--   4. Revokes direct client execution of public.affiliate_create_profile() so
--      normal customers can NEVER bypass admin approval to self-grant affiliate
--      privileges or referral codes.
--   5. Adds strict RLS + column-safe RPCs so applicants never read internal
--      admin review notes or forge roles/statuses.
--   6. Preserves ALL existing public.affiliates rows (P2.63-P2.65) untouched.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Widen audit entity_type CHECK constraint idempotently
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
      AND t.relname = 'affiliate_admin_audit_logs'
      AND c.contype = 'c'
      AND pg_get_constraintdef(c.oid) ILIKE '%entity_type%'
  LOOP
    EXECUTE format('ALTER TABLE public.affiliate_admin_audit_logs DROP CONSTRAINT %I', v_conname);
  END LOOP;
END;
$$;

ALTER TABLE public.affiliate_admin_audit_logs
  ADD CONSTRAINT affiliate_admin_audit_logs_entity_type_chk
  CHECK (entity_type IN ('settings', 'affiliate', 'referral', 'payout', 'ledger', 'customer', 'application'));

-- ----------------------------------------------------------------------------
-- 2. public.customer_profiles (one normal customer account per auth.users row)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.customer_profiles (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL CHECK (char_length(btrim(email)) BETWEEN 3 AND 254),
  full_name text NOT NULL CHECK (char_length(btrim(full_name)) BETWEEN 1 AND 120),
  account_type text NOT NULL DEFAULT 'customer' CHECK (account_type IN ('customer')),
  account_status text NOT NULL DEFAULT 'active' CHECK (account_status IN ('active', 'suspended')),
  country_code text CHECK (country_code IS NULL OR country_code ~ '^[A-Z]{2}$'),
  company_name text CHECK (company_name IS NULL OR char_length(company_name) <= 160),
  website_url text CHECK (website_url IS NULL OR (website_url ~ '^https?://' AND char_length(website_url) <= 500)),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.customer_profiles IS
  'Customer account profiles linked to Supabase Auth users. Always defaults to account_type = customer; admin and affiliate privileges are strictly separated.';

CREATE INDEX IF NOT EXISTS idx_customer_profiles_status_created
  ON public.customer_profiles (account_status, created_at DESC);

DROP TRIGGER IF EXISTS trg_customer_profiles_updated_at ON public.customer_profiles;
CREATE TRIGGER trg_customer_profiles_updated_at
  BEFORE UPDATE ON public.customer_profiles
  FOR EACH ROW EXECUTE FUNCTION public.affiliate_set_updated_at();

-- Defense-in-depth trigger preventing non-admin clients from altering identity/role/status
CREATE OR REPLACE FUNCTION public.customer_guard_profile_update()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  IF current_setting('app.affiliate_trusted_rpc', true) = 'on' OR public.affiliate_is_admin() THEN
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
$$;

DROP TRIGGER IF EXISTS trg_customer_profiles_guard ON public.customer_profiles;
CREATE TRIGGER trg_customer_profiles_guard
  BEFORE UPDATE ON public.customer_profiles
  FOR EACH ROW EXECUTE FUNCTION public.customer_guard_profile_update();

-- ----------------------------------------------------------------------------
-- 3. public.affiliate_applications
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.affiliate_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  applicant_name text NOT NULL CHECK (char_length(btrim(applicant_name)) BETWEEN 2 AND 120),
  applicant_email text NOT NULL CHECK (char_length(btrim(applicant_email)) BETWEEN 3 AND 254),
  country_code text NOT NULL CHECK (country_code ~ '^[A-Z]{2}$'),
  preferred_market text NOT NULL CHECK (preferred_market IN ('BDT', 'USD')),
  website_url text CHECK (website_url IS NULL OR (website_url ~ '^https?://' AND char_length(website_url) <= 500)),
  promotion_channels text[] NOT NULL CHECK (array_length(promotion_channels, 1) BETWEEN 1 AND 10),
  relevant_experience text NOT NULL CHECK (char_length(btrim(relevant_experience)) BETWEEN 10 AND 2000),
  application_reason text NOT NULL CHECK (char_length(btrim(application_reason)) BETWEEN 10 AND 2000),
  terms_accepted boolean NOT NULL CHECK (terms_accepted = true),
  terms_accepted_at timestamptz NOT NULL DEFAULT now(),

  status text NOT NULL DEFAULT 'pending_review'
    CHECK (status IN ('pending_review', 'approved', 'rejected', 'withdrawn')),

  -- Populated ONLY by atomic admin approval RPC
  affiliate_id uuid REFERENCES public.affiliates(id) ON DELETE SET NULL,
  reviewed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  reviewed_at timestamptz,
  admin_internal_note text CHECK (admin_internal_note IS NULL OR char_length(admin_internal_note) <= 1500),
  applicant_rejection_reason text CHECK (applicant_rejection_reason IS NULL OR char_length(applicant_rejection_reason) <= 1000),
  resubmission_allowed boolean NOT NULL DEFAULT false,

  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT affiliate_applications_market_country_chk
    CHECK (public.affiliate_validate_market_country(preferred_market, country_code)),
  CONSTRAINT affiliate_applications_approved_chk CHECK (
    (status = 'approved' AND affiliate_id IS NOT NULL AND reviewed_at IS NOT NULL)
    OR (status <> 'approved')
  ),
  CONSTRAINT affiliate_applications_rejected_chk CHECK (
    (status = 'rejected' AND reviewed_at IS NOT NULL AND applicant_rejection_reason IS NOT NULL)
    OR (status <> 'rejected')
  )
);

COMMENT ON TABLE public.affiliate_applications IS
  'Customer applications to join the WPCarePoint Affiliate Partner Programme. Pending applicants receive zero affiliate privileges until approved by an authorised administrator.';

-- Guarantee at most ONE pending application and ONE approved application per user
CREATE UNIQUE INDEX IF NOT EXISTS idx_affiliate_applications_one_pending_per_user
  ON public.affiliate_applications (user_id)
  WHERE status = 'pending_review';

CREATE UNIQUE INDEX IF NOT EXISTS idx_affiliate_applications_one_approved_per_user
  ON public.affiliate_applications (user_id)
  WHERE status = 'approved';

CREATE INDEX IF NOT EXISTS idx_affiliate_applications_status_created
  ON public.affiliate_applications (status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_affiliate_applications_user_created
  ON public.affiliate_applications (user_id, created_at DESC);

DROP TRIGGER IF EXISTS trg_affiliate_applications_updated_at ON public.affiliate_applications;
CREATE TRIGGER trg_affiliate_applications_updated_at
  BEFORE UPDATE ON public.affiliate_applications
  FOR EACH ROW EXECUTE FUNCTION public.affiliate_set_updated_at();

-- ----------------------------------------------------------------------------
-- 4. Strict Row Level Security & Privilege Revocations
-- ----------------------------------------------------------------------------
ALTER TABLE public.customer_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.affiliate_applications ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.customer_profiles FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.affiliate_applications FROM PUBLIC, anon, authenticated;

-- Customers may only SELECT/UPDATE their own permitted columns via RLS + trigger;
-- creation goes strictly through customer_ensure_profile().
GRANT SELECT ON TABLE public.customer_profiles TO authenticated;
GRANT UPDATE (full_name, country_code, company_name, website_url) ON TABLE public.customer_profiles TO authenticated;

DROP POLICY IF EXISTS customer_profiles_select_own_or_admin ON public.customer_profiles;
CREATE POLICY customer_profiles_select_own_or_admin
  ON public.customer_profiles
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid() OR public.affiliate_is_admin());

DROP POLICY IF EXISTS customer_profiles_update_own ON public.customer_profiles;
CREATE POLICY customer_profiles_update_own
  ON public.customer_profiles
  FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- No direct client SELECT/INSERT/UPDATE/DELETE on affiliate_applications.
-- Applicants read strictly redacted status via customer_get_my_affiliate_status()
-- so admin_internal_note & reviewer UUID are NEVER exposed.
-- Admins read via affiliate_admin_list_applications() after affiliate_is_admin() check.
DROP POLICY IF EXISTS affiliate_applications_admin_select ON public.affiliate_applications;
CREATE POLICY affiliate_applications_admin_select
  ON public.affiliate_applications
  FOR SELECT
  TO authenticated
  USING (public.affiliate_is_admin());

-- CLOSE SELF-PROVISIONING BYPASS: normal users must NOT call affiliate_create_profile()
-- directly; affiliate accounts are created exclusively by affiliate_admin_approve_application().
REVOKE EXECUTE ON FUNCTION public.affiliate_create_profile(text, text) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.affiliate_generate_referral_code(text) FROM PUBLIC, anon, authenticated;

-- ----------------------------------------------------------------------------
-- 5. RPC: customer_ensure_profile() (idempotent, zero role escalation)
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

  PERFORM set_config('app.affiliate_trusted_rpc', 'on', true);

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

-- ----------------------------------------------------------------------------
-- 6. RPC: customer_update_profile() (permitted fields only)
-- ----------------------------------------------------------------------------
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

  -- Ensure profile exists first
  PERFORM public.customer_ensure_profile(v_name);

  PERFORM set_config('app.affiliate_trusted_rpc', 'on', true);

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
-- 7. RPC: customer_get_my_affiliate_status()
--    Returns redacted status + NEVER exposes admin_internal_note or reviewer ID.
--    Preserves existing P2.63/P2.64 affiliates transparently.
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
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  -- Check latest application (safe subset only — NO internal admin note or reviewer UUID)
  SELECT * INTO v_app
  FROM public.affiliate_applications
  WHERE user_id = v_uid
  ORDER BY created_at DESC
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
      'relevant_experience', v_app.relevant_experience,
      'application_reason', v_app.application_reason,
      'terms_accepted', v_app.terms_accepted,
      'terms_accepted_at', v_app.terms_accepted_at,
      'status', v_app.status,
      'reviewed_at', v_app.reviewed_at,
      'applicant_rejection_reason', v_app.applicant_rejection_reason,
      'resubmission_allowed', v_app.resubmission_allowed,
      'created_at', v_app.created_at,
      'updated_at', v_app.updated_at
    );
  END IF;

  -- Check authoritative affiliates table (handles both approved apps and legacy P2.63/64 partners)
  SELECT * INTO v_affiliate
  FROM public.affiliates
  WHERE user_id = v_uid;

  IF FOUND THEN
    IF v_affiliate.is_active THEN
      RETURN jsonb_build_object(
        'status', 'approved',
        'can_apply', false,
        'can_access_dashboard', true,
        'application', v_app_payload,
        'affiliate', jsonb_build_object(
          'id', v_affiliate.id,
          'referral_code', v_affiliate.referral_code,
          'display_name', v_affiliate.display_name,
          'is_active', v_affiliate.is_active
        )
      );
    ELSE
      RETURN jsonb_build_object(
        'status', 'suspended',
        'can_apply', false,
        'can_access_dashboard', false,
        'application', v_app_payload,
        'affiliate', NULL
      );
    END IF;
  END IF;

  IF v_app.id IS NOT NULL THEN
    IF v_app.status = 'pending_review' THEN
      RETURN jsonb_build_object(
        'status', 'pending_review',
        'can_apply', false,
        'can_access_dashboard', false,
        'application', v_app_payload,
        'affiliate', NULL
      );
    ELSIF v_app.status = 'rejected' THEN
      RETURN jsonb_build_object(
        'status', 'rejected',
        'can_apply', v_app.resubmission_allowed,
        'can_access_dashboard', false,
        'application', v_app_payload,
        'affiliate', NULL
      );
    END IF;
  END IF;

  RETURN jsonb_build_object(
    'status', 'not_applied',
    'can_apply', true,
    'can_access_dashboard', false,
    'application', v_app_payload,
    'affiliate', NULL
  );
END;
$$;

REVOKE ALL ON FUNCTION public.customer_get_my_affiliate_status() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.customer_get_my_affiliate_status() TO authenticated;

-- ----------------------------------------------------------------------------
-- 8. RPC: customer_submit_affiliate_application()
--    Always starts as pending_review; NEVER grants affiliate role or referral code.
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.customer_submit_affiliate_application(
  p_applicant_name text,
  p_country_code text,
  p_preferred_market text,
  p_promotion_channels text[],
  p_relevant_experience text,
  p_application_reason text,
  p_terms_accepted boolean,
  p_website_url text DEFAULT NULL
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
  v_exp text := btrim(COALESCE(p_relevant_experience, ''));
  v_reason text := btrim(COALESCE(p_application_reason, ''));
  v_channels text[];
  v_last_app public.affiliate_applications;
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

  -- Ensure normal customer profile exists first
  v_profile := public.customer_ensure_profile(v_name);

  IF v_profile.account_status <> 'active' THEN
    RAISE EXCEPTION 'Your customer account is not active and cannot submit an application.';
  END IF;

  -- Block if user already has an affiliate row (active or suspended)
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

  -- Enforce rejection resubmission policy
  SELECT * INTO v_last_app
  FROM public.affiliate_applications
  WHERE user_id = v_uid
  ORDER BY created_at DESC
  LIMIT 1;

  IF FOUND AND v_last_app.status = 'rejected' AND v_last_app.resubmission_allowed IS NOT TRUE THEN
    RAISE EXCEPTION 'Re-application is currently closed for this account. Contact WPCarePoint support if you believe this should be reviewed.';
  END IF;

  INSERT INTO public.affiliate_applications (
    user_id,
    applicant_name,
    applicant_email,
    country_code,
    preferred_market,
    website_url,
    promotion_channels,
    relevant_experience,
    application_reason,
    terms_accepted,
    terms_accepted_at,
    status
  )
  VALUES (
    v_uid,
    v_name,
    v_profile.email,
    v_country,
    v_market,
    v_url,
    v_channels,
    v_exp,
    v_reason,
    true,
    now(),
    'pending_review'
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
    'application_submitted',
    'application',
    v_created.id,
    format('Affiliate application submitted by %s (%s / %s)', v_name, v_market, v_country),
    NULL,
    jsonb_build_object(
      'user_id', v_uid,
      'status', 'pending_review',
      'preferred_market', v_market,
      'country_code', v_country
    )
  );

  RETURN jsonb_build_object(
    'id', v_created.id,
    'status', v_created.status,
    'preferred_market', v_created.preferred_market,
    'country_code', v_created.country_code,
    'created_at', v_created.created_at
  );
END;
$$;

REVOKE ALL ON FUNCTION public.customer_submit_affiliate_application(text, text, text, text[], text, text, boolean, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.customer_submit_affiliate_application(text, text, text, text[], text, text, boolean, text) TO authenticated;

-- ----------------------------------------------------------------------------
-- 9. Admin RPC: affiliate_admin_list_applications()
-- ----------------------------------------------------------------------------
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
  applicant_rejection_reason text,
  resubmission_allowed boolean,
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
    app.applicant_rejection_reason,
    app.resubmission_allowed,
    cp.account_status AS customer_account_status,
    cp.company_name AS customer_company_name,
    app.created_at,
    app.updated_at
  FROM public.affiliate_applications app
  LEFT JOIN public.affiliates aff ON aff.id = app.affiliate_id
  LEFT JOIN public.customer_profiles cp ON cp.user_id = app.user_id
  ORDER BY
    CASE WHEN app.status = 'pending_review' THEN 0 ELSE 1 END,
    app.created_at DESC;
END;
$$;

REVOKE ALL ON FUNCTION public.affiliate_admin_list_applications() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.affiliate_admin_list_applications() TO authenticated;

-- ----------------------------------------------------------------------------
-- 10. Admin RPC: affiliate_admin_approve_application() (atomic, idempotent)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.affiliate_admin_approve_application(
  p_application_id uuid,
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
  v_customer public.customer_profiles;
  v_affiliate public.affiliates;
  v_code text;
  v_note text := NULLIF(btrim(COALESCE(p_admin_internal_note, '')), '');
BEGIN
  IF NOT public.affiliate_is_admin() THEN
    RAISE EXCEPTION 'Forbidden: Affiliate administrator privileges required.';
  END IF;

  SELECT * INTO v_app
  FROM public.affiliate_applications
  WHERE id = p_application_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Affiliate application not found.';
  END IF;

  IF v_app.status <> 'pending_review' THEN
    RAISE EXCEPTION 'Application cannot be approved from status "%". Only pending_review applications may be approved.', v_app.status;
  END IF;

  SELECT * INTO v_customer
  FROM public.customer_profiles
  WHERE user_id = v_app.user_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Customer profile missing for applicant user.';
  END IF;

  IF v_customer.account_status <> 'active' THEN
    RAISE EXCEPTION 'Cannot approve affiliate application while customer account is suspended.';
  END IF;

  PERFORM set_config('app.affiliate_trusted_rpc', 'on', true);

  -- Create or reactivate affiliate row idempotently (no duplicate codes or profiles)
  SELECT * INTO v_affiliate
  FROM public.affiliates
  WHERE user_id = v_app.user_id
  FOR UPDATE;

  IF FOUND THEN
    UPDATE public.affiliates
    SET is_active = true
    WHERE id = v_affiliate.id
    RETURNING * INTO v_affiliate;
  ELSE
    v_code := public.affiliate_generate_referral_code(NULL);
    INSERT INTO public.affiliates (
      user_id,
      referral_code,
      display_name,
      is_active
    )
    VALUES (
      v_app.user_id,
      v_code,
      left(btrim(v_app.applicant_name), 120),
      true
    )
    RETURNING * INTO v_affiliate;
  END IF;

  UPDATE public.affiliate_applications
  SET
    status = 'approved',
    affiliate_id = v_affiliate.id,
    reviewed_by = v_admin_uid,
    reviewed_at = now(),
    admin_internal_note = left(v_note, 1500),
    applicant_rejection_reason = NULL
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
    'application_approved',
    'application',
    v_app.id,
    format('Approved affiliate application for %s (code %s)', v_app.applicant_name, v_affiliate.referral_code),
    jsonb_build_object('status', 'pending_review'),
    jsonb_build_object(
      'status', 'approved',
      'affiliate_id', v_affiliate.id,
      'referral_code', v_affiliate.referral_code,
      'preferred_market', v_app.preferred_market,
      'country_code', v_app.country_code,
      'internal_note_present', v_note IS NOT NULL
    )
  );

  RETURN jsonb_build_object(
    'application_id', v_app.id,
    'status', v_app.status,
    'affiliate_id', v_affiliate.id,
    'referral_code', v_affiliate.referral_code,
    'reviewed_at', v_app.reviewed_at
  );
END;
$$;

REVOKE ALL ON FUNCTION public.affiliate_admin_approve_application(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.affiliate_admin_approve_application(uuid, text) TO authenticated;

-- ----------------------------------------------------------------------------
-- 11. Admin RPC: affiliate_admin_reject_application()
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.affiliate_admin_reject_application(
  p_application_id uuid,
  p_applicant_reason text,
  p_admin_internal_note text DEFAULT NULL,
  p_allow_resubmission boolean DEFAULT false
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_admin_uid uuid := auth.uid();
  v_app public.affiliate_applications;
  v_reason text := btrim(COALESCE(p_applicant_reason, ''));
  v_note text := NULLIF(btrim(COALESCE(p_admin_internal_note, '')), '');
BEGIN
  IF NOT public.affiliate_is_admin() THEN
    RAISE EXCEPTION 'Forbidden: Affiliate administrator privileges required.';
  END IF;

  IF char_length(v_reason) < 3 OR char_length(v_reason) > 1000 THEN
    RAISE EXCEPTION 'Provide an applicant-visible rejection explanation (3-1000 characters).';
  END IF;

  SELECT * INTO v_app
  FROM public.affiliate_applications
  WHERE id = p_application_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Affiliate application not found.';
  END IF;

  IF v_app.status <> 'pending_review' THEN
    RAISE EXCEPTION 'Application cannot be rejected from status "%". Only pending_review applications may be rejected.', v_app.status;
  END IF;

  UPDATE public.affiliate_applications
  SET
    status = 'rejected',
    affiliate_id = NULL,
    reviewed_by = v_admin_uid,
    reviewed_at = now(),
    applicant_rejection_reason = v_reason,
    admin_internal_note = left(v_note, 1500),
    resubmission_allowed = COALESCE(p_allow_resubmission, false)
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
    'application_rejected',
    'application',
    v_app.id,
    format('Rejected affiliate application for %s', v_app.applicant_name),
    jsonb_build_object('status', 'pending_review'),
    jsonb_build_object(
      'status', 'rejected',
      'resubmission_allowed', v_app.resubmission_allowed,
      'applicant_rejection_reason', v_reason
    )
  );

  RETURN jsonb_build_object(
    'application_id', v_app.id,
    'status', v_app.status,
    'resubmission_allowed', v_app.resubmission_allowed,
    'reviewed_at', v_app.reviewed_at
  );
END;
$$;

REVOKE ALL ON FUNCTION public.affiliate_admin_reject_application(uuid, text, text, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.affiliate_admin_reject_application(uuid, text, text, boolean) TO authenticated;
