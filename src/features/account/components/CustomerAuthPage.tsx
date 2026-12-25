/**
 * WPCarePoint Customer Sign-In & Registration Page (/login/)
 *
 * Supports Google OAuth via Supabase Auth, email/password sign-in and signup,
 * password recovery, safe validated return URL redirects, and session restore.
 * Never authenticates admins (/69admin remains separate Express password auth).
 */

import React, { useEffect, useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, KeyRound, Mail } from 'lucide-react';
import { ACCOUNT_DASHBOARD_ROUTE, sanitizeReturnPath } from '../accountHelpers';
import { useCustomerAccount } from '../useCustomerAccount';
import { AccountShell, AccountUnconfiguredNotice } from './AccountShell';

type AuthMode = 'signin' | 'register' | 'reset';

interface CustomerAuthPageProps {
  onNavigate: (path: string) => void;
}

export function CustomerAuthPage({ onNavigate }: CustomerAuthPageProps) {
  const {
    configStatus,
    authState,
    errorMessage,
    signInWithGoogle,
    signInWithEmail,
    registerWithEmail,
    sendPasswordReset,
  } = useCustomerAccount();

  const returnPath = useMemo(() => {
    if (typeof window === 'undefined') return ACCOUNT_DASHBOARD_ROUTE;
    const params = new URLSearchParams(window.location.search);
    return sanitizeReturnPath(params.get('returnTo'), ACCOUNT_DASHBOARD_ROUTE);
  }, []);

  const [mode, setMode] = useState<AuthMode>('signin');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (authState === 'ready') {
      onNavigate(returnPath);
    }
  }, [authState, onNavigate, returnPath]);

  if (authState === 'unconfigured') {
    return (
      <AccountUnconfiguredNotice
        configStatus={configStatus}
        onNavigate={onNavigate}
      />
    );
  }

  if (authState === 'loading' || authState === 'ready') {
    return (
      <AccountShell
        title="Customer Account"
        subtitle="Checking your sign-in session…"
        activeSection="auth"
        onNavigate={onNavigate}
      >
        <div className="max-w-md rounded-2xl border border-[#dde6eb] bg-white p-8 space-y-3">
          <div className="h-4 w-44 rounded bg-[#e6edf1] animate-pulse" />
          <div className="h-4 w-full rounded bg-[#eef3f6] animate-pulse" />
        </div>
      </AccountShell>
    );
  }

  const handleGoogleLogin = async () => {
    setFormError(null);
    setNotice(null);
    setBusy(true);
    try {
      await signInWithGoogle(returnPath);
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : 'Google sign-in could not be started. Verify Google OAuth is configured in Supabase.',
      );
      setBusy(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setNotice(null);
    setBusy(true);

    try {
      if (mode === 'signin') {
        await signInWithEmail(email, password);
      } else if (mode === 'register') {
        const result = await registerWithEmail({
          fullName,
          email,
          password,
          returnPath,
        });
        if (result.needsEmailConfirmation) {
          setNotice(
            'Account created. Check your inbox to confirm your email address before signing in.',
          );
          setMode('signin');
          setPassword('');
        }
      } else {
        await sendPasswordReset(email);
        setNotice(
          'If an account exists for that email address, a password reset link has been sent.',
        );
      }
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : 'Unable to complete authentication request.',
      );
    } finally {
      setBusy(false);
    }
  };

  const displayedError = formError ?? errorMessage;

  return (
    <AccountShell
      title={
        mode === 'signin'
          ? 'Sign in to your account'
          : mode === 'register'
          ? 'Create a customer account'
          : 'Reset your password'
      }
      subtitle="Access your WPCarePoint customer profile and explore WordPress, WooCommerce, and website care services."
      activeSection="auth"
      onNavigate={onNavigate}
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <section className="lg:col-span-6 rounded-2xl border border-[#dde6eb] bg-white p-6 sm:p-8 space-y-6">
          {mode !== 'reset' && (
            <>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleGoogleLogin()}
                className="w-full min-h-[46px] px-4 rounded-lg border border-[#b9ccd6] bg-white hover:bg-[#f7f9fa] text-[#003b4f] text-sm font-semibold flex items-center justify-center gap-3 transition-colors cursor-pointer disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]"
              >
                <svg
                  className="h-4 w-4 shrink-0"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14A11.995 11.995 0 0 0 12 24Z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.24A7.19 7.19 0 0 1 4.9 12c0-.78.14-1.53.38-2.24V6.62H1.29A11.995 11.995 0 0 0 0 12c0 1.92.46 3.74 1.29 5.38l3.99-3.14Z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0A11.995 11.995 0 0 0 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                  />
                </svg>
                <span>Continue with Google</span>
              </button>

              <div className="relative flex items-center py-1">
                <div className="flex-grow border-t border-[#e9eff2]" />
                <span className="shrink mx-3 text-[11px] font-medium uppercase tracking-wider text-[#57626c]">
                  or continue with email
                </span>
                <div className="flex-grow border-t border-[#e9eff2]" />
              </div>
            </>
          )}

          {displayedError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-lg border border-[#f0c7c7] bg-[#fdf3f3] p-3.5 text-xs text-[#8a1f1f]"
            >
              <AlertCircle
                className="h-4 w-4 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <span>{displayedError}</span>
            </div>
          )}

          {notice && (
            <div
              role="status"
              className="flex items-start gap-2.5 rounded-lg border border-[#bfe0c9] bg-[#f2fbf5] p-3.5 text-xs text-[#1f5c35]"
            >
              <CheckCircle2
                className="h-4 w-4 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <span>{notice}</span>
            </div>
          )}

          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
            {mode === 'register' && (
              <div className="space-y-1.5">
                <label
                  htmlFor="customer-full-name"
                  className="block text-xs font-semibold text-[#003b4f]"
                >
                  Full Name
                </label>
                <input
                  id="customer-full-name"
                  type="text"
                  required
                  autoComplete="name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full min-h-[42px] px-3.5 rounded-lg border border-[#c6d5dd] bg-white text-sm text-[#2e2e2e] focus:outline-none focus:ring-2 focus:ring-[#00749c]"
                  placeholder="Your full name"
                />
              </div>
            )}

            <div className="space-y-1.5">
              <label
                htmlFor="customer-email"
                className="block text-xs font-semibold text-[#003b4f]"
              >
                Email Address
              </label>
              <div className="relative">
                <Mail
                  className="h-4 w-4 text-[#57626c] absolute left-3 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  id="customer-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full min-h-[42px] pl-10 pr-3.5 rounded-lg border border-[#c6d5dd] bg-white text-sm text-[#2e2e2e] focus:outline-none focus:ring-2 focus:ring-[#00749c]"
                  placeholder="you@example.com"
                />
              </div>
            </div>

            {mode !== 'reset' && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="customer-password"
                    className="block text-xs font-semibold text-[#003b4f]"
                  >
                    Password
                  </label>
                  {mode === 'signin' && (
                    <button
                      type="button"
                      onClick={() => {
                        setMode('reset');
                        setFormError(null);
                        setNotice(null);
                      }}
                      className="text-xs font-medium text-[#00749c] hover:underline cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <KeyRound
                    className="h-4 w-4 text-[#57626c] absolute left-3 top-1/2 -translate-y-1/2"
                    aria-hidden="true"
                  />
                  <input
                    id="customer-password"
                    type="password"
                    required
                    minLength={mode === 'register' ? 8 : undefined}
                    autoComplete={
                      mode === 'register' ? 'new-password' : 'current-password'
                    }
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full min-h-[42px] pl-10 pr-3.5 rounded-lg border border-[#c6d5dd] bg-white text-sm text-[#2e2e2e] focus:outline-none focus:ring-2 focus:ring-[#00749c]"
                    placeholder={
                      mode === 'register'
                        ? 'At least 8 characters'
                        : 'Your password'
                    }
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full min-h-[44px] px-4 rounded-lg bg-[#00749c] text-white hover:bg-[#00b2d4] hover:text-[#003b4f] text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]"
            >
              {busy
                ? 'Please wait…'
                : mode === 'signin'
                ? 'Sign In'
                : mode === 'register'
                ? 'Create Customer Account'
                : 'Send Reset Link'}
            </button>
          </form>

          <div className="border-t border-[#e9eff2] pt-4 text-xs text-[#57626c] flex flex-wrap items-center justify-between gap-2">
            {mode === 'signin' ? (
              <>
                <span>New to WPCarePoint?</span>
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setFormError(null);
                    setNotice(null);
                  }}
                  className="font-semibold text-[#00749c] hover:underline cursor-pointer"
                >
                  Create an account
                </button>
              </>
            ) : (
              <>
                <span>Already have a customer account?</span>
                <button
                  type="button"
                  onClick={() => {
                    setMode('signin');
                    setFormError(null);
                    setNotice(null);
                  }}
                  className="font-semibold text-[#00749c] hover:underline cursor-pointer"
                >
                  Back to sign in
                </button>
              </>
            )}
          </div>
        </section>

        <aside className="lg:col-span-6 space-y-4">
          <div className="rounded-2xl border border-[#dde6eb] bg-white p-6 space-y-3">
            <h2 className="text-base font-semibold text-[#003b4f]">
              Standard Customer Account
            </h2>
            <p className="text-sm text-[#57626c]">
              Every new sign-up — including first-time Google sign-in — creates
              a standard customer account only. It does not grant administrative
              privileges.
            </p>
            <ul className="text-xs text-[#57626c] space-y-1.5 list-disc pl-5">
              <li>Manage your contact details and company information.</li>
              <li>
                Browse WPCarePoint UK WordPress, WooCommerce, and care services.
              </li>
              <li>
                Contact our UK team directly by email or book a consultation for
                written project scoping.
              </li>
            </ul>
          </div>

          <div className="rounded-2xl border border-[#dde6eb] bg-[#eef5f8]/60 p-6 space-y-2">
            <h2 className="text-sm font-semibold text-[#003b4f]">
              Need WordPress Support or a New Build?
            </h2>
            <p className="text-xs text-[#57626c]">
              Every project is scoped clearly in writing. Reach out via{' '}
              <a
                href="/contact/"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/contact/');
                }}
                className="font-semibold text-[#00749c] hover:underline"
              >
                /contact/
              </a>{' '}
              or schedule a consultation at{' '}
              <a
                href="/book-appointment/"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/book-appointment/');
                }}
                className="font-semibold text-[#00749c] hover:underline"
              >
                /book-appointment/
              </a>
              .
            </p>
          </div>
        </aside>
      </div>
    </AccountShell>
  );
}

export default CustomerAuthPage;
