/**
 * WPCarePoint Affiliate Referral Attribution & Conversion Tests
 * Task: WPCP-P2.68-V01
 *
 * Run with: npx tsx src/features/affiliate/__tests__/attribution.test.ts
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  buildConversionIdempotencyKey,
  filterAdminConversions,
  isAttributionWithinWindow,
  maskConversionReference,
  readSafeAttributionSnapshot,
  sanitizeAttributionLandingPath,
  validateConversionReviewAction,
} from '../attributionHelpers';
import {
  REFERRAL_TTL_SECONDS,
  captureReferralFromLocation,
  getActiveReferral,
  storeReferralCode,
  type StorageLike,
} from '../referralTracking';
import type { AffiliateConversionAdminRow } from '../types';

function createMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
    removeItem: (key) => {
      map.delete(key);
    },
  };
}

const ROOT = process.cwd();
const read = (rel: string) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

let passed = 0;
function test(name: string, fn: () => void) {
  fn();
  passed += 1;
  console.log(`PASS: ${name}`);
}

const nowMs = Date.UTC(2026, 11, 24, 12, 0, 0);

// 1. Valid referral code capture and navigation persistence
test('captures valid referral code and persists across simulated navigation', () => {
  const storage = createMemoryStorage();
  let cookie = '';
  const env = {
    storage,
    readCookie: () => cookie,
    writeCookie: (c: string) => {
      cookie = c.split(';')[0];
    },
    isHttps: true,
    nowMs,
  };

  const captured = captureReferralFromLocation('?ref=partner_01', env);
  assert.ok(captured);
  assert.equal(captured.code, 'PARTNER_01');
  assert.equal(captured.expiresAt - captured.storedAt, REFERRAL_TTL_SECONDS * 1000);

  // Subsequent internal page with no query param retains attribution
  const persisted = captureReferralFromLocation('', env);
  assert.equal(persisted?.code, 'PARTNER_01');

  const snapshot = readSafeAttributionSnapshot(env);
  assert.ok(snapshot);
  assert.equal(snapshot.referralCode, 'PARTNER_01');
});

// 2. Invalid code never overwrites existing valid referral
test('malformed referral code does not overwrite valid attribution', () => {
  const storage = createMemoryStorage();
  const env = { storage, readCookie: () => '', writeCookie: () => {}, nowMs };

  storeReferralCode('GOODCODE1', env);
  const afterBad = captureReferralFromLocation('?ref=x', env);
  assert.equal(afterBad?.code, 'GOODCODE1');
  const afterSqlInj = captureReferralFromLocation('?ref=BAD;DROP%20TABLE', env);
  assert.equal(afterSqlInj?.code, 'GOODCODE1');
});

// 3. Expired attribution (>30 days) is rejected & cleared
test('attribution older than 30 days expires cleanly', () => {
  const storage = createMemoryStorage();
  const startMs = nowMs;
  storeReferralCode('EXPIRE99', {
    storage,
    readCookie: () => '',
    writeCookie: () => {},
    nowMs: startMs,
  });

  const laterMs = startMs + (REFERRAL_TTL_SECONDS + 60) * 1000;
  const active = getActiveReferral({
    storage,
    readCookie: () => '',
    writeCookie: () => {},
    nowMs: laterMs,
  });
  assert.equal(active, null);
  assert.equal(
    isAttributionWithinWindow(
      { code: 'EXPIRE99', storedAt: startMs, expiresAt: laterMs },
      laterMs,
    ),
    false,
  );
});

// 4. Deterministic idempotency key builder
test('builds deterministic idempotency keys preventing duplicate submissions', () => {
  const a = buildConversionIdempotencyKey('consultation_booking', 'WPC-APT-12345-ABCD');
  const b = buildConversionIdempotencyKey('consultation_booking', '  wpc-apt-12345-abcd ');
  assert.equal(a, b);
  assert.equal(a, 'consultation_booking:WPC-APT-12345-ABCD');
});

// 5. Safe landing path sanitization
test('sanitizes unsafe landing paths away from external or admin routes', () => {
  assert.equal(sanitizeAttributionLandingPath('/book-appointment/?x=1#top'), '/book-appointment/');
  assert.equal(sanitizeAttributionLandingPath('//evil.example/phish'), '/');
  assert.equal(sanitizeAttributionLandingPath('/69admin/'), '/');
  assert.equal(sanitizeAttributionLandingPath('/api/carebot/lead'), '/');
  assert.equal(sanitizeAttributionLandingPath('https://evil.example'), '/');
});

// 6. Redacted reference masking protects PII/full tokens
test('masks submission references cleanly for partner views', () => {
  assert.equal(maskConversionReference('WPC-APT-12345-ABCD'), 'WPC-••••CD');
  assert.equal(maskConversionReference('12345'), '****');
});

// 7. Conversion review validation rules
test('enforces admin conversion review state guards', () => {
  assert.match(
    validateConversionReviewAction({
      currentStatus: 'commission_eligible',
      nextStatus: 'rejected',
      hasLinkedReferral: true,
      attributionFlag: 'valid',
      reason: 'Changed mind',
    }) ?? '',
    /already linked/i,
  );

  assert.match(
    validateConversionReviewAction({
      currentStatus: 'pending_verification',
      nextStatus: 'commission_eligible',
      hasLinkedReferral: false,
      attributionFlag: 'self_referral_blocked',
      reason: '',
    }) ?? '',
    /blocked or expired/i,
  );

  assert.match(
    validateConversionReviewAction({
      currentStatus: 'rejected',
      nextStatus: 'commission_eligible',
      hasLinkedReferral: false,
      attributionFlag: 'valid',
      reason: '',
    }) ?? '',
    /re-verify/i,
  );

  assert.match(
    validateConversionReviewAction({
      currentStatus: 'pending_verification',
      nextStatus: 'rejected',
      hasLinkedReferral: false,
      attributionFlag: 'valid',
      reason: 'no',
    }) ?? '',
    /minimum 3 characters/i,
  );

  assert.equal(
    validateConversionReviewAction({
      currentStatus: 'verified',
      nextStatus: 'commission_eligible',
      hasLinkedReferral: false,
      attributionFlag: 'valid',
      reason: 'Confirmed project scope',
    }),
    null,
  );
});

// 8. Admin conversion filter logic
test('filters admin conversions by status, workflow, flag, and search', () => {
  const sampleRows: AffiliateConversionAdminRow[] = [
    {
      id: '1',
      affiliate_id: 'a1',
      affiliate_display_name: 'Alice Partner',
      referral_code: 'ALICE1',
      workflow_type: 'consultation_booking',
      submission_reference: 'WPC-APT-10001-AAAA',
      idempotency_key: 'consultation_booking:WPC-APT-10001-AAAA',
      has_customer_account: false,
      landing_path: '/book-appointment/',
      attributed_at: '2026-12-20T10:00:00.000Z',
      expires_at: '2027-01-19T10:00:00.000Z',
      market: 'USD',
      country_code: 'GB',
      estimated_amount: null,
      status: 'pending_verification',
      attribution_flag: 'valid',
      linked_referral_id: null,
      verified_by: null,
      verified_at: null,
      status_reason: null,
      admin_internal_note: null,
      created_at: '2026-12-20T10:05:00.000Z',
      updated_at: '2026-12-20T10:05:00.000Z',
    },
    {
      id: '2',
      affiliate_id: 'a2',
      affiliate_display_name: 'Bob Partner',
      referral_code: 'BOBREF',
      workflow_type: 'carebot_lead',
      submission_reference: 'WPC-BOT-20002',
      idempotency_key: 'carebot_lead:WPC-BOT-20002',
      has_customer_account: true,
      landing_path: '/',
      attributed_at: '2026-12-21T10:00:00.000Z',
      expires_at: '2027-01-20T10:00:00.000Z',
      market: 'BDT',
      country_code: 'BD',
      estimated_amount: null,
      status: 'verified',
      attribution_flag: 'duplicate_warning',
      linked_referral_id: null,
      verified_by: 'admin',
      verified_at: '2026-12-22T10:00:00.000Z',
      status_reason: 'Checked manually',
      admin_internal_note: 'Private note',
      created_at: '2026-12-21T10:05:00.000Z',
      updated_at: '2026-12-22T10:00:00.000Z',
    },
  ];

  assert.equal(
    filterAdminConversions(sampleRows, {
      status: 'pending_verification',
      workflow: 'all',
      flaggedOnly: false,
      search: '',
    }).length,
    1,
  );
  assert.equal(
    filterAdminConversions(sampleRows, {
      status: 'all',
      workflow: 'carebot_lead',
      flaggedOnly: true,
      search: 'bobref',
    }).length,
    1,
  );
});

// 9. Static SQL security & money precision audit for migration 000700
test('migration 000700 enforces balanced $$, NUMERIC(14,2), RLS, and non-auto commissions', () => {
  const sql = read('supabase/migrations/20261224000700_affiliate_referral_attribution_and_conversions.sql');
  const dollarMatches = sql.match(/\$\$/g) ?? [];
  assert.equal(dollarMatches.length % 2, 0, 'Unbalanced $$ delimiters in migration 000700');
  assert.ok(!/\b(float|double precision|real)\b/i.test(sql), 'Must never use float types for money');
  assert.match(sql, /numeric\(14,2\)/i);
  assert.match(sql, /ENABLE ROW LEVEL SECURITY/);
  assert.match(sql, /FORCE ROW LEVEL SECURITY/);
  assert.match(sql, /self_referral_blocked/);
  assert.match(sql, /attribution_expired/);
  assert.match(sql, /'pending_verification'/);
  assert.match(sql, /SECURITY DEFINER/);
  assert.match(sql, /SET search_path = public, pg_temp/);
  assert.match(sql, /affiliate_is_admin\(\)/);
  assert.match(sql, /affiliate_referrals/);
  assert.match(sql, /REVOKE ALL ON public\.affiliate_conversions FROM public, anon, authenticated/);
});

// 10. Static governance verification: /contact/ remains email-only (Decision #54) & /69admin intact
test('preserves Decision #54 email-only /contact/ page and zero PII in cookie/localStorage', () => {
  const contactSource = read('src/components/contact/ContactPageView.tsx');
  assert.ok(!contactSource.includes('reportWorkflowConversion'), '/contact/ must not report form conversions');
  assert.ok(!contactSource.includes('affiliateRefCode'), '/contact/ must remain email-only');
  assert.ok(!contactSource.includes('<form'), '/contact/ must not contain a form (Decision #54)');

  const trackingSource = read('src/features/affiliate/referralTracking.ts');
  assert.ok(!trackingSource.includes('email'), 'referralTracking must never persist email');
  assert.ok(!trackingSource.includes('phone'), 'referralTracking must never persist phone');

  const insightsSource = read('src/features/account/components/AffiliateAttributionInsights.tsx');
  assert.ok(insightsSource.includes('getMyConversionSummary'));
  assert.ok(!insightsSource.includes('admin_internal_note'));
  assert.ok(!insightsSource.includes('customer_user_id'));
});

// 11. Workflow wiring checks (genuine supported workflows connected cleanly)
test('supported workflows wire attribution without breaking customer UX', () => {
  const appSource = read('src/App.tsx');
  assert.ok(appSource.includes('captureAndTrackReferralVisit'));

  const bookingSource = read('src/lib/bookingService.ts');
  assert.ok(bookingSource.includes("workflowType: 'consultation_booking'"));
  assert.ok(bookingSource.includes('affiliateRefCode'));

  const carebotSource = read('src/components/carebot/CareBotMessage.tsx');
  assert.ok(carebotSource.includes("workflowType: 'carebot_lead'"));
  assert.ok(carebotSource.includes('affiliateRefCode'));

  const accountHook = read('src/features/account/useCustomerAccount.ts');
  assert.ok(accountHook.includes("workflowType: 'account_registration'"));
  assert.ok(accountHook.includes('24 * 60 * 60 * 1000'));
});

console.log(`\nALL ${passed} P2.68 ATTRIBUTION TESTS PASSED`);
