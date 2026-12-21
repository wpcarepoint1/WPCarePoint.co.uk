import { useState, type FormEvent } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Cpu,
  Globe,
  Layers,
  Loader2,
  Pause,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Send,
  ShieldAlert,
  Sparkles,
  Trash2,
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
              <div className="text-[11px] text-[#2e2e2e]">
                Key: <strong>{operations.providerResilience.configured ? 'Configured' : 'Missing'}</strong> · Calls:{' '}
                <span className="font-mono">{operations.providerResilience.recentSucceeded}</span> ok /{' '}
                <span className="font-mono">{operations.providerResilience.recentFailed}</span> failed /{' '}
                <span className="font-mono">{operations.providerResilience.totalRetries}</span> retries
                {operations.providerResilience.lastFailureCategory && (
                  <div className="mt-0.5 truncate text-[10px] text-rose-700">
                    Last failure ({operations.providerResilience.lastFailureCategory}):{' '}
                    {operations.providerResilience.lastFailureMessage}
                  </div>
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
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-bold text-[#003b4f]">
            <Activity className="h-4 w-4 text-[#00749c]" />
            Real Operations Activity Feed ({operations.activityFeed.length})
          </div>
          <span className="text-[10px] text-[#57626c]">Persisted locally · newest first</span>
        </div>
        {operations.activityFeed.length === 0 ? (
          <p className="text-xs text-[#57626c]">No operations events recorded yet. Activate features or queue a workflow to begin.</p>
        ) : (
          <div className="max-h-56 divide-y divide-slate-100 overflow-y-auto pr-1 text-xs">
            {operations.activityFeed.slice(0, 20).map((ev) => (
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

  const deep = operations.latestDeepAnalysis;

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
            Active: {operations.metrics.runningJobs} running · {operations.metrics.queuedJobs} queued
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

      {/* Queue History Table */}
      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-2.5">
        <div className="flex items-center justify-between">
          <h4 className="text-sm font-bold text-[#003b4f]">Background Job Queue ({operations.jobs.length})</h4>
          <span className="text-[10px] text-[#57626c]">MAX_CONCURRENT = 1 · Auto crash recovery on boot</span>
        </div>
        {operations.jobs.length === 0 ? (
          <p className="text-xs text-[#57626c]">No background jobs queued yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 text-[10px] uppercase tracking-wide text-[#57626c]">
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
                {operations.jobs.slice(0, 20).map((job) => (
                  <tr key={job.id}>
                    <td className="py-2 pr-3 font-semibold text-[#003b4f]">{job.label}</td>
                    <td className="py-2 pr-3 text-[11px] uppercase text-[#57626c]">{job.kind}</td>
                    <td className="py-2 pr-3">
                      <span className={`inline-flex rounded border px-1.5 py-0.5 text-[10px] font-bold uppercase ${jobStatusCls(job.status)}`}>
                        {job.status}
                      </span>
                    </td>
                    <td className="py-2 pr-3 font-mono text-[11px] tabular-nums">{job.attempts}</td>
                    <td className="py-2 pr-3 font-mono text-[11px] tabular-nums text-[#57626c]">
                      {formatDateShort(job.completedAtIso || job.startedAtIso || job.createdAtIso)}
                    </td>
                    <td className="py-2 pr-3 max-w-xs truncate text-[11px] text-[#57626c]">
                      {job.errorMessage || job.summary || '—'}
                    </td>
                    <td className="py-2 text-right whitespace-nowrap">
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
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Deep SEO / GEO / AEO / LLM Intelligence Snapshot */}
      {deep && (
        <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h4 className="text-sm font-bold text-[#003b4f]">
                Latest Deep SEO / GEO / AEO / LLM Snapshot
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

          <div className="grid grid-cols-1 gap-3 md:grid-cols-3 text-xs">
            <div className="rounded-lg border border-slate-200 bg-[#f7f9fa] p-3 space-y-1">
              <div className="font-bold text-[#003b4f]">GEO Signals</div>
              <div>Brand entity consistent: <strong>{deep.geoSignals.brandEntityConsistent ? 'Yes' : 'Needs review'}</strong></div>
              <div>Area/Geo schema pages: <strong>{deep.geoSignals.pagesWithAreaOrGeoSchema}</strong></div>
              <div>sameAs schema pages: <strong>{deep.geoSignals.pagesWithSameAsSchema}</strong></div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-[#f7f9fa] p-3 space-y-1">
              <div className="font-bold text-[#003b4f]">AEO Signals</div>
              <div>Direct-answer leads: <strong>{deep.aeoSignals.pagesWithDirectAnswerLead}</strong></div>
              <div>Question headings: <strong>{deep.aeoSignals.pagesWithQuestionHeadings}</strong></div>
              <div>FAQ schema pages: <strong>{deep.aeoSignals.pagesWithFaqSchema}</strong></div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-[#f7f9fa] p-3 space-y-1">
              <div className="font-bold text-[#003b4f]">LLM &amp; Indexability</div>
              <div>Accessible public pages: <strong>{deep.llmSignals.accessiblePublicPages}</strong></div>
              <div>Noindex pages: <strong>{deep.llmSignals.noIndexPages}</strong></div>
              <div>Malformed JSON-LD pages: <strong>{deep.llmSignals.malformedSchemaPages}</strong></div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 text-xs">
            <div className="rounded-lg border border-slate-200 p-3 space-y-1.5">
              <div className="font-bold text-[#003b4f]">Blog Intelligence ({deep.blogIntelligence.discoveredBlogs.length})</div>
              <div className="text-[11px] text-[#57626c]">
                Stale (&gt;180d): <strong>{deep.blogIntelligence.staleBlogs.length}</strong> · Missing commercial links:{' '}
                <strong>{deep.blogIntelligence.blogsMissingCommercialLinks.length}</strong> · Cannibalisation pairs:{' '}
                <strong>{deep.blogIntelligence.cannibalisationPairs.length}</strong>
              </div>
              {deep.blogIntelligence.cannibalisationPairs.slice(0, 3).map((pair) => (
                <div key={pair.routes.join('|')} className="rounded bg-amber-50 px-2 py-1 text-[11px] text-amber-900">
                  <strong>{pair.routes[0]}</strong> ↔ <strong>{pair.routes[1]}</strong> ({Math.round(pair.overlapScore > 1 ? pair.overlapScore : pair.overlapScore * 100)}% overlap)
                </div>
              ))}
            </div>
            <div className="rounded-lg border border-slate-200 p-3 space-y-1.5">
              <div className="font-bold text-[#003b4f]">Technical Issues &amp; Orphan Routes</div>
              <div className="text-[11px] text-[#57626c]">
                Technical flags: <strong>{deep.technicalIssues.length}</strong> · Orphan routes:{' '}
                <strong>{deep.orphanRoutes.length}</strong> · Internal link opps:{' '}
                <strong>{deep.internalLinkOpportunities.length}</strong>
              </div>
              {deep.technicalIssues.slice(0, 3).map((ti, idx) => (
                <div key={`${ti.routePath}-${idx}`} className="rounded bg-slate-50 px-2 py-1 text-[11px] text-[#2e2e2e]">
                  <span className="font-mono font-semibold text-[#003b4f]">{ti.routePath}</span> — {ti.detail}
                </div>
              ))}
            </div>
          </div>

          {deep.actionPlans.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs font-bold text-[#003b4f]">7 / 30 / 60 / 90-Day Phased Action Plans</div>
              <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2 lg:grid-cols-4 text-xs">
                {deep.actionPlans.map((hp) => (
                  <div key={hp.horizon} className="rounded-lg border border-slate-200 bg-[#f7f9fa] p-3 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-bold uppercase text-[#003b4f]">{hp.horizon}</span>
                      <span className="text-[10px] font-mono text-[#57626c]">{hp.actions.length} items</span>
                    </div>
                    <p className="text-[11px] text-[#57626c]">{hp.focus}</p>
                    <ul className="space-y-1 text-[11px] text-[#2e2e2e]">
                      {hp.actions.slice(0, 3).map((act) => (
                        <li key={`${hp.horizon}-${act.title}`} className="border-l-2 border-[#00749c]/40 pl-2">
                          <div className="font-semibold">{act.title}</div>
                          <div className="text-[10px] font-mono text-[#57626c]">{act.targetUrl}</div>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Competitor Watchlist CRUD (Honest Public Observations Only) */}
      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-bold text-[#003b4f]">
            <Globe className="h-4 w-4 text-[#00749c]" />
            Competitor Watchlist ({operations.competitors.length})
          </div>
          <span className="text-[10px] text-[#57626c]">
            Public URL checks only · Traffic, revenue &amp; rankings shown as &quot;Not available&quot;
          </span>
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
          <button
            type="submit"
            disabled={busyKey === 'comp-save'}
            className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#00749c] px-3 py-1.5 font-semibold text-white hover:bg-[#003b4f] disabled:opacity-60 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" /> {editingUrl ? 'Update' : 'Add Competitor'}
          </button>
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
                    {comp.focusServices || 'WordPress services'} · Traffic/Revenue/Rankings: Not available · Last scan: {formatDateShort(comp.lastScannedAtIso)}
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
                  <button
                    type="button"
                    disabled={busyKey === `comp-del-${comp.url}`}
                    onClick={() => void onRemoveCompetitor(comp.url)}
                    className="inline-flex items-center gap-1 rounded border border-rose-200 px-2 py-1 text-[10px] font-semibold text-rose-700 hover:bg-rose-50 cursor-pointer"
                  >
                    <Trash2 className="h-3 w-3" /> Remove
                  </button>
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
              Unified Recommendations ({operations.unifiedRecommendations.length})
            </h4>
            <p className="text-[11px] text-[#57626c]">
              Consolidated across proposals, deep SEO/GEO/AEO/LLM, conversion, and BI. Sending to queue creates a Pending item only.
            </p>
          </div>
          <button type="button" onClick={onOpenQueueTab} className="text-xs font-semibold text-[#00749c] hover:underline cursor-pointer">
            Open Approval Queue →
          </button>
        </div>
        {operations.unifiedRecommendations.length === 0 ? (
          <p className="text-xs text-[#57626c]">No unified recommendations yet.</p>
        ) : (
          <div className="max-h-96 divide-y divide-slate-100 overflow-y-auto pr-1 text-xs">
            {operations.unifiedRecommendations.slice(0, 30).map((rec) => (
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
