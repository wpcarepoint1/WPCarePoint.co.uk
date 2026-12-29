import { GoogleGenAI } from '@google/genai';
import { execFile, execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import dns from 'node:dns';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CORE_PROTECTED_ROUTES } from '../../src/lib/coreProtectedRoutes.ts';
import {
  ResilientProviderError,
  classifyProviderError,
  executeWithProviderResilience,
} from './providerResilience.ts';
import type {
  AdvisorActivityLogEntry,
  AdvisorApprovalProposal,
  AdvisorAskTurn,
  AdvisorAutomationConfig,
  AdvisorAutomationJobId,
  AdvisorAutomationJobState,
  AdvisorBlogProposalDraft,
  AdvisorExecutionRecord,
  AdvisorImprovementProposalDraft,
  AdvisorSeoProposalDraft,
  AiAdvisorStoreSnapshot,
  BiPeriodPreset,
  BiReportCategory,
  BiReportPayload,
  BlogOpportunityBrief,
  CompetitorGapInsight,
  ContentBrief,
  ContentBriefInput,
  ContentBriefPatch,
  ContentGapHistorySnapshot,
  ContentIntentType,
  ContentStrategySnapshot,
  DailyAiAdvisorReport,
  GoogleSearchConsoleState,
  GroundedSourceLink,
  LiveCompetitorScanReport,
  QuantitativeEngineAudit,
  RegionalSearchQueryEntry,
  TargetSeoStructureBlueprint,
  UkLocalKeywordResearchReport,
  UkRegionFocus,
} from '../../src/types/aiAdvisor.ts';
import {
  BLUEPRINT_LIMITS,
  slugifyDocId,
  type BlogArticleDoc,
  type PageSeoDoc,
} from '../../src/lib/adminTypes.ts';
import {
  getAdminWorkspaceSnapshot,
  removeServerFaqsByIds,
  restoreServerBlogSnapshot,
  restoreServerPageSeoSnapshot,
  saveServerBlogArticle,
  saveServerFaqItem,
  saveServerPageSeo,
} from '../admin/workspaceStore.ts';
import {
  isPrivateOrReservedIp,
  validateAndNormalizeAuditUrl,
} from '../audit/cwvSeoAudit.ts';
import { hasGeminiApiKey } from '../carebot/geminiClient.ts';
import {
  annotateRollbackEligibility,
  buildExecutionMonitoringMetrics,
  buildSeoFieldDiffs,
  buildSeoPerformanceIntelligence,
  enrichProposalQuality,
  verifyPublicHtmlOutput,
  verifyStoredBlogChange,
  verifyStoredSeoChange,
} from './advisorIntelligenceHelpers.ts';
import {
  DEFAULT_AUTOMATION_CONFIG,
  appendHistoryEntry,
  buildKeywordIntelligenceSummary,
  computeCompetitorScanDiff,
  computeProposalDedupeKey,
  createDefaultAutomationJobs,
  getBuiltInBlogSlugs,
  hydrateAutomationJobs,
  inferPotentialImpact,
  inferProposalCategory,
  isJobDue,
  normalizeAndAnnotateProposals,
  runWithBoundedRetry,
  sanitizeAutomationConfig,
  updateJobState,
  validateBlogExecutionInput,
  validateSeoExecutionInput,
} from './advisorWorkflowHelpers.ts';
import {
  buildContentBriefFromInput,
  buildContentStrategySnapshot,
} from './contentStrategyEngine.ts';
import { buildConversionIntelligenceSnapshot } from './conversionIntelligenceEngine.ts';
import {
  buildBusinessIntelligenceSnapshot,
  generateBiReport,
  serializeBiReportToCsv,
  type BiEngineInput,
} from './businessIntelligenceEngine.ts';
import {
  getSearchConsoleState,
  syncSearchConsoleMetrics,
} from './searchConsoleService.ts';
import { getTelemetrySnapshot } from './telemetryStore.ts';
import { getCareBiAggregateMetrics } from '../care/careOperationsStore.ts';
import { getSupportBiAggregateMetrics } from '../support/supportDeskStore.ts';
import { getCareBotLeadsForBi } from '../carebot/knowledgeSync.ts';
import {
  buildGrowthAnalytics,
  serializeGrowthAnalyticsToCsv,
} from './growthAnalyticsEngine.ts';
import type { BiGrowthAnalyticsPayload } from '../../src/types/aiAdvisor.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '../..');
const CACHE_DIR = path.resolve(__dirname, '../.cache');
const ADVISOR_STORE_FILE = path.join(CACHE_DIR, 'ai-advisor-store.json');
const PYTHON_AGENT_PATH = path.join(__dirname, 'seo_agent.py');

const ADVISOR_MODEL = 'gemini-4-hydrogen';
const FAST_ADVISOR_MODEL = 'gemini-3.5-flash-lite';
const HYDROGEN_TIMEOUT_MS = 16_000;
const FAST_MODEL_TIMEOUT_MS = 22_000;
const SEARCH_GROUNDING_TIMEOUT_MS = 6_000;
const SEARCH_COOLDOWN_MS = 30 * 60_000;
const HYDROGEN_COOLDOWN_MS = 20 * 60_000;
const MAX_WATCHLIST_COMPETITORS = 8;
const MAX_STORED_REPORTS = 14;
const MAX_ASK_HISTORY = 20;
const MAX_STORED_PROPOSALS = 60;
const MAX_EXECUTION_HISTORY = 80;
const MAX_COMPETITOR_HISTORY = 12;
const MAX_UK_RESEARCH_HISTORY = 12;
const MAX_CONTENT_BRIEFS = 50;
const MAX_CONTENT_GAP_HISTORY = 12;
const MAX_ACTIVITY_LOG = 120;
const COMPETITOR_DEDUPE_WINDOW_MS = 10 * 60_000;
const UK_RESEARCH_DEDUPE_WINDOW_MS = 10 * 60_000;

let searchGroundingCooldownUntil = 0;
let hydrogenCooldownUntil = 0;

export const PRESET_UK_WP_COMPETITORS: string[] = [
  'https://www.pragmatic.digital/',
  'https://wholegraindigital.com/',
  'https://www.20i.com/wordpress-hosting',
  'https://wpbuffs.com/',
  'https://www.mooveagency.com/',
  'https://www.rareloop.com/',
];

interface PersistedAdvisorStore {
  competitorWatchlist: string[];
  dailyAutoEnabled: boolean;
  reports: DailyAiAdvisorReport[];
  askHistory: AdvisorAskTurn[];
  liveCompetitorScan: LiveCompetitorScanReport | null;
  competitorScanHistory: LiveCompetitorScanReport[];
  ukLocalResearch: UkLocalKeywordResearchReport | null;
  ukResearchHistory: UkLocalKeywordResearchReport[];
  proposals: AdvisorApprovalProposal[];
  executionHistory: AdvisorExecutionRecord[];
  activityLog: AdvisorActivityLogEntry[];
  automationConfig: AdvisorAutomationConfig;
  automationJobs: AdvisorAutomationJobState[];
  contentBriefs: ContentBrief[];
  contentGapHistory: ContentGapHistorySnapshot[];
  lastStrategyRefreshIso: string | null;
}

let cachedStore: PersistedAdvisorStore | null = null;
let activeAuditPromise: Promise<DailyAiAdvisorReport> | null = null;
let activeCompetitorScanPromise: Promise<LiveCompetitorScanReport> | null = null;
let activeUkResearchPromise: Promise<UkLocalKeywordResearchReport> | null = null;
let activeProposalSyncPromise: Promise<AdvisorApprovalProposal[]> | null = null;
let activeAutomationCyclePromise: Promise<{
  ranJobs: string[];
  skippedJobs: string[];
  failedJobs: Array<{ id: string; error: string }>;
  snapshot: AiAdvisorStoreSnapshot;
}> | null = null;

function defaultWatchlist(): string[] {
  return PRESET_UK_WP_COMPETITORS.slice(0, 4);
}

function emptyStore(): PersistedAdvisorStore {
  const automationConfig = { ...DEFAULT_AUTOMATION_CONFIG };
  return {
    competitorWatchlist: defaultWatchlist(),
    dailyAutoEnabled: true,
    reports: [],
    askHistory: [],
    liveCompetitorScan: null,
    competitorScanHistory: [],
    ukLocalResearch: null,
    ukResearchHistory: [],
    proposals: [],
    executionHistory: [],
    activityLog: [],
    automationConfig,
    automationJobs: createDefaultAutomationJobs(automationConfig),
    contentBriefs: [],
    contentGapHistory: [],
    lastStrategyRefreshIso: null,
  };
}

function hydrateActivityFromStore(store: PersistedAdvisorStore): AdvisorActivityLogEntry[] {
  if (store.activityLog.length > 0) return store.activityLog;
  const seeded: AdvisorActivityLogEntry[] = [];
  for (const r of store.reports.slice(0, 5)) {
    seeded.push({
      id: `act-init-${r.id}`,
      timestampIso: r.generatedAtIso,
      actor: '5-in-1 AI Growth Council',
      actionType: 'daily-audit',
      summary: `Completed full site audit (${r.quantitative.scores.overall}/100 overall · ${r.quantitative.scores.googleSeo} SEO · ${r.quantitative.scores.aiLlmRank} AI Rank)`,
      details: r.headline,
    });
  }
  if (store.liveCompetitorScan) {
    seeded.push({
      id: `act-init-${store.liveCompetitorScan.id}`,
      timestampIso: store.liveCompetitorScan.scannedAtIso,
      actor: 'Live Competitor Tracker',
      actionType: 'competitor-scan',
      summary: `Scanned ${store.liveCompetitorScan.agenciesReachable}/${store.liveCompetitorScan.agenciesScanned} UK WordPress agencies & extracted keyword gaps`,
      details: store.liveCompetitorScan.keywordGapMatrix
        .slice(0, 5)
        .map((g) => `${g.keyword} (+${g.gap})`)
        .join(', '),
    });
  }
  if (store.ukLocalResearch) {
    seeded.push({
      id: `act-init-${store.ukLocalResearch.id}`,
      timestampIso: store.ukLocalResearch.generatedAtIso,
      actor: 'UK & Surrey Local Intent Researcher',
      actionType: 'uk-research',
      summary: `Analysed ${store.ukLocalResearch.regionFocus} demand (${store.ukLocalResearch.ukLocalReadinessScore}/100 UK local readiness)`,
      details: store.ukLocalResearch.seasonalContextLabel,
    });
  }
  for (const a of store.askHistory.slice(0, 3)) {
    seeded.push({
      id: `act-init-${a.id}`,
      timestampIso: a.createdAtIso,
      actor: 'AI Advisor Council',
      actionType: 'ask-advisor',
      summary: `Answered strategy query: "${a.question.slice(0, 90)}"`,
    });
  }
  return seeded
    .sort((a, b) => b.timestampIso.localeCompare(a.timestampIso))
    .slice(0, MAX_ACTIVITY_LOG);
}

function appendActivity(
  store: PersistedAdvisorStore,
  entry: Omit<AdvisorActivityLogEntry, 'id' | 'timestampIso'>
): void {
  const item: AdvisorActivityLogEntry = {
    id: `act-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`,
    timestampIso: new Date().toISOString(),
    actor: entry.actor,
    status: entry.status || 'info',
    actionType: entry.actionType,
    summary: entry.summary,
    ...(entry.details ? { details: entry.details } : {}),
    ...(entry.errorMessage ? { errorMessage: entry.errorMessage } : {}),
    ...(typeof entry.retryCount === 'number' ? { retryCount: entry.retryCount } : {}),
    ...(entry.relatedProposalId ? { relatedProposalId: entry.relatedProposalId } : {}),
  };
  store.activityLog = [item, ...store.activityLog].slice(0, MAX_ACTIVITY_LOG);
}

function readAdvisorStore(): PersistedAdvisorStore {
  if (cachedStore) return cachedStore;
  try {
    if (!fs.existsSync(ADVISOR_STORE_FILE)) {
      cachedStore = emptyStore();
      return cachedStore;
    }
    const raw = JSON.parse(
      fs.readFileSync(ADVISOR_STORE_FILE, 'utf-8')
    ) as Partial<PersistedAdvisorStore>;
    const automationConfig = sanitizeAutomationConfig(
      DEFAULT_AUTOMATION_CONFIG,
      raw.automationConfig && typeof raw.automationConfig === 'object'
        ? (raw.automationConfig as unknown as Record<string, unknown>)
        : {}
    );
    const liveCompetitorScan = raw.liveCompetitorScan ?? null;
    const competitorScanHistory = Array.isArray(raw.competitorScanHistory)
      ? raw.competitorScanHistory.slice(0, MAX_COMPETITOR_HISTORY)
      : liveCompetitorScan
        ? [liveCompetitorScan]
        : [];
    const ukLocalResearch = raw.ukLocalResearch ?? null;
    const ukResearchHistory = Array.isArray(raw.ukResearchHistory)
      ? raw.ukResearchHistory.slice(0, MAX_UK_RESEARCH_HISTORY)
      : ukLocalResearch
        ? [ukLocalResearch]
        : [];
    const builtInSlugs = new Set(getBuiltInBlogSlugs(ROOT_DIR));
    const proposals = normalizeAndAnnotateProposals(
      Array.isArray(raw.proposals)
        ? raw.proposals.slice(0, MAX_STORED_PROPOSALS)
        : [],
      builtInSlugs
    );
    const hydrated: PersistedAdvisorStore = {
      competitorWatchlist:
        Array.isArray(raw.competitorWatchlist) && raw.competitorWatchlist.length > 0
          ? raw.competitorWatchlist.slice(0, MAX_WATCHLIST_COMPETITORS)
          : defaultWatchlist(),
      dailyAutoEnabled:
        typeof raw.dailyAutoEnabled === 'boolean'
          ? raw.dailyAutoEnabled
          : automationConfig.dailyAuditEnabled,
      reports: Array.isArray(raw.reports) ? raw.reports.slice(0, MAX_STORED_REPORTS) : [],
      askHistory: Array.isArray(raw.askHistory)
        ? raw.askHistory.slice(0, MAX_ASK_HISTORY)
        : [],
      liveCompetitorScan,
      competitorScanHistory,
      ukLocalResearch,
      ukResearchHistory,
      proposals,
      executionHistory: Array.isArray(raw.executionHistory)
        ? raw.executionHistory.slice(0, MAX_EXECUTION_HISTORY)
        : [],
      activityLog: Array.isArray(raw.activityLog)
        ? raw.activityLog.slice(0, MAX_ACTIVITY_LOG)
        : [],
      automationConfig,
      automationJobs: hydrateAutomationJobs(raw.automationJobs, automationConfig),
      contentBriefs: Array.isArray(raw.contentBriefs)
        ? raw.contentBriefs.slice(0, MAX_CONTENT_BRIEFS)
        : [],
      contentGapHistory: Array.isArray(raw.contentGapHistory)
        ? raw.contentGapHistory.slice(0, MAX_CONTENT_GAP_HISTORY)
        : [],
      lastStrategyRefreshIso:
        typeof raw.lastStrategyRefreshIso === 'string'
          ? raw.lastStrategyRefreshIso
          : null,
    };
    if (hydrated.activityLog.length === 0) {
      hydrated.activityLog = hydrateActivityFromStore(hydrated);
    }
    cachedStore = hydrated;
    return cachedStore;
  } catch {
    cachedStore = emptyStore();
    return cachedStore;
  }
}

