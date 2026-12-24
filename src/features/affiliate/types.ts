/**
 * WPCarePoint Affiliate Partner Programme — Shared Domain Types
 * Task: WPCP-P2.63-V01 (Stage 2 Local Foundation Only)
 *
 * Mirrors the PostgreSQL schema in supabase/migrations/20261224000100_*.sql
 * and RPC return payloads in supabase/migrations/20261224000200_*.sql.
 *
 * Money and rate columns arrive from PostgreSQL NUMERIC as string or number.
 * Helpers accept NumericValue and convert using exact decimal/BigInt math.
 */

export type AffiliateMarket = 'BDT' | 'USD';

export type AffiliateTier = 'starter' | 'rising' | 'pro' | 'elite';

export type AffiliateReferralStatus = 'draft' | 'pending' | 'approved' | 'rejected';

export type AffiliateReferralSource =
  | 'manual'
  | 'referral_link'
  | 'form_submission'
  | 'partner_dashboard';

export type AffiliatePayoutStatus =
  | 'requested'
  | 'approved'
  | 'paid'
  | 'rejected'
  | 'cancelled';

export type AffiliateLedgerEntryType = 'credit' | 'debit';

export type AffiliateLedgerReason =
  | 'referral_commission'
  | 'payout_completion'
  | 'admin_adjustment';

export type AffiliateAuditEntityType =
  | 'settings'
  | 'affiliate'
  | 'referral'
  | 'payout'
  | 'ledger'
  | 'customer'
  | 'application'
  | 'conversion';

export type NumericValue = string | number;

