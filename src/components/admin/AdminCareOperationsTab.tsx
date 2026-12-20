import { useMemo, useState, type FormEvent } from 'react';
import {
  Activity,
  AlertTriangle,
  Archive,
  Bell,
  CalendarClock,
  CheckCircle2,
  Database,
  Download,
  FileBarChart2,
  Globe,
  Info,
  Loader2,
  Plus,
  Printer,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Users,
  Wrench,
} from 'lucide-react';
import type {
  CareAiRecommendation,
  CareBackupEvidenceSource,
  CareBackupRecordDoc,
  CareBackupStatus,
  CareHealthStatus,
  CareIncidentStatus,
  CareIncidentType,
  CareMaintenanceFrequency,
  CareOperationsStoreSnapshot,
  CarePriority,
  CareReportAudience,
  CareReportPeriod,
  CareReportScope,
  CareSecurityIssueStatus,
  CareSecuritySeverity,
  CareServiceReportPayload,
  CareWebsiteType,
} from '../../types/careOperations';

type CareSubTab =
  | 'overview'
  | 'registry'
  | 'monitoring'
  | 'scheduler'
  | 'security_backups'
  | 'incidents'
  | 'reports'
  | 'automation';

interface AdminCareOperationsTabProps {
  snapshot: CareOperationsStoreSnapshot | null;
  loading: boolean;
  error: string | null;
  onRefresh: () => Promise<void>;
  onCreateClient: (input: Record<string, unknown>) => Promise<void>;
  onArchiveClient: (id: string, archived: boolean) => Promise<void>;
  onCreateWebsite: (input: Record<string, unknown>) => Promise<void>;
  onArchiveWebsite: (id: string, archived: boolean) => Promise<void>;
  onRunHealthCheck: (websiteId: string) => Promise<void>;
  onCreateTask: (input: Record<string, unknown>) => Promise<void>;
  onCompleteTask: (id: string, note: string) => Promise<void>;
  onRescheduleTask: (id: string, dueDateIso: string, reason: string) => Promise<void>;
  onCreateBackup: (input: Record<string, unknown>) => Promise<void>;
  onUpdateBackup: (id: string, input: Record<string, unknown>) => Promise<void>;
  onCreateSecurityIssue: (input: Record<string, unknown>) => Promise<void>;
  onUpdateSecurityIssue: (id: string, input: Record<string, unknown>) => Promise<void>;
  onCreateIncident: (input: Record<string, unknown>) => Promise<void>;
  onUpdateIncident: (id: string, input: Record<string, unknown>) => Promise<void>;
  onAddIncidentNote: (id: string, message: string, internalOnly: boolean) => Promise<void>;
  onGenerateReport: (params: {
    scope: CareReportScope;
    id: string;
    audience: CareReportAudience;
    period: CareReportPeriod;
    startDate?: string;
    endDate?: string;
  }) => Promise<CareServiceReportPayload>;
  onExportReportCsv: (params: {
    scope: CareReportScope;
    id: string;
    audience: CareReportAudience;
    period: CareReportPeriod;
    startDate?: string;
    endDate?: string;
  }) => Promise<string>;
  onRunAutomation: () => Promise<void>;
  onAcknowledgeReminder: (id: string) => Promise<void>;
  onQueueRecommendation: (rec: CareAiRecommendation) => Promise<void>;
}

const SUB_TABS: Array<{ id: CareSubTab; label: string; icon: typeof Activity }> = [
  { id: 'overview', label: 'Overview', icon: Activity },
  { id: 'registry', label: 'Clients & Sites', icon: Globe },
  { id: 'monitoring', label: 'Health Checks', icon: RefreshCw },
  { id: 'scheduler', label: 'Scheduler', icon: CalendarClock },
  { id: 'security_backups', label: 'Security & Backups', icon: ShieldCheck },
  { id: 'incidents', label: 'Incidents', icon: ShieldAlert },
  { id: 'reports', label: 'Service Reports', icon: FileBarChart2 },
  { id: 'automation', label: 'Automation & AI', icon: Sparkles },
];

function statusBadge(status: CareHealthStatus): string {
  switch (status) {
    case 'Healthy':
      return 'bg-emerald-50 text-emerald-800 border-emerald-200';
    case 'Needs Attention':
    case 'Maintenance Due':
      return 'bg-amber-50 text-amber-800 border-amber-200';
    case 'Critical':
      return 'bg-rose-50 text-rose-800 border-rose-200';
    case 'Monitoring Unavailable':
      return 'bg-slate-100 text-slate-700 border-slate-300';
    default:
      return 'bg-sky-50 text-sky-800 border-sky-200';
  }
}

function severityBadge(sev: CareSecuritySeverity | CarePriority): string {
  const s = sev.toLowerCase();
  if (s === 'critical') return 'bg-rose-50 text-rose-800 border-rose-200';
  if (s === 'high') return 'bg-orange-50 text-orange-800 border-orange-200';
  if (s === 'medium') return 'bg-amber-50 text-amber-800 border-amber-200';
  if (s === 'low') return 'bg-sky-50 text-sky-800 border-sky-200';
  return 'bg-slate-100 text-slate-700 border-slate-200';
}

function backupSourceLabel(src: CareBackupEvidenceSource): string {
  if (src === 'independently_verified') return 'Independently Verified';
  if (src === 'provider_reported') return 'Provider-Reported';
  return 'Manually Recorded';
}

function fmtDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  return iso.slice(0, 16).replace('T', ' ');
}

