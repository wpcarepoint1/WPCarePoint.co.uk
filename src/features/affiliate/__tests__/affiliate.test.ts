/**
 * Deterministic Unit Tests for WPCarePoint Affiliate Partner Programme Foundation
 * Task: WPCP-P2.63-V01
 *
 * Run via: npx tsx src/features/affiliate/__tests__/affiliate.test.ts
 */

import assert from 'node:assert/strict';
import {
  DEFAULT_AFFILIATE_SETTINGS,
  calculateAffiliateCommissionPreview,
  type CommissionAffiliateInput,
  type CommissionReferralInput,
} from '../commissionEngine';
import {
  addAmounts,
  assertPositiveAmount,
  compareAmounts,
  formatAffiliateCurrency,
  formatRatePercent,
  multiplyAmountByRate,
  normaliseAmount,
  normaliseRate,
  subtractAmounts,
  toMinorUnits,
} from '../currency';
import {
  EXCLUDED_USD_COUNTRIES,
  inferMarketForCountry,
  isValidCountryCode,
  validateMarketCountry,
} from '../marketValidation';
import {
  REFERRAL_COOKIE_NAME,
  REFERRAL_STORAGE_KEY,
  REFERRAL_TTL_SECONDS,
  attachReferralToPayload,
  captureReferralFromLocation,
  clearActiveReferral,
  getActiveReferral,
  hashUserAgent,
  isValidReferralCode,
  readReferralCodeFromSearch,
  storeReferralCode,
  type StorageLike,
} from '../referralTracking';
import {
  AffiliateServiceError,
  assertApproveReferralResultShape,
  assertCommissionResultShape,
  assertCompletePayoutResultShape,
  assertRecordClickShape,
  createAffiliateService,
} from '../affiliateService';
import { getAffiliateSupabaseConfigStatus } from '../supabaseClient';

const DAY_MS = 24 * 60 * 60 * 1000;
const BASE_NOW = new Date('2026-04-05T12:00:00.000Z'); // Early April to verify cross-month rolling counts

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

function makeAffiliate(
  overrides: Partial<CommissionAffiliateInput> = {},
): CommissionAffiliateInput {
  return {
    lifetime_approved_referrals: 0,
    tier_override: null,
    rate_override: null,
    override_expires_at: null,
    ...overrides,
  };
}

function makeApproved(
  market: 'BDT' | 'USD',
  agoDays: number,
  from = BASE_NOW,
): CommissionReferralInput {
  return {
    status: 'approved',
    market,
    approved_at: daysAgo(agoDays, from),
  };
}

function createMemoryStorage(): StorageLike & { dump: () => Record<string, string> } {
  const map = new Map<string, string>();
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
    removeItem: (key) => {
      map.delete(key);
    },
    dump: () => Object.fromEntries(map.entries()),
  };
}

