import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  Search,
  ShieldAlert,
  SlidersHorizontal,
  UserCheck,
  UserX,
  X,
} from 'lucide-react';
import {
  type AdminAffiliateFilters,
  type EnrichedAffiliateRow,
  filterAdminAffiliates,
} from '../../adminHelpers';
import { formatAffiliateCurrency, formatRatePercent } from '../../currency';
import {
  COMMON_COUNTRY_OPTIONS,
  formatShortDate,
  paginateItems,
  redactPayoutDestination,
} from '../../dashboardHelpers';
import type {
  AdminSetActiveStatusInput,
  AffiliateAuditLog,
  AffiliatePayoutRequest,
  AffiliateReferral,
  AffiliateTier,
  SetTierOverrideInput,
} from '../../types';

const TIER_BADGE: Record<AffiliateTier, string> = {
  starter: 'bg-slate-100 text-slate-700 border-slate-200',
  rising: 'bg-sky-50 text-[#00749c] border-sky-200',
  pro: 'bg-teal-50 text-teal-800 border-teal-200',
  elite: 'bg-[#003b4f] text-white border-[#003b4f]',
};

const EMPTY_FILTERS: AdminAffiliateFilters = {
  search: '',
  market: 'all',
  country: '',
  tier: 'all',
  status: 'all',
  fromDate: '',
  toDate: '',
};

