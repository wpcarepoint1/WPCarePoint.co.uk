/**
 * WPCarePoint Affiliate Attribution Runtime Tracker
 * Task: WPCP-P2.68-V01
 *
 * Non-blocking client integration bridging URL referral capture (?ref=CODE)
 * and supported customer acquisition workflows to Supabase RPCs.
 *
 * Guarantees:
 * - Never blocks or breaks booking, CareBot enquiry, or signup UX.
 * - Never stores customer PII in cookies or localStorage.
 * - Never calls tracking RPCs when Supabase is unconfigured or on /69admin/.
 * - Always relies on server-side RPC validation and idempotency.
 */

import {
  buildConversionIdempotencyKey,
  readSafeAttributionSnapshot,
  sanitizeAttributionLandingPath,
} from './attributionHelpers';
import { affiliateService } from './affiliateService';
import {
  captureReferralFromLocation,
  hashUserAgent,
  readReferralCodeFromSearch,
} from './referralTracking';
import { getAffiliateSupabaseConfigStatus } from './supabaseClient';
import type { AffiliateConversionWorkflowType, AffiliateMarket } from './types';

let lastRecordedVisitKey: string | null = null;

/**
 * Reads `?ref=CODE` on page entry/navigation, preserves valid active attribution
 * for 30 days, and records a deduplicated visit in Supabase when configured.
 */
export function captureAndTrackReferralVisit(rawSearch?: string, rawPathname?: string): void {
  if (typeof window === 'undefined') return;
  const pathname = rawPathname ?? window.location.pathname;
  if (pathname.startsWith('/69admin')) return;

  const search = rawSearch ?? window.location.search;
  const explicitCode = readReferralCodeFromSearch(search);
  const active = captureReferralFromLocation(search);

  if (!explicitCode || !active) return;

  const safePath = sanitizeAttributionLandingPath(pathname);
  const hourBucket = Math.floor(Date.now() / (60 * 60 * 1000));
  const visitKey = `${active.code}:${safePath}:${hourBucket}`;
  if (lastRecordedVisitKey === visitKey) return;

  if (!getAffiliateSupabaseConfigStatus().configured) return;

  lastRecordedVisitKey = visitKey;
  void (async () => {
    try {
      const uaHash = await hashUserAgent(navigator.userAgent);
      await affiliateService.recordClick({
        referralCode: active.code,
        landingPath: safePath,
        userAgentHash: uaHash,
        dedupeKey: visitKey,
      });
    } catch {
      // Never interrupt public visitor navigation if tracking fails
    }
  })();
}

/**
 * Returns the active validated referral code (uppercase) for attaching as a
 * non-PII metadata field to supported workflow requests, or undefined.
 */
export function getActiveReferralCodeForSubmission(): string | undefined {
  return readSafeAttributionSnapshot()?.referralCode;
}

/**
 * Reports a genuine completed customer workflow submission to Supabase
 * affiliate_record_conversion() as 'pending_verification'.
 * Never auto-approves or credits commissions, and never throws to callers.
 */
export async function reportWorkflowConversion(input: {
  workflowType: AffiliateConversionWorkflowType;
  submissionReference: string;
  landingPath?: string;
  market?: AffiliateMarket | null;
  countryCode?: string | null;
}): Promise<void> {
  try {
    const snapshot = readSafeAttributionSnapshot();
    if (!snapshot) return;
    if (!getAffiliateSupabaseConfigStatus().configured) return;

    const cleanRef = String(input.submissionReference ?? '').trim();
    if (cleanRef.length < 4) return;

    await affiliateService.recordConversion({
      referralCode: snapshot.referralCode,
      workflowType: input.workflowType,
      submissionReference: cleanRef,
      idempotencyKey: buildConversionIdempotencyKey(input.workflowType, cleanRef),
      attributedAtIso: snapshot.attributedAtIso,
      landingPath: sanitizeAttributionLandingPath(
        input.landingPath ?? (typeof window !== 'undefined' ? window.location.pathname : '/'),
      ),
      market: input.market ?? null,
      countryCode: input.countryCode ?? null,
    });
  } catch {
    // Attribution reporting is best-effort and must never break customer workflows
  }
}
