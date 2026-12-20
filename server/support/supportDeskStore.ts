import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { AdvisorApprovalProposal } from '../../src/types/aiAdvisor.ts';
import type {
  SupportActivityEventDoc,
  SupportAiRecommendation,
  SupportAutomationRunResult,
  SupportBiAggregateMetrics,
  SupportDeskSnapshot,
  SupportEntryVisibility,
  SupportKbArticleDoc,
  SupportKbStatus,
  SupportReminderDoc,
  SupportReportAudience,
  SupportReportPayload,
  SupportReportSection,
  SupportReportType,
  SupportRequestSource,
  SupportSlaConfig,
  SupportTicketCategory,
  SupportTicketDoc,
  SupportTicketPriority,
  SupportTicketSlaMetrics,
  SupportTicketStatus,
  SupportTimelineEntryType,
} from '../../src/types/supportDesk.ts';
import {
  createCareIncident,
  createCareMaintenanceTask,
  escapeCareCsvCell,
  getCareOperationsSnapshot,
  redactSensitiveSecrets,
} from '../care/careOperationsStore.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const CACHE_DIR = path.resolve(__dirname, '../.cache');
const STORE_FILE = path.join(CACHE_DIR, 'support-desk-store.json');
const STORE_VERSION = 1;

const MAX_TIMELINE_ENTRIES = 160;
const MAX_ACTIVITY_ENTRIES = 450;
const MAX_REMINDERS = 250;

export const SUPPORT_CATEGORIES: SupportTicketCategory[] = [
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

export const SUPPORT_PRIORITIES: SupportTicketPriority[] = [
  'Low',
  'Normal',
  'High',
  'Urgent',
  'Critical',
];

export const SUPPORT_STATUSES: SupportTicketStatus[] = [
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

export const SUPPORT_SOURCES: SupportRequestSource[] = [
  'Email',
  'WhatsApp',
  'Existing Client',
  'Website Enquiry',
  'Phone',
  'Internal Team',
  'Manual Entry',
  'Unknown',
];

const VALID_CATEGORIES = new Set<SupportTicketCategory>(SUPPORT_CATEGORIES);
const VALID_PRIORITIES = new Set<SupportTicketPriority>(SUPPORT_PRIORITIES);
const VALID_STATUSES = new Set<SupportTicketStatus>(SUPPORT_STATUSES);
const VALID_SOURCES = new Set<SupportRequestSource>(SUPPORT_SOURCES);
const VALID_KB_STATUSES = new Set<SupportKbStatus>([
  'Draft',
  'Published internally',
  'Archived',
]);
const VALID_ENTRY_TYPES = new Set<SupportTimelineEntryType>([
  'created',
  'internal_note',
  'client_message_record',
  'support_response_record',
  'investigation_update',
  'status_change',
  'assignment_change',
  'priority_change',
  'linked_record',
  'resolution_update',
]);

const PRIVACY_NOTICE =
  'Internal admin records only. No support tickets, internal notes, or knowledge base articles are exposed publicly. Client-facing communication records are strictly logs — no automated emails or WhatsApp messages are sent.';
const COMMUNICATION_NOTICE =
  'Recording a "Client Communication Record" logs past or prepared communication internally; it does NOT send an email or WhatsApp message automatically.';
const SLA_DISCLAIMER =
  'Internal configurable tracking targets only — NOT a contractual SLA commitment unless separately agreed in writing.';

const DEFAULT_SLA_CONFIG: SupportSlaConfig = {
  timezone: 'Europe/London',
  workingDays: [1, 2, 3, 4, 5],
  businessStartHour: 9,
  businessEndHour: 17,
  nonWorkingDates: [],
  pauseOnWaitingClient: false,
  escalationThresholdPercent: 80,
  staleTicketHours: 48,
  priorityTargets: {
    Low: { firstResponseMinutes: 1440, resolutionMinutes: 4320 },
    Normal: { firstResponseMinutes: 480, resolutionMinutes: 2400 },
    High: { firstResponseMinutes: 240, resolutionMinutes: 960 },
    Urgent: { firstResponseMinutes: 120, resolutionMinutes: 480 },
    Critical: { firstResponseMinutes: 60, resolutionMinutes: 240 },
  },
  internalNotice: SLA_DISCLAIMER,
};

interface PersistedSupportStore {
  version: number;
  nextTicketSeq: number;
  tickets: SupportTicketDoc[];
  kbArticles: SupportKbArticleDoc[];
  slaConfig: SupportSlaConfig;
  reminders: SupportReminderDoc[];
  activityLog: SupportActivityEventDoc[];
  lastAutomationRun: SupportAutomationRunResult | null;
}

let automationLock = false;

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`;
}

function cleanText(raw: unknown, maxLen: number): string {
  if (typeof raw !== 'string') return '';
  return redactSensitiveSecrets(raw).slice(0, maxLen);
}

function isValidEmail(email: string): boolean {
  if (!email) return true;
  if (email.length > 254) return false;
  return /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+$/.test(email);
}

function isValidIsoDateOnly(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const ms = Date.parse(`${value}T00:00:00.000Z`);
  if (!Number.isFinite(ms)) return false;
  return new Date(ms).toISOString().slice(0, 10) === value;
}

function parseTimestamp(iso: string | null | undefined): number | null {
  if (!iso || typeof iso !== 'string') return null;
  const ms = Date.parse(iso);
  return Number.isFinite(ms) ? ms : null;
}

function emptyStore(): PersistedSupportStore {
  return {
    version: STORE_VERSION,
    nextTicketSeq: 1,
    tickets: [],
    kbArticles: [],
    slaConfig: structuredClone(DEFAULT_SLA_CONFIG),
    reminders: [],
    activityLog: [],
    lastAutomationRun: null,
  };
}

function readRawStore(): PersistedSupportStore {
  try {
    if (!fs.existsSync(STORE_FILE)) return emptyStore();
    const raw = fs.readFileSync(STORE_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<PersistedSupportStore>;
    const defaults = emptyStore();
    return {
      version: STORE_VERSION,
      nextTicketSeq:
        typeof parsed.nextTicketSeq === 'number' && parsed.nextTicketSeq >= 1
          ? Math.floor(parsed.nextTicketSeq)
          : (Array.isArray(parsed.tickets) ? parsed.tickets.length + 1 : 1),
      tickets: Array.isArray(parsed.tickets) ? parsed.tickets : [],
      kbArticles: Array.isArray(parsed.kbArticles) ? parsed.kbArticles : [],
      slaConfig: sanitizeSlaConfig(parsed.slaConfig, defaults.slaConfig),
      reminders: Array.isArray(parsed.reminders) ? parsed.reminders : [],
      activityLog: Array.isArray(parsed.activityLog) ? parsed.activityLog : [],
      lastAutomationRun: parsed.lastAutomationRun ?? null,
    };
  } catch {
    return emptyStore();
  }
}

function writeRawStore(store: PersistedSupportStore): void {
  if (!fs.existsSync(CACHE_DIR)) {
    fs.mkdirSync(CACHE_DIR, { recursive: true, mode: 0o700 });
  }
  const tmpFile = `${STORE_FILE}.${process.pid}.${crypto.randomBytes(4).toString('hex')}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(store, null, 2), { encoding: 'utf8', mode: 0o600 });
  fs.renameSync(tmpFile, STORE_FILE);
  try {
    fs.chmodSync(STORE_FILE, 0o600);
  } catch {
    // Ignore on restricted filesystems
  }
}

function appendActivity(
  store: PersistedSupportStore,
  ev: Omit<SupportActivityEventDoc, 'id' | 'atIso'>
): void {
  store.activityLog = [
    {
      id: makeId('sup-act'),
      atIso: new Date().toISOString(),
      ...ev,
      actor: cleanText(ev.actor, 80) || 'Admin',
      summary: cleanText(ev.summary, 320),
    },
    ...store.activityLog,
  ].slice(0, MAX_ACTIVITY_ENTRIES);
}

