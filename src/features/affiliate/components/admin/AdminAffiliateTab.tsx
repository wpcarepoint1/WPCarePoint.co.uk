import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ClipboardList,
  FileSpreadsheet,
  GitPullRequestArrow,
  Handshake,
  LogOut,
  RefreshCw,
  Settings,
  ShieldCheck,
  Users,
  Wallet,
  XCircle,
} from 'lucide-react';
import {
  computeAdminKpiSummary,
  enrichAffiliateDirectoryRows,
} from '../../adminHelpers';
import { formatAffiliateCurrency } from '../../currency';
import { useAffiliateAdmin } from '../../useAffiliateAdmin';
import { AdminAffiliateApplications } from './AdminAffiliateApplications';
import { AdminAffiliateAudit } from './AdminAffiliateAudit';
import {
  AdminAffiliateForbiddenState,
  AdminAffiliateLoginGate,
  AdminAffiliateUnconfiguredNotice,
} from './AdminAffiliateAuthGates';
import { AdminAffiliateConversions } from './AdminAffiliateConversions';
import { AdminAffiliateDirectory } from './AdminAffiliateDirectory';
import { AdminAffiliatePayouts } from './AdminAffiliatePayouts';
import { AdminAffiliateReferrals } from './AdminAffiliateReferrals';
import { AdminAffiliateSettings } from './AdminAffiliateSettings';

type AdminSubTab =
  | 'applications'
  | 'conversions'
  | 'directory'
  | 'referrals'
  | 'payouts'
  | 'settings'
  | 'audit';

