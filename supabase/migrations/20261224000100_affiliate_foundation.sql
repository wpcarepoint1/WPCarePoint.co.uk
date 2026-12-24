-- ============================================================================
-- WPCarePoint Affiliate Partner Programme — Phase 1 Foundation Migration
-- Task: WPCP-P2.63-V01 (Stage 2 Local Foundation Only)
-- ============================================================================
-- Tables created:
--   1. public.affiliate_settings
--   2. public.affiliate_admins          (protected trusted admin allowlist)
--   3. public.affiliates
--   4. public.affiliate_clicks
--   5. public.affiliate_referrals
--   6. public.affiliate_payout_requests
--   7. public.affiliate_balance_ledger
--   8. public.affiliate_admin_audit_logs
--
-- Monetary rules:
--   ALL money uses NUMERIC(14,2); ALL commission rates use NUMERIC(5,4).
--   No floating-point (REAL / DOUBLE PRECISION / FLOAT) columns anywhere.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ----------------------------------------------------------------------------
-- Generic updated_at trigger helper
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.affiliate_set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

-- ----------------------------------------------------------------------------
-- Market & ISO country validation helper (reused by constraints & RPCs)
--   BDT -> 'BD' (Bangladesh) ONLY
--   USD -> ISO 3166-1 alpha-2 EXCEPT 'BD', 'IN', 'PK'
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.affiliate_validate_market_country(
  p_market text,
  p_country_code text
)
RETURNS boolean
LANGUAGE plpgsql
IMMUTABLE
SET search_path = public, pg_temp
AS $$
DECLARE
  v_market text := upper(btrim(COALESCE(p_market, '')));
  v_country text := upper(btrim(COALESCE(p_country_code, '')));
BEGIN
  IF v_country !~ '^[A-Z]{2}$' THEN
    RETURN false;
  END IF;

  IF v_market = 'BDT' THEN
    RETURN v_country = 'BD';
  ELSIF v_market = 'USD' THEN
    RETURN v_country NOT IN ('BD', 'IN', 'PK');
  END IF;

  RETURN false;
END;
$$;

