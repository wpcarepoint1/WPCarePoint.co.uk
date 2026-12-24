import React, { useState } from 'react';
import { AlertTriangle, Lock, LogOut, ShieldAlert, ShieldCheck } from 'lucide-react';
import type { AffiliateConfigStatus } from '../../types';

export function AdminAffiliateUnconfiguredNotice({
  configStatus,
}: {
  configStatus: AffiliateConfigStatus;
}) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-6 max-w-3xl">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-lg bg-[#00749c]/10 text-[#00749c] flex items-center justify-center shrink-0">
          <ShieldAlert className="w-5 h-5" />
        </div>
        <div className="space-y-3 min-w-0">
          <div>
            <h2 className="text-lg font-bold text-[#003b4f]">
              Affiliate Administration — Supabase Not Configured
            </h2>
            <p className="text-sm text-[#57626c] mt-1">
              Live partner management, referral approvals, payout processing, and ledger
              audits require your configured Supabase project. No placeholder records or
              local fallback data are shown.
            </p>
          </div>

          <div className="bg-[#f7f9fa] border border-slate-200 rounded-lg p-4 space-y-2 text-sm text-[#2e2e2e]">
            <p className="font-semibold text-[#003b4f]">Missing environment variables:</p>
            <ul className="list-disc list-inside space-y-1 text-[#57626c]">
              {configStatus.missingVars.length > 0 ? (
                configStatus.missingVars.map((envName) => (
                  <li key={envName} className="font-mono text-xs text-[#003b4f]">
                    {envName}
                  </li>
                ))
              ) : (
                <li className="font-mono text-xs text-[#003b4f]">
                  VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY
                </li>
              )}
            </ul>
          </div>

          <div className="border border-amber-200 bg-amber-50 rounded-lg p-4 space-y-2 text-sm text-amber-950">
            <p className="font-semibold flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
              Owner activation checklist (when authorised)
            </p>
            <ol className="list-decimal list-inside space-y-1 text-xs leading-relaxed text-amber-900">
              <li>
                Apply SQL migrations{' '}
                <code className="font-mono bg-amber-100 px-1 rounded">
                  20261224000100
                </code>{' '}
                through{' '}
                <code className="font-mono bg-amber-100 px-1 rounded">
                  20261224000400
                </code>{' '}
                in your Supabase PostgreSQL project.
              </li>
              <li>
                Add your authorised administrator user UUID to{' '}
                <code className="font-mono bg-amber-100 px-1 rounded">
                  public.affiliate_admins
                </code>
                .
              </li>
              <li>
                Provide <code className="font-mono">VITE_SUPABASE_URL</code> and{' '}
                <code className="font-mono">VITE_SUPABASE_ANON_KEY</code> (never the
                service-role key) in your runtime environment.
              </li>
              <li>
                In a separately authorised security update, add your exact Supabase project
                origin (<code className="font-mono">https://&lt;project-ref&gt;.supabase.co</code>)
                to the server CSP <code className="font-mono">connect-src</code> directive.
                CSP has intentionally not been weakened in Stage 2.
              </li>
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}

export function AdminAffiliateLoginGate({
  errorMessage,
  onSignIn,
}: {
  errorMessage: string | null;
  onSignIn: (email: string, password: string) => Promise<void>;
}) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    if (!email.trim() || !password) {
      setLocalError('Enter both your administrator email and password.');
      return;
    }
    setSubmitting(true);
    try {
      await onSignIn(email, password);
    } catch (err) {
      setLocalError(
        err instanceof Error ? err.message : 'Unable to sign in with Supabase Auth.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const displayError = localError ?? errorMessage;

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-6 max-w-md">
      <div className="flex items-center gap-3 mb-4">
        <div className="w-10 h-10 rounded-lg bg-[#003b4f] text-white flex items-center justify-center shrink-0">
          <Lock className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-[#003b4f]">
            Affiliate Admin Verification
          </h2>
          <p className="text-xs text-[#57626c]">
            Second-layer Supabase Auth required inside /69admin
          </p>
        </div>
      </div>

      <p className="text-sm text-[#57626c] mb-5">
        Your Express admin session protects the WPCarePoint workspace. Sign in with an
        authorised Affiliate Administrator Supabase account to verify server-side privileges
        via <code className="font-mono text-xs text-[#003b4f]">affiliate_is_admin()</code>.
      </p>

      {displayError && (
        <div
          role="alert"
          className="mb-4 p-3 rounded-lg border border-red-200 bg-red-50 text-xs text-red-800"
        >
          {displayError}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="aff-admin-email"
            className="block text-xs font-semibold text-[#2e2e2e] mb-1"
          >
            Administrator Email
          </label>
          <input
            id="aff-admin-email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#00749c]"
            placeholder="admin@wpcarepoint.co.uk"
          />
        </div>

        <div>
          <label
            htmlFor="aff-admin-password"
            className="block text-xs font-semibold text-[#2e2e2e] mb-1"
          >
            Password
          </label>
          <input
            id="aff-admin-password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#00749c]"
            placeholder="Enter password"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full py-2.5 px-4 rounded-lg bg-[#00749c] hover:bg-[#003b4f] disabled:opacity-60 text-white text-sm font-semibold transition-colors flex items-center justify-center gap-2"
        >
          <ShieldCheck className="w-4 h-4" />
          {submitting ? 'Verifying Admin Privileges…' : 'Sign In & Verify Admin Access'}
        </button>
      </form>
    </div>
  );
}

export function AdminAffiliateForbiddenState({
  email,
  errorMessage,
  onSignOut,
}: {
  email: string | null;
  errorMessage: string | null;
  onSignOut: () => Promise<void>;
}) {
  return (
    <div
      role="alert"
      className="bg-white border border-red-200 rounded-xl p-6 max-w-2xl space-y-4"
    >
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-lg bg-red-100 text-red-700 flex items-center justify-center shrink-0">
          <ShieldAlert className="w-5 h-5" />
        </div>
        <div className="space-y-1">
          <h2 className="text-lg font-bold text-red-900">Access Denied — Admin Only</h2>
          <p className="text-sm text-red-800">
            {errorMessage ??
              'This Supabase account does not hold Affiliate Administrator privileges.'}
          </p>
          {email && (
            <p className="text-xs text-[#57626c]">
              Signed in as: <span className="font-mono">{email}</span>
            </p>
          )}
        </div>
      </div>

      <p className="text-xs text-[#57626c]">
        Standard affiliate partner accounts are strictly isolated from administrative
        directories, approval queues, programme settings, and global financial ledgers.
        Sign out and authenticate with an authorised account present in{' '}
        <code className="font-mono">public.affiliate_admins</code>.
      </p>

      <button
        type="button"
        onClick={() => void onSignOut()}
        className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-sm font-semibold text-[#2e2e2e]"
      >
        <LogOut className="w-4 h-4" />
        Sign Out of Supabase Session
      </button>
    </div>
  );
}
