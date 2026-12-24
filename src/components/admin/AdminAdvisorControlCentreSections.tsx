import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  ChevronDown,
  ChevronUp,
  Download,
  FileText,
  History,
  Info,
  Loader2,
  MessageSquare,
  Play,
  Power,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Server,
  Settings2,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  X,
  XCircle,
} from 'lucide-react';
import { AdminAdvisorHealthPanel, getAdvisorHealthBadgeMeta } from './AdminAdvisorHealthPanel';
import type {
  AdvisorClientHealthState,
  AiControlCentreSnapshot,
  AiFeatureActivationStatus,
  AiFeatureOpenTarget,
  AiFeatureRegistryEntry,
  AiPlatformSettingsSummary,
  UnifiedAiReportEntry,
  UnifiedExecutionHistoryEntry,
} from '../../types/advisorPlatform';
import type {
  AiOperationsSnapshot,
  AuthoritativeFeatureStatus,
  AuthoritativeFeatureStatusEntry,
} from '../../types/aiOperations';

function formatIso(iso: string | null | undefined): string {
  if (!iso) return 'Not yet recorded';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

function formatDuration(ms: number | null | undefined): string {
  if (ms === null || ms === undefined || !Number.isFinite(ms)) return '—';
  if (ms < 1000) return `${Math.round(ms)}ms`;
  return `${(ms / 1000).toFixed(2)}s`;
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

function authoritativeStatusMeta(status: AuthoritativeFeatureStatus): { label: string; className: string } {
  switch (status) {
    case 'ACTIVE':
      return { label: 'Active', className: 'bg-emerald-50 text-emerald-800 border-emerald-200' };
    case 'READY':
      return { label: 'Ready', className: 'bg-sky-50 text-[#003b4f] border-[#00749c]/30' };
    case 'CONFIG_REQUIRED':
      return { label: 'Config required', className: 'bg-amber-50 text-amber-900 border-amber-200' };
    case 'DEGRADED':
      return { label: 'Degraded', className: 'bg-orange-50 text-orange-800 border-orange-200' };
    case 'DISABLED':
      return { label: 'Disabled', className: 'bg-slate-100 text-slate-700 border-slate-300' };
    case 'RUNNING':
      return { label: 'Running', className: 'bg-cyan-50 text-[#003b4f] border-[#00b2d4]' };
    case 'FAILED':
      return { label: 'Failed', className: 'bg-rose-50 text-rose-800 border-rose-200' };
    case 'NOT_IMPLEMENTED':
    default:
      return { label: 'Not implemented', className: 'bg-slate-100 text-slate-600 border-slate-200' };
  }
}

function priorityClass(priority: string): string {
  if (priority === 'critical') return 'bg-rose-50 text-rose-800 border-rose-200';
  if (priority === 'high') return 'bg-amber-50 text-amber-900 border-amber-200';
  if (priority === 'medium') return 'bg-sky-50 text-[#003b4f] border-[#00749c]/25';
  return 'bg-slate-100 text-slate-700 border-slate-200';
}

/* =========================================================================
 * 1. Opening Dashboard: Control Centre Overview
 * ========================================================================= */
interface ControlCentreOverviewProps {
  controlCentre: AiControlCentreSnapshot;
  operations?: AiOperationsSnapshot | null;
  operationsLoading?: boolean;
  operationsError?: string | null;
  onRetryOperations?: () => Promise<void>;
  healthState?: AdvisorClientHealthState | null;
  refreshing: boolean;
  onRefresh: () => Promise<void>;
  onNavigateSection: (
    section: 'features' | 'chat' | 'reports' | 'history' | 'settings' | 'diagnostics'
  ) => void;
  onOpenTarget: (target: AiFeatureOpenTarget) => void;
  onViewReport: (reportId: string) => void;
  onViewHistory: (featureId: string) => void;
  onConfigureFeature: (featureId: string) => void;
}

export function AiControlCentreView({
  controlCentre,
  operations = null,
  operationsLoading = false,
  operationsError = null,
  onRetryOperations,
  healthState,
  refreshing,
  onRefresh,
  onNavigateSection,
  onOpenTarget,
  onViewReport,
  onViewHistory,
  onConfigureFeature,
}: ControlCentreOverviewProps) {
  const s = controlCentre.summary;
  const opsMetrics = operations?.metrics;
  const currentRunningJob = operations?.jobs.find((j) => j.status === 'running' || j.status === 'retrying') ?? null;
  const enabledSchedulesCount = operations
    ? operations.schedules.filter((sch) => sch.enabled && !sch.paused).length
    : null;
  const pausedSchedulesCount = operations
    ? operations.schedules.filter((sch) => sch.enabled && sch.paused).length
    : null;

  const kpis = [
    {
      label: 'Total registered',
      value: opsMetrics ? opsMetrics.totalRegistered : s.totalDiscovered,
      tone: 'text-[#003b4f]',
    },
    {
      label: 'Active',
      value: opsMetrics ? opsMetrics.activeCount : s.activeCount,
      tone: 'text-emerald-700',
    },
    {
      label: 'Ready',
      value: opsMetrics ? opsMetrics.readyCount : '—',
      tone: 'text-[#00749c]',
    },
    {
      label: 'Disabled',
      value: opsMetrics ? opsMetrics.disabledCount : s.disabledCount,
      tone: 'text-slate-600',
    },
    {
      label: 'Config required',
      value: opsMetrics ? opsMetrics.configRequiredCount : s.configRequiredCount,
      tone: 'text-amber-700',
    },
    {
      label: 'Degraded / failed',
      value: opsMetrics
        ? opsMetrics.degradedCount + (operations?.statusCounts.FAILED ?? 0) + (operations?.statusCounts.NOT_IMPLEMENTED ?? 0)
        : s.unhealthyCount + s.unavailableCount,
      tone: 'text-rose-700',
    },
    {
      label: 'Queue depth',
      value: opsMetrics ? opsMetrics.queuedJobs + opsMetrics.retryingJobs : s.processingCount,
      tone: 'text-[#00749c]',
    },
    {
      label: 'Pending approvals',
      value: s.pendingRecommendations,
      tone: 'text-[#003b4f]',
    },
    {
      label: 'Reports available',
      value: s.reportsAvailable,
      tone: 'text-[#003b4f]',
    },
  ];

  const configNeeded = controlCentre.features.filter(
    (f) => f.activationStatus === 'config_required' || f.activationStatus === 'unhealthy'
  );
  const recentRuns = controlCentre.executionHistory.slice(0, 5);
  const recentReports = controlCentre.reports.slice(0, 5);

  const quickActions = [
    {
      label: 'All AI Features',
      desc: `Browse & run all ${s.totalDiscovered} capabilities`,
      icon: Sparkles,
      onClick: () => onNavigateSection('features'),
    },
    {
      label: 'AI Workspace',
      desc: 'Multi-turn specialist advisor & analysis modes',
      icon: MessageSquare,
      onClick: () => onNavigateSection('chat'),
    },
    {
      label: 'AI Reports',
      desc: `${s.reportsAvailable} report(s) with CSV & Markdown export`,
      icon: FileText,
      onClick: () => onNavigateSection('reports'),
    },
    {
      label: 'Execution History',
      desc: `${controlCentre.executionHistory.length} real run(s) & retry controls`,
      icon: History,
      onClick: () => onNavigateSection('history'),
    },
    {
      label: 'Settings & Config',
      desc: 'AI provider, GSC env vars & CareBot setup',
      icon: Settings2,
      onClick: () => onNavigateSection('settings'),
    },
    {
      label: 'Health & Diagnostics',
      desc: 'Backend, auth, provider & Stage 3 checklist',
      icon: Activity,
      onClick: () => onNavigateSection('diagnostics'),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-[#003b4f]">
            AI Advisor Control Centre
          </h3>
          <p className="text-xs text-[#57626c]">
            Live operational overview of every discovered AI feature, backend status, recent analyses, reports, and approval-gated recommendations.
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

      {/* Operations loading / error recovery */}
      {operationsError && !operations && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-800">
          <span>Operations telemetry unavailable: {operationsError}</span>
          {onRetryOperations && (
            <button
              type="button"
              onClick={() => void onRetryOperations()}
              className="rounded-lg border border-rose-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-rose-800 hover:bg-rose-100 cursor-pointer"
            >
              Retry Operations
            </button>
          )}
        </div>
      )}
      {operationsLoading && !operations && (
        <div className="flex items-center gap-2 rounded-xl border border-[#dde6eb] bg-[#f7f9fa] px-4 py-2.5 text-xs text-[#57626c]">
          <Loader2 className="h-3.5 w-3.5 animate-spin text-[#00749c]" />
          Loading live queue, recurring schedules, and authoritative 8-state statuses…
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-9 gap-2.5">
        {kpis.map((k) => (
          <div key={k.label} className="rounded-xl border border-[#dde6eb] bg-white px-3 py-2.5">
            <div className="text-[11px] font-medium text-[#57626c] leading-tight">{k.label}</div>
            <div className={`mt-1 text-lg font-bold tabular-nums ${k.tone}`}>{k.value}</div>
          </div>
        ))}
      </div>

      {/* Live Execution, Schedule, Provider & Full Analysis Summary */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3 text-xs">
        <div className="rounded-xl border border-[#dde6eb] bg-white p-3.5 space-y-1">
          <div className="text-[10px] font-semibold uppercase tracking-wide text-[#57626c]">Current Queue Execution</div>
          <div className="font-semibold text-[#003b4f] truncate">
            {currentRunningJob
              ? `${currentRunningJob.label} (${currentRunningJob.status})`
              : operations
                ? 'Idle — no job executing'
                : 'Unavailable'}
          </div>
          <div className="text-[11px] text-[#57626c]">
            {opsMetrics
              ? `Done: ${opsMetrics.completedJobs} · Failed: ${opsMetrics.failedJobs} · Cancelled: ${opsMetrics.cancelledJobs} · Retrying: ${opsMetrics.retryingJobs}`
              : 'Live queue metrics unavailable'}
          </div>
        </div>
        <div className="rounded-xl border border-[#dde6eb] bg-white p-3.5 space-y-1">
          <div className="text-[10px] font-semibold uppercase tracking-wide text-[#57626c]">Recurring Schedules</div>
          <div className="font-semibold text-[#003b4f]">
            {operations
              ? `${enabledSchedulesCount} active · ${pausedSchedulesCount} paused (${operations.schedules.length} total)`
              : 'Unavailable'}
          </div>
          <div className="text-[11px] text-[#57626c]">
            {opsMetrics?.nextScheduledJob
              ? `Next: ${opsMetrics.nextScheduledJob.label} (${formatIso(opsMetrics.nextScheduledJob.nextDueAtIso)})`
              : operations
                ? 'No schedule due'
                : 'Load Operations to inspect schedules'}
          </div>
        </div>
        <div className="rounded-xl border border-[#dde6eb] bg-white p-3.5 space-y-1">
          <div className="text-[10px] font-semibold uppercase tracking-wide text-[#57626c]">AI Provider &amp; Models</div>
          <div className="font-semibold text-[#003b4f]">
            {operations?.providerResilience
              ? `${operations.providerResilience.configured ? 'Configured' : 'Not configured'} · ${operations.providerResilience.availability.replace('_', ' ')}`
              : healthState
                ? getAdvisorHealthBadgeMeta(healthState.providerStatus).label
                : 'Unavailable'}
          </div>
          <div className="text-[11px] font-mono text-[#57626c] truncate">
            {operations?.providerResilience?.primaryModel
              ? `${operations.providerResilience.primaryModel} (fb: ${operations.providerResilience.fallbackModel || 'default'})`
              : 'Model info unavailable'}
          </div>
        </div>
        <div className="rounded-xl border border-[#dde6eb] bg-white p-3.5 space-y-1">
          <div className="text-[10px] font-semibold uppercase tracking-wide text-[#57626c]">Last Full Website Analysis</div>
          <div className="font-semibold text-[#003b4f]">
            {opsMetrics?.lastFullWebsiteAnalysisIso
              ? formatIso(opsMetrics.lastFullWebsiteAnalysisIso)
              : 'Not yet recorded'}
          </div>
          <div className="text-[11px] text-[#57626c]">
            {operations?.latestDeepAnalysis
              ? `Overall ${operations.latestDeepAnalysis.scores.overall}/100 · ${operations.latestDeepAnalysis.pagesAudited} public pages`
              : 'Run Full Website Analysis in AI Workspace'}
          </div>
        </div>
      </div>

      {/* Quick Navigation Tiles */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {quickActions.map((qa) => {
          const Icon = qa.icon;
          return (
            <button
              key={qa.label}
              type="button"
              onClick={qa.onClick}
              className="flex items-start gap-3 rounded-2xl border border-[#dde6eb] bg-white p-4 text-left hover:border-[#00749c] hover:bg-[#f7f9fa] transition-colors cursor-pointer"
            >
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#003b4f]/5 text-[#00749c] shrink-0">
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block text-xs font-bold text-[#003b4f]">{qa.label}</span>
                <span className="block text-[11px] text-[#57626c] mt-0.5">{qa.desc}</span>
              </span>
            </button>
          );
        })}
      </div>

      {/* Attention / Configuration Required */}
      {configNeeded.length > 0 && (
        <section className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-bold text-amber-950">
            <AlertTriangle className="h-4 w-4 text-amber-700 shrink-0" />
            <span>Features Requiring Configuration or Attention ({configNeeded.length})</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {configNeeded.map((feat) => (
              <div
                key={feat.id}
                className="flex flex-col justify-between gap-2 rounded-xl border border-amber-200 bg-white p-3"
              >
                <div>
                  <div className="text-xs font-bold text-[#003b4f]">{feat.name}</div>
                  <p className="text-[11px] text-[#57626c] mt-0.5">
                    {feat.configRequirements[0] || feat.errorOrReason || 'Configuration required.'}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => onConfigureFeature(feat.id)}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#003b4f] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#00749c] cursor-pointer"
                  >
                    <Settings2 className="h-3 w-3" />
                    Configure
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenTarget(feat.openTarget)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#dde6eb] bg-[#f7f9fa] px-2.5 py-1 text-[11px] font-semibold text-[#003b4f] hover:bg-[#dde6eb]/50 cursor-pointer"
                  >
                    Open module
                    <ArrowUpRight className="h-3 w-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Recent Runs & Recent Reports */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="rounded-2xl border border-[#dde6eb] bg-white p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-xs font-bold uppercase tracking-wide text-[#003b4f]">
              Recent AI Executions
            </h4>
            <button
              type="button"
              onClick={() => onViewHistory('all')}
              className="text-[11px] font-semibold text-[#00749c] hover:underline cursor-pointer"
            >
              View all ({controlCentre.executionHistory.length})
            </button>
          </div>
          {recentRuns.length > 0 ? (
            <div className="divide-y divide-[#dde6eb]">
              {recentRuns.map((run) => (
                <div key={run.id} className="py-2 flex items-start justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <div className="font-semibold text-[#003b4f] truncate">{run.featureName}</div>
                    <div className="text-[11px] text-[#57626c] truncate">{run.resultSummary}</div>
                    <div className="text-[10px] font-mono text-[#57626c] mt-0.5">
                      {formatIso(run.executedAtIso)}
                      {run.durationMs !== undefined && run.durationMs !== null
                        ? ` · ${formatDuration(run.durationMs)}`
                        : ''}
                    </div>
                  </div>
                  <span
                    className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                      run.status === 'completed'
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        : run.status === 'fallback'
                          ? 'bg-amber-50 text-amber-900 border-amber-200'
                          : 'bg-rose-50 text-rose-800 border-rose-200'
                    }`}
                  >
                    {run.status}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-[#57626c] py-4 text-center">
              No executions recorded yet. Open All AI Features to run your first analysis.
            </p>
          )}
        </section>

        <section className="rounded-2xl border border-[#dde6eb] bg-white p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-xs font-bold uppercase tracking-wide text-[#003b4f]">
              Latest AI Reports
            </h4>
            <button
              type="button"
              onClick={() => onNavigateSection('reports')}
              className="text-[11px] font-semibold text-[#00749c] hover:underline cursor-pointer"
            >
              View all ({controlCentre.reports.length})
            </button>
          </div>
          {recentReports.length > 0 ? (
            <div className="divide-y divide-[#dde6eb]">
              {recentReports.map((rep) => (
                <button
                  key={rep.id}
                  type="button"
                  onClick={() => onViewReport(rep.id)}
                  className="w-full py-2 flex items-start justify-between gap-3 text-left hover:bg-[#f7f9fa] rounded-lg px-1 cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#003b4f] truncate">{rep.title}</div>
                    <div className="text-[11px] text-[#57626c]">
                      {rep.featureName} · {formatIso(rep.generatedAtIso)}
                    </div>
                  </div>
                  <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${priorityClass(rep.priority)}`}>
                    {rep.priority}
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <p className="text-xs text-[#57626c] py-4 text-center">
              No reports available yet.
            </p>
          )}
        </section>
      </div>

      {healthState && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#dde6eb] bg-[#f7f9fa] px-4 py-2.5 text-[11px] text-[#57626c]">
          <span>
            Live snapshot generated {formatIso(controlCentre.generatedAtIso)} · Provider:{' '}
            <strong className="text-[#003b4f]">
              {getAdvisorHealthBadgeMeta(healthState.providerStatus).label}
            </strong>
          </span>
          <button
            type="button"
            onClick={() => onNavigateSection('diagnostics')}
            className="font-semibold text-[#00749c] hover:underline cursor-pointer"
          >
            Open full Health &amp; Diagnostics →
          </button>
        </div>
      )}
    </div>
  );
}

/* =========================================================================
 * 2. All AI Features Directory (with Run Options Panel + Zero Dead Buttons)
 * ========================================================================= */
interface FeaturesDirectoryViewProps {
  controlCentre: AiControlCentreSnapshot;
  authoritativeStatuses?: AuthoritativeFeatureStatusEntry[];
  busyFeatureId: string | null;
  refreshing: boolean;
  onRefresh: () => Promise<void>;
  onOpenTarget: (target: AiFeatureOpenTarget) => void;
  onRunFeature: (featureId: string, options?: Record<string, unknown>) => Promise<void>;
  onToggleFeature: (featureId: string, enabled: boolean) => Promise<void>;
  onViewReport: (reportId: string) => void;
  onViewHistory: (featureId: string) => void;
  onConfigureFeature: (featureId: string) => void;
}

export function AiFeaturesDirectoryView({
  controlCentre,
  authoritativeStatuses = [],
  busyFeatureId,
  refreshing,
  onRefresh,
  onOpenTarget,
  onRunFeature,
  onToggleFeature,
  onViewReport,
  onViewHistory,
  onConfigureFeature,
}: FeaturesDirectoryViewProps) {
  const [search, setSearch] = useState('');
  const [moduleFilter, setModuleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [expandedOptionsId, setExpandedOptionsId] = useState<string | null>(null);
  const [inspectedId, setInspectedId] = useState<string | null>(null);
  const [confirmAction, setConfirmAction] = useState<{
    featureId: string;
    kind: 'run' | 'disable' | 'enable';
    label: string;
  } | null>(null);
  const [runOptionValues, setRunOptionValues] = useState<Record<string, Record<string, unknown>>>({});

  const authStatusMap = useMemo(() => {
    const map = new Map<string, AuthoritativeFeatureStatusEntry>();
    for (const entry of authoritativeStatuses) {
      map.set(entry.id, entry);
    }
    return map;
  }, [authoritativeStatuses]);

  const modules = useMemo(
    () => Array.from(new Set(controlCentre.features.map((f) => f.module))).sort(),
    [controlCentre.features]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return controlCentre.features.filter((f) => {
      const authEntry = authStatusMap.get(f.id);
      if (moduleFilter !== 'all' && f.module !== moduleFilter) return false;
      if (statusFilter !== 'all') {
        if (['ACTIVE', 'READY', 'CONFIG_REQUIRED', 'DEGRADED', 'DISABLED', 'RUNNING', 'FAILED', 'NOT_IMPLEMENTED'].includes(statusFilter)) {
          if (authEntry?.status !== statusFilter) return false;
        } else if (f.activationStatus !== statusFilter) {
          return false;
        }
      }
      if (categoryFilter !== 'all' && f.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        f.id.toLowerCase().includes(q) ||
        f.name.toLowerCase().includes(q) ||
        f.description.toLowerCase().includes(q) ||
        f.module.toLowerCase().includes(q) ||
        f.availableFunctionality.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [controlCentre.features, authStatusMap, search, moduleFilter, statusFilter, categoryFilter]);

  const getOptionDefaults = (feat: AiFeatureRegistryEntry): Record<string, unknown> => {
    const existing = runOptionValues[feat.id] || {};
    const out: Record<string, unknown> = { ...existing };
    for (const field of feat.runOptionsSchema || []) {
      if (out[field.key] === undefined && field.defaultValue !== undefined) {
        out[field.key] = field.defaultValue;
      }
    }
    return out;
  };

  const setOptionValue = (featureId: string, key: string, value: unknown) => {
    setRunOptionValues((prev) => ({
      ...prev,
      [featureId]: { ...(prev[featureId] || {}), [key]: value },
    }));
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-[#003b4f]">
            All AI Features ({filtered.length} of {controlCentre.features.length})
          </h3>
          <p className="text-xs text-[#57626c]">
            Server-enforced feature controls connected directly to real Express APIs. Disabling a feature blocks both hub and direct endpoint execution.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void onRefresh()}
          disabled={refreshing}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#00749c]/30 bg-white px-3 py-1.5 text-xs font-semibold text-[#003b4f] hover:bg-[#f7f9fa] disabled:opacity-50 cursor-pointer shrink-0"
        >
          {refreshing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
          Refresh directory
        </button>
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
          {authoritativeStatuses.length > 0 && (
            <optgroup label="Authoritative 8-state">
              <option value="ACTIVE">Active</option>
              <option value="READY">Ready</option>
              <option value="CONFIG_REQUIRED">Config required</option>
              <option value="DEGRADED">Degraded</option>
              <option value="DISABLED">Disabled</option>
              <option value="RUNNING">Running</option>
              <option value="FAILED">Failed</option>
              <option value="NOT_IMPLEMENTED">Not implemented</option>
            </optgroup>
          )}
          <optgroup label="Registry state">
            <option value="active">Active &amp; operational</option>
            <option value="available_disabled">Available (disabled)</option>
            <option value="config_required">Config required</option>
            <option value="unhealthy">Failed / unhealthy</option>
            <option value="unavailable">Unavailable</option>
          </optgroup>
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
          <option value="conversion">Conversion &amp; Leads</option>
          <option value="bi">Business Intelligence</option>
          <option value="care">Care &amp; Maintenance</option>
          <option value="support">Support Desk</option>
          <option value="strategy">Strategy &amp; Cross-Module</option>
          <option value="automation">Automation</option>
          <option value="assistant">Assistants</option>
        </select>
      </div>

      {/* Feature Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {filtered.map((feat: AiFeatureRegistryEntry) => {
          const authEntry = authStatusMap.get(feat.id);
          const st = authEntry
            ? authoritativeStatusMeta(authEntry.status)
            : activationMeta(feat.activationStatus);
          const busy = busyFeatureId === feat.id;
          const hasOptions = Boolean(feat.runOptionsSchema && feat.runOptionsSchema.length > 0);
          const optionsOpen = expandedOptionsId === feat.id;
          const inspectOpen = inspectedId === feat.id;
          const optionValues = getOptionDefaults(feat);
          const confirmHere = confirmAction?.featureId === feat.id ? confirmAction : null;
          const statusNote = authEntry?.reason || feat.errorOrReason;

          return (
            <article
              key={feat.id}
              className="flex flex-col justify-between rounded-2xl border border-[#dde6eb] bg-white p-4 space-y-3"
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#00749c]">
                      <span>{feat.module}</span>
                      <code className="rounded bg-[#f7f9fa] border border-[#dde6eb] px-1.5 py-0.5 text-[10px] font-mono normal-case text-[#57626c]">
                        {feat.id}
                      </code>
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

                {(feat.configRequirements.length > 0 || statusNote) && (
                  <div className="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-2 text-[11px] text-amber-900 space-y-0.5">
                    <div className="flex items-center gap-1.5 font-semibold">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                      <span>Configuration / status note</span>
                    </div>
                    {statusNote && <p>{statusNote}</p>}
                    {feat.configRequirements.map((req) => (
                      <p key={req}>• {req}</p>
                    ))}
                  </div>
                )}

                {inspectOpen && (
                  <div className="rounded-xl border border-[#dde6eb] bg-[#f7f9fa] p-3 text-[11px] space-y-1.5">
                    <div className="font-bold text-[#003b4f]">Feature Inspection</div>
                    <div><strong>ID:</strong> <code className="font-mono">{feat.id}</code></div>
                    <div><strong>Backend endpoint:</strong> <code className="font-mono">{feat.endpointRef}</code></div>
                    <div><strong>Authoritative state:</strong> {authEntry ? authEntry.status : feat.activationStatus}</div>
                    <div><strong>Input requirements:</strong> {hasOptions ? feat.runOptionsSchema!.map((f) => f.label).join(', ') : 'Uses current workspace records (no required manual inputs)'}</div>
                    <div><strong>Toggleable:</strong> {feat.toggleable ? 'Yes' : 'No (core or config-gated)'} · <strong>Can run from hub:</strong> {feat.canRunFromHub ? 'Yes' : 'No (open module to use)'}</div>
                    <div><strong>Last result:</strong> {feat.latestResultSummary || 'No run recorded yet'}</div>
                    <div><strong>Permissions:</strong> {feat.requiredPermissions}</div>
                  </div>
                )}

                {confirmHere && (
                  <div
                    role="alertdialog"
                    aria-label={`Confirm ${confirmHere.kind} for ${feat.name}`}
                    className="rounded-xl border border-[#00749c]/40 bg-sky-50 px-3 py-2.5 text-[11px] text-[#003b4f] flex flex-wrap items-center justify-between gap-2"
                  >
                    <span>
                      Confirm <strong>{confirmHere.label}</strong> for <strong>{feat.name}</strong>?
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => {
                          const action = confirmHere;
                          setConfirmAction(null);
                          if (action.kind === 'run') {
                            void onRunFeature(feat.id, getOptionDefaults(feat));
                          } else {
                            void onToggleFeature(feat.id, action.kind === 'enable');
                          }
                        }}
                        className="rounded-lg bg-[#003b4f] px-2.5 py-1 font-semibold text-white hover:bg-[#00749c] cursor-pointer"
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmAction(null)}
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 font-semibold text-[#57626c] hover:text-[#003b4f] cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}

                {/* Inline Run Options Panel */}
                {optionsOpen && hasOptions && feat.canRunFromHub && (
                  <div className="rounded-xl border border-[#00749c]/25 bg-[#f7f9fa] p-3 space-y-2.5">
                    <div className="text-[11px] font-bold text-[#003b4f]">
                      Run options for {feat.name}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {feat.runOptionsSchema!.map((field) => {
                        const val = optionValues[field.key];
                        if (field.type === 'boolean') {
                          return (
                            <label
                              key={field.key}
                              className="flex items-center gap-2 text-[11px] text-[#2e2e2e] cursor-pointer"
                            >
                              <input
                                type="checkbox"
                                checked={Boolean(val)}
                                onChange={(e) => setOptionValue(feat.id, field.key, e.target.checked)}
                                className="rounded border-[#ccd9e0]"
                              />
                              <span>{field.label}</span>
                            </label>
                          );
                        }
                        if (field.type === 'select') {
                          return (
                            <label key={field.key} className="space-y-1 text-[11px]">
                              <span className="font-semibold text-[#003b4f]">{field.label}</span>
                              <select
                                value={String(val ?? '')}
                                onChange={(e) => setOptionValue(feat.id, field.key, e.target.value)}
                                className="w-full rounded-lg border border-[#dde6eb] bg-white px-2 py-1.5 text-xs text-[#2e2e2e]"
                              >
                                {(field.options || []).map((opt) => (
                                  <option key={opt} value={opt}>{opt}</option>
                                ))}
                              </select>
                            </label>
                          );
                        }
                        return (
                          <label key={field.key} className="space-y-1 text-[11px] sm:col-span-2">
                            <span className="font-semibold text-[#003b4f]">{field.label}</span>
                            <input
                              type="text"
                              value={String(val ?? '')}
                              placeholder={field.placeholder || ''}
                              onChange={(e) => setOptionValue(feat.id, field.key, e.target.value)}
                              className="w-full rounded-lg border border-[#dde6eb] bg-white px-2.5 py-1.5 text-xs text-[#2e2e2e]"
                            />
                          </label>
                        );
                      })}
                    </div>
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        disabled={
                          busy ||
                          feat.activationStatus === 'config_required' ||
                          feat.activationStatus === 'available_disabled' ||
                          feat.activationStatus === 'unavailable'
                        }
                        onClick={() => void onRunFeature(feat.id, optionValues)}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#00749c] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#003b4f] disabled:opacity-45 cursor-pointer"
                      >
                        {busy ? <Loader2 className="h-3 w-3 animate-spin" /> : <Play className="h-3 w-3" />}
                        Execute with options
                      </button>
                      <button
                        type="button"
                        onClick={() => setExpandedOptionsId(null)}
                        className="text-[11px] font-semibold text-[#57626c] hover:text-[#003b4f] cursor-pointer"
                      >
                        Close
                      </button>
                    </div>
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
                  Open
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
                    onClick={() =>
                      setConfirmAction({
                        featureId: feat.id,
                        kind: 'run',
                        label: 'execute analysis',
                      })
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-[#00749c] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#00749c] hover:bg-[#00b2d4]/10 disabled:opacity-45 cursor-pointer"
                  >
                    {busy ? <Loader2 className="h-3 w-3 animate-spin" /> : <Play className="h-3 w-3" />}
                    Run
                  </button>
                )}

                {feat.canRunFromHub && hasOptions && (
                  <button
                    type="button"
                    onClick={() => setExpandedOptionsId(optionsOpen ? null : feat.id)}
                    aria-expanded={optionsOpen}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#dde6eb] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#003b4f] hover:bg-[#f7f9fa] cursor-pointer"
                  >
                    <SlidersHorizontal className="h-3 w-3" />
                    Options
                  </button>
                )}

                <button
                  type="button"
                  aria-expanded={inspectOpen}
                  onClick={() => setInspectedId(inspectOpen ? null : feat.id)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#dde6eb] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#003b4f] hover:bg-[#f7f9fa] cursor-pointer"
                >
                  <Info className="h-3 w-3" />
                  Inspect
                  {inspectOpen ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                </button>

                {(feat.id === 'ai-gsc-performance' ||
                  feat.id === 'ai-carebot' ||
                  feat.activationStatus === 'config_required') && (
                  <button
                    type="button"
                    onClick={() => onConfigureFeature(feat.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-[11px] font-semibold text-amber-900 hover:bg-amber-100 cursor-pointer"
                  >
                    <Settings2 className="h-3 w-3" />
                    Configure
                  </button>
                )}

                {feat.latestReportRef && (
                  <button
                    type="button"
                    onClick={() => onViewReport(feat.latestReportRef!)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#dde6eb] bg-[#f7f9fa] px-2.5 py-1.5 text-[11px] font-semibold text-[#003b4f] hover:bg-[#dde6eb]/60 cursor-pointer"
                  >
                    <FileText className="h-3 w-3" />
                    Report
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
                    onClick={() =>
                      setConfirmAction({
                        featureId: feat.id,
                        kind: feat.enabledByAdmin ? 'disable' : 'enable',
                        label: feat.enabledByAdmin ? 'disable feature' : 'enable feature',
                      })
                    }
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

/* =========================================================================
 * 3. Unified AI Reports Centre (with Feature & Date filters + Exports)
 * ========================================================================= */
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
  const [featureFilter, setFeatureFilter] = useState('all');
  const [moduleFilter, setModuleFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'priority'>('newest');
  const [exporting, setExporting] = useState<string | null>(null);

  const modules = useMemo(
    () => Array.from(new Set(controlCentre.reports.map((r) => r.module))).sort(),
    [controlCentre.reports]
  );

  const featureOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const r of controlCentre.reports) {
      map.set(r.featureId, r.featureName);
    }
    return Array.from(map.entries()).sort((a, b) => a[1].localeCompare(b[1]));
  }, [controlCentre.reports]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const fromMs = dateFrom ? Date.parse(`${dateFrom}T00:00:00.000Z`) : null;
    const toMs = dateTo ? Date.parse(`${dateTo}T23:59:59.999Z`) : null;
    const prioWeight: Record<string, number> = { critical: 4, high: 3, medium: 2, low: 1, info: 0 };
    const list = controlCentre.reports.filter((r) => {
      if (featureFilter !== 'all' && r.featureId !== featureFilter) return false;
      if (moduleFilter !== 'all' && r.module !== moduleFilter) return false;
      if (priorityFilter !== 'all' && r.priority !== priorityFilter) return false;
      if (fromMs !== null || toMs !== null) {
        const repMs = r.generatedAtIso ? Date.parse(r.generatedAtIso) : NaN;
        if (Number.isNaN(repMs)) return false;
        if (fromMs !== null && repMs < fromMs) return false;
        if (toMs !== null && repMs > toMs) return false;
      }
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
  }, [controlCentre.reports, search, featureFilter, moduleFilter, priorityFilter, dateFrom, dateTo, sortBy]);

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

  const hasFilters =
    search !== '' ||
    featureFilter !== 'all' ||
    moduleFilter !== 'all' ||
    priorityFilter !== 'all' ||
    dateFrom !== '' ||
    dateTo !== '';

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-bold text-[#003b4f]">Unified AI Reports Centre</h3>
          <p className="text-xs text-[#57626c]">
            Filter real reports by AI feature, module, priority, or date range — with CSV and Markdown exports and zero client PII.
          </p>
        </div>
        {hasFilters && (
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setFeatureFilter('all');
              setModuleFilter('all');
              setPriorityFilter('all');
              setDateFrom('');
              setDateTo('');
            }}
            className="text-xs font-semibold text-[#00749c] hover:underline cursor-pointer"
          >
            Clear filters
          </button>
        )}
      </div>

      <div className="space-y-2.5 rounded-xl border border-[#dde6eb] bg-white p-3">
        <div className="flex flex-col md:flex-row gap-2.5">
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
            value={featureFilter}
            onChange={(e) => setFeatureFilter(e.target.value)}
            aria-label="Filter reports by AI feature"
            className="rounded-lg border border-[#dde6eb] bg-[#f7f9fa] px-2.5 py-2 text-xs text-[#2e2e2e]"
          >
            <option value="all">All AI features</option>
            {featureOptions.map(([id, name]) => (
              <option key={id} value={id}>{name}</option>
            ))}
          </select>
          <select
            value={moduleFilter}
            onChange={(e) => setModuleFilter(e.target.value)}
            aria-label="Filter reports by module"
            className="rounded-lg border border-[#dde6eb] bg-[#f7f9fa] px-2.5 py-2 text-xs text-[#2e2e2e]"
          >
            <option value="all">All modules</option>
            {modules.map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            aria-label="Filter reports by priority"
            className="rounded-lg border border-[#dde6eb] bg-[#f7f9fa] px-2.5 py-1.5 text-xs text-[#2e2e2e]"
          >
            <option value="all">All priorities</option>
            <option value="critical">Critical</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
            <option value="info">Info</option>
          </select>
          <label className="inline-flex items-center gap-1.5 text-[11px] text-[#57626c]">
            <span>From</span>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="rounded-lg border border-[#dde6eb] bg-[#f7f9fa] px-2 py-1 text-xs text-[#2e2e2e]"
            />
          </label>
          <label className="inline-flex items-center gap-1.5 text-[11px] text-[#57626c]">
            <span>To</span>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="rounded-lg border border-[#dde6eb] bg-[#f7f9fa] px-2 py-1 text-xs text-[#2e2e2e]"
            />
          </label>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'newest' | 'oldest' | 'priority')}
            aria-label="Sort reports"
            className="ml-auto rounded-lg border border-[#dde6eb] bg-[#f7f9fa] px-2.5 py-1.5 text-xs text-[#2e2e2e]"
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="priority">Highest priority</option>
          </select>
        </div>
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
                  {rep.featureName} · {formatIso(rep.generatedAtIso)}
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
                    className="inline-flex items-center gap-1 rounded-lg border border-[#00749c]/40 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#003b4f] hover:bg-[#f7f9fa] cursor-pointer disabled:opacity-50"
                  >
                    <Download className="h-3 w-3" />
                    {exporting === `${activeReport.id}:csv` ? 'Exporting…' : 'CSV'}
                  </button>
                  <button
                    type="button"
                    disabled={exporting === `${activeReport.id}:md`}
                    onClick={() => void handleExport(activeReport.id, 'md')}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#00749c]/40 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#003b4f] hover:bg-[#f7f9fa] cursor-pointer disabled:opacity-50"
                  >
                    <Download className="h-3 w-3" />
                    {exporting === `${activeReport.id}:md` ? 'Exporting…' : 'Markdown'}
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

/* =========================================================================
 * 4. Unified AI Execution History (Detail Panel + Retry Action)
 * ========================================================================= */
interface ExecutionHistoryViewProps {
  controlCentre: AiControlCentreSnapshot;
  operationsJobs?: AiOperationsSnapshot['jobs'];
  featureFilter: string;
  retryingFeatureId?: string | null;
  onChangeFeatureFilter: (id: string) => void;
  onViewReport: (reportId: string) => void;
  onRetryExecution?: (entry: UnifiedExecutionHistoryEntry) => Promise<void>;
}

export function AiExecutionHistoryView({
  controlCentre,
  operationsJobs = [],
  featureFilter,
  retryingFeatureId,
  onChangeFeatureFilter,
  onViewReport,
  onRetryExecution,
}: ExecutionHistoryViewProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [selectedEntry, setSelectedEntry] = useState<UnifiedExecutionHistoryEntry | null>(null);

  const retryCountByTarget = useMemo(() => {
    const map = new Map<string, number>();
    for (const j of operationsJobs) {
      if (j.attempts > 1) {
        const prev = map.get(j.targetId) ?? 0;
        map.set(j.targetId, Math.max(prev, j.attempts - 1));
      }
    }
    return map;
  }, [operationsJobs]);

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const fromMs = dateFrom ? Date.parse(`${dateFrom}T00:00:00.000Z`) : null;
    const toMs = dateTo ? Date.parse(`${dateTo}T23:59:59.999Z`) : null;
    return controlCentre.executionHistory.filter((item) => {
      if (featureFilter !== 'all' && item.featureId !== featureFilter) return false;
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (fromMs !== null || toMs !== null) {
        const ms = item.executedAtIso ? Date.parse(item.executedAtIso) : NaN;
        if (Number.isNaN(ms)) return false;
        if (fromMs !== null && ms < fromMs) return false;
        if (toMs !== null && ms > toMs) return false;
      }
      if (!q) return true;
      return (
        item.id.toLowerCase().includes(q) ||
        item.featureName.toLowerCase().includes(q) ||
        item.requestedAnalysis.toLowerCase().includes(q) ||
        item.resultSummary.toLowerCase().includes(q) ||
        (item.errorDetails || '').toLowerCase().includes(q)
      );
    });
  }, [controlCentre.executionHistory, featureFilter, statusFilter, search, dateFrom, dateTo]);

  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-base font-bold text-[#003b4f]">Unified AI Execution History ({rows.length})</h3>
        <p className="text-xs text-[#57626c]">
          Real recorded executions with search, date filters, duration, retry counts, data sources, safe error summaries, detail view, and retry controls.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2.5 rounded-xl border border-[#dde6eb] bg-white p-3">
        <label className="relative flex-1 min-w-[180px]">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[#57626c]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search execution ID, feature, summary, or error…"
            className="w-full rounded-lg border border-[#dde6eb] bg-[#f7f9fa] pl-8 pr-3 py-2 text-xs text-[#2e2e2e] focus:border-[#00749c] focus:outline-none"
          />
        </label>
        <select
          value={featureFilter}
          onChange={(e) => onChangeFeatureFilter(e.target.value)}
          aria-label="Filter executions by AI feature"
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
          aria-label="Filter executions by status"
          className="rounded-lg border border-[#dde6eb] bg-[#f7f9fa] px-2.5 py-2 text-xs text-[#2e2e2e]"
        >
          <option value="all">All statuses</option>
          <option value="completed">Completed</option>
          <option value="fallback">Local fallback</option>
          <option value="failed">Failed</option>
        </select>
        <label className="inline-flex items-center gap-1 text-[11px] text-[#57626c]">
          <span>From</span>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="rounded-lg border border-[#dde6eb] bg-[#f7f9fa] px-2 py-1.5 text-xs text-[#2e2e2e]"
          />
        </label>
        <label className="inline-flex items-center gap-1 text-[11px] text-[#57626c]">
          <span>To</span>
          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="rounded-lg border border-[#dde6eb] bg-[#f7f9fa] px-2 py-1.5 text-xs text-[#2e2e2e]"
          />
        </label>
      </div>

      {/* Selected Execution Detail Panel */}
      {selectedEntry && (
        <section className="rounded-2xl border border-[#00749c]/40 bg-[#f7f9fa] p-4 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-[11px] font-mono text-[#00749c]">Execution ID: {selectedEntry.id}</div>
              <h4 className="text-sm font-bold text-[#003b4f] mt-0.5">
                {selectedEntry.featureName} — {selectedEntry.requestedAnalysis}
              </h4>
            </div>
            <button
              type="button"
              onClick={() => setSelectedEntry(null)}
              className="rounded-lg border border-[#dde6eb] bg-white p-1.5 text-[#57626c] hover:text-[#003b4f] cursor-pointer"
              aria-label="Close execution details"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-[11px]">
            <div className="rounded-lg border border-[#dde6eb] bg-white p-2.5">
              <div className="text-[#57626c]">Started</div>
              <div className="font-mono text-[#003b4f] mt-0.5">
                {formatIso(selectedEntry.startedAtIso || selectedEntry.executedAtIso)}
              </div>
            </div>
            <div className="rounded-lg border border-[#dde6eb] bg-white p-2.5">
              <div className="text-[#57626c]">Completed</div>
              <div className="font-mono text-[#003b4f] mt-0.5">
                {formatIso(selectedEntry.completedAtIso || selectedEntry.executedAtIso)}
              </div>
            </div>
            <div className="rounded-lg border border-[#dde6eb] bg-white p-2.5">
              <div className="text-[#57626c]">Duration</div>
              <div className="font-mono text-[#003b4f] mt-0.5">
                {formatDuration(selectedEntry.durationMs)}
              </div>
            </div>
            <div className="rounded-lg border border-[#dde6eb] bg-white p-2.5">
              <div className="text-[#57626c]">Origin / Status / Retries</div>
              <div className="font-semibold text-[#003b4f] mt-0.5 capitalize">
                {selectedEntry.origin} · {selectedEntry.status} · {retryCountByTarget.get(selectedEntry.featureId) ?? 0} retr{(retryCountByTarget.get(selectedEntry.featureId) ?? 0) === 1 ? 'y' : 'ies'}
              </div>
            </div>
          </div>
          <div className="rounded-lg border border-[#dde6eb] bg-white p-3 text-xs space-y-1.5">
            <div>
              <span className="font-semibold text-[#003b4f]">Data sources used:</span>{' '}
              <span className="text-[#57626c]">
                {selectedEntry.dataSourcesUsed.length > 0
                  ? selectedEntry.dataSourcesUsed.join(', ')
                  : 'None recorded'}
              </span>
            </div>
            <div>
              <span className="font-semibold text-[#003b4f]">Result summary:</span>{' '}
              <span className="text-[#2e2e2e]">{selectedEntry.resultSummary}</span>
            </div>
            {selectedEntry.errorDetails && (
              <div className="text-rose-700">
                <span className="font-semibold">Error details:</span> {selectedEntry.errorDetails}
              </div>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {selectedEntry.reportRef && (
              <button
                type="button"
                onClick={() => onViewReport(selectedEntry.reportRef!)}
                className="inline-flex items-center gap-1 rounded-lg bg-[#003b4f] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#00749c] cursor-pointer"
              >
                <FileText className="h-3 w-3" />
                Open linked report
              </button>
            )}
            {selectedEntry.status === 'failed' &&
              selectedEntry.retryable !== false &&
              onRetryExecution && (
                <button
                  type="button"
                  disabled={retryingFeatureId === selectedEntry.featureId}
                  onClick={() => void onRetryExecution(selectedEntry)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#00749c] bg-white px-3 py-1.5 text-[11px] font-semibold text-[#00749c] hover:bg-[#00b2d4]/10 disabled:opacity-50 cursor-pointer"
                >
                  {retryingFeatureId === selectedEntry.featureId ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <RotateCcw className="h-3 w-3" />
                  )}
                  Retry execution
                </button>
              )}
          </div>
        </section>
      )}

      <div className="overflow-x-auto rounded-2xl border border-[#dde6eb] bg-white">
        <table className="min-w-full divide-y divide-[#dde6eb] text-xs">
          <thead className="bg-[#f7f9fa] text-left text-[11px] font-semibold uppercase tracking-wide text-[#57626c]">
            <tr>
              <th className="px-3.5 py-2.5">When / Duration</th>
              <th className="px-3.5 py-2.5">Feature / ID</th>
              <th className="px-3.5 py-2.5">Analysis &amp; Sources</th>
              <th className="px-3.5 py-2.5">Result / Error</th>
              <th className="px-3.5 py-2.5">Status</th>
              <th className="px-3.5 py-2.5">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#dde6eb]">
            {rows.map((ev) => {
              const isSelected = selectedEntry?.id === ev.id;
              return (
                <tr
                  key={ev.id}
                  className={`align-top cursor-pointer ${
                    isSelected ? 'bg-[#00b2d4]/10' : 'hover:bg-[#f7f9fa]/60'
                  }`}
                  onClick={() => setSelectedEntry(ev)}
                >
                  <td className="px-3.5 py-2.5 whitespace-nowrap text-[#57626c]">
                    <div>{formatIso(ev.executedAtIso)}</div>
                    <div className="text-[10px] font-mono">
                      {formatDuration(ev.durationMs)}
                      {(retryCountByTarget.get(ev.featureId) ?? 0) > 0
                        ? ` · ${retryCountByTarget.get(ev.featureId)} retr${retryCountByTarget.get(ev.featureId) === 1 ? 'y' : 'ies'}`
                        : ''}
                    </div>
                  </td>
                  <td className="px-3.5 py-2.5">
                    <div className="font-semibold text-[#003b4f]">{ev.featureName}</div>
                    <div className="text-[10px] font-mono text-[#57626c]">{ev.id}</div>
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
                  <td
                    className="px-3.5 py-2.5 whitespace-nowrap space-y-1"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedEntry(ev)}
                      className="block text-[11px] font-semibold text-[#003b4f] hover:underline cursor-pointer"
                    >
                      Details
                    </button>
                    {ev.reportRef && (
                      <button
                        type="button"
                        onClick={() => onViewReport(ev.reportRef!)}
                        className="block text-[11px] font-semibold text-[#00749c] hover:underline cursor-pointer"
                      >
                        View report
                      </button>
                    )}
                    {ev.status === 'failed' && ev.retryable !== false && onRetryExecution && (
                      <button
                        type="button"
                        disabled={retryingFeatureId === ev.featureId}
                        onClick={() => void onRetryExecution(ev)}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-700 hover:underline cursor-pointer disabled:opacity-50"
                      >
                        <RotateCcw className="h-3 w-3" />
                        Retry
                      </button>
                    )}
                    {ev.approvalOutcome && (
                      <span className="block text-[10px] text-[#57626c]">{ev.approvalOutcome}</span>
                    )}
                  </td>
                </tr>
              );
            })}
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

/* =========================================================================
 * 5. Settings & Configuration (Non-secret Provider + GSC + Live CareBot Editor)
 * ========================================================================= */
interface SettingsConfigViewProps {
  settings: AiPlatformSettingsSummary | null;
  loading: boolean;
  focusFeatureId?: string | null;
  onRefresh: () => Promise<void>;
  onSaveCareBotConfig?: (patch: {
    enabled: boolean;
    launcherLabel: string;
    launcherSubLabel: string;
    welcomeMessage: string;
    quickPrompts: string[];
    customNotes: string;
  }) => Promise<void>;
}

export function AiSettingsConfigView({
  settings,
  loading,
  focusFeatureId,
  onRefresh,
  onSaveCareBotConfig,
}: SettingsConfigViewProps) {
  const [cbEnabled, setCbEnabled] = useState(false);
  const [cbLabel, setCbLabel] = useState('CareBot');
  const [cbSubLabel, setCbSubLabel] = useState('Ask about WordPress care');
  const [cbWelcome, setCbWelcome] = useState('');
  const [cbPrompts, setCbPrompts] = useState('');
  const [cbNotes, setCbNotes] = useState('');
  const [savingCb, setSavingCb] = useState(false);
  const [cbMsg, setCbMsg] = useState<string | null>(null);
  const [cbErr, setCbErr] = useState<string | null>(null);

  useEffect(() => {
    if (!settings?.carebot) return;
    setCbEnabled(settings.carebot.enabled);
    setCbLabel(settings.carebot.launcherLabel || 'CareBot');
    setCbSubLabel(settings.carebot.launcherSubLabel || 'Ask about WordPress care');
    setCbWelcome(settings.carebot.welcomeMessage || '');
    setCbPrompts((settings.carebot.quickPrompts || []).join('\n'));
    setCbNotes(settings.carebot.customNotes || '');
  }, [settings]);

  const handleSaveCareBot = async () => {
    if (!onSaveCareBotConfig) return;
    setSavingCb(true);
    setCbErr(null);
    setCbMsg(null);
    try {
      await onSaveCareBotConfig({
        enabled: cbEnabled,
        launcherLabel: cbLabel.trim() || 'CareBot',
        launcherSubLabel: cbSubLabel.trim() || 'Ask about WordPress care',
        welcomeMessage: cbWelcome.trim(),
        quickPrompts: cbPrompts
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        customNotes: cbNotes.trim(),
      });
      setCbMsg('CareBot configuration saved to Express backend store.');
      await onRefresh();
    } catch (err) {
      setCbErr(err instanceof Error ? err.message : 'Unable to save CareBot configuration.');
    } finally {
      setSavingCb(false);
    }
  };

  if (loading && !settings) {
    return (
      <div className="rounded-2xl border border-[#dde6eb] bg-white p-8 flex items-center justify-center gap-2 text-xs text-[#57626c]">
        <Loader2 className="h-4 w-4 animate-spin text-[#00749c]" />
        Loading non-secret settings &amp; integration status…
      </div>
    );
  }

  const providerBadge = settings
    ? getAdvisorHealthBadgeMeta(settings.provider.connectionStatus)
    : null;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-[#003b4f]">
            Settings &amp; Configuration
          </h3>
          <p className="text-xs text-[#57626c]">
            Read-only non-secret AI provider and Search Console environment status, plus direct CareBot configuration. API keys and tokens are never shown in the browser.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void onRefresh()}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#00749c]/30 bg-white px-3 py-1.5 text-xs font-semibold text-[#003b4f] hover:bg-[#f7f9fa] disabled:opacity-50 cursor-pointer shrink-0"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh status
        </button>
      </div>

      {/* AI Provider Status */}
      {settings && (
        <section className="rounded-2xl border border-[#dde6eb] bg-white p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="text-sm font-bold text-[#003b4f]">AI Provider Configuration</h4>
              <p className="text-xs text-[#57626c]">{settings.provider.name}</p>
            </div>
            {providerBadge && (
              <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${providerBadge.badgeClass}`}>
                {providerBadge.label}
              </span>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <div className="rounded-xl border border-[#dde6eb] bg-[#f7f9fa] p-3">
              <div className="text-[11px] text-[#57626c]">Server env key</div>
              <div className="font-mono font-semibold text-[#003b4f] mt-0.5">
                {settings.provider.apiKeyEnvVar}: {settings.provider.apiKeyPresent ? 'Present' : 'Missing'}
              </div>
            </div>
            <div className="rounded-xl border border-[#dde6eb] bg-[#f7f9fa] p-3">
              <div className="text-[11px] text-[#57626c]">Primary model</div>
              <div className="font-mono font-semibold text-[#003b4f] mt-0.5">
                {settings.provider.primaryModel}
              </div>
            </div>
            <div className="rounded-xl border border-[#dde6eb] bg-[#f7f9fa] p-3">
              <div className="text-[11px] text-[#57626c]">Fallback model</div>
              <div className="font-mono font-semibold text-[#003b4f] mt-0.5">
                {settings.provider.fallbackModel}
              </div>
            </div>
            <div className="rounded-xl border border-[#dde6eb] bg-[#f7f9fa] p-3">
              <div className="text-[11px] text-[#57626c]">Last successful call</div>
              <div className="font-mono text-[#003b4f] mt-0.5 text-[11px]">
                {formatIso(settings.provider.lastSuccessfulRequestIso)}
              </div>
            </div>
          </div>
          {settings.provider.lastErrorMessage && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-900">
              <span className="font-semibold">Latest provider note ({formatIso(settings.provider.lastFailedRequestIso)}):</span>{' '}
              {settings.provider.lastErrorMessage}
            </div>
          )}
        </section>
      )}

      {/* Google Search Console Setup */}
      {settings && (
        <section
          className={`rounded-2xl border bg-white p-5 space-y-3 ${
            focusFeatureId === 'ai-gsc-performance' ? 'border-[#00749c] ring-1 ring-[#00749c]/25' : 'border-[#dde6eb]'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="text-sm font-bold text-[#003b4f]">
                Google Search Console (<span className="font-mono text-xs">ai-gsc-performance</span>)
              </h4>
              <p className="text-xs text-[#57626c]">Read-only Search Console analytics (`webmasters.readonly`).</p>
            </div>
            <span
              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                settings.gsc.status === 'connected'
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  : settings.gsc.status === 'error'
                    ? 'bg-rose-50 text-rose-800 border-rose-200'
                    : 'bg-amber-50 text-amber-900 border-amber-200'
              }`}
            >
              {settings.gsc.status.replace(/_/g, ' ')}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="rounded-xl border border-[#dde6eb] bg-[#f7f9fa] p-3">
              <div className="text-[11px] text-[#57626c] font-mono">GSC_SITE_URL</div>
              <div className="font-semibold text-[#003b4f] mt-0.5">
                {settings.gsc.siteUrlConfigured ? settings.gsc.siteUrl || 'Configured' : 'Not set'}
              </div>
            </div>
            <div className="rounded-xl border border-[#dde6eb] bg-[#f7f9fa] p-3">
              <div className="text-[11px] text-[#57626c] font-mono">GSC_SERVICE_ACCOUNT_JSON</div>
              <div className="font-semibold text-[#003b4f] mt-0.5">
                {settings.gsc.serviceAccountConfigured ? 'Present (server-side)' : 'Not set'}
              </div>
            </div>
            <div className="rounded-xl border border-[#dde6eb] bg-[#f7f9fa] p-3">
              <div className="text-[11px] text-[#57626c] font-mono">GSC_ACCESS_TOKEN</div>
              <div className="font-semibold text-[#003b4f] mt-0.5">
                {settings.gsc.accessTokenConfigured ? 'Present (server-side)' : 'Not set'}
              </div>
            </div>
          </div>
          <p className="text-[11px] text-[#57626c] leading-relaxed">{settings.gsc.setupHint}</p>
          {settings.gsc.errorMessage && (
            <p className="text-[11px] text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
              {settings.gsc.errorMessage}
            </p>
          )}
        </section>
      )}

      {/* CareBot Inline Editor */}
      {settings && (
        <section
          className={`rounded-2xl border bg-white p-5 space-y-4 ${
            focusFeatureId === 'ai-carebot' ? 'border-[#00749c] ring-1 ring-[#00749c]/25' : 'border-[#dde6eb]'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="text-sm font-bold text-[#003b4f]">
                CareBot Configuration (<span className="font-mono text-xs">ai-carebot</span>)
              </h4>
              <p className="text-xs text-[#57626c]">
                Saved directly to <span className="font-mono">PUT /api/admin/carebot-config</span>.
                {settings.carebot.updatedAt
                  ? ` Last updated ${formatIso(settings.carebot.updatedAt)}${settings.carebot.updatedBy ? ` by ${settings.carebot.updatedBy}` : ''}.`
                  : ' Not yet initialised in the server store.'}
              </p>
            </div>
            <span
              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                settings.carebot.initialised
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  : 'bg-amber-50 text-amber-900 border-amber-200'
              }`}
            >
              {settings.carebot.initialised ? (settings.carebot.enabled ? 'Initialised (Enabled)' : 'Initialised (Disabled)') : 'Config required'}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <label className="flex items-center gap-2 md:col-span-2 cursor-pointer">
              <input
                type="checkbox"
                checked={cbEnabled}
                onChange={(e) => setCbEnabled(e.target.checked)}
                className="rounded border-[#ccd9e0]"
              />
              <span className="font-semibold text-[#003b4f]">Enable CareBot public launcher</span>
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[#003b4f]">Launcher label</span>
              <input
                type="text"
                value={cbLabel}
                onChange={(e) => setCbLabel(e.target.value)}
                className="w-full rounded-lg border border-[#dde6eb] bg-[#f7f9fa] px-3 py-2 text-xs text-[#2e2e2e]"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[#003b4f]">Launcher sub-label</span>
              <input
                type="text"
                value={cbSubLabel}
                onChange={(e) => setCbSubLabel(e.target.value)}
                className="w-full rounded-lg border border-[#dde6eb] bg-[#f7f9fa] px-3 py-2 text-xs text-[#2e2e2e]"
              />
            </label>
            <label className="space-y-1 md:col-span-2">
              <span className="font-semibold text-[#003b4f]">Welcome message</span>
              <textarea
                rows={2}
                value={cbWelcome}
                onChange={(e) => setCbWelcome(e.target.value)}
                placeholder="Hello! Ask about WordPress care plans, maintenance, or security."
                className="w-full rounded-lg border border-[#dde6eb] bg-[#f7f9fa] px-3 py-2 text-xs text-[#2e2e2e]"
              />
            </label>
            <label className="space-y-1 md:col-span-2">
              <span className="font-semibold text-[#003b4f]">Quick prompts (one per line)</span>
              <textarea
                rows={3}
                value={cbPrompts}
                onChange={(e) => setCbPrompts(e.target.value)}
                placeholder="What do your WordPress Care Plans include?&#10;How do backups work?"
                className="w-full rounded-lg border border-[#dde6eb] bg-[#f7f9fa] px-3 py-2 text-xs text-[#2e2e2e]"
              />
            </label>
            <label className="space-y-1 md:col-span-2">
              <span className="font-semibold text-[#003b4f]">Custom assistant notes</span>
              <textarea
                rows={2}
                value={cbNotes}
                onChange={(e) => setCbNotes(e.target.value)}
                placeholder="Optional internal wording guidelines for CareBot replies."
                className="w-full rounded-lg border border-[#dde6eb] bg-[#f7f9fa] px-3 py-2 text-xs text-[#2e2e2e]"
              />
            </label>
          </div>

          {cbMsg && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
              {cbMsg}
            </div>
          )}
          {cbErr && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
              {cbErr}
            </div>
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={savingCb || !onSaveCareBotConfig}
              onClick={() => void handleSaveCareBot()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#003b4f] px-4 py-2 text-xs font-semibold text-white hover:bg-[#00749c] disabled:opacity-50 cursor-pointer"
            >
              {savingCb ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
              Save CareBot configuration
            </button>
          </div>
        </section>
      )}
    </div>
  );
}

/* =========================================================================
 * 6. Health & Diagnostics (+ Stage 3 Production Deployment Readiness)
 * ========================================================================= */
interface HealthDiagnosticsViewProps {
  healthState: AdvisorClientHealthState;
  settings: AiPlatformSettingsSummary | null;
  checking: boolean;
  retrying: boolean;
  onRefreshHealth: () => void;
  onRetryConnection: () => void;
  onSignInAgain?: () => void;
}

export function AiHealthDiagnosticsView({
  healthState,
  settings,
  checking,
  retrying,
  onRefreshHealth,
  onRetryConnection,
  onSignInAgain,
}: HealthDiagnosticsViewProps) {
  return (
    <div className="space-y-5">
      <div>
        <h3 className="text-base font-bold text-[#003b4f]">
          Health &amp; Diagnostics
        </h3>
        <p className="text-xs text-[#57626c]">
          Separated live health across the Express backend, admin authentication, AI provider, and local storage — plus the Stage 3 production deployment readiness checklist.
        </p>
      </div>

      <AdminAdvisorHealthPanel
        health={healthState}
        checking={checking}
        retrying={retrying}
        onRefreshHealth={onRefreshHealth}
        onRetryConnection={onRetryConnection}
        onSignInAgain={onSignInAgain}
        variant="inline"
      />

      {settings && (
        <section className="rounded-2xl border border-[#dde6eb] bg-white p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Server className="h-4 w-4 text-[#00749c]" />
              <h4 className="text-sm font-bold text-[#003b4f]">
                Stage 3 Production Deployment Readiness
              </h4>
            </div>
            <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-900">
              {settings.deploymentReadiness.stage3Status}
            </span>
          </div>
          <p className="text-xs text-[#57626c] leading-relaxed">
            {settings.deploymentReadiness.publicDomainNote}
          </p>
          <div className="overflow-x-auto rounded-xl border border-[#dde6eb]">
            <table className="min-w-full divide-y divide-[#dde6eb] text-xs">
              <thead className="bg-[#f7f9fa] text-left text-[11px] font-semibold uppercase tracking-wide text-[#57626c]">
                <tr>
                  <th className="px-3.5 py-2">Requirement</th>
                  <th className="px-3.5 py-2">Status</th>
                  <th className="px-3.5 py-2">Detail</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#dde6eb]">
                {settings.deploymentReadiness.checklist.map((item) => (
                  <tr key={item.id}>
                    <td className="px-3.5 py-2.5 font-semibold text-[#003b4f]">{item.item}</td>
                    <td className="px-3.5 py-2.5 whitespace-nowrap">
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                          item.status === 'ready_locally'
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : item.status === 'config_required'
                              ? 'bg-amber-50 text-amber-900 border-amber-200'
                              : 'bg-slate-100 text-slate-700 border-slate-200'
                        }`}
                      >
                        {item.status === 'ready_locally'
                          ? 'Ready locally'
                          : item.status === 'config_required'
                            ? 'Config required'
                            : 'Stage 3 external'}
                      </span>
                    </td>
                    <td className="px-3.5 py-2.5 text-[#57626c]">{item.detail}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
