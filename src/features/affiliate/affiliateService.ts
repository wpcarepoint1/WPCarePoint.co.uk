/**
 * WPCarePoint Affiliate Partner Programme — Typed Supabase Service Layer
 * Task: WPCP-P2.63-V01
 *
 * Wraps every PostgreSQL RPC and RLS-scoped SELECT query defined in:
 *   - supabase/migrations/20261224000100_affiliate_foundation.sql
 *   - supabase/migrations/20261224000200_affiliate_commission_and_rpcs.sql
 *   - supabase/migrations/20261224000300_affiliate_rls_policies.sql
 *
 * Never mutates balances, ledger entries, or approval statuses client-side.
 * Validates RPC response shapes at runtime before returning them to callers.
 */

import type { SupabaseClient } from '@supabase/supabase-js';
import { assertPositiveAmount, normaliseAmount, normaliseRate } from './currency';
import { validateMarketCountry } from './marketValidation';
import { isValidReferralCode, normaliseReferralCode } from './referralTracking';
import {
  buildConversionIdempotencyKey,
  sanitizeAttributionLandingPath,
} from './attributionHelpers';
import { getAffiliateSupabaseClient } from './supabaseClient';
import type {
  AdminCreateManualReferralInput,
  AdminPromoteConversionInput,
  AdminPromoteConversionResult,
  AdminRejectPayoutInput,
  AdminSetActiveStatusInput,
  AffiliateAdminDirectoryRow,
  AffiliateAuditLog,
  AffiliateClick,
  AffiliateConversionAdminRow,
  AffiliateConversionStatus,
  AffiliateConversionSummary,
  AffiliateLedgerEntry,
  AffiliateMarket,
  AffiliatePayoutRequest,
  AffiliateProfile,
  AffiliateReferral,
  AffiliateSettings,
  ApproveReferralResult,
  CommissionCalculationResult,
  CompletePayoutResult,
  CreatePayoutRequestInput,
  NumericValue,
  RecordClickResult,
  RecordConversionInput,
  RecordConversionResult,
  SetTierOverrideInput,
  SubmitReferralInput,
  UpdateAffiliateSettingsPatch,
  ValidateReferralCodeResult,
} from './types';

export type AffiliateErrorCode =
  | 'not_configured'
  | 'unauthenticated'
  | 'forbidden'
  | 'validation_error'
  | 'conflict'
  | 'rpc_error'
  | 'invalid_response';

export class AffiliateServiceError extends Error {
  public readonly code: AffiliateErrorCode;
  public readonly causeDetail?: string;

