import crypto from 'node:crypto';
import dns from 'node:dns';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { generateEmbeddings, hasGeminiApiKey } from './geminiClient.ts';
import { REGIONAL_CONFIGS } from './regions.ts';
import { sanitiseKnowledgeText, sanitizePublicUrl } from './security.ts';
import type {
  CareBotAdminOverview,
  CareBotLeadRecord,
  CareBotStatusResponse,
  KnowledgeChunk,
  KnowledgeDocument,
  KnowledgeSourceId,
  KnowledgeSourceState,
  RegionCode,
  SyncJobRecord,
} from './types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '../..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');
const CACHE_DIR = path.resolve(__dirname, '.cache');
const INDEX_CACHE_FILE = path.join(CACHE_DIR, 'knowledge-index.json');
const EMBEDDING_MODEL = 'gemini-embedding-2';
export const SCHEDULED_SYNC_INTERVAL_MS = 15 * 60 * 1000;

interface PersistedKnowledgeStore {
  version: number;
  lastSyncedAt: string | null;
  sources: Record<KnowledgeSourceId, KnowledgeSourceState>;
  excludedPaths: string[];
  documents: KnowledgeDocument[];
  chunks: KnowledgeChunk[];
  webhookDocuments: KnowledgeDocument[];
  syncJobs: SyncJobRecord[];
  recentLeads: CareBotLeadRecord[];
}

function createDefaultSources(): Record<KnowledgeSourceId, KnowledgeSourceState> {
  const wpUrl = (process.env.WP_SITE_URL || '').trim();
  return {
    'website-pages': {
      id: 'website-pages',
      label: 'WPCarePoint Canonical Public Pages',
      description:
        'Approved public pages across Home, Services, About, Contact, Site Map, Speed Optimisation, and all 10 service routes.',
      enabled: true,
      configured: true,
      lastSyncedAt: null,
      documentCount: 0,
      lastError: null,
    },
    'website-llms-reference': {
      id: 'website-llms-reference',
      label: 'Public Service Reference (llms.txt / llms-full.txt)',
      description:
        'Structured public service overview, capabilities, technical standards, Care Plans, and FAQ reference.',
      enabled: true,
      configured: true,
      lastSyncedAt: null,
      documentCount: 0,
      lastError: null,
    },
    'wordpress-rest-api': {
      id: 'wordpress-rest-api',
      label: 'Live WordPress Published Pages & Posts',
      description:
        'Optional scheduled fetch from published WordPress REST endpoints when WP_SITE_URL is configured.',
      enabled: Boolean(wpUrl),
      configured: Boolean(wpUrl),
      lastSyncedAt: null,
      documentCount: 0,
      lastError: null,
    },
    'wordpress-webhook': {
      id: 'wordpress-webhook',
      label: 'WordPress Publish/Update Webhook Feed',
      description:
        'Real-time push feed for newly published, updated, or unpublished public WordPress pages.',
      enabled: true,
      configured: Boolean((process.env.WP_SYNC_WEBHOOK_SECRET || '').trim()),
      lastSyncedAt: null,
      documentCount: 0,
      lastError: null,
    },
  };
}

let store: PersistedKnowledgeStore = loadPersistedStore();
let syncInFlight: Promise<SyncJobRecord> | null = null;
let scheduledSyncTimer: ReturnType<typeof setInterval> | null = null;

function loadPersistedStore(): PersistedKnowledgeStore {
  const defaults = createDefaultSources();
  try {
    if (fs.existsSync(INDEX_CACHE_FILE)) {
      const raw = JSON.parse(
        fs.readFileSync(INDEX_CACHE_FILE, 'utf-8')
      ) as Partial<PersistedKnowledgeStore>;
      if (raw && raw.version === 1) {
        const mergedSources = { ...defaults };
        for (const key of Object.keys(defaults) as KnowledgeSourceId[]) {
          if (raw.sources?.[key]) {
            mergedSources[key] = {
              ...defaults[key],
              enabled: Boolean(raw.sources[key].enabled),
              lastSyncedAt: raw.sources[key].lastSyncedAt ?? null,
              documentCount: Number(raw.sources[key].documentCount || 0),
              lastError: raw.sources[key].lastError ?? null,
              configured: defaults[key].configured,
            };
          }
        }
        return {
          version: 1,
          lastSyncedAt: raw.lastSyncedAt ?? null,
          sources: mergedSources,
          excludedPaths: Array.isArray(raw.excludedPaths)
            ? raw.excludedPaths.filter((p): p is string => typeof p === 'string')
            : [],
          documents: Array.isArray(raw.documents) ? raw.documents : [],
          chunks: Array.isArray(raw.chunks) ? raw.chunks : [],
          webhookDocuments: Array.isArray(raw.webhookDocuments)
            ? raw.webhookDocuments
            : [],
          syncJobs: Array.isArray(raw.syncJobs) ? raw.syncJobs.slice(0, 30) : [],
          recentLeads: Array.isArray(raw.recentLeads)
            ? raw.recentLeads.slice(0, 40)
            : [],
        };
      }
    }
  } catch {
    // Fall back to fresh empty store if cache file is unreadable
  }
  return {
    version: 1,
    lastSyncedAt: null,
    sources: defaults,
    excludedPaths: [],
    documents: [],
    chunks: [],
    webhookDocuments: [],
    syncJobs: [],
    recentLeads: [],
  };
}

