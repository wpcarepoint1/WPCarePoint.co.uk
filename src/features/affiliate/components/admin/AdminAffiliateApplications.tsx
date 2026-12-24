import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Ban,
  CheckCircle2,
  ClipboardList,
  ExternalLink,
  FileEdit,
  History,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { formatChannelLabel } from '../../../account/accountHelpers';
import type { AffiliateApplicationAdminRow } from '../../../account/types';
import type { AdminSetActiveStatusInput } from '../../types';

interface AdminAffiliateApplicationsProps {
  applications: AffiliateApplicationAdminRow[];
  onApproveApplication: (input: {
    applicationId: string;
    adminInternalNote?: string | null;
  }) => Promise<unknown>;
  onRequestResubmission: (input: {
    applicationId: string;
    applicantInstructions: string;
    adminInternalNote?: string | null;
  }) => Promise<unknown>;
  onRejectApplication: (input: {
    applicationId: string;
    applicantReason: string;
    adminInternalNote?: string | null;
    allowResubmission: boolean;
  }) => Promise<unknown>;
  onSetActiveStatus: (input: AdminSetActiveStatusInput) => Promise<unknown>;
  onNotify: (kind: 'success' | 'error', message: string) => void;
}

type StatusFilter =
  | 'pending_review'
  | 'resubmit_required'
  | 'approved'
  | 'rejected'
  | 'all';

type PendingActionModal =
  | { kind: 'approve'; row: AffiliateApplicationAdminRow }
  | { kind: 'resubmit'; row: AffiliateApplicationAdminRow }
  | { kind: 'reject'; row: AffiliateApplicationAdminRow }
  | { kind: 'toggle_active'; row: AffiliateApplicationAdminRow; nextActive: boolean };