-- ----------------------------------------------------------------------------
-- Trusted admin allowlist (managed ONLY via SQL editor / service_role)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.affiliate_admins (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  label text NOT NULL DEFAULT 'Admin',
  is_active boolean NOT NULL DEFAULT true,
  granted_at timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.affiliate_admins IS
  'Server-controlled admin allowlist for affiliate programme operations. Zero client write policies.';

-- Trusted admin check: verifies auth.uid() against protected allowlist table
-- OR trusted app_metadata claim (NEVER user_metadata or editable profile fields).
CREATE OR REPLACE FUNCTION public.affiliate_is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT
    auth.uid() IS NOT NULL
    AND (
      EXISTS (
        SELECT 1
        FROM public.affiliate_admins a
        WHERE a.user_id = auth.uid()
          AND a.is_active = true
      )
      OR COALESCE((auth.jwt() -> 'app_metadata' ->> 'affiliate_admin')::boolean, false) = true
      OR (auth.jwt() -> 'app_metadata' ->> 'role') = 'affiliate_admin'
    );
$$;

REVOKE ALL ON FUNCTION public.affiliate_is_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.affiliate_is_admin() TO authenticated;

-- ----------------------------------------------------------------------------
-- 1. affiliate_settings (singleton programme configuration)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.affiliate_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  singleton_key text NOT NULL DEFAULT 'default' UNIQUE CHECK (singleton_key = 'default'),
  programme_active boolean NOT NULL DEFAULT true,

  -- Minimum withdrawal thresholds (exact numeric currency units)
  min_withdrawal_bdt numeric(14,2) NOT NULL DEFAULT 1000.00 CHECK (min_withdrawal_bdt > 0),
  min_withdrawal_usd numeric(14,2) NOT NULL DEFAULT 50.00 CHECK (min_withdrawal_usd > 0),

  -- Tier commission rates (decimal fractions: 0.1000 = 10%, 0.2500 = 25%)
  rate_starter numeric(5,4) NOT NULL DEFAULT 0.1000 CHECK (rate_starter > 0 AND rate_starter <= 1),
  rate_rising numeric(5,4) NOT NULL DEFAULT 0.1500 CHECK (rate_rising > 0 AND rate_rising <= 1),
  rate_pro numeric(5,4) NOT NULL DEFAULT 0.2000 CHECK (rate_pro > 0 AND rate_pro <= 1),
  rate_elite numeric(5,4) NOT NULL DEFAULT 0.2500 CHECK (rate_elite > 0 AND rate_elite <= 1),

  -- Rolling qualification window lengths (days relative to now())
  rolling_window_rising_days integer NOT NULL DEFAULT 30 CHECK (rolling_window_rising_days BETWEEN 1 AND 365),
  rolling_window_pro_days integer NOT NULL DEFAULT 60 CHECK (rolling_window_pro_days BETWEEN 1 AND 365),
  rolling_window_elite_days integer NOT NULL DEFAULT 90 CHECK (rolling_window_elite_days BETWEEN 1 AND 365),

  -- Separate BDT & USD rolling approved-referral thresholds
  threshold_rising_bdt_30d integer NOT NULL DEFAULT 3 CHECK (threshold_rising_bdt_30d > 0),
  threshold_pro_bdt_60d integer NOT NULL DEFAULT 6 CHECK (threshold_pro_bdt_60d > 0),
  threshold_elite_bdt_90d integer NOT NULL DEFAULT 10 CHECK (threshold_elite_bdt_90d > 0),

  threshold_rising_usd_30d integer NOT NULL DEFAULT 2 CHECK (threshold_rising_usd_30d > 0),
  threshold_pro_usd_60d integer NOT NULL DEFAULT 5 CHECK (threshold_pro_usd_60d > 0),
  threshold_elite_usd_90d integer NOT NULL DEFAULT 8 CHECK (threshold_elite_usd_90d > 0),

  -- Permanent lifetime approved-referral commission floors
  lifetime_floor_tier1_referrals integer NOT NULL DEFAULT 50 CHECK (lifetime_floor_tier1_referrals > 0),
  lifetime_floor_tier1_rate numeric(5,4) NOT NULL DEFAULT 0.1500 CHECK (lifetime_floor_tier1_rate > 0 AND lifetime_floor_tier1_rate <= 1),
  lifetime_floor_tier2_referrals integer NOT NULL DEFAULT 80 CHECK (lifetime_floor_tier2_referrals > 0),
  lifetime_floor_tier2_rate numeric(5,4) NOT NULL DEFAULT 0.2000 CHECK (lifetime_floor_tier2_rate > 0 AND lifetime_floor_tier2_rate <= 1),

  -- Attribution cookie/localStorage lifetime (seconds, default 30 days)
  referral_attribution_seconds integer NOT NULL DEFAULT 2592000 CHECK (referral_attribution_seconds BETWEEN 86400 AND 7776000),

  updated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT affiliate_settings_rate_order_chk CHECK (
    rate_starter <= rate_rising
    AND rate_rising <= rate_pro
    AND rate_pro <= rate_elite
  ),
  CONSTRAINT affiliate_settings_floor_order_chk CHECK (
    lifetime_floor_tier2_referrals > lifetime_floor_tier1_referrals
    AND lifetime_floor_tier1_rate >= rate_starter
    AND lifetime_floor_tier2_rate >= lifetime_floor_tier1_rate
  ),
  CONSTRAINT affiliate_settings_window_order_chk CHECK (
    rolling_window_rising_days <= rolling_window_pro_days
    AND rolling_window_pro_days <= rolling_window_elite_days
  )
);

CREATE TRIGGER trg_affiliate_settings_updated_at
  BEFORE UPDATE ON public.affiliate_settings
  FOR EACH ROW EXECUTE FUNCTION public.affiliate_set_updated_at();

