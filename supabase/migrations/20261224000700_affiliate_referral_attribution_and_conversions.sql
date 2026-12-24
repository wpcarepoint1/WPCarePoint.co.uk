-- ============================================================================
-- WPCarePoint Affiliate Referral Attribution, Lead Tracking & Conversions
-- Task: WPCP-P2.68-V01 (Stage 2 Local Repository Only)
-- ============================================================================
-- Backwards-compatible migration extending P2.63-P2.67:
--   1. Widens public.affiliate_admin_audit_logs.entity_type CHECK to allow
--      'conversion'.
--   2. Adds public.affiliate_conversions to store auditable, idempotent,
--      server-validated referral attributions linked to genuine customer
--      acquisition workflows ('consultation_booking', 'carebot_lead',
--      'account_registration').
--   3. Preserves strict money precision (NUMERIC(14,2), zero floats), strict
--      RLS (FORCE ROW LEVEL SECURITY, zero direct client writes), and strict
--      privacy (zero customer PII or internal admin notes exposed to partners).
--   4. Enforces that clicks, visits, registrations, inquiries, and booking
--      requests NEVER automatically become approved commissions.
--   5. Adds SECURITY DEFINER RPCs for validation, idempotent recording,
--      admin review, safe promotion into pending affiliate_referrals (linking
--      to the existing P2.63 transactional commission engine without duplicate
--      credits), and redacted partner attribution summaries.
--
-- Rollback guidance (only if needed before live conversion rows exist):
--   - Drop the six RPCs created below.
--   - Drop table public.affiliate_conversions (only if empty / backed up).
--   - Re-apply the P2.66 entity_type CHECK on affiliate_admin_audit_logs if
--     no 'conversion' audit rows have been written.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Widen public.affiliate_admin_audit_logs entity_type CHECK idempotently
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
  CHECK (
    entity_type IN (
      'settings',
      'affiliate',
      'referral',
      'payout',
      'ledger',
      'customer',
      'application',
      'conversion'
    )
  );

-- ----------------------------------------------------------------------------
-- 2. public.affiliate_conversions (Server-Validated Attribution Ledger)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.affiliate_conversions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  affiliate_id uuid NOT NULL REFERENCES public.affiliates(id) ON DELETE RESTRICT,
  referral_code text NOT NULL
    CHECK (referral_code ~ '^[A-Z0-9][A-Z0-9_-]{3,23}$'),
  workflow_type text NOT NULL
    CHECK (workflow_type IN ('consultation_booking', 'carebot_lead', 'account_registration')),
  submission_reference text NOT NULL
    CHECK (char_length(btrim(submission_reference)) BETWEEN 4 AND 120),
  idempotency_key text NOT NULL UNIQUE
    CHECK (char_length(btrim(idempotency_key)) BETWEEN 8 AND 180),
  customer_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  landing_path text
    CHECK (
      landing_path IS NULL
      OR (
        landing_path LIKE '/%'
        AND landing_path NOT LIKE '//%'
        AND char_length(landing_path) <= 255
      )
    ),
  attributed_at timestamptz NOT NULL,
  expires_at timestamptz,
  market text
    CHECK (market IS NULL OR market IN ('BDT', 'USD')),
  country_code text
    CHECK (country_code IS NULL OR country_code ~ '^[A-Z]{2}$'),
  estimated_amount numeric(14,2)
    CHECK (estimated_amount IS NULL OR estimated_amount > 0),
  status text NOT NULL DEFAULT 'pending_verification'
    CHECK (
      status IN (
        'pending_verification',
        'verified',
        'rejected',
        'cancelled',
        'commission_eligible'
      )
    ),
  attribution_flag text NOT NULL DEFAULT 'valid'
    CHECK (
      attribution_flag IN (
        'valid',
        'duplicate_warning',
        'self_referral_blocked',
        'expired_rejected'
      )
    ),
  linked_referral_id uuid UNIQUE REFERENCES public.affiliate_referrals(id) ON DELETE SET NULL,
  verified_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  verified_at timestamptz,
  status_reason text
    CHECK (status_reason IS NULL OR char_length(status_reason) <= 1000),
  admin_internal_note text
    CHECK (admin_internal_note IS NULL OR char_length(admin_internal_note) <= 2000),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT affiliate_conversions_workflow_ref_uniq UNIQUE (workflow_type, submission_reference),
  CONSTRAINT affiliate_conversions_market_country_chk CHECK (
    market IS NULL
    OR country_code IS NULL
    OR (market = 'BDT' AND country_code = 'BD')
    OR (market = 'USD' AND country_code <> 'BD')
  )
);

