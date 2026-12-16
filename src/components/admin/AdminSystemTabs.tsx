import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Activity,
  Bot,
  CheckCircle2,
  Database,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Save,
  Search,
  ShieldCheck,
} from 'lucide-react';
import {
  CAREBOT_COPY,
  CAREBOT_QUICK_QUESTIONS,
} from '../carebot/carebot.config';
import { validateNewPassword } from '../../lib/adminAuthUtils';
import {
  AdminUnauthorizedError,
  buildWorkspaceBackupPayload,
  changeAdminPassword,
  isStaticAdminSession,
  type AdminAuthMode,
  type AdminSessionPayload,
  type AdminWorkspaceSnapshot,
} from '../../lib/adminService';
import {
  BLUEPRINT_LIMITS,
  type AuditLogDoc,
  type CareBotConfigDoc,
} from '../../lib/adminTypes';

const INPUT_CLASS =
  'w-full rounded-xl border border-[#ccd9e0] bg-white px-3.5 py-2.5 text-sm text-[#003b4f] placeholder:text-[#7c8a96] focus:border-[#00749c] focus:outline-none focus:ring-2 focus:ring-[#00749c]/20 disabled:bg-[#f1f4f6]';

/* ============================================================================
 * CAREBOT AI CONFIG TAB
 * ========================================================================== */

interface CareBotTabProps {
  initial: CareBotConfigDoc | null;
  canEdit: boolean;
  onSave: (
    input: Omit<CareBotConfigDoc, 'updatedAt' | 'updatedBy'>
  ) => Promise<void>;
  onOpenLegacyCareBotAdmin: () => void;
}

