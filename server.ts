import express, { type NextFunction, type Request, type Response as ExpressResponse } from 'express';
import dns from 'node:dns';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';
import type {
  DnsDiagnostics,
  DomainDiagnosticReport,
  ExtractedWaybackContent,
  HttpDiagnostics,
  LossScenarioId,
  RdapDiagnostics,
  WaybackDiagnostics,
  WaybackSnapshot,
} from './src/types/recovery.ts';
import { initializeKnowledgeBase } from './server/carebot/knowledgeSync.ts';
import { registerCareBotRoutes } from './server/carebot/routes.ts';
import { createRateLimiter, getClientIp } from './server/carebot/security.ts';
import {
  changeClaimedAdminPassword,
  getAdminPasswordAuthStatus,
  loginWithAdminPassword,
  revokeAdminSessionToken,
  setupFirstRunAdminPassword,
  verifyAdminSessionToken,
} from './server/auth/adminPasswordAuth.ts';
import {
  addServerLeadFollowUp,
  addServerLeadNote,
  BlogStoreError,
  createPublicServerBooking,
  deleteServerAppointment,
  deleteServerBlogArticle,
  deleteServerCarePlan,
  deleteServerClientLead,
  deleteServerFaqItem,
  deleteServerPageSeo,
  deleteServerPortfolioItem,
  deleteServerServiceTrack,
  getAdminEnquiryNotificationStatus,
  getAdminWorkspaceSnapshot,
  getPaginatedServerBlogPosts,
  getPublicBookingAvailabilityFromServer,
  getPublicCmsPayload,
  getServerBlogArticleById,
  listServerLeadsForExport,
  markServerAppointmentConverted,
  rescheduleServerAppointment,
  saveServerBlogArticle,
  saveServerBookingSchedule,
  saveServerCareBotConfig,
  saveServerCarePlan,
  saveServerClientLead,
  saveServerFaqItem,
  saveServerPageSeo,
  saveServerPortfolioItem,
  saveServerServiceTrack,
  saveServerSiteSettings,
  seedDefaultServerWorkspace,
  submitPublicProjectEnquiry,
  toggleServerManualSlotBlock,
  updateServerAppointment,
  updateServerBlogArticleStatus,
  updateServerLeadFollowUp,
} from './server/admin/workspaceStore.ts';
import {
  BlogPersistenceError,
  getBlogCmsRepository,
  getBlogCmsStorageStatus,
  getBlogMediaBlobStore,
  isSafeMediaFilename,
} from './server/admin/cmsPersistence/index.ts';
import { uploadBlogMediaAsset } from './server/admin/cmsPersistence/mediaService.ts';
import {
  createBlogCmsBackup,
  restoreBlogCmsBackup,
} from './server/admin/cmsPersistence/backup.ts';
import { migrateLocalBlogCache } from './server/admin/cmsPersistence/migration.ts';
import { buildAdminOverviewPayload } from './server/admin/overviewService.ts';
import {
  mergePublishedPostsIntoRssXml,
  mergePublishedPostsIntoSitemapXml,
} from './server/admin/feedBuilder.ts';
import {
  AiBlogGenerationError,
  ALLOWED_BLOG_CATEGORIES,
  buildContentInventory,
  buildDraftSavePayload,
  checkGeminiBlogConfig,
  generateSingleBlogDraft,
  parseAndValidateManualBlogJsonImport,
  proposeTwentyBlogTopics,
  VALID_SERVICE_ROUTES,
  validatePublishReadiness,
} from './server/admin/aiBlogGenerator.ts';
import {
  applyPortfolioBackupRestore,
  buildPortfolioAssetManifest,
  createPortfolioBackupExport,
  createPublicSanitizedPortfolioExport,
  deleteAdminPortfolioProject,
  deletePortfolioCandidate,
  deletePortfolioMediaSafely,
  getAdminPortfolioProjectPreview,
  getPortfolioStorageStatus,
  getPublicPortfolioProjectBySlug,
  isPortfolioMediaPubliclyAccessible,
  listAdminPortfolioProjects,
  listPortfolioActivityLog,
  listPortfolioCandidates,
  listPublicPortfolioProjects,
  PortfolioValidationError,
  previewOrApplyBulkImport,
  previewPortfolioBackupRestore,
  replaceProjectMediaAsset,
  saveAdminPortfolioProject,
  savePortfolioCandidate,
  syncPublicPortfolioSnapshotFiles,
  updateFeaturedPortfolioProjects,
} from './server/admin/portfolioStore.ts';
import {
  isSafePortfolioMediaFilename,
  listPortfolioMediaFiles,
  PortfolioMediaError,
  readPortfolioMediaFile,
  savePortfolioMediaBase64,
} from './server/admin/portfolioMediaStore.ts';
import {
  runCwvSeoUrlAudit,
  verifyAdminBearerToken,
} from './server/audit/cwvSeoAudit.ts';
import { recordTelemetryBeacon } from './server/advisor/telemetryStore.ts';
import {
  approveAdvisorProposal,
  askAiAdvisorQuestion,
  deleteContentBriefRecord,
  dismissAdvisorProposal,
  ensureAdvisorBackgroundBootstrap,
  executeAdvisorProposal,
  exportBusinessIntelligenceReportCsv,
  exportGrowthAnalyticsCsv,
  generateAdvisorWorkProposals,
  generateBusinessIntelligenceReport,
  generateContentBriefRecord,
  getAiAdvisorStoreSnapshot,
  getGrowthAnalyticsReport,
  getSearchConsoleState,
  queueBusinessRecommendationProposal,
  queueCareRecommendationProposal,
  queuePlatformRecommendationProposal,
  queueSupportRecommendationProposal,
  queueContentImprovementProposal,
  queueConversionRecommendationProposal,
  getPlatformModelNames,
  runPlatformGeminiSynthesis,
  refreshContentStrategySnapshot,
  rejectAdvisorProposal,
  retryAdvisorProposalExecution,
  rollbackExecutionRecord,
  runDailyAiAdvisorAudit,
  runLiveCompetitorTrackingScan,
  runScheduledAutomationCycle,
  runUkKeywordLocalResearch,
  sendContentBriefToApprovalQueue,
  startDailyAdvisorScheduler,
  syncSearchConsoleData,
  transitionAdvisorProposalStatus,
  updateAdvisorProposal,
  updateAdvisorSettings,
  updateAutomationConfig,
  updateContentBriefRecord,
  verifyExecutionRecord,
} from './server/advisor/aiAdvisorEngine.ts';
import {
  askAdvisorPlatformChat,
  assertAdvisorFeatureEnabled,
  convertStrategyToActionPlan,
  createActionPlan,
  createCentralResearchEntry,
  createProjectMemory,
  evaluateRecommendationQuality,
  generateBusinessStrategy,
  getAdvisorBackendHealthSnapshot,
  getAdvisorControlCentreSnapshot,
  getAdvisorPlatformSnapshot,
  getAiPlatformSettingsSummary,
  invalidateAdvisorContextCache,
  recordFeatureExecutionLog,
  setAdvisorFeatureEnabled,
  setFeatureProcessing,
  updateActionPlan,
  updateBusinessStrategy,
  updateProjectMemory,
  type PlatformDependencies,
} from './server/advisor/advisorPlatformEngine.ts';
import {
  serializeUnifiedReportToCsv,
  serializeUnifiedReportToMarkdown,
} from './server/advisor/advisorControlCentre.ts';
import {
  appendOperationsActivity,
  cancelOperationsJob,
  enqueueOperationsJob,
  getAiOperationsSnapshot,
  registerOperationsFeatureRunner,
  removeCompetitorProfile,
  retryOperationsJob,
  runScheduleNow,
  startOperationsScheduler,
  updateRecurringSchedule,
  upsertCompetitorProfile,
} from './server/advisor/aiOperationsEngine.ts';
import type { OperationsWorkflowType } from './src/types/aiOperations.ts';
import type {
  AdvisorAutomationJobId,
  BiPeriodPreset,
  BiReportCategory,
  ContentBriefPatch,
  ContentIntentType,
  UkRegionFocus,
} from './src/types/aiAdvisor.ts';
import {
  acknowledgeCareReminder,
  addCareIncidentNote,
  archiveCareClient,
  archiveCareWebsite,
  completeCareMaintenanceTask,
  createCareBackupRecord,
  createCareClient,
  createCareIncident,
  createCareMaintenanceTask,
  createCareSecurityIssue,
  createCareWebsite,
  generateCareServiceReport,
  getCareOperationsSnapshot,
  getCareWebsiteById,
  recordCareMonitoringCheck,
  redactSensitiveSecrets,
  rescheduleCareMaintenanceTask,
  runCareInternalAutomationCheck,
  serializeCareReportToCsv,
  updateCareBackupRecord,
  updateCareClient,
  updateCareIncident,
  updateCareMaintenanceTask,
  updateCarePlans,
  updateCareSecurityIssue,
  updateCareWebsite,
} from './server/care/careOperationsStore.ts';
import { runSafeWebsiteHealthCheck } from './server/care/websiteHealthMonitor.ts';
import type {
  CareReportAudience,
  CareReportPeriod,
  CareReportScope,
} from './src/types/careOperations.ts';
import {
  acknowledgeSupportReminder,
  addSupportTicketEntry,
  archiveSupportTicket,
  createIncidentFromTicket,
  createKbArticle,
  createMaintenanceTaskFromTicket,
  createSupportTicket,
  generateSupportReport,
  getSupportDeskSnapshot,
  runSupportInternalAutomation,
  serializeSupportReportToCsv,
  updateKbArticle,
  updateSupportSlaConfig,
  updateSupportTicket,
} from './server/support/supportDeskStore.ts';
import type {
  SupportReportAudience,
  SupportReportType,
} from './src/types/supportDesk.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

function normalizeDomain(raw: string): string | null {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .split('/')[0]
    .split('?')[0]
    .split('#')[0]
    .replace(/:\d+$/, '');

  // Strict hostname validation to prevent SSRF or invalid lookups
  if (
    !cleaned ||
    cleaned.length > 253 ||
    !/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/.test(cleaned)
  ) {
    return null;
  }

  if (
    cleaned === 'localhost' ||
    cleaned.endsWith('.local') ||
    cleaned.endsWith('.internal')
  ) {
    return null;
  }

  return cleaned;
}

function formatWaybackTimestamp(ts: string): string {
  if (!/^\d{14}$/.test(ts)) return ts;
  const year = ts.slice(0, 4);
  const month = ts.slice(4, 6);
  const day = ts.slice(6, 8);
  return `${year}-${month}-${day}`;
}

function ipv4ToInt(ip: string): number {
  const parts = ip.split('.').map((part) => Number.parseInt(part, 10));
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
    return 0;
  }
  return (
    ((parts[0] << 24) >>> 0) +
    ((parts[1] << 16) >>> 0) +
    ((parts[2] << 8) >>> 0) +
    (parts[3] >>> 0)
  ) >>> 0;
}

function isPrivateOrReservedIp(rawIp: string): boolean {
  const ip = rawIp.trim().toLowerCase().replace(/^\[|\]$/g, '');
  const version = net.isIP(ip);
  if (!version) return true;

  if (version === 4) {
    const num = ipv4ToInt(ip);
    const inCidr = (base: string, maskBits: number) => {
      const mask = maskBits === 0 ? 0 : (~0 << (32 - maskBits)) >>> 0;
      return (num & mask) === (ipv4ToInt(base) & mask);
    };
    return (
      inCidr('0.0.0.0', 8) ||
      inCidr('10.0.0.0', 8) ||
      inCidr('100.64.0.0', 10) ||
      inCidr('127.0.0.0', 8) ||
      inCidr('169.254.0.0', 16) ||
      inCidr('172.16.0.0', 12) ||
      inCidr('192.0.0.0', 24) ||
      inCidr('192.0.2.0', 24) ||
      inCidr('192.168.0.0', 16) ||
      inCidr('198.18.0.0', 15) ||
      inCidr('198.51.100.0', 24) ||
      inCidr('203.0.113.0', 24) ||
      inCidr('224.0.0.0', 4) ||
      inCidr('240.0.0.0', 4)
    );
  }

  // IPv6 checks including mapped IPv4 (::ffff:a.b.c.d)
  if (ip.startsWith('::ffff:')) {
    const mapped = ip.slice('::ffff:'.length);
    if (net.isIP(mapped) === 4) {
      return isPrivateOrReservedIp(mapped);
    }
  }
  const bare = ip.split('%')[0];
  if (bare === '::' || bare === '::1') return true;
  if (bare.startsWith('fc') || bare.startsWith('fd')) return true;
  if (bare.startsWith('fe8') || bare.startsWith('fe9') || bare.startsWith('fea') || bare.startsWith('feb')) {
    return true;
  }
  if (bare.startsWith('ff') || bare.startsWith('2001:db8:')) return true;
  return false;
}

async function assertPublicHostname(hostname: string): Promise<void> {
  if (net.isIP(hostname) !== 0) {
    throw new Error('IP literal destinations are not permitted.');
  }
  const records = await dns.promises.lookup(hostname, { all: true, verbatim: true });
  if (!records.length) {
    throw new Error('Hostname could not be resolved to a public IP address.');
  }
  for (const record of records) {
    if (isPrivateOrReservedIp(record.address)) {
      throw new Error('Target domain resolves to a restricted or non-public IP address.');
    }
  }
}

async function fetchWithTimeout(
  url: string,
  timeoutMs = 7000,
  init: RequestInit = {}
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      ...init,
      signal: controller.signal,
      headers: {
        'User-Agent': 'SiteRecover-Diagnostic/1.0 (+https://archive.org)',
        ...(init.headers || {}),
      },
    });
  } finally {
    clearTimeout(timer);
  }
}

async function checkDns(domain: string): Promise<DnsDiagnostics> {
  const resolver = new dns.promises.Resolver();
  resolver.setServers(['1.1.1.1', '8.8.8.8']);

  try {
    const [aRes, aaaaRes, nsRes, mxRes, txtRes] = await Promise.allSettled([
      resolver.resolve4(domain),
      resolver.resolve6(domain),
      resolver.resolveNs(domain),
      resolver.resolveMx(domain),
      resolver.resolveTxt(domain),
    ]);

    const aRecords = aRes.status === 'fulfilled' ? aRes.value : [];
    const aaaaRecords = aaaaRes.status === 'fulfilled' ? aaaaRes.value : [];
    const nsRecords = nsRes.status === 'fulfilled' ? nsRes.value : [];
    const mxRecords = mxRes.status === 'fulfilled' ? mxRes.value : [];
    const txtRecords =
      txtRes.status === 'fulfilled'
        ? txtRes.value.map((chunks) => chunks.join(''))
        : [];

    const hasAny =
      aRecords.length > 0 ||
      aaaaRecords.length > 0 ||
      nsRecords.length > 0 ||
      mxRecords.length > 0;

    if (!hasAny) {
      const firstErr = [aRes, nsRes]
        .find((r) => r.status === 'rejected') as PromiseRejectedResult | undefined;
      const errCode = (firstErr?.reason as NodeJS.ErrnoException | undefined)?.code;
      return {
        status: errCode === 'ENOTFOUND' || errCode === 'ENODATA' ? 'nxdomain' : 'error',
        aRecords: [],
        aaaaRecords: [],
        nsRecords: [],
        mxRecords: [],
        txtRecords: [],
        error: errCode ? `DNS lookup returned ${errCode}` : 'No active DNS records found',
      };
    }

    return {
      status: 'resolved',
      aRecords,
      aaaaRecords,
      nsRecords,
      mxRecords: mxRecords.sort((a, b) => a.priority - b.priority),
      txtRecords,
    };
  } catch (err) {
    return {
      status: 'error',
      aRecords: [],
      aaaaRecords: [],
      nsRecords: [],
      mxRecords: [],
      txtRecords: [],
      error: err instanceof Error ? err.message : 'DNS lookup failed',
    };
  }
}

interface RdapEntity {
  roles?: string[];
  vcardArray?: [string, Array<[string, Record<string, unknown>, string, string]>];
}

interface RdapEvent {
  eventAction?: string;
  eventDate?: string;
}

interface RdapPayload {
  ldhName?: string;
  status?: string[];
  events?: RdapEvent[];
  nameservers?: Array<{ ldhName?: string }>;
  entities?: RdapEntity[];
}

function extractRegistrar(entities?: RdapEntity[]): string | undefined {
  if (!entities) return undefined;
  const registrar = entities.find((e) => e.roles?.includes('registrar'));
  if (!registrar?.vcardArray?.[1]) return undefined;
  const fnEntry = registrar.vcardArray[1].find((item) => item[0] === 'fn');
  return typeof fnEntry?.[3] === 'string' ? fnEntry[3] : undefined;
}

async function checkRdap(domain: string): Promise<RdapDiagnostics> {
  const isUk = domain.endsWith('.uk');
  const rdapUrl = isUk
    ? `https://rdap.nominet.uk/uk/domain/${encodeURIComponent(domain)}`
    : `https://rdap.org/domain/${encodeURIComponent(domain)}`;

  try {
    const response = await fetchWithTimeout(rdapUrl, 7000, {
      headers: { Accept: 'application/rdap+json, application/json' },
    });

    if (response.status === 404) {
      return {
        status: 'not-found',
        statuses: [],
        nameservers: [],
        rdapUrl,
        error: 'Domain is not currently registered or has been deleted from the registry.',
      };
    }

    if (!response.ok) {
      return {
        status: 'error',
        statuses: [],
        nameservers: [],
        rdapUrl,
        error: `Registry RDAP responded with HTTP ${response.status}`,
      };
    }

    const data = (await response.json()) as RdapPayload;
    const events = data.events || [];
    const findEvent = (action: string) =>
      events.find((e) => e.eventAction?.toLowerCase().includes(action))?.eventDate;

    return {
      status: 'found',
      registrar: extractRegistrar(data.entities),
      statuses: data.status || [],
      registeredAt: findEvent('registration'),
      expiresAt: findEvent('expiration'),
      updatedAt: findEvent('last changed') || findEvent('last update'),
      nameservers: (data.nameservers || [])
        .map((ns) => ns.ldhName?.toLowerCase())
        .filter((v): v is string => Boolean(v)),
      rdapUrl,
    };
  } catch (err) {
    return {
      status: 'error',
      statuses: [],
      nameservers: [],
      rdapUrl,
      error: err instanceof Error ? err.message : 'RDAP query timed out',
    };
  }
}

