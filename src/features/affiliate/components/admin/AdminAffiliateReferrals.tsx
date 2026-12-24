import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Plus,
  Search,
  X,
  XCircle,
} from 'lucide-react';
import {
  type AdminReferralFilters,
  detectDuplicateReferralWarnings,
  filterAdminReferrals,
  validateManualReferralDraft,
} from '../../adminHelpers';
import {
  DEFAULT_AFFILIATE_SETTINGS,
  calculateAffiliateCommissionPreview,
} from '../../commissionEngine';
import {
  compareAmounts,
  formatAffiliateCurrency,
  formatRatePercent,
  normaliseAmount,
  toMinorUnits,
} from '../../currency';
import {
  COMMON_COUNTRY_OPTIONS,
  formatShortDate,
  paginateItems,
} from '../../dashboardHelpers';
import type {
  AdminCreateManualReferralInput,
  AffiliateAdminDirectoryRow,
  AffiliateMarket,
  AffiliateReferral,
  AffiliateSettings,
} from '../../types';

const STATUS_BADGE: Record<AffiliateReferral['status'], string> = {
  draft: 'bg-slate-100 text-slate-700 border-slate-200',
  pending: 'bg-amber-50 text-amber-800 border-amber-200',
  approved: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  rejected: 'bg-red-50 text-red-800 border-red-200',
};

const EMPTY_FILTERS: AdminReferralFilters = {
  search: '',
  status: 'all',
  market: 'all',
  country: '',
  affiliateId: '',
  fromDate: '',
  toDate: '',
};

function isSafeHttpUrl(url: string | null): boolean {
  if (!url) return false;
  return /^https?:\/\/\S+$/i.test(url.trim());
}