function persistStore(): void {
  try {
    fs.mkdirSync(CACHE_DIR, { recursive: true });
    const tmpFile = `${INDEX_CACHE_FILE}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(store, null, 2), {
      encoding: 'utf-8',
      mode: 0o600,
    });
    fs.renameSync(tmpFile, INDEX_CACHE_FILE);
  } catch {
    // Non-fatal in read-only filesystems; in-memory index stays active
  }
}

function sha256(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

function normalizeRoutePath(rawPath: string): string {
  const clean = rawPath.split('?')[0].split('#')[0].trim();
  if (!clean || clean === '/') return '/';
  const withLead = clean.startsWith('/') ? clean : `/${clean}`;
  return withLead.endsWith('/') ? withLead : `${withLead}/`;
}

function decodeHtmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#039;|&#39;/g, "'")
    .replace(/&#8211;|&ndash;/g, '–')
    .replace(/&#8212;|&mdash;/g, '—')
    .replace(/&nbsp;/g, ' ');
}

function extractMainFromHtml(html: string): {
  title: string;
  description: string;
  bodyText: string;
} {
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch?.[1]
    ? sanitiseKnowledgeText(decodeHtmlEntities(titleMatch[1]))
    : 'WPCarePoint';

  const descMatch =
    html.match(
      /<meta[^>]+name=["']description["'][^>]+content=["']([\s\S]*?)["'][^>]*>/i
    ) ||
    html.match(
      /<meta[^>]+content=["']([\s\S]*?)["'][^>]+name=["']description["'][^>]*>/i
    );
  const description = descMatch?.[1]
    ? sanitiseKnowledgeText(decodeHtmlEntities(descMatch[1]))
    : '';

  const mainMatch = html.match(/<main[^>]*>([\s\S]*?)<\/main>/i);
  const mainHtml = mainMatch?.[1] || html;
  const spaced = mainHtml
    .replace(/<\/(h[1-6]|p|li|section|article|div|tr)>/gi, '. ')
    .replace(/<br\s*\/?>/gi, ' ');
  const bodyText = sanitiseKnowledgeText(decodeHtmlEntities(spaced));

  return { title, description, bodyText };
}

function makeDoc(params: {
  id: string;
  sourceId: KnowledgeSourceId;
  region: RegionCode | 'global';
  routePath: string;
  canonicalUrl: string;
  title: string;
  category: string;
  content: string;
  updatedAt?: string;
}): KnowledgeDocument {
  const cleanTitle = sanitiseKnowledgeText(params.title) || 'WPCarePoint';
  const cleanCategory = sanitiseKnowledgeText(params.category) || 'General';
  const cleanContent = sanitiseKnowledgeText(params.content);
  const normalizedRoute = normalizeRoutePath(params.routePath);
  const hash = sha256(
    `${params.region}|${normalizedRoute}|${cleanTitle}|${cleanCategory}|${cleanContent}`
  );
  return {
    id: params.id,
    sourceId: params.sourceId,
    region: params.region,
    routePath: normalizedRoute,
    canonicalUrl: params.canonicalUrl,
    title: cleanTitle,
    category: cleanCategory,
    language: 'en',
    content: cleanContent,
    contentHash: hash,
    updatedAt: params.updatedAt || new Date().toISOString(),
    published: true,
  };
}

const CANONICAL_STATIC_HTML_MAP: Array<{
  routePath: string;
  relHtmlPath: string;
  category: string;
}> = [
  { routePath: '/', relHtmlPath: 'index.html', category: 'Home Overview' },
  { routePath: '/services/', relHtmlPath: 'services/index.html', category: 'Services Hub' },
  { routePath: '/about/', relHtmlPath: 'about/index.html', category: 'About & Engineering' },
  { routePath: '/contact/', relHtmlPath: 'contact/index.html', category: 'Contact & Scoping' },
  { routePath: '/site-map/', relHtmlPath: 'site-map/index.html', category: 'Directory' },
  {
    routePath: '/wordpress-speed-optimisation/',
    relHtmlPath: 'wordpress-speed-optimisation/index.html',
    category: 'Performance & Speed',
  },
  {
    routePath: '/services/website-development/',
    relHtmlPath: 'services/website-development/index.html',
    category: 'Core Service',
  },
  {
    routePath: '/services/ecommerce-development/',
    relHtmlPath: 'services/ecommerce-development/index.html',
    category: 'Core Service',
  },
  {
    routePath: '/services/ai-business-automation/',
    relHtmlPath: 'services/ai-business-automation/index.html',
    category: 'Core Service',
  },
  {
    routePath: '/services/website-care-support/',
    relHtmlPath: 'services/website-care-support/index.html',
    category: 'Care & Maintenance',
  },
  {
    routePath: '/services/ai-search-optimisation/',
    relHtmlPath: 'services/ai-search-optimisation/index.html',
    category: 'SEO & AI Search',
  },
  {
    routePath: '/services/search-engine-optimisation/',
    relHtmlPath: 'services/search-engine-optimisation/index.html',
    category: 'SEO & Search',
  },
  {
    routePath: '/services/custom-web-solutions-integrations/',
    relHtmlPath: 'services/custom-web-solutions-integrations/index.html',
    category: 'Custom Engineering',
  },
  {
    routePath: '/services/ai-powered-website-development/',
    relHtmlPath: 'services/ai-powered-website-development/index.html',
    category: 'AI Websites',
  },
  {
    routePath: '/services/branding-brand-identity/',
    relHtmlPath: 'services/branding-brand-identity/index.html',
    category: 'Brand Identity',
  },
  {
    routePath: '/services/digital-marketing-online-growth/',
    relHtmlPath: 'services/digital-marketing-online-growth/index.html',
    category: 'Digital Growth',
  },
];

async function discoverWebsitePagesDocuments(): Promise<KnowledgeDocument[]> {
  const docs: KnowledgeDocument[] = [];
  const ukOrigin = 'https://wpcarepoint.co.uk';

  // 1. Prefer pre-rendered public HTML from dist/ when available
  for (const item of CANONICAL_STATIC_HTML_MAP) {
    const htmlFile = path.join(DIST_DIR, item.relHtmlPath);
    if (!fs.existsSync(htmlFile)) continue;
    const rawHtml = fs.readFileSync(htmlFile, 'utf-8');
    const extracted = extractMainFromHtml(rawHtml);
    const combined = `${extracted.title}. ${extracted.description}. ${extracted.bodyText}`;
    if (combined.length < 40) continue;
    docs.push(
      makeDoc({
        id: `page:${item.routePath}`,
        sourceId: 'website-pages',
        region: 'uk',
        routePath: item.routePath,
        canonicalUrl: `${ukOrigin}${item.routePath}`,
        title: extracted.title,
        category: item.category,
        content: combined,
      })
    );
  }

  // 2. Always provide verified canonical UK contact & commercial policy document
  const uk = REGIONAL_CONFIGS.uk;
  const policyText = [
    `WPCarePoint Verified UK Contact & Booking Details: Official email is ${uk.contactEmail}.`,
    `Registered studio & postal address (United Kingdom): ${uk.address}.`,
    `Website URL: https://${uk.domain}/. Consultation & enquiry page: ${uk.contactPagePath} (${uk.consultationUrl}).`,
    `Note on booking: Enquiries and consultations are arranged directly via the Contact page (${uk.contactPagePath}) or by emailing ${uk.contactEmail}. A separate /book-a-consultation/ page does not exist on wpcarepoint.co.uk.`,
    `Pricing & Care Plans: Essential Care, Advanced Care, Elite Care, one-off WordPress Quick Fix remediation, bespoke websites, WooCommerce stores, speed optimisation, and automation are all Enquire for Pricing and scoped transparently in writing before work begins. No client lock-in: clients keep full ownership of domains, hosting, code, and content.`,
  ].join(' ');

  docs.push(
    makeDoc({
      id: 'page:verified-contact-and-policy',
      sourceId: 'website-pages',
      region: 'uk',
      routePath: '/contact/',
      canonicalUrl: uk.consultationUrl,
      title: 'Verified UK Contact & Commercial Policy | WPCarePoint',
      category: 'Contact & Policy',
      content: policyText,
    })
  );

  // 3. In dev mode without dist/, pull clean data from llms-full.txt fallback handled below;
  // also try reading homepage/contact/service data safely if available in tsx runtime
  if (docs.length <= 2) {
    try {
      const { BRAND_INFO, CARE_PLAN_TIERS, HOMEPAGE_FAQS } = await import(
        '../../src/data/homepageData.ts'
      );
      const { CONTACT_PAGE_DATA } = await import('../../src/data/contactPageData.ts');
      const { ABOUT_PAGE_DATA } = await import('../../src/data/aboutPageData.ts');
      const { SERVICES_HUB_DATA } = await import('../../src/data/servicesHubData.ts');

      docs.push(
        makeDoc({
          id: 'page:/',
          sourceId: 'website-pages',
          region: 'uk',
          routePath: '/',
          canonicalUrl: `${ukOrigin}/`,
          title: 'WPCarePoint | UK Web Development, eCommerce & AI Solutions Agency',
          category: 'Home Overview',
          content: [
            BRAND_INFO.heroHeadline,
            BRAND_INFO.tagline,
            `Email: ${BRAND_INFO.email}. Address: ${BRAND_INFO.address}.`,
            ...CARE_PLAN_TIERS.map(
              (tier) =>
                `${tier.name} (${tier.pricingLabel}): ${tier.summary} Highlights: ${tier.highlights.join(', ')}.`
            ),
            ...HOMEPAGE_FAQS.map((f) => `${f.question} ${f.answer}`),
          ].join(' '),
        })
      );

      docs.push(
        makeDoc({
          id: 'page:/contact/',
          sourceId: 'website-pages',
          region: 'uk',
          routePath: '/contact/',
          canonicalUrl: `${ukOrigin}/contact/`,
          title: CONTACT_PAGE_DATA.metaTitle,
          category: 'Contact & Scoping',
          content: [
            CONTACT_PAGE_DATA.headline,
            CONTACT_PAGE_DATA.description,
            ...CONTACT_PAGE_DATA.enquiryGuides.map(
              (g) => `${g.title}: ${g.description} (${g.suggestedPoints.join(', ')})`
            ),
            ...CONTACT_PAGE_DATA.faqs.map((f) => `${f.question} ${f.answer}`),
          ].join(' '),
        })
      );

      docs.push(
        makeDoc({
          id: 'page:/about/',
          sourceId: 'website-pages',
          region: 'uk',
          routePath: '/about/',
          canonicalUrl: `${ukOrigin}/about/`,
          title: ABOUT_PAGE_DATA.metaTitle,
          category: 'About & Engineering',
          content: [
            ABOUT_PAGE_DATA.headline,
            ABOUT_PAGE_DATA.description,
            ...ABOUT_PAGE_DATA.storySection.paragraphs,
            ...ABOUT_PAGE_DATA.valuesSection.items.map((v) => `${v.title}: ${v.summary}`),
          ].join(' '),
        })
      );

      docs.push(
        makeDoc({
          id: 'page:/services/',
          sourceId: 'website-pages',
          region: 'uk',
          routePath: '/services/',
          canonicalUrl: `${ukOrigin}/services/`,
          title: SERVICES_HUB_DATA.metaTitle,
          category: 'Services Hub',
          content: [
            SERVICES_HUB_DATA.headline,
            SERVICES_HUB_DATA.description,
            ...SERVICES_HUB_DATA.coreTracksSection.tracks.map(
              (t) => `${t.title} (${t.routePath}): ${t.description}`
            ),
            ...SERVICES_HUB_DATA.faqs.map((f) => `${f.question} ${f.answer}`),
          ].join(' '),
        })
      );
    } catch {
      // Covered by dist HTML and website-llms-reference in native Node production mode
    }
  }

  return docs;
}

