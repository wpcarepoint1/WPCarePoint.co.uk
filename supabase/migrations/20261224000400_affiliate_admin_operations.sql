-- ============================================================================
-- WPCarePoint Affiliate Partner Programme — Phase 3 Admin Operations Migration
-- Task: WPCP-P2.65-V01 (Stage 2 Local Repository Only)
-- ============================================================================
-- Extends the P2.63 foundation with the minimal secure admin RPCs required for
-- the /69admin Affiliate Management workspace:
--   1. public.affiliate_admin_list_affiliates()          (safe email join)
--   2. public.affiliate_admin_set_active_status(...)     (activate / suspend)
--   3. public.affiliate_admin_create_manual_referral(..) (draft/pending only)
--   4. public.affiliate_admin_reject_payout(...)         (reject / cancel)
--   5. Enhanced public.affiliate_admin_approve_referral  (mandatory reason when
--      confirmed amount differs from declared project_amount)
--   6. Enhanced public.affiliate_admin_update_settings   (optional change_reason
--      stored in audit log + referral_attribution_seconds support)
--
-- Security invariants:
--   - Every function is SECURITY DEFINER with SET search_path = public, pg_temp.
--   - Every function verifies public.affiliate_is_admin() BEFORE any read/write.
--   - PUBLIC and anon execution is revoked; only authenticated can invoke.
--   - Zero direct balance mutations or ledger bypasses.
--   - Backwards compatible with all P2.63 & P2.64 signatures.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- RPC 12: ADMIN — List affiliates with auth email (never exposes hashes/tokens)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.affiliate_admin_list_affiliates()
RETURNS TABLE (
  id uuid,
  user_id uuid,
  email text,
  referral_code text,
  display_name text,
  is_active boolean,
  lifetime_approved_referrals integer,
  available_balance_bdt numeric(14,2),
  available_balance_usd numeric(14,2),
  total_paid_bdt numeric(14,2),
  total_paid_usd numeric(14,2),
  tier_override text,
  rate_override numeric(5,4),
  override_reason text,
  override_expires_at timestamptz,
  override_updated_by uuid,
  override_updated_at timestamptz,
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
    RAISE EXCEPTION 'Authorised admin role required';
  END IF;

  RETURN QUERY
  SELECT
    a.id,
    a.user_id,
    u.email::text,
    a.referral_code,
    a.display_name,
    a.is_active,
    a.lifetime_approved_referrals,
    a.available_balance_bdt,
    a.available_balance_usd,
    a.total_paid_bdt,
    a.total_paid_usd,
    a.tier_override,
    a.rate_override,
    a.override_reason,
    a.override_expires_at,
    a.override_updated_by,
    a.override_updated_at,
    a.created_at,
    a.updated_at
  FROM public.affiliates a
  LEFT JOIN auth.users u ON u.id = a.user_id
  ORDER BY a.created_at DESC;
END;
$$;

REVOKE ALL ON FUNCTION public.affiliate_admin_list_affiliates() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.affiliate_admin_list_affiliates() TO authenticated;

-- ----------------------------------------------------------------------------
-- RPC 13: ADMIN — Activate or suspend an affiliate account (audited)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.affiliate_admin_set_active_status(
  p_affiliate_id uuid,
  p_is_active boolean,
  p_reason text
)
RETURNS public.affiliates
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_admin_uid uuid := auth.uid();
  v_aff public.affiliates;
  v_clean_reason text := btrim(COALESCE(p_reason, ''));
  v_prev_active boolean;
BEGIN
  IF NOT public.affiliate_is_admin() THEN
    RAISE EXCEPTION 'Authorised admin role required';
  END IF;

  IF p_is_active IS NULL THEN
    RAISE EXCEPTION 'Active status flag is required';
  END IF;

  IF char_length(v_clean_reason) < 3 THEN
    RAISE EXCEPTION 'A reason (minimum 3 characters) is required to change affiliate account status';
  END IF;

  SELECT * INTO v_aff
  FROM public.affiliates
  WHERE id = p_affiliate_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Affiliate profile not found';
  END IF;

  IF v_aff.is_active = p_is_active THEN
    RETURN v_aff;
  END IF;

  v_prev_active := v_aff.is_active;

  UPDATE public.affiliates
  SET is_active = p_is_active
  WHERE id = v_aff.id
  RETURNING * INTO v_aff;

  INSERT INTO public.affiliate_admin_audit_logs (
    actor_user_id, action, entity_type, entity_id, summary, before_state, after_state
  )
  VALUES (
    v_admin_uid,
    CASE WHEN p_is_active THEN 'affiliate_activated' ELSE 'affiliate_suspended' END,
    'affiliate',
    v_aff.id,
    CASE WHEN p_is_active
      THEN 'Activated affiliate ' || v_aff.referral_code || ' — ' || left(v_clean_reason, 200)
      ELSE 'Suspended affiliate ' || v_aff.referral_code || ' — ' || left(v_clean_reason, 200)
    END,
    jsonb_build_object('is_active', v_prev_active),
    jsonb_build_object('is_active', v_aff.is_active, 'reason', v_clean_reason)
  );

  RETURN v_aff;
END;
$$;

REVOKE ALL ON FUNCTION public.affiliate_admin_set_active_status(uuid, boolean, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.affiliate_admin_set_active_status(uuid, boolean, text) TO authenticated;

-- ----------------------------------------------------------------------------
-- RPC 14: ADMIN — Create manual referral linked to an existing affiliate
-- Strictly draft or pending ONLY — never auto-approves or credits balance.
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.affiliate_admin_create_manual_referral(
  p_affiliate_id uuid,
  p_client_name text,
  p_country_code text,
  p_market text,
  p_project_amount numeric,
  p_status text DEFAULT 'pending',
  p_proof_url text DEFAULT NULL,
  p_proof_note text DEFAULT NULL,
  p_notes text DEFAULT NULL,
  p_reason text DEFAULT NULL
)
RETURNS public.affiliate_referrals
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_admin_uid uuid := auth.uid();
  v_aff public.affiliates;
  v_country text := upper(btrim(COALESCE(p_country_code, '')));
  v_market text := upper(btrim(COALESCE(p_market, '')));
  v_status text := lower(btrim(COALESCE(p_status, 'pending')));
  v_clean_client text := btrim(COALESCE(p_client_name, ''));
  v_clean_reason text := btrim(COALESCE(p_reason, ''));
  v_clean_proof text := NULLIF(btrim(COALESCE(p_proof_url, '')), '');
  v_created public.affiliate_referrals;
BEGIN
  IF NOT public.affiliate_is_admin() THEN
    RAISE EXCEPTION 'Authorised admin role required';
  END IF;

  IF char_length(v_clean_client) < 2 THEN
    RAISE EXCEPTION 'Client name must be at least 2 characters';
  END IF;

  IF v_status NOT IN ('draft', 'pending') THEN
    RAISE EXCEPTION 'Manual referrals must start as draft or pending (cannot bypass approval)';
  END IF;

  IF NOT public.affiliate_validate_market_country(v_market, v_country) THEN
    RAISE EXCEPTION 'Market/country mismatch: BDT is Bangladesh (BD) only; USD excludes BD, IN, and PK.';
  END IF;

  IF p_project_amount IS NULL OR p_project_amount <= 0 THEN
    RAISE EXCEPTION 'Project amount must be greater than zero';
  END IF;

  IF v_clean_proof IS NOT NULL AND v_clean_proof !~ '^https?://' THEN
    RAISE EXCEPTION 'Proof URL must start with http:// or https://';
  END IF;

  IF char_length(v_clean_reason) < 3 THEN
    RAISE EXCEPTION 'Manual referral entry reason is required (minimum 3 characters)';
  END IF;

  SELECT * INTO v_aff FROM public.affiliates WHERE id = p_affiliate_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Affiliate profile not found';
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
    notes,
    admin_note
  )
  VALUES (
    v_aff.id,
    v_clean_client,
    v_country,
    v_market,
    round(p_project_amount, 2),
    v_status,
    'manual',
    v_clean_proof,
    NULLIF(btrim(COALESCE(p_proof_note, '')), ''),
    NULLIF(btrim(COALESCE(p_notes, '')), ''),
    v_clean_reason
  )
  RETURNING * INTO v_created;

  INSERT INTO public.affiliate_admin_audit_logs (
    actor_user_id, action, entity_type, entity_id, summary, before_state, after_state
  )
  VALUES (
    v_admin_uid,
    'referral_manual_created',
    'referral',
    v_created.id,
    'Manual referral created for ' || v_aff.referral_code || ' (' || v_market || ' ' || round(p_project_amount, 2)::text || ', ' || v_status || ')',
    NULL,
    jsonb_build_object(
      'affiliate_id', v_aff.id,
      'referral_code', v_aff.referral_code,
      'client_name', v_created.client_name,
      'country_code', v_created.country_code,
      'market', v_created.market,
      'project_amount', v_created.project_amount,
      'status', v_created.status,
      'source', 'manual',
      'reason', v_clean_reason
    )
  );

  RETURN v_created;
END;
$$;

REVOKE ALL ON FUNCTION public.affiliate_admin_create_manual_referral(uuid, text, text, text, numeric, text, text, text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.affiliate_admin_create_manual_referral(uuid, text, text, text, numeric, text, text, text, text, text) TO authenticated;

-- ----------------------------------------------------------------------------
-- RPC 15: ADMIN — Reject or cancel payout request (no debit; audited)
-- Valid transitions: requested | approved -> rejected | cancelled
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.affiliate_admin_reject_payout(
  p_payout_id uuid,
  p_reason text,
  p_target_status text DEFAULT 'rejected'
)
RETURNS public.affiliate_payout_requests
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_admin_uid uuid := auth.uid();
  v_req public.affiliate_payout_requests;
  v_prev_status text;
  v_target text := lower(btrim(COALESCE(p_target_status, 'rejected')));
  v_clean_reason text := btrim(COALESCE(p_reason, ''));
BEGIN
  IF NOT public.affiliate_is_admin() THEN
    RAISE EXCEPTION 'Authorised admin role required';
  END IF;

  IF v_target NOT IN ('rejected', 'cancelled') THEN
    RAISE EXCEPTION 'Target status must be rejected or cancelled';
  END IF;

  IF char_length(v_clean_reason) < 3 THEN
    RAISE EXCEPTION 'A reason (minimum 3 characters) is required';
  END IF;

  SELECT * INTO v_req
  FROM public.affiliate_payout_requests
  WHERE id = p_payout_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Payout request not found';
  END IF;

  IF v_req.status = 'paid' THEN
    RAISE EXCEPTION 'Paid payouts cannot be rejected or cancelled';
  END IF;

  IF v_req.status NOT IN ('requested', 'approved') THEN
    RAISE EXCEPTION 'Payout in status % cannot transition to %', v_req.status, v_target;
  END IF;

  v_prev_status := v_req.status;

  UPDATE public.affiliate_payout_requests
  SET
    status = v_target,
    rejected_by = v_admin_uid,
    rejected_at = now(),
    rejection_reason = v_clean_reason
  WHERE id = v_req.id
  RETURNING * INTO v_req;

  INSERT INTO public.affiliate_admin_audit_logs (
    actor_user_id, action, entity_type, entity_id, summary, before_state, after_state
  )
  VALUES (
    v_admin_uid,
    CASE WHEN v_target = 'cancelled' THEN 'payout_cancelled' ELSE 'payout_rejected' END,
    'payout',
    v_req.id,
    CASE WHEN v_target = 'cancelled'
      THEN 'Cancelled payout request ' || v_req.id::text || ' — ' || left(v_clean_reason, 200)
      ELSE 'Rejected payout request ' || v_req.id::text || ' — ' || left(v_clean_reason, 200)
    END,
    jsonb_build_object('status', v_prev_status, 'currency', v_req.currency, 'amount', v_req.amount),
    jsonb_build_object('status', v_target, 'reason', v_clean_reason)
  );

  RETURN v_req;
END;
$$;

REVOKE ALL ON FUNCTION public.affiliate_admin_reject_payout(uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.affiliate_admin_reject_payout(uuid, text, text) TO authenticated;

-- ----------------------------------------------------------------------------
-- Enhanced RPC 5: ADMIN — Approve Referral (enforces reason when amount edited)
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
  v_prev_status text;
  v_calc jsonb;
  v_rate numeric(5,4);
  v_tier text;
  v_commission numeric(14,2);
  v_confirmed numeric(14,2);
  v_note text := NULLIF(btrim(COALESCE(p_admin_note, '')), '');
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

  IF v_confirmed <> v_ref.project_amount AND (v_note IS NULL OR char_length(v_note) < 3) THEN
    RAISE EXCEPTION 'A reason (minimum 3 characters) is required when changing the final approved project amount';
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

  v_prev_status := v_ref.status;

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
    admin_note = v_note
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
    jsonb_build_object(
      'status', v_prev_status,
      'declared_project_amount', v_ref.project_amount,
      'balance_before', v_new_balance - v_commission
    ),
    jsonb_build_object(
      'status', 'approved',
      'declared_project_amount', v_ref.project_amount,
      'confirmed_project_amount', v_confirmed,
      'amount_edited', (v_confirmed <> v_ref.project_amount),
      'applied_rate', v_rate,
      'applied_tier', v_tier,
      'commission_amount', v_commission,
      'balance_after', v_new_balance,
      'ledger_id', v_ledger.id,
      'admin_note', v_note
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
-- Enhanced RPC 10: ADMIN — Update Programme Settings (audits optional reason)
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
  v_reason text := NULLIF(btrim(COALESCE(p_patch ->> 'change_reason', '')), '');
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
    referral_attribution_seconds = COALESCE((p_patch ->> 'referral_attribution_seconds')::integer, referral_attribution_seconds),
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
    CASE WHEN v_reason IS NOT NULL
      THEN 'Updated affiliate programme settings — ' || left(v_reason, 200)
      ELSE 'Updated affiliate programme settings'
    END,
    to_jsonb(v_before),
    to_jsonb(v_after) || jsonb_build_object('change_reason', v_reason)
  );

  RETURN v_after;
END;
$$;

REVOKE ALL ON FUNCTION public.affiliate_admin_update_settings(jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.affiliate_admin_update_settings(jsonb) TO authenticated;
