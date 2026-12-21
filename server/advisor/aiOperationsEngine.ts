import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { redactSensitiveSecrets } from '../care/careOperationsStore.ts';
import {
  getAiAdvisorStoreSnapshot,
  probePythonEngineStatus,
  runDeepPythonSiteIntelligence,
  updateAdvisorSettings,
  validateCompetitorPublicUrl,
} from './aiAdvisorEngine.ts';
import {
  classifyProviderError,
  computeBackoffDelayMs,
  getProviderResilienceSnapshot,
  redactProviderText,
} from './providerResilience.ts';
import type {
  AiOperationsSnapshot,
  AuthoritativeFeatureStatus,
  AuthoritativeFeatureStatusEntry,
  CompetitorProfileMeta,
  DeepIntelligenceSnapshot,
  OperationsActivityEvent,
  OperationsActivityType,
  OperationsJobRecord,
  OperationsJobStatus,
  OperationsWorkflowType,
  RecurringScheduleId,
  RecurringScheduleRecord,
  UnifiedRecommendationItem,
} from '../../src/types/aiOperations.ts';
import type { AiControlCentreSnapshot } from '../../src/types/advisorPlatform.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '../..');
const CACHE_DIR = path.join(ROOT_DIR, 'server', '.cache');
const OPS_STORE_PATH = path.join(CACHE_DIR, 'ai-operations-store.json');
const OPS_LOCK_PATH = path.join(CACHE_DIR, 'ai-operations.lock');
const OPS_LOCK_STALE_MS = 120_000;
const MAX_DUE_PER_TICK = 3;

const MAX_JOBS = 120;
const MAX_ACTIVITY = 150;

export const ALLOWED_JOB_TRANSITIONS: Record<OperationsJobStatus, readonly OperationsJobStatus[]> = {
  pending: ['queued', 'running', 'cancelled', 'failed'],
  queued: ['running', 'cancelled', 'failed'],
  running: ['retrying', 'completed', 'failed', 'cancelled'],
  retrying: ['running', 'cancelled', 'failed'],
  completed: [],
  failed: [],
  cancelled: [],
};

function transitionJobState(
  job: OperationsJobRecord,
  nextStatus: OperationsJobStatus,
  patch?: Partial<OperationsJobRecord>
): void {
  const allowed = ALLOWED_JOB_TRANSITIONS[job.status] || [];
  if (job.status !== nextStatus && !allowed.includes(nextStatus)) {
    throw new Error(`Invalid job state transition: ${job.status} -> ${nextStatus}`);
  }
  job.status = nextStatus;
  if (patch) Object.assign(job, patch);
}

interface LockPayload {
  owner: string;
  pid: number;
  acquiredAtMs: number;
  token: string;
}

function isPidAlive(pid: number): boolean {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

function readLockFile(): LockPayload | null {
  try {
    if (!fs.existsSync(OPS_LOCK_PATH)) return null;
    const raw = JSON.parse(fs.readFileSync(OPS_LOCK_PATH, 'utf-8')) as Partial<LockPayload>;
    if (typeof raw.pid !== 'number' || typeof raw.acquiredAtMs !== 'number' || typeof raw.token !== 'string') {
      return null;
    }
    return {
      owner: String(raw.owner || 'unknown'),
      pid: raw.pid,
      acquiredAtMs: raw.acquiredAtMs,
      token: raw.token,
    };
  } catch {
    return null;
  }
}

export function isOperationsLocked(): boolean {
  const lock = readLockFile();
  if (!lock) return false;
  const ageMs = Date.now() - lock.acquiredAtMs;
  if (ageMs > OPS_LOCK_STALE_MS) return false;
  if (!isPidAlive(lock.pid)) return false;
  return true;
}

export function acquireOpsLock(owner: string): string | null {
  fs.mkdirSync(CACHE_DIR, { recursive: true });
  const token = crypto.randomBytes(8).toString('hex');
  const payload: LockPayload = {
    owner,
    pid: process.pid,
    acquiredAtMs: Date.now(),
    token,
  };

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const fd = fs.openSync(OPS_LOCK_PATH, 'wx');
      try {
        fs.writeFileSync(fd, JSON.stringify(payload), 'utf-8');
      } finally {
        fs.closeSync(fd);
      }
      return token;
    } catch (err) {
      const code = (err as NodeJS.ErrnoException)?.code;
      if (code !== 'EEXIST') return null;
      const existing = readLockFile();
      const stale =
        !existing ||
        Date.now() - existing.acquiredAtMs > OPS_LOCK_STALE_MS ||
        !isPidAlive(existing.pid);
      if (stale && attempt === 0) {
        try {
          fs.unlinkSync(OPS_LOCK_PATH);
        } catch {
          return null;
        }
        continue;
      }
      return null;
    }
  }
  return null;
}

export function releaseOpsLock(token: string | null): void {
  if (!token) return;
  try {
    const existing = readLockFile();
    if (existing && existing.token === token) {
      fs.unlinkSync(OPS_LOCK_PATH);
    }
  } catch {
    // lock already released
  }
}

interface PersistedOpsStore {
  version: number;
  jobs: OperationsJobRecord[];
  schedules: RecurringScheduleRecord[];
  activityFeed: OperationsActivityEvent[];
  competitors: CompetitorProfileMeta[];
  latestDeepAnalysis: DeepIntelligenceSnapshot | null;
}

