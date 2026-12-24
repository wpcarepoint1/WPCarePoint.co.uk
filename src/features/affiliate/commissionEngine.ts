/**
 * WPCarePoint Affiliate Partner Programme — Commission Engine Preview Helpers
 * Task: WPCP-P2.63-V01
 *
 * Mirrors PostgreSQL `public.affiliate_calculate_commission` rule-for-rule for
 * deterministic client-side previews and unit tests.
 *
 * IMPORTANT: The PostgreSQL RPC is ALWAYS the sole authoritative source for
 * approval amounts and ledger entries. Every result returned here carries
 * `is_preview_only: true`.
 */

import {
  formatRateScaled,
  multiplyAmountByRate,
  normaliseAmount,
  rateToScaled,
  toMinorUnits,
} from './currency';
import type {
  AffiliateMarket,
  AffiliateProfile,
  AffiliateReferral,
  AffiliateSettings,
  AffiliateTier,
  CommissionCalculationResult,
  LifetimeFloorMilestone,
  NextMilestoneInfo,
  NumericValue,
} from './types';

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Default seeded settings matching supabase/migrations/20261224000100_*.sql.
 */
export const DEFAULT_AFFILIATE_SETTINGS: Omit<
  AffiliateSettings,
  'id' | 'updated_by' | 'created_at' | 'updated_at'
> = {
  singleton_key: 'default',
  programme_active: true,
  min_withdrawal_bdt: '1000.00',
  min_withdrawal_usd: '50.00',
  rate_starter: '0.1000',
  rate_rising: '0.1500',
  rate_pro: '0.2000',
  rate_elite: '0.2500',
  rolling_window_rising_days: 30,
  rolling_window_pro_days: 60,
  rolling_window_elite_days: 90,
  threshold_rising_bdt_30d: 3,
  threshold_pro_bdt_60d: 6,
  threshold_elite_bdt_90d: 10,
  threshold_rising_usd_30d: 2,
  threshold_pro_usd_60d: 5,
  threshold_elite_usd_90d: 8,
  lifetime_floor_tier1_referrals: 50,
  lifetime_floor_tier1_rate: '0.1500',
  lifetime_floor_tier2_referrals: 80,
  lifetime_floor_tier2_rate: '0.2000',
  referral_attribution_seconds: 2592000,
};

export type CommissionSettingsInput = Pick<
  AffiliateSettings,
  | 'rate_starter'
  | 'rate_rising'
  | 'rate_pro'
  | 'rate_elite'
  | 'rolling_window_rising_days'
  | 'rolling_window_pro_days'
  | 'rolling_window_elite_days'
  | 'threshold_rising_bdt_30d'
  | 'threshold_pro_bdt_60d'
  | 'threshold_elite_bdt_90d'
  | 'threshold_rising_usd_30d'
  | 'threshold_pro_usd_60d'
  | 'threshold_elite_usd_90d'
  | 'lifetime_floor_tier1_referrals'
  | 'lifetime_floor_tier1_rate'
  | 'lifetime_floor_tier2_referrals'
  | 'lifetime_floor_tier2_rate'
>;

export type CommissionAffiliateInput = Pick<
  AffiliateProfile,
  'lifetime_approved_referrals' | 'tier_override' | 'rate_override' | 'override_expires_at'
>;

export type CommissionReferralInput = Pick<
  AffiliateReferral,
  'status' | 'market' | 'approved_at'
>;

export interface CalculateCommissionPreviewInput {
  settings?: CommissionSettingsInput;
  affiliate: CommissionAffiliateInput;
  referrals: ReadonlyArray<CommissionReferralInput>;
  projectAmount: NumericValue;
  market: AffiliateMarket;
  /** Optional evaluation timestamp (defaults to current time; no calendar-month resets). */
  now?: Date;
}

function tierToScaledRate(tier: AffiliateTier, settings: CommissionSettingsInput): bigint {
  switch (tier) {
    case 'elite':
      return rateToScaled(settings.rate_elite);
    case 'pro':
      return rateToScaled(settings.rate_pro);
    case 'rising':
      return rateToScaled(settings.rate_rising);
    case 'starter':
    default:
      return rateToScaled(settings.rate_starter);
  }
}

function maxBigInt(...values: bigint[]): bigint {
  let max = values[0];
  for (let i = 1; i < values.length; i += 1) {
    if (values[i] > max) {
      max = values[i];
    }
  }
  return max;
}