  constructor(code: AffiliateErrorCode, message: string, causeDetail?: string) {
    super(message);
    this.name = 'AffiliateServiceError';
    this.code = code;
    this.causeDetail = causeDetail;
  }
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isUuidLike(value: unknown): value is string {
  return typeof value === 'string' && value.length >= 8;
}

function isNumericLike(value: unknown): value is NumericValue {
  if (typeof value === 'number') {
    return Number.isFinite(value);
  }
  if (typeof value === 'string') {
    return /^[+-]?\d+(?:\.\d+)?$/.test(value.trim());
  }
  return false;
}

function mapSupabaseError(error: { message?: string; code?: string }): AffiliateServiceError {
  const msg = String(error.message ?? 'Affiliate operation failed.');
  const lower = msg.toLowerCase();

  if (lower.includes('authentication required') || error.code === '42501') {
    return new AffiliateServiceError(
      lower.includes('admin') ? 'forbidden' : 'unauthenticated',
      msg,
      error.code,
    );
  }
  if (lower.includes('authorised admin') || lower.includes('forbidden')) {
    return new AffiliateServiceError('forbidden', msg, error.code);
  }
  if (
    lower.includes('already approved') ||
    lower.includes('already paid') ||
    lower.includes('duplicate') ||
    error.code === '23505'
  ) {
    return new AffiliateServiceError('conflict', msg, error.code);
  }
  if (
    lower.includes('invalid') ||
    lower.includes('must be') ||
    lower.includes('minimum withdrawal') ||
    lower.includes('mismatch') ||
    lower.includes('insufficient') ||
    lower.includes('cannot be lower')
  ) {
    return new AffiliateServiceError('validation_error', msg, error.code);
  }
  return new AffiliateServiceError('rpc_error', msg, error.code);
}

export function assertAffiliateProfileShape(raw: unknown): AffiliateProfile {
  if (
    !isPlainObject(raw) ||
    !isUuidLike(raw.id) ||
    !isUuidLike(raw.user_id) ||
    typeof raw.referral_code !== 'string' ||
    typeof raw.display_name !== 'string' ||
    !isNumericLike(raw.available_balance_bdt) ||
    !isNumericLike(raw.available_balance_usd)
  ) {
    throw new AffiliateServiceError(
      'invalid_response',
      'Received an unexpected affiliate profile response.',
    );
  }
  return raw as unknown as AffiliateProfile;
}

export function assertCommissionResultShape(raw: unknown): CommissionCalculationResult {
  if (
    !isPlainObject(raw) ||
    (raw.market !== 'BDT' && raw.market !== 'USD') ||
    typeof raw.effective_tier !== 'string' ||
    !isNumericLike(raw.effective_rate) ||
    !isNumericLike(raw.commission_amount) ||
    !isNumericLike(raw.project_amount)
  ) {
    throw new AffiliateServiceError(
      'invalid_response',
      'Received an unexpected commission calculation response.',
    );
  }
  return raw as unknown as CommissionCalculationResult;
}

export function assertRecordClickShape(raw: unknown): RecordClickResult {
  if (!isPlainObject(raw) || typeof raw.recorded !== 'boolean') {
    throw new AffiliateServiceError(
      'invalid_response',
      'Received an unexpected click tracking response.',
    );
  }
  return raw as unknown as RecordClickResult;
}

export function assertReferralShape(raw: unknown): AffiliateReferral {
  if (
    !isPlainObject(raw) ||
    !isUuidLike(raw.id) ||
    !isUuidLike(raw.affiliate_id) ||
    (raw.market !== 'BDT' && raw.market !== 'USD') ||
    typeof raw.status !== 'string' ||
    !isNumericLike(raw.project_amount)
  ) {
    throw new AffiliateServiceError(
      'invalid_response',
      'Received an unexpected referral response.',
    );
  }
  return raw as unknown as AffiliateReferral;
}

export function assertPayoutShape(raw: unknown): AffiliatePayoutRequest {
  if (
    !isPlainObject(raw) ||
    !isUuidLike(raw.id) ||
    !isUuidLike(raw.affiliate_id) ||
    (raw.currency !== 'BDT' && raw.currency !== 'USD') ||
    typeof raw.status !== 'string' ||
    !isNumericLike(raw.amount)
  ) {
    throw new AffiliateServiceError(
      'invalid_response',
      'Received an unexpected payout request response.',
    );
  }
  return raw as unknown as AffiliatePayoutRequest;
}

export function assertApproveReferralResultShape(raw: unknown): ApproveReferralResult {
  if (
    !isPlainObject(raw) ||
    !isPlainObject(raw.referral) ||
    !isPlainObject(raw.ledger) ||
    !isNumericLike(raw.balance_after)
  ) {
    throw new AffiliateServiceError(
      'invalid_response',
      'Received an unexpected referral approval response.',
    );
  }
  assertReferralShape(raw.referral);
  assertCommissionResultShape(raw.commission);
  return raw as unknown as ApproveReferralResult;
}

export function assertCompletePayoutResultShape(raw: unknown): CompletePayoutResult {
  if (
    !isPlainObject(raw) ||
    !isPlainObject(raw.payout) ||
    !isPlainObject(raw.ledger) ||
    !isNumericLike(raw.balance_after) ||
    !isNumericLike(raw.total_paid)
  ) {
    throw new AffiliateServiceError(
      'invalid_response',
      'Received an unexpected payout completion response.',
    );
  }
  assertPayoutShape(raw.payout);
  return raw as unknown as CompletePayoutResult;
}

function resolveClient(client?: SupabaseClient | null): SupabaseClient {
  const resolved = client ?? getAffiliateSupabaseClient();
  if (!resolved) {
    throw new AffiliateServiceError(
      'not_configured',
      'Affiliate Supabase environment variables (VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY) are not configured.',
    );
  }
  return resolved;
}

function assertCleanUuid(value: string, label: string): string {
  const clean = String(value ?? '').trim();
  if (!clean) {
    throw new AffiliateServiceError('validation_error', `${label} is required.`);
  }
  return clean;
}

export function createAffiliateService(injectedClient?: SupabaseClient | null) {
  const getClient = () => resolveClient(injectedClient);

  return {
    // ------------------------------------------------------------------
    // Public / Anonymous click tracking (server-side code lookup only)
    // ------------------------------------------------------------------
    async recordClick(input: {
      referralCode: string;
      landingPath: string;
      userAgentHash?: string | null;
      dedupeKey?: string | null;
    }): Promise<RecordClickResult> {
      const code = normaliseReferralCode(input.referralCode);
      if (!isValidReferralCode(code)) {
        return { recorded: false, reason: 'invalid_code' };
      }

      const safePath = input.landingPath?.startsWith('/')
        ? input.landingPath.slice(0, 255)
        : '/';

      const { data, error } = await getClient().rpc('affiliate_record_click', {
        p_referral_code: code,
        p_landing_path: safePath,
        p_user_agent_hash: input.userAgentHash ?? null,
        p_dedupe_key: input.dedupeKey ?? null,
      });

      if (error) {
        throw mapSupabaseError(error);
      }
      return assertRecordClickShape(data);
    },

    // ------------------------------------------------------------------
    // Authenticated Affiliate Profile & Settings
    // ------------------------------------------------------------------
    async getSettings(): Promise<AffiliateSettings> {
      const { data, error } = await getClient()
        .from('affiliate_settings')
        .select('*')
        .eq('singleton_key', 'default')
        .single();

      if (error) {
        throw mapSupabaseError(error);
      }
      return data as AffiliateSettings;
    },

    async getMyProfile(): Promise<AffiliateProfile | null> {
      const { data, error } = await getClient()
        .from('affiliates')
        .select('*')
        .maybeSingle();

      if (error) {
        throw mapSupabaseError(error);
      }
      return data ? assertAffiliateProfileShape(data) : null;
    },

    async createProfile(input: {
      displayName: string;
      preferredCode?: string | null;
    }): Promise<AffiliateProfile> {
      const displayName = String(input.displayName ?? '').trim();
      if (displayName.length < 2) {
        throw new AffiliateServiceError(
          'validation_error',
          'Display name must be at least 2 characters.',
        );
      }

      const preferred = input.preferredCode ? normaliseReferralCode(input.preferredCode) : null;
      if (preferred && !isValidReferralCode(preferred)) {
        throw new AffiliateServiceError(
          'validation_error',
          'Referral code must be 4-24 characters using A-Z, 0-9, _, or -.',
        );
      }

      const { data, error } = await getClient().rpc('affiliate_create_profile', {
        p_display_name: displayName,
        p_preferred_code: preferred,
      });

      if (error) {
        throw mapSupabaseError(error);
      }
      return assertAffiliateProfileShape(data);
    },

    async generateReferralCode(preferredCode?: string | null): Promise<string> {
      const preferred = preferredCode ? normaliseReferralCode(preferredCode) : null;
      const { data, error } = await getClient().rpc('affiliate_generate_referral_code', {
        p_preferred_code: preferred,
      });

      if (error) {
        throw mapSupabaseError(error);
      }
      if (typeof data !== 'string' || !isValidReferralCode(data)) {
        throw new AffiliateServiceError(
          'invalid_response',
          'Received an invalid generated referral code.',
        );
      }
      return data;
    },

    // ------------------------------------------------------------------
    // Commission Preview (Authoritative Server Calculation)
    // ------------------------------------------------------------------
    async previewCommission(input: {
      projectAmount: NumericValue;
      market: AffiliateMarket;
      targetAffiliateId?: string | null;
    }): Promise<CommissionCalculationResult> {
      const amount = assertPositiveAmount(input.projectAmount, 'Project amount');
      const { data, error } = await getClient().rpc('affiliate_preview_commission', {
        p_project_amount: amount,
        p_market: input.market,
        p_target_affiliate_id: input.targetAffiliateId ?? null,
      });

      if (error) {
        throw mapSupabaseError(error);
      }
      return assertCommissionResultShape(data);
    },

    // ------------------------------------------------------------------
    // Referrals
    // ------------------------------------------------------------------
    async getMyReferrals(): Promise<AffiliateReferral[]> {
      const { data, error } = await getClient()
        .from('affiliate_referrals')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        throw mapSupabaseError(error);
      }
      return (data ?? []).map(assertReferralShape);
    },

    async submitReferral(input: SubmitReferralInput): Promise<AffiliateReferral> {
      const clientName = String(input.clientName ?? '').trim();
      if (clientName.length < 2) {
        throw new AffiliateServiceError(
          'validation_error',
          'Client name must be at least 2 characters.',
        );
      }

      const check = validateMarketCountry(input.market, input.countryCode);
      if (!check.valid || !check.market) {
        throw new AffiliateServiceError(
          'validation_error',
          check.error ?? 'Invalid market/country combination.',
        );
      }

      const amount = assertPositiveAmount(input.projectAmount, 'Project amount');

      const { data, error } = await getClient().rpc('affiliate_submit_referral', {
        p_client_name: clientName,
        p_country_code: check.countryCode,
        p_market: check.market,
        p_project_amount: amount,
        p_submit_as_pending: Boolean(input.submitAsPending),
        p_source: input.source ?? 'partner_dashboard',
        p_proof_url: input.proofUrl ?? null,
        p_proof_note: input.proofNote ?? null,
        p_notes: input.notes ?? null,
      });

      if (error) {
        throw mapSupabaseError(error);
      }
      return assertReferralShape(data);
    },

    // ------------------------------------------------------------------
    // Clicks, Payout Requests, Ledger (RLS-scoped reads)
    // ------------------------------------------------------------------
    async getMyClicks(): Promise<AffiliateClick[]> {
      const { data, error } = await getClient()
        .from('affiliate_clicks')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        throw mapSupabaseError(error);
      }
      return (data ?? []) as AffiliateClick[];
    },

