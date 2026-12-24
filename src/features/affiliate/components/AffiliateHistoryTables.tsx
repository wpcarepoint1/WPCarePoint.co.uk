/**
 * Referral & Payout History Tables
 * Task: WPCP-P2.64-V01
 *
 * Searchable, filterable, paginated tables displaying only records belonging
 * to the authenticated affiliate (enforced by Supabase RLS). Payout account
 * details are redacted in ordinary history views.
 */

import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { formatAffiliateCurrency, formatRatePercent } from '../currency';
import {
  filterPayouts,
  filterReferrals,
  formatShortDate,
  paginateItems,
  redactPayoutDestination,
  type ReferralHistoryFilterStatus,
} from '../dashboardHelpers';
import type {
  AffiliateMarket,
  AffiliatePayoutRequest,
  AffiliatePayoutStatus,
  AffiliateReferral,
} from '../types';

interface HistoryTablesProps {
  referrals: AffiliateReferral[];
  payouts: AffiliatePayoutRequest[];
  activeMarket: AffiliateMarket;
  onGoToDealForm: () => void;
}

const PAGE_SIZE = 8;

function formatReferralStatus(status: AffiliateReferral['status']): string {
  switch (status) {
    case 'draft':
      return 'Draft (unearned)';
    case 'pending':
      return 'Pending review';
    case 'approved':
      return 'Approved';
    case 'rejected':
      return 'Rejected';
  }
}

function formatPayoutStatus(status: AffiliatePayoutRequest['status']): string {
  switch (status) {
    case 'requested':
      return 'Requested';
    case 'approved':
      return 'Approved (awaiting payment)';
    case 'paid':
      return 'Paid';
    case 'rejected':
      return 'Rejected';
    case 'cancelled':
      return 'Cancelled';
  }
}

