/**
 * Affiliate Partner Auth & Onboarding Views
 * Task: WPCP-P2.64-V01
 *
 * Uses existing configured Supabase Auth ONLY (separate from WPCarePoint's
 * password-only Express /69admin/ authentication). Never fabricates sessions
 * or displays mock dashboards when Supabase is unconfigured.
 */

import { useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  KeyRound,
  Lock,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import { formatAffiliateCurrency } from '../currency';
import { getEffectiveWithdrawalMinimum } from '../dashboardHelpers';
import type { AffiliateConfigStatus, AffiliateSettings } from '../types';

interface RulesSummaryProps {
  settings: AffiliateSettings | null;
}

export function AffiliateRulesSummary({ settings }: RulesSummaryProps) {
  const minBdt = getEffectiveWithdrawalMinimum(settings, 'BDT');
  const minUsd = getEffectiveWithdrawalMinimum(settings, 'USD');

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <div className="rounded-2xl border border-[#dde6eb] bg-white p-6 space-y-2.5">
        <h3 className="text-sm font-semibold text-[#003b4f]">Commission Ladder</h3>
        <p className="text-sm text-[#57626c] leading-relaxed">
          Starter earns 10%. Rolling approved referrals unlock Rising (15% in 30 days: 3 BDT / 2 USD), Pro (20% in 60 days: 6 BDT / 5 USD), and Elite (25% in 90 days: 10 BDT / 8 USD). Lifetime floors lock 15% permanently at 50 approvals and 20% permanently at 80 approvals.
        </p>
      </div>
      <div className="rounded-2xl border border-[#dde6eb] bg-white p-6 space-y-2.5">
        <h3 className="text-sm font-semibold text-[#003b4f]">Markets & Eligibility</h3>
        <p className="text-sm text-[#57626c] leading-relaxed">
          Bangladesh (BD) clients belong exclusively to the BDT market. Global (USD) covers eligible international countries and excludes Bangladesh (BD), India (IN), and Pakistan (PK). Market validation is enforced on the server before any approval.
        </p>
      </div>
      <div className="rounded-2xl border border-[#dde6eb] bg-white p-6 space-y-2.5">
        <h3 className="text-sm font-semibold text-[#003b4f]">Drafts & Admin Review</h3>
        <p className="text-sm text-[#57626c] leading-relaxed">
          Deal submissions enter as drafts. Draft and pending referrals are not earned, do not increment balances, and do not advance commission tiers. Commissions are credited to your ledger only after verified admin approval.
        </p>
      </div>
      <div className="rounded-2xl border border-[#dde6eb] bg-white p-6 space-y-2.5">
        <h3 className="text-sm font-semibold text-[#003b4f]">Withdrawal Rules</h3>
        <p className="text-sm text-[#57626c] leading-relaxed">
          Minimum withdrawal thresholds are currently{' '}
          <span className="font-mono tabular-nums text-[#003b4f]">
            {formatAffiliateCurrency(minBdt, 'BDT')}
          </span>{' '}
          for Bangladesh and{' '}
          <span className="font-mono tabular-nums text-[#003b4f]">
            {formatAffiliateCurrency(minUsd, 'USD')}
          </span>{' '}
          for Global USD. Available balance is debited only when a payout is marked paid.
        </p>
      </div>
    </div>
  );
}

interface UnconfiguredNoticeProps {
  configStatus: AffiliateConfigStatus;
  onNavigateHome: () => void;
}