export function AdminAffiliateDirectory({
  rows,
  referrals,
  payouts,
  auditLogs,
  onSetActiveStatus,
  onSetTierOverride,
  onNotify,
}: {
  rows: ReadonlyArray<EnrichedAffiliateRow>;
  referrals: ReadonlyArray<AffiliateReferral>;
  payouts: ReadonlyArray<AffiliatePayoutRequest>;
  auditLogs: ReadonlyArray<AffiliateAuditLog>;
  onSetActiveStatus: (input: AdminSetActiveStatusInput) => Promise<unknown>;
  onSetTierOverride: (input: SetTierOverrideInput) => Promise<unknown>;
  onNotify: (kind: 'success' | 'error', message: string) => void;
}) {
  const [filters, setFilters] = useState<AdminAffiliateFilters>(EMPTY_FILTERS);
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const [statusModal, setStatusModal] = useState<{
    affiliate: EnrichedAffiliateRow;
    targetActive: boolean;
  } | null>(null);
  const [statusReason, setStatusReason] = useState('');
  const [statusSubmitting, setStatusSubmitting] = useState(false);

  const [overrideTier, setOverrideTier] = useState<AffiliateTier | ''>('');
  const [overrideRate, setOverrideRate] = useState('');
  const [overrideExpiry, setOverrideExpiry] = useState('');
  const [overrideReason, setOverrideReason] = useState('');
  const [overrideConfirmOpen, setOverrideConfirmOpen] = useState(false);
  const [overrideSubmitting, setOverrideSubmitting] = useState(false);

  const filtered = useMemo(() => filterAdminAffiliates(rows, filters), [rows, filters]);
  const paged = useMemo(() => paginateItems(filtered, page, 12), [filtered, page]);

  const selected = useMemo(
    () => rows.find((r) => r.id === selectedId) ?? null,
    [rows, selectedId],
  );

  const selectedReferrals = useMemo(
    () => (selected ? referrals.filter((r) => r.affiliate_id === selected.id) : []),
    [referrals, selected],
  );
  const selectedPayouts = useMemo(
    () => (selected ? payouts.filter((p) => p.affiliate_id === selected.id) : []),
    [payouts, selected],
  );
  const selectedAudit = useMemo(
    () =>
      selected
        ? auditLogs
            .filter(
              (a) =>
                a.entity_id === selected.id ||
                a.after_state?.affiliate_id === selected.id,
            )
            .slice(0, 20)
        : [],
    [auditLogs, selected],
  );

  const openDetail = (row: EnrichedAffiliateRow) => {
    setSelectedId(row.id);
    setOverrideTier(row.tier_override ?? '');
    setOverrideRate(row.rate_override !== null ? String(row.rate_override) : '');
    setOverrideExpiry(
      row.override_expires_at ? row.override_expires_at.slice(0, 10) : '',
    );
    setOverrideReason(row.override_reason ?? '');
    setOverrideConfirmOpen(false);
  };

  const handleConfirmStatus = async () => {
    if (!statusModal) return;
    if (statusReason.trim().length < 3) {
      onNotify('error', 'Enter a short reason (minimum 3 characters).');
      return;
    }
    setStatusSubmitting(true);
    try {
      await onSetActiveStatus({
        affiliateId: statusModal.affiliate.id,
        isActive: statusModal.targetActive,
        reason: statusReason.trim(),
      });
      onNotify(
        'success',
        `${statusModal.affiliate.display_name} marked ${
          statusModal.targetActive ? 'active' : 'suspended'
        }.`,
      );
      setStatusModal(null);
      setStatusReason('');
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error ? err.message : 'Could not update affiliate status.',
      );
    } finally {
      setStatusSubmitting(false);
    }
  };

  const handleConfirmOverride = async () => {
    if (!selected) return;
    if (overrideReason.trim().length < 3 && (overrideTier || overrideRate)) {
      onNotify('error', 'Provide a reason when applying a tier or rate override.');
      return;
    }
    const parsedRate = overrideRate.trim();
    if (parsedRate) {
      const numeric = Number(parsedRate);
      const floorNumeric = Number(selected.highestFloorRate);
      if (!Number.isFinite(numeric) || numeric < floorNumeric || numeric > 1) {
        onNotify(
          'error',
          `Rate override must be between lifetime floor (${selected.highestFloorRate}) and 1.0000.`,
        );
        return;
      }
    }
    setOverrideSubmitting(true);
    try {
      await onSetTierOverride({
        affiliateId: selected.id,
        tierOverride: overrideTier || null,
        rateOverride: parsedRate || null,
        expiresAt: overrideExpiry ? `${overrideExpiry}T23:59:59.000Z` : null,
        reason: overrideReason.trim() || 'Cleared override',
      });
      onNotify('success', `Tier/rate override updated for ${selected.display_name}.`);
      setOverrideConfirmOpen(false);
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error ? err.message : 'Could not save tier override.',
      );
    } finally {
      setOverrideSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-[#003b4f]">Affiliate Directory Filters</h3>
          <button
            type="button"
            onClick={() => {
              setFilters(EMPTY_FILTERS);
              setPage(1);
            }}
            className="text-xs font-semibold text-[#00749c] hover:underline"
          >
            Reset filters
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative lg:col-span-2">
            <Search className="w-4 h-4 text-[#57626c] absolute left-3 top-2.5" />
            <input
              type="text"
              value={filters.search}
              onChange={(e) => {
                setFilters((f) => ({ ...f, search: e.target.value }));
                setPage(1);
              }}
              placeholder="Search name, email, referral code, or ID…"
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#00749c]"
            />
          </div>

          <select
            value={filters.market}
            onChange={(e) => {
              setFilters((f) => ({
                ...f,
                market: e.target.value as AdminAffiliateFilters['market'],
              }));
              setPage(1);
            }}
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            aria-label="Filter by market"
          >
            <option value="all">All Markets</option>
            <option value="BDT">Bangladesh (BDT)</option>
            <option value="USD">Global (USD)</option>
          </select>

          <select
            value={filters.status}
            onChange={(e) => {
              setFilters((f) => ({
                ...f,
                status: e.target.value as AdminAffiliateFilters['status'],
              }));
              setPage(1);
            }}
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            aria-label="Filter by account status"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active Only</option>
            <option value="inactive">Suspended Only</option>
          </select>

          <select
            value={filters.country}
            onChange={(e) => {
              setFilters((f) => ({ ...f, country: e.target.value }));
              setPage(1);
            }}
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            aria-label="Filter by country"
          >
            <option value="">All Countries</option>
            {COMMON_COUNTRY_OPTIONS.map((c) => (
              <option key={c.code} value={c.code}>
                {c.code} — {c.name}
              </option>
            ))}
          </select>

          <select
            value={filters.tier}
            onChange={(e) => {
              setFilters((f) => ({
                ...f,
                tier: e.target.value as AdminAffiliateFilters['tier'],
              }));
              setPage(1);
            }}
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            aria-label="Filter by tier"
          >
            <option value="all">All Tiers</option>
            <option value="starter">Starter (10%)</option>
            <option value="rising">Rising (15%)</option>
            <option value="pro">Pro (20%)</option>
            <option value="elite">Elite (25%)</option>
          </select>

          <input
            type="date"
            value={filters.fromDate}
            onChange={(e) => {
              setFilters((f) => ({ ...f, fromDate: e.target.value }));
              setPage(1);
            }}
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            aria-label="Registered from date"
          />

          <input
            type="date"
            value={filters.toDate}
            onChange={(e) => {
              setFilters((f) => ({ ...f, toDate: e.target.value }));
              setPage(1);
            }}
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            aria-label="Registered to date"
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead className="bg-[#f7f9fa] border-b border-slate-200 text-xs uppercase tracking-wide text-[#57626c]">
              <tr>
                <th className="py-3 px-4 font-semibold">Partner</th>
                <th className="py-3 px-4 font-semibold">Code</th>
                <th className="py-3 px-4 font-semibold">Tier / Floor</th>
                <th className="py-3 px-4 font-semibold">Activity</th>
                <th className="py-3 px-4 font-semibold">BDT Available</th>
                <th className="py-3 px-4 font-semibold">USD Available</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paged.items.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-sm text-[#57626c]">
                    {rows.length === 0
                      ? 'No affiliate partners have registered yet.'
                      : 'No affiliate partners match the active filters.'}
                  </td>
                </tr>
              ) : (
                paged.items.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4">
                      <p className="font-semibold text-[#003b4f]">{row.display_name}</p>
                      <p className="text-xs text-[#57626c] font-mono">
                        {row.email ?? 'No email available'}
                      </p>
                      <p className="text-[11px] text-[#57626c]">
                        Joined {formatShortDate(row.created_at)}
                      </p>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-[#2e2e2e]">
                      {row.referral_code}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-block text-[11px] font-semibold px-2 py-0.5 border rounded ${
                          TIER_BADGE[row.highestTier]
                        }`}
                      >
                        {row.highestTier.toUpperCase()}
                      </span>
                      <p className="text-[11px] text-[#57626c] mt-1">
                        Floor {formatRatePercent(row.highestFloorRate)}
                      </p>
                      {row.tier_override || row.rate_override !== null ? (
                        <p className="text-[11px] text-amber-700 font-semibold">
                          Override active
                        </p>
                      ) : null}
                    </td>
                    <td className="py-3 px-4 text-xs text-[#2e2e2e]">
                      <p>{row.lifetime_approved_referrals} lifetime approved</p>
                      <p className="text-[#57626c]">
                        {row.clickCount} clicks · {row.referralCount} referrals
                      </p>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-[#2e2e2e]">
                      {formatAffiliateCurrency(row.available_balance_bdt, 'BDT')}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-[#2e2e2e]">
                      {formatAffiliateCurrency(row.available_balance_usd, 'USD')}
                    </td>
                    <td className="py-3 px-4">
                      {row.is_active ? (
                        <span className="inline-block text-[11px] font-semibold px-2 py-0.5 border border-emerald-200 bg-emerald-50 text-emerald-800 rounded">
                          ACTIVE
                        </span>
                      ) : (
                        <span className="inline-block text-[11px] font-semibold px-2 py-0.5 border border-red-200 bg-red-50 text-red-800 rounded">
                          SUSPENDED
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap space-x-2">
                      <button
                        type="button"
                        onClick={() => openDetail(row)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 text-[#003b4f] hover:bg-slate-50"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Inspect
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setStatusModal({
                            affiliate: row,
                            targetActive: !row.is_active,
                          });
                          setStatusReason('');
                        }}
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-lg border ${
                          row.is_active
                            ? 'border-red-200 text-red-700 hover:bg-red-50'
                            : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                        }`}
                      >
                        {row.is_active ? (
                          <>
                            <UserX className="w-3.5 h-3.5" />
                            Suspend
                          </>
                        ) : (
                          <>
                            <UserCheck className="w-3.5 h-3.5" />
                            Activate
                          </>
                        )}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="px-4 py-3 border-t border-slate-200 bg-[#f7f9fa] flex items-center justify-between text-xs text-[#57626c]">
          <span>
            Showing {paged.items.length} of {filtered.length} affiliates
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={paged.page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="p-1.5 rounded border border-slate-300 bg-white disabled:opacity-40"
              aria-label="Previous page"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="font-semibold text-[#2e2e2e]">
              {paged.page} / {paged.totalPages}
            </span>
            <button
              type="button"
              disabled={paged.page >= paged.totalPages}
              onClick={() => setPage((p) => Math.min(paged.totalPages, p + 1))}
              className="p-1.5 rounded border border-slate-300 bg-white disabled:opacity-40"
              aria-label="Next page"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Affiliate Detail Drawer Modal */}
      {selected && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-end p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Affiliate details for ${selected.display_name}`}
        >
          <div className="bg-white w-full max-w-2xl h-full sm:h-auto sm:max-h-[92vh] sm:rounded-xl border border-slate-200 flex flex-col overflow-hidden shadow-xl">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-[#f7f9fa]">
              <div>
                <h3 className="text-base font-bold text-[#003b4f]">
                  {selected.display_name}
                </h3>
                <p className="text-xs text-[#57626c] font-mono">
                  {selected.referral_code} · ID {selected.id}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100"
                aria-label="Close detail view"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-6 text-sm">
              {/* Balances & Milestones */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="border border-slate-200 rounded-lg p-3">
                  <p className="text-[11px] uppercase text-[#57626c] font-semibold">
                    BDT Available
                  </p>
                  <p className="text-sm font-bold text-[#003b4f] font-mono mt-1">
                    {formatAffiliateCurrency(selected.available_balance_bdt, 'BDT')}
                  </p>
                </div>
                <div className="border border-slate-200 rounded-lg p-3">
                  <p className="text-[11px] uppercase text-[#57626c] font-semibold">
                    USD Available
                  </p>
                  <p className="text-sm font-bold text-[#003b4f] font-mono mt-1">
                    {formatAffiliateCurrency(selected.available_balance_usd, 'USD')}
                  </p>
                </div>
                <div className="border border-slate-200 rounded-lg p-3">
                  <p className="text-[11px] uppercase text-[#57626c] font-semibold">
                    BDT Paid
                  </p>
                  <p className="text-sm font-bold text-[#2e2e2e] font-mono mt-1">
                    {formatAffiliateCurrency(selected.total_paid_bdt, 'BDT')}
                  </p>
                </div>
                <div className="border border-slate-200 rounded-lg p-3">
                  <p className="text-[11px] uppercase text-[#57626c] font-semibold">
                    USD Paid
                  </p>
                  <p className="text-sm font-bold text-[#2e2e2e] font-mono mt-1">
                    {formatAffiliateCurrency(selected.total_paid_usd, 'USD')}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="border border-slate-200 rounded-lg p-3 space-y-1">
                  <p className="font-bold text-[#003b4f]">BDT Rolling Progress</p>
                  <p className="text-[#57626c]">
                    30d: {selected.bdtCalc.rolling_30_count} · 60d:{' '}
                    {selected.bdtCalc.rolling_60_count} · 90d:{' '}
                    {selected.bdtCalc.rolling_90_count}
                  </p>
                  <p>
                    Effective:{' '}
                    <span className="font-semibold">
                      {selected.bdtCalc.effective_tier.toUpperCase()} (
                      {formatRatePercent(selected.bdtCalc.effective_rate)})
                    </span>
                  </p>
                </div>
                <div className="border border-slate-200 rounded-lg p-3 space-y-1">
                  <p className="font-bold text-[#003b4f]">USD Rolling Progress</p>
                  <p className="text-[#57626c]">
                    30d: {selected.usdCalc.rolling_30_count} · 60d:{' '}
                    {selected.usdCalc.rolling_60_count} · 90d:{' '}
                    {selected.usdCalc.rolling_90_count}
                  </p>
                  <p>
                    Effective:{' '}
                    <span className="font-semibold">
                      {selected.usdCalc.effective_tier.toUpperCase()} (
                      {formatRatePercent(selected.usdCalc.effective_rate)})
                    </span>
                  </p>
                </div>
              </div>

              {/* Tier / Rate Override Form */}
              <div className="border border-slate-200 rounded-xl p-4 space-y-3 bg-[#f7f9fa]">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-xs font-bold uppercase tracking-wide text-[#003b4f] flex items-center gap-1.5">
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    Tier / Rate Override
                  </h4>
                  <span className="text-[11px] text-[#57626c]">
                    Protected lifetime floor:{' '}
                    <strong className="text-[#003b4f]">
                      {formatRatePercent(selected.highestFloorRate)}
                    </strong>
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#57626c] mb-1">
                      Tier Override
                    </label>
                    <select
                      value={overrideTier}
                      onChange={(e) =>
                        setOverrideTier(e.target.value as AffiliateTier | '')
                      }
                      className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="">None (automatic)</option>
                      <option value="starter">Starter</option>
                      <option value="rising">Rising</option>
                      <option value="pro">Pro</option>
                      <option value="elite">Elite</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#57626c] mb-1">
                      Rate Decimal (optional)
                    </label>
                    <input
                      type="text"
                      value={overrideRate}
                      onChange={(e) => setOverrideRate(e.target.value)}
                      placeholder="e.g. 0.2200"
                      className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#57626c] mb-1">
                      Expires On (optional)
                    </label>
                    <input
                      type="date"
                      value={overrideExpiry}
                      onChange={(e) => setOverrideExpiry(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[#57626c] mb-1">
                    Audit Reason
                  </label>
                  <input
                    type="text"
                    value={overrideReason}
                    onChange={(e) => setOverrideReason(e.target.value)}
                    placeholder="Explain why this override is granted or cleared"
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg"
                  />
                </div>

                {!overrideConfirmOpen ? (
                  <button
                    type="button"
                    onClick={() => setOverrideConfirmOpen(true)}
                    className="px-3 py-1.5 rounded-lg bg-[#00749c] hover:bg-[#003b4f] text-white text-xs font-semibold"
                  >
                    Review Override Update
                  </button>
                ) : (
                  <div
                    role="alertdialog"
                    aria-label="Confirm tier override"
                    className="border border-amber-300 bg-amber-50 rounded-lg p-3 space-y-2 text-xs"
                  >
                    <p className="text-amber-950 font-semibold">
                      Confirm audited tier/rate override for {selected.display_name}?
                      Historical approved commissions are never modified.
                    </p>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={overrideSubmitting}
                        onClick={() => void handleConfirmOverride()}
                        className="px-3 py-1.5 rounded bg-[#003b4f] text-white font-semibold disabled:opacity-50"
                      >
                        {overrideSubmitting ? 'Saving…' : 'Confirm Override'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setOverrideConfirmOpen(false)}
                        className="px-3 py-1.5 rounded border border-slate-300 bg-white font-semibold"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Recent Referrals */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wide text-[#003b4f] mb-2">
                  Referrals ({selectedReferrals.length})
                </h4>
                {selectedReferrals.length === 0 ? (
                  <p className="text-xs text-[#57626c]">No referrals recorded.</p>
                ) : (
                  <div className="border border-slate-200 rounded-lg divide-y divide-slate-100 text-xs">
                    {selectedReferrals.slice(0, 8).map((ref) => (
                      <div
                        key={ref.id}
                        className="px-3 py-2 flex items-center justify-between gap-2"
                      >
                        <div>
                          <p className="font-semibold text-[#2e2e2e]">{ref.client_name}</p>
                          <p className="text-[#57626c]">
                            {ref.country_code} · {ref.market} ·{' '}
                            {formatShortDate(ref.created_at)}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-mono font-semibold text-[#003b4f]">
                            {formatAffiliateCurrency(
                              ref.calculated_commission ??
                                ref.confirmed_project_amount ??
                                ref.project_amount,
                              ref.market,
                            )}
                          </p>
                          <p className="uppercase text-[10px] text-[#57626c]">
                            {ref.status}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Recent Payouts (redacted destination) */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wide text-[#003b4f] mb-2">
                  Payout History ({selectedPayouts.length})
                </h4>
                {selectedPayouts.length === 0 ? (
                  <p className="text-xs text-[#57626c]">No payout requests recorded.</p>
                ) : (
                  <div className="border border-slate-200 rounded-lg divide-y divide-slate-100 text-xs">
                    {selectedPayouts.slice(0, 8).map((pay) => (
                      <div
                        key={pay.id}
                        className="px-3 py-2 flex items-center justify-between gap-2"
                      >
                        <div>
                          <p className="font-semibold text-[#2e2e2e]">
                            {pay.payout_method} (
                            {redactPayoutDestination(pay.payout_destination)})
                          </p>
                          <p className="text-[#57626c]">
                            {formatShortDate(pay.created_at)}
                            {pay.payment_reference ? ` · Ref ${pay.payment_reference}` : ''}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-mono font-semibold">
                            {formatAffiliateCurrency(pay.amount, pay.currency)}
                          </p>
                          <p className="uppercase text-[10px] text-[#57626c]">
                            {pay.status}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Audit events */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wide text-[#003b4f] mb-2">
                  Audit Events ({selectedAudit.length})
                </h4>
                {selectedAudit.length === 0 ? (
                  <p className="text-xs text-[#57626c]">No admin audit logs recorded yet.</p>
                ) : (
                  <div className="border border-slate-200 rounded-lg divide-y divide-slate-100 text-xs">
                    {selectedAudit.map((evt) => (
                      <div key={evt.id} className="px-3 py-2">
                        <p className="font-semibold text-[#2e2e2e]">{evt.summary}</p>
                        <p className="text-[11px] text-[#57626c] font-mono">
                          {evt.action} · {formatShortDate(evt.created_at)}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Suspend / Activate Confirmation Modal */}
      {statusModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          role="alertdialog"
          aria-modal="true"
          aria-label="Confirm affiliate status change"
        >
          <div className="bg-white rounded-xl border border-slate-200 max-w-md w-full p-5 space-y-4 shadow-xl">
            <div className="flex items-start gap-3">
              {statusModal.targetActive ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <ShieldAlert className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
              )}
              <div>
                <h3 className="text-base font-bold text-[#003b4f]">
                  {statusModal.targetActive ? 'Activate Affiliate' : 'Suspend Affiliate'}
                </h3>
                <p className="text-xs text-[#57626c] mt-1">
                  {statusModal.targetActive
                    ? `Restore referral submission and payout eligibility for ${statusModal.affiliate.display_name}.`
                    : `Suspending ${statusModal.affiliate.display_name} blocks new referrals and payout requests. Existing balances and ledger history remain untouched.`}
                </p>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#2e2e2e] mb-1">
                Mandatory Audit Reason
              </label>
              <textarea
                rows={3}
                value={statusReason}
                onChange={(e) => setStatusReason(e.target.value)}
                placeholder="Explain why this account status is changing…"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#00749c]"
              />
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setStatusModal(null)}
                className="px-3 py-2 text-xs font-semibold rounded-lg border border-slate-300 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={statusSubmitting}
                onClick={() => void handleConfirmStatus()}
                className={`px-4 py-2 text-xs font-semibold rounded-lg text-white disabled:opacity-50 ${
                  statusModal.targetActive
                    ? 'bg-emerald-700 hover:bg-emerald-800'
                    : 'bg-red-700 hover:bg-red-800'
                }`}
              >
                {statusSubmitting
                  ? 'Updating…'
                  : statusModal.targetActive
                  ? 'Confirm Activation'
                  : 'Confirm Suspension'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
