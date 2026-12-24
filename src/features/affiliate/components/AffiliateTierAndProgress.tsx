/**
 * Affiliate Tier Experiences & Milestone Progress Trackers
 * Task: WPCP-P2.64-V01
 *
 * Renders four visually distinct experiences driven STRICTLY by the
 * authoritative commission tier returned from Supabase RPC:
 *   - Starter (10%): Neutral slate identity
 *   - Rising  (15%): Emerald/teal identity with achievement banner
 *   - Pro     (20%): Indigo/blue identity with priority partner highlight
 *   - Elite   (25%): Dark executive treatment with restrained gold accents
 *
 * Badges NEVER alter commission calculations independently.
 */

import { Award, Compass, Crown, Shield, TrendingUp } from 'lucide-react';
import { DEFAULT_AFFILIATE_SETTINGS } from '../commissionEngine';
import { formatRatePercent } from '../currency';
import { TIER_EXPERIENCE_MAP, clampPercent } from '../dashboardHelpers';
import type {
  AffiliateMarket,
  AffiliateSettings,
  AffiliateTier,
  CommissionCalculationResult,
} from '../types';

function TierIcon({ tier, className }: { tier: AffiliateTier; className?: string }) {
  switch (tier) {
    case 'elite':
      return <Crown className={className} aria-hidden="true" />;
    case 'pro':
      return <Award className={className} aria-hidden="true" />;
    case 'rising':
      return <TrendingUp className={className} aria-hidden="true" />;
    case 'starter':
    default:
      return <Compass className={className} aria-hidden="true" />;
  }
}

interface TierBannerProps {
  tier: AffiliateTier;
  market: AffiliateMarket;
  commission: CommissionCalculationResult | null;
  lifetimeApprovedCount: number;
}

