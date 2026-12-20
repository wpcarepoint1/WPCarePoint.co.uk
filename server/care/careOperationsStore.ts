import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateAndNormalizeAuditUrl } from '../audit/cwvSeoAudit.ts';
import type { AdvisorApprovalProposal } from '../../src/types/aiAdvisor.ts';
import type {
  CareActivityEventDoc,
  CareAiRecommendation,
  CareAutomationRunResult,
  CareBackupEvidenceSource,
  CareBackupRecordDoc,
  CareBackupStatus,
  CareBiAggregateMetrics,
  CareClientDoc,
  CareClientSubscriptionStatus,
  CareHealthStatus,
  CareIncidentDoc,
  CareIncidentStatus,
  CareIncidentType,
  CareMaintenanceChecklistItem,
  CareMaintenanceFrequency,
  CareMaintenanceTaskDoc,
  CareMaintenanceTaskStatus,
  CareMonitoringCheckRecord,
  CareOperationsStoreSnapshot,
  CareOperationsSummary,
  CarePlanConfig,
  CarePriority,
  CareReminderDoc,
  CareReportAudience,
  CareReportPeriod,
  CareReportScope,
  CareSecurityIssueDoc,
  CareSecurityIssueStatus,
  CareSecuritySeverity,
  CareServiceReportPayload,
  CareServiceReportSection,
  CareWebsiteDoc,
  CareWebsiteType,
} from '../../src/types/careOperations.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const CACHE_DIR = path.resolve(__dirname, '../.cache');
const STORE_FILE = path.join(CACHE_DIR, 'care-operations-store.json');
const STORE_VERSION = 1;

const MAX_CHECKS = 400;
const MAX_ACTIVITY = 400;
const MAX_REMINDERS = 250;
const STALE_HEALTH_CHECK_DAYS = 7;
const SSL_EXPIRING_SOON_DAYS = 21;

const SECURITY_NOTICE =
  'No recorded security issues does NOT mean a website is verified secure. This registry tracks known findings and manual reviews only; no intrusive scans are performed.';
const BACKUP_NOTICE =
  'Manually recorded or provider-reported backup entries are NOT equivalent to independently verified restore-tested backups. Never store credentials or private backup download tokens here.';
const MONITORING_NOTICE =
  'Safe read-only HTTP/HTTPS availability, status code, response time, redirect, and TLS certificate checks only. Unavailable monitoring is never treated as proof a website is offline.';

export const DEFAULT_CARE_PLANS: CarePlanConfig[] = [
  {
    id: 'plan-basic-care',
    label: 'Basic WordPress Care',
    description: 'Internal label for essential routine maintenance checks (not a pricing commitment).',
    defaultFrequency: 'monthly',
    defaultChecklist: [
      'Confirm site loads over HTTPS without visible errors',
      'Review backup record and verification status',
      'Check pending WordPress core, theme, and plugin updates',
    ],
    internalNote: 'Configurable internal workflow label only.',
    enabled: true,
  },
  {
    id: 'plan-standard-maintenance',
    label: 'Standard WordPress Maintenance',
    description: 'Internal label for regular routine checks, updates review, and uptime follow-up.',
    defaultFrequency: 'weekly',
    defaultChecklist: [
      'Confirm HTTPS availability and SSL expiry window',
      'Verify latest backup record evidence source',
      'Review pending plugin and theme updates in staging/maintenance window',
      'Check key contact and navigation flows manually',
    ],
    internalNote: 'Configurable internal workflow label only.',
    enabled: true,
  },
  {
    id: 'plan-advanced-care',
    label: 'Advanced WordPress Care',
    description: 'Internal label for higher-priority operational care and incident review.',
    defaultFrequency: 'weekly',
    defaultChecklist: [
      'Run safe read-only health & TLS check',
      'Audit open security issues and incident queue',
      'Confirm independent backup verification date',
      'Review update changelog and schedule manual human execution',
      'Prepare monthly delivery summary',
    ],
    internalNote: 'Configurable internal workflow label only.',
    enabled: true,
  },
  {
    id: 'plan-woocommerce',
    label: 'WooCommerce Maintenance',
    description: 'Internal label for WordPress stores requiring manual checkout and order-flow verification.',
    defaultFrequency: 'weekly',
    defaultChecklist: [
      'Confirm HTTPS and TLS certificate validity',
      'Verify independent database/files backup status',
      'Review WooCommerce/payment plugin notices before manual updates',
      'Manually check cart and checkout page availability',
    ],
    internalNote: 'Configurable internal workflow label only.',
    enabled: true,
  },
  {
    id: 'plan-custom',
    label: 'Custom Maintenance Plan',
    description: 'Internal label for bespoke maintenance checklists.',
    defaultFrequency: 'custom',
    defaultChecklist: [
      'Confirm agreed maintenance scope',
      'Record outcome and verification evidence',
    ],
    internalNote: 'Configurable internal workflow label only.',
    enabled: true,
  },
];

interface PersistedCareStore {
  version: number;
  plans: CarePlanConfig[];
  clients: CareClientDoc[];
  websites: CareWebsiteDoc[];
  checks: CareMonitoringCheckRecord[];
  tasks: CareMaintenanceTaskDoc[];
  backups: CareBackupRecordDoc[];
  securityIssues: CareSecurityIssueDoc[];
  incidents: CareIncidentDoc[];
  reminders: CareReminderDoc[];
  activityLog: CareActivityEventDoc[];
  lastAutomationRun: CareAutomationRunResult | null;
}

const VALID_SUB_STATUSES = new Set<CareClientSubscriptionStatus>([
  'active',
  'paused',
  'onboarding',
  'archived',
]);
const VALID_WEBSITE_TYPES = new Set<CareWebsiteType>([
  'wordpress_business',
  'woocommerce_store',
  'wordpress_blog',
  'landing_page',
  'other_wordpress',
]);
const VALID_PRIORITIES = new Set<CarePriority>(['low', 'medium', 'high', 'critical']);
const VALID_FREQUENCIES = new Set<CareMaintenanceFrequency>([
  'daily',
  'weekly',
  'monthly',
  'custom',
  'one_time',
  'manual',
]);
const VALID_TASK_STATUSES = new Set<CareMaintenanceTaskStatus>([
  'upcoming',
  'overdue',
  'in_progress',
  'completed',
  'cancelled',
  'rescheduled',
]);
const VALID_BACKUP_STATUSES = new Set<CareBackupStatus>([
  'Completed',
  'Verified',
  'Pending Verification',
  'Failed',
  'Not Configured',
  'Unknown',
]);
const VALID_BACKUP_SOURCES = new Set<CareBackupEvidenceSource>([
  'manual_record',
  'provider_reported',
  'independently_verified',
]);
const VALID_BACKUP_TYPES = new Set<CareBackupRecordDoc['backupType']>([
  'full',
  'database',
  'files',
  'provider_snapshot',
  'unknown',
]);
const VALID_SECURITY_SEVERITIES = new Set<CareSecuritySeverity>([
  'Informational',
  'Low',
  'Medium',
  'High',
  'Critical',
]);
const VALID_SECURITY_STATUSES = new Set<CareSecurityIssueStatus>([
  'open',
  'investigating',
  'mitigated',
  'resolved',
  'accepted_risk',
]);
const VALID_INCIDENT_TYPES = new Set<CareIncidentType>([
  'downtime',
  'slow_performance',
  'ssl_issue',
  'plugin_conflict',
  'security_alert',
  'backup_failure',
  'content_error',
  'other',
]);
const VALID_INCIDENT_STATUSES = new Set<CareIncidentStatus>([
  'New',
  'Investigating',
  'Waiting',
  'In Progress',
  'Resolved',
  'Closed',
]);

let automationLock = false;

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`;
}

export function redactSensitiveSecrets(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z0-9 ]*PRIVATE KEY-----/gi, '[REDACTED_PRIVATE_KEY]')
    .replace(/\b(Bearer\s+)[A-Za-z0-9._~+/=-]{8,}/gi, '$1[REDACTED_TOKEN]')
    .replace(/\b(sk|pk|api|token|secret|key|ghp|xoxb|AIza)[_-]?[A-Za-z0-9_-]{14,}/gi, '[REDACTED_SECRET]')
    .replace(/((?:password|passwd|pwd|secret|token|api[_-]?key|access[_-]?token|auth)\s*[:=]\s*)([^\s,;'"&]+)/gi, '$1[REDACTED]')
    .replace(/([?&](?:token|key|api_key|apikey|secret|password|sig|signature|auth)=)[^&\s]+/gi, '$1[REDACTED]')
    .trim();
}

function cleanText(raw: unknown, maxLen: number): string {
  if (typeof raw !== 'string') return '';
  return redactSensitiveSecrets(raw).slice(0, maxLen);
}

function isValidEmailAddress(email: string): boolean {
  if (!email) return true;
  if (email.length > 254) return false;
  return /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+$/.test(email);
}

export function normalizeWebsiteUrl(rawInput: string): {
  url: string;
  normalizedUrl: string;
  domain: string;
} {
  const parsed = validateAndNormalizeAuditUrl(String(rawInput || '').trim());
  const hostname = parsed.hostname.toLowerCase().replace(/\.$/, '');
  parsed.hash = '';
  const pathPart = parsed.pathname.replace(/\/+$/, '') || '';
  const normalizedHost = hostname.replace(/^www\./, '');
  const normalizedUrl = `${normalizedHost}${pathPart.toLowerCase()}`;
  const cleanUrl = `${parsed.protocol}//${hostname}${pathPart || '/'}${parsed.search || ''}`;

  return {
    url: cleanUrl,
    normalizedUrl,
    domain: normalizedHost,
  };
}

function emptyStore(): PersistedCareStore {
  return {
    version: STORE_VERSION,
    plans: DEFAULT_CARE_PLANS.map((p) => ({ ...p, defaultChecklist: [...p.defaultChecklist] })),
    clients: [],
    websites: [],
    checks: [],
    tasks: [],
    backups: [],
    securityIssues: [],
    incidents: [],
    reminders: [],
    activityLog: [],
    lastAutomationRun: null,
  };
}

