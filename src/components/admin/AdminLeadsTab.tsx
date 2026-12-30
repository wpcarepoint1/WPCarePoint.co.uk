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
  LEAD_PRIORITIES,
  LEAD_PRIORITY_META,
  LEAD_SOURCE_CATEGORIES,
  LEAD_SOURCE_LABELS,
  LEAD_STATUSES,
  LEAD_STATUS_META,
  type ClientLeadDoc,
  type EnquiryNotificationConfigStatus,
  type FollowUpStatus,
  type LeadAttribution,
  type LeadPriority,
  type LeadSourceCategory,
  type LeadStatus,
} from '../../lib/adminTypes';

interface AdminLeadsTabProps {
  items: ClientLeadDoc[];
  notificationStatus?: EnquiryNotificationConfigStatus | null;
  onExportServer?: (format: 'csv' | 'json') => Promise<void>;
  onSave: (
    existing: ClientLeadDoc | null,
    input: Omit<ClientLeadDoc, 'id' | 'createdAt' | 'updatedAt' | 'ownerUid'>
  ) => Promise<void>;
  onDelete: (id: string, clientName: string) => Promise<void>;
  onAddFollowUp?: (
    leadId: string,
    input: {
      scheduledDate: string;
      channel: 'email' | 'call' | 'meeting' | 'note';
      summary: string;
    }
  ) => Promise<ClientLeadDoc | void>;
  onUpdateFollowUp?: (
    leadId: string,
    followUpId: string,
    patch: { status?: FollowUpStatus }
  ) => Promise<ClientLeadDoc | void>;
  onAddNote?: (leadId: string, note: string) => Promise<ClientLeadDoc | void>;
}

type SortKey = 'updated' | 'status' | 'name' | 'followup' | 'priority';

const PRIORITY_SORT: Record<LeadPriority, number> = {
  high: 0,
  medium: 1,
  low: 2,
};

const STATUS_PRIORITY: Record<LeadStatus, number> = {
  new: 0,
  in_review: 1,
  consultation_requested: 2,
  qualified: 3,
  awaiting_response: 4,
  proposal: 5,
  converted: 6,
  won: 7,
  closed: 8,
  archived: 9,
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
  if (
    lead.status === 'won' ||
    lead.status === 'converted' ||
    lead.status === 'closed' ||
    lead.status === 'archived'
  ) {
    return false;
  }
  return lead.followUpDate <= todayIso;
}