function writeAdvisorStore(next: PersistedAdvisorStore): void {
  cachedStore = next;
  try {
    fs.mkdirSync(CACHE_DIR, { recursive: true, mode: 0o700 });
    const tmpFile = `${ADVISOR_STORE_FILE}.${crypto.randomBytes(5).toString('hex')}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(next, null, 2), {
      mode: 0o600,
    });
    fs.renameSync(tmpFile, ADVISOR_STORE_FILE);
  } catch {
    // Non-fatal on ephemeral containers
  }
}

function getUkDateAndTime(): { ukDateKey: string; ukTimestampLabel: string } {
  const now = new Date();
  const ukDateKey = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/London',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
  const ukTimestampLabel = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/London',
    dateStyle: 'full',
    timeStyle: 'short',
  }).format(now);
  return { ukDateKey, ukTimestampLabel };
}

function createAdvisorAiClient(): GoogleGenAI {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY is not configured. Add it in Settings > Secrets to enable Gemini live research and AI Advisor synthesis.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function assertPublicHostname(hostname: string): Promise<void> {
  if (net.isIP(hostname) !== 0) {
    throw new Error('IP literal URLs cannot be inspected.');
  }
  const records = await dns.promises.lookup(hostname, { all: true, verbatim: true });
  if (!records.length) {
    throw new Error(`Could not resolve public DNS for ${hostname}.`);
  }
  for (const record of records) {
    if (isPrivateOrReservedIp(record.address)) {
      throw new Error(`Target host ${hostname} resolved to a restricted network range.`);
    }
  }
}

interface CompetitorFetchResult {
  url: string;
  statusCode: number;
  html: string;
  error?: string;
}

async function fetchSafePublicCompetitorHtml(rawUrl: string): Promise<CompetitorFetchResult> {
  let currentUrl: URL;
  try {
    currentUrl = validateAndNormalizeAuditUrl(rawUrl);
  } catch (err) {
    return {
      url: rawUrl,
      statusCode: 0,
      html: '',
      error: err instanceof Error ? err.message : 'Invalid competitor URL',
    };
  }

  for (let hop = 0; hop <= 3; hop += 1) {
    try {
      await assertPublicHostname(currentUrl.hostname);
    } catch (err) {
      return {
        url: currentUrl.toString(),
        statusCode: 0,
        html: '',
        error: err instanceof Error ? err.message : 'DNS validation blocked request',
      };
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7500);
    try {
      const res = await fetch(currentUrl.toString(), {
        method: 'GET',
        redirect: 'manual',
        signal: controller.signal,
        headers: {
          'User-Agent':
            'WPCarePoint-SEO-Advisor/1.0 (+https://wpcarepoint.co.uk/)',
          Accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'en-GB,en;q=0.9',
        },
      });
      clearTimeout(timer);

      if (res.status >= 300 && res.status < 400) {
        const loc = res.headers.get('location');
        if (!loc) {
          return {
            url: currentUrl.toString(),
            statusCode: res.status,
            html: '',
            error: `HTTP ${res.status} redirect without Location header`,
          };
        }
        currentUrl = validateAndNormalizeAuditUrl(
          new URL(loc, currentUrl).toString()
        );
        continue;
      }

      if (!res.ok) {
        return {
          url: currentUrl.toString(),
          statusCode: res.status,
          html: '',
          error: `Competitor site returned HTTP ${res.status}`,
        };
      }

      const contentType = (res.headers.get('content-type') || '').toLowerCase();
      if (!contentType.includes('text/html') && !contentType.includes('xhtml')) {
        return {
          url: currentUrl.toString(),
          statusCode: res.status,
          html: '',
          error: `Expected HTML response, received ${contentType || 'unknown'}`,
        };
      }

      const text = (await res.text()).slice(0, 1_200_000);
      return {
        url: currentUrl.toString(),
        statusCode: res.status,
        html: text,
      };
    } catch (err) {
      clearTimeout(timer);
      return {
        url: currentUrl.toString(),
        statusCode: 0,
        html: '',
        error:
          err instanceof Error && err.name === 'AbortError'
            ? 'Competitor request timed out'
            : err instanceof Error
              ? err.message
              : 'Network fetch failed',
      };
    }
  }

  return {
    url: rawUrl,
    statusCode: 0,
    html: '',
    error: 'Too many redirects',
  };
}

interface SitePageInput {
  routePath: string;
  title: string;
  description: string;
  html: string;
  fallbackText: string;
  h1: string;
  h2s: string[];
  schemaType: string;
  internalLinks: number;
  publishedDate?: string;
  modifiedDate?: string;
}

function collectOwnSitePages(): {
  pages: SitePageInput[];
  aiInfra: {
    hasRobotsAiBots: boolean;
    hasLlmsTxt: boolean;
    hasRssXml: boolean;
    hasSitemapXml: boolean;
  };
} {
  const distDir = path.join(ROOT_DIR, 'dist');
  const publicDir = path.join(ROOT_DIR, 'public');
  const contentBlogDir = path.join(ROOT_DIR, 'content', 'blog');
  const workspace = getAdminWorkspaceSnapshot();

  // Gather blog slugs from markdown directory cleanly without Vite glob
  const blogSlugs: string[] = [];
  const blogFallbackByRoute = new Map<
    string,
    { title: string; description: string; h2s: string[]; text: string }
  >();
  if (fs.existsSync(contentBlogDir)) {
    for (const file of fs.readdirSync(contentBlogDir)) {
      if (!file.endsWith('.md')) continue;
      const slug = file.slice(0, -3);
      const routePath = `/blog/${slug}/`;
      blogSlugs.push(routePath);
      try {
        const md = fs.readFileSync(path.join(contentBlogDir, file), 'utf-8');
        const titleMatch = md.match(/^title:\s*(.+)$/m);
        const descMatch = md.match(/^description:\s*(.+)$/m);
        const h2Matches = [...md.matchAll(/^##\s+(.+)$/gm)].map((m) =>
          m[1].trim()
        );
        const dateMatch = md.match(/^(?:date|publishedDate):\s*(.+)$/m);
        const modMatch = md.match(/^(?:updated|modifiedDate|lastModified):\s*(.+)$/m);
        blogFallbackByRoute.set(routePath, {
          title: (titleMatch?.[1] || slug).replace(/^["']|["']$/g, '').trim(),
          description: (descMatch?.[1] || '').replace(/^["']|["']$/g, '').trim(),
          h2s: h2Matches,
          text: md.slice(0, 12000),
          ...(dateMatch?.[1] ? { publishedDate: dateMatch[1].replace(/^["']|["']$/g, '').trim().slice(0, 10) } : {}),
          ...(modMatch?.[1] ? { modifiedDate: modMatch[1].replace(/^["']|["']$/g, '').trim().slice(0, 10) } : {}),
        } as { title: string; description: string; h2s: string[]; text: string; publishedDate?: string; modifiedDate?: string });
      } catch {
        // Ignore unreadable markdown file
      }
    }
  }

  const allRoutes = Array.from(new Set([...CORE_PROTECTED_ROUTES, ...blogSlugs]));
  const llmsFullPath = path.join(publicDir, 'llms-full.txt');
  const llmsFullText = fs.existsSync(llmsFullPath)
    ? fs.readFileSync(llmsFullPath, 'utf-8').slice(0, 15000)
    : '';

  const seoOverrideMap = new Map(
    workspace.seoPages.map((p) => [p.routePath, p])
  );

  const pages: SitePageInput[] = allRoutes.map((routePath) => {
    const relHtml =
      routePath === '/'
        ? 'index.html'
        : path.join(routePath.replace(/^\/|\/+$/g, ''), 'index.html');
    const distFile = path.join(distDir, relHtml);
    const html = fs.existsSync(distFile)
      ? fs.readFileSync(distFile, 'utf-8').slice(0, 350_000)
      : '';

    const blogMeta = blogFallbackByRoute.get(routePath) as
      | { title: string; description: string; h2s: string[]; text: string; publishedDate?: string; modifiedDate?: string }
      | undefined;
    const seoOv = seoOverrideMap.get(routePath);

    return {
      routePath,
      title:
        seoOv?.metaTitle ||
        blogMeta?.title ||
        `WPCarePoint ${routePath === '/' ? 'UK WordPress Agency' : routePath}`,
      description: seoOv?.metaDescription || blogMeta?.description || '',
      html,
      fallbackText:
        blogMeta?.text ||
        `WPCarePoint UK WordPress, WooCommerce, Core Web Vitals, Care Plans, AI Search & White-Label services (${routePath}). ${llmsFullText.slice(0, 1800)}`,
      ...(blogMeta?.publishedDate ? { publishedDate: blogMeta.publishedDate } : {}),
      ...(blogMeta?.modifiedDate ? { modifiedDate: blogMeta.modifiedDate } : {}),
      h1: blogMeta?.title || routePath,
      h2s: blogMeta?.h2s || ['Core Deliverables', 'Technical Standards', 'FAQs'],
      schemaType: blogMeta
        ? 'Article+BreadcrumbList'
        : routePath === '/'
          ? 'WebSite+ProfessionalService+ImageObject'
          : 'WebPage+Service+BreadcrumbList+ImageObject',
      internalLinks: 6,
    };
  });

  const robotsTxt = fs.existsSync(path.join(publicDir, 'robots.txt'))
    ? fs.readFileSync(path.join(publicDir, 'robots.txt'), 'utf-8')
    : '';

  return {
    pages,
    aiInfra: {
      hasRobotsAiBots:
        /OAI-SearchBot/i.test(robotsTxt) &&
        /PerplexityBot/i.test(robotsTxt) &&
        /ClaudeBot/i.test(robotsTxt),
      hasLlmsTxt:
        fs.existsSync(path.join(publicDir, 'llms.txt')) &&
        fs.existsSync(path.join(publicDir, 'llms-full.txt')),
      hasRssXml: fs.existsSync(path.join(publicDir, 'rss.xml')),
      hasSitemapXml: fs.existsSync(path.join(publicDir, 'sitemap.xml')),
    },
  };
}

async function runPythonQuantitativeAnalyzer(input: {
  ukDate: string;
  pages: SitePageInput[];
  competitors: CompetitorFetchResult[];
  telemetrySummary: ReturnType<typeof getTelemetrySnapshot>;
  aiInfra: {
    hasRobotsAiBots: boolean;
    hasLlmsTxt: boolean;
    hasRssXml: boolean;
    hasSitemapXml: boolean;
  };
  mode?: 'audit' | 'deep_operations';
}): Promise<QuantitativeEngineAudit & { deepOperations?: Record<string, unknown> }> {
  const payload = {
    rootDir: ROOT_DIR,
    ukDate: input.ukDate,
    sitePages: input.pages,
    competitors: input.competitors,
    telemetry: input.telemetrySummary,
    aiInfra: input.aiInfra,
    mode: input.mode || 'audit',
  };

  const child = await new Promise<string>((resolve, reject) => {
    const proc = execFile(
      'python3',
      [PYTHON_AGENT_PATH],
      { maxBuffer: 8 * 1024 * 1024, timeout: 30_000 },
      (err, stdout, stderr) => {
        if (err) {
          reject(new Error(stderr || err.message));
          return;
        }
        resolve(stdout);
      }
    );
    proc.stdin?.write(JSON.stringify(payload));
    proc.stdin?.end();
  });

  return JSON.parse(child) as QuantitativeEngineAudit & { deepOperations?: Record<string, unknown> };
}

function extractCitationsFromInteraction(interaction: {
  steps?: Array<{
    type?: string;
    content?: Array<{
      type?: string;
      text?: string;
      annotations?: Array<{ type?: string; url?: string; title?: string }>;
    }>;
  }>;
}): GroundedSourceLink[] {
  const seen = new Set<string>();
  const links: GroundedSourceLink[] = [];
  for (const step of interaction.steps ?? []) {
    if (step.type !== 'model_output') continue;
    for (const block of step.content ?? []) {
      if (block.type !== 'text') continue;
      for (const ann of block.annotations ?? []) {
        if (
          ann.type === 'url_citation' &&
          typeof ann.url === 'string' &&
          ann.url.startsWith('http') &&
          !seen.has(ann.url)
        ) {
          seen.add(ann.url);
          links.push({ url: ann.url, title: ann.title });
        }
      }
    }
  }
  return links.slice(0, 12);
}

function isQuotaOrRateError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return /429|RESOURCE_EXHAUSTED|quota|rate limit/i.test(msg);
}

function isTimeoutError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return /timed out|timeout|DEADLINE_EXCEEDED|AbortError/i.test(msg);
}

function isKeyConfigError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return /API_KEY_INVALID|PERMISSION_DENIED|GEMINI_API_KEY/i.test(msg);
}

async function withTimeout<T>(
  promise: Promise<T>,
  ms: number,
  label: string
): Promise<T> {
  // Prevent unhandled rejection crashes if the SDK rejects after timeout fires.
  promise.catch(() => {});
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`${label} timed out after ${ms}ms`));
    }, ms);
    timer.unref?.();
    promise.then(
      (val) => {
        clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

function extractInteractionText(interaction: {
  output_text?: string;
  steps?: Array<{
    type?: string;
    content?: Array<{ type?: string; text?: string }>;
  }>;
}): string {
  if (typeof interaction.output_text === 'string' && interaction.output_text.trim()) {
    return interaction.output_text;
  }
  return (interaction.steps ?? [])
    .filter((s) => s.type === 'model_output')
    .flatMap((s) => s.content ?? [])
    .filter((b): b is { type: 'text'; text: string } => b.type === 'text' && typeof b.text === 'string')
    .map((b) => b.text)
    .join('\n');
}

function extractJsonPayload(rawText: string): string {
  const trimmed = rawText.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (fenced && fenced[1]) {
    return fenced[1].trim();
  }
  return trimmed;
}

const SEARCH_GROUNDING_PAUSED_NOTICE =
  'Live Google Search web grounding is currently paused by API Search quota limits; analysis uses live scraped competitor HTML, local UK readiness metrics, site telemetry, and Gemini AI synthesis.';

async function tryOptionalGoogleSearchGrounding(
  ai: GoogleGenAI,
  searchPrompt: string,
  signal?: AbortSignal
): Promise<{
  groundedText: string;
  citations: GroundedSourceLink[];
  searchNotice?: string;
}> {
  if (Date.now() < searchGroundingCooldownUntil) {
    return {
      groundedText: '',
      citations: [],
      searchNotice: SEARCH_GROUNDING_PAUSED_NOTICE,
    };
  }

  try {
    const res = await executeWithProviderResilience({
      provider: 'gemini',
      model: FAST_ADVISOR_MODEL,
      operation: 'google_search_grounding',
      maxRetries: 0,
      timeoutMs: SEARCH_GROUNDING_TIMEOUT_MS,
      signal,
      fn: ({ signal: callSignal }) =>
        ai.interactions.create(
          {
            model: FAST_ADVISOR_MODEL,
            input: searchPrompt,
            tools: [{ type: 'google_search' }],
            store: false,
          },
          { timeout: SEARCH_GROUNDING_TIMEOUT_MS, maxRetries: 0, signal: callSignal } as never
        ),
    });
    const groundedText = extractInteractionText(res.value as never);
    const citations = extractCitationsFromInteraction(res.value as never);
    searchGroundingCooldownUntil = 0;
    return {
      groundedText,
      citations,
    };
  } catch (err) {
    const classified =
      err instanceof ResilientProviderError ? err.classified : classifyProviderError(err);
    if (
      classified.category === 'config_missing' ||
      classified.category === 'auth_error' ||
      classified.category === 'permission_denied' ||
      classified.category === 'cancelled'
    ) {
      throw err;
    }
    if (classified.category === 'rate_limited' || classified.category === 'timeout') {
      searchGroundingCooldownUntil = Date.now() + SEARCH_COOLDOWN_MS;
    }
    return {
      groundedText: '',
      citations: [],
      searchNotice: SEARCH_GROUNDING_PAUSED_NOTICE,
    };
  }
}

async function runResilientAdvisorInteraction(
  ai: GoogleGenAI,
  params: {
    systemInstruction: string;
    input: string;
    responseSchema?: Record<string, unknown>;
    tools?: Array<{ type: 'google_search' }>;
    signal?: AbortSignal;
    operation?: string;
  }
): Promise<{
  text: string;
  modelUsed: string;
  citations: GroundedSourceLink[];
}> {
  const opName = params.operation || 'advisor_synthesis';
  const buildRequest = (model: string, thinking: 'minimal' | 'low') => ({
    model,
    system_instruction: params.systemInstruction,
    input: params.input,
    generation_config: { thinking_level: thinking },
    ...(params.responseSchema
      ? {
          response_format: {
            type: 'text' as const,
            mime_type: 'application/json',
            schema: params.responseSchema,
          },
        }
      : {}),
    ...(params.tools && params.tools.length > 0 ? { tools: params.tools } : {}),
    store: false,
  });

  // 1. Primary approved model with bounded exponential backoff, jitter, Retry-After, and timeout
  let primaryErr: ResilientProviderError | null = null;
  try {
    const res = await executeWithProviderResilience({
      provider: 'gemini',
      model: FAST_ADVISOR_MODEL,
      operation: opName,
      maxRetries: 2,
      timeoutMs: FAST_MODEL_TIMEOUT_MS,
      baseBackoffMs: 650,
      signal: params.signal,
      fn: async ({ signal: callSignal }) => {
        const interaction = await ai.interactions.create(
          buildRequest(FAST_ADVISOR_MODEL, 'minimal'),
          {
            timeout: FAST_MODEL_TIMEOUT_MS,
            maxRetries: 0,
            signal: callSignal,
          } as never
        );
        const text = extractInteractionText(interaction as never).trim();
        if (!text) {
          throw new Error(`${FAST_ADVISOR_MODEL} returned empty output.`);
        }
        if (params.responseSchema) {
          JSON.parse(extractJsonPayload(text));
        }
        return {
          text,
          citations: extractCitationsFromInteraction(interaction as never),
        };
      },
    });
    return {
      text: res.value.text,
      modelUsed: FAST_ADVISOR_MODEL,
      citations: res.value.citations,
    };
  } catch (err) {
    primaryErr =
      err instanceof ResilientProviderError
        ? err
        : new ResilientProviderError(classifyProviderError(err), {
            retryCount: 0,
            provider: 'gemini',
            model: FAST_ADVISOR_MODEL,
          });
  }

  // Never retry or fall back on permanent configuration, auth, permission, validation, or cancellation errors
  const cat = primaryErr.classified.category;
  const allowFallback =
    cat === 'temporarily_unavailable' || cat === 'timeout' || cat === 'upstream_error';

  if (allowFallback && Date.now() >= hydrogenCooldownUntil && !params.signal?.aborted) {
    try {
      const res = await executeWithProviderResilience({
        provider: 'gemini',
        model: ADVISOR_MODEL,
        operation: `${opName}_fallback`,
        maxRetries: 1,
        timeoutMs: HYDROGEN_TIMEOUT_MS,
        baseBackoffMs: 800,
        signal: params.signal,
        fn: async ({ signal: callSignal }) => {
          const interaction = await ai.interactions.create(
            buildRequest(ADVISOR_MODEL, 'low'),
            {
              timeout: HYDROGEN_TIMEOUT_MS,
              maxRetries: 0,
              signal: callSignal,
            } as never
          );
          const text = extractInteractionText(interaction as never).trim();
          if (!text) {
            throw new Error(`${ADVISOR_MODEL} returned empty output.`);
          }
          if (params.responseSchema) {
            JSON.parse(extractJsonPayload(text));
          }
          return {
            text,
            citations: extractCitationsFromInteraction(interaction as never),
          };
        },
      });
      return {
        text: res.value.text,
        modelUsed: ADVISOR_MODEL,
        citations: res.value.citations,
      };
    } catch (err) {
      const fbClassified =
        err instanceof ResilientProviderError ? err.classified : classifyProviderError(err);
      if (
        fbClassified.category === 'config_missing' ||
        fbClassified.category === 'auth_error' ||
        fbClassified.category === 'permission_denied' ||
        fbClassified.category === 'cancelled'
      ) {
        throw err;
      }
      if (fbClassified.category === 'timeout' || fbClassified.category === 'rate_limited') {
        hydrogenCooldownUntil = Date.now() + HYDROGEN_COOLDOWN_MS;
      }
    }
  }

  throw primaryErr;
}

function buildCanonicalRouteLookup(pages: SitePageInput[]): {
  allowedRoutes: string[];
  allowedSet: Set<string>;
} {
  const allowedRoutes = Array.from(
    new Set([...CORE_PROTECTED_ROUTES, ...pages.map((p) => p.routePath)])
  );
  return {
    allowedRoutes,
    allowedSet: new Set(allowedRoutes),
  };
}

function normalizeAdvisorRoute(
  rawRoute: string,
  allowedSet: Set<string>,
  fallback = '/services/website-care-support/'
): string {
  const trimmed = (rawRoute || '').trim();
  if (trimmed === '/') return '/';
  const clean = trimmed
    ? `/${trimmed.replace(/^\/+|\/+$/g, '')}/`
    : fallback;
  if (allowedSet.has(clean)) return clean;

  const lower = clean.toLowerCase();
  if (/speed|vital|perf|cache|lcp|inp/.test(lower)) {
    return '/wordpress-speed-optimisation/';
  }
  if (/woo|ecom|shop|checkout|stripe/.test(lower)) {
    return '/services/ecommerce-development/';
  }
  if (/white-label|whitelabel|partner|agency/.test(lower)) {
    return '/white-label-wordpress-support-uk/';
  }
  if (/ai|llm|geo|aeo|chatgpt|perplexity|search/.test(lower)) {
    return '/services/ai-search-optimisation/';
  }
  if (/auto|workflow|bot|crm/.test(lower)) {
    return '/services/ai-business-automation/';
  }
  if (/dev|build|redesign|custom/.test(lower)) {
    return '/services/website-development/';
  }
  if (/book|call|consult/.test(lower)) {
    return '/book-appointment/';
  }
  if (/contact|quote/.test(lower)) {
    return '/contact/';
  }
  if (/blog|guide|article/.test(lower)) {
    return '/blog/';
  }
  if (/care|maint|support|secur|hack|malware|fix/.test(lower)) {
    return '/services/website-care-support/';
  }
  return allowedSet.has(fallback) ? fallback : '/';
}

const DAILY_SYNTHESIS_SCHEMA = {
  type: 'object',
  properties: {
    headline: { type: 'string' },
    executiveSummary: { type: 'string' },
    ukDemandNow: {
      type: 'object',
      properties: {
        currentUkProblems: { type: 'array', items: { type: 'string' } },
        ukBuyerNeedsToday: { type: 'array', items: { type: 'string' } },
        seasonalTimingAngle: { type: 'string' },
      },
      required: ['currentUkProblems', 'ukBuyerNeedsToday', 'seasonalTimingAngle'],
    },
    personas: {
      type: 'object',
      properties: {
        experienceMarketer: {
          type: 'object',
          properties: {
            title: { type: 'string' },
            diagnosis: { type: 'string' },
            topActions: { type: 'array', items: { type: 'string' } },
            expectedImpact: { type: 'string' },
          },
          required: ['title', 'diagnosis', 'topActions', 'expectedImpact'],
        },
        ukMarketResearcher: {
          type: 'object',
          properties: {
            title: { type: 'string' },
            diagnosis: { type: 'string' },
            topActions: { type: 'array', items: { type: 'string' } },
            expectedImpact: { type: 'string' },
          },
          required: ['title', 'diagnosis', 'topActions', 'expectedImpact'],
        },
        seoAiSearchExpert: {
          type: 'object',
          properties: {
            title: { type: 'string' },
            diagnosis: { type: 'string' },
            topActions: { type: 'array', items: { type: 'string' } },
            expectedImpact: { type: 'string' },
          },
          required: ['title', 'diagnosis', 'topActions', 'expectedImpact'],
        },
        seniorDeveloper: {
          type: 'object',
          properties: {
            title: { type: 'string' },
            diagnosis: { type: 'string' },
            topActions: { type: 'array', items: { type: 'string' } },
            expectedImpact: { type: 'string' },
          },
          required: ['title', 'diagnosis', 'topActions', 'expectedImpact'],
        },
        seniorBusinessMentor: {
          type: 'object',
          properties: {
            title: { type: 'string' },
            diagnosis: { type: 'string' },
            topActions: { type: 'array', items: { type: 'string' } },
            expectedImpact: { type: 'string' },
          },
          required: ['title', 'diagnosis', 'topActions', 'expectedImpact'],
        },
      },
      required: [
        'experienceMarketer',
        'ukMarketResearcher',
        'seoAiSearchExpert',
        'seniorDeveloper',
        'seniorBusinessMentor',
      ],
    },
    multiKeywordPlaybook: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          keywordCluster: { type: 'string' },
          searchIntent: {
            type: 'string',
            enum: ['Commercial', 'Transactional', 'Informational', 'AI-Prompt'],
          },
          targetRoute: { type: 'string' },
          googleStrategy: { type: 'string' },
          aiLlmStrategy: { type: 'string' },
        },
        required: [
          'keywordCluster',
          'searchIntent',
          'targetRoute',
          'googleStrategy',
          'aiLlmStrategy',
        ],
      },
    },
    competitorBreakdown: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          competitorUrl: { type: 'string' },
          whatTheyDoWell: { type: 'string' },
          structuralWeakness: { type: 'string' },
          howWpcBeatsThem: { type: 'string' },
          schemaRecommendation: { type: 'string' },
          contentStrategySummary: { type: 'string' },
        },
        required: [
          'competitorUrl',
          'whatTheyDoWell',
          'structuralWeakness',
          'howWpcBeatsThem',
        ],
      },
    },
    blogContentPlan: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          slugSuggestion: { type: 'string' },
          targetKeywords: { type: 'array', items: { type: 'string' } },
          whyDemandNow: { type: 'string' },
          recommendedH2s: { type: 'array', items: { type: 'string' } },
          faqQuestions: { type: 'array', items: { type: 'string' } },
          internalLinkTarget: { type: 'string' },
        },
        required: [
          'title',
          'slugSuggestion',
          'targetKeywords',
          'whyDemandNow',
          'recommendedH2s',
          'faqQuestions',
          'internalLinkTarget',
        ],
      },
    },
    uxAndConversionActions: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          priority: { type: 'string', enum: ['critical', 'high', 'medium'] },
          area: {
            type: 'string',
            enum: [
              'UX & Conversion',
              'Google SEO',
              'AI / LLM Rank',
              'Speed & Code',
              'Blog & Content',
            ],
          },
          action: { type: 'string' },
          targetPath: { type: 'string' },
          adminToolHint: {
            type: 'string',
            enum: ['overview', 'seo', 'seo-cwv-audit', 'guides', 'services', 'brand'],
          },
        },
        required: ['priority', 'area', 'action', 'targetPath', 'adminToolHint'],
      },
    },
  },
  required: [
    'headline',
    'executiveSummary',
    'ukDemandNow',
    'personas',
    'multiKeywordPlaybook',
    'competitorBreakdown',
    'blogContentPlan',
    'uxAndConversionActions',
  ],
};

function buildQuantitativeFallbackSynthesis(
  quant: QuantitativeEngineAudit,
  geminiStatus: DailyAiAdvisorReport['geminiStatus'],
  geminiError?: string
): Omit<
  DailyAiAdvisorReport,
  | 'id'
  | 'ukDateKey'
  | 'generatedAtIso'
  | 'ukTimestampLabel'
  | 'triggerType'
  | 'geminiStatus'
  | 'geminiError'
  | 'modelUsed'
  | 'quantitative'
  | 'citations'
> {
  const weakest = quant.weakestPages.slice(0, 3);
  const compGapTerms = quant.competitorTermGaps
    .slice(0, 6)
    .map((g) => g.term)
    .join(', ');

  return {
    headline:
      geminiStatus === 'key-missing'
        ? `Quantitative Python + C++ Site & Competitor Audit (${quant.scores.overall}/100) — Configure GEMINI_API_KEY for live Google Search & AI synthesis`
        : `Quantitative Site & Competitor Audit (${quant.scores.overall}/100) — Gemini live step encountered an upstream error`,
    executiveSummary:
      geminiError ||
      `Python 3.11 + C++17 audited ${quant.scores.pagesAudited} canonical pages (Google SEO ${quant.scores.googleSeo}/100, AI/LLM Readiness ${quant.scores.aiLlmRank}/100, UX & Web Vitals ${quant.scores.uxAndWebVitals}/100). Add GEMINI_API_KEY in Settings > Secrets to unlock daily Google Search grounded UK demand & competitor synthesis.`,
    ukDemandNow: {
      currentUkProblems: [
        'Slow WooCommerce HPOS/checkout performance and bloated WordPress page builders hurting UK conversion rates.',
        'Outdated Core Web Vitals (INP/LCP) and missing Answer-First / Schema markup reducing Google AI Overview and LLM citations.',
      ],
      ukBuyerNeedsToday: [
        `Active seasonal context: ${quant.temporalContext.seasonalWindow}`,
        'Transparent staging-first UK WordPress retainers and reliable emergency malware/recovery engineering.',
      ],
      seasonalTimingAngle: quant.temporalContext.seasonalWindow,
    },
    personas: {
      experienceMarketer: {
        title: 'Experience Marketer',
        diagnosis: `Recorded ${quant.telemetrySummary.totalViews} first-party route views and ${quant.telemetrySummary.topCtas.length} tracked CTA labels.`,
        topActions: [
          'Reinforce above-the-fold proof on high-traffic service pages.',
          'Route engaged blog readers directly to /book-appointment/ and /services/website-care-support/.',
        ],
        expectedImpact: 'Improves lead pipeline conversion rate from organic UK visits.',
      },
      ukMarketResearcher: {
        title: 'UK Market & Behaviour Researcher',
        diagnosis: `Operating in UK window: ${quant.temporalContext.seasonalWindow}.`,
        topActions: [
          'Prioritise UK GDPR/PECR-safe automation and WooCommerce Royal Mail/Stripe SCA guides.',
          compGapTerms
            ? `Address competitor lexical gap terms: ${compGapTerms}.`
            : 'Keep watchlist competitors refreshed to monitor structural shifts.',
        ],
        expectedImpact: 'Aligns landing pages directly with active UK commercial queries.',
      },
      seoAiSearchExpert: {
        title: 'SEO & AI/LLM Search Expert',
        diagnosis: `AI/LLM readiness ${quant.scores.aiLlmRank}/100; cosine overlap with benchmarked competitors is ${quant.ownVsCompetitorCosine}.`,
        topActions: weakest.map(
          (p) =>
            `Tighten ${p.routePath} (${p.seoScore}/100 SEO, ${p.aiExtractabilityScore}/100 AI): ${p.issues[0] || 'boost internal links & FAQ schema'}.`
        ),
        expectedImpact: 'Lifts multi-keyword Google Search and ChatGPT/Perplexity/Gemini citation probability.',
      },
      seniorDeveloper: {
        title: 'Senior Full-Stack Developer',
        diagnosis: `UX & Web Vitals score ${quant.scores.uxAndWebVitals}/100 across ${quant.scores.pagesAudited} canonical routes.`,
        topActions: [
          'Verify LCP p75 stays under 1.8s on mobile across all commercial landing pages.',
          'Keep Schema.org SpeakableSpecification and JSON-LD synced across new blog guides.',
        ],
        expectedImpact: 'Maintains top Core Web Vitals thresholds and clean semantic parsing.',
      },
      seniorBusinessMentor: {
        title: 'Senior Business Mentor',
        diagnosis: 'Position WPCarePoint around high-margin recurring UK Care Plans and white-label retainers.',
        topActions: [
          'Convert one-off Quick Fix buyers into Essential/Advanced Care Plans.',
          'Package white-label speed & WooCommerce retainers for UK design studios.',
        ],
        expectedImpact: 'Compounds recurring revenue rather than one-off project dependency.',
      },
    },
    multiKeywordPlaybook: [
      {
        keywordCluster: 'WordPress Care Plans & Maintenance UK',
        searchIntent: 'Transactional',
        targetRoute: '/services/website-care-support/',
        googleStrategy: 'Strengthen staging QA checklists, UK response transparency, and FAQ schema.',
        aiLlmStrategy: 'Provide clear bulleted scope tiers inside Quick Answer summaries and /llms.txt.',
      },
      {
        keywordCluster: 'WooCommerce Speed Optimisation UK',
        searchIntent: 'Commercial',
        targetRoute: '/wordpress-speed-optimisation/',
        googleStrategy: 'Showcase TTFB, INP, and HPOS optimisation metrics without unverified score claims.',
        aiLlmStrategy: 'Pair engineering guide benchmarks with direct service entity links.',
      },
    ],
    competitorBreakdown: quant.competitors.map((c) => ({
      competitorUrl: c.url,
      whatTheyDoWell: c.reachable
        ? `Title "${c.title.slice(0, 60)}" with ${c.wordCount} words and ${c.h2.length} H2 sections.`
        : `Could not fetch public HTML (${c.error || 'blocked'}).`,
      structuralWeakness: c.reachable
        ? c.schemaTypes.length === 0
          ? 'Lacks rich JSON-LD structured data graph.'
          : `AI extractability measured at ${c.aiExtractabilityScore}/100.`
        : 'Inspection blocked or timed out.',
      howWpcBeatsThem:
        'Lead with Answer-First summary blocks, full UK entity Schema.org graphs, and native sub-second static speed.',
    })),
    blogContentPlan: [],
    uxAndConversionActions: weakest.map((p) => ({
      priority: 'high' as const,
      area: 'Google SEO' as const,
      action: `${p.routePath}: ${p.issues[0] || 'Expand H2 semantic depth and internal links'}`,
      targetPath: p.routePath,
      adminToolHint: 'seo' as const,
    })),
  };
}

export async function runDailyAiAdvisorAudit(
  triggerType: 'manual' | 'daily-auto' = 'manual'
): Promise<DailyAiAdvisorReport> {
  if (activeAuditPromise) {
    return activeAuditPromise;
  }

  activeAuditPromise = (async () => {
    const store = readAdvisorStore();
    const { ukDateKey, ukTimestampLabel } = getUkDateAndTime();
    const telemetrySummary = getTelemetrySnapshot();
    const { pages, aiInfra } = collectOwnSitePages();

    // 1. Fetch public HTML for competitor watchlist safely in parallel
    const competitorFetches = await Promise.all(
      store.competitorWatchlist
        .slice(0, MAX_WATCHLIST_COMPETITORS)
        .map((url) => fetchSafePublicCompetitorHtml(url))
    );

    // 2. Run Python 3.11 + C++17 quantitative site, telemetry & competitor structure analyzer
    const quantitative = await runPythonQuantitativeAnalyzer({
      ukDate: ukDateKey,
      pages,
      competitors: competitorFetches,
      telemetrySummary,
      aiInfra,
    });

    const reportId = `adv-${ukDateKey}-${crypto.randomUUID().slice(0, 8)}`;

    if (!hasGeminiApiKey()) {
      const fallback = buildQuantitativeFallbackSynthesis(
        quantitative,
        'key-missing',
        'GEMINI_API_KEY is not configured in Settings > Secrets yet. Quantitative Python 3.11 + C++17 site, telemetry, and competitor structure audits are complete; add your Gemini API key to unlock live Google Search UK demand & Gemini 4 multi-role synthesis.'
      );
      const report: DailyAiAdvisorReport = {
        id: reportId,
        ukDateKey,
        generatedAtIso: new Date().toISOString(),
        ukTimestampLabel,
        triggerType,
        geminiStatus: 'key-missing',
        geminiError:
          'Configure GEMINI_API_KEY in Settings > Secrets to enable live Google Search grounding and Gemini 4 AI Advisor reports.',
        modelUsed: `${ADVISOR_MODEL} + ${quantitative.enginesUsed.python} + ${quantitative.enginesUsed.cpp}`,
        quantitative,
        citations: [],
        ...fallback,
      };
      persistReport(store, report);
      return report;
    }

    try {
      const ai = createAdvisorAiClient();
      const { allowedRoutes, allowedSet } = buildCanonicalRouteLookup(pages);

      // Stage 1: Optional Google Search Grounding (isolated so Search quota never blocks Stage 2)
      const compactCompSummary = quantitative.competitors.map((c) => ({
        url: c.url,
        reachable: c.reachable,
        title: c.title,
        h1: c.h1,
        h2: c.h2.slice(0, 8),
        schemaTypes: c.schemaTypes,
        wordCount: c.wordCount,
        aiExtractabilityScore: c.aiExtractabilityScore,
      }));

      const searchPrompt = [
        `Today in the UK (Europe/London) is ${ukTimestampLabel} (${ukDateKey}).`,
        `Seasonal context: ${quantitative.temporalContext.seasonalWindow}.`,
        'Research CURRENT (as of today) UK business & agency pain points around WordPress websites, WooCommerce stores, UK GDPR/PECR, Core Web Vitals, WordPress security/hacks, and AI Search (ChatGPT Search, Perplexity, Google AI Overviews, Gemini, Claude).',
        'Also research top-ranking UK WordPress care / WooCommerce / speed optimisation competitors right now and the multi-keyword SEO + GEO/AEO structures that win top citations in UK search engines and LLMs today.',
        'Provide concise bulleted UK demand findings, trending blog topics for UK business owners right now, and competitor SEO patterns with citations.',
      ].join('\n');

      const searchRes = await tryOptionalGoogleSearchGrounding(ai, searchPrompt);

      // Stage 2: Structured 5-Persona Executive Synthesis
      const workspaceSnapshot = getAdminWorkspaceSnapshot();
      const synthInput = {
        ukTimestampLabel,
        ukDateKey,
        canonicalWpcRoutes: allowedRoutes,
        siteMetrics: {
          scores: quantitative.scores,
          ownVsCompetitorCosine: quantitative.ownVsCompetitorCosine,
          competitorTermGaps: quantitative.competitorTermGaps,
          weakestPages: quantitative.weakestPages.slice(0, 6),
          totalLeads: workspaceSnapshot.leads.length,
          totalAppointments: workspaceSnapshot.appointments.length,
          customBlogCount: workspaceSnapshot.blogPosts.length,
        },
        visitorBehaviourTelemetry: quantitative.telemetrySummary,
        competitorStructureMatrix: compactCompSummary,
        liveGoogleSearchFindings: searchRes.groundedText
          ? searchRes.groundedText.slice(0, 8000)
          : 'Not available (live Search grounding paused); rely on quantitative telemetry, UK seasonal date window, and inspected UK competitor structures.',
      };

      const synthRes = await runResilientAdvisorInteraction(ai, {
        systemInstruction:
          'You are an elite 5-in-1 advisory council for WPCarePoint UK (wpcarepoint.co.uk, based in Nutfield, Surrey RH1 4HW): (1) Experience Marketer, (2) UK Market & Behaviour Researcher, (3) SEO & AI/LLM Search Expert (Google, Bing, ChatGPT, Perplexity, Gemini, Claude), (4) Senior Full-Stack Developer, and (5) Senior Business Mentor. Use British English (en-GB). Keep every field concise (1-2 crisp sentences) and directly actionable. Provide 3-4 multiKeywordPlaybook clusters, 3 high-demand UK blogContentPlan briefs, and 4-5 prioritised uxAndConversionActions. Always pick targetRoute, internalLinkTarget, and targetPath strictly from canonicalWpcRoutes. Never invent fake client numbers or fake SLAs.',
        input: `Synthesise today's (${ukTimestampLabel}) full-site audit & growth briefing from this verified telemetry + UK context:\n${JSON.stringify(synthInput)}`,
        responseSchema: DAILY_SYNTHESIS_SCHEMA,
      });

      const parsed = JSON.parse(extractJsonPayload(synthRes.text)) as Omit<
        DailyAiAdvisorReport,
        | 'id'
        | 'ukDateKey'
        | 'generatedAtIso'
        | 'ukTimestampLabel'
        | 'triggerType'
        | 'geminiStatus'
        | 'geminiError'
        | 'searchGroundingNotice'
        | 'modelUsed'
        | 'quantitative'
        | 'citations'
      >;

      const sanitizedPlaybook = (parsed.multiKeywordPlaybook || []).map((entry) => ({
        ...entry,
        targetRoute: normalizeAdvisorRoute(entry.targetRoute, allowedSet),
      }));
      const sanitizedBlogPlan = (parsed.blogContentPlan || []).map((opp) => ({
        ...opp,
        internalLinkTarget: normalizeAdvisorRoute(opp.internalLinkTarget, allowedSet),
      }));
      const sanitizedActions = (parsed.uxAndConversionActions || []).map((act) => ({
        ...act,
        targetPath: normalizeAdvisorRoute(act.targetPath, allowedSet, '/'),
      }));

      const report: DailyAiAdvisorReport = {
        id: reportId,
        ukDateKey,
        generatedAtIso: new Date().toISOString(),
        ukTimestampLabel,
        triggerType,
        geminiStatus: 'connected',
        ...(searchRes.searchNotice ? { searchGroundingNotice: searchRes.searchNotice } : {}),
        modelUsed: `${synthRes.modelUsed} + ${quantitative.enginesUsed.python} + ${quantitative.enginesUsed.cpp}`,
        quantitative,
        citations: searchRes.citations,
        ...parsed,
        multiKeywordPlaybook: sanitizedPlaybook,
        blogContentPlan: sanitizedBlogPlan,
        uxAndConversionActions: sanitizedActions,
      };
      persistReport(store, report);
      await syncAutomatedWorkProposals(store, 'daily-audit').catch(() => {});
      return report;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gemini synthesis failed.';
      const fallback = buildQuantitativeFallbackSynthesis(
        quantitative,
        'quota-or-error',
        msg
      );
      const report: DailyAiAdvisorReport = {
        id: reportId,
        ukDateKey,
        generatedAtIso: new Date().toISOString(),
        ukTimestampLabel,
        triggerType,
        geminiStatus: 'quota-or-error',
        geminiError: msg,
        modelUsed: `${ADVISOR_MODEL} + ${quantitative.enginesUsed.python} + ${quantitative.enginesUsed.cpp}`,
        quantitative,
        citations: [],
        ...fallback,
      };
      persistReport(store, report);
      await syncAutomatedWorkProposals(store, 'daily-audit').catch(() => {});
      return report;
    }
  })();

  try {
    return await activeAuditPromise;
  } finally {
    activeAuditPromise = null;
  }
}

function persistReport(
  store: PersistedAdvisorStore,
  report: DailyAiAdvisorReport
): void {
  const filtered = store.reports.filter((r) => r.ukDateKey !== report.ukDateKey);
  store.reports = [report, ...filtered].slice(0, MAX_STORED_REPORTS);
  const nowIso = new Date().toISOString();
  const nextDue = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
  store.automationJobs = updateJobState(store.automationJobs, 'dailyReport', {
    status: 'succeeded',
    lastRunAtIso: nowIso,
    lastSuccessAtIso: nowIso,
    nextDueAtIso: nextDue,
    lastError: null,
    lastSummary: `Report ${report.ukDateKey} · Overall ${report.quantitative.scores.overall}/100`,
  });
  appendActivity(store, {
    actor:
      report.triggerType === 'daily-auto'
        ? 'Daily Scheduler · 5-in-1 Council'
        : '5-in-1 AI Growth Council',
    status: report.geminiStatus === 'connected' ? 'success' : 'warning',
    actionType: 'daily-audit',
    summary: `Full site audit scored ${report.quantitative.scores.overall}/100 (SEO ${report.quantitative.scores.googleSeo}, AI Rank ${report.quantitative.scores.aiLlmRank}, UX ${report.quantitative.scores.uxAndWebVitals})`,
    details: report.headline,
  });
  writeAdvisorStore(store);
}