export function AdminCareOperationsTab({
  snapshot,
  loading,
  error,
  onRefresh,
  onCreateClient,
  onArchiveClient,
  onCreateWebsite,
  onArchiveWebsite,
  onRunHealthCheck,
  onCreateTask,
  onCompleteTask,
  onRescheduleTask,
  onCreateBackup,
  onUpdateBackup,
  onCreateSecurityIssue,
  onUpdateSecurityIssue,
  onCreateIncident,
  onUpdateIncident,
  onAddIncidentNote,
  onGenerateReport,
  onExportReportCsv,
  onRunAutomation,
  onAcknowledgeReminder,
  onQueueRecommendation,
}: AdminCareOperationsTabProps) {
  const [subTab, setSubTab] = useState<CareSubTab>('overview');
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [localMsg, setLocalMsg] = useState<string | null>(null);
  const [localErr, setLocalErr] = useState<string | null>(null);

  // Overview filters
  const [ovStatus, setOvStatus] = useState<string>('all');
  const [ovClient, setOvClient] = useState<string>('all');
  const [ovPriority, setOvPriority] = useState<string>('all');

  // Registry filters & forms
  const [regSearch, setRegSearch] = useState('');
  const [showArchived, setShowArchived] = useState(false);
  const [confirmArchive, setConfirmArchive] = useState<{ type: 'client' | 'website'; id: string; archived: boolean } | null>(null);

  const [clientForm, setClientForm] = useState({
    name: '',
    companyName: '',
    primaryContactName: '',
    primaryContactEmail: '',
    subscriptionStatus: 'active',
    maintenancePlanId: 'plan-standard-maintenance',
    internalNotes: '',
  });
  const [siteForm, setSiteForm] = useState({
    clientId: '',
    name: '',
    url: '',
    websiteType: 'wordpress_business' as CareWebsiteType,
    maintenancePlanId: 'plan-standard-maintenance',
    hostingProvider: '',
    priority: 'medium' as CarePriority,
    wordpressVersionNote: '',
    phpVersionNote: '',
    internalNotes: '',
  });

  // Scheduler forms
  const [taskFilter, setTaskFilter] = useState<string>('all');
  const [taskForm, setTaskForm] = useState({
    websiteId: '',
    title: '',
    frequency: 'monthly' as CareMaintenanceFrequency,
    priority: 'medium' as CarePriority,
    dueDate: new Date(Date.now() + 7 * 86_400_000).toISOString().slice(0, 10),
    description: '',
    clientVisibleSummary: '',
    internalNotes: '',
  });
  const [rescheduleId, setRescheduleId] = useState<string | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [rescheduleReason, setRescheduleReason] = useState('');

  // Backups & Security forms
  const [backupForm, setBackupForm] = useState({
    websiteId: '',
    backupDate: new Date().toISOString().slice(0, 10),
    status: 'Pending Verification' as CareBackupStatus,
    evidenceSource: 'manual_record' as CareBackupEvidenceSource,
    backupType: 'full' as CareBackupRecordDoc['backupType'],
    storageLocationRef: '',
    clientVisibleNote: '',
    internalNotes: '',
  });
  const [secForm, setSecForm] = useState({
    websiteId: '',
    title: '',
    severity: 'Medium' as CareSecuritySeverity,
    evidenceSource: 'Manual review',
    description: '',
    remediationNote: '',
    internalNotes: '',
  });

  // Incident forms
  const [incFilter, setIncFilter] = useState<string>('open');
  const [incForm, setIncForm] = useState({
    websiteId: '',
    title: '',
    type: 'other' as CareIncidentType,
    severity: 'Medium' as CareSecuritySeverity,
    priority: 'medium' as CarePriority,
    description: '',
    relatedTaskId: '',
  });
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});

  // Reports
  const [reportScope, setReportScope] = useState<CareReportScope>('website');
  const [reportSubjectId, setReportSubjectId] = useState('');
  const [reportAudience, setReportAudience] = useState<CareReportAudience>('internal');
  const [reportPeriod, setReportPeriod] = useState<CareReportPeriod>('30d');
  const [reportStart, setReportStart] = useState('');
  const [reportEnd, setReportEnd] = useState('');
  const [generatedReport, setGeneratedReport] = useState<CareServiceReportPayload | null>(null);

  const clientsById = useMemo(
    () => new Map((snapshot?.clients || []).map((c) => [c.id, c])),
    [snapshot?.clients]
  );
  const websitesById = useMemo(
    () => new Map((snapshot?.websites || []).map((w) => [w.id, w])),
    [snapshot?.websites]
  );
  const plansById = useMemo(
    () => new Map((snapshot?.plans || []).map((p) => [p.id, p])),
    [snapshot?.plans]
  );

  const activeClients = useMemo(
    () => (snapshot?.clients || []).filter((c) => !c.archived),
    [snapshot?.clients]
  );
  const activeWebsites = useMemo(
    () => (snapshot?.websites || []).filter((w) => !w.archived),
    [snapshot?.websites]
  );

  const runAction = async (key: string, fn: () => Promise<void>, okMsg?: string) => {
    setBusyKey(key);
    setLocalErr(null);
    setLocalMsg(null);
    try {
      await fn();
      if (okMsg) setLocalMsg(okMsg);
    } catch (err) {
      setLocalErr(err instanceof Error ? err.message : 'Operation failed.');
    } finally {
      setBusyKey(null);
    }
  };

  if (loading && !snapshot) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-12 text-center">
        <Loader2 className="mx-auto h-7 w-7 animate-spin text-[#00749c]" />
        <p className="mt-3 text-sm font-medium text-[#57626c]">
          Loading WordPress Care &amp; Maintenance Operations Centre...
        </p>
      </div>
    );
  }

  const metrics = snapshot?.summary.metrics;
  const filteredOverviewSites = activeWebsites.filter((w) => {
    if (ovStatus !== 'all' && w.healthStatus !== ovStatus) return false;
    if (ovClient !== 'all' && w.clientId !== ovClient) return false;
    if (ovPriority !== 'all' && w.priority !== ovPriority) return false;
    return true;
  });

  const handleClientSubmit = (e: FormEvent) => {
    e.preventDefault();
    void runAction(
      'create-client',
      async () => {
        await onCreateClient(clientForm);
        setClientForm({
          name: '',
          companyName: '',
          primaryContactName: '',
          primaryContactEmail: '',
          subscriptionStatus: 'active',
          maintenancePlanId: 'plan-standard-maintenance',
          internalNotes: '',
        });
      },
      'Maintenance client registered.'
    );
  };

  const handleWebsiteSubmit = (e: FormEvent) => {
    e.preventDefault();
    const targetClientId = siteForm.clientId || activeClients[0]?.id || '';
    void runAction(
      'create-website',
      async () => {
        await onCreateWebsite({ ...siteForm, clientId: targetClientId });
        setSiteForm({
          clientId: targetClientId,
          name: '',
          url: '',
          websiteType: 'wordpress_business',
          maintenancePlanId: 'plan-standard-maintenance',
          hostingProvider: '',
          priority: 'medium',
          wordpressVersionNote: '',
          phpVersionNote: '',
          internalNotes: '',
        });
      },
      'WordPress website registered.'
    );
  };

  const handleTaskSubmit = (e: FormEvent) => {
    e.preventDefault();
    const websiteId = taskForm.websiteId || activeWebsites[0]?.id || '';
    void runAction(
      'create-task',
      async () => {
        await onCreateTask({
          websiteId,
          title: taskForm.title,
          frequency: taskForm.frequency,
          priority: taskForm.priority,
          dueDateIso: `${taskForm.dueDate}T09:00:00.000Z`,
          description: taskForm.description,
          clientVisibleSummary: taskForm.clientVisibleSummary,
          internalNotes: taskForm.internalNotes,
        });
        setTaskForm((prev) => ({
          ...prev,
          title: '',
          description: '',
          clientVisibleSummary: '',
          internalNotes: '',
        }));
      },
      'Maintenance task scheduled.'
    );
  };

  const handleBackupSubmit = (e: FormEvent) => {
    e.preventDefault();
    const websiteId = backupForm.websiteId || activeWebsites[0]?.id || '';
    void runAction(
      'create-backup',
      async () => {
        await onCreateBackup({
          websiteId,
          backupDateIso: `${backupForm.backupDate}T02:00:00.000Z`,
          status: backupForm.status,
          evidenceSource: backupForm.evidenceSource,
          backupType: backupForm.backupType,
          storageLocationRef: backupForm.storageLocationRef,
          clientVisibleNote: backupForm.clientVisibleNote,
          internalNotes: backupForm.internalNotes,
        });
        setBackupForm((prev) => ({
          ...prev,
          storageLocationRef: '',
          clientVisibleNote: '',
          internalNotes: '',
        }));
      },
      'Backup record logged.'
    );
  };

  const handleSecSubmit = (e: FormEvent) => {
    e.preventDefault();
    const websiteId = secForm.websiteId || activeWebsites[0]?.id || '';
    void runAction(
      'create-sec',
      async () => {
        await onCreateSecurityIssue({ ...secForm, websiteId });
        setSecForm((prev) => ({
          ...prev,
          title: '',
          description: '',
          remediationNote: '',
          internalNotes: '',
        }));
      },
      'Security issue logged.'
    );
  };

  const handleIncidentSubmit = (e: FormEvent) => {
    e.preventDefault();
    const websiteId = incForm.websiteId || activeWebsites[0]?.id || '';
    void runAction(
      'create-inc',
      async () => {
        await onCreateIncident({
          ...incForm,
          websiteId,
          relatedTaskId: incForm.relatedTaskId || undefined,
        });
        setIncForm((prev) => ({
          ...prev,
          title: '',
          description: '',
          relatedTaskId: '',
        }));
      },
      'Incident record created.'
    );
  };

  const effectiveReportSubjectId =
    reportSubjectId ||
    (reportScope === 'website' ? activeWebsites[0]?.id || '' : activeClients[0]?.id || '');

  const handleGenerateReport = () => {
    if (!effectiveReportSubjectId) {
      setLocalErr('Select a registered client or website before generating a report.');
      return;
    }
    void runAction('gen-report', async () => {
      const rpt = await onGenerateReport({
        scope: reportScope,
        id: effectiveReportSubjectId,
        audience: reportAudience,
        period: reportPeriod,
        startDate: reportPeriod === 'custom' ? reportStart : undefined,
        endDate: reportPeriod === 'custom' ? reportEnd : undefined,
      });
      setGeneratedReport(rpt);
    }, 'Service delivery report generated.');
  };

  const handleExportCsv = () => {
    if (!effectiveReportSubjectId) {
      setLocalErr('Select a registered client or website before exporting CSV.');
      return;
    }
    void runAction('csv-report', async () => {
      const filename = await onExportReportCsv({
        scope: reportScope,
        id: effectiveReportSubjectId,
        audience: reportAudience,
        period: reportPeriod,
        startDate: reportPeriod === 'custom' ? reportStart : undefined,
        endDate: reportPeriod === 'custom' ? reportEnd : undefined,
      });
      setLocalMsg(`Exported ${filename}.`);
    });
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs print:hidden">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex items-center gap-2 text-[#00749c]">
              <Wrench className="h-5 w-5" />
              <h2 className="text-lg font-bold tracking-tight text-[#003b4f]">
                WordPress Care &amp; Maintenance Operations Centre
              </h2>
            </div>
            <p className="mt-1 text-sm text-[#57626c]">
              Client registry, safe read-only HTTP/TLS checks, maintenance scheduling, backup &amp; security records, incidents, service delivery reports, and internal reminders.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void runAction('refresh', onRefresh, 'Care operations refreshed.')}
              disabled={busyKey === 'refresh'}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-[#2e2e2e] hover:bg-slate-50 disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${busyKey === 'refresh' ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <button
              type="button"
              onClick={() => void runAction('auto-run', onRunAutomation, 'Internal reminder check complete.')}
              disabled={busyKey === 'auto-run'}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#00749c] px-3 py-2 text-xs font-semibold text-white hover:bg-[#003b4f] disabled:opacity-60"
            >
              <Bell className="h-3.5 w-3.5" />
              Run Reminder Check
            </button>
          </div>
        </div>

        {/* Sub-tab nav */}
        <div className="mt-4 flex flex-wrap gap-1.5 border-t border-slate-100 pt-3">
          {SUB_TABS.map((t) => {
            const Icon = t.icon;
            const active = subTab === t.id;
            const badge =
              t.id === 'automation' && (metrics?.activeReminders ?? 0) > 0
                ? metrics?.activeReminders
                : t.id === 'incidents' && (metrics?.openIncidents ?? 0) > 0
                  ? metrics?.openIncidents
                  : t.id === 'scheduler' && (metrics?.overdueTasks ?? 0) > 0
                    ? metrics?.overdueTasks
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
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                      active ? 'bg-[#00b2d4] text-[#003b4f]' : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Feedback Banners */}
      {(error || localErr) && (
        <div className="flex items-start justify-between gap-3 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 print:hidden">
          <div className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{localErr || error}</span>
          </div>
          <button type="button" onClick={() => setLocalErr(null)} className="text-xs font-semibold underline">
            Dismiss
          </button>
        </div>
      )}
      {localMsg && (
        <div className="flex items-start justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 print:hidden">
          <div className="flex items-start gap-2">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{localMsg}</span>
          </div>
          <button type="button" onClick={() => setLocalMsg(null)} className="text-xs font-semibold underline">
            Dismiss
          </button>
        </div>
      )}

      {/* 1. OPERATIONS OVERVIEW */}
      {subTab === 'overview' && metrics && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {[
              { label: 'Active Clients', value: metrics.activeClients, tone: 'text-[#003b4f]' },
              { label: 'Active Websites', value: metrics.activeWebsites, tone: 'text-[#00749c]' },
              { label: 'Healthy Sites', value: metrics.healthyWebsites, tone: 'text-emerald-700' },
              { label: 'Attention / Due', value: metrics.needsAttentionWebsites, tone: 'text-amber-700' },
              { label: 'Critical Sites', value: metrics.criticalWebsites, tone: 'text-rose-700' },
              { label: 'Not Yet Checked', value: metrics.notYetCheckedWebsites, tone: 'text-slate-600' },
              { label: 'Overdue Tasks', value: metrics.overdueTasks, tone: 'text-rose-700' },
              { label: 'Upcoming Tasks', value: metrics.upcomingTasks, tone: 'text-[#00749c]' },
              { label: 'Completed Tasks', value: metrics.completedTasks, tone: 'text-emerald-700' },
              { label: 'Open Incidents', value: metrics.openIncidents, tone: 'text-amber-700' },
              { label: 'Verified Backups', value: metrics.verifiedBackups, tone: 'text-emerald-700' },
              { label: 'Open Security Issues', value: metrics.openSecurityIssues, tone: 'text-rose-700' },
            ].map((card) => (
              <div key={card.label} className="rounded-xl border border-slate-200 bg-white p-3.5">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-[#57626c]">
                  {card.label}
                </p>
                <p className={`mt-1 text-2xl font-bold tabular-nums ${card.tone}`}>{card.value}</p>
              </div>
            ))}
          </div>

          <div className="grid gap-3 md:grid-cols-3">
            <div className="rounded-lg border border-sky-200 bg-sky-50/70 p-3 text-xs text-sky-900">
              <strong className="font-semibold">Monitoring scope:</strong> {snapshot?.summary.monitoringNotice}
            </div>
            <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-900">
              <strong className="font-semibold">Backup notice:</strong> {snapshot?.summary.backupNotice}
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-800">
              <strong className="font-semibold">Security notice:</strong> {snapshot?.summary.securityNotice}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[#003b4f]">Registered Websites Status Board</h3>
              <div className="flex flex-wrap gap-2">
                <select
                  value={ovStatus}
                  onChange={(e) => setOvStatus(e.target.value)}
                  className="rounded-md border border-slate-300 px-2 py-1 text-xs"
                >
                  <option value="all">All Statuses</option>
                  {['Healthy', 'Needs Attention', 'Maintenance Due', 'Critical', 'Monitoring Unavailable', 'Not Yet Checked'].map((st) => (
                    <option key={st} value={st}>{st}</option>
                  ))}
                </select>
                <select
                  value={ovClient}
                  onChange={(e) => setOvClient(e.target.value)}
                  className="rounded-md border border-slate-300 px-2 py-1 text-xs"
                >
                  <option value="all">All Clients</option>
                  {activeClients.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
                <select
                  value={ovPriority}
                  onChange={(e) => setOvPriority(e.target.value)}
                  className="rounded-md border border-slate-300 px-2 py-1 text-xs"
                >
                  <option value="all">All Priorities</option>
                  <option value="critical">Critical</option>
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </select>
              </div>
            </div>

            {filteredOverviewSites.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-300 bg-[#f7f9fa] p-6 text-center text-sm text-[#57626c]">
                No registered websites match the current filter. Add your first client and website in{' '}
                <button type="button" onClick={() => setSubTab('registry')} className="font-semibold text-[#00749c] underline">
                  Clients &amp; Sites
                </button>
                .
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 bg-[#f7f9fa] text-[11px] uppercase tracking-wide text-[#57626c]">
                    <tr>
                      <th className="px-3 py-2">Website</th>
                      <th className="px-3 py-2">Client</th>
                      <th className="px-3 py-2">Status</th>
                      <th className="px-3 py-2">Priority</th>
                      <th className="px-3 py-2">Last Check</th>
                      <th className="px-3 py-2">SSL</th>
                      <th className="px-3 py-2 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredOverviewSites.map((w) => (
                      <tr key={w.id} className="hover:bg-slate-50/70">
                        <td className="px-3 py-2.5">
                          <div className="font-semibold text-[#2e2e2e]">{w.name}</div>
                          <div className="text-[11px] text-[#57626c]">{w.domain}</div>
                        </td>
                        <td className="px-3 py-2.5 text-[#57626c]">
                          {clientsById.get(w.clientId)?.name || 'Unknown'}
                        </td>
                        <td className="px-3 py-2.5">
                          <span className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-semibold ${statusBadge(w.healthStatus)}`}>
                            {w.healthStatus}
                          </span>
                        </td>
                        <td className="px-3 py-2.5">
                          <span className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-semibold capitalize ${severityBadge(w.priority)}`}>
                            {w.priority}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 text-[#57626c]">
                          {fmtDate(w.lastCheckedAtIso)}
                          {w.lastHttpStatus ? ` · HTTP ${w.lastHttpStatus}` : ''}
                        </td>
                        <td className="px-3 py-2.5 text-[#57626c]">
                          {w.lastSslValid === null
                            ? 'Not checked'
                            : w.lastSslValid
                              ? `Valid (${w.lastSslDaysRemaining ?? '?'}d)`
                              : 'Attention'}
                        </td>
                        <td className="px-3 py-2.5 text-right">
                          <button
                            type="button"
                            disabled={busyKey === `check-${w.id}`}
                            onClick={() =>
                              void runAction(
                                `check-${w.id}`,
                                () => onRunHealthCheck(w.id),
                                `Read-only health check recorded for ${w.domain}.`
                              )
                            }
                            className="inline-flex items-center gap-1 rounded-md border border-[#00749c]/40 bg-white px-2 py-1 text-[11px] font-semibold text-[#00749c] hover:bg-[#00749c]/5 disabled:opacity-50"
                          >
                            {busyKey === `check-${w.id}` ? <Loader2 className="h-3 w-3 animate-spin" /> : <RefreshCw className="h-3 w-3" />}
                            Check
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2. CLIENT & WEBSITE REGISTRY */}
      {subTab === 'registry' && snapshot && (
        <div className="space-y-4">
          <div className="grid gap-4 lg:grid-cols-2">
            {/* Add Client */}
            <form onSubmit={handleClientSubmit} className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
              <div className="flex items-center gap-2 text-sm font-bold text-[#003b4f]">
                <Users className="h-4 w-4 text-[#00749c]" />
                Register Maintenance Client
              </div>
              <div className="grid gap-2.5 sm:grid-cols-2">
                <input
                  required
                  placeholder="Client name *"
                  value={clientForm.name}
                  onChange={(e) => setClientForm({ ...clientForm, name: e.target.value })}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
                <input
                  placeholder="Company / organisation"
                  value={clientForm.companyName}
                  onChange={(e) => setClientForm({ ...clientForm, companyName: e.target.value })}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
                <input
                  placeholder="Primary contact name"
                  value={clientForm.primaryContactName}
                  onChange={(e) => setClientForm({ ...clientForm, primaryContactName: e.target.value })}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
                <input
                  type="email"
                  placeholder="Contact email"
                  value={clientForm.primaryContactEmail}
                  onChange={(e) => setClientForm({ ...clientForm, primaryContactEmail: e.target.value })}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
                <select
                  value={clientForm.maintenancePlanId}
                  onChange={(e) => setClientForm({ ...clientForm, maintenancePlanId: e.target.value })}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                >
                  {snapshot.plans.map((p) => (
                    <option key={p.id} value={p.id}>{p.label}</option>
                  ))}
                </select>
                <select
                  value={clientForm.subscriptionStatus}
                  onChange={(e) => setClientForm({ ...clientForm, subscriptionStatus: e.target.value })}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                >
                  <option value="active">Active</option>
                  <option value="onboarding">Onboarding</option>
                  <option value="paused">Paused</option>
                </select>
              </div>
              <textarea
                rows={2}
                placeholder="Internal notes (never included in client-facing reports)"
                value={clientForm.internalNotes}
                onChange={(e) => setClientForm({ ...clientForm, internalNotes: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
              <button
                type="submit"
                disabled={busyKey === 'create-client'}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#00749c] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#003b4f] disabled:opacity-60"
              >
                <Plus className="h-3.5 w-3.5" /> Add Client
              </button>
            </form>

            {/* Add Website */}
            <form onSubmit={handleWebsiteSubmit} className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
              <div className="flex items-center gap-2 text-sm font-bold text-[#003b4f]">
                <Globe className="h-4 w-4 text-[#00749c]" />
                Register WordPress Website
              </div>
              <div className="grid gap-2.5 sm:grid-cols-2">
                <select
                  required
                  value={siteForm.clientId || activeClients[0]?.id || ''}
                  onChange={(e) => setSiteForm({ ...siteForm, clientId: e.target.value })}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                >
                  <option value="">Select client *</option>
                  {activeClients.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
                <input
                  required
                  placeholder="Website label *"
                  value={siteForm.name}
                  onChange={(e) => setSiteForm({ ...siteForm, name: e.target.value })}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
                <input
                  required
                  placeholder="https://example.co.uk *"
                  value={siteForm.url}
                  onChange={(e) => setSiteForm({ ...siteForm, url: e.target.value })}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-xs sm:col-span-2"
                />
                <select
                  value={siteForm.websiteType}
                  onChange={(e) => setSiteForm({ ...siteForm, websiteType: e.target.value as CareWebsiteType })}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                >
                  <option value="wordpress_business">WordPress Business</option>
                  <option value="woocommerce_store">WooCommerce Store</option>
                  <option value="wordpress_blog">WordPress Blog</option>
                  <option value="landing_page">Landing Page</option>
                  <option value="other_wordpress">Other WordPress</option>
                </select>
                <select
                  value={siteForm.priority}
                  onChange={(e) => setSiteForm({ ...siteForm, priority: e.target.value as CarePriority })}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                >
                  <option value="low">Low Priority</option>
                  <option value="medium">Medium Priority</option>
                  <option value="high">High Priority</option>
                  <option value="critical">Critical Priority</option>
                </select>
                <input
                  placeholder="Hosting provider (optional)"
                  value={siteForm.hostingProvider}
                  onChange={(e) => setSiteForm({ ...siteForm, hostingProvider: e.target.value })}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
                <input
                  placeholder="WP / PHP note (optional)"
                  value={siteForm.wordpressVersionNote}
                  onChange={(e) => setSiteForm({ ...siteForm, wordpressVersionNote: e.target.value })}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
              <button
                type="submit"
                disabled={busyKey === 'create-website' || activeClients.length === 0}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#00749c] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#003b4f] disabled:opacity-60"
              >
                <Plus className="h-3.5 w-3.5" /> Register Website
              </button>
              {activeClients.length === 0 && (
                <p className="text-[11px] text-amber-700">Create a client first before linking a website.</p>
              )}
            </form>
          </div>

          {/* Search & Lists */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <input
                placeholder="Search clients or domains..."
                value={regSearch}
                onChange={(e) => setRegSearch(e.target.value)}
                className="w-full max-w-xs rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
              />
              <label className="inline-flex items-center gap-2 text-xs text-[#57626c]">
                <input
                  type="checkbox"
                  checked={showArchived}
                  onChange={(e) => setShowArchived(e.target.checked)}
                />
                Show archived records
              </label>
            </div>

            {confirmArchive && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                <span>
                  {confirmArchive.archived ? 'Archive' : 'Restore'} this {confirmArchive.type}? All historical checks, tasks, and reports are preserved.
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const c = confirmArchive;
                      setConfirmArchive(null);
                      void runAction(
                        `arch-${c.id}`,
                        () =>
                          c.type === 'client'
                            ? onArchiveClient(c.id, c.archived)
                            : onArchiveWebsite(c.id, c.archived),
                        `${c.type} ${c.archived ? 'archived' : 'restored'} (history preserved).`
                      );
                    }}
                    className="rounded bg-amber-700 px-2.5 py-1 font-semibold text-white"
                  >
                    Confirm
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmArchive(null)}
                    className="rounded border border-amber-400 px-2.5 py-1 font-semibold"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            <div className="grid gap-4 lg:grid-cols-2">
              <div>
                <h4 className="mb-2 text-xs font-bold uppercase tracking-wide text-[#57626c]">
                  Clients ({snapshot.clients.filter((c) => showArchived || !c.archived).length})
                </h4>
                <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
                  {snapshot.clients
                    .filter((c) => (showArchived || !c.archived))
                    .filter((c) =>
                      !regSearch ||
                      `${c.name} ${c.companyName} ${c.primaryContactEmail}`
                        .toLowerCase()
                        .includes(regSearch.toLowerCase())
                    )
                    .map((c) => (
                      <div key={c.id} className="flex items-center justify-between gap-2 p-3 text-xs">
                        <div>
                          <div className="font-semibold text-[#2e2e2e]">
                            {c.name} {c.archived && <span className="text-[10px] text-slate-500">(archived)</span>}
                          </div>
                          <div className="text-[11px] text-[#57626c]">
                            {c.companyName || '—'} · {plansById.get(c.maintenancePlanId)?.label || 'Custom'} · {c.subscriptionStatus}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setConfirmArchive({ type: 'client', id: c.id, archived: !c.archived })}
                          className="inline-flex items-center gap-1 rounded border border-slate-300 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                        >
                          {c.archived ? <RotateCcw className="h-3 w-3" /> : <Archive className="h-3 w-3" />}
                          {c.archived ? 'Restore' : 'Archive'}
                        </button>
                      </div>
                    ))}
                </div>
              </div>
              <div>
                <h4 className="mb-2 text-xs font-bold uppercase tracking-wide text-[#57626c]">
                  Websites ({snapshot.websites.filter((w) => showArchived || !w.archived).length})
                </h4>
                <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
                  {snapshot.websites
                    .filter((w) => (showArchived || !w.archived))
                    .filter((w) =>
                      !regSearch ||
                      `${w.name} ${w.domain} ${w.url}`
                        .toLowerCase()
                        .includes(regSearch.toLowerCase())
                    )
                    .map((w) => (
                      <div key={w.id} className="flex items-center justify-between gap-2 p-3 text-xs">
                        <div>
                          <div className="font-semibold text-[#2e2e2e]">
                            {w.name} {w.archived && <span className="text-[10px] text-slate-500">(archived)</span>}
                          </div>
                          <div className="text-[11px] text-[#57626c]">
                            {w.domain} · {clientsById.get(w.clientId)?.name || 'Unlinked'}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setConfirmArchive({ type: 'website', id: w.id, archived: !w.archived })}
                          className="inline-flex items-center gap-1 rounded border border-slate-300 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                        >
                          {w.archived ? <RotateCcw className="h-3 w-3" /> : <Archive className="h-3 w-3" />}
                          {w.archived ? 'Restore' : 'Archive'}
                        </button>
                      </div>
                    ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 3. WEBSITE HEALTH MONITORING */}
      {subTab === 'monitoring' && snapshot && (
        <div className="space-y-4">
          <div className="flex items-start gap-2 rounded-lg border border-sky-200 bg-sky-50 px-4 py-3 text-xs text-sky-900">
            <Info className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{snapshot.summary.monitoringNotice}</span>
          </div>

          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {activeWebsites.map((w) => (
              <div key={w.id} className="rounded-xl border border-slate-200 bg-white p-4 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-sm font-bold text-[#003b4f]">{w.name}</div>
                    <div className="text-[11px] text-[#57626c]">{w.url}</div>
                  </div>
                  <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${statusBadge(w.healthStatus)}`}>
                    {w.healthStatus}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-[11px] text-[#57626c]">
                  <div>HTTP: <strong className="text-[#2e2e2e]">{w.lastHttpStatus ?? '—'}</strong></div>
                  <div>Latency: <strong className="text-[#2e2e2e]">{w.lastResponseTimeMs ? `${w.lastResponseTimeMs} ms` : '—'}</strong></div>
                  <div>SSL: <strong className="text-[#2e2e2e]">{w.lastSslValid === null ? '—' : w.lastSslValid ? `Valid (${w.lastSslDaysRemaining ?? '?'}d)` : 'Warning'}</strong></div>
                  <div>Checked: <strong className="text-[#2e2e2e]">{w.lastCheckedAtIso ? w.lastCheckedAtIso.slice(0, 10) : 'Never'}</strong></div>
                </div>
                <p className="text-[11px] text-[#57626c]">{w.lastCheckNote}</p>
                <button
                  type="button"
                  disabled={busyKey === `mon-${w.id}`}
                  onClick={() =>
                    void runAction(
                      `mon-${w.id}`,
                      () => onRunHealthCheck(w.id),
                      `Safe read-only health check recorded for ${w.domain}.`
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#00749c] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#003b4f] disabled:opacity-60"
                >
                  {busyKey === `mon-${w.id}` ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
                  Run Safe Health Check
                </button>
              </div>
            ))}
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <h3 className="mb-3 text-sm font-bold text-[#003b4f]">
              Monitoring Check History ({snapshot.checks.length})
            </h3>
            {snapshot.checks.length === 0 ? (
              <p className="text-xs text-[#57626c]">No read-only checks have been run yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 bg-[#f7f9fa] text-[11px] uppercase text-[#57626c]">
                    <tr>
                      <th className="px-3 py-2">Timestamp</th>
                      <th className="px-3 py-2">Website</th>
                      <th className="px-3 py-2">Result</th>
                      <th className="px-3 py-2">HTTP / Time</th>
                      <th className="px-3 py-2">SSL</th>
                      <th className="px-3 py-2">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {snapshot.checks.slice(0, 40).map((chk) => {
                      const barPct = chk.responseTimeMs
                        ? Math.min(100, Math.max(8, Math.round((chk.responseTimeMs / 4000) * 100)))
                        : 0;
                      return (
                        <tr key={chk.id}>
                          <td className="px-3 py-2 text-[#57626c]">{fmtDate(chk.checkedAtIso)}</td>
                          <td className="px-3 py-2 font-medium text-[#2e2e2e]">
                            {websitesById.get(chk.websiteId)?.domain || chk.websiteId}
                          </td>
                          <td className="px-3 py-2">
                            <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${statusBadge(chk.result)}`}>
                              {chk.result}
                            </span>
                          </td>
                          <td className="px-3 py-2">
                            <div>{chk.statusCode ? `HTTP ${chk.statusCode}` : chk.errorClassification} · {chk.responseTimeMs ? `${chk.responseTimeMs}ms` : '—'}</div>
                            {barPct > 0 && (
                              <div className="mt-1 h-1.5 w-24 rounded-full bg-slate-100">
                                <div className="h-1.5 rounded-full bg-[#00b2d4]" style={{ width: `${barPct}%` }} />
                              </div>
                            )}
                          </td>
                          <td className="px-3 py-2 text-[#57626c]">
                            {chk.sslValid === null ? '—' : chk.sslValid ? `Valid (${chk.sslDaysRemaining ?? '?'}d)` : 'Warning'}
                          </td>
                          <td className="px-3 py-2 text-[11px] text-[#57626c]">{chk.consistencyNote}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 4. MAINTENANCE SCHEDULER */}
      {subTab === 'scheduler' && snapshot && (
        <div className="space-y-4">
          <form onSubmit={handleTaskSubmit} className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
            <h3 className="text-sm font-bold text-[#003b4f]">Schedule Maintenance Task (Human Execution Only)</h3>
            <p className="text-xs text-[#57626c]">
              Plan labels are configurable internal workflow names (not pricing commitments). Completing tasks requires human confirmation; zero auto-updates run on client WordPress sites.
            </p>
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
              <select
                required
                value={taskForm.websiteId || activeWebsites[0]?.id || ''}
                onChange={(e) => setTaskForm({ ...taskForm, websiteId: e.target.value })}
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
              >
                <option value="">Select website *</option>
                {activeWebsites.map((w) => (
                  <option key={w.id} value={w.id}>{w.name}</option>
                ))}
              </select>
              <input
                required
                placeholder="Task title *"
                value={taskForm.title}
                onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs lg:col-span-2"
              />
              <select
                value={taskForm.frequency}
                onChange={(e) => setTaskForm({ ...taskForm, frequency: e.target.value as CareMaintenanceFrequency })}
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
              >
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
                <option value="custom">Custom</option>
                <option value="one_time">One-time</option>
                <option value="manual">Manual</option>
              </select>
              <input
                required
                type="date"
                value={taskForm.dueDate}
                onChange={(e) => setTaskForm({ ...taskForm, dueDate: e.target.value })}
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
            <button
              type="submit"
              disabled={busyKey === 'create-task' || activeWebsites.length === 0}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#00749c] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#003b4f] disabled:opacity-60"
            >
              <Plus className="h-3.5 w-3.5" /> Schedule Task
            </button>
          </form>

          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[#003b4f]">Maintenance Queue</h3>
              <select
                value={taskFilter}
                onChange={(e) => setTaskFilter(e.target.value)}
                className="rounded-md border border-slate-300 px-2 py-1 text-xs"
              >
                <option value="all">All Statuses</option>
                <option value="overdue">Overdue</option>
                <option value="upcoming">Upcoming</option>
                <option value="rescheduled">Rescheduled</option>
                <option value="completed">Completed</option>
              </select>
            </div>
            <div className="divide-y divide-slate-100">
              {snapshot.tasks
                .filter((t) => taskFilter === 'all' || t.status === taskFilter)
                .map((t) => (
                  <div key={t.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold text-[#2e2e2e]">{t.title}</span>
                        <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold capitalize ${
                          t.status === 'overdue'
                            ? 'bg-rose-50 text-rose-800 border-rose-200'
                            : t.status === 'completed'
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : 'bg-sky-50 text-sky-800 border-sky-200'
                        }`}>
                          {t.status}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#57626c]">
                        {websitesById.get(t.websiteId)?.name || 'Unknown'} · Due {t.dueDateIso.slice(0, 10)} · {t.frequency} · {t.checklist.length} checklist item(s)
                      </p>
                      {rescheduleId === t.id && (
                        <div className="mt-2 flex flex-wrap gap-2">
                          <input
                            type="date"
                            value={rescheduleDate}
                            onChange={(e) => setRescheduleDate(e.target.value)}
                            className="rounded border border-slate-300 px-2 py-1 text-xs"
                          />
                          <input
                            placeholder="Reason"
                            value={rescheduleReason}
                            onChange={(e) => setRescheduleReason(e.target.value)}
                            className="rounded border border-slate-300 px-2 py-1 text-xs"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              if (!rescheduleDate) return;
                              void runAction(
                                `resch-${t.id}`,
                                async () => {
                                  await onRescheduleTask(t.id, `${rescheduleDate}T09:00:00.000Z`, rescheduleReason);
                                  setRescheduleId(null);
                                  setRescheduleReason('');
                                },
                                'Task rescheduled.'
                              );
                            }}
                            className="rounded bg-[#00749c] px-2.5 py-1 text-xs font-semibold text-white"
                          >
                            Save Date
                          </button>
                          <button
                            type="button"
                            onClick={() => setRescheduleId(null)}
                            className="rounded border border-slate-300 px-2 py-1 text-xs"
                          >
                            Cancel
                          </button>
                        </div>
                      )}
                    </div>
                    {t.status !== 'completed' && (
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setRescheduleId(t.id);
                            setRescheduleDate(t.dueDateIso.slice(0, 10));
                          }}
                          className="rounded border border-slate-300 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          Reschedule
                        </button>
                        <button
                          type="button"
                          disabled={busyKey === `done-${t.id}`}
                          onClick={() =>
                            void runAction(
                              `done-${t.id}`,
                              () => onCompleteTask(t.id, 'Completed manually and verified.'),
                              'Task marked completed.'
                            )
                          }
                          className="rounded bg-emerald-700 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
                        >
                          Mark Completed
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              {snapshot.tasks.length === 0 && (
                <p className="py-4 text-xs text-[#57626c]">No maintenance tasks scheduled yet.</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 5. SECURITY & BACKUP RECORDS */}
      {subTab === 'security_backups' && snapshot && (
        <div className="space-y-4">
          <div className="grid gap-3 md:grid-cols-2">
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              <strong className="font-semibold">Backup Integrity Notice:</strong> {snapshot.summary.backupNotice}
            </div>
            <div className="rounded-lg border border-slate-300 bg-slate-50 p-3 text-xs text-slate-800">
              <strong className="font-semibold">Security Review Notice:</strong> {snapshot.summary.securityNotice}
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <form onSubmit={handleBackupSubmit} className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
              <div className="flex items-center gap-2 text-sm font-bold text-[#003b4f]">
                <Database className="h-4 w-4 text-[#00749c]" /> Record Backup Entry
              </div>
              <div className="grid gap-2.5 sm:grid-cols-2">
                <select
                  required
                  value={backupForm.websiteId || activeWebsites[0]?.id || ''}
                  onChange={(e) => setBackupForm({ ...backupForm, websiteId: e.target.value })}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                >
                  <option value="">Select website *</option>
                  {activeWebsites.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
                </select>
                <input
                  type="date"
                  value={backupForm.backupDate}
                  onChange={(e) => setBackupForm({ ...backupForm, backupDate: e.target.value })}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
                <select
                  value={backupForm.status}
                  onChange={(e) => setBackupForm({ ...backupForm, status: e.target.value as CareBackupStatus })}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                >
                  {['Pending Verification', 'Completed', 'Verified', 'Failed', 'Not Configured', 'Unknown'].map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
                <select
                  value={backupForm.evidenceSource}
                  onChange={(e) => setBackupForm({ ...backupForm, evidenceSource: e.target.value as CareBackupEvidenceSource })}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                >
                  <option value="manual_record">Manually Recorded</option>
                  <option value="provider_reported">Provider-Reported</option>
                  <option value="independently_verified">Independently Verified</option>
                </select>
                <input
                  placeholder="Storage label (no passwords/tokens)"
                  value={backupForm.storageLocationRef}
                  onChange={(e) => setBackupForm({ ...backupForm, storageLocationRef: e.target.value })}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-xs sm:col-span-2"
                />
              </div>
              <button
                type="submit"
                disabled={busyKey === 'create-backup' || activeWebsites.length === 0}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#00749c] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#003b4f] disabled:opacity-60"
              >
                <Plus className="h-3.5 w-3.5" /> Log Backup Record
              </button>
            </form>

            <form onSubmit={handleSecSubmit} className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
              <div className="flex items-center gap-2 text-sm font-bold text-[#003b4f]">
                <ShieldCheck className="h-4 w-4 text-[#00749c]" /> Log Security Issue / Review
              </div>
              <div className="grid gap-2.5 sm:grid-cols-2">
                <select
                  required
                  value={secForm.websiteId || activeWebsites[0]?.id || ''}
                  onChange={(e) => setSecForm({ ...secForm, websiteId: e.target.value })}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                >
                  <option value="">Select website *</option>
                  {activeWebsites.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
                </select>
                <select
                  value={secForm.severity}
                  onChange={(e) => setSecForm({ ...secForm, severity: e.target.value as CareSecuritySeverity })}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                >
                  {['Informational', 'Low', 'Medium', 'High', 'Critical'].map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
                <input
                  required
                  placeholder="Finding title *"
                  value={secForm.title}
                  onChange={(e) => setSecForm({ ...secForm, title: e.target.value })}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-xs sm:col-span-2"
                />
                <textarea
                  rows={2}
                  placeholder="Details (secrets are automatically redacted)"
                  value={secForm.description}
                  onChange={(e) => setSecForm({ ...secForm, description: e.target.value })}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-xs sm:col-span-2"
                />
              </div>
              <button
                type="submit"
                disabled={busyKey === 'create-sec' || activeWebsites.length === 0}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#00749c] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#003b4f] disabled:opacity-60"
              >
                <Plus className="h-3.5 w-3.5" /> Log Security Finding
              </button>
            </form>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <h4 className="mb-2 text-sm font-bold text-[#003b4f]">Backup History ({snapshot.backups.length})</h4>
              <div className="divide-y divide-slate-100 text-xs">
                {snapshot.backups.map((b) => (
                  <div key={b.id} className="flex items-center justify-between gap-2 py-2.5">
                    <div>
                      <div className="font-semibold text-[#2e2e2e]">
                        {websitesById.get(b.websiteId)?.domain || 'Unknown'} · {b.backupDateIso.slice(0, 10)}
                      </div>
                      <div className="text-[11px] text-[#57626c]">
                        {backupSourceLabel(b.evidenceSource)} · {b.status}
                      </div>
                    </div>
                    {b.status !== 'Verified' && (
                      <button
                        type="button"
                        onClick={() =>
                          void runAction(
                            `ver-bkp-${b.id}`,
                            () => onUpdateBackup(b.id, { status: 'Verified', evidenceSource: 'independently_verified' }),
                            'Backup marked independently verified.'
                          )
                        }
                        className="rounded border border-emerald-300 bg-emerald-50 px-2 py-1 text-[10px] font-semibold text-emerald-800"
                      >
                        Mark Independently Verified
                      </button>
                    )}
                  </div>
                ))}
                {snapshot.backups.length === 0 && <p className="py-3 text-[#57626c]">No backup records yet.</p>}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <h4 className="mb-2 text-sm font-bold text-[#003b4f]">Security Findings ({snapshot.securityIssues.length})</h4>
              <div className="divide-y divide-slate-100 text-xs">
                {snapshot.securityIssues.map((s) => (
                  <div key={s.id} className="flex items-center justify-between gap-2 py-2.5">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${severityBadge(s.severity)}`}>
                          {s.severity}
                        </span>
                        <span className="font-semibold text-[#2e2e2e]">{s.title}</span>
                      </div>
                      <div className="mt-0.5 text-[11px] text-[#57626c]">
                        {websitesById.get(s.websiteId)?.domain || 'Unknown'} · Status: {s.status}
                      </div>
                    </div>
                    <select
                      value={s.status}
                      onChange={(e) =>
                        void runAction(
                          `sec-st-${s.id}`,
                          () => onUpdateSecurityIssue(s.id, { status: e.target.value as CareSecurityIssueStatus }),
                          'Security finding status updated.'
                        )
                      }
                      className="rounded border border-slate-300 px-2 py-1 text-[11px]"
                    >
                      <option value="open">Open</option>
                      <option value="investigating">Investigating</option>
                      <option value="mitigated">Mitigated</option>
                      <option value="resolved">Resolved</option>
                      <option value="accepted_risk">Accepted Risk</option>
                    </select>
                  </div>
                ))}
                {snapshot.securityIssues.length === 0 && (
                  <p className="py-3 text-[#57626c]">
                    0 recorded findings. Remember: no recorded issues does not mean verified secure.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 6. INCIDENTS & ISSUE MANAGEMENT */}
      {subTab === 'incidents' && snapshot && (
        <div className="space-y-4">
          <form onSubmit={handleIncidentSubmit} className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
            <h3 className="text-sm font-bold text-[#003b4f]">Open Operational Incident</h3>
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
              <select
                required
                value={incForm.websiteId || activeWebsites[0]?.id || ''}
                onChange={(e) => setIncForm({ ...incForm, websiteId: e.target.value })}
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
              >
                <option value="">Select website *</option>
                {activeWebsites.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
              </select>
              <input
                required
                placeholder="Incident title *"
                value={incForm.title}
                onChange={(e) => setIncForm({ ...incForm, title: e.target.value })}
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs lg:col-span-2"
              />
              <select
                value={incForm.type}
                onChange={(e) => setIncForm({ ...incForm, type: e.target.value as CareIncidentType })}
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
              >
                <option value="downtime">Downtime</option>
                <option value="slow_performance">Slow Performance</option>
                <option value="ssl_issue">SSL Issue</option>
                <option value="plugin_conflict">Plugin Conflict</option>
                <option value="security_alert">Security Alert</option>
                <option value="backup_failure">Backup Failure</option>
                <option value="content_error">Content Error</option>
                <option value="other">Other</option>
              </select>
              <select
                value={incForm.severity}
                onChange={(e) => setIncForm({ ...incForm, severity: e.target.value as CareSecuritySeverity })}
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
              >
                {['Informational', 'Low', 'Medium', 'High', 'Critical'].map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
              <select
                value={incForm.priority}
                onChange={(e) => setIncForm({ ...incForm, priority: e.target.value as CarePriority })}
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
              >
                <option value="low">Low Priority</option>
                <option value="medium">Medium Priority</option>
                <option value="high">High Priority</option>
                <option value="critical">Critical Priority</option>
              </select>
              <input
                placeholder="Description"
                value={incForm.description}
                onChange={(e) => setIncForm({ ...incForm, description: e.target.value })}
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs lg:col-span-2"
              />
            </div>
            <button
              type="submit"
              disabled={busyKey === 'create-inc' || activeWebsites.length === 0}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#00749c] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#003b4f] disabled:opacity-60"
            >
              <Plus className="h-3.5 w-3.5" /> Open Incident
            </button>
          </form>

          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#003b4f]">Incident Log</h3>
              <select
                value={incFilter}
                onChange={(e) => setIncFilter(e.target.value)}
                className="rounded border border-slate-300 px-2 py-1 text-xs"
              >
                <option value="open">Active Only</option>
                <option value="all">All Incidents</option>
              </select>
            </div>
            <div className="space-y-3">
              {snapshot.incidents
                .filter((i) => incFilter === 'all' || (i.status !== 'Resolved' && i.status !== 'Closed'))
                .map((inc) => (
                  <div key={inc.id} className="rounded-lg border border-slate-200 p-3 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${severityBadge(inc.severity)}`}>
                            {inc.severity}
                          </span>
                          <span className="text-xs font-bold text-[#2e2e2e]">{inc.title}</span>
                        </div>
                        <p className="text-[11px] text-[#57626c]">
                          {websitesById.get(inc.websiteId)?.domain || 'Unknown'} · {inc.type.replace(/_/g, ' ')} · Opened {fmtDate(inc.createdAtIso)}
                        </p>
                      </div>
                      <select
                        value={inc.status}
                        onChange={(e) =>
                          void runAction(
                            `inc-st-${inc.id}`,
                            () => onUpdateIncident(inc.id, { status: e.target.value as CareIncidentStatus }),
                            'Incident status updated.'
                          )
                        }
                        className="rounded border border-slate-300 px-2 py-1 text-xs"
                      >
                        {['New', 'Investigating', 'Waiting', 'In Progress', 'Resolved', 'Closed'].map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </div>
                    {inc.duplicateWarning && (
                      <p className="rounded bg-amber-50 px-2.5 py-1.5 text-[11px] text-amber-800">
                        {inc.duplicateWarning}
                      </p>
                    )}
                    <div className="flex gap-2">
                      <input
                        placeholder="Add timeline note..."
                        value={noteDrafts[inc.id] || ''}
                        onChange={(e) => setNoteDrafts({ ...noteDrafts, [inc.id]: e.target.value })}
                        className="flex-1 rounded border border-slate-300 px-2.5 py-1 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const msg = (noteDrafts[inc.id] || '').trim();
                          if (!msg) return;
                          void runAction(
                            `inc-note-${inc.id}`,
                            async () => {
                              await onAddIncidentNote(inc.id, msg, true);
                              setNoteDrafts({ ...noteDrafts, [inc.id]: '' });
                            },
                            'Timeline note added.'
                          );
                        }}
                        className="rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold hover:bg-slate-50"
                      >
                        Add Note
                      </button>
                    </div>
                    <div className="space-y-1 border-t border-slate-100 pt-2 text-[11px] text-[#57626c]">
                      {inc.timeline.slice(0, 4).map((tl) => (
                        <div key={tl.id}>
                          <strong className="text-[#2e2e2e]">{fmtDate(tl.atIso)}</strong> ({tl.actor}): {tl.message}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              {snapshot.incidents.length === 0 && (
                <p className="text-xs text-[#57626c]">No incidents recorded.</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 7. SERVICE DELIVERY REPORTS */}
      {subTab === 'reports' && snapshot && (
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3 print:hidden">
            <h3 className="text-sm font-bold text-[#003b4f]">Generate Service Delivery Report</h3>
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
              <select
                value={reportScope}
                onChange={(e) => {
                  setReportScope(e.target.value as CareReportScope);
                  setReportSubjectId('');
                }}
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
              >
                <option value="website">Website Report</option>
                <option value="client">Client Report</option>
              </select>
              <select
                value={effectiveReportSubjectId}
                onChange={(e) => setReportSubjectId(e.target.value)}
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
              >
                <option value="">Select target...</option>
                {(reportScope === 'website' ? snapshot.websites : snapshot.clients).map((item) => (
                  <option key={item.id} value={item.id}>{item.name}</option>
                ))}
              </select>
              <select
                value={reportAudience}
                onChange={(e) => setReportAudience(e.target.value as CareReportAudience)}
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
              >
                <option value="internal">Internal Operational</option>
                <option value="client">Client-Facing (Safe)</option>
              </select>
              <select
                value={reportPeriod}
                onChange={(e) => setReportPeriod(e.target.value as CareReportPeriod)}
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
              >
                <option value="7d">Last 7 Days</option>
                <option value="30d">Last 30 Days</option>
                <option value="90d">Last 90 Days</option>
                <option value="all">All History</option>
                <option value="custom">Custom Range</option>
              </select>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleGenerateReport}
                  disabled={busyKey === 'gen-report'}
                  className="flex-1 rounded-lg bg-[#00749c] px-3 py-2 text-xs font-semibold text-white hover:bg-[#003b4f] disabled:opacity-60"
                >
                  Preview
                </button>
                <button
                  type="button"
                  onClick={handleExportCsv}
                  disabled={busyKey === 'csv-report'}
                  className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-300 px-2.5 py-2 text-xs font-semibold hover:bg-slate-50"
                >
                  <Download className="h-3.5 w-3.5" /> CSV
                </button>
              </div>
            </div>
            {reportPeriod === 'custom' && (
              <div className="flex flex-wrap gap-2">
                <input type="date" value={reportStart} onChange={(e) => setReportStart(e.target.value)} className="rounded border border-slate-300 px-2 py-1 text-xs" />
                <input type="date" value={reportEnd} onChange={(e) => setReportEnd(e.target.value)} className="rounded border border-slate-300 px-2 py-1 text-xs" />
              </div>
            )}
          </div>

          {generatedReport && (
            <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4">
                <div>
                  <h3 className="text-lg font-bold text-[#003b4f]">
                    Service Delivery Report — {generatedReport.subjectName}
                  </h3>
                  <p className="text-xs text-[#57626c]">
                    {generatedReport.audience === 'client' ? 'Client-Facing Summary' : 'Internal Operational Report'} · {generatedReport.periodLabel} · Generated {fmtDate(generatedReport.generatedAtIso)} UTC
                  </p>
                  <p className="mt-1 text-[11px] font-medium text-sky-800">
                    {generatedReport.privacyNotice}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-[#2e2e2e] hover:bg-slate-50 print:hidden"
                >
                  <Printer className="h-3.5 w-3.5" /> Print / Save PDF
                </button>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                {generatedReport.sections.map((sec) => (
                  <div key={sec.id} className="rounded-lg border border-slate-200 p-3.5">
                    <h4 className="text-xs font-bold text-[#003b4f]">{sec.heading}</h4>
                    <p className="mt-0.5 text-[11px] text-[#57626c]">{sec.summary}</p>
                    <div className="mt-2 space-y-1.5 text-xs">
                      {sec.rows.length === 0 ? (
                        <p className="text-[11px] italic text-slate-500">No recorded entries for this window.</p>
                      ) : (
                        sec.rows.map((r, i) => (
                          <div key={i} className="flex flex-col border-t border-slate-100 pt-1.5 first:border-t-0 first:pt-0">
                            <div className="flex justify-between gap-2">
                              <span className="font-medium text-[#2e2e2e]">{r.label}</span>
                              <span className="font-semibold text-[#00749c]">{r.value}</span>
                            </div>
                            {r.note && <span className="text-[11px] text-[#57626c]">{r.note}</span>}
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 8. AUTOMATION & AI INTELLIGENCE */}
      {subTab === 'automation' && snapshot && (
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-[#003b4f]">Internal Operational Reminders</h3>
                <p className="text-xs text-[#57626c]">
                  Detects overdue tasks, unresolved incidents, stale health checks, expiring SSL, and missing backup verifications with duplicate prevention. Zero automatic client emails, WhatsApp, or website edits.
                </p>
              </div>
              <button
                type="button"
                disabled={busyKey === 'auto-run-tab'}
                onClick={() => void runAction('auto-run-tab', onRunAutomation, 'Internal reminder check complete.')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#00749c] px-3 py-2 text-xs font-semibold text-white hover:bg-[#003b4f] disabled:opacity-60"
              >
                <Bell className="h-3.5 w-3.5" /> Run Check Now
              </button>
            </div>
            {snapshot.lastAutomationRun && (
              <p className="mt-2 rounded bg-[#f7f9fa] px-3 py-2 text-[11px] text-[#57626c]">
                Last run {fmtDate(snapshot.lastAutomationRun.ranAtIso)} UTC: {snapshot.lastAutomationRun.summary}
              </p>
            )}
            <div className="mt-3 divide-y divide-slate-100">
              {snapshot.reminders.filter((r) => !r.acknowledged).map((rem) => (
                <div key={rem.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold capitalize ${severityBadge(rem.severity)}`}>
                        {rem.severity}
                      </span>
                      <span className="font-semibold text-[#2e2e2e]">{rem.title}</span>
                    </div>
                    <p className="text-[11px] text-[#57626c]">{rem.message}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      void runAction(
                        `ack-${rem.id}`,
                        () => onAcknowledgeReminder(rem.id),
                        'Reminder acknowledged.'
                      )
                    }
                    className="rounded border border-slate-300 px-2.5 py-1 text-[11px] font-semibold hover:bg-slate-50"
                  >
                    Acknowledge
                  </button>
                </div>
              ))}
              {snapshot.reminders.filter((r) => !r.acknowledged).length === 0 && (
                <p className="py-3 text-xs text-[#57626c]">No active internal reminders.</p>
              )}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
            <div>
              <h3 className="text-sm font-bold text-[#003b4f]">AI Maintenance Intelligence (Human Approval Required)</h3>
              <p className="text-xs text-[#57626c]">
                Separates verified evidence from interpretation. Queuing adds a pending proposal inside AI Advisor — zero automated plugin, theme, content, or backup actions ever execute automatically.
              </p>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              {snapshot.recommendations.map((rec) => (
                <div key={rec.id} className="rounded-lg border border-slate-200 p-3.5 space-y-2 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold capitalize ${severityBadge(rec.priority)}`}>
                        {rec.priority}
                      </span>
                      <h4 className="mt-1 font-bold text-[#003b4f]">{rec.title}</h4>
                    </div>
                    <span className="text-[10px] font-semibold text-[#57626c]">Confidence: {rec.confidence}</span>
                  </div>
                  <div className="rounded bg-emerald-50/70 p-2 text-[11px] text-emerald-900">
                    <strong>Verified Evidence:</strong> {rec.verifiedEvidence.join(' ')}
                  </div>
                  <div className="rounded bg-sky-50/70 p-2 text-[11px] text-sky-900">
                    <strong>Interpretation:</strong> {rec.aiInterpretation}
                  </div>
                  <p className="text-[11px] text-[#57626c]">
                    <strong>Suggested Action:</strong> {rec.suggestedAction}
                  </p>
                  <button
                    type="button"
                    disabled={rec.alreadyInQueue || busyKey === `q-${rec.id}`}
                    onClick={() =>
                      void runAction(
                        `q-${rec.id}`,
                        () => onQueueRecommendation(rec),
                        `Queued "${rec.title}" in AI Advisor approval queue.`
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#003b4f] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#00749c] disabled:opacity-50"
                  >
                    <Sparkles className="h-3 w-3" />
                    {rec.alreadyInQueue ? 'Already Pending in Queue' : 'Queue for Human Approval'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