export function AffiliateTierExperienceBanner({
  tier,
  market,
  commission,
  lifetimeApprovedCount,
}: TierBannerProps) {
  const meta = TIER_EXPERIENCE_MAP[tier];
  const effectiveRateLabel = commission
    ? formatRatePercent(commission.effective_rate)
    : meta.rateLabel;

  const wrapperClass =
    tier === 'elite'
      ? 'rounded-2xl border border-[#3a3320] bg-[#0b1822] text-[#f5f3ec] p-6 sm:p-7'
      : tier === 'pro'
      ? 'rounded-2xl border border-[#c7d2fe] bg-[#f4f6ff] text-[#1e293b] p-6 sm:p-7'
      : tier === 'rising'
      ? 'rounded-2xl border border-[#b6ded5] bg-[#f1faf7] text-[#143731] p-6 sm:p-7'
      : 'rounded-2xl border border-[#dde6eb] bg-white text-[#2e2e2e] p-6 sm:p-7';

  const iconBoxClass =
    tier === 'elite'
      ? 'bg-[#1f2933] border border-[#b8973a]/50 text-[#e4c76b]'
      : tier === 'pro'
      ? 'bg-[#e0e7ff] text-[#3730a3]'
      : tier === 'rising'
      ? 'bg-[#d5f0e8] text-[#0f766e]'
      : 'bg-[#eef3f6] text-[#475569]';

  const headingClass =
    tier === 'elite'
      ? 'text-[#f8f5eb]'
      : tier === 'pro'
      ? 'text-[#1e1b4b]'
      : tier === 'rising'
      ? 'text-[#0c4a42]'
      : 'text-[#003b4f]';

  const mutedClass =
    tier === 'elite'
      ? 'text-[#c2ccd4]'
      : tier === 'pro'
      ? 'text-[#475569]'
      : tier === 'rising'
      ? 'text-[#315d56]'
      : 'text-[#57626c]';

  const dividerClass =
    tier === 'elite'
      ? 'border-white/10'
      : tier === 'pro'
      ? 'border-[#c7d2fe]'
      : tier === 'rising'
      ? 'border-[#b6ded5]'
      : 'border-[#e9eff2]';

  return (
    <section aria-labelledby="affiliate-tier-heading" className={wrapperClass}>
      <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6">
        <div className="flex items-start gap-4">
          <div
            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${iconBoxClass}`}
          >
            <TierIcon tier={tier} className="h-6 w-6" />
          </div>
          <div className="space-y-1.5">
            <div className={`flex flex-wrap items-center gap-2 text-xs font-medium ${mutedClass}`}>
              <span>{market === 'BDT' ? 'Bangladesh (BDT)' : 'Global (USD)'} market</span>
              <span aria-hidden="true">·</span>
              <span>Authoritative tier</span>
              {commission?.lifetime_floor_tier && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>
                    Lifetime floor {formatRatePercent(commission.lifetime_floor_rate)} locked
                  </span>
                </>
              )}
              {commission?.override_rate && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>Admin override {formatRatePercent(commission.override_rate)}</span>
                </>
              )}
            </div>
            <h2
              id="affiliate-tier-heading"
              className={`text-xl sm:text-2xl font-semibold tracking-tight ${headingClass}`}
            >
              {meta.label} — <span className="font-mono tabular-nums">{effectiveRateLabel}</span>
            </h2>
            <p className={`text-sm max-w-2xl leading-relaxed ${mutedClass}`}>
              {meta.summary}
            </p>
          </div>
        </div>

        <div className="shrink-0 flex flex-col sm:flex-row lg:flex-col items-start lg:items-end gap-1.5 text-left lg:text-right">
          <span className={`text-xs ${mutedClass}`}>Effective Commission Rate</span>
          <span
            className={`text-3xl font-semibold font-mono tabular-nums leading-none ${
              tier === 'elite' ? 'text-[#e4c76b]' : headingClass
            }`}
          >
            {effectiveRateLabel}
          </span>
          <span className={`text-xs font-mono tabular-nums ${mutedClass}`}>
            {lifetimeApprovedCount} lifetime approved
          </span>
        </div>
      </div>

      <div className={`mt-5 pt-5 border-t ${dividerClass} grid grid-cols-1 md:grid-cols-3 gap-4`}>
        {meta.highlights.map((item) => (
          <p key={item} className={`text-xs sm:text-sm leading-relaxed ${mutedClass}`}>
            {item}
          </p>
        ))}
      </div>

      <p className={`mt-4 text-xs flex items-center gap-2 ${mutedClass}`}>
        <Shield className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>
          {meta.qualificationRule} Tier identity reflects the server calculation and never modifies commission independently.
        </span>
      </p>
    </section>
  );
}

interface ProgressRowProps {
  label: string;
  sublabel: string;
  current: number;
  target: number;
  barColorClass: string;
  isDark: boolean;
}

function ProgressRow({
  label,
  sublabel,
  current,
  target,
  barColorClass,
  isDark,
}: ProgressRowProps) {
  const pct = clampPercent(current, target);
  const remaining = Math.max(0, target - current);
  const reached = current >= target;

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="space-y-0.5">
          <p className={`text-sm font-semibold ${isDark ? 'text-[#f5f3ec]' : 'text-[#003b4f]'}`}>
            {label}
          </p>
          <p className={`text-xs ${isDark ? 'text-[#b5c2cc]' : 'text-[#57626c]'}`}>
            {sublabel}
          </p>
        </div>
        <div className={`text-xs font-mono tabular-nums ${isDark ? 'text-[#d9e1e8]' : 'text-[#2e2e2e]'}`}>
          {current} / {target} · {reached ? 'Reached' : `${remaining} remaining`}
        </div>
      </div>

      <div
        role="progressbar"
        aria-valuenow={Math.min(current, target)}
        aria-valuemin={0}
        aria-valuemax={target}
        aria-label={label}
        className={`h-2 w-full overflow-hidden rounded-full ${
          isDark ? 'bg-white/10' : 'bg-[#e7eff3]'
        }`}
      >
        <div
          className={`h-full rounded-full transition-[width] duration-300 ${barColorClass}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

interface MilestoneTrackersProps {
  tier: AffiliateTier;
  market: AffiliateMarket;
  settings: AffiliateSettings | null;
  commission: CommissionCalculationResult | null;
  lifetimeApprovedCount: number;
}

export function AffiliateMilestoneTrackers({
  tier,
  market,
  settings,
  commission,
  lifetimeApprovedCount,
}: MilestoneTrackersProps) {
  const cfg = settings ?? DEFAULT_AFFILIATE_SETTINGS;
  const isDark = tier === 'elite';

  const r30 = commission?.rolling_30_count ?? 0;
  const r60 = commission?.rolling_60_count ?? 0;
  const r90 = commission?.rolling_90_count ?? 0;
  const lifetime = commission?.lifetime_approved_count ?? lifetimeApprovedCount;

  const risingTarget = market === 'BDT' ? cfg.threshold_rising_bdt_30d : cfg.threshold_rising_usd_30d;
  const proTarget = market === 'BDT' ? cfg.threshold_pro_bdt_60d : cfg.threshold_pro_usd_60d;
  const eliteTarget = market === 'BDT' ? cfg.threshold_elite_bdt_90d : cfg.threshold_elite_usd_90d;

  const floor1Target = cfg.lifetime_floor_tier1_referrals;
  const floor2Target = cfg.lifetime_floor_tier2_referrals;

  const barPrimary =
    tier === 'elite'
      ? 'bg-[#d4af37]'
      : tier === 'pro'
      ? 'bg-[#4f46e5]'
      : tier === 'rising'
      ? 'bg-[#0f766e]'
      : 'bg-[#00749c]';

  const barFloor = isDark ? 'bg-[#56b8c9]' : 'bg-[#003b4f]';

  return (
    <section
      aria-labelledby="affiliate-milestones-heading"
      className={`rounded-2xl border p-6 space-y-6 ${
        isDark
          ? 'border-[#273845] bg-[#0f1f2b] text-[#f5f3ec]'
          : 'border-[#dde6eb] bg-white text-[#2e2e2e]'
      }`}
    >
      <div className="space-y-1">
        <h3
          id="affiliate-milestones-heading"
          className={`text-base font-semibold ${isDark ? 'text-[#f8f5eb]' : 'text-[#003b4f]'}`}
        >
          Tier Progress & Lifetime Floors
        </h3>
        <p className={`text-xs sm:text-sm ${isDark ? 'text-[#b5c2cc]' : 'text-[#57626c]'}`}>
          Rolling windows measure the exact past 30, 60, and 90 days dynamically with no calendar-month resets. Only approved referrals count — draft and pending deals never advance progress.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="space-y-5">
          <p className={`text-xs font-semibold ${isDark ? 'text-[#e4c76b]' : 'text-[#00749c]'}`}>
            Rolling qualification ({market})
          </p>
          <ProgressRow
            label={`Rising — ${formatRatePercent(cfg.rate_rising)}`}
            sublabel={`Rolling ${cfg.rolling_window_rising_days}-day lookback (${market})`}
            current={r30}
            target={risingTarget}
            barColorClass={barPrimary}
            isDark={isDark}
          />
          <ProgressRow
            label={`Pro — ${formatRatePercent(cfg.rate_pro)}`}
            sublabel={`Rolling ${cfg.rolling_window_pro_days}-day lookback (${market})`}
            current={r60}
            target={proTarget}
            barColorClass={barPrimary}
            isDark={isDark}
          />
          <ProgressRow
            label={`Elite — ${formatRatePercent(cfg.rate_elite)}`}
            sublabel={`Rolling ${cfg.rolling_window_elite_days}-day lookback (${market})`}
            current={r90}
            target={eliteTarget}
            barColorClass={barPrimary}
            isDark={isDark}
          />
        </div>

        <div className="space-y-5">
          <p className={`text-xs font-semibold ${isDark ? 'text-[#7fd3e3]' : 'text-[#003b4f]'}`}>
            Permanent lifetime floors (all markets)
          </p>
          <ProgressRow
            label={`Permanent ${formatRatePercent(cfg.lifetime_floor_tier1_rate)} floor`}
            sublabel="Never drops below this rate once earned"
            current={lifetime}
            target={floor1Target}
            barColorClass={barFloor}
            isDark={isDark}
          />
          <ProgressRow
            label={`Permanent ${formatRatePercent(cfg.lifetime_floor_tier2_rate)} floor`}
            sublabel="Retains 20% minimum forever regardless of rolling volume"
            current={lifetime}
            target={floor2Target}
            barColorClass={barFloor}
            isDark={isDark}
          />
        </div>
      </div>
    </section>
  );
}