export function AffiliateHistoryTables({
  referrals,
  payouts,
  activeMarket,
  onGoToDealForm,
}: HistoryTablesProps) {
  const [view, setView] = useState<'referrals' | 'payouts'>('referrals');

  // Referral filters
  const [refMarket, setRefMarket] = useState<'all' | AffiliateMarket>(activeMarket);
  const [refStatus, setRefStatus] = useState<ReferralHistoryFilterStatus>('all');
  const [refSearch, setRefSearch] = useState('');
  const [refFrom, setRefFrom] = useState('');
  const [refTo, setRefTo] = useState('');
  const [refPage, setRefPage] = useState(1);

  // Payout filters
  const [payMarket, setPayMarket] = useState<'all' | AffiliateMarket>(activeMarket);
  const [payStatus, setPayStatus] = useState<'all' | AffiliatePayoutStatus>('all');
  const [paySearch, setPaySearch] = useState('');
  const [payFrom, setPayFrom] = useState('');
  const [payTo, setPayTo] = useState('');
  const [payPage, setPayPage] = useState(1);

  // Keep table market filters aligned when the top market switch changes
  useEffect(() => {
    setRefMarket(activeMarket);
    setPayMarket(activeMarket);
    setRefPage(1);
    setPayPage(1);
  }, [activeMarket]);

  const filteredReferrals = useMemo(
    () =>
      filterReferrals(
        referrals,
        {
          market: refMarket,
          status: refStatus,
          search: refSearch,
          fromDate: refFrom,
          toDate: refTo,
        },
        payouts,
      ),
    [referrals, payouts, refMarket, refStatus, refSearch, refFrom, refTo],
  );

  const referralPageData = useMemo(
    () => paginateItems(filteredReferrals, refPage, PAGE_SIZE),
    [filteredReferrals, refPage],
  );

  const filteredPayouts = useMemo(
    () =>
      filterPayouts(payouts, {
        market: payMarket,
        status: payStatus,
        search: paySearch,
        fromDate: payFrom,
        toDate: payTo,
      }),
    [payouts, payMarket, payStatus, paySearch, payFrom, payTo],
  );

  const payoutPageData = useMemo(
    () => paginateItems(filteredPayouts, payPage, PAGE_SIZE),
    [filteredPayouts, payPage],
  );

  return (
    <section
      aria-label="Referral and payout history"
      className="rounded-2xl border border-[#dde6eb] bg-white p-6 space-y-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div
          role="tablist"
          aria-label="History view"
          className="inline-flex items-center gap-1 rounded-lg bg-[#eef3f6] p-1 self-start"
        >
          <button
            type="button"
            role="tab"
            aria-selected={view === 'referrals'}
            onClick={() => setView('referrals')}
            className={`min-h-[36px] px-4 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] ${
              view === 'referrals'
                ? 'bg-white text-[#003b4f] shadow-sm'
                : 'text-[#57626c] hover:text-[#003b4f]'
            }`}
          >
            Referrals ({filteredReferrals.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={view === 'payouts'}
            onClick={() => setView('payouts')}
            className={`min-h-[36px] px-4 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] ${
              view === 'payouts'
                ? 'bg-white text-[#003b4f] shadow-sm'
                : 'text-[#57626c] hover:text-[#003b4f]'
            }`}
          >
            Payouts ({filteredPayouts.length})
          </button>
        </div>

        <p className="text-xs text-[#57626c]">
          Account details are redacted in history views for privacy.
        </p>
      </div>

      {view === 'referrals' ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="relative lg:col-span-2">
              <Search
                className="h-4 w-4 text-[#6c757d] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label="Search referrals"
                value={refSearch}
                onChange={(e) => {
                  setRefSearch(e.target.value);
                  setRefPage(1);
                }}
                placeholder="Search project, country, or note..."
                className="w-full min-h-[40px] rounded-lg border border-[#b9ccd6] bg-white pl-9 pr-3 text-sm text-[#2e2e2e] focus:border-[#00749c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]/40"
              />
            </div>

            <select
              aria-label="Filter referrals by market"
              value={refMarket}
              onChange={(e) => {
                setRefMarket(e.target.value as 'all' | AffiliateMarket);
                setRefPage(1);
              }}
              className="min-h-[40px] rounded-lg border border-[#b9ccd6] bg-white px-3 text-sm text-[#2e2e2e] focus:border-[#00749c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]/40"
            >
              <option value="all">All Markets</option>
              <option value="BDT">BDT (৳)</option>
              <option value="USD">USD ($)</option>
            </select>

            <select
              aria-label="Filter referrals by status"
              value={refStatus}
              onChange={(e) => {
                setRefStatus(e.target.value as ReferralHistoryFilterStatus);
                setRefPage(1);
              }}
              className="min-h-[40px] rounded-lg border border-[#b9ccd6] bg-white px-3 text-sm text-[#2e2e2e] focus:border-[#00749c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]/40"
            >
              <option value="all">All Statuses</option>
              <option value="draft">Draft</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
              <option value="paid">Paid</option>
            </select>

            <div className="grid grid-cols-2 gap-2">
              <input
                type="date"
                aria-label="From date"
                value={refFrom}
                onChange={(e) => {
                  setRefFrom(e.target.value);
                  setRefPage(1);
                }}
                className="min-h-[40px] rounded-lg border border-[#b9ccd6] bg-white px-2 text-xs text-[#2e2e2e] focus:border-[#00749c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]/40"
              />
              <input
                type="date"
                aria-label="To date"
                value={refTo}
                onChange={(e) => {
                  setRefTo(e.target.value);
                  setRefPage(1);
                }}
                className="min-h-[40px] rounded-lg border border-[#b9ccd6] bg-white px-2 text-xs text-[#2e2e2e] focus:border-[#00749c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]/40"
              />
            </div>
          </div>

          {referralPageData.items.length === 0 ? (
            <div className="py-12 text-center space-y-3 border-t border-[#e9eff2]">
              <p className="text-sm font-medium text-[#003b4f]">
                No referrals match your current filters
              </p>
              <p className="text-xs text-[#57626c]">
                Adjust your search or submit a new draft deal to start tracking commissions.
              </p>
              <button
                type="button"
                onClick={onGoToDealForm}
                className="min-h-[40px] px-4 rounded-lg bg-[#00749c] text-white hover:bg-[#00b2d4] hover:text-[#003b4f] text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]"
              >
                Submit Draft Deal
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto border-t border-[#e9eff2]">
              <table className="w-full text-left border-collapse min-w-[760px]">
                <thead>
                  <tr className="border-b border-[#dde6eb] text-xs font-semibold text-[#57626c]">
                    <th className="py-3 pr-4">Project</th>
                    <th className="py-3 px-3">Country</th>
                    <th className="py-3 px-3 text-right">Amount</th>
                    <th className="py-3 px-3 text-right">Applied Rate</th>
                    <th className="py-3 px-3 text-right">Commission</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-3">Submitted</th>
                    <th className="py-3 pl-3">Approved</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e9eff2] text-sm">
                  {referralPageData.items.map((ref) => (
                    <tr key={ref.id} className="hover:bg-[#f7f9fa]">
                      <td className="py-3 pr-4 font-medium text-[#003b4f]">
                        {ref.client_name}
                      </td>
                      <td className="py-3 px-3 text-[#57626c]">
                        {ref.country_code} · {ref.market}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-[#2e2e2e]">
                        {formatAffiliateCurrency(
                          ref.confirmed_project_amount ?? ref.project_amount,
                          ref.market,
                        )}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-[#57626c]">
                        {ref.applied_commission_rate
                          ? formatRatePercent(ref.applied_commission_rate)
                          : '—'}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums font-medium text-[#003b4f]">
                        {ref.calculated_commission
                          ? formatAffiliateCurrency(ref.calculated_commission, ref.market)
                          : '—'}
                      </td>
                      <td className="py-3 px-3 text-xs font-medium text-[#2e2e2e]">
                        {formatReferralStatus(ref.status)}
                      </td>
                      <td className="py-3 px-3 text-xs font-mono tabular-nums text-[#57626c]">
                        {formatShortDate(ref.created_at)}
                      </td>
                      <td className="py-3 pl-3 text-xs font-mono tabular-nums text-[#57626c]">
                        {formatShortDate(ref.approved_at)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {referralPageData.totalPages > 1 && (
            <div className="flex items-center justify-between gap-4 pt-2 border-t border-[#e9eff2]">
              <p className="text-xs font-mono tabular-nums text-[#57626c]">
                Page {referralPageData.page} of {referralPageData.totalPages} · {referralPageData.totalItems} records
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={referralPageData.page <= 1}
                  onClick={() => setRefPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 min-h-[36px] px-3 rounded-lg border border-[#b9ccd6] text-xs font-medium text-[#003b4f] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  Prev
                </button>
                <button
                  type="button"
                  disabled={referralPageData.page >= referralPageData.totalPages}
                  onClick={() => setRefPage((p) => p + 1)}
                  className="inline-flex items-center gap-1 min-h-[36px] px-3 rounded-lg border border-[#b9ccd6] text-xs font-medium text-[#003b4f] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  Next
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="relative lg:col-span-2">
              <Search
                className="h-4 w-4 text-[#6c757d] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label="Search payouts"
                value={paySearch}
                onChange={(e) => {
                  setPaySearch(e.target.value);
                  setPayPage(1);
                }}
                placeholder="Search method or transaction reference..."
                className="w-full min-h-[40px] rounded-lg border border-[#b9ccd6] bg-white pl-9 pr-3 text-sm text-[#2e2e2e] focus:border-[#00749c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]/40"
              />
            </div>

            <select
              aria-label="Filter payouts by market"
              value={payMarket}
              onChange={(e) => {
                setPayMarket(e.target.value as 'all' | AffiliateMarket);
                setPayPage(1);
              }}
              className="min-h-[40px] rounded-lg border border-[#b9ccd6] bg-white px-3 text-sm text-[#2e2e2e] focus:border-[#00749c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]/40"
            >
              <option value="all">All Markets</option>
              <option value="BDT">BDT (৳)</option>
              <option value="USD">USD ($)</option>
            </select>

            <select
              aria-label="Filter payouts by status"
              value={payStatus}
              onChange={(e) => {
                setPayStatus(e.target.value as 'all' | AffiliatePayoutStatus);
                setPayPage(1);
              }}
              className="min-h-[40px] rounded-lg border border-[#b9ccd6] bg-white px-3 text-sm text-[#2e2e2e] focus:border-[#00749c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]/40"
            >
              <option value="all">All Statuses</option>
              <option value="requested">Requested</option>
              <option value="approved">Approved</option>
              <option value="paid">Paid</option>
              <option value="rejected">Rejected</option>
              <option value="cancelled">Cancelled</option>
            </select>

            <div className="grid grid-cols-2 gap-2">
              <input
                type="date"
                aria-label="Payouts from date"
                value={payFrom}
                onChange={(e) => {
                  setPayFrom(e.target.value);
                  setPayPage(1);
                }}
                className="min-h-[40px] rounded-lg border border-[#b9ccd6] bg-white px-2 text-xs text-[#2e2e2e] focus:border-[#00749c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]/40"
              />
              <input
                type="date"
                aria-label="Payouts to date"
                value={payTo}
                onChange={(e) => {
                  setPayTo(e.target.value);
                  setPayPage(1);
                }}
                className="min-h-[40px] rounded-lg border border-[#b9ccd6] bg-white px-2 text-xs text-[#2e2e2e] focus:border-[#00749c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]/40"
              />
            </div>
          </div>

          {payoutPageData.items.length === 0 ? (
            <div className="py-12 text-center space-y-2 border-t border-[#e9eff2]">
              <p className="text-sm font-medium text-[#003b4f]">
                No payout requests match your current filters
              </p>
              <p className="text-xs text-[#57626c]">
                Withdrawal requests appear here once your approved balance meets the market minimum.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto border-t border-[#e9eff2]">
              <table className="w-full text-left border-collapse min-w-[760px]">
                <thead>
                  <tr className="border-b border-[#dde6eb] text-xs font-semibold text-[#57626c]">
                    <th className="py-3 pr-4">Method</th>
                    <th className="py-3 px-3">Account (redacted)</th>
                    <th className="py-3 px-3 text-right">Amount</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-3">Requested</th>
                    <th className="py-3 px-3">Reference</th>
                    <th className="py-3 pl-3">Paid Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e9eff2] text-sm">
                  {payoutPageData.items.map((payout) => (
                    <tr key={payout.id} className="hover:bg-[#f7f9fa]">
                      <td className="py-3 pr-4 font-medium text-[#003b4f]">
                        {payout.payout_method} · {payout.currency}
                      </td>
                      <td className="py-3 px-3 font-mono text-xs text-[#57626c]">
                        {redactPayoutDestination(payout.payout_destination)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums font-medium text-[#003b4f]">
                        {formatAffiliateCurrency(payout.amount, payout.currency)}
                      </td>
                      <td className="py-3 px-3 text-xs font-medium text-[#2e2e2e]">
                        {formatPayoutStatus(payout.status)}
                      </td>
                      <td className="py-3 px-3 text-xs font-mono tabular-nums text-[#57626c]">
                        {formatShortDate(payout.created_at)}
                      </td>
                      <td className="py-3 px-3 text-xs font-mono text-[#57626c]">
                        {payout.payment_reference ?? '—'}
                      </td>
                      <td className="py-3 pl-3 text-xs font-mono tabular-nums text-[#57626c]">
                        {formatShortDate(payout.paid_at)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {payoutPageData.totalPages > 1 && (
            <div className="flex items-center justify-between gap-4 pt-2 border-t border-[#e9eff2]">
              <p className="text-xs font-mono tabular-nums text-[#57626c]">
                Page {payoutPageData.page} of {payoutPageData.totalPages} · {payoutPageData.totalItems} records
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={payoutPageData.page <= 1}
                  onClick={() => setPayPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 min-h-[36px] px-3 rounded-lg border border-[#b9ccd6] text-xs font-medium text-[#003b4f] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  Prev
                </button>
                <button
                  type="button"
                  disabled={payoutPageData.page >= payoutPageData.totalPages}
                  onClick={() => setPayPage((p) => p + 1)}
                  className="inline-flex items-center gap-1 min-h-[36px] px-3 rounded-lg border border-[#b9ccd6] text-xs font-medium text-[#003b4f] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  Next
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
