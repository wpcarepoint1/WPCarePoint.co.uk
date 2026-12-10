import { useEffect, useMemo, useState, type FormEvent } from 'react';
import type { User } from 'firebase/auth';
import {
  Activity,
  Bot,
  Check,
  Copy,
  Database,
  Download,
  ExternalLink,
  KeyRound,
  Loader2,
  Plus,
  Save,
  Search,
  Shield,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import {
  CAREBOT_COPY,
  CAREBOT_QUICK_QUESTIONS,
} from '../carebot/carebot.config';
import {
  getFirebaseProjectMeta,
  PRIMARY_ADMIN_EMAIL,
  testFirestoreConnection,
} from '../../lib/firebase';
import {
  buildWorkspaceBackupPayload,
  type AdminWorkspaceSnapshot,
} from '../../lib/adminService';
import {
  BLUEPRINT_LIMITS,
  isValidEmail,
  type AdminRole,
  type AdminUserDoc,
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
 * TEAM & RBAC TAB
 * ========================================================================== */

interface TeamTabProps {
  items: AdminUserDoc[];
  currentUid: string;
  onSave: (
    uid: string,
    existing: AdminUserDoc | null,
    input: { email: string; displayName: string; role: AdminRole }
  ) => Promise<void>;
  onDelete: (uid: string, email: string) => Promise<void>;
}

export function AdminTeamTab({
  items,
  currentUid,
  onSave,
  onDelete,
}: TeamTabProps) {
  const [uid, setUid] = useState('');
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [role, setRole] = useState<AdminRole>('editor');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmDeleteUid, setConfirmDeleteUid] = useState<string | null>(null);

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const cleanUid = uid.trim();
    if (!/^[a-zA-Z0-9_-]{6,128}$/.test(cleanUid)) {
      setError('Enter a valid Firebase Auth UID (letters, numbers, _ or -).');
      return;
    }
    if (!isValidEmail(email)) {
      setError('Enter a valid Google account email address.');
      return;
    }
    setSaving(true);
    try {
      const existing = items.find((u) => u.id === cleanUid) || null;
      await onSave(cleanUid, existing, { email, displayName, role });
      setUid('');
      setEmail('');
      setDisplayName('');
      setRole('editor');
    } catch {
      setError('Unable to save team access. Verify Firestore rules and permissions.');
    } finally {
      setSaving(false);
    }
  };

  const handleRevoke = async (memberUid: string, memberEmail: string) => {
    setError(null);
    try {
      await onDelete(memberUid, memberEmail);
    } catch {
      setError(`Could not revoke access for ${memberEmail}. Try again.`);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="rounded-2xl border border-[#dde6eb] bg-white p-5 sm:p-6 space-y-3">
        <div className="flex items-center gap-2">
          <Shield className="h-4 w-4 text-[#00749c]" aria-hidden="true" />
          <h2 className="text-base font-semibold text-[#003b4f]">
            Primary Owner Account
          </h2>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#f7f9fa] border border-[#e9eff2] px-4 py-3 text-sm">
          <div>
            <p className="font-semibold text-[#003b4f]">{PRIMARY_ADMIN_EMAIL}</p>
            <p className="text-xs text-[#57626c]">
              Verified owner with permanent Admin access enforced by Firestore security rules.
            </p>
          </div>
          <span className="rounded-md bg-[#003b4f] px-2.5 py-1 text-xs font-semibold text-white">
            Owner · Admin
          </span>
        </div>
      </div>

      <form
        onSubmit={handleAdd}
        className="rounded-2xl border border-[#dde6eb] bg-white p-5 sm:p-6 space-y-4"
      >
        <div>
          <h2 className="text-base font-semibold text-[#003b4f]">
            Authorise Additional Admin or Editor
          </h2>
          <p className="text-xs text-[#57626c] mt-0.5">
            Ask a teammate to sign in once at <span className="font-mono text-[#003b4f]">/69admin/</span> — their Access Restricted screen displays their Firebase UID so you can grant access here. Editors manage Services, Care Plans, FAQs, and Portfolio; Admins manage all settings, Leads CRM, and Team.
          </p>
        </div>
        {error && (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800"
          >
            {error}
          </div>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="space-y-1 block">
            <span className="text-xs font-semibold text-[#2e2e2e]">
              Firebase Auth UID
            </span>
            <input
              type="text"
              required
              placeholder="e.g. aBcDeFg123456..."
              value={uid}
              onChange={(e) => setUid(e.target.value)}
              className={INPUT_CLASS}
            />
          </label>
          <label className="space-y-1 block">
            <span className="text-xs font-semibold text-[#2e2e2e]">Google Email</span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={INPUT_CLASS}
            />
          </label>
          <label className="space-y-1 block">
            <span className="text-xs font-semibold text-[#2e2e2e]">Display Name</span>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className={INPUT_CLASS}
            />
          </label>
          <label className="space-y-1 block">
            <span className="text-xs font-semibold text-[#2e2e2e]">Role</span>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as AdminRole)}
              className={INPUT_CLASS}
            >
              <option value="editor">Editor (CMS content only)</option>
              <option value="admin">Admin (Full access + Leads + Team)</option>
            </select>
          </label>
        </div>
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 h-10 rounded-xl bg-[#00749c] hover:bg-[#003b4f] text-white px-4 text-sm font-semibold cursor-pointer disabled:opacity-60"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Plus className="h-4 w-4" aria-hidden="true" />
            )}
            <span>Save Team Member</span>
          </button>
        </div>
      </form>

      <div className="rounded-2xl border border-[#dde6eb] bg-white overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#e9eff2] bg-[#f7f9fa]">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#57626c]">
            Authorised Accounts ({items.length})
          </h3>
        </div>
        {items.length === 0 ? (
          <p className="p-5 text-sm text-[#57626c]">
            No additional team accounts have been added.
          </p>
        ) : (
          <ul className="divide-y divide-[#e9eff2]">
            {items.map((member) => (
              <li
                key={member.id}
                className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-sm"
              >
                <div>
                  <p className="font-semibold text-[#003b4f]">
                    {member.displayName || member.email}
                  </p>
                  <p className="text-xs text-[#57626c] font-mono">
                    {member.email} · UID: {member.id}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-md bg-[#e6f5fa] px-2.5 py-0.5 text-xs font-semibold text-[#005f80] capitalize">
                    {member.role}
                  </span>
                  {member.id !== currentUid &&
                    (confirmDeleteUid === member.id ? (
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmDeleteUid(null);
                            void handleRevoke(member.id, member.email);
                          }}
                          className="h-8 rounded-lg bg-red-600 text-white px-2.5 text-xs font-semibold cursor-pointer"
                        >
                          Revoke
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteUid(null)}
                          className="h-8 rounded-lg border border-[#dde6eb] px-2 text-xs text-[#2e2e2e] cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteUid(member.id)}
                        title="Revoke access"
                        className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-[#dde6eb] text-red-600 hover:bg-red-50 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    ))}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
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
 * ACCOUNT, SECURITY & SYSTEM DIAGNOSTICS TAB
 * ========================================================================== */

interface AccountSystemTabProps {
  user: User;
  role: AdminRole;
  isPrimaryOwner: boolean;
  resetRequesting: boolean;
  onRequestPasswordReset: (email: string) => void;
  snapshot: AdminWorkspaceSnapshot;
}

export function AdminAccountSystemTab({
  user,
  role,
  isPrimaryOwner,
  resetRequesting,
  onRequestPasswordReset,
  snapshot,
}: AccountSystemTabProps) {
  const projectMeta = getFirebaseProjectMeta();
  const [copiedUid, setCopiedUid] = useState(false);
  const [probeState, setProbeState] = useState<
    'idle' | 'probing' | 'ok' | 'error'
  >('idle');
  const [probeLatencyMs, setProbeLatencyMs] = useState<number | null>(null);
  const [exportedAt, setExportedAt] = useState<string | null>(null);

  const handleCopyUid = async () => {
    try {
      await navigator.clipboard.writeText(user.uid);
      setCopiedUid(true);
      window.setTimeout(() => setCopiedUid(false), 2000);
    } catch {
      // Ignore clipboard failure in locked browsers
    }
  };

  const handleProbeConnection = async () => {
    setProbeState('probing');
    const started = performance.now();
    try {
      const ok = await testFirestoreConnection();
      setProbeLatencyMs(Math.round(performance.now() - started));
      setProbeState(ok ? 'ok' : 'error');
    } catch {
      setProbeState('error');
    }
  };

  useEffect(() => {
    let active = true;
    const runInitialProbe = async () => {
      setProbeState('probing');
      const started = performance.now();
      try {
        const ok = await testFirestoreConnection();
        if (!active) return;
        setProbeLatencyMs(Math.round(performance.now() - started));
        setProbeState(ok ? 'ok' : 'error');
      } catch {
        if (active) setProbeState('error');
      }
    };
    void runInitialProbe();
    return () => {
      active = false;
    };
  }, []);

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

  const hasPasswordProvider = user.providerData.some(
    (p) => p.providerId === 'password'
  );

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Signed-in Session */}
      <div className="rounded-2xl border border-[#dde6eb] bg-white p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[#00749c]" aria-hidden="true" />
            <h2 className="text-base font-semibold text-[#003b4f]">
              Authenticated Session &amp; RBAC Profile
            </h2>
          </div>
          <span className="rounded-md bg-[#003b4f] px-2.5 py-1 text-xs font-semibold text-white capitalize">
            {isPrimaryOwner ? 'Primary Owner · Admin' : `Team · ${role}`}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="rounded-xl border border-[#e9eff2] bg-[#f7f9fa] p-3.5">
            <p className="text-[#57626c]">Signed-in Email</p>
            <p className="font-semibold text-[#003b4f] mt-0.5 break-all">
              {user.email || 'Unknown'}
            </p>
            <p className="text-[11px] mt-1 font-medium text-[#0d653b]">
              {user.emailVerified ? 'Verified Account' : 'Verification Pending'}
            </p>
          </div>

          <div className="rounded-xl border border-[#e9eff2] bg-[#f7f9fa] p-3.5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[#57626c]">Firebase Auth UID</p>
              <button
                type="button"
                onClick={() => void handleCopyUid()}
                className="inline-flex items-center gap-1 font-semibold text-[#00749c] hover:text-[#003b4f] cursor-pointer"
              >
                {copiedUid ? (
                  <>
                    <Check className="h-3 w-3" aria-hidden="true" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" aria-hidden="true" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>
            <p className="font-mono font-semibold text-[#003b4f] mt-0.5 break-all">
              {user.uid}
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-[#e9eff2] bg-[#f7f9fa] p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="space-y-0.5">
            <p className="text-sm font-semibold text-[#003b4f]">
              Password Management
            </p>
            <p className="text-xs text-[#57626c]">
              {hasPasswordProvider
                ? 'Request a Firebase password reset email to update your administrator password via /69admin/.'
                : 'Signed in via Google Sign-In. You can still trigger a reset email if Email/Password is enabled in Firebase Console.'}
            </p>
          </div>
          {user.email && (
            <button
              type="button"
              disabled={resetRequesting}
              onClick={() => onRequestPasswordReset(user.email!)}
              className="shrink-0 inline-flex items-center justify-center gap-1.5 h-9 rounded-xl border border-[#ccd9e0] bg-white hover:border-[#00749c] px-3.5 text-xs font-semibold text-[#003b4f] cursor-pointer disabled:opacity-60"
            >
              {resetRequesting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <KeyRound className="h-3.5 w-3.5 text-[#00749c]" aria-hidden="true" />
              )}
              <span>Send Reset Email</span>
            </button>
          )}
        </div>
      </div>

      {/* Firebase Project & Live Connection Check */}
      <div className="rounded-2xl border border-[#dde6eb] bg-white p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Database className="h-4 w-4 text-[#00749c]" aria-hidden="true" />
            <h2 className="text-base font-semibold text-[#003b4f]">
              Firebase Connection &amp; Environment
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
            <span>Test Firestore Connection</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="rounded-xl border border-[#e9eff2] bg-[#f7f9fa] p-3">
            <p className="text-[#57626c]">Firebase Project</p>
            <p className="font-mono font-semibold text-[#003b4f] mt-0.5 truncate">
              {projectMeta.projectId}
            </p>
          </div>
          <div className="rounded-xl border border-[#e9eff2] bg-[#f7f9fa] p-3">
            <p className="text-[#57626c]">Auth Domain</p>
            <p className="font-mono font-semibold text-[#003b4f] mt-0.5 truncate">
              {projectMeta.authDomain}
            </p>
          </div>
          <div className="rounded-xl border border-[#e9eff2] bg-[#f7f9fa] p-3">
            <p className="text-[#57626c]">Database Probe</p>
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
              {probeState === 'ok' &&
                `Connected (${probeLatencyMs ?? 0}ms)`}
              {probeState === 'error' && 'Unavailable / Blocked'}
            </p>
          </div>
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
            <p className="text-[#57626c]">Extended Rules Sync</p>
            <p
              className={`font-mono font-semibold mt-0.5 ${
                snapshot.partialRuleSyncWarning ? 'text-[#8a5300]' : 'text-[#0d653b]'
              }`}
            >
              {snapshot.partialRuleSyncWarning ? 'Local Rules Pending Deploy' : 'All Collections Active'}
            </p>
          </div>
        </div>

        <p className="text-xs text-[#57626c] leading-relaxed">
          Note: Firebase Console provider toggles (Email/Password sign-in) and Authorized domains remain managed in the Firebase Console and are not modified by client code. Public self-signup stays disabled.
        </p>
      </div>

      {/* Safe Workspace JSON Backup */}
      <div className="rounded-2xl border border-[#dde6eb] bg-white p-5 sm:p-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <h2 className="text-base font-semibold text-[#003b4f]">
              Safe Workspace Configuration Backup (JSON)
            </h2>
            <p className="text-xs text-[#57626c] leading-relaxed">
              Export Brand settings, Services, Care Plans, FAQs, Portfolio, SEO overrides, CMS Guides, and CareBot settings. Client leads PII, team accounts, and credentials are strictly excluded.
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
