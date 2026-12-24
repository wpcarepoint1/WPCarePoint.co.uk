/**
 * WPCarePoint Affiliate Attribution & Conversion Helpers
 * Task: WPCP-P2.68-V01 (Pure, Side-Effect-Free Domain Utilities)
 *
 * Rules enforced:
 * - Uses existing 30-day (2592000s) attribution window from referralTracking.ts.
 * - Never exposes customer PII (email, name, phone, user_id, internal admin notes).
 * - Never treats visits, registrations, inquiries, or booking requests as
 *   automatically approved commissions.
 */

import {
  REFERRAL_TTL_SECONDS,
  getActiveReferral,
  isValidReferralCode,
  normaliseReferralCode,
  type TrackingEnvironment,
} from './referralTracking';
import type {
  AffiliateConversionAdminRow,
  AffiliateConversionFlag,
  AffiliateConversionStatus,
  AffiliateConversionWorkflowType,
  StoredReferralAttribution,
} from './types';

export const CONVERSION_WORKFLOW_LABELS: Record<AffiliateConversionWorkflowType, string> = {
  consultation_booking: 'Consultation Booking',
  carebot_lead: 'CareBot Scoping Enquiry',
  account_registration: 'Account Registration',
};

export const CONVERSION_STATUS_LABELS: Record<AffiliateConversionStatus, string> = {
  pending_verification: 'Pending Verification',
  verified: 'Verified',
  commission_eligible: 'Commission Eligible',
  rejected: 'Rejected',
  cancelled: 'Cancelled',
};

export const CONVERSION_FLAG_LABELS: Record<AffiliateConversionFlag, string> = {
  valid: 'Valid',
  duplicate_warning: 'Duplicate Warning',
  self_referral_blocked: 'Self-Referral Blocked',
  expired_rejected: 'Expired',
};

export const ATTRIBUTION_RANGE_OPTIONS: ReadonlyArray<{ label: string; days: number | null }> = [
  { label: '7 days', days: 7 },
  { label: '30 days', days: 30 },
  { label: '90 days', days: 90 },
  { label: 'All time', days: null },
];

/**
 * Builds a deterministic idempotency key preventing duplicate conversion records
 * from refreshes, double submits, or retries.
 */
export function buildConversionIdempotencyKey(
  workflowType: AffiliateConversionWorkflowType,
  submissionReference: string,
): string {
  const cleanRef = String(submissionReference ?? '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 120);
  return `${workflowType}:${cleanRef}`;
}

/**
 * Sanitises a landing path so only internal single-slash paths are persisted.
 */
export function sanitizeAttributionLandingPath(rawPath?: string | null): string {
  const value = String(rawPath ?? '').trim();
  if (!value || !value.startsWith('/') || value.startsWith('//')) {
    return '/';
  }
  if (value.startsWith('/69admin') || value.startsWith('/api')) {
    return '/';
  }
  return value.split('?')[0].split('#')[0].slice(0, 255) || '/';
}

/**
 * Validates that a stored referral attribution is well-formed and strictly
 * within the 30-day window (2592000s by default).
 */
export function isAttributionWithinWindow(
  attribution: StoredReferralAttribution | null | undefined,
  nowMs = Date.now(),
  ttlSeconds = REFERRAL_TTL_SECONDS,
): attribution is StoredReferralAttribution {
  if (!attribution || !isValidReferralCode(attribution.code)) {
    return false;
  }
  const { storedAt, expiresAt } = attribution;
  if (!Number.isFinite(storedAt) || !Number.isFinite(expiresAt) || expiresAt <= storedAt) {
    return false;
  }
  if (expiresAt <= nowMs) {
    return false;
  }
  const maxAllowedAgeMs = Math.max(3600, ttlSeconds) * 1000;
  return nowMs - storedAt <= maxAllowedAgeMs;
}

/**
 * Reads the current active attribution ONLY if valid and unexpired.
 * Convenience payload builder — server always revalidates independently.
 */
export function readSafeAttributionSnapshot(
  env: TrackingEnvironment = {},
): { referralCode: string; attributedAtIso: string; expiresAtIso: string } | null {
  const active = getActiveReferral(env);
  const nowMs = env.nowMs ?? Date.now();
  if (!isAttributionWithinWindow(active, nowMs)) {
    return null;
  }
  return {
    referralCode: normaliseReferralCode(active.code),
    attributedAtIso: new Date(active.storedAt).toISOString(),
    expiresAtIso: new Date(active.expiresAt).toISOString(),
  };
}

/**
 * Formats a submission reference safely for partner-facing redacted views.
 */
export function maskConversionReference(reference: string | null | undefined): string {
  const clean = String(reference ?? '').trim();
  if (clean.length <= 6) return '****';
  return `${clean.slice(0, 4)}••••${clean.slice(-2)}`;
}

/**
 * Filters admin conversion queue rows by status, workflow, and search query.
 */
export function filterAdminConversions(
  rows: ReadonlyArray<AffiliateConversionAdminRow>,
  filters: {
    status: 'all' | AffiliateConversionStatus;
    workflow: 'all' | AffiliateConversionWorkflowType;
    flaggedOnly: boolean;
    search: string;
  },
): AffiliateConversionAdminRow[] {
  const needle = filters.search.trim().toLowerCase();
  return rows.filter((row) => {
    if (filters.status !== 'all' && row.status !== filters.status) return false;
    if (filters.workflow !== 'all' && row.workflow_type !== filters.workflow) return false;
    if (filters.flaggedOnly && row.attribution_flag === 'valid') return false;
    if (needle) {
      const hay = `${row.submission_reference} ${row.referral_code} ${row.affiliate_display_name} ${row.workflow_type}`.toLowerCase();
      if (!hay.includes(needle)) return false;
    }
    return true;
  });
}

/**
 * Validates whether an admin can submit a conversion status transition.
 */
export function validateConversionReviewAction(input: {
  currentStatus: AffiliateConversionStatus;
  nextStatus: AffiliateConversionStatus;
  hasLinkedReferral: boolean;
  attributionFlag: AffiliateConversionFlag;
  reason: string;
}): string | null {
  if (input.hasLinkedReferral) {
    return 'This conversion is already linked to a commission referral and cannot be modified here.';
  }
  if (
    input.nextStatus === 'commission_eligible' &&
    (input.attributionFlag === 'self_referral_blocked' ||
      input.attributionFlag === 'expired_rejected')
  ) {
    return 'Blocked or expired attributions cannot be marked commission eligible.';
  }
  if (
    (input.currentStatus === 'rejected' || input.currentStatus === 'cancelled') &&
    input.nextStatus === 'commission_eligible'
  ) {
    return 'Re-verify this conversion before marking it commission eligible.';
  }
  if (
    (input.nextStatus === 'rejected' || input.nextStatus === 'cancelled') &&
    input.reason.trim().length < 3
  ) {
    return 'Provide a reason (minimum 3 characters) when rejecting or cancelling.';
  }
  return null;
}