CREATE INDEX IF NOT EXISTS affiliate_conversions_affiliate_created_idx
  ON public.affiliate_conversions (affiliate_id, created_at DESC);

CREATE INDEX IF NOT EXISTS affiliate_conversions_status_created_idx
  ON public.affiliate_conversions (status, created_at DESC);

CREATE INDEX IF NOT EXISTS affiliate_conversions_workflow_created_idx
  ON public.affiliate_conversions (workflow_type, created_at DESC);

CREATE OR REPLACE FUNCTION public.affiliate_conversions_touch_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_affiliate_conversions_updated_at ON public.affiliate_conversions;
CREATE TRIGGER trg_affiliate_conversions_updated_at
  BEFORE UPDATE ON public.affiliate_conversions
  FOR EACH ROW
  EXECUTE FUNCTION public.affiliate_conversions_touch_updated_at();

-- ----------------------------------------------------------------------------
-- 3. Strict Row Level Security (ZERO Direct Client Writes; Admin Read Only)
-- ----------------------------------------------------------------------------
ALTER TABLE public.affiliate_conversions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.affiliate_conversions FORCE ROW LEVEL SECURITY;

REVOKE ALL ON public.affiliate_conversions FROM public, anon, authenticated;
GRANT SELECT ON public.affiliate_conversions TO authenticated;

DROP POLICY IF EXISTS affiliate_conversions_select_admin ON public.affiliate_conversions;
CREATE POLICY affiliate_conversions_select_admin
  ON public.affiliate_conversions
  FOR SELECT
  TO authenticated
  USING (public.affiliate_is_admin());

