-- ============================================================================
-- WPCarePoint Affiliate Partner Programme — Strict Row-Level Security Policies
-- Task: WPCP-P2.63-V01 (Stage 2 Local Foundation Only)
-- ============================================================================

-- Enable RLS on every affiliate table
ALTER TABLE public.affiliate_admins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.affiliate_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.affiliates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.affiliate_clicks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.affiliate_referrals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.affiliate_payout_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.affiliate_balance_ledger ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.affiliate_admin_audit_logs ENABLE ROW LEVEL SECURITY;

-- Enforce RLS even on table owner for immutable financial & audit tables
ALTER TABLE public.affiliate_admins FORCE ROW LEVEL SECURITY;
ALTER TABLE public.affiliate_balance_ledger FORCE ROW LEVEL SECURITY;
ALTER TABLE public.affiliate_admin_audit_logs FORCE ROW LEVEL SECURITY;

-- ----------------------------------------------------------------------------
-- affiliate_admins: zero direct client access
-- ----------------------------------------------------------------------------
-- No SELECT/INSERT/UPDATE/DELETE policies for anon or authenticated.

-- ----------------------------------------------------------------------------
-- affiliate_settings: authenticated read-only; mutations strictly via RPC
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS affiliate_settings_select ON public.affiliate_settings;
CREATE POLICY affiliate_settings_select
  ON public.affiliate_settings
  FOR SELECT
  TO authenticated
  USING (programme_active = true OR public.affiliate_is_admin());

-- ----------------------------------------------------------------------------
-- affiliates: read own profile (or admin reads all); NO direct client writes
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS affiliates_select_own ON public.affiliates;
CREATE POLICY affiliates_select_own
  ON public.affiliates
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid() OR public.affiliate_is_admin());

-- ----------------------------------------------------------------------------
-- affiliate_clicks: read own click records (or admin); inserts strictly via RPC
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS affiliate_clicks_select_own ON public.affiliate_clicks;
CREATE POLICY affiliate_clicks_select_own
  ON public.affiliate_clicks
  FOR SELECT
  TO authenticated
  USING (
    public.affiliate_is_admin()
    OR EXISTS (
      SELECT 1
      FROM public.affiliates a
      WHERE a.id = affiliate_clicks.affiliate_id
        AND a.user_id = auth.uid()
    )
  );

-- ----------------------------------------------------------------------------
-- affiliate_referrals: affiliates read own, insert own drafts/pending,
-- edit only own draft non-financial fields. Approval strictly via admin RPC.
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS affiliate_referrals_select_own ON public.affiliate_referrals;
CREATE POLICY affiliate_referrals_select_own
  ON public.affiliate_referrals
  FOR SELECT
  TO authenticated
  USING (
    public.affiliate_is_admin()
    OR EXISTS (
      SELECT 1
      FROM public.affiliates a
      WHERE a.id = affiliate_referrals.affiliate_id
        AND a.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS affiliate_referrals_insert_own_draft ON public.affiliate_referrals;
CREATE POLICY affiliate_referrals_insert_own_draft
  ON public.affiliate_referrals
  FOR INSERT
  TO authenticated
  WITH CHECK (
    status IN ('draft', 'pending')
    AND applied_tier IS NULL
    AND applied_commission_rate IS NULL
    AND calculated_commission IS NULL
    AND confirmed_project_amount IS NULL
    AND approved_by IS NULL
    AND approved_at IS NULL
    AND rejected_by IS NULL
    AND rejected_at IS NULL
    AND EXISTS (
      SELECT 1
      FROM public.affiliates a
      WHERE a.id = affiliate_referrals.affiliate_id
        AND a.user_id = auth.uid()
        AND a.is_active = true
    )
  );

DROP POLICY IF EXISTS affiliate_referrals_update_own_draft ON public.affiliate_referrals;
CREATE POLICY affiliate_referrals_update_own_draft
  ON public.affiliate_referrals
  FOR UPDATE
  TO authenticated
  USING (
    status = 'draft'
    AND EXISTS (
      SELECT 1
      FROM public.affiliates a
      WHERE a.id = affiliate_referrals.affiliate_id
        AND a.user_id = auth.uid()
        AND a.is_active = true
    )
  )
  WITH CHECK (
    status IN ('draft', 'pending')
    AND applied_tier IS NULL
    AND applied_commission_rate IS NULL
    AND calculated_commission IS NULL
    AND confirmed_project_amount IS NULL
    AND approved_by IS NULL
    AND approved_at IS NULL
  );

-- ----------------------------------------------------------------------------
-- affiliate_payout_requests: read own ONLY via RLS.
-- NO direct INSERT/UPDATE/DELETE policies — all creation & state transitions
-- go strictly through transactional SECURITY DEFINER RPCs so minimum
-- withdrawal thresholds and unreserved balance checks cannot be bypassed.
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS affiliate_payout_select_own ON public.affiliate_payout_requests;
CREATE POLICY affiliate_payout_select_own
  ON public.affiliate_payout_requests
  FOR SELECT
  TO authenticated
  USING (
    public.affiliate_is_admin()
    OR EXISTS (
      SELECT 1
      FROM public.affiliates a
      WHERE a.id = affiliate_payout_requests.affiliate_id
        AND a.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS affiliate_payout_insert_own ON public.affiliate_payout_requests;

-- ----------------------------------------------------------------------------
-- affiliate_balance_ledger: read own (or admin); ZERO direct client writes
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS affiliate_ledger_select_own ON public.affiliate_balance_ledger;
CREATE POLICY affiliate_ledger_select_own
  ON public.affiliate_balance_ledger
  FOR SELECT
  TO authenticated
  USING (
    public.affiliate_is_admin()
    OR EXISTS (
      SELECT 1
      FROM public.affiliates a
      WHERE a.id = affiliate_balance_ledger.affiliate_id
        AND a.user_id = auth.uid()
    )
  );

-- ----------------------------------------------------------------------------
-- affiliate_admin_audit_logs: admin read-only; ZERO direct client writes
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS affiliate_audit_select_admin ON public.affiliate_admin_audit_logs;
CREATE POLICY affiliate_audit_select_admin
  ON public.affiliate_admin_audit_logs
  FOR SELECT
  TO authenticated
  USING (public.affiliate_is_admin());

-- Revoke unsafe default write privileges from anon/authenticated
REVOKE ALL ON public.affiliate_admins FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.affiliate_settings FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.affiliates FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.affiliate_clicks FROM anon, authenticated;
REVOKE DELETE ON public.affiliate_referrals FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.affiliate_payout_requests FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.affiliate_balance_ledger FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.affiliate_admin_audit_logs FROM anon, authenticated;
