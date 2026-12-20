import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  History,
  Loader2,
  Play,
  Power,
  RefreshCw,
  Search,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import type {
  AiControlCentreSnapshot,
  AiFeatureActivationStatus,
  AiFeatureOpenTarget,
  AiFeatureRegistryEntry,
  UnifiedAiReportEntry,
} from '../../types/advisorPlatform';

function formatIso(iso: string | null | undefined): string {
  if (!iso) return 'Not yet run';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

function activationMeta(status: AiFeatureActivationStatus): { label: string; className: string } {
  switch (status) {
    case 'active':
      return {
        label: 'Active & operational',
        className: 'bg-emerald-50 text-emerald-800 border-emerald-200',
      };
    case 'available_disabled':
      return {
        label: 'Available (disabled)',
        className: 'bg-slate-100 text-slate-700 border-slate-200',
      };
    case 'config_required':
      return {
        label: 'Config required',
        className: 'bg-amber-50 text-amber-900 border-amber-200',
      };
    case 'permission_required':
      return {
        label: 'Permission required',
        className: 'bg-amber-50 text-amber-900 border-amber-200',
      };
    case 'unhealthy':
      return {
        label: 'Failed / unhealthy',
        className: 'bg-rose-50 text-rose-800 border-rose-200',
      };
    default:
      return {
        label: 'Unavailable',
        className: 'bg-slate-100 text-slate-600 border-slate-200',
      };
  }
}

function priorityClass(priority: string): string {
  if (priority === 'critical') return 'bg-rose-50 text-rose-800 border-rose-200';
  if (priority === 'high') return 'bg-amber-50 text-amber-900 border-amber-200';
  if (priority === 'medium') return 'bg-sky-50 text-[#003b4f] border-[#00749c]/25';
  return 'bg-slate-100 text-slate-700 border-slate-200';
}

interface ControlCentreViewProps {
  controlCentre: AiControlCentreSnapshot;
  busyFeatureId: string | null;
  refreshing: boolean;
  onRefresh: () => Promise<void>;
  onOpenTarget: (target: AiFeatureOpenTarget) => void;
  onRunFeature: (featureId: string) => Promise<void>;
  onToggleFeature: (featureId: string, enabled: boolean) => Promise<void>;
  onViewReport: (reportId: string) => void;
  onViewHistory: (featureId: string) => void;
}

export function AiControlCentreView({
  controlCentre,
  busyFeatureId,
  refreshing,
  onRefresh,
  onOpenTarget,
  onRunFeature,
  onToggleFeature,
  onViewReport,
  onViewHistory,
}: ControlCentreViewProps) {
  const [search, setSearch] = useState('');
  const [moduleFilter, setModuleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');

  const modules = useMemo(
    () => Array.from(new Set(controlCentre.features.map((f) => f.module))).sort(),
    [controlCentre.features]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return controlCentre.features.filter((f) => {
      if (moduleFilter !== 'all' && f.module !== moduleFilter) return false;
      if (statusFilter !== 'all' && f.activationStatus !== statusFilter) return false;
      if (categoryFilter !== 'all' && f.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        f.name.toLowerCase().includes(q) ||
        f.description.toLowerCase().includes(q) ||
        f.module.toLowerCase().includes(q) ||
        f.availableFunctionality.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [controlCentre.features, search, moduleFilter, statusFilter, categoryFilter]);

  const s = controlCentre.summary;
  const kpis = [
    { label: 'Discovered features', value: s.totalDiscovered, tone: 'text-[#003b4f]' },
    { label: 'Active', value: s.activeCount, tone: 'text-emerald-700' },
    { label: 'Disabled', value: s.disabledCount, tone: 'text-slate-600' },
    { label: 'Config required', value: s.configRequiredCount, tone: 'text-amber-700' },
    { label: 'Processing', value: s.processingCount, tone: 'text-[#00749c]' },
    { label: 'Completed runs', value: s.completedAnalyses, tone: 'text-emerald-700' },
    { label: 'Failed runs', value: s.failedExecutions, tone: 'text-rose-700' },
    { label: 'Reports available', value: s.reportsAvailable, tone: 'text-[#003b4f]' },
    { label: 'Pending approvals', value: s.pendingRecommendations, tone: 'text-[#00749c]' },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-[#003b4f]">
            Unified AI Feature Control Centre
          </h3>
          <p className="text-xs text-[#57626c]">
            Every real AI-powered capability discovered across WPCarePoint modules, wired to its existing backend service and approval safeguards.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void onRefresh()}
          disabled={refreshing}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#00749c]/30 bg-white px-3 py-1.5 text-xs font-semibold text-[#003b4f] hover:bg-[#f7f9fa] disabled:opacity-50 cursor-pointer shrink-0"
        >
          {refreshing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
          Refresh status
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-9 gap-2.5">
        {kpis.map((k) => (
          <div key={k.label} className="rounded-xl border border-[#dde6eb] bg-white px-3 py-2.5">
            <div className="text-[11px] font-medium text-[#57626c] leading-tight">{k.label}</div>
            <div className={`mt-1 text-lg font-bold tabular-nums ${k.tone}`}>{k.value}</div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-2.5 rounded-xl border border-[#dde6eb] bg-white p-3">
        <label className="relative flex-1 min-w-[180px]">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[#57626c]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search AI features, modules, or capabilities…"
            className="w-full rounded-lg border border-[#dde6eb] bg-[#f7f9fa] pl-8 pr-3 py-2 text-xs text-[#2e2e2e] focus:border-[#00749c] focus:outline-none"
          />
        </label>
        <select
          value={moduleFilter}
          onChange={(e) => setModuleFilter(e.target.value)}
          aria-label="Filter by module"
          className="rounded-lg border border-[#dde6eb] bg-[#f7f9fa] px-2.5 py-2 text-xs text-[#2e2e2e] focus:border-[#00749c] focus:outline-none"
        >
          <option value="all">All modules</option>
          {modules.map((m) => (
            <option key={m} value={m}>{m}</option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter by status"
          className="rounded-lg border border-[#dde6eb] bg-[#f7f9fa] px-2.5 py-2 text-xs text-[#2e2e2e] focus:border-[#00749c] focus:outline-none"
        >
          <option value="all">All statuses</option>
          <option value="active">Active & operational</option>
          <option value="available_disabled">Available (disabled)</option>
          <option value="config_required">Config required</option>
          <option value="unhealthy">Failed / unhealthy</option>
          <option value="unavailable">Unavailable</option>
        </select>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          aria-label="Filter by feature type"
          className="rounded-lg border border-[#dde6eb] bg-[#f7f9fa] px-2.5 py-2 text-xs text-[#2e2e2e] focus:border-[#00749c] focus:outline-none"
        >
          <option value="all">All types</option>
          <option value="seo">SEO</option>
          <option value="content">Content</option>
          <option value="research">Research</option>
          <option value="conversion">Conversion & Leads</option>
          <option value="bi">Business Intelligence</option>
          <option value="care">Care & Maintenance</option>
          <option value="support">Support Desk</option>
          <option value="strategy">Strategy & Cross-Module</option>
          <option value="automation">Automation</option>
          <option value="assistant">Assistants</option>
        </select>
      </div>

      {/* Feature Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {filtered.map((feat: AiFeatureRegistryEntry) => {
          const st = activationMeta(feat.activationStatus);
          const busy = busyFeatureId === feat.id;
          return (
            <article
              key={feat.id}
              className="flex flex-col justify-between rounded-2xl border border-[#dde6eb] bg-white p-4 space-y-3"
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-[#00749c]">
                      {feat.module}
                    </div>
                    <h4 className="text-sm font-bold text-[#003b4f] mt-0.5">{feat.name}</h4>
                  </div>
                  <span className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${st.className}`}>
                    {feat.executionStatus === 'processing' ? 'Processing…' : st.label}
                  </span>
                </div>

                <p className="text-xs text-[#57626c] leading-relaxed">{feat.description}</p>

                <div className="flex flex-wrap gap-1.5">
                  {feat.availableFunctionality.map((item) => (
                    <span
                      key={item}
                      className="rounded-md border border-[#dde6eb] bg-[#f7f9fa] px-2 py-0.5 text-[11px] text-[#2e2e2e]"
                    >
                      {item}
                    </span>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-[#57626c] pt-1">
                  <div>
                    <span className="font-semibold text-[#003b4f]">Last run:</span>{' '}
                    {formatIso(feat.lastExecutionIso)}
                  </div>
                  <div className="truncate">
                    <span className="font-semibold text-[#003b4f]">Service:</span>{' '}
                    <code className="font-mono text-[10px]">{feat.endpointRef}</code>
                  </div>
                </div>

                {feat.latestResultSummary && (
                  <p className="rounded-lg bg-[#f7f9fa] border border-[#dde6eb] px-2.5 py-1.5 text-[11px] text-[#2e2e2e]">
                    {feat.latestResultSummary}
                  </p>
                )}

                {(feat.configRequirements.length > 0 || feat.errorOrReason) && (
                  <div className="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-2 text-[11px] text-amber-900 space-y-0.5">
                    <div className="flex items-center gap-1.5 font-semibold">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                      <span>Configuration / status note</span>
                    </div>
                    {feat.errorOrReason && <p>{feat.errorOrReason}</p>}
                    {feat.configRequirements.map((req) => (
                      <p key={req}>• {req}</p>
                    ))}
                  </div>
                )}

                <p className="text-[10px] text-[#57626c]">
                  <ShieldCheck className="inline h-3 w-3 mr-1 text-[#00749c]" />
                  {feat.requiredPermissions}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#dde6eb]">
                <button
                  type="button"
                  onClick={() => onOpenTarget(feat.openTarget)}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#003b4f] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#00749c] cursor-pointer"
                >
                  Open feature
                  <ArrowUpRight className="h-3 w-3" />
                </button>

                {feat.canRunFromHub && (
                  <button
                    type="button"
                    disabled={
                      busy ||
                      feat.activationStatus === 'config_required' ||
                      feat.activationStatus === 'available_disabled' ||
                      feat.activationStatus === 'unavailable'
                    }
                    onClick={() => void onRunFeature(feat.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#00749c] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#00749c] hover:bg-[#00b2d4]/10 disabled:opacity-45 cursor-pointer"
                  >
                    {busy ? <Loader2 className="h-3 w-3 animate-spin" /> : <Play className="h-3 w-3" />}
                    Run analysis
                  </button>
                )}

                {feat.latestReportRef && (
                  <button
                    type="button"
                    onClick={() => onViewReport(feat.latestReportRef!)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#dde6eb] bg-[#f7f9fa] px-2.5 py-1.5 text-[11px] font-semibold text-[#003b4f] hover:bg-[#dde6eb]/60 cursor-pointer"
                  >
                    <FileText className="h-3 w-3" />
                    Latest report
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => onViewHistory(feat.id)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#dde6eb] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#57626c] hover:text-[#003b4f] cursor-pointer"
                >
                  <History className="h-3 w-3" />
                  History
                </button>

                {feat.toggleable && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void onToggleFeature(feat.id, !feat.enabledByAdmin)}
                    className={`ml-auto inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold cursor-pointer disabled:opacity-45 ${
                      feat.enabledByAdmin
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                        : 'border-slate-300 bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    <Power className="h-3 w-3" />
                    {feat.enabledByAdmin ? 'Enabled' : 'Disabled'}
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div className="rounded-xl border border-[#dde6eb] bg-white p-8 text-center text-xs text-[#57626c]">
          No discovered AI features match your current filters.
        </div>
      )}
    </div>
  );
}

interface ReportsCentreViewProps {
  controlCentre: AiControlCentreSnapshot;
  selectedReportId: string | null;
  onSelectReport: (id: string | null) => void;
  onOpenTarget: (target: AiFeatureOpenTarget) => void;
  onExportReport: (reportId: string, format: 'csv' | 'md') => Promise<void>;
}

export function AiReportsCentreView({
  controlCentre,
  selectedReportId,
  onSelectReport,
  onOpenTarget,
  onExportReport,
}: ReportsCentreViewProps) {
  const [search, setSearch] = useState('');
  const [moduleFilter, setModuleFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'priority'>('newest');
  const [exporting, setExporting] = useState<string | null>(null);

  const modules = useMemo(
    () => Array.from(new Set(controlCentre.reports.map((r) => r.module))).sort(),
    [controlCentre.reports]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const prioWeight: Record<string, number> = { critical: 4, high: 3, medium: 2, low: 1, info: 0 };
    const list = controlCentre.reports.filter((r) => {
      if (moduleFilter !== 'all' && r.module !== moduleFilter) return false;
      if (priorityFilter !== 'all' && r.priority !== priorityFilter) return false;
      if (!q) return true;
      return (
        r.title.toLowerCase().includes(q) ||
        r.reportType.toLowerCase().includes(q) ||
        r.featureName.toLowerCase().includes(q) ||
        r.keyFindings.some((f) => f.toLowerCase().includes(q))
      );
    });
    return [...list].sort((a, b) => {
      if (sortBy === 'priority') return (prioWeight[b.priority] ?? 0) - (prioWeight[a.priority] ?? 0);
      const da = a.generatedAtIso ? Date.parse(a.generatedAtIso) : 0;
      const db = b.generatedAtIso ? Date.parse(b.generatedAtIso) : 0;
      return sortBy === 'oldest' ? da - db : db - da;
    });
  }, [controlCentre.reports, search, moduleFilter, priorityFilter, sortBy]);

  const activeReport: UnifiedAiReportEntry | null =
    filtered.find((r) => r.id === selectedReportId) ||
    controlCentre.reports.find((r) => r.id === selectedReportId) ||
    filtered[0] ||
    null;

  const handleExport = async (id: string, format: 'csv' | 'md') => {
    setExporting(`${id}:${format}`);
    try {
      await onExportReport(id, format);
    } finally {
      setExporting(null);
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-base font-bold text-[#003b4f]">Unified AI Reports Centre</h3>
        <p className="text-xs text-[#57626c]">
          Central view of real reports generated across SEO, Content Strategy, Keywords, Conversion, Leads, BI, Care, Support, and Strategy — with zero duplicate storage or client PII.
        </p>
      </div>

      <div className="flex flex-col md:flex-row gap-2.5 rounded-xl border border-[#dde6eb] bg-white p-3">
        <label className="relative flex-1 min-w-[180px]">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[#57626c]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search reports by title, finding, or feature…"
            className="w-full rounded-lg border border-[#dde6eb] bg-[#f7f9fa] pl-8 pr-3 py-2 text-xs text-[#2e2e2e] focus:border-[#00749c] focus:outline-none"
          />
        </label>
        <select
          value={moduleFilter}
          onChange={(e) => setModuleFilter(e.target.value)}
          className="rounded-lg border border-[#dde6eb] bg-[#f7f9fa] px-2.5 py-2 text-xs text-[#2e2e2e]"
        >
          <option value="all">All modules</option>
          {modules.map((m) => (
            <option key={m} value={m}>{m}</option>
          ))}
        </select>
        <select
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
          className="rounded-lg border border-[#dde6eb] bg-[#f7f9fa] px-2.5 py-2 text-xs text-[#2e2e2e]"
        >
          <option value="all">All priorities</option>
          <option value="critical">Critical</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
          <option value="info">Info</option>
        </select>
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as 'newest' | 'oldest' | 'priority')}
          className="rounded-lg border border-[#dde6eb] bg-[#f7f9fa] px-2.5 py-2 text-xs text-[#2e2e2e]"
        >
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="priority">Highest priority</option>
        </select>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        <div className="lg:col-span-2 space-y-2 max-h-[560px] overflow-y-auto pr-1">
          {filtered.map((rep) => {
            const selected = activeReport?.id === rep.id;
            return (
              <button
                key={rep.id}
                type="button"
                onClick={() => onSelectReport(rep.id)}
                className={`w-full text-left rounded-xl border p-3 transition-colors cursor-pointer ${
                  selected
                    ? 'border-[#00749c] bg-[#00b2d4]/10'
                    : 'border-[#dde6eb] bg-white hover:bg-[#f7f9fa]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-semibold uppercase tracking-wide text-[#00749c]">
                    {rep.reportType}
                  </span>
                  <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${priorityClass(rep.priority)}`}>
                    {rep.priority}
                  </span>
                </div>
                <div className="mt-1 text-xs font-bold text-[#003b4f] leading-snug">{rep.title}</div>
                <div className="mt-1 text-[11px] text-[#57626c]">
                  {rep.module} · {formatIso(rep.generatedAtIso)}
                </div>
              </button>
            );
          })}
          {filtered.length === 0 && (
            <div className="rounded-xl border border-[#dde6eb] bg-white p-6 text-center text-xs text-[#57626c]">
              No reports match the current filters. Run an AI feature to generate real reports.
            </div>
          )}
        </div>

        <div className="lg:col-span-3">
          {activeReport ? (
            <div className="rounded-2xl border border-[#dde6eb] bg-white p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-[#00749c]">
                    {activeReport.reportType} · {activeReport.module}
                  </div>
                  <h4 className="text-base font-bold text-[#003b4f] mt-0.5">{activeReport.title}</h4>
                  <p className="text-xs text-[#57626c] mt-1">
                    Source: {activeReport.featureName} · Period: {activeReport.reportingPeriod || 'Current'} · Generated: {formatIso(activeReport.generatedAtIso)}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={exporting === `${activeReport.id}:csv`}
                    onClick={() => void handleExport(activeReport.id, 'csv')}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#00749c]/40 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#003b4f] hover:bg-[#f7f9fa] cursor-pointer"
                  >
                    <Download className="h-3 w-3" />
                    CSV
                  </button>
                  <button
                    type="button"
                    disabled={exporting === `${activeReport.id}:md`}
                    onClick={() => void handleExport(activeReport.id, 'md')}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#00749c]/40 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#003b4f] hover:bg-[#f7f9fa] cursor-pointer"
                  >
                    <Download className="h-3 w-3" />
                    Markdown
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 text-[11px]">
                <span className={`rounded-full border px-2.5 py-0.5 font-semibold ${priorityClass(activeReport.priority)}`}>
                  Priority: {activeReport.priority}
                </span>
                <span className="rounded-full border border-[#dde6eb] bg-[#f7f9fa] px-2.5 py-0.5 font-semibold text-[#003b4f]">
                  Status: {activeReport.status}
                </span>
                <span className="rounded-full border border-[#dde6eb] bg-[#f7f9fa] px-2.5 py-0.5 font-semibold text-[#57626c]">
                  Approval: {activeReport.approvalStatus.replace(/_/g, ' ')}
                </span>
              </div>

              <section className="space-y-1.5">
                <h5 className="text-xs font-bold uppercase tracking-wide text-[#003b4f]">Key findings</h5>
                <ul className="space-y-1 text-xs text-[#2e2e2e] list-disc pl-5">
                  {activeReport.keyFindings.length > 0 ? (
                    activeReport.keyFindings.map((f, i) => <li key={i}>{f}</li>)
                  ) : (
                    <li>No findings recorded.</li>
                  )}
                </ul>
              </section>

              <section className="space-y-1.5">
                <h5 className="text-xs font-bold uppercase tracking-wide text-[#003b4f]">Evidence &amp; source references</h5>
                <ul className="space-y-1 text-xs text-[#57626c] list-disc pl-5">
                  {activeReport.evidence.length > 0 ? (
                    activeReport.evidence.map((e, i) => <li key={i}>{e}</li>)
                  ) : (
                    <li>No extra source references attached.</li>
                  )}
                </ul>
              </section>

              <section className="space-y-1.5">
                <h5 className="text-xs font-bold uppercase tracking-wide text-[#003b4f]">Recommendations</h5>
                <ul className="space-y-1 text-xs text-[#2e2e2e] list-disc pl-5">
                  {activeReport.recommendations.length > 0 ? (
                    activeReport.recommendations.map((r, i) => <li key={i}>{r}</li>)
                  ) : (
                    <li>No recommendations recorded.</li>
                  )}
                </ul>
              </section>

              <div className="pt-2 border-t border-[#dde6eb] flex items-center justify-between gap-2">
                <span className="text-[10px] text-[#57626c]">{controlCentre.privacyNotice}</span>
                <button
                  type="button"
                  onClick={() => onOpenTarget(activeReport.openTarget)}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#003b4f] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#00749c] cursor-pointer shrink-0"
                >
                  Open source module
                  <ArrowUpRight className="h-3 w-3" />
                </button>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-[#dde6eb] bg-white p-10 text-center text-xs text-[#57626c]">
              Select a report to view details, evidence, and export options.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

interface ExecutionHistoryViewProps {
  controlCentre: AiControlCentreSnapshot;
  featureFilter: string;
  onChangeFeatureFilter: (id: string) => void;
  onViewReport: (reportId: string) => void;
}

export function AiExecutionHistoryView({
  controlCentre,
  featureFilter,
  onChangeFeatureFilter,
  onViewReport,
}: ExecutionHistoryViewProps) {
  const [statusFilter, setStatusFilter] = useState('all');

  const rows = useMemo(() => {
    return controlCentre.executionHistory.filter((item) => {
      if (featureFilter !== 'all' && item.featureId !== featureFilter) return false;
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      return true;
    });
  }, [controlCentre.executionHistory, featureFilter, statusFilter]);

  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-base font-bold text-[#003b4f]">Unified AI Execution History</h3>
        <p className="text-xs text-[#57626c]">
          Real recorded executions from AI Advisor, Intelligence Hub, Care Operations, and Support Desk. Zero fabricated runs.
        </p>
      </div>

      <div className="flex flex-wrap gap-2.5 rounded-xl border border-[#dde6eb] bg-white p-3">
        <select
          value={featureFilter}
          onChange={(e) => onChangeFeatureFilter(e.target.value)}
          className="rounded-lg border border-[#dde6eb] bg-[#f7f9fa] px-2.5 py-2 text-xs text-[#2e2e2e]"
        >
          <option value="all">All AI features</option>
          {controlCentre.features.map((f) => (
            <option key={f.id} value={f.id}>{f.name}</option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-[#dde6eb] bg-[#f7f9fa] px-2.5 py-2 text-xs text-[#2e2e2e]"
        >
          <option value="all">All statuses</option>
          <option value="completed">Completed</option>
          <option value="fallback">Local fallback</option>
          <option value="failed">Failed</option>
        </select>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-[#dde6eb] bg-white">
        <table className="min-w-full divide-y divide-[#dde6eb] text-xs">
          <thead className="bg-[#f7f9fa] text-left text-[11px] font-semibold uppercase tracking-wide text-[#57626c]">
            <tr>
              <th className="px-3.5 py-2.5">When</th>
              <th className="px-3.5 py-2.5">Feature / Module</th>
              <th className="px-3.5 py-2.5">Analysis &amp; Sources</th>
              <th className="px-3.5 py-2.5">Result / Error</th>
              <th className="px-3.5 py-2.5">Status</th>
              <th className="px-3.5 py-2.5">Report / Approval</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#dde6eb]">
            {rows.map((ev) => (
              <tr key={ev.id} className="align-top hover:bg-[#f7f9fa]/60">
                <td className="px-3.5 py-2.5 whitespace-nowrap text-[#57626c]">
                  {formatIso(ev.executedAtIso)}
                </td>
                <td className="px-3.5 py-2.5">
                  <div className="font-semibold text-[#003b4f]">{ev.featureName}</div>
                  <div className="text-[11px] text-[#57626c]">{ev.module}</div>
                </td>
                <td className="px-3.5 py-2.5">
                  <div className="text-[#2e2e2e]">{ev.requestedAnalysis}</div>
                  <div className="text-[11px] text-[#57626c]">{ev.dataSourcesUsed.join(', ')}</div>
                </td>
                <td className="px-3.5 py-2.5 max-w-xs">
                  <div className="text-[#2e2e2e]">{ev.resultSummary}</div>
                  {ev.errorDetails && (
                    <div className="mt-1 text-[11px] text-rose-700">{ev.errorDetails}</div>
                  )}
                </td>
                <td className="px-3.5 py-2.5 whitespace-nowrap">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                      ev.status === 'completed'
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        : ev.status === 'fallback'
                          ? 'bg-amber-50 text-amber-900 border-amber-200'
                          : 'bg-rose-50 text-rose-800 border-rose-200'
                    }`}
                  >
                    {ev.status === 'completed' ? (
                      <CheckCircle2 className="h-3 w-3" />
                    ) : ev.status === 'fallback' ? (
                      <Clock className="h-3 w-3" />
                    ) : (
                      <XCircle className="h-3 w-3" />
                    )}
                    {ev.status}
                  </span>
                </td>
                <td className="px-3.5 py-2.5 whitespace-nowrap space-y-1">
                  {ev.reportRef && (
                    <button
                      type="button"
                      onClick={() => onViewReport(ev.reportRef!)}
                      className="block text-[11px] font-semibold text-[#00749c] hover:underline cursor-pointer"
                    >
                      View report
                    </button>
                  )}
                  {ev.approvalOutcome && (
                    <span className="block text-[11px] text-[#57626c]">{ev.approvalOutcome}</span>
                  )}
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-xs text-[#57626c]">
                  No real executions recorded for the selected filters yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