async function checkHttp(domain: string): Promise<HttpDiagnostics> {
  const start = Date.now();
  let currentUrl = `https://${domain}`;
  try {
    let response: Response | null = null;
    for (let hop = 0; hop <= 3; hop++) {
      const parsedHop = new URL(currentUrl);
      if (parsedHop.protocol !== 'http:' && parsedHop.protocol !== 'https:') {
        throw new Error('Unsupported redirect protocol.');
      }
      const hopDomain = normalizeDomain(parsedHop.hostname);
      if (!hopDomain) {
        throw new Error('Invalid or restricted destination hostname.');
      }
      await assertPublicHostname(hopDomain);

      const res = await fetchWithTimeout(parsedHop.href, 7000, {
        redirect: 'manual',
      });

      if (res.status >= 300 && res.status < 400) {
        const location = res.headers.get('location');
        if (!location || hop === 3) {
          response = res;
          break;
        }
        currentUrl = new URL(location, parsedHop.href).href;
        continue;
      }

      response = res;
      break;
    }

    if (!response) {
      throw new Error('No HTTP response received.');
    }

    const elapsed = Date.now() - start;
    const contentType = response.headers.get('content-type') || undefined;
    const serverHeader = response.headers.get('server') || undefined;

    let title: string | undefined;
    let isWordPressHint = false;
    if (contentType?.includes('text/html')) {
      const body = (await response.text()).slice(0, 32000);
      const titleMatch = body.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
      if (titleMatch?.[1]) {
        title = titleMatch[1].replace(/\s+/g, ' ').trim().slice(0, 140);
      }
      isWordPressHint =
        body.includes('wp-content') ||
        body.includes('wp-includes') ||
        /generator["'][^>]*WordPress/i.test(body);
    }

    return {
      status: response.ok ? 'reachable' : 'http-error',
      httpCode: response.status,
      finalUrl: response.url || currentUrl,
      serverHeader,
      contentType,
      title,
      isWordPressHint,
      responseTimeMs: elapsed,
      error: response.ok ? undefined : `Site returned HTTP ${response.status}`,
    };
  } catch (err) {
    const elapsed = Date.now() - start;
    const msg =
      err instanceof Error
        ? err.name === 'AbortError'
          ? 'Connection timed out after 7s'
          : err.message
        : 'Connection failed';
    return {
      status: 'unreachable',
      responseTimeMs: elapsed,
      error: msg,
    };
  }
}

interface WaybackAvailablePayload {
  archived_snapshots?: {
    closest?: {
      available?: boolean;
      url?: string;
      timestamp?: string;
      status?: string;
    };
  };
}

async function checkWayback(domain: string): Promise<WaybackDiagnostics> {
  try {
    const [availRes, cdxRes] = await Promise.allSettled([
      fetchWithTimeout(
        `https://archive.org/wayback/available?url=${encodeURIComponent(domain)}`,
        8000
      ),
      fetchWithTimeout(
        `https://web.archive.org/cdx/search/cdx?url=${encodeURIComponent(
          domain
        )}/*&output=json&limit=35&filter=statuscode:200&filter=mimetype:text/html&collapse=urlkey`,
        12000
      ),
    ]);

    let closestSnapshotUrl: string | undefined;
    let closestTimestamp: string | undefined;

    if (availRes.status === 'fulfilled' && availRes.value.ok) {
      const availData = (await availRes.value.json()) as WaybackAvailablePayload;
      const closest = availData.archived_snapshots?.closest;
      if (closest?.available && closest.url && closest.timestamp) {
        closestSnapshotUrl = closest.url;
        closestTimestamp = closest.timestamp;
      }
    }

    const pages: WaybackSnapshot[] = [];
    if (cdxRes.status === 'fulfilled' && cdxRes.value.ok) {
      const rows = (await cdxRes.value.json()) as string[][];
      if (Array.isArray(rows) && rows.length > 1) {
        const headers = rows[0];
        const tsIdx = headers.indexOf('timestamp');
        const origIdx = headers.indexOf('original');
        const mimeIdx = headers.indexOf('mimetype');
        const statusIdx = headers.indexOf('statuscode');

        for (const row of rows.slice(1)) {
          const timestamp = row[tsIdx] || '';
          const original = row[origIdx] || '';
          if (!timestamp || !original) continue;
          pages.push({
            url: original,
            timestamp,
            formattedDate: formatWaybackTimestamp(timestamp),
            archiveUrl: `https://web.archive.org/web/${timestamp}/${original}`,
            mimeType: row[mimeIdx] || 'text/html',
            statusCode: row[statusIdx] || '200',
          });
        }
      }
    }

    if (pages.length === 0 && closestSnapshotUrl && closestTimestamp) {
      pages.push({
        url: `https://${domain}/`,
        timestamp: closestTimestamp,
        formattedDate: formatWaybackTimestamp(closestTimestamp),
        archiveUrl: closestSnapshotUrl.replace(/^http:\/\//, 'https://'),
        mimeType: 'text/html',
        statusCode: '200',
      });
    }

    if (!closestSnapshotUrl && pages.length === 0) {
      return {
        status: 'none',
        pages: [],
      };
    }

    return {
      status: 'archived',
      closestSnapshotUrl: closestSnapshotUrl || pages[0]?.archiveUrl,
      closestTimestamp: closestTimestamp || pages[0]?.timestamp,
      closestFormattedDate: formatWaybackTimestamp(
        closestTimestamp || pages[0]?.timestamp || ''
      ),
      pages,
    };
  } catch (err) {
    return {
      status: 'error',
      pages: [],
      error: err instanceof Error ? err.message : 'Wayback Machine query failed',
    };
  }
}

function deriveRecommendation(
  domain: string,
  dnsRes: DnsDiagnostics,
  rdapRes: RdapDiagnostics,
  httpRes: HttpDiagnostics,
  waybackRes: WaybackDiagnostics
): {
  recommendedScenario: LossScenarioId;
  summaryHeadline: string;
  summaryDetail: string;
} {
  const archivedCount = waybackRes.pages.length;
  const archiveNote =
    waybackRes.status === 'archived'
      ? `Wayback Machine holds recoverable snapshots${
          archivedCount > 0 ? ` (${archivedCount} HTML pages indexed)` : ''
        }.`
      : 'Check your hosting provider and local backups immediately.';

  const isExpired =
    rdapRes.status === 'not-found' ||
    (rdapRes.expiresAt ? new Date(rdapRes.expiresAt).getTime() < Date.now() : false) ||
    rdapRes.statuses.some((s) =>
      /pendingdelete|redemption|inactive|hold|expired/i.test(s)
    );

  if (isExpired) {
    return {
      recommendedScenario: 'domain-expired',
      summaryHeadline: `${domain} appears expired or suspended at the domain registry`,
      summaryDetail: `Registry status indicates a registration lapse or hold. Renewing with the registrar before deletion is the top priority. ${archiveNote}`,
    };
  }

  if (dnsRes.status !== 'resolved' || httpRes.status === 'unreachable') {
    return {
      recommendedScenario: 'hosting-lost',
      summaryHeadline: `${domain} is registered, but the web server or DNS is unreachable`,
      summaryDetail: `Your domain registration is intact, which means your website files or hosting plan disconnected or expired. ${archiveNote}`,
    };
  }

  if (httpRes.status === 'http-error') {
    return {
      recommendedScenario: 'wordpress-broken',
      summaryHeadline: `${domain} reached a server, but returned HTTP ${httpRes.httpCode ?? 'error'}`,
      summaryDetail: `The server is responding with an application or database error. Your WordPress files or wp-config.php database link can likely be repaired. ${archiveNote}`,
    };
  }

  return {
    recommendedScenario: 'migration-accident',
    summaryHeadline: `${domain} responds online (${httpRes.httpCode ?? 200}), verify if content is missing or replaced`,
    summaryDetail: `If the live page shows a default hosting page, parked page, or empty WordPress install, restore from your host backup or Wayback archive. ${archiveNote}`,
  };
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');

  const isProd = process.env.NODE_ENV === 'production';
  const cspHeader = isProd
    ? "default-src 'self'; script-src 'self' https://www.clarity.ms https://scripts.clarity.ms; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self'; connect-src 'self' https://*.googleapis.com https://*.firebaseio.com https://*.clarity.ms https://c.bing.com; frame-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self' mailto:"
    : "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.clarity.ms https://scripts.clarity.ms; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self'; connect-src 'self' ws: wss: https://*.googleapis.com https://*.firebaseio.com https://*.clarity.ms https://c.bing.com; frame-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self' mailto:";

  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader(
      'Permissions-Policy',
      'accelerometer=(), autoplay=(), camera=(), display-capture=(), geolocation=(), gyroscope=(), magnetometer=(), microphone=(), payment=(), usb=()'
    );
    res.setHeader('Content-Security-Policy', cspHeader);
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
    if (isProd) {
      res.setHeader(
        'Strict-Transport-Security',
        'max-age=63072000; includeSubDomains; preload'
      );
    }

    try {
      decodeURIComponent(req.path);
    } catch {
      res.status(400).type('text/plain').send('Bad Request');
      return;
    }

    next();
  });

  app.use(express.json({ limit: '128kb' }));

  const GSC_VERIFICATION_PATH = '/googlee26c6675c81dcfd5.html';
  const GSC_VERIFICATION_CONTENT = 'google-site-verification: googlee26c6675c81dcfd5.html';
  const getEffectiveRequestHost = (req: Request): string => {
    const forwardedHost = req.headers['x-forwarded-host'];
    const rawHost = Array.isArray(forwardedHost)
      ? forwardedHost[0]
      : forwardedHost || req.headers.host || req.hostname || '';
    const primaryHost = String(rawHost).split(',')[0]?.trim().toLowerCase() || '';
    return primaryHost.replace(/:\d+$/, '');
  };

  app.get(GSC_VERIFICATION_PATH, (req, res) => {
    if (getEffectiveRequestHost(req) !== 'wpcarepoint.co.uk') {
      res.setHeader('X-Robots-Tag', 'noindex, nofollow');
      res.setHeader('Cache-Control', 'no-store');
      res.status(404).type('text/plain').send('Not found');
      return;
    }
    res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
    res.status(200).type('html').send(GSC_VERIFICATION_CONTENT);
  });

  app.get('/api/diagnose', async (req, res) => {
    const rawDomain = typeof req.query.domain === 'string' ? req.query.domain : '';
    const domain = normalizeDomain(rawDomain);

    if (!domain) {
      res.status(400).json({
        error: 'Please enter a valid domain name such as wpcarepoint.co.uk.',
      });
      return;
    }

    const [dnsRes, rdapRes, httpRes, waybackRes] = await Promise.all([
      checkDns(domain),
      checkRdap(domain),
      checkHttp(domain),
      checkWayback(domain),
    ]);

    const { recommendedScenario, summaryHeadline, summaryDetail } =
      deriveRecommendation(domain, dnsRes, rdapRes, httpRes, waybackRes);

    const report: DomainDiagnosticReport = {
      domain,
      checkedAt: new Date().toISOString(),
      recommendedScenario,
      summaryHeadline,
      summaryDetail,
      dns: dnsRes,
      rdap: rdapRes,
      http: httpRes,
      wayback: waybackRes,
    };

    res.json(report);
  });

  app.get('/api/wayback-extract', async (req, res) => {
    const rawUrl = typeof req.query.url === 'string' ? req.query.url.trim() : '';
    let parsed: URL;
    try {
      parsed = new URL(rawUrl);
    } catch {
      res.status(400).json({ error: 'Invalid Wayback snapshot URL.' });
      return;
    }

    if (
      (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') ||
      parsed.username ||
      parsed.password ||
      parsed.port ||
      parsed.hostname !== 'web.archive.org' ||
      !/^\/web\/\d{14}(?:id_)?\/https?:\/\/.+/.test(parsed.pathname)
    ) {
      res
        .status(400)
        .json({ error: 'Only web.archive.org/web/* snapshot URLs are allowed.' });
      return;
    }

    const normalizedPath = parsed.pathname.replace(
      /^(\/web\/\d{14})(?:id_)?(\/)/,
      '$1id_$2'
    );
    const targetHref = `https://web.archive.org${normalizedPath}${parsed.search}`;

    try {
      let currentUrl = targetHref;
      let response: Response | null = null;
      for (let hop = 0; hop <= 3; hop++) {
        const hopParsed = new URL(currentUrl);
        if (
          hopParsed.protocol !== 'https:' ||
          (hopParsed.hostname !== 'web.archive.org' &&
            !hopParsed.hostname.endsWith('.archive.org'))
        ) {
          res.status(400).json({ error: 'Blocked redirect outside archive.org.' });
          return;
        }
        await assertPublicHostname(hopParsed.hostname);
        const resHop = await fetchWithTimeout(hopParsed.href, 12000, {
          redirect: 'manual',
        });
        if (resHop.status >= 300 && resHop.status < 400) {
          const location = resHop.headers.get('location');
          if (!location || hop === 3) {
            response = resHop;
            break;
          }
          currentUrl = new URL(location, hopParsed.href).href;
          continue;
        }
        response = resHop;
        break;
      }

      if (!response || !response.ok) {
        res.status(502).json({
          error: `Wayback Machine returned HTTP ${response?.status ?? 'error'} for this snapshot.`,
        });
        return;
      }

      const html = (await response.text()).slice(0, 500_000);
      const decodeEntities = (str: string) =>
        str
          .replace(/&amp;/g, '&')
          .replace(/&lt;/g, '<')
          .replace(/&gt;/g, '>')
          .replace(/&quot;/g, '"')
          .replace(/&#039;|&#39;/g, "'")
          .replace(/&#8211;|&ndash;/g, '–')
          .replace(/&#8212;|&mdash;/g, '—')
          .replace(/&nbsp;/g, ' ')
          .replace(/\s+/g, ' ')
          .trim();

      const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
      const title = titleMatch?.[1] ? decodeEntities(titleMatch[1]) : 'Untitled Page';

      const metaMatch =
        html.match(
          /<meta[^>]+name=["']description["'][^>]+content=["']([\s\S]*?)["'][^>]*>/i
        ) ||
        html.match(
          /<meta[^>]+content=["']([\s\S]*?)["'][^>]+name=["']description["'][^>]*>/i
        );
      const metaDescription = metaMatch?.[1] ? decodeEntities(metaMatch[1]) : '';

      const cleanedHtml = html
        .replace(/<script[\s\S]*?<\/script>/gi, ' ')
        .replace(/<style[\s\S]*?<\/style>/gi, ' ')
        .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
        .replace(/<!--[\s\S]*?-->/g, ' ');

      const stripTags = (s: string) => decodeEntities(s.replace(/<[^>]+>/g, ' '));

      const headings: string[] = [];
      for (const m of cleanedHtml.matchAll(/<h[1-3][^>]*>([\s\S]*?)<\/h[1-3]>/gi)) {
        const text = stripTags(m[1]);
        if (text && text.length > 1 && !headings.includes(text)) {
          headings.push(text);
        }
        if (headings.length >= 25) break;
      }

      const paragraphs: string[] = [];
      for (const m of cleanedHtml.matchAll(/<(p|li)[^>]*>([\s\S]*?)<\/\1>/gi)) {
        const text = stripTags(m[2]);
        if (text && text.length >= 25 && !paragraphs.includes(text)) {
          paragraphs.push(text);
        }
        if (paragraphs.length >= 45) break;
      }

      const imageUrls: string[] = [];
      for (const m of cleanedHtml.matchAll(/<img[^>]+src=["']([^"']+)["']/gi)) {
        const src = m[1]?.trim();
        if (src && !src.startsWith('data:') && !imageUrls.includes(src)) {
          imageUrls.push(src);
        }
        if (imageUrls.length >= 20) break;
      }

      const payload: ExtractedWaybackContent = {
        archiveUrl: `https://web.archive.org${parsed.pathname}${parsed.search}`,
        title,
        metaDescription,
        headings,
        paragraphs,
        imageUrls,
      };

      res.json(payload);
    } catch (err) {
      res.status(504).json({
        error:
          err instanceof Error
            ? err.message
            : 'Timed out fetching archived page from Wayback Machine.',
      });
    }
  });

  app.post('/api/contact', (req, res) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim() : '';
    const websiteUrl =
      typeof body.websiteUrl === 'string'
        ? body.websiteUrl.trim()
        : typeof body.website === 'string'
        ? body.website.trim()
        : '';
    const servicePlan =
      typeof body.servicePlan === 'string' ? body.servicePlan.trim() : '';
    const message = typeof body.message === 'string' ? body.message.trim() : '';

    if (
      name.length < 2 ||
      name.length > 120 ||
      email.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      websiteUrl.length > 250 ||
      servicePlan.length > 120 ||
      message.length > 4000
    ) {
      res.status(400).json({
        error: 'Please provide valid contact details within expected length limits.',
      });
      return;
    }

    if (websiteUrl) {
      try {
        const parsedSite = new URL(websiteUrl);
        if (parsedSite.protocol !== 'http:' && parsedSite.protocol !== 'https:') {
          res.status(400).json({ error: 'Website URL must use http or https.' });
          return;
        }
      } catch {
        res.status(400).json({ error: 'Please provide a valid website URL.' });
        return;
      }
    }

    const reference = `WPC-${Date.now().toString(36).toUpperCase()}`;
    res.status(201).json({
      ok: true,
      reference,
      receivedAt: new Date().toISOString(),
      summary: {
        name,
        email,
        websiteUrl,
        servicePlan,
        messageLength: message.length,
      },
    });
  });

  const cwvAuditRateLimiter = createRateLimiter({ windowMs: 5 * 60_000, maxRequests: 20 });
  const adminPasswordAuthLimiter = createRateLimiter({ windowMs: 5 * 60_000, maxRequests: 10 });
  const publicBookingLimiter = createRateLimiter({ windowMs: 10 * 60_000, maxRequests: 12 });
  const telemetryBeaconLimiter = createRateLimiter({ windowMs: 60_000, maxRequests: 120 });
  const advisorAskLimiter = createRateLimiter({ windowMs: 5 * 60_000, maxRequests: 25 });

  const requireAdminPasswordSession = (req: Request, res: ExpressResponse) => {
    try {
      return verifyAdminSessionToken(req.headers.authorization);
    } catch (err) {
      const statusCode =
        typeof err === 'object' &&
        err !== null &&
        'statusCode' in err &&
        typeof (err as { statusCode?: unknown }).statusCode === 'number'
          ? (err as { statusCode: number }).statusCode
          : 401;
      res.status(statusCode).json({
        error:
          err instanceof Error
            ? err.message
            : 'Administrator password unlock is required.',
      });
      return null;
    }
  };

  app.get('/api/cms/public', async (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    try {
      const base = getPublicCmsPayload();
      const repo = getBlogCmsRepository();
      const publishedPosts = await repo.getPublishedPosts();
      res.json({ ...base, blogPosts: publishedPosts });
    } catch {
      const base = getPublicCmsPayload();
      res.json({ ...base, blogPosts: [] });
    }
  });

  app.get('/api/public/booking-availability', (req, res) => {
    const from = typeof req.query.from === 'string' ? req.query.from.trim() : '';
    const to = typeof req.query.to === 'string' ? req.query.to.trim() : '';
    res.setHeader('Cache-Control', 'no-store');
    res.json(getPublicBookingAvailabilityFromServer(from, to));
  });

  app.post('/api/public/bookings', (req, res) => {
    const ip = getClientIp(req);
    const rate = publicBookingLimiter.check(`booking:${ip}`);
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSec));
      res.status(429).json({
        error: 'Too many booking requests sent. Please wait a few minutes or email wpcarepoint@gmail.com.',
      });
      return;
    }
    try {
      const created = createPublicServerBooking((req.body || {}) as Record<string, unknown>);
      res.setHeader('Cache-Control', 'no-store');
      res.status(201).json(created);
    } catch (err) {
      const statusCode =
        typeof err === 'object' &&
        err !== null &&
        'statusCode' in err &&
        typeof (err as { statusCode?: unknown }).statusCode === 'number'
          ? (err as { statusCode: number }).statusCode
          : 400;
      res.status(statusCode).json({
        error: err instanceof Error ? err.message : 'Unable to complete booking request.',
      });
    }
  });

  app.post('/api/public/project-enquiries', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const ip = getClientIp(req);
    const rate = publicBookingLimiter.check(`enquiry:${ip}`);
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSec));
      res.status(429).json({
        error:
          'Too many enquiry submissions sent in a short window. Please wait a few minutes or email wpcarepoint@gmail.com.',
      });
      return;
    }
    try {
      const result = submitPublicProjectEnquiry(
        (req.body || {}) as Record<string, unknown>,
        'project_brief'
      );
      res.status(201).json(result);
    } catch (err) {
      const statusCode =
        typeof err === 'object' &&
        err !== null &&
        'statusCode' in err &&
        typeof (err as { statusCode?: unknown }).statusCode === 'number'
          ? (err as { statusCode: number }).statusCode
          : 400;
      const enquiryRef =
        typeof err === 'object' &&
        err !== null &&
        'enquiryRef' in err &&
        typeof (err as { enquiryRef?: unknown }).enquiryRef === 'string'
          ? (err as { enquiryRef: string }).enquiryRef
          : undefined;
      res.status(statusCode).json({
        error:
          err instanceof Error && statusCode < 500
            ? err.message
            : 'Unable to record your project enquiry right now. Please try again or email wpcarepoint@gmail.com.',
        ...(enquiryRef ? { enquiryRef } : {}),
      });
    }
  });

  app.get('/api/admin/auth/status', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json(getAdminPasswordAuthStatus());
  });

  app.get('/api/admin/auth/session', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    res.json({
      authenticated: true,
      mode: session.mode,
      expiresAt: session.expiresAt,
    });
  });

  app.post('/api/admin/auth/setup', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const ip = getClientIp(req);
    const rate = adminPasswordAuthLimiter.check(`admin-setup:${ip}`);
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSec));
      res.status(429).json({ error: 'Too many setup attempts. Please wait a few minutes.' });
      return;
    }
    const body = (req.body || {}) as Record<string, unknown>;
    const password = typeof body.password === 'string' ? body.password : '';
    const result = setupFirstRunAdminPassword(password);
    if (!result.ok || !result.session) {
      res.status(result.statusCode || 400).json({ error: result.error || 'Unable to set password.' });
      return;
    }
    res.status(201).json(result.session);
  });

  app.post('/api/admin/auth/login', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const ip = getClientIp(req);
    const rate = adminPasswordAuthLimiter.check(`admin-login:${ip}`);
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSec));
      res.status(429).json({
        error: 'Too many password attempts. Wait a few minutes before trying again.',
      });
      return;
    }
    const body = (req.body || {}) as Record<string, unknown>;
    const password = typeof body.password === 'string' ? body.password : '';
    const result = loginWithAdminPassword(password);
    if (!result.ok || !result.session) {
      res.status(result.statusCode || 401).json({ error: result.error || 'Authentication failed.' });
      return;
    }
    res.json(result.session);
  });

  app.post('/api/admin/auth/change-password', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    const ip = getClientIp(req);
    const rate = adminPasswordAuthLimiter.check(`admin-chpw:${ip}`);
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSec));
      res.status(429).json({ error: 'Too many password update attempts. Wait a few minutes.' });
      return;
    }
    const body = (req.body || {}) as Record<string, unknown>;
    const currentPassword = typeof body.currentPassword === 'string' ? body.currentPassword : '';
    const newPassword = typeof body.newPassword === 'string' ? body.newPassword : '';
    const result = changeClaimedAdminPassword(currentPassword, newPassword);
    if (!result.ok || !result.session) {
      res.status(result.statusCode || 400).json({ error: result.error || 'Unable to update password.' });
      return;
    }
    res.json(result.session);
  });

  app.post('/api/admin/auth/logout', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    revokeAdminSessionToken(req.headers.authorization);
    res.json({ ok: true });
  });

  app.get('/api/admin/workspace', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    try {
      const snap = getAdminWorkspaceSnapshot();
      const repo = getBlogCmsRepository();
      const blogPosts = await repo.getAllPostsRaw();
      res.json({ ...snap, blogPosts });
    } catch (err) {
      if (err instanceof BlogPersistenceError) {
        res.status(err.statusCode).json({ error: err.message, code: err.code });
        return;
      }
      res.status(503).json({ error: 'Unable to load workspace blog records from persistent storage.' });
    }
  });

  app.post('/api/admin/seed-defaults', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    res.json(seedDefaultServerWorkspace());
  });

  app.put('/api/admin/site-settings', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    try {
      res.json(saveServerSiteSettings((req.body || {}) as Record<string, unknown>));
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Invalid site settings.' });
    }
  });

  app.post('/api/admin/services', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const id = typeof body.id === 'string' && body.id.trim() ? body.id.trim() : null;
      res.json(saveServerServiceTrack(id, body));
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Invalid service payload.' });
    }
  });

  app.delete('/api/admin/services/:id', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    deleteServerServiceTrack(req.params.id);
    res.json({ ok: true });
  });

  app.post('/api/admin/care-plans', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const id = typeof body.id === 'string' && body.id.trim() ? body.id.trim() : null;
      res.json(saveServerCarePlan(id, body));
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Invalid care plan payload.' });
    }
  });

  app.delete('/api/admin/care-plans/:id', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    deleteServerCarePlan(req.params.id);
    res.json({ ok: true });
  });

  app.post('/api/admin/faqs', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const id = typeof body.id === 'string' && body.id.trim() ? body.id.trim() : null;
      res.json(saveServerFaqItem(id, body));
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Invalid FAQ payload.' });
    }
  });

  app.delete('/api/admin/faqs/:id', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    deleteServerFaqItem(req.params.id);
    res.json({ ok: true });
  });

  app.post('/api/admin/portfolio', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const id = typeof body.id === 'string' && body.id.trim() ? body.id.trim() : null;
      res.json(saveServerPortfolioItem(id, body));
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Invalid portfolio payload.' });
    }
  });

  app.delete('/api/admin/portfolio/:id', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    deleteServerPortfolioItem(req.params.id);
    res.json({ ok: true });
  });

  // Public verified portfolio endpoints (strictly published, approved, sanitised)
  app.get('/api/portfolio/public', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({ projects: listPublicPortfolioProjects() });
  });

  app.get('/api/portfolio/public/:slug', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const project = getPublicPortfolioProjectBySlug(String(req.params.slug || ''));
    if (!project) {
      res.status(404).json({ error: 'Case study not found.' });
      return;
    }
    res.json({ project });
  });

  // Public portfolio media endpoint: strictly serves ONLY images used by published, verified projects
  app.get('/api/media/portfolio/:filename', (req, res) => {
    const filename = String(req.params.filename || '').trim().toLowerCase();
    if (!isSafePortfolioMediaFilename(filename)) {
      res.status(404).type('text/plain').send('Not found');
      return;
    }
    if (!isPortfolioMediaPubliclyAccessible(filename)) {
      res.setHeader('Cache-Control', 'no-store');
      res.status(404).type('text/plain').send('Not found');
      return;
    }
    const file = readPortfolioMediaFile(filename);
    if (!file) {
      res.status(404).type('text/plain').send('Not found');
      return;
    }
    res.setHeader('Content-Type', file.mimeType);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=3600, must-revalidate');
    res.send(file.buffer);
  });

  // Authenticated admin portfolio case study & import register endpoints
  app.get('/api/admin/portfolio-projects', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    const manifest = buildPortfolioAssetManifest();
    res.json({
      projects: listAdminPortfolioProjects(),
      candidates: listPortfolioCandidates(),
      activityLog: listPortfolioActivityLog(),
      mediaSummary: manifest,
      storage: getPortfolioStorageStatus(),
    });
  });

  app.post('/api/admin/portfolio-projects', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const id = typeof body.id === 'string' && body.id.trim() ? body.id.trim() : null;
      const result = saveAdminPortfolioProject(id, body, session.label);
      res.status(id ? 200 : 201).json({
        ...result.project,
        reReviewTriggered: result.reReviewTriggered,
        reReviewReasons: result.reReviewReasons,
        storage: result.storage,
      });
    } catch (err) {
      const code = err instanceof PortfolioValidationError ? err.statusCode : 400;
      res.status(code).json({
        error: err instanceof Error ? err.message : 'Invalid portfolio project payload.',
      });
    }
  });

  app.put('/api/admin/portfolio-projects/:id', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    try {
      const result = saveAdminPortfolioProject(
        String(req.params.id || '').trim(),
        (req.body || {}) as Record<string, unknown>,
        session.label
      );
      res.json({
        ...result.project,
        reReviewTriggered: result.reReviewTriggered,
        reReviewReasons: result.reReviewReasons,
        storage: result.storage,
      });
    } catch (err) {
      const code = err instanceof PortfolioValidationError ? err.statusCode : 400;
      res.status(code).json({
        error: err instanceof Error ? err.message : 'Invalid portfolio project payload.',
      });
    }
  });

  app.delete('/api/admin/portfolio-projects/:id', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    try {
      const deleted = deleteAdminPortfolioProject(
        String(req.params.id || '').trim(),
        session.label
      );
      if (!deleted) {
        res.status(404).json({ error: 'Portfolio project not found.' });
        return;
      }
      res.json({ ok: true, storage: getPortfolioStorageStatus() });
    } catch (err) {
      const code = err instanceof PortfolioValidationError ? err.statusCode : 400;
      res.status(code).json({
        error: err instanceof Error ? err.message : 'Unable to delete portfolio project.',
      });
    }
  });

  app.get('/api/admin/portfolio-projects/:id/preview', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    const preview = getAdminPortfolioProjectPreview(String(req.params.id || '').trim());
    if (!preview) {
      res.status(404).json({ error: 'Portfolio project not found.' });
      return;
    }
    res.json(preview);
  });

  app.put('/api/admin/portfolio-featured', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    try {
      const body = (req.body || {}) as { featuredOrderedIds?: unknown };
      const ids = Array.isArray(body.featuredOrderedIds)
        ? body.featuredOrderedIds.filter((v): v is string => typeof v === 'string')
        : null;
      if (!ids) {
        res.status(400).json({ error: 'featuredOrderedIds must be an array of project IDs.' });
        return;
      }
      res.json(updateFeaturedPortfolioProjects(ids, session.label));
    } catch (err) {
      const code = err instanceof PortfolioValidationError ? err.statusCode : 400;
      res.status(code).json({
        error:
          err instanceof Error
            ? err.message
            : 'Unable to update featured portfolio selections.',
      });
    }
  });

  app.get('/api/admin/portfolio-candidates', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    res.json({ candidates: listPortfolioCandidates() });
  });

  app.post('/api/admin/portfolio-candidates', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    try {
      const saved = savePortfolioCandidate(
        (req.body || {}) as Record<string, unknown>,
        session.label
      );
      res.json(saved);
    } catch (err) {
      const code = err instanceof PortfolioValidationError ? err.statusCode : 400;
      res.status(code).json({
        error: err instanceof Error ? err.message : 'Invalid candidate payload.',
      });
    }
  });

  app.delete('/api/admin/portfolio-candidates/:id', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    try {
      const deleted = deletePortfolioCandidate(
        String(req.params.id || '').trim(),
        session.label
      );
      if (!deleted) {
        res.status(404).json({ error: 'Candidate not found.' });
        return;
      }
      res.json({ ok: true });
    } catch (err) {
      const code = err instanceof PortfolioValidationError ? err.statusCode : 400;
      res.status(code).json({
        error: err instanceof Error ? err.message : 'Unable to delete candidate.',
      });
    }
  });

  app.get('/api/admin/portfolio-backup', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    const includeMediaBlobs = String(req.query.includeMedia || '').toLowerCase() === 'true';
    const exported = createPortfolioBackupExport({
      includeMediaBlobs,
      actorLabel: session.label,
    });
    res.json(exported);
  });

  app.get('/api/admin/portfolio-public-export', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    res.json(createPublicSanitizedPortfolioExport());
  });

  app.post('/api/admin/portfolio-backup/preview', express.json({ limit: '25mb' }), (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    const report = previewPortfolioBackupRestore(req.body);
    res.json(report);
  });

  app.post('/api/admin/portfolio-backup/restore', express.json({ limit: '25mb' }), (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const rawPayload = body.payload ?? body;
      const result = applyPortfolioBackupRestore({
        rawPayload,
        dryRun: body.dryRun === true,
        allowOverwriteConflicts: body.allowOverwriteConflicts === true,
        restoreMediaBlobs: body.restoreMediaBlobs === true,
        actorLabel: session.label,
      });
      res.json(result);
    } catch (err) {
      const code = err instanceof PortfolioValidationError ? err.statusCode : 400;
      res.status(code).json({
        error: err instanceof Error ? err.message : 'Unable to restore portfolio backup.',
      });
    }
  });

  app.post('/api/admin/portfolio-import', express.json({ limit: '4mb' }), (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const format = body.format === 'csv' ? 'csv' : 'json';
      const content = typeof body.content === 'string' ? body.content : '';
      const result = previewOrApplyBulkImport({
        format,
        content,
        dryRun: body.dryRun !== false,
        updateExisting: body.updateExisting === true,
        actorLabel: session.label,
      });
      res.json(result);
    } catch (err) {
      const code = err instanceof PortfolioValidationError ? err.statusCode : 400;
      res.status(code).json({
        error: err instanceof Error ? err.message : 'Unable to process portfolio import.',
      });
    }
  });

  app.post('/api/admin/portfolio-sync-public', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    try {
      const storage = getPortfolioStorageStatus();
      if (!storage.writable) {
        res.status(503).json({ error: storage.note });
        return;
      }
      res.json({ ok: true, ...syncPublicPortfolioSnapshotFiles(), storage });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Unable to sync public snapshot.',
      });
    }
  });

  app.get('/api/admin/portfolio-media', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    res.json({
      media: listPortfolioMediaFiles(),
      summary: buildPortfolioAssetManifest(),
      storage: getPortfolioStorageStatus(),
    });
  });

  app.get('/api/admin/portfolio-media/:filename', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    const filename = String(req.params.filename || '').trim().toLowerCase();
    const file = readPortfolioMediaFile(filename);
    if (!file) {
      res.status(404).type('text/plain').send('Not found');
      return;
    }
    res.setHeader('Content-Type', file.mimeType);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.send(file.buffer);
  });

  app.post('/api/admin/portfolio-media', express.json({ limit: '3mb' }), (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    try {
      const storage = getPortfolioStorageStatus();
      if (!storage.writable) {
        res.status(503).json({ error: storage.note });
        return;
      }
      const body = (req.body || {}) as Record<string, unknown>;
      const result = savePortfolioMediaBase64({
        dataUrlOrBase64:
          typeof body.dataUrl === 'string'
            ? body.dataUrl
            : typeof body.base64 === 'string'
              ? body.base64
              : '',
        mimeType: typeof body.mimeType === 'string' ? body.mimeType : undefined,
        useLocalCacheOnly: storage.mode === 'local_dev_cache',
      });
      res.status(201).json(result);
    } catch (err) {
      const code = err instanceof PortfolioMediaError ? err.statusCode : 400;
      res.status(code).json({
        error: err instanceof Error ? err.message : 'Unable to save portfolio image.',
      });
    }
  });

  app.post('/api/admin/portfolio-media/replace', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const updated = replaceProjectMediaAsset({
        projectId: typeof body.projectId === 'string' ? body.projectId.trim() : '',
        target: body.target === 'gallery' ? 'gallery' : 'featured',
        oldUrl: typeof body.oldUrl === 'string' ? body.oldUrl.trim() : undefined,
        newUrl: typeof body.newUrl === 'string' ? body.newUrl.trim() : '',
        alt: typeof body.alt === 'string' ? body.alt : undefined,
        actorLabel: session.label,
      });
      res.json(updated);
    } catch (err) {
      const code = err instanceof PortfolioValidationError ? err.statusCode : 400;
      res.status(code).json({
        error: err instanceof Error ? err.message : 'Unable to replace project image.',
      });
    }
  });

  app.delete('/api/admin/portfolio-media/:filename', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    try {
      const result = deletePortfolioMediaSafely(
        String(req.params.filename || '').trim(),
        session.label
      );
      res.json(result);
    } catch (err) {
      const code = err instanceof PortfolioValidationError ? err.statusCode : 400;
      res.status(code).json({
        error: err instanceof Error ? err.message : 'Unable to delete portfolio image.',
      });
    }
  });

  app.post('/api/admin/seo-pages', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    try {
      res.json(saveServerPageSeo((req.body || {}) as Record<string, unknown>));
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Invalid SEO payload.' });
    }
  });

  app.delete('/api/admin/seo-pages/:id', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    deleteServerPageSeo(req.params.id);
    res.json({ ok: true });
  });

  app.get('/api/admin/overview', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    try {
      const rawPeriod =
        typeof req.query.period === 'string' ? req.query.period.trim() : '30d';
      const allowedPeriods = new Set<BiPeriodPreset>(['today', '7d', '30d', '90d', 'all']);
      const period: BiPeriodPreset = allowedPeriods.has(rawPeriod as BiPeriodPreset)
        ? (rawPeriod as BiPeriodPreset)
        : '30d';
      const businessReport = getGrowthAnalyticsReport({ period });
      const searchConsole = getSearchConsoleState();
      const backendHealth = getAdvisorBackendHealthSnapshot(platformDeps, {
        mode: session.mode,
        expiresAt: session.expiresAt,
      });
      const publicDir = path.resolve(
        __dirname,
        process.env.NODE_ENV === 'production' ? 'dist' : 'public'
      );
      const repo = getBlogCmsRepository();
      const [cmsStorageStatus, cmsStats] = await Promise.all([
        repo.getStatus(),
        repo.getBlogStats().catch(() => undefined),
      ]);
      const payload = buildAdminOverviewPayload({
        period,
        businessReport,
        searchConsole,
        backendHealth,
        publicDir: fs.existsSync(publicDir) ? publicDir : path.resolve(__dirname, 'public'),
        cmsStorageStatus,
        cmsStats,
      });
      res.json(payload);
    } catch (err) {
      res.status(500).json({
        error: redactSensitiveSecrets(
          err instanceof Error ? err.message : 'Unable to load Website Overview report.'
        ).slice(0, 220),
      });
    }
  });

  app.get('/api/admin/blog-storage/status', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    try {
      res.json(await getBlogCmsStorageStatus());
    } catch (err) {
      res.status(503).json({
        error: err instanceof Error ? err.message : 'Unable to check Blog CMS storage status.',
      });
    }
  });

  app.get('/api/admin/blog-backups', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    try {
      const repo = getBlogCmsRepository();
      res.json({ items: await repo.listBackupManifests() });
    } catch (err) {
      res.status(503).json({
        error: err instanceof Error ? err.message : 'Unable to list CMS backups.',
      });
    }
  });

  app.post('/api/admin/blog-backups', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    try {
      const repo = getBlogCmsRepository();
      const backup = await createBlogCmsBackup(repo, session.label);
      res.status(201).json(backup);
    } catch (err) {
      if (err instanceof BlogPersistenceError) {
        res.status(err.statusCode).json({ error: err.message, code: err.code });
        return;
      }
      res.status(500).json({ error: 'Unable to create verified CMS backup.' });
    }
  });

  app.post('/api/admin/blog-backups/restore', express.json({ limit: '5mb' }), async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const dryRun = body.dryRun !== false;
      const repo = getBlogCmsRepository();
      const result = await restoreBlogCmsBackup({
        repo,
        rawPayload: body.backup ?? body.payload ?? body,
        dryRun,
        actorLabel: session.label,
      });
      res.json(result);
    } catch (err) {
      if (err instanceof BlogPersistenceError) {
        res.status(err.statusCode).json({ error: err.message, code: err.code });
        return;
      }
      res.status(400).json({ error: err instanceof Error ? err.message : 'Invalid backup payload.' });
    }
  });

  app.post('/api/admin/blog-migration/preview', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    try {
      const summary = await migrateLocalBlogCache({
        targetRepo: getBlogCmsRepository(),
        targetBlobStore: getBlogMediaBlobStore(),
        dryRun: true,
        actorLabel: session.label,
      });
      res.json(summary);
    } catch (err) {
      if (err instanceof BlogPersistenceError) {
        res.status(err.statusCode).json({ error: err.message, code: err.code });
        return;
      }
      res.status(500).json({ error: 'Unable to preview local cache migration.' });
    }
  });

  app.get('/api/admin/blog-posts', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    try {
      const rawStatus = typeof req.query.status === 'string' ? req.query.status.trim() : 'all';
      const status =
        rawStatus === 'draft' || rawStatus === 'published' || rawStatus === 'archived'
          ? rawStatus
          : 'all';
      const rawSort = typeof req.query.sort === 'string' ? req.query.sort.trim() : 'updated_desc';
      const sort =
        rawSort === 'published_desc' || rawSort === 'title_asc' ? rawSort : 'updated_desc';
      const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
      const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
      const page = Number.parseInt(String(req.query.page || '1'), 10) || 1;
      const pageSize = Number.parseInt(String(req.query.pageSize || '10'), 10) || 10;
      const repo = getBlogCmsRepository();
      res.json(await repo.listPosts({ status, category, search, sort, page, pageSize }));
    } catch (err) {
      if (err instanceof BlogPersistenceError) {
        res.status(err.statusCode).json({ error: err.message, code: err.code });
        return;
      }
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Unable to load blog posts.',
      });
    }
  });

  app.get('/api/admin/blog-posts/:id', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    try {
      const post = await getBlogCmsRepository().getPostById(req.params.id);
      if (!post) {
        res.status(404).json({ error: 'Blog post not found.' });
        return;
      }
      res.json(post);
    } catch (err) {
      if (err instanceof BlogPersistenceError) {
        res.status(err.statusCode).json({ error: err.message, code: err.code });
        return;
      }
      res.status(503).json({ error: 'Unable to load blog post from storage.' });
    }
  });

  const handleBlogWriteError = (res: ExpressResponse, err: unknown, fallback: string) => {
    if (err instanceof BlogPersistenceError) {
      res.status(err.statusCode).json({
        error: err.message,
        code: err.code,
        ...(err.latestUpdatedAt ? { latestUpdatedAt: err.latestUpdatedAt } : {}),
        ...(err.latestRevision ? { latestRevision: err.latestRevision } : {}),
      });
      return;
    }
    if (err instanceof BlogStoreError) {
      res.status(err.statusCode).json({
        error: err.message,
        ...(err.latestUpdatedAt ? { latestUpdatedAt: err.latestUpdatedAt } : {}),
        ...(err.latestRevision ? { latestRevision: err.latestRevision } : {}),
      });
      return;
    }
    res.status(400).json({ error: err instanceof Error ? err.message : fallback });
  };

  app.post('/api/admin/blog-posts', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const existingId =
        typeof body.existingId === 'string' && body.existingId.trim()
          ? body.existingId.trim()
          : null;
      const saved = await getBlogCmsRepository().savePost(existingId, body, {
        actorLabel: session.label,
      });
      res.json(saved);
    } catch (err) {
      handleBlogWriteError(res, err, 'Invalid blog article payload.');
    }
  });

  app.put('/api/admin/blog-posts/:id', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const saved = await getBlogCmsRepository().savePost(req.params.id, body, {
        actorLabel: session.label,
      });
      res.json(saved);
    } catch (err) {
      handleBlogWriteError(res, err, 'Invalid blog article payload.');
    }
  });

  app.patch('/api/admin/blog-posts/:id/status', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const expectedUpdatedAt =
        typeof body.expectedUpdatedAt === 'string' ? body.expectedUpdatedAt : undefined;
      const updated = await getBlogCmsRepository().updatePostStatus(
        req.params.id,
        body.status,
        expectedUpdatedAt,
        session.label
      );
      res.json(updated);
    } catch (err) {
      handleBlogWriteError(res, err, 'Unable to update post status.');
    }
  });

  app.delete('/api/admin/blog-posts/:id', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    try {
      await getBlogCmsRepository().deletePost(req.params.id, session.label);
      res.json({ ok: true });
    } catch (err) {
      handleBlogWriteError(res, err, 'Unable to delete blog post.');
    }
  });

  // =========================================================================
  // WPCP-P2.90-V01: AI Blog Batch Generation (Drafts Only) & Manual Publish
  // =========================================================================
  const blogAiRateLimiter = createRateLimiter({
    windowMs: 10 * 60 * 1000,
    maxRequests: 40,
  });

  const handleBlogAiError = (res: ExpressResponse, err: unknown, fallback: string) => {
    if (err instanceof AiBlogGenerationError) {
      res.status(err.statusCode).json({ error: err.message, code: err.code });
      return;
    }
    if (err instanceof BlogPersistenceError || err instanceof BlogStoreError) {
      handleBlogWriteError(res, err, fallback);
      return;
    }
    res.status(500).json({ error: err instanceof Error ? err.message : fallback });
  };

  app.get('/api/admin/blog-ai/status', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    try {
      const repo = getBlogCmsRepository();
      const [storage, cmsPosts] = await Promise.all([repo.getStatus(), repo.getAllPostsRaw()]);
      const config = checkGeminiBlogConfig(storage);
      const inventory = buildContentInventory(cmsPosts);
      res.json({
        ...config,
        inventory: {
          builtInPublishedCount: inventory.builtInPublishedCount,
          cmsTotalCount: inventory.cmsTotalCount,
          cmsPublishedCount: inventory.cmsPublishedCount,
          cmsDraftCount: inventory.cmsDraftCount,
          cmsArchivedCount: inventory.cmsArchivedCount,
          totalPublishedCount: inventory.builtInPublishedCount + inventory.cmsPublishedCount,
        },
        categories: ALLOWED_BLOG_CATEGORIES,
        serviceRoutes: VALID_SERVICE_ROUTES,
        publishedCompanions: inventory.publishedCompanionLinks,
        existingItems: inventory.items.map((item) => ({
          slug: item.slug,
          title: item.title,
          category: item.category,
          status: item.status,
          source: item.source,
        })),
      });
    } catch (err) {
      handleBlogAiError(res, err, 'Unable to read AI blog workspace status.');
    }
  });

  app.post('/api/admin/blog-ai/plan', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    const ip = getClientIp(req);
    const limit = blogAiRateLimiter.check(`blog-ai:${session.label}:${ip}`);
    if (!limit.allowed) {
      res.status(429).json({
        error: 'Too many AI planning requests in a short period. Please wait a moment and try again.',
        code: 'rate_limited',
      });
      return;
    }
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const focusGuidance = typeof body.focusGuidance === 'string' ? body.focusGuidance : '';
      const count = Number.isFinite(Number(body.count)) ? Number(body.count) : 20;
      const repo = getBlogCmsRepository();
      const cmsPosts = await repo.getAllPostsRaw();
      const inventory = buildContentInventory(cmsPosts);
      const result = await proposeTwentyBlogTopics(inventory, focusGuidance, count);
      await repo.appendAuditLog({
        action: 'ai_plan_generated',
        entity: 'blogPosts',
        summary: `Generated ${result.topics.length}-topic AI blog content plan using ${result.model} (zero articles published).`,
        actorLabel: session.label,
      });
      res.json(result);
    } catch (err) {
      handleBlogAiError(res, err, 'Unable to generate the 20-topic blog plan.');
    }
  });

  app.post('/api/admin/blog-ai/generate-one', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    const ip = getClientIp(req);
    const limit = blogAiRateLimiter.check(`blog-ai:${session.label}:${ip}`);
    if (!limit.allowed) {
      res.status(429).json({
        error: 'AI generation rate limit reached. Please pause briefly before continuing.',
        code: 'rate_limited',
      });
      return;
    }
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const topicObj = (body.topic && typeof body.topic === 'object'
        ? body.topic
        : body) as Record<string, unknown>;
      const title = typeof topicObj.title === 'string' ? topicObj.title.trim() : '';
      if (!title) {
        res.status(400).json({ error: 'Topic title is required.', code: 'missing_title' });
        return;
      }

      const repo = getBlogCmsRepository();
      const cmsPosts = await repo.getAllPostsRaw();
      const inventory = buildContentInventory(cmsPosts);
      const draft = await generateSingleBlogDraft(
        {
          title,
          slug: typeof topicObj.slug === 'string' ? topicObj.slug : undefined,
          category: typeof topicObj.category === 'string' ? topicObj.category : undefined,
          primaryTopic: typeof topicObj.primaryTopic === 'string' ? topicObj.primaryTopic : undefined,
          searchIntent:
            topicObj.searchIntent === 'commercial' ||
            topicObj.searchIntent === 'technical' ||
            topicObj.searchIntent === 'comparison'
              ? topicObj.searchIntent
              : 'informational',
          targetKeywords: Array.isArray(topicObj.targetKeywords)
            ? topicObj.targetKeywords.filter((k): k is string => typeof k === 'string')
            : [],
          angleSummary: typeof topicObj.angleSummary === 'string' ? topicObj.angleSummary : undefined,
          relatedServicePath:
            typeof topicObj.relatedServicePath === 'string' ? topicObj.relatedServicePath : undefined,
          relatedServiceLabel:
            typeof topicObj.relatedServiceLabel === 'string' ? topicObj.relatedServiceLabel : undefined,
          companionPostPath:
            typeof topicObj.companionPostPath === 'string' ? topicObj.companionPostPath : undefined,
          companionPostLabel:
            typeof topicObj.companionPostLabel === 'string' ? topicObj.companionPostLabel : undefined,
        },
        inventory,
        {
          clientRequestId: typeof body.clientRequestId === 'string' ? body.clientRequestId : undefined,
          revisionNote: typeof body.revisionNote === 'string' ? body.revisionNote : undefined,
          bypassIdempotency: Boolean(body.regenerate),
        }
      );

      let savedPost = null;
      if (body.saveAsDraft === true) {
        const savePayload = buildDraftSavePayload(draft);
        // Double-enforce draft status regardless of input
        savePayload.status = 'draft';
        savedPost = await repo.savePost(null, savePayload, { actorLabel: session.label });
        await repo.appendAuditLog({
          action: body.regenerate ? 'ai_draft_regenerated' : 'ai_draft_saved',
          entity: 'blogPosts',
          summary: `Saved AI-generated draft "/blog/${savedPost.slug}/" (status=draft, awaiting manual Make Publish).`,
          actorLabel: session.label,
        });
      }

      res.json({
        draft: { ...draft, status: 'draft' as const },
        savedPost,
      });
    } catch (err) {
      handleBlogAiError(res, err, 'Unable to generate blog article draft.');
    }
  });

  app.post('/api/admin/blog-ai/save-drafts', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const items = Array.isArray(body.drafts) ? body.drafts : body.draft ? [body.draft] : [];
      if (items.length === 0) {
        res.status(400).json({ error: 'Provide at least one draft to save.' });
        return;
      }
      if (items.length > 25) {
        res.status(400).json({ error: 'Save up to 25 drafts per batch.' });
        return;
      }
      const repo = getBlogCmsRepository();
      const saved: unknown[] = [];
      const failed: Array<{ slug: string; title: string; error: string }> = [];

      for (const rawItem of items) {
        const rec = (rawItem && typeof rawItem === 'object' ? rawItem : {}) as Record<string, unknown>;
        const itemTitle = String(rec.title || '').trim();
        const itemSlug = String(rec.slug || '').trim();
        try {
          const payload = buildDraftSavePayload(rec);
          // Mandatory safeguard: batch save endpoint NEVER publishes.
          payload.status = 'draft';
          payload.isBuiltInOverride = false;
          const doc = await repo.savePost(null, payload, { actorLabel: session.label });
          saved.push(doc);
        } catch (itemErr) {
          failed.push({
            slug: itemSlug,
            title: itemTitle,
            error: itemErr instanceof Error ? itemErr.message : 'Unable to save draft.',
          });
        }
      }

      if (saved.length > 0) {
        await repo.appendAuditLog({
          action: 'ai_draft_batch_saved',
          entity: 'blogPosts',
          summary: `Saved ${saved.length} draft(s) via AI Draft Queue (${failed.length} skipped/failed). All remain unpublished drafts.`,
          actorLabel: session.label,
        });
      }

      res.json({ saved, failed });
    } catch (err) {
      handleBlogAiError(res, err, 'Unable to save generated drafts.');
    }
  });

  app.post('/api/admin/blog-ai/import-json', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const repo = getBlogCmsRepository();
      const cmsPosts = await repo.getAllPostsRaw();
      const inventory = buildContentInventory(cmsPosts);
      const parsed = parseAndValidateManualBlogJsonImport(body.json ?? body.articles ?? body, inventory);

      let saved: unknown[] = [];
      const saveFailed: Array<{ slug: string; title: string; error: string }> = [];

      if (body.saveImmediately === true) {
        const nextSaved: unknown[] = [];
        for (const draft of parsed.drafts) {
          try {
            const payload = buildDraftSavePayload(draft);
            payload.status = 'draft';
            payload.isBuiltInOverride = false;
            const doc = await repo.savePost(null, payload, { actorLabel: session.label });
            nextSaved.push(doc);
          } catch (itemErr) {
            saveFailed.push({
              slug: draft.slug,
              title: draft.title,
              error: itemErr instanceof Error ? itemErr.message : 'Failed to save imported draft.',
            });
          }
        }
        saved = nextSaved;
        if (saved.length > 0) {
          await repo.appendAuditLog({
            action: 'manual_json_drafts_imported',
            entity: 'blogPosts',
            summary: `Imported ${saved.length} draft(s) via Manual JSON fallback (all strictly status=draft).`,
            actorLabel: session.label,
          });
        }
      }

      res.json({
        drafts: parsed.drafts,
        rejected: parsed.rejected,
        saved,
        saveFailed,
      });
    } catch (err) {
      handleBlogAiError(res, err, 'Unable to import JSON blog drafts.');
    }
  });

  app.get('/api/admin/blog-posts/:id/publish-check', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    try {
      const repo = getBlogCmsRepository();
      const [post, allCms] = await Promise.all([
        repo.getPostById(req.params.id),
        repo.getAllPostsRaw(),
      ]);
      if (!post) {
        res.status(404).json({ error: 'Blog post not found.' });
        return;
      }
      const readiness = validatePublishReadiness(post, allCms);
      res.json({
        postId: post.id,
        slug: post.slug,
        title: post.title,
        status: post.status,
        updatedAt: post.updatedAt,
        ...readiness,
      });
    } catch (err) {
      handleBlogAiError(res, err, 'Unable to run publish readiness validation.');
    }
  });

  app.post('/api/admin/blog-posts/:id/make-publish', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      if (body.confirmPublish !== true) {
        res.status(400).json({
          error: 'Explicit owner confirmation (confirmPublish: true) is required to publish this article.',
          code: 'confirmation_required',
        });
        return;
      }

      const repo = getBlogCmsRepository();
      const [post, allCms] = await Promise.all([
        repo.getPostById(req.params.id),
        repo.getAllPostsRaw(),
      ]);
      if (!post) {
        res.status(404).json({ error: 'Blog post not found.' });
        return;
      }

      const readiness = validatePublishReadiness(post, allCms);
      if (!readiness.canPublish) {
        res.status(400).json({
          error: `Cannot publish "${post.title}": ${readiness.blockers[0]}`,
          code: 'publish_validation_failed',
          blockers: readiness.blockers,
          warnings: readiness.warnings,
          checks: readiness.checks,
        });
        return;
      }

      const expectedUpdatedAt =
        typeof body.expectedUpdatedAt === 'string' && body.expectedUpdatedAt.trim()
          ? body.expectedUpdatedAt.trim()
          : undefined;

      const updated = await repo.updatePostStatus(
        post.id,
        'published',
        expectedUpdatedAt,
        session.label
      );

      await repo.appendAuditLog({
        action: 'manual_publish_approved',
        entity: 'blogPosts',
        summary: `Owner manually clicked Make Publish for single article "/blog/${updated.slug}/".`,
        actorLabel: session.label,
      });

      res.json({
        post: updated,
        readiness,
      });
    } catch (err) {
      handleBlogAiError(res, err, 'Unable to publish the selected article.');
    }
  });

  app.get('/api/admin/blog-media', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    try {
      const items = await getBlogCmsRepository().listMediaRecords();
      res.json({ items });
    } catch (err) {
      handleBlogWriteError(res, err, 'Unable to list uploaded blog media.');
    }
  });

  // Authenticated admin media preview (allows previewing private/draft-only uploaded assets)
  app.get('/api/admin/blog-media/:filename', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    const filename = (req.params.filename || '').trim().toLowerCase();
    if (!isSafeMediaFilename(filename)) {
      res.status(404).type('text/plain').send('Not found');
      return;
    }
    try {
      const record = await getBlogCmsRepository().findMediaByFilename(filename);
      const storageKey = record?.storageKey || `blog/${filename}`;
      const file = await getBlogMediaBlobStore().getObject(storageKey);
      if (!file) {
        res.status(404).type('text/plain').send('Not found');
        return;
      }
      res.setHeader('Content-Type', record?.mimeType || file.mimeType);
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.send(file.buffer);
    } catch {
      res.status(503).type('text/plain').send('Storage unavailable');
    }
  });

  app.post('/api/admin/blog-media', express.json({ limit: '3mb' }), async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const result = await uploadBlogMediaAsset({
        dataUrlOrBase64:
          typeof body.dataUrl === 'string'
            ? body.dataUrl
            : typeof body.base64 === 'string'
              ? body.base64
              : '',
        mimeType: typeof body.mimeType === 'string' ? body.mimeType : undefined,
        altText: typeof body.altText === 'string' ? body.altText : undefined,
        actorLabel: session.label,
      });
      res.status(201).json(result);
    } catch (err) {
      handleBlogWriteError(res, err, 'Unable to save uploaded image.');
    }
  });

  // Public media endpoint: strictly serves ONLY images marked public / referenced by published posts
  app.get('/api/media/blog/:filename', async (req, res) => {
    const filename = (req.params.filename || '').trim().toLowerCase();
    if (!isSafeMediaFilename(filename)) {
      res.status(404).type('text/plain').send('Not found');
      return;
    }
    try {
      const repo = getBlogCmsRepository();
      const allowedPublic = await repo.isMediaPubliclyAccessible(filename);
      if (!allowedPublic) {
        res.setHeader('Cache-Control', 'no-store');
        res.status(404).type('text/plain').send('Not found');
        return;
      }
      const record = await repo.findMediaByFilename(filename);
      const storageKey = record?.storageKey || `blog/${filename}`;
      const file = await getBlogMediaBlobStore().getObject(storageKey);
      if (!file) {
        res.status(404).type('text/plain').send('Not found');
        return;
      }
      res.setHeader('Content-Type', record?.mimeType || file.mimeType);
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cache-Control', 'public, max-age=3600, must-revalidate');
      res.send(file.buffer);
    } catch {
      res.status(503).type('text/plain').send('Storage unavailable');
    }
  });

  app.get('/sitemap.xml', async (_req, res) => {
    const baseCandidates = [
      path.resolve(__dirname, 'dist', 'sitemap.xml'),
      path.resolve(__dirname, 'public', 'sitemap.xml'),
    ];
    const basePath = baseCandidates.find((p) => fs.existsSync(p));
    const baseXml = basePath
      ? fs.readFileSync(basePath, 'utf-8')
      : '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n</urlset>';
    let publishedPosts: Awaited<ReturnType<ReturnType<typeof getBlogCmsRepository>['getPublishedPosts']>> = [];
    try {
      publishedPosts = await getBlogCmsRepository().getPublishedPosts();
    } catch {
      publishedPosts = [];
    }
    let merged = mergePublishedPostsIntoSitemapXml(baseXml, publishedPosts);
    const publishedPortfolio = listPublicPortfolioProjects();
    if (publishedPortfolio.length > 0 && merged.includes('</urlset>')) {
      const escapeXml = (str: string) =>
        str
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;');
      const extraEntries = publishedPortfolio
        .filter((p) => !merged.includes(`<loc>https://wpcarepoint.co.uk/portfolio/${p.slug}/</loc>`))
        .map((p) => {
          const lastmod = (p.updatedAt || '2026-12-30').slice(0, 10);
          return `  <url>\n    <loc>https://wpcarepoint.co.uk/portfolio/${escapeXml(p.slug)}/</loc>\n    <lastmod>${escapeXml(lastmod)}</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>0.7</priority>\n  </url>`;
        })
        .join('\n');
      if (extraEntries) {
        merged = merged.replace('</urlset>', `${extraEntries}\n</urlset>`);
      }
    }
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=300, must-revalidate');
    res.status(200).send(merged);
  });

  app.get('/rss.xml', async (_req, res) => {
    const baseCandidates = [
      path.resolve(__dirname, 'dist', 'rss.xml'),
      path.resolve(__dirname, 'public', 'rss.xml'),
    ];
    const basePath = baseCandidates.find((p) => fs.existsSync(p));
    const baseXml = basePath ? fs.readFileSync(basePath, 'utf-8') : '';
    let publishedPosts: Awaited<ReturnType<ReturnType<typeof getBlogCmsRepository>['getPublishedPosts']>> = [];
    try {
      publishedPosts = await getBlogCmsRepository().getPublishedPosts();
    } catch {
      publishedPosts = [];
    }
    const merged = mergePublishedPostsIntoRssXml(baseXml, publishedPosts);
    res.setHeader('Content-Type', 'application/rss+xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=300, must-revalidate');
    res.status(200).send(merged);
  });

  app.get('/api/admin/leads/notification-status', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    res.json(getAdminEnquiryNotificationStatus());
  });

  app.get('/api/admin/leads/export', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    const format = String(req.query.format || 'csv').toLowerCase();
    const leads = listServerLeadsForExport();
    const dateStamp = new Date().toISOString().slice(0, 10);

    if (format === 'json') {
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="wpcarepoint-leads-${dateStamp}.json"`
      );
      res.status(200).send(
        JSON.stringify(
          {
            exportedAt: new Date().toISOString(),
            count: leads.length,
            leads,
          },
          null,
          2
        )
      );
      return;
    }

    const csvCell = (raw: unknown): string => {
      const str = String(raw ?? '').replace(/\r?\n/g, ' ');
      const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
      return `"${safe.replace(/"/g, '""')}"`;
    };
    const headers = [
      'Enquiry Ref',
      'Channel',
      'Client Name',
      'Email',
      'Company',
      'Region',
      'Service Interest',
      'Platform Preference',
      'Existing URL',
      'Budget GBP',
      'Timeframe',
      'Status',
      'Priority',
      'Source Category',
      'Source Page',
      'Linked Booking Ref',
      'Notification Status',
      'Follow-up Date',
      'Next Action',
      'Objectives',
      'Required Functionality',
      'Notes',
      'Created At',
      'Updated At',
    ];
    const rows = leads.map((l) =>
      [
        l.enquiryRef || '',
        l.enquiryChannel || 'manual',
        l.clientName,
        l.clientEmail,
        l.company,
        l.region || '',
        l.serviceInterest,
        l.platformPreference || '',
        l.existingWebsiteUrl || '',
        l.budgetGbp,
        l.timeframe || '',
        l.status,
        l.priority || 'medium',
        l.attribution?.sourceCategory || 'unknown',
        l.sourcePage || l.attribution?.landingPage || '',
        l.linkedBookingRef || '',
        l.notificationStatus || '',
        l.followUpDate || '',
        l.nextAction || '',
        l.objectives || '',
        l.requiredFunctionality || '',
        l.notes,
        l.createdAt,
        l.updatedAt,
      ]
        .map(csvCell)
        .join(',')
    );
    const csv = [headers.map(csvCell).join(','), ...rows].join('\r\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="wpcarepoint-leads-${dateStamp}.csv"`
    );
    res.status(200).send(csv);
  });

  app.post('/api/admin/leads', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const id = typeof body.id === 'string' && body.id.trim() ? body.id.trim() : null;
      res.json(saveServerClientLead(id, body, session.label));
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Invalid lead payload.' });
    }
  });

  app.post('/api/admin/leads/:id/followups', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    try {
      const updated = addServerLeadFollowUp(
        String(req.params.id || '').trim(),
        (req.body || {}) as Record<string, unknown>,
        session.label
      );
      res.status(201).json(updated);
    } catch (err) {
      const code = (err as Error & { statusCode?: number }).statusCode || 400;
      res.status(code).json({
        error: err instanceof Error ? err.message : 'Unable to schedule follow-up.',
      });
    }
  });

  app.patch('/api/admin/leads/:id/followups/:followUpId', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    try {
      const updated = updateServerLeadFollowUp(
        String(req.params.id || '').trim(),
        String(req.params.followUpId || '').trim(),
        (req.body || {}) as Record<string, unknown>,
        session.label
      );
      res.json(updated);
    } catch (err) {
      const code = (err as Error & { statusCode?: number }).statusCode || 400;
      res.status(code).json({
        error: err instanceof Error ? err.message : 'Unable to update follow-up.',
      });
    }
  });

  app.post('/api/admin/leads/:id/notes', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const noteText = typeof body.note === 'string' ? body.note : '';
      const updated = addServerLeadNote(
        String(req.params.id || '').trim(),
        noteText,
        session.label
      );
      res.status(201).json(updated);
    } catch (err) {
      const code = (err as Error & { statusCode?: number }).statusCode || 400;
      res.status(code).json({
        error: err instanceof Error ? err.message : 'Unable to add lead note.',
      });
    }
  });

  app.delete('/api/admin/leads/:id', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    deleteServerClientLead(req.params.id);
    res.json({ ok: true });
  });

  app.put('/api/admin/carebot-config', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    try {
      res.json(saveServerCareBotConfig((req.body || {}) as Record<string, unknown>));
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Invalid CareBot config.' });
    }
  });

  app.put('/api/admin/booking-schedule', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    try {
      res.json(saveServerBookingSchedule((req.body || {}) as Record<string, unknown>));
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Invalid booking schedule.' });
    }
  });

  app.patch('/api/admin/appointments/:id', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    try {
      res.json(
        updateServerAppointment(req.params.id, (req.body || {}) as Record<string, unknown>)
      );
    } catch (err) {
      const statusCode =
        typeof err === 'object' &&
        err !== null &&
        'statusCode' in err &&
        typeof (err as { statusCode?: unknown }).statusCode === 'number'
          ? (err as { statusCode: number }).statusCode
          : 400;
      res.status(statusCode).json({ error: err instanceof Error ? err.message : 'Update failed.' });
    }
  });

  app.post('/api/admin/appointments/:id/reschedule', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const newDate = typeof body.newDate === 'string' ? body.newDate.trim() : '';
      const newTime = typeof body.newTime === 'string' ? body.newTime.trim() : '';
      res.json(rescheduleServerAppointment(req.params.id, newDate, newTime));
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Reschedule failed.' });
    }
  });

  app.post('/api/admin/appointments/:id/convert', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const leadId = typeof body.leadId === 'string' ? body.leadId : '';
      res.json(markServerAppointmentConverted(req.params.id, leadId, session.label));
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Conversion failed.' });
    }
  });

  app.delete('/api/admin/appointments/:id', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    deleteServerAppointment(req.params.id);
    res.json({ ok: true });
  });

  app.post('/api/admin/booking-slots/toggle', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const dateIso = typeof body.dateIso === 'string' ? body.dateIso.trim() : '';
      const timeHHMM = typeof body.timeHHMM === 'string' ? body.timeHHMM.trim() : '';
      const currentlyBlocked = Boolean(body.currentlyBlocked);
      res.json({
        slot: toggleServerManualSlotBlock(dateIso, timeHHMM, currentlyBlocked),
      });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Slot update failed.' });
    }
  });

  app.post('/api/admin/cwv-seo-audit', async (req, res) => {
    try {
      const caller = await verifyAdminBearerToken(req.headers.authorization);
      const ip = getClientIp(req);
      const rate = cwvAuditRateLimiter.check(`cwv-audit:${caller.uid}:${ip}`);
      if (!rate.allowed) {
        res.setHeader('Retry-After', String(rate.retryAfterSec));
        res.status(429).json({
          error: 'Audit rate limit reached. Please wait a minute before scanning another URL.',
        });
        return;
      }

      const body = (req.body || {}) as Record<string, unknown>;
      const rawUrl = typeof body.url === 'string' ? body.url.trim() : '';
      const strategy = body.strategy === 'desktop' ? 'desktop' : 'mobile';

      if (!rawUrl || rawUrl.length > 2048) {
        res.status(400).json({
          error: 'Please enter a valid public URL (for example https://wpcarepoint.co.uk/).',
        });
        return;
      }

      const report = await runCwvSeoUrlAudit(rawUrl, strategy);
      res.setHeader('Cache-Control', 'no-store');
      res.json(report);
    } catch (err) {
      const statusCode =
        typeof err === 'object' &&
        err !== null &&
        'statusCode' in err &&
        typeof (err as { statusCode?: unknown }).statusCode === 'number'
          ? (err as { statusCode: number }).statusCode
          : 400;
      const message =
        err instanceof Error
          ? err.name === 'AbortError'
            ? 'The target website took too long to respond.'
            : err.message
          : 'Unable to audit that URL.';
      res.status(statusCode).json({ error: message });
    }
  });

  app.post('/api/telemetry/beacon', (req, res) => {
    const ip = getClientIp(req);
    const rate = telemetryBeaconLimiter.check(`beacon:${ip}`);
    if (rate.allowed && req.body && typeof req.body === 'object') {
      recordTelemetryBeacon(req.body as Record<string, unknown>);
    }
    res.status(204).end();
  });

  app.get('/api/admin/advisor/health', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    try {
      res.json(
        getAdvisorBackendHealthSnapshot(platformDeps, {
          mode: session.mode,
          expiresAt: session.expiresAt,
        })
      );
    } catch (err) {
      res.status(503).json({
        error: redactSensitiveSecrets(
          err instanceof Error ? err.message : 'Unable to determine AI Advisor backend health.'
        ).slice(0, 220),
      });
    }
  });

  app.get('/api/admin/advisor/status', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    ensureAdvisorBackgroundBootstrap();
    try {
      res.json(getAiAdvisorStoreSnapshot());
    } catch (err) {
      res.status(503).json({
        error: redactSensitiveSecrets(
          err instanceof Error ? err.message : 'Unable to read AI Advisor local store.'
        ).slice(0, 220),
      });
    }
  });

  app.post('/api/admin/advisor/run', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    const ip = getClientIp(req);
    const rate = cwvAuditRateLimiter.check(`advisor-run:${ip}`);
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSec));
      res.status(429).json({
        error: 'Advisor audit rate limit reached. Please wait a moment before running another full audit.',
      });
      return;
    }
    try {
      assertAdvisorFeatureEnabled('ai-daily-audit', 'Daily AI SEO & Demand Audit');
      const report = await runDailyAiAdvisorAudit('manual');
      res.json({
        report,
        snapshot: getAiAdvisorStoreSnapshot(),
      });
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Unable to run daily AI Advisor site audit.';
      res.status(/^FEATURE_DISABLED:/i.test(msg) ? 400 : 500).json({ error: msg });
    }
  });

  app.put('/api/admin/advisor/watchlist', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const updated = updateAdvisorSettings({
        competitorWatchlist: body.competitorWatchlist,
        dailyAutoEnabled: body.dailyAutoEnabled,
      });
      res.json(updated);
    } catch (err) {
      res.status(400).json({
        error:
          err instanceof Error
            ? err.message
            : 'Invalid competitor watchlist settings.',
      });
    }
  });

  app.post('/api/admin/advisor/ask', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    const ip = getClientIp(req);
    const rate = advisorAskLimiter.check(`advisor-ask:${ip}`);
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSec));
      res.status(429).json({
        error: 'Advisor query rate limit reached. Please wait a moment before asking another question.',
      });
      return;
    }
    try {
      assertAdvisorFeatureEnabled('ai-ask-advisor', 'Ask AI Advisor');
      const body = (req.body || {}) as Record<string, unknown>;
      const question = typeof body.question === 'string' ? body.question : '';
      const targetKeywords = Array.isArray(body.targetKeywords)
        ? body.targetKeywords.filter((k): k is string => typeof k === 'string')
        : [];
      const turn = await askAiAdvisorQuestion(question, targetKeywords);
      res.json({
        turn,
        snapshot: getAiAdvisorStoreSnapshot(),
      });
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Unable to process AI Advisor question.';
      const statusCode = /^FEATURE_DISABLED:/i.test(msg)
        ? 400
        : /not configured|GEMINI_API_KEY/i.test(msg)
          ? 503
          : /min 4 characters/i.test(msg)
            ? 400
            : 502;
      res.status(statusCode).json({ error: msg });
    }
  });

  app.post('/api/admin/advisor/competitors/scan', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    const ip = getClientIp(req);
    const rate = cwvAuditRateLimiter.check(`advisor-comp-scan:${ip}`);
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSec));
      res.status(429).json({
        error: 'Competitor scan rate limit reached. Please wait a moment before scanning again.',
      });
      return;
    }
    try {
      assertAdvisorFeatureEnabled('ai-competitor-scan', 'Live UK Competitor Tracking Scan');
      const body = (req.body || {}) as Record<string, unknown>;
      const force = Boolean(body.force);
      const scan = await runLiveCompetitorTrackingScan({ force });
      res.json({
        scan,
        snapshot: getAiAdvisorStoreSnapshot(),
      });
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Unable to run live UK competitor tracking scan.';
      res.status(/^FEATURE_DISABLED:/i.test(msg) ? 400 : 500).json({ error: msg });
    }
  });

  const VALID_UK_REGION_FOCUS = new Set<UkRegionFocus>([
    'All England & Surrey',
    'Surrey & South East',
    'London & Home Counties',
    'UK National',
  ]);

  app.post('/api/admin/advisor/uk-research', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    const ip = getClientIp(req);
    const rate = cwvAuditRateLimiter.check(`advisor-uk-research:${ip}`);
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSec));
      res.status(429).json({
        error: 'UK keyword research rate limit reached. Please wait a moment before running another query.',
      });
      return;
    }
    try {
      assertAdvisorFeatureEnabled('ai-uk-research', 'UK & Surrey Keyword Research');
      const body = (req.body || {}) as Record<string, unknown>;
      const rawRegion =
        typeof body.regionFocus === 'string' ? body.regionFocus.trim() : '';
      const regionFocus: UkRegionFocus = VALID_UK_REGION_FOCUS.has(
        rawRegion as UkRegionFocus
      )
        ? (rawRegion as UkRegionFocus)
        : 'All England & Surrey';
      const seedTopic =
        typeof body.seedTopic === 'string'
          ? body.seedTopic.trim().slice(0, 160)
          : '';
      const force = Boolean(body.force);
      const research = await runUkKeywordLocalResearch(regionFocus, seedTopic, {
        force,
      });
      res.json({
        research,
        snapshot: getAiAdvisorStoreSnapshot(),
      });
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Unable to run UK & Surrey keyword research.';
      res.status(/^FEATURE_DISABLED:/i.test(msg) ? 400 : 500).json({ error: msg });
    }
  });

  app.post('/api/admin/advisor/proposals/generate', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    const ip = getClientIp(req);
    const rate = cwvAuditRateLimiter.check(`advisor-prop-gen:${ip}`);
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSec));
      res.status(429).json({
        error: 'Proposal generation rate limit reached. Please wait a moment and try again.',
      });
      return;
    }
    try {
      assertAdvisorFeatureEnabled('ai-proposal-generator', 'AI Proposal & Draft Generator');
      const body = (req.body || {}) as Record<string, unknown>;
      const customTopic =
        typeof body.customTopic === 'string'
          ? body.customTopic.trim().slice(0, 160)
          : undefined;
      const result = await generateAdvisorWorkProposals(customTopic || undefined);
      res.json(result);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Unable to generate competitor-beating blog & SEO proposals.';
      res.status(/^FEATURE_DISABLED:/i.test(msg) ? 400 : 500).json({ error: msg });
    }
  });

  app.patch('/api/admin/advisor/proposals/:id', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const patch: {
        blogDraft?: Record<string, unknown>;
        seoDraft?: Record<string, unknown>;
        improvementDraft?: Record<string, unknown>;
        category?: 'SEO' | 'Content' | 'Technical SEO' | 'Performance' | 'UX';
        priority?: 'critical' | 'high' | 'medium';
      } = {};
      if (body.blogDraft && typeof body.blogDraft === 'object') {
        patch.blogDraft = body.blogDraft as Record<string, unknown>;
      }
      if (body.seoDraft && typeof body.seoDraft === 'object') {
        patch.seoDraft = body.seoDraft as Record<string, unknown>;
      }
      if (body.improvementDraft && typeof body.improvementDraft === 'object') {
        patch.improvementDraft = body.improvementDraft as Record<string, unknown>;
      }
      if (
        body.category === 'SEO' ||
        body.category === 'Content' ||
        body.category === 'Technical SEO' ||
        body.category === 'Performance' ||
        body.category === 'UX'
      ) {
        patch.category = body.category;
      }
      if (
        body.priority === 'critical' ||
        body.priority === 'high' ||
        body.priority === 'medium'
      ) {
        patch.priority = body.priority;
      }
      const result = updateAdvisorProposal(req.params.id, patch, session.label);
      res.json(result);
    } catch (err) {
      const statusCode =
        typeof err === 'object' &&
        err !== null &&
        'statusCode' in err &&
        typeof (err as { statusCode?: unknown }).statusCode === 'number'
          ? (err as { statusCode: number }).statusCode
          : 400;
      res.status(statusCode).json({
        error:
          err instanceof Error
            ? err.message
            : 'Unable to update AI Advisor proposal.',
      });
    }
  });

  app.post('/api/admin/advisor/proposals/:id/status', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const targetStatus = body.status === 'new' ? 'new' : 'pending';
      const note =
        typeof body.note === 'string' ? body.note.trim().slice(0, 300) : undefined;
      const result = transitionAdvisorProposalStatus(
        req.params.id,
        targetStatus,
        note,
        session.label
      );
      res.json(result);
    } catch (err) {
      const statusCode =
        typeof err === 'object' &&
        err !== null &&
        'statusCode' in err &&
        typeof (err as { statusCode?: unknown }).statusCode === 'number'
          ? (err as { statusCode: number }).statusCode
          : 400;
      res.status(statusCode).json({
        error:
          err instanceof Error
            ? err.message
            : 'Unable to update proposal lifecycle status.',
      });
    }
  });

  app.post('/api/admin/advisor/proposals/:id/approve', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const blogStatus =
        body.blogStatus === 'draft' || body.blogStatus === 'published'
          ? body.blogStatus
          : undefined;
      const decisionNote =
        typeof body.decisionNote === 'string'
          ? body.decisionNote.trim().slice(0, 300)
          : undefined;
      const executeImmediately = Boolean(body.executeImmediately);
      const confirmExecution = Boolean(body.confirmExecution);
      const allowOverwriteBuiltIn = Boolean(body.allowOverwriteBuiltIn);
      const result = approveAdvisorProposal(
        req.params.id,
        {
          ...(blogStatus ? { blogStatus } : {}),
          ...(decisionNote ? { decisionNote } : {}),
          executeImmediately,
          confirmExecution,
          allowOverwriteBuiltIn,
        },
        session.label
      );
      res.json(result);
    } catch (err) {
      const statusCode =
        typeof err === 'object' &&
        err !== null &&
        'statusCode' in err &&
        typeof (err as { statusCode?: unknown }).statusCode === 'number'
          ? (err as { statusCode: number }).statusCode
          : 400;
      res.status(statusCode).json({
        error:
          err instanceof Error
            ? err.message
            : 'Unable to approve AI Advisor proposal.',
      });
    }
  });

  app.post('/api/admin/advisor/proposals/:id/execute', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const blogStatus =
        body.blogStatus === 'draft' || body.blogStatus === 'published'
          ? body.blogStatus
          : undefined;
      const result = executeAdvisorProposal(
        req.params.id,
        {
          confirmExecution: Boolean(body.confirmExecution),
          ...(blogStatus ? { blogStatus } : {}),
          allowOverwriteBuiltIn: Boolean(body.allowOverwriteBuiltIn),
        },
        session.label
      );
      res.json(result);
    } catch (err) {
      const statusCode =
        typeof err === 'object' &&
        err !== null &&
        'statusCode' in err &&
        typeof (err as { statusCode?: unknown }).statusCode === 'number'
          ? (err as { statusCode: number }).statusCode
          : 400;
      res.status(statusCode).json({
        error:
          err instanceof Error
            ? err.message
            : 'Unable to execute approved SEO proposal.',
      });
    }
  });

  app.post('/api/admin/advisor/proposals/:id/retry', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const blogStatus =
        body.blogStatus === 'draft' || body.blogStatus === 'published'
          ? body.blogStatus
          : undefined;
      const result = retryAdvisorProposalExecution(
        req.params.id,
        {
          ...(blogStatus ? { blogStatus } : {}),
          allowOverwriteBuiltIn: Boolean(body.allowOverwriteBuiltIn),
        },
        session.label
      );
      res.json(result);
    } catch (err) {
      const statusCode =
        typeof err === 'object' &&
        err !== null &&
        'statusCode' in err &&
        typeof (err as { statusCode?: unknown }).statusCode === 'number'
          ? (err as { statusCode: number }).statusCode
          : 400;
      res.status(statusCode).json({
        error:
          err instanceof Error
            ? err.message
            : 'Unable to retry failed proposal execution.',
      });
    }
  });

  app.post('/api/admin/advisor/proposals/:id/reject', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const reason =
        typeof body.reason === 'string' ? body.reason.trim().slice(0, 300) : undefined;
      const result = rejectAdvisorProposal(req.params.id, reason, session.label);
      res.json(result);
    } catch (err) {
      const statusCode =
        typeof err === 'object' &&
        err !== null &&
        'statusCode' in err &&
        typeof (err as { statusCode?: unknown }).statusCode === 'number'
          ? (err as { statusCode: number }).statusCode
          : 400;
      res.status(statusCode).json({
        error:
          err instanceof Error
            ? err.message
            : 'Unable to reject AI Advisor proposal.',
      });
    }
  });

  app.post('/api/admin/advisor/proposals/:id/dismiss', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const reason =
        typeof body.reason === 'string' ? body.reason.trim().slice(0, 300) : undefined;
      const result = dismissAdvisorProposal(req.params.id, reason, session.label);
      res.json(result);
    } catch (err) {
      const statusCode =
        typeof err === 'object' &&
        err !== null &&
        'statusCode' in err &&
        typeof (err as { statusCode?: unknown }).statusCode === 'number'
          ? (err as { statusCode: number }).statusCode
          : 400;
      res.status(statusCode).json({
        error:
          err instanceof Error
            ? err.message
            : 'Unable to dismiss AI Advisor proposal.',
      });
    }
  });

  app.put('/api/admin/advisor/automation', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const snapshot = updateAutomationConfig(body, session.label);
      res.json(snapshot);
    } catch (err) {
      res.status(400).json({
        error:
          err instanceof Error
            ? err.message
            : 'Unable to update AI Advisor automation settings.',
      });
    }
  });

  const VALID_AUTOMATION_JOBS = new Set<AdvisorAutomationJobId>([
    'dailyAudit',
    'competitorScan',
    'keywordResearch',
    'proposalSync',
    'dailyReport',
  ]);

  app.post('/api/admin/advisor/automation/run-cycle', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    const ip = getClientIp(req);
    const rate = cwvAuditRateLimiter.check(`advisor-auto-cycle:${ip}`);
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSec));
      res.status(429).json({
        error: 'Automation cycle rate limit reached. Please wait a moment before running again.',
      });
      return;
    }
    try {
      assertAdvisorFeatureEnabled('ai-automation-engine', 'Scheduled Smart Automation Engine');
      const body = (req.body || {}) as Record<string, unknown>;
      const force = Boolean(body.force);
      const jobs = Array.isArray(body.jobs)
        ? body.jobs.filter(
            (j): j is AdvisorAutomationJobId =>
              typeof j === 'string' && VALID_AUTOMATION_JOBS.has(j as AdvisorAutomationJobId)
          )
        : undefined;
      const result = await runScheduledAutomationCycle({
        force,
        ...(jobs && jobs.length > 0 ? { jobs } : {}),
        actorLabel: session.label,
      });
      res.json(result);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Unable to execute scheduled automation cycle.';
      res.status(/^FEATURE_DISABLED:/i.test(msg) ? 400 : 500).json({ error: msg });
    }
  });

  app.post('/api/admin/advisor/executions/:id/verify', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    try {
      const result = await verifyExecutionRecord(req.params.id, session.label);
      res.json(result);
    } catch (err) {
      const statusCode =
        typeof err === 'object' &&
        err !== null &&
        'statusCode' in err &&
        typeof (err as { statusCode?: unknown }).statusCode === 'number'
          ? (err as { statusCode: number }).statusCode
          : 400;
      res.status(statusCode).json({
        error:
          err instanceof Error
            ? err.message
            : 'Unable to verify SEO execution record.',
      });
    }
  });

  app.post('/api/admin/advisor/executions/:id/rollback', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const reason =
        typeof body.reason === 'string' ? body.reason.trim().slice(0, 200) : undefined;
      const result = rollbackExecutionRecord(
        req.params.id,
        {
          confirmRollback: Boolean(body.confirmRollback),
          ...(reason ? { reason } : {}),
        },
        session.label
      );
      res.json(result);
    } catch (err) {
      const statusCode =
        typeof err === 'object' &&
        err !== null &&
        'statusCode' in err &&
        typeof (err as { statusCode?: unknown }).statusCode === 'number'
          ? (err as { statusCode: number }).statusCode
          : 400;
      res.status(statusCode).json({
        error:
          err instanceof Error
            ? err.message
            : 'Unable to roll back SEO execution record.',
      });
    }
  });

  app.get('/api/admin/advisor/gsc/status', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    res.json(getSearchConsoleState());
  });

  app.post('/api/admin/advisor/gsc/sync', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const days =
        typeof body.days === 'number' && Number.isFinite(body.days)
          ? Math.min(90, Math.max(7, Math.round(body.days)))
          : 28;
      const result = await syncSearchConsoleData({ days }, session.label);
      res.json(result);
    } catch (err) {
      res.status(500).json({
        error:
          err instanceof Error
            ? err.message
            : 'Unable to sync Google Search Console metrics.',
      });
    }
  });

  // WPCP-P2.52-V01: Content Strategy Intelligence & Editable Content Briefs
  app.get('/api/admin/advisor/strategy', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    res.json(getAiAdvisorStoreSnapshot().contentStrategy);
  });

  app.post('/api/admin/advisor/strategy/refresh', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    try {
      assertAdvisorFeatureEnabled('ai-content-strategy', 'Content Strategy & Overlap Intelligence');
      const result = refreshContentStrategySnapshot(session.label);
      res.json(result);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Unable to refresh content strategy intelligence.';
      res.status(/^FEATURE_DISABLED:/i.test(msg) ? 400 : 500).json({ error: msg });
    }
  });

  app.post('/api/admin/advisor/strategy/improvements/queue', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const routePath = typeof body.routePath === 'string' ? body.routePath.trim() : '';
      if (!routePath || !routePath.startsWith('/')) {
        res.status(400).json({ error: 'Valid routePath is required.' });
        return;
      }
      const result = queueContentImprovementProposal(
        {
          routePath,
          ...(typeof body.recommendedTitle === 'string'
            ? { recommendedTitle: body.recommendedTitle }
            : {}),
          ...(typeof body.recommendedMetaDescription === 'string'
            ? { recommendedMetaDescription: body.recommendedMetaDescription }
            : {}),
          ...(typeof body.h1Recommendation === 'string'
            ? { h1Recommendation: body.h1Recommendation }
            : {}),
          ...(typeof body.contentOptimizationNote === 'string'
            ? { contentOptimizationNote: body.contentOptimizationNote }
            : {}),
          ...(Array.isArray(body.faqSuggestions)
            ? {
                faqSuggestions: body.faqSuggestions.filter(
                  (v): v is string => typeof v === 'string'
                ),
              }
            : {}),
          ...(Array.isArray(body.internalLinksToAdd)
            ? {
                internalLinksToAdd: body.internalLinksToAdd.filter(
                  (l): l is { targetRoute: string; anchorText: string } =>
                    Boolean(l) &&
                    typeof (l as Record<string, unknown>).targetRoute === 'string' &&
                    typeof (l as Record<string, unknown>).anchorText === 'string'
                ),
              }
            : {}),
        },
        session.label
      );
      res.json(result);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Unable to queue content improvement proposal.';
      res.status(msg.includes('not found') || msg.includes('required') ? 400 : 500).json({
        error: msg,
      });
    }
  });

  app.post('/api/admin/advisor/briefs', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const targetType = body.targetType === 'service' ? 'service' : 'blog';
      const primaryKeyword =
        typeof body.primaryKeyword === 'string' ? body.primaryKeyword.trim() : '';
      if (primaryKeyword.length < 3) {
        res.status(400).json({ error: 'primaryKeyword must be at least 3 characters.' });
        return;
      }
      const validRegions = new Set(['Surrey', 'London & South East', 'England', 'UK']);
      const region =
        typeof body.region === 'string' && validRegions.has(body.region)
          ? (body.region as 'Surrey' | 'London & South East' | 'England' | 'UK')
          : undefined;
      const result = generateContentBriefRecord(
        {
          targetType,
          primaryKeyword,
          ...(typeof body.title === 'string' ? { title: body.title } : {}),
          ...(typeof body.targetIntent === 'string'
            ? { targetIntent: body.targetIntent as ContentIntentType }
            : {}),
          ...(region ? { region } : {}),
          ...(Array.isArray(body.secondaryTopics)
            ? {
                secondaryTopics: body.secondaryTopics.filter(
                  (v): v is string => typeof v === 'string'
                ),
              }
            : {}),
          ...(typeof body.notes === 'string' ? { notes: body.notes } : {}),
          ...(typeof body.sourceGapId === 'string' ? { sourceGapId: body.sourceGapId } : {}),
        },
        session.label
      );
      res.status(201).json(result);
    } catch (err) {
      res.status(400).json({
        error:
          err instanceof Error
            ? err.message
            : 'Unable to create content brief.',
      });
    }
  });

  app.patch('/api/admin/advisor/briefs/:id', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    try {
      const briefId = String(req.params.id || '').trim();
      const body = (req.body || {}) as ContentBriefPatch;
      const result = updateContentBriefRecord(briefId, body, session.label);
      res.json(result);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Unable to update content brief.';
      res.status(msg.includes('not found') ? 404 : 400).json({ error: msg });
    }
  });

  app.post('/api/admin/advisor/briefs/:id/queue', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    try {
      const briefId = String(req.params.id || '').trim();
      const result = sendContentBriefToApprovalQueue(briefId, session.label);
      res.json(result);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Unable to send content brief to approval queue.';
      res.status(msg.includes('not found') ? 404 : 400).json({ error: msg });
    }
  });

  app.delete('/api/admin/advisor/briefs/:id', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    try {
      const briefId = String(req.params.id || '').trim();
      const result = deleteContentBriefRecord(briefId, session.label);
      res.json(result);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Unable to delete content brief.';
      res.status(msg.includes('not found') ? 404 : 400).json({ error: msg });
    }
  });

  app.get('/api/admin/advisor/conversion', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    try {
      const snapshot = getAiAdvisorStoreSnapshot();
      res.json(snapshot.conversionIntelligence);
    } catch (err) {
      res.status(500).json({
        error:
          err instanceof Error
            ? err.message
            : 'Unable to load conversion intelligence.',
      });
    }
  });

  app.post('/api/admin/advisor/conversion/queue', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const priority =
        body.priority === 'critical' || body.priority === 'high' || body.priority === 'medium'
          ? body.priority
          : 'high';
      const result = queueConversionRecommendationProposal(
        {
          recommendationId:
            typeof body.recommendationId === 'string' ? body.recommendationId : 'conv-manual',
          targetRoute: typeof body.targetRoute === 'string' ? body.targetRoute : '/',
          title: typeof body.title === 'string' ? body.title : '',
          recommendedChange:
            typeof body.recommendedChange === 'string' ? body.recommendedChange : '',
          priority,
          evidence: Array.isArray(body.evidence)
            ? body.evidence.filter((v): v is string => typeof v === 'string')
            : undefined,
          aiInterpretation:
            typeof body.aiInterpretation === 'string' ? body.aiInterpretation : undefined,
          category: typeof body.category === 'string' ? body.category : undefined,
        },
        session.label
      );
      res.status(201).json(result);
    } catch (err) {
      res.status(400).json({
        error:
          err instanceof Error
            ? err.message
            : 'Unable to queue conversion recommendation.',
      });
    }
  });

  // WPCP-P2.54-V01: Unified Business Intelligence, Executive Reporting & Export APIs
  const VALID_BI_CATEGORIES = new Set<BiReportCategory>([
    'executive',
    'seo_activity',
    'content_strategy',
    'growth_analytics',
    'conversion_intelligence',
    'lead_pipeline',
    'automation_operational',
    'approval_execution',
  ]);
  const VALID_BI_PERIODS = new Set<BiPeriodPreset>(['today', '7d', '30d', '90d', 'all', 'custom']);

  app.get('/api/admin/advisor/bi/growth', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    try {
      const rawPeriod =
        typeof req.query.period === 'string' ? req.query.period.trim() : '30d';
      if (!VALID_BI_PERIODS.has(rawPeriod as BiPeriodPreset)) {
        res.status(400).json({
          error: 'Invalid period preset. Use today, 7d, 30d, 90d, all, or custom.',
        });
        return;
      }
      const startDate =
        typeof req.query.startDate === 'string' ? req.query.startDate.trim() : undefined;
      const endDate =
        typeof req.query.endDate === 'string' ? req.query.endDate.trim() : undefined;
      const format =
        typeof req.query.format === 'string' ? req.query.format.trim().toLowerCase() : 'json';
      if (format !== 'json' && format !== 'csv') {
        res.status(400).json({ error: 'Invalid format. Use json or csv.' });
        return;
      }
      const opts = {
        period: rawPeriod as BiPeriodPreset,
        ...(startDate ? { startDate } : {}),
        ...(endDate ? { endDate } : {}),
      };
      if (format === 'csv') {
        const { filename, csv } = exportGrowthAnalyticsCsv(opts);
        const safeFilename = filename.replace(/[^a-zA-Z0-9._-]/g, '-');
        res.setHeader('Content-Type', 'text/csv; charset=utf-8');
        res.setHeader('Content-Disposition', `attachment; filename="${safeFilename}"`);
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.status(200).send(csv);
        return;
      }
      res.json(getGrowthAnalyticsReport(opts));
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Unable to load Growth & Conversion analytics.';
      const statusCode = /invalid|requires|must be|startDate|endDate/i.test(msg) ? 400 : 500;
      res.status(statusCode).json({ error: msg });
    }
  });

  app.get('/api/admin/advisor/bi', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    try {
      res.json(getAiAdvisorStoreSnapshot().businessIntelligence);
    } catch (err) {
      res.status(500).json({
        error:
          err instanceof Error
            ? err.message
            : 'Unable to load Business Intelligence snapshot.',
      });
    }
  });

  app.get('/api/admin/advisor/bi/report', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    try {
      const rawCategory =
        typeof req.query.category === 'string' ? req.query.category.trim() : 'executive';
      if (!VALID_BI_CATEGORIES.has(rawCategory as BiReportCategory)) {
        res.status(400).json({ error: 'Invalid report category requested.' });
        return;
      }
      const rawPeriod =
        typeof req.query.period === 'string' ? req.query.period.trim() : '30d';
      if (!VALID_BI_PERIODS.has(rawPeriod as BiPeriodPreset)) {
        res.status(400).json({ error: 'Invalid period preset. Use 7d, 30d, 90d, all, or custom.' });
        return;
      }
      const startDate =
        typeof req.query.startDate === 'string' ? req.query.startDate.trim() : undefined;
      const endDate =
        typeof req.query.endDate === 'string' ? req.query.endDate.trim() : undefined;
      const format =
        typeof req.query.format === 'string' ? req.query.format.trim().toLowerCase() : 'json';
      if (format !== 'json' && format !== 'csv') {
        res.status(400).json({ error: 'Invalid format. Use json or csv.' });
        return;
      }

      const opts = {
        category: rawCategory as BiReportCategory,
        period: rawPeriod as BiPeriodPreset,
        ...(startDate ? { startDate } : {}),
        ...(endDate ? { endDate } : {}),
      };

      if (format === 'csv') {
        const { filename, csv } = exportBusinessIntelligenceReportCsv(opts);
        const safeFilename = filename.replace(/[^a-zA-Z0-9._-]/g, '-');
        res.setHeader('Content-Type', 'text/csv; charset=utf-8');
        res.setHeader('Content-Disposition', `attachment; filename="${safeFilename}"`);
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.status(200).send(csv);
        return;
      }

      res.json(generateBusinessIntelligenceReport(opts));
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Unable to generate Business Intelligence report.';
      const statusCode = /invalid|requires|must be|startDate|endDate/i.test(msg) ? 400 : 500;
      res.status(statusCode).json({ error: msg });
    }
  });

  app.post('/api/admin/advisor/bi/recommendations/queue', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const priority =
        body.priority === 'critical' || body.priority === 'high' || body.priority === 'medium'
          ? body.priority
          : 'medium';
      const result = queueBusinessRecommendationProposal(
        {
          recommendationId:
            typeof body.recommendationId === 'string' ? body.recommendationId : '',
          title: typeof body.title === 'string' ? body.title : '',
          businessArea: typeof body.businessArea === 'string' ? body.businessArea : 'SEO',
          targetRouteOrModule:
            typeof body.targetRouteOrModule === 'string' ? body.targetRouteOrModule : '/',
          suggestedAction:
            typeof body.suggestedAction === 'string' ? body.suggestedAction : '',
          priority,
          verifiedEvidence: Array.isArray(body.verifiedEvidence)
            ? body.verifiedEvidence.filter((v): v is string => typeof v === 'string')
            : undefined,
          aiInterpretation:
            typeof body.aiInterpretation === 'string' ? body.aiInterpretation : undefined,
          expectedBenefit:
            typeof body.expectedBenefit === 'string' ? body.expectedBenefit : undefined,
        },
        session.label
      );
      res.status(201).json(result);
    } catch (err) {
      res.status(400).json({
        error:
          err instanceof Error
            ? err.message
            : 'Unable to queue Business Intelligence recommendation.',
      });
    }
  });

  // WPCP-P2.57-V01: Advanced AI Advisor Intelligence Platform APIs
  const platformModelNames = getPlatformModelNames();
  const platformDeps: PlatformDependencies = {
    getAdvisorSnapshot: getAiAdvisorStoreSnapshot,
    runGeminiSynthesis: runPlatformGeminiSynthesis,
    primaryModelName: platformModelNames.primaryModelName,
    fallbackModelName: platformModelNames.fallbackModelName,
  };
  const platformWriteLimiter = createRateLimiter({ windowMs: 60_000, maxRequests: 40 });
  const platformErrorStatus = (msg: string): number => {
    if (/not found/i.test(msg)) return 404;
    return 400;
  };

  app.get('/api/admin/advisor/platform', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    try {
      res.json(getAdvisorPlatformSnapshot(platformDeps));
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Unable to load AI Intelligence Platform.',
      });
    }
  });

  app.post('/api/admin/advisor/platform/context/refresh', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    const startedAt = Date.now();
    const startedAtIso = new Date(startedAt).toISOString();
    try {
      invalidateAdvisorContextCache(true);
      const snapshot = getAdvisorPlatformSnapshot(platformDeps);
      recordFeatureExecutionLog({
        featureId: 'ai-cross-module',
        operation: 'context_refresh',
        provider: 'Local Evidence Engine',
        mode: 'deterministic_local',
        status: 'success',
        startedAtIso,
        durationMs: Date.now() - startedAt,
        dataSourcesUsed: [`${snapshot.context.freshSources}/${snapshot.context.totalSources} project sources`],
        resultSummary: `Refreshed 16-source context (${snapshot.crossModuleInsights.length} insight(s), ${snapshot.predictiveWarnings.length} warning(s)).`,
        reportRef: 'rep-cross-module',
      });
      res.json(getAdvisorPlatformSnapshot(platformDeps));
    } catch (err) {
      recordFeatureExecutionLog({
        featureId: 'ai-cross-module',
        operation: 'context_refresh',
        provider: 'Local Evidence Engine',
        mode: 'deterministic_local',
        status: 'failed',
        startedAtIso,
        durationMs: Date.now() - startedAt,
        dataSourcesUsed: ['16-source context bundle'],
        resultSummary: 'Context refresh failed.',
        errorMessage: err instanceof Error ? err.message : 'Unable to refresh intelligence context.',
      });
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Unable to refresh intelligence context.',
      });
    }
  });

  app.post('/api/admin/advisor/platform/strategies/generate', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    if (!platformWriteLimiter.check(`plat-ai:${session.uid}:${getClientIp(req)}`).allowed) {
      res.status(429).json({ error: 'Rate limit exceeded. Please wait before running another analysis.' });
      return;
    }
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const result = await generateBusinessStrategy(
        {
          businessArea: body.businessArea,
          focusPrompt: body.focusPrompt,
          useGemini: body.useGemini !== false,
        },
        platformDeps
      );
      res.status(201).json(result);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to generate strategy.';
      res.status(platformErrorStatus(msg)).json({ error: msg });
    }
  });

  app.patch('/api/admin/advisor/platform/strategies/:id', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    try {
      res.json(updateBusinessStrategy(req.params.id, (req.body || {}) as Record<string, unknown>, platformDeps));
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to update strategy.';
      res.status(platformErrorStatus(msg)).json({ error: msg });
    }
  });

  app.post('/api/admin/advisor/platform/strategies/:id/to-plan', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    try {
      res.status(201).json(convertStrategyToActionPlan(req.params.id, platformDeps, session.label));
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to convert strategy to action plan.';
      res.status(platformErrorStatus(msg)).json({ error: msg });
    }
  });

  app.post('/api/admin/advisor/platform/plans', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    try {
      res.status(201).json(createActionPlan((req.body || {}) as Record<string, unknown>, platformDeps, session.label));
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to create action plan.';
      res.status(platformErrorStatus(msg)).json({ error: msg });
    }
  });

  app.patch('/api/admin/advisor/platform/plans/:id', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    try {
      res.json(updateActionPlan(req.params.id, (req.body || {}) as Record<string, unknown>, platformDeps));
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to update action plan.';
      res.status(platformErrorStatus(msg)).json({ error: msg });
    }
  });

  app.post('/api/admin/advisor/platform/research', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    try {
      res.status(201).json(createCentralResearchEntry((req.body || {}) as Record<string, unknown>, platformDeps, session.label));
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to save research entry.';
      res.status(platformErrorStatus(msg)).json({ error: msg });
    }
  });

  app.post('/api/admin/advisor/platform/chat', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    if (!platformWriteLimiter.check(`plat-ai:${session.uid}:${getClientIp(req)}`).allowed) {
      res.status(429).json({ error: 'Rate limit exceeded. Please wait before sending another message.' });
      return;
    }
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const result = await askAdvisorPlatformChat(
        {
          question: body.question,
          sessionId: body.sessionId,
          specialistRole: body.specialistRole,
          reportingPeriod: body.reportingPeriod,
          analysisType: body.analysisType,
          useGemini: body.useGemini !== false,
        },
        platformDeps
      );
      res.json(result);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to process AI Advisor question.';
      res.status(platformErrorStatus(msg)).json({ error: msg });
    }
  });

  app.post('/api/admin/advisor/platform/memory', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    try {
      res.status(201).json(createProjectMemory((req.body || {}) as Record<string, unknown>, platformDeps, session.label));
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to save project memory.';
      res.status(platformErrorStatus(msg)).json({ error: msg });
    }
  });

  app.patch('/api/admin/advisor/platform/memory/:id', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    try {
      res.json(updateProjectMemory(req.params.id, (req.body || {}) as Record<string, unknown>, platformDeps));
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to update project memory.';
      res.status(platformErrorStatus(msg)).json({ error: msg });
    }
  });

  app.post('/api/admin/advisor/platform/quality/validate', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const proposals = getAiAdvisorStoreSnapshot().proposals;
      const assessment = evaluateRecommendationQuality(
        {
          proposalId: typeof body.proposalId === 'string' ? body.proposalId : null,
          title: typeof body.title === 'string' ? body.title : '',
          whyRecommended: typeof body.whyRecommended === 'string' ? body.whyRecommended : '',
          actionText: typeof body.actionText === 'string' ? body.actionText : '',
          supportingEvidence: Array.isArray(body.supportingEvidence)
            ? body.supportingEvidence.filter((v): v is string => typeof v === 'string')
            : [],
        },
        proposals
      );
      res.json(assessment);
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Unable to validate recommendation.',
      });
    }
  });

  app.post('/api/admin/advisor/platform/recommendations/queue', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const existing = getAiAdvisorStoreSnapshot().proposals;
      const title = typeof body.title === 'string' ? body.title : '';
      const summary = typeof body.summary === 'string' ? body.summary : '';
      const recommendedAction = typeof body.recommendedAction === 'string' ? body.recommendedAction : '';
      const evidence = Array.isArray(body.evidence)
        ? body.evidence.filter((v): v is string => typeof v === 'string')
        : [];
      const qc = evaluateRecommendationQuality(
        { title, whyRecommended: summary, actionText: recommendedAction, supportingEvidence: evidence },
        existing
      );
      if (qc.overallVerdict === 'block') {
        res.status(400).json({
          error: `Recommendation blocked by quality control: ${qc.flags.filter((f) => !f.passed).map((f) => f.detail).join(' ')}`,
          qualityAssessment: qc,
        });
        return;
      }
      const priority =
        body.priority === 'critical' || body.priority === 'high' || body.priority === 'medium'
          ? body.priority
          : 'medium';
      const queued = queuePlatformRecommendationProposal(
        {
          sourceRef: typeof body.sourceRef === 'string' ? body.sourceRef : '',
          title,
          summary,
          recommendedAction,
          priority,
          evidence,
          specialistRole: typeof body.specialistRole === 'string' ? body.specialistRole : undefined,
          category:
            body.category === 'Content Strategy' || body.category === 'UX & Conversion'
              ? body.category
              : 'Technical SEO',
        },
        session.label
      );
      invalidateAdvisorContextCache();
      res.status(201).json({
        proposal: queued.proposal,
        qualityAssessment: qc,
        snapshot: getAdvisorPlatformSnapshot(platformDeps),
      });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Unable to queue recommendation.',
      });
    }
  });

  app.get('/api/admin/advisor/platform/control-centre', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    try {
      res.json(getAdvisorControlCentreSnapshot(platformDeps));
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Unable to load AI Control Centre.',
      });
    }
  });

  app.get('/api/admin/advisor/platform/settings', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    try {
      res.json(getAiPlatformSettingsSummary(platformDeps));
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Unable to load AI platform settings summary.',
      });
    }
  });

  app.patch('/api/admin/advisor/platform/features/:id', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      if (typeof body.enabled !== 'boolean') {
        res.status(400).json({ error: 'Field "enabled" must be a boolean.' });
        return;
      }
      const result = setAdvisorFeatureEnabled(req.params.id, body.enabled, platformDeps);
      res.json(result);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to update AI feature status.';
      res.status(platformErrorStatus(msg)).json({ error: msg });
    }
  });

  // Shared authoritative feature execution helper (used by direct endpoint & background queue)
  const executeAdvisorHubFeature = async (
    featureId: string,
    body: Record<string, unknown>,
    actorLabel: string
  ): Promise<{ summary: string; reportRef: string | null }> => {
    const current = getAdvisorControlCentreSnapshot(platformDeps);
    const entry = current.features.find((f) => f.id === featureId);
    if (!entry) {
      throw new Error('FEATURE_NOT_FOUND: Feature not found in AI Feature Registry.');
    }
    if (entry.activationStatus === 'config_required') {
      throw new Error(
        entry.configRequirements[0] || `Configuration required before running "${entry.name}".`
      );
    }
    if (entry.activationStatus === 'available_disabled') {
      throw new Error(
        `"${entry.name}" is currently disabled. Enable it before running an analysis.`
      );
    }
    if (!entry.canRunFromHub) {
      throw new Error(
        `"${entry.name}" requires interactive input. Click "Open Feature" to use it directly.`
      );
    }

    const startedAt = Date.now();
    const startedAtIso = new Date(startedAt).toISOString();
    const logsOwnExecution = featureId === 'ai-business-strategist';
    setFeatureProcessing(featureId, true);
    try {
      let summary = `Executed ${entry.name}.`;
      let reportRef: string | null = entry.latestReportRef;
      let providerUsed = 'Local Evidence Engine';
      let modeUsed: 'gemini' | 'deterministic_local' = 'deterministic_local';
      const dataSourcesUsed: string[] = [...entry.dataSources];

      switch (featureId) {
        case 'ai-daily-audit':
        case 'ai-page-matrix': {
          const rpt = await runDailyAiAdvisorAudit('manual');
          providerUsed = rpt.geminiStatus === 'connected' ? 'Google Gemini' : 'Local Evidence Engine';
          modeUsed = rpt.geminiStatus === 'connected' ? 'gemini' : 'deterministic_local';
          reportRef = `rep-audit-${rpt.id}`;
          summary = `Daily AI SEO & Demand Audit completed (${rpt.quantitative?.pages?.length ?? 0} route(s) audited).`;
          break;
        }
        case 'ai-proposal-generator': {
          const topic =
            typeof body.topic === 'string' && body.topic.trim()
              ? body.topic.trim().slice(0, 160)
              : typeof body.customTopic === 'string' && body.customTopic.trim()
                ? body.customTopic.trim().slice(0, 160)
                : undefined;
          const gen = await generateAdvisorWorkProposals(topic);
          summary = topic
            ? `Synced ${gen.proposals.length} pending-only proposal(s) for topic "${topic}".`
            : `Synced ${gen.proposals.length} pending-only proposal(s) for human review.`;
          providerUsed = 'Google Gemini';
          modeUsed = 'gemini';
          break;
        }
        case 'ai-competitor-scan': {
          const scan = await runLiveCompetitorTrackingScan({ force: body.force === true });
          providerUsed = scan.geminiStatus === 'connected' ? 'Google Gemini' : 'Local Evidence Engine';
          modeUsed = scan.geminiStatus === 'connected' ? 'gemini' : 'deterministic_local';
          reportRef = `rep-comp-${scan.id}`;
          summary = `Competitor gap scan completed (${scan.agenciesScanned} agenc${scan.agenciesScanned === 1 ? 'y' : 'ies'} scanned, ${scan.agenciesReachable} reachable).`;
          break;
        }
        case 'ai-uk-research': {
          const rawRegion =
            typeof body.regionFocus === 'string' ? body.regionFocus.trim() : '';
          const regionFocus: UkRegionFocus = VALID_UK_REGION_FOCUS.has(rawRegion as UkRegionFocus)
            ? (rawRegion as UkRegionFocus)
            : 'All England & Surrey';
          const seedTopic =
            typeof body.seedTopic === 'string' ? body.seedTopic.trim().slice(0, 160) : '';
          const resUk = await runUkKeywordLocalResearch(regionFocus, seedTopic, {
            force: body.force === true,
          });
          providerUsed = resUk.geminiStatus === 'connected' ? 'Google Gemini' : 'Local Evidence Engine';
          modeUsed = resUk.geminiStatus === 'connected' ? 'gemini' : 'deterministic_local';
          reportRef = `rep-uk-${resUk.id}`;
          summary = `UK & Surrey keyword research completed (${regionFocus}${seedTopic ? ` — ${seedTopic}` : ''}).`;
          break;
        }
        case 'ai-content-strategy': {
          refreshContentStrategySnapshot(actorLabel);
          reportRef = 'rep-content-strategy';
          summary = 'Content strategy & overlap analysis refreshed from live routes and proposals.';
          break;
        }
        case 'ai-conversion-intelligence': {
          invalidateAdvisorContextCache();
          const snap = getAiAdvisorStoreSnapshot();
          reportRef = 'rep-conversion';
          summary = `Conversion intelligence refreshed (${snap.conversionIntelligence?.pagesAudited ?? 0} page(s) audited).`;
          break;
        }
        case 'ai-lead-intelligence': {
          invalidateAdvisorContextCache();
          const snap = getAiAdvisorStoreSnapshot();
          const pipeline = snap.conversionIntelligence?.leadPipeline;
          reportRef = 'rep-conversion';
          summary = `Lead intelligence refreshed (${pipeline?.totalLeads ?? 0} total lead(s), ${pipeline?.overdueFollowUps ?? 0} overdue follow-up(s), zero PII exposed).`;
          break;
        }
        case 'ai-business-intelligence': {
          invalidateAdvisorContextCache();
          const snap = getAiAdvisorStoreSnapshot();
          reportRef = 'rep-bi';
          summary = `Business intelligence summary refreshed (${snap.businessIntelligence?.executiveKpis?.length ?? 0} KPI(s)).`;
          break;
        }
        case 'ai-automation-engine': {
          await runScheduledAutomationCycle({ force: body.force === true, actorLabel });
          summary = body.force === true
            ? 'Forced smart automation safety cycle executed.'
            : 'Smart automation safety cycle executed.';
          break;
        }
        case 'ai-care-intelligence': {
          const care = getCareSnap();
          reportRef = 'rep-care-intel';
          summary = `WordPress Care intelligence refreshed (${care.websites.length} website(s), ${care.tasks.filter((t) => t.status === 'overdue').length} overdue task(s)).`;
          break;
        }
        case 'ai-support-intelligence': {
          const sup = getSupportDeskSnapshot(getAiAdvisorStoreSnapshot().proposals);
          reportRef = 'rep-support-intel';
          summary = `Support Desk intelligence refreshed (${sup.tickets.length} ticket(s), zero client PII exposed).`;
          break;
        }
        case 'ai-cross-module': {
          invalidateAdvisorContextCache(true);
          reportRef = 'rep-cross-module';
          summary = '16-source cross-module intelligence context refreshed.';
          break;
        }
        case 'ai-business-strategist': {
          const created = await generateBusinessStrategy(
            {
              businessArea:
                typeof body.businessArea === 'string' ? body.businessArea : 'Business operations',
              focusPrompt:
                typeof body.focusPrompt === 'string' ? body.focusPrompt : 'Quarterly operational priorities',
              useGemini: body.useGemini !== false,
            },
            platformDeps
          );
          reportRef = `rep-strat-${created.strategy.id}`;
          summary = `Generated strategy: ${created.strategy.title} (${created.strategy.generationMode}).`;
          break;
        }
        default:
          throw new Error(`Feature "${featureId}" cannot be executed from the hub.`);
      }

      invalidateAdvisorContextCache();
      if (!logsOwnExecution) {
        recordFeatureExecutionLog({
          featureId,
          operation: `hub_run:${featureId}`,
          provider: providerUsed,
          mode: modeUsed,
          status: 'success',
          startedAtIso,
          durationMs: Date.now() - startedAt,
          dataSourcesUsed,
          resultSummary: summary,
          reportRef,
        });
      }
      appendOperationsActivity({
        type: 'execution',
        severity: 'success',
        actor: actorLabel,
        targetId: featureId,
        summary: `Ran ${entry.name}`,
        detail: summary,
      });
      return { summary, reportRef };
    } catch (err) {
      const msg = err instanceof Error ? err.message : `Unable to execute ${entry.name}.`;
      if (!logsOwnExecution) {
        recordFeatureExecutionLog({
          featureId,
          operation: `hub_run:${featureId}`,
          provider: 'Express Backend Runner',
          mode: 'deterministic_local',
          status: 'failed',
          startedAtIso,
          durationMs: Date.now() - startedAt,
          dataSourcesUsed: [...entry.dataSources],
          resultSummary: `Execution failed for ${entry.name}.`,
          reportRef: entry.latestReportRef,
          errorMessage: msg,
        });
      }
      appendOperationsActivity({
        type: 'failure',
        severity: 'error',
        actor: actorLabel,
        targetId: featureId,
        summary: `Failed running ${entry.name}`,
        detail: msg,
      });
      throw err;
    } finally {
      setFeatureProcessing(featureId, false);
    }
  };

  registerOperationsFeatureRunner(executeAdvisorHubFeature);

  app.post('/api/admin/advisor/platform/features/:id/run', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    if (!platformWriteLimiter.check(`plat-run:${session.uid}:${getClientIp(req)}`).allowed) {
      res.status(429).json({ error: 'Rate limit exceeded. Please wait before running another AI feature.' });
      return;
    }
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const out = await executeAdvisorHubFeature(req.params.id, body, session.label);
      res.json({
        featureId: req.params.id,
        summary: out.summary,
        snapshot: getAdvisorPlatformSnapshot(platformDeps),
        advisorSnapshot: getAiAdvisorStoreSnapshot(),
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to execute feature.';
      const status = msg.startsWith('FEATURE_NOT_FOUND:') ? 404 : platformErrorStatus(msg);
      res.status(status).json({ error: msg.replace(/^FEATURE_NOT_FOUND:\s*/, '') });
    }
  });

  app.get('/api/admin/advisor/platform/reports/:id/export', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    try {
      const cc = getAdvisorControlCentreSnapshot(platformDeps);
      const report = cc.reports.find((r) => r.id === req.params.id);
      if (!report) {
        res.status(404).json({ error: 'Report not found.' });
        return;
      }
      const format = req.query.format === 'md' || req.query.format === 'markdown' ? 'md' : 'csv';
      if (format === 'md') {
        const out = serializeUnifiedReportToMarkdown(report);
        res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
        res.setHeader('Content-Disposition', `attachment; filename="${out.filename}"`);
        res.send(out.markdown);
      } else {
        const out = serializeUnifiedReportToCsv(report);
        res.setHeader('Content-Type', 'text/csv; charset=utf-8');
        res.setHeader('Content-Disposition', `attachment; filename="${out.filename}"`);
        res.send(out.csv);
      }
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Unable to export report.',
      });
    }
  });

  /* ---------- WPCP-P2.60-V01: AI Operations Centre, Queue, Schedules & Deep SEO/GEO/AEO/LLM ---------- */
  const VALID_OPS_WORKFLOWS = new Set<OperationsWorkflowType>([
    'full_website_analysis',
    'blog_intelligence',
    'competitor_intelligence',
    'technical_health',
    'business_growth',
  ]);

  app.get('/api/admin/advisor/operations', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    try {
      const cc = getAdvisorControlCentreSnapshot(platformDeps);
      res.json(getAiOperationsSnapshot(cc));
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Unable to load AI Operations snapshot.',
      });
    }
  });

  app.post('/api/admin/advisor/operations/features/activate-ready', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    try {
      const cc = getAdvisorControlCentreSnapshot(platformDeps);
      const activated: string[] = [];
      const skippedConfigRequired: string[] = [];
      const skippedUnavailable: string[] = [];
      for (const feat of cc.features) {
        if (feat.activationStatus === 'config_required') {
          skippedConfigRequired.push(feat.id);
          continue;
        }
        if (feat.activationStatus === 'unavailable') {
          skippedUnavailable.push(feat.id);
          continue;
        }
        if (feat.toggleable && !feat.enabledByAdmin) {
          setAdvisorFeatureEnabled(feat.id, true, platformDeps);
          activated.push(feat.id);
        }
      }
      appendOperationsActivity({
        type: 'activation',
        severity: 'success',
        actor: session.label,
        targetId: 'bulk-activate',
        summary: `Activated ${activated.length} ready feature(s); skipped ${skippedConfigRequired.length} config-required.`,
        detail: activated.length > 0 ? `Enabled: ${activated.join(', ')}` : 'All ready toggleable features were already enabled.',
      });
      const updatedCc = getAdvisorControlCentreSnapshot(platformDeps);
      res.json({
        activated,
        skippedConfigRequired,
        skippedUnavailable,
        operations: getAiOperationsSnapshot(updatedCc),
        platformSnapshot: getAdvisorPlatformSnapshot(platformDeps),
      });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Unable to activate ready features.' });
    }
  });

  app.post('/api/admin/advisor/operations/features/run-all', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    if (!platformWriteLimiter.check(`ops-bulk:${session.uid}:${getClientIp(req)}`).allowed) {
      res.status(429).json({ error: 'Rate limit exceeded. Wait briefly before queueing a bulk run.' });
      return;
    }
    try {
      const cc = getAdvisorControlCentreSnapshot(platformDeps);
      const queuedJobs: unknown[] = [];
      const skipped: Array<{ id: string; reason: string }> = [];
      for (const feat of cc.features) {
        if (feat.activationStatus === 'config_required') {
          skipped.push({ id: feat.id, reason: 'config_required' });
          continue;
        }
        if (feat.activationStatus === 'available_disabled' || !feat.enabledByAdmin) {
          skipped.push({ id: feat.id, reason: 'disabled' });
          continue;
        }
        if (!feat.canRunFromHub) {
          skipped.push({ id: feat.id, reason: 'interactive_only' });
          continue;
        }
        const enq = enqueueOperationsJob({
          kind: 'bulk_run',
          targetId: feat.id,
          label: feat.name,
          options: feat.id === 'ai-business-strategist' ? { useGemini: false } : {},
          requestedBy: session.label,
          dedupe: true,
        });
        queuedJobs.push(enq.job);
      }
      res.status(202).json({
        queuedCount: queuedJobs.length,
        skipped,
        operations: getAiOperationsSnapshot(cc),
      });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Unable to queue bulk execution.' });
    }
  });

  app.post('/api/admin/advisor/operations/workflows/run', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    if (!platformWriteLimiter.check(`ops-wf:${session.uid}:${getClientIp(req)}`).allowed) {
      res.status(429).json({ error: 'Rate limit exceeded. Wait briefly before running another workflow.' });
      return;
    }
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const wf = typeof body.workflowType === 'string' ? body.workflowType.trim() : '';
      if (!VALID_OPS_WORKFLOWS.has(wf as OperationsWorkflowType)) {
        res.status(400).json({ error: 'Invalid workflowType.' });
        return;
      }
      const titles: Record<OperationsWorkflowType, string> = {
        full_website_analysis: 'Full Website SEO/GEO/AEO/LLM Analysis',
        blog_intelligence: 'Blog Intelligence & Cannibalisation Scan',
        competitor_intelligence: 'Competitor Intelligence Research',
        technical_health: 'Technical Health & Schema Audit',
        business_growth: 'Business Growth & 7/30/60/90-Day Plan',
      };
      const enq = enqueueOperationsJob({
        kind: 'workflow',
        targetId: wf,
        label: titles[wf as OperationsWorkflowType],
        requestedBy: session.label,
        dedupe: true,
      });
      const cc = getAdvisorControlCentreSnapshot(platformDeps);
      res.status(202).json({
        job: enq.job,
        deduplicated: enq.deduplicated,
        operations: getAiOperationsSnapshot(cc),
      });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Unable to enqueue workflow.' });
    }
  });

  app.post('/api/admin/advisor/operations/jobs/:id/cancel', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    try {
      const job = cancelOperationsJob(req.params.id, session.label);
      const cc = getAdvisorControlCentreSnapshot(platformDeps);
      res.json({ job, operations: getAiOperationsSnapshot(cc) });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to cancel job.';
      res.status(msg.includes('JOB_NOT_FOUND') ? 404 : 400).json({ error: msg.replace(/^JOB_NOT_FOUND:\s*/, '') });
    }
  });

  app.post('/api/admin/advisor/operations/jobs/:id/retry', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    try {
      const job = retryOperationsJob(req.params.id, session.label);
      const cc = getAdvisorControlCentreSnapshot(platformDeps);
      res.status(202).json({ job, operations: getAiOperationsSnapshot(cc) });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to retry job.';
      res.status(msg.includes('JOB_NOT_FOUND') ? 404 : 400).json({ error: msg.replace(/^JOB_NOT_FOUND:\s*/, '') });
    }
  });

  app.patch('/api/admin/advisor/operations/schedules/:id', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const sched = updateRecurringSchedule(
        req.params.id,
        {
          enabled: typeof body.enabled === 'boolean' ? body.enabled : undefined,
          paused: typeof body.paused === 'boolean' ? body.paused : undefined,
          intervalHours: typeof body.intervalHours === 'number' ? body.intervalHours : undefined,
        },
        session.label
      );
      const cc = getAdvisorControlCentreSnapshot(platformDeps);
      res.json({ schedule: sched, operations: getAiOperationsSnapshot(cc) });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to update schedule.';
      res.status(msg.includes('SCHEDULE_NOT_FOUND') ? 404 : 400).json({ error: msg.replace(/^SCHEDULE_NOT_FOUND:\s*/, '') });
    }
  });

  app.post('/api/admin/advisor/operations/schedules/:id/run', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    try {
      const job = runScheduleNow(req.params.id, session.label);
      const cc = getAdvisorControlCentreSnapshot(platformDeps);
      res.status(202).json({ job, operations: getAiOperationsSnapshot(cc) });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to trigger schedule.';
      res.status(msg.includes('SCHEDULE_NOT_FOUND') ? 404 : 400).json({ error: msg.replace(/^SCHEDULE_NOT_FOUND:\s*/, '') });
    }
  });

  app.post('/api/admin/advisor/operations/competitors', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const rawUrl = typeof body.url === 'string' ? body.url.trim() : '';
      if (!rawUrl) {
        res.status(400).json({ error: 'Valid public competitor URL is required.' });
        return;
      }
      upsertCompetitorProfile(
        {
          url: rawUrl,
          label: typeof body.label === 'string' ? body.label : undefined,
          focusServices: typeof body.focusServices === 'string' ? body.focusServices : undefined,
          notes: typeof body.notes === 'string' ? body.notes : undefined,
        },
        session.label
      );
      const cc = getAdvisorControlCentreSnapshot(platformDeps);
      res.json({
        operations: getAiOperationsSnapshot(cc),
        advisorSnapshot: getAiAdvisorStoreSnapshot(),
      });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to save competitor URL.' });
    }
  });

  app.delete('/api/admin/advisor/operations/competitors', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const rawUrl = typeof body.url === 'string' ? body.url.trim() : typeof req.query.url === 'string' ? req.query.url.trim() : '';
      if (!rawUrl) {
        res.status(400).json({ error: 'Competitor URL is required.' });
        return;
      }
      removeCompetitorProfile(rawUrl, session.label);
      const cc = getAdvisorControlCentreSnapshot(platformDeps);
      res.json({
        operations: getAiOperationsSnapshot(cc),
        advisorSnapshot: getAiAdvisorStoreSnapshot(),
      });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to remove competitor.' });
    }
  });

  app.post('/api/admin/advisor/operations/recommendations/queue', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const sourceRef = typeof body.sourceRef === 'string' && body.sourceRef.trim() ? body.sourceRef.trim() : 'deep-seo-ops';
      const title = typeof body.title === 'string' ? body.title.trim() : '';
      const summary = typeof body.summary === 'string' ? body.summary.trim() : '';
      const recommendedAction = typeof body.recommendedAction === 'string' ? body.recommendedAction.trim() : '';
      if (!title || !recommendedAction) {
        res.status(400).json({ error: 'Fields "title" and "recommendedAction" are required.' });
        return;
      }
      const priority =
        body.priority === 'critical' || body.priority === 'high' || body.priority === 'medium'
          ? body.priority
          : 'medium';
      const evidence = Array.isArray(body.evidence)
        ? body.evidence.filter((e): e is string => typeof e === 'string').slice(0, 8)
        : [];
      const queued = queuePlatformRecommendationProposal(
        {
          sourceRef,
          title,
          summary: summary || title,
          recommendedAction,
          priority,
          evidence,
          category: 'Technical SEO',
        },
        session.label
      );
      appendOperationsActivity({
        type: 'recommendation',
        severity: 'info',
        actor: session.label,
        targetId: queued.proposal.id,
        summary: `Queued recommendation for human review: ${title}`,
      });
      res.status(201).json({
        proposal: queued.proposal,
        advisorSnapshot: queued.snapshot,
        operations: getAiOperationsSnapshot(getAdvisorControlCentreSnapshot(platformDeps)),
      });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to queue recommendation.' });
    }
  });

  // WPCP-P2.55-V01: WordPress Care & Maintenance Operations Centre APIs
  const getCareSnap = () => {
    try {
      const proposals = getAiAdvisorStoreSnapshot().proposals;
      return getCareOperationsSnapshot(proposals);
    } catch {
      return getCareOperationsSnapshot([]);
    }
  };
  const careErrorStatus = (msg: string): number => {
    if (/not found/i.test(msg)) return 404;
    if (/DUPLICATE_WEBSITE/i.test(msg)) return 409;
    if (/RATE_LIMITED/i.test(msg)) return 429;
    if (/already running/i.test(msg)) return 409;
    return 400;
  };

  app.get('/api/admin/care/overview', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    try {
      res.json(getCareSnap());
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Unable to load Care & Maintenance overview.',
      });
    }
  });

  app.put('/api/admin/care/plans', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    try {
      const plans = updateCarePlans(req.body?.plans, session.label);
      res.json({ plans, snapshot: getCareSnap() });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to update maintenance plans.';
      res.status(careErrorStatus(msg)).json({ error: msg });
    }
  });

  app.post('/api/admin/care/clients', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    try {
      const client = createCareClient((req.body || {}) as Record<string, unknown>, session.label);
      res.status(201).json({ client, snapshot: getCareSnap() });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to create client.';
      res.status(careErrorStatus(msg)).json({ error: msg });
    }
  });

  app.patch('/api/admin/care/clients/:id', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    try {
      const client = updateCareClient(
        req.params.id,
        (req.body || {}) as Record<string, unknown>,
        session.label
      );
      res.json({ client, snapshot: getCareSnap() });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to update client.';
      res.status(careErrorStatus(msg)).json({ error: msg });
    }
  });

  app.post('/api/admin/care/clients/:id/archive', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    try {
      const archived = req.body?.archived !== false;
      const client = archiveCareClient(req.params.id, archived, session.label);
      res.json({ client, snapshot: getCareSnap() });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to archive client.';
      res.status(careErrorStatus(msg)).json({ error: msg });
    }
  });

  app.post('/api/admin/care/websites', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    try {
      const website = createCareWebsite((req.body || {}) as Record<string, unknown>, session.label);
      res.status(201).json({ website, snapshot: getCareSnap() });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to register website.';
      res.status(careErrorStatus(msg)).json({ error: msg });
    }
  });

  app.patch('/api/admin/care/websites/:id', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    try {
      const website = updateCareWebsite(
        req.params.id,
        (req.body || {}) as Record<string, unknown>,
        session.label
      );
      res.json({ website, snapshot: getCareSnap() });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to update website.';
      res.status(careErrorStatus(msg)).json({ error: msg });
    }
  });

  app.post('/api/admin/care/websites/:id/archive', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    try {
      const archived = req.body?.archived !== false;
      const website = archiveCareWebsite(req.params.id, archived, session.label);
      res.json({ website, snapshot: getCareSnap() });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to archive website.';
      res.status(careErrorStatus(msg)).json({ error: msg });
    }
  });

  app.post('/api/admin/care/websites/:id/check', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    try {
      const website = getCareWebsiteById(req.params.id);
      if (!website) {
        res.status(404).json({ error: 'Registered website not found.' });
        return;
      }
      if (website.archived) {
        res.status(400).json({ error: 'Archived websites cannot be monitored.' });
        return;
      }
      const actorKey = `${session.uid}:${getClientIp(req)}`;
      const checkResult = await runSafeWebsiteHealthCheck(website, actorKey);
      const saved = recordCareMonitoringCheck(checkResult, session.label);
      res.json({ check: saved, snapshot: getCareSnap() });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to run safe health check.';
      res.status(careErrorStatus(msg)).json({ error: msg });
    }
  });

  app.post('/api/admin/care/tasks', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    try {
      const task = createCareMaintenanceTask(
        (req.body || {}) as Record<string, unknown>,
        session.label
      );
      res.status(201).json({ task, snapshot: getCareSnap() });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to create maintenance task.';
      res.status(careErrorStatus(msg)).json({ error: msg });
    }
  });

  app.patch('/api/admin/care/tasks/:id', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    try {
      const task = updateCareMaintenanceTask(
        req.params.id,
        (req.body || {}) as Record<string, unknown>,
        session.label
      );
      res.json({ task, snapshot: getCareSnap() });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to update maintenance task.';
      res.status(careErrorStatus(msg)).json({ error: msg });
    }
  });

  app.post('/api/admin/care/tasks/:id/complete', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    try {
      const note = typeof req.body?.note === 'string' ? req.body.note : '';
      const task = completeCareMaintenanceTask(req.params.id, note, session.label);
      res.json({ task, snapshot: getCareSnap() });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to complete maintenance task.';
      res.status(careErrorStatus(msg)).json({ error: msg });
    }
  });

  app.post('/api/admin/care/tasks/:id/reschedule', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    try {
      const reason = typeof req.body?.reason === 'string' ? req.body.reason : '';
      const task = rescheduleCareMaintenanceTask(
        req.params.id,
        req.body?.dueDateIso,
        reason,
        session.label
      );
      res.json({ task, snapshot: getCareSnap() });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to reschedule maintenance task.';
      res.status(careErrorStatus(msg)).json({ error: msg });
    }
  });

  app.post('/api/admin/care/backups', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    try {
      const backup = createCareBackupRecord(
        (req.body || {}) as Record<string, unknown>,
        session.label
      );
      res.status(201).json({ backup, snapshot: getCareSnap() });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to record backup.';
      res.status(careErrorStatus(msg)).json({ error: msg });
    }
  });

  app.patch('/api/admin/care/backups/:id', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    try {
      const backup = updateCareBackupRecord(
        req.params.id,
        (req.body || {}) as Record<string, unknown>,
        session.label
      );
      res.json({ backup, snapshot: getCareSnap() });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to update backup record.';
      res.status(careErrorStatus(msg)).json({ error: msg });
    }
  });

  app.post('/api/admin/care/security-issues', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    try {
      const issue = createCareSecurityIssue(
        (req.body || {}) as Record<string, unknown>,
        session.label
      );
      res.status(201).json({ issue, snapshot: getCareSnap() });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to log security issue.';
      res.status(careErrorStatus(msg)).json({ error: msg });
    }
  });

  app.patch('/api/admin/care/security-issues/:id', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    try {
      const issue = updateCareSecurityIssue(
        req.params.id,
        (req.body || {}) as Record<string, unknown>,
        session.label
      );
      res.json({ issue, snapshot: getCareSnap() });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to update security issue.';
      res.status(careErrorStatus(msg)).json({ error: msg });
    }
  });

  app.post('/api/admin/care/incidents', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    try {
      const incident = createCareIncident(
        (req.body || {}) as Record<string, unknown>,
        session.label
      );
      res.status(201).json({ incident, snapshot: getCareSnap() });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to create incident.';
      res.status(careErrorStatus(msg)).json({ error: msg });
    }
  });

  app.patch('/api/admin/care/incidents/:id', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    try {
      const incident = updateCareIncident(
        req.params.id,
        (req.body || {}) as Record<string, unknown>,
        session.label
      );
      res.json({ incident, snapshot: getCareSnap() });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to update incident.';
      res.status(careErrorStatus(msg)).json({ error: msg });
    }
  });

  app.post('/api/admin/care/incidents/:id/notes', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    try {
      const incident = addCareIncidentNote(
        req.params.id,
        req.body?.message,
        Boolean(req.body?.internalOnly),
        session.label
      );
      res.json({ incident, snapshot: getCareSnap() });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to add incident note.';
      res.status(careErrorStatus(msg)).json({ error: msg });
    }
  });

  app.get('/api/admin/care/reports', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    try {
      const scopeRaw = typeof req.query.scope === 'string' ? req.query.scope.trim() : '';
      if (scopeRaw !== 'website' && scopeRaw !== 'client') {
        res.status(400).json({ error: 'Invalid scope. Use website or client.' });
        return;
      }
      const id = typeof req.query.id === 'string' ? req.query.id.trim() : '';
      if (!id) {
        res.status(400).json({ error: 'Subject id is required.' });
        return;
      }
      const audienceRaw =
        typeof req.query.audience === 'string' ? req.query.audience.trim() : 'internal';
      if (audienceRaw !== 'internal' && audienceRaw !== 'client') {
        res.status(400).json({ error: 'Invalid audience. Use internal or client.' });
        return;
      }
      const periodRaw = typeof req.query.period === 'string' ? req.query.period.trim() : '30d';
      const validPeriods = new Set<CareReportPeriod>(['7d', '30d', '90d', 'all', 'custom']);
      if (!validPeriods.has(periodRaw as CareReportPeriod)) {
        res.status(400).json({ error: 'Invalid period preset.' });
        return;
      }
      const startDate =
        typeof req.query.startDate === 'string' ? req.query.startDate.trim() : undefined;
      const endDate =
        typeof req.query.endDate === 'string' ? req.query.endDate.trim() : undefined;
      const format =
        typeof req.query.format === 'string' ? req.query.format.trim().toLowerCase() : 'json';
      if (format !== 'json' && format !== 'csv') {
        res.status(400).json({ error: 'Invalid format. Use json or csv.' });
        return;
      }
      const report = generateCareServiceReport({
        scope: scopeRaw as CareReportScope,
        id,
        audience: audienceRaw as CareReportAudience,
        period: periodRaw as CareReportPeriod,
        startDate,
        endDate,
      });
      if (format === 'csv') {
        const { filename, csv } = serializeCareReportToCsv(report);
        const safeFilename = filename.replace(/[^a-zA-Z0-9._-]/g, '-');
        res.setHeader('Content-Type', 'text/csv; charset=utf-8');
        res.setHeader('Content-Disposition', `attachment; filename="${safeFilename}"`);
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.status(200).send(csv);
        return;
      }
      res.json(report);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to generate service report.';
      res.status(careErrorStatus(msg)).json({ error: msg });
    }
  });

  app.post('/api/admin/care/automation/run', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    try {
      const result = runCareInternalAutomationCheck(session.label);
      res.json({ result, snapshot: getCareSnap() });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to run internal automation check.';
      res.status(careErrorStatus(msg)).json({ error: msg });
    }
  });

  app.post('/api/admin/care/reminders/:id/acknowledge', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    try {
      const reminder = acknowledgeCareReminder(req.params.id, session.label);
      res.json({ reminder, snapshot: getCareSnap() });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to acknowledge reminder.';
      res.status(careErrorStatus(msg)).json({ error: msg });
    }
  });

  app.post('/api/admin/care/recommendations/queue', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const priority =
        body.priority === 'critical' || body.priority === 'high' || body.priority === 'medium'
          ? body.priority
          : 'medium';
      const queued = queueCareRecommendationProposal(
        {
          recommendationId:
            typeof body.recommendationId === 'string' ? body.recommendationId : '',
          title: typeof body.title === 'string' ? body.title : '',
          websiteName:
            typeof body.websiteName === 'string' ? body.websiteName : 'Care Operations',
          category: typeof body.category === 'string' ? body.category : 'maintenance',
          suggestedAction:
            typeof body.suggestedAction === 'string' ? body.suggestedAction : '',
          priority,
          verifiedEvidence: Array.isArray(body.verifiedEvidence)
            ? body.verifiedEvidence.filter((v): v is string => typeof v === 'string')
            : undefined,
          aiInterpretation:
            typeof body.aiInterpretation === 'string' ? body.aiInterpretation : undefined,
        },
        session.label
      );
      res.status(201).json({ proposal: queued.proposal, snapshot: getCareSnap() });
    } catch (err) {
      res.status(400).json({
        error:
          err instanceof Error
            ? err.message
            : 'Unable to queue Care & Maintenance recommendation.',
      });
    }
  });

  // WPCP-P2.56-V01: Support Desk, Technical Ticketing & Client Service Request APIs
  const getSupportSnap = () => {
    try {
      const proposals = getAiAdvisorStoreSnapshot().proposals;
      return getSupportDeskSnapshot(proposals);
    } catch {
      return getSupportDeskSnapshot([]);
    }
  };
  const supportErrorStatus = (msg: string): number => {
    if (/not found/i.test(msg)) return 404;
    if (/already running/i.test(msg)) return 409;
    return 400;
  };
  const supportWriteLimiter = createRateLimiter({ windowMs: 60_000, maxRequests: 60 });

  app.get('/api/admin/support/overview', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    try {
      res.json(getSupportSnap());
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Unable to load Support Desk overview.',
      });
    }
  });

  app.post('/api/admin/support/tickets', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    if (!supportWriteLimiter.check(`sup:${session.uid}:${getClientIp(req)}`).allowed) {
      res.status(429).json({ error: 'Rate limit exceeded. Please slow down.' });
      return;
    }
    try {
      const ticket = createSupportTicket((req.body || {}) as Record<string, unknown>, session.label);
      res.status(201).json({ ticket, snapshot: getSupportSnap() });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to create support ticket.';
      res.status(supportErrorStatus(msg)).json({ error: msg });
    }
  });

  app.patch('/api/admin/support/tickets/:id', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    try {
      const ticket = updateSupportTicket(
        req.params.id,
        (req.body || {}) as Record<string, unknown>,
        session.label
      );
      res.json({ ticket, snapshot: getSupportSnap() });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to update support ticket.';
      res.status(supportErrorStatus(msg)).json({ error: msg });
    }
  });

  app.post('/api/admin/support/tickets/:id/archive', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    try {
      const archived = req.body?.archived !== false;
      const ticket = archiveSupportTicket(req.params.id, archived, session.label);
      res.json({ ticket, snapshot: getSupportSnap() });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to archive support ticket.';
      res.status(supportErrorStatus(msg)).json({ error: msg });
    }
  });

  app.post('/api/admin/support/tickets/:id/entries', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    try {
      const ticket = addSupportTicketEntry(
        req.params.id,
        (req.body || {}) as Record<string, unknown>,
        session.label
      );
      res.json({ ticket, snapshot: getSupportSnap() });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to record ticket entry.';
      res.status(supportErrorStatus(msg)).json({ error: msg });
    }
  });

  app.post('/api/admin/support/tickets/:id/create-incident', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    try {
      const result = createIncidentFromTicket(req.params.id, session.label);
      res.status(201).json({ ...result, snapshot: getSupportSnap() });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to create incident from ticket.';
      res.status(supportErrorStatus(msg)).json({ error: msg });
    }
  });

  app.post('/api/admin/support/tickets/:id/create-task', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    try {
      const result = createMaintenanceTaskFromTicket(
        req.params.id,
        req.body?.dueDateIso,
        session.label
      );
      res.status(201).json({ ...result, snapshot: getSupportSnap() });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to create maintenance task from ticket.';
      res.status(supportErrorStatus(msg)).json({ error: msg });
    }
  });

  app.post('/api/admin/support/kb', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    try {
      const article = createKbArticle((req.body || {}) as Record<string, unknown>, session.label);
      res.status(201).json({ article, snapshot: getSupportSnap() });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to create KB article.';
      res.status(supportErrorStatus(msg)).json({ error: msg });
    }
  });

  app.patch('/api/admin/support/kb/:id', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    try {
      const article = updateKbArticle(
        req.params.id,
        (req.body || {}) as Record<string, unknown>,
        session.label
      );
      res.json({ article, snapshot: getSupportSnap() });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to update KB article.';
      res.status(supportErrorStatus(msg)).json({ error: msg });
    }
  });

  app.put('/api/admin/support/settings', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    try {
      const slaConfig = updateSupportSlaConfig(req.body?.slaConfig ?? req.body, session.label);
      res.json({ slaConfig, snapshot: getSupportSnap() });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to update SLA settings.';
      res.status(supportErrorStatus(msg)).json({ error: msg });
    }
  });

  app.post('/api/admin/support/automation/run', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    try {
      const result = runSupportInternalAutomation(session.label);
      res.json({ result, snapshot: getSupportSnap() });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to run support automation.';
      res.status(supportErrorStatus(msg)).json({ error: msg });
    }
  });

  app.post('/api/admin/support/reminders/:id/acknowledge', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    try {
      const reminder = acknowledgeSupportReminder(req.params.id, session.label);
      res.json({ reminder, snapshot: getSupportSnap() });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to acknowledge reminder.';
      res.status(supportErrorStatus(msg)).json({ error: msg });
    }
  });

  app.get('/api/admin/support/reports', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    try {
      const validTypes = new Set<SupportReportType>([
        'daily',
        'weekly',
        'monthly',
        'custom',
        'client_internal',
        'website_technical',
        'priority_category',
        'resolution_activity',
      ]);
      const typeRaw = typeof req.query.reportType === 'string' ? req.query.reportType.trim() : 'weekly';
      if (!validTypes.has(typeRaw as SupportReportType)) {
        res.status(400).json({ error: 'Invalid reportType.' });
        return;
      }
      const audienceRaw = typeof req.query.audience === 'string' ? req.query.audience.trim() : 'internal';
      if (audienceRaw !== 'internal' && audienceRaw !== 'client') {
        res.status(400).json({ error: 'Invalid audience. Use internal or client.' });
        return;
      }
      const format = typeof req.query.format === 'string' ? req.query.format.trim().toLowerCase() : 'json';
      if (format !== 'json' && format !== 'csv') {
        res.status(400).json({ error: 'Invalid format. Use json or csv.' });
        return;
      }
      const report = generateSupportReport({
        reportType: typeRaw as SupportReportType,
        audience: audienceRaw as SupportReportAudience,
        subjectId: typeof req.query.subjectId === 'string' ? req.query.subjectId.trim() : undefined,
        startDate: typeof req.query.startDate === 'string' ? req.query.startDate.trim() : undefined,
        endDate: typeof req.query.endDate === 'string' ? req.query.endDate.trim() : undefined,
      });
      if (format === 'csv') {
        const { filename, csv } = serializeSupportReportToCsv(report);
        const safeFilename = filename.replace(/[^a-zA-Z0-9._-]/g, '-');
        res.setHeader('Content-Type', 'text/csv; charset=utf-8');
        res.setHeader('Content-Disposition', `attachment; filename="${safeFilename}"`);
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.status(200).send(csv);
        return;
      }
      res.json(report);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to generate support report.';
      res.status(supportErrorStatus(msg)).json({ error: msg });
    }
  });

  app.post('/api/admin/support/recommendations/queue', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const priority =
        body.priority === 'critical' || body.priority === 'high' || body.priority === 'medium'
          ? body.priority
          : 'medium';
      const queued = queueSupportRecommendationProposal(
        {
          recommendationId: typeof body.recommendationId === 'string' ? body.recommendationId : '',
          title: typeof body.title === 'string' ? body.title : '',
          kind: typeof body.kind === 'string' ? body.kind : 'support',
          suggestedNextAction:
            typeof body.suggestedNextAction === 'string' ? body.suggestedNextAction : '',
          priority,
          verifiedEvidence: Array.isArray(body.verifiedEvidence)
            ? body.verifiedEvidence.filter((v): v is string => typeof v === 'string')
            : undefined,
          aiInterpretation:
            typeof body.aiInterpretation === 'string' ? body.aiInterpretation : undefined,
          ticketId: typeof body.ticketId === 'string' ? body.ticketId : null,
        },
        session.label
      );
      res.status(201).json({ proposal: queued.proposal, snapshot: getSupportSnap() });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Unable to queue recommendation.',
      });
    }
  });

  registerCareBotRoutes(app);

  const APPROVED_CANONICAL_PATHS = new Set<string>([
    '/',
    '/services/',
    '/about/',
    '/contact/',
    '/book-appointment/',
    '/site-map/',
    '/wordpress-speed-optimisation/',
    '/services/website-development/',
    '/services/ecommerce-development/',
    '/services/ai-business-automation/',
    '/services/website-care-support/',
    '/services/ai-search-optimisation/',
    '/services/search-engine-optimisation/',
    '/services/custom-web-solutions-integrations/',
    '/services/ai-powered-website-development/',
    '/services/branding-brand-identity/',
    '/services/digital-marketing-online-growth/',
    '/services/cybersecurity-website-protection/',
    '/services/booking-appointment-systems/',
    '/services/ai-chatbot-development/',
    '/services/custom-software-development/',
    '/services/erp-business-management-systems/',
    '/services/mobile-app-development/',
    '/industries/healthcare-solutions/',
    '/white-label-wordpress-support-uk/',
    '/technology-solutions/',
    '/portfolio/',
    '/blog/',
    '/blog/wordpress-maintenance-checklist-uk/',
    '/blog/woocommerce-core-web-vitals-guide-uk/',
    '/blog/wordpress-hacked-site-recovery-uk/',
    '/blog/wordpress-301-redirect-migration-guide-uk/',
    '/blog/woocommerce-vs-custom-ecommerce-uk/',
    '/blog/woocommerce-checkout-uk-vat-stripe-sca/',
    '/blog/choose-white-label-wordpress-partner-uk/',
    '/blog/gutenberg-block-themes-vs-page-builders-uk/',
    '/blog/wordpress-speed-audit-ttfb-database-uk/',
    '/blog/wordpress-ai-search-optimisation-llms-txt-uk/',
    '/blog/wordpress-uk-gdpr-pecr-automation-guide/',
    '/blog/wordpress-wcag-22-aa-accessibility-uk/',
  ]);

  const ADMIN_ROUTE_PATH = '/69admin/';
  const ACCOUNT_ROUTE_FILE_MAP: Record<string, string[]> = {
    '/login/': ['login', 'index.html'],
    '/account/': ['account', 'index.html'],
  };

  const toTrailingSlashRoute = (pathname: string): string => {
    const lower = pathname.trim().toLowerCase();
    if (!lower || lower === '/') return '/';
    return lower.endsWith('/') ? lower : `${lower}/`;
  };

  const isPublishedDynamicBlogRoute = async (pathname: string): Promise<boolean> => {
    const canonical = toTrailingSlashRoute(pathname);
    if (!canonical.startsWith('/blog/') || canonical === '/blog/') {
      return false;
    }
    try {
      const repoPosts = await getBlogCmsRepository().getPublishedPosts();
      if (
        repoPosts.some(
          (post) =>
            post.status === 'published' &&
            `/blog/${post.slug.toLowerCase()}/` === canonical
        )
      ) {
        return true;
      }
    } catch {
      // Fall through to synchronous local snapshot check below
    }
    return getPublicCmsPayload().blogPosts.some(
      (post) => post.status === 'published' && `/blog/${post.slug.toLowerCase()}/` === canonical
    );
  };

  const isPublishedDynamicPortfolioRoute = (pathname: string): boolean => {
    const canonical = toTrailingSlashRoute(pathname);
    if (!canonical.startsWith('/portfolio/') || canonical === '/portfolio/') {
      return false;
    }
    const slug = canonical.replace(/^\/portfolio\/|\/$/g, '');
    return getPublicPortfolioProjectBySlug(slug) !== null;
  };

  const isApprovedAppRoute = async (pathname: string): Promise<boolean> => {
    const canonical = toTrailingSlashRoute(pathname);
    if (APPROVED_CANONICAL_PATHS.has(canonical)) {
      return true;
    }
    if (isPublishedDynamicPortfolioRoute(canonical)) {
      return true;
    }
    return isPublishedDynamicBlogRoute(canonical);
  };

  const isAdminEntryRoute = (pathname: string): boolean => {
    return toTrailingSlashRoute(pathname) === ADMIN_ROUTE_PATH;
  };

  const isAccountEntryRoute = (pathname: string): boolean => {
    return Object.prototype.hasOwnProperty.call(
      ACCOUNT_ROUTE_FILE_MAP,
      toTrailingSlashRoute(pathname)
    );
  };

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use((_req, res, next) => {
      res.setHeader('Content-Language', 'en-GB');
      next();
    });
    app.use(async (req, res, next) => {
      if (req.method !== 'GET') {
        next();
        return;
      }
      const reqPath = req.path;
      const isViteOrStatic =
        reqPath.startsWith('/api/') ||
        reqPath.startsWith('/src/') ||
        reqPath.startsWith('/@') ||
        reqPath.startsWith('/node_modules/') ||
        /\.[a-z0-9]{1,8}$/i.test(reqPath);

      if (
        isAdminEntryRoute(reqPath) ||
        isAccountEntryRoute(reqPath)
      ) {
        res.setHeader('X-Robots-Tag', 'noindex, nofollow');
        res.setHeader('Cache-Control', 'no-store');
        next();
        return;
      }

      if (isViteOrStatic || (await isApprovedAppRoute(reqPath))) {
        next();
        return;
      }

      const acceptsHtml = (req.headers.accept || '').includes('text/html');
      if (!acceptsHtml) {
        res.status(404).send('Not found');
        return;
      }

      try {
        const indexTemplate = fs.readFileSync(
          path.resolve(__dirname, 'index.html'),
          'utf-8'
        );
        const transformed = await vite.transformIndexHtml(
          req.originalUrl,
          indexTemplate
        );
        const notFoundDescription =
          'The requested page could not be found on WPCarePoint. Explore our UK web development, WooCommerce, Website Care, and SEO services.';
        const notFoundHtml = transformed
          .replace(
            /<title>[\s\S]*?<\/title>/,
            '<title>Page Not Found (404) | WPCarePoint</title>'
          )
          .replace(
            /<meta\s+name="robots"\s+content="[^"]*"\s*\/?>/,
            '<meta name="robots" content="noindex, nofollow" />'
          )
          .replace(
            /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/,
            `<meta name="description" content="${notFoundDescription}" />`
          )
          .replace(/<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>\s*/g, '')
          .replace(
            /<link\s+rel="alternate"\s+hreflang="[^"]*"\s+href="[^"]*"\s*\/?>\s*/g,
            ''
          )
          .replace(/<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>\s*/g, '')
          .replace(
            /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/,
            '<meta property="og:title" content="Page Not Found (404) | WPCarePoint" />'
          )
          .replace(
            /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/,
            `<meta property="og:description" content="${notFoundDescription}" />`
          )
          .replace(
            /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/,
            '<meta name="twitter:title" content="Page Not Found (404) | WPCarePoint" />'
          )
          .replace(
            /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/,
            `<meta name="twitter:description" content="${notFoundDescription}" />`
          )
          .replace(
            /<script(?:\s+id="[^"]*")?\s+type="application\/ld\+json">[\s\S]*?<\/script>/,
            '<script id="wpc-route-jsonld" type="application/ld+json">{"@context":"https://schema.org","@type":"WebPage","name":"Page Not Found (404) | WPCarePoint"}</script>'
          )
          .replace(/\s*<script[^>]+src="\/wpc-clarity\.js"[^>]*><\/script>\s*/gi, '\n');
        res
          .status(404)
          .setHeader('X-Robots-Tag', 'noindex, nofollow')
          .type('html')
          .send(notFoundHtml);
      } catch (err) {
        next(err);
      }
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    const COMPRESSIBLE_EXTS = new Set([
      '.html',
      '.js',
      '.mjs',
      '.css',
      '.svg',
      '.json',
      '.xml',
      '.txt',
      '.webmanifest',
    ]);
    const MIME_BY_EXT: Record<string, string> = {
      '.html': 'text/html; charset=utf-8',
      '.js': 'application/javascript; charset=utf-8',
      '.mjs': 'application/javascript; charset=utf-8',
      '.css': 'text/css; charset=utf-8',
      '.svg': 'image/svg+xml',
      '.png': 'image/png',
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.webp': 'image/webp',
      '.avif': 'image/avif',
      '.ico': 'image/x-icon',
      '.woff2': 'font/woff2',
      '.json': 'application/json; charset=utf-8',
      '.xml': 'application/xml; charset=utf-8',
      '.txt': 'text/plain; charset=utf-8',
      '.webmanifest': 'application/manifest+json; charset=utf-8',
    };

    interface CachedStaticAsset {
      mtimeMs: number;
      contentType: string;
      raw: Buffer;
      br?: Buffer;
      gzip?: Buffer;
    }
    const staticAssetCache = new Map<string, CachedStaticAsset>();
    const MAX_STATIC_CACHE_ENTRIES = 256;

    const getCachedStaticAsset = (
      fullPath: string,
      contentType: string
    ): CachedStaticAsset | null => {
      if (!fs.existsSync(fullPath)) {
        return null;
      }
      const stat = fs.statSync(fullPath);
      if (!stat.isFile()) {
        return null;
      }
      const existing = staticAssetCache.get(fullPath);
      if (existing && existing.mtimeMs === stat.mtimeMs) {
        return existing;
      }
      const entry: CachedStaticAsset = {
        mtimeMs: stat.mtimeMs,
        contentType,
        raw: fs.readFileSync(fullPath),
      };
      if (staticAssetCache.size >= MAX_STATIC_CACHE_ENTRIES) {
        const firstKey = staticAssetCache.keys().next().value;
        if (firstKey) staticAssetCache.delete(firstKey);
      }
      staticAssetCache.set(fullPath, entry);
      return entry;
    };

    const setAssetCacheHeader = (res: ExpressResponse, urlPath: string) => {
      if (urlPath.startsWith('/assets/brand/')) {
        res.setHeader('Cache-Control', 'public, max-age=2592000');
      } else if (urlPath.startsWith('/assets/')) {
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      } else if (
        urlPath.startsWith('/src/assets/images/') ||
        urlPath === '/favicon.svg' ||
        /\.(?:webp|jpe?g|png|gif|ico|avif|woff2?)$/i.test(urlPath)
      ) {
        res.setHeader('Cache-Control', 'public, max-age=2592000');
      } else {
        res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
      }
    };

    const sendCompressedAsset = (
      req: Request,
      res: ExpressResponse,
      entry: CachedStaticAsset,
      statusCode = 200
    ) => {
      res.status(statusCode);
      res.setHeader('Content-Type', entry.contentType);
      res.setHeader('Vary', 'Accept-Encoding');

      const acceptEncoding = String(req.headers['accept-encoding'] || '');
      if (entry.raw.length >= 1024 && /\bbr\b/i.test(acceptEncoding)) {
        if (!entry.br) {
          entry.br = zlib.brotliCompressSync(entry.raw, {
            params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 5 },
          });
        }
        res.setHeader('Content-Encoding', 'br');
        res.setHeader('Content-Length', entry.br.length);
        res.end(req.method === 'HEAD' ? undefined : entry.br);
        return;
      }
      if (entry.raw.length >= 1024 && /\bgzip\b/i.test(acceptEncoding)) {
        if (!entry.gzip) {
          entry.gzip = zlib.gzipSync(entry.raw, { level: 6 });
        }
        res.setHeader('Content-Encoding', 'gzip');
        res.setHeader('Content-Length', entry.gzip.length);
        res.end(req.method === 'HEAD' ? undefined : entry.gzip);
        return;
      }
      res.setHeader('Content-Length', entry.raw.length);
      res.end(req.method === 'HEAD' ? undefined : entry.raw);
    };

    // Serve compressible static assets with cached brotli/gzip + long-term cache headers
    app.use((req, res, next) => {
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        next();
        return;
      }
      const ext = path.extname(req.path).toLowerCase();
      if (!COMPRESSIBLE_EXTS.has(ext) || ext === '.html') {
        next();
        return;
      }
      const safeRel = path.normalize(req.path).replace(/^(\.\.[/\\])+/, '').replace(/^[/\\]+/, '');
      const fullPath = path.resolve(distPath, safeRel);
      if (!fullPath.startsWith(distPath + path.sep)) {
        next();
        return;
      }
      const entry = getCachedStaticAsset(
        fullPath,
        MIME_BY_EXT[ext] || 'application/octet-stream'
      );
      if (!entry) {
        next();
        return;
      }
      setAssetCacheHeader(res, req.path);
      sendCompressedAsset(req, res, entry, 200);
    });

    app.use(
      express.static(distPath, {
        index: false,
        redirect: false,
        setHeaders(res, filePath) {
          const rel = '/' + path.relative(distPath, filePath).replace(/\\/g, '/');
          setAssetCacheHeader(res, rel);
        },
      })
    );
    app.get('*', async (req, res) => {
      res.setHeader('Content-Language', 'en-GB');

      const canonicalRoute = toTrailingSlashRoute(req.path);
      if (canonicalRoute === ADMIN_ROUTE_PATH) {
        res.setHeader('X-Robots-Tag', 'noindex, nofollow');
        res.setHeader('Cache-Control', 'no-store');
        const adminEntry = getCachedStaticAsset(
          path.join(distPath, '69admin', 'index.html'),
          'text/html; charset=utf-8'
        );
        if (!adminEntry) {
          res.status(404).send('Not found');
          return;
        }
        sendCompressedAsset(req, res, adminEntry, 200);
        return;
      }

      const accountParts = ACCOUNT_ROUTE_FILE_MAP[canonicalRoute];
      if (accountParts) {
        res.setHeader('X-Robots-Tag', 'noindex, nofollow');
        res.setHeader('Cache-Control', 'no-store');
        const accountEntry = getCachedStaticAsset(
          path.join(distPath, ...accountParts),
          'text/html; charset=utf-8'
        );
        if (!accountEntry) {
          res.status(404).send('Not found');
          return;
        }
        sendCompressedAsset(req, res, accountEntry, 200);
        return;
      }

      res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');

      if (!(await isApprovedAppRoute(canonicalRoute))) {
        const notFoundEntry = getCachedStaticAsset(
          path.join(distPath, '404.html'),
          'text/html; charset=utf-8'
        );
        res.setHeader('X-Robots-Tag', 'noindex, nofollow');
        if (notFoundEntry) {
          sendCompressedAsset(req, res, notFoundEntry, 404);
          return;
        }
        res.status(404).send('Not found');
        return;
      }

      const targetFile =
        canonicalRoute === '/'
          ? path.join(distPath, 'index.html')
          : path.join(distPath, canonicalRoute.replace(/^\/|\/$/g, ''), 'index.html');

      const pageEntry =
        getCachedStaticAsset(targetFile, 'text/html; charset=utf-8') ||
        (canonicalRoute.startsWith('/blog/')
          ? getCachedStaticAsset(
              path.join(distPath, 'blog', 'index.html'),
              'text/html; charset=utf-8'
            ) ||
            getCachedStaticAsset(
              path.join(distPath, 'index.html'),
              'text/html; charset=utf-8'
            )
          : null);
      if (!pageEntry) {
        res.status(404).send('Not found');
        return;
      }

      sendCompressedAsset(req, res, pageEntry, 200);
    });
  }

  app.use(
    (
      err: unknown,
      req: Request,
      res: ExpressResponse,
      _next: NextFunction
    ) => {
      if (err instanceof SyntaxError && 'body' in err) {
        res.status(400).json({ error: 'Malformed JSON request body.' });
        return;
      }
      if (req.path.startsWith('/api/')) {
        res.status(500).json({ error: 'Internal server error.' });
        return;
      }
      res.status(400).type('text/plain').send('Bad Request');
    }
  );

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SiteRecover server running on http://0.0.0.0:${PORT}`);
    void initializeKnowledgeBase();
    startDailyAdvisorScheduler();
    startOperationsScheduler();
  });
}

startServer();
