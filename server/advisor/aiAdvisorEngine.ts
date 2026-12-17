import { GoogleGenAI } from '@google/genai';
import { execFile } from 'node:child_process';
import crypto from 'node:crypto';
import dns from 'node:dns';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CORE_PROTECTED_ROUTES } from '../../src/lib/coreProtectedRoutes.ts';
import type {
  AdvisorAskTurn,
  AiAdvisorStoreSnapshot,
  CompetitorGapInsight,
  DailyAiAdvisorReport,
  GroundedSourceLink,
  LiveCompetitorScanReport,
  QuantitativeEngineAudit,
  RegionalSearchQueryEntry,
  TargetSeoStructureBlueprint,
  UkLocalKeywordResearchReport,
  UkRegionFocus,
} from '../../src/types/aiAdvisor.ts';
import { getAdminWorkspaceSnapshot } from '../admin/workspaceStore.ts';
import {
  isPrivateOrReservedIp,
  validateAndNormalizeAuditUrl,
} from '../audit/cwvSeoAudit.ts';
import { hasGeminiApiKey } from '../carebot/geminiClient.ts';
import { getTelemetrySnapshot } from './telemetryStore.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '../..');
const CACHE_DIR = path.resolve(__dirname, '../.cache');
const ADVISOR_STORE_FILE = path.join(CACHE_DIR, 'ai-advisor-store.json');
const PYTHON_AGENT_PATH = path.join(__dirname, 'seo_agent.py');

const ADVISOR_MODEL = 'gemini-4-hydrogen';
const MAX_WATCHLIST_COMPETITORS = 8;
const MAX_STORED_REPORTS = 14;
const MAX_ASK_HISTORY = 20;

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
  ukLocalResearch: UkLocalKeywordResearchReport | null;
}

let cachedStore: PersistedAdvisorStore | null = null;
let activeAuditPromise: Promise<DailyAiAdvisorReport> | null = null;
let activeCompetitorScanPromise: Promise<LiveCompetitorScanReport> | null = null;
let activeUkResearchPromise: Promise<UkLocalKeywordResearchReport> | null = null;

function defaultWatchlist(): string[] {
  return PRESET_UK_WP_COMPETITORS.slice(0, 4);
}

