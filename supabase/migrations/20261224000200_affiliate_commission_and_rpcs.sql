-- ============================================================================
-- WPCarePoint Affiliate Partner Programme — Commission Engine & Secure RPCs
-- Task: WPCP-P2.63-V01 (Stage 2 Local Foundation Only)
-- ============================================================================
-- All SECURITY DEFINER functions set `search_path = public, pg_temp`,
-- validate auth.uid() / affiliate_is_admin(), revoke PUBLIC/anon execution
-- unless explicitly intended (click recording), and use exact NUMERIC math.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Helper: collision-safe referral code generator (internal or RPC)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.affiliate_generate_referral_code(
  p_preferred_code text DEFAULT NULL
)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_clean text;
  v_candidate text;
  v_attempt integer := 0;
BEGIN
  IF p_preferred_code IS NOT NULL AND btrim(p_preferred_code) <> '' THEN
    v_clean := upper(regexp_replace(btrim(p_preferred_code), '[^A-Za-z0-9_-]', '', 'g'));
    IF v_clean ~ '^[A-Z0-9][A-Z0-9_-]{3,23}$' THEN
      IF NOT EXISTS (SELECT 1 FROM public.affiliates WHERE referral_code = v_clean) THEN
        RETURN v_clean;
      END IF;
    ELSE
      RAISE EXCEPTION 'Invalid referral code format. Use 4-24 characters (A-Z, 0-9, _, -).';
    END IF;
  END IF;

  LOOP
    v_attempt := v_attempt + 1;
    v_candidate := 'WPC-' || upper(substr(encode(gen_random_bytes(5), 'hex'), 1, 8));
    IF NOT EXISTS (SELECT 1 FROM public.affiliates WHERE referral_code = v_candidate) THEN
      RETURN v_candidate;
    END IF;
    IF v_attempt >= 20 THEN
      RAISE EXCEPTION 'Unable to generate unique referral code after 20 attempts';
    END IF;
  END LOOP;
END;
$$;

