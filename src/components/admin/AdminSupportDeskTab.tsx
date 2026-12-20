import { useMemo, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  Archive,
  BarChart3,
  Bell,
  BookOpen,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  Headphones,
  Info,
  Link2,
  Loader2,
  MessageSquare,
  Plus,
  Printer,
  RefreshCw,
  RotateCcw,
  Settings,
  Sparkles,
  UserCheck,
  X,
} from 'lucide-react';
import type { CareOperationsStoreSnapshot } from '../../types/careOperations';
import type {
  SupportAiRecommendation,
  SupportDeskSnapshot,
  SupportEntryVisibility,
  SupportKbStatus,
  SupportReportAudience,
  SupportReportPayload,
  SupportReportType,
  SupportRequestSource,
  SupportSlaConfig,
  SupportTicketCategory,
  SupportTicketDoc,
  SupportTicketPriority,
  SupportTicketStatus,
  SupportTimelineEntryType,
} from '../../types/supportDesk';

type SupportSubTab =
  | 'overview'
  | 'all'
  | 'new'
  | 'mine'
  | 'waiting'
  | 'escalations'
  | 'resolved'
  | 'kb'
  | 'analytics'
  | 'settings';

const CATEGORIES: SupportTicketCategory[] = [
  'WordPress Technical Support',
  'Website Error',
  'Website Maintenance',
  'Website Speed',
  'WordPress Security',
  'WooCommerce Support',
  'Plugin Issue',
  'Theme Issue',
  'Website Migration',
  'Website Redesign',
  'Website Content',
  'SEO Support',
  'Backup & Recovery Enquiry',
  'General Enquiry',
  'Billing or Service Plan Enquiry',
  'Other',
];

const PRIORITIES: SupportTicketPriority[] = ['Low', 'Normal', 'High', 'Urgent', 'Critical'];
const STATUSES: SupportTicketStatus[] = [
  'New',
  'Open',
  'Assigned',
  'In Progress',
  'Waiting for Client',
  'Waiting for Internal Team',
  'Escalated',
  'Resolved',
  'Closed',
];
const SOURCES: SupportRequestSource[] = [
  'Email',
  'WhatsApp',
  'Existing Client',
  'Website Enquiry',
  'Phone',
  'Internal Team',
  'Manual Entry',
  'Unknown',
];

