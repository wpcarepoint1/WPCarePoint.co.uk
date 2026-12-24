/**
 * WPCarePoint Affiliate Application & Status Page (/account/affiliate/)
 * Task: WPCP-P2.67-V01
 *
 * Strictly enforces status-gated views on the single `customer` account:
 *   - not_applied       -> programme summary + structured application form
 *   - pending_review    -> Application Under Review (zero referral links/balances)
 *   - resubmit_required -> applicant-safe instructions (NEVER internal notes) + prefilled edit/resubmit form
 *   - approved          -> CTA straight into unified /account/?section=affiliate
 *   - rejected          -> applicant-visible reason (never internal notes) + reapply iff allowed
 *   - suspended         -> suspended notice preserving history
 */

import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Ban,
  CheckCircle2,
  Clock,
  FileEdit,
  History,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { formatAffiliateCurrency, formatRatePercent } from '../../affiliate/currency';
import { inferMarketForCountry } from '../../affiliate/marketValidation';
import type { AffiliateMarket } from '../../affiliate/types';
import {
  ACCOUNT_AFFILIATE_ROUTE,
  ACCOUNT_AFFILIATE_SECTION_ROUTE,
  ACCOUNT_LOGIN_ROUTE,
  COMMON_COUNTRY_OPTIONS,
  PROMOTION_CHANNEL_OPTIONS,
  formatChannelLabel,
  validateAffiliateApplicationDraft,
} from '../accountHelpers';
import { useCustomerAccount } from '../useCustomerAccount';
import { AccountShell, AccountUnconfiguredNotice } from './AccountShell';

interface AffiliateApplicationPageProps {
  onNavigate: (path: string) => void;
}

