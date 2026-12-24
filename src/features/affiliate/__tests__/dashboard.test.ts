/**
 * Deterministic Unit Tests for WPCarePoint Affiliate Partner Dashboard (Phase 2)
 * Task: WPCP-P2.64-V01
 *
 * Run via: npx tsx src/features/affiliate/__tests__/dashboard.test.ts
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULT_AFFILIATE_SETTINGS } from '../commissionEngine';

const TEST_DIR = path.dirname(fileURLToPath(import.meta.url));
import {
  MARKET_STORAGE_KEY,
  buildAffiliateReferralUrl,
  buildRecentActivityFeed,
  clampPercent,
  computeDashboardMetrics,
  computeReservedPayoutTotal,
  filterPayouts,
  filterReferrals,
  getEffectiveWithdrawalMinimum,
  paginateItems,
  readSavedMarketPreference,
  redactPayoutDestination,
  saveMarketPreference,
  validateDealSubmissionForm,
  validatePayoutRequestForm,
  type StorageLikeReaderWriter,
} from '../dashboardHelpers';
import type {
  AffiliateClick,
  AffiliateLedgerEntry,
  AffiliatePayoutRequest,
  AffiliateProfile,
  AffiliateReferral,
  AffiliateSettings,
} from '../types';

const DAY_MS = 24 * 60 * 60 * 1000;
const BASE_NOW = new Date('2026-04-05T12:00:00.000Z');

let passed = 0;
let failed = 0;

async function test(name: string, fn: () => void | Promise<void>): Promise<void> {
  try {
    await fn();
    passed += 1;
    console.log(`  PASS  ${name}`);
  } catch (err) {
    failed += 1;
    console.error(`  FAIL  ${name}`);
    console.error(err);
  }
}

function daysAgo(days: number, from = BASE_NOW): string {
  return new Date(from.getTime() - days * DAY_MS).toISOString();
}

function makeMemoryStorage(): StorageLikeReaderWriter & { map: Map<string, string> } {
  const map = new Map<string, string>();
  return {
    map,
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
  };
}

function makeProfile(overrides: Partial<AffiliateProfile> = {}): AffiliateProfile {
  return {
    id: 'aff-0001',
    user_id: 'user-0001',
    referral_code: 'WPC-PARTNER1',
    display_name: 'Test Partner',
    is_active: true,
    lifetime_approved_referrals: 0,
    available_balance_bdt: '0.00',
    available_balance_usd: '0.00',
    total_paid_bdt: '0.00',
    total_paid_usd: '0.00',
    tier_override: null,
    rate_override: null,
    override_reason: null,
    override_expires_at: null,
    override_updated_by: null,
    override_updated_at: null,
    created_at: daysAgo(120),
    updated_at: daysAgo(1),
    ...overrides,
  };
}

function makeSettings(overrides: Partial<AffiliateSettings> = {}): AffiliateSettings {
  return {
    id: 'settings-default',
    ...DEFAULT_AFFILIATE_SETTINGS,
    referral_attribution_seconds: 2592000,
    updated_by: null,
    created_at: daysAgo(120),
    updated_at: daysAgo(1),
    ...overrides,
  };
}

function makeClick(id: string, agoDays = 1, landing = '/services/'): AffiliateClick {
  return {
    id,
    affiliate_id: 'aff-0001',
    referral_code: 'WPC-PARTNER1',
    landing_path: landing,
    user_agent_hash: null,
    dedupe_key: null,
    created_at: daysAgo(agoDays),
  };
}

function makeReferral(overrides: Partial<AffiliateReferral> = {}): AffiliateReferral {
  return {
    id: 'ref-0001',
    affiliate_id: 'aff-0001',
    client_name: 'Client Alpha',
    country_code: 'GB',
    market: 'USD',
    project_amount: '1000.00',
    confirmed_project_amount: null,
    applied_tier: null,
    applied_commission_rate: null,
    calculated_commission: null,
    commission_snapshot: null,
    status: 'draft',
    source: 'partner_dashboard',
    proof_url: null,
    proof_note: null,
    notes: null,
    approved_by: null,
    approved_at: null,
    rejected_by: null,
    rejected_at: null,
    rejection_reason: null,
    admin_note: null,
    created_at: daysAgo(2),
    updated_at: daysAgo(2),
    ...overrides,
  };
}

function makePayout(
  overrides: Partial<AffiliatePayoutRequest> = {},
): AffiliatePayoutRequest {
  return {
    id: 'pay-0001',
    affiliate_id: 'aff-0001',
    currency: 'USD',
    amount: '50.00',
    payout_method: 'Wise',
    payout_destination: 'partner@example.com',
    status: 'requested',
    payment_reference: null,
    approved_by: null,
    approved_at: null,
    paid_by: null,
    paid_at: null,
    rejected_by: null,
    rejected_at: null,
    rejection_reason: null,
    admin_note: null,
    created_at: daysAgo(1),
    updated_at: daysAgo(1),
    ...overrides,
  };
}

function makeLedger(
  overrides: Partial<AffiliateLedgerEntry> = {},
): AffiliateLedgerEntry {
  return {
    id: 'led-0001',
    affiliate_id: 'aff-0001',
    currency: 'USD',
    entry_type: 'credit',
    reason: 'referral_commission',
    amount: '100.00',
    balance_after: '100.00',
    idempotency_key: 'idem-1',
    referral_id: 'ref-0001',
    payout_request_id: null,
    description: 'Commission credit',
    metadata: {},
    created_by: 'admin-1',
    created_at: daysAgo(1),
    ...overrides,
  };
}

async function run(): Promise<void> {
  console.log('WPCP-P2.64-V01 Affiliate Dashboard Unit Tests\n');

  // --------------------------------------------------------------------------
  // 1. Onboarding Referral Link & Market Switcher Preference
  // --------------------------------------------------------------------------
  await test('referral link: builds canonical URL and rejects malformed codes', () => {
    assert.equal(
      buildAffiliateReferralUrl('wpc-ab12cd34'),
      'https://wpcarepoint.co.uk/?ref=WPC-AB12CD34',
    );
    assert.equal(buildAffiliateReferralUrl('bad code!'), '');
    assert.equal(buildAffiliateReferralUrl('ab'), '');
    assert.equal(buildAffiliateReferralUrl(''), '');
  });

  await test('market preference: defaults to BDT, persists USD, ignores invalid values', () => {
    const storage = makeMemoryStorage();
    assert.equal(readSavedMarketPreference(storage), 'BDT');
    saveMarketPreference('USD', storage);
    assert.equal(storage.map.get(MARKET_STORAGE_KEY), 'USD');
    assert.equal(readSavedMarketPreference(storage), 'USD');
    storage.setItem(MARKET_STORAGE_KEY, 'EUR');
    assert.equal(readSavedMarketPreference(storage), 'BDT');
    assert.equal(readSavedMarketPreference(null), 'BDT');
  });

  // --------------------------------------------------------------------------
  // 2. KPI Metrics, Market Switch Isolation & BigInt Precision
  // --------------------------------------------------------------------------
  await test('metrics: computes exact BigInt KPIs isolated by market', () => {
    const profile = makeProfile({
      available_balance_bdt: '2500.50',
      available_balance_usd: '120.30',
      total_paid_bdt: '5000.00',
      total_paid_usd: '300.00',
      lifetime_approved_referrals: 5,
    });
    const clicks = [makeClick('c1'), makeClick('c2'), makeClick('c3')];
    const referrals: AffiliateReferral[] = [
      // BDT: 3 approved in 30d -> Rising 15% for BDT
      makeReferral({ id: 'rb1', market: 'BDT', country_code: 'BD', status: 'approved', approved_at: daysAgo(5) }),
      makeReferral({ id: 'rb2', market: 'BDT', country_code: 'BD', status: 'approved', approved_at: daysAgo(12) }),
      makeReferral({ id: 'rb3', market: 'BDT', country_code: 'BD', status: 'approved', approved_at: daysAgo(20) }),
      // BDT drafts (must NOT inflate approved balance!)
      makeReferral({ id: 'rb4', market: 'BDT', country_code: 'BD', status: 'draft', project_amount: '1000.10' }),
      makeReferral({ id: 'rb5', market: 'BDT', country_code: 'BD', status: 'draft', project_amount: '2000.20' }),
      // USD pending & draft
      makeReferral({ id: 'ru1', market: 'USD', country_code: 'GB', status: 'pending', project_amount: '800.00' }),
      makeReferral({ id: 'ru2', market: 'USD', country_code: 'US', status: 'draft', project_amount: '500.00' }),
    ];
    const payouts: AffiliatePayoutRequest[] = [
      makePayout({ id: 'pb1', currency: 'BDT', amount: '1600.00', status: 'requested' }),
      makePayout({ id: 'pb2', currency: 'BDT', amount: '1000.00', status: 'paid' }),
      makePayout({ id: 'pu1', currency: 'USD', amount: '20.10', status: 'approved' }),
      makePayout({ id: 'pu2', currency: 'USD', amount: '100.00', status: 'paid' }),
    ];

    const settings = makeSettings({
      min_withdrawal_bdt: '1000.00',
      min_withdrawal_usd: '50.00',
    });

    const bdt = computeDashboardMetrics({
      profile,
      settings,
      clicks,
      referrals,
      payouts,
      market: 'BDT',
      now: BASE_NOW,
    });
    assert.equal(bdt.totalClicks, 3);
    assert.equal(bdt.draftCount, 2);
    // 1000.10 * 0.15 = 150.015 -> 150.02; 2000.20 * 0.15 = 300.03; sum = 450.05
    assert.equal(bdt.draftCommissionEstimate, '450.05');
    assert.equal(bdt.pendingCount, 0);
    assert.equal(bdt.approvedAvailableBalance, '2500.50');
    assert.equal(bdt.reservedPendingPayouts, '1600.00');
    assert.equal(bdt.unreservedRequestableBalance, '900.50');
    assert.equal(bdt.totalPaidOut, '5000.00');
    assert.equal(bdt.paidPayoutCountInMarket, 1);
    assert.equal(bdt.eligibleForWithdrawal, false); // 900.50 < 1000.00 minimum

    const usd = computeDashboardMetrics({
      profile,
      settings,
      clicks,
      referrals,
      payouts,
      market: 'USD',
      now: BASE_NOW,
    });
    assert.equal(usd.draftCount, 1);
    assert.equal(usd.draftCommissionEstimate, '50.00'); // Starter 10% for USD (0 approved USD)
    assert.equal(usd.pendingCount, 1);
    assert.equal(usd.approvedAvailableBalance, '120.30');
    assert.equal(usd.reservedPendingPayouts, '20.10');
    assert.equal(usd.unreservedRequestableBalance, '100.20');
    assert.equal(usd.totalPaidOut, '300.00');
    assert.equal(usd.eligibleForWithdrawal, true); // 100.20 >= 50.00 minimum
  });

  // --------------------------------------------------------------------------
  // 3. Deal Submission Calculator, Live Tier Preview & IN/PK Warning
  // --------------------------------------------------------------------------
  await test('deal calculator: flags IN/PK/BD exclusions without mutating selected country', () => {
    const profile = makeProfile();
    const inResult = validateDealSubmissionForm({
      clientName: 'Mumbai Agency',
      countryCode: 'IN',
      market: 'USD',
      projectAmount: '1500.00',
      isAffiliateActive: true,
      profile,
      settings: makeSettings(),
      referrals: [],
      now: BASE_NOW,
    });
    assert.equal(inResult.valid, false);
    assert.ok(inResult.countryWarning?.includes('India (IN)'));
    assert.ok(inResult.countryWarning?.includes('not been changed'));

    const pkResult = validateDealSubmissionForm({
      clientName: 'Lahore Studio',
      countryCode: 'PK',
      market: 'USD',
      projectAmount: '1200.00',
      isAffiliateActive: true,
      profile,
      settings: makeSettings(),
      referrals: [],
      now: BASE_NOW,
    });
    assert.equal(pkResult.valid, false);
    assert.ok(pkResult.countryWarning?.includes('Pakistan (PK)'));

    const bdOnUsd = validateDealSubmissionForm({
      clientName: 'Dhaka Co',
      countryCode: 'BD',
      market: 'USD',
      projectAmount: '900.00',
      isAffiliateActive: true,
      profile,
      settings: makeSettings(),
      referrals: [],
      now: BASE_NOW,
    });
    assert.equal(bdOnUsd.valid, false);
    assert.ok(bdOnUsd.countryWarning?.includes('Bangladesh (BD)'));
  });

  await test('deal calculator: computes live preview with lifetime floor & override, blocks inactive', () => {
    const profile80 = makeProfile({ lifetime_approved_referrals: 80 });
    const floorPreview = validateDealSubmissionForm({
      clientName: 'UK SaaS',
      countryCode: 'GB',
      market: 'USD',
      projectAmount: '2000.00',
      proofUrl: 'https://example.com/brief',
      isAffiliateActive: true,
      profile: profile80,
      settings: makeSettings(),
      referrals: [],
      now: BASE_NOW,
    });
    assert.equal(floorPreview.valid, true);
    assert.equal(floorPreview.preview?.lifetime_floor_tier, 'pro');
    assert.equal(floorPreview.preview?.effective_rate, '0.2000');
    assert.equal(floorPreview.preview?.commission_amount, '400.00');
    assert.equal(floorPreview.preview?.is_preview_only, true);

    const overrideProfile = makeProfile({
      lifetime_approved_referrals: 50,
      tier_override: 'elite',
      rate_override: '0.2500',
      override_expires_at: new Date(BASE_NOW.getTime() + 10 * DAY_MS).toISOString(),
    });
    const overridePreview = validateDealSubmissionForm({
      clientName: 'Nordic Shop',
      countryCode: 'SE',
      market: 'USD',
      projectAmount: '1000.00',
      isAffiliateActive: true,
      profile: overrideProfile,
      settings: makeSettings(),
      referrals: [],
      now: BASE_NOW,
    });
    assert.equal(overridePreview.valid, true);
    assert.equal(overridePreview.preview?.effective_tier, 'elite');
    assert.equal(overridePreview.preview?.commission_amount, '250.00');

    const inactive = validateDealSubmissionForm({
      clientName: 'UK Client',
      countryCode: 'GB',
      market: 'USD',
      projectAmount: '1000.00',
      isAffiliateActive: false,
      profile: makeProfile({ is_active: false }),
      settings: makeSettings(),
      referrals: [],
      now: BASE_NOW,
    });
    assert.equal(inactive.valid, false);
    assert.ok(inactive.errors.profile);

    const badProof = validateDealSubmissionForm({
      clientName: 'UK Client',
      countryCode: 'GB',
      market: 'USD',
      projectAmount: '1000.00',
      proofUrl: 'javascript:alert(1)',
      isAffiliateActive: true,
      profile: makeProfile(),
      settings: makeSettings(),
      referrals: [],
      now: BASE_NOW,
    });
    assert.equal(badProof.valid, false);
    assert.ok(badProof.errors.proofUrl);
  });

  // --------------------------------------------------------------------------
  // 4. Withdrawal Minimums, Reserved Balance & Redaction
  // --------------------------------------------------------------------------
  await test('withdrawals: reads minimums dynamically from affiliate_settings', () => {
    const customSettings = makeSettings({
      min_withdrawal_bdt: '2500.00',
      min_withdrawal_usd: '75.00',
    });
    assert.equal(getEffectiveWithdrawalMinimum(customSettings, 'BDT'), '2500.00');
    assert.equal(getEffectiveWithdrawalMinimum(customSettings, 'USD'), '75.00');
    assert.equal(getEffectiveWithdrawalMinimum(null, 'BDT'), '1000.00');
    assert.equal(getEffectiveWithdrawalMinimum(null, 'USD'), '50.00');

    const belowCustomMin = validatePayoutRequestForm({
      market: 'USD',
      amount: '60.00',
      payoutMethod: 'Wise',
      payoutDestination: 'partner@example.com',
      profile: makeProfile({ available_balance_usd: '200.00' }),
      settings: customSettings,
      payouts: [],
    });
    assert.equal(belowCustomMin.valid, false);
    assert.ok(belowCustomMin.fieldErrors.amount?.includes('$75.00'));
  });

  await test('withdrawals: blocks reserved overdraft, missing details, and inactive profiles', () => {
    const reserved = computeReservedPayoutTotal(
      [
        makePayout({ id: 'p1', currency: 'USD', amount: '60.00', status: 'requested' }),
        makePayout({ id: 'p2', currency: 'USD', amount: '20.00', status: 'approved' }),
        makePayout({ id: 'p3', currency: 'USD', amount: '50.00', status: 'rejected' }),
        makePayout({ id: 'p4', currency: 'USD', amount: '50.00', status: 'cancelled' }),
        makePayout({ id: 'p5', currency: 'BDT', amount: '500.00', status: 'requested' }),
      ],
      'USD',
    );
    assert.equal(reserved, '80.00');

    const overUnreserved = validatePayoutRequestForm({
      market: 'USD',
      amount: '75.00',
      payoutMethod: 'Payoneer',
      payoutDestination: 'partner@example.com',
      profile: makeProfile({ available_balance_usd: '150.00' }),
      settings: makeSettings({ min_withdrawal_usd: '50.00' }),
      payouts: [makePayout({ currency: 'USD', amount: '80.00', status: 'requested' })],
    });
    assert.equal(overUnreserved.valid, false);
    assert.equal(overUnreserved.requestableBalance, '70.00');
    assert.ok(overUnreserved.fieldErrors.amount?.includes('unreserved'));

    const missingDetails = validatePayoutRequestForm({
      market: 'BDT',
      amount: '1000.00',
      payoutMethod: 'bKash',
      payoutDestination: ' ',
      profile: makeProfile({ available_balance_bdt: '2000.00' }),
      settings: makeSettings(),
      payouts: [],
    });
    assert.equal(missingDetails.valid, false);
    assert.ok(missingDetails.fieldErrors.payoutDestination);

    const inactive = validatePayoutRequestForm({
      market: 'BDT',
      amount: '1000.00',
      payoutMethod: 'Nagad',
      payoutDestination: '01700000000',
      profile: makeProfile({ is_active: false, available_balance_bdt: '5000.00' }),
      settings: makeSettings(),
      payouts: [],
    });
    assert.equal(inactive.valid, false);
    assert.ok(inactive.reason?.includes('inactive'));

    const valid = validatePayoutRequestForm({
      market: 'USD',
      amount: '55.00',
      payoutMethod: 'Wise',
      payoutDestination: 'partner@example.com',
      profile: makeProfile({ available_balance_usd: '150.00' }),
      settings: makeSettings({ min_withdrawal_usd: '50.00' }),
      payouts: [makePayout({ currency: 'USD', amount: '80.00', status: 'requested' })],
    });
    assert.equal(valid.valid, true);
    assert.equal(valid.normalisedAmount, '55.00');
  });

  await test('redaction: masks email, phone, and bank details in ordinary views', () => {
    assert.equal(redactPayoutDestination('partner@example.com'), 'pa*****@example.com');
    assert.equal(redactPayoutDestination('01712345678'), '•••••••5678');
    assert.equal(redactPayoutDestination('1234'), '****');
    assert.equal(redactPayoutDestination(''), '—');
  });

  // --------------------------------------------------------------------------
  // 5. History Filtering, Pagination, Activity Feed & Progress Clamping
  // --------------------------------------------------------------------------
  await test('filters & pagination: filters referrals and payouts across all statuses', () => {
    const referrals = [
      makeReferral({ id: 'r1', client_name: 'Alpha UK', market: 'USD', status: 'approved', created_at: '2026-03-10T10:00:00.000Z' }),
      makeReferral({ id: 'r2', client_name: 'Beta US', market: 'USD', status: 'draft', created_at: '2026-03-15T10:00:00.000Z' }),
      makeReferral({ id: 'r3', client_name: 'Gamma BD', market: 'BDT', status: 'pending', country_code: 'BD', created_at: '2026-03-20T10:00:00.000Z' }),
      makeReferral({ id: 'r4', client_name: 'Delta BD', market: 'BDT', status: 'rejected', country_code: 'BD', created_at: '2026-04-01T10:00:00.000Z' }),
    ];
    const payouts = [
      makePayout({ id: 'p1', currency: 'USD', status: 'paid', payout_method: 'Wise', payment_reference: 'WISE-99', created_at: '2026-03-22T10:00:00.000Z' }),
      makePayout({ id: 'p2', currency: 'BDT', status: 'requested', payout_method: 'bKash', created_at: '2026-04-02T10:00:00.000Z' }),
    ];

    assert.equal(
      filterReferrals(referrals, { market: 'all', status: 'paid', search: '', fromDate: '', toDate: '' }, payouts).length,
      1,
    );
    assert.equal(
      filterReferrals(referrals, { market: 'BDT', status: 'all', search: 'gamma', fromDate: '', toDate: '' }, payouts)[0]?.id,
      'r3',
    );
    assert.equal(
      filterReferrals(referrals, { market: 'all', status: 'all', search: '', fromDate: '2026-03-18', toDate: '2026-03-31' }, payouts).length,
      1,
    );
    assert.equal(
      filterPayouts(payouts, { market: 'USD', status: 'paid', search: 'wise-99', fromDate: '', toDate: '' }).length,
      1,
    );

    const page2 = paginateItems([1, 2, 3, 4, 5], 2, 2);
    assert.deepEqual(page2.items, [3, 4]);
    assert.equal(page2.totalPages, 3);
    assert.equal(clampPercent(65, 50), 100);
    assert.equal(clampPercent(-5, 50), 0);
    assert.equal(clampPercent(40, 80), 50);
  });

  await test('activity feed: scopes to active market and sorts newest first', () => {
    const feed = buildRecentActivityFeed({
      clicks: [makeClick('c1', 3)],
      referrals: [
        makeReferral({ id: 'ru', market: 'USD', client_name: 'USD Client', created_at: daysAgo(1) }),
        makeReferral({ id: 'rb', market: 'BDT', client_name: 'BDT Client', created_at: daysAgo(0) }),
      ],
      payouts: [makePayout({ id: 'pu', currency: 'USD', created_at: daysAgo(2) })],
      ledger: [makeLedger({ id: 'lu', currency: 'USD', created_at: daysAgo(0.5) })],
      market: 'USD',
      limit: 5,
    });
    assert.equal(feed.some((i) => i.title === 'BDT Client'), false);
    assert.equal(feed[0]?.kind, 'ledger');
    assert.equal(feed[1]?.kind, 'referral');
  });

  // --------------------------------------------------------------------------
  // 6. Client Safety & RPC-Only Architecture Checks
  // --------------------------------------------------------------------------
  await test('security: browser affiliate dashboard never references service_role or direct balance updates', () => {
    const filesToCheck = [
      '../dashboardHelpers.ts',
      '../useAffiliateDashboard.ts',
      '../components/AffiliateAuthAndOnboarding.tsx',
      '../components/AffiliateTierAndProgress.tsx',
      '../components/AffiliateOverviewSection.tsx',
      '../components/AffiliateDealCalculator.tsx',
      '../components/AffiliateHistoryTables.tsx',
      '../components/AffiliateWithdrawalPanel.tsx',
      '../components/AffiliateDashboardPage.tsx',
    ];
    for (const rel of filesToCheck) {
      const raw = fs.readFileSync(path.resolve(TEST_DIR, rel), 'utf-8');
      const codeOnly = raw
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .replace(/\/\/.*$/gm, '');
      assert.equal(
        /SERVICE_ROLE_KEY|import\.meta\.env\.[A-Z0-9_]*SERVICE_ROLE|process\.env\.[A-Z0-9_]*SERVICE_ROLE/i.test(codeOnly),
        false,
        `${rel} must never access a service_role key in browser code`,
      );
      assert.equal(
        /available_balance_(bdt|usd)['"]?\s*[:=]\s*[^,}]*\bupdate\b/i.test(codeOnly),
        false,
        `${rel} must never mutate balances directly`,
      );
    }

    const hookSource = fs.readFileSync(
      path.resolve(TEST_DIR, '../useAffiliateDashboard.ts'),
      'utf-8',
    );
    assert.ok(hookSource.includes('affiliateService.createPayoutRequest('));
    assert.ok(hookSource.includes('affiliateService.submitReferral('));
    assert.ok(hookSource.includes('submitAsPending: false'));
    assert.ok(hookSource.includes('preferredCode: null'));
    assert.ok(hookSource.includes('submittingDealRef'));
    assert.ok(hookSource.includes('submittingPayoutRef'));
  });

  console.log(`\nSummary: ${passed} passed, ${failed} failed.`);
  if (failed > 0) {
    process.exit(1);
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
