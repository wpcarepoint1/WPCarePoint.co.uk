/**
 * WPCarePoint Unified Customer Account Dashboard (/account/)
 * Task: WPCP-P2.67-V01
 *
 * Single unified User Dashboard for EVERY WPCarePoint user (single role: `customer`).
 * Contains:
 *   - Overview: welcome, single-role identity badge, quick summaries & Affiliate status
 *   - Profile: editable permitted customer fields + read-only email & locked `customer` role
 *   - Services: genuine WPCarePoint UK public services from SERVICES_HUB_DATA
 *   - Affiliate Programme:
 *       * LOCKED view for not_applied / pending_review / resubmit_required / rejected / suspended
 *         (zero financial data or partner tools mounted)
 *       * UNLOCKED embedded partner workspace (<AccountAffiliateUnlockedPanel />) ONLY when
 *         server-verified status === 'approved' && can_access_dashboard === true && affiliate.is_active === true
 */

import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Ban,
  Briefcase,
  CheckCircle2,
  Clock,
  Handshake,
  LayoutDashboard,
  Lock,
  Save,
  UserCheck,
} from 'lucide-react';
import { formatAffiliateCurrency, formatRatePercent } from '../../affiliate/currency';
import {
  ACCOUNT_AFFILIATE_ROUTE,
  ACCOUNT_DASHBOARD_ROUTE,
  ACCOUNT_LOGIN_ROUTE,
  COMMON_COUNTRY_OPTIONS,
  formatApplicationStatusLabel,
  getWpcarepointServiceOfferings,
  parseAccountSection,
  validateCustomerProfileDraft,
} from '../accountHelpers';
import type { AccountDashboardSection } from '../types';
import { useCustomerAccount } from '../useCustomerAccount';
import { AccountAffiliateUnlockedPanel } from './AccountAffiliateUnlockedPanel';
import { AccountShell, AccountUnconfiguredNotice } from './AccountShell';

interface CustomerDashboardPageProps {
  onNavigate: (path: string) => void;
}

function readCurrentSection(): AccountDashboardSection {
  if (typeof window === 'undefined') return 'overview';
  return parseAccountSection(window.location.search);
}