REVOKE ALL ON FUNCTION public.affiliate_generate_referral_code(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.affiliate_generate_referral_code(text) TO authenticated;

-- ----------------------------------------------------------------------------
-- Helper: convert tier label to configured rate
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.affiliate_tier_to_rate(
  p_tier text,
  p_settings public.affiliate_settings
)
RETURNS numeric
LANGUAGE sql
IMMUTABLE
SET search_path = public, pg_temp
AS $$
  SELECT CASE p_tier
    WHEN 'elite' THEN p_settings.rate_elite
    WHEN 'pro' THEN p_settings.rate_pro
    WHEN 'rising' THEN p_settings.rate_rising
    WHEN 'starter' THEN p_settings.rate_starter
    ELSE 0::numeric
  END;
$$;

-- ----------------------------------------------------------------------------
-- AUTHORITATIVE COMMISSION ENGINE
-- Dynamic rolling 30/60/90 day windows relative to p_at (default now()).
-- NO calendar-month resets.
-- Counts ONLY status = 'approved' referrals.
-- Effective rate = GREATEST(rolling_tier_rate, lifetime_floor_rate, valid_override_rate).
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.affiliate_calculate_commission(
  p_affiliate_id uuid,
  p_project_amount numeric,
  p_market text,
  p_at timestamptz DEFAULT now()
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_settings public.affiliate_settings;
  v_affiliate public.affiliates;
  v_market text := upper(btrim(COALESCE(p_market, '')));
  v_amount numeric(14,2);
  v_at timestamptz := COALESCE(p_at, now());

  v_r30 integer := 0;
  v_r60 integer := 0;
  v_r90 integer := 0;
  v_lifetime integer := 0;

  v_t_rising integer;
  v_t_pro integer;
  v_t_elite integer;

  v_rolling_tier text := 'starter';
  v_rolling_rate numeric(5,4);

  v_floor_tier text;
  v_floor_rate numeric(5,4) := 0;

  v_override_active boolean := false;
  v_override_tier text;
  v_override_rate numeric(5,4);

  v_effective_rate numeric(5,4);
  v_effective_tier text;
  v_commission numeric(14,2);
  v_next_milestone jsonb;
BEGIN
  IF v_market NOT IN ('BDT', 'USD') THEN
    RAISE EXCEPTION 'Invalid market %. Must be BDT or USD.', v_market;
  END IF;

  IF p_project_amount IS NULL OR p_project_amount <= 0 THEN
    RAISE EXCEPTION 'Project amount must be greater than zero.';
  END IF;

  v_amount := round(p_project_amount, 2);

  SELECT * INTO v_settings
  FROM public.affiliate_settings
  WHERE singleton_key = 'default';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Affiliate settings are not initialised.';
  END IF;

  SELECT * INTO v_affiliate
  FROM public.affiliates
  WHERE id = p_affiliate_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Affiliate profile not found.';
  END IF;

  -- Dynamic rolling approved referral counts (strictly <= v_at, never calendar months)
  SELECT
    count(*) FILTER (
      WHERE r.approved_at >= v_at - make_interval(days => v_settings.rolling_window_rising_days)
        AND r.approved_at <= v_at
    ),
    count(*) FILTER (
      WHERE r.approved_at >= v_at - make_interval(days => v_settings.rolling_window_pro_days)
        AND r.approved_at <= v_at
    ),
    count(*) FILTER (
      WHERE r.approved_at >= v_at - make_interval(days => v_settings.rolling_window_elite_days)
        AND r.approved_at <= v_at
    )
  INTO v_r30, v_r60, v_r90
  FROM public.affiliate_referrals r
  WHERE r.affiliate_id = p_affiliate_id
    AND r.status = 'approved'
    AND r.market = v_market
    AND r.approved_at IS NOT NULL;

  -- Authoritative lifetime approved referral count across all markets
  SELECT GREATEST(
    v_affiliate.lifetime_approved_referrals,
    (SELECT count(*)::integer
     FROM public.affiliate_referrals r
     WHERE r.affiliate_id = p_affiliate_id AND r.status = 'approved')
  )
  INTO v_lifetime;

  -- Market-specific rolling thresholds
  IF v_market = 'BDT' THEN
    v_t_rising := v_settings.threshold_rising_bdt_30d;
    v_t_pro := v_settings.threshold_pro_bdt_60d;
    v_t_elite := v_settings.threshold_elite_bdt_90d;
  ELSE
    v_t_rising := v_settings.threshold_rising_usd_30d;
    v_t_pro := v_settings.threshold_pro_usd_60d;
    v_t_elite := v_settings.threshold_elite_usd_90d;
  END IF;

  -- Evaluate highest qualified rolling tier
  IF v_r90 >= v_t_elite THEN
    v_rolling_tier := 'elite';
    v_rolling_rate := v_settings.rate_elite;
  ELSIF v_r60 >= v_t_pro THEN
    v_rolling_tier := 'pro';
    v_rolling_rate := v_settings.rate_pro;
  ELSIF v_r30 >= v_t_rising THEN
    v_rolling_tier := 'rising';
    v_rolling_rate := v_settings.rate_rising;
  ELSE
    v_rolling_tier := 'starter';
    v_rolling_rate := v_settings.rate_starter;
  END IF;

  -- Permanent lifetime floors
  IF v_lifetime >= v_settings.lifetime_floor_tier2_referrals THEN
    v_floor_tier := 'pro';
    v_floor_rate := v_settings.lifetime_floor_tier2_rate;
  ELSIF v_lifetime >= v_settings.lifetime_floor_tier1_referrals THEN
    v_floor_tier := 'rising';
    v_floor_rate := v_settings.lifetime_floor_tier1_rate;
  ELSE
    v_floor_tier := NULL;
    v_floor_rate := 0;
  END IF;

  -- Optional admin override (never allowed to reduce lifetime floor)
  v_override_active := (
    (v_affiliate.tier_override IS NOT NULL OR v_affiliate.rate_override IS NOT NULL)
    AND (v_affiliate.override_expires_at IS NULL OR v_affiliate.override_expires_at > v_at)
  );

  IF v_override_active THEN
    v_override_tier := v_affiliate.tier_override;
    v_override_rate := GREATEST(
      COALESCE(v_affiliate.rate_override, 0),
      CASE WHEN v_affiliate.tier_override IS NOT NULL
        THEN public.affiliate_tier_to_rate(v_affiliate.tier_override, v_settings)
        ELSE 0
      END
    );
  ELSE
    v_override_tier := NULL;
    v_override_rate := 0;
  END IF;

  -- Authoritative effective rate: never below rolling tier or lifetime floor
  v_effective_rate := GREATEST(v_rolling_rate, v_floor_rate, COALESCE(v_override_rate, 0));

  IF v_effective_rate >= v_settings.rate_elite THEN
    v_effective_tier := 'elite';
  ELSIF v_effective_rate >= v_settings.rate_pro THEN
    v_effective_tier := 'pro';
  ELSIF v_effective_rate >= v_settings.rate_rising THEN
    v_effective_tier := 'rising';
  ELSE
    v_effective_tier := 'starter';
  END IF;

  v_commission := round(v_amount * v_effective_rate, 2);

  -- Structured next milestone guidance
  IF v_effective_tier = 'starter' THEN
    v_next_milestone := jsonb_build_object(
      'target_tier', 'rising',
      'target_rate', v_settings.rate_rising,
      'window_days', v_settings.rolling_window_rising_days,
      'current_count', v_r30,
      'required_count', v_t_rising,
      'remaining', GREATEST(0, v_t_rising - v_r30),
      'lifetime_floor_next', jsonb_build_object(
        'referrals_required', v_settings.lifetime_floor_tier1_referrals,
        'rate', v_settings.lifetime_floor_tier1_rate,
        'remaining', GREATEST(0, v_settings.lifetime_floor_tier1_referrals - v_lifetime)
      )
    );
  ELSIF v_effective_tier = 'rising' THEN
    v_next_milestone := jsonb_build_object(
      'target_tier', 'pro',
      'target_rate', v_settings.rate_pro,
      'window_days', v_settings.rolling_window_pro_days,
      'current_count', v_r60,
      'required_count', v_t_pro,
      'remaining', GREATEST(0, v_t_pro - v_r60),
      'lifetime_floor_next', jsonb_build_object(
        'referrals_required', CASE WHEN v_lifetime < v_settings.lifetime_floor_tier1_referrals THEN v_settings.lifetime_floor_tier1_referrals ELSE v_settings.lifetime_floor_tier2_referrals END,
        'rate', CASE WHEN v_lifetime < v_settings.lifetime_floor_tier1_referrals THEN v_settings.lifetime_floor_tier1_rate ELSE v_settings.lifetime_floor_tier2_rate END,
        'remaining', GREATEST(0, (CASE WHEN v_lifetime < v_settings.lifetime_floor_tier1_referrals THEN v_settings.lifetime_floor_tier1_referrals ELSE v_settings.lifetime_floor_tier2_referrals END) - v_lifetime)
      )
    );
  ELSIF v_effective_tier = 'pro' THEN
    v_next_milestone := jsonb_build_object(
      'target_tier', 'elite',
      'target_rate', v_settings.rate_elite,
      'window_days', v_settings.rolling_window_elite_days,
      'current_count', v_r90,
      'required_count', v_t_elite,
      'remaining', GREATEST(0, v_t_elite - v_r90),
      'lifetime_floor_next', CASE WHEN v_lifetime < v_settings.lifetime_floor_tier2_referrals THEN jsonb_build_object(
        'referrals_required', v_settings.lifetime_floor_tier2_referrals,
        'rate', v_settings.lifetime_floor_tier2_rate,
        'remaining', GREATEST(0, v_settings.lifetime_floor_tier2_referrals - v_lifetime)
      ) ELSE NULL END
    );
  ELSE
    v_next_milestone := NULL;
  END IF;

  RETURN jsonb_build_object(
    'market', v_market,
    'project_amount', v_amount,
    'rolling_tier', v_rolling_tier,
    'rolling_tier_rate', v_rolling_rate,
    'lifetime_floor_tier', v_floor_tier,
    'lifetime_floor_rate', v_floor_rate,
    'override_tier', v_override_tier,
    'override_rate', CASE WHEN v_override_active THEN v_override_rate ELSE NULL END,
    'effective_tier', v_effective_tier,
    'effective_rate', v_effective_rate,
    'commission_amount', v_commission,
    'rolling_30_count', v_r30,
    'rolling_60_count', v_r60,
    'rolling_90_count', v_r90,
    'lifetime_approved_count', v_lifetime,
    'next_milestone', v_next_milestone,
    'calculated_at', v_at
  );
END;
$$;

REVOKE ALL ON FUNCTION public.affiliate_calculate_commission(uuid, numeric, text, timestamptz) FROM PUBLIC, anon;

-- ----------------------------------------------------------------------------
-- RPC 1: Create affiliate profile for authenticated user
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.affiliate_create_profile(
  p_display_name text,
  p_preferred_code text DEFAULT NULL
)
RETURNS public.affiliates
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_existing public.affiliates;
  v_code text;
  v_created public.affiliates;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT * INTO v_existing FROM public.affiliates WHERE user_id = v_uid;
  IF FOUND THEN
    RETURN v_existing;
  END IF;

  IF p_display_name IS NULL OR char_length(btrim(p_display_name)) < 2 THEN
    RAISE EXCEPTION 'Display name must be at least 2 characters';
  END IF;

  v_code := public.affiliate_generate_referral_code(p_preferred_code);

  INSERT INTO public.affiliates (
    user_id,
    referral_code,
    display_name,
    is_active
  )
  VALUES (
    v_uid,
    v_code,
    btrim(p_display_name),
    true
  )
  RETURNING * INTO v_created;

  RETURN v_created;
END;
$$;

REVOKE ALL ON FUNCTION public.affiliate_create_profile(text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.affiliate_create_profile(text, text) TO authenticated;

-- ----------------------------------------------------------------------------
-- RPC 2: Record referral click (privacy-conscious, server-side code lookup)
-- NEVER accepts client-supplied affiliate_id. NEVER stores raw IP or PII.
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.affiliate_record_click(
  p_referral_code text,
  p_landing_path text,
  p_user_agent_hash text DEFAULT NULL,
  p_dedupe_key text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_code text := upper(btrim(COALESCE(p_referral_code, '')));
  v_path text := btrim(COALESCE(p_landing_path, '/'));
  v_hash text := NULLIF(lower(btrim(COALESCE(p_user_agent_hash, ''))), '');
  v_dedupe text := NULLIF(btrim(COALESCE(p_dedupe_key, '')), '');
  v_affiliate_id uuid;
  v_click_id uuid;
BEGIN
  IF v_code !~ '^[A-Z0-9][A-Z0-9_-]{3,23}$' THEN
    RETURN jsonb_build_object('recorded', false, 'reason', 'invalid_code');
  END IF;

  IF v_path NOT LIKE '/%' OR char_length(v_path) > 255 THEN
    v_path := '/';
  END IF;

  IF v_hash IS NOT NULL AND v_hash !~ '^[a-f0-9]{64}$' THEN
    v_hash := NULL;
  END IF;

  IF v_dedupe IS NOT NULL AND char_length(v_dedupe) > 160 THEN
    v_dedupe := substr(v_dedupe, 1, 160);
  END IF;

  SELECT id INTO v_affiliate_id
  FROM public.affiliates
  WHERE referral_code = v_code
    AND is_active = true;

  IF v_affiliate_id IS NULL THEN
    RETURN jsonb_build_object('recorded', false, 'reason', 'unknown_or_inactive');
  END IF;

  -- Deduplicate identical UA hash + code + landing path within 1 hour
  IF v_hash IS NOT NULL AND EXISTS (
    SELECT 1
    FROM public.affiliate_clicks c
    WHERE c.affiliate_id = v_affiliate_id
      AND c.referral_code = v_code
      AND c.landing_path = v_path
      AND c.user_agent_hash = v_hash
      AND c.created_at >= now() - interval '1 hour'
  ) THEN
    RETURN jsonb_build_object('recorded', false, 'reason', 'deduplicated_window');
  END IF;

  INSERT INTO public.affiliate_clicks (
    affiliate_id,
    referral_code,
    landing_path,
    user_agent_hash,
    dedupe_key
  )
  VALUES (
    v_affiliate_id,
    v_code,
    v_path,
    v_hash,
    v_dedupe
  )
  ON CONFLICT (dedupe_key) DO NOTHING
  RETURNING id INTO v_click_id;

  IF v_click_id IS NULL THEN
    RETURN jsonb_build_object('recorded', false, 'reason', 'deduplicated_key');
  END IF;

  RETURN jsonb_build_object('recorded', true, 'click_id', v_click_id, 'referral_code', v_code);
END;
$$;

REVOKE ALL ON FUNCTION public.affiliate_record_click(text, text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.affiliate_record_click(text, text, text, text) TO anon, authenticated;

-- ----------------------------------------------------------------------------
-- RPC 3: Commission preview for authenticated affiliate (or admin)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.affiliate_preview_commission(
  p_project_amount numeric,
  p_market text,
  p_target_affiliate_id uuid DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_affiliate_id uuid;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF p_target_affiliate_id IS NOT NULL AND public.affiliate_is_admin() THEN
    v_affiliate_id := p_target_affiliate_id;
  ELSE
    SELECT id INTO v_affiliate_id FROM public.affiliates WHERE user_id = v_uid;
  END IF;

  IF v_affiliate_id IS NULL THEN
    RAISE EXCEPTION 'Affiliate profile not found for current user';
  END IF;

  RETURN public.affiliate_calculate_commission(v_affiliate_id, p_project_amount, p_market, now());
END;
$$;

REVOKE ALL ON FUNCTION public.affiliate_preview_commission(numeric, text, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.affiliate_preview_commission(numeric, text, uuid) TO authenticated;

-- ----------------------------------------------------------------------------
-- RPC 4: Affiliate submits draft or pending referral (zero financial writes)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.affiliate_submit_referral(
  p_client_name text,
  p_country_code text,
  p_market text,
  p_project_amount numeric,
  p_submit_as_pending boolean DEFAULT false,
  p_source text DEFAULT 'partner_dashboard',
  p_proof_url text DEFAULT NULL,
  p_proof_note text DEFAULT NULL,
  p_notes text DEFAULT NULL
)
RETURNS public.affiliate_referrals
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_affiliate public.affiliates;
  v_country text := upper(btrim(COALESCE(p_country_code, '')));
  v_market text := upper(btrim(COALESCE(p_market, '')));
  v_created public.affiliate_referrals;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT * INTO v_affiliate
  FROM public.affiliates
  WHERE user_id = v_uid AND is_active = true;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Active affiliate profile required';
  END IF;

  IF NOT public.affiliate_validate_market_country(v_market, v_country) THEN
    RAISE EXCEPTION 'Market/country mismatch: BDT is Bangladesh (BD) only; USD excludes BD, IN, and PK.';
  END IF;

  IF p_project_amount IS NULL OR p_project_amount <= 0 THEN
    RAISE EXCEPTION 'Project amount must be greater than zero';
  END IF;

  PERFORM set_config('app.affiliate_trusted_rpc', 'on', true);

  INSERT INTO public.affiliate_referrals (
    affiliate_id,
    client_name,
    country_code,
    market,
    project_amount,
    status,
    source,
    proof_url,
    proof_note,
    notes
  )
  VALUES (
    v_affiliate.id,
    btrim(p_client_name),
    v_country,
    v_market,
    round(p_project_amount, 2),
    CASE WHEN p_submit_as_pending THEN 'pending' ELSE 'draft' END,
    COALESCE(NULLIF(btrim(p_source), ''), 'partner_dashboard'),
    NULLIF(btrim(COALESCE(p_proof_url, '')), ''),
    NULLIF(btrim(COALESCE(p_proof_note, '')), ''),
    NULLIF(btrim(COALESCE(p_notes, '')), '')
  )
  RETURNING * INTO v_created;

  RETURN v_created;
END;
$$;

REVOKE ALL ON FUNCTION public.affiliate_submit_referral(text, text, text, numeric, boolean, text, text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.affiliate_submit_referral(text, text, text, numeric, boolean, text, text, text, text) TO authenticated;

-- ----------------------------------------------------------------------------
-- RPC 5: ADMIN — Approve Referral (Atomic, Locked, Exactly-Once Credit)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.affiliate_admin_approve_referral(
  p_referral_id uuid,
  p_confirmed_project_amount numeric,
  p_admin_note text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_admin_uid uuid := auth.uid();
  v_ref public.affiliate_referrals;
  v_aff public.affiliates;
  v_calc jsonb;
  v_rate numeric(5,4);
  v_tier text;
  v_commission numeric(14,2);
  v_confirmed numeric(14,2);
  v_new_balance numeric(14,2);
  v_ledger public.affiliate_balance_ledger;
  v_now timestamptz := now();
BEGIN
  IF NOT public.affiliate_is_admin() THEN
    RAISE EXCEPTION 'Authorised admin role required';
  END IF;

  IF p_confirmed_project_amount IS NULL OR p_confirmed_project_amount <= 0 THEN
    RAISE EXCEPTION 'Confirmed project amount must be greater than zero';
  END IF;

  v_confirmed := round(p_confirmed_project_amount, 2);

  -- Lock referral first, then affiliate (consistent lock order prevents deadlocks)
  SELECT * INTO v_ref
  FROM public.affiliate_referrals
  WHERE id = p_referral_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Referral not found';
  END IF;

  IF v_ref.status = 'approved' THEN
    RAISE EXCEPTION 'Referral is already approved (duplicate approval rejected)';
  END IF;

  IF v_ref.status NOT IN ('draft', 'pending') THEN
    RAISE EXCEPTION 'Referral in status % cannot be approved', v_ref.status;
  END IF;

  IF NOT public.affiliate_validate_market_country(v_ref.market, v_ref.country_code) THEN
    RAISE EXCEPTION 'Invalid market/country combination (%, %)', v_ref.market, v_ref.country_code;
  END IF;

  SELECT * INTO v_aff
  FROM public.affiliates
  WHERE id = v_ref.affiliate_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Linked affiliate profile not found';
  END IF;

  -- Authoritative calculation using confirmed amount
  v_calc := public.affiliate_calculate_commission(v_aff.id, v_confirmed, v_ref.market, v_now);
  v_rate := (v_calc ->> 'effective_rate')::numeric(5,4);
  v_tier := v_calc ->> 'effective_tier';
  v_commission := (v_calc ->> 'commission_amount')::numeric(14,2);

  IF v_commission <= 0 THEN
    RAISE EXCEPTION 'Calculated commission must be positive';
  END IF;

  PERFORM set_config('app.affiliate_trusted_rpc', 'on', true);

  UPDATE public.affiliate_referrals
  SET
    status = 'approved',
    confirmed_project_amount = v_confirmed,
    applied_tier = v_tier,
    applied_commission_rate = v_rate,
    calculated_commission = v_commission,
    commission_snapshot = v_calc,
    approved_by = v_admin_uid,
    approved_at = v_now,
    admin_note = NULLIF(btrim(COALESCE(p_admin_note, '')), '')
  WHERE id = v_ref.id
  RETURNING * INTO v_ref;

  IF v_ref.market = 'BDT' THEN
    v_new_balance := v_aff.available_balance_bdt + v_commission;
    UPDATE public.affiliates
    SET
      lifetime_approved_referrals = lifetime_approved_referrals + 1,
      available_balance_bdt = v_new_balance
    WHERE id = v_aff.id;
  ELSE
    v_new_balance := v_aff.available_balance_usd + v_commission;
    UPDATE public.affiliates
    SET
      lifetime_approved_referrals = lifetime_approved_referrals + 1,
      available_balance_usd = v_new_balance
    WHERE id = v_aff.id;
  END IF;

  -- Exactly-once immutable ledger credit (UNIQUE idempotency_key + UNIQUE referral_id)
  INSERT INTO public.affiliate_balance_ledger (
    affiliate_id,
    currency,
    entry_type,
    reason,
    amount,
    balance_after,
    idempotency_key,
    referral_id,
    description,
    metadata,
    created_by
  )
  VALUES (
    v_aff.id,
    v_ref.market,
    'credit',
    'referral_commission',
    v_commission,
    v_new_balance,
    'referral_credit:' || v_ref.id::text,
    v_ref.id,
    'Approved referral commission (' || v_tier || ' ' || round(v_rate * 100, 2)::text || '%)',
    v_calc,
    v_admin_uid
  )
  RETURNING * INTO v_ledger;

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
    'referral_approved',
    'referral',
    v_ref.id,
    'Approved referral ' || v_ref.id::text || ' and credited ' || v_ref.market || ' ' || v_commission::text,
    jsonb_build_object('status', 'pending_or_draft', 'balance_before', v_new_balance - v_commission),
    jsonb_build_object(
      'status', 'approved',
      'confirmed_project_amount', v_confirmed,
      'applied_rate', v_rate,
      'commission_amount', v_commission,
      'balance_after', v_new_balance,
      'ledger_id', v_ledger.id
    )
  );

  RETURN jsonb_build_object(
    'referral', to_jsonb(v_ref),
    'ledger', to_jsonb(v_ledger),
    'balance_after', v_new_balance,
    'commission', v_calc
  );
END;
$$;

REVOKE ALL ON FUNCTION public.affiliate_admin_approve_referral(uuid, numeric, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.affiliate_admin_approve_referral(uuid, numeric, text) TO authenticated;

-- ----------------------------------------------------------------------------
-- RPC 6: ADMIN — Reject Referral
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.affiliate_admin_reject_referral(
  p_referral_id uuid,
  p_reason text
)
RETURNS public.affiliate_referrals
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_admin_uid uuid := auth.uid();
  v_ref public.affiliate_referrals;
  v_prev_status text;
BEGIN
  IF NOT public.affiliate_is_admin() THEN
    RAISE EXCEPTION 'Authorised admin role required';
  END IF;

  IF p_reason IS NULL OR char_length(btrim(p_reason)) < 3 THEN
    RAISE EXCEPTION 'Rejection reason is required (minimum 3 characters)';
  END IF;

  SELECT * INTO v_ref
  FROM public.affiliate_referrals
  WHERE id = p_referral_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Referral not found';
  END IF;

  IF v_ref.status = 'approved' THEN
    RAISE EXCEPTION 'Approved referrals cannot be rejected directly';
  END IF;

  IF v_ref.status = 'rejected' THEN
    RAISE EXCEPTION 'Referral is already rejected';
  END IF;

  v_prev_status := v_ref.status;
  PERFORM set_config('app.affiliate_trusted_rpc', 'on', true);

  UPDATE public.affiliate_referrals
  SET
    status = 'rejected',
    rejected_by = v_admin_uid,
    rejected_at = now(),
    rejection_reason = btrim(p_reason)
  WHERE id = v_ref.id
  RETURNING * INTO v_ref;

  INSERT INTO public.affiliate_admin_audit_logs (
    actor_user_id, action, entity_type, entity_id, summary, before_state, after_state
  )
  VALUES (
    v_admin_uid,
    'referral_rejected',
    'referral',
    v_ref.id,
    'Rejected referral ' || v_ref.id::text,
    jsonb_build_object('status', v_prev_status),
    jsonb_build_object('status', 'rejected', 'reason', btrim(p_reason))
  );

  RETURN v_ref;
END;
$$;

REVOKE ALL ON FUNCTION public.affiliate_admin_reject_referral(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.affiliate_admin_reject_referral(uuid, text) TO authenticated;

-- ----------------------------------------------------------------------------
-- RPC 7: Affiliate creates payout request (NO debit yet)
-- Reserves against existing requested/approved requests to prevent over-request.
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.affiliate_create_payout_request(
  p_currency text,
  p_amount numeric,
  p_payout_method text,
  p_payout_destination text
)
RETURNS public.affiliate_payout_requests
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_currency text := upper(btrim(COALESCE(p_currency, '')));
  v_amount numeric(14,2);
  v_aff public.affiliates;
  v_settings public.affiliate_settings;
  v_min numeric(14,2);
  v_available numeric(14,2);
  v_reserved numeric(14,2);
  v_created public.affiliate_payout_requests;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF v_currency NOT IN ('BDT', 'USD') THEN
    RAISE EXCEPTION 'Currency must be BDT or USD';
  END IF;

  IF p_amount IS NULL OR p_amount <= 0 THEN
    RAISE EXCEPTION 'Payout amount must be greater than zero';
  END IF;

  v_amount := round(p_amount, 2);

  SELECT * INTO v_settings FROM public.affiliate_settings WHERE singleton_key = 'default';
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Affiliate settings are not initialised';
  END IF;

  v_min := CASE WHEN v_currency = 'BDT' THEN v_settings.min_withdrawal_bdt ELSE v_settings.min_withdrawal_usd END;
  IF v_amount < v_min THEN
    RAISE EXCEPTION 'Minimum withdrawal for % is %', v_currency, v_min;
  END IF;

  SELECT * INTO v_aff
  FROM public.affiliates
  WHERE user_id = v_uid AND is_active = true
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Active affiliate profile required';
  END IF;

  v_available := CASE WHEN v_currency = 'BDT' THEN v_aff.available_balance_bdt ELSE v_aff.available_balance_usd END;

  SELECT COALESCE(sum(amount), 0)::numeric(14,2)
  INTO v_reserved
  FROM public.affiliate_payout_requests
  WHERE affiliate_id = v_aff.id
    AND currency = v_currency
    AND status IN ('requested', 'approved');

  IF (v_available - v_reserved) < v_amount THEN
    RAISE EXCEPTION 'Insufficient unreserved % balance (available: %, reserved: %)', v_currency, v_available, v_reserved;
  END IF;

  INSERT INTO public.affiliate_payout_requests (
    affiliate_id,
    currency,
    amount,
    payout_method,
    payout_destination,
    status
  )
  VALUES (
    v_aff.id,
    v_currency,
    v_amount,
    btrim(p_payout_method),
    btrim(p_payout_destination),
    'requested'
  )
  RETURNING * INTO v_created;

  RETURN v_created;
END;
$$;

REVOKE ALL ON FUNCTION public.affiliate_create_payout_request(text, numeric, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.affiliate_create_payout_request(text, numeric, text, text) TO authenticated;

-- ----------------------------------------------------------------------------
-- RPC 8: ADMIN — Approve Payout Request (does NOT debit or mark paid)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.affiliate_admin_approve_payout(
  p_payout_id uuid,
  p_admin_note text DEFAULT NULL
)
RETURNS public.affiliate_payout_requests
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_admin_uid uuid := auth.uid();
  v_req public.affiliate_payout_requests;
BEGIN
  IF NOT public.affiliate_is_admin() THEN
    RAISE EXCEPTION 'Authorised admin role required';
  END IF;

  SELECT * INTO v_req
  FROM public.affiliate_payout_requests
  WHERE id = p_payout_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Payout request not found';
  END IF;

  IF v_req.status <> 'requested' THEN
    RAISE EXCEPTION 'Only requested payouts can be approved (current: %)', v_req.status;
  END IF;

  UPDATE public.affiliate_payout_requests
  SET
    status = 'approved',
    approved_by = v_admin_uid,
    approved_at = now(),
    admin_note = NULLIF(btrim(COALESCE(p_admin_note, '')), '')
  WHERE id = v_req.id
  RETURNING * INTO v_req;

  INSERT INTO public.affiliate_admin_audit_logs (
    actor_user_id, action, entity_type, entity_id, summary, before_state, after_state
  )
  VALUES (
    v_admin_uid,
    'payout_approved',
    'payout',
    v_req.id,
    'Approved payout request ' || v_req.id::text || ' (awaiting payment confirmation)',
    jsonb_build_object('status', 'requested'),
    jsonb_build_object('status', 'approved', 'currency', v_req.currency, 'amount', v_req.amount)
  );

  RETURN v_req;
END;
$$;

REVOKE ALL ON FUNCTION public.affiliate_admin_approve_payout(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.affiliate_admin_approve_payout(uuid, text) TO authenticated;

-- ----------------------------------------------------------------------------
-- RPC 9: ADMIN — Complete Payout Payment (Atomic, Locked, Exactly-Once Debit)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.affiliate_admin_complete_payout(
  p_payout_id uuid,
  p_payment_reference text,
  p_admin_note text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_admin_uid uuid := auth.uid();
  v_req public.affiliate_payout_requests;
  v_aff public.affiliates;
  v_new_balance numeric(14,2);
  v_new_paid numeric(14,2);
  v_ledger public.affiliate_balance_ledger;
  v_ref text := btrim(COALESCE(p_payment_reference, ''));
BEGIN
  IF NOT public.affiliate_is_admin() THEN
    RAISE EXCEPTION 'Authorised admin role required';
  END IF;

  IF char_length(v_ref) < 3 THEN
    RAISE EXCEPTION 'Valid payment reference is required to complete payout';
  END IF;

  SELECT * INTO v_req
  FROM public.affiliate_payout_requests
  WHERE id = p_payout_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Payout request not found';
  END IF;

  IF v_req.status = 'paid' THEN
    RAISE EXCEPTION 'Payout request is already paid (duplicate debit rejected)';
  END IF;

  IF v_req.status <> 'approved' THEN
    RAISE EXCEPTION 'Payout must be approved before payment completion (current: %)', v_req.status;
  END IF;

  SELECT * INTO v_aff
  FROM public.affiliates
  WHERE id = v_req.affiliate_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Affiliate profile not found';
  END IF;

  IF v_req.currency = 'BDT' THEN
    IF v_aff.available_balance_bdt < v_req.amount THEN
      RAISE EXCEPTION 'Insufficient BDT balance to complete payout';
    END IF;
    v_new_balance := v_aff.available_balance_bdt - v_req.amount;
    v_new_paid := v_aff.total_paid_bdt + v_req.amount;
    UPDATE public.affiliates
    SET available_balance_bdt = v_new_balance, total_paid_bdt = v_new_paid
    WHERE id = v_aff.id;
  ELSE
    IF v_aff.available_balance_usd < v_req.amount THEN
      RAISE EXCEPTION 'Insufficient USD balance to complete payout';
    END IF;
    v_new_balance := v_aff.available_balance_usd - v_req.amount;
    v_new_paid := v_aff.total_paid_usd + v_req.amount;
    UPDATE public.affiliates
    SET available_balance_usd = v_new_balance, total_paid_usd = v_new_paid
    WHERE id = v_aff.id;
  END IF;

  UPDATE public.affiliate_payout_requests
  SET
    status = 'paid',
    payment_reference = v_ref,
    paid_by = v_admin_uid,
    paid_at = now(),
    admin_note = COALESCE(NULLIF(btrim(COALESCE(p_admin_note, '')), ''), admin_note)
  WHERE id = v_req.id
  RETURNING * INTO v_req;

  INSERT INTO public.affiliate_balance_ledger (
    affiliate_id,
    currency,
    entry_type,
    reason,
    amount,
    balance_after,
    idempotency_key,
    payout_request_id,
    description,
    metadata,
    created_by
  )
  VALUES (
    v_aff.id,
    v_req.currency,
    'debit',
    'payout_completion',
    v_req.amount,
    v_new_balance,
    'payout_debit:' || v_req.id::text,
    v_req.id,
    'Completed payout (' || v_req.payout_method || ', ref ' || v_ref || ')',
    jsonb_build_object('payment_reference', v_ref),
    v_admin_uid
  )
  RETURNING * INTO v_ledger;

  INSERT INTO public.affiliate_admin_audit_logs (
    actor_user_id, action, entity_type, entity_id, summary, before_state, after_state
  )
  VALUES (
    v_admin_uid,
    'payout_completed',
    'payout',
    v_req.id,
    'Completed payout ' || v_req.id::text || ' (' || v_req.currency || ' ' || v_req.amount::text || ')',
    jsonb_build_object('status', 'approved', 'balance_before', v_new_balance + v_req.amount),
    jsonb_build_object('status', 'paid', 'balance_after', v_new_balance, 'total_paid', v_new_paid, 'payment_reference', v_ref)
  );

  RETURN jsonb_build_object(
    'payout', to_jsonb(v_req),
    'ledger', to_jsonb(v_ledger),
    'balance_after', v_new_balance,
    'total_paid', v_new_paid
  );
END;
$$;

REVOKE ALL ON FUNCTION public.affiliate_admin_complete_payout(uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.affiliate_admin_complete_payout(uuid, text, text) TO authenticated;

-- ----------------------------------------------------------------------------
-- RPC 10: ADMIN — Update Programme Settings
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.affiliate_admin_update_settings(
  p_patch jsonb
)
RETURNS public.affiliate_settings
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_admin_uid uuid := auth.uid();
  v_before public.affiliate_settings;
  v_after public.affiliate_settings;
BEGIN
  IF NOT public.affiliate_is_admin() THEN
    RAISE EXCEPTION 'Authorised admin role required';
  END IF;

  SELECT * INTO v_before FROM public.affiliate_settings WHERE singleton_key = 'default' FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Affiliate settings are not initialised';
  END IF;

  UPDATE public.affiliate_settings
  SET
    programme_active = COALESCE((p_patch ->> 'programme_active')::boolean, programme_active),
    min_withdrawal_bdt = COALESCE((p_patch ->> 'min_withdrawal_bdt')::numeric(14,2), min_withdrawal_bdt),
    min_withdrawal_usd = COALESCE((p_patch ->> 'min_withdrawal_usd')::numeric(14,2), min_withdrawal_usd),
    rate_starter = COALESCE((p_patch ->> 'rate_starter')::numeric(5,4), rate_starter),
    rate_rising = COALESCE((p_patch ->> 'rate_rising')::numeric(5,4), rate_rising),
    rate_pro = COALESCE((p_patch ->> 'rate_pro')::numeric(5,4), rate_pro),
    rate_elite = COALESCE((p_patch ->> 'rate_elite')::numeric(5,4), rate_elite),
    rolling_window_rising_days = COALESCE((p_patch ->> 'rolling_window_rising_days')::integer, rolling_window_rising_days),
    rolling_window_pro_days = COALESCE((p_patch ->> 'rolling_window_pro_days')::integer, rolling_window_pro_days),
    rolling_window_elite_days = COALESCE((p_patch ->> 'rolling_window_elite_days')::integer, rolling_window_elite_days),
    threshold_rising_bdt_30d = COALESCE((p_patch ->> 'threshold_rising_bdt_30d')::integer, threshold_rising_bdt_30d),
    threshold_pro_bdt_60d = COALESCE((p_patch ->> 'threshold_pro_bdt_60d')::integer, threshold_pro_bdt_60d),
    threshold_elite_bdt_90d = COALESCE((p_patch ->> 'threshold_elite_bdt_90d')::integer, threshold_elite_bdt_90d),
    threshold_rising_usd_30d = COALESCE((p_patch ->> 'threshold_rising_usd_30d')::integer, threshold_rising_usd_30d),
    threshold_pro_usd_60d = COALESCE((p_patch ->> 'threshold_pro_usd_60d')::integer, threshold_pro_usd_60d),
    threshold_elite_usd_90d = COALESCE((p_patch ->> 'threshold_elite_usd_90d')::integer, threshold_elite_usd_90d),
    lifetime_floor_tier1_referrals = COALESCE((p_patch ->> 'lifetime_floor_tier1_referrals')::integer, lifetime_floor_tier1_referrals),
    lifetime_floor_tier1_rate = COALESCE((p_patch ->> 'lifetime_floor_tier1_rate')::numeric(5,4), lifetime_floor_tier1_rate),
    lifetime_floor_tier2_referrals = COALESCE((p_patch ->> 'lifetime_floor_tier2_referrals')::integer, lifetime_floor_tier2_referrals),
    lifetime_floor_tier2_rate = COALESCE((p_patch ->> 'lifetime_floor_tier2_rate')::numeric(5,4), lifetime_floor_tier2_rate),
    updated_by = v_admin_uid
  WHERE singleton_key = 'default'
  RETURNING * INTO v_after;

  INSERT INTO public.affiliate_admin_audit_logs (
    actor_user_id, action, entity_type, entity_id, summary, before_state, after_state
  )
  VALUES (
    v_admin_uid,
    'settings_updated',
    'settings',
    v_after.id,
    'Updated affiliate programme settings',
    to_jsonb(v_before),
    to_jsonb(v_after)
  );

  RETURN v_after;
END;
$$;

REVOKE ALL ON FUNCTION public.affiliate_admin_update_settings(jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.affiliate_admin_update_settings(jsonb) TO authenticated;

-- ----------------------------------------------------------------------------
-- RPC 11: ADMIN — Set Affiliate Tier / Rate Override (never lowers floor)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.affiliate_admin_set_tier_override(
  p_affiliate_id uuid,
  p_tier_override text DEFAULT NULL,
  p_rate_override numeric DEFAULT NULL,
  p_expires_at timestamptz DEFAULT NULL,
  p_reason text DEFAULT NULL
)
RETURNS public.affiliates
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_admin_uid uuid := auth.uid();
  v_settings public.affiliate_settings;
  v_aff public.affiliates;
  v_floor_rate numeric(5,4) := 0;
  v_requested_rate numeric(5,4) := 0;
  v_before jsonb;
BEGIN
  IF NOT public.affiliate_is_admin() THEN
    RAISE EXCEPTION 'Authorised admin role required';
  END IF;

  SELECT * INTO v_settings FROM public.affiliate_settings WHERE singleton_key = 'default';
  SELECT * INTO v_aff FROM public.affiliates WHERE id = p_affiliate_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Affiliate profile not found';
  END IF;

  IF v_aff.lifetime_approved_referrals >= v_settings.lifetime_floor_tier2_referrals THEN
    v_floor_rate := v_settings.lifetime_floor_tier2_rate;
  ELSIF v_aff.lifetime_approved_referrals >= v_settings.lifetime_floor_tier1_referrals THEN
    v_floor_rate := v_settings.lifetime_floor_tier1_rate;
  END IF;

  IF p_tier_override IS NOT NULL AND p_tier_override NOT IN ('starter', 'rising', 'pro', 'elite') THEN
    RAISE EXCEPTION 'Invalid tier override %', p_tier_override;
  END IF;

  IF p_rate_override IS NOT NULL AND (p_rate_override <= 0 OR p_rate_override > 1) THEN
    RAISE EXCEPTION 'Rate override must be between 0 and 1 (e.g. 0.2000 for 20%%)';
  END IF;

  IF p_tier_override IS NOT NULL OR p_rate_override IS NOT NULL THEN
    v_requested_rate := GREATEST(
      COALESCE(p_rate_override, 0),
      CASE WHEN p_tier_override IS NOT NULL
        THEN public.affiliate_tier_to_rate(p_tier_override, v_settings)
        ELSE 0
      END
    );
    IF v_requested_rate < v_floor_rate THEN
      RAISE EXCEPTION 'Override rate (%) cannot be lower than affiliate lifetime floor (%)', v_requested_rate, v_floor_rate;
    END IF;
  END IF;

  v_before := jsonb_build_object(
    'tier_override', v_aff.tier_override,
    'rate_override', v_aff.rate_override,
    'override_expires_at', v_aff.override_expires_at
  );

  UPDATE public.affiliates
  SET
    tier_override = p_tier_override,
    rate_override = p_rate_override,
    override_expires_at = p_expires_at,
    override_reason = NULLIF(btrim(COALESCE(p_reason, '')), ''),
    override_updated_by = v_admin_uid,
    override_updated_at = now()
  WHERE id = v_aff.id
  RETURNING * INTO v_aff;

  INSERT INTO public.affiliate_admin_audit_logs (
    actor_user_id, action, entity_type, entity_id, summary, before_state, after_state
  )
  VALUES (
    v_admin_uid,
    'tier_override_updated',
    'affiliate',
    v_aff.id,
    'Updated tier override for affiliate ' || v_aff.id::text,
    v_before,
    jsonb_build_object(
      'tier_override', v_aff.tier_override,
      'rate_override', v_aff.rate_override,
      'override_expires_at', v_aff.override_expires_at,
      'reason', v_aff.override_reason
    )
  );

  RETURN v_aff;
END;
$$;

REVOKE ALL ON FUNCTION public.affiliate_admin_set_tier_override(uuid, text, numeric, timestamptz, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.affiliate_admin_set_tier_override(uuid, text, numeric, timestamptz, text) TO authenticated;