function discoverLlmsReferenceDocuments(): KnowledgeDocument[] {
  const docs: KnowledgeDocument[] = [];
  const llmsFullPath = path.join(PUBLIC_DIR, 'llms-full.txt');
  const llmsSummaryPath = path.join(PUBLIC_DIR, 'llms.txt');

  if (fs.existsSync(llmsSummaryPath)) {
    const raw = fs.readFileSync(llmsSummaryPath, 'utf-8');
    docs.push(
      makeDoc({
        id: 'llms:overview',
        sourceId: 'website-llms-reference',
        region: 'global',
        routePath: '/services/',
        canonicalUrl: 'https://wpcarepoint.co.uk/services/',
        title: 'WPCarePoint Complete Public Service Directory',
        category: 'Services Overview',
        content: raw,
      })
    );
  }

  if (fs.existsSync(llmsFullPath)) {
    const raw = fs.readFileSync(llmsFullPath, 'utf-8');
    const sections = raw.split(/\n(?=##\s+)/g);
    for (let i = 0; i < sections.length; i += 1) {
      const section = sections[i].trim();
      if (!section || section.length < 40) continue;
      const headingMatch = section.match(/^##?\s+([^\n]+)/);
      const heading = headingMatch?.[1]?.trim() || `Public Reference Section ${i + 1}`;
      const urlMatch = section.match(
        /https:\/\/wpcarepoint\.co\.uk(\/[a-z0-9/_-]*\/?)/i
      );
      const routePath = urlMatch?.[1] ? normalizeRoutePath(urlMatch[1]) : '/services/';
      const canonicalUrl = `https://wpcarepoint.co.uk${routePath}`;

      docs.push(
        makeDoc({
          id: `llms:section:${i}:${routePath}`,
          sourceId: 'website-llms-reference',
          region: 'global',
          routePath,
          canonicalUrl,
          title: heading,
          category: 'Technical Reference',
          content: section,
        })
      );
    }
  }

  return docs;
}

function isPrivateOrReservedIp(rawIp: string): boolean {
  const ip = rawIp.trim().toLowerCase().replace(/^\[|\]$/g, '');
  const version = net.isIP(ip);
  if (!version) return true;
  if (version === 4) {
    const parts = ip.split('.').map((p) => Number.parseInt(p, 10));
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n))) return true;
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a >= 224) return true;
    return false;
  }
  const bare = ip.split('%')[0];
  return (
    bare === '::' ||
    bare === '::1' ||
    bare.startsWith('fc') ||
    bare.startsWith('fd') ||
    bare.startsWith('fe8') ||
    bare.startsWith('fe9') ||
    bare.startsWith('fea') ||
    bare.startsWith('feb')
  );
}

