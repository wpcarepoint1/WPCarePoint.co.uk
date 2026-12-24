import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Search,
  Wallet,
  X,
  XCircle,
} from 'lucide-react';
import {
  type AdminPayoutFilters,
  canTransitionPayout,
  filterAdminPayouts,
} from '../../adminHelpers';
import { formatAffiliateCurrency } from '../../currency';
import {
  formatShortDate,
  paginateItems,
  redactPayoutDestination,
} from '../../dashboardHelpers';
import type {
  AdminRejectPayoutInput,
  AffiliateAdminDirectoryRow,
  AffiliatePayoutRequest,
} from '../../types';

const STATUS_BADGE: Record<AffiliatePayoutRequest['status'], string> = {
  requested: 'bg-amber-50 text-amber-800 border-amber-200',
  approved: 'bg-sky-50 text-[#00749c] border-sky-200',
  paid: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  rejected: 'bg-red-50 text-red-800 border-red-200',
  cancelled: 'bg-slate-100 text-slate-700 border-slate-200',
};

const EMPTY_FILTERS: AdminPayoutFilters = {
  search: '',
  status: 'all',
  market: 'all',
  affiliateId: '',
  fromDate: '',
  toDate: '',
};

export function AdminAffiliatePayouts({
  affiliates,
  payouts,
  onApprovePayout,
  onCompletePayout,
  onRejectPayout,
  onNotify,
}: {
  affiliates: ReadonlyArray<AffiliateAdminDirectoryRow>;
  payouts: ReadonlyArray<AffiliatePayoutRequest>;
  onApprovePayout: (input: {
    payoutId: string;
    adminNote?: string | null;
  }) => Promise<unknown>;
  onCompletePayout: (input: {
    payoutId: string;
    paymentReference: string;
    adminNote?: string | null;
  }) => Promise<unknown>;
  onRejectPayout: (input: AdminRejectPayoutInput) => Promise<unknown>;
  onNotify: (kind: 'success' | 'error', message: string) => void;
}) {
  const [filters, setFilters] = useState<AdminPayoutFilters>(EMPTY_FILTERS);
  const [page, setPage] = useState(1);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [revealDestination, setRevealDestination] = useState(false);
  const [paymentReference, setPaymentReference] = useState('');
  const [adminNote, setAdminNote] = useState('');
  const [rejectReason, setRejectReason] = useState('');
  const [targetRejectStatus, setTargetRejectStatus] = useState<'rejected' | 'cancelled'>(
    'rejected',
  );
  const [confirmMode, setConfirmMode] = useState<'none' | 'approve' | 'paid' | 'reject'>(
    'none',
  );
  const [submitting, setSubmitting] = useState(false);

  const affiliateLookup = useMemo(
    () => new Map(affiliates.map((a) => [a.id, a])),
    [affiliates],
  );
  const filtered = useMemo(
    () => filterAdminPayouts(payouts, filters, affiliateLookup),
    [payouts, filters, affiliateLookup],
  );
  const paged = useMemo(() => paginateItems(filtered, page, 12), [filtered, page]);

  const selected = useMemo(
    () => payouts.find((p) => p.id === selectedId) ?? null,
    [payouts, selectedId],
  );

  const openModal = (payout: AffiliatePayoutRequest) => {
    setSelectedId(payout.id);
    setRevealDestination(false);
    setPaymentReference(payout.payment_reference ?? '');
    setAdminNote(payout.admin_note ?? '');
    setRejectReason('');
    setTargetRejectStatus('rejected');
    setConfirmMode('none');
  };

  const handleApprove = async () => {
    if (!selected || !canTransitionPayout(selected.status, 'approved')) return;
    setSubmitting(true);
    try {
      await onApprovePayout({
        payoutId: selected.id,
        adminNote: adminNote.trim() || null,
      });
      onNotify(
        'success',
        'Payout approved (no balance debited until marked paid with reference).',
      );
      setSelectedId(null);
      setConfirmMode('none');
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error ? err.message : 'Unable to approve payout.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleMarkPaid = async () => {
    if (!selected || !canTransitionPayout(selected.status, 'paid')) return;
    if (paymentReference.trim().length < 3) {
      onNotify('error', 'Enter a payment or transaction reference (min 3 characters).');
      return;
    }
    setSubmitting(true);
    try {
      await onCompletePayout({
        payoutId: selected.id,
        paymentReference: paymentReference.trim(),
        adminNote: adminNote.trim() || null,
      });
      onNotify(
        'success',
        `Payout marked paid with reference "${paymentReference.trim()}" and ledger debited atomically.`,
      );
      setSelectedId(null);
      setConfirmMode('none');
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error ? err.message : 'Unable to complete payout.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleRejectOrCancel = async () => {
    if (!selected || !canTransitionPayout(selected.status, targetRejectStatus)) return;
    if (rejectReason.trim().length < 3) {
      onNotify('error', 'Provide a reason for rejecting or cancelling this payout.');
      return;
    }
    setSubmitting(true);
    try {
      await onRejectPayout({
        payoutId: selected.id,
        reason: rejectReason.trim(),
        targetStatus: targetRejectStatus,
      });
      onNotify('success', `Payout marked ${targetRejectStatus} with zero balance debit.`);
      setSelectedId(null);
      setConfirmMode('none');
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error ? err.message : 'Unable to update payout status.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-[#003b4f]">
            Withdrawal & Payout Operations Queue
          </h3>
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
              placeholder="Search payout ID, method, reference, or affiliate…"
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#00749c]"
            />
          </div>

          <select
            value={filters.status}
            onChange={(e) => {
              setFilters((f) => ({
                ...f,
                status: e.target.value as AdminPayoutFilters['status'],
              }));
              setPage(1);
            }}
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            aria-label="Filter payouts by status"
          >
            <option value="all">All Statuses</option>
            <option value="requested">Requested</option>
            <option value="approved">Approved (Awaiting Payment)</option>
            <option value="paid">Paid</option>
            <option value="rejected">Rejected</option>
            <option value="cancelled">Cancelled</option>
          </select>

          <select
            value={filters.market}
            onChange={(e) => {
              setFilters((f) => ({
                ...f,
                market: e.target.value as AdminPayoutFilters['market'],
              }));
              setPage(1);
            }}
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            aria-label="Filter payouts by currency"
          >
            <option value="all">All Currencies</option>
            <option value="BDT">BDT</option>
            <option value="USD">USD</option>
          </select>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead className="bg-[#f7f9fa] border-b border-slate-200 text-xs uppercase tracking-wide text-[#57626c]">
              <tr>
                <th className="py-3 px-4 font-semibold">Affiliate</th>
                <th className="py-3 px-4 font-semibold">Method / Redacted Account</th>
                <th className="py-3 px-4 font-semibold">Amount</th>
                <th className="py-3 px-4 font-semibold">Reference</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold">Requested</th>
                <th className="py-3 px-4 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paged.items.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-sm text-[#57626c]">
                    {payouts.length === 0
                      ? 'No withdrawal requests submitted yet.'
                      : 'No payout requests match the active filters.'}
                  </td>
                </tr>
              ) : (
                paged.items.map((p) => {
                  const aff = affiliateLookup.get(p.affiliate_id);
                  return (
                    <tr key={p.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 text-xs">
                        <p className="font-semibold text-[#003b4f]">
                          {aff?.display_name ?? 'Unknown affiliate'}
                        </p>
                        <p className="font-mono text-[#57626c]">
                          {aff?.referral_code ?? p.affiliate_id.slice(0, 8)}
                        </p>
                      </td>
                      <td className="py-3 px-4 text-xs">
                        <p className="font-semibold text-[#2e2e2e]">{p.payout_method}</p>
                        <p className="font-mono text-[#57626c]">
                          {redactPayoutDestination(p.payout_destination)}
                        </p>
                      </td>
                      <td className="py-3 px-4 font-mono text-xs font-semibold text-[#003b4f]">
                        {formatAffiliateCurrency(p.amount, p.currency)}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-[#57626c]">
                        {p.payment_reference ?? '—'}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-block text-[11px] font-semibold px-2 py-0.5 border rounded uppercase ${
                            STATUS_BADGE[p.status]
                          }`}
                        >
                          {p.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-xs text-[#57626c]">
                        {formatShortDate(p.created_at)}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openModal(p)}
                          className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 text-[#003b4f] hover:bg-slate-50"
                        >
                          {p.status === 'requested' || p.status === 'approved'
                            ? 'Process'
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
            Showing {paged.items.length} of {filtered.length} payouts
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={paged.page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="p-1.5 rounded border border-slate-300 bg-white disabled:opacity-40"
              aria-label="Previous payouts page"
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
              aria-label="Next payouts page"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Payout Processing Modal */}
      {selected && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Process payout request"
        >
          <div className="bg-white rounded-xl border border-slate-200 max-w-lg w-full max-h-[92vh] overflow-y-auto p-5 space-y-4 shadow-xl text-sm">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-base font-bold text-[#003b4f]">
                  {formatAffiliateCurrency(selected.amount, selected.currency)} Payout
                </h3>
                <p className="text-xs text-[#57626c] font-mono">
                  {selected.id} · Status: {selected.status.toUpperCase()}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100"
                aria-label="Close payout modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-[#f7f9fa] border border-slate-200 rounded-lg p-3 space-y-2 text-xs">
              <p>
                <span className="font-semibold">Method:</span> {selected.payout_method}
              </p>
              <div className="flex items-center justify-between gap-2">
                <p className="font-mono break-all">
                  <span className="font-sans font-semibold">Destination:</span>{' '}
                  {revealDestination
                    ? selected.payout_destination
                    : redactPayoutDestination(selected.payout_destination)}
                </p>
                <button
                  type="button"
                  onClick={() => setRevealDestination((v) => !v)}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#00749c] hover:underline shrink-0"
                >
                  {revealDestination ? (
                    <>
                      <EyeOff className="w-3.5 h-3.5" />
                      Hide
                    </>
                  ) : (
                    <>
                      <Eye className="w-3.5 h-3.5" />
                      Reveal
                    </>
                  )}
                </button>
              </div>
              <p className="text-[#57626c]">
                Payout details remain masked in tables and are permanently excluded from CSV
                exports.
              </p>
            </div>

            {selected.status === 'requested' || selected.status === 'approved' ? (
              <div className="space-y-3 border-t border-slate-200 pt-3">
                <div>
                  <label className="block text-xs font-semibold text-[#2e2e2e] mb-1">
                    Internal Admin Note (optional)
                  </label>
                  <input
                    type="text"
                    value={adminNote}
                    onChange={(e) => setAdminNote(e.target.value)}
                    placeholder="Operational verification note"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>

                {canTransitionPayout(selected.status, 'paid') && (
                  <div>
                    <label className="block text-xs font-semibold text-[#2e2e2e] mb-1">
                      Payment / Transaction Reference (required to mark paid)
                    </label>
                    <input
                      type="text"
                      value={paymentReference}
                      onChange={(e) => setPaymentReference(e.target.value)}
                      placeholder="e.g. TXN-9843120 or Wise Transfer ID"
                      className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                    />
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <select
                    value={targetRejectStatus}
                    onChange={(e) =>
                      setTargetRejectStatus(e.target.value as 'rejected' | 'cancelled')
                    }
                    className="px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                    aria-label="Rejection or cancellation status"
                  >
                    <option value="rejected">Reject</option>
                    <option value="cancelled">Cancel</option>
                  </select>
                  <input
                    type="text"
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    placeholder="Reason if rejecting/cancelling"
                    className="sm:col-span-2 px-3 py-2 text-xs border border-slate-300 rounded-lg"
                  />
                </div>

                {confirmMode === 'none' && (
                  <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setConfirmMode('reject')}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-red-300 text-red-700 hover:bg-red-50 text-xs font-semibold"
                    >
                      <XCircle className="w-4 h-4" />
                      {targetRejectStatus === 'rejected' ? 'Reject' : 'Cancel'}
                    </button>

                    {canTransitionPayout(selected.status, 'approved') && (
                      <button
                        type="button"
                        onClick={() => setConfirmMode('approve')}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#00749c] hover:bg-[#003b4f] text-white text-xs font-semibold"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        Approve (No Debit)
                      </button>
                    )}

                    {canTransitionPayout(selected.status, 'paid') && (
                      <button
                        type="button"
                        onClick={() => setConfirmMode('paid')}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold"
                      >
                        <Wallet className="w-4 h-4" />
                        Mark Paid & Debit
                      </button>
                    )}
                  </div>
                )}

                {confirmMode === 'approve' && (
                  <div
                    role="alertdialog"
                    aria-label="Confirm payout approval"
                    className="border border-sky-300 bg-sky-50 rounded-lg p-3 space-y-2 text-xs"
                  >
                    <p className="font-semibold text-[#003b4f]">
                      Approve this payout request for payment processing? No wallet balance
                      is debited until it is marked paid with a verified transaction
                      reference.
                    </p>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => void handleApprove()}
                        className="px-3 py-1.5 rounded bg-[#00749c] text-white font-semibold disabled:opacity-50"
                      >
                        {submitting ? 'Approving…' : 'Confirm Approve'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmMode('none')}
                        className="px-3 py-1.5 rounded border border-slate-300 bg-white font-semibold"
                      >
                        Back
                      </button>
                    </div>
                  </div>
                )}

                {confirmMode === 'paid' && (
                  <div
                    role="alertdialog"
                    aria-label="Confirm payout completion"
                    className="border border-emerald-300 bg-emerald-50 rounded-lg p-3 space-y-2 text-xs"
                  >
                    <p className="font-semibold text-emerald-950">
                      Confirm{' '}
                      {formatAffiliateCurrency(selected.amount, selected.currency)} has been
                      externally transferred with reference{' '}
                      <span className="font-mono">{paymentReference || '(missing)'}</span>?
                      This atomically debits the wallet and writes an immutable ledger entry.
                    </p>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => void handleMarkPaid()}
                        className="px-3 py-1.5 rounded bg-emerald-700 text-white font-semibold disabled:opacity-50"
                      >
                        {submitting ? 'Recording…' : 'Confirm Mark Paid'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmMode('none')}
                        className="px-3 py-1.5 rounded border border-slate-300 bg-white font-semibold"
                      >
                        Back
                      </button>
                    </div>
                  </div>
                )}

                {confirmMode === 'reject' && (
                  <div
                    role="alertdialog"
                    aria-label="Confirm payout rejection"
                    className="border border-red-300 bg-red-50 rounded-lg p-3 space-y-2 text-xs"
                  >
                    <p className="font-semibold text-red-950">
                      Mark this payout request as{' '}
                      <span className="uppercase">{targetRejectStatus}</span>? No balance
                      will be debited.
                    </p>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => void handleRejectOrCancel()}
                        className="px-3 py-1.5 rounded bg-red-700 text-white font-semibold disabled:opacity-50"
                      >
                        {submitting ? 'Updating…' : `Confirm ${targetRejectStatus}`}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmMode('none')}
                        className="px-3 py-1.5 rounded border border-slate-300 bg-white font-semibold"
                      >
                        Back
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="border-t border-slate-200 pt-3 text-xs space-y-1">
                <p className="font-bold text-[#003b4f]">Finalised Payout (Read-Only)</p>
                {selected.payment_reference && (
                  <p className="font-mono">Reference: {selected.payment_reference}</p>
                )}
                {selected.rejection_reason && (
                  <p className="text-red-800">Reason: {selected.rejection_reason}</p>
                )}
                {selected.paid_at && (
                  <p className="text-[#57626c]">
                    Paid {formatShortDate(selected.paid_at)} · Actor{' '}
                    <span className="font-mono">{selected.paid_by ?? '—'}</span>
                  </p>
                )}
                {selected.admin_note && (
                  <p className="text-[#57626c]">Note: {selected.admin_note}</p>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