export function CustomerDashboardPage({ onNavigate }: CustomerDashboardPageProps) {
  const {
    configStatus,
    authState,
    user,
    profile,
    affiliateStatus,
    settings,
    errorMessage,
    signOut,
    updateProfile,
    reload,
  } = useCustomerAccount();

  const [section, setSection] = useState<AccountDashboardSection>(() =>
    readCurrentSection(),
  );

  const [fullName, setFullName] = useState('');
  const [countryCode, setCountryCode] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Sync tab selection with URL query param (?section=...) on history/link navigation
  useEffect(() => {
    const syncSection = () => setSection(readCurrentSection());
    syncSection();
    window.addEventListener('popstate', syncSection);
    return () => window.removeEventListener('popstate', syncSection);
  }, []);

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name ?? '');
      setCountryCode(profile.country_code ?? '');
      setCompanyName(profile.company_name ?? '');
      setWebsiteUrl(profile.website_url ?? '');
    }
  }, [profile]);

  useEffect(() => {
    if (authState === 'unauthenticated') {
      const target =
        section === 'overview'
          ? ACCOUNT_DASHBOARD_ROUTE
          : `${ACCOUNT_DASHBOARD_ROUTE}?section=${section}`;
      onNavigate(
        `${ACCOUNT_LOGIN_ROUTE}?returnTo=${encodeURIComponent(target)}`,
      );
    }
  }, [authState, section, onNavigate]);

  const services = useMemo(() => getWpcarepointServiceOfferings(), []);
  const coreServices = useMemo(
    () => services.filter((s) => s.group === 'core'),
    [services],
  );
  const specialistServices = useMemo(
    () => services.filter((s) => s.group === 'specialist'),
    [services],
  );

  const selectSection = (next: AccountDashboardSection) => {
    setSection(next);
    const target =
      next === 'overview'
        ? ACCOUNT_DASHBOARD_ROUTE
        : `${ACCOUNT_DASHBOARD_ROUTE}?section=${next}`;
    onNavigate(target);
  };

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
        title="My Account"
        subtitle="Loading your unified WPCarePoint dashboard…"
        activeSection="account"
        onNavigate={onNavigate}
      >
        <div className="max-w-lg rounded-2xl border border-[#dde6eb] bg-white p-8 space-y-3">
          <div className="h-4 w-40 rounded bg-[#e6edf1] animate-pulse" />
          <div className="h-4 w-full rounded bg-[#eef3f6] animate-pulse" />
        </div>
      </AccountShell>
    );
  }

  if (authState === 'error' || !profile) {
    return (
      <AccountShell
        title="My Account"
        subtitle="We could not load your customer account right now."
        activeSection="account"
        userEmail={user?.email}
        onNavigate={onNavigate}
        onSignOut={() => void signOut()}
      >
        <div
          role="alert"
          className="max-w-lg rounded-2xl border border-[#f0c7c7] bg-[#fdf3f3] p-6 space-y-4"
        >
          <p className="text-sm text-[#8a1f1f]">
            {errorMessage ?? 'Please try reloading your account.'}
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

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveMessage(null);
    setSaveError(null);

    const check = validateCustomerProfileDraft({
      fullName,
      countryCode,
      companyName,
      websiteUrl,
    });
    if (!check.valid) {
      setFieldErrors(check.errors);
      return;
    }

    setFieldErrors({});
    setSaving(true);
    try {
      await updateProfile({
        fullName,
        countryCode,
        companyName,
        websiteUrl,
      });
      setSaveMessage('Your profile details have been saved.');
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : 'Unable to save profile changes.',
      );
    } finally {
      setSaving(false);
    }
  };

  const affStatus = affiliateStatus?.status ?? 'not_applied';
  const isAffiliateUnlocked =
    affStatus === 'approved' &&
    affiliateStatus?.can_access_dashboard === true &&
    affiliateStatus?.affiliate?.is_active === true;

  const statusBadge = formatApplicationStatusLabel(affStatus);
  const badgeClasses =
    statusBadge.tone === 'green'
      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
      : statusBadge.tone === 'amber'
      ? 'bg-amber-50 text-amber-800 border-amber-200'
      : statusBadge.tone === 'red'
      ? 'bg-red-50 text-red-800 border-red-200'
      : 'bg-slate-100 text-[#57626c] border-slate-200';

  const profileCompletedCount = [
    profile.full_name,
    profile.country_code,
    profile.company_name,
    profile.website_url,
  ].filter(Boolean).length;

  const tabs: ReadonlyArray<{
    id: AccountDashboardSection;
    label: string;
    icon: typeof LayoutDashboard;
    suffix?: 'locked' | 'unlocked';
  }> = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'profile', label: 'Profile', icon: UserCheck },
    { id: 'services', label: 'Services', icon: Briefcase },
    {
      id: 'affiliate',
      label: 'Affiliate Programme',
      icon: Handshake,
      suffix: isAffiliateUnlocked ? 'unlocked' : 'locked',
    },
  ];

  return (
    <AccountShell
      title={`Welcome, ${profile.full_name}`}
      subtitle="One WPCarePoint customer account for your profile, UK services, and Affiliate Partner Programme access."
      userEmail={profile.email}
      activeSection={section === 'affiliate' ? 'affiliate' : 'account'}
      onNavigate={onNavigate}
      onSignOut={() => void signOut()}
    >
      {/* Unified Dashboard Section Navigation */}
      <nav
        aria-label="Dashboard sections"
        className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-[#dde6eb] bg-white p-1.5"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = section === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              aria-current={active ? 'page' : undefined}
              onClick={() => selectSection(tab.id)}
              className={`inline-flex items-center gap-2 min-h-[40px] px-4 rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-[#003b4f] text-white'
                  : 'text-[#57626c] hover:text-[#003b4f] hover:bg-[#f7f9fa]'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{tab.label}</span>
              {tab.suffix === 'locked' && (
                <Lock
                  className={`h-3.5 w-3.5 shrink-0 ${
                    active ? 'text-white/80' : 'text-[#8b98a2]'
                  }`}
                  aria-label="Locked until approved"
                />
              )}
              {tab.suffix === 'unlocked' && (
                <CheckCircle2
                  className={`h-3.5 w-3.5 shrink-0 ${
                    active ? 'text-emerald-300' : 'text-emerald-600'
                  }`}
                  aria-label="Approved and unlocked"
                />
              )}
            </button>
          );
        })}
      </nav>

      {/* OVERVIEW SECTION */}
      {section === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-2xl border border-[#dde6eb] bg-white p-5 space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[#57626c]">
                Account Role
              </p>
              <div className="flex items-center gap-2">
                <span className="text-lg font-bold font-mono text-[#003b4f] uppercase">
                  {profile.account_type}
                </span>
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded border border-emerald-200 bg-emerald-50 text-emerald-800">
                  Active
                </span>
              </div>
              <p className="text-xs text-[#57626c]">
                Single unified account. Affiliate access is an optional entitlement on this
                same login.
              </p>
            </div>

            <div className="rounded-2xl border border-[#dde6eb] bg-white p-5 space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[#57626c]">
                Profile Details
              </p>
              <p className="text-2xl font-bold font-mono text-[#003b4f]">
                {profileCompletedCount}/4
              </p>
              <button
                type="button"
                onClick={() => selectSection('profile')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#00749c] hover:underline cursor-pointer"
              >
                <span>Update profile</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            <div className="rounded-2xl border border-[#dde6eb] bg-white p-5 space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[#57626c]">
                Available UK Services
              </p>
              <p className="text-2xl font-bold font-mono text-[#003b4f]">
                {services.length}
              </p>
              <button
                type="button"
                onClick={() => selectSection('services')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#00749c] hover:underline cursor-pointer"
              >
                <span>Browse services</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Affiliate Entitlement Summary Card */}
          <section className="rounded-2xl border border-[#dde6eb] bg-white p-6 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Handshake className="h-5 w-5 text-[#00749c]" aria-hidden="true" />
                <div>
                  <h2 className="text-base font-semibold text-[#003b4f]">
                    Affiliate Partner Programme
                  </h2>
                  <p className="text-xs text-[#57626c]">
                    {isAffiliateUnlocked
                      ? 'Approved entitlement unlocked directly inside this dashboard.'
                      : 'Optional partner access — remains locked until manually approved.'}
                  </p>
                </div>
              </div>
              <span
                className={`text-[11px] font-semibold px-2.5 py-1 rounded border whitespace-nowrap ${badgeClasses}`}
              >
                {statusBadge.label}
              </span>
            </div>

            {affStatus === 'not_applied' && (
              <p className="text-sm text-[#57626c]">
                Refer qualified WordPress, WooCommerce, and web engineering projects under
                our BDT (Bangladesh) or USD (Global) commission tracks. Apply using your
                existing customer account—no second signup required.
              </p>
            )}

            {affStatus === 'pending_review' && (
              <p className="text-sm text-[#57626c]">
                Your application is currently under manual review. Partner tools, links,
                and earnings stay locked inside this account until approved.
              </p>
            )}

            {affStatus === 'resubmit_required' && (
              <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-sm text-amber-950 space-y-1">
                <p className="font-semibold">Updates requested by our review team</p>
                <p className="text-xs">
                  {affiliateStatus?.application?.applicant_resubmission_instructions ??
                    'Please review the feedback on your application page and submit an updated version.'}
                </p>
              </div>
            )}

            {affStatus === 'rejected' && (
              <p className="text-sm text-[#57626c]">
                {affiliateStatus?.application?.applicant_rejection_reason ??
                  'Your previous application was not approved.'}
              </p>
            )}

            {affStatus === 'suspended' && (
              <p className="text-sm text-[#57626c]">
                Your affiliate partner entitlement is currently suspended. Your customer
                account remains active and historical partner records are preserved.
              </p>
            )}

            {isAffiliateUnlocked && affiliateStatus?.affiliate && (
              <p className="text-sm text-[#57626c]">
                Active referral code:{' '}
                <code className="font-mono font-semibold text-[#003b4f]">
                  {affiliateStatus.affiliate.referral_code}
                </code>
                . Open the Affiliate Programme tab to track clicks, submit deals, view
                history, or request payouts.
              </p>
            )}

            <div className="flex flex-wrap gap-3 pt-1">
              {isAffiliateUnlocked ? (
                <button
                  type="button"
                  onClick={() => selectSection('affiliate')}
                  className="inline-flex items-center gap-2 min-h-[42px] px-4 rounded-lg bg-[#00749c] text-white hover:bg-[#00b2d4] hover:text-[#003b4f] text-sm font-semibold cursor-pointer"
                >
                  <span>Open Affiliate Workspace</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => onNavigate(ACCOUNT_AFFILIATE_ROUTE)}
                    className="inline-flex items-center gap-2 min-h-[42px] px-4 rounded-lg bg-[#00749c] text-white hover:bg-[#00b2d4] hover:text-[#003b4f] text-sm font-semibold cursor-pointer"
                  >
                    <span>
                      {affStatus === 'not_applied'
                        ? 'Apply for Affiliate Programme'
                        : affStatus === 'resubmit_required'
                        ? 'Edit & Resubmit Application'
                        : 'View Application Status'}
                    </span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => selectSection('affiliate')}
                    className="min-h-[42px] px-4 rounded-lg border border-[#c6d5dd] text-[#003b4f] hover:bg-[#f7f9fa] text-sm font-semibold cursor-pointer"
                  >
                    Programme Details
                  </button>
                </>
              )}
            </div>
          </section>
        </div>
      )}

      {/* PROFILE SECTION */}
      {section === 'profile' && (
        <section className="max-w-3xl rounded-2xl border border-[#dde6eb] bg-white p-6 space-y-5">
          <div className="flex items-start justify-between gap-4 border-b border-[#e9eff2] pb-4">
            <div className="flex items-center gap-2.5">
              <UserCheck className="h-5 w-5 text-[#00749c]" aria-hidden="true" />
              <div>
                <h2 className="text-base font-semibold text-[#003b4f]">
                  Customer Profile
                </h2>
                <p className="text-xs text-[#57626c]">
                  Every user holds one standard <code className="font-mono">customer</code>{' '}
                  role. Affiliate approval adds partner entitlement without changing your
                  role or creating a separate account.
                </p>
              </div>
            </div>
            <span className="text-[11px] font-mono font-semibold uppercase tracking-wide px-2 py-1 rounded border border-[#dde6eb] bg-[#f7f9fa] text-[#003b4f]">
              {profile.account_type}
            </span>
          </div>

          {saveError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-[#f0c7c7] bg-[#fdf3f3] p-3 text-xs text-[#8a1f1f]"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{saveError}</span>
            </div>
          )}

          {saveMessage && (
            <div
              role="status"
              className="flex items-start gap-2 rounded-lg border border-[#bfe0c9] bg-[#f2fbf5] p-3 text-xs text-[#1f5c35]"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{saveMessage}</span>
            </div>
          )}

          <form onSubmit={(e) => void handleSaveProfile(e)} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="profile-email"
                  className="block text-xs font-semibold text-[#003b4f]"
                >
                  Email Address (read-only)
                </label>
                <input
                  id="profile-email"
                  type="email"
                  readOnly
                  value={profile.email}
                  className="w-full min-h-[42px] px-3.5 rounded-lg border border-[#dde6eb] bg-[#f7f9fa] text-sm text-[#57626c]"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="profile-full-name"
                  className="block text-xs font-semibold text-[#003b4f]"
                >
                  Full Name
                </label>
                <input
                  id="profile-full-name"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full min-h-[42px] px-3.5 rounded-lg border border-[#c6d5dd] bg-white text-sm text-[#2e2e2e] focus:outline-none focus:ring-2 focus:ring-[#00749c]"
                />
                {fieldErrors.fullName && (
                  <p className="text-xs text-[#8a1f1f]">{fieldErrors.fullName}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="profile-country"
                  className="block text-xs font-semibold text-[#003b4f]"
                >
                  Country (optional)
                </label>
                <select
                  id="profile-country"
                  value={countryCode}
                  onChange={(e) => setCountryCode(e.target.value)}
                  className="w-full min-h-[42px] px-3.5 rounded-lg border border-[#c6d5dd] bg-white text-sm text-[#2e2e2e] focus:outline-none focus:ring-2 focus:ring-[#00749c]"
                >
                  <option value="">Select country…</option>
                  {COMMON_COUNTRY_OPTIONS.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.name}
                    </option>
                  ))}
                </select>
                {fieldErrors.countryCode && (
                  <p className="text-xs text-[#8a1f1f]">{fieldErrors.countryCode}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="profile-company"
                  className="block text-xs font-semibold text-[#003b4f]"
                >
                  Company / Website Name (optional)
                </label>
                <input
                  id="profile-company"
                  type="text"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="Optional"
                  className="w-full min-h-[42px] px-3.5 rounded-lg border border-[#c6d5dd] bg-white text-sm text-[#2e2e2e] focus:outline-none focus:ring-2 focus:ring-[#00749c]"
                />
                {fieldErrors.companyName && (
                  <p className="text-xs text-[#8a1f1f]">{fieldErrors.companyName}</p>
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="profile-website"
                className="block text-xs font-semibold text-[#003b4f]"
              >
                Website URL (optional)
              </label>
              <input
                id="profile-website"
                type="url"
                value={websiteUrl}
                onChange={(e) => setWebsiteUrl(e.target.value)}
                placeholder="https://example.co.uk"
                className="w-full min-h-[42px] px-3.5 rounded-lg border border-[#c6d5dd] bg-white text-sm text-[#2e2e2e] focus:outline-none focus:ring-2 focus:ring-[#00749c]"
              />
              {fieldErrors.websiteUrl && (
                <p className="text-xs text-[#8a1f1f]">{fieldErrors.websiteUrl}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 min-h-[42px] px-4 rounded-lg bg-[#00749c] text-white hover:bg-[#00b2d4] hover:text-[#003b4f] text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
            >
              <Save className="h-4 w-4" aria-hidden="true" />
              <span>{saving ? 'Saving…' : 'Save Profile'}</span>
            </button>
          </form>
        </section>
      )}

      {/* SERVICES SECTION */}
      {section === 'services' && (
        <section className="rounded-2xl border border-[#dde6eb] bg-white p-6 space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#e9eff2] pb-4">
            <div className="space-y-1">
              <h2 className="text-lg font-semibold text-[#003b4f]">
                WPCarePoint Services
              </h2>
              <p className="text-xs text-[#57626c]">
                Published UK service scopes sourced directly from WPCarePoint. Every
                project is scoped in writing by email—no hidden subscriptions or automated
                billing.
              </p>
            </div>
            <a
              href="/contact/"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/contact/');
              }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#00749c] hover:underline whitespace-nowrap"
            >
              <span>Request a written scope</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>

          <div className="space-y-4">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-[#57626c]">
              Core Engineering & Care Tracks
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {coreServices.map((service) => (
                <div
                  key={service.id}
                  className="rounded-xl border border-[#dde6eb] p-4 flex flex-col justify-between gap-3 hover:border-[#00749c]/50 transition-colors"
                >
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-medium text-[#57626c]">
                      {service.category}
                    </p>
                    <h4 className="text-sm font-semibold text-[#003b4f]">
                      {service.title}
                    </h4>
                    <p className="text-xs text-[#57626c] leading-relaxed">
                      {service.summary}
                    </p>
                  </div>
                  <a
                    href={service.href}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate(service.href);
                    }}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#00749c] hover:underline"
                  >
                    <span>{service.ctaLabel}</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-3 pt-2 border-t border-[#e9eff2]">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-[#57626c]">
              Specialist Capabilities
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {specialistServices.map((service) => (
                <a
                  key={service.id}
                  href={service.href}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate(service.href);
                  }}
                  className="rounded-lg border border-[#e9eff2] bg-[#f7f9fa]/70 hover:bg-[#eef5f8]/70 p-3.5 transition-colors space-y-1 block"
                >
                  <p className="text-xs font-semibold text-[#003b4f]">{service.title}</p>
                  <p className="text-[11px] text-[#57626c] line-clamp-2">
                    {service.summary}
                  </p>
                </a>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* AFFILIATE PROGRAMME SECTION (Strictly locked unless server-verified approved & active) */}
      {section === 'affiliate' &&
        (isAffiliateUnlocked ? (
          <AccountAffiliateUnlockedPanel />
        ) : (
          <div className="space-y-6">
            <section className="rounded-2xl border border-[#dde6eb] bg-white p-6 sm:p-8 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#e9eff2] pb-4">
                <div className="flex items-start gap-3">
                  {affStatus === 'suspended' ? (
                    <Ban className="h-6 w-6 text-red-700 shrink-0 mt-0.5" aria-hidden="true" />
                  ) : affStatus === 'pending_review' || affStatus === 'resubmit_required' ? (
                    <Clock className="h-6 w-6 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
                  ) : (
                    <Lock className="h-6 w-6 text-[#00749c] shrink-0 mt-0.5" aria-hidden="true" />
                  )}
                  <div className="space-y-1">
                    <h2 className="text-lg font-semibold text-[#003b4f]">
                      {affStatus === 'pending_review'
                        ? 'Affiliate Tools Locked — Application Under Review'
                        : affStatus === 'resubmit_required'
                        ? 'Affiliate Tools Locked — Resubmission Required'
                        : affStatus === 'suspended'
                        ? 'Affiliate Partner Access Suspended'
                        : affStatus === 'rejected'
                        ? 'Affiliate Application Not Approved'
                        : 'Affiliate Partner Features Are Locked'}
                    </h2>
                    <p className="text-xs text-[#57626c] max-w-2xl">
                      Referral codes, commission calculators, history ledgers, and payout
                      controls unlock directly inside this tab once a WPCarePoint
                      administrator approves your application.
                    </p>
                  </div>
                </div>
                <span
                  className={`text-[11px] font-semibold px-2.5 py-1 rounded border whitespace-nowrap ${badgeClasses}`}
                >
                  {statusBadge.label}
                </span>
              </div>

              {affStatus === 'resubmit_required' &&
                affiliateStatus?.application?.applicant_resubmission_instructions && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 space-y-1.5 text-sm text-amber-950">
                    <p className="font-semibold">Requested updates from reviewer</p>
                    <p className="text-xs whitespace-pre-wrap">
                      {affiliateStatus.application.applicant_resubmission_instructions}
                    </p>
                  </div>
                )}

              {affStatus === 'rejected' &&
                affiliateStatus?.application?.applicant_rejection_reason && (
                  <div className="rounded-xl border border-red-200 bg-red-50/70 p-4 space-y-1.5 text-sm text-red-950">
                    <p className="font-semibold">Reviewer explanation</p>
                    <p className="text-xs whitespace-pre-wrap">
                      {affiliateStatus.application.applicant_rejection_reason}
                    </p>
                  </div>
                )}

              {affStatus === 'suspended' && (
                <p className="text-sm text-[#57626c]">
                  Your affiliate entitlement is currently suspended. Historical referrals
                  and payouts remain preserved, and your standard customer account stays
                  active.
                </p>
              )}

              {/* Published commission summary */}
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

              <div className="flex flex-wrap gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => onNavigate(ACCOUNT_AFFILIATE_ROUTE)}
                  className="inline-flex items-center gap-2 min-h-[42px] px-5 rounded-lg bg-[#00749c] text-white hover:bg-[#00b2d4] hover:text-[#003b4f] text-sm font-semibold cursor-pointer"
                >
                  <span>
                    {affStatus === 'not_applied'
                      ? 'Apply for Affiliate Programme'
                      : affStatus === 'resubmit_required'
                      ? 'Edit & Resubmit Application'
                      : 'View Application Details'}
                  </span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </section>
          </div>
        ))}
    </AccountShell>
  );
}

export default CustomerDashboardPage;