const DEFAULT_SCHEDULES: Array<Omit<RecurringScheduleRecord, 'lastRunAtIso' | 'lastSuccessAtIso' | 'lastFailedAtIso' | 'nextDueAtIso' | 'missedCount' | 'lastMissedAtIso' | 'lastStatus' | 'lastSummary' | 'lastError'>> = [
  {
    id: 'daily_health_check',
    label: 'Daily Website Health Check',
    description: 'Verifies public route indexability, canonicals, robots, sitemap, and schema validity.',
    cadence: 'daily',
    intervalHours: 24,
    workflowType: 'technical_health',
    enabled: true,
    paused: false,
  },
  {
    id: 'daily_blog_discovery',
    label: 'Daily New Blog Discovery',
    description: 'Discovers published Markdown guides, checks dates, commercial links, and overlap.',
    cadence: 'daily',
    intervalHours: 24,
    workflowType: 'blog_intelligence',
    enabled: true,
    paused: false,
  },
  {
    id: 'weekly_technical_seo',
    label: 'Weekly Technical SEO Audit',
    description: 'Runs full Python + C++ technical SEO inspection across all eligible public routes.',
    cadence: 'weekly',
    intervalHours: 168,
    workflowType: 'technical_health',
    enabled: true,
    paused: false,
  },
  {
    id: 'weekly_content_review',
    label: 'Weekly Content Review',
    description: 'Checks blog staleness, topic cannibalisation, thin content, and internal links.',
    cadence: 'weekly',
    intervalHours: 168,
    workflowType: 'blog_intelligence',
    enabled: true,
    paused: false,
  },
  {
    id: 'weekly_geo_aeo',
    label: 'Weekly GEO & AEO Review',
    description: 'Evaluates entity consistency, UK/Surrey schema, answer-first leads, and FAQ readiness.',
    cadence: 'weekly',
    intervalHours: 168,
    workflowType: 'full_website_analysis',
    enabled: true,
    paused: false,
  },
  {
    id: 'monthly_llm_readiness',
    label: 'Monthly LLM Readiness Review',
    description: 'Assesses llms.txt, robots.txt AI crawler rules, RSS, sitemap, and factual clarity.',
    cadence: 'monthly',
    intervalHours: 720,
    workflowType: 'full_website_analysis',
    enabled: true,
    paused: false,
  },
  {
    id: 'monthly_competitor_research',
    label: 'Monthly Competitor Research',
    description: 'Scans configured public UK competitor websites safely for structure and schema gaps.',
    cadence: 'monthly',
    intervalHours: 720,
    workflowType: 'competitor_intelligence',
    enabled: true,
    paused: false,
  },
  {
    id: 'monthly_content_gap',
    label: 'Monthly Content Gap Analysis',
    description: 'Compares own service/blog vocabulary against reachable competitor pages.',
    cadence: 'monthly',
    intervalHours: 720,
    workflowType: 'competitor_intelligence',
    enabled: true,
    paused: false,
  },
  {
    id: 'monthly_executive_report',
    label: 'Monthly Executive Report',
    description: 'Refreshes overall business growth scores and 7/30/60/90-day action plans.',
    cadence: 'monthly',
    intervalHours: 720,
    workflowType: 'business_growth',
    enabled: true,
    paused: false,
  },
];

function createDefaultSchedules(nowIso: string): RecurringScheduleRecord[] {
  const nowMs = Date.parse(nowIso);
  return DEFAULT_SCHEDULES.map((def) => ({
    ...def,
    lastRunAtIso: null,
    lastSuccessAtIso: null,
    lastFailedAtIso: null,
    nextDueAtIso: new Date(nowMs + def.intervalHours * 60 * 60 * 1000).toISOString(),
    missedCount: 0,
    lastMissedAtIso: null,
    lastStatus: 'never_run',
    lastSummary: null,
    lastError: null,
  }));
}

function emptyStore(): PersistedOpsStore {
  const nowIso = new Date().toISOString();
  return {
    version: 1,
    jobs: [],
    schedules: createDefaultSchedules(nowIso),
    activityFeed: [],
    competitors: [],
    latestDeepAnalysis: null,
  };
}

let storeRecovered = false;

function readOpsStore(): PersistedOpsStore {
  try {
    if (!fs.existsSync(OPS_STORE_PATH)) return emptyStore();
    const raw = JSON.parse(fs.readFileSync(OPS_STORE_PATH, 'utf-8')) as Partial<PersistedOpsStore>;
    const nowIso = new Date().toISOString();
    const defMap = new Map(DEFAULT_SCHEDULES.map((s) => [s.id, s]));
    const existingScheds = new Map<string, RecurringScheduleRecord>();
    for (const s of Array.isArray(raw.schedules) ? raw.schedules : []) {
      if (s && typeof s.id === 'string') existingScheds.set(s.id, s);
    }
    const schedules: RecurringScheduleRecord[] = DEFAULT_SCHEDULES.map((def) => {
      const prev = existingScheds.get(def.id);
      if (!prev) {
        return {
          ...def,
          lastRunAtIso: null,
          lastSuccessAtIso: null,
          lastFailedAtIso: null,
          nextDueAtIso: new Date(Date.parse(nowIso) + def.intervalHours * 3600_000).toISOString(),
          missedCount: 0,
          lastMissedAtIso: null,
          lastStatus: 'never_run',
          lastSummary: null,
          lastError: null,
        };
      }
      return {
        ...def,
        intervalHours:
          typeof prev.intervalHours === 'number' && prev.intervalHours >= 1 && prev.intervalHours <= 1440
            ? Math.round(prev.intervalHours)
            : def.intervalHours,
        enabled: typeof prev.enabled === 'boolean' ? prev.enabled : def.enabled,
        paused: typeof prev.paused === 'boolean' ? prev.paused : false,
        lastRunAtIso: prev.lastRunAtIso ?? null,
        lastSuccessAtIso: prev.lastSuccessAtIso ?? null,
        lastFailedAtIso: prev.lastFailedAtIso ?? null,
        nextDueAtIso: prev.nextDueAtIso ?? null,
        missedCount: typeof prev.missedCount === 'number' ? prev.missedCount : 0,
        lastMissedAtIso: prev.lastMissedAtIso ?? null,
        lastStatus: prev.lastStatus ?? 'never_run',
        lastSummary: prev.lastSummary ?? null,
        lastError: prev.lastError ?? null,
      };
    });
    void defMap;

    return {
      version: 1,
      jobs: Array.isArray(raw.jobs) ? raw.jobs.slice(0, MAX_JOBS) : [],
      schedules,
      activityFeed: Array.isArray(raw.activityFeed) ? raw.activityFeed.slice(0, MAX_ACTIVITY) : [],
      competitors: Array.isArray(raw.competitors) ? raw.competitors : [],
      latestDeepAnalysis: raw.latestDeepAnalysis ?? null,
    };
  } catch {
    return emptyStore();
  }
}

function writeOpsStore(store: PersistedOpsStore): void {
  fs.mkdirSync(CACHE_DIR, { recursive: true });
  const tmp = `${OPS_STORE_PATH}.tmp.${process.pid}.${crypto.randomBytes(2).toString('hex')}`;
  fs.writeFileSync(
    tmp,
    JSON.stringify(
      {
        ...store,
        jobs: store.jobs.slice(0, MAX_JOBS),
        activityFeed: store.activityFeed.slice(0, MAX_ACTIVITY),
      },
      null,
      2
    ),
    'utf-8'
  );
  fs.renameSync(tmp, OPS_STORE_PATH);
}

