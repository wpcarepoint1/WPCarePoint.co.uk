/**
 * WPCarePoint Unified Account — Unlocked Affiliate Entitlement Panel
 * Task: WPCP-P2.67-V01
 *
 * Embedded directly INSIDE the single unified /account/ User Dashboard once
 * server-verified customer_get_my_affiliate_status() confirms:
 *   status === 'approved' && can_access_dashboard === true && affiliate.is_active === true
 *
 * Reuses ALL existing P2.64 dashboard UI modules and P2.63 financial logic
 * with zero duplication and NO standalone sidebar/auth shell.
 */

import { useMemo, useState } from 'react';
import {
  Activity,
  AlertCircle,
  BookOpen,
  Calculator,
  History,
  LayoutDashboard,
  RefreshCw,
  Wallet,
} from 'lucide-react';
import { AffiliateAttributionInsights } from './AffiliateAttributionInsights';
import { AffiliateRulesSummary } from '../../affiliate/components/AffiliateAuthAndOnboarding';
import { AffiliateDealCalculator } from '../../affiliate/components/AffiliateDealCalculator';
import { AffiliateHistoryTables } from '../../affiliate/components/AffiliateHistoryTables';
import { AffiliateOverviewSection } from '../../affiliate/components/AffiliateOverviewSection';
import {
  AffiliateMilestoneTrackers,
  AffiliateTierExperienceBanner,
} from '../../affiliate/components/AffiliateTierAndProgress';
import { AffiliateWithdrawalPanel } from '../../affiliate/components/AffiliateWithdrawalPanel';
import { calculateAffiliateCommissionPreview } from '../../affiliate/commissionEngine';
import {
  buildRecentActivityFeed,
  computeDashboardMetrics,
  readSavedMarketPreference,
  saveMarketPreference,
} from '../../affiliate/dashboardHelpers';
import { useAffiliateDashboard } from '../../affiliate/useAffiliateDashboard';
import type { AffiliateMarket } from '../../affiliate/types';

type PartnerSubTab = 'overview' | 'attribution' | 'submit' | 'history' | 'withdrawals' | 'rules';

const PARTNER_TABS: ReadonlyArray<{
  id: PartnerSubTab;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'attribution', label: 'Attribution', icon: Activity },
  { id: 'submit', label: 'Submit Deal', icon: Calculator },
  { id: 'history', label: 'History', icon: History },
  { id: 'withdrawals', label: 'Withdrawals', icon: Wallet },
  { id: 'rules', label: 'Rules', icon: BookOpen },
];