export function AdminAffiliateApplications({
  applications,
  onApproveApplication,
  onRequestResubmission,
  onRejectApplication,
  onSetActiveStatus,
  onNotify,
}: AdminAffiliateApplicationsProps) {
  const [filter, setFilter] = useState<StatusFilter>('pending_review');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [modal, setModal] = useState<PendingActionModal | null>(null);
  const [applicantReason, setApplicantReason] = useState('');
  const [internalNote, setInternalNote] = useState('');
  const [allowResubmission, setAllowResubmission] = useState(false);
  const [statusReason, setStatusReason] = useState('');
  const [busy, setBusy] = useState(false);

  const counts = useMemo(() => {
    let pending = 0;
    let resubmit = 0;
    let approved = 0;
    let rejected = 0;
    for (const row of applications) {
      if (row.status === 'pending_review') pending += 1;
      else if (row.status === 'resubmit_required') resubmit += 1;
      else if (row.status === 'approved') approved += 1;
      else if (row.status === 'rejected') rejected += 1;
    }
    return { pending, resubmit, approved, rejected, all: applications.length };
  }, [applications]);

  const filtered = useMemo(() => {
    if (filter === 'all') return applications;
    return applications.filter((row) => row.status === filter);
  }, [applications, filter]);

  const selected = useMemo(
    () => applications.find((row) => row.id === selectedId) ?? filtered[0] ?? null,
    [applications, filtered, selectedId],
  );

  const openModal = (next: PendingActionModal) => {
    setApplicantReason('');
    setInternalNote(next.row.admin_internal_note ?? '');
    setAllowResubmission(false);
    setStatusReason('');
    setModal(next);
  };

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modal || busy) return;
    setBusy(true);

    try {
      if (modal.kind === 'approve') {
        await onApproveApplication({
          applicationId: modal.row.id,
          adminInternalNote: internalNote.trim() || null,
        });
        onNotify(
          'success',
          `Approved ${modal.row.applicant_name} with affiliate entitlement (customer role unchanged).`,
        );
      } else if (modal.kind === 'resubmit') {
        if (applicantReason.trim().length < 10) {
          onNotify(
            'error',
            'Provide applicant-safe resubmission instructions (at least 10 characters).',
          );
          setBusy(false);
          return;
        }
        await onRequestResubmission({
          applicationId: modal.row.id,
          applicantInstructions: applicantReason.trim(),
          adminInternalNote: internalNote.trim() || null,
        });
        onNotify(
          'success',
          `Requested resubmission from ${modal.row.applicant_name}.`,
        );
      } else if (modal.kind === 'reject') {
        if (applicantReason.trim().length < 3) {
          onNotify(
            'error',
            'Provide an applicant-visible explanation (at least 3 characters).',
          );
          setBusy(false);
          return;
        }
        await onRejectApplication({
          applicationId: modal.row.id,
          applicantReason: applicantReason.trim(),
          adminInternalNote: internalNote.trim() || null,
          allowResubmission,
        });
        onNotify('success', `Rejected application from ${modal.row.applicant_name}.`);
      } else if (modal.kind === 'toggle_active' && modal.row.affiliate_id) {
        if (statusReason.trim().length < 3) {
          onNotify('error', 'Provide a reason (at least 3 characters).');
          setBusy(false);
          return;
        }
        await onSetActiveStatus({
          affiliateId: modal.row.affiliate_id,
          isActive: modal.nextActive,
          reason: statusReason.trim(),
        });
        onNotify(
          'success',
          modal.nextActive
            ? `Reactivated partner ${modal.row.applicant_name}.`
            : `Suspended partner ${modal.row.applicant_name}.`,
        );
      }
      setModal(null);
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error ? err.message : 'Unable to complete application action.',
      );
    } finally {
      setBusy(false);
    }
  };

  const filterButtons: ReadonlyArray<{ id: StatusFilter; label: string; count: number }> = [
    { id: 'pending_review', label: 'Pending Review', count: counts.pending },
    { id: 'resubmit_required', label: 'Resubmit Required', count: counts.resubmit },
    { id: 'approved', label: 'Approved', count: counts.approved },
    { id: 'rejected', label: 'Rejected', count: counts.rejected },
    { id: 'all', label: 'All', count: counts.all },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter applications">
          {filterButtons.map((btn) => (
            <button
              key={btn.id}
              type="button"
              onClick={() => setFilter(btn.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                filter === btn.id
                  ? 'bg-[#003b4f] text-white border-[#003b4f]'
                  : 'bg-white text-[#57626c] border-slate-200 hover:bg-slate-50'
              }`}
            >
              <span>{btn.label}</span>
              <span className="font-mono opacity-80">{btn.count}</span>
            </button>
          ))}
        </div>
        <p className="text-xs text-[#57626c]">
          Internal review notes are strictly admin-only and never visible to applicants.
        </p>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-2">
          <ClipboardList className="w-7 h-7 text-slate-400 mx-auto" aria-hidden="true" />
          <p className="text-sm font-semibold text-[#003b4f]">
            No applications in this queue
          </p>
          <p className="text-xs text-[#57626c]">
            Customer affiliate applications submitted from /account/affiliate/ appear here.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* List */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-100">
            {filtered.map((row) => {
              const isSelected = selected?.id === row.id;
              return (
                <button
                  key={row.id}
                  type="button"
                  onClick={() => setSelectedId(row.id)}
                  className={`w-full text-left p-4 transition-colors cursor-pointer space-y-1.5 ${
                    isSelected ? 'bg-[#eef5f8]' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-sm font-semibold text-[#003b4f] truncate">
                      {row.applicant_name}
                    </span>
                    <span
                      className={`text-[10px] font-semibold uppercase tracking-wide px-1.5 py-0.5 rounded border shrink-0 ${
                        row.status === 'approved'
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : row.status === 'rejected'
                          ? 'bg-red-50 text-red-800 border-red-200'
                          : 'bg-amber-50 text-amber-800 border-amber-200'
                      }`}
                    >
                      {row.status.replace('_', ' ')}
                    </span>
                  </div>
                  <p className="text-xs text-[#57626c] truncate">{row.applicant_email}</p>
                  <div className="flex items-center justify-between text-[11px] text-[#57626c]">
                    <span className="font-mono">
                      {row.preferred_market} · {row.country_code}
                      {row.previous_application_id ? ' · Resubmitted' : ''}
                    </span>
                    <span>
                      {new Date(row.created_at).toLocaleDateString('en-GB')}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Detail Inspector */}
          {selected && (
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <h3 className="text-lg font-bold text-[#003b4f]">
                    {selected.applicant_name}
                  </h3>
                  <p className="text-xs text-[#57626c] font-mono">
                    {selected.applicant_email}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-mono px-2 py-1 rounded bg-slate-100 text-[#003b4f]">
                    {selected.preferred_market} / {selected.country_code}
                  </span>
                  {selected.previous_application_id && (
                    <span className="inline-flex items-center gap-1 text-xs px-2 py-1 rounded border border-amber-200 bg-amber-50 text-amber-900">
                      <History className="w-3 h-3" aria-hidden="true" />
                      Resubmission
                    </span>
                  )}
                  {selected.customer_account_status && (
                    <span className="text-xs px-2 py-1 rounded border border-slate-200 text-[#57626c]">
                      Account: {selected.customer_account_status}
                    </span>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <p className="font-semibold text-[#003b4f]">Submitted</p>
                  <p className="text-[#57626c] mt-0.5">
                    {new Date(selected.created_at).toLocaleString('en-GB')}
                  </p>
                </div>
                <div>
                  <p className="font-semibold text-[#003b4f]">Terms Accepted</p>
                  <p className="text-[#57626c] mt-0.5">
                    {selected.terms_accepted
                      ? `Yes (${new Date(selected.terms_accepted_at).toLocaleDateString('en-GB')})`
                      : 'No'}
                  </p>
                </div>
                {selected.customer_company_name && (
                  <div>
                    <p className="font-semibold text-[#003b4f]">Company</p>
                    <p className="text-[#57626c] mt-0.5">
                      {selected.customer_company_name}
                    </p>
                  </div>
                )}
                {selected.website_url && (
                  <div>
                    <p className="font-semibold text-[#003b4f]">Website / Channel</p>
                    <a
                      href={selected.website_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[#00749c] hover:underline mt-0.5 break-all"
                    >
                      <span>{selected.website_url}</span>
                      <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                    </a>
                  </div>
                )}
              </div>

              <div className="space-y-1.5 text-xs">
                <p className="font-semibold text-[#003b4f]">Promotion Channels</p>
                <div className="flex flex-wrap gap-1.5">
                  {selected.promotion_channels.map((ch) => (
                    <span
                      key={ch}
                      className="px-2 py-1 rounded border border-slate-200 bg-slate-50 text-[#2e2e2e]"
                    >
                      {formatChannelLabel(ch)}
                    </span>
                  ))}
                </div>
              </div>

              {selected.audience_description && (
                <div className="space-y-1.5 text-xs">
                  <p className="font-semibold text-[#003b4f]">Audience / Business Description</p>
                  <p className="text-[#2e2e2e] bg-slate-50 border border-slate-200 rounded-lg p-3 whitespace-pre-wrap">
                    {selected.audience_description}
                  </p>
                </div>
              )}

              <div className="space-y-1.5 text-xs">
                <p className="font-semibold text-[#003b4f]">Relevant Experience</p>
                <p className="text-[#2e2e2e] bg-slate-50 border border-slate-200 rounded-lg p-3 whitespace-pre-wrap">
                  {selected.relevant_experience}
                </p>
              </div>

              <div className="space-y-1.5 text-xs">
                <p className="font-semibold text-[#003b4f]">Reason for Applying</p>
                <p className="text-[#2e2e2e] bg-slate-50 border border-slate-200 rounded-lg p-3 whitespace-pre-wrap">
                  {selected.application_reason}
                </p>
              </div>

              {selected.affiliate_referral_code && (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-950 flex flex-wrap items-center justify-between gap-2">
                  <span>
                    Linked Affiliate Code:{' '}
                    <code className="font-mono font-bold">
                      {selected.affiliate_referral_code}
                    </code>{' '}
                    · Status:{' '}
                    <strong>{selected.affiliate_is_active ? 'Active' : 'Suspended'}</strong>
                  </span>
                </div>
              )}

              {selected.applicant_resubmission_instructions && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950 space-y-1">
                  <p className="font-semibold">
                    Applicant-Visible Resubmission Instructions
                  </p>
                  <p className="whitespace-pre-wrap">
                    {selected.applicant_resubmission_instructions}
                  </p>
                </div>
              )}

              {selected.applicant_rejection_reason && (
                <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-900 space-y-1">
                  <p className="font-semibold">
                    Applicant-Visible Rejection Explanation (Resubmission:{' '}
                    {selected.resubmission_allowed ? 'Allowed' : 'Closed'})
                  </p>
                  <p>{selected.applicant_rejection_reason}</p>
                </div>
              )}

              {selected.admin_internal_note && (
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-[#57626c] space-y-1">
                  <p className="font-semibold text-[#003b4f]">
                    Internal Admin Note (hidden from applicant)
                  </p>
                  <p>{selected.admin_internal_note}</p>
                </div>
              )}

              {/* Actions */}
              <div className="flex flex-wrap gap-2.5 border-t border-slate-100 pt-4">
                {selected.status === 'pending_review' && (
                  <>
                    <button
                      type="button"
                      onClick={() => openModal({ kind: 'approve', row: selected })}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                      Approve Partner
                    </button>
                    <button
                      type="button"
                      onClick={() => openModal({ kind: 'resubmit', row: selected })}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-semibold cursor-pointer"
                    >
                      <FileEdit className="w-4 h-4" aria-hidden="true" />
                      Request Resubmission
                    </button>
                    <button
                      type="button"
                      onClick={() => openModal({ kind: 'reject', row: selected })}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-red-300 bg-white hover:bg-red-50 text-red-800 text-xs font-semibold cursor-pointer"
                    >
                      <XCircle className="w-4 h-4" aria-hidden="true" />
                      Reject Application
                    </button>
                  </>
                )}

                {selected.status === 'approved' && selected.affiliate_id && (
                  <button
                    type="button"
                    onClick={() =>
                      openModal({
                        kind: 'toggle_active',
                        row: selected,
                        nextActive: !selected.affiliate_is_active,
                      })
                    }
                    className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer border ${
                      selected.affiliate_is_active
                        ? 'border-red-300 text-red-800 hover:bg-red-50'
                        : 'border-emerald-300 text-emerald-800 hover:bg-emerald-50'
                    }`}
                  >
                    {selected.affiliate_is_active ? (
                      <>
                        <Ban className="w-4 h-4" aria-hidden="true" />
                        Suspend Affiliate Access
                      </>
                    ) : (
                      <>
                        <RotateCcw className="w-4 h-4" aria-hidden="true" />
                        Reactivate Affiliate Access
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Confirmation Dialog */}
      {modal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="app-action-dialog-title"
        >
          <form
            onSubmit={(e) => void handleConfirm(e)}
            className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-xl p-6 space-y-4"
          >
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-[#00749c] shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-1">
                <h3
                  id="app-action-dialog-title"
                  className="text-base font-bold text-[#003b4f]"
                >
                  {modal.kind === 'approve'
                    ? 'Approve Affiliate Application'
                    : modal.kind === 'resubmit'
                    ? 'Request Application Resubmission'
                    : modal.kind === 'reject'
                    ? 'Reject Affiliate Application'
                    : modal.nextActive
                    ? 'Reactivate Affiliate Partner'
                    : 'Suspend Affiliate Partner'}
                </h3>
                <p className="text-xs text-[#57626c]">
                  {modal.kind === 'approve'
                    ? `Atomically unlocks affiliate entitlement inside ${modal.row.applicant_name}'s existing customer account (role remains customer).`
                    : modal.kind === 'resubmit'
                    ? `Ask ${modal.row.applicant_name} to update and resubmit. Zero affiliate privileges are granted until approved.`
                    : modal.kind === 'reject'
                    ? `Zero affiliate privileges will be granted to ${modal.row.applicant_name}.`
                    : modal.nextActive
                    ? `Restore partner dashboard access for ${modal.row.applicant_name}.`
                    : `Block partner dashboard access for ${modal.row.applicant_name} while preserving historical records.`}
                </p>
              </div>
            </div>

            {modal.kind === 'resubmit' && (
              <div className="space-y-1.5">
                <label
                  htmlFor="resubmit-instructions"
                  className="block text-xs font-semibold text-[#003b4f]"
                >
                  Applicant-Safe Resubmission Instructions * (10–1,000 chars)
                </label>
                <textarea
                  id="resubmit-instructions"
                  required
                  minLength={10}
                  maxLength={1000}
                  rows={3}
                  value={applicantReason}
                  onChange={(e) => setApplicantReason(e.target.value)}
                  placeholder="Tell the applicant clearly what details or links to add before resubmitting."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-[#00749c]"
                />
              </div>
            )}

            {modal.kind === 'reject' && (
              <>
                <div className="space-y-1.5">
                  <label
                    htmlFor="reject-applicant-reason"
                    className="block text-xs font-semibold text-[#003b4f]"
                  >
                    Applicant-Visible Explanation *
                  </label>
                  <textarea
                    id="reject-applicant-reason"
                    required
                    rows={3}
                    value={applicantReason}
                    onChange={(e) => setApplicantReason(e.target.value)}
                    placeholder="Clear explanation shown to the applicant."
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-[#00749c]"
                  />
                </div>

                <label className="flex items-center gap-2 text-xs text-[#2e2e2e] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={allowResubmission}
                    onChange={(e) => setAllowResubmission(e.target.checked)}
                    className="h-4 w-4 accent-[#00749c]"
                  />
                  <span>Allow applicant to submit a revised application later</span>
                </label>
              </>
            )}

            {(modal.kind === 'approve' ||
              modal.kind === 'resubmit' ||
              modal.kind === 'reject') && (
              <div className="space-y-1.5">
                <label
                  htmlFor="app-internal-note"
                  className="block text-xs font-semibold text-[#003b4f]"
                >
                  Internal Admin Note (optional, hidden from applicant)
                </label>
                <textarea
                  id="app-internal-note"
                  rows={2}
                  value={internalNote}
                  onChange={(e) => setInternalNote(e.target.value)}
                  placeholder="Optional internal audit note"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-[#00749c]"
                />
              </div>
            )}

            {modal.kind === 'toggle_active' && (
              <div className="space-y-1.5">
                <label
                  htmlFor="app-status-reason"
                  className="block text-xs font-semibold text-[#003b4f]"
                >
                  Audit Reason *
                </label>
                <textarea
                  id="app-status-reason"
                  required
                  rows={2}
                  value={statusReason}
                  onChange={(e) => setStatusReason(e.target.value)}
                  placeholder="Reason recorded in affiliate audit log"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-[#00749c]"
                />
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => setModal(null)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-[#57626c] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className={`px-4 py-2 rounded-lg text-xs font-semibold text-white cursor-pointer disabled:opacity-60 ${
                  modal.kind === 'approve' || (modal.kind === 'toggle_active' && modal.nextActive)
                    ? 'bg-emerald-700 hover:bg-emerald-800'
                    : modal.kind === 'resubmit'
                    ? 'bg-amber-700 hover:bg-amber-800'
                    : 'bg-red-700 hover:bg-red-800'
                }`}
              >
                {busy ? 'Processing…' : 'Confirm'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