export function AdminCareBotTab({
  initial,
  canEdit,
  onSave,
  onOpenLegacyCareBotAdmin,
}: CareBotTabProps) {
  const [enabled, setEnabled] = useState(initial ? Boolean(initial.enabled) : true);
  const [launcherLabel, setLauncherLabel] = useState(
    initial?.launcherLabel || 'CareBot AI'
  );
  const [launcherSubLabel, setLauncherSubLabel] = useState(
    initial?.launcherSubLabel || 'Ask CareBot'
  );
  const [welcomeMessage, setWelcomeMessage] = useState(
    initial?.welcomeMessage || CAREBOT_COPY.welcomeMessage
  );
  const [promptsText, setPromptsText] = useState(
    (initial?.quickPrompts || CAREBOT_QUICK_QUESTIONS.slice(0, 7)).join('\n')
  );
  const [customNotes, setCustomNotes] = useState(initial?.customNotes || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!initial) return;
    setEnabled(Boolean(initial.enabled));
    setLauncherLabel(initial.launcherLabel);
    setLauncherSubLabel(initial.launcherSubLabel);
    setWelcomeMessage(initial.welcomeMessage);
    setPromptsText((initial.quickPrompts || []).join('\n'));
    setCustomNotes(initial.customNotes || '');
  }, [initial]);

  const parsedPrompts = promptsText
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await onSave({
        enabled,
        launcherLabel,
        launcherSubLabel,
        welcomeMessage,
        quickPrompts: parsedPrompts.slice(0, 8),
        customNotes,
      });
    } catch {
      setError('Unable to save CareBot settings. Verify admin permissions and try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-4xl">
      {!canEdit && (
        <div className="rounded-xl border border-[#f6dc9c] bg-[#fef6e4] px-4 py-3 text-xs text-[#8a5300]">
          Read-only view: only full Admin accounts can update CareBot AI settings.
        </div>
      )}
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800"
        >
          {error}
        </div>
      )}

      <div className="rounded-2xl border border-[#dde6eb] bg-white p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Bot className="h-4 w-4 text-[#00749c]" aria-hidden="true" />
            <h2 className="text-base font-semibold text-[#003b4f]">
              CareBot AI (UK · English)
            </h2>
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#003b4f] cursor-pointer">
            <input
              type="checkbox"
              disabled={!canEdit}
              checked={enabled}
              onChange={(e) => setEnabled(e.target.checked)}
              className="h-4 w-4 rounded"
            />
            <span>Show widget on public pages</span>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="space-y-1 block">
            <span className="text-xs font-semibold text-[#2e2e2e]">
              Launcher Primary Label
            </span>
            <input
              type="text"
              required
              disabled={!canEdit}
              maxLength={BLUEPRINT_LIMITS.carebot.launcherLabel}
              value={launcherLabel}
              onChange={(e) => setLauncherLabel(e.target.value)}
              className={INPUT_CLASS}
            />
          </label>
          <label className="space-y-1 block">
            <span className="text-xs font-semibold text-[#2e2e2e]">
              Launcher Sub-Label
            </span>
            <input
              type="text"
              required
              disabled={!canEdit}
              maxLength={BLUEPRINT_LIMITS.carebot.launcherSubLabel}
              value={launcherSubLabel}
              onChange={(e) => setLauncherSubLabel(e.target.value)}
              className={INPUT_CLASS}
            />
          </label>
        </div>

        <label className="space-y-1 block">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-[#2e2e2e]">Welcome Message</span>
            <span className="font-mono text-[#57626c] tabular-nums">
              {welcomeMessage.length}/{BLUEPRINT_LIMITS.carebot.welcomeMessage}
            </span>
          </div>
          <textarea
            rows={3}
            required
            disabled={!canEdit}
            maxLength={BLUEPRINT_LIMITS.carebot.welcomeMessage}
            value={welcomeMessage}
            onChange={(e) => setWelcomeMessage(e.target.value)}
            className={INPUT_CLASS}
          />
        </label>

        <label className="space-y-1 block">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-[#2e2e2e]">
              Quick Question Prompts (one per line, max 8)
            </span>
            <span className="font-mono text-[#57626c] tabular-nums">
              {Math.min(parsedPrompts.length, 8)}/8 prompts
            </span>
          </div>
          <textarea
            rows={5}
            disabled={!canEdit}
            value={promptsText}
            onChange={(e) => setPromptsText(e.target.value)}
            className={INPUT_CLASS}
          />
        </label>

        <label className="space-y-1 block">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-[#2e2e2e]">
              Internal UK Knowledge Notes
            </span>
            <span className="font-mono text-[#57626c] tabular-nums">
              {customNotes.length}/{BLUEPRINT_LIMITS.carebot.customNotes}
            </span>
          </div>
          <textarea
            rows={4}
            disabled={!canEdit}
            maxLength={BLUEPRINT_LIMITS.carebot.customNotes}
            placeholder="Optional notes, office holiday dates, or scoping reminders..."
            value={customNotes}
            onChange={(e) => setCustomNotes(e.target.value)}
            className={INPUT_CLASS}
          />
        </label>
      </div>

      <div className="rounded-2xl border border-[#dde6eb] bg-white p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-[#003b4f]">
            Server Knowledge Base Sync (#carebot-admin)
          </p>
          <p className="text-xs text-[#57626c]">
            When running with the Node.js backend, open the dedicated CareBot crawler panel to trigger a re-index.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenLegacyCareBotAdmin}
          className="shrink-0 inline-flex items-center gap-1.5 rounded-xl border border-[#ccd9e0] bg-white px-3.5 py-2 text-xs font-semibold text-[#003b4f] hover:border-[#00749c] cursor-pointer"
        >
          <span>Open Knowledge Sync</span>
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      {canEdit && (
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 min-h-[44px] rounded-xl bg-[#00749c] hover:bg-[#003b4f] text-white px-6 py-2.5 text-sm font-semibold cursor-pointer disabled:opacity-60"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Save className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{saving ? 'Saving...' : 'Save CareBot Config'}</span>
          </button>
        </div>
      )}
    </form>
  );
}

/* ============================================================================
 * AUDIT LOG TAB (IMMUTABLE)
 * ========================================================================== */

export function AdminAuditTab({ items }: { items: AuditLogDoc[] }) {
  const [search, setSearch] = useState('');
  const [entityFilter, setEntityFilter] = useState<string>('all');

  const entities = useMemo(
    () => Array.from(new Set(items.map((l) => l.entity))).sort(),
    [items]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((log) => {
      if (entityFilter !== 'all' && log.entity !== entityFilter) return false;
      if (!q) return true;
      return (
        log.summary.toLowerCase().includes(q) ||
        log.actorEmail.toLowerCase().includes(q) ||
        log.entity.toLowerCase().includes(q) ||
        log.action.toLowerCase().includes(q)
      );
    });
  }, [items, search, entityFilter]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <p className="text-sm text-[#57626c]">
          Immutable chronological log of administrative changes. Entries cannot be altered or deleted.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search
              className="h-3.5 w-3.5 text-[#57626c] absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Filter audit events"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search actor or summary..."
              className="rounded-xl border border-[#ccd9e0] bg-white pl-8 pr-3 py-1.5 text-xs text-[#003b4f] focus:border-[#00749c] focus:outline-none"
            />
          </div>
          {entities.length > 0 && (
            <select
              aria-label="Filter audit section"
              value={entityFilter}
              onChange={(e) => setEntityFilter(e.target.value)}
              className="rounded-xl border border-[#ccd9e0] bg-white px-3 py-1.5 text-xs font-semibold text-[#003b4f] focus:border-[#00749c] focus:outline-none"
            >
              <option value="all">All Sections ({items.length})</option>
              {entities.map((ent) => (
                <option key={ent} value={ent}>
                  {ent}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#ccd9e0] bg-white p-10 text-center text-sm text-[#57626c]">
          {items.length === 0
            ? 'No audit events recorded yet.'
            : 'No audit events match your current filter.'}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-[#dde6eb] bg-white">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#e9eff2] bg-[#f7f9fa] text-xs font-semibold text-[#57626c]">
                <th className="px-4 py-3">Timestamp (UK)</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Section</th>
                <th className="px-4 py-3">Summary</th>
                <th className="px-4 py-3">Actor</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e9eff2]">
              {filtered.map((log) => (
                <tr key={log.id} className="hover:bg-[#f9fbfc]">
                  <td className="px-4 py-3 text-xs text-[#57626c] whitespace-nowrap font-mono tabular-nums">
                    {new Date(log.createdAt).toLocaleString('en-GB', {
                      dateStyle: 'short',
                      timeStyle: 'medium',
                    })}
                  </td>
                  <td className="px-4 py-3">
                    <span className="rounded bg-[#f2f7f9] px-2 py-0.5 text-[11px] font-mono font-semibold uppercase text-[#00749c]">
                      {log.action}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs font-mono text-[#003b4f]">
                    {log.entity}
                  </td>
                  <td className="px-4 py-3 text-xs text-[#2e2e2e]">{log.summary}</td>
                  <td className="px-4 py-3 text-xs text-[#57626c] whitespace-nowrap">
                    {log.actorEmail}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * PASSWORD SECURITY, BACKUP & SYSTEM DIAGNOSTICS TAB
 * ========================================================================== */

interface AccountSystemTabProps {
  authToken: string;
  authMode: Exclude<AdminAuthMode, 'setup-required'>;
  expiresAt: number | null;
  snapshot: AdminWorkspaceSnapshot;
  onPasswordChanged: (session: AdminSessionPayload) => void;
  onSessionExpired: (message?: string) => void;
}

export function AdminAccountSystemTab({
  authToken,
  authMode,
  expiresAt,
  snapshot,
  onPasswordChanged,
  onSessionExpired,
}: AccountSystemTabProps) {
  const [probeState, setProbeState] = useState<'idle' | 'probing' | 'ok' | 'error'>(
    'idle'
  );
  const [probeLatencyMs, setProbeLatencyMs] = useState<number | null>(null);
  const [exportedAt, setExportedAt] = useState<string | null>(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const [pwError, setPwError] = useState<string | null>(null);
  const [pwSuccess, setPwSuccess] = useState<string | null>(null);

  const isStaticMode = authMode === 'static' || isStaticAdminSession(authToken);
  const pwValidation = validateNewPassword(newPassword, confirmPassword);

  const handleProbeConnection = async () => {
    if (isStaticMode) {
      setProbeState('error');
      return;
    }
    setProbeState('probing');
    const started = performance.now();
    try {
      const res = await fetch('/api/admin/auth/session', {
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
      });
      setProbeLatencyMs(Math.round(performance.now() - started));
      if (res.status === 401) {
        onSessionExpired('Your admin session expired. Enter your password again.');
        return;
      }
      const contentType = res.headers.get('content-type') || '';
      setProbeState(res.ok && contentType.includes('application/json') ? 'ok' : 'error');
    } catch {
      setProbeState('error');
    }
  };

  useEffect(() => {
    if (isStaticMode) {
      setProbeState('error');
      return;
    }
    let active = true;
    const runInitialProbe = async () => {
      setProbeState('probing');
      const started = performance.now();
      try {
        const res = await fetch('/api/admin/auth/session', {
          headers: {
            Accept: 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
        });
        if (!active) return;
        setProbeLatencyMs(Math.round(performance.now() - started));
        const contentType = res.headers.get('content-type') || '';
        setProbeState(res.ok && contentType.includes('application/json') ? 'ok' : 'error');
      } catch {
        if (active) setProbeState('error');
      }
    };
    void runInitialProbe();
    return () => {
      active = false;
    };
  }, [authToken, isStaticMode]);

  const handlePasswordChangeSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setPwError(null);
    setPwSuccess(null);

    if (!currentPassword) {
      setPwError('Enter your current admin password.');
      return;
    }
    if (!pwValidation.canSubmit) {
      setPwError(
        pwValidation.errorMessage || 'Please check your new password entries.'
      );
      return;
    }

    setChangingPassword(true);
    try {
      const nextSession = await changeAdminPassword(
        authToken,
        currentPassword,
        newPassword
      );
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setShowCurrent(false);
      setShowNew(false);
      setShowConfirm(false);
      onPasswordChanged(nextSession);
      setPwSuccess('Admin password updated and new session token issued.');
    } catch (err) {
      if (err instanceof AdminUnauthorizedError) {
        onSessionExpired(err.message);
        return;
      }
      setPwError(
        err instanceof Error
          ? err.message
          : 'Could not update the admin password.'
      );
    } finally {
      setChangingPassword(false);
    }
  };

  const handleDownloadBackup = () => {
    const payload = buildWorkspaceBackupPayload(snapshot);
    const json = JSON.stringify(payload, null, 2);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `wpcarepoint-cms-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setExportedAt(new Date().toISOString());
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Active Password Session */}
      <div className="rounded-2xl border border-[#dde6eb] bg-white p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[#00749c]" aria-hidden="true" />
            <h2 className="text-base font-semibold text-[#003b4f]">
              Password-Protected Admin Session
            </h2>
          </div>
          <span className="rounded-md bg-[#003b4f] px-2.5 py-1 text-xs font-semibold text-white">
            Owner · Password Session
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="rounded-xl border border-[#e9eff2] bg-[#f7f9fa] p-3.5">
            <p className="text-[#57626c]">Sign-In Method</p>
            <p className="font-semibold text-[#003b4f] mt-0.5">
              Password Only (No Gmail / Email)
            </p>
          </div>

          <div className="rounded-xl border border-[#e9eff2] bg-[#f7f9fa] p-3.5">
            <p className="text-[#57626c]">Password Source</p>
            <p className="font-mono font-semibold text-[#003b4f] mt-0.5">
              {authMode === 'env'
                ? 'ADMIN_PASSCODE env secret'
                : isStaticMode
                  ? 'Static Host Mode (Browser Storage)'
                  : 'Hashed server password'}
            </p>
          </div>

          <div className="rounded-xl border border-[#e9eff2] bg-[#f7f9fa] p-3.5">
            <p className="text-[#57626c]">Session Expires (UK)</p>
            <p className="font-mono font-semibold text-[#003b4f] mt-0.5 tabular-nums">
              {expiresAt
                ? new Date(expiresAt).toLocaleTimeString('en-GB', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })
                : '8-hour memory token'}
            </p>
          </div>
        </div>

        {authMode === 'env' ? (
          <div className="rounded-xl border border-[#e9eff2] bg-[#f7f9fa] p-4 space-y-1">
            <p className="text-sm font-semibold text-[#003b4f]">
              Managed by Server Environment Secret
            </p>
            <p className="text-xs text-[#57626c] leading-relaxed">
              This workspace is unlocked via the server-side{' '}
              <code className="font-mono text-[#003b4f]">ADMIN_PASSCODE</code>{' '}
              secret. To change it, update <code className="font-mono text-[#003b4f]">ADMIN_PASSCODE</code> in Settings → Secrets and restart the server.
            </p>
          </div>
        ) : isStaticMode ? (
          <div className="rounded-xl border border-[#e9eff2] bg-[#f7f9fa] p-4 space-y-1">
            <p className="text-sm font-semibold text-[#003b4f]">
              Static Browser Mode Active
            </p>
            <p className="text-xs text-[#57626c] leading-relaxed">
              Edits made on this static host are saved inside this browser and can be exported as JSON backups below. Connect via the full-stack Node server for shared server storage and password rotation.
            </p>
          </div>
        ) : (
          <form
            onSubmit={handlePasswordChangeSubmit}
            className="rounded-xl border border-[#e9eff2] bg-[#f7f9fa] p-4 sm:p-5 space-y-4"
          >
            <div className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-[#00749c]" aria-hidden="true" />
              <h3 className="text-sm font-semibold text-[#003b4f]">
                Change Admin Password
              </h3>
            </div>

            {pwError && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800"
              >
                {pwError}
              </div>
            )}
            {pwSuccess && (
              <div
                role="status"
                aria-live="polite"
                className="rounded-lg border border-[#b3e4cc] bg-[#e7f7ef] px-3 py-2 text-xs text-[#0d653b]"
              >
                {pwSuccess}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label
                  htmlFor="wpc-change-current-pw"
                  className="block text-xs font-semibold text-[#2e2e2e]"
                >
                  Current Password
                </label>
                <div className="relative">
                  <input
                    id="wpc-change-current-pw"
                    type={showCurrent ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    disabled={changingPassword}
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className={`${INPUT_CLASS} pr-10`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrent((p) => !p)}
                    aria-label={
                      showCurrent ? 'Hide current password' : 'Show current password'
                    }
                    className="absolute inset-y-0 right-0 inline-flex w-9 items-center justify-center text-[#57626c] hover:text-[#003b4f] cursor-pointer"
                  >
                    {showCurrent ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="wpc-change-new-pw"
                  className="block text-xs font-semibold text-[#2e2e2e]"
                >
                  New Password
                </label>
                <div className="relative">
                  <input
                    id="wpc-change-new-pw"
                    type={showNew ? 'text' : 'password'}
                    required
                    minLength={8}
                    maxLength={128}
                    autoComplete="new-password"
                    disabled={changingPassword}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className={`${INPUT_CLASS} pr-10`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowNew((p) => !p)}
                    aria-label={showNew ? 'Hide new password' : 'Show new password'}
                    className="absolute inset-y-0 right-0 inline-flex w-9 items-center justify-center text-[#57626c] hover:text-[#003b4f] cursor-pointer"
                  >
                    {showNew ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="wpc-change-confirm-pw"
                  className="block text-xs font-semibold text-[#2e2e2e]"
                >
                  Confirm New Password
                </label>
                <div className="relative">
                  <input
                    id="wpc-change-confirm-pw"
                    type={showConfirm ? 'text' : 'password'}
                    required
                    minLength={8}
                    maxLength={128}
                    autoComplete="new-password"
                    disabled={changingPassword}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className={`${INPUT_CLASS} pr-10`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm((p) => !p)}
                    aria-label={
                      showConfirm ? 'Hide confirmation password' : 'Show confirmation password'
                    }
                    className="absolute inset-y-0 right-0 inline-flex w-9 items-center justify-center text-[#57626c] hover:text-[#003b4f] cursor-pointer"
                  >
                    {showConfirm ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex flex-wrap items-center gap-3 text-[11px]">
                {[
                  { ok: pwValidation.minLength, label: '8+ chars' },
                  { ok: pwValidation.hasUppercase, label: 'Uppercase' },
                  { ok: pwValidation.hasLowercase, label: 'Lowercase' },
                  { ok: pwValidation.hasNumber, label: 'Number' },
                  { ok: pwValidation.matches, label: 'Matches' },
                ].map((rule) => (
                  <span
                    key={rule.label}
                    className={`inline-flex items-center gap-1 font-medium ${
                      rule.ok ? 'text-[#0d653b]' : 'text-[#57626c]'
                    }`}
                  >
                    <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                    <span>{rule.label}</span>
                  </span>
                ))}
              </div>

              <button
                type="submit"
                disabled={changingPassword}
                className="inline-flex items-center gap-2 h-9 rounded-xl bg-[#00749c] hover:bg-[#003b4f] text-white px-4 text-xs font-semibold cursor-pointer disabled:opacity-60"
              >
                {changingPassword ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Save className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>{changingPassword ? 'Updating…' : 'Update Password'}</span>
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Backend Session & SEO Protection Check */}
      <div className="rounded-2xl border border-[#dde6eb] bg-white p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Database className="h-4 w-4 text-[#00749c]" aria-hidden="true" />
            <h2 className="text-base font-semibold text-[#003b4f]">
              Admin Backend &amp; Search Protection
            </h2>
          </div>
          <button
            type="button"
            disabled={probeState === 'probing'}
            onClick={() => void handleProbeConnection()}
            className="inline-flex items-center gap-1.5 h-9 rounded-xl bg-[#00749c] hover:bg-[#003b4f] text-white px-3.5 text-xs font-semibold cursor-pointer disabled:opacity-60"
          >
            {probeState === 'probing' ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Activity className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>Verify Session API</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="rounded-xl border border-[#e9eff2] bg-[#f7f9fa] p-3">
            <p className="text-[#57626c]">Admin Route SEO</p>
            <p className="font-mono font-semibold text-[#0d653b] mt-0.5">
              noindex, nofollow
            </p>
          </div>
          <div className="rounded-xl border border-[#e9eff2] bg-[#f7f9fa] p-3">
            <p className="text-[#57626c]">Public Discovery</p>
            <p className="font-mono font-semibold text-[#0d653b] mt-0.5">
              Excluded from sitemap/RSS
            </p>
          </div>
          <div className="rounded-xl border border-[#e9eff2] bg-[#f7f9fa] p-3">
            <p className="text-[#57626c]">Session API Probe</p>
            <p
              className={`font-mono font-semibold mt-0.5 tabular-nums ${
                probeState === 'ok'
                  ? 'text-[#0d653b]'
                  : probeState === 'error'
                    ? 'text-red-700'
                    : 'text-[#003b4f]'
              }`}
            >
              {probeState === 'idle' && 'Checking…'}
              {probeState === 'probing' && 'Checking…'}
              {probeState === 'ok' && `Verified (${probeLatencyMs ?? 0}ms)`}
              {probeState === 'error' && 'Unavailable'}
            </p>
          </div>
        </div>
      </div>

      {/* Safe Workspace JSON Backup */}
      <div className="rounded-2xl border border-[#dde6eb] bg-white p-5 sm:p-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <h2 className="text-base font-semibold text-[#003b4f]">
              Safe Workspace Configuration Backup (JSON)
            </h2>
            <p className="text-xs text-[#57626c] leading-relaxed">
              Export Brand settings, Services, Care Plans, FAQs, Portfolio, SEO overrides, CMS Guides, Booking schedule, and CareBot settings. Client leads PII and credentials are excluded.
            </p>
          </div>
          <button
            type="button"
            onClick={handleDownloadBackup}
            className="shrink-0 inline-flex items-center gap-1.5 h-9 rounded-xl border border-[#ccd9e0] bg-white hover:border-[#00749c] px-3.5 text-xs font-semibold text-[#003b4f] cursor-pointer"
          >
            <Download className="h-3.5 w-3.5 text-[#00749c]" aria-hidden="true" />
            <span>Download CMS Backup</span>
          </button>
        </div>
        {exportedAt && (
          <p className="text-xs font-mono text-[#0d653b]">
            Backup downloaded at {new Date(exportedAt).toLocaleTimeString('en-GB')}.
          </p>
        )}
      </div>
    </div>
  );
}