export function AdminAffiliateReferrals({
  affiliates,
  referrals,
  settings,
  onApproveReferral,
  onRejectReferral,
  onCreateManualReferral,
  onNotify,
}: {
  affiliates: ReadonlyArray<AffiliateAdminDirectoryRow>;
  referrals: ReadonlyArray<AffiliateReferral>;
  settings: AffiliateSettings | null;
  onApproveReferral: (input: {
    referralId: string;
    confirmedProjectAmount: string;
    adminNote?: string | null;
  }) => Promise<unknown>;
  onRejectReferral: (input: {
    referralId: string;
    reason: string;
  }) => Promise<unknown>;
  onCreateManualReferral: (
    input: AdminCreateManualReferralInput,
  ) => Promise<unknown>;
  onNotify: (kind: 'success' | 'error', message: string) => void;
}) {
  const [filters, setFilters] = useState<AdminReferralFilters>(EMPTY_FILTERS);
  const [page, setPage] = useState(1);

  const [reviewRefId, setReviewRefId] = useState<string | null>(null);
  const [confirmedAmount, setConfirmedAmount] = useState('');
  const [adminNote, setAdminNote] = useState('');
  const [rejectReason, setRejectReason] = useState('');
  const [confirmMode, setConfirmMode] = useState<'none' | 'approve' | 'reject'>('none');
  const [submitting, setSubmitting] = useState(false);

  const [manualOpen, setManualOpen] = useState(false);
  const [manualForm, setManualForm] = useState({
    affiliateId: '',
    clientName: '',
    market: 'BDT' as AffiliateMarket,
    countryCode: 'BD',
    projectAmount: '',
    status: 'pending' as 'draft' | 'pending',
    proofUrl: '',
    proofNote: '',
    notes: '',
    reason: '',
  });
  const [manualErrors, setManualErrors] = useState<Record<string, string>>({});
  const [manualSubmitting, setManualSubmitting] = useState(false);

  const affiliateLookup = useMemo(
    () => new Map(affiliates.map((a) => [a.id, a])),
    [affiliates],
  );
  const duplicateWarnings = useMemo(
    () => detectDuplicateReferralWarnings(referrals),
    [referrals],
  );
  const filtered = useMemo(
    () => filterAdminReferrals(referrals, filters, affiliateLookup),
    [referrals, filters, affiliateLookup],
  );
  const paged = useMemo(() => paginateItems(filtered, page, 12), [filtered, page]);

  const reviewRef = useMemo(
    () => referrals.find((r) => r.id === reviewRefId) ?? null,
    [referrals, reviewRefId],
  );

  const reviewAffiliate = reviewRef
    ? affiliateLookup.get(reviewRef.affiliate_id) ?? null
    : null;

  const amountWasEdited = useMemo(() => {
    if (!reviewRef || !confirmedAmount.trim()) return false;
    try {
      return compareAmounts(confirmedAmount, reviewRef.project_amount) !== 0;
    } catch {
      return false;
    }
  }, [reviewRef, confirmedAmount]);

  const previewResult = useMemo(() => {
    if (!reviewRef || !reviewAffiliate || !confirmedAmount.trim()) return null;
    try {
      if (toMinorUnits(confirmedAmount) <= 0n) return null;
      return calculateAffiliateCommissionPreview({
        settings: settings ?? DEFAULT_AFFILIATE_SETTINGS,
        affiliate: reviewAffiliate,
        referrals: referrals.filter((r) => r.affiliate_id === reviewAffiliate.id),
        projectAmount: normaliseAmount(confirmedAmount),
        market: reviewRef.market,
      });
    } catch {
      return null;
    }
  }, [reviewRef, reviewAffiliate, confirmedAmount, settings, referrals]);

  const openReview = (ref: AffiliateReferral) => {
    setReviewRefId(ref.id);
    setConfirmedAmount(
      normaliseAmount(ref.confirmed_project_amount ?? ref.project_amount),
    );
    setAdminNote(ref.admin_note ?? '');
    setRejectReason('');
    setConfirmMode('none');
  };

  const handleConfirmApprove = async () => {
    if (!reviewRef) return;
    let normalised: string;
    try {
      if (toMinorUnits(confirmedAmount) <= 0n) {
        onNotify('error', 'Confirmed project amount must be greater than zero.');
        return;
      }
      normalised = normaliseAmount(confirmedAmount);
    } catch {
      onNotify('error', 'Enter a valid numeric confirmed project amount.');
      return;
    }

    if (amountWasEdited && adminNote.trim().length < 3) {
      onNotify(
        'error',
        'A mandatory reason/note (min 3 characters) is required when changing the final project amount.',
      );
      return;
    }

    setSubmitting(true);
    try {
      await onApproveReferral({
        referralId: reviewRef.id,
        confirmedProjectAmount: normalised,
        adminNote: adminNote.trim() || null,
      });
      onNotify(
        'success',
        `Referral "${reviewRef.client_name}" approved via database transaction.`,
      );
      setReviewRefId(null);
      setConfirmMode('none');
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error ? err.message : 'Unable to approve referral.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmReject = async () => {
    if (!reviewRef) return;
    if (rejectReason.trim().length < 3) {
      onNotify('error', 'Enter a rejection reason (minimum 3 characters).');
      return;
    }
    setSubmitting(true);
    try {
      await onRejectReferral({
        referralId: reviewRef.id,
        reason: rejectReason.trim(),
      });
      onNotify('success', `Referral "${reviewRef.client_name}" rejected.`);
      setReviewRefId(null);
      setConfirmMode('none');
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error ? err.message : 'Unable to reject referral.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateManual = async (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateManualReferralDraft({
      affiliateId: manualForm.affiliateId,
      clientName: manualForm.clientName,
      countryCode: manualForm.countryCode,
      market: manualForm.market,
      projectAmount: manualForm.projectAmount,
      proofUrl: manualForm.proofUrl,
      reason: manualForm.reason,
    });
    setManualErrors(check.errors);
    if (!check.valid) return;

    setManualSubmitting(true);
    try {
      await onCreateManualReferral({
        affiliateId: manualForm.affiliateId,
        clientName: manualForm.clientName.trim(),
        countryCode: manualForm.countryCode.trim().toUpperCase(),
        market: manualForm.market,
        projectAmount: normaliseAmount(manualForm.projectAmount),
        status: manualForm.status,
        proofUrl: manualForm.proofUrl.trim() || null,
        proofNote: manualForm.proofNote.trim() || null,
        notes: manualForm.notes.trim() || null,
        reason: manualForm.reason.trim(),
      });
      onNotify(
        'success',
        `Manual referral created as ${manualForm.status.toUpperCase()} (not auto-approved).`,
      );
      setManualOpen(false);
      setManualForm({
        affiliateId: '',
        clientName: '',
        market: 'BDT',
        countryCode: 'BD',
        projectAmount: '',
        status: 'pending',
        proofUrl: '',
        proofNote: '',
        notes: '',
        reason: '',
      });
      setManualErrors({});
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error ? err.message : 'Failed to create manual referral.',
      );
    } finally {
      setManualSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Header & Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-[#003b4f]">
            Referral Review & Commission Approval Queue
          </h3>
          <div className="flex items-center gap-3">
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
            <button
              type="button"
              onClick={() => setManualOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#00749c] hover:bg-[#003b4f] text-white text-xs font-semibold"
            >
              <Plus className="w-3.5 h-3.5" />
              Create Manual Referral
            </button>
          </div>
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
              placeholder="Search client, referral ID, affiliate name or code…"
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#00749c]"
            />
          </div>

          <select
            value={filters.status}
            onChange={(e) => {
              setFilters((f) => ({
                ...f,
                status: e.target.value as AdminReferralFilters['status'],
              }));
              setPage(1);
            }}
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            aria-label="Filter referrals by status"
          >
            <option value="all">All Statuses</option>
            <option value="pending">Pending Review</option>
            <option value="draft">Draft</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>

          <select
            value={filters.market}
            onChange={(e) => {
              setFilters((f) => ({
                ...f,
                market: e.target.value as AdminReferralFilters['market'],
              }));
              setPage(1);
            }}
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            aria-label="Filter referrals by market"
          >
            <option value="all">All Markets</option>
            <option value="BDT">Bangladesh (BDT)</option>
            <option value="USD">Global (USD)</option>
          </select>

          <select
            value={filters.affiliateId}
            onChange={(e) => {
              setFilters((f) => ({ ...f, affiliateId: e.target.value }));
              setPage(1);
            }}
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            aria-label="Filter referrals by affiliate"
          >
            <option value="">All Affiliates</option>
            {affiliates.map((a) => (
              <option key={a.id} value={a.id}>
                {a.display_name} ({a.referral_code})
              </option>
            ))}
          </select>

          <select
            value={filters.country}
            onChange={(e) => {
              setFilters((f) => ({ ...f, country: e.target.value }));
              setPage(1);
            }}
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            aria-label="Filter referrals by country"
          >
            <option value="">All Countries</option>
            {COMMON_COUNTRY_OPTIONS.map((c) => (
              <option key={c.code} value={c.code}>
                {c.code} — {c.name}
              </option>
            ))}
          </select>

          <input
            type="date"
            value={filters.fromDate}
            onChange={(e) => {
              setFilters((f) => ({ ...f, fromDate: e.target.value }));
              setPage(1);
            }}
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            aria-label="Referrals from date"
          />

          <input
            type="date"
            value={filters.toDate}
            onChange={(e) => {
              setFilters((f) => ({ ...f, toDate: e.target.value }));
              setPage(1);
            }}
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            aria-label="Referrals to date"
          />
        </div>
      </div>

      {/* Referrals Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead className="bg-[#f7f9fa] border-b border-slate-200 text-xs uppercase tracking-wide text-[#57626c]">
              <tr>
                <th className="py-3 px-4 font-semibold">Client / Source</th>
                <th className="py-3 px-4 font-semibold">Affiliate</th>
                <th className="py-3 px-4 font-semibold">Market</th>
                <th className="py-3 px-4 font-semibold">Amount</th>
                <th className="py-3 px-4 font-semibold">Commission</th>
                <th className="py-3 px-4 font-semibold">Status / Flags</th>
                <th className="py-3 px-4 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paged.items.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-sm text-[#57626c]">
                    {referrals.length === 0
                      ? 'No referrals submitted yet.'
                      : 'No referrals match the selected filters.'}
                  </td>
                </tr>
              ) : (
                paged.items.map((ref) => {
                  const aff = affiliateLookup.get(ref.affiliate_id);
                  const flags = duplicateWarnings.get(ref.id) ?? [];
                  return (
                    <tr key={ref.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4">
                        <p className="font-semibold text-[#003b4f]">{ref.client_name}</p>
                        <p className="text-[11px] text-[#57626c]">
                          {ref.source.replace(/_/g, ' ')} ·{' '}
                          {formatShortDate(ref.created_at)}
                        </p>
                      </td>
                      <td className="py-3 px-4 text-xs">
                        <p className="font-semibold text-[#2e2e2e]">
                          {aff?.display_name ?? 'Unknown affiliate'}
                        </p>
                        <p className="font-mono text-[#57626c]">
                          {aff?.referral_code ?? ref.affiliate_id.slice(0, 8)}
                        </p>
                      </td>
                      <td className="py-3 px-4 text-xs font-mono text-[#2e2e2e]">
                        {ref.market} / {ref.country_code}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-[#2e2e2e]">
                        <p>
                          {formatAffiliateCurrency(
                            ref.confirmed_project_amount ?? ref.project_amount,
                            ref.market,
                          )}
                        </p>
                        {ref.confirmed_project_amount !== null &&
                        compareAmounts(
                          ref.confirmed_project_amount,
                          ref.project_amount,
                        ) !== 0 ? (
                          <p className="text-[10px] text-[#57626c]">
                            Declared:{' '}
                            {formatAffiliateCurrency(ref.project_amount, ref.market)}
                          </p>
                        ) : null}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-[#2e2e2e]">
                        {ref.calculated_commission !== null ? (
                          <>
                            <p className="font-semibold text-emerald-800">
                              {formatAffiliateCurrency(
                                ref.calculated_commission,
                                ref.market,
                              )}
                            </p>
                            <p className="text-[10px] text-[#57626c]">
                              {ref.applied_tier?.toUpperCase()} ·{' '}
                              {formatRatePercent(ref.applied_commission_rate ?? '0')}
                            </p>
                          </>
                        ) : (
                          <span className="text-[#57626c]">Pending DB calc</span>
                        )}
                      </td>
                      <td className="py-3 px-4 space-y-1">
                        <span
                          className={`inline-block text-[11px] font-semibold px-2 py-0.5 border rounded uppercase ${
                            STATUS_BADGE[ref.status]
                          }`}
                        >
                          {ref.status}
                        </span>
                        {flags.length > 0 && (
                          <div className="flex items-center gap-1 text-[11px] font-semibold text-amber-800">
                            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                            <span>{flags.length} flag(s)</span>
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openReview(ref)}
                          className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 text-[#003b4f] hover:bg-slate-50"
                        >
                          {ref.status === 'draft' || ref.status === 'pending'
                            ? 'Review'
                            : 'View'}
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="px-4 py-3 border-t border-slate-200 bg-[#f7f9fa] flex items-center justify-between text-xs text-[#57626c]">
          <span>
            Showing {paged.items.length} of {filtered.length} referrals
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={paged.page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="p-1.5 rounded border border-slate-300 bg-white disabled:opacity-40"
              aria-label="Previous referrals page"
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
              aria-label="Next referrals page"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Referral Review Modal */}
      {reviewRef && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Review referral ${reviewRef.client_name}`}
        >
          <div className="bg-white rounded-xl border border-slate-200 max-w-2xl w-full max-h-[92vh] flex flex-col overflow-hidden shadow-xl">
            <div className="px-5 py-4 border-b border-slate-200 bg-[#f7f9fa] flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-[#003b4f]">
                  {reviewRef.client_name}
                </h3>
                <p className="text-xs text-[#57626c] font-mono">
                  Referral ID: {reviewRef.id}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReviewRefId(null)}
                className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100"
                aria-label="Close review modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4 text-sm">
              {(duplicateWarnings.get(reviewRef.id) ?? []).length > 0 && (
                <div className="border border-amber-300 bg-amber-50 rounded-lg p-3 space-y-1">
                  <p className="text-xs font-bold text-amber-950 flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4 text-amber-700" />
                    Duplicate / Suspicious Signal Detected
                  </p>
                  <ul className="list-disc list-inside text-xs text-amber-900">
                    {(duplicateWarnings.get(reviewRef.id) ?? []).map((msg) => (
                      <li key={msg}>{msg}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="border border-slate-200 rounded-lg p-2.5">
                  <p className="text-[#57626c] uppercase text-[10px] font-semibold">
                    Affiliate
                  </p>
                  <p className="font-semibold text-[#003b4f] mt-0.5">
                    {reviewAffiliate?.display_name ?? 'Unknown'}
                  </p>
                </div>
                <div className="border border-slate-200 rounded-lg p-2.5">
                  <p className="text-[#57626c] uppercase text-[10px] font-semibold">
                    Market / Country
                  </p>
                  <p className="font-mono font-semibold mt-0.5">
                    {reviewRef.market} / {reviewRef.country_code}
                  </p>
                </div>
                <div className="border border-slate-200 rounded-lg p-2.5">
                  <p className="text-[#57626c] uppercase text-[10px] font-semibold">
                    Declared Amount
                  </p>
                  <p className="font-mono font-semibold mt-0.5">
                    {formatAffiliateCurrency(reviewRef.project_amount, reviewRef.market)}
                  </p>
                </div>
                <div className="border border-slate-200 rounded-lg p-2.5">
                  <p className="text-[#57626c] uppercase text-[10px] font-semibold">
                    Status
                  </p>
                  <p className="font-semibold uppercase mt-0.5">{reviewRef.status}</p>
                </div>
              </div>

              {(reviewRef.proof_url || reviewRef.proof_note || reviewRef.notes) && (
                <div className="bg-[#f7f9fa] border border-slate-200 rounded-lg p-3 space-y-1.5 text-xs">
                  {reviewRef.proof_url && isSafeHttpUrl(reviewRef.proof_url) && (
                    <p className="flex items-center gap-1.5">
                      <span className="font-semibold text-[#2e2e2e]">Proof URL:</span>
                      <a
                        href={reviewRef.proof_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#00749c] hover:underline inline-flex items-center gap-1 break-all"
                      >
                        {reviewRef.proof_url}
                        <ExternalLink className="w-3 h-3 shrink-0" />
                      </a>
                    </p>
                  )}
                  {reviewRef.proof_note && (
                    <p>
                      <span className="font-semibold">Proof note:</span>{' '}
                      {reviewRef.proof_note}
                    </p>
                  )}
                  {reviewRef.notes && (
                    <p>
                      <span className="font-semibold">Notes:</span> {reviewRef.notes}
                    </p>
                  )}
                </div>
              )}

              {reviewRef.status === 'draft' || reviewRef.status === 'pending' ? (
                <div className="space-y-4 border-t border-slate-200 pt-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-[#2e2e2e] mb-1">
                        Final Confirmed Project Amount ({reviewRef.market})
                      </label>
                      <input
                        type="text"
                        value={confirmedAmount}
                        onChange={(e) => setConfirmedAmount(e.target.value)}
                        className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                      />
                      {amountWasEdited && (
                        <p className="text-[11px] text-amber-800 mt-1 font-semibold">
                          Amount differs from declared value — internal review reason is
                          mandatory.
                        </p>
                      )}
                    </div>

                    <div className="border border-sky-200 bg-sky-50 rounded-lg p-3 text-xs space-y-1">
                      <p className="font-bold text-[#003b4f]">
                        Commission Preview (Read-Only)
                      </p>
                      {previewResult ? (
                        <>
                          <p className="font-mono font-bold text-[#00749c] text-sm">
                            {formatAffiliateCurrency(
                              previewResult.commission_amount,
                              reviewRef.market,
                            )}
                          </p>
                          <p className="text-[#57626c]">
                            Tier: {previewResult.effective_tier.toUpperCase()} · Rate:{' '}
                            {formatRatePercent(previewResult.effective_rate)}
                          </p>
                        </>
                      ) : (
                        <p className="text-[#57626c]">
                          Enter a valid amount to preview.
                        </p>
                      )}
                      <p className="text-[10px] text-[#57626c]">
                        Authoritative calculation runs in DB transaction on approval.
                      </p>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#2e2e2e] mb-1">
                      Internal Review Note{' '}
                      {amountWasEdited && <span className="text-red-700">*</span>}
                    </label>
                    <textarea
                      rows={2}
                      value={adminNote}
                      onChange={(e) => setAdminNote(e.target.value)}
                      placeholder="Verification details or reason for adjusting final project amount"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#2e2e2e] mb-1">
                      Rejection Reason (if rejecting)
                    </label>
                    <input
                      type="text"
                      value={rejectReason}
                      onChange={(e) => setRejectReason(e.target.value)}
                      placeholder="Required only when rejecting this referral"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>

                  {confirmMode === 'none' && (
                    <div className="flex flex-wrap items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setConfirmMode('reject')}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-red-300 text-red-700 hover:bg-red-50 text-xs font-semibold"
                      >
                        <XCircle className="w-4 h-4" />
                        Reject Referral
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmMode('approve')}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        Approve & Credit Commission
                      </button>
                    </div>
                  )}

                  {confirmMode === 'approve' && (
                    <div
                      role="alertdialog"
                      aria-label="Confirm referral approval"
                      className="border border-emerald-300 bg-emerald-50 rounded-lg p-3 space-y-2 text-xs"
                    >
                      <p className="font-semibold text-emerald-950">
                        Confirm approval of &ldquo;{reviewRef.client_name}&rdquo; at{' '}
                        {formatAffiliateCurrency(confirmedAmount, reviewRef.market)}? The
                        immutable ledger will be credited atomically inside PostgreSQL.
                      </p>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={submitting}
                          onClick={() => void handleConfirmApprove()}
                          className="px-3 py-1.5 rounded bg-emerald-700 text-white font-semibold disabled:opacity-50"
                        >
                          {submitting ? 'Approving…' : 'Confirm Approval'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmMode('none')}
                          className="px-3 py-1.5 rounded border border-slate-300 bg-white font-semibold"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}

                  {confirmMode === 'reject' && (
                    <div
                      role="alertdialog"
                      aria-label="Confirm referral rejection"
                      className="border border-red-300 bg-red-50 rounded-lg p-3 space-y-2 text-xs"
                    >
                      <p className="font-semibold text-red-950">
                        Confirm rejection of &ldquo;{reviewRef.client_name}&rdquo;? No
                        commission will be calculated or credited.
                      </p>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={submitting}
                          onClick={() => void handleConfirmReject()}
                          className="px-3 py-1.5 rounded bg-red-700 text-white font-semibold disabled:opacity-50"
                        >
                          {submitting ? 'Rejecting…' : 'Confirm Rejection'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmMode('none')}
                          className="px-3 py-1.5 rounded border border-slate-300 bg-white font-semibold"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="border-t border-slate-200 pt-4 text-xs space-y-1.5">
                  <p className="font-bold text-[#003b4f]">Finalised Record (Read-Only)</p>
                  {reviewRef.status === 'approved' && (
                    <>
                      <p>
                        Locked rate:{' '}
                        <span className="font-mono font-semibold">
                          {formatRatePercent(reviewRef.applied_commission_rate ?? '0')} (
                          {reviewRef.applied_tier?.toUpperCase()})
                        </span>
                      </p>
                      <p>
                        Credited commission:{' '}
                        <span className="font-mono font-semibold text-emerald-800">
                          {formatAffiliateCurrency(
                            reviewRef.calculated_commission ?? '0.00',
                            reviewRef.market,
                          )}
                        </span>
                      </p>
                      <p className="text-[#57626c]">
                        Approved {formatShortDate(reviewRef.approved_at)} · Actor{' '}
                        <span className="font-mono">{reviewRef.approved_by ?? '—'}</span>
                      </p>
                    </>
                  )}
                  {reviewRef.status === 'rejected' && (
                    <p className="text-red-800">
                      Rejection reason: {reviewRef.rejection_reason ?? '—'}
                    </p>
                  )}
                  {reviewRef.admin_note && (
                    <p className="text-[#57626c]">Admin note: {reviewRef.admin_note}</p>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Manual Referral Creation Modal */}
      {manualOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Create manual referral"
        >
          <div className="bg-white rounded-xl border border-slate-200 max-w-lg w-full max-h-[92vh] overflow-y-auto p-5 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-[#003b4f]">
                  Create Manual Referral
                </h3>
                <p className="text-xs text-[#57626c]">
                  Starts as draft or pending only — never auto-approved.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setManualOpen(false)}
                className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100"
                aria-label="Close manual referral modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateManual} className="space-y-3 text-sm">
              <div>
                <label className="block text-xs font-semibold text-[#2e2e2e] mb-1">
                  Existing Affiliate Partner
                </label>
                <select
                  value={manualForm.affiliateId}
                  onChange={(e) =>
                    setManualForm((f) => ({ ...f, affiliateId: e.target.value }))
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value="">Select affiliate…</option>
                  {affiliates.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.display_name} ({a.referral_code})
                    </option>
                  ))}
                </select>
                {manualErrors.affiliateId && (
                  <p className="text-xs text-red-700 mt-1">{manualErrors.affiliateId}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#2e2e2e] mb-1">
                  Client / Project Name
                </label>
                <input
                  type="text"
                  value={manualForm.clientName}
                  onChange={(e) =>
                    setManualForm((f) => ({ ...f, clientName: e.target.value }))
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
                {manualErrors.clientName && (
                  <p className="text-xs text-red-700 mt-1">{manualErrors.clientName}</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#2e2e2e] mb-1">
                    Market
                  </label>
                  <select
                    value={manualForm.market}
                    onChange={(e) => {
                      const nextMarket = e.target.value as AffiliateMarket;
                      setManualForm((f) => ({
                        ...f,
                        market: nextMarket,
                        countryCode: nextMarket === 'BDT' ? 'BD' : 'GB',
                      }));
                    }}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="BDT">Bangladesh (BDT)</option>
                    <option value="USD">Global (USD)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#2e2e2e] mb-1">
                    Country
                  </label>
                  <select
                    value={manualForm.countryCode}
                    onChange={(e) =>
                      setManualForm((f) => ({ ...f, countryCode: e.target.value }))
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    {COMMON_COUNTRY_OPTIONS.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.code} — {c.name}
                      </option>
                    ))}
                  </select>
                  {manualErrors.countryCode && (
                    <p className="text-xs text-red-700 mt-1">
                      {manualErrors.countryCode}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#2e2e2e] mb-1">
                    Project Amount ({manualForm.market})
                  </label>
                  <input
                    type="text"
                    value={manualForm.projectAmount}
                    onChange={(e) =>
                      setManualForm((f) => ({ ...f, projectAmount: e.target.value }))
                    }
                    placeholder={manualForm.market === 'BDT' ? '25000.00' : '1200.00'}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                  {manualErrors.projectAmount && (
                    <p className="text-xs text-red-700 mt-1">
                      {manualErrors.projectAmount}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#2e2e2e] mb-1">
                    Initial Status
                  </label>
                  <select
                    value={manualForm.status}
                    onChange={(e) =>
                      setManualForm((f) => ({
                        ...f,
                        status: e.target.value as 'draft' | 'pending',
                      }))
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="pending">Pending Review</option>
                    <option value="draft">Draft</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#2e2e2e] mb-1">
                  Proof URL (optional)
                </label>
                <input
                  type="url"
                  value={manualForm.proofUrl}
                  onChange={(e) =>
                    setManualForm((f) => ({ ...f, proofUrl: e.target.value }))
                  }
                  placeholder="https://..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
                {manualErrors.proofUrl && (
                  <p className="text-xs text-red-700 mt-1">{manualErrors.proofUrl}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#2e2e2e] mb-1">
                  Mandatory Audit Reason
                </label>
                <textarea
                  rows={2}
                  value={manualForm.reason}
                  onChange={(e) =>
                    setManualForm((f) => ({ ...f, reason: e.target.value }))
                  }
                  placeholder="Why is this referral being entered manually?"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
                {manualErrors.reason && (
                  <p className="text-xs text-red-700 mt-1">{manualErrors.reason}</p>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setManualOpen(false)}
                  className="px-3 py-2 text-xs font-semibold rounded-lg border border-slate-300 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={manualSubmitting}
                  className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#00749c] hover:bg-[#003b4f] text-white disabled:opacity-50"
                >
                  {manualSubmitting ? 'Creating…' : 'Create Manual Referral'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