async function assertSafeWpSiteUrl(rawUrl: string): Promise<URL> {
  const parsed = new URL(rawUrl);
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new Error('WP_SITE_URL must use https or http.');
  }
  if (net.isIP(parsed.hostname) !== 0) {
    throw new Error('WP_SITE_URL cannot target raw IP addresses.');
  }
  const hostLower = parsed.hostname.toLowerCase();
  if (
    hostLower === 'localhost' ||
    hostLower.endsWith('.local') ||
    hostLower.endsWith('.internal')
  ) {
    throw new Error('WP_SITE_URL cannot target local/internal hostnames.');
  }
  const records = await dns.promises.lookup(parsed.hostname, {
    all: true,
    verbatim: true,
  });
  if (!records.length || records.some((r) => isPrivateOrReservedIp(r.address))) {
    throw new Error('WP_SITE_URL resolved to a restricted IP address.');
  }
  return parsed;
}

interface WpRestEntity {
  id?: number;
  slug?: string;
  link?: string;
  status?: string;
  modified_gmt?: string;
  title?: { rendered?: string };
  excerpt?: { rendered?: string };
  content?: { rendered?: string };
}

async function discoverWordPressRestDocuments(): Promise<KnowledgeDocument[]> {
  const rawSite = (process.env.WP_SITE_URL || '').trim();
  if (!rawSite) return [];

  const baseUrl = await assertSafeWpSiteUrl(rawSite);
  const endpoints = [
    `${baseUrl.origin}/wp-json/wp/v2/pages?status=publish&per_page=50&_fields=id,slug,link,status,modified_gmt,title,excerpt,content`,
    `${baseUrl.origin}/wp-json/wp/v2/posts?status=publish&per_page=50&_fields=id,slug,link,status,modified_gmt,title,excerpt,content`,
  ];

  const docs: KnowledgeDocument[] = [];
  for (const endpoint of endpoints) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const res = await fetch(endpoint, {
        signal: controller.signal,
        headers: {
          Accept: 'application/json',
          'User-Agent': 'WPCarePoint-CareBot-Sync/1.0',
        },
      });
      if (!res.ok) {
        throw new Error(`WordPress REST endpoint returned HTTP ${res.status}`);
      }
      const items = (await res.json()) as WpRestEntity[];
      if (!Array.isArray(items)) continue;
      for (const item of items) {
        if (item.status && item.status !== 'publish') continue;
        const safeUrl = item.link ? sanitizePublicUrl(item.link) : null;
        if (!safeUrl) continue;
        const parsedLink = new URL(safeUrl, baseUrl.origin);
        const routePath = normalizeRoutePath(parsedLink.pathname);
        const title = sanitiseKnowledgeText(
          decodeHtmlEntities(item.title?.rendered || item.slug || 'WordPress Page')
        );
        const body = sanitiseKnowledgeText(
          decodeHtmlEntities(
            `${item.excerpt?.rendered || ''} ${item.content?.rendered || ''}`
          )
        );
        if (body.length < 30) continue;

        docs.push(
          makeDoc({
            id: `wp-rest:${item.id ?? routePath}`,
            sourceId: 'wordpress-rest-api',
            region: 'global',
            routePath,
            canonicalUrl: parsedLink.href,
            title,
            category: 'WordPress Content',
            content: `${title}. ${body}`,
            updatedAt: item.modified_gmt || new Date().toISOString(),
          })
        );
      }
    } finally {
      clearTimeout(timer);
    }
  }

  return docs;
}