function emptyStore(): PersistedAdvisorStore {
  return {
    competitorWatchlist: defaultWatchlist(),
    dailyAutoEnabled: true,
    reports: [],
    askHistory: [],
    liveCompetitorScan: null,
    ukLocalResearch: null,
  };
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
    cachedStore = {
      competitorWatchlist:
        Array.isArray(raw.competitorWatchlist) && raw.competitorWatchlist.length > 0
          ? raw.competitorWatchlist.slice(0, MAX_WATCHLIST_COMPETITORS)
          : defaultWatchlist(),
      dailyAutoEnabled:
        typeof raw.dailyAutoEnabled === 'boolean' ? raw.dailyAutoEnabled : true,
      reports: Array.isArray(raw.reports) ? raw.reports.slice(0, MAX_STORED_REPORTS) : [],
      askHistory: Array.isArray(raw.askHistory)
        ? raw.askHistory.slice(0, MAX_ASK_HISTORY)
        : [],
      liveCompetitorScan: raw.liveCompetitorScan ?? null,
      ukLocalResearch: raw.ukLocalResearch ?? null,
    };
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
    fs.writeFileSync(ADVISOR_STORE_FILE, JSON.stringify(next, null, 2), {
      mode: 0o600,
    });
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
      'GEMINI_API_KEY is not configured. Add it in Settings > Secrets to enable Gemini 4 live research and AI Advisor synthesis.'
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
        blogFallbackByRoute.set(routePath, {
          title: (titleMatch?.[1] || slug).replace(/^["']|["']$/g, '').trim(),
          description: (descMatch?.[1] || '').replace(/^["']|["']$/g, '').trim(),
          h2s: h2Matches,
          text: md.slice(0, 12000),
        });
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

    const blogMeta = blogFallbackByRoute.get(routePath);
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
}): Promise<QuantitativeEngineAudit> {
  const payload = {
    rootDir: ROOT_DIR,
    ukDate: input.ukDate,
    sitePages: input.pages,
    competitors: input.competitors,
    telemetry: input.telemetrySummary,
    aiInfra: input.aiInfra,
  };

  const child = await new Promise<string>((resolve, reject) => {
    const proc = execFile(
      'python3',
      [PYTHON_AGENT_PATH],
      { maxBuffer: 8 * 1024 * 1024, timeout: 25_000 },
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

  return JSON.parse(child) as QuantitativeEngineAudit;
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

      // Stage 1: Live Google Search Grounding for TODAY's UK demand, problems & top competitor landscape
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

      const researchInteraction = await ai.interactions.create({
        model: ADVISOR_MODEL,
        input: searchPrompt,
        tools: [{ type: 'google_search' }],
        store: false,
      });

      const groundedResearchText =
        researchInteraction.output_text ||
        (researchInteraction.steps ?? [])
          .filter((s) => s.type === 'model_output')
          .flatMap((s) => s.content ?? [])
          .filter((b): b is { type: 'text'; text: string } => b.type === 'text')
          .map((b) => b.text)
          .join('\n');

      const citations = extractCitationsFromInteraction(researchInteraction as never);

      // Stage 2: Structured 5-Persona Executive Synthesis
      const workspaceSnapshot = getAdminWorkspaceSnapshot();
      const synthInput = {
        ukTimestampLabel,
        ukDateKey,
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
        liveGoogleSearchFindings: groundedResearchText.slice(0, 9000),
      };

      const synthInteraction = await ai.interactions.create({
        model: ADVISOR_MODEL,
        system_instruction:
          'You are an elite 5-in-1 advisory council for WPCarePoint UK (wpcarepoint.co.uk, based in Nutfield, Surrey RH1 4HW): (1) Experience Marketer, (2) UK Market & Behaviour Researcher, (3) SEO & AI/LLM Search Expert (Google, Bing, ChatGPT, Perplexity, Gemini, Claude), (4) Senior Full-Stack Developer, and (5) Senior Business Mentor. Use British English (en-GB). Ground every recommendation strictly in the real telemetry, Python/C++ audit numbers, competitor structure matrix, and live Google Search findings provided. Never invent fake client numbers or fake SLAs; suggest actionable, high-ROI improvements.',
        input: `Synthesise today's (${ukTimestampLabel}) full-site audit & growth briefing from this verified telemetry + live UK search data:\n${JSON.stringify(synthInput)}`,
        generation_config: { thinking_level: 'medium' },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: DAILY_SYNTHESIS_SCHEMA,
        },
        store: false,
      });

      const rawJson = (synthInteraction.output_text || '').trim();
      const parsed = JSON.parse(rawJson) as Omit<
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
      >;

      const report: DailyAiAdvisorReport = {
        id: reportId,
        ukDateKey,
        generatedAtIso: new Date().toISOString(),
        ukTimestampLabel,
        triggerType,
        geminiStatus: 'connected',
        modelUsed: `${ADVISOR_MODEL} + ${quantitative.enginesUsed.python} + ${quantitative.enginesUsed.cpp}`,
        quantitative,
        citations,
        ...parsed,
      };
      persistReport(store, report);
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
  writeAdvisorStore(store);
}

export function getAiAdvisorStoreSnapshot(): AiAdvisorStoreSnapshot {
  const store = readAdvisorStore();
  const latestReport = store.reports[0] || null;
  return {
    competitorWatchlist: store.competitorWatchlist,
    dailyAutoEnabled: store.dailyAutoEnabled,
    latestReport,
    liveCompetitorScan: store.liveCompetitorScan ?? null,
    ukLocalResearch: store.ukLocalResearch ?? null,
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
    geminiConfigured: hasGeminiApiKey(),
    telemetry: getTelemetrySnapshot(),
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

export async function runLiveCompetitorTrackingScan(): Promise<LiveCompetitorScanReport> {
  if (activeCompetitorScanPromise) {
    return activeCompetitorScanPromise;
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
      store.liveCompetitorScan = scanReport;
      writeAdvisorStore(store);
      return scanReport;
    }

    try {
      const ai = createAdvisorAiClient();
      const compactCompetitors = quantitative.competitors.map((c) => ({
        url: c.url,
        reachable: c.reachable,
        title: c.title,
        metaDescription: c.metaDescription,
        h1: c.h1,
        h2: c.h2.slice(0, 10),
        schemaTypes: c.schemaTypes,
        schemaDetails: (c.schemaDetails || []).slice(0, 6),
        contentSignals: c.contentSignals,
        topKeywords: (c.topKeywords || []).slice(0, 8),
        wordCount: c.wordCount,
        aiExtractabilityScore: c.aiExtractabilityScore,
      }));

      const searchPrompt = [
        `Today in the UK is ${ukTimestampLabel} (${ukDateKey}).`,
        `Evaluate these UK WordPress agency competitors we track for WPCarePoint UK (wpcarepoint.co.uk): ${watchlist.join(', ')}.`,
        'Research their current positioning, core commercial landing pages, UK pricing/retainer framing, content marketing funnels, and Schema.org strategies ranking in UK Google Search right now.',
        'Also note what other leading UK WordPress agencies (Surrey, London, UK national) emphasise to win high-value WordPress care plans, WooCommerce speed, and white-label retainers today.',
      ].join('\n');

      const searchInteraction = await ai.interactions.create({
        model: ADVISOR_MODEL,
        input: searchPrompt,
        tools: [{ type: 'google_search' }],
        store: false,
      });

      const groundedText =
        searchInteraction.output_text ||
        (searchInteraction.steps ?? [])
          .filter((s) => s.type === 'model_output')
          .flatMap((s) => s.content ?? [])
          .filter((b): b is { type: 'text'; text: string } => b.type === 'text')
          .map((b) => b.text)
          .join('\n');

      const citations = extractCitationsFromInteraction(searchInteraction as never);

      const synthInteraction = await ai.interactions.create({
        model: ADVISOR_MODEL,
        system_instruction:
          'You are WPCarePoint UK’s Competitive SEO & Schema Strategist (Nutfield, Surrey RH1 4HW). Use British English. Synthesise competitor strengths, Schema.org weaknesses, content strategy patterns, and exact counter-moves grounded strictly in the provided HTML/C++/Python inspection data and live Google Search research.',
        input: JSON.stringify({
          ukTimestampLabel,
          wpcOwnVsCompetitorCosine: quantitative.ownVsCompetitorCosine,
          keywordGapMatrix: keywordGapMatrix.slice(0, 12),
          competitorsInspected: compactCompetitors,
          liveSearchNotes: groundedText.slice(0, 8000),
        }),
        generation_config: { thinking_level: 'medium' },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: COMPETITOR_SCAN_SCHEMA,
        },
        store: false,
      });

      const parsed = JSON.parse((synthInteraction.output_text || '').trim()) as {
        strategicBreakdowns: CompetitorGapInsight[];
        schemaPatternsSummary: string[];
        contentStrategyTakeaways: string[];
      };

      const scanReport: LiveCompetitorScanReport = {
        id: scanId,
        scannedAtIso: new Date().toISOString(),
        ukTimestampLabel,
        geminiStatus: 'connected',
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
        citations,
      };
      store.liveCompetitorScan = scanReport;
      writeAdvisorStore(store);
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
      store.liveCompetitorScan = scanReport;
      writeAdvisorStore(store);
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
  rawSeedTopic = ''
): Promise<UkLocalKeywordResearchReport> {
  if (activeUkResearchPromise) {
    return activeUkResearchPromise;
  }

  activeUkResearchPromise = (async () => {
    const store = readAdvisorStore();
    const { ukDateKey, ukTimestampLabel } = getUkDateAndTime();
    const telemetrySummary = getTelemetrySnapshot();
    const { pages, aiInfra } = collectOwnSitePages();
    const seedTopic = rawSeedTopic.trim().slice(0, 160);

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
      store.ukLocalResearch = report;
      writeAdvisorStore(store);
      return report;
    }

    try {
      const ai = createAdvisorAiClient();
      const searchPrompt = [
        `Today in the UK is ${ukTimestampLabel} (${ukDateKey}).`,
        `Seasonal commercial context: ${quantitative.temporalContext.seasonalWindow}.`,
        `Region focus: ${regionFocus} (anchoring WPCarePoint UK in Nutfield, Redhill, Reigate, Guildford, Woking, Surrey RH1 4HW, London & wider England).`,
        seedTopic
          ? `Specific topic/service focus from owner: "${seedTopic}".`
          : 'Core services: WordPress Care Plans, WooCommerce development, Core Web Vitals speed optimisation, WordPress malware recovery, AI search optimisation, and White-Label UK agency support.',
        'Research CURRENT regional UK search queries, local buyer pain points in Surrey/South East & England right now, seasonal demand triggers across England, and exact on-page SEO + LocalBusiness/Service/FAQPage Schema structures winning top Google UK & AI Overviews rankings today.',
      ].join('\n');

      const searchInteraction = await ai.interactions.create({
        model: ADVISOR_MODEL,
        input: searchPrompt,
        tools: [{ type: 'google_search' }],
        store: false,
      });

      const groundedText =
        searchInteraction.output_text ||
        (searchInteraction.steps ?? [])
          .filter((s) => s.type === 'model_output')
          .flatMap((s) => s.content ?? [])
          .filter((b): b is { type: 'text'; text: string } => b.type === 'text')
          .map((b) => b.text)
          .join('\n');

      const citations = extractCitationsFromInteraction(searchInteraction as never);

      const synthInteraction = await ai.interactions.create({
        model: ADVISOR_MODEL,
        system_instruction:
          'You are a Senior UK Local SEO & Search Demand Strategist for WPCarePoint UK (Nutfield, Surrey RH1 4HW; wpcarepoint.co.uk). Use British English (en-GB). Produce actionable regional UK & Surrey keyword intelligence, England/Surrey seasonal buyer demand insights, and concrete target SEO & Schema blueprints mapped strictly to WPCarePoint’s real routes.',
        input: JSON.stringify({
          ukTimestampLabel,
          regionFocus,
          seedTopic: seedTopic || 'Full UK & Surrey WordPress & WooCommerce demand',
          seasonalContext: quantitative.temporalContext.seasonalWindow,
          ukLocalReadinessScore,
          weakestLocalRoutes: routeReadinessMatrix.slice(0, 10),
          liveGoogleSearchResearch: groundedText.slice(0, 8500),
        }),
        generation_config: { thinking_level: 'medium' },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: UK_RESEARCH_SCHEMA,
        },
        store: false,
      });

      const parsed = JSON.parse((synthInteraction.output_text || '').trim()) as {
        executiveOverview: string;
        seasonalDemandEnglandSurrey: UkLocalKeywordResearchReport['seasonalDemandEnglandSurrey'];
        regionalSearchQueries: RegionalSearchQueryEntry[];
        targetSeoStructures: TargetSeoStructureBlueprint[];
      };

      const report: UkLocalKeywordResearchReport = {
        id: researchId,
        generatedAtIso: new Date().toISOString(),
        ukTimestampLabel,
        regionFocus,
        seedTopic,
        geminiStatus: 'connected',
        enginesUsed: quantitative.enginesUsed,
        ukLocalReadinessScore,
        surreyMentionCount,
        ukEntityMentionCount,
        seasonalContextLabel: quantitative.temporalContext.seasonalWindow,
        executiveOverview: parsed.executiveOverview,
        seasonalDemandEnglandSurrey: parsed.seasonalDemandEnglandSurrey || [],
        regionalSearchQueries: parsed.regionalSearchQueries || [],
        targetSeoStructures:
          Array.isArray(parsed.targetSeoStructures) && parsed.targetSeoStructures.length > 0
            ? parsed.targetSeoStructures
            : baselineStructures,
        routeReadinessMatrix,
        citations,
      };
      store.ukLocalResearch = report;
      writeAdvisorStore(store);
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
      store.ukLocalResearch = report;
      writeAdvisorStore(store);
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
  }
  if (typeof input.dailyAutoEnabled === 'boolean') {
    store.dailyAutoEnabled = input.dailyAutoEnabled;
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

  const ai = createAdvisorAiClient();

  const contextBlock = JSON.stringify({
    site: 'https://wpcarepoint.co.uk/',
    ukDateTime: `${ukTimestampLabel} (${ukDateKey})`,
    targetKeywords: Array.isArray(targetKeywords) ? targetKeywords.slice(0, 10) : [],
    latestScores: latest?.quantitative.scores || null,
    weakestPages: latest?.quantitative.weakestPages.slice(0, 4) || [],
    competitorWatchlist: store.competitorWatchlist,
    visitorTelemetry: telemetry,
  });

  const interaction = await ai.interactions.create({
    model: ADVISOR_MODEL,
    system_instruction:
      'You are WPCarePoint UK’s 5-in-1 AI Growth Council (Experience Marketer, UK Researcher, SEO & AI/LLM Search Expert, Senior Developer, Senior Business Mentor). Write crisp, actionable British English answers tailored to ranking across Google Search, Bing, ChatGPT Search, Perplexity, Gemini, and Claude. At the end of your reply, include an exact section headed "## Multi-Engine Checklist" with concise bullet points formatted as `- Engine: Specific Action` (covering Google Search, Bing, ChatGPT Search, Perplexity, Gemini AI Overviews, and Claude).',
    input: `Site Context & Real Telemetry:\n${contextBlock}\n\nOwner Question:\n${question}`,
    tools: [{ type: 'google_search' }],
    store: false,
  });

  const answerText =
    interaction.output_text ||
    (interaction.steps ?? [])
      .filter((s) => s.type === 'model_output')
      .flatMap((s) => s.content ?? [])
      .filter((b): b is { type: 'text'; text: string } => b.type === 'text')
      .map((b) => b.text)
      .join('\n') ||
    '';

  if (!answerText.trim()) {
    throw new Error('Gemini returned an empty advisory response. Please retry.');
  }

  const citations = extractCitationsFromInteraction(interaction as never);

  const checklist: Array<{ engine: string; tactic: string }> = [];
  const checklistSection = answerText.split(/##\s*Multi-Engine Checklist/i)[1] || '';
  for (const line of checklistSection.split('\n')) {
    const m = line.match(/^[-*]\s*\*?\*?([^:*]+)\*?\*?:\s*(.+)$/);
    if (m) {
      checklist.push({ engine: m[1].trim(), tactic: m[2].trim() });
    }
  }

  const turn: AdvisorAskTurn = {
    id: `ask-${Date.now()}-${crypto.randomUUID().slice(0, 6)}`,
    createdAtIso: new Date().toISOString(),
    question,
    answerMarkdown: answerText.trim(),
    multiEngineChecklist: checklist.slice(0, 8),
    citations,
  };

  store.askHistory = [turn, ...store.askHistory].slice(0, MAX_ASK_HISTORY);
  writeAdvisorStore(store);
  return turn;
}

export function startDailyAdvisorScheduler(): void {
  const checkAndRunDaily = () => {
    const store = readAdvisorStore();
    if (!store.dailyAutoEnabled || !hasGeminiApiKey()) return;
    const { ukDateKey } = getUkDateAndTime();
    const alreadyRanToday = store.reports.some(
      (r) => r.ukDateKey === ukDateKey && r.geminiStatus === 'connected'
    );
    if (!alreadyRanToday && !activeAuditPromise) {
      void runDailyAiAdvisorAudit('daily-auto').catch(() => {});
    }
  };

  // Run once shortly after boot (non-blocking) and re-check every 6 hours for new UK day
  const bootTimer = setTimeout(checkAndRunDaily, 25_000);
  bootTimer.unref?.();
  const intervalTimer = setInterval(checkAndRunDaily, 6 * 60 * 60 * 1000);
  intervalTimer.unref?.();
}
