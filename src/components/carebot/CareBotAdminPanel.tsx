import { type FormEvent, useCallback, useEffect, useState } from 'react';
import {
  Ban,
  CheckCircle2,
  Database,
  Lock,
  LogOut,
  Plus,
  RefreshCw,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { CareBotAdminOverview } from './carebot.types';

interface CareBotAdminPanelProps {
  onClose: () => void;
}

export default function CareBotAdminPanel({ onClose }: CareBotAdminPanelProps) {
  const [authMode, setAuthMode] = useState<'loading' | 'needs-claim' | 'login'>('loading');
  const [token, setToken] = useState<string | null>(null);
  const [passcode, setPasscode] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);

  const [overview, setOverview] = useState<CareBotAdminOverview | null>(null);
  const [syncBusy, setSyncBusy] = useState(false);
  const [excludeInput, setExcludeInput] = useState('');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const fetchAuthStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/carebot/admin/auth-status');
      const data = (await res.json()) as {
        mode?: 'env-secret' | 'claimed-passcode' | 'needs-claim';
        configured?: boolean;
      };
      setAuthMode(data.mode === 'needs-claim' ? 'needs-claim' : 'login');
    } catch {
      setAuthMode('login');
    }
  }, []);

  const loadOverview = useCallback(async (authToken: string) => {
    const res = await fetch('/api/carebot/admin/overview', {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    if (res.status === 401) {
      setToken(null);
      setOverview(null);
      setAuthError('Session expired or unauthorised. Please sign in again.');
      return;
    }
    if (res.ok) {
      setOverview((await res.json()) as CareBotAdminOverview);
    }
  }, []);

  useEffect(() => {
    void fetchAuthStatus();
  }, [fetchAuthStatus]);

  useEffect(() => {
    if (token) {
      void loadOverview(token);
    }
  }, [token, loadOverview]);

  useEffect(() => {
    const previouslyFocused =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => {
      window.removeEventListener('keydown', handleEsc);
      previouslyFocused?.focus();
    };
  }, [onClose]);

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (authBusy) return;
    setAuthError(null);
    setAuthBusy(true);

    const endpoint =
      authMode === 'needs-claim'
        ? '/api/carebot/admin/claim'
        : '/api/carebot/admin/login';

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode }),
      });
      const data = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        setAuthError(data.error || 'Authentication failed.');
      } else {
        setToken(data.token);
        setPasscode('');
      }
    } catch {
      setAuthError('Could not reach authentication endpoint.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleManualSync = async () => {
    if (!token || syncBusy) return;
    setSyncBusy(true);
    setStatusMessage(null);
    try {
      const res = await fetch('/api/carebot/admin/sync', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = (await res.json()) as {
        job?: { jobId: string; status: string; discoveredCount: number };
        overview?: CareBotAdminOverview;
        error?: string;
      };
      if (res.status === 401) {
        setToken(null);
        return;
      }
      if (data.overview) setOverview(data.overview);
      if (data.job) {
        setStatusMessage(
          `Sync job ${data.job.jobId} finished (${data.job.status}) — ${data.job.discoveredCount} public pages indexed.`
        );
      } else if (data.error) {
        setStatusMessage(data.error);
      }
    } finally {
      setSyncBusy(false);
    }
  };

  const handleSourceUpdate = async (payload: {
    sourceId?: string;
    enabled?: boolean;
    excludePath?: string;
    includePath?: string;
  }) => {
    if (!token || syncBusy) return;
    setSyncBusy(true);
    try {
      const res = await fetch('/api/carebot/admin/sources', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { overview?: CareBotAdminOverview };
      if (res.status === 401) {
        setToken(null);
        return;
      }
      if (data.overview) {
        setOverview(data.overview);
      }
    } finally {
      setSyncBusy(false);
    }
  };

  const handleExcludeSubmit = (e: FormEvent) => {
    e.preventDefault();
    const clean = excludeInput.trim();
    if (!clean) return;
    setExcludeInput('');
    void handleSourceUpdate({ excludePath: clean });
  };

  return (
    <div
      className="fixed inset-0 z-[70] bg-[#001a24]/70 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="carebot-admin-heading"
    >
      <div className="w-full max-w-4xl max-h-[88vh] flex flex-col rounded-3xl border border-[#b9ccd6] bg-[#f7f9fa] shadow-2xl overflow-hidden">
        <header className="shrink-0 bg-[#003b4f] text-white px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#00749c] flex items-center justify-center">
              <Database className="w-4.5 h-4.5 text-white" aria-hidden="true" />
            </div>
            <div>
              <h2 id="carebot-admin-heading" className="text-base font-semibold">
                CareBot AI Knowledge Management (Admin)
              </h2>
              <p className="text-xs text-[#b4dce8]">
                Isolated administration portal — excluded from public visitor UI
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {token && (
              <button
                type="button"
                onClick={() => {
                  setToken(null);
                  setOverview(null);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#006687] bg-[#002938] px-3 py-1.5 text-xs font-medium text-[#cfe8f0] hover:text-white cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Sign Out</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close admin panel"
              className="p-2 rounded-lg text-[#cfe8f0] hover:text-white hover:bg-[#005570] cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {!token ? (
            <form
              onSubmit={handleAuthSubmit}
              className="max-w-md mx-auto my-6 rounded-2xl border border-[#d4e0e6] bg-white p-6 space-y-4 shadow-xs"
            >
              <div className="flex items-center gap-2.5 text-[#003b4f]">
                <Lock className="w-5 h-5 text-[#00749c]" aria-hidden="true" />
                <h3 className="text-base font-semibold">
                  {authMode === 'needs-claim'
                    ? 'Set Initial CareBot Admin Passcode'
                    : 'CareBot Administrator Sign-In'}
                </h3>
              </div>

              <p className="text-xs text-[#4a6572] leading-relaxed">
                {authMode === 'needs-claim'
                  ? 'No CAREBOT_ADMIN_SECRET environment secret is set. Create a 10+ character administrator passcode to lock this knowledge portal.'
                  : 'Enter the CAREBOT_ADMIN_SECRET or claimed administrator passcode to inspect knowledge sync jobs and source exclusions.'}
              </p>

              {authError && (
                <p className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-800">
                  {authError}
                </p>
              )}

              <div>
                <label
                  htmlFor="carebot-admin-passcode"
                  className="block text-xs font-semibold text-[#003b4f] mb-1"
                >
                  Administrator Passcode
                </label>
                <input
                  id="carebot-admin-passcode"
                  type="password"
                  required
                  minLength={8}
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  className="w-full rounded-xl border border-[#c8d8e0] px-3.5 py-2 text-sm text-[#003b4f] focus:border-[#00749c] focus:outline-none focus:ring-2 focus:ring-[#00749c]/25"
                />
              </div>

              <button
                type="submit"
                disabled={authBusy}
                className="w-full rounded-xl bg-[#00749c] hover:bg-[#00b2d4] text-white hover:text-[#003b4f] py-2.5 text-sm font-semibold transition-colors disabled:opacity-50 cursor-pointer"
              >
                {authBusy
                  ? 'Verifying…'
                  : authMode === 'needs-claim'
                  ? 'Claim Admin Access'
                  : 'Unlock Knowledge Console'}
              </button>
            </form>
          ) : !overview ? (
            <p className="text-sm text-[#4a6572] py-8 text-center">
              Loading knowledge index summary…
            </p>
          ) : (
            <>
              {/* Metrics Row */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="rounded-2xl border border-[#d4e0e6] bg-white p-3.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5c7480]">
                    Indexed Pages
                  </p>
                  <p className="text-xl font-bold text-[#003b4f] mt-1">
                    {overview.totalDocuments}
                  </p>
                </div>
                <div className="rounded-2xl border border-[#d4e0e6] bg-white p-3.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5c7480]">
                    Chunks / Vectors
                  </p>
                  <p className="text-xl font-bold text-[#003b4f] mt-1">
                    {overview.totalChunks} / {overview.embeddedChunks}
                  </p>
                </div>
                <div className="rounded-2xl border border-[#d4e0e6] bg-white p-3.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5c7480]">
                    Last Sync
                  </p>
                  <p className="text-xs font-semibold text-[#003b4f] mt-1.5">
                    {overview.lastSyncedAt
                      ? new Date(overview.lastSyncedAt).toLocaleString()
                      : 'Pending'}
                  </p>
                </div>
                <div className="rounded-2xl border border-[#d4e0e6] bg-white p-3.5 flex items-center justify-between">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5c7480]">
                      Gemini Key
                    </p>
                    <p className="text-xs font-semibold text-[#003b4f] mt-1">
                      {overview.aiConfigured ? 'Configured' : 'Standby'}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={syncBusy}
                    onClick={() => void handleManualSync()}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#00749c] hover:bg-[#00b2d4] text-white hover:text-[#003b4f] px-3 py-2 text-xs font-semibold transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${syncBusy ? 'animate-spin' : ''}`}
                      aria-hidden="true"
                    />
                    <span>Refresh</span>
                  </button>
                </div>
              </div>

              {statusMessage && (
                <div className="rounded-xl border border-[#b9dce8] bg-[#e9f5f9] px-3.5 py-2.5 text-xs text-[#003b4f] flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#00749c] shrink-0" aria-hidden="true" />
                  <span>{statusMessage}</span>
                </div>
              )}

              {/* Sources & Exclusions */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <section className="rounded-2xl border border-[#d4e0e6] bg-white p-4 space-y-3">
                  <h3 className="text-sm font-semibold text-[#003b4f] flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-[#00749c]" aria-hidden="true" />
                    <span>Approved Knowledge Sources</span>
                  </h3>
                  <div className="space-y-2.5">
                    {overview.sources.map((src) => (
                      <div
                        key={src.id}
                        className="rounded-xl border border-[#e3edf2] bg-[#f7f9fa] p-3 flex items-start justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[#003b4f]">
                            {src.label}
                          </p>
                          <p className="text-[11px] text-[#4a6572] mt-0.5">
                            Docs: {src.documentCount} ·{' '}
                            {src.configured ? 'Ready' : 'Optional / Not configured'}
                          </p>
                          {src.lastError && (
                            <p className="text-[11px] text-rose-700 mt-1">
                              {src.lastError}
                            </p>
                          )}
                        </div>
                        <button
                          type="button"
                          disabled={syncBusy}
                          onClick={() =>
                            void handleSourceUpdate({
                              sourceId: src.id,
                              enabled: !src.enabled,
                            })
                          }
                          className={`shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                            src.enabled
                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                              : 'bg-slate-200 text-slate-700'
                          }`}
                        >
                          {src.enabled ? 'Enabled' : 'Paused'}
                        </button>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="rounded-2xl border border-[#d4e0e6] bg-white p-4 space-y-3">
                  <h3 className="text-sm font-semibold text-[#003b4f] flex items-center gap-2">
                    <Ban className="w-4 h-4 text-[#00749c]" aria-hidden="true" />
                    <span>Excluded Public Paths</span>
                  </h3>
                  <form onSubmit={handleExcludeSubmit} className="flex gap-2">
                    <input
                      type="text"
                      value={excludeInput}
                      onChange={(e) => setExcludeInput(e.target.value)}
                      placeholder="/site-map/"
                      aria-label="Route path to exclude"
                      className="flex-1 rounded-xl border border-[#c8d8e0] px-3 py-1.5 text-xs text-[#003b4f]"
                    />
                    <button
                      type="submit"
                      disabled={syncBusy}
                      className="inline-flex items-center gap-1 rounded-xl bg-[#003b4f] text-white px-3 py-1.5 text-xs font-semibold cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Exclude</span>
                    </button>
                  </form>

                  {overview.excludedPaths.length === 0 ? (
                    <p className="text-xs text-[#5c7480]">
                      No public routes currently excluded.
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {overview.excludedPaths.map((p) => (
                        <button
                          key={p}
                          type="button"
                          onClick={() => void handleSourceUpdate({ includePath: p })}
                          className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-900 cursor-pointer"
                        >
                          <span>{p}</span>
                          <X className="w-3 h-3" aria-hidden="true" />
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="pt-2 border-t border-[#e8eff3]">
                    <p className="text-xs font-semibold text-[#003b4f] mb-1.5">
                      Recent Sync Jobs
                    </p>
                    <div className="max-h-36 overflow-y-auto space-y-1.5 text-[11px]">
                      {overview.syncJobs.slice(0, 6).map((job) => (
                        <div
                          key={job.jobId}
                          className="flex items-center justify-between rounded-lg bg-[#f7f9fa] px-2.5 py-1.5 border border-[#e8eff3]"
                        >
                          <span className="font-mono text-[#003b4f]">
                            {job.trigger} · {job.status}
                          </span>
                          <span className="text-[#4a6572]">
                            +{job.addedCount} / ~{job.updatedCount} / ={job.unchangedCount} / -
                            {job.removedCount}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </section>
              </div>

              {/* Indexed Pages List */}
              <section className="rounded-2xl border border-[#d4e0e6] bg-white p-4 space-y-2.5">
                <h3 className="text-sm font-semibold text-[#003b4f]">
                  Indexed Public Pages ({overview.documents.length})
                </h3>
                <div className="max-h-56 overflow-y-auto divide-y divide-[#edf2f5] text-xs">
                  {overview.documents.map((doc) => (
                    <div
                      key={doc.id}
                      className="py-2 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-[#003b4f] truncate">
                          {doc.title}
                        </p>
                        <p className="text-[11px] text-[#5c7480] font-mono truncate">
                          {doc.routePath} · {doc.sourceId} · {doc.chunkCount} chunks (
                          {doc.embeddedCount} vectors)
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          void handleSourceUpdate(
                            doc.excluded
                              ? { includePath: doc.routePath }
                              : { excludePath: doc.routePath }
                          )
                        }
                        className={`shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                          doc.excluded
                            ? 'bg-amber-100 text-amber-900'
                            : 'bg-[#eef6f9] text-[#00749c]'
                        }`}
                      >
                        {doc.excluded ? 'Excluded' : 'Active'}
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
