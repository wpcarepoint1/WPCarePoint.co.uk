import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  CalendarClock,
  Download,
  Edit3,
  Eye,
  Loader2,
  Mail,
  Plus,
  Save,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  BLUEPRINT_LIMITS,
  isValidEmail,
  LEAD_STATUSES,
  LEAD_STATUS_META,
  type ClientLeadDoc,
  type LeadStatus,
} from '../../lib/adminTypes';

interface AdminLeadsTabProps {
  items: ClientLeadDoc[];
  onSave: (
    existing: ClientLeadDoc | null,
    input: Omit<ClientLeadDoc, 'id' | 'createdAt' | 'updatedAt' | 'ownerUid'>
  ) => Promise<void>;
  onDelete: (id: string, clientName: string) => Promise<void>;
}

type SortKey = 'updated' | 'status' | 'name' | 'followup';

const STATUS_PRIORITY: Record<LeadStatus, number> = {
  new: 0,
  qualified: 1,
  proposal: 2,
  won: 3,
  archived: 4,
};

const INPUT_CLASS =
  'w-full rounded-xl border border-[#ccd9e0] bg-white px-3.5 py-2.5 text-sm text-[#003b4f] placeholder:text-[#7c8a96] focus:border-[#00749c] focus:outline-none focus:ring-2 focus:ring-[#00749c]/20';