export function getAiAdvisorStoreSnapshot(): AiAdvisorStoreSnapshot {
  const store = readAdvisorStore();
  const ws = getAdminWorkspaceSnapshot();
  const latestReport = store.reports[0] || null;
  const telemetry = getTelemetrySnapshot();
  const builtInSlugsArr = getBuiltInBlogSlugs(ROOT_DIR);
  const builtInSlugsSet = new Set(builtInSlugsArr);
  const normalizedBase = normalizeAndAnnotateProposals(
    store.proposals,
    builtInSlugsSet
  );
  const normalizedProposals = normalizedBase.map((p) =>
    enrichProposalQuality(p, normalizedBase, latestReport)
  );
  const latestScan = store.liveCompetitorScan ?? store.competitorScanHistory[0] ?? null;
  const prevScan =
    store.competitorScanHistory.find((s) => s.id !== latestScan?.id) || null;
  const competitorScanDiff = computeCompetitorScanDiff(latestScan, prevScan);
  const keywordIntelligence = buildKeywordIntelligenceSummary({
    ukResearch: store.ukLocalResearch,
    latestReport,
    proposals: normalizedProposals,
    telemetry,
  });
  const annotatedExecutions = annotateRollbackEligibility(
    store.executionHistory.slice(0, MAX_EXECUTION_HISTORY),
    ws.seoPages,
    ws.blogPosts
  );
  const performanceIntelligence = buildSeoPerformanceIntelligence({
    reports: store.reports,
    executions: annotatedExecutions,
    proposals: normalizedProposals,
    seoPages: ws.seoPages,
    keywordIntelligence,
    competitorScanDiff,
    liveCompetitorScan: latestScan,
  });
  const executionMonitoring = buildExecutionMonitoringMetrics({
    executions: annotatedExecutions,
    proposals: normalizedProposals,
    latestReport,
    liveCompetitorScan: latestScan,
    ukLocalResearch: store.ukLocalResearch ?? null,
  });
  const searchConsole = getSearchConsoleState();
  const contentStrategy = buildContentStrategySnapshot({
    rootDir: ROOT_DIR,
    seoPages: ws.seoPages,
    blogPosts: ws.blogPosts,
    faqs: ws.faqs,
    services: ws.services,
    latestReport,
    reportCount: store.reports.length,
    liveCompetitorScan: latestScan,
    competitorHistoryCount: store.competitorScanHistory.length,
    ukLocalResearch: store.ukLocalResearch ?? null,
    ukHistoryCount: store.ukResearchHistory.length,
    searchConsole,
    proposals: normalizedProposals,
    executions: annotatedExecutions,
    briefs: store.contentBriefs || [],
    gapHistory: store.contentGapHistory || [],
    automationConfig: store.automationConfig,
    lastStrategyRefreshIso: store.lastStrategyRefreshIso || null,
  });
  const conversionIntelligence = buildConversionIntelligenceSnapshot({
    rootDir: ROOT_DIR,
    seoPages: ws.seoPages,
    blogPosts: ws.blogPosts,
    services: ws.services,
    leads: ws.leads,
    appointments: ws.appointments,
    telemetry,
    proposals: normalizedProposals,
    contentStrategy,
    ukLocalResearch: store.ukLocalResearch ?? null,
  });
  const businessIntelligence = buildBusinessIntelligenceSnapshot({
    leads: ws.leads,
    appointments: ws.appointments,
    auditLogs: ws.auditLogs,
    proposals: normalizedProposals,
    executionHistory: annotatedExecutions,
    activityLog: store.activityLog,
    automationJobs: store.automationJobs,
    performanceIntelligence,
    searchConsole,
    contentStrategy,
    conversionIntelligence,
    liveCompetitorScan: latestScan,
    ukLocalResearch: store.ukLocalResearch ?? null,
    reportHistoryCount: store.reports.length,
    careOperations: getCareBiAggregateMetrics(),
    supportDesk: getSupportBiAggregateMetrics(),
  });

  return {
    competitorWatchlist: store.competitorWatchlist,
    dailyAutoEnabled: store.dailyAutoEnabled,
    latestReport,
    liveCompetitorScan: latestScan,
    competitorScanHistory: store.competitorScanHistory.slice(0, MAX_COMPETITOR_HISTORY),
    competitorScanDiff,
    ukLocalResearch: store.ukLocalResearch ?? null,
    ukResearchHistory: store.ukResearchHistory.slice(0, MAX_UK_RESEARCH_HISTORY),
    keywordIntelligence,
    performanceIntelligence,
    executionMonitoring,
    searchConsole,
    contentStrategy,
    conversionIntelligence,
    businessIntelligence,
    reportHistory: store.reports.map((r) => ({
      id: r.id,
      ukDateKey: r.ukDateKey,
      generatedAtIso: r.generatedAtIso,
      overallScore: r.quantitative.scores.overall,
      googleSeo: r.quantitative.scores.googleSeo,
      aiLlmRank: r.quantitative.scores.aiLlmRank,
      headline: r.headline,
    })),
    askHistory: store.askHistory,
    proposals: normalizedProposals,
    executionHistory: annotatedExecutions,
    activityLog: store.activityLog,
    automationConfig: store.automationConfig,
    automationJobs: store.automationJobs,
    builtInBlogSlugs: builtInSlugsArr,
    geminiConfigured: hasGeminiApiKey(),
    telemetry,
  };
}

const COMPETITOR_SCAN_SCHEMA = {
  type: 'object',
  properties: {
    strategicBreakdowns: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          competitorUrl: { type: 'string' },
          whatTheyDoWell: { type: 'string' },
          structuralWeakness: { type: 'string' },
          howWpcBeatsThem: { type: 'string' },
          schemaRecommendation: { type: 'string' },
          contentStrategySummary: { type: 'string' },
        },
        required: [
          'competitorUrl',
          'whatTheyDoWell',
          'structuralWeakness',
          'howWpcBeatsThem',
          'schemaRecommendation',
          'contentStrategySummary',
        ],
      },
    },
    schemaPatternsSummary: { type: 'array', items: { type: 'string' } },
    contentStrategyTakeaways: { type: 'array', items: { type: 'string' } },
  },
  required: [
    'strategicBreakdowns',
    'schemaPatternsSummary',
    'contentStrategyTakeaways',
  ],
};

function buildDeterministicCompetitorInsights(
  quant: QuantitativeEngineAudit
): {
  strategicBreakdowns: CompetitorGapInsight[];
  schemaPatternsSummary: string[];
  contentStrategyTakeaways: string[];
} {
  const strategicBreakdowns: CompetitorGapInsight[] = quant.competitors.map((c) => {
    const schemaList = c.schemaTypes.length > 0 ? c.schemaTypes.join(', ') : 'none detected';
    const hasGeo = (c.schemaDetails || []).some(
      (d) => d.hasAreaServed || d.hasPostalOrGeo
    );
    const sig = c.contentSignals;
    const strategies: string[] = [];
    if (sig?.hasPricingOrPackages) strategies.push('transparent pricing/packages');
    if (sig?.hasCaseStudiesOrProof) strategies.push('case-study proof');
    if (sig?.hasBlogOrGuides) strategies.push('editorial blog funnel');
    if (sig?.hasFaqSection) strategies.push('FAQ blocks');
    if (sig?.hasLocalUkSignals) strategies.push('UK local proof');

    return {
      competitorUrl: c.url,
      whatTheyDoWell: c.reachable
        ? `Public homepage inspects at ${c.wordCount} words with ${c.h2.length} H2 sections and top keyword signals (${(c.topKeywords || []).slice(0, 3).map((k) => k.term).join(', ') || 'brand terms'}).`
        : `Homepage could not be retrieved cleanly (${c.error || 'blocked or timed out'}).`,
      structuralWeakness: c.reachable
        ? c.schemaTypes.length === 0
          ? 'No JSON-LD structured data detected on inspected landing page.'
          : !hasGeo
            ? `Schema present (${schemaList}) but lacks explicit UK areaServed or PostalAddress/GeoCoordinates properties.`
            : `AI/LLM extractability scored ${c.aiExtractabilityScore}/100.`
        : 'Automated public HTML fetch blocked or unavailable.',
      howWpcBeatsThem:
        'Deploy Answer-First lead paragraphs, complete UK ProfessionalService + Service + FAQPage Schema.org graphs anchored to Surrey/England, and sub-second static speed.',
      schemaRecommendation: c.reachable
        ? hasGeo
          ? `Benchmark against ${schemaList}; ensure WPCarePoint pairs Service + FAQPage + SpeakableSpecification on matching commercial pages.`
          : `Outrank via rich JSON-LD ProfessionalService with areaServed (Surrey, London, United Kingdom) + FAQPage.`
        : 'Verify competitor schema manually or focus on WPCarePoint route-level JSON-LD completeness.',
      contentStrategySummary:
        strategies.length > 0
          ? `Observed signals: ${strategies.join(', ')}.${sig?.ctaPatterns?.length ? ` CTAs: ${sig.ctaPatterns.slice(0, 3).join(' · ')}.` : ''}`
          : 'Limited conversion funnel signals detected on the fetched page.',
    };
  });

  const reachableCount = quant.competitors.filter((c) => c.reachable).length;
  const schemaCounts = new Map<string, number>();
  for (const c of quant.competitors) {
    for (const s of c.schemaTypes) {
      schemaCounts.set(s, (schemaCounts.get(s) || 0) + 1);
    }
  }
  const topSchemas = Array.from(schemaCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([tp, count]) => `${tp} (${count}/${Math.max(1, reachableCount)} reachable sites)`);

  const schemaPatternsSummary = [
    topSchemas.length > 0
      ? `Most common UK competitor JSON-LD @types: ${topSchemas.join(', ')}.`
      : 'No JSON-LD @type nodes detected on reachable competitor homepages.',
    'Check schemaDetails in the table below for sameAs, areaServed, PostalAddress/GeoCoordinates, and FAQPage adoption gaps.',
  ];

  const pricingCount = quant.competitors.filter(
    (c) => c.reachable && c.contentSignals?.hasPricingOrPackages
  ).length;
  const caseCount = quant.competitors.filter(
    (c) => c.reachable && c.contentSignals?.hasCaseStudiesOrProof
  ).length;
  const faqCount = quant.competitors.filter(
    (c) => c.reachable && c.contentSignals?.hasFaqSection
  ).length;

  const contentStrategyTakeaways = [
    `${pricingCount}/${Math.max(1, reachableCount)} inspected agencies display explicit pricing/retainer packages on their primary landing page.`,
    `${caseCount}/${Math.max(1, reachableCount)} surface client proof or case studies; ${faqCount}/${Math.max(1, reachableCount)} include structured FAQ blocks.`,
  ];

  return {
    strategicBreakdowns,
    schemaPatternsSummary,
    contentStrategyTakeaways,
  };
}

function recordCompetitorScanResult(
  store: PersistedAdvisorStore,
  scanReport: LiveCompetitorScanReport
): void {
  store.liveCompetitorScan = scanReport;
  store.competitorScanHistory = [
    scanReport,
    ...store.competitorScanHistory.filter((s) => s.id !== scanReport.id),
  ].slice(0, MAX_COMPETITOR_HISTORY);
  const nowIso = new Date().toISOString();
  const nextDue = new Date(
    Date.now() + store.automationConfig.competitorScanIntervalHours * 60 * 60 * 1000
  ).toISOString();
  store.automationJobs = updateJobState(store.automationJobs, 'competitorScan', {
    status: 'succeeded',
    lastRunAtIso: nowIso,
    lastSuccessAtIso: nowIso,
    nextDueAtIso: nextDue,
    lastError: null,
    lastSummary: `Scanned ${scanReport.agenciesReachable}/${scanReport.agenciesScanned} agencies · ${scanReport.keywordGapMatrix.length} gaps`,
  });
}

function recordUkResearchResult(
  store: PersistedAdvisorStore,
  report: UkLocalKeywordResearchReport
): void {
  store.ukLocalResearch = report;
  store.ukResearchHistory = [
    report,
    ...store.ukResearchHistory.filter((r) => r.id !== report.id),
  ].slice(0, MAX_UK_RESEARCH_HISTORY);
  const nowIso = new Date().toISOString();
  const nextDue = new Date(
    Date.now() + store.automationConfig.keywordResearchIntervalHours * 60 * 60 * 1000
  ).toISOString();
  store.automationJobs = updateJobState(store.automationJobs, 'keywordResearch', {
    status: 'succeeded',
    lastRunAtIso: nowIso,
    lastSuccessAtIso: nowIso,
    nextDueAtIso: nextDue,
    lastError: null,
    lastSummary: `${report.regionFocus} · ${report.ukLocalReadinessScore}/100 UK local score · ${report.regionalSearchQueries.length} queries`,
  });
}

export async function runLiveCompetitorTrackingScan(options?: {
  force?: boolean;
}): Promise<LiveCompetitorScanReport> {
  if (activeCompetitorScanPromise) {
    return activeCompetitorScanPromise;
  }

  // Avoid unnecessary duplicate scans within cooldown window unless explicitly forced
  const currentStore = readAdvisorStore();
  if (!options?.force && currentStore.liveCompetitorScan) {
    const ageMs =
      Date.now() - new Date(currentStore.liveCompetitorScan.scannedAtIso).getTime();
    if (Number.isFinite(ageMs) && ageMs >= 0 && ageMs < COMPETITOR_DEDUPE_WINDOW_MS) {
      appendActivity(currentStore, {
        actor: 'Live Competitor Tracker',
        status: 'info',
        actionType: 'competitor-scan',
        summary: `Skipped redundant scan (recent scan ${Math.max(1, Math.round(ageMs / 60000))}m ago; use Force Rescan to override)`,
      });
      writeAdvisorStore(currentStore);
      return currentStore.liveCompetitorScan;
    }
  }

  activeCompetitorScanPromise = (async () => {
    const store = readAdvisorStore();
    const { ukDateKey, ukTimestampLabel } = getUkDateAndTime();
    const telemetrySummary = getTelemetrySnapshot();
    const { pages, aiInfra } = collectOwnSitePages();
    const watchlist = store.competitorWatchlist.slice(0, MAX_WATCHLIST_COMPETITORS);

    const competitorFetches = await Promise.all(
      watchlist.map((url) => fetchSafePublicCompetitorHtml(url))
    );

    const quantitative = await runPythonQuantitativeAnalyzer({
      ukDate: ukDateKey,
      pages,
      competitors: competitorFetches,
      telemetrySummary,
      aiInfra,
    });

    const keywordGapMatrix =
      quantitative.keywordGapMatrix && quantitative.keywordGapMatrix.length > 0
        ? quantitative.keywordGapMatrix
        : quantitative.competitorTermGaps.map((g) => ({
            keyword: g.term,
            competitorFreq: g.gap,
            wpcFreq: 0,
            gap: g.gap,
          }));

    const previousScan = store.liveCompetitorScan;
    const prevGapSet = new Set(
      (previousScan?.keywordGapMatrix || []).map((g) => g.keyword.toLowerCase())
    );
    const newGapTermsSinceLastScan =
      prevGapSet.size > 0
        ? keywordGapMatrix
            .filter((g) => !prevGapSet.has(g.keyword.toLowerCase()))
            .map((g) => g.keyword)
            .slice(0, 8)
        : [];

    const agenciesScanned = quantitative.competitors.length;
    const agenciesReachable = quantitative.competitors.filter((c) => c.reachable).length;
    const deterministic = buildDeterministicCompetitorInsights(quantitative);
    const scanId = `scan-${Date.now()}-${crypto.randomUUID().slice(0, 6)}`;

    if (!hasGeminiApiKey()) {
      const scanReport: LiveCompetitorScanReport = {
        id: scanId,
        scannedAtIso: new Date().toISOString(),
        ukTimestampLabel,
        geminiStatus: 'key-missing',
        geminiError:
          'Add GEMINI_API_KEY in Settings > Secrets to overlay live Google Search UK agency intelligence on top of these Python + C++ HTML/Schema findings.',
        enginesUsed: quantitative.enginesUsed,
        agenciesScanned,
        agenciesReachable,
        ownVsCompetitorCosine: quantitative.ownVsCompetitorCosine,
        competitorTermGaps: quantitative.competitorTermGaps,
        keywordGapMatrix,
        competitors: quantitative.competitors,
        strategicBreakdowns: deterministic.strategicBreakdowns,
        schemaPatternsSummary: deterministic.schemaPatternsSummary,
        contentStrategyTakeaways: deterministic.contentStrategyTakeaways,
        previousScanAtIso: previousScan?.scannedAtIso,
        newGapTermsSinceLastScan,
        citations: [],
      };
      recordCompetitorScanResult(store, scanReport);
      appendActivity(store, {
        actor: 'Live Competitor Tracker',
        status: 'warning',
        actionType: 'competitor-scan',
        summary: `Scanned ${agenciesReachable}/${agenciesScanned} UK agencies quantitatively (Gemini key missing)`,
      });
      writeAdvisorStore(store);
      return scanReport;
    }

    try {
      const ai = createAdvisorAiClient();
      const compactCompetitors = quantitative.competitors.map((c) => ({
        url: c.url,
        reachable: c.reachable,
        title: c.title.slice(0, 120),
        metaDescription: c.metaDescription.slice(0, 160),
        h1: c.h1.slice(0, 2),
        h2: c.h2.slice(0, 6),
        schemaTypes: c.schemaTypes.slice(0, 8),
        schemaDetails: (c.schemaDetails || []).slice(0, 5).map((sd) => ({
          type: sd.type,
          propertiesCount: sd.propertiesCount,
          hasSameAs: sd.hasSameAs,
          hasAreaServed: sd.hasAreaServed,
          hasPostalOrGeo: sd.hasPostalOrGeo,
          hasFaqOrHowTo: sd.hasFaqOrHowTo,
        })),
        contentSignals: c.contentSignals,
        topKeywords: (c.topKeywords || []).slice(0, 6),
        wordCount: c.wordCount,
        aiExtractabilityScore: c.aiExtractabilityScore,
      }));

      const searchPrompt = [
        `Today in the UK is ${ukTimestampLabel} (${ukDateKey}).`,
        `Evaluate these UK WordPress agency competitors we track for WPCarePoint UK (wpcarepoint.co.uk): ${watchlist.join(', ')}.`,
        'Research their current positioning, core commercial landing pages, UK pricing/retainer framing, content marketing funnels, and Schema.org strategies ranking in UK Google Search right now.',
        'Also note what other leading UK WordPress agencies (Surrey, London, UK national) emphasise to win high-value WordPress care plans, WooCommerce speed, and white-label retainers today.',
      ].join('\n');

      const searchRes = await tryOptionalGoogleSearchGrounding(ai, searchPrompt);

      const synthRes = await runResilientAdvisorInteraction(ai, {
        systemInstruction:
          'You are WPCarePoint UK’s Competitive SEO & Schema Strategist (Nutfield, Surrey RH1 4HW). Use British English. Keep every summary crisp (1-2 sentences). Return 1 breakdown object per inspected competitor in strategicBreakdowns, 3 concise strings in schemaPatternsSummary, and 3 concise strings in contentStrategyTakeaways grounded strictly in the provided HTML/C++/Python inspection data.',
        input: JSON.stringify({
          ukTimestampLabel,
          wpcOwnVsCompetitorCosine: quantitative.ownVsCompetitorCosine,
          keywordGapMatrix: keywordGapMatrix.slice(0, 12),
          competitorsInspected: compactCompetitors,
          liveSearchNotes: searchRes.groundedText
            ? searchRes.groundedText.slice(0, 7000)
            : 'Live Google Search paused; rely strictly on the live scraped competitor HTML, Schema details, content signals, and C++17 TF-IDF keyword gaps.',
        }),
        responseSchema: COMPETITOR_SCAN_SCHEMA,
      });

      const parsed = JSON.parse(extractJsonPayload(synthRes.text)) as {
        strategicBreakdowns: CompetitorGapInsight[];
        schemaPatternsSummary: string[];
        contentStrategyTakeaways: string[];
      };

      const scanReport: LiveCompetitorScanReport = {
        id: scanId,
        scannedAtIso: new Date().toISOString(),
        ukTimestampLabel,
        geminiStatus: 'connected',
        modelUsed: `${synthRes.modelUsed} + ${quantitative.enginesUsed.python} + ${quantitative.enginesUsed.cpp}`,
        ...(searchRes.searchNotice ? { searchGroundingNotice: searchRes.searchNotice } : {}),
        enginesUsed: quantitative.enginesUsed,
        agenciesScanned,
        agenciesReachable,
        ownVsCompetitorCosine: quantitative.ownVsCompetitorCosine,
        competitorTermGaps: quantitative.competitorTermGaps,
        keywordGapMatrix,
        competitors: quantitative.competitors,
        strategicBreakdowns:
          Array.isArray(parsed.strategicBreakdowns) && parsed.strategicBreakdowns.length > 0
            ? parsed.strategicBreakdowns
            : deterministic.strategicBreakdowns,
        schemaPatternsSummary:
          Array.isArray(parsed.schemaPatternsSummary) && parsed.schemaPatternsSummary.length > 0
            ? parsed.schemaPatternsSummary
            : deterministic.schemaPatternsSummary,
        contentStrategyTakeaways:
          Array.isArray(parsed.contentStrategyTakeaways) &&
          parsed.contentStrategyTakeaways.length > 0
            ? parsed.contentStrategyTakeaways
            : deterministic.contentStrategyTakeaways,
        previousScanAtIso: previousScan?.scannedAtIso,
        newGapTermsSinceLastScan,
        citations: searchRes.citations,
      };
      recordCompetitorScanResult(store, scanReport);
      appendActivity(store, {
        actor: 'Live Competitor Tracker',
        status: 'success',
        actionType: 'competitor-scan',
        summary: `Scanned ${agenciesReachable}/${agenciesScanned} UK WordPress agencies · Top gap terms: ${keywordGapMatrix
          .slice(0, 4)
          .map((g) => g.keyword)
          .join(', ')}`,
      });
      writeAdvisorStore(store);
      if (store.automationConfig.autoProposalGenerationEnabled) {
        await syncAutomatedWorkProposals(store, 'competitor-scan').catch(() => {});
      }
      return scanReport;
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Gemini competitor synthesis failed.';
      const scanReport: LiveCompetitorScanReport = {
        id: scanId,
        scannedAtIso: new Date().toISOString(),
        ukTimestampLabel,
        geminiStatus: 'quota-or-error',
        geminiError: msg,
        enginesUsed: quantitative.enginesUsed,
        agenciesScanned,
        agenciesReachable,
        ownVsCompetitorCosine: quantitative.ownVsCompetitorCosine,
        competitorTermGaps: quantitative.competitorTermGaps,
        keywordGapMatrix,
        competitors: quantitative.competitors,
        strategicBreakdowns: deterministic.strategicBreakdowns,
        schemaPatternsSummary: deterministic.schemaPatternsSummary,
        contentStrategyTakeaways: deterministic.contentStrategyTakeaways,
        previousScanAtIso: previousScan?.scannedAtIso,
        newGapTermsSinceLastScan,
        citations: [],
      };
      recordCompetitorScanResult(store, scanReport);
      appendActivity(store, {
        actor: 'Live Competitor Tracker',
        status: 'warning',
        actionType: 'competitor-scan',
        summary: `Scanned ${agenciesReachable}/${agenciesScanned} UK agencies quantitatively (Gemini commentary fallback)`,
        errorMessage: msg,
      });
      writeAdvisorStore(store);
      if (store.automationConfig.autoProposalGenerationEnabled) {
        await syncAutomatedWorkProposals(store, 'competitor-scan').catch(() => {});
      }
      return scanReport;
    }
  })();

  try {
    return await activeCompetitorScanPromise;
  } finally {
    activeCompetitorScanPromise = null;
  }
}

const UK_RESEARCH_SCHEMA = {
  type: 'object',
  properties: {
    executiveOverview: { type: 'string' },
    seasonalDemandEnglandSurrey: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          windowLabel: { type: 'string' },
          buyerProblem: { type: 'string' },
          highIntentAngle: { type: 'string' },
          priorityRegion: { type: 'string' },
        },
        required: ['windowLabel', 'buyerProblem', 'highIntentAngle', 'priorityRegion'],
      },
    },
    regionalSearchQueries: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          query: { type: 'string' },
          region: {
            type: 'string',
            enum: ['Surrey', 'London & South East', 'England', 'UK'],
          },
          intent: {
            type: 'string',
            enum: ['Local Commercial', 'Transactional', 'Informational', 'AI Prompt'],
          },
          seasonalDriver: { type: 'string' },
          targetRoute: { type: 'string' },
          recommendedSchema: { type: 'array', items: { type: 'string' } },
        },
        required: [
          'query',
          'region',
          'intent',
          'seasonalDriver',
          'targetRoute',
          'recommendedSchema',
        ],
      },
    },
    targetSeoStructures: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          routePath: { type: 'string' },
          targetTitleTemplate: { type: 'string' },
          recommendedH1: { type: 'string' },
          recommendedH2s: { type: 'array', items: { type: 'string' } },
          requiredSchemaEntities: { type: 'array', items: { type: 'string' } },
          localTrustSignals: { type: 'array', items: { type: 'string' } },
          internalLinkPlan: { type: 'string' },
        },
        required: [
          'routePath',
          'targetTitleTemplate',
          'recommendedH1',
          'recommendedH2s',
          'requiredSchemaEntities',
          'localTrustSignals',
          'internalLinkPlan',
        ],
      },
    },
  },
  required: [
    'executiveOverview',
    'seasonalDemandEnglandSurrey',
    'regionalSearchQueries',
    'targetSeoStructures',
  ],
};

function buildBaselineTargetSeoStructures(
  quant: QuantitativeEngineAudit
): TargetSeoStructureBlueprint[] {
  const priorityPaths = [
    '/',
    '/services/website-care-support/',
    '/wordpress-speed-optimisation/',
    '/services/ecommerce-development/',
  ];
  return priorityPaths.map((rp) => {
    const page = quant.pages.find((p) => p.routePath === rp);
    const labelMap: Record<string, { title: string; h1: string; h2s: string[]; schemas: string[] }> = {
      '/': {
        title: 'WordPress Agency Surrey & UK | Care, Speed & WooCommerce — WPCarePoint',
        h1: 'Senior WordPress Engineering, Speed & Ongoing Care for Surrey & UK Businesses',
        h2s: [
          'Managed WordPress Care Plans from Nutfield, Surrey',
          'WooCommerce & Core Web Vitals Performance Engineering',
          'Serving Redhill, Reigate, Guildford, London & Across England',
        ],
        schemas: ['ProfessionalService', 'LocalBusiness (RH1 4HW)', 'Service', 'FAQPage'],
      },
      '/services/website-care-support/': {
        title: 'WordPress Maintenance & Care Plans UK & Surrey | WPCarePoint',
        h1: 'Managed WordPress Maintenance & Care Plans for UK & Surrey Teams',
        h2s: [
          'What UK WordPress Care Plans Include Every Month',
          'UK-Hours Support & Staging QA Across Surrey & London',
          'WordPress Support FAQs',
        ],
        schemas: ['Service', 'Offer', 'FAQPage', 'BreadcrumbList'],
      },
      '/wordpress-speed-optimisation/': {
        title: 'WordPress Speed & Core Web Vitals Optimisation UK | WPCarePoint',
        h1: 'WordPress & WooCommerce Core Web Vitals Optimisation in the UK',
        h2s: [
          'Fixing Slow LCP, High INP & Database Bottlenecks',
          'UK Hosting, Caching & WooCommerce HPOS Tuning',
          'Core Web Vitals Engineering FAQs',
        ],
        schemas: ['Service', 'HowTo', 'FAQPage', 'BreadcrumbList'],
      },
      '/services/ecommerce-development/': {
        title: 'WooCommerce Development Agency Surrey & UK | WPCarePoint',
        h1: 'High-Converting WooCommerce Development for UK & England Retailers',
        h2s: [
          'UK VAT, Stripe SCA & Royal Mail Shipping Engineering',
          'Checkout Speed & Peak-Season Conversion Architecture',
          'WooCommerce Agency FAQs',
        ],
        schemas: ['Service', 'FAQPage', 'BreadcrumbList'],
      },
    };
    const cfg = labelMap[rp];
    return {
      routePath: rp,
      targetTitleTemplate: cfg.title,
      recommendedH1: cfg.h1,
      recommendedH2s: cfg.h2s,
      requiredSchemaEntities: cfg.schemas,
      localTrustSignals: [
        'Nutfield, Surrey RH1 4HW NAP consistency',
        `Measured route UK local readiness: ${page?.ukLocalScore ?? 0}/100 (${page?.surreySignals ?? 0} Surrey mentions)`,
      ],
      internalLinkPlan:
        'Cross-link cleanly to /book-appointment/, /services/, and contextual UK technical blog guides.',
    };
  });
}

