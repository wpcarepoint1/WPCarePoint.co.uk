import { useMemo, useState, type FormEvent } from 'react';
import {
  Activity,
  AlertTriangle,
  Archive,
  Brain,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Cpu,
  Database,
  FileText,
  GitCompare,
  History,
  Layers,
  LayoutGrid,
  Loader2,
  MessageSquare,
  Plus,
  RefreshCw,
  Search,
  Send,
  Settings2,
  ShieldCheck,
  Sparkles,
  Target,
} from 'lucide-react';
import {
  AiControlCentreView,
  AiExecutionHistoryView,
  AiFeaturesDirectoryView,
  AiHealthDiagnosticsView,
  AiReportsCentreView,
  AiSettingsConfigView,
} from './AdminAdvisorControlCentreSections';
import type {
  ActionPlanStatus,
  AdvisorAnalysisType,
  AdvisorClientHealthState,
  AdvisorPlatformSnapshot,
  AdvisorSpecialistRole,
  AiFeatureOpenTarget,
  AiPlatformSettingsSummary,
  ProjectMemoryCategory,
  RecommendationQualityAssessment,
  ResearchCategory,
  StrategyArea,
  UnifiedExecutionHistoryEntry,
} from '../../types/advisorPlatform';
import {
  OperationsAuthoritativeStatusBoard,
  OperationsControlStrip,
  OperationsRuntimeDiagnosticsCard,
  OperationsSchedulesPanel,
  OperationsWorkflowsAndQueuePanel,
} from './AdminAdvisorOperationsPanel';
import type {
  AiOperationsSnapshot,
  OperationsWorkflowType,
  RecurringScheduleId,
} from '../../types/aiOperations';

export type PlatformSection =
  | 'control'
  | 'features'
  | 'chat'
  | 'reports'
  | 'history'
  | 'settings'
  | 'diagnostics'
  | 'command'
  | 'strategist'
  | 'cross'
  | 'planner'
  | 'predictive'
  | 'research'
  | 'memory'
  | 'quality'
  | 'monitoring';

const PRIMARY_SECTIONS: Array<{ id: PlatformSection; label: string; icon: typeof Brain }> = [
  { id: 'control', label: 'Control Centre', icon: LayoutGrid },
  { id: 'features', label: 'All AI Features', icon: Sparkles },
  { id: 'chat', label: 'AI Workspace', icon: MessageSquare },
  { id: 'reports', label: 'AI Reports', icon: FileText },
  { id: 'history', label: 'Execution History', icon: History },
  { id: 'settings', label: 'Settings & Configuration', icon: Settings2 },
  { id: 'diagnostics', label: 'Health & Diagnostics', icon: Activity },
];

const HUB_TOOL_SECTIONS: Array<{ id: PlatformSection; label: string; icon: typeof Brain }> = [
  { id: 'command', label: '16-Source Context', icon: Brain },
  { id: 'strategist', label: 'Business Strategist', icon: Target },
  { id: 'cross', label: 'Cross-Module', icon: GitCompare },
  { id: 'planner', label: 'Action Planner', icon: ClipboardCheck },
  { id: 'predictive', label: 'Predictive Insights', icon: AlertTriangle },
  { id: 'research', label: 'Research Centre', icon: Search },
  { id: 'memory', label: 'Project Memory', icon: Database },
  { id: 'quality', label: 'Quality Control', icon: ShieldCheck },
  { id: 'monitoring', label: 'AI Monitoring', icon: Activity },
];

const ANALYSIS_TYPES: Array<{ id: AdvisorAnalysisType; label: string }> = [
  { id: 'general', label: 'General Advice' },
  { id: 'audit_review', label: 'Audit Review' },
  { id: 'growth_plan', label: 'Growth Plan' },
  { id: 'risk_check', label: 'Risk Check' },
  { id: 'content_brief', label: 'Content Brief' },
  { id: 'technical_triage', label: 'Technical Triage' },
];

const STRATEGY_AREAS: StrategyArea[] = [
  'Business operations',
  'WordPress service delivery',
  'Maintenance services',
  'Support operations',
  'SEO performance',
  'Website content strategy',
  'Conversion optimisation',
  'Lead management',
  'Client experience',
  'Workflow efficiency',
  'Operational automation',
];

const ACTION_STATUSES: ActionPlanStatus[] = [
  'Draft',
  'Awaiting Approval',
  'Approved',
  'Ready',
  'In Progress',
  'Waiting',
  'Completed',
  'Cancelled',
];

const RESEARCH_CATEGORIES: ResearchCategory[] = [
  'SEO research',
  'Keyword opportunities',
  'Competitor gap analysis',
  'Content opportunities',
  'WordPress technical research',
  'Maintenance improvement research',
  'Support issue research',
  'Service development ideas',
];

const MEMORY_CATEGORIES: ProjectMemoryCategory[] = [
  'strategy',
  'objective',
  'action_plan',
  'preference',
  'decision',
  'outcome',
  'analysis_ref',
];

function statusBadge(s: 'fresh' | 'stale' | 'partial' | 'missing'): string {
  if (s === 'fresh') return 'bg-emerald-50 text-emerald-800 border-emerald-200';
  if (s === 'stale') return 'bg-amber-50 text-amber-800 border-amber-200';
  if (s === 'partial') return 'bg-sky-50 text-[#003b4f] border-[#00749c]/25';
  return 'bg-slate-100 text-slate-700 border-slate-200';
}

function severityBadge(sev: string): string {
  if (sev === 'critical') return 'bg-rose-50 text-rose-800 border-rose-200';
  if (sev === 'high') return 'bg-amber-50 text-amber-800 border-amber-200';
  if (sev === 'medium') return 'bg-sky-50 text-[#003b4f] border-[#00749c]/25';
  return 'bg-slate-100 text-slate-700 border-slate-200';
}

function formatIso(iso: string | null | undefined): string {
  if (!iso) return 'Not recorded';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-GB', { dateStyle: 'short', timeStyle: 'short' });
}

interface AdminAdvisorPlatformTabProps {
  snapshot: AdvisorPlatformSnapshot | null;
  loading: boolean;
  error: string | null;
  onRefreshContext: () => Promise<void>;
  onGenerateStrategy: (input: { businessArea: string; focusPrompt?: string; useGemini?: boolean }) => Promise<void>;
  onUpdateStrategy: (id: string, patch: Record<string, unknown>) => Promise<void>;
  onConvertStrategyToPlan: (id: string) => Promise<void>;
  onCreatePlan: (input: Record<string, unknown>) => Promise<void>;
  onUpdatePlan: (id: string, patch: Record<string, unknown>) => Promise<void>;
  onCreateResearch: (input: Record<string, unknown>) => Promise<void>;
  onSendChat: (input: {
    question: string;
    sessionId?: string;
    specialistRole: string;
    reportingPeriod: string;
    analysisType?: AdvisorAnalysisType;
    useGemini?: boolean;
  }) => Promise<string>;
  onCreateMemory: (input: Record<string, unknown>) => Promise<void>;
  onUpdateMemory: (id: string, patch: Record<string, unknown>) => Promise<void>;
  onValidateQuality: (input: {
    title: string;
    whyRecommended?: string;
    actionText?: string;
    supportingEvidence?: string[];
  }) => Promise<RecommendationQualityAssessment>;
  onQueueRecommendation: (input: {
    sourceRef: string;
    title: string;
    summary: string;
    recommendedAction: string;
    priority: 'critical' | 'high' | 'medium';
    evidence: string[];
    specialistRole?: string;
    category?: 'Technical SEO' | 'Content Strategy' | 'UX & Conversion';
  }) => Promise<void>;
  onOpenQueueTab: () => void;
  onOpenUkResearchTab: () => void;
  onOpenClassicAskTab?: () => void;
  onOpenTarget?: (target: AiFeatureOpenTarget) => void;
  onToggleFeature?: (featureId: string, enabled: boolean) => Promise<void>;
  onRunFeature?: (featureId: string, options?: Record<string, unknown>) => Promise<void>;
  onExportReport?: (reportId: string, format: 'csv' | 'md') => Promise<void>;
  onRetryLoad?: () => void;
  healthState?: AdvisorClientHealthState | null;
  checkingHealth?: boolean;
  retryingHealth?: boolean;
  onRefreshHealth?: () => void;
  onRetryConnection?: () => void;
  onSignInAgain?: () => void;
  platformSettings?: AiPlatformSettingsSummary | null;
  loadingSettings?: boolean;
  onRefreshSettings?: () => Promise<void>;
  onSaveCareBotConfig?: (patch: {
    enabled: boolean;
    launcherLabel: string;
    launcherSubLabel: string;
    welcomeMessage: string;
    quickPrompts: string[];
    customNotes: string;
  }) => Promise<void>;
  requestedSection?: PlatformSection | null;
  onClearRequestedSection?: () => void;
  operationsSnapshot?: AiOperationsSnapshot | null;
  operationsLoading?: boolean;
  operationsError?: string | null;
  onRefreshOperations?: () => Promise<void>;
  onActivateAllReadyFeatures?: () => Promise<void>;
  onRunAllAvailableFeatures?: () => Promise<void>;
  onRunOperationsWorkflow?: (workflowType: OperationsWorkflowType) => Promise<void>;
  onCancelOperationsJob?: (jobId: string) => Promise<void>;
  onRetryOperationsJob?: (jobId: string) => Promise<void>;
  onUpdateOperationsSchedule?: (
    scheduleId: RecurringScheduleId,
    patch: { enabled?: boolean; paused?: boolean; intervalHours?: number }
  ) => Promise<void>;
  onRunOperationsScheduleNow?: (scheduleId: RecurringScheduleId) => Promise<void>;
  onUpsertOperationsCompetitor?: (input: {
    url: string;
    label?: string;
    focusServices?: string;
    notes?: string;
  }) => Promise<void>;
  onRemoveOperationsCompetitor?: (url: string) => Promise<void>;
  onQueueOperationsRecommendation?: (input: {
    sourceRef: string;
    title: string;
    summary: string;
    recommendedAction: string;
    priority: 'critical' | 'high' | 'medium';
    evidence: string[];
    category?: 'Technical SEO' | 'Content Strategy' | 'UX & Conversion';
  }) => Promise<void>;
}

