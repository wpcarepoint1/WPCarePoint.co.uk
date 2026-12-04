import { useEffect, useState, type FormEvent } from 'react';
import {
  Bot,
  ExternalLink,
  Loader2,
  Plus,
  Save,
  Shield,
  Trash2,
} from 'lucide-react';
import {
  CAREBOT_COPY,
  CAREBOT_QUICK_QUESTIONS,
} from '../carebot/carebot.config';
import { PRIMARY_ADMIN_EMAIL } from '../../lib/firebase';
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

  useEffect(() => {
    if (!initial) return;
    setEnabled(Boolean(initial.enabled));
    setLauncherLabel(initial.launcherLabel);
    setLauncherSubLabel(initial.launcherSubLabel);
    setWelcomeMessage(initial.welcomeMessage);
    setPromptsText((initial.quickPrompts || []).join('\n'));
    setCustomNotes(initial.customNotes || '');
  }, [initial]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave({
        enabled,
        launcherLabel,
        launcherSubLabel,
        welcomeMessage,
        quickPrompts: promptsText
          .split('\n')
          .map((l) => l.trim())
          .filter(Boolean),
        customNotes,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-4xl">
      <div className="rounded-2xl border border-[#dde6eb] bg-white p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Bot className="h-4 w-4 text-[#00749c]" aria-hidden="true" />
            <h3 className="text-base font-semibold text-[#003b4f]">
              CareBot AI (UK · English)
            </h3>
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
          <span className="text-xs font-semibold text-[#2e2e2e]">
            Welcome Message
          </span>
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
          <span className="text-xs font-semibold text-[#2e2e2e]">
            Quick Question Prompts (one per line, max 8)
          </span>
          <textarea
            rows={5}
            disabled={!canEdit}
            value={promptsText}
            onChange={(e) => setPromptsText(e.target.value)}
            className={INPUT_CLASS}
          />
        </label>

        <label className="space-y-1 block">
          <span className="text-xs font-semibold text-[#2e2e2e]">
            Internal UK Knowledge Notes
          </span>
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

      <div className="rounded-2xl border border-[#dde6eb] bg-[#f7f9fa] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-[#003b4f]">
            Server Knowledge Base Sync (#carebot-admin)
          </p>
          <p className="text-xs text-[#57626c]">
            When running on the Node.js backend, open the dedicated CareBot knowledge crawler panel to trigger re-indexing.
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
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="rounded-2xl border border-[#dde6eb] bg-white p-5 sm:p-6 space-y-3">
        <div className="flex items-center gap-2">
          <Shield className="h-4 w-4 text-[#00749c]" aria-hidden="true" />
          <h3 className="text-base font-semibold text-[#003b4f]">
            Primary Owner Account
          </h3>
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
          <h3 className="text-base font-semibold text-[#003b4f]">
            Authorise Additional Admin or Editor
          </h3>
          <p className="text-xs text-[#57626c] mt-0.5">
            Ask a teammate to sign in once at #admin — their screen displays their Firebase UID so you can grant access here. Editors can edit Services, Care Plans, FAQs, and Portfolio; Admins have full access including Leads CRM and Team.
          </p>
        </div>
        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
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
          <h4 className="text-xs font-semibold uppercase tracking-wider text-[#57626c]">
            Authorised Accounts ({items.length})
          </h4>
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
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmDeleteUid(null);
                          void onDelete(member.id, member.email);
                        }}
                        className="h-8 rounded-lg bg-red-600 text-white px-2.5 text-xs font-semibold cursor-pointer"
                      >
                        Confirm
                      </button>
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
  return (
    <div className="space-y-4">
      <p className="text-sm text-[#57626c]">
        Immutable chronological log of administrative changes. Entries cannot be modified or deleted.
      </p>
      {items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#ccd9e0] bg-white p-10 text-center text-sm text-[#57626c]">
          No audit events recorded yet.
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
              {items.map((log) => (
                <tr key={log.id}>
                  <td className="px-4 py-3 text-xs text-[#57626c] whitespace-nowrap font-mono">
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