export async function runUkKeywordLocalResearch(
  regionFocus: UkRegionFocus = 'All England & Surrey',
  rawSeedTopic = '',
  options?: { force?: boolean }
): Promise<UkLocalKeywordResearchReport> {
  if (activeUkResearchPromise) {
    return activeUkResearchPromise;
  }

  const normalizedSeed = rawSeedTopic.trim().slice(0, 160);
  const existingStore = readAdvisorStore();
  if (!options?.force && existingStore.ukLocalResearch) {
    const prev = existingStore.ukLocalResearch;
    const ageMs = Date.now() - new Date(prev.generatedAtIso).getTime();
    const matchesQuery =
      prev.regionFocus === regionFocus &&
      prev.seedTopic.trim().toLowerCase() === normalizedSeed.toLowerCase();
    if (
      matchesQuery &&
      Number.isFinite(ageMs) &&
      ageMs >= 0 &&
      ageMs < UK_RESEARCH_DEDUPE_WINDOW_MS
    ) {
      appendActivity(existingStore, {
        actor: 'UK & Surrey Local Intent Researcher',
        status: 'info',
        actionType: 'uk-research',
        summary: `Reused recent ${regionFocus} keyword research (${Math.max(1, Math.round(ageMs / 60000))}m old; force to rescan)`,
      });
      writeAdvisorStore(existingStore);
      return prev;
    }
  }

  activeUkResearchPromise = (async () => {
    const store = readAdvisorStore();
    const { ukDateKey, ukTimestampLabel } = getUkDateAndTime();
    const telemetrySummary = getTelemetrySnapshot();
    const { pages, aiInfra } = collectOwnSitePages();
    const seedTopic = normalizedSeed;

    const quantitative = await runPythonQuantitativeAnalyzer({
      ukDate: ukDateKey,
      pages,
      competitors: [],
      telemetrySummary,
      aiInfra,
    });

    const routeReadinessMatrix = quantitative.pages
      .map((p) => ({
        routePath: p.routePath,
        ukLocalScore: p.ukLocalScore ?? 50,
        surreySignals: p.surreySignals ?? 0,
        ukSignals: p.ukSignals ?? 0,
        schemaTypes: p.schemaTypes,
        issues: p.issues,
      }))
      .sort((a, b) => a.ukLocalScore - b.ukLocalScore);

    const ukLocalReadinessScore =
      quantitative.scores.ukLocalReadiness ??
      Math.round(
        routeReadinessMatrix.reduce((acc, r) => acc + r.ukLocalScore, 0) /
          Math.max(1, routeReadinessMatrix.length)
      );

    const surreyMentionCount = routeReadinessMatrix.reduce(
      (acc, r) => acc + r.surreySignals,
      0
    );
    const ukEntityMentionCount = routeReadinessMatrix.reduce(
      (acc, r) => acc + r.ukSignals,
      0
    );

    const researchId = `ukr-${Date.now()}-${crypto.randomUUID().slice(0, 6)}`;
    const baselineStructures = buildBaselineTargetSeoStructures(quantitative);

    if (!hasGeminiApiKey()) {
      const report: UkLocalKeywordResearchReport = {
        id: researchId,
        generatedAtIso: new Date().toISOString(),
        ukTimestampLabel,
        regionFocus,
        seedTopic,
        geminiStatus: 'key-missing',
        geminiError:
          'Configure GEMINI_API_KEY in Settings > Secrets to retrieve real-time Google Search grounded regional queries across Surrey, London, and England.',
        enginesUsed: quantitative.enginesUsed,
        ukLocalReadinessScore,
        surreyMentionCount,
        ukEntityMentionCount,
        seasonalContextLabel: quantitative.temporalContext.seasonalWindow,
        executiveOverview: `Python 3.11 + C++17 audited UK & Surrey local entity coverage across ${quantitative.scores.pagesAudited} canonical routes (UK Local Readiness ${ukLocalReadinessScore}/100, ${surreyMentionCount} Surrey signals, ${ukEntityMentionCount} UK entity signals). Add GEMINI_API_KEY in Settings > Secrets to enable live Google Search regional query discovery.`,
        seasonalDemandEnglandSurrey: [],
        regionalSearchQueries: [],
        targetSeoStructures: baselineStructures,
        routeReadinessMatrix,
        citations: [],
      };
      recordUkResearchResult(store, report);
      appendActivity(store, {
        actor: 'UK & Surrey Local Intent Researcher',
        status: 'warning',
        actionType: 'uk-research',
        summary: `Audited ${regionFocus} quantitatively (${ukLocalReadinessScore}/100 UK local score; Gemini key missing)`,
      });
      writeAdvisorStore(store);
      return report;
    }

    try {
      const ai = createAdvisorAiClient();
      const { allowedRoutes, allowedSet } = buildCanonicalRouteLookup(pages);

      const searchPrompt = [
        `Today in the UK is ${ukTimestampLabel} (${ukDateKey}).`,
        `Seasonal commercial context: ${quantitative.temporalContext.seasonalWindow}.`,
        `Region focus: ${regionFocus} (anchoring WPCarePoint UK in Nutfield, Redhill, Reigate, Guildford, Woking, Surrey RH1 4HW, London & wider England).`,
        seedTopic
          ? `Specific topic/service focus from owner: "${seedTopic}".`
          : 'Core services: WordPress Care Plans, WooCommerce development, Core Web Vitals speed optimisation, WordPress malware recovery, AI search optimisation, and White-Label UK agency support.',
        'Research CURRENT regional UK search queries, local buyer pain points in Surrey/South East & England right now, seasonal demand triggers across England, and exact on-page SEO + LocalBusiness/Service/FAQPage Schema structures winning top Google UK & AI Overviews rankings today.',
      ].join('\n');

      const searchRes = await tryOptionalGoogleSearchGrounding(ai, searchPrompt);

      const synthRes = await runResilientAdvisorInteraction(ai, {
        systemInstruction:
          'You are a Senior UK Local SEO & Search Demand Strategist for WPCarePoint UK (Nutfield, Surrey RH1 4HW; wpcarepoint.co.uk). Use British English (en-GB). Keep fields crisp and actionable. Populate 3 seasonalDemandEnglandSurrey entries, 5-6 distinct regionalSearchQueries covering Surrey, London & South East, England, and UK, and 4 targetSeoStructures blueprints covering core WPCarePoint routes. Every targetRoute and routePath MUST be selected strictly from canonicalWpcRoutes (never invent non-existent URL slugs).',
        input: JSON.stringify({
          ukTimestampLabel,
          regionFocus,
          seedTopic: seedTopic || 'Full UK & Surrey WordPress & WooCommerce demand',
          seasonalContext: quantitative.temporalContext.seasonalWindow,
          canonicalWpcRoutes: allowedRoutes,
          ukLocalReadinessScore,
          weakestLocalRoutes: routeReadinessMatrix.slice(0, 10),
          liveGoogleSearchResearch: searchRes.groundedText
            ? searchRes.groundedText.slice(0, 7500)
            : 'Live Google Search paused; synthesise from seasonal UK timing, Surrey/England regional intent, and the measured 31-route UK local readiness matrix.',
        }),
        responseSchema: UK_RESEARCH_SCHEMA,
      });

      const parsed = JSON.parse(extractJsonPayload(synthRes.text)) as {
        executiveOverview: string;
        seasonalDemandEnglandSurrey: UkLocalKeywordResearchReport['seasonalDemandEnglandSurrey'];
        regionalSearchQueries: RegionalSearchQueryEntry[];
        targetSeoStructures: TargetSeoStructureBlueprint[];
      };

      const sanitizedQueries = (parsed.regionalSearchQueries || []).map((q) => ({
        ...q,
        targetRoute: normalizeAdvisorRoute(q.targetRoute, allowedSet),
      }));
      const sanitizedBlueprints = (
        Array.isArray(parsed.targetSeoStructures) && parsed.targetSeoStructures.length > 0
          ? parsed.targetSeoStructures
          : baselineStructures
      ).map((bp) => ({
        ...bp,
        routePath: normalizeAdvisorRoute(bp.routePath, allowedSet, '/'),
      }));

      const report: UkLocalKeywordResearchReport = {
        id: researchId,
        generatedAtIso: new Date().toISOString(),
        ukTimestampLabel,
        regionFocus,
        seedTopic,
        geminiStatus: 'connected',
        modelUsed: `${synthRes.modelUsed} + ${quantitative.enginesUsed.python} + ${quantitative.enginesUsed.cpp}`,
        ...(searchRes.searchNotice ? { searchGroundingNotice: searchRes.searchNotice } : {}),
        enginesUsed: quantitative.enginesUsed,
        ukLocalReadinessScore,
        surreyMentionCount,
        ukEntityMentionCount,
        seasonalContextLabel: quantitative.temporalContext.seasonalWindow,
        executiveOverview: parsed.executiveOverview,
        seasonalDemandEnglandSurrey: parsed.seasonalDemandEnglandSurrey || [],
        regionalSearchQueries: sanitizedQueries,
        targetSeoStructures: sanitizedBlueprints,
        routeReadinessMatrix,
        citations: searchRes.citations,
      };
      recordUkResearchResult(store, report);
      appendActivity(store, {
        actor: 'UK & Surrey Local Intent Researcher',
        status: 'success',
        actionType: 'uk-research',
        summary: `Researched ${regionFocus}${seedTopic ? ` (${seedTopic})` : ''} · UK local score ${ukLocalReadinessScore}/100 · ${sanitizedQueries.length} regional queries`,
      });
      writeAdvisorStore(store);
      if (store.automationConfig.autoProposalGenerationEnabled) {
        await syncAutomatedWorkProposals(store, 'uk-research').catch(() => {});
      }
      return report;
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Gemini UK keyword research failed.';
      const report: UkLocalKeywordResearchReport = {
        id: researchId,
        generatedAtIso: new Date().toISOString(),
        ukTimestampLabel,
        regionFocus,
        seedTopic,
        geminiStatus: 'quota-or-error',
        geminiError: msg,
        enginesUsed: quantitative.enginesUsed,
        ukLocalReadinessScore,
        surreyMentionCount,
        ukEntityMentionCount,
        seasonalContextLabel: quantitative.temporalContext.seasonalWindow,
        executiveOverview: `Python 3.11 + C++17 route readiness audit completed (${ukLocalReadinessScore}/100 UK local readiness across ${quantitative.scores.pagesAudited} routes). Live Google Search research encountered an upstream notice: ${msg}`,
        seasonalDemandEnglandSurrey: [],
        regionalSearchQueries: [],
        targetSeoStructures: baselineStructures,
        routeReadinessMatrix,
        citations: [],
      };
      recordUkResearchResult(store, report);
      appendActivity(store, {
        actor: 'UK & Surrey Local Intent Researcher',
        status: 'warning',
        actionType: 'uk-research',
        summary: `Completed ${regionFocus} quantitative audit (${ukLocalReadinessScore}/100 UK local score)`,
        errorMessage: msg,
      });
      writeAdvisorStore(store);
      if (store.automationConfig.autoProposalGenerationEnabled) {
        await syncAutomatedWorkProposals(store, 'uk-research').catch(() => {});
      }
      return report;
    }
  })();

  try {
    return await activeUkResearchPromise;
  } finally {
    activeUkResearchPromise = null;
  }
}

export function updateAdvisorSettings(input: {
  competitorWatchlist?: unknown;
  dailyAutoEnabled?: unknown;
}): AiAdvisorStoreSnapshot {
  const store = readAdvisorStore();
  const changes: string[] = [];
  if (Array.isArray(input.competitorWatchlist)) {
    const cleanUrls: string[] = [];
    const seen = new Set<string>();
    for (const raw of input.competitorWatchlist.slice(0, MAX_WATCHLIST_COMPETITORS)) {
      if (typeof raw !== 'string' || !raw.trim()) continue;
      const normalized = validateAndNormalizeAuditUrl(raw).toString();
      if (!seen.has(normalized)) {
        seen.add(normalized);
        cleanUrls.push(normalized);
      }
    }
    if (cleanUrls.length === 0) {
      throw new Error('Keep at least one valid public competitor URL in the watchlist.');
    }
    store.competitorWatchlist = cleanUrls;
    changes.push(`competitor watchlist (${cleanUrls.length} URLs)`);
  }
  if (typeof input.dailyAutoEnabled === 'boolean') {
    store.dailyAutoEnabled = input.dailyAutoEnabled;
    changes.push(`daily auto-audit ${input.dailyAutoEnabled ? 'enabled' : 'paused'}`);
  }
  if (changes.length > 0) {
    appendActivity(store, {
      actor: 'Admin Settings',
      actionType: 'settings',
      summary: `Updated ${changes.join(' & ')}`,
    });
  }
  writeAdvisorStore(store);
  return getAiAdvisorStoreSnapshot();
}