export default function AdminAffiliateTab() {
  const admin = useAffiliateAdmin();
  const [subTab, setSubTab] = useState<AdminSubTab>('directory');
  const [toast, setToast] = useState<{
    kind: 'success' | 'error';
    message: string;
  } | null>(null);

  const notify = (kind: 'success' | 'error', message: string) => {
    setToast({ kind, message });
  };

  const enrichedAffiliates = useMemo(
    () =>
      enrichAffiliateDirectoryRows({
        affiliates: admin.data.affiliates,
        clicks: admin.data.clicks,
        referrals: admin.data.referrals,
        payouts: admin.data.payouts,
        settings: admin.data.settings,
      }),
    [
      admin.data.affiliates,
      admin.data.clicks,
      admin.data.referrals,
      admin.data.payouts,
      admin.data.settings,
    ],
  );

  const kpis = useMemo(
    () =>
      computeAdminKpiSummary({
        affiliates: admin.data.affiliates,
        referrals: admin.data.referrals,
        payouts: admin.data.payouts,
      }),
    [admin.data.affiliates, admin.data.referrals, admin.data.payouts],
  );

  const pendingApplications = useMemo(
    () =>
      admin.data.applications.filter((app) => app.status === 'pending_review').length,
    [admin.data.applications],
  );

  const pendingConversions = useMemo(
    () =>
      admin.data.conversions.filter((c) => c.status === 'pending_verification').length,
    [admin.data.conversions],
  );

  if (admin.authState === 'unconfigured') {
    return <AdminAffiliateUnconfiguredNotice configStatus={admin.configStatus} />;
  }

  if (admin.authState === 'loading') {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-8 text-sm text-[#57626c]">
        Verifying Supabase session and server-side administrator privileges…
      </div>
    );
  }

  if (admin.authState === 'unauthenticated') {
    return (
      <AdminAffiliateLoginGate
        errorMessage={admin.errorMessage}
        onSignIn={admin.signIn}
      />
    );
  }

  if (admin.authState === 'forbidden') {
    return (
      <AdminAffiliateForbiddenState
        email={admin.user?.email ?? null}
        errorMessage={admin.errorMessage}
        onSignOut={admin.signOut}
      />
    );
  }

  if (admin.authState === 'error') {
    return (
      <div
        role="alert"
        className="bg-white border border-red-200 rounded-xl p-6 max-w-2xl space-y-3"
      >
        <h2 className="text-base font-bold text-red-900">
          Unable to load Affiliate Administration
        </h2>
        <p className="text-sm text-red-800">{admin.errorMessage}</p>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => void admin.reload()}
            className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#00749c] text-white"
          >
            Retry
          </button>
          <button
            type="button"
            onClick={() => void admin.signOut()}
            className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-300"
          >
            Sign Out
          </button>
        </div>
      </div>
    );
  }

  const navItems: ReadonlyArray<{
    id: AdminSubTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }> = [
    {
      id: 'applications',
      label: 'Applications',
      icon: ClipboardList,
      badge: pendingApplications,
    },
    {
      id: 'conversions',
      label: 'Conversions',
      icon: GitPullRequestArrow,
      badge: pendingConversions,
    },
    { id: 'directory', label: 'Affiliates', icon: Users, badge: kpis.totalAffiliates },
    {
      id: 'referrals',
      label: 'Referrals',
      icon: Handshake,
      badge: kpis.pendingReferrals,
    },
    {
      id: 'payouts',
      label: 'Payouts',
      icon: Wallet,
      badge: kpis.pendingPayoutRequests + kpis.approvedAwaitingPayment,
    },
    { id: 'settings', label: 'Settings', icon: Settings },
    { id: 'audit', label: 'Ledger & Audit', icon: FileSpreadsheet },
  ];

  return (
    <div className="space-y-5">
      {/* Top workspace header */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#003b4f]">
            Affiliate Programme Administration
          </h2>
          <p className="text-xs text-[#57626c] flex items-center gap-1.5 mt-1">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
            Verified via Supabase <code className="font-mono">affiliate_is_admin()</code>{' '}
            · Signed in as{' '}
            <span className="font-mono text-[#003b4f]">
              {admin.user?.email ?? 'authorised admin'}
            </span>
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={admin.refreshing}
            onClick={() => void admin.refresh()}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${admin.refreshing ? 'animate-spin' : ''}`}
            />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => void admin.signOut()}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-slate-300 bg-white hover:bg-slate-50"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </div>

      {/* KPI Strip (Exact BigInt per market — zero currency mixing) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-[#57626c]">
            Affiliates
          </p>
          <p className="text-2xl font-bold text-[#003b4f] mt-1">
            {kpis.totalAffiliates}
          </p>
          <p className="text-xs text-[#57626c] mt-0.5">
            {kpis.activeAffiliates} active · {kpis.suspendedAffiliates} suspended
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-[#57626c]">
            Review Queues
          </p>
          <p className="text-2xl font-bold text-[#003b4f] mt-1">
            {pendingApplications + kpis.pendingReferrals + kpis.pendingPayoutRequests}
          </p>
          <p className="text-xs text-[#57626c] mt-0.5">
            {pendingApplications} apps · {kpis.pendingReferrals} ref ·{' '}
            {kpis.pendingPayoutRequests} pay
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-[#57626c]">
            BDT Liability / Paid
          </p>
          <p className="text-lg font-bold font-mono text-[#00749c] mt-1">
            {formatAffiliateCurrency(kpis.availableLiabilityBdt, 'BDT')}
          </p>
          <p className="text-xs font-mono text-[#57626c] mt-0.5">
            Paid: {formatAffiliateCurrency(kpis.totalPaidBdt, 'BDT')}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-[#57626c]">
            USD Liability / Paid
          </p>
          <p className="text-lg font-bold font-mono text-[#00749c] mt-1">
            {formatAffiliateCurrency(kpis.availableLiabilityUsd, 'USD')}
          </p>
          <p className="text-xs font-mono text-[#57626c] mt-0.5">
            Paid: {formatAffiliateCurrency(kpis.totalPaidUsd, 'USD')}
          </p>
        </div>
      </div>

      {/* Inline Toast Banner */}
      {toast && (
        <div
          role={toast.kind === 'error' ? 'alert' : 'status'}
          className={`flex items-center justify-between gap-3 px-4 py-3 rounded-lg border text-xs font-semibold ${
            toast.kind === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-red-50 border-red-200 text-red-900'
          }`}
        >
          <span className="flex items-center gap-2">
            {toast.kind === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <XCircle className="w-4 h-4 shrink-0" />
            )}
            {toast.message}
          </span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="text-xs underline shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Sub-navigation */}
      <div className="border-b border-slate-200 flex flex-wrap gap-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = subTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSubTab(item.id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors ${
                active
                  ? 'border-[#00749c] text-[#003b4f] bg-white'
                  : 'border-transparent text-[#57626c] hover:text-[#003b4f]'
              }`}
            >
              <Icon className="w-4 h-4" />
              {item.label}
              {typeof item.badge === 'number' && (
                <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-slate-100 text-[#2e2e2e]">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Sub-tab views */}
      {subTab === 'applications' && (
        <AdminAffiliateApplications
          applications={admin.data.applications}
          onApproveApplication={admin.approveApplication}
          onRequestResubmission={admin.requestResubmission}
          onRejectApplication={admin.rejectApplication}
          onSetActiveStatus={admin.setAffiliateActiveStatus}
          onNotify={notify}
        />
      )}

      {subTab === 'conversions' && (
        <AdminAffiliateConversions
          conversions={admin.data.conversions}
          onReviewConversion={admin.reviewConversion}
          onPromoteConversion={admin.promoteConversion}
          onNotify={notify}
        />
      )}

      {subTab === 'directory' && (
        <AdminAffiliateDirectory
          rows={enrichedAffiliates}
          referrals={admin.data.referrals}
          payouts={admin.data.payouts}
          auditLogs={admin.data.auditLogs}
          onSetActiveStatus={admin.setAffiliateActiveStatus}
          onSetTierOverride={admin.setTierOverride}
          onNotify={notify}
        />
      )}

      {subTab === 'referrals' && (
        <AdminAffiliateReferrals
          affiliates={admin.data.affiliates}
          referrals={admin.data.referrals}
          settings={admin.data.settings}
          onApproveReferral={admin.approveReferral}
          onRejectReferral={admin.rejectReferral}
          onCreateManualReferral={admin.createManualReferral}
          onNotify={notify}
        />
      )}

      {subTab === 'payouts' && (
        <AdminAffiliatePayouts
          affiliates={admin.data.affiliates}
          payouts={admin.data.payouts}
          onApprovePayout={admin.approvePayout}
          onCompletePayout={admin.completePayout}
          onRejectPayout={admin.rejectPayout}
          onNotify={notify}
        />
      )}

      {subTab === 'settings' && (
        <AdminAffiliateSettings
          settings={admin.data.settings}
          onUpdateSettings={admin.updateSettings}
          onNotify={notify}
        />
      )}

      {subTab === 'audit' && (
        <AdminAffiliateAudit
          affiliates={admin.data.affiliates}
          ledger={admin.data.ledger}
          auditLogs={admin.data.auditLogs}
          onNotify={notify}
        />
      )}
    </div>
  );
}
