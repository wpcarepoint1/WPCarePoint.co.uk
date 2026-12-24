/**
 * Withdrawal Request Module
 * Task: WPCP-P2.64-V01
 *
 * Reads withdrawal minimums dynamically from `affiliate_settings`.
 * Supports bKash, Nagad, Bank Transfer, Payoneer, and Wise.
 * Submits requests strictly through `affiliate_create_payout_request` RPC.
 * Never debits balance client-side — debit occurs only on paid completion.
 */

import { useMemo, useRef, useState, type FormEvent } from 'react';
import { AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import { formatAffiliateCurrency } from '../currency';
import {
  PAYOUT_METHOD_OPTIONS,
  formatShortDate,
  redactPayoutDestination,
  validatePayoutRequestForm,
  type PayoutMethod,
} from '../dashboardHelpers';
import type {
  AffiliateMarket,
  AffiliatePayoutRequest,
  AffiliateProfile,
  AffiliateSettings,
  CreatePayoutRequestInput,
} from '../types';

interface WithdrawalPanelProps {
  profile: AffiliateProfile;
  settings: AffiliateSettings | null;
  payouts: AffiliatePayoutRequest[];
  activeMarket: AffiliateMarket;
  onRequestPayout: (input: CreatePayoutRequestInput) => Promise<AffiliatePayoutRequest>;
}

export function AffiliateWithdrawalPanel({
  profile,
  settings,
  payouts,
  activeMarket,
  onRequestPayout,
}: WithdrawalPanelProps) {
  const defaultMethod: PayoutMethod = activeMarket === 'BDT' ? 'bKash' : 'Wise';
  const [payoutMethod, setPayoutMethod] = useState<PayoutMethod>(defaultMethod);
  const [amount, setAmount] = useState('');
  const [destination, setDestination] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [lastCreated, setLastCreated] = useState<AffiliatePayoutRequest | null>(null);
  const lockRef = useRef(false);

  const selectedMethodMeta =
    PAYOUT_METHOD_OPTIONS.find((m) => m.id === payoutMethod) ?? PAYOUT_METHOD_OPTIONS[0];

  const validation = useMemo(
    () =>
      validatePayoutRequestForm({
        market: activeMarket,
        amount,
        payoutMethod,
        payoutDestination: destination,
        profile,
        settings,
        payouts,
      }),
    [activeMarket, amount, payoutMethod, destination, profile, settings, payouts],
  );

  const marketPayouts = useMemo(
    () => payouts.filter((p) => p.currency === activeMarket).slice(0, 6),
    [payouts, activeMarket],
  );

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (lockRef.current || submitting || !validation.valid || !validation.normalisedAmount) {
      return;
    }

    lockRef.current = true;
    setSubmitting(true);
    setSubmitError(null);
    setLastCreated(null);

    try {
      const created = await onRequestPayout({
        currency: activeMarket,
        amount: validation.normalisedAmount,
        payoutMethod,
        payoutDestination: destination.trim(),
      });
      setLastCreated(created);
      setAmount('');
      setDestination('');
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'Unable to submit withdrawal request right now.',
      );
    } finally {
      lockRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      <section
        aria-labelledby="affiliate-withdrawal-heading"
        className="xl:col-span-7 rounded-2xl border border-[#dde6eb] bg-white p-6 sm:p-7 space-y-5"
      >
        <div className="space-y-1">
          <h2
            id="affiliate-withdrawal-heading"
            className="text-lg font-semibold text-[#003b4f]"
          >
            Request {activeMarket} Withdrawal
          </h2>
          <p className="text-sm text-[#57626c]">
            Minimum configured threshold:{' '}
            <span className="font-mono tabular-nums font-medium text-[#003b4f]">
              {formatAffiliateCurrency(validation.minimum, activeMarket)}
            </span>
            . Read live from programme settings.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-y border-[#e9eff2] py-4">
          <div>
            <p className="text-xs text-[#57626c]">Available Balance</p>
            <p className="text-lg font-semibold font-mono tabular-nums text-[#003b4f]">
              {formatAffiliateCurrency(validation.availableBalance, activeMarket)}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#57626c]">Reserved (Open)</p>
            <p className="text-lg font-semibold font-mono tabular-nums text-[#57626c]">
              {formatAffiliateCurrency(validation.reservedBalance, activeMarket)}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#57626c]">Eligible to Request</p>
            <p className="text-lg font-semibold font-mono tabular-nums text-[#00749c]">
              {formatAffiliateCurrency(validation.requestableBalance, activeMarket)}
            </p>
          </div>
        </div>

        {!profile.is_active && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-[#edd2a4] bg-[#fff9ef] p-4 text-sm text-[#7c4a03]"
          >
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              Your affiliate profile is inactive. Withdrawal requests are disabled.
            </span>
          </div>
        )}

        {submitError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-[#f0c7c7] bg-[#fdf3f3] p-4 text-sm text-[#8a1f1f]"
          >
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{submitError}</span>
          </div>
        )}

        {lastCreated && (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-xl border border-[#b9ddd6] bg-[#f1faf8] p-4 text-sm text-[#0f5c4e]"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-0.5">
              <p className="font-semibold">
                Withdrawal request submitted ({lastCreated.status})
              </p>
              <p className="text-xs">
                {lastCreated.payout_method} ·{' '}
                <span className="font-mono tabular-nums">
                  {formatAffiliateCurrency(lastCreated.amount, lastCreated.currency)}
                </span>{' '}
                · Your available balance is unchanged until payment is completed.
              </p>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="payout-method"
              className="block text-xs font-semibold text-[#003b4f]"
            >
              Payout Method
            </label>
            <select
              id="payout-method"
              disabled={!profile.is_active || submitting}
              value={payoutMethod}
              onChange={(e) => setPayoutMethod(e.target.value as PayoutMethod)}
              className="w-full min-h-[44px] rounded-lg border border-[#b9ccd6] bg-white px-3.5 text-sm text-[#2e2e2e] disabled:bg-[#f1f5f7] focus:border-[#00749c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]/40"
            >
              {PAYOUT_METHOD_OPTIONS.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="payout-amount"
              className="block text-xs font-semibold text-[#003b4f]"
            >
              Amount ({activeMarket === 'BDT' ? '৳ BDT' : '$ USD'})
            </label>
            <input
              id="payout-amount"
              type="text"
              inputMode="decimal"
              required
              disabled={!profile.is_active || submitting}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder={`Min ${validation.minimum}`}
              className="w-full min-h-[44px] rounded-lg border border-[#b9ccd6] bg-white px-3.5 text-sm font-mono tabular-nums text-[#2e2e2e] disabled:bg-[#f1f5f7] focus:border-[#00749c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]/40"
            />
            {amount.trim() && validation.fieldErrors.amount && (
              <p className="text-xs text-[#8a1f1f]">{validation.fieldErrors.amount}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="payout-destination"
              className="block text-xs font-semibold text-[#003b4f]"
            >
              {selectedMethodMeta.destinationLabel}
            </label>
            <input
              id="payout-destination"
              type="text"
              required
              maxLength={255}
              disabled={!profile.is_active || submitting}
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              placeholder={selectedMethodMeta.destinationPlaceholder}
              className="w-full min-h-[44px] rounded-lg border border-[#b9ccd6] bg-white px-3.5 text-sm text-[#2e2e2e] disabled:bg-[#f1f5f7] focus:border-[#00749c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]/40"
            />
            <p className="text-xs text-[#57626c]">
              Stored privately and redacted in standard history views.
            </p>
          </div>

          <button
            type="submit"
            disabled={!validation.valid || submitting}
            className="min-h-[44px] px-6 rounded-lg bg-[#00749c] hover:bg-[#00b2d4] text-white hover:text-[#003b4f] text-sm font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] focus-visible:ring-offset-2"
          >
            {submitting ? 'Submitting Request...' : `Submit ${activeMarket} Withdrawal Request`}
          </button>

          {!validation.valid && validation.reason && (
            <p className="text-xs text-[#57626c]">{validation.reason}</p>
          )}
        </form>

        <p className="text-xs text-[#57626c] flex items-start gap-2 pt-2 border-t border-[#e9eff2]">
          <Info className="h-3.5 w-3.5 shrink-0 mt-0.5 text-[#00749c]" aria-hidden="true" />
          <span>
            Requested and approved payouts reserve funds against duplicate requests but do not debit your available balance until an authorised admin completes payment with a verified transaction reference.
          </span>
        </p>
      </section>

      <aside
        aria-labelledby="affiliate-recent-payouts-heading"
        className="xl:col-span-5 rounded-2xl border border-[#dde6eb] bg-[#f7f9fa] p-6 space-y-4"
      >
        <h3
          id="affiliate-recent-payouts-heading"
          className="text-base font-semibold text-[#003b4f]"
        >
          Recent {activeMarket} Payout Requests
        </h3>

        {marketPayouts.length === 0 ? (
          <p className="text-sm text-[#57626c] py-6">
            No {activeMarket} withdrawal requests submitted yet.
          </p>
        ) : (
          <ul className="divide-y divide-[#dde6eb]">
            {marketPayouts.map((payout) => (
              <li key={payout.id} className="py-3 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-[#003b4f]">
                    {payout.payout_method}
                  </span>
                  <span className="text-sm font-mono tabular-nums font-semibold text-[#003b4f]">
                    {formatAffiliateCurrency(payout.amount, payout.currency)}
                  </span>
                </div>
                <p className="text-xs text-[#57626c]">
                  {payout.status.charAt(0).toUpperCase() + payout.status.slice(1)} ·{' '}
                  {redactPayoutDestination(payout.payout_destination)} ·{' '}
                  {formatShortDate(payout.created_at)}
                </p>
                {payout.payment_reference && (
                  <p className="text-xs font-mono text-[#0f5c4e]">
                    Ref: {payout.payment_reference}
                  </p>
                )}
                {payout.rejection_reason && (
                  <p className="text-xs text-[#8a1f1f]">{payout.rejection_reason}</p>
                )}
              </li>
            ))}
          </ul>
        )}
      </aside>
    </div>
  );
}