-- Seed default singleton settings row idempotently
INSERT INTO public.affiliate_settings (singleton_key)
VALUES ('default')
ON CONFLICT (singleton_key) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 2. affiliates
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.affiliates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE RESTRICT,
  referral_code text NOT NULL UNIQUE,
  display_name text NOT NULL CHECK (char_length(btrim(display_name)) BETWEEN 2 AND 120),
  is_active boolean NOT NULL DEFAULT true,

  -- Authoritative server-maintained counters & exact numeric balances
  lifetime_approved_referrals integer NOT NULL DEFAULT 0 CHECK (lifetime_approved_referrals >= 0),
  available_balance_bdt numeric(14,2) NOT NULL DEFAULT 0.00 CHECK (available_balance_bdt >= 0),
  available_balance_usd numeric(14,2) NOT NULL DEFAULT 0.00 CHECK (available_balance_usd >= 0),
  total_paid_bdt numeric(14,2) NOT NULL DEFAULT 0.00 CHECK (total_paid_bdt >= 0),
  total_paid_usd numeric(14,2) NOT NULL DEFAULT 0.00 CHECK (total_paid_usd >= 0),

  -- Optional admin commission override (never allowed to silently lower lifetime floors)
  tier_override text CHECK (tier_override IS NULL OR tier_override IN ('starter', 'rising', 'pro', 'elite')),
  rate_override numeric(5,4) CHECK (rate_override IS NULL OR (rate_override > 0 AND rate_override <= 1)),
  override_reason text,
  override_expires_at timestamptz,
  override_updated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  override_updated_at timestamptz,

  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT affiliates_referral_code_format_chk CHECK (referral_code ~ '^[A-Z0-9][A-Z0-9_-]{3,23}$')
);

CREATE INDEX IF NOT EXISTS idx_affiliates_active_code
  ON public.affiliates (referral_code)
  WHERE is_active = true;

CREATE TRIGGER trg_affiliates_updated_at
  BEFORE UPDATE ON public.affiliates
  FOR EACH ROW EXECUTE FUNCTION public.affiliate_set_updated_at();

-- ----------------------------------------------------------------------------
-- 3. affiliate_clicks (privacy-conscious: no raw IP addresses, no PII)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.affiliate_clicks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  affiliate_id uuid NOT NULL REFERENCES public.affiliates(id) ON DELETE CASCADE,
  referral_code text NOT NULL CHECK (referral_code ~ '^[A-Z0-9][A-Z0-9_-]{3,23}$'),
  landing_path text NOT NULL CHECK (char_length(landing_path) BETWEEN 1 AND 255 AND landing_path LIKE '/%'),
  user_agent_hash text CHECK (user_agent_hash IS NULL OR user_agent_hash ~ '^[a-f0-9]{64}$'),
  dedupe_key text UNIQUE CHECK (dedupe_key IS NULL OR char_length(dedupe_key) BETWEEN 8 AND 160),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_affiliate_clicks_affiliate_created
  ON public.affiliate_clicks (affiliate_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_affiliate_clicks_dedupe_window
  ON public.affiliate_clicks (referral_code, landing_path, user_agent_hash, created_at DESC);

-- ----------------------------------------------------------------------------
-- 4. affiliate_referrals
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.affiliate_referrals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  affiliate_id uuid NOT NULL REFERENCES public.affiliates(id) ON DELETE RESTRICT,
  client_name text NOT NULL CHECK (char_length(btrim(client_name)) BETWEEN 2 AND 160),
  country_code text NOT NULL CHECK (country_code ~ '^[A-Z]{2}$'),
  market text NOT NULL CHECK (market IN ('BDT', 'USD')),

  -- Quoted/submitted amount vs final admin-confirmed project amount
  project_amount numeric(14,2) NOT NULL CHECK (project_amount > 0),
  confirmed_project_amount numeric(14,2) CHECK (confirmed_project_amount IS NULL OR confirmed_project_amount > 0),

  -- Locked authoritative commission fields (populated ONLY on admin approval)
  applied_tier text CHECK (applied_tier IS NULL OR applied_tier IN ('starter', 'rising', 'pro', 'elite')),
  applied_commission_rate numeric(5,4) CHECK (applied_commission_rate IS NULL OR (applied_commission_rate > 0 AND applied_commission_rate <= 1)),
  calculated_commission numeric(14,2) CHECK (calculated_commission IS NULL OR calculated_commission >= 0),
  commission_snapshot jsonb,

  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'pending', 'approved', 'rejected')),
  source text NOT NULL DEFAULT 'manual' CHECK (source IN ('manual', 'referral_link', 'form_submission', 'partner_dashboard')),
  proof_url text CHECK (proof_url IS NULL OR (proof_url ~ '^https?://' AND char_length(proof_url) <= 500)),
  proof_note text CHECK (proof_note IS NULL OR char_length(proof_note) <= 1000),
  notes text CHECK (notes IS NULL OR char_length(notes) <= 2000),

  -- Approval / rejection audit metadata
  approved_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  approved_at timestamptz,
  rejected_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  rejected_at timestamptz,
  rejection_reason text CHECK (rejection_reason IS NULL OR char_length(rejection_reason) <= 1000),
  admin_note text CHECK (admin_note IS NULL OR char_length(admin_note) <= 1000),

  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT affiliate_referrals_market_country_chk
    CHECK (public.affiliate_validate_market_country(market, country_code)),
  CONSTRAINT affiliate_referrals_approval_fields_chk CHECK (
    (status = 'approved'
      AND approved_at IS NOT NULL
      AND applied_commission_rate IS NOT NULL
      AND calculated_commission IS NOT NULL
      AND confirmed_project_amount IS NOT NULL)
    OR (status <> 'approved')
  )
);