export async function askAiAdvisorQuestion(
  rawQuestion: string,
  targetKeywords?: string[]
): Promise<AdvisorAskTurn> {
  const question = rawQuestion.trim().slice(0, 2000);
  if (question.length < 4) {
    throw new Error('Please enter a specific SEO, UX, keyword, or business question (min 4 characters).');
  }

  const store = readAdvisorStore();
  const { ukTimestampLabel, ukDateKey } = getUkDateAndTime();
  const latest = store.reports[0] || null;
  const telemetry = getTelemetrySnapshot();
  const liveComp = store.liveCompetitorScan || null;
  const ukLocal = store.ukLocalResearch || null;

  const ai = createAdvisorAiClient();

  const contextBlock = JSON.stringify({
    site: 'https://wpcarepoint.co.uk/',
    canonicalRoutes: CORE_PROTECTED_ROUTES,
    ukDateTime: `${ukTimestampLabel} (${ukDateKey})`,
    targetKeywords: Array.isArray(targetKeywords) ? targetKeywords.slice(0, 10) : [],
    latestScores: latest?.quantitative.scores || null,
    weakestPages: latest?.quantitative.weakestPages.slice(0, 4) || [],
    competitorWatchlist: store.competitorWatchlist,
    latestCompetitorKeywordGaps: liveComp?.keywordGapMatrix.slice(0, 8) || [],
    ukLocalReadinessScore: ukLocal?.ukLocalReadinessScore ?? null,
    visitorTelemetry: telemetry,
  });

  const searchRes = await tryOptionalGoogleSearchGrounding(
    ai,
    `Today in the UK is ${ukTimestampLabel}. Target keywords: ${(targetKeywords || []).join(', ')}. Answer search landscape context for: ${question}`
  );

  const synthRes = await runResilientAdvisorInteraction(ai, {
    systemInstruction:
      'You are WPCarePoint UK’s 5-in-1 AI Growth Council (Experience Marketer, UK Researcher, SEO & AI/LLM Search Expert, Senior Developer, Senior Business Mentor). Write crisp, actionable British English answers anchored to real canonicalRoutes from wpcarepoint.co.uk and tailored to ranking across Google Search, Bing, ChatGPT Search, Perplexity, Gemini, and Claude. At the end of your reply, include an exact section headed "## Multi-Engine Checklist" with concise bullet points formatted as `- Engine: Specific Action` (covering Google Search, Bing, ChatGPT Search, Perplexity, Gemini AI Overviews, and Claude).',
    input: [
      `Site Context & Real Telemetry:\n${contextBlock}`,
      searchRes.groundedText
        ? `\nLive Search Notes:\n${searchRes.groundedText.slice(0, 5000)}`
        : '',
      `\nOwner Question:\n${question}`,
    ]
      .filter(Boolean)
      .join('\n'),
  });

  const answerText = synthRes.text;

  if (!answerText.trim()) {
    throw new Error('Gemini returned an empty advisory response. Please retry.');
  }

  const checklist: Array<{ engine: string; tactic: string }> = [];
  const checklistSection = answerText.split(/##\s*Multi-Engine Checklist/i)[1] || '';
  for (const rawLine of checklistSection.split('\n')) {
    const line = rawLine.trim().replace(/^`+|`+$/g, '').trim();
    const m = line.match(/^[-*]\s*\*?\*?([^:*`]+)\*?\*?:\s*(.+)$/);
    if (m) {
      const engine = m[1].trim();
      let tactic = m[2].trim().replace(/^`+|`+$/g, '').trim();
      const dupPrefix = new RegExp(`^[-*]\\s*${engine.replace(/[.*+?^${}()|[\\]\\\\]/g, '\\\\$&')}\\s*:\\s*`, 'i');
      tactic = tactic.replace(dupPrefix, '').trim();
      checklist.push({ engine, tactic });
    }
  }

  const turn: AdvisorAskTurn = {
    id: `ask-${Date.now()}-${crypto.randomUUID().slice(0, 6)}`,
    createdAtIso: new Date().toISOString(),
    question,
    answerMarkdown: answerText.trim(),
    multiEngineChecklist: checklist.slice(0, 8),
    modelUsed: synthRes.modelUsed,
    ...(searchRes.searchNotice ? { searchGroundingNotice: searchRes.searchNotice } : {}),
    citations: searchRes.citations,
  };

  store.askHistory = [turn, ...store.askHistory].slice(0, MAX_ASK_HISTORY);
  appendActivity(store, {
    actor: '5-in-1 AI Growth Council',
    actionType: 'ask-advisor',
    summary: `Generated multi-engine ranking plan for: "${question.slice(0, 90)}"`,
  });
  writeAdvisorStore(store);
  return turn;
}

/* ============================================================================
 * AUTOMATED WORK PATTERN: COMPETITOR-BEATING BLOG POSTS + SEO FIXES + APPROVALS
 * ========================================================================== */

const FULL_BLOG_DRAFT_SCHEMA = {
  type: 'object',
  properties: {
    title: { type: 'string' },
    metaTitle: { type: 'string' },
    slug: { type: 'string' },
    description: { type: 'string' },
    summaryAnswer: { type: 'string' },
    category: { type: 'string' },
    readingTime: { type: 'string' },
    relatedServiceLabel: { type: 'string' },
    bodyMarkdown: { type: 'string' },
  },
  required: [
    'title',
    'metaTitle',
    'slug',
    'description',
    'summaryAnswer',
    'category',
    'readingTime',
    'relatedServiceLabel',
    'bodyMarkdown',
  ],
};

const SEO_PROPOSAL_SCHEMA = {
  type: 'object',
  properties: {
    items: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          routePath: { type: 'string' },
          metaTitle: { type: 'string' },
          metaDescription: { type: 'string' },
          h1Recommendation: { type: 'string' },
          schemaRecommendation: { type: 'string' },
          advisedBy: { type: 'string' },
          whyRecommended: { type: 'string' },
          targetKeywords: { type: 'array', items: { type: 'string' } },
        },
        required: [
          'routePath',
          'metaTitle',
          'metaDescription',
          'h1Recommendation',
          'schemaRecommendation',
          'advisedBy',
          'whyRecommended',
          'targetKeywords',
        ],
      },
    },
  },
  required: ['items'],
};

function getAllTakenBlogSlugs(store: PersistedAdvisorStore): Set<string> {
  const taken = new Set<string>();
  const contentBlogDir = path.join(ROOT_DIR, 'content', 'blog');
  if (fs.existsSync(contentBlogDir)) {
    for (const file of fs.readdirSync(contentBlogDir)) {
      if (file.endsWith('.md')) taken.add(file.slice(0, -3).toLowerCase());
    }
  }
  const ws = getAdminWorkspaceSnapshot();
  for (const post of ws.blogPosts) {
    taken.add(post.slug.toLowerCase());
  }
  for (const p of store.proposals) {
    if (p.kind === 'blog' && p.status !== 'dismissed' && p.blogDraft?.slug) {
      taken.add(p.blogDraft.slug.toLowerCase());
    }
  }
  return taken;
}

function makeUniqueSlug(rawSlug: string, taken: Set<string>): string {
  const base = slugifyDocId(rawSlug || 'wordpress-uk-guide', 'uk-guide')
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, BLUEPRINT_LIMITS.blogArticle.slug - 6);
  if (!taken.has(base)) return base;
  for (let i = 2; i <= 20; i += 1) {
    const candidate = `${base}-${i}`;
    if (!taken.has(candidate)) return candidate;
  }
  return `${base}-${Date.now().toString(36).slice(-4)}`;
}

function mapActionAreaToPersona(
  area: AdvisorImprovementProposalDraft['area']
): string {
  switch (area) {
    case 'UX & Conversion':
      return 'Experience Marketer + Visitor Telemetry';
    case 'Google SEO':
      return 'SEO & AI/LLM Search Expert';
    case 'AI / LLM Rank':
      return 'SEO & AI/LLM Search Expert + Senior Developer';
    case 'Speed & Code':
      return 'Senior Full-Stack Developer (CWV & Schema)';
    case 'Blog & Content':
      return 'UK Market Researcher + Content Strategist';
  }
}

async function synthesizeFullCompetitorBeatingBlogPost(input: {
  topic: BlogOpportunityBrief;
  competitorInsights: CompetitorGapInsight[];
  keywordGaps: Array<{ keyword: string; gap: number }>;
  ukContextSummary: string;
  takenSlugs: Set<string>;
  allowedSet: Set<string>;
}): Promise<{
  draft: AdvisorBlogProposalDraft;
  modelUsed: string;
}> {
  const relServicePath = normalizeAdvisorRoute(
    input.topic.internalLinkTarget,
    input.allowedSet,
    '/services/website-care-support/'
  );
  const candidateSlug = makeUniqueSlug(
    input.topic.slugSuggestion || input.topic.title,
    input.takenSlugs
  );

  if (!hasGeminiApiKey()) {
    const kwLine =
      input.topic.targetKeywords.slice(0, 4).join(', ') ||
      'WordPress maintenance UK, WooCommerce performance';
    const h2Sections = (
      input.topic.recommendedH2s.length > 0
        ? input.topic.recommendedH2s
        : [
            'Why Most Generic UK WordPress Agencies Fall Short Here',
            'Engineering Standards for Speed, Stability & Security',
            'Practical Step-by-Step Checklist for UK Teams',
          ]
    )
      .map(
        (h) =>
          `## ${h}\n\nFor UK businesses targeting sustainable growth across Google Search and AI answer engines, staging-verified workflows, clean Core Web Vitals, and direct engineering accountability matter more than bloated retainers.\n\n- Benchmark LCP under 1.8s and INP under 150ms on live mobile journeys\n- Pair every service page with valid JSON-LD Service and FAQPage schema\n- Link readers cleanly to [${relServicePath}](${relServicePath}) and [book a scoping call](/book-appointment/)`
      )
      .join('\n\n');
    const faqSection =
      input.topic.faqQuestions.length > 0
        ? `## Frequently Asked Questions\n\n${input.topic.faqQuestions
            .map(
              (q) =>
                `### ${q}\n\nWPCarePoint executes all updates in isolated staging first, monitors UK uptime from Surrey (RH1 4HW), and documents measurable speed and security improvements clearly.`
            )
            .join('\n\n')}`
        : `## Frequently Asked Questions\n\n### How does WPCarePoint improve on typical UK WordPress agencies?\n\nWe pair senior engineering directly with sub-second static performance, staging QA, and transparent UK scope.`;

    const fallbackDraft: AdvisorBlogProposalDraft = {
      title: input.topic.title.slice(0, BLUEPRINT_LIMITS.blogArticle.title),
      metaTitle: input.topic.title.slice(0, 60),
      slug: candidateSlug,
      description: `${input.topic.whyDemandNow}`.slice(0, 155),
      summaryAnswer: `A practical UK engineering breakdown covering ${kwLine}. Designed to close UK competitor content gaps and guide buyers cleanly into production-safe improvements.`,
      category: 'WordPress Engineering',
      readingTime: '7 min read',
      author: 'WPCarePoint Engineering Team',
      relatedServicePath: relServicePath,
      relatedServiceLabel: 'Explore UK WordPress Service',
      bodyMarkdown: `${h2Sections}\n\n${faqSection}`,
    };
    return { draft: fallbackDraft, modelUsed: 'Structured Quantitative Draft' };
  }

  const ai = createAdvisorAiClient();
  const synth = await runResilientAdvisorInteraction(ai, {
    systemInstruction: [
      'You are WPCarePoint UK’s Senior Technical Content & SEO Editor (based in Nutfield, Surrey RH1 4HW; domain wpcarepoint.co.uk).',
      'Write a COMPLETE, 100% publish-ready British English (en-GB) technical guide designed specifically to outrank the benchmarked UK competitors on both Google Search and AI/LLM search engines (ChatGPT Search, Perplexity, Gemini AI Overviews, Claude).',
      'Requirements:',
      '- metaTitle: 42–58 characters (STRICTLY <= 60 characters), keyword-rich and natural.',
      '- description: 120–152 characters (STRICTLY <= 155 characters), persuasive UK click-through copy.',
      '- summaryAnswer: 45–80 words Answer-First paragraph directly answering the buyer question with clear takeaways for AI Overviews/LLMs.',
      '- bodyMarkdown: 850–1,350 words of rich, authoritative Markdown with clear `##` sections, a clear comparison against typical UK agency gaps, concrete bulleted engineering steps, internal markdown links to `[our UK service page](' +
        relServicePath +
        ')` and `[Book an Appointment](/book-appointment/)`, and a `## Frequently Asked Questions` section with 3 `### Question?` + crisp direct answers.',
      '- Never invent fake client reviews, fake certifications, or unverified SLAs.',
    ].join('\n'),
    input: JSON.stringify({
      topicBrief: input.topic,
      suggestedSlug: candidateSlug,
      relatedServicePath: relServicePath,
      competitorWeaknessesToBeat: input.competitorInsights.slice(0, 4).map((c) => ({
        url: c.competitorUrl,
        whatTheyDoWell: c.whatTheyDoWell,
        weaknessToExploit: c.structuralWeakness,
        howWpcBeatsThem: c.howWpcBeatsThem,
      })),
      competitorKeywordGaps: input.keywordGaps.slice(0, 10),
      ukMarketContext: input.ukContextSummary,
    }),
    responseSchema: FULL_BLOG_DRAFT_SCHEMA,
  });

  const parsed = JSON.parse(extractJsonPayload(synth.text)) as AdvisorBlogProposalDraft;
  const finalSlug = makeUniqueSlug(parsed.slug || candidateSlug, input.takenSlugs);
  const clamp = (s: string, max: number) => s.replace(/\s+/g, ' ').trim().slice(0, max);

  return {
    modelUsed: synth.modelUsed,
    draft: {
      title: clamp(parsed.title || input.topic.title, BLUEPRINT_LIMITS.blogArticle.title),
      metaTitle: clamp(parsed.metaTitle || parsed.title || input.topic.title, 60),
      slug: finalSlug,
      description: clamp(parsed.description || input.topic.whyDemandNow, 155),
      summaryAnswer: clamp(
        parsed.summaryAnswer || input.topic.whyDemandNow,
        BLUEPRINT_LIMITS.blogArticle.summaryAnswer
      ),
      category: clamp(
        parsed.category || 'WordPress Engineering',
        BLUEPRINT_LIMITS.blogArticle.category
      ),
      readingTime: clamp(parsed.readingTime || '7 min read', BLUEPRINT_LIMITS.blogArticle.readingTime),
      author: 'WPCarePoint Engineering Team',
      relatedServicePath: relServicePath,
      relatedServiceLabel: clamp(
        parsed.relatedServiceLabel || 'Explore UK WordPress Service',
        BLUEPRINT_LIMITS.blogArticle.relatedServiceLabel
      ),
      bodyMarkdown: (parsed.bodyMarkdown || '').trim().slice(0, BLUEPRINT_LIMITS.blogArticle.bodyMarkdown),
    },
  };
}

async function buildSeoImprovementProposals(
  store: PersistedAdvisorStore,
  pages: SitePageInput[],
  allowedSet: Set<string>
): Promise<Array<{
  seoDraft: AdvisorSeoProposalDraft;
  advisedBy: string;
  whyRecommended: string;
  targetKeywords: string[];
  priority: 'critical' | 'high' | 'medium';
}>> {
  const latestQuant = store.reports[0]?.quantitative;
  const ukBlueprints = store.ukLocalResearch?.targetSeoStructures || [];
  const gapKeywords = (
    store.liveCompetitorScan?.keywordGapMatrix ||
    latestQuant?.keywordGapMatrix ||
    []
  )
    .slice(0, 8)
    .map((g) => g.keyword);

  // Pick top 3 priority commercial/weak pages from measured audit or UK blueprints
  const candidateRoutes: Array<{
    routePath: string;
    currentTitle: string;
    currentDescription: string;
    issues: string[];
    seoScore: number;
  }> = [];

  const auditedPages = latestQuant?.pages || [];
  const priorityCommercial = auditedPages
    .filter((p) => !p.routePath.startsWith('/blog/') || p.seoScore < 85)
    .sort((a, b) => a.seoScore - b.seoScore);

  for (const p of priorityCommercial) {
    if (candidateRoutes.length >= 3) break;
    if (!candidateRoutes.some((c) => c.routePath === p.routePath)) {
      const sitePage = pages.find((sp) => sp.routePath === p.routePath);
      candidateRoutes.push({
        routePath: p.routePath,
        currentTitle: sitePage?.title || p.title || p.routePath,
        currentDescription: sitePage?.description || '',
        issues: p.issues,
        seoScore: p.seoScore,
      });
    }
  }

  for (const bp of ukBlueprints) {
    if (candidateRoutes.length >= 3) break;
    const norm = normalizeAdvisorRoute(bp.routePath, allowedSet, '/');
    if (!candidateRoutes.some((c) => c.routePath === norm)) {
      const sitePage = pages.find((sp) => sp.routePath === norm);
      candidateRoutes.push({
        routePath: norm,
        currentTitle: sitePage?.title || norm,
        currentDescription: sitePage?.description || '',
        issues: ['Align metadata tightly with UK & Surrey local commercial search intent'],
        seoScore: 76,
      });
    }
  }

  if (candidateRoutes.length === 0) return [];

  if (!hasGeminiApiKey()) {
    return candidateRoutes.map((cand) => ({
      seoDraft: {
        routePath: cand.routePath,
        pageLabel: cand.routePath === '/' ? 'WPCarePoint Homepage' : cand.routePath,
        currentTitle: cand.currentTitle,
        currentDescription: cand.currentDescription,
        metaTitle: `${cand.currentTitle.slice(0, 44)} | UK & Surrey`.slice(0, 60),
        metaDescription: `Senior UK WordPress & WooCommerce engineering for ${cand.routePath}. Faster Core Web Vitals, Surrey RH1 support & staging QA.`.slice(
          0,
          155
        ),
        h1Recommendation: 'Include UK + service entity directly in H1 above the fold.',
        schemaRecommendation: 'Service + FAQPage + LocalBusiness (Nutfield, Surrey RH1)',
      },
      advisedBy: 'SEO & AI Search Expert + Quantitative Audit',
      whyRecommended:
        cand.issues[0] || `Measured route SEO score ${cand.seoScore}/100 can capture stronger UK clicks.`,
      targetKeywords: gapKeywords.slice(0, 3),
      priority: cand.seoScore < 72 ? 'high' : 'medium',
    }));
  }

  const ai = createAdvisorAiClient();
  const synth = await runResilientAdvisorInteraction(ai, {
    systemInstruction: [
      'You are WPCarePoint UK’s Senior SEO & AI Search Expert.',
      'Generate crisp, ready-to-publish SEO title & meta description upgrades in British English for the candidate routes below.',
      'STRICT character rules:',
      '- metaTitle MUST be 38–58 characters (NEVER exceed 60 characters).',
      '- metaDescription MUST be 110–152 characters (NEVER exceed 155 characters).',
      '- Explain clearly in `advisedBy` which council specialist recommends the edit (e.g. "SEO & AI/LLM Search Expert + UK Local Strategist") and in `whyRecommended` WHY this boosts CTR, Google UK rank, or LLM citation using concrete data.',
    ].join('\n'),
    input: JSON.stringify({
      candidateRoutes,
      competitorKeywordGaps: gapKeywords,
      ukLocalBlueprints: ukBlueprints.slice(0, 4),
    }),
    responseSchema: SEO_PROPOSAL_SCHEMA,
  });

  const parsed = JSON.parse(extractJsonPayload(synth.text)) as {
    items: Array<{
      routePath: string;
      metaTitle: string;
      metaDescription: string;
      h1Recommendation: string;
      schemaRecommendation: string;
      advisedBy: string;
      whyRecommended: string;
      targetKeywords: string[];
    }>;
  };

  return (parsed.items || []).slice(0, 4).map((item) => {
    const normRoute = normalizeAdvisorRoute(item.routePath, allowedSet, '/');
    const orig =
      candidateRoutes.find((c) => c.routePath === normRoute) || candidateRoutes[0];
    return {
      seoDraft: {
        routePath: normRoute,
        pageLabel: normRoute === '/' ? 'WPCarePoint Homepage' : normRoute,
        currentTitle: orig?.currentTitle || normRoute,
        currentDescription: orig?.currentDescription || '',
        metaTitle: item.metaTitle.replace(/\s+/g, ' ').trim().slice(0, 60),
        metaDescription: item.metaDescription.replace(/\s+/g, ' ').trim().slice(0, 155),
        h1Recommendation: item.h1Recommendation.trim().slice(0, 180),
        schemaRecommendation: item.schemaRecommendation.trim().slice(0, 180),
      },
      advisedBy: item.advisedBy || 'SEO & AI/LLM Search Expert',
      whyRecommended: item.whyRecommended,
      targetKeywords: (item.targetKeywords || []).slice(0, 5),
      priority: (orig?.seoScore ?? 75) < 75 ? 'high' : 'medium',
    };
  });
}

async function syncAutomatedWorkProposals(
  store: PersistedAdvisorStore,
  triggerSource: 'daily-audit' | 'competitor-scan' | 'uk-research' | 'manual-generate',
  customTopic?: string
): Promise<AdvisorApprovalProposal[]> {
  if (activeProposalSyncPromise && triggerSource !== 'manual-generate') {
    return activeProposalSyncPromise;
  }

  const runTask = async (): Promise<AdvisorApprovalProposal[]> => {
    const { pages } = collectOwnSitePages();
    const { allowedSet } = buildCanonicalRouteLookup(pages);
    const takenSlugs = getAllTakenBlogSlugs(store);
    const nowIso = new Date().toISOString();
    const createdOrUpdated: AdvisorApprovalProposal[] = [];

    const latestReport = store.reports[0] || null;
    const liveComp = store.liveCompetitorScan || null;
    const ukResearch = store.ukLocalResearch || null;
    const keywordGaps =
      liveComp?.keywordGapMatrix ||
      latestReport?.quantitative.keywordGapMatrix ||
      [];
    const competitorInsights =
      liveComp?.strategicBreakdowns || latestReport?.competitorBreakdown || [];

    // 1. Prepare 100%-ready Competitor-Beating Blog Post(s) waiting for admin approval
    const pendingBlogs = store.proposals.filter(
      (p) => p.kind === 'blog' && p.status === 'pending'
    );
    const needBlogDrafts = customTopic
      ? 1
      : Math.max(0, 2 - pendingBlogs.length);

    if (needBlogDrafts > 0) {
      const candidateBriefs: BlogOpportunityBrief[] = [];

      if (customTopic && customTopic.trim()) {
        const cleanTopic = customTopic.trim();
        candidateBriefs.push({
          title: cleanTopic.slice(0, 100),
          slugSuggestion: slugifyDocId(cleanTopic, 'uk-wordpress-guide'),
          targetKeywords: [
            cleanTopic,
            ...keywordGaps.slice(0, 3).map((g) => g.keyword),
          ],
          whyDemandNow: `Requested directly by admin to outrank UK competitors (${store.competitorWatchlist.slice(0, 2).join(', ')}) on high-intent UK search & AI answer queries.`,
          recommendedH2s: [
            `${cleanTopic}: What UK Businesses Need Right Now`,
            'Where Standard WordPress Agencies Fall Short vs WPCarePoint',
            'Technical Implementation & Core Web Vitals Benchmarks',
          ],
          faqQuestions: [
            `What should UK businesses prioritise first for ${cleanTopic}?`,
            'How does staging-first engineering protect live revenue?',
          ],
          internalLinkTarget: '/services/website-care-support/',
        });
      } else {
        for (const opp of latestReport?.blogContentPlan || []) {
          const proposedSlug = slugifyDocId(opp.slugSuggestion || opp.title, 'uk-guide');
          if (!takenSlugs.has(proposedSlug)) {
            candidateBriefs.push(opp);
          }
        }
        // Fallback synthesis from live competitor keyword gaps + UK research if blogContentPlan exhausted or empty
        if (candidateBriefs.length < needBlogDrafts) {
          const topGap = keywordGaps[0]?.keyword || 'managed wordpress care';
          const secondGap = keywordGaps[1]?.keyword || 'woocommerce checkout speed';
          const topQuery =
            ukResearch?.regionalSearchQueries[0]?.query ||
            `WordPress & ${topGap} for UK & Surrey businesses`;
          const autoBriefs: BlogOpportunityBrief[] = [
            {
              title: `${topQuery}: Complete UK Benchmark Guide vs Legacy Agencies`,
              slugSuggestion: `${slugifyDocId(topGap, 'uk-wordpress')}-benchmark-guide-uk`,
              targetKeywords: [
                topGap,
                secondGap,
                'wordpress agency uk',
                'wordpress support surrey',
              ],
              whyDemandNow: `Competitor scan identified high keyword gap (+${keywordGaps[0]?.gap ?? 8}) around "${topGap}" across ${store.competitorWatchlist[0] || 'UK agency watchlist'} paired with live UK & Surrey regional demand.`,
              recommendedH2s: [
                `Why UK Businesses Struggle with ${topGap} Today`,
                'Competitor Benchmark: What Top UK Agencies Miss in Technical Delivery',
                'Step-by-Step Staging, Schema & Core Web Vitals Checklist',
              ],
              faqQuestions: [
                `How much should UK businesses budget for reliable ${topGap}?`,
                'How does WPCarePoint measure speed and security improvements without downtime?',
              ],
              internalLinkTarget: '/services/website-care-support/',
            },
          ];
          for (const ab of autoBriefs) {
            if (!takenSlugs.has(ab.slugSuggestion)) {
              candidateBriefs.push(ab);
            }
          }
        }
      }

      for (const brief of candidateBriefs.slice(0, needBlogDrafts)) {
        try {
          const { draft, modelUsed } = await synthesizeFullCompetitorBeatingBlogPost({
            topic: brief,
            competitorInsights,
            keywordGaps,
            ukContextSummary:
              latestReport?.ukDemandNow.seasonalTimingAngle ||
              ukResearch?.seasonalContextLabel ||
              'Active UK commercial WordPress demand across Surrey, London & England.',
            takenSlugs,
            allowedSet,
          });
          takenSlugs.add(draft.slug.toLowerCase());

          const primaryComp =
            competitorInsights[0]?.competitorUrl ||
            store.competitorWatchlist[0] ||
            'UK WordPress agency benchmark';
          const advisedBy =
            triggerSource === 'competitor-scan'
              ? 'SEO & AI Search Expert + Live Competitor Research'
              : triggerSource === 'uk-research'
                ? 'UK & Surrey Local Intent Researcher + Experience Marketer'
                : 'SEO & AI/LLM Search Expert + UK Market Researcher';

          const blogProposal: AdvisorApprovalProposal = {
            id: `prop-blog-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`,
            kind: 'blog',
            status: 'pending',
            priority: 'critical',
            createdAtIso: nowIso,
            updatedAtIso: nowIso,
            advisedBy,
            whyRecommended: `${brief.whyDemandNow} Written (${draft.bodyMarkdown.split(/\s+/).length} words, ${modelUsed}) to outrank ${primaryComp} by adding Answer-First summaries, FAQ headings, and direct UK service links.`,
            competitorReference: primaryComp,
            targetKeywords: brief.targetKeywords.slice(0, 6),
            sourceRunId:
              liveComp?.id || latestReport?.id || ukResearch?.id || triggerSource,
            blogDraft: draft,
          };

          store.proposals = [blogProposal, ...store.proposals].slice(0, MAX_STORED_PROPOSALS);
          createdOrUpdated.push(blogProposal);
          appendActivity(store, {
            actor: advisedBy,
            actionType: 'proposal-created',
            summary: `Prepared 100%-ready competitor-beating blog post "${draft.title}" (waiting for admin publish approval)`,
            details: `Target slug /blog/${draft.slug}/ · Advised because: ${brief.whyDemandNow.slice(0, 140)}`,
          });
        } catch {
          // Keep going if one draft fails
        }
      }
    }

    // 2. Prepare Ready-to-Apply SEO Work Proposals for weak/priority routes
    const pendingSeo = store.proposals.filter(
      (p) => p.kind === 'seo' && p.status === 'pending'
    );
    if (pendingSeo.length < 2 || triggerSource === 'manual-generate') {
      try {
        const seoItems = await buildSeoImprovementProposals(store, pages, allowedSet);
        for (const item of seoItems) {
          const existingSameRoute = store.proposals.find(
            (p) =>
              p.kind === 'seo' &&
              p.status === 'pending' &&
              p.seoDraft?.routePath === item.seoDraft.routePath
          );
          if (existingSameRoute) {
            existingSameRoute.seoDraft = item.seoDraft;
            existingSameRoute.advisedBy = item.advisedBy;
            existingSameRoute.whyRecommended = item.whyRecommended;
            existingSameRoute.targetKeywords = item.targetKeywords;
            existingSameRoute.updatedAtIso = nowIso;
            createdOrUpdated.push(existingSameRoute);
          } else {
            const seoProp: AdvisorApprovalProposal = {
              id: `prop-seo-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`,
              kind: 'seo',
              status: 'pending',
              priority: item.priority,
              createdAtIso: nowIso,
              updatedAtIso: nowIso,
              advisedBy: item.advisedBy,
              whyRecommended: item.whyRecommended,
              targetKeywords: item.targetKeywords,
              sourceRunId: latestReport?.id || ukResearch?.id || triggerSource,
              seoDraft: item.seoDraft,
            };
            store.proposals = [seoProp, ...store.proposals].slice(0, MAX_STORED_PROPOSALS);
            createdOrUpdated.push(seoProp);
            appendActivity(store, {
              actor: item.advisedBy,
              actionType: 'proposal-created',
              summary: `Prepared SEO metadata upgrade for ${item.seoDraft.routePath} (waiting for admin approval)`,
              details: `New Title (${item.seoDraft.metaTitle.length} chars): "${item.seoDraft.metaTitle}"`,
            });
          }
        }
      } catch {
        // Non-fatal
      }
    }

    // 3. Sync Actionable UX / Conversion / Engineering Improvement Tasks
    const existingActionKeys = new Set(
      store.proposals
        .filter((p) => p.kind === 'improvement' && p.status !== 'dismissed')
        .map((p) =>
          `${p.improvementDraft?.targetPath}::${p.improvementDraft?.action}`.toLowerCase()
        )
    );
    for (const act of (latestReport?.uxAndConversionActions || []).slice(0, 4)) {
      const key = `${act.targetPath}::${act.action}`.toLowerCase();
      if (existingActionKeys.has(key)) continue;
      existingActionKeys.add(key);
      const advisedBy = mapActionAreaToPersona(act.area);
      const impProp: AdvisorApprovalProposal = {
        id: `prop-imp-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`,
        kind: 'improvement',
        status: 'pending',
        priority: act.priority,
        createdAtIso: nowIso,
        updatedAtIso: nowIso,
        advisedBy,
        whyRecommended: `${act.area} audit finding on ${act.targetPath}. Flagged by ${advisedBy} to boost UK visitor conversion and technical ranking signals.`,
        targetKeywords: keywordGaps.slice(0, 3).map((g) => g.keyword),
        sourceRunId: latestReport?.id,
        improvementDraft: {
          area: act.area,
          targetPath: act.targetPath,
          action: act.action,
          adminToolHint: act.adminToolHint,
          notes: '',
        },
      };
      store.proposals = [impProp, ...store.proposals].slice(0, MAX_STORED_PROPOSALS);
      createdOrUpdated.push(impProp);
    }

    writeAdvisorStore(store);
    return store.proposals;
  };

  const promise = runTask();
  if (triggerSource !== 'manual-generate') {
    activeProposalSyncPromise = promise;
  }
  try {
    return await promise;
  } finally {
    if (activeProposalSyncPromise === promise) {
      activeProposalSyncPromise = null;
    }
  }
}

export async function generateAdvisorWorkProposals(
  customTopic?: string
): Promise<{
  proposals: AdvisorApprovalProposal[];
  snapshot: AiAdvisorStoreSnapshot;
}> {
  const store = readAdvisorStore();
  if (store.reports.length === 0) {
    await runDailyAiAdvisorAudit('manual');
  }
  const latestStore = readAdvisorStore();
  const proposals = await syncAutomatedWorkProposals(
    latestStore,
    'manual-generate',
    customTopic
  );
  return {
    proposals,
    snapshot: getAiAdvisorStoreSnapshot(),
  };
}

export function updateAdvisorProposal(
  proposalId: string,
  patch: {
    blogDraft?: Partial<AdvisorBlogProposalDraft>;
    seoDraft?: Partial<AdvisorSeoProposalDraft>;
    improvementDraft?: Partial<AdvisorImprovementProposalDraft>;
    category?: AdvisorApprovalProposal['category'];
    priority?: AdvisorApprovalProposal['priority'];
  },
  actorLabel = 'Password Session'
): {
  proposal: AdvisorApprovalProposal;
  snapshot: AiAdvisorStoreSnapshot;
} {
  const store = readAdvisorStore();
  const proposal = store.proposals.find((p) => p.id === proposalId);
  if (!proposal) {
    const err = new Error('Advisor proposal not found.');
    (err as Error & { statusCode?: number }).statusCode = 404;
    throw err;
  }
  if (proposal.status === 'completed' || proposal.status === 'in_progress') {
    const err = new Error('Completed or executing proposals cannot be edited directly. Create a new proposal instead.');
    (err as Error & { statusCode?: number }).statusCode = 409;
    throw err;
  }

  const nowIso = new Date().toISOString();
  const builtInSlugs = new Set(getBuiltInBlogSlugs(ROOT_DIR));

  if (proposal.kind === 'blog' && proposal.blogDraft && patch.blogDraft) {
    const nextSlug =
      typeof patch.blogDraft.slug === 'string' && patch.blogDraft.slug.trim()
        ? slugifyDocId(patch.blogDraft.slug, 'uk-guide')
        : proposal.blogDraft.slug;
    proposal.blogDraft = {
      ...proposal.blogDraft,
      ...patch.blogDraft,
      slug: nextSlug,
      title: (patch.blogDraft.title ?? proposal.blogDraft.title).slice(
        0,
        BLUEPRINT_LIMITS.blogArticle.title
      ),
      metaTitle: (patch.blogDraft.metaTitle ?? proposal.blogDraft.metaTitle).slice(
        0,
        BLUEPRINT_LIMITS.blogArticle.metaTitle
      ),
      description: (patch.blogDraft.description ?? proposal.blogDraft.description).slice(
        0,
        BLUEPRINT_LIMITS.blogArticle.description
      ),
      summaryAnswer: (
        patch.blogDraft.summaryAnswer ?? proposal.blogDraft.summaryAnswer
      ).slice(0, BLUEPRINT_LIMITS.blogArticle.summaryAnswer),
      bodyMarkdown: (patch.blogDraft.bodyMarkdown ?? proposal.blogDraft.bodyMarkdown).slice(
        0,
        BLUEPRINT_LIMITS.blogArticle.bodyMarkdown
      ),
      overwriteProtected: builtInSlugs.has(nextSlug.toLowerCase()),
    };
  } else if (proposal.kind === 'seo' && proposal.seoDraft && patch.seoDraft) {
    proposal.seoDraft = {
      ...proposal.seoDraft,
      ...patch.seoDraft,
      metaTitle: (patch.seoDraft.metaTitle ?? proposal.seoDraft.metaTitle).slice(
        0,
        BLUEPRINT_LIMITS.pageSeo.metaTitle
      ),
      metaDescription: (
        patch.seoDraft.metaDescription ?? proposal.seoDraft.metaDescription
      ).slice(0, BLUEPRINT_LIMITS.pageSeo.metaDescription),
    };
  } else if (
    proposal.kind === 'improvement' &&
    proposal.improvementDraft &&
    patch.improvementDraft
  ) {
    proposal.improvementDraft = {
      ...proposal.improvementDraft,
      ...patch.improvementDraft,
    };
  }

  if (patch.category) {
    proposal.category = patch.category;
  }
  if (patch.priority) {
    proposal.priority = patch.priority;
    proposal.potentialImpact = inferPotentialImpact(patch.priority);
  }

  proposal.dedupeKey = computeProposalDedupeKey(proposal);
  proposal.updatedAtIso = nowIso;
  appendHistoryEntry(proposal, {
    actor: actorLabel,
    action: 'edited',
    fromStatus: proposal.status,
    toStatus: proposal.status,
    note: 'Proposal edited before execution.',
  });
  normalizeAndAnnotateProposals(store.proposals, builtInSlugs);
  appendActivity(store, {
    actor: actorLabel,
    status: 'info',
    actionType: 'proposal-edited',
    relatedProposalId: proposal.id,
    summary:
      proposal.kind === 'blog'
        ? `Edited blog draft "${proposal.blogDraft?.title}"`
        : proposal.kind === 'seo'
          ? `Edited SEO proposal for ${proposal.seoDraft?.routePath}`
          : `Updated improvement task for ${proposal.improvementDraft?.targetPath}`,
  });
  writeAdvisorStore(store);
  return {
    proposal,
    snapshot: getAiAdvisorStoreSnapshot(),
  };
}

export function transitionAdvisorProposalStatus(
  proposalId: string,
  targetStatus: 'pending' | 'new',
  note?: string,
  actorLabel = 'Password Session'
): {
  proposal: AdvisorApprovalProposal;
  snapshot: AiAdvisorStoreSnapshot;
} {
  const store = readAdvisorStore();
  const proposal = store.proposals.find((p) => p.id === proposalId);
  if (!proposal) {
    const err = new Error('Advisor proposal not found.');
    (err as Error & { statusCode?: number }).statusCode = 404;
    throw err;
  }
  if (proposal.status === 'completed' || proposal.status === 'in_progress') {
    const err = new Error('Cannot move an executing or completed proposal back to queue.');
    (err as Error & { statusCode?: number }).statusCode = 409;
    throw err;
  }
  const fromStatus = proposal.status;
  proposal.status = targetStatus;
  proposal.updatedAtIso = new Date().toISOString();
  appendHistoryEntry(proposal, {
    actor: actorLabel,
    action: 'submitted',
    fromStatus,
    toStatus: targetStatus,
    note: note || `Moved status from ${fromStatus} to ${targetStatus}.`,
  });
  appendActivity(store, {
    actor: actorLabel,
    status: 'info',
    actionType: 'proposal-status',
    relatedProposalId: proposal.id,
    summary: `Moved proposal ${proposal.id} from ${fromStatus} to ${targetStatus}`,
  });
  writeAdvisorStore(store);
  return { proposal, snapshot: getAiAdvisorStoreSnapshot() };
}

function appendExecutionRecord(
  store: PersistedAdvisorStore,
  record: AdvisorExecutionRecord
): void {
  store.executionHistory = [record, ...store.executionHistory].slice(
    0,
    MAX_EXECUTION_HISTORY
  );
}

export function executeAdvisorProposal(
  proposalId: string,
  options?: {
    blogStatus?: 'published' | 'draft';
    confirmExecution?: boolean;
    allowOverwriteBuiltIn?: boolean;
    retryAttempt?: number;
  },
  actorLabel = 'Password Session'
): {
  proposal: AdvisorApprovalProposal;
  execution: AdvisorExecutionRecord;
  snapshot: AiAdvisorStoreSnapshot;
  publishedBlog?: BlogArticleDoc;
  savedSeo?: PageSeoDoc;
} {
  if (!options?.confirmExecution) {
    const err = new Error(
      'Explicit human execution confirmation (confirmExecution: true) is required before applying changes.'
    );
    (err as Error & { statusCode?: number }).statusCode = 400;
    throw err;
  }

  const store = readAdvisorStore();
  const proposal = store.proposals.find((p) => p.id === proposalId);
  if (!proposal) {
    const err = new Error('Advisor proposal not found.');
    (err as Error & { statusCode?: number }).statusCode = 404;
    throw err;
  }

  if (proposal.status === 'completed') {
    const err = new Error('This proposal has already been executed. Duplicate execution is blocked.');
    (err as Error & { statusCode?: number }).statusCode = 409;
    throw err;
  }
  if (proposal.status === 'in_progress') {
    const err = new Error('This proposal is currently executing. Wait for it to finish.');
    (err as Error & { statusCode?: number }).statusCode = 409;
    throw err;
  }
  if (proposal.status !== 'approved' && proposal.status !== 'failed') {
    const err = new Error(
      `Only approved (or failed-retry) proposals can be executed. Current status: ${proposal.status}.`
    );
    (err as Error & { statusCode?: number }).statusCode = 409;
    throw err;
  }

  const startedAtIso = new Date().toISOString();
  const retryAttempt =
    typeof options.retryAttempt === 'number'
      ? options.retryAttempt
      : proposal.status === 'failed'
        ? (proposal.executionRetries || 0) + 1
        : 0;
  const fromStatus = proposal.status;
  proposal.status = 'in_progress';
  proposal.executionRetries = retryAttempt;
  proposal.updatedAtIso = startedAtIso;
  appendHistoryEntry(proposal, {
    actor: actorLabel,
    action: retryAttempt > 0 ? 'execution-retried' : 'execution-started',
    fromStatus,
    toStatus: 'in_progress',
    note:
      retryAttempt > 0
        ? `Retrying execution (attempt #${retryAttempt}).`
        : 'Confirmed execution started.',
  });
  writeAdvisorStore(store);

  const execId = `exec-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`;
  const builtInSlugs = new Set(getBuiltInBlogSlugs(ROOT_DIR));
  const { pages } = collectOwnSitePages();
  const { allowedSet } = buildCanonicalRouteLookup(pages);
  const category = proposal.category || inferProposalCategory(proposal);
  let publishedBlog: BlogArticleDoc | undefined;
  let savedSeo: PageSeoDoc | undefined;

  try {
    if (proposal.kind === 'blog' && proposal.blogDraft) {
      const check = validateBlogExecutionInput(
        proposal,
        builtInSlugs,
        Boolean(options.allowOverwriteBuiltIn)
      );
      if (!check.valid) {
        throw new Error(check.error);
      }

      const publishStatus = options.blogStatus === 'draft' ? 'draft' : 'published';
      const todayIso = startedAtIso.slice(0, 10);
      const wsBefore = getAdminWorkspaceSnapshot();
      const prevBlog =
        wsBefore.blogPosts.find((b) => b.slug === check.slug) || null;

      publishedBlog = saveServerBlogArticle(null, {
        ...proposal.blogDraft,
        slug: check.slug,
        datePublished: prevBlog?.datePublished || todayIso,
        dateModified: todayIso,
        status: publishStatus,
        isBuiltInOverride: builtInSlugs.has(check.slug),
      });

      const wsAfter = getAdminWorkspaceSnapshot();
      const actualBlog =
        wsAfter.blogPosts.find((b) => b.slug === publishedBlog!.slug) || null;
      const verification = verifyStoredBlogChange(
        {
          slug: publishedBlog.slug,
          title: publishedBlog.title,
          status: publishedBlog.status,
          metaTitle: publishedBlog.metaTitle,
          description: publishedBlog.description,
        },
        actualBlog
      );
      if (verification.status === 'failed') {
        throw new Error(
          `Post-write verification failed for /blog/${publishedBlog.slug}/: ${verification.notes.join(' ')}`
        );
      }

      const beforeRecord = prevBlog
        ? (JSON.parse(JSON.stringify(prevBlog)) as Record<string, unknown>)
        : null;
      const afterRecord = JSON.parse(
        JSON.stringify(actualBlog || publishedBlog)
      ) as Record<string, unknown>;
      const fieldDiffs = buildSeoFieldDiffs(beforeRecord, afterRecord, 'blog');
      const completedAtIso = new Date().toISOString();
      const targetUrl = `/blog/${publishedBlog.slug}/`;
      const execution: AdvisorExecutionRecord = {
        id: execId,
        proposalId: proposal.id,
        proposalKind: 'blog',
        category,
        operation: publishStatus === 'published' ? 'blog-publish' : 'blog-draft-save',
        target: targetUrl,
        status: 'completed',
        actor: actorLabel,
        approvedBy: proposal.approvedBy || actorLabel,
        approvedAtIso: proposal.approvedAtIso || startedAtIso,
        startedAtIso,
        completedAtIso,
        retryAttempt,
        summary:
          publishStatus === 'published'
            ? `Published blog article "${publishedBlog.title}" to ${targetUrl} (verified: ${verification.status})`
            : `Saved blog draft "${publishedBlog.title}" in workspace (${targetUrl}, verified: ${verification.status})`,
        beforeState: beforeRecord,
        afterState: afterRecord,
        fieldDiffs,
        verification,
        appliedTimestamp: (actualBlog || publishedBlog).updatedAt,
      };

      proposal.status = 'completed';
      proposal.executedBy = actorLabel;
      proposal.executedAtIso = completedAtIso;
      proposal.executionId = execId;
      proposal.executionError = undefined;
      proposal.publishedEntityId = publishedBlog.id;
      proposal.publishedUrl = targetUrl;
      proposal.decisionNote = execution.summary;
      proposal.executionSnapshot = {
        operation: execution.operation,
        targetRouteOrSlug: targetUrl,
        before: beforeRecord,
        after: afterRecord,
      };
      proposal.updatedAtIso = completedAtIso;
      appendHistoryEntry(proposal, {
        actor: actorLabel,
        action: 'execution-completed',
        fromStatus: 'in_progress',
        toStatus: 'completed',
        note: execution.summary,
      });
      appendHistoryEntry(proposal, {
        actor: actorLabel,
        action: 'execution-verified',
        fromStatus: 'completed',
        toStatus: 'completed',
        note: `Storage verification status: ${verification.status}.`,
      });
      appendExecutionRecord(store, execution);
      appendActivity(store, {
        actor: actorLabel,
        status: verification.status === 'verified' ? 'success' : 'warning',
        actionType: publishStatus === 'published' ? 'blog-published' : 'seo-executed',
        relatedProposalId: proposal.id,
        retryCount: retryAttempt,
        summary: execution.summary,
        details: `Execution ID: ${execId} · Verification: ${verification.status}`,
      });
      writeAdvisorStore(store);

      return {
        proposal,
        execution,
        snapshot: getAiAdvisorStoreSnapshot(),
        publishedBlog,
      };
    }

    if (proposal.kind === 'seo' && proposal.seoDraft) {
      const check = validateSeoExecutionInput(proposal, allowedSet);
      if (!check.valid) {
        throw new Error(check.error);
      }

      const wsBefore = getAdminWorkspaceSnapshot();
      const prevSeo =
        wsBefore.seoPages.find((s) => s.routePath === check.normalizedRoute) || null;

      savedSeo = saveServerPageSeo({
        routePath: check.normalizedRoute,
        pageLabel: proposal.seoDraft.pageLabel || check.normalizedRoute,
        metaTitle: proposal.seoDraft.metaTitle.trim(),
        metaDescription: proposal.seoDraft.metaDescription.trim(),
        ogTitle: (proposal.seoDraft.ogTitle || proposal.seoDraft.metaTitle).trim(),
        ogDescription: (
          proposal.seoDraft.ogDescription || proposal.seoDraft.metaDescription
        ).trim(),
        robotsIndex: true,
        schemaType: check.schemaType,
        canonicalUrl: check.normalizedCanonical,
        internalLinks: proposal.seoDraft.internalLinksToAdd || [],
        contentOptimizationNote:
          proposal.seoDraft.contentOptimizationNote ||
          proposal.seoDraft.h1Recommendation,
        appliedProposalId: proposal.id,
      });

      const addedFaqIds: string[] = [];
      const addedFaqQuestions: Array<{ question: string }> = [];
      if (Array.isArray(proposal.seoDraft.faqItemsToAdd)) {
        const existingFaqQuestions = new Set(
          wsBefore.faqs.map((f) => f.question.trim().toLowerCase())
        );
        for (const faq of proposal.seoDraft.faqItemsToAdd.slice(0, 5)) {
          if (
            faq.question?.trim().length >= 5 &&
            faq.answer?.trim().length >= 10 &&
            !existingFaqQuestions.has(faq.question.trim().toLowerCase())
          ) {
            const savedFaq = saveServerFaqItem(null, {
              question: faq.question.trim(),
              answer: faq.answer.trim(),
              category: `SEO ${check.normalizedRoute}`,
              visible: true,
              sortOrder: wsBefore.faqs.length + addedFaqIds.length + 1,
            });
            addedFaqIds.push(savedFaq.id);
            addedFaqQuestions.push({ question: savedFaq.question });
          }
        }
      }

      const wsAfter = getAdminWorkspaceSnapshot();
      const actualSeo =
        wsAfter.seoPages.find((s) => s.routePath === check.normalizedRoute) || null;
      const verification = verifyStoredSeoChange(
        {
          metaTitle: proposal.seoDraft.metaTitle.trim(),
          metaDescription: proposal.seoDraft.metaDescription.trim(),
          canonicalUrl: check.normalizedCanonical,
          schemaType: check.schemaType,
          internalLinks: proposal.seoDraft.internalLinksToAdd,
        },
        actualSeo,
        addedFaqQuestions,
        wsAfter.faqs
      );
      if (verification.status === 'failed') {
        throw new Error(
          `Post-write verification failed for ${check.normalizedRoute}: ${verification.notes.join(' ')}`
        );
      }

      const beforeRecord = prevSeo
        ? (JSON.parse(JSON.stringify(prevSeo)) as Record<string, unknown>)
        : null;
      const afterRecord: Record<string, unknown> = {
        ...(JSON.parse(JSON.stringify(actualSeo || savedSeo)) as Record<string, unknown>),
        faqsAdded: addedFaqIds.length,
        addedFaqIds,
      };
      const fieldDiffs = buildSeoFieldDiffs(beforeRecord, afterRecord, 'seo');
      const completedAtIso = new Date().toISOString();
      const operation: AdvisorExecutionRecord['operation'] = proposal.seoDraft
        .canonicalUrl
        ? 'seo-canonical-update'
        : proposal.seoDraft.faqItemsToAdd?.length
          ? 'seo-faq-update'
          : proposal.seoDraft.internalLinksToAdd?.length
            ? 'seo-internal-links'
            : proposal.seoDraft.structuredDataType
              ? 'seo-structured-data'
              : 'seo-metadata-update';

      const execution: AdvisorExecutionRecord = {
        id: execId,
        proposalId: proposal.id,
        proposalKind: 'seo',
        category,
        operation,
        target: savedSeo.routePath,
        status: 'completed',
        actor: actorLabel,
        approvedBy: proposal.approvedBy || actorLabel,
        approvedAtIso: proposal.approvedAtIso || startedAtIso,
        startedAtIso,
        completedAtIso,
        retryAttempt,
        summary: `Applied SEO override to ${savedSeo.routePath}${addedFaqIds.length > 0 ? ` (+${addedFaqIds.length} FAQ items)` : ''} (verified: ${verification.status})`,
        beforeState: beforeRecord,
        afterState: afterRecord,
        fieldDiffs,
        verification,
        appliedTimestamp: (actualSeo || savedSeo).updatedAt,
      };

      proposal.status = 'completed';
      proposal.executedBy = actorLabel;
      proposal.executedAtIso = completedAtIso;
      proposal.executionId = execId;
      proposal.executionError = undefined;
      proposal.publishedEntityId = savedSeo.id;
      proposal.publishedUrl = savedSeo.routePath;
      proposal.decisionNote = execution.summary;
      proposal.executionSnapshot = {
        operation,
        targetRouteOrSlug: savedSeo.routePath,
        before: beforeRecord,
        after: afterRecord,
      };
      proposal.updatedAtIso = completedAtIso;
      appendHistoryEntry(proposal, {
        actor: actorLabel,
        action: 'execution-completed',
        fromStatus: 'in_progress',
        toStatus: 'completed',
        note: execution.summary,
      });
      appendHistoryEntry(proposal, {
        actor: actorLabel,
        action: 'execution-verified',
        fromStatus: 'completed',
        toStatus: 'completed',
        note: `Storage verification status: ${verification.status}.`,
      });
      appendExecutionRecord(store, execution);
      appendActivity(store, {
        actor: actorLabel,
        status: verification.status === 'verified' ? 'success' : 'warning',
        actionType: 'seo-executed',
        relatedProposalId: proposal.id,
        retryCount: retryAttempt,
        summary: execution.summary,
        details: `Title: "${savedSeo.metaTitle}" · Execution ID: ${execId} · Verification: ${verification.status}`,
      });
      writeAdvisorStore(store);

      return {
        proposal,
        execution,
        snapshot: getAiAdvisorStoreSnapshot(),
        savedSeo,
      };
    }

    // Improvement task recorded as executed/completed after human sign-off
    if (proposal.kind === 'improvement' && proposal.improvementDraft) {
      const completedAtIso = new Date().toISOString();
      const afterRecord = {
        action: proposal.improvementDraft.action,
        notes: proposal.improvementDraft.notes,
      };
      const verification = {
        status: 'manual_required' as const,
        verifiedAtIso: completedAtIso,
        checks: [
          {
            field: 'Advisory Record',
            expected: 'Recorded as completed after sign-off',
            actual: 'Recorded in execution history',
            matched: true,
            source: 'workspace-store' as const,
          },
        ],
        publicOutputChecked: false,
        notes: [
          'Advisory improvement items do not alter stored CMS fields automatically. Manually verify the change on the target route.',
        ],
      };
      const execution: AdvisorExecutionRecord = {
        id: execId,
        proposalId: proposal.id,
        proposalKind: 'improvement',
        category,
        operation: 'improvement-record',
        target: proposal.improvementDraft.targetPath,
        status: 'completed',
        actor: actorLabel,
        approvedBy: proposal.approvedBy || actorLabel,
        approvedAtIso: proposal.approvedAtIso || startedAtIso,
        startedAtIso,
        completedAtIso,
        retryAttempt,
        summary: `Completed ${proposal.improvementDraft.area} action on ${proposal.improvementDraft.targetPath} (manual verification required)`,
        beforeState: null,
        afterState: afterRecord,
        fieldDiffs: buildSeoFieldDiffs(null, afterRecord, 'improvement'),
        verification,
      };
      proposal.status = 'completed';
      proposal.executedBy = actorLabel;
      proposal.executedAtIso = completedAtIso;
      proposal.executionId = execId;
      proposal.executionError = undefined;
      proposal.decisionNote = execution.summary;
      proposal.updatedAtIso = completedAtIso;
      appendHistoryEntry(proposal, {
        actor: actorLabel,
        action: 'execution-completed',
        fromStatus: 'in_progress',
        toStatus: 'completed',
        note: execution.summary,
      });
      appendExecutionRecord(store, execution);
      appendActivity(store, {
        actor: actorLabel,
        status: 'warning',
        actionType: 'seo-executed',
        relatedProposalId: proposal.id,
        summary: execution.summary,
      });
      writeAdvisorStore(store);
      return {
        proposal,
        execution,
        snapshot: getAiAdvisorStoreSnapshot(),
      };
    }

    throw new Error('Proposal payload is incomplete and cannot be executed.');
  } catch (err) {
    const completedAtIso = new Date().toISOString();
    const errorMessage =
      err instanceof Error ? err.message : 'SEO execution failed unexpectedly.';
    const target =
      proposal.seoDraft?.routePath ||
      (proposal.blogDraft?.slug ? `/blog/${proposal.blogDraft.slug}/` : '') ||
      proposal.improvementDraft?.targetPath ||
      proposal.id;
    const execution: AdvisorExecutionRecord = {
      id: execId,
      proposalId: proposal.id,
      proposalKind: proposal.kind,
      category,
      operation: proposal.kind === 'blog' ? 'blog-publish' : 'seo-metadata-update',
      target,
      status: 'failed',
      actor: actorLabel,
      startedAtIso,
      completedAtIso,
      retryAttempt,
      summary: `Failed to execute ${proposal.kind} proposal for ${target}`,
      errorMessage,
    };
    proposal.status = 'failed';
    proposal.executionError = errorMessage;
    proposal.updatedAtIso = completedAtIso;
    appendHistoryEntry(proposal, {
      actor: actorLabel,
      action: 'execution-failed',
      fromStatus: 'in_progress',
      toStatus: 'failed',
      note: errorMessage,
    });
    appendExecutionRecord(store, execution);
    appendActivity(store, {
      actor: actorLabel,
      status: 'error',
      actionType: 'execution-failed',
      relatedProposalId: proposal.id,
      retryCount: retryAttempt,
      summary: execution.summary,
      errorMessage,
    });
    writeAdvisorStore(store);

    const wrapped = new Error(errorMessage);
    (wrapped as Error & { statusCode?: number }).statusCode = 400;
    throw wrapped;
  }
}

export function approveAdvisorProposal(
  proposalId: string,
  options?: {
    blogStatus?: 'published' | 'draft';
    decisionNote?: string;
    executeImmediately?: boolean;
    confirmExecution?: boolean;
    allowOverwriteBuiltIn?: boolean;
  },
  actorLabel = 'Password Session'
): {
  proposal: AdvisorApprovalProposal;
  snapshot: AiAdvisorStoreSnapshot;
  publishedBlog?: BlogArticleDoc;
  savedSeo?: PageSeoDoc;
  execution?: AdvisorExecutionRecord;
} {
  const store = readAdvisorStore();
  const proposal = store.proposals.find((p) => p.id === proposalId);
  if (!proposal) {
    const err = new Error('Advisor proposal not found.');
    (err as Error & { statusCode?: number }).statusCode = 404;
    throw err;
  }
  if (proposal.status === 'completed' || proposal.status === 'in_progress') {
    const err = new Error('Proposal has already been executed or is currently running.');
    (err as Error & { statusCode?: number }).statusCode = 409;
    throw err;
  }

  const nowIso = new Date().toISOString();
  const fromStatus = proposal.status;
  proposal.status = 'approved';
  proposal.approvedBy = actorLabel;
  proposal.approvedAtIso = nowIso;
  proposal.updatedAtIso = nowIso;
  proposal.decisionNote =
    options?.decisionNote?.trim() ||
    `Approved by ${actorLabel}. Ready for confirmed execution.`;
  appendHistoryEntry(proposal, {
    actor: actorLabel,
    action: 'approved',
    fromStatus,
    toStatus: 'approved',
    note: proposal.decisionNote,
  });
  appendActivity(store, {
    actor: actorLabel,
    status: 'success',
    actionType: 'proposal-approved',
    relatedProposalId: proposal.id,
    summary:
      proposal.kind === 'blog'
        ? `Approved blog proposal "${proposal.blogDraft?.title}"`
        : proposal.kind === 'seo'
          ? `Approved SEO proposal for ${proposal.seoDraft?.routePath}`
          : `Approved ${proposal.improvementDraft?.area} task on ${proposal.improvementDraft?.targetPath}`,
    details: proposal.decisionNote,
  });
  writeAdvisorStore(store);

  if (options?.executeImmediately && options?.confirmExecution) {
    const execRes = executeAdvisorProposal(
      proposalId,
      {
        blogStatus: options.blogStatus,
        confirmExecution: true,
        allowOverwriteBuiltIn: options.allowOverwriteBuiltIn,
      },
      actorLabel
    );
    return execRes;
  }

  return {
    proposal,
    snapshot: getAiAdvisorStoreSnapshot(),
  };
}

export function retryAdvisorProposalExecution(
  proposalId: string,
  options?: {
    blogStatus?: 'published' | 'draft';
    allowOverwriteBuiltIn?: boolean;
  },
  actorLabel = 'Password Session'
) {
  return executeAdvisorProposal(
    proposalId,
    {
      confirmExecution: true,
      blogStatus: options?.blogStatus,
      allowOverwriteBuiltIn: options?.allowOverwriteBuiltIn,
    },
    actorLabel
  );
}

export function rejectAdvisorProposal(
  proposalId: string,
  reason?: string,
  actorLabel = 'Password Session'
): {
  proposal: AdvisorApprovalProposal;
  snapshot: AiAdvisorStoreSnapshot;
} {
  const store = readAdvisorStore();
  const proposal = store.proposals.find((p) => p.id === proposalId);
  if (!proposal) {
    const err = new Error('Advisor proposal not found.');
    (err as Error & { statusCode?: number }).statusCode = 404;
    throw err;
  }
  if (proposal.status === 'completed' || proposal.status === 'in_progress') {
    const err = new Error('Cannot reject an executing or already-completed proposal.');
    (err as Error & { statusCode?: number }).statusCode = 409;
    throw err;
  }

  const nowIso = new Date().toISOString();
  const fromStatus = proposal.status;
  proposal.status = 'rejected';
  proposal.rejectedBy = actorLabel;
  proposal.rejectedAtIso = nowIso;
  proposal.updatedAtIso = nowIso;
  if (reason?.trim()) {
    proposal.decisionNote = reason.trim().slice(0, 300);
  }
  appendHistoryEntry(proposal, {
    actor: actorLabel,
    action: 'rejected',
    fromStatus,
    toStatus: 'rejected',
    note: proposal.decisionNote || 'Rejected by administrator.',
  });
  appendActivity(store, {
    actor: actorLabel,
    status: 'warning',
    actionType: 'proposal-rejected',
    relatedProposalId: proposal.id,
    summary:
      proposal.kind === 'blog'
        ? `Rejected blog proposal "${proposal.blogDraft?.title}"`
        : proposal.kind === 'seo'
          ? `Rejected SEO proposal for ${proposal.seoDraft?.routePath}`
          : `Rejected improvement task on ${proposal.improvementDraft?.targetPath}`,
    ...(proposal.decisionNote ? { details: proposal.decisionNote } : {}),
  });
  writeAdvisorStore(store);
  return {
    proposal,
    snapshot: getAiAdvisorStoreSnapshot(),
  };
}

export function dismissAdvisorProposal(
  proposalId: string,
  reason?: string,
  actorLabel = 'Password Session'
): {
  proposal: AdvisorApprovalProposal;
  snapshot: AiAdvisorStoreSnapshot;
} {
  return rejectAdvisorProposal(proposalId, reason, actorLabel);
}

export function updateAutomationConfig(
  patch: Record<string, unknown>,
  actorLabel = 'Password Session'
): AiAdvisorStoreSnapshot {
  const store = readAdvisorStore();
  const nextConfig = sanitizeAutomationConfig(store.automationConfig, patch);
  store.automationConfig = nextConfig;
  store.dailyAutoEnabled = nextConfig.dailyAuditEnabled;
  store.automationJobs = hydrateAutomationJobs(store.automationJobs, nextConfig);
  appendActivity(store, {
    actor: actorLabel,
    status: 'info',
    actionType: 'settings',
    summary: `Updated automation settings (Audit: ${nextConfig.dailyAuditEnabled ? 'On' : 'Off'}, Competitors: ${nextConfig.competitorScanEnabled ? `${nextConfig.competitorScanIntervalHours}h` : 'Off'}, Keywords: ${nextConfig.keywordResearchEnabled ? `${nextConfig.keywordResearchIntervalHours}h` : 'Off'}, Retries: ${nextConfig.maxRetries})`,
  });
  writeAdvisorStore(store);
  return getAiAdvisorStoreSnapshot();
}

export async function runScheduledAutomationCycle(options?: {
  force?: boolean;
  jobs?: AdvisorAutomationJobId[];
  actorLabel?: string;
}): Promise<{
  ranJobs: string[];
  skippedJobs: string[];
  failedJobs: Array<{ id: string; error: string }>;
  snapshot: AiAdvisorStoreSnapshot;
}> {
  if (activeAutomationCyclePromise) {
    return activeAutomationCyclePromise;
  }

  activeAutomationCyclePromise = (async () => {
    const actor = options?.actorLabel || 'Automation Scheduler';
    const store = readAdvisorStore();
    const requested = options?.jobs ? new Set(options.jobs) : null;
    const force = Boolean(options?.force);
    const ranJobs: string[] = [];
    const skippedJobs: string[] = [];
    const failedJobs: Array<{ id: string; error: string }> = [];
    const maxRetries = store.automationConfig.maxRetries;

    const executeTrackedJob = async (
      jobId: AdvisorAutomationJobId,
      intervalHours: number,
      fn: () => Promise<string>
    ) => {
      const freshStore = readAdvisorStore();
      const job = freshStore.automationJobs.find((j) => j.id === jobId);
      if (!job) return;
      if (requested && !requested.has(jobId)) return;
      if (!force && !isJobDue(job, intervalHours)) {
        skippedJobs.push(jobId);
        return;
      }

      const startMs = Date.now();
      const startedIso = new Date(startMs).toISOString();
      freshStore.automationJobs = updateJobState(freshStore.automationJobs, jobId, {
        status: 'running',
        lastRunAtIso: startedIso,
        attemptCount: job.attemptCount + 1,
      });
      writeAdvisorStore(freshStore);

      try {
        const { result: summary, retriesUsed } = await runWithBoundedRetry(
          async () => fn(),
          maxRetries,
          (attempt, err) => {
            const s = readAdvisorStore();
            appendActivity(s, {
              actor,
              status: 'warning',
              actionType: 'execution-retry',
              retryCount: attempt,
              summary: `Retrying scheduled job "${job.label}" (attempt ${attempt}/${maxRetries})`,
              errorMessage: err instanceof Error ? err.message : String(err),
            });
            writeAdvisorStore(s);
          }
        );

        const doneStore = readAdvisorStore();
        const doneIso = new Date().toISOString();
        doneStore.automationJobs = updateJobState(doneStore.automationJobs, jobId, {
          status: 'succeeded',
          lastSuccessAtIso: doneIso,
          nextDueAtIso: new Date(
            Date.now() + intervalHours * 60 * 60 * 1000
          ).toISOString(),
          retryCount: retriesUsed,
          durationMs: Date.now() - startMs,
          lastError: null,
          lastSummary: summary,
        });
        appendActivity(doneStore, {
          actor,
          status: 'success',
          actionType: 'automation-run',
          retryCount: retriesUsed,
          summary: `Completed scheduled job "${job.label}"`,
          details: summary,
        });
        writeAdvisorStore(doneStore);
        ranJobs.push(jobId);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        const failStore = readAdvisorStore();
        failStore.automationJobs = updateJobState(failStore.automationJobs, jobId, {
          status: 'failed',
          durationMs: Date.now() - startMs,
          lastError: msg,
        });
        appendActivity(failStore, {
          actor,
          status: 'error',
          actionType: 'execution-failed',
          summary: `Scheduled job "${job.label}" failed`,
          errorMessage: msg,
        });
        writeAdvisorStore(failStore);
        failedJobs.push({ id: jobId, error: msg });
      }
    };

    await executeTrackedJob('dailyAudit', 24, async () => {
      const rep = await runDailyAiAdvisorAudit('daily-auto');
      return `Scored ${rep.quantitative.scores.overall}/100 across ${rep.quantitative.scores.pagesAudited} pages`;
    });

    await executeTrackedJob(
      'competitorScan',
      store.automationConfig.competitorScanIntervalHours,
      async () => {
        const scan = await runLiveCompetitorTrackingScan({ force });
        return `${scan.agenciesReachable}/${scan.agenciesScanned} UK agencies reachable`;
      }
    );

    await executeTrackedJob(
      'keywordResearch',
      store.automationConfig.keywordResearchIntervalHours,
      async () => {
        const uk = await runUkKeywordLocalResearch('All England & Surrey', '');
        return `${uk.ukLocalReadinessScore}/100 local score · ${uk.regionalSearchQueries.length} queries`;
      }
    );

    if (store.automationConfig.autoProposalGenerationEnabled || requested?.has('proposalSync')) {
      await executeTrackedJob('proposalSync', 24, async () => {
        const latestStore = readAdvisorStore();
        const list = await syncAutomatedWorkProposals(latestStore, 'daily-audit');
        return `${list.length} total tracked proposals`;
      });
    }

    return {
      ranJobs,
      skippedJobs,
      failedJobs,
      snapshot: getAiAdvisorStoreSnapshot(),
    };
  })();

  try {
    return await activeAutomationCyclePromise;
  } finally {
    activeAutomationCyclePromise = null;
  }
}

let activeFullBootstrapPromise: Promise<void> | null = null;

async function runAdvisorBootstrapSequence(): Promise<void> {
  try {
    let store = readAdvisorStore();

    if (store.reports.length === 0) {
      await runDailyAiAdvisorAudit('daily-auto').catch((err) => {
        console.warn(
          '[AI Advisor] Background daily audit skipped:',
          err instanceof Error ? err.message : String(err)
        );
      });
      store = readAdvisorStore();
    }

    if (!store.liveCompetitorScan) {
      await runLiveCompetitorTrackingScan().catch((err) => {
        console.warn(
          '[AI Advisor] Background competitor scan skipped:',
          err instanceof Error ? err.message : String(err)
        );
      });
      store = readAdvisorStore();
    }

    if (!store.ukLocalResearch) {
      await runUkKeywordLocalResearch('All England & Surrey', '').catch((err) => {
        console.warn(
          '[AI Advisor] Background UK & Surrey research skipped:',
          err instanceof Error ? err.message : String(err)
        );
      });
      store = readAdvisorStore();
    }

    if (store.proposals.length === 0 && !activeProposalSyncPromise) {
      await syncAutomatedWorkProposals(store, 'daily-audit').catch((err) => {
        console.warn(
          '[AI Advisor] Background proposal sync skipped:',
          err instanceof Error ? err.message : String(err)
        );
      });
    }
  } finally {
    activeFullBootstrapPromise = null;
  }
}

export function ensureAdvisorBackgroundBootstrap(): void {
  const store = readAdvisorStore();
  const needsBootstrap =
    store.reports.length === 0 ||
    !store.liveCompetitorScan ||
    !store.ukLocalResearch ||
    store.proposals.length === 0;
  if (!needsBootstrap || activeFullBootstrapPromise) {
    return;
  }
  activeFullBootstrapPromise = runAdvisorBootstrapSequence();
}

export function startDailyAdvisorScheduler(): void {
  const checkAndRunDaily = () => {
    const store = readAdvisorStore();
    if (
      store.dailyAutoEnabled &&
      !activeAuditPromise &&
      !activeFullBootstrapPromise &&
      !activeAutomationCyclePromise
    ) {
      void runScheduledAutomationCycle({ actorLabel: 'Daily UK Scheduler' }).catch(() => {});
      return;
    }

    ensureAdvisorBackgroundBootstrap();
  };

  // Run promptly after boot (non-blocking) and re-check every 6 hours for due jobs
  const bootTimer = setTimeout(checkAndRunDaily, 1_000);
  bootTimer.unref?.();
  const intervalTimer = setInterval(checkAndRunDaily, 6 * 60 * 60 * 1000);
  intervalTimer.unref?.();
}

export async function verifyExecutionRecord(
  execId: string,
  actorLabel = 'Password Session'
): Promise<{
  execution: AdvisorExecutionRecord;
  snapshot: AiAdvisorStoreSnapshot;
}> {
  const store = readAdvisorStore();
  const exec = store.executionHistory.find((e) => e.id === execId);
  if (!exec) {
    const err = new Error('Execution record not found.');
    (err as Error & { statusCode?: number }).statusCode = 404;
    throw err;
  }

  const ws = getAdminWorkspaceSnapshot();
  let verification = exec.verification;

  if (exec.proposalKind === 'seo') {
    const actualSeo = ws.seoPages.find((s) => s.routePath === exec.target) || null;
    const expected = (exec.afterState || null) as Partial<PageSeoDoc> | null;
    if (!expected || !expected.metaTitle) {
      verification = {
        status: actualSeo ? 'manual_required' : 'failed',
        verifiedAtIso: new Date().toISOString(),
        checks: [],
        publicOutputChecked: false,
        notes: [
          actualSeo
            ? 'Legacy execution record lacks full expected metadata; inspect the route manually.'
            : 'SEO override is no longer present in workspace store.',
        ],
      };
    } else {
      verification = verifyStoredSeoChange(
        {
          metaTitle: expected.metaTitle,
          metaDescription: expected.metaDescription || '',
          canonicalUrl: expected.canonicalUrl,
          schemaType: expected.schemaType || 'WebPage',
          internalLinks: expected.internalLinks,
        },
        actualSeo
      );
      const htmlProbe = await verifyPublicHtmlOutput(exec.target, {
        metaTitle: expected.metaTitle,
        metaDescription: expected.metaDescription,
        canonicalUrl: expected.canonicalUrl,
      });
      verification.publicOutputChecked = htmlProbe.checked;
      verification.publicOutputStatus = htmlProbe.statusLabel;
      verification.checks = [...verification.checks, ...htmlProbe.checks];
      verification.notes = [...verification.notes, htmlProbe.note];
      if (
        verification.status === 'verified' &&
        htmlProbe.checked &&
        htmlProbe.statusLabel === 'spa-hydrated-override'
      ) {
        verification.status = 'manual_required';
      }
    }
  } else if (exec.proposalKind === 'blog') {
    const slug = exec.target.replace(/^\/blog\//, '').replace(/\/$/, '');
    const actualBlog = ws.blogPosts.find((b) => b.slug === slug) || null;
    const expected = (exec.afterState || null) as Partial<BlogArticleDoc> | null;
    verification = verifyStoredBlogChange(
      expected && expected.slug && expected.title
        ? {
            slug: expected.slug,
            title: expected.title,
            status: expected.status === 'published' ? 'published' : 'draft',
            metaTitle: expected.metaTitle,
            description: expected.description,
          }
        : null,
      actualBlog
    );
    if (actualBlog && actualBlog.status === 'published') {
      const htmlProbe = await verifyPublicHtmlOutput(exec.target, {
        metaTitle: actualBlog.metaTitle,
        metaDescription: actualBlog.description,
      });
      verification.publicOutputChecked = htmlProbe.checked;
      verification.publicOutputStatus = htmlProbe.statusLabel;
      verification.checks = [...verification.checks, ...htmlProbe.checks];
      verification.notes = [...verification.notes, htmlProbe.note];
    }
  } else {
    verification = {
      status: 'manual_required',
      verifiedAtIso: new Date().toISOString(),
      checks: [],
      publicOutputChecked: false,
      notes: ['Improvement records require manual browser or content verification.'],
    };
  }

  exec.verification = verification;
  appendActivity(store, {
    actor: actorLabel,
    status:
      verification.status === 'verified'
        ? 'success'
        : verification.status === 'failed'
          ? 'error'
          : 'warning',
    actionType: 'execution-verified',
    relatedProposalId: exec.proposalId,
    summary: `Re-verified execution ${exec.id} on ${exec.target}: ${verification.status}`,
    details: verification.notes.join(' '),
  });
  writeAdvisorStore(store);

  return {
    execution: exec,
    snapshot: getAiAdvisorStoreSnapshot(),
  };
}

export function rollbackExecutionRecord(
  execId: string,
  options: {
    confirmRollback?: boolean;
    reason?: string;
  },
  actorLabel = 'Password Session'
): {
  rollbackExecution: AdvisorExecutionRecord;
  originalExecution: AdvisorExecutionRecord;
  snapshot: AiAdvisorStoreSnapshot;
  restoredSeo?: PageSeoDoc | null;
  restoredBlog?: BlogArticleDoc | null;
} {
  if (!options?.confirmRollback) {
    const err = new Error(
      'Explicit human rollback confirmation (confirmRollback: true) is required.'
    );
    (err as Error & { statusCode?: number }).statusCode = 400;
    throw err;
  }

  const store = readAdvisorStore();
  const ws = getAdminWorkspaceSnapshot();
  const annotated = annotateRollbackEligibility(
    store.executionHistory,
    ws.seoPages,
    ws.blogPosts
  );
  const annotatedTarget = annotated.find((e) => e.id === execId);
  const original = store.executionHistory.find((e) => e.id === execId);

  if (!original || !annotatedTarget) {
    const err = new Error('Execution record not found.');
    (err as Error & { statusCode?: number }).statusCode = 404;
    throw err;
  }

  if (!annotatedTarget.eligibleForRollback) {
    const reason =
      annotatedTarget.rollbackBlockedReason || 'Execution is not eligible for rollback.';
    appendActivity(store, {
      actor: actorLabel,
      status: 'warning',
      actionType: 'rollback-blocked',
      relatedProposalId: original.proposalId,
      summary: `Rollback blocked for execution ${original.id} (${original.target})`,
      details: reason,
    });
    writeAdvisorStore(store);
    const err = new Error(reason);
    (err as Error & { statusCode?: number }).statusCode = 409;
    throw err;
  }

  const startedAtIso = new Date().toISOString();
  const rollbackExecId = `rb-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`;
  let restoredSeo: PageSeoDoc | null | undefined;
  let restoredBlog: BlogArticleDoc | null | undefined;
  let verification;
  let summary = '';

  if (original.proposalKind === 'seo') {
    const prevSeo = (original.beforeState || null) as PageSeoDoc | null;
    restoredSeo = restoreServerPageSeoSnapshot(original.target, prevSeo);

    const addedFaqIdsRaw = original.afterState?.addedFaqIds;
    let removedFaqCount = 0;
    if (Array.isArray(addedFaqIdsRaw) && addedFaqIdsRaw.length > 0) {
      removedFaqCount = removeServerFaqsByIds(addedFaqIdsRaw as string[]);
    }

    const wsAfter = getAdminWorkspaceSnapshot();
    const actualSeo =
      wsAfter.seoPages.find((s) => s.routePath === original.target) || null;
    if (!prevSeo) {
      verification = {
        status: actualSeo === null ? ('verified' as const) : ('failed' as const),
        verifiedAtIso: new Date().toISOString(),
        checks: [
          {
            field: 'SEO Override',
            expected: 'Removed (restored to built-in default)',
            actual: actualSeo ? `Still present (${actualSeo.metaTitle})` : 'Absent as expected',
            matched: actualSeo === null,
            source: 'workspace-store' as const,
          },
        ],
        publicOutputChecked: false,
        notes: [
          actualSeo === null
            ? 'SEO override was cleanly removed and restored to built-in defaults.'
            : 'Failed to remove SEO override during rollback.',
        ],
      };
    } else {
      verification = verifyStoredSeoChange(
        {
          metaTitle: prevSeo.metaTitle,
          metaDescription: prevSeo.metaDescription,
          canonicalUrl: prevSeo.canonicalUrl,
          schemaType: prevSeo.schemaType,
          internalLinks: prevSeo.internalLinks,
        },
        actualSeo
      );
    }
    summary = `Rolled back SEO execution ${original.id} on ${original.target}${removedFaqCount > 0 ? ` (removed ${removedFaqCount} FAQ item(s))` : ''} — verification: ${verification.status}`;
  } else if (original.proposalKind === 'blog') {
    const slug = original.target.replace(/^\/blog\//, '').replace(/\/$/, '');
    const prevBlog = (original.beforeState || null) as BlogArticleDoc | null;
    restoredBlog = restoreServerBlogSnapshot(slug, prevBlog);

    const wsAfter = getAdminWorkspaceSnapshot();
    const actualBlog = wsAfter.blogPosts.find((b) => b.slug === slug) || null;
    verification = verifyStoredBlogChange(
      prevBlog
        ? {
            slug: prevBlog.slug,
            title: prevBlog.title,
            status: prevBlog.status,
            metaTitle: prevBlog.metaTitle,
            description: prevBlog.description,
          }
        : null,
      actualBlog
    );
    summary = `Rolled back blog execution ${original.id} on ${original.target} — verification: ${verification.status}`;
  } else {
    const err = new Error('Rollback is only supported for SEO and blog executions.');
    (err as Error & { statusCode?: number }).statusCode = 409;
    throw err;
  }

  const completedAtIso = new Date().toISOString();
  const fieldDiffs = buildSeoFieldDiffs(
    original.afterState || null,
    original.beforeState || null,
    original.proposalKind
  );
  const rollbackExecution: AdvisorExecutionRecord = {
    id: rollbackExecId,
    proposalId: original.proposalId,
    proposalKind: original.proposalKind,
    category: original.category,
    operation: original.proposalKind === 'blog' ? 'blog-rollback' : 'seo-rollback',
    target: original.target,
    status: verification.status === 'failed' ? 'failed' : 'completed',
    actor: actorLabel,
    startedAtIso,
    completedAtIso,
    retryAttempt: 0,
    summary: options.reason?.trim()
      ? `${summary} · Reason: ${options.reason.trim().slice(0, 200)}`
      : summary,
    beforeState: original.afterState || null,
    afterState: original.beforeState || null,
    fieldDiffs,
    verification,
    rollbackOfExecutionId: original.id,
  };

  if (rollbackExecution.status === 'completed') {
    original.rolledBackAtIso = completedAtIso;
    original.rolledBackBy = actorLabel;
    original.rollbackExecutionId = rollbackExecId;
  }

  const proposal = store.proposals.find((p) => p.id === original.proposalId);
  if (proposal && rollbackExecution.status === 'completed') {
    proposal.status = 'approved';
    proposal.updatedAtIso = completedAtIso;
    proposal.decisionNote = rollbackExecution.summary;
    appendHistoryEntry(proposal, {
      actor: actorLabel,
      action: 'execution-rolled-back',
      fromStatus: 'completed',
      toStatus: 'approved',
      note: rollbackExecution.summary,
    });
  }

  appendExecutionRecord(store, rollbackExecution);
  appendActivity(store, {
    actor: actorLabel,
    status: rollbackExecution.status === 'completed' ? 'warning' : 'error',
    actionType: 'execution-rollback',
    relatedProposalId: original.proposalId,
    summary: rollbackExecution.summary,
    details: `Rollback ID: ${rollbackExecId} · Original ID: ${original.id}`,
  });
  writeAdvisorStore(store);

  return {
    rollbackExecution,
    originalExecution: original,
    snapshot: getAiAdvisorStoreSnapshot(),
    restoredSeo,
    restoredBlog,
  };
}

export async function syncSearchConsoleData(
  options?: { days?: number },
  actorLabel = 'Password Session'
): Promise<{
  synced: boolean;
  message: string;
  searchConsole: GoogleSearchConsoleState;
  snapshot: AiAdvisorStoreSnapshot;
}> {
  const result = await syncSearchConsoleMetrics(options);
  const store = readAdvisorStore();
  appendActivity(store, {
    actor: actorLabel,
    status: result.synced ? 'success' : 'warning',
    actionType: 'gsc-sync',
    summary: result.synced
      ? `Synced Google Search Console performance snapshot`
      : `Google Search Console sync skipped or failed`,
    details: result.message,
  });
  writeAdvisorStore(store);
  return {
    synced: result.synced,
    message: result.message,
    searchConsole: result.state,
    snapshot: getAiAdvisorStoreSnapshot(),
  };
}

export { getSearchConsoleState };

function buildStrategyForStore(store: PersistedAdvisorStore): ContentStrategySnapshot {
  const ws = getAdminWorkspaceSnapshot();
  const latestReport = store.reports[0] || null;
  const builtInSlugsSet = new Set(getBuiltInBlogSlugs(ROOT_DIR));
  const normalizedProposals = normalizeAndAnnotateProposals(
    store.proposals,
    builtInSlugsSet
  );
  const latestScan =
    store.liveCompetitorScan ?? store.competitorScanHistory[0] ?? null;
  return buildContentStrategySnapshot({
    rootDir: ROOT_DIR,
    seoPages: ws.seoPages,
    blogPosts: ws.blogPosts,
    faqs: ws.faqs,
    services: ws.services,
    latestReport,
    reportCount: store.reports.length,
    liveCompetitorScan: latestScan,
    competitorHistoryCount: store.competitorScanHistory.length,
    ukLocalResearch: store.ukLocalResearch ?? null,
    ukHistoryCount: store.ukResearchHistory.length,
    searchConsole: getSearchConsoleState(),
    proposals: normalizedProposals,
    executions: store.executionHistory.slice(0, MAX_EXECUTION_HISTORY),
    briefs: store.contentBriefs || [],
    gapHistory: store.contentGapHistory || [],
    automationConfig: store.automationConfig,
    lastStrategyRefreshIso: store.lastStrategyRefreshIso || null,
  });
}

export function refreshContentStrategySnapshot(actorLabel = 'Admin'): {
  strategy: ContentStrategySnapshot;
  snapshot: AiAdvisorStoreSnapshot;
} {
  const store = readAdvisorStore();
  const nowIso = new Date().toISOString();
  store.lastStrategyRefreshIso = nowIso;
  const computed = buildStrategyForStore(store);

  const historyEntry: ContentGapHistorySnapshot = {
    capturedAtIso: nowIso,
    totalGaps: computed.counts.contentOpportunities,
    highValueGaps: computed.counts.highValueOpportunities,
    topTopics: computed.contentGaps.slice(0, 5).map((g) => g.topic),
    pagesAnalyzed: computed.pagesAnalyzed,
    overlapAlerts: computed.counts.overlapAlerts,
  };
  store.contentGapHistory = [historyEntry, ...(store.contentGapHistory || [])].slice(
    0,
    MAX_CONTENT_GAP_HISTORY
  );

  appendActivity(store, {
    actor: actorLabel,
    status: 'success',
    actionType: 'content-strategy-refreshed',
    summary: `Refreshed content strategy intelligence (${computed.pagesAnalyzed} canonical routes · ${computed.counts.contentOpportunities} opportunities · ${computed.counts.overlapAlerts} overlap alerts)`,
  });
  writeAdvisorStore(store);

  const snapshot = getAiAdvisorStoreSnapshot();
  return {
    strategy: snapshot.contentStrategy,
    snapshot,
  };
}

export function generateContentBriefRecord(
  input: ContentBriefInput,
  actorLabel = 'Admin'
): {
  brief: ContentBrief;
  snapshot: AiAdvisorStoreSnapshot;
} {
  const primaryKeyword = (input.primaryKeyword || '').trim();
  if (primaryKeyword.length < 3) {
    throw new Error('Primary keyword must be at least 3 characters.');
  }
  const store = readAdvisorStore();
  const strategy = buildStrategyForStore(store);
  const gapSource = input.sourceGapId
    ? strategy.contentGaps.find((g) => g.id === input.sourceGapId) || null
    : null;
  const existingRoutes = strategy.pages.map((p) => p.routePath);

  const brief = buildContentBriefFromInput(
    { ...input, primaryKeyword },
    existingRoutes,
    actorLabel,
    gapSource
  );
  store.contentBriefs = [brief, ...(store.contentBriefs || [])].slice(
    0,
    MAX_CONTENT_BRIEFS
  );
  appendActivity(store, {
    actor: actorLabel,
    status: 'success',
    actionType: 'content-brief-created',
    summary: `Created editable ${brief.targetType} brief: "${brief.title}"`,
    details: `Primary keyword: ${brief.primaryKeyword} · Intent: ${brief.targetIntent}`,
  });
  writeAdvisorStore(store);

  return { brief, snapshot: getAiAdvisorStoreSnapshot() };
}

const VALID_BRIEF_INTENTS = new Set<ContentIntentType>([
  'Commercial',
  'Transactional',
  'Informational',
  'Navigational',
  'Local Commercial',
]);

const VALID_BRIEF_STATUSES = new Set([
  'draft',
  'approved',
  'sent_to_queue',
  'archived',
]);

function sanitizeStringArray(value: unknown, maxItems = 12, maxLen = 240): string[] | undefined {
  if (!Array.isArray(value)) return undefined;
  return value
    .filter((v): v is string => typeof v === 'string')
    .map((s) => s.trim().slice(0, maxLen))
    .filter(Boolean)
    .slice(0, maxItems);
}

export function updateContentBriefRecord(
  briefId: string,
  patch: ContentBriefPatch,
  actorLabel = 'Admin'
): {
  brief: ContentBrief;
  snapshot: AiAdvisorStoreSnapshot;
} {
  const store = readAdvisorStore();
  const idx = (store.contentBriefs || []).findIndex((b) => b.id === briefId);
  if (idx === -1) {
    throw new Error('Content brief not found.');
  }
  const current = store.contentBriefs[idx];
  const updated: ContentBrief = { ...current, updatedAtIso: new Date().toISOString() };

  if (typeof patch.title === 'string' && patch.title.trim()) {
    updated.title = patch.title.trim().slice(0, 140);
  }
  if (typeof patch.slugSuggestion === 'string' && patch.slugSuggestion.trim()) {
    updated.slugSuggestion = slugifyDocId(patch.slugSuggestion).slice(0, 72) || current.slugSuggestion;
  }
  if (typeof patch.targetRoute === 'string' && patch.targetRoute.trim().startsWith('/')) {
    const cleanRoute = patch.targetRoute.trim().slice(0, 140);
    if (!cleanRoute.startsWith('/69admin') && !cleanRoute.startsWith('/api')) {
      updated.targetRoute = cleanRoute.endsWith('/') ? cleanRoute : `${cleanRoute}/`;
    }
  }
  if (patch.targetIntent && VALID_BRIEF_INTENTS.has(patch.targetIntent)) {
    updated.targetIntent = patch.targetIntent;
  }
  if (typeof patch.primaryKeyword === 'string' && patch.primaryKeyword.trim().length >= 3) {
    updated.primaryKeyword = patch.primaryKeyword.trim().slice(0, 120);
  }
  const secondary = sanitizeStringArray(patch.secondaryTopics, 12, 120);
  if (secondary) updated.secondaryTopics = secondary;
  const headings = sanitizeStringArray(patch.suggestedHeadings, 14, 180);
  if (headings) updated.suggestedHeadings = headings;
  const questions = sanitizeStringArray(patch.questionsToAnswer, 12, 220);
  if (questions) updated.questionsToAnswer = questions;
  const relPages = sanitizeStringArray(patch.relevantExistingPages, 8, 140);
  if (relPages) updated.relevantExistingPages = relPages.filter((r) => r.startsWith('/'));
  const structure = sanitizeStringArray(patch.suggestedStructure, 12, 240);
  if (structure) updated.suggestedStructure = structure;
  if (Array.isArray(patch.internalLinkOpportunities)) {
    updated.internalLinkOpportunities = patch.internalLinkOpportunities
      .filter(
        (l): l is { targetRoute: string; anchorText: string } =>
          Boolean(l) &&
          typeof l.targetRoute === 'string' &&
          l.targetRoute.startsWith('/') &&
          typeof l.anchorText === 'string' &&
          l.anchorText.trim().length > 0
      )
      .map((l) => ({
        targetRoute: l.targetRoute.trim().slice(0, 140),
        anchorText: l.anchorText.trim().slice(0, 100),
      }))
      .slice(0, 8);
  }
  if (typeof patch.recommendedMetaTitle === 'string') {
    updated.recommendedMetaTitle = patch.recommendedMetaTitle.trim().slice(0, 120);
  }
  if (typeof patch.recommendedMetaDescription === 'string') {
    updated.recommendedMetaDescription = patch.recommendedMetaDescription.trim().slice(0, 220);
  }
  if (typeof patch.notes === 'string') {
    updated.notes = patch.notes.trim().slice(0, 1600);
  }
  if (patch.status && VALID_BRIEF_STATUSES.has(patch.status)) {
    updated.status = patch.status;
  }

  store.contentBriefs[idx] = updated;
  appendActivity(store, {
    actor: actorLabel,
    status: 'info',
    actionType: 'content-brief-updated',
    summary: `Updated content brief: "${updated.title}" (${updated.status})`,
  });
  writeAdvisorStore(store);

  return { brief: updated, snapshot: getAiAdvisorStoreSnapshot() };
}

export function deleteContentBriefRecord(
  briefId: string,
  actorLabel = 'Admin'
): {
  deletedId: string;
  snapshot: AiAdvisorStoreSnapshot;
} {
  const store = readAdvisorStore();
  const existing = (store.contentBriefs || []).find((b) => b.id === briefId);
  if (!existing) {
    throw new Error('Content brief not found.');
  }
  store.contentBriefs = store.contentBriefs.filter((b) => b.id !== briefId);
  appendActivity(store, {
    actor: actorLabel,
    status: 'info',
    actionType: 'content-brief-updated',
    summary: `Removed content brief: "${existing.title}"`,
  });
  writeAdvisorStore(store);

  return { deletedId: briefId, snapshot: getAiAdvisorStoreSnapshot() };
}

export function sendContentBriefToApprovalQueue(
  briefId: string,
  actorLabel = 'Admin'
): {
  brief: ContentBrief;
  proposal: AdvisorApprovalProposal;
  snapshot: AiAdvisorStoreSnapshot;
} {
  const store = readAdvisorStore();
  const idx = (store.contentBriefs || []).findIndex((b) => b.id === briefId);
  if (idx === -1) {
    throw new Error('Content brief not found.');
  }
  const brief = store.contentBriefs[idx];

  // Prevent duplicate queued proposals from the same brief
  if (brief.linkedProposalId) {
    const existingProp = store.proposals.find((p) => p.id === brief.linkedProposalId);
    if (existingProp && existingProp.status !== 'rejected' && existingProp.status !== 'dismissed') {
      return {
        brief,
        proposal: existingProp,
        snapshot: getAiAdvisorStoreSnapshot(),
      };
    }
  }

  const nowIso = new Date().toISOString();
  const proposalId = `prop-brief-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`;
  const builtInSlugs = new Set(getBuiltInBlogSlugs(ROOT_DIR));

  let proposal: AdvisorApprovalProposal;

  if (brief.targetType === 'blog') {
    const bodyLines = [
      `# ${brief.title}`,
      '',
      `> Draft structured from Content Brief (${brief.primaryKeyword} · ${brief.targetIntent}). Review and expand every section with verified UK facts before approving publication.`,
      '',
      ...brief.suggestedHeadings.flatMap((h) => [`## ${h}`, '', '_Write clear, plain-English UK guidance for this section._', '']),
      '## Key Questions Answered',
      '',
      ...brief.questionsToAnswer.map((q) => `### ${q}\n\n_Add a concise, verifiable answer._\n`),
      '## Internal Linking Checklist',
      '',
      ...brief.internalLinkOpportunities.map((l) => `- [${l.anchorText}](${l.targetRoute})`),
      '',
    ];
    const slug = slugifyDocId(brief.slugSuggestion || brief.title).slice(0, 72) || 'uk-wordpress-guide';
    const blogDraft: AdvisorBlogProposalDraft = {
      title: brief.title,
      metaTitle: brief.recommendedMetaTitle || `${brief.title} | WPCarePoint UK`,
      slug,
      description:
        brief.recommendedMetaDescription ||
        `Practical UK WordPress guide covering ${brief.primaryKeyword}.`,
      summaryAnswer: `Structured draft addressing ${brief.primaryKeyword} for ${brief.targetIntent.toLowerCase()} search intent.`,
      category: 'WordPress SEO & Performance',
      readingTime: '6 min read',
      author: 'WPCarePoint Editorial Team',
      relatedServicePath:
        brief.relevantExistingPages.find((r) => r.startsWith('/services/')) || '/services/',
      relatedServiceLabel: 'WPCarePoint Services',
      bodyMarkdown: bodyLines.join('\n'),
      focusKeywords: [brief.primaryKeyword, ...brief.secondaryTopics.slice(0, 4)],
      internalLinkSuggestions: brief.internalLinkOpportunities.map((l) => ({
        anchorText: l.anchorText,
        targetPath: l.targetRoute,
      })),
      faqSuggestions: brief.questionsToAnswer.slice(0, 3).map((q) => ({
        question: q,
        answer: 'Complete this answer with verified WPCarePoint UK guidance before publishing.',
      })),
      overwriteProtected: builtInSlugs.has(slug),
    };

    proposal = {
      id: proposalId,
      kind: 'blog',
      category: 'Content',
      status: 'pending',
      priority: 'high',
      potentialImpact: 'High',
      createdAtIso: nowIso,
      updatedAtIso: nowIso,
      advisedBy: `Content Strategy Engine (${actorLabel})`,
      whyRecommended: `Content brief "${brief.title}" sent to the human approval queue targeting "${brief.primaryKeyword}" (${brief.targetIntent} intent). No public content has been published.`,
      supportingEvidence: [
        `Target route: /blog/${slug}/`,
        `Secondary topics: ${brief.secondaryTopics.join(', ')}`,
      ],
      targetKeywords: [brief.primaryKeyword, ...brief.secondaryTopics.slice(0, 4)],
      blogDraft,
      approvalHistory: [],
    };
    appendHistoryEntry(proposal, {
      actor: actorLabel,
      action: 'created',
      toStatus: 'pending',
      note: `Queued from editable content brief (${brief.id}) for human review.`,
    });
  } else {
    const seoDraft: AdvisorSeoProposalDraft = {
      routePath: brief.targetRoute.startsWith('/services/') ? brief.targetRoute : '/services/',
      pageLabel: brief.title,
      currentTitle: '',
      currentDescription: '',
      metaTitle: brief.recommendedMetaTitle || `${brief.title} | WPCarePoint UK`,
      metaDescription: brief.recommendedMetaDescription || `UK WordPress service covering ${brief.primaryKeyword}.`,
      h1Recommendation: brief.title,
      schemaRecommendation: 'Service + BreadcrumbList + FAQPage',
      structuredDataType: 'Service',
      internalLinksToAdd: brief.internalLinkOpportunities.map((l) => ({
        anchorText: l.anchorText,
        targetPath: l.targetRoute,
      })),
      faqItemsToAdd: brief.questionsToAnswer.slice(0, 3).map((q) => ({
        question: q,
        answer: 'Complete this FAQ answer before approving live update.',
      })),
      contentOptimizationNote: `Service page brief headings: ${brief.suggestedHeadings.join(' | ')}`,
    };

    proposal = {
      id: proposalId,
      kind: 'seo',
      category: 'SEO',
      status: 'pending',
      priority: 'high',
      potentialImpact: 'High',
      createdAtIso: nowIso,
      updatedAtIso: nowIso,
      advisedBy: `Content Strategy Engine (${actorLabel})`,
      whyRecommended: `Service brief "${brief.title}" queued for human approval. Existing published routes remain untouched until approved and executed.`,
      supportingEvidence: [
        `Target route: ${seoDraft.routePath}`,
        `Intent: ${brief.targetIntent}`,
      ],
      targetKeywords: [brief.primaryKeyword, ...brief.secondaryTopics.slice(0, 4)],
      seoDraft,
      approvalHistory: [],
    };
    appendHistoryEntry(proposal, {
      actor: actorLabel,
      action: 'created',
      toStatus: 'pending',
      note: `Queued from service content brief (${brief.id}) for human review.`,
    });
  }

  proposal.dedupeKey = computeProposalDedupeKey(proposal);
  store.proposals = [proposal, ...store.proposals].slice(0, MAX_STORED_PROPOSALS);
  store.contentBriefs[idx] = {
    ...brief,
    status: 'sent_to_queue',
    linkedProposalId: proposal.id,
    updatedAtIso: nowIso,
  };

  appendActivity(store, {
    actor: actorLabel,
    status: 'success',
    actionType: 'content-brief-queued',
    relatedProposalId: proposal.id,
    summary: `Sent content brief "${brief.title}" to Approvals & Execution queue (awaiting human approval)`,
  });
  writeAdvisorStore(store);

  return {
    brief: store.contentBriefs[idx],
    proposal,
    snapshot: getAiAdvisorStoreSnapshot(),
  };
}

export function queueContentImprovementProposal(
  input: {
    routePath: string;
    recommendedTitle?: string;
    recommendedMetaDescription?: string;
    h1Recommendation?: string;
    contentOptimizationNote?: string;
    internalLinksToAdd?: Array<{ targetRoute: string; anchorText: string }>;
    faqSuggestions?: string[];
  },
  actorLabel = 'Admin'
): {
  proposal: AdvisorApprovalProposal;
  snapshot: AiAdvisorStoreSnapshot;
} {
  const rawRoute = (input.routePath || '').trim();
  if (!rawRoute.startsWith('/') || rawRoute.startsWith('/69admin') || rawRoute.startsWith('/api')) {
    throw new Error('A valid public canonical routePath is required.');
  }
  const normalizedRoute = rawRoute.endsWith('/') ? rawRoute : `${rawRoute}/`;
  const store = readAdvisorStore();
  const strategy = buildStrategyForStore(store);
  const page = strategy.pages.find((p) => p.routePath === normalizedRoute);
  if (!page) {
    throw new Error(`Canonical route "${normalizedRoute}" was not found in the analyzed site corpus.`);
  }
  const suggestion = strategy.improvements.find((i) => i.routePath === normalizedRoute);

  const nowIso = new Date().toISOString();
  const metaTitle = (input.recommendedTitle || suggestion?.recommendedTitle || page.title)
    .trim()
    .slice(0, 120);
  const metaDescription = (
    input.recommendedMetaDescription ||
    suggestion?.recommendedMetaDescription ||
    page.metaDescription
  )
    .trim()
    .slice(0, 220);

  const internalLinksToAdd = (
    input.internalLinksToAdd || suggestion?.internalLinkSuggestions || []
  )
    .filter((l) => l.targetRoute.startsWith('/') && l.anchorText.trim().length > 0)
    .slice(0, 5)
    .map((l) => ({
      targetPath: l.targetRoute.trim(),
      anchorText: l.anchorText.trim(),
    }));

  const faqItemsToAdd = (input.faqSuggestions || suggestion?.faqSuggestions || [])
    .filter(Boolean)
    .slice(0, 3)
    .map((q) => ({
      question: q.trim().slice(0, 180),
      answer: 'Complete this FAQ answer with verified WPCarePoint UK information before approving execution.',
    }));

  const seoDraft: AdvisorSeoProposalDraft = {
    routePath: normalizedRoute,
    pageLabel: page.title.split('|')[0].trim().slice(0, 72) || normalizedRoute,
    currentTitle: page.title,
    currentDescription: page.metaDescription,
    metaTitle,
    metaDescription,
    h1Recommendation: (input.h1Recommendation || page.h1).trim().slice(0, 120),
    schemaRecommendation: page.pageType === 'blog' ? 'Article + BreadcrumbList' : 'Service + BreadcrumbList + FAQPage',
    internalLinksToAdd,
    faqItemsToAdd,
    contentOptimizationNote: (
      input.contentOptimizationNote ||
      suggestion?.reasons.join(' ') ||
      `Heuristic improvement recommendation for ${normalizedRoute}.`
    ).slice(0, 800),
  };

  const proposal: AdvisorApprovalProposal = {
    id: `prop-imp-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`,
    kind: 'seo',
    category: 'SEO',
    status: 'pending',
    priority: suggestion?.priority || 'medium',
    potentialImpact: suggestion?.priority === 'critical' || suggestion?.priority === 'high' ? 'High' : 'Medium',
    createdAtIso: nowIso,
    updatedAtIso: nowIso,
    advisedBy: `Content Improvement Engine (${actorLabel})`,
    whyRecommended:
      suggestion?.reasons.join(' ') ||
      `Optimisation queued for ${normalizedRoute} based on internal heuristic checks (not Google ranking factors).`,
    supportingEvidence: [
      `Current heuristic quality score: ${page.qualityAssessment.overallHeuristicScore}/100 (${page.wordCount} words, ${page.internalLinkCount} outbound links, ${page.inboundLinkCount} inbound links).`,
      `Intent: ${page.intent}`,
    ],
    targetKeywords: [page.primaryKeyword, ...page.secondaryKeywords.slice(0, 3)],
    seoDraft,
    approvalHistory: [],
  };
  appendHistoryEntry(proposal, {
    actor: actorLabel,
    action: 'created',
    toStatus: 'pending',
    note: `Queued from Content Strategy improvements for ${normalizedRoute}. Published content remains unchanged until approved & executed.`,
  });
  proposal.dedupeKey = computeProposalDedupeKey(proposal);

  // Check duplicate warning against active proposals
  const duplicate = store.proposals.find(
    (p) =>
      p.status !== 'rejected' &&
      p.status !== 'dismissed' &&
      p.status !== 'completed' &&
      p.dedupeKey === proposal.dedupeKey
  );
  if (duplicate) {
    proposal.duplicateOfId = duplicate.id;
    proposal.duplicateWarning = `An active proposal (${duplicate.id}) already targets ${normalizedRoute}. Review before approving both.`;
  }

  store.proposals = [proposal, ...store.proposals].slice(0, MAX_STORED_PROPOSALS);
  appendActivity(store, {
    actor: actorLabel,
    status: 'success',
    actionType: 'content-improvement-queued',
    relatedProposalId: proposal.id,
    summary: `Queued SEO improvement for ${normalizedRoute} (pending human approval)`,
  });
  writeAdvisorStore(store);

  return { proposal, snapshot: getAiAdvisorStoreSnapshot() };
}

export function queueConversionRecommendationProposal(
  input: {
    recommendationId: string;
    targetRoute: string;
    title: string;
    recommendedChange: string;
    priority?: 'critical' | 'high' | 'medium';
    evidence?: string[];
    aiInterpretation?: string;
    category?: string;
  },
  actorLabel = 'Admin'
): {
  proposal: AdvisorApprovalProposal;
  snapshot: AiAdvisorStoreSnapshot;
} {
  const rawRoute = (input.targetRoute || '/').trim();
  if (!rawRoute.startsWith('/') || rawRoute.startsWith('/69admin') || rawRoute.startsWith('/api')) {
    throw new Error('A valid public targetRoute is required.');
  }
  const cleanTitle = (input.title || '').trim().slice(0, 140);
  if (cleanTitle.length < 4) {
    throw new Error('Recommendation title is required.');
  }
  const cleanChange = (input.recommendedChange || '').trim().slice(0, 900);
  if (cleanChange.length < 8) {
    throw new Error('Recommended change description is required.');
  }

  const store = readAdvisorStore();
  const nowIso = new Date().toISOString();
  const improvementDraft: AdvisorImprovementProposalDraft = {
    area: 'UX & Conversion',
    targetPath: rawRoute,
    action: `${cleanTitle}: ${cleanChange}`.slice(0, 400),
    adminToolHint: rawRoute.startsWith('/services/') ? 'services' : 'overview',
    notes: [
      input.aiInterpretation ? `Interpretation: ${input.aiInterpretation.slice(0, 400)}` : '',
      `Source recommendation: ${input.recommendationId.slice(0, 80)} (${input.category || 'conversion'})`,
      'Requires explicit human approval before any public website edits.',
    ]
      .filter(Boolean)
      .join(' | '),
  };

  const priority =
    input.priority === 'critical' || input.priority === 'high' || input.priority === 'medium'
      ? input.priority
      : 'high';

  const proposal: AdvisorApprovalProposal = {
    id: `prop-conv-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`,
    kind: 'improvement',
    category: 'UX',
    status: 'pending',
    priority,
    potentialImpact: priority === 'critical' || priority === 'high' ? 'High' : 'Medium',
    createdAtIso: nowIso,
    updatedAtIso: nowIso,
    advisedBy: `Conversion Intelligence Engine (${actorLabel})`,
    whyRecommended: `${cleanTitle}. ${input.aiInterpretation || cleanChange}`.slice(0, 600),
    supportingEvidence: Array.isArray(input.evidence)
      ? input.evidence.map((e) => String(e).trim().slice(0, 220)).filter(Boolean).slice(0, 6)
      : [`Target route: ${rawRoute}`],
    targetKeywords: [],
    improvementDraft,
    approvalHistory: [],
  };

  appendHistoryEntry(proposal, {
    actor: actorLabel,
    action: 'created',
    toStatus: 'pending',
    note: `Queued from Conversion Intelligence for ${rawRoute}. No public website files were modified.`,
  });
  proposal.dedupeKey = computeProposalDedupeKey(proposal);

  const duplicate = store.proposals.find(
    (p) =>
      p.status !== 'rejected' &&
      p.status !== 'dismissed' &&
      p.status !== 'completed' &&
      p.dedupeKey === proposal.dedupeKey
  );
  if (duplicate) {
    proposal.duplicateOfId = duplicate.id;
    proposal.duplicateWarning = `An active proposal (${duplicate.id}) already targets this recommendation.`;
  }

  store.proposals = [proposal, ...store.proposals].slice(0, MAX_STORED_PROPOSALS);
  appendActivity(store, {
    actor: actorLabel,
    status: 'success',
    actionType: 'conversion-recommendation-queued',
    relatedProposalId: proposal.id,
    summary: `Queued conversion recommendation "${cleanTitle}" for ${rawRoute} (pending human approval)`,
  });
  writeAdvisorStore(store);

  return { proposal, snapshot: getAiAdvisorStoreSnapshot() };
}

function buildBiEngineInputFromCurrentState(): BiEngineInput {
  const store = readAdvisorStore();
  const ws = getAdminWorkspaceSnapshot();
  const latestReport = store.reports[0] || null;
  const telemetry = getTelemetrySnapshot();
  const builtInSlugsSet = new Set(getBuiltInBlogSlugs(ROOT_DIR));
  const normalizedBase = normalizeAndAnnotateProposals(store.proposals, builtInSlugsSet);
  const normalizedProposals = normalizedBase.map((p) =>
    enrichProposalQuality(p, normalizedBase, latestReport)
  );
  const latestScan = store.liveCompetitorScan ?? store.competitorScanHistory[0] ?? null;
  const prevScan = store.competitorScanHistory.find((s) => s.id !== latestScan?.id) || null;
  const competitorScanDiff = computeCompetitorScanDiff(latestScan, prevScan);
  const keywordIntelligence = buildKeywordIntelligenceSummary({
    ukResearch: store.ukLocalResearch,
    latestReport,
    proposals: normalizedProposals,
    telemetry,
  });
  const annotatedExecutions = annotateRollbackEligibility(
    store.executionHistory.slice(0, MAX_EXECUTION_HISTORY),
    ws.seoPages,
    ws.blogPosts
  );
  const performanceIntelligence = buildSeoPerformanceIntelligence({
    reports: store.reports,
    executions: annotatedExecutions,
    proposals: normalizedProposals,
    seoPages: ws.seoPages,
    keywordIntelligence,
    competitorScanDiff,
    liveCompetitorScan: latestScan,
  });
  const searchConsole = getSearchConsoleState();
  const contentStrategy = buildContentStrategySnapshot({
    rootDir: ROOT_DIR,
    seoPages: ws.seoPages,
    blogPosts: ws.blogPosts,
    faqs: ws.faqs,
    services: ws.services,
    latestReport,
    reportCount: store.reports.length,
    liveCompetitorScan: latestScan,
    competitorHistoryCount: store.competitorScanHistory.length,
    ukLocalResearch: store.ukLocalResearch ?? null,
    ukHistoryCount: store.ukResearchHistory.length,
    searchConsole,
    proposals: normalizedProposals,
    executions: annotatedExecutions,
    briefs: store.contentBriefs || [],
    gapHistory: store.contentGapHistory || [],
    automationConfig: store.automationConfig,
    lastStrategyRefreshIso: store.lastStrategyRefreshIso || null,
  });
  const conversionIntelligence = buildConversionIntelligenceSnapshot({
    rootDir: ROOT_DIR,
    seoPages: ws.seoPages,
    blogPosts: ws.blogPosts,
    services: ws.services,
    leads: ws.leads,
    appointments: ws.appointments,
    telemetry,
    proposals: normalizedProposals,
    contentStrategy,
    ukLocalResearch: store.ukLocalResearch ?? null,
  });

  return {
    leads: ws.leads,
    appointments: ws.appointments,
    auditLogs: ws.auditLogs,
    proposals: normalizedProposals,
    executionHistory: annotatedExecutions,
    activityLog: store.activityLog,
    automationJobs: store.automationJobs,
    performanceIntelligence,
    searchConsole,
    contentStrategy,
    conversionIntelligence,
    liveCompetitorScan: latestScan,
    ukLocalResearch: store.ukLocalResearch ?? null,
    reportHistoryCount: store.reports.length,
    careOperations: getCareBiAggregateMetrics(),
    supportDesk: getSupportBiAggregateMetrics(),
  };
}

export function generateBusinessIntelligenceReport(options: {
  category: BiReportCategory;
  period: BiPeriodPreset;
  startDate?: string;
  endDate?: string;
}): BiReportPayload {
  return generateBiReport(buildBiEngineInputFromCurrentState(), options);
}

export function exportBusinessIntelligenceReportCsv(options: {
  category: BiReportCategory;
  period: BiPeriodPreset;
  startDate?: string;
  endDate?: string;
}): { filename: string; csv: string; report: BiReportPayload } {
  const report = generateBusinessIntelligenceReport(options);
  const { filename, csv } = serializeBiReportToCsv(report);
  return { filename, csv, report };
}

export function getGrowthAnalyticsReport(options: {
  period: BiPeriodPreset;
  startDate?: string;
  endDate?: string;
}): BiGrowthAnalyticsPayload {
  const ws = getAdminWorkspaceSnapshot();
  const telemetry = getTelemetrySnapshot();
  const searchConsole = getSearchConsoleState();
  return buildGrowthAnalytics(
    {
      leads: ws.leads,
      appointments: ws.appointments,
      carebotLeads: getCareBotLeadsForBi(),
      telemetry,
      searchConsole,
    },
    options
  );
}

export function exportGrowthAnalyticsCsv(options: {
  period: BiPeriodPreset;
  startDate?: string;
  endDate?: string;
}): { filename: string; csv: string; report: BiGrowthAnalyticsPayload } {
  const report = getGrowthAnalyticsReport(options);
  const { filename, csv } = serializeGrowthAnalyticsToCsv(report);
  return { filename, csv, report };
}

function mapBiAreaToProposalCategory(
  businessArea: string
): AdvisorApprovalProposal['category'] {
  const lower = businessArea.toLowerCase();
  if (lower.includes('content')) return 'Content';
  if (lower.includes('conversion') || lower.includes('lead') || lower.includes('follow-up')) {
    return 'UX';
  }
  if (lower.includes('automation') || lower.includes('workflow')) {
    return 'Technical SEO';
  }
  return 'SEO';
}

export function queueBusinessRecommendationProposal(
  input: {
    recommendationId: string;
    title: string;
    businessArea: string;
    targetRouteOrModule: string;
    suggestedAction: string;
    priority?: 'critical' | 'high' | 'medium';
    verifiedEvidence?: string[];
    aiInterpretation?: string;
    expectedBenefit?: string;
  },
  actorLabel = 'Admin'
): {
  proposal: AdvisorApprovalProposal;
  snapshot: AiAdvisorStoreSnapshot;
} {
  const cleanId = (input.recommendationId || '').trim().slice(0, 80);
  if (!cleanId) {
    throw new Error('recommendationId is required.');
  }
  const cleanTitle = (input.title || '').trim().slice(0, 140);
  if (cleanTitle.length < 4) {
    throw new Error('Recommendation title is required.');
  }
  const cleanArea = (input.businessArea || 'SEO').trim().slice(0, 60);
  const cleanTarget = (input.targetRouteOrModule || '/').trim().slice(0, 140);
  const cleanAction = (input.suggestedAction || '').trim().slice(0, 900);
  if (cleanAction.length < 6) {
    throw new Error('suggestedAction is required.');
  }

  const store = readAdvisorStore();
  const nowIso = new Date().toISOString();
  const priority =
    input.priority === 'critical' || input.priority === 'high' || input.priority === 'medium'
      ? input.priority
      : 'medium';

  const targetPath = cleanTarget.startsWith('/') ? cleanTarget : '/';
  const lowerArea = cleanArea.toLowerCase();
  const area: AdvisorImprovementProposalDraft['area'] = lowerArea.includes('content')
    ? 'Blog & Content'
    : lowerArea.includes('conversion') || lowerArea.includes('lead') || lowerArea.includes('follow-up')
      ? 'UX & Conversion'
      : lowerArea.includes('automation')
        ? 'Speed & Code'
        : 'Google SEO';
  const adminToolHint: AdvisorImprovementProposalDraft['adminToolHint'] =
    lowerArea.includes('content') || cleanTarget.toLowerCase().includes('blog')
      ? 'guides'
      : lowerArea.includes('seo') || cleanTarget.toLowerCase().includes('gsc')
        ? 'seo'
        : lowerArea.includes('conversion') && targetPath.startsWith('/services/')
          ? 'services'
          : 'overview';

  const improvementDraft: AdvisorImprovementProposalDraft = {
    area,
    targetPath,
    action: `${cleanTitle}: ${cleanAction}`.slice(0, 420),
    adminToolHint,
    notes: [
      `BI source ID: ${cleanId}`,
      `Target module/route: ${cleanTarget}`,
      input.aiInterpretation ? `Interpretation: ${input.aiInterpretation.slice(0, 320)}` : '',
      input.expectedBenefit ? `Potential benefit: ${input.expectedBenefit.slice(0, 220)}` : '',
      'Queued strictly for human review and approval before any execution.',
    ]
      .filter(Boolean)
      .join(' | '),
  };

  const proposal: AdvisorApprovalProposal = {
    id: `prop-bi-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`,
    kind: 'improvement',
    category: mapBiAreaToProposalCategory(cleanArea),
    status: 'pending',
    priority,
    potentialImpact: priority === 'critical' || priority === 'high' ? 'High' : 'Medium',
    createdAtIso: nowIso,
    updatedAtIso: nowIso,
    advisedBy: `Business Intelligence Engine (${actorLabel})`,
    whyRecommended: `${cleanTitle}. ${input.aiInterpretation || cleanAction}`.slice(0, 600),
    supportingEvidence:
      Array.isArray(input.verifiedEvidence) && input.verifiedEvidence.length > 0
        ? input.verifiedEvidence
            .map((e) => String(e).trim().slice(0, 220))
            .filter(Boolean)
            .slice(0, 6)
        : [`Source module: ${cleanTarget}`],
    targetKeywords: [],
    improvementDraft,
    approvalHistory: [],
  };

  appendHistoryEntry(proposal, {
    actor: actorLabel,
    action: 'created',
    toStatus: 'pending',
    note: `Queued from Business Intelligence Centre (${cleanId}). No automated execution occurred.`,
  });
  proposal.dedupeKey = computeProposalDedupeKey(proposal);

  const duplicate = store.proposals.find((p) => {
    if (p.status === 'rejected' || p.status === 'dismissed' || p.status === 'completed') {
      return false;
    }
    const notes = (p.improvementDraft?.notes || '').toLowerCase();
    return notes.includes(cleanId.toLowerCase()) || p.dedupeKey === proposal.dedupeKey;
  });
  if (duplicate) {
    proposal.duplicateOfId = duplicate.id;
    proposal.duplicateWarning = `An active proposal (${duplicate.id}) already tracks "${cleanId}". Review before approving both.`;
  }

  store.proposals = [proposal, ...store.proposals].slice(0, MAX_STORED_PROPOSALS);
  appendActivity(store, {
    actor: actorLabel,
    status: 'success',
    actionType: 'bi-recommendation-queued',
    relatedProposalId: proposal.id,
    summary: `Queued BI recommendation "${cleanTitle}" (${cleanArea}) for human approval`,
  });
  writeAdvisorStore(store);

  return { proposal, snapshot: getAiAdvisorStoreSnapshot() };
}

export function queueCareRecommendationProposal(
  input: {
    recommendationId: string;
    title: string;
    websiteName: string;
    category: string;
    suggestedAction: string;
    priority?: 'critical' | 'high' | 'medium';
    verifiedEvidence?: string[];
    aiInterpretation?: string;
  },
  actorLabel = 'Admin'
): {
  proposal: AdvisorApprovalProposal;
  snapshot: AiAdvisorStoreSnapshot;
} {
  const cleanId = (input.recommendationId || '').trim().slice(0, 80);
  if (!cleanId) throw new Error('recommendationId is required.');
  const cleanTitle = (input.title || '').trim().slice(0, 140);
  if (cleanTitle.length < 4) throw new Error('Recommendation title is required.');
  const cleanAction = (input.suggestedAction || '').trim().slice(0, 900);
  if (cleanAction.length < 6) throw new Error('suggestedAction is required.');
  const cleanWebsite = (input.websiteName || 'Care Operations').trim().slice(0, 100);
  const priority =
    input.priority === 'critical' || input.priority === 'high' || input.priority === 'medium'
      ? input.priority
      : 'medium';

  const store = readAdvisorStore();
  const nowIso = new Date().toISOString();
  const improvementDraft: AdvisorImprovementProposalDraft = {
    area: 'Speed & Code',
    targetPath: '/',
    action: `[Care & Maintenance — ${cleanWebsite}] ${cleanTitle}: ${cleanAction}`.slice(0, 420),
    adminToolHint: 'overview',
    notes: [
      `Care source ID: ${cleanId}`,
      `Category: ${(input.category || 'maintenance').slice(0, 40)}`,
      input.aiInterpretation ? `Interpretation: ${input.aiInterpretation.slice(0, 320)}` : '',
      'Queued strictly for human review and manual execution. Zero automated WordPress changes will occur.',
    ]
      .filter(Boolean)
      .join(' | '),
  };

  const proposal: AdvisorApprovalProposal = {
    id: `prop-care-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`,
    kind: 'improvement',
    category: input.category === 'security' ? 'Technical SEO' : 'SEO',
    status: 'pending',
    priority,
    potentialImpact: priority === 'critical' || priority === 'high' ? 'High' : 'Medium',
    createdAtIso: nowIso,
    updatedAtIso: nowIso,
    advisedBy: `Care & Maintenance AI (${actorLabel})`,
    whyRecommended: `${cleanTitle}. ${input.aiInterpretation || cleanAction}`.slice(0, 600),
    supportingEvidence:
      Array.isArray(input.verifiedEvidence) && input.verifiedEvidence.length > 0
        ? input.verifiedEvidence.map((v) => String(v).trim().slice(0, 220)).filter(Boolean).slice(0, 6)
        : [`Website: ${cleanWebsite}`],
    targetKeywords: [],
    improvementDraft,
    approvalHistory: [],
  };

  appendHistoryEntry(proposal, {
    actor: actorLabel,
    action: 'created',
    toStatus: 'pending',
    note: `Queued from Care & Maintenance Operations (${cleanId}). Human review required; zero automatic changes to client sites.`,
  });
  proposal.dedupeKey = computeProposalDedupeKey(proposal);

  const duplicate = store.proposals.find((p) => {
    if (p.status === 'rejected' || p.status === 'dismissed' || p.status === 'completed') {
      return false;
    }
    return (p.improvementDraft?.notes || '').toLowerCase().includes(cleanId.toLowerCase());
  });
  if (duplicate) {
    proposal.duplicateOfId = duplicate.id;
    proposal.duplicateWarning = `An active proposal (${duplicate.id}) already tracks "${cleanId}".`;
  }

  store.proposals = [proposal, ...store.proposals].slice(0, MAX_STORED_PROPOSALS);
  appendActivity(store, {
    actor: actorLabel,
    status: 'success',
    actionType: 'care-recommendation-queued',
    relatedProposalId: proposal.id,
    summary: `Queued Care & Maintenance recommendation "${cleanTitle}" for human approval`,
  });
  writeAdvisorStore(store);

  return { proposal, snapshot: getAiAdvisorStoreSnapshot() };
}

export function queueSupportRecommendationProposal(
  input: {
    recommendationId: string;
    title: string;
    kind: string;
    suggestedNextAction: string;
    priority?: 'critical' | 'high' | 'medium';
    verifiedEvidence?: string[];
    aiInterpretation?: string;
    ticketId?: string | null;
  },
  actorLabel = 'Admin'
): {
  proposal: AdvisorApprovalProposal;
  snapshot: AiAdvisorStoreSnapshot;
} {
  const cleanId = (input.recommendationId || '').trim().slice(0, 80);
  if (!cleanId) throw new Error('recommendationId is required.');
  const cleanTitle = (input.title || '').trim().slice(0, 140);
  if (cleanTitle.length < 4) throw new Error('Recommendation title is required.');
  const cleanAction = (input.suggestedNextAction || '').trim().slice(0, 900);
  if (cleanAction.length < 6) throw new Error('suggestedNextAction is required.');
  const priority =
    input.priority === 'critical' || input.priority === 'high' || input.priority === 'medium'
      ? input.priority
      : 'medium';

  const store = readAdvisorStore();
  const nowIso = new Date().toISOString();
  const improvementDraft: AdvisorImprovementProposalDraft = {
    area: 'UX & Conversion',
    targetPath: '/',
    action: `[Support Desk${input.ticketId ? ` — ${input.ticketId}` : ''}] ${cleanTitle}: ${cleanAction}`.slice(0, 420),
    adminToolHint: 'overview',
    notes: [
      `Support source ID: ${cleanId}`,
      `Kind: ${(input.kind || 'support').slice(0, 40)}`,
      input.aiInterpretation ? `Interpretation: ${input.aiInterpretation.slice(0, 320)}` : '',
      'Queued strictly for human review. Zero automated ticket closures, priority edits, client emails, or WordPress changes.',
    ]
      .filter(Boolean)
      .join(' | '),
  };

  const proposal: AdvisorApprovalProposal = {
    id: `prop-sup-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`,
    kind: 'improvement',
    category: 'Technical SEO',
    status: 'pending',
    priority,
    potentialImpact: priority === 'critical' || priority === 'high' ? 'High' : 'Medium',
    createdAtIso: nowIso,
    updatedAtIso: nowIso,
    advisedBy: `Support Desk AI (${actorLabel})`,
    whyRecommended: `${cleanTitle}. ${input.aiInterpretation || cleanAction}`.slice(0, 600),
    supportingEvidence:
      Array.isArray(input.verifiedEvidence) && input.verifiedEvidence.length > 0
        ? input.verifiedEvidence.map((v) => String(v).trim().slice(0, 220)).filter(Boolean).slice(0, 6)
        : [`Source: Support Desk (${cleanId})`],
    targetKeywords: [],
    improvementDraft,
    approvalHistory: [],
  };

  appendHistoryEntry(proposal, {
    actor: actorLabel,
    action: 'created',
    toStatus: 'pending',
    note: `Queued from Support Desk (${cleanId}). Human review required; zero automatic ticket or site changes.`,
  });
  proposal.dedupeKey = computeProposalDedupeKey(proposal);

  const duplicate = store.proposals.find((p) => {
    if (p.status === 'rejected' || p.status === 'dismissed' || p.status === 'completed') {
      return false;
    }
    return (p.improvementDraft?.notes || '').toLowerCase().includes(cleanId.toLowerCase());
  });
  if (duplicate) {
    proposal.duplicateOfId = duplicate.id;
    proposal.duplicateWarning = `An active proposal (${duplicate.id}) already tracks "${cleanId}".`;
  }

  store.proposals = [proposal, ...store.proposals].slice(0, MAX_STORED_PROPOSALS);
  appendActivity(store, {
    actor: actorLabel,
    status: 'success',
    actionType: 'support-recommendation-queued',
    relatedProposalId: proposal.id,
    summary: `Queued Support Desk recommendation "${cleanTitle}" for human approval`,
  });
  writeAdvisorStore(store);

  return { proposal, snapshot: getAiAdvisorStoreSnapshot() };
}

export function getPlatformModelNames(): { primaryModelName: string; fallbackModelName: string } {
  return {
    primaryModelName: FAST_ADVISOR_MODEL,
    fallbackModelName: ADVISOR_MODEL,
  };
}

export async function runPlatformGeminiSynthesis(params: {
  systemInstruction: string;
  input: string;
  responseSchema?: Record<string, unknown>;
}): Promise<{ text: string; modelUsed: string; tokensUsed: number | null }> {
  const ai = createAdvisorAiClient();
  const res = await runResilientAdvisorInteraction(ai, {
    systemInstruction: params.systemInstruction,
    input: params.input,
    responseSchema: params.responseSchema,
  });
  return {
    text: params.responseSchema ? extractJsonPayload(res.text) : res.text,
    modelUsed: res.modelUsed,
    tokensUsed: null,
  };
}

export function queuePlatformRecommendationProposal(
  input: {
    sourceRef: string;
    title: string;
    summary: string;
    recommendedAction: string;
    priority?: 'critical' | 'high' | 'medium';
    evidence?: string[];
    specialistRole?: string;
    category?: 'Technical SEO' | 'Content Strategy' | 'UX & Conversion';
  },
  actorLabel = 'Admin'
): { proposal: AdvisorApprovalProposal; snapshot: AiAdvisorStoreSnapshot } {
  const cleanSourceRef = (input.sourceRef || '').trim().slice(0, 120);
  if (!cleanSourceRef) throw new Error('sourceRef is required.');
  const cleanTitle = (input.title || '').trim().slice(0, 140);
  if (cleanTitle.length < 4) throw new Error('Recommendation title is required.');
  const cleanAction = (input.recommendedAction || '').trim().slice(0, 900);
  if (cleanAction.length < 6) throw new Error('recommendedAction is required.');
  const priority =
    input.priority === 'critical' || input.priority === 'high' || input.priority === 'medium'
      ? input.priority
      : 'medium';

  const store = readAdvisorStore();
  const nowIso = new Date().toISOString();
  const improvementDraft: AdvisorImprovementProposalDraft = {
    area: input.category === 'Content Strategy' ? 'Blog & Content' : 'UX & Conversion',
    targetPath: '/',
    action: `[AI Intelligence Hub — ${cleanSourceRef}] ${cleanTitle}: ${cleanAction}`.slice(0, 420),
    adminToolHint: 'overview',
    notes: [
      `Platform source: ${cleanSourceRef}`,
      input.specialistRole ? `Specialist: ${input.specialistRole.slice(0, 40)}` : '',
      input.summary ? `Summary: ${input.summary.slice(0, 260)}` : '',
      'Queued strictly for human review. Zero automated website, ticket, email, or WhatsApp changes.',
    ]
      .filter(Boolean)
      .join(' | '),
  };

  const proposal: AdvisorApprovalProposal = {
    id: `prop-plat-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`,
    kind: 'improvement',
    category: input.category === 'Content Strategy' ? 'Content' : input.category === 'UX & Conversion' ? 'UX' : 'Technical SEO',
    status: 'pending',
    priority,
    potentialImpact: priority === 'critical' || priority === 'high' ? 'High' : 'Medium',
    createdAtIso: nowIso,
    updatedAtIso: nowIso,
    advisedBy: `AI Intelligence Hub (${actorLabel})`,
    whyRecommended: `${cleanTitle}. ${input.summary || cleanAction}`.slice(0, 600),
    supportingEvidence:
      Array.isArray(input.evidence) && input.evidence.length > 0
        ? input.evidence.map((v) => String(v).trim().slice(0, 240)).filter(Boolean).slice(0, 8)
        : [`Source: ${cleanSourceRef}`],
    targetKeywords: [],
    improvementDraft,
    approvalHistory: [],
  };

  appendHistoryEntry(proposal, {
    actor: actorLabel,
    action: 'created',
    toStatus: 'pending',
    note: `Queued from AI Intelligence Hub (${cleanSourceRef}). Human approval required.`,
  });
  proposal.dedupeKey = computeProposalDedupeKey(proposal);

  const duplicate = store.proposals.find((p) => {
    if (p.status === 'rejected' || p.status === 'dismissed' || p.status === 'completed') {
      return false;
    }
    return (p.improvementDraft?.notes || '').toLowerCase().includes(cleanSourceRef.toLowerCase());
  });
  if (duplicate) {
    proposal.duplicateOfId = duplicate.id;
    proposal.duplicateWarning = `An active proposal (${duplicate.id}) already tracks "${cleanSourceRef}".`;
  }

  store.proposals = [proposal, ...store.proposals].slice(0, MAX_STORED_PROPOSALS);
  appendActivity(store, {
    actor: actorLabel,
    status: 'success',
    actionType: 'platform-recommendation-queued',
    relatedProposalId: proposal.id,
    summary: `Queued Intelligence Hub recommendation "${cleanTitle}" for human approval`,
  });
  writeAdvisorStore(store);

  return { proposal, snapshot: getAiAdvisorStoreSnapshot() };
}

export function validateCompetitorPublicUrl(rawUrl: string): string {
  return validateAndNormalizeAuditUrl(rawUrl).toString();
}

export function probePythonEngineStatus(): {
  pythonAvailable: boolean;
  pythonVersion: string | null;
  pythonEnginePath: string;
  pythonError: string | null;
  cppScorerSourcePresent: boolean;
  cppScorerCompiled: boolean;
  lastCheckedIso: string;
} {
  const cppSrc = path.join(__dirname, 'cpp_scorer.cpp');
  const cppBin = path.join(ROOT_DIR, 'server', '.cache', 'wpc_scorer');
  const checkedAt = new Date().toISOString();
  try {
    if (!fs.existsSync(PYTHON_AGENT_PATH)) {
      return {
        pythonAvailable: false,
        pythonVersion: null,
        pythonEnginePath: 'server/advisor/seo_agent.py',
        pythonError: 'Python SEO engine script is missing.',
        cppScorerSourcePresent: fs.existsSync(cppSrc),
        cppScorerCompiled: fs.existsSync(cppBin),
        lastCheckedIso: checkedAt,
      };
    }
    const out = execFileSync('python3', ['--version'], {
      timeout: 3000,
      encoding: 'utf-8',
      stdio: ['ignore', 'pipe', 'pipe'],
    }).trim();
    return {
      pythonAvailable: true,
      pythonVersion: out || 'Python 3',
      pythonEnginePath: 'server/advisor/seo_agent.py',
      pythonError: null,
      cppScorerSourcePresent: fs.existsSync(cppSrc),
      cppScorerCompiled: fs.existsSync(cppBin),
      lastCheckedIso: checkedAt,
    };
  } catch (err) {
    return {
      pythonAvailable: false,
      pythonVersion: null,
      pythonEnginePath: 'server/advisor/seo_agent.py',
      pythonError: err instanceof Error ? err.message : 'python3 runtime unavailable',
      cppScorerSourcePresent: fs.existsSync(cppSrc),
      cppScorerCompiled: fs.existsSync(cppBin),
      lastCheckedIso: checkedAt,
    };
  }
}

export async function runDeepPythonSiteIntelligence(options?: {
  includeCompetitors?: boolean;
}): Promise<Record<string, unknown>> {
  const { ukDateKey } = getUkDateAndTime();
  const { pages, aiInfra } = collectOwnSitePages();
  const telemetrySummary = getTelemetrySnapshot();
  const store = readAdvisorStore();
  let competitors: CompetitorFetchResult[] = [];

  if (options?.includeCompetitors !== false) {
    const urls = (store.competitorWatchlist || []).slice(0, MAX_WATCHLIST_COMPETITORS);
    competitors = await Promise.all(
      urls.map((u) => fetchSafePublicCompetitorHtml(u))
    );
  }

  const analyzed = await runPythonQuantitativeAnalyzer({
    ukDate: ukDateKey,
    pages,
    competitors,
    telemetrySummary,
    aiInfra,
    mode: 'deep_operations',
  });

  if (!analyzed.deepOperations) {
    throw new Error('Python SEO intelligence engine did not return deepOperations output.');
  }
  return analyzed.deepOperations;
}
