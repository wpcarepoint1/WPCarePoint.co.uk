import { useMemo, useState, type FormEvent } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Cpu,
  Globe,
  Info,
  Layers,
  Loader2,
  Pause,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  ShieldAlert,
  Sparkles,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import type {
  AiOperationsSnapshot,
  AuthoritativeFeatureStatus,
  OperationsJobRecord,
  OperationsWorkflowType,
  RecurringScheduleId,
  UnifiedRecommendationItem,
} from '../../types/aiOperations';

const STATUS_META: Record<AuthoritativeFeatureStatus, { label: string; cls: string }> = {
  ACTIVE: { label: 'Active', cls: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  READY: { label: 'Ready', cls: 'bg-sky-50 text-[#003b4f] border-[#00749c]/30' },
  CONFIG_REQUIRED: { label: 'Config Required', cls: 'bg-amber-50 text-amber-800 border-amber-200' },
  DEGRADED: { label: 'Degraded', cls: 'bg-orange-50 text-orange-800 border-orange-200' },
  DISABLED: { label: 'Disabled', cls: 'bg-slate-100 text-slate-700 border-slate-300' },
  RUNNING: { label: 'Running', cls: 'bg-cyan-50 text-[#003b4f] border-[#00b2d4]' },
  FAILED: { label: 'Failed', cls: 'bg-rose-50 text-rose-800 border-rose-200' },
  NOT_IMPLEMENTED: { label: 'Not Implemented', cls: 'bg-slate-100 text-slate-600 border-slate-200' },
};

const WORKFLOW_CARDS: Array<{ id: OperationsWorkflowType; label: string; desc: string }> = [
  { id: 'full_website_analysis', label: 'Full Website Analysis', desc: 'SEO, GEO, AEO, LLM, links & 7/30/60/90 plans' },
  { id: 'blog_intelligence', label: 'Blog Intelligence', desc: 'Discovery, staleness (>180d) & cannibalisation' },
  { id: 'competitor_intelligence', label: 'Competitor Intelligence', desc: 'Safe HTML observations of saved watchlist' },
  { id: 'technical_health', label: 'Technical Health', desc: 'Canonicals, robots, JSON-LD & broken links' },
  { id: 'business_growth', label: 'Business Growth', desc: 'Commercial funnel gaps & phased action plans' },
];

function formatDateShort(iso: string | null | undefined): string {
  if (!iso) return 'Not recorded';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-GB', { dateStyle: 'short', timeStyle: 'short' });
}

function jobStatusCls(status: OperationsJobRecord['status']): string {
  if (status === 'completed') return 'bg-emerald-50 text-emerald-800 border-emerald-200';
  if (status === 'running') return 'bg-cyan-50 text-[#003b4f] border-[#00b2d4]';
  if (status === 'retrying') return 'bg-amber-50 text-amber-800 border-amber-300';
  if (status === 'queued' || status === 'pending') return 'bg-sky-50 text-[#003b4f] border-[#00749c]/30';
  if (status === 'failed') return 'bg-rose-50 text-rose-800 border-rose-200';
  return 'bg-slate-100 text-slate-700 border-slate-300';
}

function formatDurationMs(ms: number | null | undefined): string {
  if (typeof ms !== 'number' || !Number.isFinite(ms) || ms < 0) return 'Not recorded';
  if (ms < 1000) return `${Math.round(ms)}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}

function providerAvailCls(
  avail: NonNullable<AiOperationsSnapshot['providerResilience']>['availability']
): string {
  if (avail === 'connected') return 'bg-emerald-50 text-emerald-800 border-emerald-200';
  if (avail === 'config_required') return 'bg-amber-50 text-amber-800 border-amber-200';
  if (avail === 'rate_limited' || avail === 'degraded' || avail === 'timeout') {
    return 'bg-orange-50 text-orange-800 border-orange-200';
  }
  return 'bg-rose-50 text-rose-800 border-rose-200';
}

function healthCls(health: AiOperationsSnapshot['metrics']['overallHealth']): string {
  if (health === 'healthy') return 'bg-emerald-50 text-emerald-800 border-emerald-200';
  if (health === 'degraded') return 'bg-amber-50 text-amber-800 border-amber-200';
  return 'bg-rose-50 text-rose-800 border-rose-200';
}

function mapQueuePriority(p: UnifiedRecommendationItem['priority']): 'critical' | 'high' | 'medium' {
  if (p === 'critical') return 'critical';
  if (p === 'high') return 'high';
  return 'medium';
}

export interface OperationsControlStripProps {
  operations: AiOperationsSnapshot;
  busyKey: string | null;
  onActivateAllReady: () => Promise<void>;
  onRunAllAvailable: () => Promise<void>;
  onRefreshOperations: () => Promise<void>;
  onOpenWorkspace: () => void;
  onOpenSchedules: () => void;
}

export function OperationsControlStrip({
  operations,
  busyKey,
  onActivateAllReady,
  onRunAllAvailable,
  onRefreshOperations,
  onOpenWorkspace,
  onOpenSchedules,
}: OperationsControlStripProps) {
  const m = operations.metrics;
  const [activityTypeFilter, setActivityTypeFilter] = useState<string>('all');
  const [activitySeverityFilter, setActivitySeverityFilter] = useState<string>('all');
  const [showProviderCalls, setShowProviderCalls] = useState(false);

  const filteredActivity = useMemo(() => {
    return operations.activityFeed.filter((ev) => {
      if (activityTypeFilter !== 'all' && ev.type !== activityTypeFilter) return false;
      if (activitySeverityFilter !== 'all' && ev.severity !== activitySeverityFilter) return false;
      return true;
    });
  }, [operations.activityFeed, activityTypeFilter, activitySeverityFilter]);

  const failureCounts = operations.providerResilience?.failureCategoryCounts
    ? Object.entries(operations.providerResilience.failureCategoryCounts).filter(([, v]) => v > 0)
    : [];
  return (
    <div className="space-y-4">
      <section className="rounded-xl border border-[#003b4f]/15 bg-white p-4 shadow-sm space-y-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[#00749c]">
                Autonomous Operations Centre
              </span>
              <span className={`rounded border px-2 py-0.5 text-[10px] font-bold uppercase ${healthCls(m.overallHealth)}`}>
                {m.overallHealth.replace('_', ' ')}
              </span>
              <span className="rounded border border-slate-200 bg-[#f7f9fa] px-2 py-0.5 text-[10px] font-mono text-[#003b4f]">
                {operations.runtime.pythonAvailable
                  ? `${operations.runtime.pythonVersion || 'Python 3'} ready`
                  : 'Python unavailable'}
                {operations.runtime.cppScorerCompiled
                  ? ' · C++ scorer compiled'
                  : operations.runtime.cppScorerSourcePresent
                    ? ' · C++ source ready'
                    : ''}
              </span>
            </div>
            <p className="mt-1 text-xs text-[#57626c]">
              {m.nextScheduledJob
                ? `Next scheduled job: ${m.nextScheduledJob.label} (${
                    m.nextScheduledJob.paused ? 'Paused' : formatDateShort(m.nextScheduledJob.nextDueAtIso)
                  })`
                : 'No recurring schedules currently active.'}
              {' · '}
              Latest successful analysis: {formatDateShort(m.latestSuccessfulAnalysisIso)}
              {m.latestFailureIso ? ` · Latest failure: ${formatDateShort(m.latestFailureIso)}` : ''}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={busyKey !== null}
              onClick={() => void onRefreshOperations()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#003b4f] hover:border-[#00749c] disabled:opacity-60 cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${busyKey === 'ops-refresh' ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <button
              type="button"
              disabled={busyKey !== null}
              onClick={() => void onActivateAllReady()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#00749c]/40 bg-sky-50 px-3 py-1.5 text-xs font-semibold text-[#003b4f] hover:bg-sky-100 disabled:opacity-60 cursor-pointer"
            >
              {busyKey === 'ops-activate' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
              Activate All Ready Features
            </button>
            <button
              type="button"
              disabled={busyKey !== null}
              onClick={() => void onRunAllAvailable()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#003b4f] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#00749c] disabled:opacity-60 cursor-pointer"
            >
              {busyKey === 'ops-run-all' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Play className="h-3.5 w-3.5" />}
              Run All Available Features
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5 lg:grid-cols-10">
          {[
            { label: 'Total', value: m.totalRegistered, cls: 'text-[#003b4f]' },
            { label: 'Active', value: m.activeCount, cls: 'text-emerald-700' },
            { label: 'Ready', value: m.readyCount, cls: 'text-[#00749c]' },
            { label: 'Disabled', value: m.disabledCount, cls: 'text-slate-600' },
            { label: 'Config Req', value: m.configRequiredCount, cls: 'text-amber-700' },
            { label: 'Running', value: m.runningJobs, cls: 'text-[#00749c]' },
            { label: 'Queued', value: m.queuedJobs, cls: 'text-[#003b4f]' },
            { label: 'Retrying', value: m.retryingJobs, cls: 'text-amber-700' },
            { label: 'Completed', value: m.completedJobs, cls: 'text-emerald-700' },
            { label: 'Failed', value: m.failedJobs, cls: 'text-rose-700' },
          ].map((tile) => (
            <div key={tile.label} className="rounded-lg border border-slate-200 bg-[#f7f9fa] px-2.5 py-2">
              <div className="text-[10px] font-semibold uppercase tracking-wide text-[#57626c]">{tile.label}</div>
              <div className={`mt-0.5 text-lg font-bold font-mono tabular-nums ${tile.cls}`}>{tile.value}</div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-2.5 md:grid-cols-3 text-xs">
          <div className="rounded-lg border border-slate-200 bg-[#f7f9fa] p-2.5 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wide text-[#57626c]">AI Provider Resilience</span>
              {operations.providerResilience && (
                <span
                  className={`rounded border px-1.5 py-0.5 text-[10px] font-bold uppercase ${providerAvailCls(operations.providerResilience.availability)}`}
                >
                  {operations.providerResilience.availability.replace('_', ' ')}
                </span>
              )}
            </div>
            {operations.providerResilience ? (
              <div className="space-y-1 text-[11px] text-[#2e2e2e]">
                <div>
                  Key: <strong>{operations.providerResilience.configured ? 'Configured' : 'Missing'}</strong> · Calls:{' '}
                  <span className="font-mono">{operations.providerResilience.recentSucceeded}</span> ok /{' '}
                  <span className="font-mono">{operations.providerResilience.recentFailed}</span> failed /{' '}
                  <span className="font-mono">{operations.providerResilience.totalRetries}</span> retries
                </div>
                {operations.providerResilience.primaryModel && (
                  <div className="font-mono text-[10px] text-[#57626c]">
                    Models: {operations.providerResilience.primaryModel}
                    {operations.providerResilience.fallbackModel
                      ? ` → ${operations.providerResilience.fallbackModel}`
                      : ''}
                  </div>
                )}
                {failureCounts.length > 0 && (
                  <div className="flex flex-wrap gap-1 pt-0.5">
                    {failureCounts.map(([cat, count]) => (
                      <span
                        key={cat}
                        className="rounded border border-rose-200 bg-rose-50 px-1.5 py-0.5 text-[10px] font-mono text-rose-800"
                      >
                        {cat}: {count}
                      </span>
                    ))}
                  </div>
                )}
                {operations.providerResilience.lastFailureCategory && (
                  <div className="mt-0.5 truncate text-[10px] text-rose-700">
                    Last failure ({operations.providerResilience.lastFailureCategory}):{' '}
                    {operations.providerResilience.lastFailureMessage}
                  </div>
                )}
                {operations.providerResilience.recentCalls && operations.providerResilience.recentCalls.length > 0 && (
                  <button
                    type="button"
                    aria-expanded={showProviderCalls}
                    onClick={() => setShowProviderCalls((prev) => !prev)}
                    className="inline-flex items-center gap-1 pt-0.5 text-[10px] font-semibold text-[#00749c] hover:underline cursor-pointer"
                  >
                    {showProviderCalls ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                    {showProviderCalls ? 'Hide' : 'Show'} recent call telemetry ({operations.providerResilience.recentCalls.length})
                  </button>
                )}
              </div>
            ) : (
              <div className="text-[11px] text-[#57626c]">No provider call telemetry recorded yet.</div>
            )}
          </div>
          <div className="rounded-lg border border-slate-200 bg-[#f7f9fa] p-2.5 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wide text-[#57626c]">Queue &amp; Scheduler Lock</span>
              <span
                className={`rounded border px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                  m.schedulerLocked
                    ? 'bg-cyan-50 text-[#003b4f] border-[#00b2d4]'
                    : 'bg-slate-100 text-slate-700 border-slate-200'
                }`}
              >
                {m.schedulerLocked ? 'Locked (active)' : 'Idle'}
              </span>
            </div>
            <div className="text-[11px] text-[#2e2e2e]">
              Avg duration: <strong className="font-mono">{formatDurationMs(m.averageDurationMs)}</strong> · Cancelled:{' '}
              <strong className="font-mono">{m.cancelledJobs}</strong>
            </div>
            <div className="text-[10px] text-[#57626c]">
              Last full site analysis: {formatDateShort(m.lastFullWebsiteAnalysisIso)}
            </div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-[#f7f9fa] p-2.5 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wide text-[#57626c]">Failure Patterns</span>
              <span className="text-[10px] font-mono text-[#57626c]">
                Engine: {m.engineHealth}
              </span>
            </div>
            {m.recentFailurePatterns.length === 0 ? (
              <div className="text-[11px] text-[#57626c]">No failed background jobs recorded.</div>
            ) : (
              <div className="space-y-0.5 text-[10px] text-rose-800">
                {m.recentFailurePatterns.slice(0, 2).map((fp) => (
                  <div key={fp.category} className="truncate">
                    <strong className="font-mono">{fp.category}</strong> ({fp.count}): {fp.latestMessage}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {showProviderCalls &&
          operations.providerResilience?.recentCalls &&
          operations.providerResilience.recentCalls.length > 0 && (
            <div className="rounded-lg border border-slate-200 bg-[#f7f9fa] p-3 space-y-2">
              <div className="text-[11px] font-bold text-[#003b4f]">
                Recent Redacted Provider Calls (No Secrets / No Prompts)
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-[11px]">
                  <thead className="border-b border-slate-200 text-[10px] uppercase tracking-wide text-[#57626c]">
                    <tr>
                      <th className="py-1 pr-2.5">Time</th>
                      <th className="py-1 pr-2.5">Operation</th>
                      <th className="py-1 pr-2.5">Model</th>
                      <th className="py-1 pr-2.5">Status</th>
                      <th className="py-1 pr-2.5">Duration</th>
                      <th className="py-1 pr-2.5">Retries</th>
                      <th className="py-1">Category / Safe Error</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/70">
                    {operations.providerResilience.recentCalls.map((c) => (
                      <tr key={c.id}>
                        <td className="py-1.5 pr-2.5 whitespace-nowrap font-mono text-[10px] text-[#57626c]">
                          {formatDateShort(c.atIso)}
                        </td>
                        <td className="py-1.5 pr-2.5 font-medium text-[#003b4f]">{c.operation}</td>
                        <td className="py-1.5 pr-2.5 font-mono text-[10px]">{c.model}</td>
                        <td className="py-1.5 pr-2.5">
                          <span
                            className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${
                              c.status === 'succeeded'
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                : c.status === 'cancelled'
                                  ? 'bg-slate-100 text-slate-700 border-slate-200'
                                  : 'bg-rose-50 text-rose-800 border-rose-200'
                            }`}
                          >
                            {c.status}
                          </span>
                        </td>
                        <td className="py-1.5 pr-2.5 font-mono text-[10px]">{formatDurationMs(c.durationMs)}</td>
                        <td className="py-1.5 pr-2.5 font-mono text-[10px]">{c.retryCount}</td>
                        <td className="py-1.5 text-[10px] text-[#57626c]">
                          {c.category ? <strong className="font-mono text-rose-700">{c.category}</strong> : '—'}
                          {c.safeError ? ` · ${c.safeError}` : ''}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-[11px] text-[#57626c]">
          <span>{operations.limitationsNotice}</span>
          <div className="flex items-center gap-3 shrink-0">
            <button type="button" onClick={onOpenWorkspace} className="font-semibold text-[#00749c] hover:underline cursor-pointer">
              Open Workflows &amp; Queue →
            </button>
            <button type="button" onClick={onOpenSchedules} className="font-semibold text-[#00749c] hover:underline cursor-pointer">
              Manage 9 Schedules →
            </button>
          </div>
        </div>
      </section>

      {/* Chronological Activity Feed */}
      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-bold text-[#003b4f]">
            <Activity className="h-4 w-4 text-[#00749c]" />
            Real Operations Activity Feed ({filteredActivity.length} of {operations.activityFeed.length})
          </div>
          <div className="flex flex-wrap items-center gap-2 text-[11px]">
            <select
              value={activityTypeFilter}
              aria-label="Filter activity by type"
              onChange={(e) => setActivityTypeFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-[#f7f9fa] px-2 py-1 text-[11px] text-[#2e2e2e]"
            >
              <option value="all">All event types</option>
              <option value="activation">Activation</option>
              <option value="execution">Execution</option>
              <option value="failure">Failure</option>
              <option value="recovery">Recovery</option>
              <option value="schedule">Schedule</option>
              <option value="report">Report</option>
              <option value="recommendation">Recommendation</option>
              <option value="competitor">Competitor</option>
              <option value="queue">Queue</option>
            </select>
            <select
              value={activitySeverityFilter}
              aria-label="Filter activity by severity"
              onChange={(e) => setActivitySeverityFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-[#f7f9fa] px-2 py-1 text-[11px] text-[#2e2e2e]"
            >
              <option value="all">All severities</option>
              <option value="success">Success</option>
              <option value="info">Info</option>
              <option value="warning">Warning</option>
              <option value="error">Error</option>
            </select>
          </div>
        </div>
        {filteredActivity.length === 0 ? (
          <p className="text-xs text-[#57626c]">
            {operations.activityFeed.length === 0
              ? 'No operations events recorded yet. Activate features or queue a workflow to begin.'
              : 'No events match the selected filters.'}
          </p>
        ) : (
          <div className="max-h-72 divide-y divide-slate-100 overflow-y-auto pr-1 text-xs">
            {filteredActivity.map((ev) => (
              <div key={ev.id} className="flex flex-wrap items-start justify-between gap-2 py-2">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`h-2 w-2 rounded-full shrink-0 ${
                        ev.severity === 'success'
                          ? 'bg-emerald-500'
                          : ev.severity === 'error'
                            ? 'bg-rose-500'
                            : ev.severity === 'warning'
                              ? 'bg-amber-500'
                              : 'bg-[#00749c]'
                      }`}
                    />
                    <span className="font-semibold text-[#003b4f]">{ev.summary}</span>
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium uppercase text-[#57626c]">
                      {ev.type}
                    </span>
                  </div>
                  {ev.detail && <p className="mt-0.5 pl-3.5 text-[11px] text-[#57626c] break-words">{ev.detail}</p>}
                </div>
                <span className="text-[10px] font-mono tabular-nums text-[#57626c] shrink-0">{formatDateShort(ev.atIso)}</span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export function OperationsAuthoritativeStatusBoard({
  operations,
  busyKey,
  onActivateAllReady,
  onRunAllAvailable,
}: {
  operations: AiOperationsSnapshot;
  busyKey: string | null;
  onActivateAllReady: () => Promise<void>;
  onRunAllAvailable: () => Promise<void>;
}) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-3">
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h4 className="text-sm font-bold text-[#003b4f]">
            Authoritative 8-State Feature Registry ({operations.featureStatuses.length})
          </h4>
          <p className="text-[11px] text-[#57626c]">
            Live server-computed states separating configured features from those requiring credentials or disabled by admin.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={busyKey !== null}
            onClick={() => void onActivateAllReady()}
            className="inline-flex items-center gap-1 rounded-lg border border-[#00749c]/40 bg-sky-50 px-2.5 py-1.5 text-[11px] font-semibold text-[#003b4f] hover:bg-sky-100 disabled:opacity-60 cursor-pointer"
          >
            <CheckCircle2 className="h-3.5 w-3.5" /> Activate Ready
          </button>
          <button
            type="button"
            disabled={busyKey !== null}
            onClick={() => void onRunAllAvailable()}
            className="inline-flex items-center gap-1 rounded-lg bg-[#003b4f] px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-[#00749c] disabled:opacity-60 cursor-pointer"
          >
            <Play className="h-3.5 w-3.5" /> Run All Available
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5 text-[10px]">
        {(Object.keys(STATUS_META) as AuthoritativeFeatureStatus[]).map((st) => (
          <span key={st} className={`rounded border px-2 py-0.5 font-semibold ${STATUS_META[st].cls}`}>
            {STATUS_META[st].label}: <span className="font-mono tabular-nums">{operations.statusCounts[st] ?? 0}</span>
          </span>
        ))}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-200 text-[10px] uppercase tracking-wide text-[#57626c]">
            <tr>
              <th className="py-1.5 pr-3">Feature</th>
              <th className="py-1.5 pr-3">Module</th>
              <th className="py-1.5 pr-3">Authoritative Status</th>
              <th className="py-1.5 pr-3">Last Execution</th>
              <th className="py-1.5">Reason / Note</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {operations.featureStatuses.map((f) => {
              const meta = STATUS_META[f.status];
              return (
                <tr key={f.id}>
                  <td className="py-2 pr-3 font-semibold text-[#003b4f]">{f.name}</td>
                  <td className="py-2 pr-3 text-[#57626c]">{f.module}</td>
                  <td className="py-2 pr-3">
                    <span className={`inline-flex rounded border px-2 py-0.5 text-[10px] font-bold uppercase ${meta.cls}`}>
                      {meta.label}
                    </span>
                  </td>
                  <td className="py-2 pr-3 font-mono text-[11px] tabular-nums text-[#57626c]">
                    {formatDateShort(f.lastExecutionIso)}
                  </td>
                  <td className="py-2 text-[11px] text-[#57626c]">{f.reason || 'Operational'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export interface OperationsWorkflowsAndQueuePanelProps {
  operations: AiOperationsSnapshot;
  busyKey: string | null;
  onRunWorkflow: (workflowType: OperationsWorkflowType) => Promise<void>;
  onCancelJob: (jobId: string) => Promise<void>;
  onRetryJob: (jobId: string) => Promise<void>;
  onUpsertCompetitor: (input: { url: string; label?: string; focusServices?: string; notes?: string }) => Promise<void>;
  onRemoveCompetitor: (url: string) => Promise<void>;
  onQueueRecommendation: (input: {
    sourceRef: string;
    title: string;
    summary: string;
    recommendedAction: string;
    priority: 'critical' | 'high' | 'medium';
    evidence: string[];
    category?: 'Technical SEO' | 'Content Strategy' | 'UX & Conversion';
  }) => Promise<void>;
  onOpenQueueTab: () => void;
}

export function OperationsWorkflowsAndQueuePanel({
  operations,
  busyKey,
  onRunWorkflow,
  onCancelJob,
  onRetryJob,
  onUpsertCompetitor,
  onRemoveCompetitor,
  onQueueRecommendation,
  onOpenQueueTab,
}: OperationsWorkflowsAndQueuePanelProps) {
  const [compUrl, setCompUrl] = useState('');
  const [compLabel, setCompLabel] = useState('');
  const [compFocus, setCompFocus] = useState('');
  const [compNotes, setCompNotes] = useState('');
  const [editingUrl, setEditingUrl] = useState<string | null>(null);
  const [confirmRemoveUrl, setConfirmRemoveUrl] = useState<string | null>(null);

  const [jobSearch, setJobSearch] = useState('');
  const [jobStatusFilter, setJobStatusFilter] = useState<string>('all');
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);

  const [deepTab, setDeepTab] = useState<'overview' | 'technical' | 'links' | 'blogs' | 'competitors' | 'plans'>('overview');
  const [issueSeverityFilter, setIssueSeverityFilter] = useState<string>('all');
  const [pageSearch, setPageSearch] = useState('');

  const [recSearch, setRecSearch] = useState('');
  const [recStatusFilter, setRecStatusFilter] = useState<string>('all');
  const [recPriorityFilter, setRecPriorityFilter] = useState<string>('all');
  const [recSourceFilter, setRecSourceFilter] = useState<string>('all');

  const deep = operations.latestDeepAnalysis;

  const filteredJobs = useMemo(() => {
    const q = jobSearch.trim().toLowerCase();
    return operations.jobs.filter((j) => {
      if (jobStatusFilter !== 'all' && j.status !== jobStatusFilter) return false;
      if (!q) return true;
      return (
        j.id.toLowerCase().includes(q) ||
        j.label.toLowerCase().includes(q) ||
        j.targetId.toLowerCase().includes(q) ||
        (j.summary || '').toLowerCase().includes(q) ||
        (j.errorMessage || '').toLowerCase().includes(q)
      );
    });
  }, [operations.jobs, jobSearch, jobStatusFilter]);

  const selectedJob = useMemo(
    () => operations.jobs.find((j) => j.id === selectedJobId) ?? null,
    [operations.jobs, selectedJobId]
  );

  const filteredTechnicalIssues = useMemo(() => {
    if (!deep) return [];
    return deep.technicalIssues.filter((ti) =>
      issueSeverityFilter === 'all' ? true : ti.severity === issueSeverityFilter
    );
  }, [deep, issueSeverityFilter]);

  const filteredDeepPages = useMemo(() => {
    if (!deep) return [];
    const q = pageSearch.trim().toLowerCase();
    if (!q) return deep.pages;
    return deep.pages.filter(
      (p) =>
        p.routePath.toLowerCase().includes(q) ||
        p.title.toLowerCase().includes(q) ||
        p.pageType.toLowerCase().includes(q) ||
        p.issues.some((i) => i.toLowerCase().includes(q))
    );
  }, [deep, pageSearch]);

  const filteredRecs = useMemo(() => {
    const q = recSearch.trim().toLowerCase();
    return operations.unifiedRecommendations.filter((rec) => {
      if (recStatusFilter !== 'all' && rec.status !== recStatusFilter) return false;
      if (recPriorityFilter !== 'all' && rec.priority !== recPriorityFilter) return false;
      if (recSourceFilter !== 'all' && rec.sourceKind !== recSourceFilter) return false;
      if (!q) return true;
      return (
        rec.problem.toLowerCase().includes(q) ||
        rec.proposedAction.toLowerCase().includes(q) ||
        rec.affectedUrl.toLowerCase().includes(q) ||
        rec.evidence.toLowerCase().includes(q) ||
        rec.sourceFeature.toLowerCase().includes(q)
      );
    });
  }, [operations.unifiedRecommendations, recSearch, recStatusFilter, recPriorityFilter, recSourceFilter]);

  const handleSaveCompetitor = async (e: FormEvent) => {
    e.preventDefault();
    if (!compUrl.trim()) return;
    await onUpsertCompetitor({
      url: compUrl.trim(),
      label: compLabel.trim() || undefined,
      focusServices: compFocus.trim() || undefined,
      notes: compNotes.trim() || undefined,
    });
    setCompUrl('');
    setCompLabel('');
    setCompFocus('');
    setCompNotes('');
    setEditingUrl(null);
  };

  return (
    <div className="space-y-4">
      {/* 5 Deep Workflows */}
      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="text-sm font-bold text-[#003b4f]">Deep Intelligence Workflows (Sequential Persistent Queue)</h4>
            <p className="text-[11px] text-[#57626c]">
              Reuses the Python SEO/GEO/AEO/LLM engine with single-worker deduplication, safe cancellation, and retry.
            </p>
          </div>
          <span className="text-[11px] font-mono text-[#57626c]">
            Active: {operations.metrics.runningJobs} running · {operations.metrics.queuedJobs} queued · {operations.metrics.retryingJobs} retrying
          </span>
        </div>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
          {WORKFLOW_CARDS.map((wf) => (
            <div key={wf.id} className="flex flex-col justify-between rounded-lg border border-slate-200 bg-[#f7f9fa] p-3 text-xs space-y-2">
              <div>
                <div className="font-bold text-[#003b4f]">{wf.label}</div>
                <p className="mt-1 text-[11px] text-[#57626c]">{wf.desc}</p>
              </div>
              <button
                type="button"
                disabled={busyKey === `wf-${wf.id}`}
                onClick={() => void onRunWorkflow(wf.id)}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#00749c] px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-[#003b4f] disabled:opacity-60 cursor-pointer"
              >
                {busyKey === `wf-${wf.id}` ? <Loader2 className="h-3 w-3 animate-spin" /> : <Sparkles className="h-3 w-3" />}
                Queue Workflow
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Queue History Table + Job Detail Inspector */}
      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="text-sm font-bold text-[#003b4f]">
              Background Job Queue ({filteredJobs.length} of {operations.jobs.length})
            </h4>
            <p className="text-[10px] text-[#57626c]">MAX_CONCURRENT = 1 · Auto crash recovery on boot · Click any job to inspect details</p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <label className="relative">
              <Search className="pointer-events-none absolute left-2 top-2 h-3.5 w-3.5 text-[#57626c]" />
              <input
                type="search"
                value={jobSearch}
                onChange={(e) => setJobSearch(e.target.value)}
                placeholder="Filter jobs…"
                className="w-44 rounded-lg border border-slate-200 bg-[#f7f9fa] pl-7 pr-2.5 py-1.5 text-[11px]"
              />
            </label>
            <select
              value={jobStatusFilter}
              aria-label="Filter jobs by status"
              onChange={(e) => setJobStatusFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-[#f7f9fa] px-2 py-1.5 text-[11px]"
            >
              <option value="all">All statuses</option>
              <option value="queued">Queued</option>
              <option value="pending">Pending</option>
              <option value="running">Running</option>
              <option value="retrying">Retrying</option>
              <option value="completed">Completed</option>
              <option value="failed">Failed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
        </div>

        {selectedJob && (
          <div className="rounded-xl border border-[#00749c]/40 bg-[#f7f9fa] p-3.5 text-xs space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="font-mono text-[10px] text-[#00749c]">Job ID: {selectedJob.id} · Key: {selectedJob.jobKey}</div>
                <div className="text-sm font-bold text-[#003b4f]">{selectedJob.label}</div>
              </div>
              <button
                type="button"
                aria-label="Close job details"
                onClick={() => setSelectedJobId(null)}
                className="rounded border border-slate-200 bg-white p-1 text-[#57626c] hover:text-[#003b4f] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
              <div className="rounded border border-slate-200 bg-white p-2">
                <div className="text-[#57626c]">Created</div>
                <div className="font-mono text-[#003b4f]">{formatDateShort(selectedJob.createdAtIso)}</div>
              </div>
              <div className="rounded border border-slate-200 bg-white p-2">
                <div className="text-[#57626c]">Started</div>
                <div className="font-mono text-[#003b4f]">{formatDateShort(selectedJob.startedAtIso)}</div>
              </div>
              <div className="rounded border border-slate-200 bg-white p-2">
                <div className="text-[#57626c]">Completed</div>
                <div className="font-mono text-[#003b4f]">{formatDateShort(selectedJob.completedAtIso)}</div>
              </div>
              <div className="rounded border border-slate-200 bg-white p-2">
                <div className="text-[#57626c]">Duration / Attempts</div>
                <div className="font-mono text-[#003b4f]">
                  {formatDurationMs(selectedJob.durationMs)} · {selectedJob.attempts} (max retries {selectedJob.maxRetries})
                </div>
              </div>
            </div>
            <div className="rounded border border-slate-200 bg-white p-2.5 text-[11px] space-y-1">
              <div><strong>Requested by:</strong> {selectedJob.requestedBy} · <strong>Target:</strong> <code className="font-mono">{selectedJob.targetId}</code> · <strong>Kind:</strong> {selectedJob.kind}</div>
              <div><strong>Report ref:</strong> <code className="font-mono">{selectedJob.reportRef || 'None'}</code></div>
              {selectedJob.retryAfterIso && (
                <div><strong>Next retry after:</strong> <span className="font-mono">{formatDateShort(selectedJob.retryAfterIso)}</span></div>
              )}
              {selectedJob.lastFailureCategory && (
                <div><strong>Failure category:</strong> <code className="font-mono text-rose-700">{selectedJob.lastFailureCategory}</code></div>
              )}
              {selectedJob.summary && <div><strong>Summary:</strong> {selectedJob.summary}</div>}
              {selectedJob.errorMessage && (
                <div className="text-rose-700"><strong>Safe error:</strong> {selectedJob.errorMessage}</div>
              )}
              {selectedJob.options && Object.keys(selectedJob.options).length > 0 && (
                <div className="font-mono text-[10px] text-[#57626c] break-all">
                  <strong>Options:</strong> {JSON.stringify(selectedJob.options)}
                </div>
              )}
            </div>
          </div>
        )}

        {filteredJobs.length === 0 ? (
          <p className="text-xs text-[#57626c]">
            {operations.jobs.length === 0 ? 'No background jobs queued yet.' : 'No jobs match your filters.'}
          </p>
        ) : (
          <div className="max-h-96 overflow-auto">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 bg-white border-b border-slate-200 text-[10px] uppercase tracking-wide text-[#57626c]">
                <tr>
                  <th className="py-1.5 pr-3">Job</th>
                  <th className="py-1.5 pr-3">Kind</th>
                  <th className="py-1.5 pr-3">Status</th>
                  <th className="py-1.5 pr-3">Attempts</th>
                  <th className="py-1.5 pr-3">Updated</th>
                  <th className="py-1.5 pr-3">Summary / Error</th>
                  <th className="py-1.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredJobs.map((job) => {
                  const selected = selectedJobId === job.id;
                  return (
                    <tr
                      key={job.id}
                      onClick={() => setSelectedJobId(selected ? null : job.id)}
                      className={`cursor-pointer ${selected ? 'bg-[#00b2d4]/10' : 'hover:bg-[#f7f9fa]'}`}
                    >
                      <td className="py-2 pr-3 font-semibold text-[#003b4f]">{job.label}</td>
                      <td className="py-2 pr-3 text-[11px] uppercase text-[#57626c]">{job.kind}</td>
                      <td className="py-2 pr-3">
                        <span className={`inline-flex rounded border px-1.5 py-0.5 text-[10px] font-bold uppercase ${jobStatusCls(job.status)}`}>
                          {job.status}
                        </span>
                      </td>
                      <td className="py-2 pr-3 font-mono text-[11px] tabular-nums">{job.attempts}</td>
                      <td className="py-2 pr-3 font-mono text-[11px] tabular-nums text-[#57626c] whitespace-nowrap">
                        {formatDateShort(job.completedAtIso || job.startedAtIso || job.createdAtIso)}
                      </td>
                      <td className="py-2 pr-3 max-w-xs truncate text-[11px] text-[#57626c]">
                        {job.errorMessage || job.summary || '—'}
                      </td>
                      <td className="py-2 text-right whitespace-nowrap space-x-1" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={() => setSelectedJobId(selected ? null : job.id)}
                          className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-[#003b4f] hover:border-[#00749c] cursor-pointer"
                        >
                          <Info className="h-3 w-3" /> Details
                        </button>
                        {(job.status === 'pending' || job.status === 'queued' || job.status === 'retrying') && (
                          <button
                            type="button"
                            disabled={busyKey === `cancel-${job.id}`}
                            onClick={() => void onCancelJob(job.id)}
                            className="inline-flex items-center gap-1 rounded border border-slate-300 px-2 py-0.5 text-[10px] font-semibold text-rose-700 hover:bg-rose-50 cursor-pointer"
                          >
                            <XCircle className="h-3 w-3" /> Cancel
                          </button>
                        )}
                        {(job.status === 'failed' || job.status === 'cancelled') && (
                          <button
                            type="button"
                            disabled={busyKey === `retry-${job.id}`}
                            onClick={() => void onRetryJob(job.id)}
                            className="inline-flex items-center gap-1 rounded border border-[#00749c]/40 px-2 py-0.5 text-[10px] font-semibold text-[#003b4f] hover:bg-sky-50 cursor-pointer"
                          >
                            <RotateCcw className="h-3 w-3" /> Retry
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Deep SEO / GEO / AEO / LLM Intelligence Workspace */}
      {deep ? (
        <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h4 className="text-sm font-bold text-[#003b4f]">
                SEO, GEO, AEO &amp; LLM Intelligence Workspace
              </h4>
              <p className="text-[11px] text-[#57626c]">
                Workflow: {deep.workflowType} · {formatDateShort(deep.generatedAtIso)} · {deep.pagesAudited} public pages ({deep.blogCount} blogs, {deep.serviceCount} services) · Engine: {deep.pythonEngineVersion}
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5 text-[10px] font-mono">
              <span className={`rounded border px-1.5 py-0.5 ${deep.aiInfra.hasLlmsTxt ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-amber-50 text-amber-800 border-amber-200'}`}>
                llms.txt: {deep.aiInfra.hasLlmsTxt ? 'Yes' : 'Missing'}
              </span>
              <span className={`rounded border px-1.5 py-0.5 ${deep.aiInfra.hasSitemapXml ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-amber-50 text-amber-800 border-amber-200'}`}>
                sitemap.xml: {deep.aiInfra.hasSitemapXml ? 'Yes' : 'Missing'}
              </span>
              <span className={`rounded border px-1.5 py-0.5 ${deep.aiInfra.hasRssXml ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-amber-50 text-amber-800 border-amber-200'}`}>
                rss.xml: {deep.aiInfra.hasRssXml ? 'Yes' : 'Missing'}
              </span>
              <span className={`rounded border px-1.5 py-0.5 ${deep.aiInfra.hasRobotsAiBots ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-amber-50 text-amber-800 border-amber-200'}`}>
                AI bots in robots.txt: {deep.aiInfra.hasRobotsAiBots ? 'Yes' : 'Missing'}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-7">
            {[
              { label: 'Overall', val: deep.scores.overall },
              { label: 'Technical SEO', val: deep.scores.technicalSeo },
              { label: 'GEO', val: deep.scores.geoReadiness },
              { label: 'AEO', val: deep.scores.aeoReadiness },
              { label: 'LLM Ready', val: deep.scores.llmReadiness },
              { label: 'UK Local', val: deep.scores.ukLocalReadiness },
              { label: 'Blog Health', val: deep.scores.blogHealth },
            ].map((s) => (
              <div key={s.label} className="rounded-lg border border-slate-200 bg-[#f7f9fa] p-2.5">
                <div className="text-[10px] font-semibold uppercase text-[#57626c]">{s.label}</div>
                <div className={`mt-0.5 text-xl font-bold font-mono tabular-nums ${s.val >= 80 ? 'text-emerald-700' : s.val >= 60 ? 'text-amber-700' : 'text-rose-700'}`}>
                  {s.val}
                </div>
              </div>
            ))}
          </div>

          <p className="rounded-lg border border-slate-200 bg-[#f7f9fa] px-3 py-2 text-[11px] text-[#57626c]">
            Readiness scores reflect local technical and structural checks only. No search ranking, AI citation, traffic, or revenue guarantees are made.
          </p>

          <div role="tablist" aria-label="Deep intelligence views" className="flex flex-wrap gap-1.5 border-b border-slate-200 pb-2">
            {(
              [
                { id: 'overview', label: 'GEO / AEO / LLM Signals' },
                { id: 'technical', label: `Technical & Pages (${deep.technicalIssues.length} / ${deep.pages.length})` },
                { id: 'links', label: `Links & Orphans (${deep.orphanRoutes.length} / ${deep.internalLinkOpportunities.length})` },
                { id: 'blogs', label: `Blogs & Cannibalisation (${deep.blogIntelligence.discoveredBlogs.length})` },
                { id: 'competitors', label: `Competitor Evidence (${deep.competitorObservations.length})` },
                { id: 'plans', label: `7/30/60/90 Plans (${deep.actionPlans.reduce((n, p) => n + p.actions.length, 0)})` },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={deepTab === t.id}
                onClick={() => setDeepTab(t.id)}
                className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold cursor-pointer ${
                  deepTab === t.id
                    ? 'bg-[#003b4f] text-white'
                    : 'border border-slate-200 bg-[#f7f9fa] text-[#2e2e2e] hover:border-[#00749c]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {deepTab === 'overview' && (
            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                <div className="rounded-lg border border-slate-200 bg-[#f7f9fa] p-3 space-y-1.5">
                  <div className="font-bold text-[#003b4f]">GEO Signals</div>
                  <div>Brand entity consistent: <strong>{deep.geoSignals.brandEntityConsistent ? 'Yes' : 'Needs review'}</strong></div>
                  <div>Area/Geo schema pages: <strong>{deep.geoSignals.pagesWithAreaOrGeoSchema}</strong></div>
                  <div>sameAs schema pages: <strong>{deep.geoSignals.pagesWithSameAsSchema}</strong></div>
                  {deep.geoSignals.findings.length > 0 && (
                    <ul className="list-disc pl-4 pt-1 space-y-0.5 text-[11px] text-[#57626c]">
                      {deep.geoSignals.findings.map((f, i) => <li key={i}>{f}</li>)}
                    </ul>
                  )}
                </div>
                <div className="rounded-lg border border-slate-200 bg-[#f7f9fa] p-3 space-y-1.5">
                  <div className="font-bold text-[#003b4f]">AEO Signals</div>
                  <div>Direct-answer leads: <strong>{deep.aeoSignals.pagesWithDirectAnswerLead}</strong></div>
                  <div>Question headings: <strong>{deep.aeoSignals.pagesWithQuestionHeadings}</strong></div>
                  <div>FAQ schema pages: <strong>{deep.aeoSignals.pagesWithFaqSchema}</strong></div>
                  {deep.aeoSignals.findings.length > 0 && (
                    <ul className="list-disc pl-4 pt-1 space-y-0.5 text-[11px] text-[#57626c]">
                      {deep.aeoSignals.findings.map((f, i) => <li key={i}>{f}</li>)}
                    </ul>
                  )}
                </div>
                <div className="rounded-lg border border-slate-200 bg-[#f7f9fa] p-3 space-y-1.5">
                  <div className="font-bold text-[#003b4f]">LLM Discoverability &amp; Schema</div>
                  <div>Accessible public pages: <strong>{deep.llmSignals.accessiblePublicPages}</strong></div>
                  <div>Noindex pages: <strong>{deep.llmSignals.noIndexPages}</strong></div>
                  <div>Malformed JSON-LD pages: <strong>{deep.llmSignals.malformedSchemaPages}</strong></div>
                  {deep.llmSignals.findings.length > 0 && (
                    <ul className="list-disc pl-4 pt-1 space-y-0.5 text-[11px] text-[#57626c]">
                      {deep.llmSignals.findings.map((f, i) => <li key={i}>{f}</li>)}
                    </ul>
                  )}
                </div>
              </div>
              {deep.limitations.length > 0 && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-[11px] text-amber-900 space-y-1">
                  <div className="font-bold">Engine Limitations &amp; Coverage Notes</div>
                  <ul className="list-disc pl-4 space-y-0.5">
                    {deep.limitations.map((lim, i) => <li key={i}>{lim}</li>)}
                  </ul>
                </div>
              )}
            </div>
          )}

          {deepTab === 'technical' && (
            <div className="space-y-4 text-xs">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-bold text-[#003b4f]">Technical Issues &amp; Schema Flags ({filteredTechnicalIssues.length})</div>
                  <select
                    value={issueSeverityFilter}
                    aria-label="Filter technical issues by severity"
                    onChange={(e) => setIssueSeverityFilter(e.target.value)}
                    className="rounded border border-slate-200 bg-[#f7f9fa] px-2 py-1 text-[11px]"
                  >
                    <option value="all">All severities</option>
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                  </select>
                </div>
                {filteredTechnicalIssues.length === 0 ? (
                  <p className="text-[11px] text-[#57626c]">No technical issues match the selected severity.</p>
                ) : (
                  <div className="max-h-60 space-y-1.5 overflow-y-auto pr-1">
                    {filteredTechnicalIssues.map((ti, idx) => (
                      <div key={`${ti.routePath}-${idx}`} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-[#f7f9fa] px-3 py-2 text-[11px]">
                        <div>
                          <span className="font-mono font-semibold text-[#003b4f]">{ti.routePath}</span>
                          <span className="mx-1.5 text-slate-400">·</span>
                          <span className="uppercase text-[10px] text-[#57626c]">{ti.category}</span>
                          <div className="text-[#2e2e2e]">{ti.detail}</div>
                        </div>
                        <span className={`rounded border px-1.5 py-0.5 text-[10px] font-bold uppercase ${ti.severity === 'high' ? 'bg-rose-50 text-rose-800 border-rose-200' : ti.severity === 'medium' ? 'bg-amber-50 text-amber-800 border-amber-200' : 'bg-slate-100 text-slate-700 border-slate-200'}`}>
                          {ti.severity}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-bold text-[#003b4f]">Audited Public Pages ({filteredDeepPages.length})</div>
                  <input
                    type="search"
                    value={pageSearch}
                    onChange={(e) => setPageSearch(e.target.value)}
                    placeholder="Search route, title, or issue…"
                    className="w-56 rounded-lg border border-slate-200 bg-[#f7f9fa] px-2.5 py-1 text-[11px]"
                  />
                </div>
                <div className="max-h-80 overflow-auto rounded-lg border border-slate-200">
                  <table className="w-full text-left text-[11px]">
                    <thead className="sticky top-0 bg-[#f7f9fa] border-b border-slate-200 text-[10px] uppercase text-[#57626c]">
                      <tr>
                        <th className="py-2 px-2.5">Route</th>
                        <th className="py-2 px-2.5">Type</th>
                        <th className="py-2 px-2.5">Words</th>
                        <th className="py-2 px-2.5">In / Out Links</th>
                        <th className="py-2 px-2.5">Index / Schema</th>
                        <th className="py-2 px-2.5">Scores (SEO/GEO/AEO/LLM)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredDeepPages.map((p) => (
                        <tr key={p.routePath}>
                          <td className="py-1.5 px-2.5 font-mono text-[#003b4f]">
                            <div>{p.routePath}</div>
                            {p.issues.length > 0 && (
                              <div className="font-sans text-[10px] text-amber-800">{p.issues.join('; ')}</div>
                            )}
                          </td>
                          <td className="py-1.5 px-2.5 capitalize">{p.pageType}</td>
                          <td className="py-1.5 px-2.5 font-mono">{p.wordCount}</td>
                          <td className="py-1.5 px-2.5 font-mono">{p.inboundLinks} / {p.internalLinks}</td>
                          <td className="py-1.5 px-2.5">
                            <span className={p.indexable ? 'text-emerald-700 font-semibold' : 'text-rose-700 font-semibold'}>
                              {p.indexable ? 'index' : 'noindex'}
                            </span>
                            {p.invalidJsonLdCount > 0 && (
                              <span className="ml-1 text-rose-700 font-semibold">({p.invalidJsonLdCount} bad JSON-LD)</span>
                            )}
                            <div className="text-[10px] text-[#57626c]">{p.schemaTypes.join(', ') || 'No schema'}</div>
                          </td>
                          <td className="py-1.5 px-2.5 font-mono">
                            {p.seoScore} / {p.geoScore} / {p.aeoScore} / {p.llmReadinessScore}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {deepTab === 'links' && (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 text-xs">
              <div className="rounded-lg border border-slate-200 bg-[#f7f9fa] p-3 space-y-2">
                <div className="font-bold text-[#003b4f]">Orphan Routes ({deep.orphanRoutes.length})</div>
                {deep.orphanRoutes.length === 0 ? (
                  <p className="text-[11px] text-[#57626c]">No orphan routes detected across public HTML.</p>
                ) : (
                  <ul className="space-y-1 font-mono text-[11px] text-amber-900">
                    {deep.orphanRoutes.map((r) => (
                      <li key={r} className="rounded border border-amber-200 bg-amber-50 px-2 py-1">{r}</li>
                    ))}
                  </ul>
                )}
              </div>
              <div className="rounded-lg border border-slate-200 bg-[#f7f9fa] p-3 space-y-2">
                <div className="font-bold text-[#003b4f]">Internal Link Opportunities ({deep.internalLinkOpportunities.length})</div>
                {deep.internalLinkOpportunities.length === 0 ? (
                  <p className="text-[11px] text-[#57626c]">No internal link gaps recorded.</p>
                ) : (
                  <div className="max-h-72 space-y-1.5 overflow-y-auto pr-1 text-[11px]">
                    {deep.internalLinkOpportunities.map((op, i) => (
                      <div key={`${op.fromRoute}-${op.toRoute}-${i}`} className="rounded border border-slate-200 bg-white p-2">
                        <div className="font-mono text-[#003b4f]">{op.fromRoute} → {op.toRoute}</div>
                        <div className="text-[#57626c]">{op.reason}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {deepTab === 'blogs' && (
            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                <div className="rounded-lg border border-slate-200 bg-[#f7f9fa] p-3 space-y-1.5">
                  <div className="font-bold text-[#003b4f]">Discovered Blogs ({deep.blogIntelligence.discoveredBlogs.length})</div>
                  <div className="max-h-40 overflow-y-auto space-y-0.5 font-mono text-[10px] text-[#2e2e2e]">
                    {deep.blogIntelligence.discoveredBlogs.map((b) => <div key={b}>{b}</div>)}
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200 bg-[#f7f9fa] p-3 space-y-1.5">
                  <div className="font-bold text-[#003b4f]">Stale (&gt;180d) ({deep.blogIntelligence.staleBlogs.length})</div>
                  {deep.blogIntelligence.staleBlogs.length === 0 ? (
                    <p className="text-[11px] text-[#57626c]">No stale blog posts flagged.</p>
                  ) : (
                    <ul className="space-y-0.5 font-mono text-[10px] text-amber-900">
                      {deep.blogIntelligence.staleBlogs.map((b) => <li key={b}>{b}</li>)}
                    </ul>
                  )}
                </div>
                <div className="rounded-lg border border-slate-200 bg-[#f7f9fa] p-3 space-y-1.5">
                  <div className="font-bold text-[#003b4f]">Missing Commercial Links ({deep.blogIntelligence.blogsMissingCommercialLinks.length})</div>
                  {deep.blogIntelligence.blogsMissingCommercialLinks.length === 0 ? (
                    <p className="text-[11px] text-[#57626c]">All discovered blogs link to a commercial page.</p>
                  ) : (
                    <ul className="space-y-0.5 font-mono text-[10px] text-amber-900">
                      {deep.blogIntelligence.blogsMissingCommercialLinks.map((b) => <li key={b}>{b}</li>)}
                    </ul>
                  )}
                </div>
              </div>
              <div className="rounded-lg border border-slate-200 p-3 space-y-2">
                <div className="font-bold text-[#003b4f]">Keyword Cannibalisation Pairs ({deep.blogIntelligence.cannibalisationPairs.length})</div>
                {deep.blogIntelligence.cannibalisationPairs.length === 0 ? (
                  <p className="text-[11px] text-[#57626c]">No title-overlap cannibalisation pairs detected.</p>
                ) : (
                  <div className="space-y-1.5">
                    {deep.blogIntelligence.cannibalisationPairs.map((pair) => (
                      <div key={pair.routes.join('|')} className="rounded border border-amber-200 bg-amber-50 p-2 text-[11px] text-amber-950">
                        <div className="font-mono font-semibold">
                          {pair.routes[0]} ↔ {pair.routes[1]} · {Math.round(pair.overlapScore > 1 ? pair.overlapScore : pair.overlapScore * 100)}% overlap ({pair.riskLevel})
                        </div>
                        <div>Shared terms: {pair.sharedTerms.join(', ')} · {pair.recommendedAction}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              {deep.blogIntelligence.contentOpportunities.length > 0 && (
                <div className="rounded-lg border border-slate-200 bg-[#f7f9fa] p-3 space-y-1">
                  <div className="font-bold text-[#003b4f]">Content Opportunities</div>
                  <ul className="list-disc pl-4 text-[11px] text-[#2e2e2e] space-y-0.5">
                    {deep.blogIntelligence.contentOpportunities.map((co, i) => <li key={i}>{co}</li>)}
                  </ul>
                </div>
              )}
            </div>
          )}

          {deepTab === 'competitors' && (
            <div className="space-y-2.5 text-xs">
              {deep.competitorObservations.length === 0 ? (
                <p className="text-[11px] text-[#57626c]">
                  No competitor observations stored in the latest workflow run. Use &quot;Run Competitor Check&quot; in the watchlist below.
                </p>
              ) : (
                deep.competitorObservations.map((obs) => (
                  <div key={obs.url} className="rounded-lg border border-slate-200 bg-[#f7f9fa] p-3 space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="font-mono font-semibold text-[#003b4f] break-all">{obs.url}</div>
                      <span className={`rounded border px-1.5 py-0.5 text-[10px] font-bold uppercase ${obs.reachable ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-rose-50 text-rose-800 border-rose-200'}`}>
                        {obs.reachable ? `HTTP ${obs.statusCode} · ${obs.confidence} conf` : `Unreachable (${obs.statusCode || 'err'})`}
                      </span>
                    </div>
                    <div className="text-[11px] text-[#2e2e2e]">
                      <strong>Title:</strong> {obs.title || 'Not available'} · <strong>Words:</strong> {obs.wordCount} · <strong>Schema:</strong> {obs.schemaTypes.join(', ') || 'None detected'}
                    </div>
                    <p className="text-[11px] text-[#57626c]">{obs.evidenceSummary}</p>
                    <p className="text-[10px] text-amber-900">{obs.unavailableMetricsNote}</p>
                    {obs.differentiationOpportunities.length > 0 && (
                      <ul className="list-disc pl-4 text-[11px] text-[#003b4f]">
                        {obs.differentiationOpportunities.map((d, i) => <li key={i}>{d}</li>)}
                      </ul>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {deepTab === 'plans' && (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 text-xs">
              {deep.actionPlans.map((hp) => (
                <div key={hp.horizon} className="rounded-lg border border-slate-200 bg-[#f7f9fa] p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold uppercase text-[#003b4f]">{hp.horizon} Plan</span>
                    <span className="text-[10px] font-mono text-[#57626c]">{hp.actions.length} action(s)</span>
                  </div>
                  <p className="text-[11px] text-[#57626c]">{hp.focus}</p>
                  <ul className="space-y-2 text-[11px]">
                    {hp.actions.map((act) => (
                      <li key={`${hp.horizon}-${act.title}`} className="rounded border border-slate-200 bg-white p-2 space-y-1">
                        <div className="flex items-start justify-between gap-2">
                          <span className="font-semibold text-[#003b4f]">{act.title}</span>
                          <span className="rounded border border-slate-200 px-1.5 py-0.5 text-[10px] uppercase">{act.priority}</span>
                        </div>
                        <div className="font-mono text-[10px] text-[#57626c]">Target: {act.targetUrl} · Source: {act.source}</div>
                        <div className="text-[#57626c]">{act.evidence}</div>
                        <button
                          type="button"
                          disabled={busyKey === `qrec-plan-${hp.horizon}-${act.title}`}
                          onClick={() =>
                            void onQueueRecommendation({
                              sourceRef: `plan-${hp.horizon}-${act.targetUrl}`,
                              title: `[${hp.horizon}] ${act.title}`.slice(0, 140),
                              summary: act.evidence,
                              recommendedAction: `${act.title} (${act.targetUrl})`,
                              priority: act.priority === 'high' ? 'high' : 'medium',
                              evidence: [act.evidence],
                              category: 'Technical SEO',
                            })
                          }
                          className="inline-flex items-center gap-1 rounded border border-[#00749c]/40 bg-sky-50 px-2 py-0.5 text-[10px] font-semibold text-[#003b4f] hover:bg-sky-100 cursor-pointer"
                        >
                          <Send className="h-3 w-3" /> Send to Approval Queue
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </section>
      ) : (
        <section className="rounded-xl border border-dashed border-slate-300 bg-white p-5 text-center text-xs text-[#57626c]">
          No Deep SEO / GEO / AEO / LLM analysis snapshot recorded yet. Click <strong>Queue Workflow</strong> on <strong>Full Website Analysis</strong> above to run the engine.
        </section>
      )}

      {/* Competitor Watchlist CRUD (Honest Public Observations Only) */}
      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2 text-sm font-bold text-[#003b4f]">
              <Globe className="h-4 w-4 text-[#00749c]" />
              Competitor Watchlist ({operations.competitors.length})
            </div>
            <p className="text-[10px] text-[#57626c]">
              Public URL checks only · Traffic, revenue &amp; rankings shown as &quot;Not available&quot;
            </p>
          </div>
          <button
            type="button"
            disabled={busyKey === 'wf-competitor_intelligence'}
            onClick={() => void onRunWorkflow('competitor_intelligence')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#003b4f] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#00749c] disabled:opacity-60 cursor-pointer"
          >
            {busyKey === 'wf-competitor_intelligence' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Play className="h-3.5 w-3.5" />}
            Run Competitor Check
          </button>
        </div>

        <form onSubmit={(e) => void handleSaveCompetitor(e)} className="grid grid-cols-1 gap-2 md:grid-cols-5 text-xs">
          <input
            required
            type="url"
            value={compUrl}
            onChange={(e) => setCompUrl(e.target.value)}
            placeholder="https://example-agency.co.uk/"
            className="rounded-lg border border-slate-300 px-2.5 py-1.5 md:col-span-2"
          />
          <input
            value={compLabel}
            onChange={(e) => setCompLabel(e.target.value)}
            placeholder="Label (optional)"
            className="rounded-lg border border-slate-300 px-2.5 py-1.5"
          />
          <input
            value={compFocus}
            onChange={(e) => setCompFocus(e.target.value)}
            placeholder="Focus services"
            className="rounded-lg border border-slate-300 px-2.5 py-1.5"
          />
          <div className="flex items-center gap-1.5">
            <button
              type="submit"
              disabled={busyKey === 'comp-save'}
              className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg bg-[#00749c] px-3 py-1.5 font-semibold text-white hover:bg-[#003b4f] disabled:opacity-60 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" /> {editingUrl ? 'Update' : 'Add Competitor'}
            </button>
            {editingUrl && (
              <button
                type="button"
                onClick={() => {
                  setEditingUrl(null);
                  setCompUrl('');
                  setCompLabel('');
                  setCompFocus('');
                  setCompNotes('');
                }}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-semibold text-[#57626c] hover:text-[#003b4f] cursor-pointer"
              >
                Cancel
              </button>
            )}
          </div>
          <input
            value={compNotes}
            onChange={(e) => setCompNotes(e.target.value)}
            placeholder="Optional research notes"
            className="rounded-lg border border-slate-300 px-2.5 py-1.5 md:col-span-5"
          />
        </form>

        {operations.competitors.length === 0 ? (
          <p className="text-xs text-[#57626c]">No saved competitors yet. Add a public https:// URL above to track.</p>
        ) : (
          <div className="divide-y divide-slate-100 text-xs">
            {operations.competitors.map((comp) => (
              <div key={comp.url} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <div className="min-w-0">
                  <div className="font-semibold text-[#003b4f]">{comp.label || comp.url}</div>
                  <div className="font-mono text-[11px] text-[#00749c] break-all">{comp.url}</div>
                  <div className="text-[11px] text-[#57626c]">
                    {comp.focusServices || 'WordPress services'} · Traffic/Revenue/Rankings: Not available · Confidence: {comp.lastConfidence} · Last scan: {formatDateShort(comp.lastScannedAtIso)}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingUrl(comp.url);
                      setCompUrl(comp.url);
                      setCompLabel(comp.label);
                      setCompFocus(comp.focusServices);
                      setCompNotes(comp.notes);
                    }}
                    className="rounded border border-slate-300 px-2 py-1 text-[10px] font-semibold text-[#003b4f] hover:bg-slate-50 cursor-pointer"
                  >
                    Edit
                  </button>
                  {confirmRemoveUrl === comp.url ? (
                    <>
                      <button
                        type="button"
                        disabled={busyKey === `comp-del-${comp.url}`}
                        onClick={() => {
                          setConfirmRemoveUrl(null);
                          void onRemoveCompetitor(comp.url);
                        }}
                        className="rounded bg-rose-700 px-2 py-1 text-[10px] font-semibold text-white cursor-pointer"
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmRemoveUrl(null)}
                        className="rounded border border-slate-300 px-2 py-1 text-[10px] font-semibold text-[#57626c] cursor-pointer"
                      >
                        Cancel
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmRemoveUrl(comp.url)}
                      className="inline-flex items-center gap-1 rounded border border-rose-200 px-2 py-1 text-[10px] font-semibold text-rose-700 hover:bg-rose-50 cursor-pointer"
                    >
                      <Trash2 className="h-3 w-3" /> Remove
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Unified Recommendations View */}
      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="text-sm font-bold text-[#003b4f]">
              Unified Recommendations ({filteredRecs.length} of {operations.unifiedRecommendations.length})
            </h4>
            <p className="text-[11px] text-[#57626c]">
              Consolidated across proposals, deep SEO/GEO/AEO/LLM, conversion, and BI. Unapproved recommendations never execute automatically.
            </p>
          </div>
          <button type="button" onClick={onOpenQueueTab} className="text-xs font-semibold text-[#00749c] hover:underline cursor-pointer">
            Open Approval Queue →
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <input
            type="search"
            value={recSearch}
            onChange={(e) => setRecSearch(e.target.value)}
            placeholder="Search recommendations, URL, or evidence…"
            className="flex-1 min-w-[180px] rounded-lg border border-slate-200 bg-[#f7f9fa] px-2.5 py-1.5 text-[11px]"
          />
          <select
            value={recStatusFilter}
            aria-label="Filter recommendations by status"
            onChange={(e) => setRecStatusFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-[#f7f9fa] px-2 py-1.5 text-[11px]"
          >
            <option value="all">All states</option>
            <option value="Pending Review">Pending Review</option>
            <option value="Approved">Approved</option>
            <option value="Rejected">Rejected</option>
            <option value="In Progress">In Progress</option>
            <option value="Completed">Completed</option>
            <option value="Failed">Failed</option>
            <option value="Reverted">Reverted</option>
          </select>
          <select
            value={recPriorityFilter}
            aria-label="Filter recommendations by priority"
            onChange={(e) => setRecPriorityFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-[#f7f9fa] px-2 py-1.5 text-[11px]"
          >
            <option value="all">All priorities</option>
            <option value="critical">Critical</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
          <select
            value={recSourceFilter}
            aria-label="Filter recommendations by source"
            onChange={(e) => setRecSourceFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-[#f7f9fa] px-2 py-1.5 text-[11px]"
          >
            <option value="all">All sources</option>
            <option value="proposal">Proposal</option>
            <option value="deep_seo">Deep SEO</option>
            <option value="conversion">Conversion</option>
            <option value="bi">BI</option>
            <option value="care">Care</option>
            <option value="support">Support</option>
          </select>
        </div>

        {filteredRecs.length === 0 ? (
          <p className="text-xs text-[#57626c]">
            {operations.unifiedRecommendations.length === 0
              ? 'No unified recommendations yet.'
              : 'No recommendations match the selected filters.'}
          </p>
        ) : (
          <div className="max-h-[460px] divide-y divide-slate-100 overflow-y-auto pr-1 text-xs">
            {filteredRecs.map((rec) => (
              <div key={rec.id} className="flex flex-col gap-2 py-2.5 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded bg-[#003b4f] px-1.5 py-0.5 text-[10px] font-semibold text-white">
                      {rec.sourceFeature}
                    </span>
                    <span className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-[#57626c]">
                      {rec.priority} · {rec.confidence} conf
                    </span>
                    <span className="rounded border border-slate-200 px-1.5 py-0.5 text-[10px] font-medium text-[#003b4f]">
                      {rec.status}
                    </span>
                  </div>
                  <div className="font-semibold text-[#003b4f]">{rec.problem}</div>
                  <div className="text-[11px] text-[#2e2e2e]">{rec.proposedAction}</div>
                  <div className="text-[10px] font-mono text-[#57626c]">
                    Target: {rec.affectedUrl} · Evidence: {rec.evidence}
                  </div>
                </div>
                {!rec.proposalId && (
                  <button
                    type="button"
                    disabled={busyKey === `qrec-${rec.id}`}
                    onClick={() =>
                      void onQueueRecommendation({
                        sourceRef: rec.id,
                        title: rec.problem.slice(0, 140),
                        summary: rec.evidence,
                        recommendedAction: rec.proposedAction,
                        priority: mapQueuePriority(rec.priority),
                        evidence: [rec.evidence],
                        category:
                          rec.sourceKind === 'conversion'
                            ? 'UX & Conversion'
                            : rec.sourceKind === 'deep_seo'
                              ? 'Technical SEO'
                              : 'Content Strategy',
                      })
                    }
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#00749c] px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-[#003b4f] disabled:opacity-60 cursor-pointer"
                  >
                    <Send className="h-3 w-3" /> Send to Approval Queue
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export function OperationsSchedulesPanel({
  operations,
  busyKey,
  onUpdateSchedule,
  onRunScheduleNow,
}: {
  operations: AiOperationsSnapshot;
  busyKey: string | null;
  onUpdateSchedule: (
    scheduleId: RecurringScheduleId,
    patch: { enabled?: boolean; paused?: boolean; intervalHours?: number }
  ) => Promise<void>;
  onRunScheduleNow: (scheduleId: RecurringScheduleId) => Promise<void>;
}) {
  const [intervalDrafts, setIntervalDrafts] = useState<Record<string, string>>({});

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-3">
      <div>
        <div className="flex items-center gap-2 text-sm font-bold text-[#003b4f]">
          <Clock className="h-4 w-4 text-[#00749c]" />
          9 Recurring Autonomous Schedules
        </div>
        <p className="mt-0.5 text-[11px] text-[#57626c]">
          Server-side hourly check runs due jobs when the Express server is online. If offline past a due window, jobs are recorded honestly as missed.
        </p>
      </div>

      <div className="space-y-2.5">
        {operations.schedules.map((sch) => {
          const draftVal = intervalDrafts[sch.id] ?? String(sch.intervalHours);
          return (
            <div key={sch.id} className="rounded-lg border border-slate-200 bg-[#f7f9fa] p-3 text-xs space-y-2">
              <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-bold text-[#003b4f]">{sch.label}</span>
                    <span className="rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-semibold uppercase text-[#57626c]">
                      {sch.cadence} · {sch.intervalHours}h
                    </span>
                    <span
                      className={`rounded border px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                        !sch.enabled
                          ? 'bg-slate-100 text-slate-600 border-slate-300'
                          : sch.paused
                            ? 'bg-amber-50 text-amber-800 border-amber-200'
                            : sch.lastStatus === 'missed'
                              ? 'bg-orange-50 text-orange-800 border-orange-200'
                              : sch.lastStatus === 'failed'
                                ? 'bg-rose-50 text-rose-800 border-rose-200'
                                : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                      }`}
                    >
                      {!sch.enabled ? 'disabled' : sch.paused ? 'paused' : sch.lastStatus}
                    </span>
                    {sch.missedCount > 0 && (
                      <span className="inline-flex items-center gap-1 rounded border border-orange-200 bg-orange-50 px-1.5 py-0.5 text-[10px] font-semibold text-orange-800">
                        <AlertTriangle className="h-3 w-3" /> {sch.missedCount} missed
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-[#57626c]">{sch.description}</p>
                  <p className="text-[10px] font-mono text-[#57626c]">
                    Last run: {formatDateShort(sch.lastRunAtIso)} · Next due: {sch.enabled ? formatDateShort(sch.nextDueAtIso) : 'Off'}
                    {sch.lastError ? ` · Error: ${sch.lastError}` : ''}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  <input
                    type="number"
                    min={6}
                    max={2160}
                    value={draftVal}
                    aria-label={`Interval hours for ${sch.label}`}
                    onChange={(e) => setIntervalDrafts((prev) => ({ ...prev, [sch.id]: e.target.value }))}
                    className="w-16 rounded border border-slate-300 bg-white px-2 py-1 text-[11px] font-mono"
                  />
                  <button
                    type="button"
                    disabled={busyKey === `sch-${sch.id}`}
                    onClick={() => {
                      const hrs = Math.max(6, Math.min(2160, Math.round(Number(draftVal) || sch.intervalHours)));
                      void onUpdateSchedule(sch.id, { intervalHours: hrs });
                    }}
                    className="rounded border border-slate-300 bg-white px-2 py-1 text-[10px] font-semibold text-[#003b4f] hover:border-[#00749c] cursor-pointer"
                  >
                    Save h
                  </button>
                  <button
                    type="button"
                    disabled={busyKey === `sch-${sch.id}`}
                    onClick={() => void onUpdateSchedule(sch.id, { paused: !sch.paused })}
                    className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2 py-1 text-[10px] font-semibold text-[#003b4f] hover:border-[#00749c] cursor-pointer"
                  >
                    {sch.paused ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
                    {sch.paused ? 'Resume' : 'Pause'}
                  </button>
                  <button
                    type="button"
                    disabled={busyKey === `sch-${sch.id}`}
                    onClick={() => void onUpdateSchedule(sch.id, { enabled: !sch.enabled })}
                    className={`rounded border px-2 py-1 text-[10px] font-semibold cursor-pointer ${
                      sch.enabled
                        ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                        : 'border-slate-300 bg-white text-[#57626c]'
                    }`}
                  >
                    {sch.enabled ? 'Enabled' : 'Disabled'}
                  </button>
                  <button
                    type="button"
                    disabled={busyKey === `sch-run-${sch.id}`}
                    onClick={() => void onRunScheduleNow(sch.id)}
                    className="inline-flex items-center gap-1 rounded bg-[#00749c] px-2.5 py-1 text-[10px] font-semibold text-white hover:bg-[#003b4f] cursor-pointer"
                  >
                    <Play className="h-3 w-3" /> Run Now
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export function OperationsRuntimeDiagnosticsCard({ operations }: { operations: AiOperationsSnapshot }) {
  const rt = operations.runtime;
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-3 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-bold text-[#003b4f]">
          <Cpu className="h-4 w-4 text-[#00749c]" />
          Python &amp; C++ Intelligence Engine Runtime
        </div>
        <span className="text-[10px] font-mono text-[#57626c]">Checked {formatDateShort(rt.lastCheckedIso)}</span>
      </div>
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        <div className="rounded-lg border border-slate-200 bg-[#f7f9fa] p-3">
          <div className="text-[10px] font-semibold uppercase text-[#57626c]">Python Engine</div>
          <div className={`mt-1 font-bold ${rt.pythonAvailable ? 'text-emerald-700' : 'text-rose-700'}`}>
            {rt.pythonAvailable ? rt.pythonVersion || 'Available' : 'Unavailable'}
          </div>
          <div className="mt-0.5 font-mono text-[10px] text-[#57626c] break-all">{rt.pythonEnginePath}</div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-[#f7f9fa] p-3">
          <div className="text-[10px] font-semibold uppercase text-[#57626c]">C++ Scorer</div>
          <div className="mt-1 font-bold text-[#003b4f]">
            {rt.cppScorerCompiled
              ? 'Compiled binary ready'
              : rt.cppScorerSourcePresent
                ? 'Source present (Python fallback active)'
                : 'Not found'}
          </div>
          <div className="mt-0.5 text-[10px] text-[#57626c]">Optional native acceleration paired with Python engine</div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-[#f7f9fa] p-3">
          <div className="text-[10px] font-semibold uppercase text-[#57626c]">Queue &amp; Scheduler</div>
          <div className="mt-1 font-bold text-[#003b4f]">
            {operations.metrics.runningJobs} running · {operations.metrics.queuedJobs} queued
          </div>
          <div className="mt-0.5 text-[10px] text-[#57626c]">{operations.schedules.filter((s) => s.enabled && !s.paused).length} active recurring schedules</div>
        </div>
      </div>
      {rt.pythonError && (
        <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-[11px] text-amber-900">
          <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{rt.pythonError}</span>
        </div>
      )}
      <div className="flex items-start gap-2 text-[11px] text-[#57626c]">
        <Layers className="h-3.5 w-3.5 shrink-0 mt-0.5 text-[#00749c]" />
        <span>{operations.limitationsNotice}</span>
      </div>
    </section>
  );
}