function escapeCsvCell(raw: string | undefined | null): string {
  const value = String(raw ?? '');
  const formulaSafe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${formulaSafe.replace(/"/g, '""')}"`;
}

function getTodayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

export function isLeadFollowUpDue(lead: ClientLeadDoc, todayIso = getTodayIsoDate()): boolean {
  if (!lead.followUpDate) return false;
  if (lead.status === 'won' || lead.status === 'archived') return false;
  return lead.followUpDate <= todayIso;
}

export function AdminLeadsTab({ items, onSave, onDelete }: AdminLeadsTabProps) {
  const [filterStatus, setFilterStatus] = useState<LeadStatus | 'all' | 'due'>('all');
  const [sortBy, setSortBy] = useState<SortKey>('updated');
  const [search, setSearch] = useState('');
  const [inspecting, setInspecting] = useState<ClientLeadDoc | null>(null);
  const [editing, setEditing] = useState<ClientLeadDoc | 'new' | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [updatingStatusId, setUpdatingStatusId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const [clientName, setClientName] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [company, setCompany] = useState('');
  const [serviceInterest, setServiceInterest] = useState('Website Design & Development');
  const [budgetGbp, setBudgetGbp] = useState('');
  const [status, setStatus] = useState<LeadStatus>('new');
  const [followUpDate, setFollowUpDate] = useState('');
  const [nextAction, setNextAction] = useState('');
  const [source, setSource] = useState('');
  const [notes, setNotes] = useState('');

  const previousFocusRef = useRef<HTMLElement | null>(null);
  const modalOpen = Boolean(editing || inspecting);
  const todayIso = getTodayIsoDate();

  useEffect(() => {
    if (!modalOpen) return;
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (editing) setEditing(null);
        else if (inspecting) setInspecting(null);
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => {
      window.removeEventListener('keydown', handleEsc);
      previousFocusRef.current?.focus();
    };
  }, [modalOpen, editing, inspecting]);

  const dueCount = useMemo(
    () => items.filter((l) => isLeadFollowUpDue(l, todayIso)).length,
    [items, todayIso]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = items.filter((lead) => {
      if (filterStatus === 'due') {
        if (!isLeadFollowUpDue(lead, todayIso)) return false;
      } else if (filterStatus !== 'all' && lead.status !== filterStatus) {
        return false;
      }
      if (!q) return true;
      return (
        lead.clientName.toLowerCase().includes(q) ||
        lead.clientEmail.toLowerCase().includes(q) ||
        (lead.company || '').toLowerCase().includes(q) ||
        (lead.serviceInterest || '').toLowerCase().includes(q) ||
        (lead.nextAction || '').toLowerCase().includes(q) ||
        (lead.source || '').toLowerCase().includes(q) ||
        (lead.notes || '').toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'name') {
        return a.clientName.localeCompare(b.clientName);
      }
      if (sortBy === 'followup') {
        const aDate = a.followUpDate || '9999-12-31';
        const bDate = b.followUpDate || '9999-12-31';
        const diff = aDate.localeCompare(bDate);
        if (diff !== 0) return diff;
      }
      if (sortBy === 'status') {
        const diff = (STATUS_PRIORITY[a.status] ?? 9) - (STATUS_PRIORITY[b.status] ?? 9);
        if (diff !== 0) return diff;
      }
      return b.updatedAt.localeCompare(a.updatedAt);
    });
  }, [items, filterStatus, search, sortBy, todayIso]);

  const openEditor = (lead: ClientLeadDoc | 'new') => {
    setInspecting(null);
    setFormError(null);
    setEditing(lead);
    if (lead === 'new') {
      setClientName('');
      setClientEmail('');
      setCompany('');
      setServiceInterest('Website Design & Development');
      setBudgetGbp('');
      setStatus('new');
      setFollowUpDate('');
      setNextAction('');
      setSource('Direct Email (wpcarepoint@gmail.com)');
      setNotes('');
    } else {
      setClientName(lead.clientName);
      setClientEmail(lead.clientEmail);
      setCompany(lead.company || '');
      setServiceInterest(lead.serviceInterest || '');
      setBudgetGbp(lead.budgetGbp || '');
      setStatus(lead.status);
      setFollowUpDate(lead.followUpDate || '');
      setNextAction(lead.nextAction || '');
      setSource(lead.source || '');
      setNotes(lead.notes || '');
    }
  };

  const handleQuickStatusChange = async (lead: ClientLeadDoc, nextStatus: LeadStatus) => {
    if (lead.status === nextStatus) return;
    setActionError(null);
    setUpdatingStatusId(lead.id);
    try {
      await onSave(lead, {
        clientName: lead.clientName,
        clientEmail: lead.clientEmail,
        company: lead.company,
        serviceInterest: lead.serviceInterest,
        budgetGbp: lead.budgetGbp,
        status: nextStatus,
        followUpDate: lead.followUpDate || '',
        nextAction: lead.nextAction || '',
        source: lead.source || '',
        notes: lead.notes,
      });
    } catch {
      setActionError(`Could not update status for "${lead.clientName}". Verify permissions and try again.`);
    } finally {
      setUpdatingStatusId(null);
    }
  };

  const handleDeleteLead = async (id: string, name: string) => {
    setActionError(null);
    try {
      await onDelete(id, name);
    } catch {
      setActionError(`Could not delete lead "${name}". Verify admin permissions and try again.`);
    }
  };

  const handleExportCsv = () => {
    if (filtered.length === 0) return;
    const headers = [
      'Client Name',
      'Client Email',
      'Company',
      'Service Interest',
      'Budget (GBP)',
      'Status',
      'Follow-up Date',
      'Next Action',
      'Lead Source',
      'Updated At',
      'Scoping Notes',
    ];
    const rows = filtered.map((lead) =>
      [
        lead.clientName,
        lead.clientEmail,
        lead.company,
        lead.serviceInterest,
        lead.budgetGbp,
        LEAD_STATUS_META[lead.status]?.label || lead.status,
        lead.followUpDate || '',
        lead.nextAction || '',
        lead.source || '',
        lead.updatedAt,
        lead.notes,
      ]
        .map(escapeCsvCell)
        .join(',')
    );
    const csv = `\uFEFF${headers.map(escapeCsvCell).join(',')}\r\n${rows.join('\r\n')}`;
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `wpcarepoint-leads-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!clientName.trim()) {
      setFormError('Client name is required.');
      return;
    }
    if (!isValidEmail(clientEmail)) {
      setFormError('Please enter a valid client email address.');
      return;
    }
    setSaving(true);
    try {
      await onSave(editing === 'new' || !editing ? null : editing, {
        clientName,
        clientEmail,
        company,
        serviceInterest,
        budgetGbp,
        status,
        followUpDate,
        nextAction,
        source,
        notes,
      });
      setEditing(null);
    } catch {
      setFormError('Unable to save client lead. Verify your admin session and try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      {actionError && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800 flex items-center justify-between gap-3"
        >
          <span>{actionError}</span>
          <button
            type="button"
            onClick={() => setActionError(null)}
            className="font-semibold underline underline-offset-2 shrink-0 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search
              className="h-4 w-4 text-[#57626c] absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Search client leads"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, company, notes..."
              className="w-full rounded-xl border border-[#ccd9e0] bg-white pl-9 pr-3.5 py-2 text-sm text-[#003b4f] focus:border-[#00749c] focus:outline-none focus:ring-2 focus:ring-[#00749c]/20"
            />
          </div>

          <label className="inline-flex items-center gap-2 text-xs text-[#57626c]">
            <span className="font-semibold">Sort:</span>
            <select
              aria-label="Sort leads"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              className="rounded-xl border border-[#ccd9e0] bg-white px-3 py-2 text-xs font-semibold text-[#003b4f] focus:border-[#00749c] focus:outline-none"
            >
              <option value="updated">Newest Updated</option>
              <option value="followup">Follow-up Due</option>
              <option value="status">Pipeline Priority</option>
              <option value="name">Client Name (A–Z)</option>
            </select>
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={filtered.length === 0}
            onClick={handleExportCsv}
            className="inline-flex items-center justify-center gap-1.5 min-h-[40px] rounded-xl border border-[#ccd9e0] bg-white hover:border-[#00749c] text-[#003b4f] px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5 text-[#00749c]" aria-hidden="true" />
            <span>Export CSV ({filtered.length})</span>
          </button>
          <button
            type="button"
            onClick={() => openEditor('new')}
            className="inline-flex items-center justify-center gap-2 min-h-[40px] rounded-xl bg-[#00749c] hover:bg-[#003b4f] text-white px-4 py-2 text-sm font-semibold transition-colors cursor-pointer"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add Lead</span>
          </button>
        </div>
      </div>

      {/* Status filter bar */}
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter leads by status">
        <button
          type="button"
          onClick={() => setFilterStatus('all')}
          className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
            filterStatus === 'all'
              ? 'border-[#003b4f] bg-[#003b4f] text-white'
              : 'border-[#dde6eb] bg-white text-[#2e2e2e] hover:border-[#00749c]'
          }`}
        >
          All ({items.length})
        </button>
        <button
          type="button"
          onClick={() => setFilterStatus('due')}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
            filterStatus === 'due'
              ? 'border-[#8a5300] bg-[#8a5300] text-white'
              : dueCount > 0
                ? 'border-[#f6dc9c] bg-[#fef6e4] text-[#8a5300] hover:border-[#8a5300]'
                : 'border-[#dde6eb] bg-white text-[#2e2e2e] hover:border-[#00749c]'
          }`}
        >
          <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Follow-up Due ({dueCount})</span>
        </button>
        {LEAD_STATUSES.map((st) => {
          const count = items.filter((l) => l.status === st).length;
          return (
            <button
              key={st}
              type="button"
              onClick={() => setFilterStatus(st)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                filterStatus === st
                  ? 'border-[#00749c] bg-[#00749c] text-white'
                  : 'border-[#dde6eb] bg-white text-[#2e2e2e] hover:border-[#00749c]'
              }`}
            >
              {LEAD_STATUS_META[st].label} ({count})
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#ccd9e0] bg-white p-10 text-center text-sm text-[#57626c]">
          No client leads match this filter. Click &ldquo;Add Lead&rdquo; to log an email enquiry privately in Firestore.
        </div>
      ) : (
        <>
          {/* Mobile & Small Tablet Cards */}
          <div className="md:hidden space-y-3">
            {filtered.map((lead) => {
              const meta = LEAD_STATUS_META[lead.status] || LEAD_STATUS_META.new;
              const isDue = isLeadFollowUpDue(lead, todayIso);
              return (
                <div
                  key={lead.id}
                  className="rounded-2xl border border-[#dde6eb] bg-white p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-semibold text-[#003b4f] truncate">
                        {lead.clientName}
                      </p>
                      <p className="text-xs text-[#57626c] truncate">
                        {lead.clientEmail}
                        {lead.company ? ` · ${lead.company}` : ''}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-md border px-2 py-0.5 text-[11px] font-semibold ${meta.badgeClass}`}
                    >
                      {meta.label}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#57626c]">
                    <span>{lead.serviceInterest || 'General scope'}</span>
                    <span className="font-mono font-semibold text-[#003b4f] tabular-nums">
                      {lead.budgetGbp || '—'}
                    </span>
                  </div>
                  {(lead.followUpDate || lead.nextAction) && (
                    <div
                      className={`rounded-lg border px-2.5 py-1.5 text-xs flex flex-wrap items-center justify-between gap-2 ${
                        isDue
                          ? 'border-[#f6dc9c] bg-[#fef6e4] text-[#8a5300]'
                          : 'border-[#e9eff2] bg-[#f7f9fa] text-[#57626c]'
                      }`}
                    >
                      <span className="truncate font-medium">
                        {lead.nextAction || 'Scheduled follow-up'}
                      </span>
                      {lead.followUpDate && (
                        <span className="font-mono font-semibold tabular-nums shrink-0">
                          {isDue ? 'Due ' : ''}
                          {new Date(lead.followUpDate).toLocaleDateString('en-GB')}
                        </span>
                      )}
                    </div>
                  )}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#e9eff2]">
                    <select
                      aria-label={`Change status for ${lead.clientName}`}
                      disabled={updatingStatusId === lead.id}
                      value={lead.status}
                      onChange={(e) =>
                        void handleQuickStatusChange(lead, e.target.value as LeadStatus)
                      }
                      className="h-8 rounded-lg border border-[#ccd9e0] bg-white px-2 text-xs font-semibold text-[#003b4f]"
                    >
                      {LEAD_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {LEAD_STATUS_META[st].label}
                        </option>
                      ))}
                    </select>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setInspecting(lead)}
                        className="h-8 inline-flex items-center gap-1 rounded-lg border border-[#dde6eb] px-2.5 text-xs font-semibold text-[#003b4f] cursor-pointer"
                      >
                        <Eye className="h-3 w-3" aria-hidden="true" />
                        <span>View</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditor(lead)}
                        className="h-8 inline-flex items-center gap-1 rounded-lg border border-[#dde6eb] px-2.5 text-xs font-semibold text-[#003b4f] cursor-pointer"
                      >
                        <Edit3 className="h-3 w-3" aria-hidden="true" />
                        <span>Edit</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto rounded-2xl border border-[#dde6eb] bg-white">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#e9eff2] bg-[#f7f9fa] text-xs font-semibold text-[#57626c]">
                  <th className="px-4 py-3">Client</th>
                  <th className="px-4 py-3">Service</th>
                  <th className="px-4 py-3">Budget (GBP)</th>
                  <th className="px-4 py-3">Follow-up</th>
                  <th className="px-4 py-3">Pipeline Status</th>
                  <th className="px-4 py-3">Updated</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e9eff2]">
                {filtered.map((lead) => {
                  const isDue = isLeadFollowUpDue(lead, todayIso);
                  return (
                    <tr key={lead.id} className="hover:bg-[#f9fbfc]">
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => setInspecting(lead)}
                          className="text-left group cursor-pointer"
                        >
                          <p className="font-semibold text-[#003b4f] group-hover:text-[#00749c] transition-colors">
                            {lead.clientName}
                          </p>
                          <p className="text-xs text-[#57626c]">
                            {lead.clientEmail}
                            {lead.company ? ` · ${lead.company}` : ''}
                          </p>
                        </button>
                      </td>
                      <td className="px-4 py-3 text-xs text-[#2e2e2e]">
                        <p>{lead.serviceInterest || '—'}</p>
                        {lead.source && (
                          <p className="text-[11px] text-[#57626c]">{lead.source}</p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs font-mono text-[#003b4f] tabular-nums">
                        {lead.budgetGbp || '—'}
                      </td>
                      <td className="px-4 py-3 text-xs">
                        {lead.followUpDate ? (
                          <div className="space-y-0.5">
                            <span
                              className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums ${
                                isDue
                                  ? 'bg-[#fef6e4] text-[#8a5300] border border-[#f6dc9c]'
                                  : 'bg-[#f2f7f9] text-[#003b4f]'
                              }`}
                            >
                              {isDue ? 'Due ' : ''}
                              {new Date(lead.followUpDate).toLocaleDateString('en-GB')}
                            </span>
                            {lead.nextAction && (
                              <p className="text-[11px] text-[#57626c] max-w-[160px] truncate">
                                {lead.nextAction}
                              </p>
                            )}
                          </div>
                        ) : (
                          <span className="text-[#57626c]">{lead.nextAction || '—'}</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <select
                          aria-label={`Change status for ${lead.clientName}`}
                          disabled={updatingStatusId === lead.id}
                          value={lead.status}
                          onChange={(e) =>
                            void handleQuickStatusChange(lead, e.target.value as LeadStatus)
                          }
                          className="rounded-lg border border-[#ccd9e0] bg-white px-2.5 py-1 text-xs font-semibold text-[#003b4f] focus:border-[#00749c] focus:outline-none cursor-pointer disabled:opacity-60"
                        >
                          {LEAD_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {LEAD_STATUS_META[st].label}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-3 text-xs font-mono text-[#57626c] whitespace-nowrap tabular-nums">
                        {new Date(lead.updatedAt).toLocaleDateString('en-GB')}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setInspecting(lead)}
                            title="Inspect lead details"
                            className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-[#dde6eb] text-[#003b4f] hover:border-[#00749c] cursor-pointer"
                          >
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <a
                            href={`mailto:${lead.clientEmail}?subject=${encodeURIComponent(
                              `Re: WPCarePoint Enquiry — ${lead.serviceInterest || 'Project Scope'}`
                            )}`}
                            title="Email client"
                            className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-[#dde6eb] text-[#00749c] hover:border-[#00749c]"
                          >
                            <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                          </a>
                          <button
                            type="button"
                            onClick={() => openEditor(lead)}
                            className="h-8 inline-flex items-center gap-1 rounded-lg border border-[#dde6eb] px-2.5 text-xs font-semibold text-[#003b4f] hover:border-[#00749c] cursor-pointer"
                          >
                            <Edit3 className="h-3 w-3" aria-hidden="true" />
                            <span>Edit</span>
                          </button>
                          {confirmDeleteId === lead.id ? (
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  setConfirmDeleteId(null);
                                  void handleDeleteLead(lead.id, lead.clientName);
                                }}
                                className="h-8 rounded-lg bg-red-600 text-white px-2.5 text-xs font-semibold cursor-pointer"
                              >
                                Confirm
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="h-8 rounded-lg border border-[#dde6eb] px-2 text-xs text-[#2e2e2e] cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(lead.id)}
                              title="Delete lead"
                              className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-[#dde6eb] text-red-600 hover:bg-red-50 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* Inspect Lead Detail Modal */}
      {inspecting && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Lead details for ${inspecting.clientName}`}
          onClick={(e) => {
            if (e.target === e.currentTarget) setInspecting(null);
          }}
          className="fixed inset-0 z-[90] flex items-center justify-center bg-[#002330]/50 p-4 backdrop-blur-[2px]"
        >
          <div className="w-full max-w-lg rounded-2xl border border-[#dde6eb] bg-white shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-[#e9eff2] bg-[#f7f9fa] px-5 py-4">
              <div>
                <p className="text-[11px] font-mono uppercase tracking-wider text-[#57626c]">
                  Enquiry Record
                </p>
                <h3 className="text-base font-semibold text-[#003b4f]">
                  {inspecting.clientName}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setInspecting(null)}
                aria-label="Close inspection view"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#57626c] hover:bg-[#e9eff2] cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="p-5 space-y-4 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl border border-[#e9eff2] bg-[#f7f9fa] p-3">
                  <p className="text-[#57626c]">Email</p>
                  <p className="font-semibold text-[#003b4f] break-all mt-0.5">
                    {inspecting.clientEmail}
                  </p>
                </div>
                <div className="rounded-xl border border-[#e9eff2] bg-[#f7f9fa] p-3">
                  <p className="text-[#57626c]">Company / Domain</p>
                  <p className="font-semibold text-[#003b4f] mt-0.5">
                    {inspecting.company || 'Not specified'}
                  </p>
                </div>
                <div className="rounded-xl border border-[#e9eff2] bg-[#f7f9fa] p-3">
                  <p className="text-[#57626c]">Service Interest</p>
                  <p className="font-semibold text-[#003b4f] mt-0.5">
                    {inspecting.serviceInterest || 'General Scope'}
                  </p>
                </div>
                <div className="rounded-xl border border-[#e9eff2] bg-[#f7f9fa] p-3">
                  <p className="text-[#57626c]">Estimated Budget</p>
                  <p className="font-mono font-semibold text-[#003b4f] mt-0.5 tabular-nums">
                    {inspecting.budgetGbp || 'Unquoted'}
                  </p>
                </div>
                <div className="rounded-xl border border-[#e9eff2] bg-[#f7f9fa] p-3">
                  <p className="text-[#57626c]">Follow-up Date</p>
                  <p className="font-mono font-semibold text-[#003b4f] mt-0.5 tabular-nums">
                    {inspecting.followUpDate
                      ? new Date(inspecting.followUpDate).toLocaleDateString('en-GB')
                      : 'None scheduled'}
                  </p>
                </div>
                <div className="rounded-xl border border-[#e9eff2] bg-[#f7f9fa] p-3">
                  <p className="text-[#57626c]">Source &amp; Next Action</p>
                  <p className="font-semibold text-[#003b4f] mt-0.5">
                    {inspecting.nextAction || inspecting.source || 'Not recorded'}
                  </p>
                  {inspecting.nextAction && inspecting.source && (
                    <p className="text-[11px] text-[#57626c] mt-0.5">
                      Source: {inspecting.source}
                    </p>
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-[#57626c]">Scoping Notes</p>
                <div className="rounded-xl border border-[#e9eff2] bg-[#f7f9fa] p-3.5 text-sm text-[#2e2e2e] whitespace-pre-wrap leading-relaxed min-h-[80px]">
                  {inspecting.notes || 'No scoping notes recorded yet.'}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#e9eff2] text-xs text-[#57626c]">
                <span className="font-mono tabular-nums">
                  Updated {new Date(inspecting.updatedAt).toLocaleString('en-GB')}
                </span>
                <div className="flex items-center gap-2">
                  <a
                    href={`mailto:${inspecting.clientEmail}?subject=${encodeURIComponent(
                      `Re: WPCarePoint Enquiry — ${inspecting.serviceInterest || 'Project Scope'}`
                    )}`}
                    className="inline-flex items-center gap-1.5 h-9 rounded-xl border border-[#ccd9e0] px-3 font-semibold text-[#003b4f] hover:border-[#00749c]"
                  >
                    <Mail className="h-3.5 w-3.5 text-[#00749c]" aria-hidden="true" />
                    <span>Email Client</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => openEditor(inspecting)}
                    className="inline-flex items-center gap-1.5 h-9 rounded-xl bg-[#00749c] hover:bg-[#003b4f] text-white px-3.5 font-semibold cursor-pointer"
                  >
                    <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Edit Lead</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create / Edit Lead Modal */}
      {editing && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={editing === 'new' ? 'Add Client Lead' : 'Edit Client Lead'}
          onClick={(e) => {
            if (e.target === e.currentTarget) setEditing(null);
          }}
          className="fixed inset-0 z-[90] flex items-center justify-center bg-[#002330]/50 p-4 backdrop-blur-[2px]"
        >
          <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl border border-[#dde6eb] bg-white shadow-2xl">
            <div className="sticky top-0 flex items-center justify-between border-b border-[#e9eff2] bg-white px-5 py-4">
              <h3 className="text-base font-semibold text-[#003b4f]">
                {editing === 'new' ? 'Add Client Lead' : `Edit ${editing.clientName}`}
              </h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                aria-label="Close modal"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#57626c] hover:bg-[#f2f7f9] cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              {formError && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800"
                >
                  {formError}
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="space-y-1 block">
                  <span className="text-xs font-semibold text-[#2e2e2e]">
                    Client Name
                  </span>
                  <input
                    type="text"
                    required
                    maxLength={BLUEPRINT_LIMITS.lead.clientName}
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </label>
                <label className="space-y-1 block">
                  <span className="text-xs font-semibold text-[#2e2e2e]">
                    Client Email
                  </span>
                  <input
                    type="email"
                    required
                    maxLength={BLUEPRINT_LIMITS.lead.clientEmail}
                    value={clientEmail}
                    onChange={(e) => setClientEmail(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </label>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="space-y-1 block">
                  <span className="text-xs font-semibold text-[#2e2e2e]">
                    Company / Domain
                  </span>
                  <input
                    type="text"
                    maxLength={BLUEPRINT_LIMITS.lead.company}
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </label>
                <label className="space-y-1 block">
                  <span className="text-xs font-semibold text-[#2e2e2e]">
                    Estimated Budget (GBP)
                  </span>
                  <input
                    type="text"
                    placeholder="e.g. £2,500"
                    maxLength={BLUEPRINT_LIMITS.lead.budgetGbp}
                    value={budgetGbp}
                    onChange={(e) => setBudgetGbp(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </label>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="space-y-1 block">
                  <span className="text-xs font-semibold text-[#2e2e2e]">
                    Service Interest
                  </span>
                  <input
                    type="text"
                    maxLength={BLUEPRINT_LIMITS.lead.serviceInterest}
                    value={serviceInterest}
                    onChange={(e) => setServiceInterest(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </label>
                <label className="space-y-1 block">
                  <span className="text-xs font-semibold text-[#2e2e2e]">Status</span>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as LeadStatus)}
                    className={INPUT_CLASS}
                  >
                    {LEAD_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {LEAD_STATUS_META[st].label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="space-y-1 block">
                  <span className="text-xs font-semibold text-[#2e2e2e]">
                    Follow-up Date
                  </span>
                  <input
                    type="date"
                    maxLength={BLUEPRINT_LIMITS.lead.followUpDate}
                    value={followUpDate}
                    onChange={(e) => setFollowUpDate(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </label>
                <label className="space-y-1 block">
                  <span className="text-xs font-semibold text-[#2e2e2e]">
                    Lead Source
                  </span>
                  <input
                    type="text"
                    placeholder="e.g. Direct Email, Organic Search, Fiverr"
                    maxLength={BLUEPRINT_LIMITS.lead.source}
                    value={source}
                    onChange={(e) => setSource(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </label>
              </div>
              <label className="space-y-1 block">
                <span className="text-xs font-semibold text-[#2e2e2e]">
                  Next Action
                </span>
                <input
                  type="text"
                  placeholder="e.g. Send staging audit & GBP quote"
                  maxLength={BLUEPRINT_LIMITS.lead.nextAction}
                  value={nextAction}
                  onChange={(e) => setNextAction(e.target.value)}
                  className={INPUT_CLASS}
                />
              </label>
              <label className="space-y-1 block">
                <span className="text-xs font-semibold text-[#2e2e2e]">
                  Scoping Notes
                </span>
                <textarea
                  rows={4}
                  maxLength={BLUEPRINT_LIMITS.lead.notes}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className={INPUT_CLASS}
                />
              </label>
              <div className="flex justify-end gap-2.5 pt-2 border-t border-[#e9eff2]">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="h-10 rounded-xl border border-[#ccd9e0] px-4 text-sm font-semibold text-[#2e2e2e] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 h-10 rounded-xl bg-[#00749c] hover:bg-[#003b4f] text-white px-5 text-sm font-semibold cursor-pointer disabled:opacity-60"
                >
                  {saving ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Save className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>{saving ? 'Saving...' : 'Save Lead'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
