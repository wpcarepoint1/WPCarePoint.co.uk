/**
 * Affiliate Dashboard Overview — Referral Link Bar, 6 KPI Cards, Earnings & Activity
 * Task: WPCP-P2.64-V01
 *
 * Strictly displays real Supabase metrics. Zero fabricated stats or sample rows.
 * Distinctly adapts KPI grid for Pro (split layout) and Elite (dark executive).
 */

import { useState } from 'react';
import { Check, Copy, Share2 } from 'lucide-react';
import { formatAffiliateCurrency } from '../currency';
import {
  buildAffiliateReferralUrl,
  formatShortDate,
  type ActivityFeedItem,
  type AffiliateDashboardMetrics,
} from '../dashboardHelpers';
import type { AffiliateProfile, AffiliateTier } from '../types';

interface OverviewSectionProps {
  profile: AffiliateProfile;
  tier: AffiliateTier;
  metrics: AffiliateDashboardMetrics;
  recentActivity: ActivityFeedItem[];
  onGoToDealForm: () => void;
  onGoToWithdrawals: () => void;
}

interface KpiCardData {
  label: string;
  value: string;
  note: string;
  emphasized?: boolean;
}

export function AffiliateOverviewSection({
  profile,
  tier,
  metrics,
  recentActivity,
  onGoToDealForm,
  onGoToWithdrawals,
}: OverviewSectionProps) {
  const [copied, setCopied] = useState(false);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);
  const isDark = tier === 'elite';

  const referralUrl = buildAffiliateReferralUrl(profile.referral_code);

  const handleCopy = async () => {
    if (!referralUrl) return;
    try {
      await navigator.clipboard.writeText(referralUrl);
      setCopied(true);
      setShareFeedback('Referral link copied to clipboard.');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setShareFeedback('Copy failed — select and copy the URL manually.');
    }
  };

  const handleShare = async () => {
    if (!referralUrl) return;
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: 'WPCarePoint WordPress & Care Partner',
          text: 'Explore WPCarePoint UK WordPress development, speed optimisation, and website care services.',
          url: referralUrl,
        });
        setShareFeedback('Referral link shared.');
        return;
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') {
          return;
        }
      }
    }
    await handleCopy();
  };

  const kpis: KpiCardData[] = [
    {
      label: 'Total Referral Clicks',
      value: String(metrics.totalClicks),
      note: 'All recorded privacy-safe visits',
    },
    {
      label: 'Draft Commissions',
      value: formatAffiliateCurrency(metrics.draftCommissionEstimate, metrics.market),
      note: `${metrics.draftCount} draft · not earned or withdrawable`,
    },
    {
      label: 'Pending / Under Review',
      value: String(metrics.pendingCount),
      note: 'Awaiting admin verification',
    },
    {
      label: 'Approved Available Balance',
      value: formatAffiliateCurrency(metrics.approvedAvailableBalance, metrics.market),
      note: `Min ${formatAffiliateCurrency(metrics.withdrawalMinimum, metrics.market)} to withdraw`,
      emphasized: true,
    },
    {
      label: 'Total Paid Out',
      value: formatAffiliateCurrency(metrics.totalPaidOut, metrics.market),
      note: `${metrics.paidPayoutCountInMarket} paid in ${metrics.market}`,
    },
    {
      label: 'Lifetime Approved Referrals',
      value: String(metrics.lifetimeApprovedReferrals),
      note: 'All markets combined',
    },
  ];

  const cardSurface = isDark
    ? 'rounded-2xl border border-[#273845] bg-[#0f1f2b] p-5'
    : 'rounded-2xl border border-[#dde6eb] bg-white p-5';

  const labelTone = isDark ? 'text-[#b5c2cc]' : 'text-[#57626c]';
  const valueTone = isDark ? 'text-[#f8f5eb]' : 'text-[#003b4f]';
  const emphasizedTone =
    tier === 'elite'
      ? 'text-[#e4c76b]'
      : tier === 'pro'
      ? 'text-[#3730a3]'
      : tier === 'rising'
      ? 'text-[#0f766e]'
      : 'text-[#00749c]';

  return (
    <div className="space-y-6">
      {/* Referral Link & Activation Bar */}
      <section
        aria-labelledby="affiliate-link-heading"
        className={`rounded-2xl border p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 ${
          isDark
            ? 'border-[#273845] bg-[#0f1f2b] text-[#f5f3ec]'
            : 'border-[#dde6eb] bg-white text-[#2e2e2e]'
        }`}
      >
        <div className="space-y-1.5 min-w-0 flex-1">
          <div className={`flex flex-wrap items-center gap-2 text-xs ${labelTone}`}>
            <span id="affiliate-link-heading" className="font-semibold">
              Your referral URL
            </span>
            <span aria-hidden="true">·</span>
            <span>Code {profile.referral_code}</span>
            <span aria-hidden="true">·</span>
            <span
              className={
                profile.is_active
                  ? isDark
                    ? 'text-[#7fd3e3]'
                    : 'text-[#0f766e]'
                  : 'text-[#b45309]'
              }
            >
              {profile.is_active ? 'Active' : 'Inactive (submissions paused)'}
            </span>
          </div>
          <p
            className={`text-sm font-mono break-all select-all ${
              isDark ? 'text-[#f8f5eb]' : 'text-[#003b4f]'
            }`}
          >
            {referralUrl || 'Referral code unavailable'}
          </p>
          {shareFeedback && (
            <p role="status" className={`text-xs ${labelTone}`}>
              {shareFeedback}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => void handleCopy()}
            className={`inline-flex items-center gap-2 min-h-[40px] px-4 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] ${
              isDark
                ? 'bg-[#d4af37] text-[#0b1822] hover:bg-[#e4c76b]'
                : 'bg-[#00749c] text-white hover:bg-[#00b2d4] hover:text-[#003b4f]'
            }`}
          >
            {copied ? (
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{copied ? 'Copied' : 'Copy Link'}</span>
          </button>

          <button
            type="button"
            onClick={() => void handleShare()}
            className={`inline-flex items-center gap-2 min-h-[40px] px-4 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] ${
              isDark
                ? 'border-white/20 text-[#f5f3ec] hover:bg-white/10'
                : 'border-[#b9ccd6] text-[#003b4f] hover:bg-[#f7f9fa]'
            }`}
          >
            <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Share</span>
          </button>
        </div>
      </section>

      {/* Six KPI Cards — Pro uses a split 2+4 executive grid */}
      {tier === 'pro' ? (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
          <div className="xl:col-span-5 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-1 gap-4">
            {[kpis[3], kpis[4]].map((kpi) => (
              <div
                key={kpi.label}
                className="rounded-2xl border border-[#c7d2fe] bg-[#f4f6ff] p-6 space-y-2"
              >
                <p className="text-xs font-medium text-[#475569]">{kpi.label}</p>
                <p
                  className={`text-3xl font-semibold font-mono tabular-nums tracking-tight ${
                    kpi.emphasized ? 'text-[#3730a3]' : 'text-[#1e1b4b]'
                  }`}
                >
                  {kpi.value}
                </p>
                <p className="text-xs text-[#57626c]">{kpi.note}</p>
              </div>
            ))}
          </div>
          <div className="xl:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[kpis[0], kpis[1], kpis[2], kpis[5]].map((kpi) => (
              <div key={kpi.label} className={cardSurface + ' space-y-2'}>
                <p className={`text-xs font-medium ${labelTone}`}>{kpi.label}</p>
                <p className={`text-2xl font-semibold font-mono tabular-nums tracking-tight ${valueTone}`}>
                  {kpi.value}
                </p>
                <p className={`text-xs ${labelTone}`}>{kpi.note}</p>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {kpis.map((kpi) => (
            <div key={kpi.label} className={cardSurface + ' space-y-2'}>
              <p className={`text-xs font-medium ${labelTone}`}>{kpi.label}</p>
              <p
                className={`text-2xl font-semibold font-mono tabular-nums tracking-tight ${
                  kpi.emphasized ? emphasizedTone : valueTone
                }`}
              >
                {kpi.value}
              </p>
              <p className={`text-xs ${labelTone}`}>{kpi.note}</p>
            </div>
          ))}
        </div>
      )}

      {/* Compact Earnings Breakdown & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section
          aria-labelledby="affiliate-breakdown-heading"
          className={`lg:col-span-5 rounded-2xl border p-6 space-y-4 ${
            isDark
              ? 'border-[#273845] bg-[#0f1f2b] text-[#f5f3ec]'
              : 'border-[#dde6eb] bg-white text-[#2e2e2e]'
          }`}
        >
          <div className="flex items-center justify-between gap-3">
            <h3
              id="affiliate-breakdown-heading"
              className={`text-base font-semibold ${valueTone}`}
            >
              {metrics.market} Earnings Summary
            </h3>
            <span className={`text-xs ${labelTone}`}>
              {metrics.market === 'BDT' ? '৳ Taka' : '$ USD'}
            </span>
          </div>

          <dl className="divide-y divide-[#e9eff2]/20 text-sm">
            <div className="py-2.5 flex items-center justify-between gap-4">
              <dt className={labelTone}>Approved available</dt>
              <dd className={`font-mono tabular-nums font-medium ${valueTone}`}>
                {formatAffiliateCurrency(metrics.approvedAvailableBalance, metrics.market)}
              </dd>
            </div>
            <div className="py-2.5 flex items-center justify-between gap-4">
              <dt className={labelTone}>Reserved by open requests</dt>
              <dd className={`font-mono tabular-nums ${labelTone}`}>
                {formatAffiliateCurrency(metrics.reservedPendingPayouts, metrics.market)}
              </dd>
            </div>
            <div className="py-2.5 flex items-center justify-between gap-4">
              <dt className={labelTone}>Eligible to request now</dt>
              <dd className={`font-mono tabular-nums font-semibold ${emphasizedTone}`}>
                {formatAffiliateCurrency(metrics.unreservedRequestableBalance, metrics.market)}
              </dd>
            </div>
            <div className="py-2.5 flex items-center justify-between gap-4">
              <dt className={labelTone}>Total paid out</dt>
              <dd className={`font-mono tabular-nums ${valueTone}`}>
                {formatAffiliateCurrency(metrics.totalPaidOut, metrics.market)}
              </dd>
            </div>
            <div className="py-2.5 flex items-center justify-between gap-4">
              <dt className={labelTone}>Draft estimate (unearned)</dt>
              <dd className={`font-mono tabular-nums ${labelTone}`}>
                {formatAffiliateCurrency(metrics.draftCommissionEstimate, metrics.market)}
              </dd>
            </div>
          </dl>

          <div className="pt-2 flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={onGoToDealForm}
              className={`min-h-[40px] px-4 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] ${
                isDark
                  ? 'bg-[#d4af37] text-[#0b1822] hover:bg-[#e4c76b]'
                  : 'bg-[#00749c] text-white hover:bg-[#00b2d4] hover:text-[#003b4f]'
              }`}
            >
              Submit Draft Deal
            </button>
            <button
              type="button"
              onClick={onGoToWithdrawals}
              className={`min-h-[40px] px-4 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] ${
                isDark
                  ? 'border-white/20 text-[#f5f3ec] hover:bg-white/10'
                  : 'border-[#b9ccd6] text-[#003b4f] hover:bg-[#f7f9fa]'
              }`}
            >
              Request Withdrawal
            </button>
          </div>
        </section>

        <section
          aria-labelledby="affiliate-activity-heading"
          className={`lg:col-span-7 rounded-2xl border p-6 space-y-4 ${
            isDark
              ? 'border-[#273845] bg-[#0f1f2b] text-[#f5f3ec]'
              : 'border-[#dde6eb] bg-white text-[#2e2e2e]'
          }`}
        >
          <div className="flex items-center justify-between gap-3">
            <h3
              id="affiliate-activity-heading"
              className={`text-base font-semibold ${valueTone}`}
            >
              Recent Activity ({metrics.market})
            </h3>
            <span className={`text-xs ${labelTone}`}>Live account records</span>
          </div>

          {recentActivity.length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <p className={`text-sm font-medium ${valueTone}`}>
                No {metrics.market} activity recorded yet
              </p>
              <p className={`text-xs ${labelTone}`}>
                Share your referral link or submit your first draft client deal to start tracking activity.
              </p>
            </div>
          ) : (
            <ul className={`divide-y ${isDark ? 'divide-white/10' : 'divide-[#e9eff2]'}`}>
              {recentActivity.map((item) => (
                <li
                  key={item.id}
                  className="py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5"
                >
                  <div className="min-w-0">
                    <p className={`text-sm font-medium truncate ${valueTone}`}>
                      {item.title}
                    </p>
                    <p className={`text-xs ${labelTone}`}>
                      {item.subtitle} · {formatShortDate(item.timestamp)}
                    </p>
                  </div>
                  <div className="shrink-0 sm:text-right">
                    {item.amountLabel && (
                      <p className={`text-sm font-mono tabular-nums font-medium ${valueTone}`}>
                        {item.amountLabel}
                      </p>
                    )}
                    <p className={`text-xs ${labelTone}`}>{item.statusLabel}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