export function AffiliateUnconfiguredNotice({
  configStatus,
  onNavigateHome,
}: UnconfiguredNoticeProps) {
  return (
    <div className="min-h-screen bg-[#f7f9fa] text-[#2e2e2e]">
      <header className="border-b border-[#dde6eb] bg-white">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between gap-6">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigateHome();
            }}
            className="text-base font-bold tracking-tight text-[#003b4f] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] rounded"
          >
            WPCarePoint Partners
          </a>
          <button
            type="button"
            onClick={onNavigateHome}
            className="inline-flex items-center gap-2 text-sm font-medium text-[#57626c] hover:text-[#003b4f] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] rounded px-2 py-1"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to Site</span>
          </button>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-14 space-y-8">
        <div className="rounded-2xl border border-[#dde6eb] bg-white p-8 space-y-6">
          <div className="flex items-start gap-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#eef3f6] text-[#003b4f]">
              <KeyRound className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="space-y-2">
              <h1 className="text-2xl font-semibold text-[#003b4f] tracking-tight">
                Supabase Connection Required
              </h1>
              <p className="text-sm sm:text-base text-[#57626c] leading-relaxed">
                The Affiliate Partner Dashboard requires your configured Supabase project credentials before live authentication, profiles, referral tracking, commissions, and withdrawals can load. No sample data or simulated balances are shown.
              </p>
            </div>
          </div>

          <div className="border-t border-[#e9eff2] pt-5 space-y-3">
            <p className="text-xs font-semibold text-[#003b4f]">
              Missing environment variables
            </p>
            <p className="text-sm font-mono text-[#2e2e2e]">
              {configStatus.missingVars.join(' · ') || 'VITE_SUPABASE_URL · VITE_SUPABASE_ANON_KEY'}
            </p>
          </div>

          <div className="border-t border-[#e9eff2] pt-5 space-y-3">
            <h2 className="text-sm font-semibold text-[#003b4f]">
              Activation checklist in your Supabase project
            </h2>
            <ol className="list-decimal list-inside space-y-2 text-sm text-[#57626c] leading-relaxed">
              <li>
                Add your public <code className="font-mono text-[#003b4f]">VITE_SUPABASE_URL</code> and <code className="font-mono text-[#003b4f]">VITE_SUPABASE_ANON_KEY</code> values to <code className="font-mono text-[#003b4f]">.env</code> (never place a <code className="font-mono text-[#003b4f]">service_role</code> key in browser variables).
              </li>
              <li>
                Apply the SQL migrations in order: <code className="font-mono text-[#003b4f]">20261224000100_affiliate_foundation.sql</code>, <code className="font-mono text-[#003b4f]">20261224000200_affiliate_commission_and_rpcs.sql</code>, and <code className="font-mono text-[#003b4f]">20261224000300_affiliate_rls_policies.sql</code>.
              </li>
              <li>
                Run <code className="font-mono text-[#003b4f]">supabase/tests/affiliate_foundation_test.sql</code> in a staging/local SQL Editor to verify RLS isolation, market rules, and transactional ledger checks.
              </li>
            </ol>
          </div>
        </div>

        <AffiliateRulesSummary settings={null} />
      </main>
    </div>
  );
}

interface AuthGateProps {
  initialError: string | null;
  onSignIn: (email: string, password: string) => Promise<void>;
  onSignUp: (
    email: string,
    password: string,
  ) => Promise<{ needsEmailConfirmation: boolean }>;
  onNavigateHome: () => void;
}

