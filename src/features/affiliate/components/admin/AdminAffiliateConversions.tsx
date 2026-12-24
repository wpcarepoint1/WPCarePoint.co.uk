/**
 * Admin Affiliate Conversions Review Queue (/69admin/)
 * Task: WPCP-P2.68-V01
 *
 * Allows authorised administrators to verify, reject, cancel, or promote
 * server-validated attributed conversions into the existing pending referral
 * commission queue. Never auto-approves or directly mutates balances.
 */

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRightCircle,
  CheckCircle2,
  Search,
  X,
  XCircle,
} from 'lucide-react';
import {
  CONVERSION_FLAG_LABELS,
  CONVERSION_STATUS_LABELS,
  CONVERSION_WORKFLOW_LABELS,
  filterAdminConversions,
  validateConversionReviewAction,
} from '../../attributionHelpers';
import { formatShortDate } from '../../dashboardHelpers';
import { validateMarketCountry } from '../../marketValidation';
import type {
  AdminPromoteConversionInput,
  AffiliateConversionAdminRow,
  AffiliateConversionStatus,
  AffiliateConversionWorkflowType,
  AffiliateMarket,
} from '../../types';

const STATUS_BADGE: Record<AffiliateConversionStatus, string> = {
  pending_verification: 'bg-amber-50 text-amber-800 border-amber-200',
  verified: 'bg-sky-50 text-sky-800 border-sky-200',
  commission_eligible: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  rejected: 'bg-red-50 text-red-800 border-red-200',
  cancelled: 'bg-slate-100 text-slate-700 border-slate-200',
};

