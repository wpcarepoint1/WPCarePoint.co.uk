/**
 * WPCarePoint Customer Account Portal — Shared Shell & Unconfigured Notice
 */

import type { ReactNode } from 'react';
import { ArrowLeft, LayoutDashboard, LogOut, ShieldAlert } from 'lucide-react';
import { BrandLogo } from '../../../components/ui/BrandLogo';
import { ACCOUNT_DASHBOARD_ROUTE } from '../accountHelpers';
import type { SupabaseConfigStatus } from '../supabaseClient';

interface AccountShellProps {
  title: string;
  subtitle?: string;
  userEmail?: string | null;
  activeSection?: 'account' | 'auth';
  onNavigate: (path: string) => void;
  onSignOut?: () => void;
  children: ReactNode;
}

export function AccountShell({
  title,
  subtitle,
  userEmail,
  activeSection = 'account',
  onNavigate,
  onSignOut,
  children,
}: AccountShellProps) {
  return (
    <div className="min-h-screen bg-[#f7f9fa] text-[#2e2e2e] flex flex-col">
      <a
        href="#account-main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-4 focus:z-[60] focus:px-4 focus:py-2 focus:bg-[#00749c] focus:text-white focus:rounded-lg focus:text-sm focus:font-semibold"
      >
        Skip to account content
      </a>
      <header className="bg-white border-b border-[#dde6eb]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6 min-w-0">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/');
              }}
              className="group inline-flex items-center gap-2.5 text-base font-bold tracking-tight text-[#003b4f] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] rounded-lg py-0.5"
            >
              <BrandLogo
                size={32}
                surface="light"
                className="transition-transform duration-200 group-hover:scale-105"
              />
              <span>WPCarePoint</span>
            </a>

            {activeSection !== 'auth' && (
              <nav
                aria-label="Account navigation"
                className="hidden sm:flex items-center gap-1"
              >
                <a
                  href={ACCOUNT_DASHBOARD_ROUTE}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate(ACCOUNT_DASHBOARD_ROUTE);
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                    activeSection === 'account'
                      ? 'bg-[#eef5f8] text-[#00749c]'
                      : 'text-[#57626c] hover:text-[#003b4f] hover:bg-[#f7f9fa]'
                  }`}
                >
                  <LayoutDashboard className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>My Account</span>
                </a>
              </nav>
            )}
          </div>

          <div className="flex items-center gap-3">
            {userEmail && (
              <span className="hidden md:inline text-xs text-[#57626c] truncate max-w-[200px]">
                {userEmail}
              </span>
            )}
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/');
              }}
              className="inline-flex min-h-[44px] sm:min-h-[34px] items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#d0dce2] text-xs font-medium text-[#003b4f] hover:bg-[#f7f9fa] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Website</span>
            </a>
            {onSignOut && (
              <button
                type="button"
                onClick={onSignOut}
                className="inline-flex min-h-[44px] sm:min-h-[34px] items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#d0dce2] text-xs font-medium text-[#57626c] hover:text-[#003b4f] hover:bg-[#f7f9fa] cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Sign Out</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main
        id="account-main-content"
        tabIndex={-1}
        className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6 focus:outline-none"
      >
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#003b4f]">
            {title}
          </h1>
          {subtitle && (
            <p className="text-sm text-[#57626c] max-w-2xl">{subtitle}</p>
          )}
        </div>
        {children}
      </main>

      <footer className="border-t border-[#dde6eb] bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 flex flex-wrap items-center justify-between gap-3 text-xs text-[#57626c]">
          <span className="inline-flex items-center gap-2">
            <BrandLogo size={22} surface="light" />
            <span>WPCarePoint UK — Customer Account Portal</span>
          </span>
          <div className="flex items-center gap-4">
            <a
              href="/services/"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/services/');
              }}
              className="hover:text-[#003b4f]"
            >
              Services
            </a>
            <a
              href="/contact/"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/contact/');
              }}
              className="hover:text-[#003b4f]"
            >
              Contact
            </a>
            <a
              href="/privacy-policy/"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/privacy-policy/');
              }}
              className="hover:text-[#003b4f]"
            >
              Privacy Policy
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}

export function AccountUnconfiguredNotice({
  configStatus,
  onNavigate,
}: {
  configStatus: SupabaseConfigStatus;
  onNavigate: (path: string) => void;
}) {
  return (
    <AccountShell
      title="Customer Accounts Not Configured"
      subtitle="Connect your Supabase project and Google OAuth provider to enable customer sign-in and profile management."
      activeSection="auth"
      onNavigate={onNavigate}
    >
      <div className="max-w-2xl rounded-2xl border border-[#dde6eb] bg-white p-6 sm:p-8 space-y-4">
        <div className="flex items-start gap-3">
          <ShieldAlert
            className="h-5 w-5 text-[#9a6300] shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <div className="space-y-2 text-sm text-[#2e2e2e]">
            <p className="font-semibold text-[#003b4f]">
              Required environment variables are missing in this local preview:
            </p>
            <ul className="list-disc pl-5 space-y-1 font-mono text-xs text-[#57626c]">
              {configStatus.missingVars.map((varName) => (
                <li key={varName}>{varName}</li>
              ))}
            </ul>
          </div>
        </div>
        <div className="border-t border-[#e9eff2] pt-4 text-xs text-[#57626c] space-y-1.5">
          <p className="font-semibold text-[#003b4f]">
            Before enabling customer login in production:
          </p>
          <p>
            1. Add <code className="font-mono">VITE_SUPABASE_URL</code> and{' '}
            <code className="font-mono">VITE_SUPABASE_ANON_KEY</code> (never a
            service-role key).
          </p>
          <p>
            2. Enable the Google OAuth provider in Supabase Authentication and
            configure the redirect URL <code className="font-mono">/login/</code>.
          </p>
          <p>
            3. Apply database migrations through{' '}
            <code className="font-mono">
              20261225000900_decommission_affiliate_programme.sql
            </code>
            .
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('/')}
          className="min-h-[42px] px-4 rounded-lg bg-[#00749c] text-white hover:bg-[#00b2d4] hover:text-[#003b4f] text-sm font-semibold cursor-pointer"
        >
          Return to Website
        </button>
      </div>
    </AccountShell>
  );
}
