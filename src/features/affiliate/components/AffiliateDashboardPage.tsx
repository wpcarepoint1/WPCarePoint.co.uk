/**
 * WPCarePoint Affiliate Partner Dashboard Page
 * Task: WPCP-P2.64-V01
 *
 * Isolated partner workspace mounted at /affiliate/ (noindex, nofollow).
 * Does NOT alter WPCarePoint's public site, /69admin/, Express authentication,
 * or local workspace storage.
 */

import { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Calculator,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  RefreshCw,
  Wallet,
  BookOpen,
  X,
} from 'lucide-react';
import {
  AffiliateAuthGate,
  AffiliateOnboardingView,
  AffiliateRulesSummary,
  AffiliateUnconfiguredNotice,
} from './AffiliateAuthAndOnboarding';
import { AffiliateDealCalculator } from './AffiliateDealCalculator';
import { AffiliateHistoryTables } from './AffiliateHistoryTables';
import { AffiliateOverviewSection } from './AffiliateOverviewSection';
import {
  AffiliateMilestoneTrackers,
  AffiliateTierExperienceBanner,
} from './AffiliateTierAndProgress';
import { AffiliateWithdrawalPanel } from './AffiliateWithdrawalPanel';
import { calculateAffiliateCommissionPreview } from '../commissionEngine';
import {
  buildRecentActivityFeed,
  computeDashboardMetrics,
  readSavedMarketPreference,
  saveMarketPreference,
} from '../dashboardHelpers';
import { useAffiliateDashboard } from '../useAffiliateDashboard';
import type { AffiliateMarket } from '../types';

type DashboardTab = 'overview' | 'submit' | 'history' | 'withdrawals' | 'rules';

interface AffiliateDashboardPageProps {
  onNavigateHome: () => void;
  approvedOnly?: boolean;
  onNavigateAccount?: () => void;
}

const NAV_ITEMS: ReadonlyArray<{
  id: DashboardTab;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'submit', label: 'Submit Deal', icon: Calculator },
  { id: 'history', label: 'History', icon: History },
  { id: 'withdrawals', label: 'Withdrawals', icon: Wallet },
  { id: 'rules', label: 'Programme Rules', icon: BookOpen },
];