function sanitizeSlaConfig(raw: unknown, fallback: SupportSlaConfig): SupportSlaConfig {
  if (!raw || typeof raw !== 'object') return structuredClone(fallback);
  const obj = raw as Record<string, unknown>;
  let timezone = fallback.timezone;
  if (typeof obj.timezone === 'string' && obj.timezone.trim()) {
    try {
      new Intl.DateTimeFormat('en-GB', { timeZone: obj.timezone.trim() });
      timezone = obj.timezone.trim();
    } catch {
      timezone = fallback.timezone;
    }
  }
  const workingDays = Array.isArray(obj.workingDays)
    ? Array.from(
        new Set(
          obj.workingDays
            .map((d) => Number(d))
            .filter((d) => Number.isInteger(d) && d >= 0 && d <= 6)
        )
      )
    : [...fallback.workingDays];
  const businessStartHour =
    typeof obj.businessStartHour === 'number' && obj.businessStartHour >= 0 && obj.businessStartHour <= 22
      ? Math.floor(obj.businessStartHour)
      : fallback.businessStartHour;
  const businessEndHour =
    typeof obj.businessEndHour === 'number' &&
    obj.businessEndHour > businessStartHour &&
    obj.businessEndHour <= 24
      ? Math.floor(obj.businessEndHour)
      : Math.max(businessStartHour + 1, fallback.businessEndHour);
  const nonWorkingDates = Array.isArray(obj.nonWorkingDates)
    ? Array.from(
        new Set(
          obj.nonWorkingDates
            .map((d) => String(d || '').trim())
            .filter((d) => isValidIsoDateOnly(d))
        )
      ).slice(0, 100)
    : [...fallback.nonWorkingDates];
  const pauseOnWaitingClient = Boolean(obj.pauseOnWaitingClient);
  const escalationThresholdPercent =
    typeof obj.escalationThresholdPercent === 'number' &&
    obj.escalationThresholdPercent >= 10 &&
    obj.escalationThresholdPercent <= 100
      ? Math.round(obj.escalationThresholdPercent)
      : fallback.escalationThresholdPercent;
  const staleTicketHours =
    typeof obj.staleTicketHours === 'number' &&
    obj.staleTicketHours >= 1 &&
    obj.staleTicketHours <= 720
      ? Math.round(obj.staleTicketHours)
      : fallback.staleTicketHours;

  const rawTargets =
    obj.priorityTargets && typeof obj.priorityTargets === 'object'
      ? (obj.priorityTargets as Record<string, Partial<{ firstResponseMinutes: number; resolutionMinutes: number }>>)
      : {};
  const priorityTargets = structuredClone(fallback.priorityTargets);
  for (const p of SUPPORT_PRIORITIES) {
    const t = rawTargets[p];
    if (t) {
      if (typeof t.firstResponseMinutes === 'number' && t.firstResponseMinutes >= 5 && t.firstResponseMinutes <= 43200) {
        priorityTargets[p].firstResponseMinutes = Math.round(t.firstResponseMinutes);
      }
      if (typeof t.resolutionMinutes === 'number' && t.resolutionMinutes >= 15 && t.resolutionMinutes <= 129600) {
        priorityTargets[p].resolutionMinutes = Math.round(t.resolutionMinutes);
      }
    }
  }

  return {
    timezone,
    workingDays: workingDays.length > 0 ? workingDays : [1, 2, 3, 4, 5],
    businessStartHour,
    businessEndHour,
    nonWorkingDates,
    pauseOnWaitingClient,
    escalationThresholdPercent,
    staleTicketHours,
    priorityTargets,
    internalNotice: SLA_DISCLAIMER,
  };
}

function getLocalParts(ms: number, timezone: string): {
  dateKey: string;
  weekday: number;
  hour: number;
  minute: number;
} {
  const fmt = new Intl.DateTimeFormat('en-GB', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  const parts = fmt.formatToParts(new Date(ms));
  const map: Record<string, string> = {};
  for (const p of parts) map[p.type] = p.value;
  const wkMap: Record<string, number> = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
  };
  const h = Number(map.hour);
  return {
    dateKey: `${map.year}-${map.month}-${map.day}`,
    weekday: wkMap[map.weekday] ?? 1,
    hour: h === 24 ? 0 : h,
    minute: Number(map.minute),
  };
}

/**
 * Deterministic business-hours elapsed calculator (safe on missing timestamps & DST/timezones).
 * Caps calculation step count to keep API latency O(bounded).
 */
export function computeBusinessElapsedMinutes(
  startMs: number,
  endMs: number,
  config: SupportSlaConfig
): number {
  if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs <= startMs) return 0;
  const workingDaySet = new Set(config.workingDays);
  const holidaySet = new Set(config.nonWorkingDates);

  // Sample in 15-minute increments for up to 90 days; fall back to linear approximation beyond
  const spanMinutes = (endMs - startMs) / 60_000;
  const maxSampleMinutes = 90 * 24 * 60;
  if (spanMinutes > maxSampleMinutes) {
    const dailyWorkHours = Math.max(1, config.businessEndHour - config.businessStartHour);
    const workRatio = (config.workingDays.length / 7) * (dailyWorkHours / 24);
    return Math.round(spanMinutes * workRatio);
  }

  const stepMs = 15 * 60_000;
  let totalMinutes = 0;
  let cursor = startMs;
  while (cursor < endMs) {
    const chunkEnd = Math.min(endMs, cursor + stepMs);
    const local = getLocalParts(cursor, config.timezone);
    if (
      workingDaySet.has(local.weekday) &&
      !holidaySet.has(local.dateKey) &&
      local.hour >= config.businessStartHour &&
      local.hour < config.businessEndHour
    ) {
      totalMinutes += (chunkEnd - cursor) / 60_000;
    }
    cursor = chunkEnd;
  }
  return Math.round(totalMinutes);
}

function computeWaitingClientMinutes(
  ticket: SupportTicketDoc,
  endMs: number
): number {
  if (!Array.isArray(ticket.statusHistory) || ticket.statusHistory.length === 0) return 0;
  const ordered = [...ticket.statusHistory]
    .map((h) => ({ ...h, ms: parseTimestamp(h.atIso) }))
    .filter((h): h is typeof h & { ms: number } => h.ms !== null)
    .sort((a, b) => a.ms - b.ms);
  let waitingStart: number | null = null;
  let waitingMs = 0;
  for (const h of ordered) {
    if (h.ms > endMs) break;
    if (h.toStatus === 'Waiting for Client' && waitingStart === null) {
      waitingStart = h.ms;
    } else if (h.toStatus !== 'Waiting for Client' && waitingStart !== null) {
      waitingMs += Math.max(0, h.ms - waitingStart);
      waitingStart = null;
    }
  }
  if (waitingStart !== null && endMs > waitingStart) {
    waitingMs += endMs - waitingStart;
  }
  return Math.round(waitingMs / 60_000);
}

export function computeTicketSla(
  ticket: SupportTicketDoc,
  config: SupportSlaConfig,
  nowMs = Date.now()
): SupportTicketSlaMetrics {
  const target = config.priorityTargets[ticket.priority] ?? DEFAULT_SLA_CONFIG.priorityTargets.Normal;
  const createdMs = parseTimestamp(ticket.createdAtIso);
  const updatedMs = parseTimestamp(ticket.updatedAtIso);
  const firstRespMs = parseTimestamp(ticket.firstResponseAtIso);
  const resolvedMs = parseTimestamp(ticket.resolvedAtIso ?? ticket.closedAtIso);

  const terminal = ticket.status === 'Resolved' || ticket.status === 'Closed' || ticket.archived;
  const effectiveEndMs = terminal && resolvedMs !== null ? resolvedMs : nowMs;

  if (createdMs === null) {
    return {
      configuredFirstResponseMinutes: target.firstResponseMinutes,
      configuredResolutionMinutes: target.resolutionMinutes,
      actualElapsedMinutes: 0,
      businessElapsedMinutes: 0,
      timeSinceLastUpdateMinutes: 0,
      firstResponseTimeMinutes: null,
      resolutionTimeMinutes: null,
      responseRemainingMinutes: null,
      resolutionRemainingMinutes: null,
      responseOverdue: false,
      resolutionOverdue: false,
      escalationThresholdReached: false,
      waitingPausedNote: 'Created timestamp unavailable — SLA timing skipped.',
      disclaimer: SLA_DISCLAIMER,
    };
  }

  const actualElapsedMinutes = Math.max(0, Math.round((effectiveEndMs - createdMs) / 60_000));
  const rawBizElapsed = computeBusinessElapsedMinutes(createdMs, effectiveEndMs, config);
  const pausedMins = config.pauseOnWaitingClient
    ? computeWaitingClientMinutes(ticket, effectiveEndMs)
    : 0;
  const businessElapsedMinutes = Math.max(0, rawBizElapsed - pausedMins);

  const timeSinceLastUpdateMinutes =
    updatedMs !== null ? Math.max(0, Math.round((nowMs - updatedMs) / 60_000)) : 0;

  const firstResponseTimeMinutes =
    firstRespMs !== null
      ? Math.max(0, Math.round((firstRespMs - createdMs) / 60_000))
      : null;

  const resolutionTimeMinutes =
    resolvedMs !== null
      ? Math.max(0, Math.round((resolvedMs - createdMs) / 60_000))
      : null;

  const responseBizElapsed =
    firstRespMs !== null
      ? computeBusinessElapsedMinutes(createdMs, firstRespMs, config)
      : businessElapsedMinutes;
  const responseRemainingMinutes =
    firstRespMs !== null
      ? null
      : target.firstResponseMinutes - responseBizElapsed;
  const responseOverdue =
    firstRespMs === null && !terminal && responseBizElapsed > target.firstResponseMinutes;

  const resolutionRemainingMinutes = terminal
    ? null
    : target.resolutionMinutes - businessElapsedMinutes;
  const resolutionOverdue = !terminal && businessElapsedMinutes > target.resolutionMinutes;

  const pct =
    target.resolutionMinutes > 0
      ? (businessElapsedMinutes / target.resolutionMinutes) * 100
      : 0;
  const escalationThresholdReached =
    !terminal && pct >= config.escalationThresholdPercent;

  return {
    configuredFirstResponseMinutes: target.firstResponseMinutes,
    configuredResolutionMinutes: target.resolutionMinutes,
    actualElapsedMinutes,
    businessElapsedMinutes,
    timeSinceLastUpdateMinutes,
    firstResponseTimeMinutes,
    resolutionTimeMinutes,
    responseRemainingMinutes,
    resolutionRemainingMinutes,
    responseOverdue,
    resolutionOverdue,
    escalationThresholdReached,
    waitingPausedNote: config.pauseOnWaitingClient
      ? 'Waiting for Client periods are paused per configured rule.'
      : 'Waiting periods are NOT paused (default rule).',
    disclaimer: SLA_DISCLAIMER,
  };
}