export function AdminLeadsTab({
  items,
  notificationStatus,
  onExportServer,
  onSave,
  onDelete,
  onAddFollowUp,
  onUpdateFollowUp,
  onAddNote,
}: AdminLeadsTabProps) {
  const [filterStatus, setFilterStatus] = useState<LeadStatus | 'all' | 'due'>('all');
  const [filterPriority, setFilterPriority] = useState<LeadPriority | 'all'>('all');
  const [filterSource, setFilterSource] = useState<LeadSourceCategory | 'all'>('all');
  const [sortBy, setSortBy] = useState<SortKey>('updated');
  const [search, setSearch] = useState('');
  const [inspectingId, setInspectingId] = useState<string | null>(null);
  const [editing, setEditing] = useState<ClientLeadDoc | 'new' | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [updatingStatusId, setUpdatingStatusId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const inspecting = useMemo(
    () => (inspectingId ? items.find((l) => l.id === inspectingId) || null : null),
    [inspectingId, items]
  );

  const [clientName, setClientName] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [company, setCompany] = useState('');
  const [serviceInterest, setServiceInterest] = useState('Website Design & Development');
  const [budgetGbp, setBudgetGbp] = useState('');
  const [status, setStatus] = useState<LeadStatus>('new');
  const [priority, setPriority] = useState<LeadPriority>('medium');
  const [followUpDate, setFollowUpDate] = useState('');
  const [nextAction, setNextAction] = useState('');
  const [source, setSource] = useState('');
  const [sourceCategory, setSourceCategory] = useState<LeadSourceCategory>('unknown');
  const [landingPage, setLandingPage] = useState('');
  const [referrer, setReferrer] = useState('');
  const [utmSource, setUtmSource] = useState('');
  const [utmMedium, setUtmMedium] = useState('');
  const [utmCampaign, setUtmCampaign] = useState('');
  const [notes, setNotes] = useState('');

  // Inspector follow-up & note inputs
  const [newFuDate, setNewFuDate] = useState('');
  const [newFuChannel, setNewFuChannel] = useState<'email' | 'call' | 'meeting' | 'note'>('email');
  const [newFuSummary, setNewFuSummary] = useState('');
  const [fuBusy, setFuBusy] = useState(false);
  const [quickNote, setQuickNote] = useState('');
  const [noteBusy, setNoteBusy] = useState(false);

  const previousFocusRef = useRef<HTMLElement | null>(null);
  const modalOpen = Boolean(editing || inspecting);
  const todayIso = getTodayIsoDate();

  useEffect(() => {
    if (!modalOpen) return;
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (editing) setEditing(null);
        else if (inspectingId) setInspectingId(null);
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => {
      window.removeEventListener('keydown', handleEsc);
      previousFocusRef.current?.focus();
    };
  }, [modalOpen, editing, inspectingId]);

  const dueCount = useMemo(
    () => items.filter((l) => isLeadFollowUpDue(l, todayIso)).length,
    [items, todayIso]
  );

  const pipelineCounts = useMemo(() => {
    return {
      total: items.length,
      new: items.filter((l) => l.status === 'new').length,
      qualified: items.filter((l) => l.status === 'qualified').length,
      proposal: items.filter((l) => l.status === 'proposal').length,
      won: items.filter((l) => l.status === 'won').length,
      highPriority: items.filter(
        (l) => (l.priority || 'medium') === 'high' && l.status !== 'won' && l.status !== 'archived'
      ).length,
    };
  }, [items]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = items.filter((lead) => {
      if (filterStatus === 'due') {
        if (!isLeadFollowUpDue(lead, todayIso)) return false;
      } else if (filterStatus !== 'all' && lead.status !== filterStatus) {
        return false;
      }
      if (filterPriority !== 'all' && (lead.priority || 'medium') !== filterPriority) {
        return false;
      }
      const leadCat: LeadSourceCategory = lead.attribution?.sourceCategory || 'unknown';
      if (filterSource !== 'all' && leadCat !== filterSource) {
        return false;
      }
      if (!q) return true;
      return (
        lead.clientName.toLowerCase().includes(q) ||
        lead.clientEmail.toLowerCase().includes(q) ||
        (lead.enquiryRef || '').toLowerCase().includes(q) ||
        (lead.linkedBookingRef || '').toLowerCase().includes(q) ||
        (lead.company || '').toLowerCase().includes(q) ||
        (lead.serviceInterest || '').toLowerCase().includes(q) ||
        (lead.platformPreference || '').toLowerCase().includes(q) ||
        (lead.objectives || '').toLowerCase().includes(q) ||
        (lead.requiredFunctionality || '').toLowerCase().includes(q) ||
        (lead.sourcePage || '').toLowerCase().includes(q) ||
        (lead.nextAction || '').toLowerCase().includes(q) ||
        (lead.source || '').toLowerCase().includes(q) ||
        (lead.attribution?.landingPage || '').toLowerCase().includes(q) ||
        (lead.attribution?.utmCampaign || '').toLowerCase().includes(q) ||
        (lead.notes || '').toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'name') {
        return a.clientName.localeCompare(b.clientName);
      }
      if (sortBy === 'priority') {
        const diff =
          (PRIORITY_SORT[a.priority || 'medium'] ?? 1) -
          (PRIORITY_SORT[b.priority || 'medium'] ?? 1);
        if (diff !== 0) return diff;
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
  }, [items, filterStatus, filterPriority, filterSource, search, sortBy, todayIso]);

  const openEditor = (lead: ClientLeadDoc | 'new') => {
    setInspectingId(null);
    setFormError(null);
    setEditing(lead);
    if (lead === 'new') {
      setClientName('');
      setClientEmail('');
      setCompany('');
      setServiceInterest('Website Design & Development');
      setBudgetGbp('');
      setStatus('new');
      setPriority('medium');
      setFollowUpDate('');
      setNextAction('');
      setSource('');
      setSourceCategory('unknown');
      setLandingPage('');
      setReferrer('');
      setUtmSource('');
      setUtmMedium('');
      setUtmCampaign('');
      setNotes('');
    } else {
      setClientName(lead.clientName);
      setClientEmail(lead.clientEmail);
      setCompany(lead.company || '');
      setServiceInterest(lead.serviceInterest || '');
      setBudgetGbp(lead.budgetGbp || '');
      setStatus(lead.status);
      setPriority(lead.priority || 'medium');
      setFollowUpDate(lead.followUpDate || '');
      setNextAction(lead.nextAction || '');
      setSource(lead.source || '');
      setSourceCategory(lead.attribution?.sourceCategory || 'unknown');
      setLandingPage(lead.attribution?.landingPage || '');
      setReferrer(lead.attribution?.referrer || '');
      setUtmSource(lead.attribution?.utmSource || '');
      setUtmMedium(lead.attribution?.utmMedium || '');
      setUtmCampaign(lead.attribution?.utmCampaign || '');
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
        priority: lead.priority || 'medium',
        followUpDate: lead.followUpDate || '',
        followUpStatus: lead.followUpStatus,
        nextAction: lead.nextAction || '',
        source: lead.source || '',
        attribution: lead.attribution || { sourceCategory: 'unknown' },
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
      if (inspectingId === id) setInspectingId(null);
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
      'Priority',
      'Source Category',
      'Landing Page',
      'UTM Source',
      'UTM Campaign',
      'Follow-up Date',
      'Follow-up Status',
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
        LEAD_PRIORITY_META[lead.priority || 'medium']?.label || 'Medium',
        LEAD_SOURCE_LABELS[lead.attribution?.sourceCategory || 'unknown'] || 'Unknown',
        lead.attribution?.landingPage || '',
        lead.attribution?.utmSource || '',
        lead.attribution?.utmCampaign || '',
        lead.followUpDate || '',
        lead.followUpStatus || '',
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
    const attribution: LeadAttribution = {
      sourceCategory,
      ...(landingPage.trim() ? { landingPage: landingPage.trim() } : {}),
      ...(referrer.trim() ? { referrer: referrer.trim() } : {}),
      ...(utmSource.trim() ? { utmSource: utmSource.trim() } : {}),
      ...(utmMedium.trim() ? { utmMedium: utmMedium.trim() } : {}),
      ...(utmCampaign.trim() ? { utmCampaign: utmCampaign.trim() } : {}),
    };
    setSaving(true);
    try {
      await onSave(editing === 'new' || !editing ? null : editing, {
        clientName,
        clientEmail,
        company,
        serviceInterest,
        budgetGbp,
        status,
        priority,
        followUpDate,
        nextAction,
        source,
        attribution,
        notes,
      });
      setEditing(null);
    } catch {
      setFormError('Unable to save client lead. Verify your admin session and try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleScheduleFollowUp = async (leadId: string) => {
    if (!onAddFollowUp || !newFuDate || !newFuSummary.trim()) return;
    setFuBusy(true);
    setActionError(null);
    try {
      await onAddFollowUp(leadId, {
        scheduledDate: newFuDate,
        channel: newFuChannel,
        summary: newFuSummary.trim(),
      });
      setNewFuDate('');
      setNewFuSummary('');
    } catch {
      setActionError('Unable to schedule follow-up. Check date and summary.');
    } finally {
      setFuBusy(false);
    }
  };

  const handleFollowUpStatusChange = async (
    leadId: string,
    followUpId: string,
    nextStatus: FollowUpStatus
  ) => {
    if (!onUpdateFollowUp) return;
    setFuBusy(true);
    setActionError(null);
    try {
      await onUpdateFollowUp(leadId, followUpId, { status: nextStatus });
    } catch {
      setActionError('Unable to update follow-up status.');
    } finally {
      setFuBusy(false);
    }
  };

  const handleSaveQuickNote = async (leadId: string) => {
    if (!onAddNote || !quickNote.trim()) return;
    setNoteBusy(true);
    setActionError(null);
    try {
      await onAddNote(leadId, quickNote.trim());
      setQuickNote('');
    } catch {
      setActionError('Unable to add lead note.');
    } finally {
      setNoteBusy(false);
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

      {notificationStatus && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs leading-relaxed ${
            notificationStatus.configured
              ? 'border-[#b4dfee] bg-[#f0f9fc] text-[#003b4f]'
              : 'border-[#f6dc9c] bg-[#fef6e4] text-[#704400]'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold">{notificationStatus.statusLabel}</span>
            <span className="font-mono text-[10px] uppercase tracking-wider px-2 py-0.5 rounded border border-current/25">
              VER-17: {notificationStatus.ver17Status === 'on_hold' ? 'ON HOLD' : notificationStatus.ver17Status}
            </span>
          </div>
          <p className="mt-1 opacity-90">{notificationStatus.ownerNote}</p>
        </div>
      )}

      {/* Pipeline Summary Strip (Actual Stored Leads Only) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
        {[
          { label: 'Total', value: pipelineCounts.total, tone: 'text-[#003b4f]' },
          { label: 'New', value: pipelineCounts.new, tone: 'text-[#005f80]' },
          { label: 'Qualified', value: pipelineCounts.qualified, tone: 'text-[#1a4b99]' },
          { label: 'Proposal', value: pipelineCounts.proposal, tone: 'text-[#8a5300]' },
          { label: 'Won', value: pipelineCounts.won, tone: 'text-[#0d653b]' },
          { label: 'Due Follow-ups', value: dueCount, tone: dueCount > 0 ? 'text-[#b91c1c]' : 'text-[#003b4f]' },
          { label: 'High Priority', value: pipelineCounts.highPriority, tone: pipelineCounts.highPriority > 0 ? 'text-[#b91c1c]' : 'text-[#003b4f]' },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-xl border border-[#dde6eb] bg-white px-3 py-2.5"
          >
            <p className="text-[10px] font-semibold uppercase tracking-wide text-[#57626c]">
              {kpi.label}
            </p>
            <p className={`text-xl font-bold tabular-nums mt-0.5 ${kpi.tone}`}>
              {kpi.value}
            </p>
          </div>
        ))}
      </div>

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
              placeholder="Search name, email, company, landing URL..."
              className="w-full rounded-xl border border-[#ccd9e0] bg-white pl-9 pr-3.5 py-2 text-sm text-[#003b4f] focus:border-[#00749c] focus:outline-none focus:ring-2 focus:ring-[#00749c]/20"
            />
          </div>

          <select
            aria-label="Filter leads by priority"
            value={filterPriority}
            onChange={(e) => setFilterPriority(e.target.value as LeadPriority | 'all')}
            className="rounded-xl border border-[#ccd9e0] bg-white px-3 py-2 text-xs font-semibold text-[#003b4f] focus:border-[#00749c] focus:outline-none"
          >
            <option value="all">All Priorities</option>
            {LEAD_PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {LEAD_PRIORITY_META[p].label} Priority
              </option>
            ))}
          </select>

          <select
            aria-label="Filter leads by source category"
            value={filterSource}
            onChange={(e) => setFilterSource(e.target.value as LeadSourceCategory | 'all')}
            className="rounded-xl border border-[#ccd9e0] bg-white px-3 py-2 text-xs font-semibold text-[#003b4f] focus:border-[#00749c] focus:outline-none"
          >
            <option value="all">All Sources</option>
            {LEAD_SOURCE_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {LEAD_SOURCE_LABELS[cat]}
              </option>
            ))}
          </select>

          <label className="inline-flex items-center gap-2 text-xs text-[#57626c]">
            <span className="font-semibold">Sort:</span>
            <select
              aria-label="Sort leads"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              className="rounded-xl border border-[#ccd9e0] bg-white px-3 py-2 text-xs font-semibold text-[#003b4f] focus:border-[#00749c] focus:outline-none"
            >
              <option value="updated">Newest Updated</option>
              <option value="priority">Lead Priority</option>
              <option value="followup">Follow-up Due</option>
              <option value="status">Pipeline Status</option>
              <option value="name">Client Name (A–Z)</option>
            </select>
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={filtered.length === 0}
            onClick={() => {
              if (onExportServer) {
                void onExportServer('csv').catch(() => handleExportCsv());
              } else {
                handleExportCsv();
              }
            }}
            className="inline-flex items-center justify-center gap-1.5 min-h-[40px] rounded-xl border border-[#ccd9e0] bg-white hover:border-[#00749c] text-[#003b4f] px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5 text-[#00749c]" aria-hidden="true" />
            <span>Export CSV ({filtered.length})</span>
          </button>
          {onExportServer && (
            <button
              type="button"
              disabled={items.length === 0}
              onClick={() => {
                void onExportServer('json').catch(() =>
                  setActionError('Authorised JSON export failed. Verify your admin session.')
                );
              }}
              className="inline-flex items-center justify-center gap-1.5 min-h-[40px] rounded-xl border border-[#ccd9e0] bg-white hover:border-[#00749c] text-[#003b4f] px-3 py-2 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5 text-[#00749c]" aria-hidden="true" />
              <span>JSON</span>
            </button>
          )}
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
          No client leads match this filter. Click &ldquo;Add Lead&rdquo; to log an email enquiry privately in the local workspace store.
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
                        onClick={() => setInspectingId(lead.id)}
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
                          onClick={() => setInspectingId(lead.id)}
                          className="text-left group cursor-pointer"
                        >
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p className="font-semibold text-[#003b4f] group-hover:text-[#00749c] transition-colors">
                              {lead.clientName}
                            </p>
                            <span
                              className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${
                                LEAD_PRIORITY_META[lead.priority || 'medium'].badgeClass
                              }`}
                            >
                              {LEAD_PRIORITY_META[lead.priority || 'medium'].label}
                            </span>
                          </div>
                          <p className="text-xs text-[#57626c]">
                            {lead.clientEmail}
                            {lead.company ? ` · ${lead.company}` : ''}
                          </p>
                        </button>
                      </td>
                      <td className="px-4 py-3 text-xs text-[#2e2e2e]">
                        <p>{lead.serviceInterest || '—'}</p>
                        <p className="text-[11px] text-[#57626c]">
                          {LEAD_SOURCE_LABELS[lead.attribution?.sourceCategory || 'unknown']}
                          {lead.attribution?.landingPage ? ` · ${lead.attribution.landingPage}` : ''}
                        </p>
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
                            onClick={() => setInspectingId(lead.id)}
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
            if (e.target === e.currentTarget) setInspectingId(null);
          }}
          className="fixed inset-0 z-[90] flex items-center justify-center bg-[#002330]/50 p-4 backdrop-blur-[2px]"
        >
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-[#dde6eb] bg-white shadow-2xl">
            <div className="sticky top-0 flex items-center justify-between border-b border-[#e9eff2] bg-[#f7f9fa] px-5 py-4 z-10">
              <div>
                <p className="text-[11px] font-mono uppercase tracking-wider text-[#57626c]">
                  Enquiry Record
                </p>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-semibold text-[#003b4f]">
                    {inspecting.clientName}
                  </h3>
                  <span
                    className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${
                      LEAD_PRIORITY_META[inspecting.priority || 'medium'].badgeClass
                    }`}
                  >
                    {LEAD_PRIORITY_META[inspecting.priority || 'medium'].label}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setInspectingId(null)}
                aria-label="Close inspection view"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#57626c] hover:bg-[#e9eff2] cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="p-5 space-y-5 text-sm">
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
                  <p className="text-[#57626c]">Service Interest &amp; Budget</p>
                  <p className="font-semibold text-[#003b4f] mt-0.5">
                    {inspecting.serviceInterest || 'General Scope'} · {inspecting.budgetGbp || 'Unquoted'}
                  </p>
                  {(inspecting.enquiryRef || inspecting.linkedBookingRef || inspecting.platformPreference) && (
                    <p className="text-[11px] font-mono text-[#005f80] mt-1">
                      {[
                        inspecting.enquiryRef ? `Ref: ${inspecting.enquiryRef}` : '',
                        inspecting.linkedBookingRef ? `Booking: ${inspecting.linkedBookingRef}` : '',
                        inspecting.platformPreference ? `Platform: ${inspecting.platformPreference}` : '',
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  )}
                </div>
                {(inspecting.objectives ||
                  inspecting.requiredFunctionality ||
                  inspecting.existingWebsiteUrl ||
                  inspecting.timeframe ||
                  inspecting.sourcePage ||
                  inspecting.recommendedServices?.length) && (
                  <div className="sm:col-span-2 rounded-xl border border-[#d4e0e6] bg-[#f2f8fa] p-3.5 space-y-1.5 text-xs">
                    <p className="font-semibold text-[#003b4f]">
                      Structured Project Brief Details
                      {inspecting.enquiryChannel ? ` (${inspecting.enquiryChannel.replace('_', ' ')})` : ''}
                      {inspecting.notificationStatus
                        ? ` · Alert: ${inspecting.notificationStatus.replace('_', ' ')}`
                        : ''}
                    </p>
                    {inspecting.objectives && (
                      <p className="text-[#2e2e2e]">
                        <strong>Objectives:</strong> {inspecting.objectives}
                      </p>
                    )}
                    {inspecting.requiredFunctionality && (
                      <p className="text-[#2e2e2e]">
                        <strong>Functionality:</strong> {inspecting.requiredFunctionality}
                      </p>
                    )}
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-[#57626c]">
                      {inspecting.region && <span>Region: {inspecting.region}</span>}
                      {inspecting.timeframe && <span>Timeframe: {inspecting.timeframe}</span>}
                      {inspecting.sourcePage && (
                        <span>
                          Origin Page: <span className="font-mono">{inspecting.sourcePage}</span>
                        </span>
                      )}
                      {inspecting.existingWebsiteUrl && (
                        <span>
                          Existing Site:{' '}
                          <span className="font-mono">{inspecting.existingWebsiteUrl}</span>
                        </span>
                      )}
                    </div>
                    {inspecting.recommendedServices && inspecting.recommendedServices.length > 0 && (
                      <p className="text-[11px] text-[#005f80]">
                        <strong>Matched Services:</strong> {inspecting.recommendedServices.join(', ')}
                      </p>
                    )}
                  </div>
                )}
                <div className="rounded-xl border border-[#e9eff2] bg-[#f7f9fa] p-3">
                  <p className="text-[#57626c]">Source Attribution (Verified Only)</p>
                  <p className="font-semibold text-[#003b4f] mt-0.5">
                    {LEAD_SOURCE_LABELS[inspecting.attribution?.sourceCategory || 'unknown']}
                  </p>
                  {(inspecting.attribution?.landingPage || inspecting.attribution?.utmCampaign || inspecting.attribution?.utmSource) && (
                    <p className="text-[11px] text-[#57626c] mt-0.5 break-all">
                      {inspecting.attribution?.landingPage ? `Landing: ${inspecting.attribution.landingPage} ` : ''}
                      {inspecting.attribution?.utmSource ? `UTM: ${inspecting.attribution.utmSource}` : ''}
                      {inspecting.attribution?.utmCampaign ? ` / ${inspecting.attribution.utmCampaign}` : ''}
                    </p>
                  )}
                </div>
              </div>

              {/* Follow-up Scheduler & History */}
              <div className="rounded-xl border border-[#dde6eb] bg-[#f9fbfc] p-3.5 space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-[#003b4f]">
                    Follow-up Schedule (Manual Only — No Auto-Emails)
                  </p>
                  {inspecting.followUpDate && (
                    <span className="text-[11px] font-mono text-[#57626c]">
                      Next: {inspecting.followUpDate}
                    </span>
                  )}
                </div>
                {onAddFollowUp && (
                  <div className="grid grid-cols-1 sm:grid-cols-[140px_110px_1fr_auto] gap-2">
                    <input
                      type="date"
                      value={newFuDate}
                      onChange={(e) => setNewFuDate(e.target.value)}
                      className="rounded-lg border border-[#ccd9e0] bg-white px-2.5 py-1.5 text-xs"
                    />
                    <select
                      value={newFuChannel}
                      onChange={(e) =>
                        setNewFuChannel(e.target.value as 'email' | 'call' | 'meeting' | 'note')
                      }
                      className="rounded-lg border border-[#ccd9e0] bg-white px-2 py-1.5 text-xs"
                    >
                      <option value="email">Email</option>
                      <option value="call">Call</option>
                      <option value="meeting">Meeting</option>
                      <option value="note">Note</option>
                    </select>
                    <input
                      type="text"
                      placeholder="Follow-up action..."
                      value={newFuSummary}
                      onChange={(e) => setNewFuSummary(e.target.value)}
                      className="rounded-lg border border-[#ccd9e0] bg-white px-2.5 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      disabled={fuBusy || !newFuDate || !newFuSummary.trim()}
                      onClick={() => void handleScheduleFollowUp(inspecting.id)}
                      className="rounded-lg bg-[#00749c] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#003b4f] disabled:opacity-50 cursor-pointer"
                    >
                      Schedule
                    </button>
                  </div>
                )}
                {(inspecting.followUps || []).length === 0 ? (
                  <p className="text-[11px] text-[#57626c]">
                    No structured follow-ups logged yet.
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {(inspecting.followUps || []).map((fu) => (
                      <div
                        key={fu.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#e2eaf0] bg-white px-3 py-2 text-xs"
                      >
                        <div>
                          <span className="font-mono font-semibold text-[#003b4f]">
                            {fu.scheduledAtIso.slice(0, 10)}
                          </span>{' '}
                          <span className="text-[#57626c]">({fu.channel})</span> ·{' '}
                          <span className="text-[#2e2e2e]">{fu.summary}</span>{' '}
                          <span className="ml-1 rounded bg-[#f1f4f6] px-1.5 py-0.5 text-[10px] font-semibold uppercase text-[#57626c]">
                            {fu.status}
                          </span>
                        </div>
                        {onUpdateFollowUp && fu.status === 'scheduled' && (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={fuBusy}
                              onClick={() => void handleFollowUpStatusChange(inspecting.id, fu.id, 'completed')}
                              className="rounded border border-[#b3e4cc] bg-[#e7f7ef] px-2 py-0.5 text-[10px] font-semibold text-[#0d653b] cursor-pointer"
                            >
                              Done
                            </button>
                            <button
                              type="button"
                              disabled={fuBusy}
                              onClick={() => void handleFollowUpStatusChange(inspecting.id, fu.id, 'missed')}
                              className="rounded border border-[#f6dc9c] bg-[#fef6e4] px-2 py-0.5 text-[10px] font-semibold text-[#8a5300] cursor-pointer"
                            >
                              Missed
                            </button>
                            <button
                              type="button"
                              disabled={fuBusy}
                              onClick={() => void handleFollowUpStatusChange(inspecting.id, fu.id, 'cancelled')}
                              className="rounded border border-[#d5dfe5] bg-[#f1f4f6] px-2 py-0.5 text-[10px] font-semibold text-[#57626c] cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Scoping Notes & Quick Note */}
              <div className="space-y-2">
                <p className="text-xs font-semibold text-[#57626c]">Scoping Notes</p>
                {onAddNote && (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Add timestamped call/email note..."
                      value={quickNote}
                      onChange={(e) => setQuickNote(e.target.value)}
                      className="flex-1 rounded-lg border border-[#ccd9e0] bg-white px-3 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      disabled={noteBusy || quickNote.trim().length < 2}
                      onClick={() => void handleSaveQuickNote(inspecting.id)}
                      className="rounded-lg border border-[#00749c] bg-[#e6f5fa] px-3 py-1.5 text-xs font-semibold text-[#005f80] hover:bg-[#d5eef7] disabled:opacity-50 cursor-pointer"
                    >
                      Add Note
                    </button>
                  </div>
                )}
                <div className="rounded-xl border border-[#e9eff2] bg-[#f7f9fa] p-3.5 text-xs text-[#2e2e2e] whitespace-pre-wrap leading-relaxed min-h-[60px]">
                  {inspecting.notes || 'No scoping notes recorded yet.'}
                </div>
              </div>

              {/* Activity Timeline */}
              <div className="space-y-2">
                <p className="text-xs font-semibold text-[#57626c]">Lead Activity Timeline</p>
                {(inspecting.activityLog || []).length === 0 ? (
                  <p className="text-[11px] text-[#57626c]">No activity events recorded yet.</p>
                ) : (
                  <div className="rounded-xl border border-[#e9eff2] bg-white divide-y divide-[#edf2f6] max-h-48 overflow-y-auto">
                    {(inspecting.activityLog || []).map((ev) => (
                      <div key={ev.id} className="px-3 py-2 text-[11px] flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                        <span className="text-[#2e2e2e]">{ev.summary}</span>
                        <span className="text-[10px] font-mono text-[#6d7d8a] shrink-0">
                          {ev.actor} · {ev.timestampIso.slice(0, 16).replace('T', ' ')}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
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
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="space-y-1 block">
                  <span className="text-xs font-semibold text-[#2e2e2e]">
                    Priority
                  </span>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as LeadPriority)}
                    className={INPUT_CLASS}
                  >
                    {LEAD_PRIORITIES.map((p) => (
                      <option key={p} value={p}>
                        {LEAD_PRIORITY_META[p].label}
                      </option>
                    ))}
                  </select>
                </label>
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
                    Source Category
                  </span>
                  <select
                    value={sourceCategory}
                    onChange={(e) =>
                      setSourceCategory(e.target.value as LeadSourceCategory)
                    }
                    className={INPUT_CLASS}
                  >
                    {LEAD_SOURCE_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {LEAD_SOURCE_LABELS[cat]}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="space-y-1 block">
                  <span className="text-xs font-semibold text-[#2e2e2e]">
                    Landing Page Path (Optional)
                  </span>
                  <input
                    type="text"
                    placeholder="e.g. /services/wordpress-care/"
                    maxLength={BLUEPRINT_LIMITS.lead.landingPage}
                    value={landingPage}
                    onChange={(e) => setLandingPage(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </label>
                <label className="space-y-1 block">
                  <span className="text-xs font-semibold text-[#2e2e2e]">
                    Referrer / Notes (Optional)
                  </span>
                  <input
                    type="text"
                    placeholder="e.g. google.co.uk or referral name"
                    maxLength={BLUEPRINT_LIMITS.lead.referrer}
                    value={referrer}
                    onChange={(e) => setReferrer(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </label>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="space-y-1 block">
                  <span className="text-xs font-semibold text-[#2e2e2e]">
                    UTM Source
                  </span>
                  <input
                    type="text"
                    maxLength={BLUEPRINT_LIMITS.lead.utm}
                    value={utmSource}
                    onChange={(e) => setUtmSource(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </label>
                <label className="space-y-1 block">
                  <span className="text-xs font-semibold text-[#2e2e2e]">
                    UTM Medium
                  </span>
                  <input
                    type="text"
                    maxLength={BLUEPRINT_LIMITS.lead.utm}
                    value={utmMedium}
                    onChange={(e) => setUtmMedium(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </label>
                <label className="space-y-1 block">
                  <span className="text-xs font-semibold text-[#2e2e2e]">
                    UTM Campaign
                  </span>
                  <input
                    type="text"
                    maxLength={BLUEPRINT_LIMITS.lead.utm}
                    value={utmCampaign}
                    onChange={(e) => setUtmCampaign(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </label>
              </div>
              <label className="space-y-1 block">
                <span className="text-xs font-semibold text-[#2e2e2e]">
                  Lead Source Label (Optional)
                </span>
                <input
                  type="text"
                  placeholder="Keep blank if unconfirmed"
                  maxLength={BLUEPRINT_LIMITS.lead.source}
                  value={source}
                  onChange={(e) => setSource(e.target.value)}
                  className={INPUT_CLASS}
                />
              </label>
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