const SUB_TABS: Array<{ id: SupportSubTab; label: string; icon: typeof Headphones }> = [
  { id: 'overview', label: 'Overview', icon: Headphones },
  { id: 'all', label: 'All Tickets', icon: FileText },
  { id: 'new', label: 'New Requests', icon: Plus },
  { id: 'mine', label: 'Assigned to Me', icon: UserCheck },
  { id: 'waiting', label: 'Waiting', icon: Clock },
  { id: 'escalations', label: 'Escalations', icon: AlertTriangle },
  { id: 'resolved', label: 'Resolved', icon: CheckCircle2 },
  { id: 'kb', label: 'Knowledge Base', icon: BookOpen },
  { id: 'analytics', label: 'Analytics & Reports', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

function priorityBadge(p: SupportTicketPriority): string {
  if (p === 'Critical') return 'bg-rose-50 text-rose-800 border-rose-200';
  if (p === 'Urgent') return 'bg-orange-50 text-orange-800 border-orange-200';
  if (p === 'High') return 'bg-amber-50 text-amber-800 border-amber-200';
  if (p === 'Normal') return 'bg-sky-50 text-sky-800 border-sky-200';
  return 'bg-slate-100 text-slate-700 border-slate-200';
}

function statusBadge(s: SupportTicketStatus): string {
  if (s === 'Escalated') return 'bg-rose-50 text-rose-800 border-rose-200';
  if (s === 'Resolved' || s === 'Closed') return 'bg-emerald-50 text-emerald-800 border-emerald-200';
  if (s === 'Waiting for Client' || s === 'Waiting for Internal Team') {
    return 'bg-amber-50 text-amber-800 border-amber-200';
  }
  if (s === 'In Progress' || s === 'Assigned') return 'bg-sky-50 text-sky-800 border-sky-200';
  return 'bg-slate-100 text-slate-700 border-slate-300';
}

function fmtDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  return iso.slice(0, 16).replace('T', ' ');
}

function fmtMins(mins: number | null | undefined): string {
  if (mins === null || mins === undefined) return '—';
  const abs = Math.abs(mins);
  const sign = mins < 0 ? '-' : '';
  if (abs < 60) return `${sign}${abs}m`;
  const h = Math.floor(abs / 60);
  const m = abs % 60;
  return `${sign}${h}h ${m}m`;
}

interface AdminSupportDeskTabProps {
  snapshot: SupportDeskSnapshot | null;
  careSnapshot: CareOperationsStoreSnapshot | null;
  loading: boolean;
  error: string | null;
  currentAdminLabel?: string;
  onRefresh: () => Promise<void>;
  onCreateTicket: (input: Record<string, unknown>) => Promise<SupportTicketDoc>;
  onUpdateTicket: (id: string, input: Record<string, unknown>) => Promise<void>;
  onArchiveTicket: (id: string, archived: boolean) => Promise<void>;
  onAddEntry: (id: string, input: Record<string, unknown>) => Promise<void>;
  onCreateIncidentFromTicket: (id: string) => Promise<string>;
  onCreateTaskFromTicket: (id: string, dueDateIso?: string) => Promise<string>;
  onCreateKb: (input: Record<string, unknown>) => Promise<void>;
  onUpdateKb: (id: string, input: Record<string, unknown>) => Promise<void>;
  onSaveSla: (cfg: SupportSlaConfig) => Promise<void>;
  onRunAutomation: () => Promise<void>;
  onAcknowledgeReminder: (id: string) => Promise<void>;
  onGenerateReport: (params: {
    reportType: SupportReportType;
    audience: SupportReportAudience;
    subjectId?: string;
    startDate?: string;
    endDate?: string;
  }) => Promise<SupportReportPayload>;
  onExportReportCsv: (params: {
    reportType: SupportReportType;
    audience: SupportReportAudience;
    subjectId?: string;
    startDate?: string;
    endDate?: string;
  }) => Promise<string>;
  onQueueRecommendation: (rec: SupportAiRecommendation) => Promise<void>;
}

export function AdminSupportDeskTab({
  snapshot,
  careSnapshot,
  loading,
  error,
  currentAdminLabel = 'Admin',
  onRefresh,
  onCreateTicket,
  onUpdateTicket,
  onArchiveTicket,
  onAddEntry,
  onCreateIncidentFromTicket,
  onCreateTaskFromTicket,
  onCreateKb,
  onUpdateKb,
  onSaveSla,
  onRunAutomation,
  onAcknowledgeReminder,
  onGenerateReport,
  onExportReportCsv,
  onQueueRecommendation,
}: AdminSupportDeskTabProps) {
  const [subTab, setSubTab] = useState<SupportSubTab>('overview');
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [localErr, setLocalErr] = useState<string | null>(null);
  const [localMsg, setLocalMsg] = useState<string | null>(null);
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [confirmArchiveId, setConfirmArchiveId] = useState<string | null>(null);

  // Filters
  const [searchQ, setSearchQ] = useState('');
  const [fPriority, setFPriority] = useState('all');
  const [fStatus, setFStatus] = useState('all');
  const [fCategory, setFCategory] = useState('all');
  const [fSource, setFSource] = useState('all');
  const [fClient, setFClient] = useState('all');
  const [fWebsite, setFWebsite] = useState('all');
  const [fAdmin, setFAdmin] = useState('all');
  const [showArchived, setShowArchived] = useState(false);

  // Create ticket form
  const [ticketForm, setTicketForm] = useState({
    subject: '',
    description: '',
    category: 'WordPress Technical Support' as SupportTicketCategory,
    priority: 'Normal' as SupportTicketPriority,
    source: 'Email' as SupportRequestSource,
    clientId: '',
    websiteId: '',
    requesterName: '',
    requesterEmail: '',
    assignedAdmin: '',
    dueDate: '',
    internalNotesSummary: '',
  });

  // Workspace controls
  const [entryType, setEntryType] = useState<SupportTimelineEntryType>('internal_note');
  const [entryVisibility, setEntryVisibility] = useState<SupportEntryVisibility>('internal_only');
  const [entryText, setEntryText] = useState('');
  const [resolutionDraft, setResolutionDraft] = useState('');

  // Knowledge base
  const [kbSearch, setKbSearch] = useState('');
  const [kbForm, setKbForm] = useState({
    title: '',
    category: 'WordPress Technical Support' as SupportTicketCategory,
    problemDescription: '',
    troubleshootingSteps: '',
    recommendedResolution: '',
    tags: '',
    status: 'Draft' as SupportKbStatus,
  });

  // Reports
  const [rptType, setRptType] = useState<SupportReportType>('weekly');
  const [rptAudience, setRptAudience] = useState<SupportReportAudience>('internal');
  const [rptSubjectId, setRptSubjectId] = useState('');
  const [rptStart, setRptStart] = useState('');
  const [rptEnd, setRptEnd] = useState('');
  const [previewReport, setPreviewReport] = useState<SupportReportPayload | null>(null);

  // SLA settings draft
  const [slaDraft, setSlaDraft] = useState<SupportSlaConfig | null>(null);
  const [holidayInput, setHolidayInput] = useState('');

  const clientsById = useMemo(
    () => new Map((careSnapshot?.clients || []).map((c) => [c.id, c])),
    [careSnapshot?.clients]
  );
  const websitesById = useMemo(
    () => new Map((careSnapshot?.websites || []).map((w) => [w.id, w])),
    [careSnapshot?.websites]
  );

  const selectedTicket = useMemo(
    () => (snapshot?.tickets || []).find((t) => t.id === selectedTicketId) ?? null,
    [snapshot?.tickets, selectedTicketId]
  );

  const runAction = async (key: string, fn: () => Promise<void>, okMsg?: string) => {
    setBusyKey(key);
    setLocalErr(null);
    setLocalMsg(null);
    try {
      await fn();
      if (okMsg) setLocalMsg(okMsg);
    } catch (err) {
      setLocalErr(err instanceof Error ? err.message : 'Action failed.');
    } finally {
      setBusyKey(null);
    }
  };

  const filteredTickets = useMemo(() => {
    const all = snapshot?.tickets || [];
    const q = searchQ.trim().toLowerCase();
    return all.filter((t) => {
      if (!showArchived && t.archived) return false;
      if (subTab === 'new' && t.status !== 'New') return false;
      if (subTab === 'mine' && (t.assignedAdmin || '').toLowerCase() !== currentAdminLabel.toLowerCase()) return false;
      if (subTab === 'waiting' && t.status !== 'Waiting for Client' && t.status !== 'Waiting for Internal Team') return false;
      if (
        subTab === 'escalations' &&
        t.status !== 'Escalated' &&
        t.priority !== 'Urgent' &&
        t.priority !== 'Critical'
      ) {
        return false;
      }
      if (subTab === 'resolved' && t.status !== 'Resolved' && t.status !== 'Closed') return false;

      if (fPriority !== 'all' && t.priority !== fPriority) return false;
      if (fStatus !== 'all' && t.status !== fStatus) return false;
      if (fCategory !== 'all' && t.category !== fCategory) return false;
      if (fSource !== 'all' && t.source !== fSource) return false;
      if (fClient !== 'all' && t.clientId !== fClient) return false;
      if (fWebsite !== 'all' && t.websiteId !== fWebsite) return false;
      if (fAdmin !== 'all' && (t.assignedAdmin || 'Unassigned') !== fAdmin) return false;
      if (q && !`${t.id} ${t.subject} ${t.description} ${t.requesterName} ${t.requesterEmail} ${t.category}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [snapshot?.tickets, subTab, searchQ, fPriority, fStatus, fCategory, fSource, fClient, fWebsite, fAdmin, showArchived, currentAdminLabel]);

  if (loading && !snapshot) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-12 text-center">
        <Loader2 className="mx-auto h-7 w-7 animate-spin text-[#00749c]" />
        <p className="mt-3 text-sm font-medium text-[#57626c]">Loading Support Desk...</p>
      </div>
    );
  }

  const metrics = snapshot?.metrics;
  const activeSla = slaDraft ?? snapshot?.slaConfig ?? null;

  const handleCreateTicket = (e: FormEvent) => {
    e.preventDefault();
    void runAction(
      'create-ticket',
      async () => {
        const created = await onCreateTicket({
          ...ticketForm,
          clientId: ticketForm.clientId || undefined,
          websiteId: ticketForm.websiteId || undefined,
          assignedAdmin: ticketForm.assignedAdmin || undefined,
          dueDateIso: ticketForm.dueDate ? `${ticketForm.dueDate}T17:00:00.000Z` : undefined,
        });
        setTicketForm({
          subject: '',
          description: '',
          category: 'WordPress Technical Support',
          priority: 'Normal',
          source: 'Email',
          clientId: '',
          websiteId: '',
          requesterName: '',
          requesterEmail: '',
          assignedAdmin: '',
          dueDate: '',
          internalNotesSummary: '',
        });
        setShowCreateForm(false);
        setSelectedTicketId(created.id);
      },
      'Support ticket created.'
    );
  };

  const handleCreateKb = (e: FormEvent) => {
    e.preventDefault();
    void runAction(
      'create-kb',
      async () => {
        await onCreateKb(kbForm);
        setKbForm({
          title: '',
          category: 'WordPress Technical Support',
          problemDescription: '',
          troubleshootingSteps: '',
          recommendedResolution: '',
          tags: '',
          status: 'Draft',
        });
      },
      'Internal knowledge base article saved.'
    );
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs print:hidden">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex items-center gap-2 text-[#00749c]">
              <Headphones className="h-5 w-5" />
              <h2 className="text-lg font-bold tracking-tight text-[#003b4f]">
                Support Desk &amp; Technical Ticketing
              </h2>
            </div>
            <p className="mt-1 text-sm text-[#57626c]">
              Manage client support requests, assignments, configurable internal SLA tracking, communication records, internal knowledge base, and Care &amp; Maintenance links.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowCreateForm((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#00749c] px-3 py-2 text-xs font-semibold text-white hover:bg-[#003b4f]"
            >
              <Plus className="h-3.5 w-3.5" /> New Ticket
            </button>
            <button
              type="button"
              onClick={() => void runAction('auto-sup', onRunAutomation, 'Daily support summary & reminder check complete.')}
              disabled={busyKey === 'auto-sup'}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-[#2e2e2e] hover:bg-slate-50 disabled:opacity-60"
            >
              <Bell className="h-3.5 w-3.5" /> Run Check
            </button>
            <button
              type="button"
              onClick={() => void runAction('refresh-sup', onRefresh, 'Support Desk refreshed.')}
              disabled={busyKey === 'refresh-sup'}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-[#2e2e2e] hover:bg-slate-50 disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${busyKey === 'refresh-sup' ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        </div>

        {/* Sub-tab nav */}
        <div className="mt-4 flex flex-wrap gap-1.5 border-t border-slate-100 pt-3">
          {SUB_TABS.map((t) => {
            const Icon = t.icon;
            const active = subTab === t.id;
            const badge =
              t.id === 'new' && (metrics?.newTickets ?? 0) > 0
                ? metrics?.newTickets
                : t.id === 'escalations' && (metrics?.escalatedTickets ?? 0) > 0
                  ? metrics?.escalatedTickets
                  : t.id === 'waiting' && (metrics?.waitingTickets ?? 0) > 0
                    ? metrics?.waitingTickets
                    : undefined;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubTab(t.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'bg-[#003b4f] text-white'
                    : 'bg-[#f7f9fa] text-[#57626c] hover:bg-slate-200/70 hover:text-[#2e2e2e]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {t.label}
                {badge !== undefined && (
                  <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${active ? 'bg-[#00b2d4] text-[#003b4f]' : 'bg-amber-100 text-amber-800'}`}>
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Notices & banners */}
      <div className="flex items-start gap-2 rounded-lg border border-sky-200 bg-sky-50/70 px-4 py-2.5 text-xs text-sky-900 print:hidden">
        <Info className="mt-0.5 h-4 w-4 shrink-0" />
        <span>
          <strong>Privacy &amp; Intake Notice:</strong> Public <code>/contact/</code> remains email-only (Decision #54). Client Communication Records are internal logs only — no emails or WhatsApp messages are sent automatically.
        </span>
      </div>

      {(error || localErr) && (
        <div className="flex items-start justify-between gap-3 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 print:hidden">
          <span>{localErr || error}</span>
          <button type="button" onClick={() => setLocalErr(null)} className="text-xs font-semibold underline">Dismiss</button>
        </div>
      )}
      {localMsg && (
        <div className="flex items-start justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 print:hidden">
          <span>{localMsg}</span>
          <button type="button" onClick={() => setLocalMsg(null)} className="text-xs font-semibold underline">Dismiss</button>
        </div>
      )}

      {/* Internal Ticket Creation Form */}
      {showCreateForm && (
        <form onSubmit={handleCreateTicket} className="rounded-xl border border-[#00749c]/30 bg-white p-5 space-y-3 shadow-sm print:hidden">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#003b4f]">Register New Support Request</h3>
            <button type="button" onClick={() => setShowCreateForm(false)} className="text-slate-500 hover:text-slate-800">
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <input
              required
              placeholder="Ticket subject *"
              value={ticketForm.subject}
              onChange={(e) => setTicketForm({ ...ticketForm, subject: e.target.value })}
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs sm:col-span-2"
            />
            <select
              value={ticketForm.source}
              onChange={(e) => setTicketForm({ ...ticketForm, source: e.target.value as SupportRequestSource })}
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
            >
              {SOURCES.map((s) => <option key={s} value={s}>Source: {s}</option>)}
            </select>
            <select
              value={ticketForm.category}
              onChange={(e) => setTicketForm({ ...ticketForm, category: e.target.value as SupportTicketCategory })}
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
            >
              {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <select
              value={ticketForm.priority}
              onChange={(e) => setTicketForm({ ...ticketForm, priority: e.target.value as SupportTicketPriority })}
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
            >
              {PRIORITIES.map((p) => <option key={p} value={p}>Priority: {p}</option>)}
            </select>
            <input
              placeholder="Assigned admin (optional)"
              value={ticketForm.assignedAdmin}
              onChange={(e) => setTicketForm({ ...ticketForm, assignedAdmin: e.target.value })}
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
            <select
              value={ticketForm.clientId}
              onChange={(e) => setTicketForm({ ...ticketForm, clientId: e.target.value })}
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
            >
              <option value="">No linked client (optional)</option>
              {(careSnapshot?.clients || []).filter((c) => !c.archived).map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
            <select
              value={ticketForm.websiteId}
              onChange={(e) => setTicketForm({ ...ticketForm, websiteId: e.target.value })}
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
            >
              <option value="">No linked website (optional)</option>
              {(careSnapshot?.websites || []).filter((w) => !w.archived).map((w) => (
                <option key={w.id} value={w.id}>{w.name} ({w.domain})</option>
              ))}
            </select>
            <input
              type="date"
              value={ticketForm.dueDate}
              onChange={(e) => setTicketForm({ ...ticketForm, dueDate: e.target.value })}
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
            <input
              placeholder="Requester name (optional)"
              value={ticketForm.requesterName}
              onChange={(e) => setTicketForm({ ...ticketForm, requesterName: e.target.value })}
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
            <input
              type="email"
              placeholder="Requester email (optional)"
              value={ticketForm.requesterEmail}
              onChange={(e) => setTicketForm({ ...ticketForm, requesterEmail: e.target.value })}
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs sm:col-span-2"
            />
          </div>
          <textarea
            required
            rows={3}
            placeholder="Request description * (credentials/tokens are automatically redacted)"
            value={ticketForm.description}
            onChange={(e) => setTicketForm({ ...ticketForm, description: e.target.value })}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
          />
          <textarea
            rows={2}
            placeholder="Initial internal notes (never shown in client-facing reports)"
            value={ticketForm.internalNotesSummary}
            onChange={(e) => setTicketForm({ ...ticketForm, internalNotesSummary: e.target.value })}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
          />
          <button
            type="submit"
            disabled={busyKey === 'create-ticket'}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#00749c] px-4 py-2 text-xs font-semibold text-white hover:bg-[#003b4f] disabled:opacity-60"
          >
            <Plus className="h-3.5 w-3.5" /> Create Ticket
          </button>
        </form>
      )}

      {/* 1. OVERVIEW KPIs */}
      {subTab === 'overview' && metrics && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {[
              { label: 'Total Tickets', value: metrics.totalTickets, tone: 'text-[#003b4f]' },
              { label: 'New Tickets', value: metrics.newTickets, tone: 'text-[#00749c]' },
              { label: 'Open Tickets', value: metrics.openTickets, tone: 'text-[#00749c]' },
              { label: 'In Progress', value: metrics.inProgressTickets, tone: 'text-sky-700' },
              { label: 'Waiting', value: metrics.waitingTickets, tone: 'text-amber-700' },
              { label: 'Escalated', value: metrics.escalatedTickets, tone: 'text-rose-700' },
              { label: 'Resolved', value: metrics.resolvedTickets, tone: 'text-emerald-700' },
              { label: 'Closed', value: metrics.closedTickets, tone: 'text-slate-700' },
              { label: 'High+ Priority', value: metrics.highPriorityOrAbove, tone: 'text-orange-700' },
              { label: 'Overdue (Target)', value: metrics.overdueTickets, tone: 'text-rose-700' },
              { label: 'Unassigned', value: metrics.unassignedTickets, tone: 'text-amber-700' },
              { label: 'Awaiting Internal', value: metrics.awaitingInternalAction, tone: 'text-[#003b4f]' },
            ].map((k) => (
              <div key={k.label} className="rounded-xl border border-slate-200 bg-white p-3.5">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-[#57626c]">{k.label}</p>
                <p className={`mt-1 text-2xl font-bold tabular-nums ${k.tone}`}>{k.value}</p>
              </div>
            ))}
          </div>

          {snapshot?.lastAutomationRun && (
            <div className="rounded-lg border border-slate-200 bg-[#f7f9fa] px-4 py-3 text-xs text-[#2e2e2e]">
              <strong>Latest Internal Support Check ({fmtDate(snapshot.lastAutomationRun.ranAtIso)} UTC):</strong>{' '}
              {snapshot.lastAutomationRun.dailySummary}
            </div>
          )}

          {/* Reminders inbox */}
          {(snapshot?.reminders.filter((r) => !r.acknowledged).length ?? 0) > 0 && (
            <div className="rounded-xl border border-amber-200 bg-white p-4 space-y-2">
              <h3 className="text-sm font-bold text-[#003b4f]">Active Support Reminders</h3>
              {snapshot!.reminders.filter((r) => !r.acknowledged).map((r) => (
                <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2 text-xs">
                  <div>
                    <span className="font-semibold text-[#2e2e2e]">{r.title}</span> — <span className="text-[#57626c]">{r.message}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => void runAction(`ack-${r.id}`, () => onAcknowledgeReminder(r.id), 'Reminder acknowledged.')}
                    className="rounded border border-slate-300 px-2.5 py-1 text-[11px] font-semibold hover:bg-slate-50"
                  >
                    Acknowledge
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TICKET LIST VIEWS (overview + all/new/mine/waiting/escalations/resolved) */}
      {['overview', 'all', 'new', 'mine', 'waiting', 'escalations', 'resolved'].includes(subTab) && snapshot && (
        <div className="grid gap-4 lg:grid-cols-12">
          <div className={`${selectedTicket ? 'lg:col-span-7' : 'lg:col-span-12'} rounded-xl border border-slate-200 bg-white p-4 space-y-3`}>
            <div className="flex flex-wrap items-center gap-2">
              <input
                placeholder="Search ID, subject, client, category..."
                value={searchQ}
                onChange={(e) => setSearchQ(e.target.value)}
                className="w-full max-w-xs rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
              />
              <select value={fPriority} onChange={(e) => setFPriority(e.target.value)} className="rounded border border-slate-300 px-2 py-1.5 text-xs">
                <option value="all">All Priorities</option>
                {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
              <select value={fStatus} onChange={(e) => setFStatus(e.target.value)} className="rounded border border-slate-300 px-2 py-1.5 text-xs">
                <option value="all">All Statuses</option>
                {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
              <select value={fCategory} onChange={(e) => setFCategory(e.target.value)} className="rounded border border-slate-300 px-2 py-1.5 text-xs">
                <option value="all">All Categories</option>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              <select value={fSource} onChange={(e) => setFSource(e.target.value)} className="rounded border border-slate-300 px-2 py-1.5 text-xs">
                <option value="all">All Sources</option>
                {SOURCES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
              <select value={fAdmin} onChange={(e) => setFAdmin(e.target.value)} className="rounded border border-slate-300 px-2 py-1.5 text-xs">
                <option value="all">All Admins</option>
                <option value="Unassigned">Unassigned</option>
                {snapshot.knownAdmins.map((a) => <option key={a} value={a}>{a}</option>)}
              </select>
              <label className="inline-flex items-center gap-1.5 text-xs text-[#57626c]">
                <input type="checkbox" checked={showArchived} onChange={(e) => setShowArchived(e.target.checked)} />
                Archived
              </label>
            </div>

            {filteredTickets.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-300 bg-[#f7f9fa] p-6 text-center text-sm text-[#57626c]">
                No support tickets match this view. Click <strong>New Ticket</strong> to record an incoming request.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 bg-[#f7f9fa] text-[11px] uppercase text-[#57626c]">
                    <tr>
                      <th className="px-3 py-2">Ticket</th>
                      <th className="px-3 py-2">Priority</th>
                      <th className="px-3 py-2">Status</th>
                      <th className="px-3 py-2">Source</th>
                      <th className="px-3 py-2">Elapsed / Target</th>
                      <th className="px-3 py-2">Assigned</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredTickets.map((t) => (
                      <tr
                        key={t.id}
                        onClick={() => {
                          setSelectedTicketId(t.id);
                          setResolutionDraft(t.resolutionSummary);
                        }}
                        className={`cursor-pointer hover:bg-sky-50/50 ${selectedTicketId === t.id ? 'bg-sky-50' : ''}`}
                      >
                        <td className="px-3 py-2.5">
                          <div className="font-bold text-[#003b4f]">{t.id} — {t.subject}</div>
                          <div className="text-[11px] text-[#57626c]">
                            {t.category}
                            {t.clientId ? ` · ${clientsById.get(t.clientId)?.name || t.clientId}` : ''}
                            {t.websiteId ? ` · ${websitesById.get(t.websiteId)?.domain || ''}` : ''}
                          </div>
                        </td>
                        <td className="px-3 py-2.5">
                          <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${priorityBadge(t.priority)}`}>
                            {t.priority}
                          </span>
                        </td>
                        <td className="px-3 py-2.5">
                          <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${statusBadge(t.status)}`}>
                            {t.status}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 text-[#57626c]">{t.source}</td>
                        <td className="px-3 py-2.5">
                          <div className={t.sla?.resolutionOverdue || t.sla?.responseOverdue ? 'font-bold text-rose-700' : 'text-[#2e2e2e]'}>
                            {t.sla ? `${fmtMins(t.sla.businessElapsedMinutes)} / ${fmtMins(t.sla.configuredResolutionMinutes)}` : '—'}
                          </div>
                          {t.sla?.resolutionOverdue && <div className="text-[10px] font-semibold text-rose-700">Target overdue</div>}
                        </td>
                        <td className="px-3 py-2.5 text-[#57626c]">{t.assignedAdmin || 'Unassigned'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* TICKET WORKSPACE PANEL */}
          {selectedTicket && (
            <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-4 space-y-4">
              <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <div className="text-xs font-bold text-[#00749c]">{selectedTicket.id}</div>
                  <h3 className="text-sm font-bold text-[#003b4f]">{selectedTicket.subject}</h3>
                  <p className="mt-1 text-xs text-[#57626c] whitespace-pre-wrap">{selectedTicket.description}</p>
                </div>
                <button type="button" onClick={() => setSelectedTicketId(null)} className="text-slate-400 hover:text-slate-700">
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* SLA summary */}
              {selectedTicket.sla && (
                <div className="rounded-lg bg-[#f7f9fa] p-3 text-[11px] space-y-1">
                  <div className="flex justify-between">
                    <span className="text-[#57626c]">Actual elapsed / Business elapsed</span>
                    <strong className="text-[#2e2e2e]">{fmtMins(selectedTicket.sla.actualElapsedMinutes)} / {fmtMins(selectedTicket.sla.businessElapsedMinutes)}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#57626c]">Configured internal target (Resp / Res)</span>
                    <strong className="text-[#2e2e2e]">{fmtMins(selectedTicket.sla.configuredFirstResponseMinutes)} / {fmtMins(selectedTicket.sla.configuredResolutionMinutes)}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#57626c]">Remaining (internal estimate)</span>
                    <strong className={selectedTicket.sla.resolutionOverdue ? 'text-rose-700' : 'text-emerald-700'}>
                      {fmtMins(selectedTicket.sla.resolutionRemainingMinutes)}
                    </strong>
                  </div>
                  <p className="text-[10px] text-[#57626c]">{selectedTicket.sla.waitingPausedNote} {selectedTicket.sla.disclaimer}</p>
                </div>
              )}

              {/* Quick Lifecycle Controls */}
              <div className="grid grid-cols-2 gap-2 text-xs">
                <select
                  value={selectedTicket.status}
                  onChange={(e) =>
                    void runAction(
                      `st-${selectedTicket.id}`,
                      () => onUpdateTicket(selectedTicket.id, { status: e.target.value }),
                      'Ticket status updated.'
                    )
                  }
                  className="rounded border border-slate-300 px-2 py-1.5"
                >
                  {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
                <select
                  value={selectedTicket.priority}
                  onChange={(e) =>
                    void runAction(
                      `pr-${selectedTicket.id}`,
                      () => onUpdateTicket(selectedTicket.id, { priority: e.target.value }),
                      'Priority updated.'
                    )
                  }
                  className="rounded border border-slate-300 px-2 py-1.5"
                >
                  {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
                <input
                  placeholder="Assign admin..."
                  defaultValue={selectedTicket.assignedAdmin || ''}
                  onBlur={(e) => {
                    const val = e.target.value.trim();
                    if (val !== (selectedTicket.assignedAdmin || '')) {
                      void runAction(
                        `asg-${selectedTicket.id}`,
                        () => onUpdateTicket(selectedTicket.id, { assignedAdmin: val || null }),
                        'Assignment updated.'
                      );
                    }
                  }}
                  className="rounded border border-slate-300 px-2 py-1.5 col-span-2"
                />
              </div>

              {/* Linked Care & Maintenance context */}
              {selectedTicket.websiteId && websitesById.get(selectedTicket.websiteId) && (
                <div className="rounded-lg border border-slate-200 p-2.5 text-[11px] space-y-1">
                  <div className="font-bold text-[#003b4f]">
                    Linked Site: {websitesById.get(selectedTicket.websiteId)!.name} ({websitesById.get(selectedTicket.websiteId)!.healthStatus})
                  </div>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      disabled={busyKey === `inc-${selectedTicket.id}`}
                      onClick={() =>
                        void runAction(
                          `inc-${selectedTicket.id}`,
                          async () => {
                            const incId = await onCreateIncidentFromTicket(selectedTicket.id);
                            setLocalMsg(`Created linked Care incident ${incId}.`);
                          }
                        )
                      }
                      className="inline-flex items-center gap-1 rounded border border-[#00749c]/40 px-2 py-1 font-semibold text-[#00749c] hover:bg-sky-50"
                    >
                      <Link2 className="h-3 w-3" /> Create Incident
                    </button>
                    <button
                      type="button"
                      disabled={busyKey === `tsk-${selectedTicket.id}`}
                      onClick={() =>
                        void runAction(
                          `tsk-${selectedTicket.id}`,
                          async () => {
                            const taskId = await onCreateTaskFromTicket(selectedTicket.id);
                            setLocalMsg(`Created linked Maintenance task ${taskId}.`);
                          }
                        )
                      }
                      className="inline-flex items-center gap-1 rounded border border-[#00749c]/40 px-2 py-1 font-semibold text-[#00749c] hover:bg-sky-50"
                    >
                      <Link2 className="h-3 w-3" /> Create Task
                    </button>
                  </div>
                  {(selectedTicket.relatedIncidentId || selectedTicket.relatedTaskId) && (
                    <div className="text-[10px] text-[#57626c]">
                      Incident: {selectedTicket.relatedIncidentId || '—'} · Task: {selectedTicket.relatedTaskId || '—'} (independent statuses)
                    </div>
                  )}
                </div>
              )}

              {/* Resolution & Archive */}
              <div className="space-y-2 border-t border-slate-100 pt-2">
                <textarea
                  rows={2}
                  placeholder="Resolution summary..."
                  value={resolutionDraft}
                  onChange={(e) => setResolutionDraft(e.target.value)}
                  className="w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs"
                />
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      void runAction(
                        `res-${selectedTicket.id}`,
                        () => onUpdateTicket(selectedTicket.id, { status: 'Resolved', resolutionSummary: resolutionDraft }),
                        'Ticket marked Resolved (linked incidents/tasks keep their own status).'
                      )
                    }
                    className="rounded bg-emerald-700 px-2.5 py-1 text-[11px] font-semibold text-white"
                  >
                    Resolve
                  </button>
                  {(selectedTicket.status === 'Resolved' || selectedTicket.status === 'Closed') && (
                    <button
                      type="button"
                      onClick={() =>
                        void runAction(
                          `reopen-${selectedTicket.id}`,
                          () => onUpdateTicket(selectedTicket.id, { status: 'Open' }),
                          'Ticket reopened.'
                        )
                      }
                      className="rounded border border-slate-300 px-2.5 py-1 text-[11px] font-semibold"
                    >
                      Reopen
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setConfirmArchiveId(selectedTicket.id)}
                    className="inline-flex items-center gap-1 rounded border border-slate-300 px-2.5 py-1 text-[11px] font-semibold"
                  >
                    {selectedTicket.archived ? <RotateCcw className="h-3 w-3" /> : <Archive className="h-3 w-3" />}
                    {selectedTicket.archived ? 'Restore' : 'Archive'}
                  </button>
                </div>
                {confirmArchiveId === selectedTicket.id && (
                  <div className="flex items-center justify-between gap-2 rounded bg-amber-50 p-2 text-[11px] text-amber-900">
                    <span>{selectedTicket.archived ? 'Restore' : 'Archive'} ticket (history kept)?</span>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmArchiveId(null);
                          void runAction(
                            `arch-${selectedTicket.id}`,
                            () => onArchiveTicket(selectedTicket.id, !selectedTicket.archived),
                            'Ticket archive status updated.'
                          );
                        }}
                        className="rounded bg-amber-700 px-2 py-0.5 font-semibold text-white"
                      >
                        Confirm
                      </button>
                      <button type="button" onClick={() => setConfirmArchiveId(null)} className="rounded border border-amber-400 px-2 py-0.5">Cancel</button>
                    </div>
                  </div>
                )}
              </div>

              {/* Add Timeline Entry */}
              <div className="space-y-2 border-t border-slate-100 pt-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#003b4f]">
                  <MessageSquare className="h-3.5 w-3.5 text-[#00749c]" /> Record Update / Note
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={entryType}
                    onChange={(e) => {
                      const t = e.target.value as SupportTimelineEntryType;
                      setEntryType(t);
                      if (t === 'client_message_record' || t === 'support_response_record') {
                        setEntryVisibility('client_communication_record');
                      } else {
                        setEntryVisibility('internal_only');
                      }
                    }}
                    className="rounded border border-slate-300 px-2 py-1 text-[11px]"
                  >
                    <option value="internal_note">Internal Note</option>
                    <option value="investigation_update">Investigation Update</option>
                    <option value="support_response_record">Support Response Record</option>
                    <option value="client_message_record">Client Message Record</option>
                  </select>
                  <select
                    value={entryVisibility}
                    onChange={(e) => setEntryVisibility(e.target.value as SupportEntryVisibility)}
                    className="rounded border border-slate-300 px-2 py-1 text-[11px]"
                  >
                    <option value="internal_only">Internal Only</option>
                    <option value="client_communication_record">Client Comm. Record (log only)</option>
                  </select>
                </div>
                <textarea
                  rows={2}
                  placeholder="Write update (no automatic external email/WhatsApp sent)..."
                  value={entryText}
                  onChange={(e) => setEntryText(e.target.value)}
                  className="w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs"
                />
                <button
                  type="button"
                  disabled={!entryText.trim() || busyKey === `ent-${selectedTicket.id}`}
                  onClick={() =>
                    void runAction(
                      `ent-${selectedTicket.id}`,
                      async () => {
                        await onAddEntry(selectedTicket.id, {
                          type: entryType,
                          visibility: entryVisibility,
                          message: entryText,
                        });
                        setEntryText('');
                      },
                      'Timeline entry recorded.'
                    )
                  }
                  className="rounded bg-[#003b4f] px-3 py-1.5 text-[11px] font-semibold text-white disabled:opacity-50"
                >
                  Save Entry
                </button>
              </div>

              {/* Timeline */}
              <div className="max-h-64 space-y-2 overflow-y-auto border-t border-slate-100 pt-2 text-[11px]">
                {selectedTicket.timeline.map((tl) => (
                  <div key={tl.id} className="rounded bg-[#f7f9fa] p-2">
                    <div className="flex flex-wrap justify-between gap-1 text-[10px] text-[#57626c]">
                      <strong className="text-[#003b4f]">{tl.type.replace(/_/g, ' ')} · {tl.actor}</strong>
                      <span>{fmtDate(tl.atIso)}</span>
                    </div>
                    <div className="mt-0.5 text-[#2e2e2e]">{tl.message}</div>
                    <span className="mt-0.5 inline-block text-[9px] font-semibold uppercase tracking-wide text-slate-500">
                      {tl.visibility === 'internal_only' ? 'Internal Only' : 'Client Communication Record (not auto-sent)'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 8. INTERNAL KNOWLEDGE BASE */}
      {subTab === 'kb' && snapshot && (
        <div className="space-y-4">
          <form onSubmit={handleCreateKb} className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
            <h3 className="text-sm font-bold text-[#003b4f]">Create Internal Knowledge Base Article (Private)</h3>
            <div className="grid gap-2.5 sm:grid-cols-3">
              <input required placeholder="Article title *" value={kbForm.title} onChange={(e) => setKbForm({ ...kbForm, title: e.target.value })} className="rounded-lg border border-slate-300 px-3 py-2 text-xs sm:col-span-2" />
              <select value={kbForm.status} onChange={(e) => setKbForm({ ...kbForm, status: e.target.value as SupportKbStatus })} className="rounded-lg border border-slate-300 px-3 py-2 text-xs">
                <option value="Draft">Draft</option>
                <option value="Published internally">Published internally</option>
                <option value="Archived">Archived</option>
              </select>
              <select value={kbForm.category} onChange={(e) => setKbForm({ ...kbForm, category: e.target.value as SupportTicketCategory })} className="rounded-lg border border-slate-300 px-3 py-2 text-xs">
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              <input placeholder="Tags (comma-separated)" value={kbForm.tags} onChange={(e) => setKbForm({ ...kbForm, tags: e.target.value })} className="rounded-lg border border-slate-300 px-3 py-2 text-xs sm:col-span-2" />
            </div>
            <textarea rows={2} placeholder="Problem description" value={kbForm.problemDescription} onChange={(e) => setKbForm({ ...kbForm, problemDescription: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs" />
            <textarea rows={2} placeholder="Troubleshooting steps (mark unverified steps clearly)" value={kbForm.troubleshootingSteps} onChange={(e) => setKbForm({ ...kbForm, troubleshootingSteps: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs" />
            <textarea rows={2} placeholder="Recommended resolution" value={kbForm.recommendedResolution} onChange={(e) => setKbForm({ ...kbForm, recommendedResolution: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs" />
            <button type="submit" disabled={busyKey === 'create-kb'} className="rounded-lg bg-[#00749c] px-4 py-2 text-xs font-semibold text-white">Save Article</button>
          </form>

          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
            <input placeholder="Search internal KB articles..." value={kbSearch} onChange={(e) => setKbSearch(e.target.value)} className="w-full max-w-xs rounded-lg border border-slate-300 px-3 py-1.5 text-xs" />
            <div className="grid gap-3 md:grid-cols-2">
              {snapshot.kbArticles
                .filter((k) => !kbSearch || `${k.title} ${k.category} ${k.tags.join(' ')} ${k.problemDescription}`.toLowerCase().includes(kbSearch.toLowerCase()))
                .map((k) => (
                  <div key={k.id} className="rounded-lg border border-slate-200 p-3 space-y-1.5 text-xs">
                    <div className="flex items-start justify-between gap-2">
                      <div className="font-bold text-[#003b4f]">{k.title}</div>
                      <select
                        value={k.status}
                        onChange={(e) =>
                          void runAction(`kb-${k.id}`, () => onUpdateKb(k.id, { status: e.target.value }), 'KB status updated.')
                        }
                        className="rounded border border-slate-300 px-2 py-0.5 text-[10px]"
                      >
                        <option value="Draft">Draft</option>
                        <option value="Published internally">Published internally</option>
                        <option value="Archived">Archived</option>
                      </select>
                    </div>
                    <div className="text-[11px] text-[#57626c]">{k.category} · {k.tags.join(', ') || 'No tags'}</div>
                    <p className="text-[11px] text-[#2e2e2e]">{k.problemDescription}</p>
                  </div>
                ))}
              {snapshot.kbArticles.length === 0 && <p className="text-xs text-[#57626c]">No internal KB articles yet.</p>}
            </div>
          </div>
        </div>
      )}

      {/* 9. ANALYTICS, AI & REPORTS */}
      {subTab === 'analytics' && snapshot && (
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3 print:hidden">
            <h3 className="text-sm font-bold text-[#003b4f]">Support Reports &amp; Exports</h3>
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
              <select value={rptType} onChange={(e) => setRptType(e.target.value as SupportReportType)} className="rounded-lg border border-slate-300 px-3 py-2 text-xs">
                <option value="daily">Daily Support Report</option>
                <option value="weekly">Weekly Support Report</option>
                <option value="monthly">Monthly Support Report</option>
                <option value="custom">Custom Date Range</option>
                <option value="client_internal">Client-Specific Internal</option>
                <option value="website_technical">Website Technical</option>
                <option value="priority_category">Priority &amp; Category</option>
                <option value="resolution_activity">Resolution Activity</option>
              </select>
              <select value={rptAudience} onChange={(e) => setRptAudience(e.target.value as SupportReportAudience)} className="rounded-lg border border-slate-300 px-3 py-2 text-xs">
                <option value="internal">Internal Report</option>
                <option value="client">Client-Facing (No Internal Notes)</option>
              </select>
              {(rptType === 'client_internal' || rptType === 'website_technical') && (
                <select value={rptSubjectId} onChange={(e) => setRptSubjectId(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-xs">
                  <option value="">Select subject...</option>
                  {(rptType === 'client_internal' ? careSnapshot?.clients || [] : careSnapshot?.websites || []).map((item) => (
                    <option key={item.id} value={item.id}>{item.name}</option>
                  ))}
                </select>
              )}
              {rptType === 'custom' && (
                <>
                  <input type="date" value={rptStart} onChange={(e) => setRptStart(e.target.value)} className="rounded border border-slate-300 px-2 py-1.5 text-xs" />
                  <input type="date" value={rptEnd} onChange={(e) => setRptEnd(e.target.value)} className="rounded border border-slate-300 px-2 py-1.5 text-xs" />
                </>
              )}
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() =>
                    void runAction('sup-rpt', async () => {
                      const r = await onGenerateReport({
                        reportType: rptType,
                        audience: rptAudience,
                        subjectId: rptSubjectId || undefined,
                        startDate: rptType === 'custom' ? rptStart : undefined,
                        endDate: rptType === 'custom' ? rptEnd : undefined,
                      });
                      setPreviewReport(r);
                    }, 'Support report generated.')
                  }
                  className="flex-1 rounded-lg bg-[#00749c] px-3 py-2 text-xs font-semibold text-white"
                >
                  Preview
                </button>
                <button
                  type="button"
                  onClick={() =>
                    void runAction('sup-csv', async () => {
                      const fn = await onExportReportCsv({
                        reportType: rptType,
                        audience: rptAudience,
                        subjectId: rptSubjectId || undefined,
                        startDate: rptType === 'custom' ? rptStart : undefined,
                        endDate: rptType === 'custom' ? rptEnd : undefined,
                      });
                      setLocalMsg(`Exported ${fn}.`);
                    })
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-2 text-xs font-semibold"
                >
                  <Download className="h-3.5 w-3.5" /> CSV
                </button>
              </div>
            </div>
          </div>

          {previewReport && (
            <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
              <div className="flex items-start justify-between gap-2 border-b border-slate-200 pb-3">
                <div>
                  <h4 className="text-base font-bold text-[#003b4f]">{previewReport.subjectLabel}</h4>
                  <p className="text-xs text-[#57626c]">{previewReport.audience === 'client' ? 'Client-Facing Summary' : 'Internal Operational Report'} · {previewReport.periodLabel}</p>
                  <p className="text-[11px] text-sky-800">{previewReport.privacyNotice}</p>
                </div>
                <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1 rounded border border-slate-300 px-2.5 py-1.5 text-xs font-semibold print:hidden">
                  <Printer className="h-3.5 w-3.5" /> Print / PDF
                </button>
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                {previewReport.sections.map((sec) => (
                  <div key={sec.id} className="rounded border border-slate-200 p-3 text-xs">
                    <h5 className="font-bold text-[#003b4f]">{sec.heading}</h5>
                    <div className="mt-2 space-y-1">
                      {sec.rows.map((r, i) => (
                        <div key={i} className="flex justify-between gap-2 border-t border-slate-100 pt-1 first:border-t-0 first:pt-0">
                          <span className="text-[#2e2e2e]">{r.label}</span>
                          <span className="font-semibold text-[#00749c]">{r.value}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* AI Support Intelligence */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3 print:hidden">
            <div>
              <h3 className="text-sm font-bold text-[#003b4f]">AI Support Intelligence (Human Confirmation Required)</h3>
              <p className="text-xs text-[#57626c]">
                Separates verified ticket evidence from interpretation. AI never closes tickets, changes priority, sends emails, or edits WordPress sites.
              </p>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              {snapshot.recommendations.map((rec) => (
                <div key={rec.id} className="rounded-lg border border-slate-200 p-3 space-y-2 text-xs">
                  <div className="font-bold text-[#003b4f]">{rec.title}</div>
                  <div className="rounded bg-emerald-50 p-2 text-[11px] text-emerald-900">
                    <strong>Verified Evidence:</strong> {rec.verifiedEvidence.join(' ')}
                  </div>
                  <div className="rounded bg-sky-50 p-2 text-[11px] text-sky-900">
                    <strong>Interpretation:</strong> {rec.aiInterpretation}
                  </div>
                  <p className="text-[11px] text-[#57626c]"><strong>Suggested Next Action:</strong> {rec.suggestedNextAction}</p>
                  <button
                    type="button"
                    disabled={rec.alreadyInQueue || busyKey === `sq-${rec.id}`}
                    onClick={() => void runAction(`sq-${rec.id}`, () => onQueueRecommendation(rec), 'Queued in AI Advisor approval queue (pending).')}
                    className="inline-flex items-center gap-1 rounded bg-[#003b4f] px-3 py-1.5 text-[11px] font-semibold text-white disabled:opacity-50"
                  >
                    <Sparkles className="h-3 w-3" />
                    {rec.alreadyInQueue ? 'Already Pending' : 'Queue for Human Approval'}
                  </button>
                </div>
              ))}
              {snapshot.recommendations.length === 0 && <p className="text-xs text-[#57626c]">No AI support recommendations currently triggered.</p>}
            </div>
          </div>
        </div>
      )}

      {/* 10. SLA & SUPPORT SETTINGS */}
      {subTab === 'settings' && activeSla && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
          <div>
            <h3 className="text-sm font-bold text-[#003b4f]">Configurable Internal SLA Tracking Settings</h3>
            <p className="text-xs text-[#57626c]">{activeSla.internalNotice}</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 text-xs">
            <label className="space-y-1">
              <span className="font-semibold text-[#2e2e2e]">Timezone</span>
              <input value={activeSla.timezone} onChange={(e) => setSlaDraft({ ...activeSla, timezone: e.target.value })} className="w-full rounded border border-slate-300 px-2.5 py-1.5" />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[#2e2e2e]">Business Start Hour</span>
              <input type="number" min={0} max={22} value={activeSla.businessStartHour} onChange={(e) => setSlaDraft({ ...activeSla, businessStartHour: Number(e.target.value) })} className="w-full rounded border border-slate-300 px-2.5 py-1.5" />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[#2e2e2e]">Business End Hour</span>
              <input type="number" min={1} max={24} value={activeSla.businessEndHour} onChange={(e) => setSlaDraft({ ...activeSla, businessEndHour: Number(e.target.value) })} className="w-full rounded border border-slate-300 px-2.5 py-1.5" />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[#2e2e2e]">Escalation Threshold (%)</span>
              <input type="number" min={10} max={100} value={activeSla.escalationThresholdPercent} onChange={(e) => setSlaDraft({ ...activeSla, escalationThresholdPercent: Number(e.target.value) })} className="w-full rounded border border-slate-300 px-2.5 py-1.5" />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[#2e2e2e]">Stale Ticket Hours</span>
              <input type="number" min={1} max={720} value={activeSla.staleTicketHours} onChange={(e) => setSlaDraft({ ...activeSla, staleTicketHours: Number(e.target.value) })} className="w-full rounded border border-slate-300 px-2.5 py-1.5" />
            </label>
            <label className="flex items-center gap-2 pt-5">
              <input type="checkbox" checked={activeSla.pauseOnWaitingClient} onChange={(e) => setSlaDraft({ ...activeSla, pauseOnWaitingClient: e.target.checked })} />
              <span className="font-semibold text-[#2e2e2e]">Pause on Waiting for Client</span>
            </label>
          </div>
          <div className="space-y-2">
            <div className="text-xs font-bold text-[#003b4f]">Priority Targets (Business Minutes)</div>
            <div className="grid gap-2 sm:grid-cols-5 text-xs">
              {PRIORITIES.map((p) => (
                <div key={p} className="rounded border border-slate-200 p-2 space-y-1">
                  <div className="font-bold">{p}</div>
                  <input
                    type="number"
                    min={5}
                    value={activeSla.priorityTargets[p].firstResponseMinutes}
                    onChange={(e) =>
                      setSlaDraft({
                        ...activeSla,
                        priorityTargets: {
                          ...activeSla.priorityTargets,
                          [p]: { ...activeSla.priorityTargets[p], firstResponseMinutes: Number(e.target.value) },
                        },
                      })
                    }
                    className="w-full rounded border border-slate-300 px-2 py-1"
                    title="First response target (min)"
                  />
                  <input
                    type="number"
                    min={15}
                    value={activeSla.priorityTargets[p].resolutionMinutes}
                    onChange={(e) =>
                      setSlaDraft({
                        ...activeSla,
                        priorityTargets: {
                          ...activeSla.priorityTargets,
                          [p]: { ...activeSla.priorityTargets[p], resolutionMinutes: Number(e.target.value) },
                        },
                      })
                    }
                    className="w-full rounded border border-slate-300 px-2 py-1"
                    title="Resolution target (min)"
                  />
                </div>
              ))}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="date"
              value={holidayInput}
              onChange={(e) => setHolidayInput(e.target.value)}
              className="rounded border border-slate-300 px-2 py-1 text-xs"
            />
            <button
              type="button"
              onClick={() => {
                if (!holidayInput || activeSla.nonWorkingDates.includes(holidayInput)) return;
                setSlaDraft({ ...activeSla, nonWorkingDates: [...activeSla.nonWorkingDates, holidayInput] });
                setHolidayInput('');
              }}
              className="rounded border border-slate-300 px-2.5 py-1 text-xs font-semibold"
            >
              Add Non-Working Date
            </button>
            <span className="text-[11px] text-[#57626c]">
              {activeSla.nonWorkingDates.length ? activeSla.nonWorkingDates.join(', ') : 'No non-working dates added'}
            </span>
          </div>
          <button
            type="button"
            disabled={busyKey === 'save-sla'}
            onClick={() =>
              void runAction('save-sla', async () => {
                await onSaveSla(activeSla);
                setSlaDraft(null);
              }, 'Internal SLA settings saved.')
            }
            className="rounded-lg bg-[#00749c] px-4 py-2 text-xs font-semibold text-white hover:bg-[#003b4f]"
          >
            Save SLA Settings
          </button>
        </div>
      )}
    </div>
  );
}