function hydrateTicket(ticket: SupportTicketDoc, config: SupportSlaConfig): SupportTicketDoc {
  return {
    ...ticket,
    sla: computeTicketSla(ticket, config),
  };
}

function buildMetrics(
  store: PersistedSupportStore,
  hydratedTickets: SupportTicketDoc[]
): SupportBiAggregateMetrics {
  const nonArchived = hydratedTickets.filter((t) => !t.archived);
  const statusMap = new Map<SupportTicketStatus, number>();
  const priorityMap = new Map<SupportTicketPriority, number>();
  const categoryMap = new Map<SupportTicketCategory, number>();
  const sourceMap = new Map<SupportRequestSource, number>();

  for (const s of SUPPORT_STATUSES) statusMap.set(s, 0);
  for (const p of SUPPORT_PRIORITIES) priorityMap.set(p, 0);
  for (const src of SUPPORT_SOURCES) sourceMap.set(src, 0);

  let activeTickets = 0;
  let highPriorityOrAbove = 0;
  let overdueTickets = 0;
  let unassignedTickets = 0;
  let awaitingInternalAction = 0;
  let firstRespSum = 0;
  let firstRespCount = 0;
  let resSum = 0;
  let resCount = 0;

  for (const t of nonArchived) {
    statusMap.set(t.status, (statusMap.get(t.status) || 0) + 1);
    priorityMap.set(t.priority, (priorityMap.get(t.priority) || 0) + 1);
    categoryMap.set(t.category, (categoryMap.get(t.category) || 0) + 1);
    sourceMap.set(t.source, (sourceMap.get(t.source) || 0) + 1);

    const isClosed = t.status === 'Resolved' || t.status === 'Closed';
    if (!isClosed) activeTickets += 1;
    if (
      !isClosed &&
      (t.priority === 'High' || t.priority === 'Urgent' || t.priority === 'Critical')
    ) {
      highPriorityOrAbove += 1;
    }
    if (t.sla?.responseOverdue || t.sla?.resolutionOverdue) overdueTickets += 1;
    if (!isClosed && !t.assignedAdmin) unassignedTickets += 1;
    if (
      !isClosed &&
      (t.status === 'New' || t.status === 'Open' || t.status === 'Waiting for Internal Team' || t.status === 'Escalated')
    ) {
      awaitingInternalAction += 1;
    }
    if (t.sla?.firstResponseTimeMinutes !== null && t.sla?.firstResponseTimeMinutes !== undefined) {
      firstRespSum += t.sla.firstResponseTimeMinutes;
      firstRespCount += 1;
    }
    if (t.sla?.resolutionTimeMinutes !== null && t.sla?.resolutionTimeMinutes !== undefined) {
      resSum += t.sla.resolutionTimeMinutes;
      resCount += 1;
    }
  }

  const categoryDistribution = Array.from(categoryMap.entries())
    .map(([category, count]) => ({ category, count }))
    .sort((a, b) => b.count - a.count);

  const recurringCategories = categoryDistribution.filter((c) => c.count >= 2).slice(0, 6);

  return {
    totalTickets: nonArchived.length,
    activeTickets,
    newTickets: statusMap.get('New') || 0,
    openTickets: statusMap.get('Open') || 0,
    inProgressTickets: (statusMap.get('In Progress') || 0) + (statusMap.get('Assigned') || 0),
    waitingTickets:
      (statusMap.get('Waiting for Client') || 0) + (statusMap.get('Waiting for Internal Team') || 0),
    escalatedTickets: statusMap.get('Escalated') || 0,
    resolvedTickets: statusMap.get('Resolved') || 0,
    closedTickets: statusMap.get('Closed') || 0,
    archivedTickets: hydratedTickets.length - nonArchived.length,
    highPriorityOrAbove,
    overdueTickets,
    unassignedTickets,
    awaitingInternalAction,
    avgFirstResponseMinutes: firstRespCount > 0 ? Math.round(firstRespSum / firstRespCount) : null,
    avgResolutionMinutes: resCount > 0 ? Math.round(resSum / resCount) : null,
    statusDistribution: Array.from(statusMap.entries()).map(([status, count]) => ({ status, count })),
    priorityDistribution: Array.from(priorityMap.entries()).map(([priority, count]) => ({ priority, count })),
    categoryDistribution,
    sourceDistribution: Array.from(sourceMap.entries())
      .filter(([, count]) => count > 0)
      .map(([source, count]) => ({ source, count })),
    recurringCategories,
    lastAutomationRunAtIso: store.lastAutomationRun?.ranAtIso ?? null,
  };
}

