/**
 * Live Draft Commission Calculator & Deal Submission Form
 * Task: WPCP-P2.64-V01
 *
 * Uses exact BigInt math and the existing TypeScript commission preview helper.
 * Submits ONLY draft referrals through the approved Supabase RPC.
 * Never increases balances, paid totals, lifetime count, tier, or ledger.
 */

import { useMemo, useRef, useState, type FormEvent } from 'react';
import { AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import { formatAffiliateCurrency, formatRatePercent } from '../currency';
import {
  COMMON_COUNTRY_OPTIONS,
  validateDealSubmissionForm,
} from '../dashboardHelpers';
import type {
  AffiliateMarket,
  AffiliateProfile,
  AffiliateReferral,
  AffiliateSettings,
  SubmitReferralInput,
} from '../types';

interface DealCalculatorProps {
  profile: AffiliateProfile;
  settings: AffiliateSettings | null;
  referrals: AffiliateReferral[];
  activeMarket: AffiliateMarket;
  onMarketChange: (market: AffiliateMarket) => void;
  onSubmitDraft: (input: SubmitReferralInput) => Promise<AffiliateReferral>;
}

export function AffiliateDealCalculator({
  profile,
  settings,
  referrals,
  activeMarket,
  onMarketChange,
  onSubmitDraft,
}: DealCalculatorProps) {
  const [clientName, setClientName] = useState('');
  const [countryCode, setCountryCode] = useState<string>(
    activeMarket === 'BDT' ? 'BD' : 'GB',
  );
  const [customCountry, setCustomCountry] = useState('');
  const [useCustomCountry, setUseCustomCountry] = useState(false);
  const [projectAmount, setProjectAmount] = useState('');
  const [proofUrl, setProofUrl] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [lastCreated, setLastCreated] = useState<AffiliateReferral | null>(null);
  const lockRef = useRef(false);

  const effectiveCountry = useCustomCountry ? customCountry : countryCode;

  const validation = useMemo(
    () =>
      validateDealSubmissionForm({
        clientName,
        countryCode: effectiveCountry,
        market: activeMarket,
        projectAmount,
        proofUrl,
        isAffiliateActive: profile.is_active,
        profile,
        settings,
        referrals,
      }),
    [
      clientName,
      effectiveCountry,
      activeMarket,
      projectAmount,
      proofUrl,
      profile,
      settings,
      referrals,
    ],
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
      const created = await onSubmitDraft({
        clientName: clientName.trim(),
        countryCode: effectiveCountry.trim().toUpperCase(),
        market: activeMarket,
        projectAmount: validation.normalisedAmount,
        submitAsPending: false,
        source: 'partner_dashboard',
        proofUrl: proofUrl.trim() || null,
        notes: notes.trim() || null,
      });
      setLastCreated(created);
      setClientName('');
      setProjectAmount('');
      setProofUrl('');
      setNotes('');
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'Unable to submit draft referral right now.',
      );
    } finally {
      lockRef.current = false;
      setSubmitting(false);
    }
  };

  const preview = validation.preview;

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      <section
        aria-labelledby="affiliate-deal-form-heading"
        className="xl:col-span-7 rounded-2xl border border-[#dde6eb] bg-white p-6 sm:p-7 space-y-5"
      >
        <div className="space-y-1">
          <h2
            id="affiliate-deal-form-heading"
            className="text-lg font-semibold text-[#003b4f]"
          >
            Submit Draft Deal
          </h2>
          <p className="text-sm text-[#57626c]">
            All submissions save as <span className="font-medium text-[#003b4f]">draft</span> referrals. Drafts never credit your balance, alter your authoritative tier, or create a ledger entry.
          </p>
        </div>

        {!profile.is_active && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-[#edd2a4] bg-[#fff9ef] p-4 text-sm text-[#7c4a03]"
          >
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              Your affiliate profile is currently inactive. New draft referral submissions are disabled.
            </span>
          </div>
        )}

        {validation.countryWarning && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-[#edd2a4] bg-[#fff9ef] p-4 text-sm text-[#7c4a03]"
          >
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{validation.countryWarning}</span>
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
                Draft referral saved for {lastCreated.client_name}
              </p>
              <p className="text-xs">
                Status: {lastCreated.status} · Amount{' '}
                <span className="font-mono tabular-nums">
                  {formatAffiliateCurrency(lastCreated.project_amount, lastCreated.market)}
                </span>{' '}
                · No commission has been credited yet.
              </p>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="deal-client-name"
              className="block text-xs font-semibold text-[#003b4f]"
            >
              Client or Project Name
            </label>
            <input
              id="deal-client-name"
              type="text"
              required
              minLength={2}
              maxLength={160}
              disabled={!profile.is_active || submitting}
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              placeholder="e.g. Northbridge Bakery WooCommerce Rebuild"
              className="w-full min-h-[44px] rounded-lg border border-[#b9ccd6] bg-white px-3.5 text-sm text-[#2e2e2e] disabled:bg-[#f1f5f7] disabled:text-[#6c757d] focus:border-[#00749c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]/40"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label
                htmlFor="deal-market"
                className="block text-xs font-semibold text-[#003b4f]"
              >
                Market
              </label>
              <select
                id="deal-market"
                value={activeMarket}
                disabled={!profile.is_active || submitting}
                onChange={(e) => onMarketChange(e.target.value as AffiliateMarket)}
                className="w-full min-h-[44px] rounded-lg border border-[#b9ccd6] bg-white px-3.5 text-sm text-[#2e2e2e] disabled:bg-[#f1f5f7] focus:border-[#00749c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]/40"
              >
                <option value="BDT">Bangladesh (BDT — ৳)</option>
                <option value="USD">Global (USD — $)</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor={useCustomCountry ? 'deal-country-custom' : 'deal-country'}
                  className="block text-xs font-semibold text-[#003b4f]"
                >
                  Client Country
                </label>
                <button
                  type="button"
                  onClick={() => setUseCustomCountry((prev) => !prev)}
                  className="text-xs font-medium text-[#00749c] hover:text-[#003b4f] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] rounded"
                >
                  {useCustomCountry ? 'Use list' : 'ISO code'}
                </button>
              </div>
              {useCustomCountry ? (
                <input
                  id="deal-country-custom"
                  type="text"
                  maxLength={2}
                  disabled={!profile.is_active || submitting}
                  value={customCountry}
                  onChange={(e) => setCustomCountry(e.target.value.toUpperCase())}
                  placeholder="e.g. GB, US, BD"
                  className="w-full min-h-[44px] rounded-lg border border-[#b9ccd6] bg-white px-3.5 text-sm font-mono uppercase text-[#2e2e2e] disabled:bg-[#f1f5f7] focus:border-[#00749c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]/40"
                />
              ) : (
                <select
                  id="deal-country"
                  disabled={!profile.is_active || submitting}
                  value={countryCode}
                  onChange={(e) => setCountryCode(e.target.value)}
                  className="w-full min-h-[44px] rounded-lg border border-[#b9ccd6] bg-white px-3.5 text-sm text-[#2e2e2e] disabled:bg-[#f1f5f7] focus:border-[#00749c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]/40"
                >
                  {COMMON_COUNTRY_OPTIONS.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.name} ({c.code})
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="deal-project-amount"
              className="block text-xs font-semibold text-[#003b4f]"
            >
              Project Amount ({activeMarket === 'BDT' ? '৳ BDT' : '$ USD'})
            </label>
            <input
              id="deal-project-amount"
              type="text"
              inputMode="decimal"
              required
              disabled={!profile.is_active || submitting}
              value={projectAmount}
              onChange={(e) => setProjectAmount(e.target.value)}
              placeholder={activeMarket === 'BDT' ? 'e.g. 45000.00' : 'e.g. 1200.00'}
              className="w-full min-h-[44px] rounded-lg border border-[#b9ccd6] bg-white px-3.5 text-sm font-mono tabular-nums text-[#2e2e2e] disabled:bg-[#f1f5f7] focus:border-[#00749c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]/40"
            />
            {projectAmount.trim() && validation.errors.projectAmount && (
              <p className="text-xs text-[#8a1f1f]">{validation.errors.projectAmount}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="deal-proof-url"
              className="block text-xs font-semibold text-[#003b4f]"
            >
              Invoice or Proof URL (optional)
            </label>
            <input
              id="deal-proof-url"
              type="url"
              disabled={!profile.is_active || submitting}
              value={proofUrl}
              onChange={(e) => setProofUrl(e.target.value)}
              placeholder="https://..."
              className="w-full min-h-[44px] rounded-lg border border-[#b9ccd6] bg-white px-3.5 text-sm text-[#2e2e2e] disabled:bg-[#f1f5f7] focus:border-[#00749c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]/40"
            />
            {proofUrl.trim() && validation.errors.proofUrl && (
              <p className="text-xs text-[#8a1f1f]">{validation.errors.proofUrl}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="deal-notes"
              className="block text-xs font-semibold text-[#003b4f]"
            >
              Notes (optional)
            </label>
            <textarea
              id="deal-notes"
              rows={3}
              maxLength={2000}
              disabled={!profile.is_active || submitting}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Project scope summary or client context for review"
              className="w-full rounded-lg border border-[#b9ccd6] bg-white px-3.5 py-2.5 text-sm text-[#2e2e2e] disabled:bg-[#f1f5f7] focus:border-[#00749c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]/40"
            />
          </div>

          <button
            type="submit"
            disabled={!profile.is_active || submitting || !validation.valid}
            className="min-h-[44px] px-6 rounded-lg bg-[#00749c] hover:bg-[#00b2d4] text-white hover:text-[#003b4f] text-sm font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] focus-visible:ring-offset-2"
          >
            {submitting ? 'Saving Draft...' : 'Save Draft Referral'}
          </button>
        </form>
      </section>

      {/* Live Preview Panel */}
      <aside
        aria-labelledby="affiliate-preview-heading"
        className="xl:col-span-5 rounded-2xl border border-[#dde6eb] bg-[#f7f9fa] p-6 space-y-5"
      >
        <div className="space-y-1">
          <h3
            id="affiliate-preview-heading"
            className="text-base font-semibold text-[#003b4f]"
          >
            Live Commission Preview
          </h3>
          <p className="text-xs text-[#57626c]">
            Calculated locally with exact BigInt decimal arithmetic. Final approval amounts are always computed by the PostgreSQL RPC.
          </p>
        </div>

        <div className="border-t border-[#dde6eb] pt-4 space-y-1.5">
          <p className="text-xs font-medium text-[#57626c]">Estimated Commission</p>
          <p className="text-3xl font-semibold font-mono tabular-nums text-[#003b4f]">
            {preview
              ? formatAffiliateCurrency(preview.commission_amount, activeMarket)
              : formatAffiliateCurrency('0.00', activeMarket)}
          </p>
          <p className="text-xs text-[#57626c]">
            Draft estimate only · not earned or withdrawable
          </p>
        </div>

        <dl className="divide-y divide-[#dde6eb] text-sm">
          <div className="py-2.5 flex items-center justify-between gap-4">
            <dt className="text-[#57626c]">Current rolling tier</dt>
            <dd className="font-medium capitalize text-[#003b4f] font-mono tabular-nums">
              {preview
                ? `${preview.rolling_tier} (${formatRatePercent(preview.rolling_tier_rate)})`
                : '—'}
            </dd>
          </div>
          <div className="py-2.5 flex items-center justify-between gap-4">
            <dt className="text-[#57626c]">Lifetime fixed floor</dt>
            <dd className="font-medium text-[#003b4f] font-mono tabular-nums">
              {preview?.lifetime_floor_tier
                ? `${formatRatePercent(preview.lifetime_floor_rate)} locked`
                : 'None yet (50 -> 15%)'}
            </dd>
          </div>
          <div className="py-2.5 flex items-center justify-between gap-4">
            <dt className="text-[#57626c]">Admin override</dt>
            <dd className="font-medium text-[#003b4f] font-mono tabular-nums">
              {preview?.override_rate
                ? `${formatRatePercent(preview.override_rate)}${preview.override_tier ? ` (${preview.override_tier})` : ''}`
                : 'None'}
            </dd>
          </div>
          <div className="py-2.5 flex items-center justify-between gap-4">
            <dt className="text-[#57626c]">Effective commission rate</dt>
            <dd className="font-semibold text-[#00749c] font-mono tabular-nums">
              {preview ? formatRatePercent(preview.effective_rate) : '—'}
            </dd>
          </div>
          <div className="py-2.5 flex items-center justify-between gap-4">
            <dt className="text-[#57626c]">Next milestone</dt>
            <dd className="text-right font-medium text-[#2e2e2e]">
              {preview?.next_milestone
                ? `${preview.next_milestone.remaining} more in ${preview.next_milestone.window_days}d for ${preview.next_milestone.target_tier}`
                : preview
                ? 'Top rolling tier reached'
                : 'Enter a valid amount'}
            </dd>
          </div>
        </dl>

        <p className="text-xs text-[#57626c] flex items-start gap-2 pt-1 leading-relaxed">
          <Info className="h-3.5 w-3.5 shrink-0 mt-0.5 text-[#00749c]" aria-hidden="true" />
          <span>
            Preview only. Final commission locks on the confirmed project amount when an authorised admin approves the referral.
          </span>
        </p>
      </aside>
    </div>
  );
}
