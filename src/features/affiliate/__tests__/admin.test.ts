/**
 * WPCP-P2.65-V01 — Affiliate Admin Operations Unit & Static Security Tests
 *
 * Run with: npx tsx src/features/affiliate/__tests__/admin.test.ts
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildAdminFinancialCsv,
  buildFinancialActivityRows,
  canTransitionPayout,
  computeAdminKpiSummary,
  detectDuplicateReferralWarnings,
  enrichAffiliateDirectoryRows,
  filterAdminAffiliates,
  filterAdminPayouts,
  filterAdminReferrals,
  filterFinancialActivity,
  neutralizeCsvCell,
  validateAffiliateSettingsDraft,
  validateManualReferralDraft,
} from '../adminHelpers';
import { DEFAULT_AFFILIATE_SETTINGS } from '../commissionEngine';
import type {
  AffiliateAdminDirectoryRow,
  AffiliateAuditLog,
  AffiliateClick,
  AffiliateLedgerEntry,
  AffiliatePayoutRequest,
  AffiliateReferral,
  AffiliateSettings,
} from '../types';

const TEST_SETTINGS: AffiliateSettings = {
  ...DEFAULT_AFFILIATE_SETTINGS,
  id: 'settings-default',
  updated_by: null,
  created_at: '2026-12-01T00:00:00.000Z',
  updated_at: '2026-12-01T00:00:00.000Z',
};

const HERE = path.dirname(fileURLToPath(import.meta.url));
const AFFILIATE_ROOT = path.resolve(HERE, '..');
const REPO_ROOT = path.resolve(AFFILIATE_ROOT, '../../..');

let passed = 0;
function test(name: string, fn: () => void) {
  fn();
  passed += 1;
  console.log(`PASS: ${name}`);
}

function makeAffiliate(
  overrides: Partial<AffiliateAdminDirectoryRow> = {},
): AffiliateAdminDirectoryRow {
  return {
    id: 'aff-1',
    user_id: 'user-1',
    email: 'partner1@example.com',
    referral_code: 'WPCBD001',
    display_name: 'Dhaka Partner',
    is_active: true,
    lifetime_approved_referrals: 52,
    available_balance_bdt: '15000.25',
    available_balance_usd: '120.50',
    total_paid_bdt: '5000.00',
    total_paid_usd: '50.00',
    tier_override: null,
    rate_override: null,
    override_reason: null,
    override_expires_at: null,
    override_updated_by: null,
    override_updated_at: null,
    created_at: '2026-11-10T10:00:00.000Z',
    updated_at: '2026-11-10T10:00:00.000Z',
    ...overrides,
  };
}

function makeReferral(
  overrides: Partial<AffiliateReferral> = {},
): AffiliateReferral {
  return {
    id: 'ref-1',
    affiliate_id: 'aff-1',
    client_name: 'Acme Bakery',
    country_code: 'BD',
    market: 'BDT',
    project_amount: '10000.00',
    confirmed_project_amount: null,
    applied_tier: null,
    applied_commission_rate: null,
    calculated_commission: null,
    commission_snapshot: null,
    status: 'pending',
    source: 'partner_dashboard',
    proof_url: 'https://example.com/proof-1',
    proof_note: 'Invoice sent',
    notes: 'Referred via email',
    approved_by: null,
    approved_at: null,
    rejected_by: null,
    rejected_at: null,
    rejection_reason: null,
    admin_note: null,
    created_at: '2026-12-20T09:00:00.000Z',
    updated_at: '2026-12-20T09:00:00.000Z',
    ...overrides,
  };
}

function makePayout(
  overrides: Partial<AffiliatePayoutRequest> = {},
): AffiliatePayoutRequest {
  return {
    id: 'pay-1',
    affiliate_id: 'aff-1',
    currency: 'BDT',
    amount: '2500.00',
    payout_method: 'bKash',
    payout_destination: '01712345678',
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
    created_at: '2026-12-21T12:00:00.000Z',
    updated_at: '2026-12-21T12:00:00.000Z',
    ...overrides,
  };
}

test('payout state machine enforces strict valid transitions only', () => {
  assert.equal(canTransitionPayout('requested', 'approved'), true);
  assert.equal(canTransitionPayout('requested', 'rejected'), true);
  assert.equal(canTransitionPayout('requested', 'cancelled'), true);
  assert.equal(canTransitionPayout('requested', 'paid'), false);

  assert.equal(canTransitionPayout('approved', 'paid'), true);
  assert.equal(canTransitionPayout('approved', 'rejected'), true);
  assert.equal(canTransitionPayout('approved', 'cancelled'), true);
  assert.equal(canTransitionPayout('approved', 'approved'), false);

  for (const terminal of ['paid', 'rejected', 'cancelled'] as const) {
    assert.equal(canTransitionPayout(terminal, 'approved'), false);
    assert.equal(canTransitionPayout(terminal, 'paid'), false);
    assert.equal(canTransitionPayout(terminal, 'rejected'), false);
    assert.equal(canTransitionPayout(terminal, 'cancelled'), false);
  }
});

test('KPI summary computes exact BigInt totals separated by currency', () => {
  const aff1 = makeAffiliate({
    available_balance_bdt: '0.10',
    available_balance_usd: '10.20',
    total_paid_bdt: '1000.00',
    total_paid_usd: '25.00',
    is_active: true,
  });
  const aff2 = makeAffiliate({
    id: 'aff-2',
    user_id: 'user-2',
    referral_code: 'WPCUK002',
    available_balance_bdt: '0.20',
    available_balance_usd: '5.30',
    total_paid_bdt: '500.00',
    total_paid_usd: '75.00',
    is_active: false,
  });
  const summary = computeAdminKpiSummary({
    affiliates: [aff1, aff2],
    referrals: [
      makeReferral({ id: 'r1', status: 'pending' }),
      makeReferral({ id: 'r2', status: 'draft' }),
      makeReferral({ id: 'r3', status: 'approved' }),
      makeReferral({ id: 'r4', status: 'rejected' }),
    ],
    payouts: [
      makePayout({ id: 'p1', currency: 'BDT', amount: '1200.00', status: 'requested' }),
      makePayout({ id: 'p2', currency: 'USD', amount: '60.00', status: 'approved' }),
      makePayout({ id: 'p3', currency: 'USD', amount: '40.00', status: 'paid' }),
    ],
  });

  assert.equal(summary.totalAffiliates, 2);
  assert.equal(summary.activeAffiliates, 1);
  assert.equal(summary.suspendedAffiliates, 1);
  assert.equal(summary.pendingReferrals, 1);
  assert.equal(summary.draftReferrals, 1);
  assert.equal(summary.approvedReferrals, 1);
  assert.equal(summary.rejectedReferrals, 1);
  assert.equal(summary.pendingPayoutRequests, 1);
  assert.equal(summary.approvedAwaitingPayment, 1);
  assert.equal(summary.availableLiabilityBdt, '0.30');
  assert.equal(summary.availableLiabilityUsd, '15.50');
  assert.equal(summary.totalPaidBdt, '1500.00');
  assert.equal(summary.totalPaidUsd, '100.00');
  assert.equal(summary.pendingPayoutAmountBdt, '1200.00');
  assert.equal(summary.pendingPayoutAmountUsd, '60.00');
});

test('directory enrichment preserves lifetime floor (50 -> 15%) and filters accurately', () => {
  const aff1 = makeAffiliate({ lifetime_approved_referrals: 52 });
  const aff2 = makeAffiliate({
    id: 'aff-2',
    user_id: 'user-2',
    display_name: 'London Partner',
    email: 'london@example.co.uk',
    referral_code: 'WPCUK009',
    is_active: false,
    lifetime_approved_referrals: 2,
    created_at: '2026-12-01T00:00:00.000Z',
  });
  const clicks: AffiliateClick[] = [
    {
      id: 'clk-1',
      affiliate_id: 'aff-1',
      referral_code: 'WPCBD001',
      landing_path: '/',
      user_agent_hash: null,
      dedupe_key: null,
      created_at: '2026-12-10T00:00:00.000Z',
    },
  ];
  const refs = [
    makeReferral({ id: 'r1', affiliate_id: 'aff-1', market: 'BDT', country_code: 'BD' }),
    makeReferral({ id: 'r2', affiliate_id: 'aff-2', market: 'USD', country_code: 'GB' }),
  ];

  const enriched = enrichAffiliateDirectoryRows({
    affiliates: [aff1, aff2],
    clicks,
    referrals: refs,
    payouts: [makePayout()],
    settings: TEST_SETTINGS,
    now: new Date('2026-12-24T00:00:00.000Z'),
  });

  assert.equal(enriched[0].highestFloorRate, '0.1500');
  assert.equal(enriched[0].highestTier, 'rising');
  assert.equal(enriched[0].clickCount, 1);

  assert.equal(
    filterAdminAffiliates(enriched, {
      search: 'wpcuk009',
      market: 'USD',
      country: 'GB',
      tier: 'all',
      status: 'inactive',
      fromDate: '2026-12-01',
      toDate: '2026-12-31',
    }).length,
    1,
  );
  assert.equal(
    filterAdminAffiliates(enriched, {
      search: 'london@example.co.uk',
      market: 'BDT',
      country: '',
      tier: 'all',
      status: 'all',
      fromDate: '',
      toDate: '',
    }).length,
    0,
  );
});

test('duplicate referral detection flags matching client names and shared proof URLs', () => {
  const refs = [
    makeReferral({ id: 'r1', client_name: '  Acme   Bakery ', market: 'BDT', proof_url: 'https://x.test/a' }),
    makeReferral({ id: 'r2', client_name: 'acme bakery', market: 'BDT', proof_url: 'https://x.test/a' }),
    makeReferral({ id: 'r3', client_name: 'Unique Co', market: 'USD', country_code: 'GB', proof_url: 'https://x.test/b' }),
  ];
  const warnings = detectDuplicateReferralWarnings(refs);
  assert.equal((warnings.get('r1') ?? []).length, 2);
  assert.equal((warnings.get('r2') ?? []).length, 2);
  assert.equal(warnings.has('r3'), false);
});

test('referral and payout filters match affiliate code, market, status, and date', () => {
  const aff = makeAffiliate();
  const lookup = new Map([[aff.id, aff]]);

  const refs = filterAdminReferrals(
    [
      makeReferral({ id: 'r1', market: 'BDT', country_code: 'BD', status: 'pending' }),
      makeReferral({ id: 'r2', market: 'USD', country_code: 'GB', status: 'approved' }),
    ],
    {
      search: 'WPCBD001',
      status: 'pending',
      market: 'BDT',
      country: 'BD',
      affiliateId: 'aff-1',
      fromDate: '2026-12-01',
      toDate: '2026-12-31',
    },
    lookup,
  );
  assert.equal(refs.length, 1);
  assert.equal(refs[0].id, 'r1');

  const pays = filterAdminPayouts(
    [
      makePayout({ id: 'p1', currency: 'BDT', status: 'approved', payment_reference: null }),
      makePayout({ id: 'p2', currency: 'USD', status: 'paid', payment_reference: 'WISE-99' }),
    ],
    {
      search: 'WISE-99',
      status: 'paid',
      market: 'USD',
      affiliateId: 'aff-1',
      fromDate: '',
      toDate: '',
    },
    lookup,
  );
  assert.equal(pays.length, 1);
  assert.equal(pays[0].id, 'p2');
});

test('manual referral validation rejects IN/PK/BD USD misuse and missing audit reason', () => {
  assert.equal(
    validateManualReferralDraft({
      affiliateId: 'aff-1',
      clientName: 'Valid Client',
      countryCode: 'GB',
      market: 'USD',
      projectAmount: '1000.00',
      proofUrl: 'https://example.com/inv',
      reason: 'Created after client invoice confirmation',
    }).valid,
    true,
  );

  for (const blocked of ['BD', 'IN', 'PK']) {
    const res = validateManualReferralDraft({
      affiliateId: 'aff-1',
      clientName: 'Client Co',
      countryCode: blocked,
      market: 'USD',
      projectAmount: '500.00',
      proofUrl: '',
      reason: 'Valid reason',
    });
    assert.equal(res.valid, false, `USD must reject ${blocked}`);
    assert.ok(res.errors.countryCode);
  }

  const badReason = validateManualReferralDraft({
    affiliateId: 'aff-1',
    clientName: 'Client Co',
    countryCode: 'BD',
    market: 'BDT',
    projectAmount: '5000',
    proofUrl: 'javascript:alert(1)',
    reason: 'no',
  });
  assert.equal(badReason.valid, false);
  assert.ok(badReason.errors.proofUrl);
  assert.ok(badReason.errors.reason);
});

test('settings validation accepts valid config and rejects invalid rates, windows, floors, and missing reason', () => {
  const valid = validateAffiliateSettingsDraft({
    ...DEFAULT_AFFILIATE_SETTINGS,
    change_reason: 'Annual Q1 threshold review',
  });
  assert.equal(valid.valid, true);
  assert.equal(valid.patch?.min_withdrawal_bdt, '1000.00');
  assert.equal(valid.patch?.min_withdrawal_usd, '50.00');

  const invalid = validateAffiliateSettingsDraft({
    ...DEFAULT_AFFILIATE_SETTINGS,
    rate_starter: '0.2000',
    rate_rising: '0.1500',
    rolling_window_pro_days: 20,
    lifetime_floor_tier2_referrals: 40,
    min_withdrawal_usd: '0',
    referral_attribution_seconds: 100,
    change_reason: '',
  });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.rate_rising);
  assert.ok(invalid.errors.rolling_window_pro_days);
  assert.ok(invalid.errors.lifetime_floor_tier2_referrals);
  assert.ok(invalid.errors.min_withdrawal_usd);
  assert.ok(invalid.errors.referral_attribution_seconds);
  assert.ok(invalid.errors.change_reason);
});

test('unified ledger+audit export neutralizes spreadsheet formulas and excludes payout PII', () => {
  assert.equal(neutralizeCsvCell('=CMD|"/C calc"!A0'), '"\'=CMD|""/C calc""!A0"');
  assert.equal(neutralizeCsvCell('+1+1'), '"\'+1+1"');
  assert.equal(neutralizeCsvCell('-10'), '"\'-10"');
  assert.equal(neutralizeCsvCell('@SUM(A1:A2)'), '"\'@SUM(A1:A2)"');
  assert.equal(neutralizeCsvCell('line1\nline2'), '"line1 line2"');

  const ledger: AffiliateLedgerEntry[] = [
    {
      id: 'led-1',
      affiliate_id: 'aff-1',
      currency: 'BDT',
      entry_type: 'credit',
      reason: 'referral_commission',
      amount: '1500.00',
      balance_after: '16500.25',
      idempotency_key: 'referral_approval:ref-1',
      referral_id: 'ref-1',
      payout_request_id: null,
      description: '=HYPERLINK("https://evil.test","click")',
      metadata: { effective_rate: '0.1500' },
      created_by: 'admin-uuid-1',
      created_at: '2026-12-22T10:00:00.000Z',
    },
  ];
  const audits: AffiliateAuditLog[] = [
    {
      id: 'aud-1',
      actor_user_id: 'admin-uuid-1',
      action: 'payout_completed',
      entity_type: 'payout',
      entity_id: 'pay-1',
      summary: 'Completed payout WISE-99',
      before_state: { status: 'approved', payout_destination: 'secret-iban-999999' },
      after_state: {
        status: 'paid',
        currency: 'USD',
        amount: '50.00',
        payment_reference: 'WISE-99',
      },
      created_at: '2026-12-23T10:00:00.000Z',
    },
  ];

  const rows = buildFinancialActivityRows(ledger, audits);
  const filtered = filterFinancialActivity(rows, {
    search: '',
    recordKind: 'all',
    market: 'all',
    affiliateId: '',
    entityType: 'all',
    entityId: '',
    txType: '',
    actorUserId: 'admin-uuid-1',
    status: '',
    fromDate: '',
    toDate: '',
  });
  assert.equal(filtered.length, 2);

  const csv = buildAdminFinancialCsv(filtered);
  assert.ok(csv.includes('"\'=HYPERLINK(""https://evil.test"",""click"")"'));
  assert.equal(csv.includes('secret-iban-999999'), false);
  assert.equal(csv.includes('payout_destination'), false);
});

test('static security audit: zero service_role keys, server-verified admin gate, SQL safety, CSP intact', () => {
  const filesToScan = [
    'useAffiliateAdmin.ts',
    'adminHelpers.ts',
    'affiliateService.ts',
    'components/admin/AdminAffiliateTab.tsx',
    'components/admin/AdminAffiliateAuthGates.tsx',
    'components/admin/AdminAffiliateDirectory.tsx',
    'components/admin/AdminAffiliateReferrals.tsx',
    'components/admin/AdminAffiliatePayouts.tsx',
    'components/admin/AdminAffiliateSettings.tsx',
    'components/admin/AdminAffiliateAudit.tsx',
  ];

  for (const rel of filesToScan) {
    const src = fs.readFileSync(path.join(AFFILIATE_ROOT, rel), 'utf8');
    const stripped = src
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/\/\/.*$/gm, '');
    assert.equal(
      /SERVICE_ROLE_KEY|import\.meta\.env\.[A-Z_]*SERVICE_ROLE/i.test(stripped),
      false,
      `Forbidden service_role reference in ${rel}`,
    );
    assert.equal(
      /dangerouslySetInnerHTML|window\.alert\(|window\.confirm\(|window\.open\(/i.test(
        stripped,
      ),
      false,
      `Unsafe DOM/dialog usage in ${rel}`,
    );
  }

  const hookSrc = fs.readFileSync(path.join(AFFILIATE_ROOT, 'useAffiliateAdmin.ts'), 'utf8');
  assert.ok(hookSrc.includes('affiliateService.checkIsAdmin()'));
  assert.ok(
    hookSrc.indexOf('affiliateService.checkIsAdmin()') <
      hookSrc.indexOf('affiliateService.adminListAffiliates()'),
    'checkIsAdmin() must run before loading any admin data',
  );

  // Confirm migration 000400 enforces search_path, affiliate_is_admin, and balanced $$
  const sql = fs.readFileSync(
    path.join(REPO_ROOT, 'supabase/migrations/20261224000400_affiliate_admin_operations.sql'),
    'utf8',
  );
  const dollarCount = (sql.match(/\$\$/g) ?? []).length;
  assert.equal(dollarCount % 2, 0, 'Unbalanced $$ delimiters in migration 000400');
  assert.ok(sql.includes('SET search_path = public, pg_temp'));
  assert.ok(sql.includes('public.affiliate_is_admin()'));
  assert.equal(/\bFLOAT\b|\bDOUBLE PRECISION\b|\bREAL\b/i.test(sql), false);

  // Confirm server CSP was NOT weakened with speculative supabase wildcard
  const serverSrc = fs.readFileSync(path.join(REPO_ROOT, 'server.ts'), 'utf8');
  assert.equal(/\*\.supabase\.co/i.test(serverSrc), false);
});

console.log(`\nALL ${passed} AFFILIATE ADMIN TESTS PASSED`);