export function buildSupportAiRecommendations(
  store: PersistedSupportStore,
  hydratedTickets: SupportTicketDoc[],
  existingProposals: AdvisorApprovalProposal[] = []
): SupportAiRecommendation[] {
  const nowIso = new Date().toISOString();
  const recs: SupportAiRecommendation[] = [];
  const active = hydratedTickets.filter(
    (t) => !t.archived && t.status !== 'Resolved' && t.status !== 'Closed'
  );

  const findQueued = (recId: string) => {
    const match = existingProposals.find((p) => {
      if (p.status === 'rejected' || p.status === 'dismissed' || p.status === 'completed') {
        return false;
      }
      return (p.improvementDraft?.notes || '').toLowerCase().includes(recId.toLowerCase());
    });
    return { queued: Boolean(match), proposalId: match?.id ?? null };
  };

  // 1. Possible duplicate open tickets
  for (let i = 0; i < active.length; i += 1) {
    for (let j = i + 1; j < active.length; j += 1) {
      const a = active[i];
      const b = active[j];
      const sameSite = a.websiteId && b.websiteId && a.websiteId === b.websiteId;
      const aWords = new Set(a.subject.toLowerCase().split(/\W+/).filter((w) => w.length > 3));
      const bWords = b.subject.toLowerCase().split(/\W+/).filter((w) => w.length > 3);
      const overlap = bWords.filter((w) => aWords.has(w)).length;
      if ((sameSite && a.category === b.category && overlap >= 1) || overlap >= 3) {
        const id = `sup-rec-dup-${a.id}-${b.id}`;
        const q = findQueued(id);
        recs.push({
          id,
          ticketId: a.id,
          websiteId: a.websiteId,
          title: `Possible duplicate tickets: ${a.id} & ${b.id}`,
          kind: 'duplicate_check',
          priority: 'medium',
          confidence: sameSite ? 'High' : 'Medium',
          verifiedEvidence: [
            `${a.id}: "${a.subject}" (${a.category}).`,
            `${b.id}: "${b.subject}" (${b.category}).`,
          ],
          aiInterpretation:
            'Similar subjects/categories may indicate duplicate requests from the same underlying issue. Records are NOT auto-merged.',
          suggestedNextAction:
            'Review both ticket workspaces manually and link or consolidate notes where appropriate.',
          relatedKbArticleIds: [],
          createdAtIso: nowIso,
          alreadyInQueue: q.queued,
          linkedProposalId: q.proposalId,
        });
        break;
      }
    }
    if (recs.length >= 4) break;
  }

  // 2. Escalation candidates (overdue / Urgent / Critical)
  for (const t of active) {
    if (t.sla?.resolutionOverdue || t.sla?.responseOverdue || (t.priority === 'Critical' && t.status !== 'Escalated')) {
      const id = `sup-rec-esc-${t.id}`;
      const q = findQueued(id);
      recs.push({
        id,
        ticketId: t.id,
        websiteId: t.websiteId,
        title: `Review escalation for ${t.id} (${t.priority})`,
        kind: 'escalation_check',
        priority: t.priority === 'Critical' ? 'critical' : 'high',
        confidence: 'High',
        verifiedEvidence: [
          `Ticket ${t.id} status is "${t.status}" with priority "${t.priority}".`,
          t.sla?.resolutionOverdue
            ? `Business elapsed time (${t.sla.businessElapsedMinutes}m) exceeded configured target (${t.sla.configuredResolutionMinutes}m).`
            : `Response target overdue or Critical ticket not yet escalated.`,
        ],
        aiInterpretation:
          'This ticket shows SLA pressure against internal configurable targets and warrants human review.',
        suggestedNextAction:
          'Confirm impact manually, assign an administrator, or escalate status after human review.',
        relatedKbArticleIds: store.kbArticles
          .filter((k) => k.status === 'Published internally' && k.category === t.category)
          .slice(0, 2)
          .map((k) => k.id),
        createdAtIso: nowIso,
        alreadyInQueue: q.queued,
        linkedProposalId: q.proposalId,
      });
    }
    if (recs.length >= 10) break;
  }

  // 3. Matching KB articles & summary hints for long histories
  for (const t of active) {
    const matchedKb = store.kbArticles.filter(
      (k) => k.status === 'Published internally' && k.category === t.category
    );
    if (matchedKb.length > 0 && !t.referencedKbIds.includes(matchedKb[0].id)) {
      const id = `sup-rec-kb-${t.id}-${matchedKb[0].id}`;
      const q = findQueued(id);
      recs.push({
        id,
        ticketId: t.id,
        websiteId: t.websiteId,
        title: `Relevant internal guide for ${t.id}: "${matchedKb[0].title}"`,
        kind: 'kb_match',
        priority: 'medium',
        confidence: 'Medium',
        verifiedEvidence: [
          `Ticket ${t.id} category "${t.category}" matches internal KB article "${matchedKb[0].title}".`,
        ],
        aiInterpretation:
          'Approved internal troubleshooting steps may accelerate manual investigation without replacing verification.',
        suggestedNextAction:
          'Open the Knowledge Base guide inside the ticket workspace and record verified findings manually.',
        relatedKbArticleIds: matchedKb.slice(0, 3).map((k) => k.id),
        createdAtIso: nowIso,
        alreadyInQueue: q.queued,
        linkedProposalId: q.proposalId,
      });
    }
    if (t.timeline.length >= 6) {
      const id = `sup-rec-sum-${t.id}`;
      const q = findQueued(id);
      recs.push({
        id,
        ticketId: t.id,
        websiteId: t.websiteId,
        title: `Timeline summary available for ${t.id} (${t.timeline.length} entries)`,
        kind: 'ticket_summary',
        priority: 'medium',
        confidence: 'High',
        verifiedEvidence: [
          `${t.timeline.length} timeline entries recorded. Latest status: "${t.status}".`,
          `Latest recorded update: ${t.timeline[0]?.message.slice(0, 120) || '—'}`,
        ],
        aiInterpretation:
          'Longer ticket threads benefit from concise internal handover notes to prevent missed troubleshooting steps.',
        suggestedNextAction:
          'Review the timeline and add a concise verified investigation update if handing over.',
        relatedKbArticleIds: [],
        createdAtIso: nowIso,
        alreadyInQueue: q.queued,
        linkedProposalId: q.proposalId,
      });
    }
    if (recs.length >= 16) break;
  }

  // 4. Recurring categories / website patterns
  const catCounts = new Map<string, number>();
  const siteCounts = new Map<string, number>();
  for (const t of hydratedTickets.filter((x) => !x.archived)) {
    catCounts.set(t.category, (catCounts.get(t.category) || 0) + 1);
    if (t.websiteId) siteCounts.set(t.websiteId, (siteCounts.get(t.websiteId) || 0) + 1);
  }
  for (const [cat, count] of catCounts.entries()) {
    if (count >= 2) {
      const id = `sup-rec-cat-${cat.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
      const q = findQueued(id);
      recs.push({
        id,
        ticketId: null,
        websiteId: null,
        title: `Recurring support category: ${cat} (${count} tickets)`,
        kind: 'recurring_issue',
        priority: 'medium',
        confidence: 'High',
        verifiedEvidence: [`${count} non-archived support tickets share category "${cat}".`],
        aiInterpretation:
          'Repeated requests in one category may justify documenting a reusable internal Knowledge Base article or preventive maintenance checklist.',
        suggestedNextAction:
          'Review tickets in this category and consider creating an internal KB guide after human review.',
        relatedKbArticleIds: [],
        createdAtIso: nowIso,
        alreadyInQueue: q.queued,
        linkedProposalId: q.proposalId,
      });
    }
  }
  for (const [siteId, count] of siteCounts.entries()) {
    if (count >= 2) {
      const id = `sup-rec-site-${siteId}`;
      const q = findQueued(id);
      recs.push({
        id,
        ticketId: null,
        websiteId: siteId,
        title: `Multiple tickets linked to website ${siteId} (${count} tickets)`,
        kind: 'website_pattern',
        priority: 'high',
        confidence: 'High',
        verifiedEvidence: [`${count} support tickets are explicitly linked to website record ${siteId}.`],
        aiInterpretation:
          'Multiple requests on a single registered website may reflect an underlying hosting, plugin, or maintenance gap.',
        suggestedNextAction:
          'Check Care & Maintenance health checks, backup status, and open incidents for this website.',
        relatedKbArticleIds: [],
        createdAtIso: nowIso,
        alreadyInQueue: q.queued,
        linkedProposalId: q.proposalId,
      });
    }
  }

  return recs.slice(0, 20);
}

export function getSupportBiAggregateMetrics(): SupportBiAggregateMetrics {
  const store = readRawStore();
  const hydrated = store.tickets.map((t) => hydrateTicket(t, store.slaConfig));
  return buildMetrics(store, hydrated);
}

export function getSupportDeskSnapshot(
  existingProposals: AdvisorApprovalProposal[] = []
): SupportDeskSnapshot {
  const store = readRawStore();
  const hydrated = store.tickets.map((t) => hydrateTicket(t, store.slaConfig));
  const metrics = buildMetrics(store, hydrated);
  const recommendations = buildSupportAiRecommendations(store, hydrated, existingProposals);
  const admins = Array.from(
    new Set(
      hydrated
        .map((t) => t.assignedAdmin)
        .filter((a): a is string => Boolean(a))
        .concat(['Admin'])
    )
  ).sort();
  return {
    version: STORE_VERSION,
    tickets: hydrated,
    kbArticles: store.kbArticles,
    slaConfig: store.slaConfig,
    reminders: store.reminders,
    activityLog: store.activityLog,
    lastAutomationRun: store.lastAutomationRun,
    metrics,
    recommendations,
    knownAdmins: admins,
    privacyNotice: PRIVACY_NOTICE,
    communicationNotice: COMMUNICATION_NOTICE,
  };
}

/* ============================================================================
 * Ticket CRUD & Lifecycle Actions
 * ========================================================================== */

export function createSupportTicket(
  input: Record<string, unknown>,
  actor: string
): SupportTicketDoc {
  const subject = cleanText(input.subject, 160);
  if (subject.length < 3) {
    throw new Error('Ticket subject is required (minimum 3 characters).');
  }
  const description = cleanText(input.description, 3000);
  if (description.length < 5) {
    throw new Error('Request description is required (minimum 5 characters).');
  }
  const catRaw = String(input.category || 'WordPress Technical Support');
  const category = VALID_CATEGORIES.has(catRaw as SupportTicketCategory)
    ? (catRaw as SupportTicketCategory)
    : 'Other';
  const prioRaw = String(input.priority || 'Normal');
  const priority = VALID_PRIORITIES.has(prioRaw as SupportTicketPriority)
    ? (prioRaw as SupportTicketPriority)
    : 'Normal';
  const sourceRaw = String(input.source || 'Unknown');
  const source = VALID_SOURCES.has(sourceRaw as SupportRequestSource)
    ? (sourceRaw as SupportRequestSource)
    : 'Unknown';

  const requesterEmail = cleanText(input.requesterEmail, 254).toLowerCase();
  if (requesterEmail && !isValidEmail(requesterEmail)) {
    throw new Error('Requester email address is invalid.');
  }

  // Validate explicit Care & Maintenance associations (never guess by name/email)
  const careSnap = getCareOperationsSnapshot([]);
  const clientIdRaw = cleanText(input.clientId, 80);
  const websiteIdRaw = cleanText(input.websiteId, 80);
  const planIdRaw = cleanText(input.maintenancePlanId, 80);
  const incidentIdRaw = cleanText(input.relatedIncidentId, 80);
  const taskIdRaw = cleanText(input.relatedTaskId, 80);

  let clientId: string | null = null;
  if (clientIdRaw) {
    if (!careSnap.clients.some((c) => c.id === clientIdRaw)) {
      throw new Error('Explicitly selected client record does not exist.');
    }
    clientId = clientIdRaw;
  }
  let websiteId: string | null = null;
  if (websiteIdRaw) {
    const site = careSnap.websites.find((w) => w.id === websiteIdRaw);
    if (!site) {
      throw new Error('Explicitly selected website record does not exist.');
    }
    websiteId = site.id;
    if (!clientId) clientId = site.clientId;
  }
  const maintenancePlanId =
    planIdRaw && careSnap.plans.some((p) => p.id === planIdRaw) ? planIdRaw : null;
  const relatedIncidentId =
    incidentIdRaw && careSnap.incidents.some((i) => i.id === incidentIdRaw) ? incidentIdRaw : null;
  const relatedTaskId =
    taskIdRaw && careSnap.tasks.some((t) => t.id === taskIdRaw) ? taskIdRaw : null;

  let dueDateIso: string | null = null;
  if (typeof input.dueDateIso === 'string' && input.dueDateIso.trim()) {
    const ms = Date.parse(input.dueDateIso.trim());
    if (!Number.isFinite(ms)) throw new Error('Invalid dueDateIso format.');
    dueDateIso = new Date(ms).toISOString();
  }

  const assignedAdmin = cleanText(input.assignedAdmin, 80) || null;
  const initialStatus: SupportTicketStatus = assignedAdmin ? 'Assigned' : 'New';
  const nowIso = new Date().toISOString();

  const store = readRawStore();
  const year = new Date().getUTCFullYear();
  const seq = store.nextTicketSeq;
  store.nextTicketSeq = seq + 1;
  const ticketId = `SUP-${year}-${String(seq).padStart(4, '0')}`;

  const ticket: SupportTicketDoc = {
    id: ticketId,
    subject,
    description,
    category,
    priority,
    status: initialStatus,
    source,
    clientId,
    websiteId,
    maintenancePlanId,
    requesterName: cleanText(input.requesterName, 120),
    requesterEmail,
    assignedAdmin,
    dueDateIso,
    resolutionSummary: '',
    internalNotesSummary: cleanText(input.internalNotesSummary, 1000),
    relatedIncidentId,
    relatedTaskId,
    referencedKbIds: [],
    firstResponseAtIso: null,
    resolvedAtIso: null,
    closedAtIso: null,
    archived: false,
    archivedAtIso: null,
    timeline: [
      {
        id: makeId('tl'),
        atIso: nowIso,
        actor,
        type: 'created',
        visibility: 'internal_only',
        toValue: initialStatus,
        message: `Ticket created via source "${source}" (${category}, ${priority}).`,
      },
    ],
    statusHistory: [
      {
        id: makeId('sh'),
        atIso: nowIso,
        actor,
        fromStatus: null,
        toStatus: initialStatus,
        note: `Initial intake via ${source}.`,
      },
    ],
    createdAtIso: nowIso,
    updatedAtIso: nowIso,
  };

  store.tickets = [ticket, ...store.tickets];
  appendActivity(store, {
    actor,
    entityType: 'ticket',
    entityId: ticket.id,
    ticketId: ticket.id,
    action: 'created',
    summary: `Created ticket ${ticket.id} ("${ticket.subject}") — ${priority}, source: ${source}.`,
    internalOnly: false,
  });
  writeRawStore(store);
  return hydrateTicket(ticket, store.slaConfig);
}

export function updateSupportTicket(
  id: string,
  input: Record<string, unknown>,
  actor: string
): SupportTicketDoc {
  const store = readRawStore();
  const ticket = store.tickets.find((t) => t.id === id);
  if (!ticket) throw new Error('Support ticket not found.');
  const nowIso = new Date().toISOString();
  const careSnap = getCareOperationsSnapshot([]);

  if (input.subject !== undefined) {
    const subject = cleanText(input.subject, 160);
    if (subject.length < 3) throw new Error('Subject must be at least 3 characters.');
    ticket.subject = subject;
  }
  if (input.description !== undefined) {
    const description = cleanText(input.description, 3000);
    if (description.length < 5) throw new Error('Description must be at least 5 characters.');
    ticket.description = description;
  }
  if (input.category !== undefined) {
    const c = String(input.category);
    if (!VALID_CATEGORIES.has(c as SupportTicketCategory)) throw new Error('Invalid category.');
    ticket.category = c as SupportTicketCategory;
  }
  if (input.source !== undefined) {
    const src = String(input.source);
    if (!VALID_SOURCES.has(src as SupportRequestSource)) throw new Error('Invalid request source.');
    ticket.source = src as SupportRequestSource;
  }
  if (input.priority !== undefined) {
    const p = String(input.priority);
    if (!VALID_PRIORITIES.has(p as SupportTicketPriority)) throw new Error('Invalid priority.');
    if (p !== ticket.priority) {
      ticket.timeline.unshift({
        id: makeId('tl'),
        atIso: nowIso,
        actor,
        type: 'priority_change',
        visibility: 'internal_only',
        fromValue: ticket.priority,
        toValue: p,
        message: `Priority changed from ${ticket.priority} to ${p}.`,
      });
      ticket.priority = p as SupportTicketPriority;
    }
  }
  if (input.assignedAdmin !== undefined) {
    const nextAdmin = input.assignedAdmin === null ? null : cleanText(input.assignedAdmin, 80) || null;
    if (nextAdmin !== ticket.assignedAdmin) {
      ticket.timeline.unshift({
        id: makeId('tl'),
        atIso: nowIso,
        actor,
        type: 'assignment_change',
        visibility: 'internal_only',
        fromValue: ticket.assignedAdmin || 'Unassigned',
        toValue: nextAdmin || 'Unassigned',
        message: `Assigned administrator changed to ${nextAdmin || 'Unassigned'}.`,
      });
      ticket.assignedAdmin = nextAdmin;
    }
  }
  if (input.status !== undefined) {
    const st = String(input.status);
    if (!VALID_STATUSES.has(st as SupportTicketStatus)) throw new Error('Invalid ticket status.');
    const nextStatus = st as SupportTicketStatus;
    if (nextStatus !== ticket.status) {
      const prevStatus = ticket.status;
      ticket.statusHistory.unshift({
        id: makeId('sh'),
        atIso: nowIso,
        actor,
        fromStatus: prevStatus,
        toStatus: nextStatus,
        note: cleanText(input.statusNote, 300) || `Status moved from ${prevStatus} to ${nextStatus}.`,
      });
      ticket.timeline.unshift({
        id: makeId('tl'),
        atIso: nowIso,
        actor,
        type: nextStatus === 'Resolved' ? 'resolution_update' : 'status_change',
        visibility: 'internal_only',
        fromValue: prevStatus,
        toValue: nextStatus,
        message: `Status changed from ${prevStatus} to ${nextStatus}.${cleanText(input.statusNote, 200) ? ` Note: ${cleanText(input.statusNote, 200)}` : ''}`,
      });
      ticket.status = nextStatus;
      if (nextStatus === 'Resolved') {
        ticket.resolvedAtIso = nowIso;
      } else if (nextStatus === 'Closed') {
        ticket.closedAtIso = nowIso;
        if (!ticket.resolvedAtIso) ticket.resolvedAtIso = nowIso;
      } else if (prevStatus === 'Resolved' || prevStatus === 'Closed') {
        // Reopened — retain history, clear active resolved marker for fresh SLA tracking
        ticket.resolvedAtIso = null;
        ticket.closedAtIso = null;
      }
      // NOTE: Resolving a ticket intentionally does NOT auto-close linked incidents or maintenance tasks.
    }
  }
  if (input.resolutionSummary !== undefined) {
    ticket.resolutionSummary = cleanText(input.resolutionSummary, 1600);
  }
  if (input.internalNotesSummary !== undefined) {
    ticket.internalNotesSummary = cleanText(input.internalNotesSummary, 1200);
  }
  if (input.dueDateIso !== undefined) {
    if (!input.dueDateIso) {
      ticket.dueDateIso = null;
    } else {
      const ms = Date.parse(String(input.dueDateIso));
      if (!Number.isFinite(ms)) throw new Error('Invalid dueDateIso.');
      ticket.dueDateIso = new Date(ms).toISOString();
    }
  }
  if (input.clientId !== undefined) {
    const cid = input.clientId ? cleanText(input.clientId, 80) : null;
    if (cid && !careSnap.clients.some((c) => c.id === cid)) {
      throw new Error('Selected client does not exist.');
    }
    ticket.clientId = cid;
  }
  if (input.websiteId !== undefined) {
    const wid = input.websiteId ? cleanText(input.websiteId, 80) : null;
    if (wid && !careSnap.websites.some((w) => w.id === wid)) {
      throw new Error('Selected website does not exist.');
    }
    ticket.websiteId = wid;
  }
  if (input.relatedIncidentId !== undefined) {
    const incId = input.relatedIncidentId ? cleanText(input.relatedIncidentId, 80) : null;
    if (incId && !careSnap.incidents.some((i) => i.id === incId)) {
      throw new Error('Linked incident does not exist.');
    }
    if (incId !== ticket.relatedIncidentId) {
      ticket.relatedIncidentId = incId;
      ticket.timeline.unshift({
        id: makeId('tl'),
        atIso: nowIso,
        actor,
        type: 'linked_record',
        visibility: 'internal_only',
        message: incId ? `Linked incident ${incId}.` : 'Unlinked incident reference.',
      });
    }
  }
  if (input.relatedTaskId !== undefined) {
    const taskId = input.relatedTaskId ? cleanText(input.relatedTaskId, 80) : null;
    if (taskId && !careSnap.tasks.some((t) => t.id === taskId)) {
      throw new Error('Linked maintenance task does not exist.');
    }
    if (taskId !== ticket.relatedTaskId) {
      ticket.relatedTaskId = taskId;
      ticket.timeline.unshift({
        id: makeId('tl'),
        atIso: nowIso,
        actor,
        type: 'linked_record',
        visibility: 'internal_only',
        message: taskId ? `Linked maintenance task ${taskId}.` : 'Unlinked maintenance task reference.',
      });
    }
  }
  if (Array.isArray(input.referencedKbIds)) {
    const validKb = new Set(store.kbArticles.map((k) => k.id));
    ticket.referencedKbIds = Array.from(
      new Set(input.referencedKbIds.map((x) => cleanText(x, 80)).filter((x) => validKb.has(x)))
    ).slice(0, 12);
  }

  ticket.timeline = ticket.timeline.slice(0, MAX_TIMELINE_ENTRIES);
  ticket.updatedAtIso = nowIso;
  appendActivity(store, {
    actor,
    entityType: 'ticket',
    entityId: ticket.id,
    ticketId: ticket.id,
    action: 'updated',
    summary: `Updated ticket ${ticket.id} (status: ${ticket.status}, priority: ${ticket.priority}).`,
    internalOnly: true,
  });
  writeRawStore(store);
  return hydrateTicket(ticket, store.slaConfig);
}

export function archiveSupportTicket(
  id: string,
  archived: boolean,
  actor: string
): SupportTicketDoc {
  const store = readRawStore();
  const ticket = store.tickets.find((t) => t.id === id);
  if (!ticket) throw new Error('Support ticket not found.');
  const nowIso = new Date().toISOString();
  ticket.archived = archived;
  ticket.archivedAtIso = archived ? nowIso : null;
  ticket.updatedAtIso = nowIso;
  ticket.timeline.unshift({
    id: makeId('tl'),
    atIso: nowIso,
    actor,
    type: 'status_change',
    visibility: 'internal_only',
    message: archived
      ? 'Ticket archived (full service history preserved).'
      : 'Ticket restored from archive.',
  });
  appendActivity(store, {
    actor,
    entityType: 'ticket',
    entityId: ticket.id,
    ticketId: ticket.id,
    action: archived ? 'archived' : 'restored',
    summary: `${archived ? 'Archived' : 'Restored'} ticket ${ticket.id} (history preserved).`,
    internalOnly: true,
  });
  writeRawStore(store);
  return hydrateTicket(ticket, store.slaConfig);
}

export function addSupportTicketEntry(
  id: string,
  input: Record<string, unknown>,
  actor: string
): SupportTicketDoc {
  const store = readRawStore();
  const ticket = store.tickets.find((t) => t.id === id);
  if (!ticket) throw new Error('Support ticket not found.');
  const message = cleanText(input.message, 2500);
  if (message.length < 2) throw new Error('Entry message cannot be empty.');
  const typeRaw = String(input.type || 'internal_note');
  if (!VALID_ENTRY_TYPES.has(typeRaw as SupportTimelineEntryType)) {
    throw new Error('Invalid timeline entry type.');
  }
  const type = typeRaw as SupportTimelineEntryType;
  const visRaw = String(input.visibility || (type === 'client_message_record' || type === 'support_response_record' ? 'client_communication_record' : 'internal_only'));
  const visibility: SupportEntryVisibility =
    visRaw === 'client_communication_record' && type !== 'internal_note' && type !== 'investigation_update'
      ? 'client_communication_record'
      : 'internal_only';

  const nowIso = new Date().toISOString();
  ticket.timeline.unshift({
    id: makeId('tl'),
    atIso: nowIso,
    actor,
    type,
    visibility,
    message,
  });
  ticket.timeline = ticket.timeline.slice(0, MAX_TIMELINE_ENTRIES);
  if (type === 'support_response_record' && !ticket.firstResponseAtIso) {
    ticket.firstResponseAtIso = nowIso;
  }
  ticket.updatedAtIso = nowIso;
  appendActivity(store, {
    actor,
    entityType: 'ticket',
    entityId: ticket.id,
    ticketId: ticket.id,
    action: `entry:${type}`,
    summary: `Recorded ${type.replace(/_/g, ' ')} on ${ticket.id} (${visibility}).`,
    internalOnly: visibility === 'internal_only',
  });
  writeRawStore(store);
  return hydrateTicket(ticket, store.slaConfig);
}

export function createIncidentFromTicket(
  ticketId: string,
  actor: string
): { ticket: SupportTicketDoc; incidentId: string } {
  const store = readRawStore();
  const ticket = store.tickets.find((t) => t.id === ticketId);
  if (!ticket) throw new Error('Support ticket not found.');
  if (!ticket.websiteId) {
    throw new Error('Associate this ticket with a registered website before creating an incident.');
  }
  const sevMap: Record<SupportTicketPriority, string> = {
    Low: 'Low',
    Normal: 'Medium',
    High: 'High',
    Urgent: 'High',
    Critical: 'Critical',
  };
  const prioMap: Record<SupportTicketPriority, string> = {
    Low: 'low',
    Normal: 'medium',
    High: 'high',
    Urgent: 'high',
    Critical: 'critical',
  };
  const incident = createCareIncident(
    {
      websiteId: ticket.websiteId,
      title: `[${ticket.id}] ${ticket.subject}`.slice(0, 140),
      type: ticket.category.toLowerCase().includes('security')
        ? 'security_alert'
        : ticket.category.toLowerCase().includes('speed')
          ? 'slow_performance'
          : ticket.category.toLowerCase().includes('backup')
            ? 'backup_failure'
            : ticket.category.toLowerCase().includes('plugin')
              ? 'plugin_conflict'
              : 'other',
      severity: sevMap[ticket.priority],
      priority: prioMap[ticket.priority],
      description: `Created from support ticket ${ticket.id}. ${ticket.description.slice(0, 600)}`,
    },
    actor
  );
  ticket.relatedIncidentId = incident.id;
  const nowIso = new Date().toISOString();
  ticket.updatedAtIso = nowIso;
  ticket.timeline.unshift({
    id: makeId('tl'),
    atIso: nowIso,
    actor,
    type: 'linked_record',
    visibility: 'internal_only',
    message: `Created and linked Care incident ${incident.id}. Independent status lifecycle preserved.`,
  });
  appendActivity(store, {
    actor,
    entityType: 'ticket',
    entityId: ticket.id,
    ticketId: ticket.id,
    action: 'incident_created',
    summary: `Created Care incident ${incident.id} from ticket ${ticket.id}.`,
    internalOnly: true,
  });
  writeRawStore(store);
  return { ticket: hydrateTicket(ticket, store.slaConfig), incidentId: incident.id };
}

export function createMaintenanceTaskFromTicket(
  ticketId: string,
  dueDateIso: unknown,
  actor: string
): { ticket: SupportTicketDoc; taskId: string } {
  const store = readRawStore();
  const ticket = store.tickets.find((t) => t.id === ticketId);
  if (!ticket) throw new Error('Support ticket not found.');
  if (!ticket.websiteId) {
    throw new Error('Associate this ticket with a registered website before creating a maintenance task.');
  }
  const prioMap: Record<SupportTicketPriority, string> = {
    Low: 'low',
    Normal: 'medium',
    High: 'high',
    Urgent: 'high',
    Critical: 'critical',
  };
  const task = createCareMaintenanceTask(
    {
      websiteId: ticket.websiteId,
      title: `[${ticket.id}] ${ticket.subject}`.slice(0, 140),
      frequency: 'one_time',
      priority: prioMap[ticket.priority],
      dueDateIso:
        typeof dueDateIso === 'string' && dueDateIso.trim()
          ? dueDateIso.trim()
          : new Date(Date.now() + 3 * 86_400_000).toISOString(),
      description: `Follow-up maintenance task from support ticket ${ticket.id}. ${ticket.description.slice(0, 500)}`,
    },
    actor
  );
  ticket.relatedTaskId = task.id;
  const nowIso = new Date().toISOString();
  ticket.updatedAtIso = nowIso;
  ticket.timeline.unshift({
    id: makeId('tl'),
    atIso: nowIso,
    actor,
    type: 'linked_record',
    visibility: 'internal_only',
    message: `Created and linked Maintenance task ${task.id}. Human execution required; independent status lifecycle preserved.`,
  });
  appendActivity(store, {
    actor,
    entityType: 'ticket',
    entityId: ticket.id,
    ticketId: ticket.id,
    action: 'task_created',
    summary: `Created Maintenance task ${task.id} from ticket ${ticket.id}.`,
    internalOnly: true,
  });
  writeRawStore(store);
  return { ticket: hydrateTicket(ticket, store.slaConfig), taskId: task.id };
}

/* ============================================================================
 * Internal Knowledge Base CRUD (never exposed publicly)
 * ========================================================================== */

export function createKbArticle(
  input: Record<string, unknown>,
  actor: string
): SupportKbArticleDoc {
  const title = cleanText(input.title, 160);
  if (title.length < 3) throw new Error('Knowledge base title is required.');
  const catRaw = String(input.category || 'WordPress Technical Support');
  const category = VALID_CATEGORIES.has(catRaw as SupportTicketCategory)
    ? (catRaw as SupportTicketCategory)
    : 'Other';
  const stRaw = String(input.status || 'Draft');
  const status = VALID_KB_STATUSES.has(stRaw as SupportKbStatus)
    ? (stRaw as SupportKbStatus)
    : 'Draft';
  const tags = Array.isArray(input.tags)
    ? input.tags.map((t) => cleanText(t, 40)).filter(Boolean).slice(0, 12)
    : typeof input.tags === 'string'
      ? input.tags.split(',').map((t) => cleanText(t, 40)).filter(Boolean).slice(0, 12)
      : [];
  const relatedTicketIds = Array.isArray(input.relatedTicketIds)
    ? input.relatedTicketIds.map((t) => cleanText(t, 40)).filter(Boolean).slice(0, 20)
    : [];
  const nowIso = new Date().toISOString();
  const store = readRawStore();
  const article: SupportKbArticleDoc = {
    id: makeId('kb'),
    title,
    category,
    problemDescription: cleanText(input.problemDescription, 2000),
    troubleshootingSteps: cleanText(input.troubleshootingSteps, 4000),
    recommendedResolution: cleanText(input.recommendedResolution, 2500),
    relatedTicketIds,
    relatedMaintenanceIssue: cleanText(input.relatedMaintenanceIssue, 200),
    tags,
    status,
    author: actor,
    createdAtIso: nowIso,
    updatedAtIso: nowIso,
  };
  store.kbArticles = [article, ...store.kbArticles];
  appendActivity(store, {
    actor,
    entityType: 'kb',
    entityId: article.id,
    ticketId: null,
    action: 'created',
    summary: `Created internal KB article "${article.title}" (${article.status}).`,
    internalOnly: true,
  });
  writeRawStore(store);
  return article;
}

export function updateKbArticle(
  id: string,
  input: Record<string, unknown>,
  actor: string
): SupportKbArticleDoc {
  const store = readRawStore();
  const article = store.kbArticles.find((k) => k.id === id);
  if (!article) throw new Error('Knowledge base article not found.');
  if (input.title !== undefined) {
    const title = cleanText(input.title, 160);
    if (title.length < 3) throw new Error('Title must be at least 3 characters.');
    article.title = title;
  }
  if (input.category !== undefined && VALID_CATEGORIES.has(input.category as SupportTicketCategory)) {
    article.category = input.category as SupportTicketCategory;
  }
  if (input.status !== undefined && VALID_KB_STATUSES.has(input.status as SupportKbStatus)) {
    article.status = input.status as SupportKbStatus;
  }
  if (input.problemDescription !== undefined) {
    article.problemDescription = cleanText(input.problemDescription, 2000);
  }
  if (input.troubleshootingSteps !== undefined) {
    article.troubleshootingSteps = cleanText(input.troubleshootingSteps, 4000);
  }
  if (input.recommendedResolution !== undefined) {
    article.recommendedResolution = cleanText(input.recommendedResolution, 2500);
  }
  if (input.relatedMaintenanceIssue !== undefined) {
    article.relatedMaintenanceIssue = cleanText(input.relatedMaintenanceIssue, 200);
  }
  if (input.tags !== undefined) {
    article.tags = Array.isArray(input.tags)
      ? input.tags.map((t) => cleanText(t, 40)).filter(Boolean).slice(0, 12)
      : String(input.tags).split(',').map((t) => cleanText(t, 40)).filter(Boolean).slice(0, 12);
  }
  article.updatedAtIso = new Date().toISOString();
  appendActivity(store, {
    actor,
    entityType: 'kb',
    entityId: article.id,
    ticketId: null,
    action: 'updated',
    summary: `Updated internal KB article "${article.title}" (${article.status}).`,
    internalOnly: true,
  });
  writeRawStore(store);
  return article;
}

/* ============================================================================
 * SLA Configuration
 * ========================================================================== */

export function updateSupportSlaConfig(
  input: unknown,
  actor: string
): SupportSlaConfig {
  const store = readRawStore();
  store.slaConfig = sanitizeSlaConfig(input, store.slaConfig);
  appendActivity(store, {
    actor,
    entityType: 'sla_settings',
    entityId: 'sla',
    ticketId: null,
    action: 'updated',
    summary: `Updated internal SLA tracking targets (${store.slaConfig.timezone}, pauseOnWaitingClient=${store.slaConfig.pauseOnWaitingClient}).`,
    internalOnly: true,
  });
  writeRawStore(store);
  return store.slaConfig;
}

/* ============================================================================
 * Internal Automation & Duplicate-Preventing Reminders (zero auto emails)
 * ========================================================================== */

export function runSupportInternalAutomation(actor: string): SupportAutomationRunResult {
  if (automationLock) {
    throw new Error('A Support Desk automation check is already running. Please wait.');
  }
  automationLock = true;
  try {
    const store = readRawStore();
    const hydrated = store.tickets.map((t) => hydrateTicket(t, store.slaConfig));
    const nowIso = new Date().toISOString();
    const nowMs = Date.now();
    const activeKeys = new Set(
      store.reminders.filter((r) => !r.acknowledged).map((r) => r.dedupeKey)
    );

    let overdueDetected = 0;
    let unassignedUrgentDetected = 0;
    let escalationRemindersDetected = 0;
    let awaitingInternalDetected = 0;
    let staleTicketsDetected = 0;
    let newRemindersCreated = 0;
    let duplicatesSkipped = 0;

    const addRem = (
      dedupeKey: string,
      payload: Omit<
        SupportReminderDoc,
        'id' | 'dedupeKey' | 'detectedAtIso' | 'acknowledged' | 'acknowledgedAtIso' | 'acknowledgedBy'
      >
    ) => {
      if (activeKeys.has(dedupeKey)) {
        duplicatesSkipped += 1;
        return;
      }
      activeKeys.add(dedupeKey);
      store.reminders.unshift({
        id: makeId('srem'),
        dedupeKey,
        detectedAtIso: nowIso,
        acknowledged: false,
        acknowledgedAtIso: null,
        acknowledgedBy: null,
        ...payload,
      });
      newRemindersCreated += 1;
    };

    const catCounts = new Map<SupportTicketCategory, number>();
    const active = hydrated.filter(
      (t) => !t.archived && t.status !== 'Resolved' && t.status !== 'Closed'
    );

    for (const t of active) {
      catCounts.set(t.category, (catCounts.get(t.category) || 0) + 1);
      if (t.sla?.responseOverdue || t.sla?.resolutionOverdue) {
        overdueDetected += 1;
        addRem(`overdue:${t.id}`, {
          category: 'overdue_ticket',
          severity: t.priority === 'Critical' ? 'critical' : 'high',
          ticketId: t.id,
          websiteId: t.websiteId,
          title: `SLA target overdue: ${t.id}`,
          message: `"${t.subject}" exceeded its internal configured ${t.sla.resolutionOverdue ? 'resolution' : 'first-response'} target.`,
        });
      }
      if (!t.assignedAdmin && (t.priority === 'Urgent' || t.priority === 'Critical')) {
        unassignedUrgentDetected += 1;
        addRem(`unassigned-urgent:${t.id}`, {
          category: 'unassigned_urgent',
          severity: 'critical',
          ticketId: t.id,
          websiteId: t.websiteId,
          title: `Unassigned ${t.priority} ticket: ${t.id}`,
          message: `"${t.subject}" requires administrator assignment.`,
        });
      }
      if (t.sla?.escalationThresholdReached && t.status !== 'Escalated') {
        escalationRemindersDetected += 1;
        addRem(`escalation-warn:${t.id}`, {
          category: 'escalation_warning',
          severity: 'high',
          ticketId: t.id,
          websiteId: t.websiteId,
          title: `Approaching SLA threshold: ${t.id}`,
          message: `"${t.subject}" reached ${store.slaConfig.escalationThresholdPercent}% of its internal resolution target.`,
        });
      }
      if (t.status === 'Waiting for Internal Team' || t.status === 'New' || t.status === 'Open') {
        awaitingInternalDetected += 1;
      }
      const updatedMs = parseTimestamp(t.updatedAtIso);
      if (
        updatedMs !== null &&
        nowMs - updatedMs > store.slaConfig.staleTicketHours * 3_600_000
      ) {
        staleTicketsDetected += 1;
        addRem(`stale:${t.id}`, {
          category: 'stale_ticket',
          severity: 'medium',
          ticketId: t.id,
          websiteId: t.websiteId,
          title: `No recent update: ${t.id}`,
          message: `"${t.subject}" has not been updated in over ${store.slaConfig.staleTicketHours} hours.`,
        });
      }
    }

    let recurringCategoriesDetected = 0;
    for (const [cat, count] of catCounts.entries()) {
      if (count >= 2) {
        recurringCategoriesDetected += 1;
        addRem(`recurring-cat:${cat.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`, {
          category: 'recurring_issue',
          severity: 'medium',
          ticketId: null,
          websiteId: null,
          title: `Recurring issue category: ${cat}`,
          message: `${count} active tickets share "${cat}". Consider reviewing root cause or internal KB coverage.`,
        });
      }
    }

    store.reminders = store.reminders.slice(0, MAX_REMINDERS);

    const dailySummary = `Daily Support Summary (${nowIso.slice(0, 10)}): ${active.length} active ticket(s), ${overdueDetected} overdue, ${unassignedUrgentDetected} unassigned urgent/critical, ${awaitingInternalDetected} awaiting internal action, ${staleTicketsDetected} stale. ${newRemindersCreated} new reminder(s) created, ${duplicatesSkipped} duplicate(s) skipped. No external emails or automatic status changes executed.`;

    const result: SupportAutomationRunResult = {
      ranAtIso: nowIso,
      actor,
      overdueDetected,
      unassignedUrgentDetected,
      escalationRemindersDetected,
      awaitingInternalDetected,
      staleTicketsDetected,
      recurringCategoriesDetected,
      newRemindersCreated,
      duplicatesSkipped,
      dailySummary,
    };
    store.lastAutomationRun = result;
    appendActivity(store, {
      actor,
      entityType: 'automation',
      entityId: 'support-automation',
      ticketId: null,
      action: 'ran_internal_check',
      summary: dailySummary,
      internalOnly: true,
    });
    writeRawStore(store);
    return result;
  } finally {
    automationLock = false;
  }
}

export function acknowledgeSupportReminder(
  id: string,
  actor: string
): SupportReminderDoc {
  const store = readRawStore();
  const rem = store.reminders.find((r) => r.id === id);
  if (!rem) throw new Error('Support reminder not found.');
  rem.acknowledged = true;
  rem.acknowledgedAtIso = new Date().toISOString();
  rem.acknowledgedBy = actor;
  writeRawStore(store);
  return rem;
}

/* ============================================================================
 * Reporting & Formula-Safe CSV Export
 * ========================================================================== */

function resolveWindow(
  type: SupportReportType,
  startDate?: string,
  endDate?: string
): { label: string; startMs: number | null; endMs: number | null; startDateIso: string | null; endDateIso: string | null } {
  if (type === 'custom') {
    const s = (startDate || '').trim();
    const e = (endDate || '').trim();
    if (!isValidIsoDateOnly(s) || !isValidIsoDateOnly(e)) {
      throw new Error('Custom report requires valid startDate and endDate in YYYY-MM-DD format.');
    }
    const startMs = Date.parse(`${s}T00:00:00.000Z`);
    const endMs = Date.parse(`${e}T23:59:59.999Z`);
    if (startMs > endMs) throw new Error('startDate must be on or before endDate.');
    return {
      label: `${s} to ${e}`,
      startMs,
      endMs,
      startDateIso: new Date(startMs).toISOString(),
      endDateIso: new Date(endMs).toISOString(),
    };
  }
  const days = type === 'daily' ? 1 : type === 'weekly' ? 7 : 30;
  const endMs = Date.now();
  const startMs = endMs - days * 86_400_000;
  return {
    label: type === 'daily' ? 'Last 24 Hours' : type === 'weekly' ? 'Last 7 Days' : 'Last 30 Days',
    startMs,
    endMs,
    startDateIso: new Date(startMs).toISOString(),
    endDateIso: new Date(endMs).toISOString(),
  };
}

export function generateSupportReport(options: {
  reportType: SupportReportType;
  audience: SupportReportAudience;
  subjectId?: string;
  startDate?: string;
  endDate?: string;
}): SupportReportPayload {
  const store = readRawStore();
  const careSnap = getCareOperationsSnapshot([]);
  const isClientFacing = options.audience === 'client';
  const win = resolveWindow(options.reportType, options.startDate, options.endDate);

  let tickets = store.tickets
    .filter((t) => !t.archived)
    .map((t) => hydrateTicket(t, store.slaConfig));

  if (win.startMs !== null && win.endMs !== null) {
    tickets = tickets.filter((t) => {
      const ms = parseTimestamp(t.createdAtIso);
      return ms !== null && ms >= win.startMs! && ms <= win.endMs!;
    });
  }

  let subjectLabel = 'All Support Tickets';
  if (options.reportType === 'client_internal') {
    const client = careSnap.clients.find((c) => c.id === options.subjectId);
    if (!client) throw new Error('Valid client subjectId is required for client report.');
    subjectLabel = `Client: ${client.name}`;
    tickets = tickets.filter((t) => t.clientId === client.id);
  } else if (options.reportType === 'website_technical') {
    const site = careSnap.websites.find((w) => w.id === options.subjectId);
    if (!site) throw new Error('Valid website subjectId is required for website technical report.');
    subjectLabel = `Website: ${site.name} (${site.domain})`;
    tickets = tickets.filter((t) => t.websiteId === site.id);
  }

  const metrics = buildMetrics(store, tickets);
  const sections: SupportReportSection[] = [
    {
      id: 'summary',
      heading: '1. Support Volume Summary',
      summary: `${tickets.length} ticket(s) recorded in period (${win.label}).`,
      rows: [
        { label: 'Total Tickets', value: String(metrics.totalTickets) },
        { label: 'Active Tickets', value: String(metrics.activeTickets) },
        { label: 'Overdue (Internal Target)', value: String(metrics.overdueTickets) },
        { label: 'Escalated', value: String(metrics.escalatedTickets) },
        { label: 'Resolved / Closed', value: `${metrics.resolvedTickets} / ${metrics.closedTickets}` },
        {
          label: 'Avg First Recorded Response',
          value: metrics.avgFirstResponseMinutes !== null ? `${metrics.avgFirstResponseMinutes} min` : 'No responses recorded',
        },
        {
          label: 'Avg Resolution Time',
          value: metrics.avgResolutionMinutes !== null ? `${metrics.avgResolutionMinutes} min` : 'No resolutions recorded',
        },
      ],
    },
    {
      id: 'status-priority',
      heading: '2. Status & Priority Distribution',
      summary: 'Breakdown by ticket lifecycle status and priority.',
      rows: [
        ...metrics.statusDistribution
          .filter((s) => s.count > 0)
          .map((s) => ({ label: `Status: ${s.status}`, value: String(s.count) })),
        ...metrics.priorityDistribution
          .filter((p) => p.count > 0)
          .map((p) => ({ label: `Priority: ${p.priority}`, value: String(p.count) })),
      ],
    },
    {
      id: 'categories',
      heading: '3. Category & Source Breakdown',
      summary: 'Recorded categories and intake channels (never guessed).',
      rows: [
        ...metrics.categoryDistribution.map((c) => ({ label: c.category, value: String(c.count) })),
        ...metrics.sourceDistribution.map((s) => ({ label: `Source: ${s.source}`, value: String(s.count) })),
      ],
    },
    {
      id: 'tickets',
      heading: '4. Ticket Register',
      summary: isClientFacing
        ? 'Client-facing view excludes internal admin notes and confidential references.'
        : 'Internal administrative view (secrets automatically redacted).',
      rows: tickets.map((t) => ({
        label: `${t.id} — ${t.subject}`,
        value: `${t.status} (${t.priority})`,
        note: isClientFacing
          ? redactSensitiveSecrets(t.resolutionSummary || `Category: ${t.category}`)
          : redactSensitiveSecrets(
              `Category: ${t.category} · Assigned: ${t.assignedAdmin || 'Unassigned'}${t.internalNotesSummary ? ` · Internal: ${t.internalNotesSummary}` : ''}`
            ),
      })),
    },
  ];

  return {
    reportId: makeId('sup-rpt'),
    reportType: options.reportType,
    audience: options.audience,
    subjectLabel: redactSensitiveSecrets(subjectLabel),
    periodLabel: win.label,
    startDateIso: win.startDateIso,
    endDateIso: win.endDateIso,
    generatedAtIso: new Date().toISOString(),
    sections,
    privacyNotice: isClientFacing
      ? 'Client-facing report: internal notes, internal timelines, secrets, and tokens are strictly excluded.'
      : 'Internal operational report: credentials and tokens remain redacted.',
    limitations: [SLA_DISCLAIMER, COMMUNICATION_NOTICE],
  };
}

export function serializeSupportReportToCsv(report: SupportReportPayload): {
  filename: string;
  csv: string;
} {
  const datePart = report.generatedAtIso.slice(0, 10);
  const filename = `wpcarepoint-support-${report.reportType}-${report.audience}-${datePart}.csv`;
  const lines: string[] = [];
  lines.push(['Section', 'Label', 'Value', 'Note'].map(escapeCareCsvCell).join(','));
  lines.push(['Meta', 'Report', report.subjectLabel, report.periodLabel].map(escapeCareCsvCell).join(','));
  lines.push(['Meta', 'Audience', report.audience, report.privacyNotice].map(escapeCareCsvCell).join(','));
  for (const sec of report.sections) {
    if (sec.rows.length === 0) {
      lines.push([sec.heading, 'No records', '', sec.summary].map(escapeCareCsvCell).join(','));
      continue;
    }
    for (const r of sec.rows) {
      lines.push([sec.heading, r.label, r.value, r.note || ''].map(escapeCareCsvCell).join(','));
    }
  }
  return { filename, csv: `\uFEFF${lines.join('\r\n')}` };
}