export interface AffiliateSettings {
  id: string;
  singleton_key: 'default';
  programme_active: boolean;
  min_withdrawal_bdt: NumericValue;
  min_withdrawal_usd: NumericValue;
  rate_starter: NumericValue;
  rate_rising: NumericValue;
  rate_pro: NumericValue;
  rate_elite: NumericValue;
  rolling_window_rising_days: number;
  rolling_window_pro_days: number;
  rolling_window_elite_days: number;
  threshold_rising_bdt_30d: number;
  threshold_pro_bdt_60d: number;
  threshold_elite_bdt_90d: number;
  threshold_rising_usd_30d: number;
  threshold_pro_usd_60d: number;
  threshold_elite_usd_90d: number;
  lifetime_floor_tier1_referrals: number;
  lifetime_floor_tier1_rate: NumericValue;
  lifetime_floor_tier2_referrals: number;
  lifetime_floor_tier2_rate: NumericValue;
  referral_attribution_seconds: number;
  updated_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface AffiliateProfile {
  id: string;
  user_id: string;
  referral_code: string;
  display_name: string;
  is_active: boolean;
  lifetime_approved_referrals: number;
  available_balance_bdt: NumericValue;
  available_balance_usd: NumericValue;
  total_paid_bdt: NumericValue;
  total_paid_usd: NumericValue;
  tier_override: AffiliateTier | null;
  rate_override: NumericValue | null;
  override_reason: string | null;
  override_expires_at: string | null;
  override_updated_by: string | null;
  override_updated_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface AffiliateClick {
  id: string;
  affiliate_id: string;
  referral_code: string;
  landing_path: string;
  user_agent_hash: string | null;
  dedupe_key: string | null;
  created_at: string;
}

export interface AffiliateReferral {
  id: string;
  affiliate_id: string;
  client_name: string;
  country_code: string;
  market: AffiliateMarket;
  project_amount: NumericValue;
  confirmed_project_amount: NumericValue | null;
  applied_tier: AffiliateTier | null;
  applied_commission_rate: NumericValue | null;
  calculated_commission: NumericValue | null;
  commission_snapshot: CommissionCalculationResult | null;
  status: AffiliateReferralStatus;
  source: AffiliateReferralSource;
  proof_url: string | null;
  proof_note: string | null;
  notes: string | null;
  approved_by: string | null;
  approved_at: string | null;
  rejected_by: string | null;
  rejected_at: string | null;
  rejection_reason: string | null;
  admin_note: string | null;
  created_at: string;
  updated_at: string;
}

export interface AffiliatePayoutRequest {
  id: string;
  affiliate_id: string;
  currency: AffiliateMarket;
  amount: NumericValue;
  payout_method: string;
  payout_destination: string;
  status: AffiliatePayoutStatus;
  payment_reference: string | null;
  approved_by: string | null;
  approved_at: string | null;
  paid_by: string | null;
  paid_at: string | null;
  rejected_by: string | null;
  rejected_at: string | null;
  rejection_reason: string | null;
  admin_note: string | null;
  created_at: string;
  updated_at: string;
}

export interface AffiliateLedgerEntry {
  id: string;
  affiliate_id: string;
  currency: AffiliateMarket;
  entry_type: AffiliateLedgerEntryType;
  reason: AffiliateLedgerReason;
  amount: NumericValue;
  balance_after: NumericValue;
  idempotency_key: string;
  referral_id: string | null;
  payout_request_id: string | null;
  description: string;
  metadata: Record<string, unknown>;
  created_by: string | null;
  created_at: string;
}

export interface AffiliateAuditLog {
  id: string;
  actor_user_id: string;
  action: string;
  entity_type: AffiliateAuditEntityType;
  entity_id: string | null;
  summary: string;
  before_state: Record<string, unknown> | null;
  after_state: Record<string, unknown> | null;
  created_at: string;
}

export interface LifetimeFloorMilestone {
  referrals_required: number;
  rate: string;
  remaining: number;
}

export interface NextMilestoneInfo {
  target_tier: AffiliateTier;
  target_rate: string;
  window_days: number;
  current_count: number;
  required_count: number;
  remaining: number;
  lifetime_floor_next: LifetimeFloorMilestone | null;
}

export interface CommissionCalculationResult {
  market: AffiliateMarket;
  project_amount: string;
  rolling_tier: AffiliateTier;
  rolling_tier_rate: string;
  lifetime_floor_tier: AffiliateTier | null;
  lifetime_floor_rate: string;
  override_tier: AffiliateTier | null;
  override_rate: string | null;
  effective_tier: AffiliateTier;
  effective_rate: string;
  commission_amount: string;
  rolling_30_count: number;
  rolling_60_count: number;
  rolling_90_count: number;
  lifetime_approved_count: number;
  next_milestone: NextMilestoneInfo | null;
  calculated_at: string;
  is_preview_only?: boolean;
}

export interface RecordClickResult {
  recorded: boolean;
  reason?: string;
  click_id?: string;
  referral_code?: string;
}

export interface ApproveReferralResult {
  referral: AffiliateReferral;
  ledger: AffiliateLedgerEntry;
  balance_after: NumericValue;
  commission: CommissionCalculationResult;
}

export interface CompletePayoutResult {
  payout: AffiliatePayoutRequest;
  ledger: AffiliateLedgerEntry;
  balance_after: NumericValue;
  total_paid: NumericValue;
}

export interface StoredReferralAttribution {
  code: string;
  storedAt: number;
  expiresAt: number;
}

export interface AffiliateReferralTrackingPayload {
  referralCode?: string;
}

export interface AffiliateConfigStatus {
  configured: boolean;
  hasUrl: boolean;
  hasAnonKey: boolean;
  missingVars: string[];
}

export interface SubmitReferralInput {
  clientName: string;
  countryCode: string;
  market: AffiliateMarket;
  projectAmount: NumericValue;
  submitAsPending?: boolean;
  source?: AffiliateReferralSource;
  proofUrl?: string | null;
  proofNote?: string | null;
  notes?: string | null;
}

export interface CreatePayoutRequestInput {
  currency: AffiliateMarket;
  amount: NumericValue;
  payoutMethod: string;
  payoutDestination: string;
}

export interface UpdateAffiliateSettingsPatch {
  programme_active?: boolean;
  min_withdrawal_bdt?: NumericValue;
  min_withdrawal_usd?: NumericValue;
  rate_starter?: NumericValue;
  rate_rising?: NumericValue;
  rate_pro?: NumericValue;
  rate_elite?: NumericValue;
  rolling_window_rising_days?: number;
  rolling_window_pro_days?: number;
  rolling_window_elite_days?: number;
  threshold_rising_bdt_30d?: number;
  threshold_pro_bdt_60d?: number;
  threshold_elite_bdt_90d?: number;
  threshold_rising_usd_30d?: number;
  threshold_pro_usd_60d?: number;
  threshold_elite_usd_90d?: number;
  lifetime_floor_tier1_referrals?: number;
  lifetime_floor_tier1_rate?: NumericValue;
  lifetime_floor_tier2_referrals?: number;
  lifetime_floor_tier2_rate?: NumericValue;
  referral_attribution_seconds?: number;
  change_reason?: string | null;
}

export interface SetTierOverrideInput {
  affiliateId: string;
  tierOverride?: AffiliateTier | null;
  rateOverride?: NumericValue | null;
  expiresAt?: string | null;
  reason?: string | null;
}

export interface AffiliateAdminDirectoryRow extends AffiliateProfile {
  email: string | null;
}

export interface AdminSetActiveStatusInput {
  affiliateId: string;
  isActive: boolean;
  reason: string;
}

export interface AdminCreateManualReferralInput {
  affiliateId: string;
  clientName: string;
  countryCode: string;
  market: AffiliateMarket;
  projectAmount: NumericValue;
  status: 'draft' | 'pending';
  proofUrl?: string | null;
  proofNote?: string | null;
  notes?: string | null;
  reason: string;
}

export interface AdminRejectPayoutInput {
  payoutId: string;
  reason: string;
  targetStatus?: 'rejected' | 'cancelled';
}

export type AffiliateConversionWorkflowType =
  | 'consultation_booking'
  | 'carebot_lead'
  | 'account_registration';

export type AffiliateConversionStatus =
  | 'pending_verification'
  | 'verified'
  | 'rejected'
  | 'cancelled'
  | 'commission_eligible';

export type AffiliateConversionFlag =
  | 'valid'
  | 'duplicate_warning'
  | 'self_referral_blocked'
  | 'expired_rejected';

export interface ValidateReferralCodeResult {
  valid: boolean;
  reason: string;
}

export interface RecordConversionInput {
  referralCode: string;
  workflowType: AffiliateConversionWorkflowType;
  submissionReference: string;
  idempotencyKey?: string;
  attributedAtIso?: string;
  landingPath?: string;
  market?: AffiliateMarket | null;
  countryCode?: string | null;
  estimatedAmount?: NumericValue | null;
}

export interface RecordConversionResult {
  recorded: boolean;
  duplicate?: boolean;
  reason: string;
  conversion_id?: string;
  status?: AffiliateConversionStatus;
  attribution_flag?: AffiliateConversionFlag;
}

export interface AffiliateConversionAdminRow {
  id: string;
  affiliate_id: string;
  affiliate_display_name: string;
  referral_code: string;
  workflow_type: AffiliateConversionWorkflowType;
  submission_reference: string;
  idempotency_key: string;
  has_customer_account: boolean;
  landing_path: string | null;
  attributed_at: string;
  expires_at: string | null;
  market: AffiliateMarket | null;
  country_code: string | null;
  estimated_amount: NumericValue | null;
  status: AffiliateConversionStatus;
  attribution_flag: AffiliateConversionFlag;
  linked_referral_id: string | null;
  verified_by: string | null;
  verified_at: string | null;
  status_reason: string | null;
  admin_internal_note: string | null;
  created_at: string;
  updated_at: string;
}

export interface AffiliateConversionPartnerActivityRow {
  id: string;
  workflow_type: AffiliateConversionWorkflowType;
  masked_reference: string;
  status: AffiliateConversionStatus;
  has_linked_referral: boolean;
  created_at: string;
}

export interface AffiliateConversionSummary {
  window_days: number | null;
  visits: number;
  attributed_leads: number;
  pending_conversions: number;
  verified_conversions: number;
  commission_eligible: number;
  rejected_or_cancelled: number;
  recent_activity: AffiliateConversionPartnerActivityRow[];
}

export interface AdminPromoteConversionInput {
  conversionId: string;
  clientName: string;
  countryCode: string;
  market: AffiliateMarket;
  projectAmount: NumericValue;
  adminNote?: string | null;
}

export interface AdminPromoteConversionResult {
  conversion_id: string;
  referral: AffiliateReferral;
}