export function AffiliateDashboardPage({
  onNavigateHome,
  approvedOnly = false,
  onNavigateAccount,
}: AffiliateDashboardPageProps) {
  const {
    configStatus,
    viewState,
    user,
    data,
    errorMessage,
    refreshing,
    refresh,
    reload,
    signInWithPassword,
    signUpWithPassword,
    signOut,
    createProfile,
    submitDraftReferral,
    requestPayout,
  } = useAffiliateDashboard();

  const [activeTab, setActiveTab] = useState<DashboardTab>('overview');
  const [market, setMarket] = useState<AffiliateMarket>(() =>
    readSavedMarketPreference(),
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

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
  const isEliteDark = viewState === 'ready' && effectiveTier === 'elite';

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

  if (viewState === 'unconfigured') {
    return (
      <AffiliateUnconfiguredNotice
        configStatus={configStatus}
        onNavigateHome={onNavigateHome}
      />
    );
  }

  if (viewState === 'loading') {
    return (
      <div className="min-h-screen bg-[#f7f9fa] flex items-center justify-center p-6">
        <div className="w-full max-w-md rounded-2xl border border-[#dde6eb] bg-white p-8 space-y-4">
          <div className="h-5 w-40 rounded bg-[#e6edf1] animate-pulse" />
          <div className="h-4 w-full rounded bg-[#eef3f6] animate-pulse" />
          <div className="h-4 w-3/4 rounded bg-[#eef3f6] animate-pulse" />
          <p className="text-xs text-[#57626c] pt-2">
            Checking partner session and loading account data...
          </p>
        </div>
      </div>
    );
  }

  if (viewState === 'unauthenticated') {
    return (
      <AffiliateAuthGate
        initialError={errorMessage}
        onSignIn={signInWithPassword}
        onSignUp={signUpWithPassword}
        onNavigateHome={onNavigateHome}
      />
    );
  }

  if (viewState === 'error') {
    return (
      <div className="min-h-screen bg-[#f7f9fa] flex items-center justify-center p-6">
        <div className="w-full max-w-lg rounded-2xl border border-[#dde6eb] bg-white p-8 space-y-5">
          <div className="flex items-start gap-3">
            <AlertCircle className="h-5 w-5 text-[#8a1f1f] shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1">
              <h1 className="text-lg font-semibold text-[#003b4f]">
                Unable to load partner dashboard
              </h1>
              <p className="text-sm text-[#57626c]">
                {errorMessage ?? 'Supabase did not respond as expected.'}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => void reload()}
              className="min-h-[40px] px-4 rounded-lg bg-[#00749c] text-white hover:bg-[#00b2d4] hover:text-[#003b4f] text-sm font-semibold cursor-pointer"
            >
              Retry
            </button>
            <button
              type="button"
              onClick={onNavigateHome}
              className="min-h-[40px] px-4 rounded-lg border border-[#b9ccd6] text-[#003b4f] text-sm font-semibold cursor-pointer"
            >
              Return Home
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (viewState === 'needs_onboarding' || !data.profile) {
    if (approvedOnly) {
      return (
        <div className="min-h-screen bg-[#f7f9fa] flex items-center justify-center p-6">
          <div className="w-full max-w-lg rounded-2xl border border-[#dde6eb] bg-white p-8 space-y-5">
            <div className="space-y-2">
              <h1 className="text-xl font-semibold text-[#003b4f]">
                Affiliate approval required
              </h1>
              <p className="text-sm text-[#57626c]">
                Partner dashboard access is restricted to approved WPCarePoint affiliates.
                Submit an application or check your current review status from your account.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              {onNavigateAccount && (
                <button
                  type="button"
                  onClick={onNavigateAccount}
                  className="min-h-[42px] px-4 rounded-lg bg-[#00749c] text-white hover:bg-[#00b2d4] hover:text-[#003b4f] text-sm font-semibold cursor-pointer"
                >
                  Go to My Account
                </button>
              )}
              <button
                type="button"
                onClick={onNavigateHome}
                className="min-h-[42px] px-4 rounded-lg border border-[#b9ccd6] text-[#003b4f] text-sm font-semibold cursor-pointer"
              >
                Return Home
              </button>
            </div>
          </div>
        </div>
      );
    }

    return (
      <AffiliateOnboardingView
        userEmail={user?.email}
        settings={data.settings}
        onCreateProfile={createProfile}
        onSignOut={signOut}
      />
    );
  }

  const sidebarSurface = isEliteDark
    ? 'bg-[#08121a] border-[#1f2f3b] text-[#f5f3ec]'
    : 'bg-white border-[#dde6eb] text-[#2e2e2e]';

  const pageSurface = isEliteDark
    ? 'bg-[#071017] text-[#f5f3ec]'
    : 'bg-[#f7f9fa] text-[#2e2e2e]';

  const topbarSurface = isEliteDark
    ? 'bg-[#0b1822] border-[#1f2f3b] text-[#f5f3ec]'
    : 'bg-white border-[#dde6eb] text-[#2e2e2e]';

  return (
    <div className={`min-h-screen flex ${pageSurface}`}>
      {/* Desktop Sidebar */}
      <aside
        aria-label="Partner dashboard navigation"
        className={`hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 border-r ${sidebarSurface}`}
      >
        <div className={`px-6 py-5 border-b ${isEliteDark ? 'border-[#1f2f3b]' : 'border-[#e9eff2]'}`}>
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigateHome();
            }}
            className={`text-base font-bold tracking-tight whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] rounded ${
              isEliteDark ? 'text-[#f8f5eb]' : 'text-[#003b4f]'
            }`}
          >
            WPCarePoint Partners
          </a>
        </div>

        <nav className="flex-1 p-4 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 min-h-[42px] px-3.5 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] ${
                  active
                    ? isEliteDark
                      ? 'bg-[#1a2936] text-[#e4c76b]'
                      : 'bg-[#eef5f8] text-[#00749c]'
                    : isEliteDark
                    ? 'text-[#b5c2cc] hover:bg-white/5 hover:text-white'
                    : 'text-[#57626c] hover:bg-[#f7f9fa] hover:text-[#003b4f]'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className={`p-4 border-t space-y-2 ${isEliteDark ? 'border-[#1f2f3b]' : 'border-[#e9eff2]'}`}>
          {onNavigateAccount && (
            <button
              type="button"
              onClick={onNavigateAccount}
              className={`w-full flex items-center gap-2.5 min-h-[40px] px-3 rounded-lg text-xs font-medium cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] ${
                isEliteDark
                  ? 'text-[#b5c2cc] hover:bg-white/5'
                  : 'text-[#57626c] hover:bg-[#f7f9fa]'
              }`}
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>My Account</span>
            </button>
          )}
          <button
            type="button"
            onClick={onNavigateHome}
            className={`w-full flex items-center gap-2.5 min-h-[40px] px-3 rounded-lg text-xs font-medium cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] ${
              isEliteDark
                ? 'text-[#b5c2cc] hover:bg-white/5'
                : 'text-[#57626c] hover:bg-[#f7f9fa]'
            }`}
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to Website</span>
          </button>
          <button
            type="button"
            onClick={() => void signOut()}
            className={`w-full flex items-center gap-2.5 min-h-[40px] px-3 rounded-lg text-xs font-medium cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] ${
              isEliteDark
                ? 'text-[#b5c2cc] hover:bg-white/5'
                : 'text-[#57626c] hover:bg-[#f7f9fa]'
            }`}
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar with Prominent BDT / USD Market Switch */}
        <header className={`border-b sticky top-0 z-20 ${topbarSurface}`}>
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
                onClick={() => setMobileMenuOpen((v) => !v)}
                className="lg:hidden inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#b9ccd6]/60 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]"
              >
                {mobileMenuOpen ? (
                  <X className="h-5 w-5" aria-hidden="true" />
                ) : (
                  <Menu className="h-5 w-5" aria-hidden="true" />
                )}
              </button>
              <div className="min-w-0">
                <h1
                  className={`text-base sm:text-lg font-semibold truncate ${
                    isEliteDark ? 'text-[#f8f5eb]' : 'text-[#003b4f]'
                  }`}
                >
                  {data.profile.display_name}
                </h1>
                <p
                  className={`text-xs truncate ${
                    isEliteDark ? 'text-[#b5c2cc]' : 'text-[#57626c]'
                  }`}
                >
                  {user?.email ?? 'Partner Account'} · {data.profile.referral_code}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              {/* Prominent Market Switch */}
              <div
                role="group"
                aria-label="Select affiliate market"
                className={`inline-flex items-center gap-1 rounded-lg p-1 ${
                  isEliteDark ? 'bg-white/10' : 'bg-[#eef3f6]'
                }`}
              >
                <button
                  type="button"
                  aria-pressed={market === 'BDT'}
                  onClick={() => handleMarketChange('BDT')}
                  className={`min-h-[36px] px-3 sm:px-3.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] ${
                    market === 'BDT'
                      ? isEliteDark
                        ? 'bg-[#d4af37] text-[#0b1822]'
                        : 'bg-white text-[#003b4f] shadow-sm'
                      : isEliteDark
                      ? 'text-[#c2ccd4] hover:text-white'
                      : 'text-[#57626c] hover:text-[#003b4f]'
                  }`}
                >
                  Bangladesh: BDT
                </button>
                <button
                  type="button"
                  aria-pressed={market === 'USD'}
                  onClick={() => handleMarketChange('USD')}
                  className={`min-h-[36px] px-3 sm:px-3.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] ${
                    market === 'USD'
                      ? isEliteDark
                        ? 'bg-[#d4af37] text-[#0b1822]'
                        : 'bg-white text-[#003b4f] shadow-sm'
                      : isEliteDark
                      ? 'text-[#c2ccd4] hover:text-white'
                      : 'text-[#57626c] hover:text-[#003b4f]'
                  }`}
                >
                  Global: USD
                </button>
              </div>

              <button
                type="button"
                aria-label="Refresh partner data"
                onClick={() => void refresh()}
                disabled={refreshing}
                className={`inline-flex h-10 w-10 items-center justify-center rounded-lg border transition-colors cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] ${
                  isEliteDark
                    ? 'border-white/20 text-[#f5f3ec] hover:bg-white/10'
                    : 'border-[#b9ccd6] text-[#003b4f] hover:bg-[#f7f9fa]'
                }`}
              >
                <RefreshCw
                  className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
              </button>
            </div>
          </div>

          {/* Mobile Drawer */}
          {mobileMenuOpen && (
            <nav
              aria-label="Mobile partner navigation"
              className={`lg:hidden border-t px-4 py-3 space-y-1 ${
                isEliteDark ? 'border-[#1f2f3b] bg-[#08121a]' : 'border-[#e9eff2] bg-white'
              }`}
            >
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 min-h-[44px] px-3 rounded-lg text-sm font-medium cursor-pointer ${
                      active
                        ? isEliteDark
                          ? 'bg-[#1a2936] text-[#e4c76b]'
                          : 'bg-[#eef5f8] text-[#00749c]'
                        : isEliteDark
                        ? 'text-[#b5c2cc]'
                        : 'text-[#57626c]'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => void signOut()}
                className="w-full flex items-center gap-3 min-h-[44px] px-3 rounded-lg text-sm font-medium text-[#57626c] cursor-pointer"
              >
                <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Sign Out</span>
              </button>
            </nav>
          )}
        </header>

        {/* Main Workspace Content */}
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
          {errorMessage && (
            <div
              role="alert"
              className="flex items-start justify-between gap-3 rounded-xl border border-[#f0c7c7] bg-[#fdf3f3] p-4 text-sm text-[#8a1f1f]"
            >
              <span>{errorMessage}</span>
              <button
                type="button"
                onClick={() => void refresh()}
                className="text-xs font-semibold underline shrink-0 cursor-pointer"
              >
                Retry
              </button>
            </div>
          )}

          {activeTab === 'overview' && (
            <>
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
                onGoToDealForm={() => setActiveTab('submit')}
                onGoToWithdrawals={() => setActiveTab('withdrawals')}
              />
              <AffiliateMilestoneTrackers
                tier={effectiveTier}
                market={market}
                settings={data.settings}
                commission={authoritativeCommission}
                lifetimeApprovedCount={data.profile.lifetime_approved_referrals}
              />
            </>
          )}

          {activeTab === 'submit' && (
            <AffiliateDealCalculator
              profile={data.profile}
              settings={data.settings}
              referrals={data.referrals}
              activeMarket={market}
              onMarketChange={handleMarketChange}
              onSubmitDraft={submitDraftReferral}
            />
          )}

          {activeTab === 'history' && (
            <AffiliateHistoryTables
              referrals={data.referrals}
              payouts={data.payouts}
              activeMarket={market}
              onGoToDealForm={() => setActiveTab('submit')}
            />
          )}

          {activeTab === 'withdrawals' && (
            <AffiliateWithdrawalPanel
              profile={data.profile}
              settings={data.settings}
              payouts={data.payouts}
              activeMarket={market}
              onRequestPayout={requestPayout}
            />
          )}

          {activeTab === 'rules' && (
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
        </main>
      </div>
    </div>
  );
}

export default AffiliateDashboardPage;