export function appendOperationsActivity(event: {
  type: OperationsActivityType;
  severity?: 'info' | 'success' | 'warning' | 'error';
  actor?: string;
  targetId?: string | null;
  summary: string;
  detail?: string | null;
}): OperationsActivityEvent {
  const store = readOpsStore();
  const entry: OperationsActivityEvent = {
    id: `act-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
    atIso: new Date().toISOString(),
    type: event.type,
    severity: event.severity ?? 'info',
    actor: event.actor ?? 'AI Operations Engine',
    targetId: event.targetId ?? null,
    summary: redactSensitiveSecrets(event.summary).slice(0, 260),
    detail: event.detail ? redactSensitiveSecrets(event.detail).slice(0, 500) : null,
  };
  store.activityFeed = [entry, ...store.activityFeed].slice(0, MAX_ACTIVITY);
  writeOpsStore(store);
  return entry;
}

function syncCompetitorProfilesWithAdvisor(store: PersistedOpsStore): CompetitorProfileMeta[] {
  const advisor = getAiAdvisorStoreSnapshot();
  const watchlist = advisor.competitorWatchlist || [];
  const byUrl = new Map(store.competitors.map((c) => [c.url, c]));
  const nowIso = new Date().toISOString();
  const result: CompetitorProfileMeta[] = [];

  for (const url of watchlist) {
    const existing = byUrl.get(url);
    const scanned = advisor.liveCompetitorScan?.competitors?.find((c) => c.url === url);
    if (existing) {
      result.push({
        ...existing,
        lastScannedAtIso: scanned ? advisor.liveCompetitorScan?.scannedAtIso ?? existing.lastScannedAtIso : existing.lastScannedAtIso,
        lastConfidence: scanned
          ? scanned.reachable
            ? scanned.wordCount > 200
              ? 'high'
              : 'medium'
            : 'low'
          : existing.lastConfidence,
      });
    } else {
      let hostLabel = url;
      try {
        hostLabel = new URL(url).hostname.replace(/^www\./, '');
      } catch {
        // keep url
      }
      result.push({
        url,
        label: hostLabel,
        focusServices: 'WordPress services (public watchlist)',
        notes: '',
        addedAtIso: nowIso,
        updatedAtIso: nowIso,
        lastScannedAtIso: scanned ? advisor.liveCompetitorScan?.scannedAtIso ?? null : null,
        lastConfidence: scanned ? (scanned.reachable ? 'medium' : 'low') : 'not_scanned',
      });
    }
  }
  return result;
}

// One-time startup recovery: mark orphaned running jobs & detect missed schedules honestly
export function recoverOperationsStateOnBoot(): void {
  if (storeRecovered) return;
  storeRecovered = true;
  const store = readOpsStore();
  let dirty = false;
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();

  for (const job of store.jobs) {
    if (job.status === 'running' || job.status === 'retrying') {
      const prevState = job.status;
      transitionJobState(job, 'failed', {
        completedAtIso: nowIso,
        retryAfterIso: null,
        lastFailureCategory: job.lastFailureCategory || 'interrupted_restart',
        errorMessage: `Interrupted by server restart while ${prevState}. Safe to retry manually.`,
      });
      dirty = true;
      store.activityFeed.unshift({
        id: `act-rec-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
        atIso: nowIso,
        type: 'recovery',
        severity: 'warning',
        actor: 'Startup Recovery',
        targetId: job.id,
        summary: `Marked interrupted ${prevState} job "${job.label}" as failed after restart.`,
        detail: 'Server restarted before job completed; safe to retry manually.',
      });
    }
  }

  for (const s of store.schedules) {
    if (!s.enabled || s.paused) continue;
    if (s.nextDueAtIso && Date.parse(s.nextDueAtIso) < nowMs) {
      s.missedCount += 1;
      s.lastMissedAtIso = nowIso;
      s.lastStatus = 'missed';
      s.nextDueAtIso = new Date(nowMs + s.intervalHours * 3600_000).toISOString();
      dirty = true;
      store.activityFeed.unshift({
        id: `act-miss-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
        atIso: nowIso,
        type: 'schedule',
        severity: 'warning',
        actor: 'Schedule Monitor',
        targetId: s.id,
        summary: `Missed scheduled run for "${s.label}" while backend was offline.`,
        detail: 'Missed jobs are never reported as succeeded. Re-run manually or wait for next window.',
      });
    }
  }

  const synced = syncCompetitorProfilesWithAdvisor(store);
  if (synced.length !== store.competitors.length) {
    store.competitors = synced;
    dirty = true;
  }

  if (dirty) {
    store.activityFeed = store.activityFeed.slice(0, MAX_ACTIVITY);
    writeOpsStore(store);
  }
}

export function mapAuthoritativeFeatureStatuses(
  cc: AiControlCentreSnapshot
): AuthoritativeFeatureStatusEntry[] {
  return cc.features.map((f) => {
    let status: AuthoritativeFeatureStatus;
    let reason = f.errorOrReason;

    if (f.executionStatus === 'processing') {
      status = 'RUNNING';
    } else if (f.activationStatus === 'config_required') {
      status = 'CONFIG_REQUIRED';
      reason = reason || f.configRequirements[0] || 'Configuration required.';
    } else if (f.activationStatus === 'available_disabled' || !f.enabledByAdmin) {
      status = 'DISABLED';
      reason = 'Intentionally disabled by administrator.';
    } else if (f.activationStatus === 'unavailable') {
      status = 'NOT_IMPLEMENTED';
      reason = reason || 'Required backend store or handler unavailable.';
    } else if (f.activationStatus === 'unhealthy' || f.executionStatus === 'failed') {
      status = 'FAILED';
    } else if (f.executionStatus === 'never_run') {
      status = 'READY';
      reason = 'Configured and ready — awaiting first execution.';
    } else if (f.errorOrReason && /not set|not configured|optional/i.test(f.errorOrReason)) {
      status = 'DEGRADED';
    } else {
      status = 'ACTIVE';
    }

    return {
      id: f.id,
      name: f.name,
      module: f.module,
      status,
      reason,
      canRunFromHub: f.canRunFromHub,
      enabledByAdmin: f.enabledByAdmin,
      lastExecutionIso: f.lastExecutionIso,
    };
  });
}

function buildUnifiedRecommendations(
  deep: DeepIntelligenceSnapshot | null
): UnifiedRecommendationItem[] {
  const advisor = getAiAdvisorStoreSnapshot();
  const out: UnifiedRecommendationItem[] = [];

  for (const p of (advisor.proposals || []).slice(0, 40)) {
    let st: UnifiedRecommendationItem['status'] = 'Pending Review';
    if (p.status === 'approved') st = 'Approved';
    else if (p.status === 'rejected' || p.status === 'dismissed') st = 'Rejected';
    else if (p.status === 'in_progress') st = 'In Progress';
    else if (p.status === 'completed') st = 'Completed';
    else if (p.status === 'failed') st = 'Failed';

    const derivedTitle =
      p.blogDraft?.title ||
      p.seoDraft?.metaTitle ||
      (p.improvementDraft ? `${p.improvementDraft.area}: ${p.improvementDraft.targetPath}` : '') ||
      p.whyRecommended ||
      'Queued AI recommendation';
    const derivedAction =
      p.improvementDraft?.action ||
      p.seoDraft?.metaDescription ||
      (p.blogDraft ? `Review and publish draft /blog/${p.blogDraft.slug}/` : derivedTitle);

    out.push({
      id: `prop-${p.id}`,
      sourceFeature: p.advisedBy || 'AI Advisor Queue',
      sourceKind: 'proposal',
      affectedUrl:
        p.seoDraft?.routePath ||
        p.improvementDraft?.targetPath ||
        (p.blogDraft ? `/blog/${p.blogDraft.slug}/` : '/'),
      evidence:
        p.supportingEvidence?.[0] ||
        p.whyRecommended ||
        'Queued recommendation awaiting human review.',
      problem: derivedTitle,
      proposedAction: derivedAction,
      priority: p.priority === 'critical' ? 'critical' : p.priority === 'high' ? 'high' : 'medium',
      confidence: 'high',
      status: st,
      proposalId: p.id,
      createdAtIso: p.createdAtIso ?? null,
    });
  }

  for (const r of (deep?.recommendations || []).slice(0, 20)) {
    out.push({
      id: r.id,
      sourceFeature: r.source,
      sourceKind: 'deep_seo',
      affectedUrl: r.affectedUrl,
      evidence: r.evidence,
      problem: r.problem,
      proposedAction: r.proposedAction,
      priority: r.priority,
      confidence: r.confidence,
      status: r.status,
      proposalId: null,
      createdAtIso: deep?.generatedAtIso ?? null,
    });
  }

  for (const c of (advisor.conversionIntelligence?.recommendations || []).slice(0, 8)) {
    out.push({
      id: `conv-${c.id}`,
      sourceFeature: 'Conversion Optimisation',
      sourceKind: 'conversion',
      affectedUrl: c.targetRoute || '/',
      evidence: c.evidence?.[0] || c.aiInterpretation || 'Observed in conversion friction audit.',
      problem: c.title,
      proposedAction: c.recommendedChange || c.title,
      priority: c.priority === 'critical' ? 'critical' : c.priority === 'high' ? 'high' : 'medium',
      confidence: 'medium',
      status: 'Pending Review',
      proposalId: c.linkedProposalId ?? null,
      createdAtIso: advisor.conversionIntelligence?.generatedAtIso ?? null,
    });
  }

  for (const b of (advisor.businessIntelligence?.recommendations || []).slice(0, 8)) {
    out.push({
      id: `bi-${b.id}`,
      sourceFeature: 'Business Intelligence',
      sourceKind: 'bi',
      affectedUrl: b.targetRouteOrModule || '/',
      evidence: b.verifiedEvidence?.[0] || b.aiInterpretation || 'Derived from deterministic BI aggregates.',
      problem: b.title,
      proposedAction: b.implementationSteps?.[0] || b.expectedBenefit || b.title,
      priority: b.priority === 'critical' ? 'critical' : b.priority === 'high' ? 'high' : 'medium',
      confidence: b.dataConfidence === 'High' ? 'high' : b.dataConfidence === 'Low' ? 'low' : 'medium',
      status: 'Pending Review',
      proposalId: b.linkedProposalId ?? null,
      createdAtIso: advisor.businessIntelligence?.generatedAtIso ?? null,
    });
  }

  return out;
}

// Persistent sequential job queue worker (bounded concurrency = 1, cross-instance lockfile)
let workerActive = false;
const cancelledJobIds = new Set<string>();
const activeRetryAborters = new Map<string, AbortController>();
let featureRunnerCallback:
  | ((
      featureId: string,
      options: Record<string, unknown>,
      actor: string
    ) => Promise<{ summary: string; reportRef: string | null }>)
  | null = null;

export function registerOperationsFeatureRunner(
  cb: (
    featureId: string,
    options: Record<string, unknown>,
    actor: string
  ) => Promise<{ summary: string; reportRef: string | null }>
): void {
  featureRunnerCallback = cb;
}

function sleepAbortable(ms: number, signal: AbortSignal): Promise<boolean> {
  if (ms <= 0) return Promise.resolve(!signal.aborted);
  return new Promise((resolve) => {
    if (signal.aborted) {
      resolve(false);
      return;
    }
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', onAbort);
      resolve(true);
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      resolve(false);
    };
    signal.addEventListener('abort', onAbort, { once: true });
  });
}

async function runWorkflowCore(
  workflowType: OperationsWorkflowType,
  actor: string
): Promise<{ summary: string; reportRef: string | null }> {
  const includeComp =
    workflowType === 'full_website_analysis' ||
    workflowType === 'competitor_intelligence' ||
    workflowType === 'business_growth';
  const raw = await runDeepPythonSiteIntelligence({ includeCompetitors: includeComp });
  const deep: DeepIntelligenceSnapshot = {
    ...(raw as unknown as DeepIntelligenceSnapshot),
    workflowType,
  };
  const store = readOpsStore();
  store.latestDeepAnalysis = deep;
  store.competitors = syncCompetitorProfilesWithAdvisor(store);
  writeOpsStore(store);

  const labelMap: Record<OperationsWorkflowType, string> = {
    full_website_analysis: `Full website analysis complete (${deep.pagesAudited} routes · Overall ${deep.scores.overall}/100, GEO ${deep.scores.geoReadiness}, AEO ${deep.scores.aeoReadiness}, LLM ${deep.scores.llmReadiness})`,
    blog_intelligence: `Blog intelligence complete (${deep.blogIntelligence.discoveredBlogs.length} blog(s), ${deep.blogIntelligence.staleBlogs.length} stale, ${deep.blogIntelligence.cannibalisationPairs.length} overlap pair(s))`,
    competitor_intelligence: `Competitor intelligence complete (${deep.competitorObservations.filter((c) => c.reachable).length}/${deep.competitorObservations.length} reachable)`,
    technical_health: `Technical health check complete (${deep.technicalIssues.length} issue(s), ${deep.orphanRoutes.length} orphan route(s))`,
    business_growth: `Business growth analysis complete (${deep.serviceCount} service routes · 7/30/60/90-day plan generated)`,
  };
  const summary = labelMap[workflowType];

  appendOperationsActivity({
    type: 'report',
    severity: deep.technicalIssues.some((t) => t.severity === 'high') ? 'warning' : 'success',
    actor,
    targetId: workflowType,
    summary,
    detail: `Engine: ${deep.pythonEngineVersion} · ${deep.cppScorerUsed}`,
  });

  return { summary, reportRef: `deep-${workflowType}` };
}

export async function pumpQueue(): Promise<void> {
  if (workerActive) return;
  const lockToken = acquireOpsLock('queue-worker');
  if (!lockToken) return;
  workerActive = true;
  try {
    while (true) {
      const store = readOpsStore();
      const next = [...store.jobs]
        .reverse()
        .find((j) => j.status === 'queued' || j.status === 'pending');
      if (!next) break;
      if (cancelledJobIds.has(next.id)) {
        transitionJobState(next, 'cancelled', {
          completedAtIso: new Date().toISOString(),
          retryAfterIso: null,
          summary: 'Cancelled before execution started.',
        });
        cancelledJobIds.delete(next.id);
        writeOpsStore(store);
        continue;
      }

      const startedMs = Date.now();
      transitionJobState(next, 'running', {
        startedAtIso: new Date(startedMs).toISOString(),
        retryAfterIso: null,
        attempts: next.attempts + 1,
      });
      writeOpsStore(store);

      let completed = false;
      while (!completed) {
        try {
          let out: { summary: string; reportRef: string | null };
          if (next.kind === 'workflow' || next.kind === 'schedule') {
            out = await runWorkflowCore(next.targetId as OperationsWorkflowType, next.requestedBy);
          } else if (next.kind === 'feature' || next.kind === 'bulk_run') {
            if (!featureRunnerCallback) {
              throw new Error('Feature runner callback not registered.');
            }
            out = await featureRunnerCallback(next.targetId, next.options, next.requestedBy);
          } else {
            throw new Error(`Unsupported job kind: ${next.kind}`);
          }

          const doneStore = readOpsStore();
          const target = doneStore.jobs.find((j) => j.id === next.id);
          if (target) {
            if (cancelledJobIds.has(next.id)) {
              transitionJobState(target, 'cancelled', {
                summary: 'Cancelled while finishing execution.',
                retryAfterIso: null,
              });
              cancelledJobIds.delete(next.id);
            } else {
              transitionJobState(target, 'completed', {
                summary: out.summary,
                reportRef: out.reportRef,
                retryAfterIso: null,
                errorMessage: null,
                lastFailureCategory: null,
              });
            }
            target.completedAtIso = new Date().toISOString();
            target.durationMs = Date.now() - startedMs;
          }
          if (next.kind === 'schedule' && typeof next.options.scheduleId === 'string') {
            const sched = doneStore.schedules.find((s) => s.id === next.options.scheduleId);
            if (sched) {
              sched.lastRunAtIso = target?.startedAtIso ?? new Date(startedMs).toISOString();
              sched.lastSuccessAtIso = new Date().toISOString();
              sched.nextDueAtIso = new Date(Date.now() + sched.intervalHours * 3600_000).toISOString();
              sched.lastStatus = 'completed';
              sched.lastSummary = out.summary;
              sched.lastError = null;
            }
          }
          writeOpsStore(doneStore);

          appendOperationsActivity({
            type: 'execution',
            severity: 'success',
            actor: next.requestedBy,
            targetId: next.targetId,
            summary: `Completed: ${next.label}`,
            detail: out.summary,
          });
          completed = true;
        } catch (err) {
          const classified = classifyProviderError(err);
          const safeMsg = redactProviderText(classified.safeMessage || String(err));
          const currentStore = readOpsStore();
          const target = currentStore.jobs.find((j) => j.id === next.id);
          if (!target) {
            completed = true;
            break;
          }

          if (cancelledJobIds.has(next.id) || classified.category === 'cancelled') {
            cancelledJobIds.delete(next.id);
            transitionJobState(target, 'cancelled', {
              completedAtIso: new Date().toISOString(),
              durationMs: Date.now() - startedMs,
              retryAfterIso: null,
              summary: 'Cancelled during execution.',
              errorMessage: null,
            });
            writeOpsStore(currentStore);
            completed = true;
            break;
          }

          const canRetry =
            classified.retryable &&
            target.attempts <= Math.max(0, target.maxRetries) &&
            !cancelledJobIds.has(next.id);

          if (canRetry) {
            const delayMs = computeBackoffDelayMs({
              attempt: Math.max(0, target.attempts - 1),
              baseMs: 650,
              maxMs: 8_000,
              retryAfterMs: classified.retryAfterMs,
            });
            const retryAtIso = new Date(Date.now() + delayMs).toISOString();
            transitionJobState(target, 'retrying', {
              retryAfterIso: retryAtIso,
              lastFailureCategory: classified.category,
              errorMessage: safeMsg,
              summary: `Transient failure (${classified.category}); retrying attempt ${target.attempts + 1}.`,
            });
            writeOpsStore(currentStore);

            appendOperationsActivity({
              type: 'queue',
              severity: 'warning',
              actor: next.requestedBy,
              targetId: next.targetId,
              summary: `Retrying job: ${next.label} (${classified.category})`,
              detail: `${safeMsg} · Retry in ${Math.round(delayMs)}ms`,
            });

            const aborter = new AbortController();
            activeRetryAborters.set(next.id, aborter);
            let proceed = false;
            try {
              proceed = await sleepAbortable(delayMs, aborter.signal);
            } finally {
              activeRetryAborters.delete(next.id);
            }

            if (!proceed || cancelledJobIds.has(next.id)) {
              const cancelStore = readOpsStore();
              const cancelTarget = cancelStore.jobs.find((j) => j.id === next.id);
              if (cancelTarget && cancelTarget.status === 'retrying') {
                transitionJobState(cancelTarget, 'cancelled', {
                  completedAtIso: new Date().toISOString(),
                  durationMs: Date.now() - startedMs,
                  retryAfterIso: null,
                  summary: 'Cancelled while waiting to retry.',
                });
                writeOpsStore(cancelStore);
              }
              cancelledJobIds.delete(next.id);
              completed = true;
              break;
            }

            const retryStore = readOpsStore();
            const retryTarget = retryStore.jobs.find((j) => j.id === next.id);
            if (!retryTarget || retryTarget.status !== 'retrying') {
              completed = true;
              break;
            }
            transitionJobState(retryTarget, 'running', {
              retryAfterIso: null,
              attempts: retryTarget.attempts + 1,
            });
            next.attempts = retryTarget.attempts;
            writeOpsStore(retryStore);
            continue;
          }

          transitionJobState(target, 'failed', {
            completedAtIso: new Date().toISOString(),
            durationMs: Date.now() - startedMs,
            retryAfterIso: null,
            lastFailureCategory: classified.category,
            errorMessage: safeMsg,
          });
          if (next.kind === 'schedule' && typeof next.options.scheduleId === 'string') {
            const sched = currentStore.schedules.find((s) => s.id === next.options.scheduleId);
            if (sched) {
              sched.lastRunAtIso = target.startedAtIso ?? new Date(startedMs).toISOString();
              sched.lastFailedAtIso = new Date().toISOString();
              sched.lastStatus = 'failed';
              sched.lastError = safeMsg;
            }
          }
          writeOpsStore(currentStore);

          appendOperationsActivity({
            type: 'failure',
            severity: 'error',
            actor: next.requestedBy,
            targetId: next.targetId,
            summary: `Failed: ${next.label} (${classified.category})`,
            detail: safeMsg,
          });
          completed = true;
        }
      }
    }
  } finally {
    workerActive = false;
    releaseOpsLock(lockToken);
  }
}

export function enqueueOperationsJob(params: {
  kind: OperationsJobRecord['kind'];
  targetId: string;
  label: string;
  options?: Record<string, unknown>;
  requestedBy: string;
  dedupe?: boolean;
  maxRetries?: number;
}): { job: OperationsJobRecord; deduplicated: boolean } {
  const store = readOpsStore();
  const jobKey = `${params.kind}:${params.targetId}`;
  if (params.dedupe !== false) {
    const existing = store.jobs.find(
      (j) =>
        j.jobKey === jobKey &&
        (j.status === 'pending' || j.status === 'queued' || j.status === 'running' || j.status === 'retrying')
    );
    if (existing) {
      return { job: existing, deduplicated: true };
    }
  }
  const job: OperationsJobRecord = {
    id: `job-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
    jobKey,
    kind: params.kind,
    targetId: params.targetId,
    label: params.label,
    status: 'queued',
    options: params.options || {},
    createdAtIso: new Date().toISOString(),
    startedAtIso: null,
    completedAtIso: null,
    durationMs: null,
    attempts: 0,
    maxRetries: Math.max(0, Math.min(params.maxRetries ?? 1, 3)),
    retryAfterIso: null,
    lastFailureCategory: null,
    summary: null,
    errorMessage: null,
    reportRef: null,
    requestedBy: params.requestedBy,
  };
  store.jobs = [job, ...store.jobs].slice(0, MAX_JOBS);
  writeOpsStore(store);

  appendOperationsActivity({
    type: 'queue',
    severity: 'info',
    actor: params.requestedBy,
    targetId: params.targetId,
    summary: `Queued job: ${params.label}`,
    detail: `Job ID: ${job.id}`,
  });

  // Trigger non-blocking background worker
  setTimeout(() => void pumpQueue(), 10);
  return { job, deduplicated: false };
}

export function cancelOperationsJob(jobId: string, actor: string): OperationsJobRecord {
  const store = readOpsStore();
  const job = store.jobs.find((j) => j.id === jobId);
  if (!job) throw new Error('JOB_NOT_FOUND: Job record not found.');
  if (job.status === 'completed' || job.status === 'failed' || job.status === 'cancelled') {
    return job;
  }
  cancelledJobIds.add(jobId);
  const retryAborter = activeRetryAborters.get(jobId);
  if (retryAborter) {
    retryAborter.abort();
  }
  if (job.status === 'queued' || job.status === 'pending' || job.status === 'retrying') {
    transitionJobState(job, 'cancelled', {
      completedAtIso: new Date().toISOString(),
      retryAfterIso: null,
      summary: `Cancelled by ${actor}.`,
    });
    cancelledJobIds.delete(jobId);
  }
  writeOpsStore(store);
  appendOperationsActivity({
    type: 'queue',
    severity: 'warning',
    actor,
    targetId: job.targetId,
    summary: `Cancelled job: ${job.label}`,
    detail: `Job ID: ${job.id}`,
  });
  return job;
}

export function retryOperationsJob(jobId: string, actor: string): OperationsJobRecord {
  const store = readOpsStore();
  const prev = store.jobs.find((j) => j.id === jobId);
  if (!prev) throw new Error('JOB_NOT_FOUND: Job record not found.');
  if (prev.status !== 'failed' && prev.status !== 'cancelled') {
    throw new Error('Only failed or cancelled jobs can be retried.');
  }
  return enqueueOperationsJob({
    kind: prev.kind,
    targetId: prev.targetId,
    label: prev.label,
    options: prev.options,
    requestedBy: actor,
    dedupe: true,
  }).job;
}

export function updateRecurringSchedule(
  scheduleId: string,
  patch: { enabled?: boolean; paused?: boolean; intervalHours?: number },
  actor: string
): RecurringScheduleRecord {
  const store = readOpsStore();
  const sched = store.schedules.find((s) => s.id === (scheduleId as RecurringScheduleId));
  if (!sched) throw new Error('SCHEDULE_NOT_FOUND: Recurring schedule not found.');
  if (typeof patch.enabled === 'boolean') sched.enabled = patch.enabled;
  if (typeof patch.paused === 'boolean') {
    sched.paused = patch.paused;
    sched.lastStatus = patch.paused ? 'paused' : sched.lastSuccessAtIso ? 'completed' : 'never_run';
  }
  if (typeof patch.intervalHours === 'number' && Number.isFinite(patch.intervalHours)) {
    sched.intervalHours = Math.max(1, Math.min(1440, Math.round(patch.intervalHours)));
    if (!sched.paused && sched.enabled) {
      sched.nextDueAtIso = new Date(Date.now() + sched.intervalHours * 3600_000).toISOString();
    }
  }
  writeOpsStore(store);
  appendOperationsActivity({
    type: 'schedule',
    severity: 'info',
    actor,
    targetId: sched.id,
    summary: `Updated schedule "${sched.label}" (${sched.enabled ? (sched.paused ? 'paused' : 'active') : 'disabled'}, every ${sched.intervalHours}h).`,
  });
  return sched;
}

export function runScheduleNow(scheduleId: string, actor: string): OperationsJobRecord {
  const store = readOpsStore();
  const sched = store.schedules.find((s) => s.id === (scheduleId as RecurringScheduleId));
  if (!sched) throw new Error('SCHEDULE_NOT_FOUND: Recurring schedule not found.');
  sched.lastStatus = 'running';
  writeOpsStore(store);
  return enqueueOperationsJob({
    kind: 'schedule',
    targetId: sched.workflowType,
    label: `Scheduled: ${sched.label}`,
    options: { scheduleId: sched.id },
    requestedBy: actor,
    dedupe: true,
  }).job;
}

export function upsertCompetitorProfile(
  input: { url: string; label?: string; focusServices?: string; notes?: string },
  actor: string
): CompetitorProfileMeta[] {
  const normalizedUrl = validateCompetitorPublicUrl(input.url);
  const store = readOpsStore();
  const synced = syncCompetitorProfilesWithAdvisor(store);
  const nowIso = new Date().toISOString();
  const advisor = getAiAdvisorStoreSnapshot();
  const urls = Array.from(new Set([...(advisor.competitorWatchlist || []), normalizedUrl]));
  updateAdvisorSettings({ competitorWatchlist: urls });

  const existingIdx = synced.findIndex((c) => c.url === normalizedUrl);
  let fallbackLabel = normalizedUrl;
  try {
    fallbackLabel = new URL(normalizedUrl).hostname.replace(/^www\./, '');
  } catch {
    // ignore
  }
  const meta: CompetitorProfileMeta = {
    url: normalizedUrl,
    label: (input.label || fallbackLabel).trim().slice(0, 80),
    focusServices: (input.focusServices || 'WordPress services').trim().slice(0, 140),
    notes: redactSensitiveSecrets(input.notes || '').slice(0, 300),
    addedAtIso: existingIdx >= 0 ? synced[existingIdx].addedAtIso : nowIso,
    updatedAtIso: nowIso,
    lastScannedAtIso: existingIdx >= 0 ? synced[existingIdx].lastScannedAtIso : null,
    lastConfidence: existingIdx >= 0 ? synced[existingIdx].lastConfidence : 'not_scanned',
  };
  if (existingIdx >= 0) synced[existingIdx] = meta;
  else synced.push(meta);

  store.competitors = synced;
  writeOpsStore(store);
  appendOperationsActivity({
    type: 'competitor',
    severity: 'info',
    actor,
    targetId: normalizedUrl,
    summary: `${existingIdx >= 0 ? 'Updated' : 'Added'} competitor: ${meta.label}`,
    detail: normalizedUrl,
  });
  return synced;
}

export function removeCompetitorProfile(rawUrl: string, actor: string): CompetitorProfileMeta[] {
  const normalizedUrl = validateCompetitorPublicUrl(rawUrl);
  const advisor = getAiAdvisorStoreSnapshot();
  const remaining = (advisor.competitorWatchlist || []).filter((u) => u !== normalizedUrl);
  if (remaining.length === 0) {
    throw new Error('Keep at least one valid public competitor URL in the watchlist.');
  }
  updateAdvisorSettings({ competitorWatchlist: remaining });
  const store = readOpsStore();
  store.competitors = syncCompetitorProfilesWithAdvisor(store).filter((c) => c.url !== normalizedUrl);
  writeOpsStore(store);
  appendOperationsActivity({
    type: 'competitor',
    severity: 'info',
    actor,
    targetId: normalizedUrl,
    summary: `Removed competitor from watchlist`,
    detail: normalizedUrl,
  });
  return store.competitors;
}

export function runOperationsSchedulerTick(nowMs = Date.now()): {
  triggered: RecurringScheduleId[];
  deferred: RecurringScheduleId[];
  skippedLocked: boolean;
} {
  if (isOperationsLocked()) {
    return { triggered: [], deferred: [], skippedLocked: true };
  }
  const store = readOpsStore();
  const due = store.schedules
    .filter(
      (sched) =>
        sched.enabled &&
        !sched.paused &&
        Boolean(sched.nextDueAtIso) &&
        Date.parse(sched.nextDueAtIso as string) <= nowMs
    )
    .sort((a, b) => Date.parse(a.nextDueAtIso as string) - Date.parse(b.nextDueAtIso as string));

  const batch = due.slice(0, MAX_DUE_PER_TICK);
  const deferred = due.slice(MAX_DUE_PER_TICK).map((s) => s.id);
  const triggered: RecurringScheduleId[] = [];

  for (const sched of batch) {
    try {
      runScheduleNow(sched.id, 'Proactive Operations Scheduler');
      triggered.push(sched.id);
    } catch {
      // overlap or already queued
    }
  }
  return { triggered, deferred, skippedLocked: false };
}

export function startOperationsScheduler(): void {
  recoverOperationsStateOnBoot();
  const timer = setInterval(() => {
    runOperationsSchedulerTick();
  }, 60 * 60 * 1000);
  timer.unref?.();
}

export function getAiOperationsSnapshot(cc: AiControlCentreSnapshot): AiOperationsSnapshot {
  recoverOperationsStateOnBoot();
  const store = readOpsStore();
  const runtime = probePythonEngineStatus();
  const featureStatuses = mapAuthoritativeFeatureStatuses(cc);
  const providerResilience = getProviderResilienceSnapshot();

  const statusCounts: Record<AuthoritativeFeatureStatus, number> = {
    ACTIVE: 0,
    READY: 0,
    CONFIG_REQUIRED: 0,
    DEGRADED: 0,
    DISABLED: 0,
    RUNNING: 0,
    FAILED: 0,
    NOT_IMPLEMENTED: 0,
  };
  for (const fsEntry of featureStatuses) {
    statusCounts[fsEntry.status] += 1;
  }

  const runningJobs = store.jobs.filter((j) => j.status === 'running').length;
  const queuedJobs = store.jobs.filter((j) => j.status === 'queued' || j.status === 'pending').length;
  const retryingJobs = store.jobs.filter((j) => j.status === 'retrying').length;
  const completedJobs = store.jobs.filter((j) => j.status === 'completed').length;
  const failedJobs = store.jobs.filter((j) => j.status === 'failed').length;
  const cancelledJobs = store.jobs.filter((j) => j.status === 'cancelled').length;

  const durations = store.jobs
    .filter((j) => j.status === 'completed' && typeof j.durationMs === 'number' && j.durationMs >= 0)
    .map((j) => j.durationMs as number);
  const averageDurationMs =
    durations.length > 0
      ? Math.round(durations.reduce((acc, v) => acc + v, 0) / durations.length)
      : null;

  const lastFullWebsiteAnalysisIso =
    store.jobs.find(
      (j) =>
        j.status === 'completed' &&
        (j.targetId === 'full_website_analysis' || j.reportRef === 'deep-full_website_analysis')
    )?.completedAtIso ??
    (store.latestDeepAnalysis?.workflowType === 'full_website_analysis'
      ? store.latestDeepAnalysis.generatedAtIso
      : null);

  const lastOk =
    store.jobs.find((j) => j.status === 'completed')?.completedAtIso ??
    cc.executionHistory.find((e) => e.status === 'completed')?.executedAtIso ??
    null;
  const lastFail =
    store.jobs.find((j) => j.status === 'failed')?.completedAtIso ??
    cc.executionHistory.find((e) => e.status === 'failed')?.executedAtIso ??
    null;

  const patternMap = new Map<string, { count: number; latestMessage: string }>();
  for (const job of store.jobs) {
    if (job.status !== 'failed') continue;
    const cat = job.lastFailureCategory || 'unknown';
    const prev = patternMap.get(cat);
    const msg = redactProviderText(job.errorMessage || 'Execution failed.', 180);
    if (!prev) {
      patternMap.set(cat, { count: 1, latestMessage: msg });
    } else {
      prev.count += 1;
    }
  }
  const recentFailurePatterns = Array.from(patternMap.entries())
    .map(([category, info]) => ({ category, count: info.count, latestMessage: info.latestMessage }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  const nextSched =
    store.schedules
      .filter((s) => s.enabled && !s.paused && s.nextDueAtIso)
      .sort((a, b) => Date.parse(a.nextDueAtIso || '') - Date.parse(b.nextDueAtIso || ''))[0] ??
    null;

  const engineHealth: AiOperationsSnapshot['metrics']['engineHealth'] = !runtime.pythonAvailable
    ? 'unavailable'
    : !runtime.cppScorerCompiled
      ? 'degraded'
      : 'healthy';

  const overallHealth: AiOperationsSnapshot['metrics']['overallHealth'] =
    !runtime.pythonAvailable ||
    statusCounts.FAILED > 0 ||
    statusCounts.NOT_IMPLEMENTED > 0 ||
    providerResilience.availability === 'unavailable'
      ? 'attention_required'
      : statusCounts.DEGRADED > 0 ||
          statusCounts.CONFIG_REQUIRED > 0 ||
          retryingJobs > 0 ||
          providerResilience.availability === 'degraded' ||
          providerResilience.availability === 'rate_limited' ||
          providerResilience.availability === 'timeout'
        ? 'degraded'
        : 'healthy';

  return {
    generatedAtIso: new Date().toISOString(),
    runtime,
    featureStatuses,
    statusCounts,
    metrics: {
      totalRegistered: featureStatuses.length,
      activeCount: statusCounts.ACTIVE,
      readyCount: statusCounts.READY,
      disabledCount: statusCounts.DISABLED,
      configRequiredCount: statusCounts.CONFIG_REQUIRED,
      degradedCount: statusCounts.DEGRADED,
      runningJobs,
      queuedJobs,
      retryingJobs,
      completedJobs,
      failedJobs,
      cancelledJobs,
      averageDurationMs,
      lastFullWebsiteAnalysisIso,
      latestSuccessfulAnalysisIso: lastOk,
      latestFailureIso: lastFail,
      nextScheduledJob: nextSched
        ? {
            id: nextSched.id,
            label: nextSched.label,
            nextDueAtIso: nextSched.nextDueAtIso,
            paused: nextSched.paused,
          }
        : null,
      overallHealth,
      engineHealth,
      schedulerLocked: isOperationsLocked(),
      recentFailurePatterns,
    },
    providerResilience: {
      provider: providerResilience.provider,
      configured: providerResilience.configured,
      availability: providerResilience.availability,
      primaryModel: process.env.GEMINI_PRIMARY_MODEL || 'gemini-3.5-flash-lite',
      fallbackModel: process.env.GEMINI_FALLBACK_MODEL || 'gemini-4-hydrogen',
      lastSuccessIso: providerResilience.lastSuccessIso,
      lastFailureIso: providerResilience.lastFailureIso,
      lastFailureCategory: providerResilience.lastFailureCategory,
      lastFailureMessage: providerResilience.lastFailureMessage,
      totalRecordedCalls: providerResilience.totalRecordedCalls,
      recentSucceeded: providerResilience.recentSucceeded,
      recentFailed: providerResilience.recentFailed,
      recentCancelled: providerResilience.recentCancelled,
      totalRetries: providerResilience.totalRetries,
      failureCategoryCounts: providerResilience.failureCategoryCounts as Record<string, number>,
      recentCalls: providerResilience.recentCalls.slice(0, 25).map((c) => ({
        id: c.id,
        atIso: c.atIso,
        provider: c.provider,
        model: c.model,
        operation: c.operation,
        durationMs: c.durationMs,
        retryCount: c.retryCount,
        status: c.status,
        category: c.category,
        statusCode: c.statusCode,
        safeError: c.safeError ? redactProviderText(c.safeError, 180) : null,
      })),
    },
    jobs: store.jobs.slice(0, 60),
    schedules: store.schedules,
    activityFeed: store.activityFeed.slice(0, 80),
    competitors: syncCompetitorProfilesWithAdvisor(store),
    latestDeepAnalysis: store.latestDeepAnalysis,
    unifiedRecommendations: buildUnifiedRecommendations(store.latestDeepAnalysis),
    limitationsNotice:
      'All metrics reflect real stored runs only. Competitor traffic, revenue, rankings, and backlinks are unavailable and never fabricated. AI cannot publish content, modify production pages, or send external messages without human approval.',
  };
}