export function AdminAffiliateConversions({
  conversions,
  onReviewConversion,
  onPromoteConversion,
  onNotify,
}: {
  conversions: ReadonlyArray<AffiliateConversionAdminRow>;
  onReviewConversion: (input: {
    conversionId: string;
    nextStatus: AffiliateConversionStatus;
    reason?: string | null;
    adminInternalNote?: string | null;
  }) => Promise<unknown>;
  onPromoteConversion: (input: AdminPromoteConversionInput) => Promise<unknown>;
  onNotify: (kind: 'success' | 'error', message: string) => void;
}) {
  const [statusFilter, setStatusFilter] = useState<'all' | AffiliateConversionStatus>('all');
  const [workflowFilter, setWorkflowFilter] = useState<'all' | AffiliateConversionWorkflowType>('all');
  const [flaggedOnly, setFlaggedOnly] = useState(false);
  const [search, setSearch] = useState('');

  const [reviewRow, setReviewRow] = useState<AffiliateConversionAdminRow | null>(null);
  const [nextStatus, setNextStatus] = useState<AffiliateConversionStatus>('verified');
  const [reason, setReason] = useState('');
  const [internalNote, setInternalNote] = useState('');
  const [reviewBusy, setReviewBusy] = useState(false);

  const [promoteRow, setPromoteRow] = useState<AffiliateConversionAdminRow | null>(null);
  const [clientName, setClientName] = useState('');
  const [market, setMarket] = useState<AffiliateMarket>('USD');
  const [countryCode, setCountryCode] = useState('GB');
  const [projectAmount, setProjectAmount] = useState('');
  const [promoteNote, setPromoteNote] = useState('');
  const [promoteBusy, setPromoteBusy] = useState(false);

  const filtered = useMemo(
    () =>
      filterAdminConversions(conversions, {
        status: statusFilter,
        workflow: workflowFilter,
        flaggedOnly,
        search,
      }),
    [conversions, statusFilter, workflowFilter, flaggedOnly, search],
  );

  const counts = useMemo(
    () => ({
      pending: conversions.filter((c) => c.status === 'pending_verification').length,
      verified: conversions.filter((c) => c.status === 'verified').length,
      eligible: conversions.filter((c) => c.status === 'commission_eligible').length,
      flagged: conversions.filter((c) => c.attribution_flag !== 'valid').length,
    }),
    [conversions],
  );

  const openReview = (row: AffiliateConversionAdminRow) => {
    setReviewRow(row);
    setNextStatus(row.status === 'verified' ? 'commission_eligible' : 'verified');
    setReason('');
    setInternalNote(row.admin_internal_note ?? '');
  };

  const openPromote = (row: AffiliateConversionAdminRow) => {
    setPromoteRow(row);
    setClientName('');
    setMarket(row.market ?? 'USD');
    setCountryCode(row.country_code ?? (row.market === 'BDT' ? 'BD' : 'GB'));
    setProjectAmount(row.estimated_amount ? String(row.estimated_amount) : '');
    setPromoteNote('');
  };

  const submitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewRow || reviewBusy) return;
    const err = validateConversionReviewAction({
      currentStatus: reviewRow.status,
      nextStatus,
      hasLinkedReferral: Boolean(reviewRow.linked_referral_id),
      attributionFlag: reviewRow.attribution_flag,
      reason,
    });
    if (err) {
      onNotify('error', err);
      return;
    }

    setReviewBusy(true);
    try {
      await onReviewConversion({
        conversionId: reviewRow.id,
        nextStatus,
        reason: reason.trim() || null,
        adminInternalNote: internalNote.trim() || null,
      });
      onNotify(
        'success',
        `Conversion ${reviewRow.submission_reference} updated to ${CONVERSION_STATUS_LABELS[nextStatus]}.`,
      );
      setReviewRow(null);
    } catch (errObj) {
      onNotify(
        'error',
        errObj instanceof Error ? errObj.message : 'Unable to update conversion status.',
      );
    } finally {
      setReviewBusy(false);
    }
  };

  const submitPromote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!promoteRow || promoteBusy) return;
    const check = validateMarketCountry(market, countryCode);
    if (!check.valid || !check.market) {
      onNotify('error', check.error ?? 'Invalid market/country pair.');
      return;
    }
    if (clientName.trim().length < 2) {
      onNotify('error', 'Enter a verified client name (minimum 2 characters).');
      return;
    }

    setPromoteBusy(true);
    try {
      await onPromoteConversion({
        conversionId: promoteRow.id,
        clientName: clientName.trim(),
        countryCode: check.countryCode,
        market: check.market,
        projectAmount: projectAmount.trim(),
        adminNote: promoteNote.trim() || null,
      });
      onNotify(
        'success',
        `Conversion ${promoteRow.submission_reference} sent to the pending Referrals queue for commission approval.`,
      );
      setPromoteRow(null);
    } catch (errObj) {
      onNotify(
        'error',
        errObj instanceof Error ? errObj.message : 'Unable to promote conversion to referral.',
      );
    } finally {
      setPromoteBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Header & Summary */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h3 className="text-base font-bold text-[#003b4f]">
            Attributed Leads & Conversion Verification Queue
          </h3>
          <p className="text-xs text-[#57626c]">
            Clicks, registrations, CareBot enquiries, and bookings start as{' '}
            <strong>Pending Verification</strong>. Commissions are only created after
            you mark a record Commission Eligible, promote it to Referrals, and approve it.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 text-xs font-semibold">
          <span className="px-2.5 py-1 rounded border border-amber-200 bg-amber-50 text-amber-800">
            Pending: {counts.pending}
          </span>
          <span className="px-2.5 py-1 rounded border border-sky-200 bg-sky-50 text-sky-800">
            Verified: {counts.verified}
          </span>
          <span className="px-2.5 py-1 rounded border border-emerald-200 bg-emerald-50 text-emerald-800">
            Eligible: {counts.eligible}
          </span>
          <span className="px-2.5 py-1 rounded border border-red-200 bg-red-50 text-red-800">
            Flagged: {counts.flagged}
          </span>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-[#57626c] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search reference, partner code, or name…"
            className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-300"
          />
        </div>

        <select
          aria-label="Filter conversions by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | AffiliateConversionStatus)}
          className="px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
        >
          <option value="all">All Statuses</option>
          <option value="pending_verification">Pending Verification</option>
          <option value="verified">Verified</option>
          <option value="commission_eligible">Commission Eligible</option>
          <option value="rejected">Rejected</option>
          <option value="cancelled">Cancelled</option>
        </select>

        <select
          aria-label="Filter conversions by workflow"
          value={workflowFilter}
          onChange={(e) => setWorkflowFilter(e.target.value as 'all' | AffiliateConversionWorkflowType)}
          className="px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
        >
          <option value="all">All Workflows</option>
          <option value="consultation_booking">Consultation Booking</option>
          <option value="carebot_lead">CareBot Scoping Enquiry</option>
          <option value="account_registration">Account Registration</option>
        </select>

        <label className="inline-flex items-center gap-1.5 text-xs font-medium text-[#2e2e2e] cursor-pointer">
          <input
            type="checkbox"
            checked={flaggedOnly}
            onChange={(e) => setFlaggedOnly(e.target.checked)}
          />
          Flagged only
        </label>
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#57626c]">
            No attributed conversions match the current filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-[#57626c] uppercase tracking-wide text-[11px]">
                <tr>
                  <th className="py-3 px-4">Reference / Workflow</th>
                  <th className="py-3 px-4">Partner</th>
                  <th className="py-3 px-4">Status & Flags</th>
                  <th className="py-3 px-4">Attributed</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((row) => {
                  const canPromote =
                    row.status === 'commission_eligible' &&
                    !row.linked_referral_id &&
                    row.attribution_flag !== 'self_referral_blocked' &&
                    row.attribution_flag !== 'expired_rejected';

                  return (
                    <tr key={row.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 align-top">
                        <div className="font-mono font-semibold text-[#003b4f]">
                          {row.submission_reference}
                        </div>
                        <div className="text-[#57626c] mt-0.5">
                          {CONVERSION_WORKFLOW_LABELS[row.workflow_type]}
                        </div>
                        {row.landing_path && (
                          <div className="text-[11px] font-mono text-[#57626c]">
                            {row.landing_path}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 align-top">
                        <div className="font-semibold text-[#003b4f]">
                          {row.affiliate_display_name}
                        </div>
                        <div className="font-mono text-[#57626c]">{row.referral_code}</div>
                      </td>
                      <td className="py-3 px-4 align-top space-y-1">
                        <span
                          className={`inline-block px-2 py-0.5 rounded border text-[11px] font-semibold ${STATUS_BADGE[row.status]}`}
                        >
                          {CONVERSION_STATUS_LABELS[row.status]}
                        </span>
                        {row.attribution_flag !== 'valid' && (
                          <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-red-200 bg-red-50 text-red-800 text-[11px] font-semibold ml-1">
                            <AlertTriangle className="w-3 h-3" />
                            {CONVERSION_FLAG_LABELS[row.attribution_flag]}
                          </div>
                        )}
                        {row.linked_referral_id && (
                          <div className="text-[11px] text-emerald-800 font-medium">
                            Linked to Referral Queue
                          </div>
                        )}
                        {row.status_reason && (
                          <div className="text-[11px] text-[#57626c] max-w-xs">
                            {row.status_reason}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 align-top text-[#57626c] whitespace-nowrap">
                        <div>{formatShortDate(row.attributed_at)}</div>
                        <div className="text-[11px]">Recorded: {formatShortDate(row.created_at)}</div>
                      </td>
                      <td className="py-3 px-4 align-top text-right space-x-2 whitespace-nowrap">
                        {!row.linked_referral_id && (
                          <button
                            type="button"
                            onClick={() => openReview(row)}
                            className="px-2.5 py-1.5 rounded border border-slate-300 bg-white hover:bg-slate-50 font-semibold text-[#003b4f] cursor-pointer"
                          >
                            Review
                          </button>
                        )}
                        {canPromote && (
                          <button
                            type="button"
                            onClick={() => openPromote(row)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-[#00749c] hover:bg-[#005f80] text-white font-semibold cursor-pointer"
                          >
                            <ArrowRightCircle className="w-3.5 h-3.5" />
                            Send to Referrals
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Review Status Modal */}
      {reviewRow && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
        >
          <form
            onSubmit={(e) => void submitReview(e)}
            className="bg-white rounded-xl border border-slate-200 max-w-lg w-full p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h4 className="text-base font-bold text-[#003b4f]">
                  Review Attributed Conversion
                </h4>
                <p className="text-xs font-mono text-[#57626c] mt-0.5">
                  {reviewRow.submission_reference} · {reviewRow.referral_code}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close review modal"
                onClick={() => setReviewRow(null)}
                className="p-1 rounded hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-[#003b4f]">
                Decision Status
              </label>
              <select
                value={nextStatus}
                onChange={(e) => setNextStatus(e.target.value as AffiliateConversionStatus)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
              >
                <option value="pending_verification">Pending Verification</option>
                <option value="verified">Verified (genuine enquiry/signup)</option>
                <option value="commission_eligible">Commission Eligible (ready for referral queue)</option>
                <option value="rejected">Rejected</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-[#003b4f]">
                Decision Reason{' '}
                {(nextStatus === 'rejected' || nextStatus === 'cancelled') && (
                  <span className="text-red-700">*</span>
                )}
              </label>
              <textarea
                rows={2}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Brief audit explanation…"
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-[#003b4f]">
                Internal Admin Note (never shown to affiliates)
              </label>
              <textarea
                rows={2}
                value={internalNote}
                onChange={(e) => setInternalNote(e.target.value)}
                placeholder="Private verification note…"
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setReviewRow(null)}
                className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-300 bg-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={reviewBusy}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-[#00749c] text-white disabled:opacity-50"
              >
                {nextStatus === 'rejected' || nextStatus === 'cancelled' ? (
                  <XCircle className="w-3.5 h-3.5" />
                ) : (
                  <CheckCircle2 className="w-3.5 h-3.5" />
                )}
                {reviewBusy ? 'Saving…' : 'Save Decision'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Promote to Pending Referral Modal */}
      {promoteRow && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
        >
          <form
            onSubmit={(e) => void submitPromote(e)}
            className="bg-white rounded-xl border border-slate-200 max-w-lg w-full p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h4 className="text-base font-bold text-[#003b4f]">
                  Send to Commission Referral Queue
                </h4>
                <p className="text-xs text-[#57626c] mt-0.5">
                  Creates a <strong>Pending</strong> referral using the existing P2.63
                  financial engine. Final commission credit still requires approval on the
                  Referrals tab.
                </p>
              </div>
              <button
                type="button"
                aria-label="Close promote modal"
                onClick={() => setPromoteRow(null)}
                className="p-1 rounded hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2 space-y-1">
                <label className="block text-xs font-semibold text-[#003b4f]">
                  Verified Client Name *
                </label>
                <input
                  type="text"
                  required
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-[#003b4f]">Market *</label>
                <select
                  value={market}
                  onChange={(e) => {
                    const next = e.target.value as AffiliateMarket;
                    setMarket(next);
                    setCountryCode(next === 'BDT' ? 'BD' : 'GB');
                  }}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
                >
                  <option value="USD">USD (Global)</option>
                  <option value="BDT">BDT (Bangladesh)</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-[#003b4f]">
                  Country Code (ISO) *
                </label>
                <input
                  type="text"
                  required
                  maxLength={2}
                  value={countryCode}
                  onChange={(e) => setCountryCode(e.target.value.toUpperCase())}
                  className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-300"
                />
              </div>
              <div className="sm:col-span-2 space-y-1">
                <label className="block text-xs font-semibold text-[#003b4f]">
                  Project Amount ({market}) *
                </label>
                <input
                  type="number"
                  required
                  min="1"
                  step="0.01"
                  value={projectAmount}
                  onChange={(e) => setProjectAmount(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-300"
                />
              </div>
              <div className="sm:col-span-2 space-y-1">
                <label className="block text-xs font-semibold text-[#003b4f]">
                  Admin Note
                </label>
                <textarea
                  rows={2}
                  value={promoteNote}
                  onChange={(e) => setPromoteNote(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setPromoteRow(null)}
                className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-300 bg-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={promoteBusy}
                className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#00749c] text-white disabled:opacity-50"
              >
                {promoteBusy ? 'Creating…' : 'Create Pending Referral'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