CREATE INDEX IF NOT EXISTS idx_affiliate_referrals_affiliate_status_approved
  ON public.affiliate_referrals (affiliate_id, status, approved_at DESC);

CREATE INDEX IF NOT EXISTS idx_affiliate_referrals_rolling_lookup
  ON public.affiliate_referrals (affiliate_id, market, approved_at DESC)
  WHERE status = 'approved';

CREATE TRIGGER trg_affiliate_referrals_updated_at
  BEFORE UPDATE ON public.affiliate_referrals
  FOR EACH ROW EXECUTE FUNCTION public.affiliate_set_updated_at();

-- Defense-in-depth trigger preventing non-admin clients from tampering with
-- financial or approval fields via direct UPDATE statements.
CREATE OR REPLACE FUNCTION public.affiliate_guard_referral_update()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  IF current_setting('app.affiliate_trusted_rpc', true) = 'on' OR public.affiliate_is_admin() THEN
    RETURN NEW;
  END IF;

  IF OLD.status NOT IN ('draft') THEN
    RAISE EXCEPTION 'Only draft referrals may be edited directly by affiliates';
  END IF;

  IF NEW.status NOT IN ('draft', 'pending') THEN
    RAISE EXCEPTION 'Affiliates cannot approve or reject referrals';
  END IF;

  IF NEW.affiliate_id IS DISTINCT FROM OLD.affiliate_id
     OR NEW.applied_tier IS DISTINCT FROM OLD.applied_tier
     OR NEW.applied_commission_rate IS DISTINCT FROM OLD.applied_commission_rate
     OR NEW.calculated_commission IS DISTINCT FROM OLD.calculated_commission
     OR NEW.confirmed_project_amount IS DISTINCT FROM OLD.confirmed_project_amount
     OR NEW.commission_snapshot IS DISTINCT FROM OLD.commission_snapshot
     OR NEW.approved_by IS DISTINCT FROM OLD.approved_by
     OR NEW.approved_at IS DISTINCT FROM OLD.approved_at
     OR NEW.rejected_by IS DISTINCT FROM OLD.rejected_by
     OR NEW.rejected_at IS DISTINCT FROM OLD.rejected_at
     OR NEW.rejection_reason IS DISTINCT FROM OLD.rejection_reason
     OR NEW.admin_note IS DISTINCT FROM OLD.admin_note THEN
    RAISE EXCEPTION 'Protected referral fields cannot be modified directly';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_affiliate_referrals_guard
  BEFORE UPDATE ON public.affiliate_referrals
  FOR EACH ROW EXECUTE FUNCTION public.affiliate_guard_referral_update();

-- ----------------------------------------------------------------------------
-- 5. affiliate_payout_requests
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.affiliate_payout_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  affiliate_id uuid NOT NULL REFERENCES public.affiliates(id) ON DELETE RESTRICT,
  currency text NOT NULL CHECK (currency IN ('BDT', 'USD')),
  amount numeric(14,2) NOT NULL CHECK (amount > 0),
  payout_method text NOT NULL CHECK (char_length(btrim(payout_method)) BETWEEN 2 AND 60),
  payout_destination text NOT NULL CHECK (char_length(btrim(payout_destination)) BETWEEN 3 AND 255),
  status text NOT NULL DEFAULT 'requested' CHECK (status IN ('requested', 'approved', 'paid', 'rejected', 'cancelled')),

  payment_reference text UNIQUE CHECK (payment_reference IS NULL OR char_length(btrim(payment_reference)) BETWEEN 3 AND 160),
  approved_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  approved_at timestamptz,
  paid_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  paid_at timestamptz,
  rejected_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  rejected_at timestamptz,
  rejection_reason text CHECK (rejection_reason IS NULL OR char_length(rejection_reason) <= 1000),
  admin_note text CHECK (admin_note IS NULL OR char_length(admin_note) <= 1000),

  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT affiliate_payout_paid_fields_chk CHECK (
    (status = 'paid' AND paid_at IS NOT NULL AND payment_reference IS NOT NULL)
    OR (status <> 'paid')
  )
);