export function AffiliateApplicationPage({ onNavigate }: AffiliateApplicationPageProps) {
  const {
    configStatus,
    authState,
    user,
    profile,
    affiliateStatus,
    settings,
    errorMessage,
    signOut,
    submitApplication,
    reload,
  } = useCustomerAccount();

  const [applicantName, setApplicantName] = useState('');
  const [countryCode, setCountryCode] = useState('GB');
  const [preferredMarket, setPreferredMarket] = useState<AffiliateMarket>('USD');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [promotionChannels, setPromotionChannels] = useState<string[]>([]);
  const [audienceDescription, setAudienceDescription] = useState('');
  const [relevantExperience, setRelevantExperience] = useState('');
  const [applicationReason, setApplicationReason] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(false);

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);
  const [prefilledFromAppId, setPrefilledFromAppId] = useState<string | null>(null);

  useEffect(() => {
    if (profile) {
      setApplicantName((prev) => prev || profile.full_name);
      setWebsiteUrl((prev) => prev || profile.website_url || '');
      if (profile.country_code) {
        setCountryCode(profile.country_code);
        const inferred = inferMarketForCountry(profile.country_code);
        if (inferred) setPreferredMarket(inferred);
      }
    }
  }, [profile]);

  // Prefill editable form when the reviewer requests a resubmission
  useEffect(() => {
    const app = affiliateStatus?.application;
    if (
      affiliateStatus?.status === 'resubmit_required' &&
      app &&
      prefilledFromAppId !== app.id
    ) {
      setApplicantName(app.applicant_name);
      setCountryCode(app.country_code);
      setPreferredMarket(app.preferred_market);
      setWebsiteUrl(app.website_url ?? '');
      setPromotionChannels(app.promotion_channels ?? []);
      setAudienceDescription(app.audience_description ?? '');
      setRelevantExperience(app.relevant_experience);
      setApplicationReason(app.application_reason);
      setTermsAccepted(false);
      setPrefilledFromAppId(app.id);
    }
  }, [affiliateStatus, prefilledFromAppId]);

  useEffect(() => {
    if (authState === 'unauthenticated') {
      onNavigate(
        `${ACCOUNT_LOGIN_ROUTE}?returnTo=${encodeURIComponent(ACCOUNT_AFFILIATE_ROUTE)}`,
      );
    }
  }, [authState, onNavigate]);

  if (authState === 'unconfigured') {
    return (
      <AccountUnconfiguredNotice
        configStatus={configStatus}
        onNavigate={onNavigate}
      />
    );
  }

  if (authState === 'loading' || authState === 'unauthenticated') {
    return (
      <AccountShell
        title="Affiliate Programme"
        subtitle="Checking your application status…"
        activeSection="affiliate"
        onNavigate={onNavigate}
      >
        <div className="max-w-lg rounded-2xl border border-[#dde6eb] bg-white p-8 space-y-3">
          <div className="h-4 w-44 rounded bg-[#e6edf1] animate-pulse" />
          <div className="h-4 w-full rounded bg-[#eef3f6] animate-pulse" />
        </div>
      </AccountShell>
    );
  }

  if (authState === 'error' || !profile || !affiliateStatus) {
    return (
      <AccountShell
        title="Affiliate Programme"
        subtitle="We could not load your affiliate application status."
        userEmail={user?.email}
        activeSection="affiliate"
        onNavigate={onNavigate}
        onSignOut={() => void signOut()}
      >
        <div
          role="alert"
          className="max-w-lg rounded-2xl border border-[#f0c7c7] bg-[#fdf3f3] p-6 space-y-4"
        >
          <p className="text-sm text-[#8a1f1f]">
            {errorMessage ?? 'Please retry loading your application status.'}
          </p>
          <button
            type="button"
            onClick={() => void reload()}
            className="min-h-[40px] px-4 rounded-lg bg-[#00749c] text-white text-sm font-semibold cursor-pointer"
          >
            Retry
          </button>
        </div>
      </AccountShell>
    );
  }

  const toggleChannel = (id: string) => {
    setPromotionChannels((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleCountryChange = (nextCode: string) => {
    setCountryCode(nextCode);
    const inferred = inferMarketForCountry(nextCode);
    if (inferred) {
      setPreferredMarket(inferred);
    }
  };

  const handleSubmitApplication = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    setSubmitSuccess(null);

    const check = validateAffiliateApplicationDraft({
      applicantName,
      countryCode,
      preferredMarket,
      websiteUrl,
      promotionChannels,
      audienceDescription,
      relevantExperience,
      applicationReason,
      termsAccepted,
    });

    if (!check.valid || !check.value) {
      setFieldErrors(check.errors);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);
    try {
      await submitApplication(check.value);
      setSubmitSuccess(
        affiliateStatus.status === 'resubmit_required'
          ? 'Updated application submitted. Your previous submission is preserved in history while our team reviews the revision.'
          : 'Application received. It is now pending review by the WPCarePoint team.',
      );
      setTermsAccepted(false);
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'Unable to submit your affiliate application.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const showApplicationForm =
    affiliateStatus.status === 'not_applied' ||
    affiliateStatus.status === 'resubmit_required' ||
    (affiliateStatus.status === 'rejected' && affiliateStatus.can_apply);

  const isExcludedFromBothMarkets = countryCode === 'IN' || countryCode === 'PK';
  const history = affiliateStatus.application_history ?? [];

  return (
    <AccountShell
      title="Affiliate Partner Programme"
      subtitle="Apply from your existing customer account and track your approval status."
      userEmail={profile.email}
      activeSection="affiliate"
      onNavigate={onNavigate}
      onSignOut={() => void signOut()}
    >
      {/* Programme Rules Summary */}
      <section className="rounded-2xl border border-[#dde6eb] bg-white p-6 space-y-4">
        <h2 className="text-base font-semibold text-[#003b4f]">
          Commission & Eligibility Summary
        </h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="rounded-xl border border-[#e9eff2] bg-[#f7f9fa] p-3.5 space-y-1">
            <p className="text-[#57626c] font-medium">Starter Rate</p>
            <p className="text-lg font-bold font-mono text-[#003b4f]">
              {settings ? formatRatePercent(settings.rate_starter) : 'Published on approval'}
            </p>
          </div>
          <div className="rounded-xl border border-[#e9eff2] bg-[#f7f9fa] p-3.5 space-y-1">
            <p className="text-[#57626c] font-medium">Rising / Pro / Elite</p>
            <p className="text-sm font-bold font-mono text-[#003b4f]">
              {settings
                ? `${formatRatePercent(settings.rate_rising)} / ${formatRatePercent(settings.rate_pro)} / ${formatRatePercent(settings.rate_elite)}`
                : 'Performance tiers'}
            </p>
          </div>
          <div className="rounded-xl border border-[#e9eff2] bg-[#f7f9fa] p-3.5 space-y-1">
            <p className="text-[#57626c] font-medium">BDT Minimum Payout</p>
            <p className="text-lg font-bold font-mono text-[#00749c]">
              {settings
                ? formatAffiliateCurrency(settings.min_withdrawal_bdt, 'BDT')
                : 'BD only'}
            </p>
          </div>
          <div className="rounded-xl border border-[#e9eff2] bg-[#f7f9fa] p-3.5 space-y-1">
            <p className="text-[#57626c] font-medium">USD Minimum Payout</p>
            <p className="text-lg font-bold font-mono text-[#00749c]">
              {settings
                ? formatAffiliateCurrency(settings.min_withdrawal_usd, 'USD')
                : 'Global market'}
            </p>
          </div>
        </div>
        <p className="text-xs text-[#57626c]">
          Market rules: <strong>Bangladesh (BDT)</strong> is strictly for Bangladesh (BD).{' '}
          <strong>Global (USD)</strong> is available internationally excluding Bangladesh
          (BD), India (IN), and Pakistan (PK). Submitting an application never changes your{' '}
          <code className="font-mono">customer</code> account role—approval unlocks partner
          features directly inside your unified <code className="font-mono">/account/</code>{' '}
          dashboard.
        </p>
      </section>

      {submitSuccess && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl border border-[#bfe0c9] bg-[#f2fbf5] p-4 text-sm text-[#1f5c35]"
        >
          <CheckCircle2 className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{submitSuccess}</span>
        </div>
      )}

      {/* APPROVED STATE */}
      {affiliateStatus.status === 'approved' && affiliateStatus.affiliate && (
        <section className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-6 sm:p-8 space-y-4">
          <div className="flex items-start gap-3">
            <ShieldCheck className="h-6 w-6 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1.5">
              <h2 className="text-xl font-semibold text-emerald-950">
                Approved Affiliate Partner
              </h2>
              <p className="text-sm text-emerald-900">
                Your partner entitlement is unlocked inside your unified account dashboard.
                Referral code:{' '}
                <code className="font-mono font-bold">
                  {affiliateStatus.affiliate.referral_code}
                </code>
                .
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate(ACCOUNT_AFFILIATE_SECTION_ROUTE)}
            className="inline-flex items-center gap-2 min-h-[44px] px-5 rounded-lg bg-[#00749c] text-white hover:bg-[#00b2d4] hover:text-[#003b4f] text-sm font-semibold cursor-pointer"
          >
            <span>Open Affiliate Section in My Account</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </section>
      )}

      {/* PENDING REVIEW STATE */}
      {affiliateStatus.status === 'pending_review' && affiliateStatus.application && (
        <section className="rounded-2xl border border-amber-200 bg-amber-50/70 p-6 sm:p-8 space-y-4">
          <div className="flex items-start gap-3">
            <Clock className="h-6 w-6 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1.5">
              <h2 className="text-xl font-semibold text-amber-950">
                Application Under Review
              </h2>
              <p className="text-sm text-amber-900">
                Thank you for applying. Our team is reviewing your submission. Referral
                links, commission balances, and partner tools remain locked inside your
                account until your application is approved.
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-amber-200/80 bg-white p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <span className="text-[#57626c]">Submitted Market:</span>{' '}
              <strong className="text-[#003b4f]">
                {affiliateStatus.application.preferred_market} ({affiliateStatus.application.country_code})
              </strong>
            </div>
            <div>
              <span className="text-[#57626c]">Submitted On:</span>{' '}
              <strong className="text-[#003b4f]">
                {new Date(affiliateStatus.application.created_at).toLocaleDateString('en-GB')}
              </strong>
            </div>
            <div className="sm:col-span-2">
              <span className="text-[#57626c]">Promotion Channels:</span>{' '}
              <strong className="text-[#003b4f]">
                {affiliateStatus.application.promotion_channels
                  .map(formatChannelLabel)
                  .join(', ')}
              </strong>
            </div>
          </div>
        </section>
      )}

      {/* RESUBMIT REQUIRED STATE (applicant-safe instructions ONLY — never internal admin notes) */}
      {affiliateStatus.status === 'resubmit_required' && affiliateStatus.application && (
        <section className="rounded-2xl border border-amber-300 bg-amber-50/80 p-6 space-y-3">
          <div className="flex items-start gap-3">
            <FileEdit className="h-5 w-5 text-amber-800 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1.5">
              <h2 className="text-lg font-semibold text-amber-950">
                Resubmission Required
              </h2>
              <p className="text-sm text-amber-900 whitespace-pre-wrap">
                {affiliateStatus.application.applicant_resubmission_instructions ??
                  'Our review team requested additional information before making a decision.'}
              </p>
              <p className="text-xs text-amber-900/80">
                Your previous submission has been pre-filled below. Updating and
                resubmitting creates a new review request while preserving your earlier
                submission in history.
              </p>
            </div>
          </div>
        </section>
      )}

      {/* SUSPENDED STATE */}
      {affiliateStatus.status === 'suspended' && (
        <section className="rounded-2xl border border-red-200 bg-red-50/70 p-6 sm:p-8 space-y-3">
          <div className="flex items-start gap-3">
            <Ban className="h-6 w-6 text-red-700 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1.5">
              <h2 className="text-xl font-semibold text-red-950">
                Partner Access Suspended
              </h2>
              <p className="text-sm text-red-900">
                Your affiliate partner entitlement is currently suspended and locked inside
                your account. Historical referral and payout records are preserved, and your
                standard customer account remains active.
              </p>
            </div>
          </div>
        </section>
      )}

      {/* REJECTED STATE */}
      {affiliateStatus.status === 'rejected' && affiliateStatus.application && (
        <section className="rounded-2xl border border-red-200 bg-red-50/60 p-6 space-y-3">
          <div className="flex items-start gap-3">
            <AlertCircle className="h-5 w-5 text-red-700 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1.5">
              <h2 className="text-lg font-semibold text-red-950">
                Previous Application Not Approved
              </h2>
              <p className="text-sm text-red-900">
                {affiliateStatus.application.applicant_rejection_reason ??
                  'Your application was not approved at this time.'}
              </p>
              <p className="text-xs text-[#57626c]">
                {affiliateStatus.can_apply
                  ? 'You may submit an updated application below.'
                  : 'Re-application is currently closed for this account.'}
              </p>
            </div>
          </div>
        </section>
      )}

      {/* APPLICATION FORM */}
      {showApplicationForm && (
        <section className="rounded-2xl border border-[#dde6eb] bg-white p-6 sm:p-8 space-y-6">
          <div className="space-y-1 border-b border-[#e9eff2] pb-4">
            <h2 className="text-lg font-semibold text-[#003b4f]">
              {affiliateStatus.status === 'resubmit_required'
                ? 'Edit & Resubmit Your Application'
                : affiliateStatus.status === 'rejected'
                ? 'Submit a Revised Affiliate Application'
                : 'Affiliate Partner Application'}
            </h2>
            <p className="text-xs text-[#57626c]">
              Every submission enters <code className="font-mono">pending_review</code>{' '}
              status and requires manual approval from a WPCarePoint administrator.
            </p>
          </div>

          {submitError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-[#f0c7c7] bg-[#fdf3f3] p-3.5 text-xs text-[#8a1f1f]"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{submitError}</span>
            </div>
          )}

          <form onSubmit={(e) => void handleSubmitApplication(e)} className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="app-name"
                  className="block text-xs font-semibold text-[#003b4f]"
                >
                  Full Name *
                </label>
                <input
                  id="app-name"
                  type="text"
                  required
                  value={applicantName}
                  onChange={(e) => setApplicantName(e.target.value)}
                  className="w-full min-h-[42px] px-3.5 rounded-lg border border-[#c6d5dd] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#00749c]"
                />
                {fieldErrors.applicantName && (
                  <p className="text-xs text-[#8a1f1f]">{fieldErrors.applicantName}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="app-email"
                  className="block text-xs font-semibold text-[#003b4f]"
                >
                  Account Email (read-only)
                </label>
                <input
                  id="app-email"
                  type="email"
                  readOnly
                  value={profile.email}
                  className="w-full min-h-[42px] px-3.5 rounded-lg border border-[#dde6eb] bg-[#f7f9fa] text-sm text-[#57626c]"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="app-country"
                  className="block text-xs font-semibold text-[#003b4f]"
                >
                  Country *
                </label>
                <select
                  id="app-country"
                  required
                  value={countryCode}
                  onChange={(e) => handleCountryChange(e.target.value)}
                  className="w-full min-h-[42px] px-3.5 rounded-lg border border-[#c6d5dd] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#00749c]"
                >
                  {COMMON_COUNTRY_OPTIONS.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="app-market"
                  className="block text-xs font-semibold text-[#003b4f]"
                >
                  Preferred Commission Market *
                </label>
                <select
                  id="app-market"
                  required
                  value={preferredMarket}
                  onChange={(e) =>
                    setPreferredMarket(e.target.value as AffiliateMarket)
                  }
                  className="w-full min-h-[42px] px-3.5 rounded-lg border border-[#c6d5dd] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#00749c]"
                >
                  <option value="BDT">Bangladesh (BDT — BD only)</option>
                  <option value="USD">Global (USD — excludes BD, IN, PK)</option>
                </select>
              </div>
            </div>

            {isExcludedFromBothMarkets && (
              <div
                role="alert"
                className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900"
              >
                Country code {countryCode} is currently excluded from both BDT (BD only)
                and USD (excludes BD, IN, PK) affiliate commission markets.
              </div>
            )}

            {fieldErrors.marketCountry && (
              <p className="text-xs text-[#8a1f1f]">{fieldErrors.marketCountry}</p>
            )}

            <div className="space-y-1.5">
              <label
                htmlFor="app-website"
                className="block text-xs font-semibold text-[#003b4f]"
              >
                Website, Portfolio, or Primary Channel URL (optional)
              </label>
              <input
                id="app-website"
                type="url"
                value={websiteUrl}
                onChange={(e) => setWebsiteUrl(e.target.value)}
                placeholder="https://yourwebsite.com"
                className="w-full min-h-[42px] px-3.5 rounded-lg border border-[#c6d5dd] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#00749c]"
              />
              {fieldErrors.websiteUrl && (
                <p className="text-xs text-[#8a1f1f]">{fieldErrors.websiteUrl}</p>
              )}
            </div>

            <fieldset className="space-y-2.5">
              <legend className="text-xs font-semibold text-[#003b4f]">
                Promotion Channels * (select at least one)
              </legend>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {PROMOTION_CHANNEL_OPTIONS.map((option) => {
                  const checked = promotionChannels.includes(option.id);
                  return (
                    <label
                      key={option.id}
                      className={`flex items-center gap-2.5 rounded-lg border px-3 py-2.5 text-xs cursor-pointer transition-colors ${
                        checked
                          ? 'border-[#00749c] bg-[#eef5f8] text-[#003b4f] font-semibold'
                          : 'border-[#dde6eb] bg-white text-[#57626c] hover:bg-[#f7f9fa]'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleChannel(option.id)}
                        className="h-4 w-4 accent-[#00749c]"
                      />
                      <span>{option.label}</span>
                    </label>
                  );
                })}
              </div>
              {fieldErrors.promotionChannels && (
                <p className="text-xs text-[#8a1f1f]">{fieldErrors.promotionChannels}</p>
              )}
            </fieldset>

            <div className="space-y-1.5">
              <label
                htmlFor="app-audience"
                className="block text-xs font-semibold text-[#003b4f]"
              >
                Audience or Business Description (optional, 10–2,000 chars if provided)
              </label>
              <textarea
                id="app-audience"
                rows={3}
                value={audienceDescription}
                onChange={(e) => setAudienceDescription(e.target.value)}
                placeholder="Describe who you reach (for example UK small businesses, WooCommerce store owners, or agency clients)."
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#c6d5dd] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#00749c]"
              />
              {fieldErrors.audienceDescription && (
                <p className="text-xs text-[#8a1f1f]">{fieldErrors.audienceDescription}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="app-experience"
                className="block text-xs font-semibold text-[#003b4f]"
              >
                Relevant Experience *
              </label>
              <textarea
                id="app-experience"
                rows={3}
                required
                value={relevantExperience}
                onChange={(e) => setRelevantExperience(e.target.value)}
                placeholder="Briefly describe your audience, clients, content, or WordPress/web experience."
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#c6d5dd] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#00749c]"
              />
              {fieldErrors.relevantExperience && (
                <p className="text-xs text-[#8a1f1f]">{fieldErrors.relevantExperience}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="app-reason"
                className="block text-xs font-semibold text-[#003b4f]"
              >
                Why do you want to join the WPCarePoint Affiliate Programme? *
              </label>
              <textarea
                id="app-reason"
                rows={3}
                required
                value={applicationReason}
                onChange={(e) => setApplicationReason(e.target.value)}
                placeholder="Share how you plan to introduce qualified clients ethically and transparently."
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#c6d5dd] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#00749c]"
              />
              {fieldErrors.applicationReason && (
                <p className="text-xs text-[#8a1f1f]">{fieldErrors.applicationReason}</p>
              )}
            </div>

            <label className="flex items-start gap-2.5 rounded-lg border border-[#dde6eb] bg-[#f7f9fa] p-3.5 text-xs text-[#2e2e2e] cursor-pointer">
              <input
                type="checkbox"
                checked={termsAccepted}
                onChange={(e) => setTermsAccepted(e.target.checked)}
                className="h-4 w-4 mt-0.5 accent-[#00749c] shrink-0"
              />
              <span>
                I confirm that I agree to the WPCarePoint Affiliate Programme terms,
                accurate client representation, market eligibility rules (BDT for BD only;
                USD excludes BD, IN, PK), and manual admin review before any partner access
                is granted.
              </span>
            </label>
            {fieldErrors.termsAccepted && (
              <p className="text-xs text-[#8a1f1f]">{fieldErrors.termsAccepted}</p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 min-h-[44px] px-5 rounded-lg bg-[#00749c] text-white hover:bg-[#00b2d4] hover:text-[#003b4f] text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              <span>
                {submitting
                  ? 'Submitting…'
                  : affiliateStatus.status === 'resubmit_required'
                  ? 'Resubmit Application'
                  : 'Submit Application'}
              </span>
            </button>
          </form>
        </section>
      )}

      {/* Applicant-safe submission history timeline (preserved rows, zero internal notes) */}
      {history.length > 1 && (
        <section className="rounded-2xl border border-[#dde6eb] bg-white p-6 space-y-4">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-[#00749c]" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-[#003b4f]">
              Submission History
            </h2>
          </div>
          <ol className="divide-y divide-[#e9eff2] text-xs">
            {history.map((item) => (
              <li key={item.id} className="py-3 flex flex-wrap items-start justify-between gap-2">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-semibold uppercase text-[#003b4f]">
                      {item.status.replace('_', ' ')}
                    </span>
                    <span className="text-[#57626c]">
                      {item.preferred_market} · {item.country_code}
                    </span>
                  </div>
                  {item.applicant_resubmission_instructions && (
                    <p className="text-[#57626c]">
                      Requested updates: {item.applicant_resubmission_instructions}
                    </p>
                  )}
                  {item.applicant_rejection_reason && (
                    <p className="text-[#8a1f1f]">
                      Decision note: {item.applicant_rejection_reason}
                    </p>
                  )}
                </div>
                <span className="text-[#57626c] font-mono shrink-0">
                  {new Date(item.created_at).toLocaleDateString('en-GB')}
                </span>
              </li>
            ))}
          </ol>
        </section>
      )}
    </AccountShell>
  );
}

export default AffiliateApplicationPage;