function splitTextIntoChunks(text: string, maxChars = 560, overlapChars = 80): string[] {
  const clean = text.trim();
  if (!clean) return [];
  if (clean.length <= maxChars) return [clean];

  const chunks: string[] = [];
  let cursor = 0;
  while (cursor < clean.length && chunks.length < 12) {
    const targetEnd = Math.min(clean.length, cursor + maxChars);
    let breakAt = targetEnd;
    if (targetEnd < clean.length) {
      const sentenceBoundary = clean.lastIndexOf('. ', targetEnd);
      const wordBoundary = clean.lastIndexOf(' ', targetEnd);
      if (sentenceBoundary > cursor + maxChars * 0.5) {
        breakAt = sentenceBoundary + 1;
      } else if (wordBoundary > cursor + maxChars * 0.5) {
        breakAt = wordBoundary;
      }
    }
    const piece = clean.slice(cursor, breakAt).trim();
    if (piece.length >= 25) {
      chunks.push(piece);
    }
    if (breakAt >= clean.length) break;
    cursor = Math.max(breakAt - overlapChars, cursor + 120);
  }
  return chunks;
}

export async function syncKnowledgeBase(
  trigger: SyncJobRecord['trigger'] = 'manual'
): Promise<SyncJobRecord> {
  if (syncInFlight) {
    return syncInFlight;
  }

  syncInFlight = (async () => {
    const startedAt = new Date().toISOString();
    const jobId = `sync-${Date.now().toString(36)}`;
    const nowIso = new Date().toISOString();
    const errors: string[] = [];

    const discoveredDocs: KnowledgeDocument[] = [];
    store.sources['wordpress-rest-api'].configured = Boolean(
      (process.env.WP_SITE_URL || '').trim()
    );
    store.sources['wordpress-webhook'].configured = Boolean(
      (process.env.WP_SYNC_WEBHOOK_SECRET || '').trim()
    );

    // 1. Canonical public pages
    if (store.sources['website-pages'].enabled) {
      try {
        const pageDocs = await discoverWebsitePagesDocuments();
        discoveredDocs.push(...pageDocs);
        store.sources['website-pages'].lastSyncedAt = nowIso;
        store.sources['website-pages'].documentCount = pageDocs.length;
        store.sources['website-pages'].lastError = null;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Page discovery failed';
        store.sources['website-pages'].lastError = msg;
        errors.push(`website-pages: ${msg}`);
      }
    } else {
      store.sources['website-pages'].documentCount = 0;
    }

    // 2. Public llms reference files
    if (store.sources['website-llms-reference'].enabled) {
      try {
        const llmsDocs = discoverLlmsReferenceDocuments();
        discoveredDocs.push(...llmsDocs);
        store.sources['website-llms-reference'].lastSyncedAt = nowIso;
        store.sources['website-llms-reference'].documentCount = llmsDocs.length;
        store.sources['website-llms-reference'].lastError = null;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'LLMs reference sync failed';
        store.sources['website-llms-reference'].lastError = msg;
        errors.push(`website-llms-reference: ${msg}`);
      }
    } else {
      store.sources['website-llms-reference'].documentCount = 0;
    }

    // 3. Optional live WordPress REST API source
    if (store.sources['wordpress-rest-api'].enabled && store.sources['wordpress-rest-api'].configured) {
      try {
        const wpDocs = await discoverWordPressRestDocuments();
        discoveredDocs.push(...wpDocs);
        store.sources['wordpress-rest-api'].lastSyncedAt = nowIso;
        store.sources['wordpress-rest-api'].documentCount = wpDocs.length;
        store.sources['wordpress-rest-api'].lastError = null;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'WordPress REST sync failed';
        store.sources['wordpress-rest-api'].lastError = msg;
        errors.push(`wordpress-rest-api: ${msg}`);
      }
    } else {
      store.sources['wordpress-rest-api'].documentCount = 0;
    }

    // 4. Published webhook documents
    if (store.sources['wordpress-webhook'].enabled) {
      const publishedWebhookDocs = store.webhookDocuments.filter((d) => d.published);
      discoveredDocs.push(...publishedWebhookDocs);
      store.sources['wordpress-webhook'].lastSyncedAt = nowIso;
      store.sources['wordpress-webhook'].documentCount = publishedWebhookDocs.length;
      store.sources['wordpress-webhook'].lastError = null;
    } else {
      store.sources['wordpress-webhook'].documentCount = 0;
    }

    // Diff against existing documents by id + contentHash (no duplicate indexing!)
    const prevDocsById = new Map(store.documents.map((d) => [d.id, d]));
    const prevChunksByDocId = new Map<string, KnowledgeChunk[]>();
    const prevChunkByHash = new Map<string, KnowledgeChunk>();
    for (const chunk of store.chunks) {
      const list = prevChunksByDocId.get(chunk.documentId) || [];
      list.push(chunk);
      prevChunksByDocId.set(chunk.documentId, list);
      if (chunk.embedding && chunk.embedding.length > 0) {
        prevChunkByHash.set(chunk.chunkHash, chunk);
      }
    }

    const nextDocsMap = new Map<string, KnowledgeDocument>();
    for (const doc of discoveredDocs) {
      nextDocsMap.set(doc.id, doc);
    }

    let addedCount = 0;
    let updatedCount = 0;
    let unchangedCount = 0;
    let removedCount = 0;

    for (const prevDoc of store.documents) {
      if (!nextDocsMap.has(prevDoc.id)) {
        removedCount += 1;
      }
    }

    const nextChunks: KnowledgeChunk[] = [];
    const chunksNeedingEmbedding: KnowledgeChunk[] = [];

    for (const doc of nextDocsMap.values()) {
      const prev = prevDocsById.get(doc.id);
      const existingChunks = prevChunksByDocId.get(doc.id) || [];

      if (prev && prev.contentHash === doc.contentHash && existingChunks.length > 0) {
        unchangedCount += 1;
        for (const chunk of existingChunks) {
          nextChunks.push(chunk);
          if (!chunk.embedding && hasGeminiApiKey()) {
            chunksNeedingEmbedding.push(chunk);
          }
        }
        continue;
      }

      if (prev) {
        updatedCount += 1;
      } else {
        addedCount += 1;
      }

      const rawPieces = splitTextIntoChunks(doc.content);
      rawPieces.forEach((piece, idx) => {
        const chunkHash = sha256(`${doc.routePath}|${piece}`);
        const reused = prevChunkByHash.get(chunkHash);
        const chunk: KnowledgeChunk = {
          id: `${doc.id}#${idx}`,
          documentId: doc.id,
          sourceId: doc.sourceId,
          region: doc.region,
          routePath: doc.routePath,
          canonicalUrl: doc.canonicalUrl,
          title: doc.title,
          category: doc.category,
          text: piece,
          chunkHash,
          embedding: reused?.embedding ?? null,
          embeddingModel: reused?.embeddingModel ?? null,
        };
        nextChunks.push(chunk);
        if (!chunk.embedding && hasGeminiApiKey()) {
          chunksNeedingEmbedding.push(chunk);
        }
      });
    }

    let embeddedChunksCount = 0;
    if (chunksNeedingEmbedding.length > 0 && hasGeminiApiKey()) {
      try {
        const vectors = await generateEmbeddings(
          chunksNeedingEmbedding.map((c) => `${c.title}\n${c.text}`)
        );
        for (let i = 0; i < chunksNeedingEmbedding.length; i += 1) {
          const vec = vectors[i];
          if (vec && vec.length > 0) {
            chunksNeedingEmbedding[i].embedding = vec;
            chunksNeedingEmbedding[i].embeddingModel = EMBEDDING_MODEL;
            embeddedChunksCount += 1;
          }
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Embedding generation failed';
        errors.push(`embeddings: ${msg}`);
      }
    }

    store.documents = Array.from(nextDocsMap.values());
    store.chunks = nextChunks;
    store.lastSyncedAt = nowIso;

    const job: SyncJobRecord = {
      jobId,
      trigger,
      startedAt,
      finishedAt: new Date().toISOString(),
      status:
        errors.length === 0
          ? 'succeeded'
          : store.documents.length > 0
          ? 'partial'
          : 'failed',
      discoveredCount: nextDocsMap.size,
      addedCount,
      updatedCount,
      unchangedCount,
      removedCount,
      embeddedChunksCount,
      ...(errors.length > 0 ? { errorMessage: errors.join(' | ') } : {}),
    };

    store.syncJobs = [job, ...store.syncJobs].slice(0, 25);
    persistStore();
    return job;
  })();

  try {
    return await syncInFlight;
  } finally {
    syncInFlight = null;
  }
}

export async function initializeKnowledgeBase(): Promise<void> {
  try {
    await syncKnowledgeBase('startup');
  } catch {
    // Non-fatal startup fallback
  }

  if (!scheduledSyncTimer) {
    scheduledSyncTimer = setInterval(() => {
      void syncKnowledgeBase('scheduled').catch(() => {});
    }, SCHEDULED_SYNC_INTERVAL_MS);
    scheduledSyncTimer.unref?.();
  }
}

export async function ingestWordPressWebhookDocument(input: {
  action: 'publish' | 'update' | 'unpublish' | 'delete';
  id: string;
  routePath: string;
  canonicalUrl?: string;
  title?: string;
  category?: string;
  content?: string;
  region?: RegionCode | 'global';
}): Promise<{ syncJob: SyncJobRecord; affectedId: string }> {
  const cleanId = `wp-webhook:${input.id.trim().slice(0, 80)}`;
  const normalizedPath = normalizeRoutePath(input.routePath);

  if (input.action === 'unpublish' || input.action === 'delete') {
    store.webhookDocuments = store.webhookDocuments.filter(
      (doc) => doc.id !== cleanId && doc.routePath !== normalizedPath
    );
    const syncJob = await syncKnowledgeBase('webhook');
    return { syncJob, affectedId: cleanId };
  }

  const safeCanonical =
    sanitizePublicUrl(input.canonicalUrl || '') ||
    `https://wpcarepoint.co.uk${normalizedPath}`;
  const doc = makeDoc({
    id: cleanId,
    sourceId: 'wordpress-webhook',
    region: input.region || 'global',
    routePath: normalizedPath,
    canonicalUrl: safeCanonical,
    title: input.title || 'WPCarePoint Update',
    category: input.category || 'Published Update',
    content: input.content || '',
  });

  store.webhookDocuments = [
    ...store.webhookDocuments.filter((existing) => existing.id !== cleanId),
    doc,
  ];
  const syncJob = await syncKnowledgeBase('webhook');
  return { syncJob, affectedId: cleanId };
}

export async function updateSourceSettings(params: {
  sourceId?: KnowledgeSourceId;
  enabled?: boolean;
  excludePath?: string;
  includePath?: string;
}): Promise<SyncJobRecord | null> {
  let changed = false;
  if (params.sourceId && store.sources[params.sourceId] && typeof params.enabled === 'boolean') {
    store.sources[params.sourceId].enabled = params.enabled;
    changed = true;
  }
  if (typeof params.excludePath === 'string' && params.excludePath.trim()) {
    const norm = normalizeRoutePath(params.excludePath);
    if (!store.excludedPaths.includes(norm)) {
      store.excludedPaths.push(norm);
      changed = true;
    }
  }
  if (typeof params.includePath === 'string' && params.includePath.trim()) {
    const norm = normalizeRoutePath(params.includePath);
    store.excludedPaths = store.excludedPaths.filter((p) => p !== norm);
    changed = true;
  }
  if (!changed) return null;
  persistStore();
  return syncKnowledgeBase('manual');
}

export function getActiveChunksForRegion(region: RegionCode): KnowledgeChunk[] {
  const excludedSet = new Set(store.excludedPaths);
  return store.chunks.filter(
    (chunk) =>
      !excludedSet.has(chunk.routePath) &&
      (chunk.region === 'global' || chunk.region === region || chunk.region === 'uk')
  );
}

export function recordCareBotLead(lead: CareBotLeadRecord): void {
  store.recentLeads = [lead, ...store.recentLeads].slice(0, 40);
  persistStore();
}

export function getCareBotLeadsForBi(): CareBotLeadRecord[] {
  return store.recentLeads.map((l) => ({
    ...l,
    ...(l.attribution ? { attribution: { ...l.attribution } } : {}),
  }));
}

export function getCareBotPublicStatus(region: RegionCode): CareBotStatusResponse {
  const excludedSet = new Set(store.excludedPaths);
  const activeDocs = store.documents.filter((d) => !excludedSet.has(d.routePath));
  const activeChunks = store.chunks.filter((c) => !excludedSet.has(c.routePath));
  const embeddedCount = activeChunks.filter(
    (c) => Array.isArray(c.embedding) && c.embedding.length > 0
  ).length;

  return {
    service: 'CareBot AI',
    online: activeDocs.length > 0,
    aiConfigured: hasGeminiApiKey(),
    region: 'uk',
    supportedRegions: ['uk'],
    supportedLanguages: ['en'],
    indexReady: activeDocs.length > 0 && activeChunks.length > 0,
    indexedPageCount: activeDocs.length,
    indexedChunkCount: activeChunks.length,
    embeddedChunkCount: embeddedCount,
    lastSyncedAt: store.lastSyncedAt,
    scheduledSyncIntervalMs: SCHEDULED_SYNC_INTERVAL_MS,
  };
}

export function getCareBotAdminOverview(): CareBotAdminOverview {
  const excludedSet = new Set(store.excludedPaths);
  const chunksByDoc = new Map<string, KnowledgeChunk[]>();
  for (const chunk of store.chunks) {
    const list = chunksByDoc.get(chunk.documentId) || [];
    list.push(chunk);
    chunksByDoc.set(chunk.documentId, list);
  }

  const embeddedChunks = store.chunks.filter(
    (c) => Array.isArray(c.embedding) && c.embedding.length > 0
  ).length;

  return {
    lastSyncedAt: store.lastSyncedAt,
    scheduledSyncIntervalMs: SCHEDULED_SYNC_INTERVAL_MS,
    aiConfigured: hasGeminiApiKey(),
    totalDocuments: store.documents.length,
    totalChunks: store.chunks.length,
    embeddedChunks,
    excludedPaths: [...store.excludedPaths],
    sources: Object.values(store.sources),
    documents: store.documents.map((doc) => {
      const docChunks = chunksByDoc.get(doc.id) || [];
      return {
        id: doc.id,
        sourceId: doc.sourceId,
        region: doc.region,
        routePath: doc.routePath,
        canonicalUrl: doc.canonicalUrl,
        title: doc.title,
        category: doc.category,
        contentHash: doc.contentHash,
        updatedAt: doc.updatedAt,
        excluded: excludedSet.has(doc.routePath),
        chunkCount: docChunks.length,
        embeddedCount: docChunks.filter((c) => Boolean(c.embedding?.length)).length,
      };
    }),
    syncJobs: store.syncJobs,
    recentLeadCount: store.recentLeads.length,
  };
}