CREATE INDEX IF NOT EXISTS idx_affiliate_payout_affiliate_status
  ON public.affiliate_payout_requests (affiliate_id, currency, status, created_at DESC);

CREATE TRIGGER trg_affiliate_payout_updated_at
  BEFORE UPDATE ON public.affiliate_payout_requests
  FOR EACH ROW EXECUTE FUNCTION public.affiliate_set_updated_at();

-- ----------------------------------------------------------------------------
-- 6. affiliate_balance_ledger (APPEND-ONLY / IMMUTABLE)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.affiliate_balance_ledger (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  affiliate_id uuid NOT NULL REFERENCES public.affiliates(id) ON DELETE RESTRICT,
  currency text NOT NULL CHECK (currency IN ('BDT', 'USD')),
  entry_type text NOT NULL CHECK (entry_type IN ('credit', 'debit')),
  reason text NOT NULL CHECK (reason IN ('referral_commission', 'payout_completion', 'admin_adjustment')),
  amount numeric(14,2) NOT NULL CHECK (amount > 0),
  balance_after numeric(14,2) NOT NULL CHECK (balance_after >= 0),

  -- Exactly-once protection
  idempotency_key text NOT NULL UNIQUE CHECK (char_length(idempotency_key) BETWEEN 8 AND 180),
  referral_id uuid UNIQUE REFERENCES public.affiliate_referrals(id) ON DELETE RESTRICT,
  payout_request_id uuid UNIQUE REFERENCES public.affiliate_payout_requests(id) ON DELETE RESTRICT,

  description text NOT NULL CHECK (char_length(description) BETWEEN 3 AND 500),
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT affiliate_ledger_ref_xor_chk CHECK (
    (reason = 'referral_commission' AND entry_type = 'credit' AND referral_id IS NOT NULL AND payout_request_id IS NULL)
    OR (reason = 'payout_completion' AND entry_type = 'debit' AND payout_request_id IS NOT NULL AND referral_id IS NULL)
    OR (reason = 'admin_adjustment' AND referral_id IS NULL AND payout_request_id IS NULL)
  )
);

CREATE INDEX IF NOT EXISTS idx_affiliate_ledger_affiliate_created
  ON public.affiliate_balance_ledger (affiliate_id, created_at DESC);

CREATE OR REPLACE FUNCTION public.affiliate_prevent_mutation()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  RAISE EXCEPTION 'Table % is immutable and cannot be modified or deleted', TG_TABLE_NAME;
END;
$$;

CREATE TRIGGER trg_affiliate_balance_ledger_immutable
  BEFORE UPDATE OR DELETE ON public.affiliate_balance_ledger
  FOR EACH ROW EXECUTE FUNCTION public.affiliate_prevent_mutation();

-- ----------------------------------------------------------------------------
-- 7. affiliate_admin_audit_logs (APPEND-ONLY / IMMUTABLE)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.affiliate_admin_audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  action text NOT NULL CHECK (char_length(action) BETWEEN 3 AND 100),
  entity_type text NOT NULL CHECK (entity_type IN ('settings', 'affiliate', 'referral', 'payout', 'ledger')),
  entity_id uuid,
  summary text NOT NULL CHECK (char_length(summary) BETWEEN 3 AND 500),
  before_state jsonb,
  after_state jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_affiliate_audit_created
  ON public.affiliate_admin_audit_logs (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_affiliate_audit_entity
  ON public.affiliate_admin_audit_logs (entity_type, entity_id, created_at DESC);

CREATE TRIGGER trg_affiliate_admin_audit_immutable
  BEFORE UPDATE OR DELETE ON public.affiliate_admin_audit_logs
  FOR EACH ROW EXECUTE FUNCTION public.affiliate_prevent_mutation();