function readRawStore(): PersistedCareStore {
  try {
    if (!fs.existsSync(STORE_FILE)) {
      return emptyStore();
    }
    const raw = fs.readFileSync(STORE_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<PersistedCareStore>;
    const defaults = emptyStore();
    return {
      version: STORE_VERSION,
      plans:
        Array.isArray(parsed.plans) && parsed.plans.length > 0
          ? parsed.plans
          : defaults.plans,
      clients: Array.isArray(parsed.clients) ? parsed.clients : [],
      websites: Array.isArray(parsed.websites) ? parsed.websites : [],
      checks: Array.isArray(parsed.checks) ? parsed.checks : [],
      tasks: Array.isArray(parsed.tasks) ? parsed.tasks : [],
      backups: Array.isArray(parsed.backups) ? parsed.backups : [],
      securityIssues: Array.isArray(parsed.securityIssues) ? parsed.securityIssues : [],
      incidents: Array.isArray(parsed.incidents) ? parsed.incidents : [],
      reminders: Array.isArray(parsed.reminders) ? parsed.reminders : [],
      activityLog: Array.isArray(parsed.activityLog) ? parsed.activityLog : [],
      lastAutomationRun: parsed.lastAutomationRun ?? null,
    };
  } catch {
    return emptyStore();
  }
}

function writeRawStore(store: PersistedCareStore): void {
  if (!fs.existsSync(CACHE_DIR)) {
    fs.mkdirSync(CACHE_DIR, { recursive: true, mode: 0o700 });
  }
  const tmpFile = `${STORE_FILE}.${process.pid}.${crypto.randomBytes(4).toString('hex')}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(store, null, 2), { encoding: 'utf8', mode: 0o600 });
  fs.renameSync(tmpFile, STORE_FILE);
  try {
    fs.chmodSync(STORE_FILE, 0o600);
  } catch {
    // Ignore chmod error on restricted filesystems
  }
}

function appendActivity(
  store: PersistedCareStore,
  event: Omit<CareActivityEventDoc, 'id' | 'atIso'>
): void {
  store.activityLog = [
    {
      id: makeId('care-act'),
      atIso: new Date().toISOString(),
      ...event,
      summary: redactSensitiveSecrets(event.summary).slice(0, 320),
      actor: redactSensitiveSecrets(event.actor).slice(0, 80) || 'Admin',
    },
    ...store.activityLog,
  ].slice(0, MAX_ACTIVITY);
}

function syncDynamicTaskOverdueStatuses(store: PersistedCareStore): void {
  const nowMs = Date.now();
  for (const task of store.tasks) {
    if (task.status === 'upcoming' || task.status === 'rescheduled') {
      const dueMs = Date.parse(task.dueDateIso);
      if (Number.isFinite(dueMs) && dueMs < nowMs) {
        task.status = 'overdue';
      }
    }
  }
}

function computeWebsiteHealthRollup(
  store: PersistedCareStore,
  website: CareWebsiteDoc
): CareHealthStatus {
  const activeIncidents = store.incidents.filter(
    (inc) => inc.websiteId === website.id && inc.status !== 'Resolved' && inc.status !== 'Closed'
  );
  if (
    activeIncidents.some(
      (i) => i.severity === 'Critical' || i.priority === 'critical' || i.type === 'downtime'
    )
  ) {
    return 'Critical';
  }
  const openCriticalSec = store.securityIssues.some(
    (s) =>
      s.websiteId === website.id &&
      (s.status === 'open' || s.status === 'investigating') &&
      s.severity === 'Critical'
  );
  if (openCriticalSec) return 'Critical';

  if (website.healthStatus === 'Critical') return 'Critical';

  const overdueTask = store.tasks.some(
    (t) => t.websiteId === website.id && t.status === 'overdue'
  );
  if (overdueTask) return 'Maintenance Due';

  if (
    website.healthStatus === 'Monitoring Unavailable' ||
    website.healthStatus === 'Needs Attention' ||
    website.healthStatus === 'Healthy'
  ) {
    if (activeIncidents.length > 0 && website.healthStatus === 'Healthy') {
      return 'Needs Attention';
    }
    return website.healthStatus;
  }

  return 'Not Yet Checked';
}

function parseIsoOrThrow(raw: unknown, fieldName: string): string {
  const str = String(raw || '').trim();
  if (!str) {
    throw new Error(`${fieldName} is required.`);
  }
  const ms = Date.parse(str);
  if (!Number.isFinite(ms)) {
    throw new Error(`${fieldName} must be a valid date/time.`);
  }
  return new Date(ms).toISOString();
}

function parseIsoDateOnly(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const ms = Date.parse(`${value}T00:00:00.000Z`);
  if (!Number.isFinite(ms)) return false;
  return new Date(ms).toISOString().slice(0, 10) === value;
}

export function escapeCareCsvCell(raw: unknown): string {
  const value = redactSensitiveSecrets(String(raw ?? ''));
  const formulaSafe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${formulaSafe.replace(/"/g, '""')}"`;
}

function buildMetrics(store: PersistedCareStore): CareBiAggregateMetrics {
  const activeClients = store.clients.filter((c) => !c.archived).length;
  const activeWebsitesList = store.websites.filter((w) => !w.archived);
  const archivedWebsites = store.websites.length - activeWebsitesList.length;

  let healthyWebsites = 0;
  let needsAttentionWebsites = 0;
  let criticalWebsites = 0;
  let monitoringUnavailableWebsites = 0;
  let notYetCheckedWebsites = 0;

  for (const w of activeWebsitesList) {
    const effective = computeWebsiteHealthRollup(store, w);
    if (effective === 'Healthy') healthyWebsites += 1;
    else if (effective === 'Needs Attention' || effective === 'Maintenance Due') needsAttentionWebsites += 1;
    else if (effective === 'Critical') criticalWebsites += 1;
    else if (effective === 'Monitoring Unavailable') monitoringUnavailableWebsites += 1;
    else notYetCheckedWebsites += 1;
  }

  const overdueTasks = store.tasks.filter((t) => t.status === 'overdue').length;
  const upcomingTasks = store.tasks.filter(
    (t) => t.status === 'upcoming' || t.status === 'rescheduled' || t.status === 'in_progress'
  ).length;
  const completedTasks = store.tasks.filter((t) => t.status === 'completed').length;

  const openIncidentsList = store.incidents.filter(
    (i) => i.status !== 'Resolved' && i.status !== 'Closed'
  );
  const criticalOrHighOpenIncidents = openIncidentsList.filter(
    (i) =>
      i.severity === 'Critical' ||
      i.severity === 'High' ||
      i.priority === 'critical' ||
      i.priority === 'high'
  ).length;

  const verifiedBackups = store.backups.filter(
    (b) => b.status === 'Verified' && b.evidenceSource === 'independently_verified'
  ).length;
  const pendingOrManualBackups = store.backups.filter(
    (b) =>
      b.status === 'Pending Verification' ||
      b.status === 'Unknown' ||
      b.status === 'Failed' ||
      b.evidenceSource !== 'independently_verified'
  ).length;

  const openSecurityIssues = store.securityIssues.filter(
    (s) => s.status === 'open' || s.status === 'investigating'
  ).length;

  const activeReminders = store.reminders.filter((r) => !r.acknowledged).length;

  const latestCheck = store.checks[0]?.checkedAtIso ?? null;

  return {
    activeClients,
    activeWebsites: activeWebsitesList.length,
    archivedWebsites,
    healthyWebsites,
    needsAttentionWebsites,
    criticalWebsites,
    monitoringUnavailableWebsites,
    notYetCheckedWebsites,
    overdueTasks,
    upcomingTasks,
    completedTasks,
    openIncidents: openIncidentsList.length,
    criticalOrHighOpenIncidents,
    verifiedBackups,
    pendingOrManualBackups,
    openSecurityIssues,
    activeReminders,
    lastAutomationRunAtIso: store.lastAutomationRun?.ranAtIso ?? null,
    lastHealthCheckAtIso: latestCheck,
  };
}

function buildSummary(store: PersistedCareStore): CareOperationsSummary {
  const activeWebsites = store.websites.filter((w) => !w.archived);
  const counts = new Map<CareHealthStatus, number>([
    ['Healthy', 0],
    ['Needs Attention', 0],
    ['Maintenance Due', 0],
    ['Critical', 0],
    ['Monitoring Unavailable', 0],
    ['Not Yet Checked', 0],
  ]);
  for (const w of activeWebsites) {
    const st = computeWebsiteHealthRollup(store, w);
    counts.set(st, (counts.get(st) || 0) + 1);
  }
  return {
    generatedAtIso: new Date().toISOString(),
    metrics: buildMetrics(store),
    statusBreakdown: Array.from(counts.entries()).map(([status, count]) => ({ status, count })),
    securityNotice: SECURITY_NOTICE,
    backupNotice: BACKUP_NOTICE,
    monitoringNotice: MONITORING_NOTICE,
  };
}

export function buildCareAiRecommendations(
  store: PersistedCareStore,
  existingProposals: AdvisorApprovalProposal[] = []
): CareAiRecommendation[] {
  const nowIso = new Date().toISOString();
  const nowMs = Date.now();
  const recs: CareAiRecommendation[] = [];

  const findQueued = (recId: string) => {
    const match = existingProposals.find((p) => {
      if (p.status === 'rejected' || p.status === 'dismissed' || p.status === 'completed') {
        return false;
      }
      const notes = (p.improvementDraft?.notes || '').toLowerCase();
      return notes.includes(recId.toLowerCase());
    });
    return { queued: Boolean(match), proposalId: match?.id ?? null };
  };

  const activeWebsites = store.websites.filter((w) => !w.archived);

  for (const w of activeWebsites) {
    // 1. Overdue maintenance
    const overdueCount = store.tasks.filter(
      (t) => t.websiteId === w.id && t.status === 'overdue'
    ).length;
    if (overdueCount > 0) {
      const id = `care-rec-overdue-${w.id}`;
      const q = findQueued(id);
      recs.push({
        id,
        websiteId: w.id,
        websiteName: w.name,
        title: `Review ${overdueCount} overdue maintenance task(s) for ${w.name}`,
        category: 'maintenance',
        priority: w.priority === 'critical' ? 'critical' : 'high',
        confidence: 'High',
        verifiedEvidence: [
          `${overdueCount} maintenance task(s) linked to ${w.domain} are past their scheduled due date.`,
          `Website priority label: ${w.priority}.`,
        ],
        aiInterpretation:
          'Deferred maintenance schedules increase the risk of unreviewed plugin updates and missed health anomalies.',
        suggestedAction:
          'Review the overdue checklist inside Maintenance Scheduler, execute approved manual checks, or reschedule with documented rationale.',
        dataFreshnessIso: nowIso,
        createdAtIso: nowIso,
        alreadyInQueue: q.queued,
        linkedProposalId: q.proposalId,
      });
    }

    // 2. Unverified or missing backups
    const siteBackups = store.backups.filter((b) => b.websiteId === w.id);
    const hasVerified = siteBackups.some(
      (b) => b.status === 'Verified' && b.evidenceSource === 'independently_verified'
    );
    if (!hasVerified) {
      const id = `care-rec-backup-${w.id}`;
      const q = findQueued(id);
      recs.push({
        id,
        websiteId: w.id,
        websiteName: w.name,
        title: `Confirm independent backup verification for ${w.name}`,
        category: 'backups',
        priority: 'high',
        confidence: 'High',
        verifiedEvidence: [
          siteBackups.length === 0
            ? `No backup records are currently logged for ${w.domain}.`
            : `${siteBackups.length} backup record(s) exist for ${w.domain}, none marked Independently Verified.`,
        ],
        aiInterpretation:
          'Manually recorded or provider-reported backup notes do not confirm that a site can actually be restored.',
        suggestedAction:
          'Schedule a manual human backup verification check and log the verified evidence date (without storing credentials or tokens).',
        dataFreshnessIso: siteBackups[0]?.backupDateIso ?? null,
        createdAtIso: nowIso,
        alreadyInQueue: q.queued,
        linkedProposalId: q.proposalId,
      });
    }

    // 3. Open security issues
    const openSec = store.securityIssues.filter(
      (s) =>
        s.websiteId === w.id && (s.status === 'open' || s.status === 'investigating')
    );
    if (openSec.length > 0) {
      const highestCrit = openSec.some((s) => s.severity === 'Critical' || s.severity === 'High');
      const id = `care-rec-sec-${w.id}`;
      const q = findQueued(id);
      recs.push({
        id,
        websiteId: w.id,
        websiteName: w.name,
        title: `Resolve ${openSec.length} open security finding(s) on ${w.name}`,
        category: 'security',
        priority: highestCrit ? 'critical' : 'high',
        confidence: 'High',
        verifiedEvidence: [
          `${openSec.length} open/investigating security issue(s) recorded for ${w.domain}.`,
          `Severities: ${openSec.map((s) => s.severity).join(', ')}.`,
        ],
        aiInterpretation:
          'Tracked security findings require documented manual review and remediation; automated changes are intentionally disabled.',
        suggestedAction:
          'Assign a manual remediation window, verify fix on staging or with client confirmation, and update issue status with notes.',
        dataFreshnessIso: openSec[0]?.updatedAtIso ?? nowIso,
        createdAtIso: nowIso,
        alreadyInQueue: q.queued,
        linkedProposalId: q.proposalId,
      });
    }

    // 4. Stale / unchecked health monitoring
    const lastMs = w.lastCheckedAtIso ? Date.parse(w.lastCheckedAtIso) : null;
    const isStale = lastMs === null || nowMs - lastMs > STALE_HEALTH_CHECK_DAYS * 86_400_000;
    if (w.monitoringEnabled && isStale) {
      const id = `care-rec-health-${w.id}`;
      const q = findQueued(id);
      recs.push({
        id,
        websiteId: w.id,
        websiteName: w.name,
        title:
          lastMs === null
            ? `Run initial safe health check for ${w.name}`
            : `Refresh stale health check for ${w.name}`,
        category: 'health_monitoring',
        priority: 'medium',
        confidence: 'High',
        verifiedEvidence: [
          lastMs === null
            ? `${w.domain} has not been checked yet.`
            : `Last check for ${w.domain} was ${w.lastCheckedAtIso}.`,
        ],
        aiInterpretation:
          'Periodic read-only HTTP/TLS checks surface expired certificates and redirect changes before clients report them.',
        suggestedAction:
          'Trigger a safe read-only HTTP/HTTPS and TLS expiry check inside Website Health Monitoring.',
        dataFreshnessIso: w.lastCheckedAtIso,
        createdAtIso: nowIso,
        alreadyInQueue: q.queued,
        linkedProposalId: q.proposalId,
      });
    }
  }

  // Global onboarding hint if no websites registered yet
  if (activeWebsites.length === 0) {
    const id = 'care-rec-register-first-site';
    const q = findQueued(id);
    recs.push({
      id,
      websiteId: null,
      websiteName: 'Operations Centre',
      title: 'Register your first maintenance client and WordPress website',
      category: 'maintenance',
      priority: 'medium',
      confidence: 'High',
      verifiedEvidence: ['Zero active maintenance websites are currently registered.'],
      aiInterpretation:
        'Operational health monitoring, maintenance schedules, backup logs, and client delivery reports require registered client/website records.',
      suggestedAction:
        'Create a client record and link its public WordPress URL inside Client & Website Registry.',
      dataFreshnessIso: nowIso,
      createdAtIso: nowIso,
      alreadyInQueue: q.queued,
      linkedProposalId: q.proposalId,
    });
  }

  return recs.slice(0, 20);
}

export function getCareBiAggregateMetrics(): CareBiAggregateMetrics {
  const store = readRawStore();
  syncDynamicTaskOverdueStatuses(store);
  return buildMetrics(store);
}

export function getCareOperationsSnapshot(
  existingProposals: AdvisorApprovalProposal[] = []
): CareOperationsStoreSnapshot {
  const store = readRawStore();
  syncDynamicTaskOverdueStatuses(store);
  const summary = buildSummary(store);
  const recommendations = buildCareAiRecommendations(store, existingProposals);
  return {
    ...store,
    websites: store.websites.map((w) => ({
      ...w,
      healthStatus: w.archived ? w.healthStatus : computeWebsiteHealthRollup(store, w),
    })),
    summary,
    recommendations,
  };
}

export function getCareWebsiteById(websiteId: string): CareWebsiteDoc | null {
  const store = readRawStore();
  return store.websites.find((w) => w.id === websiteId) ?? null;
}

/* ============================================================================
 * Plans Configuration
 * ========================================================================== */

export function updateCarePlans(
  plansInput: unknown[],
  actor: string
): CarePlanConfig[] {
  if (!Array.isArray(plansInput) || plansInput.length === 0) {
    throw new Error('At least one maintenance plan configuration is required.');
  }
  const store = readRawStore();
  const nextPlans: CarePlanConfig[] = plansInput.slice(0, 12).map((raw, idx) => {
    const obj = (raw || {}) as Record<string, unknown>;
    const label = cleanText(obj.label, 80);
    if (label.length < 2) {
      throw new Error(`Plan #${idx + 1} label must be at least 2 characters.`);
    }
    const idRaw = cleanText(obj.id, 60).toLowerCase().replace(/[^a-z0-9-]+/g, '-');
    const freq = VALID_FREQUENCIES.has(obj.defaultFrequency as CareMaintenanceFrequency)
      ? (obj.defaultFrequency as CareMaintenanceFrequency)
      : 'monthly';
    const checklist = Array.isArray(obj.defaultChecklist)
      ? obj.defaultChecklist
          .map((c) => cleanText(c, 160))
          .filter(Boolean)
          .slice(0, 20)
      : [];
    return {
      id: idRaw || `plan-custom-${idx + 1}`,
      label,
      description: cleanText(obj.description, 260),
      defaultFrequency: freq,
      defaultChecklist: checklist,
      internalNote: cleanText(obj.internalNote, 260),
      enabled: obj.enabled !== false,
    };
  });
  store.plans = nextPlans;
  appendActivity(store, {
    actor,
    entityType: 'plan',
    entityId: 'plans',
    clientId: null,
    websiteId: null,
    action: 'updated',
    summary: `Updated ${nextPlans.length} internal maintenance plan template(s).`,
    internalOnly: true,
  });
  writeRawStore(store);
  return nextPlans;
}

/* ============================================================================
 * Clients CRUD & Archive
 * ========================================================================== */

export function createCareClient(
  input: Record<string, unknown>,
  actor: string
): CareClientDoc {
  const name = cleanText(input.name, 120);
  if (name.length < 2) {
    throw new Error('Client name is required (minimum 2 characters).');
  }
  const email = cleanText(input.primaryContactEmail, 254).toLowerCase();
  if (email && !isValidEmailAddress(email)) {
    throw new Error('Primary contact email address is invalid.');
  }
  const statusRaw = String(input.subscriptionStatus || 'active');
  const subscriptionStatus = VALID_SUB_STATUSES.has(statusRaw as CareClientSubscriptionStatus)
    ? (statusRaw as CareClientSubscriptionStatus)
    : 'active';

  const store = readRawStore();
  const planId = cleanText(input.maintenancePlanId, 60) || store.plans[0]?.id || 'plan-basic-care';
  const nowIso = new Date().toISOString();
  const client: CareClientDoc = {
    id: makeId('client'),
    name,
    companyName: cleanText(input.companyName, 140),
    primaryContactName: cleanText(input.primaryContactName, 120),
    primaryContactEmail: email,
    subscriptionStatus,
    maintenancePlanId: planId,
    internalNotes: cleanText(input.internalNotes, 1200),
    archived: subscriptionStatus === 'archived',
    archivedAtIso: subscriptionStatus === 'archived' ? nowIso : null,
    createdAtIso: nowIso,
    updatedAtIso: nowIso,
  };
  store.clients = [client, ...store.clients];
  appendActivity(store, {
    actor,
    entityType: 'client',
    entityId: client.id,
    clientId: client.id,
    websiteId: null,
    action: 'created',
    summary: `Registered maintenance client "${client.name}".`,
    internalOnly: true,
  });
  writeRawStore(store);
  return client;
}

export function updateCareClient(
  id: string,
  input: Record<string, unknown>,
  actor: string
): CareClientDoc {
  const store = readRawStore();
  const client = store.clients.find((c) => c.id === id);
  if (!client) {
    throw new Error('Client record not found.');
  }
  if (input.name !== undefined) {
    const name = cleanText(input.name, 120);
    if (name.length < 2) throw new Error('Client name must be at least 2 characters.');
    client.name = name;
  }
  if (input.companyName !== undefined) client.companyName = cleanText(input.companyName, 140);
  if (input.primaryContactName !== undefined) {
    client.primaryContactName = cleanText(input.primaryContactName, 120);
  }
  if (input.primaryContactEmail !== undefined) {
    const email = cleanText(input.primaryContactEmail, 254).toLowerCase();
    if (email && !isValidEmailAddress(email)) {
      throw new Error('Primary contact email address is invalid.');
    }
    client.primaryContactEmail = email;
  }
  if (input.subscriptionStatus !== undefined) {
    const statusRaw = String(input.subscriptionStatus);
    if (!VALID_SUB_STATUSES.has(statusRaw as CareClientSubscriptionStatus)) {
      throw new Error('Invalid subscription status.');
    }
    client.subscriptionStatus = statusRaw as CareClientSubscriptionStatus;
    if (statusRaw === 'archived' && !client.archived) {
      client.archived = true;
      client.archivedAtIso = new Date().toISOString();
    } else if (statusRaw !== 'archived' && client.archived) {
      client.archived = false;
      client.archivedAtIso = null;
    }
  }
  if (input.maintenancePlanId !== undefined) {
    client.maintenancePlanId = cleanText(input.maintenancePlanId, 60) || client.maintenancePlanId;
  }
  if (input.internalNotes !== undefined) {
    client.internalNotes = cleanText(input.internalNotes, 1200);
  }
  client.updatedAtIso = new Date().toISOString();
  appendActivity(store, {
    actor,
    entityType: 'client',
    entityId: client.id,
    clientId: client.id,
    websiteId: null,
    action: 'updated',
    summary: `Updated client record "${client.name}".`,
    internalOnly: true,
  });
  writeRawStore(store);
  return client;
}

export function archiveCareClient(
  id: string,
  archived: boolean,
  actor: string
): CareClientDoc {
  const store = readRawStore();
  const client = store.clients.find((c) => c.id === id);
  if (!client) throw new Error('Client record not found.');
  client.archived = archived;
  client.subscriptionStatus = archived ? 'archived' : 'active';
  client.archivedAtIso = archived ? new Date().toISOString() : null;
  client.updatedAtIso = new Date().toISOString();
  appendActivity(store, {
    actor,
    entityType: 'client',
    entityId: client.id,
    clientId: client.id,
    websiteId: null,
    action: archived ? 'archived' : 'restored',
    summary: `${archived ? 'Archived' : 'Restored'} client "${client.name}" (history preserved).`,
    internalOnly: true,
  });
  writeRawStore(store);
  return client;
}

/* ============================================================================
 * Websites CRUD, Duplicate Protection & Archive
 * ========================================================================== */

export function createCareWebsite(
  input: Record<string, unknown>,
  actor: string
): CareWebsiteDoc {
  const store = readRawStore();
  const clientId = cleanText(input.clientId, 80);
  const client = store.clients.find((c) => c.id === clientId);
  if (!client) {
    throw new Error('Explicitly selected client record does not exist.');
  }
  const name = cleanText(input.name, 120);
  if (name.length < 2) {
    throw new Error('Website name is required (minimum 2 characters).');
  }
  const { url, normalizedUrl, domain } = normalizeWebsiteUrl(String(input.url || ''));
  const duplicate = store.websites.find(
    (w) => !w.archived && w.normalizedUrl === normalizedUrl
  );
  if (duplicate) {
    throw new Error(
      `DUPLICATE_WEBSITE: A website with normalized URL "${normalizedUrl}" is already registered ("${duplicate.name}").`
    );
  }
  const typeRaw = String(input.websiteType || 'wordpress_business');
  const websiteType = VALID_WEBSITE_TYPES.has(typeRaw as CareWebsiteType)
    ? (typeRaw as CareWebsiteType)
    : 'wordpress_business';
  const prioRaw = String(input.priority || 'medium');
  const priority = VALID_PRIORITIES.has(prioRaw as CarePriority)
    ? (prioRaw as CarePriority)
    : 'medium';
  const planId =
    cleanText(input.maintenancePlanId, 60) || client.maintenancePlanId || 'plan-basic-care';
  const nowIso = new Date().toISOString();

  const website: CareWebsiteDoc = {
    id: makeId('site'),
    clientId: client.id,
    name,
    url,
    normalizedUrl,
    domain,
    websiteType,
    maintenancePlanId: planId,
    hostingProvider: cleanText(input.hostingProvider, 100),
    monitoringEnabled: input.monitoringEnabled !== false,
    priority,
    wordpressVersionNote: cleanText(input.wordpressVersionNote, 60),
    phpVersionNote: cleanText(input.phpVersionNote, 60),
    internalNotes: cleanText(input.internalNotes, 1200),
    archived: false,
    archivedAtIso: null,
    healthStatus: 'Not Yet Checked',
    lastCheckedAtIso: null,
    lastHttpStatus: null,
    lastResponseTimeMs: null,
    lastSslValid: null,
    lastSslExpiresAtIso: null,
    lastSslDaysRemaining: null,
    lastCheckErrorClass: 'none',
    lastCheckNote: 'No safe read-only health check executed yet.',
    createdAtIso: nowIso,
    updatedAtIso: nowIso,
  };
  store.websites = [website, ...store.websites];
  appendActivity(store, {
    actor,
    entityType: 'website',
    entityId: website.id,
    clientId: client.id,
    websiteId: website.id,
    action: 'created',
    summary: `Registered website "${website.name}" (${website.domain}) under client "${client.name}".`,
    internalOnly: false,
  });
  writeRawStore(store);
  return website;
}

export function updateCareWebsite(
  id: string,
  input: Record<string, unknown>,
  actor: string
): CareWebsiteDoc {
  const store = readRawStore();
  const site = store.websites.find((w) => w.id === id);
  if (!site) throw new Error('Website record not found.');

  if (input.clientId !== undefined) {
    const cid = cleanText(input.clientId, 80);
    if (!store.clients.some((c) => c.id === cid)) {
      throw new Error('Selected client record does not exist.');
    }
    site.clientId = cid;
  }
  if (input.name !== undefined) {
    const name = cleanText(input.name, 120);
    if (name.length < 2) throw new Error('Website name must be at least 2 characters.');
    site.name = name;
  }
  if (input.url !== undefined) {
    const { url, normalizedUrl, domain } = normalizeWebsiteUrl(String(input.url));
    const duplicate = store.websites.find(
      (w) => w.id !== site.id && !w.archived && w.normalizedUrl === normalizedUrl
    );
    if (duplicate) {
      throw new Error(
        `DUPLICATE_WEBSITE: Another active website already uses "${normalizedUrl}" ("${duplicate.name}").`
      );
    }
    site.url = url;
    site.normalizedUrl = normalizedUrl;
    site.domain = domain;
  }
  if (input.websiteType !== undefined && VALID_WEBSITE_TYPES.has(input.websiteType as CareWebsiteType)) {
    site.websiteType = input.websiteType as CareWebsiteType;
  }
  if (input.maintenancePlanId !== undefined) {
    site.maintenancePlanId = cleanText(input.maintenancePlanId, 60) || site.maintenancePlanId;
  }
  if (input.hostingProvider !== undefined) {
    site.hostingProvider = cleanText(input.hostingProvider, 100);
  }
  if (input.monitoringEnabled !== undefined) {
    site.monitoringEnabled = Boolean(input.monitoringEnabled);
  }
  if (input.priority !== undefined && VALID_PRIORITIES.has(input.priority as CarePriority)) {
    site.priority = input.priority as CarePriority;
  }
  if (input.wordpressVersionNote !== undefined) {
    site.wordpressVersionNote = cleanText(input.wordpressVersionNote, 60);
  }
  if (input.phpVersionNote !== undefined) {
    site.phpVersionNote = cleanText(input.phpVersionNote, 60);
  }
  if (input.internalNotes !== undefined) {
    site.internalNotes = cleanText(input.internalNotes, 1200);
  }
  site.updatedAtIso = new Date().toISOString();
  appendActivity(store, {
    actor,
    entityType: 'website',
    entityId: site.id,
    clientId: site.clientId,
    websiteId: site.id,
    action: 'updated',
    summary: `Updated website record "${site.name}" (${site.domain}).`,
    internalOnly: true,
  });
  writeRawStore(store);
  return site;
}

export function archiveCareWebsite(
  id: string,
  archived: boolean,
  actor: string
): CareWebsiteDoc {
  const store = readRawStore();
  const site = store.websites.find((w) => w.id === id);
  if (!site) throw new Error('Website record not found.');
  site.archived = archived;
  site.archivedAtIso = archived ? new Date().toISOString() : null;
  site.updatedAtIso = new Date().toISOString();
  appendActivity(store, {
    actor,
    entityType: 'website',
    entityId: site.id,
    clientId: site.clientId,
    websiteId: site.id,
    action: archived ? 'archived' : 'restored',
    summary: `${archived ? 'Archived' : 'Restored'} website "${site.name}" (history preserved).`,
    internalOnly: true,
  });
  writeRawStore(store);
  return site;
}

export function recordCareMonitoringCheck(
  record: CareMonitoringCheckRecord,
  actor: string
): CareMonitoringCheckRecord {
  const store = readRawStore();
  const site = store.websites.find((w) => w.id === record.websiteId);
  if (!site) throw new Error('Website record not found.');

  store.checks = [record, ...store.checks].slice(0, MAX_CHECKS);
  site.healthStatus = record.result;
  site.lastCheckedAtIso = record.checkedAtIso;
  site.lastHttpStatus = record.statusCode;
  site.lastResponseTimeMs = record.responseTimeMs;
  site.lastSslValid = record.sslValid;
  site.lastSslExpiresAtIso = record.sslExpiresAtIso;
  site.lastSslDaysRemaining = record.sslDaysRemaining;
  site.lastCheckErrorClass = record.errorClassification;
  site.lastCheckNote = record.consistencyNote.slice(0, 260);
  site.updatedAtIso = new Date().toISOString();

  appendActivity(store, {
    actor,
    entityType: 'health_check',
    entityId: record.id,
    clientId: site.clientId,
    websiteId: site.id,
    action: 'checked',
    summary: `Read-only check on "${site.domain}": ${record.result}${record.statusCode ? ` (HTTP ${record.statusCode})` : ''}.`,
    internalOnly: false,
  });
  writeRawStore(store);
  return record;
}

/* ============================================================================
 * Maintenance Tasks & Scheduler
 * ========================================================================== */

export function createCareMaintenanceTask(
  input: Record<string, unknown>,
  actor: string
): CareMaintenanceTaskDoc {
  const store = readRawStore();
  const websiteId = cleanText(input.websiteId, 80);
  const site = store.websites.find((w) => w.id === websiteId);
  if (!site) throw new Error('Selected website record does not exist.');

  const title = cleanText(input.title, 140);
  if (title.length < 3) throw new Error('Task title is required (minimum 3 characters).');
  const dueDateIso = parseIsoOrThrow(input.dueDateIso, 'Due date');
  const frequency = VALID_FREQUENCIES.has(input.frequency as CareMaintenanceFrequency)
    ? (input.frequency as CareMaintenanceFrequency)
    : 'monthly';
  const priority = VALID_PRIORITIES.has(input.priority as CarePriority)
    ? (input.priority as CarePriority)
    : site.priority;

  const customIntervalDays =
    frequency === 'custom' && typeof input.customIntervalDays === 'number' && input.customIntervalDays >= 1
      ? Math.min(365, Math.round(input.customIntervalDays))
      : null;

  const plan = store.plans.find((p) => p.id === (cleanText(input.planId, 60) || site.maintenancePlanId));
  const rawChecklist = Array.isArray(input.checklist)
    ? input.checklist
    : plan?.defaultChecklist ?? [];
  const checklist: CareMaintenanceChecklistItem[] = rawChecklist
    .map((entry, idx) => {
      if (typeof entry === 'string') {
        const label = cleanText(entry, 160);
        return label
          ? { id: `chk-${idx + 1}-${crypto.randomBytes(2).toString('hex')}`, label, completed: false, completedAtIso: null, note: '' }
          : null;
      }
      const obj = (entry || {}) as Record<string, unknown>;
      const label = cleanText(obj.label, 160);
      if (!label) return null;
      return {
        id: cleanText(obj.id, 40) || `chk-${idx + 1}-${crypto.randomBytes(2).toString('hex')}`,
        label,
        completed: Boolean(obj.completed),
        completedAtIso: obj.completed ? new Date().toISOString() : null,
        note: cleanText(obj.note, 200),
      };
    })
    .filter((x): x is CareMaintenanceChecklistItem => x !== null)
    .slice(0, 25);

  const dueMs = Date.parse(dueDateIso);
  const initialStatus: CareMaintenanceTaskStatus = dueMs < Date.now() ? 'overdue' : 'upcoming';
  const nowIso = new Date().toISOString();

  const task: CareMaintenanceTaskDoc = {
    id: makeId('task'),
    websiteId: site.id,
    clientId: site.clientId,
    planId: plan?.id ?? site.maintenancePlanId,
    title,
    description: cleanText(input.description, 800),
    frequency,
    customIntervalDays,
    dueDateIso,
    status: initialStatus,
    priority,
    assignedAdmin: cleanText(input.assignedAdmin, 80) || actor,
    checklist,
    internalNotes: cleanText(input.internalNotes, 1000),
    clientVisibleSummary: cleanText(input.clientVisibleSummary, 400),
    completedAtIso: null,
    completedBy: null,
    rescheduledFromIso: null,
    createdAtIso: nowIso,
    updatedAtIso: nowIso,
  };
  store.tasks = [task, ...store.tasks];
  appendActivity(store, {
    actor,
    entityType: 'task',
    entityId: task.id,
    clientId: site.clientId,
    websiteId: site.id,
    action: 'scheduled',
    summary: `Scheduled maintenance task "${task.title}" (${frequency}) for ${site.domain}.`,
    internalOnly: false,
  });
  writeRawStore(store);
  return task;
}

export function updateCareMaintenanceTask(
  id: string,
  input: Record<string, unknown>,
  actor: string
): CareMaintenanceTaskDoc {
  const store = readRawStore();
  const task = store.tasks.find((t) => t.id === id);
  if (!task) throw new Error('Maintenance task not found.');

  if (input.title !== undefined) {
    const title = cleanText(input.title, 140);
    if (title.length < 3) throw new Error('Task title must be at least 3 characters.');
    task.title = title;
  }
  if (input.description !== undefined) task.description = cleanText(input.description, 800);
  if (input.priority !== undefined && VALID_PRIORITIES.has(input.priority as CarePriority)) {
    task.priority = input.priority as CarePriority;
  }
  if (input.status !== undefined && VALID_TASK_STATUSES.has(input.status as CareMaintenanceTaskStatus)) {
    task.status = input.status as CareMaintenanceTaskStatus;
    if (task.status === 'completed' && !task.completedAtIso) {
      task.completedAtIso = new Date().toISOString();
      task.completedBy = actor;
    }
  }
  if (input.assignedAdmin !== undefined) task.assignedAdmin = cleanText(input.assignedAdmin, 80);
  if (input.internalNotes !== undefined) task.internalNotes = cleanText(input.internalNotes, 1000);
  if (input.clientVisibleSummary !== undefined) {
    task.clientVisibleSummary = cleanText(input.clientVisibleSummary, 400);
  }
  if (Array.isArray(input.checklist)) {
    task.checklist = input.checklist
      .map((entry, idx) => {
        const obj = (entry || {}) as Record<string, unknown>;
        const label = cleanText(obj.label, 160);
        if (!label) return null;
        const done = Boolean(obj.completed);
        return {
          id: cleanText(obj.id, 40) || `chk-${idx + 1}`,
          label,
          completed: done,
          completedAtIso: done
            ? (typeof obj.completedAtIso === 'string' ? obj.completedAtIso : new Date().toISOString())
            : null,
          note: cleanText(obj.note, 200),
        };
      })
      .filter((x): x is CareMaintenanceChecklistItem => x !== null)
      .slice(0, 25);
  }
  task.updatedAtIso = new Date().toISOString();
  appendActivity(store, {
    actor,
    entityType: 'task',
    entityId: task.id,
    clientId: task.clientId,
    websiteId: task.websiteId,
    action: 'updated',
    summary: `Updated maintenance task "${task.title}" (status: ${task.status}).`,
    internalOnly: true,
  });
  writeRawStore(store);
  return task;
}

export function completeCareMaintenanceTask(
  id: string,
  note: string,
  actor: string
): CareMaintenanceTaskDoc {
  const store = readRawStore();
  const task = store.tasks.find((t) => t.id === id);
  if (!task) throw new Error('Maintenance task not found.');
  const nowIso = new Date().toISOString();
  task.status = 'completed';
  task.completedAtIso = nowIso;
  task.completedBy = actor;
  task.checklist = task.checklist.map((item) => ({
    ...item,
    completed: true,
    completedAtIso: item.completedAtIso ?? nowIso,
  }));
  const cleanedNote = cleanText(note, 400);
  if (cleanedNote) {
    task.clientVisibleSummary = cleanedNote;
  }
  task.updatedAtIso = nowIso;
  appendActivity(store, {
    actor,
    entityType: 'task',
    entityId: task.id,
    clientId: task.clientId,
    websiteId: task.websiteId,
    action: 'completed',
    summary: `Completed maintenance task "${task.title}" (human verified).`,
    internalOnly: false,
  });
  writeRawStore(store);
  return task;
}

export function rescheduleCareMaintenanceTask(
  id: string,
  newDueDateIso: unknown,
  reason: string,
  actor: string
): CareMaintenanceTaskDoc {
  const store = readRawStore();
  const task = store.tasks.find((t) => t.id === id);
  if (!task) throw new Error('Maintenance task not found.');
  const parsedDue = parseIsoOrThrow(newDueDateIso, 'New due date');
  task.rescheduledFromIso = task.dueDateIso;
  task.dueDateIso = parsedDue;
  task.status = Date.parse(parsedDue) < Date.now() ? 'overdue' : 'rescheduled';
  const cleanReason = cleanText(reason, 280);
  if (cleanReason) {
    task.internalNotes = [task.internalNotes, `Rescheduled: ${cleanReason}`]
      .filter(Boolean)
      .join(' | ')
      .slice(0, 1000);
  }
  task.updatedAtIso = new Date().toISOString();
  appendActivity(store, {
    actor,
    entityType: 'task',
    entityId: task.id,
    clientId: task.clientId,
    websiteId: task.websiteId,
    action: 'rescheduled',
    summary: `Rescheduled maintenance task "${task.title}" to ${parsedDue.slice(0, 10)}.`,
    internalOnly: true,
  });
  writeRawStore(store);
  return task;
}

/* ============================================================================
 * Backups & Security Issues
 * ========================================================================== */

export function createCareBackupRecord(
  input: Record<string, unknown>,
  actor: string
): CareBackupRecordDoc {
  const store = readRawStore();
  const websiteId = cleanText(input.websiteId, 80);
  const site = store.websites.find((w) => w.id === websiteId);
  if (!site) throw new Error('Selected website record does not exist.');

  const statusRaw = String(input.status || 'Pending Verification');
  if (!VALID_BACKUP_STATUSES.has(statusRaw as CareBackupStatus)) {
    throw new Error('Invalid backup status.');
  }
  const sourceRaw = String(input.evidenceSource || 'manual_record');
  if (!VALID_BACKUP_SOURCES.has(sourceRaw as CareBackupEvidenceSource)) {
    throw new Error('Invalid backup evidence source.');
  }
  const status = statusRaw as CareBackupStatus;
  const evidenceSource = sourceRaw as CareBackupEvidenceSource;

  // Enforce honest distinction: cannot mark Verified without independent verification
  if (status === 'Verified' && evidenceSource !== 'independently_verified') {
    throw new Error(
      'Backup status "Verified" requires evidenceSource "independently_verified". Manually recorded or provider-reported entries should use "Completed" or "Pending Verification".'
    );
  }

  const backupTypeRaw = String(input.backupType || 'full');
  const backupType = VALID_BACKUP_TYPES.has(backupTypeRaw as CareBackupRecordDoc['backupType'])
    ? (backupTypeRaw as CareBackupRecordDoc['backupType'])
    : 'full';

  const backupDateIso = parseIsoOrThrow(input.backupDateIso, 'Backup date');
  const nowIso = new Date().toISOString();

  const record: CareBackupRecordDoc = {
    id: makeId('bkp'),
    websiteId: site.id,
    clientId: site.clientId,
    recordedAtIso: nowIso,
    backupDateIso,
    status,
    evidenceSource,
    storageLocationRef: cleanText(input.storageLocationRef, 180),
    backupType,
    verifiedBy: status === 'Verified' ? actor : null,
    verifiedAtIso: status === 'Verified' ? nowIso : null,
    internalNotes: cleanText(input.internalNotes, 800),
    clientVisibleNote: cleanText(input.clientVisibleNote, 320),
    createdAtIso: nowIso,
    updatedAtIso: nowIso,
  };

  store.backups = [record, ...store.backups];
  appendActivity(store, {
    actor,
    entityType: 'backup',
    entityId: record.id,
    clientId: site.clientId,
    websiteId: site.id,
    action: 'recorded',
    summary: `Recorded backup (${record.status}, ${record.evidenceSource}) for ${site.domain}.`,
    internalOnly: false,
  });
  writeRawStore(store);
  return record;
}

export function updateCareBackupRecord(
  id: string,
  input: Record<string, unknown>,
  actor: string
): CareBackupRecordDoc {
  const store = readRawStore();
  const record = store.backups.find((b) => b.id === id);
  if (!record) throw new Error('Backup record not found.');

  const nextStatus =
    input.status !== undefined && VALID_BACKUP_STATUSES.has(input.status as CareBackupStatus)
      ? (input.status as CareBackupStatus)
      : record.status;
  const nextSource =
    input.evidenceSource !== undefined &&
    VALID_BACKUP_SOURCES.has(input.evidenceSource as CareBackupEvidenceSource)
      ? (input.evidenceSource as CareBackupEvidenceSource)
      : record.evidenceSource;

  if (nextStatus === 'Verified' && nextSource !== 'independently_verified') {
    throw new Error(
      'Backup status "Verified" requires evidenceSource "independently_verified".'
    );
  }
  record.status = nextStatus;
  record.evidenceSource = nextSource;
  if (nextStatus === 'Verified' && !record.verifiedAtIso) {
    record.verifiedAtIso = new Date().toISOString();
    record.verifiedBy = actor;
  }
  if (input.storageLocationRef !== undefined) {
    record.storageLocationRef = cleanText(input.storageLocationRef, 180);
  }
  if (input.internalNotes !== undefined) {
    record.internalNotes = cleanText(input.internalNotes, 800);
  }
  if (input.clientVisibleNote !== undefined) {
    record.clientVisibleNote = cleanText(input.clientVisibleNote, 320);
  }
  record.updatedAtIso = new Date().toISOString();
  appendActivity(store, {
    actor,
    entityType: 'backup',
    entityId: record.id,
    clientId: record.clientId,
    websiteId: record.websiteId,
    action: 'updated',
    summary: `Updated backup record status to "${record.status}" (${record.evidenceSource}).`,
    internalOnly: false,
  });
  writeRawStore(store);
  return record;
}

export function createCareSecurityIssue(
  input: Record<string, unknown>,
  actor: string
): CareSecurityIssueDoc {
  const store = readRawStore();
  const websiteId = cleanText(input.websiteId, 80);
  const site = store.websites.find((w) => w.id === websiteId);
  if (!site) throw new Error('Selected website record does not exist.');

  const title = cleanText(input.title, 140);
  if (title.length < 3) throw new Error('Security issue title is required.');
  const sevRaw = String(input.severity || 'Medium');
  if (!VALID_SECURITY_SEVERITIES.has(sevRaw as CareSecuritySeverity)) {
    throw new Error('Invalid security severity.');
  }
  const stRaw = String(input.status || 'open');
  const status = VALID_SECURITY_STATUSES.has(stRaw as CareSecurityIssueStatus)
    ? (stRaw as CareSecurityIssueStatus)
    : 'open';
  const nowIso = new Date().toISOString();
  const issue: CareSecurityIssueDoc = {
    id: makeId('sec'),
    websiteId: site.id,
    clientId: site.clientId,
    title,
    severity: sevRaw as CareSecuritySeverity,
    status,
    description: cleanText(input.description, 1000),
    remediationNote: cleanText(input.remediationNote, 800),
    evidenceSource: cleanText(input.evidenceSource, 140) || 'Manual review',
    detectedAtIso: nowIso,
    resolvedAtIso: status === 'resolved' ? nowIso : null,
    internalNotes: cleanText(input.internalNotes, 1000),
    createdAtIso: nowIso,
    updatedAtIso: nowIso,
  };
  store.securityIssues = [issue, ...store.securityIssues];
  appendActivity(store, {
    actor,
    entityType: 'security_issue',
    entityId: issue.id,
    clientId: site.clientId,
    websiteId: site.id,
    action: 'logged',
    summary: `Logged ${issue.severity} security issue "${issue.title}" for ${site.domain}.`,
    internalOnly: true,
  });
  writeRawStore(store);
  return issue;
}

export function updateCareSecurityIssue(
  id: string,
  input: Record<string, unknown>,
  actor: string
): CareSecurityIssueDoc {
  const store = readRawStore();
  const issue = store.securityIssues.find((s) => s.id === id);
  if (!issue) throw new Error('Security issue record not found.');

  if (input.title !== undefined) {
    const title = cleanText(input.title, 140);
    if (title.length < 3) throw new Error('Security issue title must be at least 3 characters.');
    issue.title = title;
  }
  if (input.severity !== undefined && VALID_SECURITY_SEVERITIES.has(input.severity as CareSecuritySeverity)) {
    issue.severity = input.severity as CareSecuritySeverity;
  }
  if (input.status !== undefined && VALID_SECURITY_STATUSES.has(input.status as CareSecurityIssueStatus)) {
    issue.status = input.status as CareSecurityIssueStatus;
    if (issue.status === 'resolved' && !issue.resolvedAtIso) {
      issue.resolvedAtIso = new Date().toISOString();
    }
  }
  if (input.description !== undefined) issue.description = cleanText(input.description, 1000);
  if (input.remediationNote !== undefined) issue.remediationNote = cleanText(input.remediationNote, 800);
  if (input.internalNotes !== undefined) issue.internalNotes = cleanText(input.internalNotes, 1000);
  issue.updatedAtIso = new Date().toISOString();
  appendActivity(store, {
    actor,
    entityType: 'security_issue',
    entityId: issue.id,
    clientId: issue.clientId,
    websiteId: issue.websiteId,
    action: 'updated',
    summary: `Updated security issue "${issue.title}" (${issue.severity}, ${issue.status}).`,
    internalOnly: true,
  });
  writeRawStore(store);
  return issue;
}

/* ============================================================================
 * Incidents & Issue Management
 * ========================================================================== */

export function createCareIncident(
  input: Record<string, unknown>,
  actor: string
): CareIncidentDoc {
  const store = readRawStore();
  const websiteId = cleanText(input.websiteId, 80);
  const site = store.websites.find((w) => w.id === websiteId);
  if (!site) throw new Error('Selected website record does not exist.');

  const title = cleanText(input.title, 140);
  if (title.length < 3) throw new Error('Incident title is required (minimum 3 characters).');
  const typeRaw = String(input.type || 'other');
  const type = VALID_INCIDENT_TYPES.has(typeRaw as CareIncidentType)
    ? (typeRaw as CareIncidentType)
    : 'other';
  const sevRaw = String(input.severity || 'Medium');
  const severity = VALID_SECURITY_SEVERITIES.has(sevRaw as CareSecuritySeverity)
    ? (sevRaw as CareSecuritySeverity)
    : 'Medium';
  const prioRaw = String(input.priority || 'medium');
  const priority = VALID_PRIORITIES.has(prioRaw as CarePriority)
    ? (prioRaw as CarePriority)
    : 'medium';

  const relatedTaskIdRaw = cleanText(input.relatedTaskId, 80);
  const relatedTaskId =
    relatedTaskIdRaw && store.tasks.some((t) => t.id === relatedTaskIdRaw)
      ? relatedTaskIdRaw
      : null;

  const titleLower = title.toLowerCase();
  const potentialDuplicate = store.incidents.find(
    (inc) =>
      inc.websiteId === site.id &&
      inc.status !== 'Resolved' &&
      inc.status !== 'Closed' &&
      (inc.title.toLowerCase() === titleLower ||
        (inc.type === type && inc.title.toLowerCase().includes(titleLower.slice(0, 12))))
  );

  const nowIso = new Date().toISOString();
  const incident: CareIncidentDoc = {
    id: makeId('inc'),
    websiteId: site.id,
    clientId: site.clientId,
    title,
    type,
    status: 'New',
    severity,
    priority,
    description: cleanText(input.description, 1200),
    relatedTaskId,
    assignedAdmin: cleanText(input.assignedAdmin, 80) || actor,
    resolutionSummary: '',
    duplicateWarning: potentialDuplicate
      ? `Possible duplicate of active incident "${potentialDuplicate.title}" (${potentialDuplicate.id}). Records were NOT auto-merged.`
      : null,
    timeline: [
      {
        id: makeId('tl'),
        atIso: nowIso,
        actor,
        type: 'created',
        toStatus: 'New',
        message: `Incident opened (${type}, ${severity}).`,
        internalOnly: false,
      },
    ],
    createdAtIso: nowIso,
    updatedAtIso: nowIso,
    resolvedAtIso: null,
  };
  store.incidents = [incident, ...store.incidents];
  appendActivity(store, {
    actor,
    entityType: 'incident',
    entityId: incident.id,
    clientId: site.clientId,
    websiteId: site.id,
    action: 'opened',
    summary: `Opened ${severity} incident "${incident.title}" for ${site.domain}.`,
    internalOnly: false,
  });
  writeRawStore(store);
  return incident;
}

export function updateCareIncident(
  id: string,
  input: Record<string, unknown>,
  actor: string
): CareIncidentDoc {
  const store = readRawStore();
  const inc = store.incidents.find((i) => i.id === id);
  if (!inc) throw new Error('Incident record not found.');
  const nowIso = new Date().toISOString();

  if (input.status !== undefined) {
    const raw = String(input.status);
    if (!VALID_INCIDENT_STATUSES.has(raw as CareIncidentStatus)) {
      throw new Error('Invalid incident status.');
    }
    const nextStatus = raw as CareIncidentStatus;
    if (nextStatus !== inc.status) {
      inc.timeline.unshift({
        id: makeId('tl'),
        atIso: nowIso,
        actor,
        type: 'status_change',
        fromStatus: inc.status,
        toStatus: nextStatus,
        message: `Status changed from ${inc.status} to ${nextStatus}.`,
        internalOnly: false,
      });
      inc.status = nextStatus;
      if ((nextStatus === 'Resolved' || nextStatus === 'Closed') && !inc.resolvedAtIso) {
        inc.resolvedAtIso = nowIso;
      }
    }
  }
  if (input.severity !== undefined && VALID_SECURITY_SEVERITIES.has(input.severity as CareSecuritySeverity)) {
    inc.severity = input.severity as CareSecuritySeverity;
  }
  if (input.priority !== undefined && VALID_PRIORITIES.has(input.priority as CarePriority)) {
    inc.priority = input.priority as CarePriority;
  }
  if (input.assignedAdmin !== undefined) inc.assignedAdmin = cleanText(input.assignedAdmin, 80);
  if (input.resolutionSummary !== undefined) {
    inc.resolutionSummary = cleanText(input.resolutionSummary, 800);
  }
  if (input.relatedTaskId !== undefined) {
    const rawTaskId = cleanText(input.relatedTaskId, 80);
    inc.relatedTaskId = rawTaskId && store.tasks.some((t) => t.id === rawTaskId) ? rawTaskId : null;
  }
  inc.updatedAtIso = nowIso;
  appendActivity(store, {
    actor,
    entityType: 'incident',
    entityId: inc.id,
    clientId: inc.clientId,
    websiteId: inc.websiteId,
    action: 'updated',
    summary: `Updated incident "${inc.title}" (status: ${inc.status}).`,
    internalOnly: false,
  });
  writeRawStore(store);
  return inc;
}

export function addCareIncidentNote(
  id: string,
  message: unknown,
  internalOnly: boolean,
  actor: string
): CareIncidentDoc {
  const store = readRawStore();
  const inc = store.incidents.find((i) => i.id === id);
  if (!inc) throw new Error('Incident record not found.');
  const cleanMsg = cleanText(message, 800);
  if (cleanMsg.length < 2) throw new Error('Note message cannot be empty.');
  const nowIso = new Date().toISOString();
  inc.timeline.unshift({
    id: makeId('tl'),
    atIso: nowIso,
    actor,
    type: 'note',
    message: cleanMsg,
    internalOnly: Boolean(internalOnly),
  });
  inc.updatedAtIso = nowIso;
  writeRawStore(store);
  return inc;
}

/* ============================================================================
 * Internal Automation & Deduplicated Reminders (No external emails/WhatsApp)
 * ========================================================================== */

export function runCareInternalAutomationCheck(actor: string): CareAutomationRunResult {
  if (automationLock) {
    throw new Error('A Care & Maintenance automation check is already running. Please try again momentarily.');
  }
  automationLock = true;
  try {
    const store = readRawStore();
    syncDynamicTaskOverdueStatuses(store);
    const nowIso = new Date().toISOString();
    const nowMs = Date.now();
    const activeKeys = new Set(
      store.reminders.filter((r) => !r.acknowledged).map((r) => r.dedupeKey)
    );

    let overdueTasksDetected = 0;
    let unresolvedIncidentsDetected = 0;
    let staleHealthChecksDetected = 0;
    let missingBackupVerificationsDetected = 0;
    let expiringSslDetected = 0;
    let openSecurityIssuesDetected = 0;
    let newRemindersCreated = 0;
    let duplicatesSkipped = 0;

    const addReminder = (
      dedupeKey: string,
      payload: Omit<
        CareReminderDoc,
        'id' | 'dedupeKey' | 'detectedAtIso' | 'acknowledged' | 'acknowledgedAtIso' | 'acknowledgedBy'
      >
    ) => {
      if (activeKeys.has(dedupeKey)) {
        duplicatesSkipped += 1;
        return;
      }
      activeKeys.add(dedupeKey);
      store.reminders.unshift({
        id: makeId('rem'),
        dedupeKey,
        detectedAtIso: nowIso,
        acknowledged: false,
        acknowledgedAtIso: null,
        acknowledgedBy: null,
        ...payload,
      });
      newRemindersCreated += 1;
    };

    const siteMap = new Map(store.websites.map((w) => [w.id, w]));

    for (const task of store.tasks) {
      if (task.status === 'overdue') {
        overdueTasksDetected += 1;
        const site = siteMap.get(task.websiteId);
        addReminder(`overdue-task:${task.id}`, {
          category: 'overdue_task',
          severity: task.priority,
          websiteId: task.websiteId,
          clientId: task.clientId,
          title: `Overdue: ${task.title}`,
          message: `Scheduled due ${task.dueDateIso.slice(0, 10)}${site ? ` for ${site.domain}` : ''}. Manual execution or reschedule required.`,
        });
      }
    }

    for (const inc of store.incidents) {
      if (inc.status !== 'Resolved' && inc.status !== 'Closed') {
        unresolvedIncidentsDetected += 1;
        const site = siteMap.get(inc.websiteId);
        addReminder(`open-incident:${inc.id}`, {
          category: 'unresolved_incident',
          severity: inc.priority,
          websiteId: inc.websiteId,
          clientId: inc.clientId,
          title: `Unresolved Incident: ${inc.title}`,
          message: `Status "${inc.status}" (${inc.severity})${site ? ` on ${site.domain}` : ''}.`,
        });
      }
    }

    for (const site of store.websites.filter((w) => !w.archived)) {
      const lastMs = site.lastCheckedAtIso ? Date.parse(site.lastCheckedAtIso) : null;
      if (
        site.monitoringEnabled &&
        (lastMs === null || nowMs - lastMs > STALE_HEALTH_CHECK_DAYS * 86_400_000)
      ) {
        staleHealthChecksDetected += 1;
        addReminder(`stale-health:${site.id}`, {
          category: 'stale_health_check',
          severity: 'medium',
          websiteId: site.id,
          clientId: site.clientId,
          title:
            lastMs === null
              ? `Not yet checked: ${site.name}`
              : `Stale health check: ${site.name}`,
          message:
            lastMs === null
              ? `No read-only health check has been run yet for ${site.domain}.`
              : `Last check for ${site.domain} was older than ${STALE_HEALTH_CHECK_DAYS} days (${site.lastCheckedAtIso?.slice(0, 10)}).`,
        });
      }

      if (
        site.lastSslDaysRemaining !== null &&
        site.lastSslDaysRemaining <= SSL_EXPIRING_SOON_DAYS
      ) {
        expiringSslDetected += 1;
        addReminder(`ssl-expiry:${site.id}`, {
          category: 'expiring_ssl',
          severity: site.lastSslDaysRemaining <= 7 ? 'critical' : 'high',
          websiteId: site.id,
          clientId: site.clientId,
          title: `TLS certificate expiring soon: ${site.name}`,
          message: `${site.domain} SSL certificate has ${site.lastSslDaysRemaining} day(s) remaining (last check).`,
        });
      }

      const hasVerifiedBackup = store.backups.some(
        (b) =>
          b.websiteId === site.id &&
          b.status === 'Verified' &&
          b.evidenceSource === 'independently_verified'
      );
      if (!hasVerifiedBackup) {
        missingBackupVerificationsDetected += 1;
        addReminder(`backup-unverified:${site.id}`, {
          category: 'missing_backup_verification',
          severity: 'high',
          websiteId: site.id,
          clientId: site.clientId,
          title: `Backup verification missing: ${site.name}`,
          message: `No independently verified backup record is logged for ${site.domain}.`,
        });
      }
    }

    for (const sec of store.securityIssues) {
      if (sec.status === 'open' || sec.status === 'investigating') {
        openSecurityIssuesDetected += 1;
        const site = siteMap.get(sec.websiteId);
        addReminder(`sec-issue:${sec.id}`, {
          category: 'open_security_issue',
          severity: sec.severity === 'Critical' ? 'critical' : sec.severity === 'High' ? 'high' : 'medium',
          websiteId: sec.websiteId,
          clientId: sec.clientId,
          title: `Open security finding (${sec.severity}): ${sec.title}`,
          message: `${site ? site.domain : 'Registered website'} — status: ${sec.status}.`,
        });
      }
    }

    store.reminders = store.reminders.slice(0, MAX_REMINDERS);

    const result: CareAutomationRunResult = {
      ranAtIso: nowIso,
      actor,
      overdueTasksDetected,
      unresolvedIncidentsDetected,
      staleHealthChecksDetected,
      missingBackupVerificationsDetected,
      expiringSslDetected,
      openSecurityIssuesDetected,
      newRemindersCreated,
      duplicatesSkipped,
      summary: `Internal check complete: ${newRemindersCreated} new reminder(s) created, ${duplicatesSkipped} duplicate(s) prevented. No external emails or automated site changes were sent.`,
    };
    store.lastAutomationRun = result;
    appendActivity(store, {
      actor,
      entityType: 'automation',
      entityId: 'care-automation',
      clientId: null,
      websiteId: null,
      action: 'ran_internal_check',
      summary: result.summary,
      internalOnly: true,
    });
    writeRawStore(store);
    return result;
  } finally {
    automationLock = false;
  }
}

export function acknowledgeCareReminder(
  id: string,
  actor: string
): CareReminderDoc {
  const store = readRawStore();
  const rem = store.reminders.find((r) => r.id === id);
  if (!rem) throw new Error('Reminder not found.');
  rem.acknowledged = true;
  rem.acknowledgedAtIso = new Date().toISOString();
  rem.acknowledgedBy = actor;
  writeRawStore(store);
  return rem;
}

/* ============================================================================
 * Service Delivery Reports (Internal vs Client-Facing) & Safe CSV Export
 * ========================================================================== */

function resolveReportWindow(
  period: CareReportPeriod,
  startDate?: string,
  endDate?: string
): {
  label: string;
  startMs: number | null;
  endMs: number | null;
  startDateIso: string | null;
  endDateIso: string | null;
} {
  if (period === 'all') {
    return { label: 'All Recorded History', startMs: null, endMs: null, startDateIso: null, endDateIso: null };
  }
  if (period === 'custom') {
    const s = (startDate || '').trim();
    const e = (endDate || '').trim();
    if (!parseIsoDateOnly(s) || !parseIsoDateOnly(e)) {
      throw new Error('Custom date range requires valid startDate and endDate (YYYY-MM-DD).');
    }
    const startMs = Date.parse(`${s}T00:00:00.000Z`);
    const endMs = Date.parse(`${e}T23:59:59.999Z`);
    if (startMs > endMs) {
      throw new Error('startDate must be on or before endDate.');
    }
    return {
      label: `${s} to ${e}`,
      startMs,
      endMs,
      startDateIso: new Date(startMs).toISOString(),
      endDateIso: new Date(endMs).toISOString(),
    };
  }
  const days = period === '7d' ? 7 : period === '90d' ? 90 : 30;
  const endMs = Date.now();
  const startMs = endMs - days * 86_400_000;
  return {
    label: `Last ${days} Days`,
    startMs,
    endMs,
    startDateIso: new Date(startMs).toISOString(),
    endDateIso: new Date(endMs).toISOString(),
  };
}

function inWindow(iso: string | null | undefined, startMs: number | null, endMs: number | null): boolean {
  if (startMs === null || endMs === null) return true;
  if (!iso) return false;
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return false;
  return ms >= startMs && ms <= endMs;
}

export function generateCareServiceReport(options: {
  scope: CareReportScope;
  id: string;
  audience: CareReportAudience;
  period: CareReportPeriod;
  startDate?: string;
  endDate?: string;
}): CareServiceReportPayload {
  const store = readRawStore();
  syncDynamicTaskOverdueStatuses(store);
  const win = resolveReportWindow(options.period, options.startDate, options.endDate);
  const isClientFacing = options.audience === 'client';

  let subjectName = '';
  let targetWebsites: CareWebsiteDoc[] = [];
  let clientDoc: CareClientDoc | null = null;

  if (options.scope === 'website') {
    const site = store.websites.find((w) => w.id === options.id);
    if (!site) throw new Error('Requested website not found.');
    subjectName = `${site.name} (${site.domain})`;
    targetWebsites = [site];
    clientDoc = store.clients.find((c) => c.id === site.clientId) ?? null;
  } else {
    const client = store.clients.find((c) => c.id === options.id);
    if (!client) throw new Error('Requested client not found.');
    clientDoc = client;
    subjectName = client.companyName ? `${client.name} — ${client.companyName}` : client.name;
    targetWebsites = store.websites.filter((w) => w.clientId === client.id);
  }

  const websiteIds = new Set(targetWebsites.map((w) => w.id));
  const planMap = new Map(store.plans.map((p) => [p.id, p.label]));

  const checks = store.checks.filter(
    (c) => websiteIds.has(c.websiteId) && inWindow(c.checkedAtIso, win.startMs, win.endMs)
  );
  const tasks = store.tasks.filter(
    (t) => websiteIds.has(t.websiteId) && inWindow(t.updatedAtIso, win.startMs, win.endMs)
  );
  const completedTasks = tasks.filter((t) => t.status === 'completed');
  const pendingTasks = tasks.filter(
    (t) => t.status === 'upcoming' || t.status === 'overdue' || t.status === 'in_progress' || t.status === 'rescheduled'
  );
  const backups = store.backups.filter(
    (b) => websiteIds.has(b.websiteId) && inWindow(b.backupDateIso, win.startMs, win.endMs)
  );
  const securityIssues = store.securityIssues.filter(
    (s) => websiteIds.has(s.websiteId) && inWindow(s.detectedAtIso, win.startMs, win.endMs)
  );
  const incidents = store.incidents.filter(
    (i) => websiteIds.has(i.websiteId) && inWindow(i.createdAtIso, win.startMs, win.endMs)
  );

  const sections: CareServiceReportSection[] = [
    {
      id: 'overview',
      heading: '1. Executive & Service Overview',
      summary: `${targetWebsites.length} registered website(s) included for ${win.label}.`,
      rows: [
        { label: 'Subject', value: subjectName },
        { label: 'Report Audience', value: isClientFacing ? 'Client-Facing Summary' : 'Internal Operational Report' },
        { label: 'Client Status', value: clientDoc?.subscriptionStatus ?? 'Unknown' },
        { label: 'Websites Covered', value: String(targetWebsites.length) },
        { label: 'Health Checks in Period', value: String(checks.length) },
        { label: 'Completed Maintenance Tasks', value: String(completedTasks.length) },
      ],
    },
    {
      id: 'website-status',
      heading: '2. Website Status Summary',
      summary: 'Current operational status per registered website.',
      rows: targetWebsites.map((w) => ({
        label: `${w.name} (${w.domain})`,
        value: computeWebsiteHealthRollup(store, w),
        note: `Plan: ${planMap.get(w.maintenancePlanId) ?? w.maintenancePlanId}${w.lastHttpStatus ? ` · HTTP ${w.lastHttpStatus}` : ''}${w.lastResponseTimeMs ? ` · ${w.lastResponseTimeMs}ms` : ''}`,
      })),
    },
    {
      id: 'health-checks',
      heading: '3. Health & Availability Monitoring Summary',
      summary: checks.length
        ? `${checks.length} safe read-only check(s) recorded.`
        : 'No health checks recorded in this reporting window.',
      rows: checks.slice(0, 15).map((c) => ({
        label: `${c.checkedAtIso.slice(0, 16).replace('T', ' ')} UTC`,
        value: c.result,
        note: `${c.statusCode ? `HTTP ${c.statusCode}` : c.errorClassification}${c.responseTimeMs ? ` · ${c.responseTimeMs}ms` : ''}`,
      })),
    },
    {
      id: 'ssl-https',
      heading: '4. SSL / TLS & HTTPS Summary',
      summary: 'Observed certificate validity from latest read-only checks.',
      rows: targetWebsites.map((w) => ({
        label: w.domain,
        value:
          w.lastSslValid === null
            ? 'Not Yet Checked'
            : w.lastSslValid
              ? `Valid (${w.lastSslDaysRemaining ?? '?'} days left)`
              : 'Attention / Invalid',
        note: w.lastSslExpiresAtIso ? `Expires: ${w.lastSslExpiresAtIso.slice(0, 10)}` : 'No TLS data yet',
      })),
    },
    {
      id: 'completed-maintenance',
      heading: '5. Completed Maintenance Tasks',
      summary:
        completedTasks.length > 0
          ? `${completedTasks.length} maintenance task(s) verified completed by admin.`
          : 'No maintenance tasks marked completed in this period.',
      rows: completedTasks.map((t) => ({
        label: t.title,
        value: `Completed ${t.completedAtIso ? t.completedAtIso.slice(0, 10) : ''}`,
        note: isClientFacing
          ? redactSensitiveSecrets(t.clientVisibleSummary || 'Completed manually by team.')
          : redactSensitiveSecrets(t.internalNotes || t.clientVisibleSummary),
      })),
    },
    {
      id: 'pending-maintenance',
      heading: '6. Upcoming & Overdue Maintenance',
      summary: `${pendingTasks.length} maintenance task(s) still open, upcoming, or overdue.`,
      rows: pendingTasks.map((t) => ({
        label: t.title,
        value: t.status,
        note: `Due: ${t.dueDateIso.slice(0, 10)} · Priority: ${t.priority}`,
      })),
    },
    {
      id: 'backups',
      heading: '7. Backup Records & Verification Evidence',
      summary: BACKUP_NOTICE,
      rows: backups.map((b) => ({
        label: `${b.backupDateIso.slice(0, 10)} (${b.backupType})`,
        value: b.status,
        note: isClientFacing
          ? `Source: ${b.evidenceSource.replace(/_/g, ' ')}${b.clientVisibleNote ? ` · ${redactSensitiveSecrets(b.clientVisibleNote)}` : ''}`
          : `Source: ${b.evidenceSource.replace(/_/g, ' ')} · Ref: ${redactSensitiveSecrets(b.storageLocationRef)}${b.internalNotes ? ` · ${redactSensitiveSecrets(b.internalNotes)}` : ''}`,
      })),
    },
    {
      id: 'security',
      heading: '8. Security Findings & Review Notes',
      summary: SECURITY_NOTICE,
      rows:
        securityIssues.length > 0
          ? securityIssues.map((s) => ({
              label: `[${s.severity}] ${s.title}`,
              value: s.status,
              note: isClientFacing
                ? redactSensitiveSecrets(s.remediationNote || 'Under review.')
                : redactSensitiveSecrets(`${s.description} ${s.internalNotes}`.trim()),
            }))
          : [
              {
                label: 'Recorded Security Findings',
                value: '0 recorded in period',
                note: 'Important: "No recorded security issues" does NOT mean verified secure.',
              },
            ],
    },
    {
      id: 'incidents',
      heading: '9. Incidents & Issue Timeline',
      summary: `${incidents.length} incident(s) recorded in this period.`,
      rows: incidents.map((i) => ({
        label: `[${i.severity}] ${i.title}`,
        value: i.status,
        note: i.resolutionSummary
          ? redactSensitiveSecrets(i.resolutionSummary)
          : `Opened ${i.createdAtIso.slice(0, 10)}`,
      })),
    },
    {
      id: 'risks',
      heading: '10. Outstanding Risks & Attention Items',
      summary: 'Operational gaps requiring follow-up.',
      rows: [
        ...targetWebsites
          .filter((w) => !store.backups.some((b) => b.websiteId === w.id && b.status === 'Verified' && b.evidenceSource === 'independently_verified'))
          .map((w) => ({
            label: `Backup Verification — ${w.domain}`,
            value: 'Pending Verification',
            note: 'No independently verified backup recorded yet.',
          })),
        ...targetWebsites
          .filter((w) => w.lastCheckedAtIso === null)
          .map((w) => ({
            label: `Health Check — ${w.domain}`,
            value: 'Not Yet Checked',
            note: 'Run initial read-only HTTP/TLS check.',
          })),
      ],
    },
    {
      id: 'next-steps',
      heading: '11. Recommended Next Steps',
      summary: 'Practical human-reviewed actions based strictly on current records.',
      rows: [
        { label: 'Maintenance', value: pendingTasks.length > 0 ? 'Complete or reschedule open tasks' : 'Routine schedule up to date' },
        { label: 'Backups', value: 'Maintain periodic independently verified backup restore tests' },
        { label: 'Security', value: 'Continue manual review of updates and known findings' },
      ],
    },
    {
      id: 'limitations',
      heading: '12. Data Sources, Methodology & Limitations',
      summary: 'Transparency notice for report interpretation.',
      rows: [
        { label: 'Monitoring Scope', value: MONITORING_NOTICE },
        { label: 'Backup Honesty', value: BACKUP_NOTICE },
        { label: 'Security Honesty', value: SECURITY_NOTICE },
        { label: 'Confidential Data', value: isClientFacing ? 'Excluded (internal admin notes, secrets, and tokens omitted)' : 'Internal operational view (secrets remain redacted)' },
      ],
    },
  ];

  return {
    reportId: makeId('care-rpt'),
    scope: options.scope,
    audience: options.audience,
    subjectId: options.id,
    subjectName: redactSensitiveSecrets(subjectName),
    periodPreset: options.period,
    periodLabel: win.label,
    startDateIso: win.startDateIso,
    endDateIso: win.endDateIso,
    generatedAtIso: new Date().toISOString(),
    sections,
    privacyNotice: isClientFacing
      ? 'Client-facing report: internal admin notes, backup storage references, secrets, tokens, and confidential records are strictly excluded.'
      : 'Internal operational report: sensitive credentials, tokens, and private keys are automatically redacted.',
    limitations: [MONITORING_NOTICE, BACKUP_NOTICE, SECURITY_NOTICE],
  };
}

export function serializeCareReportToCsv(report: CareServiceReportPayload): {
  filename: string;
  csv: string;
} {
  const safeName = report.subjectName.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40) || 'report';
  const datePart = report.generatedAtIso.slice(0, 10);
  const filename = `wpcarepoint-care-${report.audience}-${safeName}-${datePart}.csv`;

  const lines: string[] = [];
  lines.push(['Section', 'Label', 'Value', 'Note'].map(escapeCareCsvCell).join(','));
  lines.push(['Meta', 'Subject', report.subjectName, report.periodLabel].map(escapeCareCsvCell).join(','));
  lines.push(['Meta', 'Audience', report.audience, report.privacyNotice].map(escapeCareCsvCell).join(','));
  lines.push(['Meta', 'Generated At', report.generatedAtIso, ''].map(escapeCareCsvCell).join(','));

  for (const section of report.sections) {
    if (section.rows.length === 0) {
      lines.push([section.heading, 'No records', '', section.summary].map(escapeCareCsvCell).join(','));
      continue;
    }
    for (const row of section.rows) {
      lines.push([section.heading, row.label, row.value, row.note || ''].map(escapeCareCsvCell).join(','));
    }
  }
  return { filename, csv: `\uFEFF${lines.join('\r\n')}` };
}