async function run(): Promise<void> {
  console.log('WPCP-P2.63-V01 Affiliate Foundation Unit Tests\n');

  // --------------------------------------------------------------------------
  // 1. Exact Currency Math & Formatting
  // --------------------------------------------------------------------------
  await test('currency: exact BigInt addition avoids 0.1 + 0.2 drift', () => {
    assert.equal(addAmounts('0.1', '0.2'), '0.30');
    assert.equal(addAmounts(0.1, 0.2), '0.30');
    assert.equal(subtractAmounts('1000.00', '333.33'), '666.67');
    assert.equal(compareAmounts('1000.00', '999.99'), 1);
    assert.equal(compareAmounts('50', '50.00'), 0);
    assert.equal(toMinorUnits('1234.56'), 123456n);
  });

  await test('currency: half-away-from-zero multiplication matches PostgreSQL round(numeric, 2)', () => {
    assert.equal(multiplyAmountByRate('1234.55', '0.1500'), '185.18'); // 185.1825
    assert.equal(multiplyAmountByRate('100.05', '0.1000'), '10.01'); // 10.005 -> half up
    assert.equal(multiplyAmountByRate('199.99', '0.2500'), '50.00'); // 49.9975
    assert.equal(multiplyAmountByRate('25000.00', '0.2000'), '5000.00');
    assert.equal(normaliseAmount('42.5'), '42.50');
    assert.equal(normaliseRate('0.15'), '0.1500');
  });

  await test('currency: formatting & positive assertion', () => {
    assert.equal(formatAffiliateCurrency('12500.5', 'BDT'), '৳12,500.50');
    assert.equal(formatAffiliateCurrency('1500', 'USD'), '$1,500.00');
    assert.equal(formatRatePercent('0.1500'), '15%');
    assert.equal(formatRatePercent('0.1250'), '12.5%');
    assert.equal(assertPositiveAmount('10.00'), '10.00');
    assert.throws(() => assertPositiveAmount('0'));
    assert.throws(() => assertPositiveAmount('-5.00'));
  });

  // --------------------------------------------------------------------------
  // 2. Market & ISO Country Validation
  // --------------------------------------------------------------------------
  await test('market validation: BDT allows BD only', () => {
    assert.equal(validateMarketCountry('BDT', 'BD').valid, true);
    assert.equal(validateMarketCountry('bdt', ' bd ').valid, true);
    assert.equal(validateMarketCountry('BDT', 'US').valid, false);
    assert.equal(validateMarketCountry('BDT', 'IN').valid, false);
    assert.equal(validateMarketCountry('BDT', 'PK').valid, false);
  });

  await test('market validation: USD excludes BD, IN, and PK', () => {
    assert.deepEqual([...EXCLUDED_USD_COUNTRIES].sort(), ['BD', 'IN', 'PK']);
    assert.equal(validateMarketCountry('USD', 'US').valid, true);
    assert.equal(validateMarketCountry('USD', 'GB').valid, true);
    assert.equal(validateMarketCountry('USD', 'DE').valid, true);
    assert.equal(validateMarketCountry('USD', 'BD').valid, false);
    assert.equal(validateMarketCountry('USD', 'IN').valid, false);
    assert.equal(validateMarketCountry('USD', 'PK').valid, false);
    assert.equal(validateMarketCountry('USD', 'ZZ').valid, false);
    assert.equal(validateMarketCountry('USD', 'USA').valid, false);
    assert.equal(validateMarketCountry('EUR', 'DE').valid, false);
  });

  await test('market validation: country code inference & validity', () => {
    assert.equal(isValidCountryCode('BD'), true);
    assert.equal(isValidCountryCode('GB'), true);
    assert.equal(isValidCountryCode('XX'), false);
    assert.equal(isValidCountryCode('ZZ'), false);
    assert.equal(inferMarketForCountry('BD'), 'BDT');
    assert.equal(inferMarketForCountry('US'), 'USD');
    assert.equal(inferMarketForCountry('IN'), null);
    assert.equal(inferMarketForCountry('PK'), null);
    assert.equal(inferMarketForCountry('ZZ'), null);
  });

  // --------------------------------------------------------------------------
  // 3. Commission Engine & Dynamic Rolling Windows
  // --------------------------------------------------------------------------
  await test('commission engine: Starter 10% default & preview flag', () => {
    const result = calculateAffiliateCommissionPreview({
      affiliate: makeAffiliate(),
      referrals: [],
      projectAmount: '1000.00',
      market: 'USD',
      now: BASE_NOW,
    });
    assert.equal(result.effective_tier, 'starter');
    assert.equal(result.effective_rate, '0.1000');
    assert.equal(result.commission_amount, '100.00');
    assert.equal(result.is_preview_only, true);
    assert.equal(result.next_milestone?.target_tier, 'rising');
    assert.equal(result.next_milestone?.remaining, 2);
  });

  await test('commission engine: cross-calendar-month rolling 30/60/90 BDT thresholds', () => {
    // Evaluation date is 2026-04-05. Approvals in March still count inside rolling 30d!
    const risingRefs = [makeApproved('BDT', 5), makeApproved('BDT', 12), makeApproved('BDT', 29)];
    const rising = calculateAffiliateCommissionPreview({
      affiliate: makeAffiliate({ lifetime_approved_referrals: 3 }),
      referrals: risingRefs,
      projectAmount: '10000.00',
      market: 'BDT',
      now: BASE_NOW,
    });
    assert.equal(rising.rolling_30_count, 3);
    assert.equal(rising.effective_tier, 'rising');
    assert.equal(rising.effective_rate, '0.1500');
    assert.equal(rising.commission_amount, '1500.00');

    // 6 approved within 60 days (all older than 30 days) -> Pro 20%
    const proRefs = [32, 35, 40, 45, 50, 59].map((d) => makeApproved('BDT', d));
    const pro = calculateAffiliateCommissionPreview({
      affiliate: makeAffiliate({ lifetime_approved_referrals: 6 }),
      referrals: proRefs,
      projectAmount: '10000.00',
      market: 'BDT',
      now: BASE_NOW,
    });
    assert.equal(pro.rolling_30_count, 0);
    assert.equal(pro.rolling_60_count, 6);
    assert.equal(pro.effective_tier, 'pro');
    assert.equal(pro.effective_rate, '0.2000');
    assert.equal(pro.commission_amount, '2000.00');

    // 10 approved within 90 days (all older than 60 days) -> Elite 25%
    const eliteRefs = [62, 65, 68, 70, 72, 75, 78, 80, 85, 89].map((d) => makeApproved('BDT', d));
    const elite = calculateAffiliateCommissionPreview({
      affiliate: makeAffiliate({ lifetime_approved_referrals: 10 }),
      referrals: eliteRefs,
      projectAmount: '10000.00',
      market: 'BDT',
      now: BASE_NOW,
    });
    assert.equal(elite.rolling_60_count, 0);
    assert.equal(elite.rolling_90_count, 10);
    assert.equal(elite.effective_tier, 'elite');
    assert.equal(elite.effective_rate, '0.2500');
    assert.equal(elite.commission_amount, '2500.00');
    assert.equal(elite.next_milestone, null);
  });

  await test('commission engine: rolling window drop-offs at 31d / 61d / 91d', () => {
    // 3 BDT referrals at 31 days drop out of Rising 30d window
    const dropped30 = [31, 31, 31].map((d) => makeApproved('BDT', d));
    assert.equal(
      calculateAffiliateCommissionPreview({
        affiliate: makeAffiliate(),
        referrals: dropped30,
        projectAmount: '1000.00',
        market: 'BDT',
        now: BASE_NOW,
      }).effective_tier,
      'starter',
    );

    // 6 BDT referrals at 61 days drop out of Pro 60d window
    const dropped60 = [61, 61, 61, 61, 61, 61].map((d) => makeApproved('BDT', d));
    assert.equal(
      calculateAffiliateCommissionPreview({
        affiliate: makeAffiliate(),
        referrals: dropped60,
        projectAmount: '1000.00',
        market: 'BDT',
        now: BASE_NOW,
      }).effective_tier,
      'starter',
    );

    // 10 BDT referrals at 91 days drop out of Elite 90d window
    const dropped90 = Array.from({ length: 10 }, () => makeApproved('BDT', 91));
    assert.equal(
      calculateAffiliateCommissionPreview({
        affiliate: makeAffiliate(),
        referrals: dropped90,
        projectAmount: '1000.00',
        market: 'BDT',
        now: BASE_NOW,
      }).effective_tier,
      'starter',
    );
  });

  await test('commission engine: separate USD vs BDT thresholds & approved-only counting', () => {
    // 2 approved USD in 30d reaches USD Rising (15%), while BDT would need 3
    const refs: CommissionReferralInput[] = [
      makeApproved('USD', 4),
      makeApproved('USD', 18),
      // Non-approved referrals MUST NOT count
      { status: 'draft', market: 'USD', approved_at: daysAgo(1) },
      { status: 'pending', market: 'USD', approved_at: daysAgo(2) },
      { status: 'rejected', market: 'USD', approved_at: daysAgo(3) },
      // Approved BDT referrals MUST NOT inflate USD rolling counts
      makeApproved('BDT', 1),
      makeApproved('BDT', 2),
      makeApproved('BDT', 3),
    ];

    const usdResult = calculateAffiliateCommissionPreview({
      affiliate: makeAffiliate(),
      referrals: refs,
      projectAmount: '500.00',
      market: 'USD',
      now: BASE_NOW,
    });
    assert.equal(usdResult.rolling_30_count, 2);
    assert.equal(usdResult.effective_tier, 'rising');
    assert.equal(usdResult.effective_rate, '0.1500');
    assert.equal(usdResult.lifetime_approved_count, 5); // 2 USD + 3 BDT approved only

    // 5 approved USD in 60d reaches Pro; 8 in 90d reaches Elite
    const usdPro = calculateAffiliateCommissionPreview({
      affiliate: makeAffiliate(),
      referrals: [35, 38, 41, 45, 55].map((d) => makeApproved('USD', d)),
      projectAmount: '500.00',
      market: 'USD',
      now: BASE_NOW,
    });
    assert.equal(usdPro.effective_tier, 'pro');

    const usdElite = calculateAffiliateCommissionPreview({
      affiliate: makeAffiliate(),
      referrals: [62, 66, 70, 74, 78, 82, 85, 88].map((d) => makeApproved('USD', d)),
      projectAmount: '500.00',
      market: 'USD',
      now: BASE_NOW,
    });
    assert.equal(usdElite.effective_tier, 'elite');
  });

  await test('commission engine: permanent lifetime floors (49 vs 50 -> 15%, 79 vs 80 -> 20%)', () => {
    const at49 = calculateAffiliateCommissionPreview({
      affiliate: makeAffiliate({ lifetime_approved_referrals: 49 }),
      referrals: [],
      projectAmount: '1000.00',
      market: 'USD',
      now: BASE_NOW,
    });
    assert.equal(at49.lifetime_floor_tier, null);
    assert.equal(at49.effective_rate, '0.1000');

    const at50 = calculateAffiliateCommissionPreview({
      affiliate: makeAffiliate({ lifetime_approved_referrals: 50 }),
      referrals: [],
      projectAmount: '1000.00',
      market: 'USD',
      now: BASE_NOW,
    });
    assert.equal(at50.lifetime_floor_tier, 'rising');
    assert.equal(at50.lifetime_floor_rate, '0.1500');
    assert.equal(at50.effective_rate, '0.1500');

    const at79 = calculateAffiliateCommissionPreview({
      affiliate: makeAffiliate({ lifetime_approved_referrals: 79 }),
      referrals: [],
      projectAmount: '1000.00',
      market: 'USD',
      now: BASE_NOW,
    });
    assert.equal(at79.lifetime_floor_tier, 'rising');
    assert.equal(at79.effective_rate, '0.1500');

    const at80 = calculateAffiliateCommissionPreview({
      affiliate: makeAffiliate({ lifetime_approved_referrals: 80 }),
      referrals: [],
      projectAmount: '1000.00',
      market: 'BDT',
      now: BASE_NOW,
    });
    assert.equal(at80.lifetime_floor_tier, 'pro');
    assert.equal(at80.lifetime_floor_rate, '0.2000');
    assert.equal(at80.effective_rate, '0.2000');
  });

  await test('commission engine: override boosts, expires cleanly, and NEVER lowers lifetime floor', () => {
    // Boost above floor
    const boosted = calculateAffiliateCommissionPreview({
      settings: DEFAULT_AFFILIATE_SETTINGS,
      affiliate: makeAffiliate({
        lifetime_approved_referrals: 55,
        tier_override: 'elite',
        rate_override: '0.2500',
        override_expires_at: new Date(BASE_NOW.getTime() + 7 * DAY_MS).toISOString(),
      }),
      referrals: [],
      projectAmount: '1000.00',
      market: 'USD',
      now: BASE_NOW,
    });
    assert.equal(boosted.effective_tier, 'elite');
    assert.equal(boosted.effective_rate, '0.2500');

    // Attempted lower override (starter 10%) MUST NOT beat earned 80+ floor (20%)
    const lowerOverride = calculateAffiliateCommissionPreview({
      affiliate: makeAffiliate({
        lifetime_approved_referrals: 85,
        tier_override: 'starter',
        rate_override: '0.1000',
        override_expires_at: null,
      }),
      referrals: [],
      projectAmount: '1000.00',
      market: 'USD',
      now: BASE_NOW,
    });
    assert.equal(lowerOverride.effective_tier, 'pro');
    assert.equal(lowerOverride.effective_rate, '0.2000');

    // Expired override falls back to rolling/floor
    const expired = calculateAffiliateCommissionPreview({
      affiliate: makeAffiliate({
        lifetime_approved_referrals: 5,
        tier_override: 'elite',
        rate_override: '0.2500',
        override_expires_at: new Date(BASE_NOW.getTime() - 1000).toISOString(),
      }),
      referrals: [],
      projectAmount: '1000.00',
      market: 'USD',
      now: BASE_NOW,
    });
    assert.equal(expired.override_rate, null);
    assert.equal(expired.effective_tier, 'starter');
    assert.equal(expired.effective_rate, '0.1000');
  });

  // --------------------------------------------------------------------------
  // 4. Referral Tracking Utility
  // --------------------------------------------------------------------------
  await test('referral tracking: code validation & query extraction', () => {
    assert.equal(isValidReferralCode('WPC-AB12CD34'), true);
    assert.equal(isValidReferralCode('partner_01'), true);
    assert.equal(isValidReferralCode('ab'), false); // too short
    assert.equal(isValidReferralCode('-badcode'), false); // invalid leading char
    assert.equal(isValidReferralCode('BAD CODE!'), false);

    assert.equal(readReferralCodeFromSearch('?ref=wpc-1234abcd&utm=x'), 'WPC-1234ABCD');
    assert.equal(readReferralCodeFromSearch('?ref=bad!'), null);
    assert.equal(readReferralCodeFromSearch(''), null);
  });

  await test('referral tracking: stores 30d attribution with proper cookie flags', () => {
    const storage = createMemoryStorage();
    const cookiesWritten: string[] = [];
    const nowMs = BASE_NOW.getTime();

    const stored = storeReferralCode('wpc-test1234', {
      storage,
      writeCookie: (c) => cookiesWritten.push(c),
      isHttps: true,
      nowMs,
    });

    assert.ok(stored);
    assert.equal(stored.code, 'WPC-TEST1234');
    assert.equal(stored.expiresAt, nowMs + REFERRAL_TTL_SECONDS * 1000);
    assert.equal(cookiesWritten.length, 1);
    assert.ok(cookiesWritten[0].includes(`${REFERRAL_COOKIE_NAME}=WPC-TEST1234`));
    assert.ok(cookiesWritten[0].includes('Max-Age=2592000'));
    assert.ok(cookiesWritten[0].includes('SameSite=Lax'));
    assert.ok(cookiesWritten[0].includes('Path=/'));
    assert.ok(cookiesWritten[0].includes('; Secure'));

    const active = getActiveReferral({ storage, readCookie: () => '', nowMs: nowMs + 1000 });
    assert.equal(active?.code, 'WPC-TEST1234');
  });

  await test('referral tracking: invalid code never overwrites active referral', () => {
    const storage = createMemoryStorage();
    const cookiesWritten: string[] = [];
    const env = {
      storage,
      readCookie: () => '',
      writeCookie: (c: string) => {
        cookiesWritten.push(c);
      },
      isHttps: false,
      nowMs: BASE_NOW.getTime(),
    };

    storeReferralCode('PARTNER-01', env);
    const attempt = storeReferralCode('!!bad!!', env);
    assert.equal(attempt, null);
    const afterCapture = captureReferralFromLocation('?ref=!!bad!!', env);
    assert.equal(afterCapture?.code, 'PARTNER-01');
  });

  await test('referral tracking: cleans expired and malformed entries on read', () => {
    const storage = createMemoryStorage();
    const cookiesWritten: string[] = [];
    const startMs = BASE_NOW.getTime();

    storeReferralCode('WPC-EXPIRE99', {
      storage,
      writeCookie: (c) => cookiesWritten.push(c),
      isHttps: false,
      nowMs: startMs,
    });

    // Advance beyond 30 days
    const expiredRead = getActiveReferral({
      storage,
      readCookie: () => '',
      writeCookie: (c) => cookiesWritten.push(c),
      isHttps: false,
      nowMs: startMs + REFERRAL_TTL_SECONDS * 1000 + 1,
    });
    assert.equal(expiredRead, null);
    assert.equal(storage.getItem(REFERRAL_STORAGE_KEY), null);
    assert.ok(cookiesWritten[cookiesWritten.length - 1].includes('Max-Age=0'));

    // Malformed JSON payload cleaned automatically
    storage.setItem(REFERRAL_STORAGE_KEY, '{not-json');
    const badRead = getActiveReferral({
      storage,
      readCookie: () => '',
      writeCookie: (c) => cookiesWritten.push(c),
      isHttps: false,
      nowMs: startMs,
    });
    assert.equal(badRead, null);
    assert.equal(storage.getItem(REFERRAL_STORAGE_KEY), null);

    clearActiveReferral({
      storage,
      writeCookie: (c) => cookiesWritten.push(c),
      isHttps: false,
    });
  });

  await test('referral tracking: attaches active code cleanly without mutating payload', () => {
    const storage = createMemoryStorage();
    const env = {
      storage,
      readCookie: () => '',
      writeCookie: () => {},
      isHttps: false,
      nowMs: BASE_NOW.getTime(),
    };
    const basePayload = { clientName: 'Acme Studio', email: 'test@example.com' };
    const withoutRef = attachReferralToPayload(basePayload, env);
    assert.equal('referralCode' in withoutRef, false);

    storeReferralCode('WPC-FORM0001', env);
    const withRef = attachReferralToPayload(basePayload, env);
    assert.equal(withRef.referralCode, 'WPC-FORM0001');
    assert.equal('referralCode' in basePayload, false);
  });

  await test('referral tracking: SHA-256 UA hash returns 64-char hex without raw string', async () => {
    const ua = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0)';
    const hash = await hashUserAgent(ua);
    assert.ok(hash);
    assert.match(hash, /^[a-f0-9]{64}$/);
    assert.equal(hash.includes('Mozilla'), false);
    assert.equal(await hashUserAgent(''), null);
  });

  // --------------------------------------------------------------------------
  // 5. Supabase Client Config & Service Response Guards
  // --------------------------------------------------------------------------
  await test('supabase service: unconfigured environment fails cleanly with not_configured', async () => {
    const status = getAffiliateSupabaseConfigStatus();
    assert.equal(status.configured, false);
    assert.ok(status.missingVars.includes('VITE_SUPABASE_URL'));
    assert.ok(status.missingVars.includes('VITE_SUPABASE_ANON_KEY'));

    const service = createAffiliateService(null);
    await assert.rejects(
      () => service.getSettings(),
      (err: unknown) => err instanceof AffiliateServiceError && err.code === 'not_configured',
    );
  });

  await test('supabase service: runtime response shape validators accept valid & reject malformed', () => {
    assert.equal(assertRecordClickShape({ recorded: true, click_id: 'abc' }).recorded, true);
    assert.throws(() => assertRecordClickShape({ recorded: 'yes' }));

    assert.equal(
      assertCommissionResultShape({
        market: 'USD',
        project_amount: '1000.00',
        effective_tier: 'starter',
        effective_rate: '0.1000',
        commission_amount: '100.00',
      }).commission_amount,
      '100.00',
    );
    assert.throws(() => assertCommissionResultShape({ market: 'EUR' }));

    assert.equal(
      assertApproveReferralResultShape({
        referral: {
          id: '11111111-1111-1111-1111-111111111111',
          affiliate_id: '22222222-2222-2222-2222-222222222222',
          market: 'USD',
          status: 'approved',
          project_amount: '500.00',
        },
        ledger: { id: '33333333-3333-3333-3333-333333333333' },
        balance_after: '75.00',
        commission: {
          market: 'USD',
          project_amount: '500.00',
          effective_tier: 'rising',
          effective_rate: '0.1500',
          commission_amount: '75.00',
        },
      }).balance_after,
      '75.00',
    );
    assert.throws(() => assertApproveReferralResultShape({ referral: {} }));

    assert.equal(
      assertCompletePayoutResultShape({
        payout: {
          id: '44444444-4444-4444-4444-444444444444',
          affiliate_id: '22222222-2222-2222-2222-222222222222',
          currency: 'USD',
          status: 'paid',
          amount: '75.00',
        },
        ledger: { id: '55555555-5555-5555-5555-555555555555' },
        balance_after: '0.00',
        total_paid: '75.00',
      }).total_paid,
      '75.00',
    );
    assert.throws(() => assertCompletePayoutResultShape({}));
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