    async getMyPayoutRequests(): Promise<AffiliatePayoutRequest[]> {
      const { data, error } = await getClient()
        .from('affiliate_payout_requests')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        throw mapSupabaseError(error);
      }
      return (data ?? []).map(assertPayoutShape);
    },

    async getMyLedger(): Promise<AffiliateLedgerEntry[]> {
      const { data, error } = await getClient()
        .from('affiliate_balance_ledger')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        throw mapSupabaseError(error);
      }
      return (data ?? []) as AffiliateLedgerEntry[];
    },

    async createPayoutRequest(input: CreatePayoutRequestInput): Promise<AffiliatePayoutRequest> {
      const amount = assertPositiveAmount(input.amount, 'Payout amount');
      const method = String(input.payoutMethod ?? '').trim();
      const destination = String(input.payoutDestination ?? '').trim();

      if (method.length < 2) {
        throw new AffiliateServiceError('validation_error', 'Payout method is required.');
      }
      if (destination.length < 3) {
        throw new AffiliateServiceError('validation_error', 'Payout destination is required.');
      }

      const { data, error } = await getClient().rpc('affiliate_create_payout_request', {
        p_currency: input.currency,
        p_amount: amount,
        p_payout_method: method,
        p_payout_destination: destination,
      });

      if (error) {
        throw mapSupabaseError(error);
      }
      return assertPayoutShape(data);
    },

    // ------------------------------------------------------------------
    // Authorised Admin RPCs (enforced server-side via affiliate_is_admin)
    // ------------------------------------------------------------------
    async adminApproveReferral(input: {
      referralId: string;
      confirmedProjectAmount: NumericValue;
      adminNote?: string | null;
    }): Promise<ApproveReferralResult> {
      const referralId = assertCleanUuid(input.referralId, 'Referral ID');
      const amount = assertPositiveAmount(
        input.confirmedProjectAmount,
        'Confirmed project amount',
      );

      const { data, error } = await getClient().rpc('affiliate_admin_approve_referral', {
        p_referral_id: referralId,
        p_confirmed_project_amount: amount,
        p_admin_note: input.adminNote ?? null,
      });

      if (error) {
        throw mapSupabaseError(error);
      }
      return assertApproveReferralResultShape(data);
    },

    async adminRejectReferral(input: {
      referralId: string;
      reason: string;
    }): Promise<AffiliateReferral> {
      const referralId = assertCleanUuid(input.referralId, 'Referral ID');
      const reason = String(input.reason ?? '').trim();
      if (reason.length < 3) {
        throw new AffiliateServiceError(
          'validation_error',
          'Rejection reason must be at least 3 characters.',
        );
      }

      const { data, error } = await getClient().rpc('affiliate_admin_reject_referral', {
        p_referral_id: referralId,
        p_reason: reason,
      });

      if (error) {
        throw mapSupabaseError(error);
      }
      return assertReferralShape(data);
    },

    async adminApprovePayout(input: {
      payoutId: string;
      adminNote?: string | null;
    }): Promise<AffiliatePayoutRequest> {
      const payoutId = assertCleanUuid(input.payoutId, 'Payout ID');
      const { data, error } = await getClient().rpc('affiliate_admin_approve_payout', {
        p_payout_id: payoutId,
        p_admin_note: input.adminNote ?? null,
      });

      if (error) {
        throw mapSupabaseError(error);
      }
      return assertPayoutShape(data);
    },

    async adminCompletePayout(input: {
      payoutId: string;
      paymentReference: string;
      adminNote?: string | null;
    }): Promise<CompletePayoutResult> {
      const payoutId = assertCleanUuid(input.payoutId, 'Payout ID');
      const reference = String(input.paymentReference ?? '').trim();
      if (reference.length < 3) {
        throw new AffiliateServiceError(
          'validation_error',
          'Valid payment reference is required to complete payout.',
        );
      }

      const { data, error } = await getClient().rpc('affiliate_admin_complete_payout', {
        p_payout_id: payoutId,
        p_payment_reference: reference,
        p_admin_note: input.adminNote ?? null,
      });

      if (error) {
        throw mapSupabaseError(error);
      }
      return assertCompletePayoutResultShape(data);
    },

    async adminUpdateSettings(patch: UpdateAffiliateSettingsPatch): Promise<AffiliateSettings> {
      const normalisedPatch: Record<string, unknown> = { ...patch };

      if (patch.min_withdrawal_bdt !== undefined) {
        normalisedPatch.min_withdrawal_bdt = normaliseAmount(patch.min_withdrawal_bdt);
      }
      if (patch.min_withdrawal_usd !== undefined) {
        normalisedPatch.min_withdrawal_usd = normaliseAmount(patch.min_withdrawal_usd);
      }
      if (patch.rate_starter !== undefined) {
        normalisedPatch.rate_starter = normaliseRate(patch.rate_starter);
      }
      if (patch.rate_rising !== undefined) {
        normalisedPatch.rate_rising = normaliseRate(patch.rate_rising);
      }
      if (patch.rate_pro !== undefined) {
        normalisedPatch.rate_pro = normaliseRate(patch.rate_pro);
      }
      if (patch.rate_elite !== undefined) {
        normalisedPatch.rate_elite = normaliseRate(patch.rate_elite);
      }
      if (patch.lifetime_floor_tier1_rate !== undefined) {
        normalisedPatch.lifetime_floor_tier1_rate = normaliseRate(patch.lifetime_floor_tier1_rate);
      }
      if (patch.lifetime_floor_tier2_rate !== undefined) {
        normalisedPatch.lifetime_floor_tier2_rate = normaliseRate(patch.lifetime_floor_tier2_rate);
      }

      const { data, error } = await getClient().rpc('affiliate_admin_update_settings', {
        p_patch: normalisedPatch,
      });

      if (error) {
        throw mapSupabaseError(error);
      }
      return data as AffiliateSettings;
    },

    async adminSetTierOverride(input: SetTierOverrideInput): Promise<AffiliateProfile> {
      const affiliateId = assertCleanUuid(input.affiliateId, 'Affiliate ID');
      const rateOverride = input.rateOverride !== undefined && input.rateOverride !== null
        ? normaliseRate(input.rateOverride)
        : null;

      const { data, error } = await getClient().rpc('affiliate_admin_set_tier_override', {
        p_affiliate_id: affiliateId,
        p_tier_override: input.tierOverride ?? null,
        p_rate_override: rateOverride,
        p_expires_at: input.expiresAt ?? null,
        p_reason: input.reason ?? null,
      });

      if (error) {
        throw mapSupabaseError(error);
      }
      return assertAffiliateProfileShape(data);
    },

    async adminGetAuditLogs(limit = 200): Promise<AffiliateAuditLog[]> {
      const safeLimit = Math.max(1, Math.min(500, Math.floor(limit)));
      const { data, error } = await getClient()
        .from('affiliate_admin_audit_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(safeLimit);

      if (error) {
        throw mapSupabaseError(error);
      }
      return (data ?? []) as AffiliateAuditLog[];
    },

    async checkIsAdmin(): Promise<boolean> {
      const { data, error } = await getClient().rpc('affiliate_is_admin');
      if (error) {
        throw mapSupabaseError(error);
      }
      return data === true;
    },

    async adminListAffiliates(): Promise<AffiliateAdminDirectoryRow[]> {
      const { data, error } = await getClient().rpc('affiliate_admin_list_affiliates');
      if (error) {
        throw mapSupabaseError(error);
      }
      if (!Array.isArray(data)) {
        throw new AffiliateServiceError(
          'invalid_response',
          'Received an unexpected affiliate directory response.',
        );
      }
      return data.map((row) => {
        const profile = assertAffiliateProfileShape(row);
        const emailRaw = (row as Record<string, unknown>).email;
        return {
          ...profile,
          email: typeof emailRaw === 'string' ? emailRaw : null,
        };
      });
    },

    async adminGetAllReferrals(limit = 500): Promise<AffiliateReferral[]> {
      const safeLimit = Math.max(1, Math.min(1000, Math.floor(limit)));
      const { data, error } = await getClient()
        .from('affiliate_referrals')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(safeLimit);

      if (error) {
        throw mapSupabaseError(error);
      }
      return (data ?? []).map(assertReferralShape);
    },

    async adminGetAllPayoutRequests(limit = 500): Promise<AffiliatePayoutRequest[]> {
      const safeLimit = Math.max(1, Math.min(1000, Math.floor(limit)));
      const { data, error } = await getClient()
        .from('affiliate_payout_requests')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(safeLimit);

      if (error) {
        throw mapSupabaseError(error);
      }
      return (data ?? []).map(assertPayoutShape);
    },

    async adminGetAllLedgerEntries(limit = 500): Promise<AffiliateLedgerEntry[]> {
      const safeLimit = Math.max(1, Math.min(1000, Math.floor(limit)));
      const { data, error } = await getClient()
        .from('affiliate_balance_ledger')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(safeLimit);

      if (error) {
        throw mapSupabaseError(error);
      }
      return (data ?? []) as AffiliateLedgerEntry[];
    },

    async adminGetAllClicks(limit = 500): Promise<AffiliateClick[]> {
      const safeLimit = Math.max(1, Math.min(1000, Math.floor(limit)));
      const { data, error } = await getClient()
        .from('affiliate_clicks')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(safeLimit);

      if (error) {
        throw mapSupabaseError(error);
      }
      return (data ?? []) as AffiliateClick[];
    },

    async adminSetAffiliateActiveStatus(
      input: AdminSetActiveStatusInput,
    ): Promise<AffiliateProfile> {
      const affiliateId = assertCleanUuid(input.affiliateId, 'Affiliate ID');
      const reason = String(input.reason ?? '').trim();
      if (reason.length < 3) {
        throw new AffiliateServiceError(
          'validation_error',
          'A reason (minimum 3 characters) is required to update account status.',
        );
      }

      const { data, error } = await getClient().rpc('affiliate_admin_set_active_status', {
        p_affiliate_id: affiliateId,
        p_is_active: Boolean(input.isActive),
        p_reason: reason,
      });

      if (error) {
        throw mapSupabaseError(error);
      }
      return assertAffiliateProfileShape(data);
    },

    async adminCreateManualReferral(
      input: AdminCreateManualReferralInput,
    ): Promise<AffiliateReferral> {
      const affiliateId = assertCleanUuid(input.affiliateId, 'Affiliate ID');
      const clientName = String(input.clientName ?? '').trim();
      if (clientName.length < 2) {
        throw new AffiliateServiceError(
          'validation_error',
          'Client name must be at least 2 characters.',
        );
      }
      const check = validateMarketCountry(input.market, input.countryCode);
      if (!check.valid || !check.market) {
        throw new AffiliateServiceError(
          'validation_error',
          check.error ?? 'Invalid market/country combination.',
        );
      }
      const amount = assertPositiveAmount(input.projectAmount, 'Project amount');
      const reason = String(input.reason ?? '').trim();
      if (reason.length < 3) {
        throw new AffiliateServiceError(
          'validation_error',
          'Manual referral entry reason must be at least 3 characters.',
        );
      }
      const status = input.status === 'draft' ? 'draft' : 'pending';

      const { data, error } = await getClient().rpc(
        'affiliate_admin_create_manual_referral',
        {
          p_affiliate_id: affiliateId,
          p_client_name: clientName,
          p_country_code: check.countryCode,
          p_market: check.market,
          p_project_amount: amount,
          p_status: status,
          p_proof_url: input.proofUrl ?? null,
          p_proof_note: input.proofNote ?? null,
          p_notes: input.notes ?? null,
          p_reason: reason,
        },
      );

      if (error) {
        throw mapSupabaseError(error);
      }
      return assertReferralShape(data);
    },

    async adminRejectPayout(
      input: AdminRejectPayoutInput,
    ): Promise<AffiliatePayoutRequest> {
      const payoutId = assertCleanUuid(input.payoutId, 'Payout ID');
      const reason = String(input.reason ?? '').trim();
      if (reason.length < 3) {
        throw new AffiliateServiceError(
          'validation_error',
          'A reason (minimum 3 characters) is required.',
        );
      }
      const targetStatus = input.targetStatus === 'cancelled' ? 'cancelled' : 'rejected';

      const { data, error } = await getClient().rpc('affiliate_admin_reject_payout', {
        p_payout_id: payoutId,
        p_reason: reason,
        p_target_status: targetStatus,
      });

      if (error) {
        throw mapSupabaseError(error);
      }
      return assertPayoutShape(data);
    },

    // ------------------------------------------------------------------
    // P2.68 Referral Attribution, Conversion Tracking & Admin Review
    // ------------------------------------------------------------------
    async validateReferralCode(rawCode: string): Promise<ValidateReferralCodeResult> {
      const code = normaliseReferralCode(rawCode);
      if (!isValidReferralCode(code)) {
        return { valid: false, reason: 'invalid_format' };
      }

      const { data, error } = await getClient().rpc('affiliate_validate_referral_code', {
        p_referral_code: code,
      });

      if (error) {
        throw mapSupabaseError(error);
      }
      if (!isPlainObject(data) || typeof data.valid !== 'boolean') {
        throw new AffiliateServiceError(
          'invalid_response',
          'Received an unexpected referral validation response.',
        );
      }
      return {
        valid: data.valid,
        reason: typeof data.reason === 'string' ? data.reason : 'unknown',
      };
    },

    async recordConversion(input: RecordConversionInput): Promise<RecordConversionResult> {
      const code = normaliseReferralCode(input.referralCode);
      if (!isValidReferralCode(code)) {
        return { recorded: false, reason: 'invalid_code' };
      }

      const submissionReference = String(input.submissionReference ?? '').trim();
      if (submissionReference.length < 4 || submissionReference.length > 120) {
        return { recorded: false, reason: 'invalid_submission_reference' };
      }

      const idempotencyKey =
        input.idempotencyKey?.trim() ||
        buildConversionIdempotencyKey(input.workflowType, submissionReference);

      const safePath = sanitizeAttributionLandingPath(input.landingPath);
      const amount =
        input.estimatedAmount !== undefined && input.estimatedAmount !== null
          ? assertPositiveAmount(input.estimatedAmount, 'Estimated amount')
          : null;

      const { data, error } = await getClient().rpc('affiliate_record_conversion', {
        p_referral_code: code,
        p_workflow_type: input.workflowType,
        p_submission_reference: submissionReference,
        p_idempotency_key: idempotencyKey,
        p_attributed_at: input.attributedAtIso ?? new Date().toISOString(),
        p_landing_path: safePath,
        p_market: input.market ?? null,
        p_country_code: input.countryCode ? input.countryCode.trim().toUpperCase() : null,
        p_estimated_amount: amount,
      });

      if (error) {
        throw mapSupabaseError(error);
      }
      if (!isPlainObject(data) || typeof data.recorded !== 'boolean') {
        throw new AffiliateServiceError(
          'invalid_response',
          'Received an unexpected conversion tracking response.',
        );
      }
      return data as unknown as RecordConversionResult;
    },

    async getMyConversionSummary(days: number | null = 30): Promise<AffiliateConversionSummary> {
      const { data, error } = await getClient().rpc('affiliate_get_my_conversion_summary', {
        p_days: days === null ? 0 : Math.max(1, Math.min(3650, Math.floor(days))),
      });
      if (error) {
        throw mapSupabaseError(error);
      }
      if (!isPlainObject(data) || !Array.isArray(data.recent_activity)) {
        throw new AffiliateServiceError(
          'invalid_response',
          'Received an unexpected attribution summary response.',
        );
      }
      return data as unknown as AffiliateConversionSummary;
    },

    async adminListConversions(): Promise<AffiliateConversionAdminRow[]> {
      const { data, error } = await getClient().rpc('affiliate_admin_list_conversions');
      if (error) {
        throw mapSupabaseError(error);
      }
      if (!Array.isArray(data)) {
        throw new AffiliateServiceError(
          'invalid_response',
          'Received an unexpected conversion queue response.',
        );
      }
      return data as AffiliateConversionAdminRow[];
    },

    async adminReviewConversion(input: {
      conversionId: string;
      nextStatus: AffiliateConversionStatus;
      reason?: string | null;
      adminInternalNote?: string | null;
    }): Promise<{
      id: string;
      status: AffiliateConversionStatus;
      verified_at: string | null;
      status_reason: string | null;
      linked_referral_id: string | null;
    }> {
      const conversionId = assertCleanUuid(input.conversionId, 'Conversion ID');
      const reason = input.reason?.trim() || null;
      if (
        (input.nextStatus === 'rejected' || input.nextStatus === 'cancelled') &&
        (!reason || reason.length < 3)
      ) {
        throw new AffiliateServiceError(
          'validation_error',
          'A reason (minimum 3 characters) is required when rejecting or cancelling a conversion.',
        );
      }

      const { data, error } = await getClient().rpc('affiliate_admin_review_conversion', {
        p_conversion_id: conversionId,
        p_next_status: input.nextStatus,
        p_reason: reason,
        p_admin_internal_note: input.adminInternalNote?.trim() || null,
      });
      if (error) {
        throw mapSupabaseError(error);
      }
      if (!isPlainObject(data) || typeof data.id !== 'string' || typeof data.status !== 'string') {
        throw new AffiliateServiceError(
          'invalid_response',
          'Received an unexpected conversion review response.',
        );
      }
      return data as {
        id: string;
        status: AffiliateConversionStatus;
        verified_at: string | null;
        status_reason: string | null;
        linked_referral_id: string | null;
      };
    },

    async adminPromoteConversionToReferral(
      input: AdminPromoteConversionInput,
    ): Promise<AdminPromoteConversionResult> {
      const conversionId = assertCleanUuid(input.conversionId, 'Conversion ID');
      const clientName = String(input.clientName ?? '').trim();
      if (clientName.length < 2) {
        throw new AffiliateServiceError(
          'validation_error',
          'Client name must be at least 2 characters.',
        );
      }
      const check = validateMarketCountry(input.market, input.countryCode);
      if (!check.valid || !check.market) {
        throw new AffiliateServiceError(
          'validation_error',
          check.error ?? 'Invalid market/country combination.',
        );
      }
      const amount = assertPositiveAmount(input.projectAmount, 'Project amount');

      const { data, error } = await getClient().rpc(
        'affiliate_admin_promote_conversion_to_referral',
        {
          p_conversion_id: conversionId,
          p_client_name: clientName,
          p_country_code: check.countryCode,
          p_market: check.market,
          p_project_amount: amount,
          p_admin_note: input.adminNote?.trim() || null,
        },
      );
      if (error) {
        throw mapSupabaseError(error);
      }
      if (!isPlainObject(data) || typeof data.conversion_id !== 'string' || !isPlainObject(data.referral)) {
        throw new AffiliateServiceError(
          'invalid_response',
          'Received an unexpected conversion promotion response.',
        );
      }
      return {
        conversion_id: data.conversion_id,
        referral: assertReferralShape(data.referral),
      };
    },
  };
}

export const affiliateService = createAffiliateService();