-- ----------------------------------------------------------------------------
-- 4. RPC: affiliate_validate_referral_code (Safe Public Boolean Check)
-- ----------------------------------------------------------------------------
-- Returns ONLY { valid, reason } — never exposes affiliate_id, user_id, or PII.
CREATE OR REPLACE FUNCTION public.affiliate_validate_referral_code(
  p_referral_code text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_code text;
  v_programme_active boolean;
  v_affiliate_active boolean;
BEGIN
  v_code := upper(btrim(coalesce(p_referral_code, '')));
  IF v_code !~ '^[A-Z0-9][A-Z0-9_-]{3,23}$' THEN
    RETURN jsonb_build_object('valid', false, 'reason', 'invalid_format');
  END IF;

  SELECT s.programme_active
  INTO v_programme_active
  FROM public.affiliate_settings s
  WHERE s.singleton_key = 'default';

  IF coalesce(v_programme_active, false) = false THEN
    RETURN jsonb_build_object('valid', false, 'reason', 'programme_inactive');
  END IF;

  SELECT a.is_active
  INTO v_affiliate_active
  FROM public.affiliates a
  WHERE a.referral_code = v_code;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('valid', false, 'reason', 'unknown_code');
  END IF;

  IF v_affiliate_active IS DISTINCT FROM true THEN
    RETURN jsonb_build_object('valid', false, 'reason', 'affiliate_suspended');
  END IF;

  RETURN jsonb_build_object('valid', true, 'reason', 'active');
END;
$$;

REVOKE ALL ON FUNCTION public.affiliate_validate_referral_code(text) FROM public;
GRANT EXECUTE ON FUNCTION public.affiliate_validate_referral_code(text) TO anon, authenticated;

-- ----------------------------------------------------------------------------
-- 5. RPC: affiliate_record_conversion (Server-Validated, Idempotent, Non-Auto)
-- ----------------------------------------------------------------------------
-- Always creates status = 'pending_verification'. NEVER auto-approves or
-- credits any affiliate balance. Blocks self-referrals and expired windows.
CREATE OR REPLACE FUNCTION public.affiliate_record_conversion(
  p_referral_code text,
  p_workflow_type text,
  p_submission_reference text,
  p_idempotency_key text,
  p_attributed_at timestamptz DEFAULT now(),
  p_landing_path text DEFAULT '/',
  p_market text DEFAULT NULL,
  p_country_code text DEFAULT NULL,
  p_estimated_amount numeric(14,2) DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_code text;
  v_workflow text;
  v_ref text;
  v_idem text;
  v_landing text;
  v_market text;
  v_country text;
  v_ttl_seconds integer;
  v_programme_active boolean;
  v_affiliate public.affiliates%ROWTYPE;
  v_existing public.affiliate_conversions%ROWTYPE;
  v_actor_uid uuid;
  v_attr_at timestamptz;
  v_expires_at timestamptz;
  v_recent_count integer;
  v_flag text := 'valid';
  v_inserted public.affiliate_conversions%ROWTYPE;
BEGIN
  v_code := upper(btrim(coalesce(p_referral_code, '')));
  v_workflow := lower(btrim(coalesce(p_workflow_type, '')));
  v_ref := btrim(coalesce(p_submission_reference, ''));
  v_idem := btrim(coalesce(p_idempotency_key, ''));
  v_actor_uid := auth.uid();

  IF v_code !~ '^[A-Z0-9][A-Z0-9_-]{3,23}$' THEN
    RETURN jsonb_build_object('recorded', false, 'reason', 'invalid_code');
  END IF;

  IF v_workflow NOT IN ('consultation_booking', 'carebot_lead', 'account_registration') THEN
    RETURN jsonb_build_object('recorded', false, 'reason', 'unsupported_workflow');
  END IF;

  IF char_length(v_ref) < 4 OR char_length(v_ref) > 120 THEN
    RETURN jsonb_build_object('recorded', false, 'reason', 'invalid_submission_reference');
  END IF;

  IF char_length(v_idem) < 8 OR char_length(v_idem) > 180 THEN
    RETURN jsonb_build_object('recorded', false, 'reason', 'invalid_idempotency_key');
  END IF;

  -- Idempotency check BEFORE creating a duplicate row
  SELECT *
  INTO v_existing
  FROM public.affiliate_conversions c
  WHERE c.idempotency_key = v_idem
     OR (c.workflow_type = v_workflow AND c.submission_reference = v_ref)
  LIMIT 1;

  IF FOUND THEN
    RETURN jsonb_build_object(
      'recorded', true,
      'duplicate', true,
      'reason', 'already_recorded',
      'conversion_id', v_existing.id,
      'status', v_existing.status
    );
  END IF;

  SELECT s.programme_active, s.referral_attribution_seconds
  INTO v_programme_active, v_ttl_seconds
  FROM public.affiliate_settings s
  WHERE s.singleton_key = 'default';

  IF coalesce(v_programme_active, false) = false THEN
    RETURN jsonb_build_object('recorded', false, 'reason', 'programme_inactive');
  END IF;

  v_ttl_seconds := greatest(3600, coalesce(v_ttl_seconds, 2592000));

  SELECT *
  INTO v_affiliate
  FROM public.affiliates a
  WHERE a.referral_code = v_code
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('recorded', false, 'reason', 'unknown_code');
  END IF;

  IF v_affiliate.is_active IS DISTINCT FROM true THEN
    RETURN jsonb_build_object('recorded', false, 'reason', 'affiliate_suspended');
  END IF;

  -- Self-referral prevention: an authenticated affiliate cannot credit themselves
  IF v_actor_uid IS NOT NULL AND v_actor_uid = v_affiliate.user_id THEN
    RETURN jsonb_build_object('recorded', false, 'reason', 'self_referral_blocked');
  END IF;

  -- Validate attribution timestamp strictly inside the 30-day server window
  -- (clamp slight client clock skew up to 5 minutes ahead of server time)
  v_attr_at := coalesce(p_attributed_at, now());
  IF v_attr_at > now() + interval '5 minutes' THEN
    v_attr_at := now();
  END IF;
  IF v_attr_at < now() - make_interval(secs => v_ttl_seconds) THEN
    RETURN jsonb_build_object('recorded', false, 'reason', 'attribution_expired');
  END IF;
  v_expires_at := v_attr_at + make_interval(secs => v_ttl_seconds);

  -- Sanitise landing path
  v_landing := btrim(coalesce(p_landing_path, '/'));
  IF v_landing NOT LIKE '/%' OR v_landing LIKE '//%' THEN
    v_landing := '/';
  END IF;
  v_landing := left(v_landing, 255);

  -- Validate optional market / country pair
  v_market := nullif(upper(btrim(coalesce(p_market, ''))), '');
  v_country := nullif(upper(btrim(coalesce(p_country_code, ''))), '');
  IF v_market IS NOT NULL AND v_market NOT IN ('BDT', 'USD') THEN
    RETURN jsonb_build_object('recorded', false, 'reason', 'invalid_market');
  END IF;
  IF v_country IS NOT NULL AND v_country !~ '^[A-Z]{2}$' THEN
    RETURN jsonb_build_object('recorded', false, 'reason', 'invalid_country');
  END IF;
  IF v_market IS NOT NULL AND v_country IS NOT NULL THEN
    IF (v_market = 'BDT' AND v_country <> 'BD')
       OR (v_market = 'USD' AND v_country = 'BD') THEN
      RETURN jsonb_build_object('recorded', false, 'reason', 'market_country_mismatch');
    END IF;
  END IF;

  IF p_estimated_amount IS NOT NULL AND p_estimated_amount <= 0 THEN
    RETURN jsonb_build_object('recorded', false, 'reason', 'invalid_amount');
  END IF;

  -- Flag suspicious bursts or repeat account-level registrations for admin review
  SELECT count(*)::integer
  INTO v_recent_count
  FROM public.affiliate_conversions c
  WHERE c.affiliate_id = v_affiliate.id
    AND c.workflow_type = v_workflow
    AND c.created_at >= now() - interval '1 hour';

  IF v_recent_count >= 5 THEN
    v_flag := 'duplicate_warning';
  ELSIF v_actor_uid IS NOT NULL THEN
    IF EXISTS (
      SELECT 1
      FROM public.affiliate_conversions c
      WHERE c.customer_user_id = v_actor_uid
        AND c.workflow_type = v_workflow
        AND c.status NOT IN ('rejected', 'cancelled')
    ) THEN
      v_flag := 'duplicate_warning';
    END IF;
  END IF;

  INSERT INTO public.affiliate_conversions (
    affiliate_id,
    referral_code,
    workflow_type,
    submission_reference,
    idempotency_key,
    customer_user_id,
    landing_path,
    attributed_at,
    expires_at,
    market,
    country_code,
    estimated_amount,
    status,
    attribution_flag
  )
  VALUES (
    v_affiliate.id,
    v_affiliate.referral_code,
    v_workflow,
    v_ref,
    v_idem,
    v_actor_uid,
    v_landing,
    v_attr_at,
    v_expires_at,
    v_market,
    v_country,
    p_estimated_amount,
    'pending_verification',
    v_flag
  )
  ON CONFLICT DO NOTHING
  RETURNING *
  INTO v_inserted;

  IF NOT FOUND THEN
    SELECT *
    INTO v_existing
    FROM public.affiliate_conversions c
    WHERE c.idempotency_key = v_idem
       OR (c.workflow_type = v_workflow AND c.submission_reference = v_ref)
    LIMIT 1;

    RETURN jsonb_build_object(
      'recorded', true,
      'duplicate', true,
      'reason', 'already_recorded',
      'conversion_id', v_existing.id,
      'status', v_existing.status
    );
  END IF;

  RETURN jsonb_build_object(
    'recorded', true,
    'duplicate', false,
    'reason', 'recorded_pending_verification',
    'conversion_id', v_inserted.id,
    'status', v_inserted.status,
    'attribution_flag', v_inserted.attribution_flag
  );
END;
$$;

REVOKE ALL ON FUNCTION public.affiliate_record_conversion(
  text, text, text, text, timestamptz, text, text, text, numeric
) FROM public;
GRANT EXECUTE ON FUNCTION public.affiliate_record_conversion(
  text, text, text, text, timestamptz, text, text, text, numeric
) TO anon, authenticated;

-- ----------------------------------------------------------------------------
-- 6. RPC: affiliate_admin_list_conversions (Admin Review Queue Only)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.affiliate_admin_list_conversions()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required.' USING ERRCODE = '42501';
  END IF;
  IF NOT public.affiliate_is_admin() THEN
    RAISE EXCEPTION 'Authorised admin privileges required.' USING ERRCODE = '42501';
  END IF;

  RETURN coalesce(
    (
      SELECT jsonb_agg(row_data ORDER BY sort_priority ASC, created_at DESC)
      FROM (
        SELECT
          c.created_at,
          CASE c.status
            WHEN 'pending_verification' THEN 1
            WHEN 'verified' THEN 2
            WHEN 'commission_eligible' THEN 3
            WHEN 'rejected' THEN 4
            ELSE 5
          END AS sort_priority,
          jsonb_build_object(
            'id', c.id,
            'affiliate_id', c.affiliate_id,
            'affiliate_display_name', a.display_name,
            'referral_code', c.referral_code,
            'workflow_type', c.workflow_type,
            'submission_reference', c.submission_reference,
            'idempotency_key', c.idempotency_key,
            'has_customer_account', (c.customer_user_id IS NOT NULL),
            'landing_path', c.landing_path,
            'attributed_at', c.attributed_at,
            'expires_at', c.expires_at,
            'market', c.market,
            'country_code', c.country_code,
            'estimated_amount', c.estimated_amount,
            'status', c.status,
            'attribution_flag', c.attribution_flag,
            'linked_referral_id', c.linked_referral_id,
            'verified_by', c.verified_by,
            'verified_at', c.verified_at,
            'status_reason', c.status_reason,
            'admin_internal_note', c.admin_internal_note,
            'created_at', c.created_at,
            'updated_at', c.updated_at
          ) AS row_data
        FROM public.affiliate_conversions c
        JOIN public.affiliates a ON a.id = c.affiliate_id
        LIMIT 500
      ) sub
    ),
    '[]'::jsonb
  );
END;
$$;

REVOKE ALL ON FUNCTION public.affiliate_admin_list_conversions() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.affiliate_admin_list_conversions() TO authenticated;

-- ----------------------------------------------------------------------------
-- 7. RPC: affiliate_admin_review_conversion (Audited State Transitions)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.affiliate_admin_review_conversion(
  p_conversion_id uuid,
  p_next_status text,
  p_reason text DEFAULT NULL,
  p_admin_internal_note text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_admin_uid uuid := auth.uid();
  v_conv public.affiliate_conversions%ROWTYPE;
  v_next text := lower(btrim(coalesce(p_next_status, '')));
  v_reason text := nullif(btrim(coalesce(p_reason, '')), '');
  v_note text := nullif(btrim(coalesce(p_admin_internal_note, '')), '');
  v_before jsonb;
  v_updated public.affiliate_conversions%ROWTYPE;
BEGIN
  IF v_admin_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.' USING ERRCODE = '42501';
  END IF;
  IF NOT public.affiliate_is_admin() THEN
    RAISE EXCEPTION 'Authorised admin privileges required.' USING ERRCODE = '42501';
  END IF;

  IF v_next NOT IN ('pending_verification', 'verified', 'rejected', 'cancelled', 'commission_eligible') THEN
    RAISE EXCEPTION 'Invalid conversion status: %', v_next;
  END IF;

  IF v_next IN ('rejected', 'cancelled') AND (v_reason IS NULL OR char_length(v_reason) < 3) THEN
    RAISE EXCEPTION 'A reason (minimum 3 characters) is required when rejecting or cancelling a conversion.';
  END IF;

  SELECT *
  INTO v_conv
  FROM public.affiliate_conversions c
  WHERE c.id = p_conversion_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Conversion record not found.';
  END IF;

  IF v_conv.linked_referral_id IS NOT NULL THEN
    RAISE EXCEPTION 'This conversion is already linked to a commission referral and cannot be changed here.';
  END IF;

  IF v_next = 'commission_eligible'
     AND v_conv.attribution_flag IN ('self_referral_blocked', 'expired_rejected') THEN
    RAISE EXCEPTION 'Blocked or expired attributions cannot be marked commission eligible.';
  END IF;

  IF v_conv.status IN ('rejected', 'cancelled') AND v_next = 'commission_eligible' THEN
    RAISE EXCEPTION 'Rejected or cancelled conversions must be re-verified before marking commission eligible.';
  END IF;

  v_before := jsonb_build_object(
    'status', v_conv.status,
    'attribution_flag', v_conv.attribution_flag,
    'status_reason', v_conv.status_reason
  );

  UPDATE public.affiliate_conversions
  SET status = v_next,
      verified_by = CASE WHEN v_next IN ('verified', 'commission_eligible', 'rejected', 'cancelled') THEN v_admin_uid ELSE verified_by END,
      verified_at = CASE WHEN v_next IN ('verified', 'commission_eligible', 'rejected', 'cancelled') THEN now() ELSE verified_at END,
      status_reason = coalesce(v_reason, status_reason),
      admin_internal_note = coalesce(v_note, admin_internal_note)
  WHERE id = v_conv.id
  RETURNING *
  INTO v_updated;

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
    'conversion_status_updated',
    'conversion',
    v_updated.id,
    format(
      'Conversion %s (%s) transitioned from %s to %s',
      v_updated.submission_reference,
      v_updated.workflow_type,
      v_conv.status,
      v_updated.status
    ),
    v_before,
    jsonb_build_object(
      'status', v_updated.status,
      'attribution_flag', v_updated.attribution_flag,
      'status_reason', v_updated.status_reason
    )
  );

  RETURN jsonb_build_object(
    'id', v_updated.id,
    'status', v_updated.status,
    'verified_at', v_updated.verified_at,
    'status_reason', v_updated.status_reason,
    'linked_referral_id', v_updated.linked_referral_id
  );
END;
$$;

REVOKE ALL ON FUNCTION public.affiliate_admin_review_conversion(uuid, text, text, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.affiliate_admin_review_conversion(uuid, text, text, text) TO authenticated;

-- ----------------------------------------------------------------------------
-- 8. RPC: affiliate_admin_promote_conversion_to_referral (Links to P2.63 Engine)
-- ----------------------------------------------------------------------------
-- Creates a PENDING row inside public.affiliate_referrals ONLY. Never directly
-- approves commissions or mutates balances. Final payout credit still runs
-- exclusively through public.affiliate_admin_approve_referral().
CREATE OR REPLACE FUNCTION public.affiliate_admin_promote_conversion_to_referral(
  p_conversion_id uuid,
  p_client_name text,
  p_country_code text,
  p_market text,
  p_project_amount numeric(14,2),
  p_admin_note text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_admin_uid uuid := auth.uid();
  v_conv public.affiliate_conversions%ROWTYPE;
  v_client_name text := btrim(coalesce(p_client_name, ''));
  v_country text := upper(btrim(coalesce(p_country_code, '')));
  v_market text := upper(btrim(coalesce(p_market, '')));
  v_note text := nullif(btrim(coalesce(p_admin_note, '')), '');
  v_source text;
  v_referral public.affiliate_referrals%ROWTYPE;
BEGIN
  IF v_admin_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.' USING ERRCODE = '42501';
  END IF;
  IF NOT public.affiliate_is_admin() THEN
    RAISE EXCEPTION 'Authorised admin privileges required.' USING ERRCODE = '42501';
  END IF;

  IF char_length(v_client_name) < 2 OR char_length(v_client_name) > 160 THEN
    RAISE EXCEPTION 'Client name must be between 2 and 160 characters.';
  END IF;

  IF v_country !~ '^[A-Z]{2}$' THEN
    RAISE EXCEPTION 'Invalid ISO country code.';
  END IF;

  IF v_market NOT IN ('BDT', 'USD') THEN
    RAISE EXCEPTION 'Invalid market. Must be BDT or USD.';
  END IF;

  IF (v_market = 'BDT' AND v_country <> 'BD')
     OR (v_market = 'USD' AND v_country = 'BD') THEN
    RAISE EXCEPTION 'Market/country mismatch. Bangladesh (BD) must use BDT; other countries must use USD.';
  END IF;

  IF p_project_amount IS NULL OR p_project_amount <= 0 THEN
    RAISE EXCEPTION 'Project amount must be greater than zero.';
  END IF;

  SELECT *
  INTO v_conv
  FROM public.affiliate_conversions c
  WHERE c.id = p_conversion_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Conversion record not found.';
  END IF;

  IF v_conv.linked_referral_id IS NOT NULL THEN
    RAISE EXCEPTION 'Duplicate prevented: this conversion is already linked to referral %.', v_conv.linked_referral_id;
  END IF;

  IF v_conv.status <> 'commission_eligible' THEN
    RAISE EXCEPTION 'Only commission_eligible conversions can be sent to the commission review queue.';
  END IF;

  IF v_conv.attribution_flag IN ('self_referral_blocked', 'expired_rejected') THEN
    RAISE EXCEPTION 'Flagged self-referral or expired conversion cannot enter the commission queue.';
  END IF;

  v_source := CASE v_conv.workflow_type
    WHEN 'account_registration' THEN 'referral_link'
    ELSE 'form_submission'
  END;

  INSERT INTO public.affiliate_referrals (
    affiliate_id,
    client_name,
    country_code,
    market,
    project_amount,
    status,
    source,
    notes,
    admin_note
  )
  VALUES (
    v_conv.affiliate_id,
    v_client_name,
    v_country,
    v_market,
    round(p_project_amount, 2),
    'pending',
    v_source,
    format('Attributed %s reference: %s', v_conv.workflow_type, v_conv.submission_reference),
    v_note
  )
  RETURNING *
  INTO v_referral;

  UPDATE public.affiliate_conversions
  SET linked_referral_id = v_referral.id,
      verified_by = v_admin_uid,
      verified_at = coalesce(verified_at, now()),
      admin_internal_note = coalesce(v_note, admin_internal_note)
  WHERE id = v_conv.id;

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
    'conversion_promoted_to_referral',
    'conversion',
    v_conv.id,
    format(
      'Conversion %s sent to pending referral queue (%s) for %s %s',
      v_conv.submission_reference,
      v_referral.id,
      v_market,
      to_char(round(p_project_amount, 2), 'FM999999999990.00')
    ),
    jsonb_build_object('linked_referral_id', null, 'status', v_conv.status),
    jsonb_build_object(
      'linked_referral_id', v_referral.id,
      'referral_status', v_referral.status,
      'market', v_market,
      'project_amount', round(p_project_amount, 2)
    )
  );

  RETURN jsonb_build_object(
    'conversion_id', v_conv.id,
    'referral', to_jsonb(v_referral)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.affiliate_admin_promote_conversion_to_referral(
  uuid, text, text, text, numeric, text
) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.affiliate_admin_promote_conversion_to_referral(
  uuid, text, text, text, numeric, text
) TO authenticated;

-- ----------------------------------------------------------------------------
-- 9. RPC: affiliate_get_my_conversion_summary (Strictly Redacted Partner View)
-- ----------------------------------------------------------------------------
-- NEVER returns customer_user_id, client email/name/phone, full submission ref,
-- or internal admin notes.
CREATE OR REPLACE FUNCTION public.affiliate_get_my_conversion_summary(
  p_days integer DEFAULT 30
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_affiliate public.affiliates%ROWTYPE;
  v_cutoff timestamptz;
  v_visits bigint := 0;
  v_total_attributed bigint := 0;
  v_pending bigint := 0;
  v_verified bigint := 0;
  v_eligible bigint := 0;
  v_rejected_cancelled bigint := 0;
  v_recent jsonb := '[]'::jsonb;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.' USING ERRCODE = '42501';
  END IF;

  SELECT *
  INTO v_affiliate
  FROM public.affiliates a
  WHERE a.user_id = v_uid
    AND a.is_active = true
  LIMIT 1;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'An active approved affiliate entitlement is required.' USING ERRCODE = '42501';
  END IF;

  IF p_days IS NOT NULL AND p_days > 0 THEN
    v_cutoff := now() - make_interval(days => least(p_days, 3650));
  ELSE
    v_cutoff := NULL;
  END IF;

  SELECT count(*)
  INTO v_visits
  FROM public.affiliate_clicks cl
  WHERE cl.affiliate_id = v_affiliate.id
    AND (v_cutoff IS NULL OR cl.created_at >= v_cutoff);

  SELECT
    count(*),
    count(*) FILTER (WHERE c.status = 'pending_verification'),
    count(*) FILTER (WHERE c.status = 'verified'),
    count(*) FILTER (WHERE c.status = 'commission_eligible'),
    count(*) FILTER (WHERE c.status IN ('rejected', 'cancelled'))
  INTO
    v_total_attributed,
    v_pending,
    v_verified,
    v_eligible,
    v_rejected_cancelled
  FROM public.affiliate_conversions c
  WHERE c.affiliate_id = v_affiliate.id
    AND (v_cutoff IS NULL OR c.created_at >= v_cutoff);

  SELECT coalesce(
    jsonb_agg(item ORDER BY created_at DESC),
    '[]'::jsonb
  )
  INTO v_recent
  FROM (
    SELECT
      c.created_at,
      jsonb_build_object(
        'id', c.id,
        'workflow_type', c.workflow_type,
        'masked_reference',
          CASE
            WHEN char_length(c.submission_reference) <= 6 THEN '****'
            ELSE left(c.submission_reference, 4) || '••••' || right(c.submission_reference, 2)
          END,
        'status', c.status,
        'has_linked_referral', (c.linked_referral_id IS NOT NULL),
        'created_at', c.created_at
      ) AS item
    FROM public.affiliate_conversions c
    WHERE c.affiliate_id = v_affiliate.id
      AND (v_cutoff IS NULL OR c.created_at >= v_cutoff)
    ORDER BY c.created_at DESC
    LIMIT 25
  ) recent_sub;

  RETURN jsonb_build_object(
    'window_days', CASE WHEN p_days IS NOT NULL AND p_days > 0 THEN least(p_days, 3650) ELSE NULL END,
    'visits', v_visits,
    'attributed_leads', v_total_attributed,
    'pending_conversions', v_pending,
    'verified_conversions', v_verified,
    'commission_eligible', v_eligible,
    'rejected_or_cancelled', v_rejected_cancelled,
    'recent_activity', v_recent
  );
END;
$$;

REVOKE ALL ON FUNCTION public.affiliate_get_my_conversion_summary(integer) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.affiliate_get_my_conversion_summary(integer) TO authenticated;