export function AffiliateAuthGate({
  initialError,
  onSignIn,
  onSignUp,
  onNavigateHome,
}: AuthGateProps) {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(initialError);
  const [notice, setNotice] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;
    setError(null);
    setNotice(null);
    if (!email.trim() || !password) {
      setError('Enter both your email address and password.');
      return;
    }
    setSubmitting(true);
    try {
      if (mode === 'signin') {
        await onSignIn(email, password);
      } else {
        const result = await onSignUp(email, password);
        if (result.needsEmailConfirmation) {
          setNotice(
            'Account created. Check your inbox to confirm your email address, then sign in.',
          );
          setMode('signin');
          setPassword('');
        }
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to authenticate with Supabase right now.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f7f9fa] text-[#2e2e2e]">
      <header className="border-b border-[#dde6eb] bg-white">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between gap-6">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigateHome();
            }}
            className="text-base font-bold tracking-tight text-[#003b4f] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] rounded"
          >
            WPCarePoint Partners
          </a>
          <button
            type="button"
            onClick={onNavigateHome}
            className="inline-flex items-center gap-2 text-sm font-medium text-[#57626c] hover:text-[#003b4f] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] rounded px-2 py-1"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to Site</span>
          </button>
        </div>
      </header>

      <main className="max-w-md mx-auto px-6 py-16">
        <div className="rounded-2xl border border-[#dde6eb] bg-white p-8 space-y-6">
          <div className="space-y-2">
            <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#eef3f6] text-[#00749c]">
              <Lock className="h-5 w-5" aria-hidden="true" />
            </div>
            <h1 className="text-2xl font-semibold text-[#003b4f] tracking-tight">
              Partner Portal Sign In
            </h1>
            <p className="text-sm text-[#57626c]">
              Access your referral link, commission tiers, draft submissions, and payout requests.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Authentication mode"
            className="grid grid-cols-2 gap-1 rounded-lg bg-[#eef3f6] p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signin'}
              onClick={() => {
                setMode('signin');
                setError(null);
              }}
              className={`min-h-[40px] rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] ${
                mode === 'signin'
                  ? 'bg-white text-[#003b4f] shadow-sm'
                  : 'text-[#57626c] hover:text-[#003b4f]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signup'}
              onClick={() => {
                setMode('signup');
                setError(null);
              }}
              className={`min-h-[40px] rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] ${
                mode === 'signup'
                  ? 'bg-white text-[#003b4f] shadow-sm'
                  : 'text-[#57626c] hover:text-[#003b4f]'
              }`}
            >
              Create Account
            </button>
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-[#f0c7c7] bg-[#fdf3f3] p-3.5 text-sm text-[#8a1f1f]"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          {notice && (
            <div
              role="status"
              className="flex items-start gap-2.5 rounded-xl border border-[#b9ddd6] bg-[#f1faf8] p-3.5 text-sm text-[#0f5c4e]"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{notice}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="affiliate-auth-email"
                className="block text-xs font-semibold text-[#003b4f]"
              >
                Email Address
              </label>
              <input
                id="affiliate-auth-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="partner@example.com"
                className="w-full min-h-[44px] rounded-lg border border-[#b9ccd6] bg-white px-3.5 text-sm text-[#2e2e2e] focus:border-[#00749c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]/40"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="affiliate-auth-password"
                className="block text-xs font-semibold text-[#003b4f]"
              >
                Password
              </label>
              <input
                id="affiliate-auth-password"
                type="password"
                autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full min-h-[44px] rounded-lg border border-[#b9ccd6] bg-white px-3.5 text-sm text-[#2e2e2e] focus:border-[#00749c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]/40"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[44px] rounded-lg bg-[#00749c] hover:bg-[#00b2d4] text-white hover:text-[#003b4f] text-sm font-semibold transition-colors disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] focus-visible:ring-offset-2"
            >
              {submitting
                ? 'Processing...'
                : mode === 'signin'
                ? 'Sign In'
                : 'Create Partner Account'}
            </button>
          </form>

          <p className="text-xs text-[#57626c] flex items-center gap-2 pt-1">
            <ShieldCheck className="h-4 w-4 text-[#00749c] shrink-0" aria-hidden="true" />
            <span>Authenticated via Supabase Auth with strict row-level isolation.</span>
          </p>
        </div>
      </main>
    </div>
  );
}

interface OnboardingProps {
  userEmail: string | undefined;
  settings: AffiliateSettings | null;
  onCreateProfile: (displayName: string) => Promise<unknown>;
  onSignOut: () => Promise<void>;
}

export function AffiliateOnboardingView({
  userEmail,
  settings,
  onCreateProfile,
  onSignOut,
}: OnboardingProps) {
  const [displayName, setDisplayName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;
    setError(null);
    const trimmed = displayName.trim();
    if (trimmed.length < 2) {
      setError('Display name must be at least 2 characters.');
      return;
    }
    setSubmitting(true);
    try {
      await onCreateProfile(trimmed);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to create your affiliate profile.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f7f9fa] text-[#2e2e2e]">
      <header className="border-b border-[#dde6eb] bg-white">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between gap-6">
          <span className="text-base font-bold tracking-tight text-[#003b4f] whitespace-nowrap shrink-0">
            WPCarePoint Partners
          </span>
          <button
            type="button"
            onClick={() => void onSignOut()}
            className="text-sm font-medium text-[#57626c] hover:text-[#003b4f] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] rounded px-2 py-1"
          >
            Sign Out
          </button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-12 space-y-8">
        <div className="rounded-2xl border border-[#dde6eb] bg-white p-8 space-y-6">
          <div className="flex items-start gap-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#eef3f6] text-[#00749c]">
              <UserPlus className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="space-y-1.5">
              <h1 className="text-2xl font-semibold text-[#003b4f] tracking-tight">
                Activate Your Affiliate Profile
              </h1>
              <p className="text-sm text-[#57626c]">
                Signed in as <span className="font-medium text-[#2e2e2e]">{userEmail || 'Partner'}</span>. Your unique referral code is generated securely on the server when your profile is created.
              </p>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-[#f0c7c7] bg-[#fdf3f3] p-3.5 text-sm text-[#8a1f1f]"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="max-w-lg space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="affiliate-display-name"
                className="block text-xs font-semibold text-[#003b4f]"
              >
                Partner or Agency Display Name
              </label>
              <input
                id="affiliate-display-name"
                type="text"
                required
                minLength={2}
                maxLength={120}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="e.g. Dhaka Digital Partners"
                className="w-full min-h-[44px] rounded-lg border border-[#b9ccd6] bg-white px-3.5 text-sm text-[#2e2e2e] focus:border-[#00749c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]/40"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="min-h-[44px] rounded-lg bg-[#00749c] hover:bg-[#00b2d4] text-white hover:text-[#003b4f] px-6 text-sm font-semibold transition-colors disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] focus-visible:ring-offset-2"
            >
              {submitting ? 'Creating Profile...' : 'Create Affiliate Profile'}
            </button>
          </form>
        </div>

        <AffiliateRulesSummary settings={settings} />
      </main>
    </div>
  );
}