export function AdminAdvisorPlatformTab({
  snapshot,
  loading,
  error,
  onRefreshContext,
  onGenerateStrategy,
  onUpdateStrategy,
  onConvertStrategyToPlan,
  onCreatePlan,
  onUpdatePlan,
  onCreateResearch,
  onSendChat,
  onCreateMemory,
  onUpdateMemory,
  onValidateQuality,
  onQueueRecommendation,
  onOpenQueueTab,
  onOpenUkResearchTab,
  onOpenClassicAskTab,
  onOpenTarget,
  onToggleFeature,
  onRunFeature,
  onExportReport,
  onRetryLoad,
  healthState,
  checkingHealth = false,
  retryingHealth = false,
  onRefreshHealth,
  onRetryConnection,
  onSignInAgain,
  platformSettings = null,
  loadingSettings = false,
  onRefreshSettings,
  onSaveCareBotConfig,
  requestedSection,
  onClearRequestedSection,
  operationsSnapshot = null,
  operationsLoading = false,
  operationsError = null,
  onRefreshOperations,
  onActivateAllReadyFeatures,
  onRunAllAvailableFeatures,
  onRunOperationsWorkflow,
  onCancelOperationsJob,
  onRetryOperationsJob,
  onUpdateOperationsSchedule,
  onRunOperationsScheduleNow,
  onUpsertOperationsCompetitor,
  onRemoveOperationsCompetitor,
  onQueueOperationsRecommendation,
}: AdminAdvisorPlatformTabProps) {
  const [section, setSection] = useState<PlatformSection>('control');
  const [selectedReportId, setSelectedReportId] = useState<string | null>(null);
  const [historyFeatureFilter, setHistoryFeatureFilter] = useState<string>('all');
  const [configFocusFeatureId, setConfigFocusFeatureId] = useState<string | null>(null);
  const [busyFeatureId, setBusyFeatureId] = useState<string | null>(null);
  const [specialist, setSpecialist] = useState<AdvisorSpecialistRole>('growth_strategist');
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [localMsg, setLocalMsg] = useState<string | null>(null);
  const [localErr, setLocalErr] = useState<string | null>(null);

  if (requestedSection && requestedSection !== section) {
    setSection(requestedSection);
    if (onClearRequestedSection) onClearRequestedSection();
  }

  // Strategy form & compare
  const [stratArea, setStratArea] = useState<StrategyArea>('Business operations');
  const [stratFocus, setStratFocus] = useState('');
  const [compareIds, setCompareIds] = useState<string[]>([]);

  // Action plan form & priority override modal inline
  const [planForm, setPlanForm] = useState({
    title: '',
    description: '',
    relatedModule: 'AI Advisor',
    priority: 'medium',
    targetDate: '',
  });
  const [overrideState, setOverrideState] = useState<{ id: string; priority: string; reason: string } | null>(null);

  // Research form
  const [resForm, setResForm] = useState({
    topic: '',
    category: 'SEO research' as ResearchCategory,
    businessObjective: '',
    targetMarket: 'UK / Surrey',
    relevantService: '',
    findings: '',
    recommendedActions: '',
  });

  // Chat state
  const [activeSessionId, setActiveSessionId] = useState<string | undefined>(undefined);
  const [chatPeriod, setChatPeriod] = useState('Last 30 days');
  const [chatAnalysisType, setChatAnalysisType] = useState<AdvisorAnalysisType>('general');
  const [chatInput, setChatInput] = useState('');
  const [chatError, setChatError] = useState<string | null>(null);

  // Memory form
  const [memForm, setMemForm] = useState({
    category: 'objective' as ProjectMemoryCategory,
    title: '',
    content: '',
    sourceRef: '',
    verifiedSource: false,
  });

  // Quality validator
  const [qcForm, setQcForm] = useState({ title: '', actionText: '', evidence: '' });
  const [qcResult, setQcResult] = useState<RecommendationQualityAssessment | null>(null);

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

  const activeChatSession = useMemo(() => {
    if (!snapshot) return null;
    if (activeSessionId) {
      return snapshot.chatSessions.find((s) => s.id === activeSessionId) ?? null;
    }
    return snapshot.chatSessions[0] ?? null;
  }, [snapshot, activeSessionId]);

  const activeSpecialistMeta = useMemo(
    () => snapshot?.specialists.find((s) => s.id === specialist) ?? null,
    [snapshot, specialist]
  );

  if (loading && !snapshot) {
    return (
      <div className="flex items-center justify-center rounded-xl border border-slate-200 bg-white p-12 text-sm text-[#57626c]">
        <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#00749c]" />
        Loading AI Intelligence Hub across all modules...
      </div>
    );
  }

  if (!snapshot) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-[#57626c] space-y-3">
        <p>{error || 'AI Intelligence Hub is unavailable. Ensure the Express backend is running.'}</p>
        {onRetryLoad && (
          <button
            type="button"
            onClick={onRetryLoad}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#003b4f] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#00749c] transition-colors cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Retry Loading</span>
          </button>
        )}
      </div>
    );
  }

  const comparedStrategies = snapshot.strategies.filter((s) => compareIds.includes(s.id)).slice(0, 2);

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="rounded-xl border border-[#003b4f]/15 bg-[#003b4f] p-5 text-white shadow-sm">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#00b2d4]">
              <Brain className="h-4 w-4" />
              Unified AI Intelligence Hub · 16 Connected Sources
            </div>
            <h3 className="mt-1 text-xl font-bold tracking-tight">
              Cross-Module Reasoning, Strategy &amp; Controlled Automation
            </h3>
            <p className="mt-1 max-w-3xl text-xs leading-relaxed text-slate-200">
              {snapshot.governanceNotice}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 text-[11px] text-slate-100">
              <Clock className="h-3.5 w-3.5 text-[#00b2d4]" />
              {snapshot.context.cacheHit ? `Cached ${snapshot.context.cacheAgeSeconds}s` : 'Live context'}
            </span>
            <button
              type="button"
              disabled={busyKey === 'refresh-ctx'}
              onClick={() =>
                void runAction('refresh-ctx', onRefreshContext, 'Refreshed unified intelligence context.')
              }
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#00749c] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#00b2d4] hover:text-[#003b4f] disabled:opacity-60 cursor-pointer"
            >
              {busyKey === 'refresh-ctx' ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5" />
              )}
              Refresh Context
            </button>
          </div>
        </div>

        {/* Unified Specialist Switcher */}
        <div className="mt-4 flex flex-wrap items-center gap-1.5 border-t border-white/10 pt-3">
          <span className="mr-1 text-[10px] font-semibold uppercase tracking-wider text-[#00b2d4]">
            Specialist Mode:
          </span>
          {snapshot.specialists.map((role) => (
            <button
              key={role.id}
              type="button"
              onClick={() => setSpecialist(role.id)}
              className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                specialist === role.id
                  ? 'bg-[#00b2d4] text-[#003b4f]'
                  : 'bg-white/10 text-slate-100 hover:bg-white/20'
              }`}
            >
              {role.shortLabel}
            </button>
          ))}
        </div>
      </div>

      {/* Feedback messages */}
      {(error || localErr) && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-800">
          {error || localErr}
        </div>
      )}
      {localMsg && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs text-emerald-800">
          {localMsg}
        </div>
      )}

      {/* Primary 7-Section Unified Navigation */}
      <div className="space-y-2 rounded-xl border border-slate-200 bg-[#f7f9fa] p-2.5">
        <div
          role="tablist"
          aria-label="AI Advisor primary sections"
          className="flex flex-wrap gap-1.5"
        >
          {PRIMARY_SECTIONS.map((s) => {
            const Icon = s.icon;
            const active = section === s.id;
            return (
              <button
                key={s.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setSection(s.id);
                  if (s.id === 'settings' && onRefreshSettings && !platformSettings) {
                    void onRefreshSettings();
                  }
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#003b4f] text-white shadow-sm'
                    : 'border border-slate-200 bg-white text-[#2e2e2e] hover:border-[#00749c] hover:text-[#00749c]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {s.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-200 pt-2">
          <span className="mr-1 text-[10px] font-semibold uppercase tracking-wide text-[#57626c]">
            Intelligence tools:
          </span>
          {HUB_TOOL_SECTIONS.map((s) => {
            const Icon = s.icon;
            const active = section === s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setSection(s.id)}
                className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#00749c] text-white'
                    : 'text-[#57626c] hover:bg-white hover:text-[#003b4f]'
                }`}
              >
                <Icon className="h-3 w-3" />
                {s.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 1. CONTROL CENTRE (Opening Dashboard) */}
      {section === 'control' && snapshot.controlCentre && (
        <div className="space-y-5">
          {operationsSnapshot && (
            <OperationsControlStrip
              operations={operationsSnapshot}
              busyKey={busyKey}
              onRefreshOperations={async () => {
                if (onRefreshOperations) {
                  await runAction('ops-refresh', onRefreshOperations, 'Operations status refreshed.');
                }
              }}
              onActivateAllReady={async () => {
                if (onActivateAllReadyFeatures) {
                  await runAction('ops-activate', onActivateAllReadyFeatures, 'Activated all ready features.');
                }
              }}
              onRunAllAvailable={async () => {
                if (onRunAllAvailableFeatures) {
                  await runAction('ops-run-all', onRunAllAvailableFeatures, 'Queued all available features sequentially.');
                }
              }}
              onOpenWorkspace={() => setSection('chat')}
              onOpenSchedules={() => {
                setSection('settings');
                if (onRefreshSettings && !platformSettings) void onRefreshSettings();
              }}
            />
          )}
          <AiControlCentreView
            controlCentre={snapshot.controlCentre}
            operations={operationsSnapshot}
            operationsLoading={operationsLoading}
            operationsError={operationsError}
            onRetryOperations={onRefreshOperations}
            healthState={healthState}
            refreshing={busyKey === 'refresh'}
            onRefresh={() =>
              runAction('refresh', async () => {
                await onRefreshContext();
                if (onRefreshOperations) await onRefreshOperations();
              }, 'AI feature statuses, operations telemetry, and 16-source context refreshed.')
            }
            onNavigateSection={(targetSec) => {
              setSection(targetSec);
              if (targetSec === 'settings' && onRefreshSettings) {
                void onRefreshSettings();
              }
            }}
            onOpenTarget={(target) => {
              if (target.kind === 'platformSection') {
                setSection(target.value as PlatformSection);
                return;
              }
              if (onOpenTarget) onOpenTarget(target);
            }}
            onViewReport={(reportId) => {
              setSelectedReportId(reportId);
              setSection('reports');
            }}
            onViewHistory={(featureId) => {
              setHistoryFeatureFilter(featureId);
              setSection('history');
            }}
            onConfigureFeature={(featureId) => {
              setConfigFocusFeatureId(featureId);
              setSection('settings');
              if (onRefreshSettings) void onRefreshSettings();
            }}
          />
        </div>
      )}

      {/* 2. ALL AI FEATURES DIRECTORY */}
      {section === 'features' && snapshot.controlCentre && (
        <div className="space-y-5">
          {operationsSnapshot ? (
            <OperationsAuthoritativeStatusBoard
              operations={operationsSnapshot}
              busyKey={busyKey}
              onActivateAllReady={async () => {
                if (onActivateAllReadyFeatures) {
                  await runAction('ops-activate', onActivateAllReadyFeatures, 'Activated all ready features.');
                }
              }}
              onRunAllAvailable={async () => {
                if (onRunAllAvailableFeatures) {
                  await runAction('ops-run-all', onRunAllAvailableFeatures, 'Queued all available features sequentially.');
                }
              }}
            />
          ) : operationsError ? (
            <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800 flex flex-wrap items-center justify-between gap-2">
              <span>Authoritative 8-state feature statuses unavailable (showing registry state): {operationsError}</span>
              {onRefreshOperations && (
                <button
                  type="button"
                  onClick={() => void runAction('ops-retry-feat', onRefreshOperations)}
                  className="rounded-lg border border-rose-300 bg-white px-2.5 py-1 font-semibold text-rose-800 cursor-pointer"
                >
                  Retry
                </button>
              )}
            </div>
          ) : operationsLoading ? (
            <div className="rounded-xl border border-[#dde6eb] bg-[#f7f9fa] px-4 py-3 text-xs text-[#57626c] flex items-center gap-2">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#00749c]" />
              Loading authoritative 8-state feature statuses…
            </div>
          ) : null}
          <AiFeaturesDirectoryView
            controlCentre={snapshot.controlCentre}
            authoritativeStatuses={operationsSnapshot?.featureStatuses}
            busyFeatureId={busyFeatureId}
            refreshing={busyKey === 'refresh'}
            onRefresh={() =>
              runAction('refresh', async () => {
                await onRefreshContext();
                if (onRefreshOperations) await onRefreshOperations();
              }, 'AI feature directory refreshed.')
            }
            onOpenTarget={(target) => {
              if (target.kind === 'platformSection') {
                setSection(target.value as PlatformSection);
                return;
              }
              if (onOpenTarget) onOpenTarget(target);
            }}
            onRunFeature={async (featureId, options) => {
              if (!onRunFeature) return;
              setBusyFeatureId(featureId);
              setLocalErr(null);
              setLocalMsg(null);
              try {
                await onRunFeature(featureId, options);
                setLocalMsg('Analysis executed and records refreshed.');
              } catch (err) {
                setLocalErr(err instanceof Error ? err.message : 'Unable to execute AI feature.');
              } finally {
                setBusyFeatureId(null);
              }
            }}
            onToggleFeature={async (featureId, enabled) => {
              if (!onToggleFeature) return;
              setBusyFeatureId(featureId);
              setLocalErr(null);
              setLocalMsg(null);
              try {
                await onToggleFeature(featureId, enabled);
                setLocalMsg(enabled ? 'Feature enabled on backend.' : 'Feature disabled on backend.');
              } catch (err) {
                setLocalErr(err instanceof Error ? err.message : 'Unable to update feature status.');
              } finally {
                setBusyFeatureId(null);
              }
            }}
            onViewReport={(reportId) => {
              setSelectedReportId(reportId);
              setSection('reports');
            }}
            onViewHistory={(featureId) => {
              setHistoryFeatureFilter(featureId);
              setSection('history');
            }}
            onConfigureFeature={(featureId) => {
              setConfigFocusFeatureId(featureId);
              setSection('settings');
              if (onRefreshSettings) void onRefreshSettings();
            }}
          />
        </div>
      )}

      {/* 4. AI REPORTS CENTRE */}
      {section === 'reports' && snapshot.controlCentre && (
        <AiReportsCentreView
          controlCentre={snapshot.controlCentre}
          selectedReportId={selectedReportId}
          onSelectReport={setSelectedReportId}
          onOpenTarget={(target) => {
            if (target.kind === 'platformSection') {
              setSection(target.value as PlatformSection);
              return;
            }
            if (onOpenTarget) onOpenTarget(target);
          }}
          onExportReport={async (reportId, format) => {
            if (!onExportReport) return;
            try {
              await onExportReport(reportId, format);
              setLocalMsg(`Exported report as ${format.toUpperCase()}.`);
            } catch (err) {
              setLocalErr(err instanceof Error ? err.message : 'Export failed.');
            }
          }}
        />
      )}

      {/* 5. EXECUTION HISTORY (with Detail View + Retry) */}
      {section === 'history' && snapshot.controlCentre && (
        <AiExecutionHistoryView
          controlCentre={snapshot.controlCentre}
          operationsJobs={operationsSnapshot?.jobs}
          featureFilter={historyFeatureFilter}
          retryingFeatureId={busyFeatureId}
          onChangeFeatureFilter={setHistoryFeatureFilter}
          onViewReport={(reportId) => {
            setSelectedReportId(reportId);
            setSection('reports');
          }}
          onRetryExecution={async (entry: UnifiedExecutionHistoryEntry) => {
            if (!onRunFeature) return;
            setBusyFeatureId(entry.featureId);
            setLocalErr(null);
            setLocalMsg(null);
            try {
              await onRunFeature(entry.featureId);
              setLocalMsg(`Retried ${entry.featureName} successfully.`);
            } catch (err) {
              setLocalErr(err instanceof Error ? err.message : `Retry failed for ${entry.featureName}.`);
            } finally {
              setBusyFeatureId(null);
            }
          }}
        />
      )}

      {/* 6. SETTINGS & CONFIGURATION */}
      {section === 'settings' && (
        <div className="space-y-5">
          {operationsSnapshot ? (
            <OperationsSchedulesPanel
              operations={operationsSnapshot}
              busyKey={busyKey}
              onUpdateSchedule={async (scheduleId, patch) => {
                if (onUpdateOperationsSchedule) {
                  await runAction(
                    `sch-${scheduleId}`,
                    () => onUpdateOperationsSchedule(scheduleId, patch),
                    'Updated recurring schedule.'
                  );
                }
              }}
              onRunScheduleNow={async (scheduleId) => {
                if (onRunOperationsScheduleNow) {
                  await runAction(
                    `sch-run-${scheduleId}`,
                    () => onRunOperationsScheduleNow(scheduleId),
                    'Queued scheduled workflow run.'
                  );
                }
              }}
            />
          ) : operationsError ? (
            <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800 flex flex-wrap items-center justify-between gap-2">
              <span>Recurring schedules unavailable: {operationsError}</span>
              {onRefreshOperations && (
                <button
                  type="button"
                  onClick={() => void runAction('ops-retry-sched', onRefreshOperations)}
                  className="rounded-lg border border-rose-300 bg-white px-2.5 py-1 font-semibold text-rose-800 cursor-pointer"
                >
                  Retry
                </button>
              )}
            </div>
          ) : operationsLoading ? (
            <div className="rounded-xl border border-[#dde6eb] bg-[#f7f9fa] px-4 py-3 text-xs text-[#57626c] flex items-center gap-2">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#00749c]" />
              Loading recurring schedules…
            </div>
          ) : null}
          <AiSettingsConfigView
            settings={platformSettings}
            loading={loadingSettings}
            focusFeatureId={configFocusFeatureId}
            onRefresh={async () => {
              if (onRefreshSettings) await onRefreshSettings();
              if (onRefreshOperations) await onRefreshOperations();
            }}
            onSaveCareBotConfig={onSaveCareBotConfig}
          />
        </div>
      )}

      {/* 7. HEALTH & DIAGNOSTICS */}
      {section === 'diagnostics' && healthState && (
        <div className="space-y-5">
          {operationsSnapshot ? (
            <OperationsRuntimeDiagnosticsCard operations={operationsSnapshot} />
          ) : operationsError ? (
            <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800 flex flex-wrap items-center justify-between gap-2">
              <span>Operations engine diagnostics unavailable: {operationsError}</span>
              {onRefreshOperations && (
                <button
                  type="button"
                  onClick={() => void runAction('ops-retry-diag', onRefreshOperations)}
                  className="rounded-lg border border-rose-300 bg-white px-2.5 py-1 font-semibold text-rose-800 cursor-pointer"
                >
                  Retry
                </button>
              )}
            </div>
          ) : null}
          <AiHealthDiagnosticsView
            healthState={healthState}
            settings={platformSettings}
            checking={checkingHealth}
            retrying={retryingHealth}
            onRefreshHealth={() => {
              if (onRefreshHealth) onRefreshHealth();
              if (onRefreshSettings) void onRefreshSettings();
              if (onRefreshOperations) void onRefreshOperations();
            }}
            onRetryConnection={() => {
              if (onRetryConnection) onRetryConnection();
            }}
            onSignInAgain={onSignInAgain}
          />
        </div>
      )}

      {/* 1. COMMAND CENTRE (16-Source Context) */}
      {section === 'command' && (
        <div className="space-y-5">
          {activeSpecialistMeta && (
            <div className="rounded-xl border border-[#00749c]/20 bg-[#f7f9fa] p-4 text-xs">
              <div className="font-bold text-[#003b4f]">{activeSpecialistMeta.label}</div>
              <p className="mt-0.5 text-[#57626c]">
                {activeSpecialistMeta.focusArea} — {activeSpecialistMeta.responsibility}
              </p>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {[
              { label: 'Fresh Sources', value: `${snapshot.context.freshSources}/${snapshot.context.totalSources}`, cls: 'text-emerald-700' },
              { label: 'Stale Sources', value: snapshot.context.staleSources, cls: 'text-amber-700' },
              { label: 'Cross-Module Signals', value: snapshot.crossModuleInsights.length, cls: 'text-[#003b4f]' },
              { label: 'Predictive Warnings', value: snapshot.predictiveWarnings.length, cls: 'text-rose-700' },
              { label: 'Action Plans', value: snapshot.actionPlans.length, cls: 'text-[#00749c]' },
              { label: 'Pending Approvals', value: snapshot.monitoring.proposalsPending, cls: 'text-[#003b4f]' },
            ].map((k) => (
              <div key={k.label} className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm">
                <div className="text-[10px] font-semibold uppercase tracking-wide text-[#57626c]">{k.label}</div>
                <div className={`mt-1 text-xl font-bold ${k.cls}`}>{k.value}</div>
              </div>
            ))}
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-sm font-bold text-[#003b4f]">
                Connected Intelligence Sources ({snapshot.context.totalSources})
              </h4>
              <span className="text-[11px] text-[#57626c]">
                Aggregated PII-free context · secrets automatically redacted
              </span>
            </div>
            <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2 xl:grid-cols-4">
              {snapshot.context.sources.map((src) => (
                <div key={src.id} className="rounded-lg border border-slate-200 bg-[#f7f9fa] p-3 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div className="font-semibold text-[#003b4f]">{src.label}</div>
                    <span className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold uppercase ${statusBadge(src.status)}`}>
                      {src.status}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-[#2e2e2e]">{src.summary}</p>
                  <p className="mt-1 text-[10px] text-[#57626c]">{src.privacyHandling}</p>
                  {src.issueNote && (
                    <p className="mt-1 text-[10px] font-medium text-amber-800">{src.issueNote}</p>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-5">
            {snapshot.context.epistemicLegend.map((item) => (
              <div key={item.label} className="rounded-lg border border-slate-200 bg-white p-3 text-[11px]">
                <div className="font-bold text-[#003b4f]">{item.title}</div>
                <p className="mt-0.5 text-[#57626c]">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 2. BUSINESS STRATEGIST */}
      {section === 'strategist' && (
        <div className="space-y-4">
          <form
            onSubmit={(e: FormEvent) => {
              e.preventDefault();
              void runAction(
                'gen-strat',
                async () => {
                  await onGenerateStrategy({ businessArea: stratArea, focusPrompt: stratFocus, useGemini: true });
                  setStratFocus('');
                },
                'Generated new business strategy.'
              );
            }}
            className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
          >
            <h4 className="text-sm font-bold text-[#003b4f]">Generate Evidence-Based Business Strategy</h4>
            <p className="mt-0.5 text-xs text-[#57626c]">
              Uses live cross-module context. No financial projections, revenue growth, or ranking guarantees are invented.
            </p>
            <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-3">
              <select
                value={stratArea}
                onChange={(e) => setStratArea(e.target.value as StrategyArea)}
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs text-[#2e2e2e]"
              >
                {STRATEGY_AREAS.map((a) => (
                  <option key={a} value={a}>{a}</option>
                ))}
              </select>
              <input
                type="text"
                value={stratFocus}
                onChange={(e) => setStratFocus(e.target.value)}
                placeholder="Optional focus (e.g. reduce overdue care tasks)"
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs text-[#2e2e2e] md:col-span-2"
              />
            </div>
            <button
              type="submit"
              disabled={busyKey === 'gen-strat'}
              className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-[#00749c] px-4 py-2 text-xs font-semibold text-white hover:bg-[#00b2d4] hover:text-[#003b4f] disabled:opacity-60 cursor-pointer"
            >
              {busyKey === 'gen-strat' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
              Generate Strategy
            </button>
          </form>

          {comparedStrategies.length === 2 && (
            <div className="rounded-xl border border-[#00749c]/30 bg-[#f7f9fa] p-4">
              <div className="mb-2 flex items-center justify-between">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#003b4f]">Side-by-Side Strategy Comparison</h4>
                <button
                  type="button"
                  onClick={() => setCompareIds([])}
                  className="text-xs font-semibold text-[#00749c] hover:underline cursor-pointer"
                >
                  Clear comparison
                </button>
              </div>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2 text-xs">
                {comparedStrategies.map((st) => (
                  <div key={st.id} className="rounded-lg border border-slate-200 bg-white p-3 space-y-1.5">
                    <div className="font-bold text-[#003b4f]">{st.title}</div>
                    <div><span className="font-semibold">Area:</span> {st.businessArea}</div>
                    <div><span className="font-semibold">Priority:</span> {st.priority}</div>
                    <div><span className="font-semibold">Benefit:</span> {st.expectedQualitativeBenefit}</div>
                    <div><span className="font-semibold">Risks:</span> {st.risksAndLimitations}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-3">
            {snapshot.strategies.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center text-xs text-[#57626c]">
                No saved strategies yet. Generate your first evidence-based strategy above.
              </div>
            ) : (
              snapshot.strategies.map((st) => (
                <div key={st.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm text-xs space-y-2">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-sm text-[#003b4f]">{st.title}</span>
                        <span className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold uppercase ${severityBadge(st.priority)}`}>
                          {st.priority}
                        </span>
                        <span className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-medium text-[#57626c]">
                          {st.status} · {st.generationMode === 'gemini' ? `Gemini (${st.modelUsed})` : 'Local evidence engine'}
                        </span>
                      </div>
                      <div className="mt-0.5 text-[11px] text-[#57626c]">
                        {st.businessArea} · Created {formatIso(st.createdAtIso)}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setCompareIds((prev) =>
                            prev.includes(st.id) ? prev.filter((x) => x !== st.id) : [...prev.slice(-1), st.id]
                          )
                        }
                        className="rounded border border-slate-300 px-2.5 py-1 text-[11px] font-semibold text-[#2e2e2e] hover:border-[#00749c] cursor-pointer"
                      >
                        {compareIds.includes(st.id) ? 'Comparing' : 'Compare'}
                      </button>
                      <button
                        type="button"
                        disabled={busyKey === `toplan-${st.id}`}
                        onClick={() =>
                          void runAction(
                            `toplan-${st.id}`,
                            () => onConvertStrategyToPlan(st.id),
                            'Converted strategy to an approval-gated Action Plan.'
                          )
                        }
                        className="rounded bg-[#00749c] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#00b2d4] hover:text-[#003b4f] cursor-pointer"
                      >
                        Convert to Action Plan
                      </button>
                      {st.status !== 'archived' && (
                        <button
                          type="button"
                          onClick={() =>
                            void runAction(`arch-${st.id}`, () => onUpdateStrategy(st.id, { status: 'archived' }), 'Strategy archived.')
                          }
                          className="inline-flex items-center gap-1 rounded border border-slate-300 px-2.5 py-1 text-[11px] font-semibold text-[#57626c] hover:bg-slate-50 cursor-pointer"
                        >
                          <Archive className="h-3 w-3" /> Archive
                        </button>
                      )}
                    </div>
                  </div>
                  <p className="text-[#2e2e2e]"><strong>Situation:</strong> {st.currentSituation}</p>
                  <p className="text-[#2e2e2e]"><strong>Proposed Strategy:</strong> {st.proposedStrategy}</p>
                  <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                    <div className="rounded-lg bg-[#f7f9fa] p-2.5">
                      <div className="font-semibold text-[#003b4f]">Implementation Phases</div>
                      <ul className="mt-1 list-disc pl-4 space-y-0.5 text-[#57626c]">
                        {st.implementationPhases.map((p) => <li key={p}>{p}</li>)}
                      </ul>
                    </div>
                    <div className="rounded-lg bg-[#f7f9fa] p-2.5">
                      <div className="font-semibold text-[#003b4f]">Evidence &amp; Limitations</div>
                      <ul className="mt-1 list-disc pl-4 space-y-0.5 text-[#57626c]">
                        {st.evidence.map((ev) => <li key={ev}>{ev}</li>)}
                      </ul>
                      <p className="mt-1 text-[11px] text-[#57626c]"><strong>Risks:</strong> {st.risksAndLimitations}</p>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* 3. CROSS-MODULE INTELLIGENCE */}
      {section === 'cross' && (
        <div className="space-y-3">
          {snapshot.crossModuleInsights.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center text-xs text-[#57626c]">
              No evidence-backed cross-module conflicts detected right now.
            </div>
          ) : (
            snapshot.crossModuleInsights.map((ins) => (
              <div key={ins.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm text-xs space-y-2">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded bg-[#003b4f] px-2 py-0.5 text-[10px] font-semibold text-white">{ins.pair}</span>
                      <span className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold uppercase ${severityBadge(ins.severity)}`}>{ins.severity}</span>
                      <span className="font-bold text-sm text-[#003b4f]">{ins.title}</span>
                    </div>
                    <p className="mt-1 text-[#2e2e2e]">{ins.summary}</p>
                  </div>
                  <button
                    type="button"
                    disabled={busyKey === `q-${ins.id}`}
                    onClick={() =>
                      void runAction(
                        `q-${ins.id}`,
                        () =>
                          onQueueRecommendation({
                            sourceRef: ins.id,
                            title: ins.title,
                            summary: ins.aiInterpretation,
                            recommendedAction: ins.recommendedAction,
                            priority: ins.severity,
                            evidence: ins.evidence,
                            specialistRole: ins.suggestedSpecialist,
                            category: ins.pair === 'SEO & Conversion' ? 'UX & Conversion' : 'Technical SEO',
                          }),
                        'Queued cross-module recommendation as Pending in Approval Queue.'
                      )
                    }
                    className="rounded-lg bg-[#00749c] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#00b2d4] hover:text-[#003b4f] cursor-pointer"
                  >
                    Queue for Approval
                  </button>
                </div>
                <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                  <div className="rounded-lg bg-[#f7f9fa] p-2.5">
                    <div className="font-semibold text-[#003b4f]">Verified Source Evidence</div>
                    <ul className="mt-1 list-disc pl-4 space-y-0.5 text-[#57626c]">
                      {ins.evidence.map((e) => <li key={e}>{e}</li>)}
                    </ul>
                  </div>
                  <div className="rounded-lg bg-[#f7f9fa] p-2.5">
                    <div className="font-semibold text-[#003b4f]">AI Interpretation &amp; Next Step</div>
                    <p className="mt-1 text-[#57626c]">{ins.aiInterpretation}</p>
                    <p className="mt-1 font-medium text-[#003b4f]">{ins.recommendedAction}</p>
                  </div>
                </div>
                <div className="text-[10px] text-[#57626c]">Sources: {ins.sourceRefs.join(', ')}</div>
              </div>
            ))
          )}
        </div>
      )}

      {/* 4. SMART ACTION PLANNER */}
      {section === 'planner' && (
        <div className="space-y-4">
          <form
            onSubmit={(e: FormEvent) => {
              e.preventDefault();
              void runAction(
                'create-plan',
                async () => {
                  await onCreatePlan({ ...planForm, requiresApproval: true });
                  setPlanForm({ title: '', description: '', relatedModule: 'AI Advisor', priority: 'medium', targetDate: '' });
                },
                'Action plan created (Awaiting Approval).'
              );
            }}
            className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
          >
            <h4 className="text-sm font-bold text-[#003b4f]">Create Action Plan</h4>
            <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-4 text-xs">
              <input
                required
                value={planForm.title}
                onChange={(e) => setPlanForm((f) => ({ ...f, title: e.target.value }))}
                placeholder="Action title"
                className="rounded-lg border border-slate-300 px-3 py-2 md:col-span-2"
              />
              <input
                value={planForm.relatedModule}
                onChange={(e) => setPlanForm((f) => ({ ...f, relatedModule: e.target.value }))}
                placeholder="Module"
                className="rounded-lg border border-slate-300 px-3 py-2"
              />
              <select
                value={planForm.priority}
                onChange={(e) => setPlanForm((f) => ({ ...f, priority: e.target.value }))}
                className="rounded-lg border border-slate-300 px-3 py-2"
              >
                <option value="critical">Critical</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
              <textarea
                value={planForm.description}
                onChange={(e) => setPlanForm((f) => ({ ...f, description: e.target.value }))}
                placeholder="Description & expected verification steps"
                rows={2}
                className="rounded-lg border border-slate-300 px-3 py-2 md:col-span-3"
              />
              <input
                type="date"
                value={planForm.targetDate}
                onChange={(e) => setPlanForm((f) => ({ ...f, targetDate: e.target.value }))}
                className="rounded-lg border border-slate-300 px-3 py-2"
              />
            </div>
            <button
              type="submit"
              disabled={busyKey === 'create-plan'}
              className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-[#00749c] px-4 py-2 text-xs font-semibold text-white hover:bg-[#00b2d4] hover:text-[#003b4f] cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" /> Add Action Plan
            </button>
          </form>

          <div className="space-y-3">
            {snapshot.actionPlans.map((pl) => (
              <div key={pl.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm text-xs space-y-2">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-sm text-[#003b4f]">{pl.title}</span>
                      <span className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold uppercase ${severityBadge(pl.priority)}`}>
                        {pl.priority}{pl.priorityOverridden ? ' (override)' : ''}
                      </span>
                      <span className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-semibold text-[#57626c]">
                        {pl.status}
                      </span>
                    </div>
                    <div className="mt-0.5 text-[11px] text-[#57626c]">
                      {pl.relatedModule} · Owner: {pl.responsibleAdmin} · Target: {pl.targetDate || 'Unscheduled'}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <select
                      aria-label={`Status for ${pl.title}`}
                      value={pl.status}
                      onChange={(e) =>
                        void runAction(`ps-${pl.id}`, () => onUpdatePlan(pl.id, { status: e.target.value }), 'Updated action plan status.')
                      }
                      className="rounded border border-slate-300 px-2 py-1 text-[11px]"
                    >
                      {ACTION_STATUSES.map((st) => <option key={st} value={st}>{st}</option>)}
                    </select>
                    <button
                      type="button"
                      onClick={() => setOverrideState({ id: pl.id, priority: pl.priority, reason: '' })}
                      className="rounded border border-slate-300 px-2 py-1 text-[11px] font-semibold text-[#003b4f] cursor-pointer"
                    >
                      Override Priority
                    </button>
                  </div>
                </div>
                <p className="text-[#2e2e2e]">{pl.description}</p>
                <p className="text-[11px] text-[#57626c]">
                  <strong>Priority Rationale:</strong> {pl.priorityRationale}
                  {pl.priorityOverrideReason ? ` · Override reason: ${pl.priorityOverrideReason}` : ''}
                </p>
                {overrideState?.id === pl.id && (
                  <div className="flex flex-wrap items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 p-2.5">
                    <select
                      value={overrideState.priority}
                      onChange={(e) => setOverrideState((o) => o && { ...o, priority: e.target.value })}
                      className="rounded border border-slate-300 bg-white px-2 py-1 text-[11px]"
                    >
                      <option value="critical">Critical</option>
                      <option value="high">High</option>
                      <option value="medium">Medium</option>
                      <option value="low">Low</option>
                    </select>
                    <input
                      value={overrideState.reason}
                      onChange={(e) => setOverrideState((o) => o && { ...o, reason: e.target.value })}
                      placeholder="Mandatory reason for priority override"
                      className="flex-1 rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px]"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        void runAction(
                          `ov-${pl.id}`,
                          async () => {
                            await onUpdatePlan(pl.id, {
                              priority: overrideState.priority,
                              priorityOverrideReason: overrideState.reason,
                            });
                            setOverrideState(null);
                          },
                          'Priority override recorded with rationale.'
                        )
                      }
                      className="rounded bg-[#003b4f] px-3 py-1 text-[11px] font-semibold text-white cursor-pointer"
                    >
                      Save Override
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 5. PREDICTIVE INSIGHTS */}
      {section === 'predictive' && (
        <div className="space-y-3">
          {snapshot.predictiveWarnings.map((w) => (
            <div key={w.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm text-xs space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`rounded border px-2 py-0.5 text-[10px] font-bold uppercase ${
                    w.classification === 'Observed Issue'
                      ? 'bg-rose-50 text-rose-800 border-rose-200'
                      : w.classification === 'Potential Risk'
                        ? 'bg-amber-50 text-amber-800 border-amber-200'
                        : 'bg-indigo-50 text-indigo-800 border-indigo-200'
                  }`}>
                    {w.classification}
                  </span>
                  <span className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold uppercase ${severityBadge(w.severity)}`}>
                    {w.severity}
                  </span>
                  <span className="text-[10px] text-[#57626c]">Confidence: {w.confidence}</span>
                </div>
                <span className="text-[10px] text-[#57626c]">{formatIso(w.detectedAtIso)}</span>
              </div>
              <div className="font-bold text-sm text-[#003b4f]">{w.detectedPattern}</div>
              <p className="text-[#2e2e2e]">{w.explanation}</p>
              <p className="text-[#003b4f]"><strong>Recommended next action:</strong> {w.recommendedNextAction}</p>
              <p className="text-[10px] text-[#57626c]">{w.historicalDataNote} · Refs: {w.sourceRefs.join(', ')}</p>
            </div>
          ))}
        </div>
      )}

      {/* 6. RESEARCH CENTRE */}
      {section === 'research' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#00749c]/25 bg-[#f7f9fa] p-4 text-xs">
            <div>
              <div className="font-bold text-[#003b4f]">Existing UK &amp; Surrey Keyword Research Preserved</div>
              <p className="text-[#57626c]">
                {snapshot.linkedKeywordResearchCount} historical research report(s) available (latest: {formatIso(snapshot.latestKeywordResearchDateIso)}).
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenUkResearchTab}
              className="rounded-lg bg-[#00749c] px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
            >
              Open UK &amp; Surrey Research
            </button>
          </div>

          <form
            onSubmit={(e: FormEvent) => {
              e.preventDefault();
              void runAction(
                'create-res',
                async () => {
                  await onCreateResearch({
                    topic: resForm.topic,
                    category: resForm.category,
                    businessObjective: resForm.businessObjective,
                    targetMarket: resForm.targetMarket,
                    relevantService: resForm.relevantService,
                    findings: resForm.findings.split('\n').filter(Boolean),
                    recommendedActions: resForm.recommendedActions.split('\n').filter(Boolean),
                    mode: 'local_only',
                  });
                  setResForm({ topic: '', category: 'SEO research', businessObjective: '', targetMarket: 'UK / Surrey', relevantService: '', findings: '', recommendedActions: '' });
                },
                'Research record saved (local project data only).'
              );
            }}
            className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm text-xs space-y-3"
          >
            <h4 className="text-sm font-bold text-[#003b4f]">Record Central Research Entry</h4>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              <input
                required
                value={resForm.topic}
                onChange={(e) => setResForm((f) => ({ ...f, topic: e.target.value }))}
                placeholder="Research topic"
                className="rounded-lg border border-slate-300 px-3 py-2 md:col-span-2"
              />
              <select
                value={resForm.category}
                onChange={(e) => setResForm((f) => ({ ...f, category: e.target.value as ResearchCategory }))}
                className="rounded-lg border border-slate-300 px-3 py-2"
              >
                {RESEARCH_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              <input
                value={resForm.businessObjective}
                onChange={(e) => setResForm((f) => ({ ...f, businessObjective: e.target.value }))}
                placeholder="Business objective"
                className="rounded-lg border border-slate-300 px-3 py-2"
              />
              <input
                value={resForm.targetMarket}
                onChange={(e) => setResForm((f) => ({ ...f, targetMarket: e.target.value }))}
                placeholder="Target market"
                className="rounded-lg border border-slate-300 px-3 py-2"
              />
              <input
                value={resForm.relevantService}
                onChange={(e) => setResForm((f) => ({ ...f, relevantService: e.target.value }))}
                placeholder="Relevant service"
                className="rounded-lg border border-slate-300 px-3 py-2"
              />
              <textarea
                value={resForm.findings}
                onChange={(e) => setResForm((f) => ({ ...f, findings: e.target.value }))}
                placeholder="Findings (one per line)"
                rows={2}
                className="rounded-lg border border-slate-300 px-3 py-2 md:col-span-2"
              />
              <textarea
                value={resForm.recommendedActions}
                onChange={(e) => setResForm((f) => ({ ...f, recommendedActions: e.target.value }))}
                placeholder="Recommended actions (one per line)"
                rows={2}
                className="rounded-lg border border-slate-300 px-3 py-2"
              />
            </div>
            <button type="submit" className="rounded-lg bg-[#00749c] px-4 py-2 font-semibold text-white cursor-pointer">
              Save Research Entry
            </button>
          </form>

          <div className="space-y-2.5">
            {snapshot.researchEntries.map((r) => (
              <div key={r.id} className="rounded-xl border border-slate-200 bg-white p-4 text-xs space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-[#003b4f]">{r.topic}</span>
                  <span className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-medium text-[#57626c]">
                    {r.category} · {r.mode === 'local_only' ? 'Local project data' : 'External grounded'} · {r.freshnessStatus}
                  </span>
                </div>
                <p className="text-[#57626c]">{r.businessObjective} · {r.targetMarket} · {r.relevantService}</p>
                {r.findings.length > 0 && (
                  <ul className="list-disc pl-4 text-[#2e2e2e]">{r.findings.map((f) => <li key={f}>{f}</li>)}</ul>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. AI WORKSPACE (Contextual Multi-Turn Advisor Chat + Full-Width Operations & SEO/GEO/AEO/LLM Workspace) */}
      {section === 'chat' && (
        <div className="space-y-5">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white p-3 text-xs space-y-2">
            <button
              type="button"
              onClick={() => {
                setActiveSessionId(undefined);
                setChatError(null);
              }}
              className="w-full rounded-lg bg-[#00749c] px-3 py-2 font-semibold text-white hover:bg-[#003b4f] cursor-pointer"
            >
              + New Conversation
            </button>
            {onOpenClassicAskTab && (
              <button
                type="button"
                onClick={onOpenClassicAskTab}
                className="w-full rounded-lg border border-slate-200 bg-[#f7f9fa] px-3 py-1.5 text-[11px] font-semibold text-[#003b4f] hover:border-[#00749c] cursor-pointer"
              >
                Open Classic SEO Q&amp;A →
              </button>
            )}
            <div className="space-y-1 max-h-96 overflow-y-auto">
              {snapshot.chatSessions.map((cs) => (
                <button
                  key={cs.id}
                  type="button"
                  onClick={() => setActiveSessionId(cs.id)}
                  className={`w-full rounded-lg border px-2.5 py-2 text-left cursor-pointer ${
                    activeChatSession?.id === cs.id
                      ? 'border-[#00749c] bg-[#f7f9fa] font-semibold text-[#003b4f]'
                      : 'border-slate-200 bg-white text-[#57626c]'
                  }`}
                >
                  <div className="truncate">{cs.title}</div>
                  <div className="text-[10px]">{cs.messages.length} msgs · {cs.reportingPeriod}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 lg:col-span-3 flex flex-col justify-between gap-3">
            <div className="space-y-2 border-b border-slate-200 pb-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-bold text-[#003b4f]">
                    {activeSpecialistMeta?.label || 'AI Advisor'} — AI Workspace
                  </span>
                  {activeSpecialistMeta && (
                    <p className="text-[11px] text-[#57626c]">{activeSpecialistMeta.responsibility}</p>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={chatAnalysisType}
                    onChange={(e) => setChatAnalysisType(e.target.value as AdvisorAnalysisType)}
                    aria-label="Analysis type"
                    className="rounded border border-slate-300 bg-[#f7f9fa] px-2 py-1 text-[11px]"
                  >
                    {ANALYSIS_TYPES.map((t) => (
                      <option key={t.id} value={t.id}>{t.label}</option>
                    ))}
                  </select>
                  <select
                    value={chatPeriod}
                    onChange={(e) => setChatPeriod(e.target.value)}
                    aria-label="Reporting period"
                    className="rounded border border-slate-300 bg-[#f7f9fa] px-2 py-1 text-[11px]"
                  >
                    <option>Last 7 days</option>
                    <option>Last 30 days</option>
                    <option>Last 90 days</option>
                    <option>All records</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="max-h-96 space-y-2.5 overflow-y-auto pr-1 text-xs">
              {!activeChatSession || activeChatSession.messages.length === 0 ? (
                <div className="rounded-lg bg-[#f7f9fa] p-4 text-[#57626c] space-y-1.5">
                  <p className="font-semibold text-[#003b4f]">Start a grounded, multi-turn analysis</p>
                  <p>
                    Ask about overdue maintenance tasks, unresolved support escalations, pending approvals, or a practical monthly improvement plan. Client emails, passwords, and raw internal notes are never sent to AI prompts.
                  </p>
                </div>
              ) : (
                activeChatSession.messages.map((m) => (
                  <div
                    key={m.id}
                    className={`rounded-lg p-3 ${
                      m.role === 'user'
                        ? 'ml-8 bg-[#003b4f] text-white'
                        : 'mr-8 border border-slate-200 bg-[#f7f9fa] text-[#2e2e2e]'
                    }`}
                  >
                    <div className="whitespace-pre-line">{m.content}</div>
                    <div className={`mt-2 flex flex-wrap gap-2 text-[10px] ${m.role === 'user' ? 'text-slate-200' : 'text-[#57626c]'}`}>
                      {m.analysisType && <span>Focus: {m.analysisType.replace(/_/g, ' ')}</span>}
                      {m.role === 'assistant' && (
                        <span>· {m.mode === 'gemini' ? `Gemini (${m.modelUsed})` : 'Local verified records'}</span>
                      )}
                      {m.role === 'assistant' && m.citations.length > 0 && (
                        <span>· Refs: {m.citations.join(', ')}</span>
                      )}
                    </div>
                    {m.dataAvailabilityNote && (
                      <div className="mt-1 text-[10px] text-amber-800">{m.dataAvailabilityNote}</div>
                    )}
                  </div>
                ))
              )}
            </div>

            {chatError && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                {chatError} (Your prompt was preserved below so you can retry.)
              </div>
            )}

            <form
              onSubmit={(e: FormEvent) => {
                e.preventDefault();
                if (!chatInput.trim()) return;
                setBusyKey('chat');
                setChatError(null);
                void onSendChat({
                  question: chatInput,
                  sessionId: activeChatSession?.id,
                  specialistRole: specialist,
                  reportingPeriod: chatPeriod,
                  analysisType: chatAnalysisType,
                  useGemini: true,
                })
                  .then((sid) => {
                    setActiveSessionId(sid);
                    setChatInput('');
                  })
                  .catch((err) => {
                    setChatError(err instanceof Error ? err.message : 'Unable to send prompt.');
                  })
                  .finally(() => {
                    setBusyKey(null);
                  });
              }}
              className="flex gap-2"
            >
              <input
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Ask a follow-up question across Care, Support, SEO, BI..."
                className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
              <button
                type="submit"
                disabled={busyKey === 'chat'}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#00749c] px-4 py-2 text-xs font-semibold text-white hover:bg-[#00b2d4] hover:text-[#003b4f] disabled:opacity-60 cursor-pointer"
              >
                {busyKey === 'chat' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                Send
              </button>
            </form>
          </div>
        </div>

        {/* Full-Width Operations Control Centre & Deep SEO/GEO/AEO/LLM Intelligence Workspace */}
        {operationsSnapshot ? (
          <OperationsWorkflowsAndQueuePanel
            operations={operationsSnapshot}
            busyKey={busyKey}
            onRunWorkflow={async (workflowType) => {
              if (onRunOperationsWorkflow) {
                await runAction(
                  `wf-${workflowType}`,
                  () => onRunOperationsWorkflow(workflowType),
                  `Queued ${workflowType.replace(/_/g, ' ')} workflow.`
                );
              }
            }}
            onCancelJob={async (jobId) => {
              if (onCancelOperationsJob) {
                await runAction(`cancel-${jobId}`, () => onCancelOperationsJob(jobId), 'Cancelled queued job.');
              }
            }}
            onRetryJob={async (jobId) => {
              if (onRetryOperationsJob) {
                await runAction(`retry-${jobId}`, () => onRetryOperationsJob(jobId), 'Re-queued job.');
              }
            }}
            onUpsertCompetitor={async (input) => {
              if (onUpsertOperationsCompetitor) {
                await runAction('comp-save', () => onUpsertOperationsCompetitor(input), 'Saved competitor watchlist entry.');
              }
            }}
            onRemoveCompetitor={async (url) => {
              if (onRemoveOperationsCompetitor) {
                await runAction(`comp-del-${url}`, () => onRemoveOperationsCompetitor(url), 'Removed competitor.');
              }
            }}
            onQueueRecommendation={async (input) => {
              if (onQueueOperationsRecommendation) {
                await runAction(
                  `qrec-${input.sourceRef}`,
                  () => onQueueOperationsRecommendation(input),
                  'Sent recommendation to Approval Queue (Pending).'
                );
              }
            }}
            onOpenQueueTab={onOpenQueueTab}
          />
        ) : operationsError ? (
          <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800 flex flex-wrap items-center justify-between gap-2">
            <span>AI Operations &amp; SEO/GEO/AEO/LLM Workspace unavailable: {operationsError}</span>
            {onRefreshOperations && (
              <button
                type="button"
                onClick={() => void runAction('ops-retry-ws', onRefreshOperations)}
                className="rounded-lg border border-rose-300 bg-white px-2.5 py-1 font-semibold text-rose-800 cursor-pointer"
              >
                Retry Loading Operations
              </button>
            )}
          </div>
        ) : operationsLoading ? (
          <div className="rounded-xl border border-[#dde6eb] bg-[#f7f9fa] px-4 py-4 text-xs text-[#57626c] flex items-center gap-2">
            <Loader2 className="h-4 w-4 animate-spin text-[#00749c]" />
            Loading Operations queue, SEO/GEO/AEO/LLM Intelligence Workspace, and Competitor Watchlist…
          </div>
        ) : null}
        </div>
      )}

      {/* 8. PROJECT MEMORY */}
      {section === 'memory' && (
        <div className="space-y-4">
          <form
            onSubmit={(e: FormEvent) => {
              e.preventDefault();
              void runAction(
                'create-mem',
                async () => {
                  await onCreateMemory(memForm);
                  setMemForm({ category: 'objective', title: '', content: '', sourceRef: '', verifiedSource: false });
                },
                'Saved project memory item.'
              );
            }}
            className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm text-xs space-y-3"
          >
            <h4 className="text-sm font-bold text-[#003b4f]">Save Authorised Project Context</h4>
            <p className="text-[#57626c]">
              Separate from personal memory. Credentials, API keys, and passwords are blocked automatically.
            </p>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              <select
                value={memForm.category}
                onChange={(e) => setMemForm((f) => ({ ...f, category: e.target.value as ProjectMemoryCategory }))}
                className="rounded-lg border border-slate-300 px-3 py-2"
              >
                {MEMORY_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              <input
                required
                value={memForm.title}
                onChange={(e) => setMemForm((f) => ({ ...f, title: e.target.value }))}
                placeholder="Context title"
                className="rounded-lg border border-slate-300 px-3 py-2"
              />
              <input
                value={memForm.sourceRef}
                onChange={(e) => setMemForm((f) => ({ ...f, sourceRef: e.target.value }))}
                placeholder="Source reference (e.g. Decision #54)"
                className="rounded-lg border border-slate-300 px-3 py-2"
              />
              <textarea
                required
                value={memForm.content}
                onChange={(e) => setMemForm((f) => ({ ...f, content: e.target.value }))}
                placeholder="Project objective, preference, or verified outcome"
                rows={2}
                className="rounded-lg border border-slate-300 px-3 py-2 md:col-span-3"
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="inline-flex items-center gap-2 text-[#2e2e2e]">
                <input
                  type="checkbox"
                  checked={memForm.verifiedSource}
                  onChange={(e) => setMemForm((f) => ({ ...f, verifiedSource: e.target.checked }))}
                />
                Confirmed against an existing verified record
              </label>
              <button type="submit" className="rounded-lg bg-[#00749c] px-4 py-2 font-semibold text-white cursor-pointer">
                Save Memory
              </button>
            </div>
          </form>

          <div className="space-y-2">
            {snapshot.memoryItems.map((m) => (
              <div key={m.id} className="rounded-xl border border-slate-200 bg-white p-3.5 text-xs flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-[#003b4f]">{m.title}</span>
                    <span className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-semibold uppercase">{m.category}</span>
                    {m.verifiedSource && (
                      <span className="rounded border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-800">Verified Source</span>
                    )}
                    {m.archived && (
                      <span className="rounded border border-slate-200 bg-slate-100 px-1.5 py-0.5 text-[10px] text-[#57626c]">Archived</span>
                    )}
                  </div>
                  <p className="mt-1 text-[#2e2e2e]">{m.content}</p>
                  <p className="mt-0.5 text-[10px] text-[#57626c]">Ref: {m.sourceRef} · Updated {formatIso(m.updatedAtIso)}</p>
                </div>
                {!m.archived && (
                  <button
                    type="button"
                    onClick={() => void runAction(`ma-${m.id}`, () => onUpdateMemory(m.id, { archived: true }), 'Memory archived.')}
                    className="rounded border border-slate-300 px-2.5 py-1 text-[11px] font-semibold text-[#57626c] cursor-pointer"
                  >
                    Archive
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 9. QUALITY CONTROL */}
      {section === 'quality' && (
        <div className="space-y-4">
          <form
            onSubmit={(e: FormEvent) => {
              e.preventDefault();
              void runAction('qc-val', async () => {
                const res = await onValidateQuality({
                  title: qcForm.title,
                  actionText: qcForm.actionText,
                  supportingEvidence: qcForm.evidence.split('\n').filter(Boolean),
                });
                setQcResult(res);
              });
            }}
            className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm text-xs space-y-3"
          >
            <h4 className="text-sm font-bold text-[#003b4f]">Pre-Approval Recommendation Quality Checker</h4>
            <p className="text-[#57626c]">
              Internal heuristic checks only — not official Google ranking factors or objective AI accuracy scores.
            </p>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <input
                required
                value={qcForm.title}
                onChange={(e) => setQcForm((f) => ({ ...f, title: e.target.value }))}
                placeholder="Recommendation title"
                className="rounded-lg border border-slate-300 px-3 py-2"
              />
              <input
                value={qcForm.actionText}
                onChange={(e) => setQcForm((f) => ({ ...f, actionText: e.target.value }))}
                placeholder="Proposed action"
                className="rounded-lg border border-slate-300 px-3 py-2"
              />
              <textarea
                value={qcForm.evidence}
                onChange={(e) => setQcForm((f) => ({ ...f, evidence: e.target.value }))}
                placeholder="Supporting evidence lines"
                rows={2}
                className="rounded-lg border border-slate-300 px-3 py-2 md:col-span-2"
              />
            </div>
            <button type="submit" className="rounded-lg bg-[#00749c] px-4 py-2 font-semibold text-white cursor-pointer">
              Validate Draft
            </button>
            {qcResult && (
              <div className="mt-2 rounded-lg border border-slate-200 bg-[#f7f9fa] p-3 space-y-1.5">
                <div className="font-bold text-[#003b4f]">
                  Verdict: {qcResult.overallVerdict.toUpperCase()} ({qcResult.scoreLabel})
                </div>
                {qcResult.flags.map((fl) => (
                  <div key={fl.check} className="flex items-center gap-2">
                    <CheckCircle2 className={`h-3.5 w-3.5 ${fl.passed ? 'text-emerald-600' : 'text-rose-600'}`} />
                    <span><strong>{fl.check}:</strong> {fl.detail}</span>
                  </div>
                ))}
              </div>
            )}
          </form>

          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm text-xs">
            <div className="mb-3 flex items-center justify-between">
              <h4 className="font-bold text-[#003b4f]">Approval Queue Quality Audit</h4>
              <button type="button" onClick={onOpenQueueTab} className="font-semibold text-[#00749c] hover:underline cursor-pointer">
                Open Approval Queue
              </button>
            </div>
            <div className="space-y-2">
              {snapshot.qualityAssessments.map((qa) => (
                <div key={qa.proposalId || qa.title} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-[#f7f9fa] p-2.5">
                  <div>
                    <div className="font-semibold text-[#003b4f]">{qa.title}</div>
                    <div className="text-[10px] text-[#57626c]">{qa.status} · {qa.scoreLabel}</div>
                  </div>
                  <span className={`rounded border px-2 py-0.5 text-[10px] font-bold uppercase ${
                    qa.overallVerdict === 'pass'
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                      : qa.overallVerdict === 'block'
                        ? 'bg-rose-50 text-rose-800 border-rose-200'
                        : 'bg-amber-50 text-amber-800 border-amber-200'
                  }`}>
                    {qa.overallVerdict}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 10. AI MONITORING & AUTOMATION BLUEPRINTS */}
      {section === 'monitoring' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6 text-xs">
            <div className="rounded-xl border border-slate-200 bg-white p-3">
              <div className="text-[10px] font-semibold uppercase text-[#57626c]">Provider</div>
              <div className="mt-1 font-bold text-[#003b4f]">{snapshot.monitoring.availabilityStatus}</div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-3">
              <div className="text-[10px] font-semibold uppercase text-[#57626c]">Requests</div>
              <div className="mt-1 text-lg font-bold text-[#003b4f]">{snapshot.monitoring.analysisRequests}</div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-3">
              <div className="text-[10px] font-semibold uppercase text-[#57626c]">Completed</div>
              <div className="mt-1 text-lg font-bold text-emerald-700">{snapshot.monitoring.completedAnalyses}</div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-3">
              <div className="text-[10px] font-semibold uppercase text-[#57626c]">Failed</div>
              <div className="mt-1 text-lg font-bold text-rose-700">{snapshot.monitoring.failedAnalyses}</div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-3">
              <div className="text-[10px] font-semibold uppercase text-[#57626c]">Injections Blocked</div>
              <div className="mt-1 text-lg font-bold text-[#00749c]">{snapshot.monitoring.promptInjectionNeutralized}</div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-3">
              <div className="text-[10px] font-semibold uppercase text-[#57626c]">Primary Model</div>
              <div className="mt-1 font-mono text-[11px] font-semibold text-[#003b4f]">{snapshot.monitoring.primaryModel}</div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 text-xs space-y-2">
            <div className="flex items-center gap-2 font-bold text-[#003b4f]">
              <Cpu className="h-4 w-4 text-[#00749c]" />
              Smart Automation Blueprints (Approval Required — Zero Duplicate Jobs)
            </div>
            <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
              {snapshot.automationBlueprints.map((bp) => (
                <div key={bp.id} className="rounded-lg border border-slate-200 bg-[#f7f9fa] p-3 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#003b4f]">{bp.title}</span>
                    <span className="rounded bg-white px-2 py-0.5 text-[10px] font-semibold text-[#00749c] border border-slate-200">
                      {bp.currentlyDetectedCount} detected
                    </span>
                  </div>
                  <p className="text-[#2e2e2e]">{bp.purpose}</p>
                  <p className="text-[10px] text-[#57626c]">Safeguard: {bp.existingSafeguard}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 text-xs space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-bold text-[#003b4f]">
                <Layers className="h-4 w-4 text-[#00749c]" />
                Recent AI Analysis &amp; Fallback Calls
              </div>
              <span className="text-[10px] text-[#57626c]">{snapshot.monitoring.usageHonestyNote}</span>
            </div>
            {snapshot.monitoring.recentCalls.length === 0 ? (
              <p className="text-[#57626c]">No platform AI calls logged yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-[11px]">
                  <thead className="border-b border-slate-200 text-[#57626c]">
                    <tr>
                      <th className="py-1.5 pr-3">Time</th>
                      <th className="py-1.5 pr-3">Operation</th>
                      <th className="py-1.5 pr-3">Mode / Model</th>
                      <th className="py-1.5 pr-3">Status</th>
                      <th className="py-1.5 pr-3">Duration</th>
                      <th className="py-1.5">Tokens / Cost</th>
                    </tr>
                  </thead>
                  <tbody>
                    {snapshot.monitoring.recentCalls.map((c) => (
                      <tr key={c.id} className="border-b border-slate-100">
                        <td className="py-1.5 pr-3">{formatIso(c.atIso)}</td>
                        <td className="py-1.5 pr-3 font-medium text-[#003b4f]">{c.operation}</td>
                        <td className="py-1.5 pr-3">{c.model || c.mode}</td>
                        <td className="py-1.5 pr-3">{c.status}</td>
                        <td className="py-1.5 pr-3">{c.durationMs}ms</td>
                        <td className="py-1.5 text-[#57626c]">
                          {c.tokensUsed !== null ? `${c.tokensUsed} tok` : 'Unavailable'} / {c.estimatedCostUsd !== null ? `$${c.estimatedCostUsd}` : 'Unavailable'}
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
    </div>
  );
}