export function AccountAffiliateUnlockedPanel() {
  const {
    viewState,
    data,
    errorMessage,
    refreshing,
    refresh,
    reload,
    submitDraftReferral,
    requestPayout,
  } = useAffiliateDashboard();

  const [subTab, setSubTab] = useState<PartnerSubTab>('overview');
  const [market, setMarket] = useState<AffiliateMarket>(() =>
    readSavedMarketPreference(),
  );

  const handleMarketChange = (next: AffiliateMarket) => {
    setMarket(next);
    saveMarketPreference(next);
  };

  const authoritativeCommission = useMemo(() => {
    const rpcCalc = data.commissionByMarket[market];
    if (rpcCalc) return rpcCalc;
    if (!data.profile) return null;
    return calculateAffiliateCommissionPreview({
      settings: data.settings ?? undefined,
      affiliate: data.profile,
      referrals: data.referrals,
      projectAmount: '100.00',
      market,
    });
  }, [data.commissionByMarket, data.profile, data.settings, data.referrals, market]);

  const effectiveTier = authoritativeCommission?.effective_tier ?? 'starter';

  const metrics = useMemo(
    () =>
      computeDashboardMetrics({
        profile: data.profile,
        settings: data.settings,
        clicks: data.clicks,
        referrals: data.referrals,
        payouts: data.payouts,
        market,
      }),
    [data.profile, data.settings, data.clicks, data.referrals, data.payouts, market],
  );

  const recentActivity = useMemo(
    () =>
      buildRecentActivityFeed({
        clicks: data.clicks,
        referrals: data.referrals,
        payouts: data.payouts,
        ledger: data.ledger,
        market,
        limit: 8,
      }),
    [data.clicks, data.referrals, data.payouts, data.ledger, market],
  );

  if (viewState === 'loading' || viewState === 'unauthenticated') {
    return (
      <div className="rounded-2xl border border-[#dde6eb] bg-white p-8 space-y-3">
        <div className="h-4 w-48 rounded bg-[#e6edf1] animate-pulse" />
        <div className="h-4 w-full rounded bg-[#eef3f6] animate-pulse" />
        <div className="h-4 w-2/3 rounded bg-[#eef3f6] animate-pulse" />
        <p className="text-xs text-[#57626c]">Loading your approved partner metrics…</p>
      </div>
    );
  }

  if (viewState === 'error' || !data.profile) {
    return (
      <div
        role="alert"
        className="rounded-2xl border border-[#f0c7c7] bg-[#fdf3f3] p-6 space-y-4"
      >
        <div className="flex items-start gap-2.5 text-[#8a1f1f]">
          <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1">
            <h3 className="text-sm font-semibold">
              Unable to load affiliate partner details
            </h3>
            <p className="text-xs">
              {errorMessage ??
                'Your approval status is active, but partner data could not be loaded right now.'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void reload()}
          className="min-h-[40px] px-4 rounded-lg bg-[#00749c] text-white text-xs font-semibold cursor-pointer"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Control strip inside the unified /account/ Affiliate section */}
      <div className="rounded-2xl border border-[#dde6eb] bg-white p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-0.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-semibold text-[#003b4f]">
                Affiliate Partner Workspace
              </h2>
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded border border-emerald-200 bg-emerald-50 text-emerald-800">
                Entitlement Active
              </span>
            </div>
            <p className="text-xs text-[#57626c]">
              Referral code:{' '}
              <code className="font-mono font-semibold text-[#003b4f]">
                {data.profile.referral_code}
              </code>{' '}
              · Attached to your standard <code className="font-mono">customer</code> account
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <div
              role="group"
              aria-label="Select affiliate commission market"
              className="inline-flex items-center gap-1 rounded-lg bg-[#eef3f6] p-1"
            >
              <button
                type="button"
                aria-pressed={market === 'BDT'}
                onClick={() => handleMarketChange('BDT')}
                className={`min-h-[34px] px-3 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  market === 'BDT'
                    ? 'bg-white text-[#003b4f] shadow-sm'
                    : 'text-[#57626c] hover:text-[#003b4f]'
                }`}
              >
                Bangladesh: BDT
              </button>
              <button
                type="button"
                aria-pressed={market === 'USD'}
                onClick={() => handleMarketChange('USD')}
                className={`min-h-[34px] px-3 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  market === 'USD'
                    ? 'bg-white text-[#003b4f] shadow-sm'
                    : 'text-[#57626c] hover:text-[#003b4f]'
                }`}
              >
                Global: USD
              </button>
            </div>

            <button
              type="button"
              aria-label="Refresh affiliate partner data"
              onClick={() => void refresh()}
              disabled={refreshing}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#b9ccd6] text-[#003b4f] hover:bg-[#f7f9fa] cursor-pointer disabled:opacity-50"
            >
              <RefreshCw
                className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
            </button>
          </div>
        </div>

        {/* Sub-navigation tabs */}
        <div
          role="tablist"
          aria-label="Affiliate partner sections"
          className="flex flex-wrap gap-1 border-t border-[#e9eff2] pt-3"
        >
          {PARTNER_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = subTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setSubTab(tab.id)}
                className={`inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#003b4f] text-white'
                    : 'text-[#57626c] hover:bg-[#f7f9fa] hover:text-[#003b4f]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="flex items-start justify-between gap-3 rounded-xl border border-[#f0c7c7] bg-[#fdf3f3] p-4 text-xs text-[#8a1f1f]"
        >
          <span>{errorMessage}</span>
          <button
            type="button"
            onClick={() => void refresh()}
            className="font-semibold underline shrink-0 cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {subTab === 'overview' && (
        <div className="space-y-6">
          <AffiliateTierExperienceBanner
            tier={effectiveTier}
            market={market}
            commission={authoritativeCommission}
            lifetimeApprovedCount={data.profile.lifetime_approved_referrals}
          />
          <AffiliateOverviewSection
            profile={data.profile}
            tier={effectiveTier}
            metrics={metrics}
            recentActivity={recentActivity}
            onGoToDealForm={() => setSubTab('submit')}
            onGoToWithdrawals={() => setSubTab('withdrawals')}
          />
          <AffiliateMilestoneTrackers
            tier={effectiveTier}
            market={market}
            settings={data.settings}
            commission={authoritativeCommission}
            lifetimeApprovedCount={data.profile.lifetime_approved_referrals}
          />
        </div>
      )}

      {subTab === 'attribution' && <AffiliateAttributionInsights />}

      {subTab === 'submit' && (
        <AffiliateDealCalculator
          profile={data.profile}
          settings={data.settings}
          referrals={data.referrals}
          activeMarket={market}
          onMarketChange={handleMarketChange}
          onSubmitDraft={submitDraftReferral}
        />
      )}

      {subTab === 'history' && (
        <AffiliateHistoryTables
          referrals={data.referrals}
          payouts={data.payouts}
          activeMarket={market}
          onGoToDealForm={() => setSubTab('submit')}
        />
      )}

      {subTab === 'withdrawals' && (
        <AffiliateWithdrawalPanel
          profile={data.profile}
          settings={data.settings}
          payouts={data.payouts}
          activeMarket={market}
          onRequestPayout={requestPayout}
        />
      )}

      {subTab === 'rules' && (
        <div className="space-y-6">
          <AffiliateRulesSummary settings={data.settings} />
          <AffiliateMilestoneTrackers
            tier={effectiveTier}
            market={market}
            settings={data.settings}
            commission={authoritativeCommission}
            lifetimeApprovedCount={data.profile.lifetime_approved_referrals}
          />
        </div>
      )}
    </div>
  );
}

export default AccountAffiliateUnlockedPanel;