/**
 * Calculates a commission preview matching `public.affiliate_calculate_commission`.
 *
 * Rules:
 *   1. Dynamic rolling 30/60/90 day windows strictly relative to `now` (no calendar-month resets).
 *   2. Counts ONLY `status === 'approved'` referrals with a non-null `approved_at`.
 *   3. Rolling qualification thresholds are tracked separately for BDT and USD.
 *   4. Permanent lifetime floors (default: 50 -> 15%, 80 -> 20%) apply across ALL markets.
 *   5. Active admin override is respected ONLY when unexpired and NEVER lowers a lifetime floor.
 *   6. Effective rate = max(rolling_tier_rate, lifetime_floor_rate, active_override_rate).
 */
export function calculateAffiliateCommissionPreview(
  input: CalculateCommissionPreviewInput,
): CommissionCalculationResult {
  const settings = input.settings ?? DEFAULT_AFFILIATE_SETTINGS;
  const market = input.market;
  if (market !== 'BDT' && market !== 'USD') {
    throw new Error(`Invalid market "${String(market)}". Must be BDT or USD.`);
  }

  if (toMinorUnits(input.projectAmount) <= 0n) {
    throw new Error('Project amount must be greater than zero.');
  }

  const normalizedAmount = normaliseAmount(input.projectAmount);
  const nowDate = input.now ?? new Date();
  const nowMs = nowDate.getTime();

  const risingCutoffMs = nowMs - settings.rolling_window_rising_days * DAY_MS;
  const proCutoffMs = nowMs - settings.rolling_window_pro_days * DAY_MS;
  const eliteCutoffMs = nowMs - settings.rolling_window_elite_days * DAY_MS;

  let rolling30 = 0;
  let rolling60 = 0;
  let rolling90 = 0;
  let approvedAllMarkets = 0;

  for (const ref of input.referrals) {
    if (ref.status !== 'approved') {
      continue;
    }
    approvedAllMarkets += 1;

    if (ref.market !== market || !ref.approved_at) {
      continue;
    }

    const approvedMs = Date.parse(ref.approved_at);
    if (!Number.isFinite(approvedMs) || approvedMs > nowMs) {
      continue;
    }

    if (approvedMs >= risingCutoffMs) {
      rolling30 += 1;
    }
    if (approvedMs >= proCutoffMs) {
      rolling60 += 1;
    }
    if (approvedMs >= eliteCutoffMs) {
      rolling90 += 1;
    }
  }

  const lifetimeCount = Math.max(input.affiliate.lifetime_approved_referrals, approvedAllMarkets);

  const risingThreshold = market === 'BDT'
    ? settings.threshold_rising_bdt_30d
    : settings.threshold_rising_usd_30d;
  const proThreshold = market === 'BDT'
    ? settings.threshold_pro_bdt_60d
    : settings.threshold_pro_usd_60d;
  const eliteThreshold = market === 'BDT'
    ? settings.threshold_elite_bdt_90d
    : settings.threshold_elite_usd_90d;

  const rateStarter = rateToScaled(settings.rate_starter);
  const rateRising = rateToScaled(settings.rate_rising);
  const ratePro = rateToScaled(settings.rate_pro);
  const rateElite = rateToScaled(settings.rate_elite);

  let rollingTier: AffiliateTier = 'starter';
  let rollingRateScaled = rateStarter;
  if (rolling90 >= eliteThreshold) {
    rollingTier = 'elite';
    rollingRateScaled = rateElite;
  } else if (rolling60 >= proThreshold) {
    rollingTier = 'pro';
    rollingRateScaled = ratePro;
  } else if (rolling30 >= risingThreshold) {
    rollingTier = 'rising';
    rollingRateScaled = rateRising;
  }

  // Permanent lifetime floors
  const floor1Rate = rateToScaled(settings.lifetime_floor_tier1_rate);
  const floor2Rate = rateToScaled(settings.lifetime_floor_tier2_rate);
  let floorTier: AffiliateTier | null = null;
  let floorRateScaled = 0n;
  if (lifetimeCount >= settings.lifetime_floor_tier2_referrals) {
    floorTier = 'pro';
    floorRateScaled = floor2Rate;
  } else if (lifetimeCount >= settings.lifetime_floor_tier1_referrals) {
    floorTier = 'rising';
    floorRateScaled = floor1Rate;
  }

  // Admin override (unexpired only, cannot lower earned lifetime floor)
  const hasOverrideFields =
    input.affiliate.tier_override !== null || input.affiliate.rate_override !== null;
  const overrideExpiresMs = input.affiliate.override_expires_at
    ? Date.parse(input.affiliate.override_expires_at)
    : null;
  const overrideActive =
    hasOverrideFields &&
    (overrideExpiresMs === null || (Number.isFinite(overrideExpiresMs) && overrideExpiresMs > nowMs));

  let overrideTier: AffiliateTier | null = null;
  let overrideRateScaled = 0n;
  if (overrideActive) {
    overrideTier = input.affiliate.tier_override;
    const explicitRateScaled = input.affiliate.rate_override !== null
      ? rateToScaled(input.affiliate.rate_override)
      : 0n;
    const tierDerivedScaled = input.affiliate.tier_override !== null
      ? tierToScaledRate(input.affiliate.tier_override, settings)
      : 0n;
    overrideRateScaled = maxBigInt(explicitRateScaled, tierDerivedScaled);
  }

  const effectiveRateScaled = maxBigInt(rollingRateScaled, floorRateScaled, overrideRateScaled);

  let effectiveTier: AffiliateTier = 'starter';
  if (effectiveRateScaled >= rateElite) {
    effectiveTier = 'elite';
  } else if (effectiveRateScaled >= ratePro) {
    effectiveTier = 'pro';
  } else if (effectiveRateScaled >= rateRising) {
    effectiveTier = 'rising';
  }

  const effectiveRateStr = formatRateScaled(effectiveRateScaled);
  const commissionAmount = multiplyAmountByRate(normalizedAmount, effectiveRateStr);

  let nextMilestone: NextMilestoneInfo | null = null;
  if (effectiveTier === 'starter') {
    const floorNext: LifetimeFloorMilestone = {
      referrals_required: settings.lifetime_floor_tier1_referrals,
      rate: formatRateScaled(floor1Rate),
      remaining: Math.max(0, settings.lifetime_floor_tier1_referrals - lifetimeCount),
    };
    nextMilestone = {
      target_tier: 'rising',
      target_rate: formatRateScaled(rateRising),
      window_days: settings.rolling_window_rising_days,
      current_count: rolling30,
      required_count: risingThreshold,
      remaining: Math.max(0, risingThreshold - rolling30),
      lifetime_floor_next: floorNext,
    };
  } else if (effectiveTier === 'rising') {
    const needFloor1 = lifetimeCount < settings.lifetime_floor_tier1_referrals;
    const req = needFloor1
      ? settings.lifetime_floor_tier1_referrals
      : settings.lifetime_floor_tier2_referrals;
    const floorNext: LifetimeFloorMilestone = {
      referrals_required: req,
      rate: formatRateScaled(needFloor1 ? floor1Rate : floor2Rate),
      remaining: Math.max(0, req - lifetimeCount),
    };
    nextMilestone = {
      target_tier: 'pro',
      target_rate: formatRateScaled(ratePro),
      window_days: settings.rolling_window_pro_days,
      current_count: rolling60,
      required_count: proThreshold,
      remaining: Math.max(0, proThreshold - rolling60),
      lifetime_floor_next: floorNext,
    };
  } else if (effectiveTier === 'pro') {
    const floorNext: LifetimeFloorMilestone | null =
      lifetimeCount < settings.lifetime_floor_tier2_referrals
        ? {
            referrals_required: settings.lifetime_floor_tier2_referrals,
            rate: formatRateScaled(floor2Rate),
            remaining: Math.max(0, settings.lifetime_floor_tier2_referrals - lifetimeCount),
          }
        : null;
    nextMilestone = {
      target_tier: 'elite',
      target_rate: formatRateScaled(rateElite),
      window_days: settings.rolling_window_elite_days,
      current_count: rolling90,
      required_count: eliteThreshold,
      remaining: Math.max(0, eliteThreshold - rolling90),
      lifetime_floor_next: floorNext,
    };
  }

  return {
    market,
    project_amount: normalizedAmount,
    rolling_tier: rollingTier,
    rolling_tier_rate: formatRateScaled(rollingRateScaled),
    lifetime_floor_tier: floorTier,
    lifetime_floor_rate: formatRateScaled(floorRateScaled),
    override_tier: overrideTier,
    override_rate: overrideActive ? formatRateScaled(overrideRateScaled) : null,
    effective_tier: effectiveTier,
    effective_rate: effectiveRateStr,
    commission_amount: commissionAmount,
    rolling_30_count: rolling30,
    rolling_60_count: rolling60,
    rolling_90_count: rolling90,
    lifetime_approved_count: lifetimeCount,
    next_milestone: nextMilestone,
    calculated_at: nowDate.toISOString(),
    is_preview_only: true,
  };
}
