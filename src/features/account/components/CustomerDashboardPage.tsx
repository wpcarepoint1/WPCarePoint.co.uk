/**
 * WPCarePoint Customer Account Dashboard (/account/)
 *
 * Clean single-role (`customer`) dashboard containing:
 *   - Overview: welcome, account role badge, profile completeness & UK services
 *   - Profile: editable permitted customer fields + read-only email & customer role
 *   - Services: genuine WPCarePoint UK public services from SERVICES_HUB_DATA
 */

import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Briefcase,
  CheckCircle2,
  LayoutDashboard,
  Save,
  UserCheck,
} from 'lucide-react';
import {
  ACCOUNT_DASHBOARD_ROUTE,
  ACCOUNT_LOGIN_ROUTE,
  COMMON_COUNTRY_OPTIONS,
  getWpcarepointServiceOfferings,
  parseAccountSection,
  validateCustomerProfileDraft,
} from '../accountHelpers';
import type { AccountDashboardSection } from '../types';
import { useCustomerAccount } from '../useCustomerAccount';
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
        subtitle="Loading your WPCarePoint customer dashboard…"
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
  }> = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'profile', label: 'Profile', icon: UserCheck },
    { id: 'services', label: 'Services', icon: Briefcase },
  ];

  return (
    <AccountShell
      title={`Welcome, ${profile.full_name}`}
      subtitle="Manage your WPCarePoint customer profile and explore our UK WordPress engineering and care services."
      userEmail={profile.email}
      activeSection="account"
      onNavigate={onNavigate}
      onSignOut={() => void signOut()}
    >
      {/* Dashboard Section Navigation */}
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
              className={`inline-flex items-center gap-2 min-h-[44px] sm:min-h-[40px] px-4 rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] ${
                active
                  ? 'bg-[#003b4f] text-white'
                  : 'text-[#57626c] hover:text-[#003b4f] hover:bg-[#f7f9fa]'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{tab.label}</span>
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
                Standard WPCarePoint customer account for managing your contact
                details and exploring services.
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

          <section className="rounded-2xl border border-[#dde6eb] bg-white p-6 space-y-4">
            <div className="space-y-1">
              <h2 className="text-base font-semibold text-[#003b4f]">
                Project Scoping & Support
              </h2>
              <p className="text-sm text-[#57626c] max-w-2xl">
                WPCarePoint specialises in WordPress website design,
                development, redesign, WooCommerce, speed optimisation,
                maintenance, and technical support. Reach out anytime for a
                written scope.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 pt-1">
              <button
                type="button"
                onClick={() => onNavigate('/book-appointment/')}
                className="inline-flex items-center gap-2 min-h-[42px] px-4 rounded-lg bg-[#00749c] text-white hover:bg-[#00b2d4] hover:text-[#003b4f] text-sm font-semibold cursor-pointer"
              >
                <span>Book a Consultation</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/contact/')}
                className="min-h-[42px] px-4 rounded-lg border border-[#c6d5dd] text-[#003b4f] hover:bg-[#f7f9fa] text-sm font-semibold cursor-pointer"
              >
                Contact by Email
              </button>
            </div>
          </section>
        </div>
      )}

      {/* PROFILE SECTION */}
      {section === 'profile' && (
        <section className="max-w-3xl rounded-2xl border border-[#dde6eb] bg-white p-6 space-y-5">
          <div className="flex items-start justify-between gap-4 border-b border-[#e9eff2] pb-4">
            <div className="flex items-center gap-2.5">
              <UserCheck
                className="h-5 w-5 text-[#00749c]"
                aria-hidden="true"
              />
              <div>
                <h2 className="text-base font-semibold text-[#003b4f]">
                  Customer Profile
                </h2>
                <p className="text-xs text-[#57626c]">
                  Keep your contact and website details up to date for faster
                  project scoping.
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
              <AlertCircle
                className="h-4 w-4 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <span>{saveError}</span>
            </div>
          )}

          {saveMessage && (
            <div
              role="status"
              className="flex items-start gap-2 rounded-lg border border-[#bfe0c9] bg-[#f2fbf5] p-3 text-xs text-[#1f5c35]"
            >
              <CheckCircle2
                className="h-4 w-4 shrink-0 mt-0.5"
                aria-hidden="true"
              />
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
                  <p className="text-xs text-[#8a1f1f]">
                    {fieldErrors.fullName}
                  </p>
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
                  <p className="text-xs text-[#8a1f1f]">
                    {fieldErrors.countryCode}
                  </p>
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
                  <p className="text-xs text-[#8a1f1f]">
                    {fieldErrors.companyName}
                  </p>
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
                <p className="text-xs text-[#8a1f1f]">
                  {fieldErrors.websiteUrl}
                </p>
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
                Published UK service scopes sourced directly from WPCarePoint.
                Every project is scoped in writing by email—no hidden
                subscriptions or automated billing.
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
                  <p className="text-xs font-semibold text-[#003b4f]">
                    {service.title}
                  </p>
                  <p className="text-[11px] text-[#57626c] line-clamp-2">
                    {service.summary}
                  </p>
                </a>
              ))}
            </div>
          </div>
        </section>
      )}
    </AccountShell>
  );
}

export default CustomerDashboardPage;
