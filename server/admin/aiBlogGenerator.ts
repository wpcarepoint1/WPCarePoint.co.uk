import crypto from 'node:crypto';
import { GoogleGenAI } from '@google/genai';
import { BLUEPRINT_LIMITS, slugifyDocId, type BlogArticleDoc } from '../../src/lib/adminTypes.ts';
import {
  estimateReadingTime,
  isSafeBlogImageUrl,
  sanitizeBlogMarkdown,
} from '../../src/lib/markdownParser.ts';
import { getBuiltInBlogPostsServer, getBuiltInBlogSlugsServer } from './blogCatalog.ts';
import type { BlogCmsStorageStatus } from './cmsPersistence/types.ts';

export const AI_BLOG_MODEL = 'gemini-helium';
export const AI_BLOG_DEFAULT_AUTHOR = 'WPCarePoint Engineering Team';
export const AI_BLOG_PLAN_COUNT = 20;

export const ALLOWED_BLOG_CATEGORIES = [
  'Technical Guide',
  'WordPress Maintenance',
  'WooCommerce',
  'Performance & CWV',
  'Accessibility',
  'Security & Recovery',
  'AI & Search (GEO)',
  'Agency Delivery',
  'Compliance & GDPR',
  'Web Development',
  'Software Engineering',
  'Business Automation',
  'Booking Systems',
  'Mobile & PWA',
  'Healthcare Digital',
  'Technology Strategy',
] as const;

export const VALID_SERVICE_ROUTES: ReadonlyArray<{ path: string; label: string }> = [
  { path: '/services/website-development/', label: 'Website Development' },
  { path: '/services/ecommerce-development/', label: 'eCommerce Development' },
  { path: '/services/ai-business-automation/', label: 'AI & Business Automation' },
  { path: '/services/website-care-support/', label: 'Website Care & Support' },
  { path: '/services/ai-search-optimisation/', label: 'AI Search Optimisation' },
  { path: '/wordpress-speed-optimisation/', label: 'WordPress Speed Optimisation' },
  { path: '/services/search-engine-optimisation/', label: 'Search Engine Optimisation' },
  { path: '/services/custom-web-solutions-integrations/', label: 'Custom Web Solutions & Integrations' },
  { path: '/services/ai-powered-website-development/', label: 'AI-Powered Website Development' },
  { path: '/services/branding-brand-identity/', label: 'Branding & Brand Identity' },
  { path: '/services/digital-marketing-online-growth/', label: 'Digital Marketing & Online Growth' },
  { path: '/services/cybersecurity-website-protection/', label: 'Cybersecurity & Website Protection' },
  { path: '/services/booking-appointment-systems/', label: 'Booking & Appointment Systems' },
  { path: '/services/ai-chatbot-development/', label: 'AI Chatbot Development' },
  { path: '/services/custom-software-development/', label: 'Custom Software Development' },
  { path: '/services/erp-business-management-systems/', label: 'ERP & Business Management Systems' },
  { path: '/services/mobile-app-development/', label: 'Mobile App Development' },
  { path: '/industries/healthcare-solutions/', label: 'Healthcare Digital Solutions' },
  { path: '/white-label-wordpress-support-uk/', label: 'White-Label WordPress Support UK' },
  { path: '/technology-solutions/', label: 'Technology Solutions' },
  { path: '/services/', label: 'Explore Services' },
  { path: '/portfolio/', label: 'Project Portfolio' },
  { path: '/book-appointment/', label: 'Book a Consultation' },
  { path: '/contact/', label: 'Contact WPCarePoint' },
];

const VALID_ROUTE_SET = new Set(VALID_SERVICE_ROUTES.map((r) => r.path));

const BANNED_COMPARATIVE_PATTERNS: RegExp[] = [
  /\bbeyond\s+wordpress\b/i,
  /\bnot\s+only\s+wordpress\b/i,
  /\bmore\s+than\s+(?:just\s+)?a\s+wordpress\s+agency\b/i,
  /\bnot\s+limited\s+to\s+wordpress\b/i,
  /\bcontact@wpcarepoint\.co\.uk\b/i,
];

const STOP_WORDS = new Set([
  'a', 'an', 'and', 'are', 'as', 'at', 'be', 'by', 'for', 'from', 'how', 'in',
  'into', 'is', 'it', 'of', 'on', 'or', 'that', 'the', 'their', 'this', 'to',
  'uk', 'using', 'vs', 'with', 'your', 'you', 'guide', 'complete', 'practical',
  'website', 'websites', 'business', 'businesses',
]);

export class AiBlogGenerationError extends Error {
  public readonly statusCode: number;
  public readonly code: string;

  constructor(message: string, statusCode = 500, code = 'ai_generation_error') {
    super(message);
    this.name = 'AiBlogGenerationError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

export interface ExistingBlogInventoryItem {
  slug: string;
  title: string;
  category: string;
  status: 'published' | 'draft' | 'archived';
  source: 'builtin_published' | 'cms';
  primaryHint: string;
}

export interface BlogContentInventory {
  builtInPublishedCount: number;
  cmsTotalCount: number;
  cmsPublishedCount: number;
  cmsDraftCount: number;
  cmsArchivedCount: number;
  items: ExistingBlogInventoryItem[];
  publishedCompanionLinks: Array<{ path: string; label: string; category: string }>;
}

export interface AiBlogTopicPlanItem {
  order: number;
  title: string;
  slug: string;
  category: string;
  primaryTopic: string;
  searchIntent: 'informational' | 'commercial' | 'technical' | 'comparison';
  targetKeywords: string[];
  angleSummary: string;
  relatedServicePath: string;
  relatedServiceLabel: string;
  companionPostPath: string;
  companionPostLabel: string;
  similarityWarnings: AiSimilarityWarning[];
}

export interface AiSimilarityWarning {
  severity: 'error' | 'warning';
  kind: 'slug_collision' | 'title_duplicate' | 'high_similarity' | 'topic_overlap';
  existingSlug: string;
  existingTitle: string;
  existingStatus: 'published' | 'draft' | 'archived';
  score: number;
  message: string;
}

export interface GeneratedBlogDraft {
  clientRequestId: string;
  title: string;
  slug: string;
  metaTitle: string;
  description: string;
  excerpt: string;
  summaryAnswer: string;
  category: string;
  tags: string[];
  primaryTopic: string;
  relatedKeywords: string[];
  featuredImageSuggestion: string;
  featuredImageAlt: string;
  imagePrompt: string;
  relatedServicePath: string;
  relatedServiceLabel: string;
  companionPostPath: string;
  companionPostLabel: string;
  readingTime: string;
  author: string;
  bodyMarkdown: string;
  status: 'draft';
  createdAt: string;
  generationSource: 'gemini_ai' | 'manual_json_import';
  modelUsed: string | null;
  similarityWarnings: AiSimilarityWarning[];
  verificationFlags: string[];
}

export interface PublishReadinessResult {
  canPublish: boolean;
  blockers: string[];
  warnings: string[];
  checks: Array<{ id: string; label: string; passed: boolean; detail: string }>;
}

export interface GeminiBlogConfigStatus {
  configured: boolean;
  model: string;
  envVar: string;
  message: string;
  storage: BlogCmsStorageStatus;
}

const IDEMPOTENCY_CACHE_MAX = 120;
const idempotencyCache = new Map<string, { createdAt: number; draft: GeneratedBlogDraft }>();

function pruneIdempotencyCache(): void {
  if (idempotencyCache.size <= IDEMPOTENCY_CACHE_MAX) return;
  const entries = Array.from(idempotencyCache.entries()).sort((a, b) => a[1].createdAt - b[1].createdAt);
  const removeCount = idempotencyCache.size - IDEMPOTENCY_CACHE_MAX;
  for (let i = 0; i < removeCount; i += 1) {
    idempotencyCache.delete(entries[i][0]);
  }
}

export function isGeminiConfigured(): boolean {
  const key = process.env.GEMINI_API_KEY;
  return typeof key === 'string' && key.trim().length > 10;
}

export function checkGeminiBlogConfig(storage: BlogCmsStorageStatus): GeminiBlogConfigStatus {
  const configured = isGeminiConfigured();
  return {
    configured,
    model: AI_BLOG_MODEL,
    envVar: 'GEMINI_API_KEY',
    message: configured
      ? 'Server-side Gemini generation is configured. Generated articles are always saved as private drafts and require manual owner review via Make Publish.'
      : 'GEMINI_API_KEY is not configured in this server environment. AI generation is disabled honestly — use the Manual JSON Import workflow to queue drafts instead.',
    storage,
  };
}

function createGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey.length <= 10) {
    throw new AiBlogGenerationError(
      'GEMINI_API_KEY is not configured on the server. Configure the server environment variable or use Manual JSON Import.',
      503,
      'gemini_not_configured'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function normalizeSlugStrict(raw: string, fallback = 'uk-web-guide'): string {
  const cleaned = slugifyDocId(raw || fallback, fallback)
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, BLUEPRINT_LIMITS.blogArticle.slug);
  return cleaned || fallback;
}

function tokenizeForSimilarity(text: string): Set<string> {
  const tokens = (text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/[\s-]+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 3 && !STOP_WORDS.has(t));
  return new Set(tokens);
}

function jaccardSimilarity(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let intersection = 0;
  for (const token of a) {
    if (b.has(token)) intersection += 1;
  }
  const union = a.size + b.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

export function buildContentInventory(cmsPosts: BlogArticleDoc[]): BlogContentInventory {
  const builtIn = getBuiltInBlogPostsServer();
  const cmsSlugSet = new Set(cmsPosts.map((p) => p.slug.toLowerCase()));
  const items: ExistingBlogInventoryItem[] = [];

  for (const post of builtIn) {
    if (cmsSlugSet.has(post.slug.toLowerCase())) continue;
    items.push({
      slug: post.slug,
      title: post.title,
      category: post.category,
      status: 'published',
      source: 'builtin_published',
      primaryHint: `${post.title} ${post.category}`,
    });
  }

  let cmsPublishedCount = 0;
  let cmsDraftCount = 0;
  let cmsArchivedCount = 0;

  for (const doc of cmsPosts) {
    if (doc.status === 'published') cmsPublishedCount += 1;
    else if (doc.status === 'draft') cmsDraftCount += 1;
    else if (doc.status === 'archived') cmsArchivedCount += 1;

    items.push({
      slug: doc.slug,
      title: doc.title,
      category: doc.category,
      status: doc.status,
      source: 'cms',
      primaryHint: `${doc.title} ${doc.category} ${(doc.tags || []).join(' ')}`,
    });
  }

  const publishedCompanionLinks: Array<{ path: string; label: string; category: string }> = [
    ...builtIn.map((p) => ({
      path: `/blog/${p.slug}/`,
      label: p.title,
      category: p.category,
    })),
    ...cmsPosts
      .filter((p) => p.status === 'published' && !builtIn.some((b) => b.slug === p.slug))
      .map((p) => ({
        path: `/blog/${p.slug}/`,
        label: p.title,
        category: p.category,
      })),
  ];

  return {
    builtInPublishedCount: builtIn.length,
    cmsTotalCount: cmsPosts.length,
    cmsPublishedCount,
    cmsDraftCount,
    cmsArchivedCount,
    items,
    publishedCompanionLinks,
  };
}

export function evaluateBlogSimilarity(
  candidate: { title: string; slug: string; primaryTopic?: string },
  inventoryItems: ExistingBlogInventoryItem[],
  excludeSlug?: string
): AiSimilarityWarning[] {
  const warnings: AiSimilarityWarning[] = [];
  const normSlug = normalizeSlugStrict(candidate.slug || candidate.title, '');
  const normTitle = candidate.title.trim().toLowerCase().replace(/\s+/g, ' ');
  const candTokens = tokenizeForSimilarity(`${candidate.title} ${candidate.primaryTopic || ''} ${normSlug}`);

  for (const item of inventoryItems) {
    if (excludeSlug && item.slug.toLowerCase() === excludeSlug.toLowerCase()) continue;

    if (normSlug && item.slug.toLowerCase() === normSlug) {
      warnings.push({
        severity: 'error',
        kind: 'slug_collision',
        existingSlug: item.slug,
        existingTitle: item.title,
        existingStatus: item.status,
        score: 1,
        message: `Slug "/blog/${normSlug}/" collides with existing ${item.status} article "${item.title}".`,
      });
      continue;
    }

    const existingTitleNorm = item.title.trim().toLowerCase().replace(/\s+/g, ' ');
    if (normTitle && normTitle === existingTitleNorm) {
      warnings.push({
        severity: 'error',
        kind: 'title_duplicate',
        existingSlug: item.slug,
        existingTitle: item.title,
        existingStatus: item.status,
        score: 1,
        message: `Exact title matches existing ${item.status} article "${item.title}".`,
      });
      continue;
    }

    const itemTokens = tokenizeForSimilarity(`${item.title} ${item.slug}`);
    const score = jaccardSimilarity(candTokens, itemTokens);
    if (score >= 0.55) {
      warnings.push({
        severity: 'warning',
        kind: 'high_similarity',
        existingSlug: item.slug,
        existingTitle: item.title,
        existingStatus: item.status,
        score: Number(score.toFixed(2)),
        message: `High title/topic overlap (${Math.round(score * 100)}%) with existing ${item.status} article "${item.title}".`,
      });
    } else if (score >= 0.38) {
      warnings.push({
        severity: 'warning',
        kind: 'topic_overlap',
        existingSlug: item.slug,
        existingTitle: item.title,
        existingStatus: item.status,
        score: Number(score.toFixed(2)),
        message: `Moderate topic overlap (${Math.round(score * 100)}%) with "${item.title}". Review keyword angle to avoid cannibalisation.`,
      });
    }
  }

  return warnings.sort((a, b) => b.score - a.score).slice(0, 4);
}

function isTransientError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const anyErr = err as { status?: number; statusCode?: number; code?: string; message?: string };
  const status = Number(anyErr.status || anyErr.statusCode || 0);
  if (status === 429 || status === 500 || status === 502 || status === 503 || status === 504) {
    return true;
  }
  const msg = String(anyErr.message || '').toLowerCase();
  return (
    msg.includes('rate limit') ||
    msg.includes('resource_exhausted') ||
    msg.includes('temporarily unavailable') ||
    msg.includes('timeout') ||
    msg.includes('deadline') ||
    msg.includes('fetch failed')
  );
}

async function withRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let attempt = 0;
  let lastErr: unknown;
  while (attempt <= maxRetries) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      if (attempt >= maxRetries || !isTransientError(err)) {
        break;
      }
      const delayMs = attempt === 0 ? 700 : 1600;
      await new Promise((resolve) => setTimeout(resolve, delayMs));
      attempt += 1;
    }
  }
  if (lastErr instanceof AiBlogGenerationError) throw lastErr;
  const rawMsg = lastErr instanceof Error ? lastErr.message : 'Gemini request failed.';
  throw new AiBlogGenerationError(
    `AI generation failed: ${rawMsg.slice(0, 220)}`,
    isTransientError(lastErr) ? 503 : 502,
    'gemini_request_failed'
  );
}

function safeParseJsonObject<T>(rawText: string): T {
  const trimmed = (rawText || '').trim();
  if (!trimmed) {
    throw new AiBlogGenerationError('Gemini returned an empty response.', 502, 'empty_ai_response');
  }
  // Strip accidental code fences if any appear
  const unfenced = trimmed
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  try {
    return JSON.parse(unfenced) as T;
  } catch {
    throw new AiBlogGenerationError(
      'Gemini response could not be parsed as valid JSON. Retry this item.',
      502,
      'invalid_ai_json'
    );
  }
}

function detectVerificationFlags(text: string): string[] {
  const flags: string[] = [];
  if (/[£$€]\s*\d/.test(text)) {
    flags.push('Contains currency figure(s) — verify accuracy before publishing (avoid unverified pricing claims).');
  }
  if (/\b\d{1,3}(?:\.\d+)?\s*%/.test(text)) {
    flags.push('Contains percentage figure(s) — confirm source or reframe as general engineering guidance.');
  }
  if (/\b(?:gdpr|pecr|ico|wcag|fca|nhs|pci[- ]dss|iso\s*27001|uk\s+law|statutory|legal(?:ly)?\s+required)\b/i.test(text)) {
    flags.push('References UK regulatory/accessibility standards — review wording for factual accuracy.');
  }
  if (/\b(?:guarantee[sd]?|number\s+one|#1|best\s+in\s+the\s+uk|100%\s+secure|always\s+ranks)\b/i.test(text)) {
    flags.push('Contains strong absolute/guarantee phrasing — soften to evidence-based language before publishing.');
  }
  for (const pat of BANNED_COMPARATIVE_PATTERNS) {
    if (pat.test(text)) {
      flags.push(`Matches restricted brand/contact pattern (${pat.source}) — edit before publishing.`);
    }
  }
  return Array.from(new Set(flags));
}

function resolveValidServiceRoute(candidatePath: string | undefined, fallbackLabel?: string): {
  path: string;
  label: string;
} {
  const cleaned = (candidatePath || '').trim();
  const normalized = cleaned.endsWith('/') ? cleaned : `${cleaned}/`;
  const exact = VALID_SERVICE_ROUTES.find((r) => r.path === cleaned || r.path === normalized);
  if (exact) return exact;
  return {
    path: '/services/website-development/',
    label: fallbackLabel?.trim() || 'Website Development',
  };
}

function resolveValidCompanionPost(
  candidatePath: string | undefined,
  candidateLabel: string | undefined,
  inventory: BlogContentInventory
): { path: string; label: string } {
  const cleaned = (candidatePath || '').trim();
  const normalized = cleaned.endsWith('/') ? cleaned : `${cleaned}/`;
  const exact = inventory.publishedCompanionLinks.find(
    (c) => c.path === cleaned || c.path === normalized
  );
  if (exact) {
    return { path: exact.path, label: exact.label };
  }
  const fallback = inventory.publishedCompanionLinks[0];
  if (fallback) {
    return { path: fallback.path, label: candidateLabel?.trim() || fallback.label };
  }
  return { path: '/blog/', label: 'Explore WPCarePoint Guides' };
}

function cleanStringList(input: unknown, maxItems: number, maxLen: number): string[] {
  if (!Array.isArray(input)) return [];
  const out: string[] = [];
  const seen = new Set<string>();
  for (const item of input) {
    const s = typeof item === 'string' ? item.trim().slice(0, maxLen) : '';
    if (!s) continue;
    const key = s.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(s);
    if (out.length >= maxItems) break;
  }
  return out;
}

const PLAN_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    topics: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          slug: { type: 'string' },
          category: { type: 'string' },
          primaryTopic: { type: 'string' },
          searchIntent: {
            type: 'string',
            enum: ['informational', 'commercial', 'technical', 'comparison'],
          },
          targetKeywords: { type: 'array', items: { type: 'string' } },
          angleSummary: { type: 'string' },
          relatedServicePath: { type: 'string' },
          companionPostPath: { type: 'string' },
        },
        required: [
          'title',
          'slug',
          'category',
          'primaryTopic',
          'searchIntent',
          'targetKeywords',
          'angleSummary',
          'relatedServicePath',
          'companionPostPath',
        ],
      },
    },
  },
  required: ['topics'],
};

const ARTICLE_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    title: { type: 'string' },
    slug: { type: 'string' },
    metaTitle: { type: 'string' },
    description: { type: 'string' },
    excerpt: { type: 'string' },
    summaryAnswer: { type: 'string' },
    category: { type: 'string' },
    tags: { type: 'array', items: { type: 'string' } },
    primaryTopic: { type: 'string' },
    relatedKeywords: { type: 'array', items: { type: 'string' } },
    featuredImageSuggestion: { type: 'string' },
    featuredImageAlt: { type: 'string' },
    imagePrompt: { type: 'string' },
    relatedServicePath: { type: 'string' },
    companionPostPath: { type: 'string' },
    bodyMarkdown: { type: 'string' },
    verificationFlags: { type: 'array', items: { type: 'string' } },
  },
  required: [
    'title',
    'slug',
    'metaTitle',
    'description',
    'excerpt',
    'summaryAnswer',
    'category',
    'tags',
    'primaryTopic',
    'relatedKeywords',
    'featuredImageSuggestion',
    'featuredImageAlt',
    'imagePrompt',
    'relatedServicePath',
    'companionPostPath',
    'bodyMarkdown',
    'verificationFlags',
  ],
};

const WPC_SYSTEM_INSTRUCTION = [
  'You are a senior UK technical web engineering writer producing practical, accurate editorial drafts for WPCarePoint (wpcarepoint.co.uk).',
  'Write strictly in British English (optimisation, colour, organisation, behaviour, analyse, centre, specialised, programme, licence).',
  'WPCarePoint delivers WordPress, React, Next.js, Laravel, PHP, WooCommerce, Shopify, custom web software, API integrations, booking systems, ERP dashboards, mobile/PWA apps, AI automation, SEO, and cybersecurity solutions.',
  'STRICT BRAND RULE: Present every technology as a complementary part of the agency portfolio. NEVER use negative or comparative phrases such as "Beyond WordPress", "Not only WordPress", "More than a WordPress agency", or "We are not limited to WordPress".',
  'STRICT CONTACT RULE: Never output "contact@wpcarepoint.co.uk". Use internal site links like /contact/ or /book-appointment/.',
  'STRICT INTEGRITY RULE: Never fabricate client stories, case studies, testimonials, statistics, benchmark percentages, survey claims, awards, certifications, pricing figures (£), ranking guarantees, or invented external URLs/citations.',
  'Use clear Markdown structure with H2/H3 headings, concise readable paragraphs, at least one practical checklist or comparison Markdown table, and a short FAQ section.',
  'Every internal link must use ONLY the canonical WPCarePoint paths explicitly provided in the prompt.',
].join('\n');

export async function proposeTwentyBlogTopics(
  inventory: BlogContentInventory,
  focusGuidance = '',
  requestedCount = AI_BLOG_PLAN_COUNT
): Promise<{ model: string; topics: AiBlogTopicPlanItem[]; generatedAt: string }> {
  const client = createGeminiClient();
  const count = Math.min(20, Math.max(1, Math.floor(requestedCount)));

  const existingSummary = inventory.items
    .map((item) => `- [${item.status}] ${item.title} (/blog/${item.slug}/) [${item.category}]`)
    .join('\n');

  const servicesSummary = VALID_SERVICE_ROUTES.map((r) => `- ${r.path} (${r.label})`).join('\n');
  const companionsSummary = inventory.publishedCompanionLinks
    .map((c) => `- ${c.path} (${c.label})`)
    .join('\n');

  const prompt = [
    `Create a content plan of EXACTLY ${count} distinct, non-overlapping UK-focused blog article topics for WPCarePoint.`,
    focusGuidance.trim() ? `Owner focus guidance: ${focusGuidance.trim().slice(0, 400)}` : '',
    '',
    'ALREADY EXISTS (DO NOT DUPLICATE, REWORD, OR CANNIBALISE ANY OF THESE SLUGS OR PRIMARY TOPICS):',
    existingSummary || '(None yet)',
    '',
    'VALID INTERNAL SERVICE PATHS (use ONLY these for relatedServicePath):',
    servicesSummary,
    '',
    'VALID PUBLISHED COMPANION BLOG PATHS (use ONLY these for companionPostPath):',
    companionsSummary,
    '',
    'ALLOWED CATEGORIES:',
    ALLOWED_BLOG_CATEGORIES.join(', '),
    '',
    `Return JSON with exactly ${count} objects inside "topics". Cover a balanced mix of practical web development, WooCommerce/eCommerce, performance, security, technical SEO/AIO, booking/automation, custom web apps, Laravel/PHP/Next.js/React, accessibility, and SME digital operations topics relevant to UK businesses.`,
    'Ensure every slug is unique, lowercase hyphen-separated, concise (3–7 words), and UK-appropriate.',
  ]
    .filter(Boolean)
    .join('\n');

  const rawText = await withRetry(async () => {
    const interaction = await client.interactions.create({
      model: AI_BLOG_MODEL,
      input: prompt,
      system_instruction: WPC_SYSTEM_INSTRUCTION,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: PLAN_RESPONSE_SCHEMA,
      },
      store: false,
    });
    return interaction.output_text || '';
  });

  const parsed = safeParseJsonObject<{ topics?: unknown[] }>(rawText);
  const rawTopics = Array.isArray(parsed.topics) ? parsed.topics : [];
  if (rawTopics.length === 0) {
    throw new AiBlogGenerationError(
      'Gemini returned an empty topic plan. Try again or enter focus guidance.',
      502,
      'empty_plan'
    );
  }

  const usedSlugs = new Set<string>();
  const runningInventory = [...inventory.items];

  const topics: AiBlogTopicPlanItem[] = rawTopics.slice(0, count).map((entry, idx) => {
    const rec = (entry && typeof entry === 'object' ? entry : {}) as Record<string, unknown>;
    const rawTitle = typeof rec.title === 'string' && rec.title.trim() ? rec.title.trim().slice(0, 120) : `UK Web Engineering Guide ${idx + 1}`;
    let slug = normalizeSlugStrict(typeof rec.slug === 'string' ? rec.slug : rawTitle, `uk-guide-${idx + 1}`);
    if (usedSlugs.has(slug)) {
      slug = `${slug}-${idx + 1}`.slice(0, BLUEPRINT_LIMITS.blogArticle.slug);
    }
    usedSlugs.add(slug);

    const category =
      typeof rec.category === 'string' && rec.category.trim()
        ? rec.category.trim().slice(0, BLUEPRINT_LIMITS.blogArticle.category)
        : 'Technical Guide';
    const primaryTopic =
      typeof rec.primaryTopic === 'string' && rec.primaryTopic.trim()
        ? rec.primaryTopic.trim().slice(0, 90)
        : rawTitle;
    const rawIntent = String(rec.searchIntent || 'informational');
    const searchIntent: AiBlogTopicPlanItem['searchIntent'] =
      rawIntent === 'commercial' || rawIntent === 'technical' || rawIntent === 'comparison'
        ? rawIntent
        : 'informational';

    const service = resolveValidServiceRoute(
      typeof rec.relatedServicePath === 'string' ? rec.relatedServicePath : undefined
    );
    const companion = resolveValidCompanionPost(
      typeof rec.companionPostPath === 'string' ? rec.companionPostPath : undefined,
      undefined,
      inventory
    );
    const similarityWarnings = evaluateBlogSimilarity(
      { title: rawTitle, slug, primaryTopic },
      runningInventory
    );

    runningInventory.push({
      slug,
      title: rawTitle,
      category,
      status: 'draft',
      source: 'cms',
      primaryHint: `${rawTitle} ${primaryTopic}`,
    });

    return {
      order: idx + 1,
      title: rawTitle,
      slug,
      category,
      primaryTopic,
      searchIntent,
      targetKeywords: cleanStringList(rec.targetKeywords, 6, 48),
      angleSummary:
        typeof rec.angleSummary === 'string'
          ? rec.angleSummary.trim().slice(0, 260)
          : 'Practical step-by-step engineering guide for UK business teams.',
      relatedServicePath: service.path,
      relatedServiceLabel: service.label,
      companionPostPath: companion.path,
      companionPostLabel: companion.label,
      similarityWarnings,
    };
  });

  return {
    model: AI_BLOG_MODEL,
    topics,
    generatedAt: new Date().toISOString(),
  };
}

export async function generateSingleBlogDraft(
  topic: Partial<AiBlogTopicPlanItem> & { title: string },
  inventory: BlogContentInventory,
  options?: {
    clientRequestId?: string;
    revisionNote?: string;
    bypassIdempotency?: boolean;
  }
): Promise<GeneratedBlogDraft> {
  const reqId = (options?.clientRequestId || '').trim() || crypto.randomUUID();
  if (!options?.bypassIdempotency && options?.clientRequestId) {
    const cached = idempotencyCache.get(reqId);
    if (cached && Date.now() - cached.createdAt < 1000 * 60 * 30) {
      return cached.draft;
    }
  }

  const client = createGeminiClient();
  const titleClean = topic.title.trim().slice(0, BLUEPRINT_LIMITS.blogArticle.title);
  if (!titleClean) {
    throw new AiBlogGenerationError('Article title is required for generation.', 400, 'missing_title');
  }

  const targetSlug = normalizeSlugStrict(topic.slug || titleClean, 'uk-web-guide');
  const service = resolveValidServiceRoute(topic.relatedServicePath, topic.relatedServiceLabel);
  const companion = resolveValidCompanionPost(
    topic.companionPostPath,
    topic.companionPostLabel,
    inventory
  );

  const existingPublishedList = inventory.publishedCompanionLinks
    .map((c) => `- [${c.label}](${c.path})`)
    .join('\n');

  const prompt = [
    `Write a complete, genuinely useful, publication-ready UK technical blog draft for WPCarePoint.`,
    `Requested Title: ${titleClean}`,
    `Suggested Slug: ${targetSlug}`,
    topic.category ? `Category: ${topic.category}` : '',
    topic.primaryTopic ? `Primary Topic: ${topic.primaryTopic}` : '',
    topic.searchIntent ? `Search Intent: ${topic.searchIntent}` : '',
    topic.targetKeywords?.length ? `Related Keywords to weave naturally: ${topic.targetKeywords.join(', ')}` : '',
    topic.angleSummary ? `Editorial Angle: ${topic.angleSummary}` : '',
    options?.revisionNote?.trim() ? `Owner Revision Instruction: ${options.revisionNote.trim().slice(0, 400)}` : '',
    '',
    'REQUIRED INTERNAL LINKS TO INCLUDE NATURALLY IN bodyMarkdown:',
    `- Service link: [${service.label}](${service.path})`,
    `- Companion published article link: [${companion.label}](${companion.path})`,
    '- Optional consultation link: [Book a consultation](/book-appointment/) or [Contact WPCarePoint](/contact/)',
    '',
    'OTHER VALID PUBLISHED BLOG LINKS (if relevant):',
    existingPublishedList,
    '',
    'REQUIREMENTS:',
    '- bodyMarkdown: 900 to 1,400 words in clean Markdown (do NOT repeat the H1 title — start with a crisp intro paragraph or H2).',
    '- Include clear H2 and H3 headings, practical steps, a structured Markdown comparison/decision table, a concise UK implementation checklist, and 3–4 short FAQs under `## Frequently Asked Questions`.',
    '- metaTitle: <= 60 characters, compelling and natural.',
    '- description: 120–155 characters, natural search snippet.',
    '- excerpt: 1–2 engaging sentences for the blog hub card (<= 240 chars).',
    '- summaryAnswer: concise 2-sentence direct answer for the Quick Answer box (<= 360 chars).',
    '- featuredImageSuggestion: brief description of an editorial diagram/illustration (do NOT invent a fake URL).',
    '- featuredImageAlt: descriptive accessible alt text (<= 140 chars).',
    '- imagePrompt: detailed art-direction prompt matching WPCarePoint clean teal (#00749c), deep navy (#003b4f), crisp white editorial graphic aesthetic (no text overlays).',
    '- tags: 3–6 concise relevant tags.',
    '- verificationFlags: list any claim the human editor should double-check before publishing (or empty array if none).',
    '- ZERO fabricated statistics, fake client stories, pricing figures (£), ranking guarantees, or external citations.',
  ]
    .filter(Boolean)
    .join('\n');

  const rawText = await withRetry(async () => {
    const interaction = await client.interactions.create({
      model: AI_BLOG_MODEL,
      input: prompt,
      system_instruction: WPC_SYSTEM_INSTRUCTION,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: ARTICLE_RESPONSE_SCHEMA,
      },
      store: false,
    });
    return interaction.output_text || '';
  });

  const parsed = safeParseJsonObject<Record<string, unknown>>(rawText);
  const bodyMarkdown = sanitizeBlogMarkdown(
    String(parsed.bodyMarkdown || '').trim().slice(0, BLUEPRINT_LIMITS.blogArticle.bodyMarkdown)
  );
  if (bodyMarkdown.length < 300) {
    throw new AiBlogGenerationError(
      'Gemini returned an incomplete article body. Retry regenerating this article.',
      502,
      'incomplete_ai_article'
    );
  }

  const finalTitle = String(parsed.title || titleClean).trim().slice(0, BLUEPRINT_LIMITS.blogArticle.title);
  const finalSlug = normalizeSlugStrict(String(parsed.slug || targetSlug), targetSlug);
  const finalDescription = String(parsed.description || parsed.excerpt || '')
    .trim()
    .slice(0, BLUEPRINT_LIMITS.blogArticle.description);
  const finalExcerpt = String(parsed.excerpt || finalDescription)
    .trim()
    .slice(0, BLUEPRINT_LIMITS.blogArticle.excerpt);
  const finalMetaTitle = String(parsed.metaTitle || finalTitle)
    .trim()
    .slice(0, BLUEPRINT_LIMITS.blogArticle.metaTitle);
  const finalSummaryAnswer = String(parsed.summaryAnswer || finalExcerpt)
    .trim()
    .slice(0, BLUEPRINT_LIMITS.blogArticle.summaryAnswer);
  const finalCategory = String(parsed.category || topic.category || 'Technical Guide')
    .trim()
    .slice(0, BLUEPRINT_LIMITS.blogArticle.category);

  const primaryTopic = String(parsed.primaryTopic || topic.primaryTopic || finalTitle)
    .trim()
    .slice(0, 90);
  const resolvedService = resolveValidServiceRoute(
    String(parsed.relatedServicePath || service.path),
    service.label
  );
  const resolvedCompanion = resolveValidCompanionPost(
    String(parsed.companionPostPath || companion.path),
    companion.label,
    inventory
  );

  const aiFlags = cleanStringList(parsed.verificationFlags, 8, 220);
  const autoFlags = detectVerificationFlags(`${finalTitle}\n${finalDescription}\n${bodyMarkdown}`);
  const verificationFlags = Array.from(new Set([...aiFlags, ...autoFlags]));

  const similarityWarnings = evaluateBlogSimilarity(
    { title: finalTitle, slug: finalSlug, primaryTopic },
    inventory.items
  );

  const draft: GeneratedBlogDraft = {
    clientRequestId: reqId,
    title: finalTitle,
    slug: finalSlug,
    metaTitle: finalMetaTitle,
    description: finalDescription,
    excerpt: finalExcerpt,
    summaryAnswer: finalSummaryAnswer,
    category: finalCategory,
    tags: cleanStringList(parsed.tags, BLUEPRINT_LIMITS.blogArticle.maxTags, BLUEPRINT_LIMITS.blogArticle.tag),
    primaryTopic,
    relatedKeywords: cleanStringList(parsed.relatedKeywords, 8, 60),
    featuredImageSuggestion: String(parsed.featuredImageSuggestion || '')
      .trim()
      .slice(0, 220),
    featuredImageAlt: String(parsed.featuredImageAlt || finalTitle)
      .trim()
      .slice(0, BLUEPRINT_LIMITS.blogArticle.featuredImageAlt),
    imagePrompt: String(parsed.imagePrompt || '')
      .trim()
      .slice(0, 600),
    relatedServicePath: resolvedService.path,
    relatedServiceLabel: resolvedService.label,
    companionPostPath: resolvedCompanion.path,
    companionPostLabel: resolvedCompanion.label,
    readingTime: estimateReadingTime(bodyMarkdown),
    author: AI_BLOG_DEFAULT_AUTHOR,
    bodyMarkdown,
    // STRICT MANDATORY RULE: Always draft. Never auto-publish.
    status: 'draft',
    createdAt: new Date().toISOString(),
    generationSource: 'gemini_ai',
    modelUsed: AI_BLOG_MODEL,
    similarityWarnings,
    verificationFlags,
  };

  idempotencyCache.set(reqId, { createdAt: Date.now(), draft });
  pruneIdempotencyCache();
  return draft;
}

export function buildDraftSavePayload(
  draft: Partial<GeneratedBlogDraft> & {
    title?: string;
    slug?: string;
    description?: string;
    bodyMarkdown?: string;
    featuredImageUrl?: string;
    featuredImageAlt?: string;
  }
): Record<string, unknown> {
  const title = String(draft.title || '').trim().slice(0, BLUEPRINT_LIMITS.blogArticle.title);
  const slug = normalizeSlugStrict(String(draft.slug || title), 'uk-web-guide');
  const bodyMarkdown = sanitizeBlogMarkdown(
    String(draft.bodyMarkdown || '').trim().slice(0, BLUEPRINT_LIMITS.blogArticle.bodyMarkdown)
  );
  const excerpt = String(draft.excerpt || '').trim().slice(0, BLUEPRINT_LIMITS.blogArticle.excerpt);
  const description = String(draft.description || excerpt)
    .trim()
    .slice(0, BLUEPRINT_LIMITS.blogArticle.description);
  const today = new Date().toISOString().slice(0, 10);
  const service = resolveValidServiceRoute(draft.relatedServicePath, draft.relatedServiceLabel);

  const rawImg = typeof draft.featuredImageUrl === 'string' ? draft.featuredImageUrl.trim() : '';
  const safeImg = rawImg && isSafeBlogImageUrl(rawImg) ? rawImg : '';

  const tags = cleanStringList(
    draft.tags || [],
    BLUEPRINT_LIMITS.blogArticle.maxTags,
    BLUEPRINT_LIMITS.blogArticle.tag
  );

  // STRICT RULE: AI & import save paths ALWAYS force status = 'draft'
  return {
    title,
    slug,
    metaTitle: String(draft.metaTitle || title).trim().slice(0, BLUEPRINT_LIMITS.blogArticle.metaTitle),
    description,
    ...(excerpt ? { excerpt } : {}),
    summaryAnswer: String(draft.summaryAnswer || excerpt || description)
      .trim()
      .slice(0, BLUEPRINT_LIMITS.blogArticle.summaryAnswer),
    category: String(draft.category || 'Technical Guide').trim().slice(0, BLUEPRINT_LIMITS.blogArticle.category),
    ...(tags.length > 0 ? { tags } : {}),
    ...(safeImg ? { featuredImageUrl: safeImg } : {}),
    ...(draft.featuredImageAlt
      ? { featuredImageAlt: String(draft.featuredImageAlt).trim().slice(0, BLUEPRINT_LIMITS.blogArticle.featuredImageAlt) }
      : {}),
    datePublished: today,
    dateModified: today,
    readingTime: draft.readingTime?.trim() || estimateReadingTime(bodyMarkdown),
    author: String(draft.author || AI_BLOG_DEFAULT_AUTHOR).trim().slice(0, BLUEPRINT_LIMITS.blogArticle.author) || AI_BLOG_DEFAULT_AUTHOR,
    relatedServicePath: service.path,
    relatedServiceLabel: service.label,
    companionPostPath:
      typeof draft.companionPostPath === 'string' && draft.companionPostPath.startsWith('/') && !draft.companionPostPath.startsWith('//')
        ? draft.companionPostPath.slice(0, BLUEPRINT_LIMITS.blogArticle.companionPostPath)
        : '',
    companionPostLabel: String(draft.companionPostLabel || '').trim().slice(0, BLUEPRINT_LIMITS.blogArticle.companionPostLabel),
    bodyMarkdown,
    status: 'draft',
    isBuiltInOverride: false,
  };
}

export function parseAndValidateManualBlogJsonImport(
  rawJson: unknown,
  inventory: BlogContentInventory
): { drafts: GeneratedBlogDraft[]; rejected: Array<{ index: number; reason: string }> } {
  let items: unknown[] = [];
  if (typeof rawJson === 'string') {
    let parsed: unknown;
    try {
      parsed = JSON.parse(rawJson);
    } catch {
      throw new AiBlogGenerationError('Invalid JSON payload. Check syntax and try again.', 400, 'invalid_json');
    }
    items = Array.isArray(parsed)
      ? parsed
      : parsed && typeof parsed === 'object' && Array.isArray((parsed as { articles?: unknown[] }).articles)
        ? (parsed as { articles: unknown[] }).articles
        : [parsed];
  } else if (Array.isArray(rawJson)) {
    items = rawJson;
  } else if (rawJson && typeof rawJson === 'object' && Array.isArray((rawJson as { articles?: unknown[] }).articles)) {
    items = (rawJson as { articles: unknown[] }).articles;
  } else if (rawJson && typeof rawJson === 'object') {
    items = [rawJson];
  } else {
    throw new AiBlogGenerationError('Provide a JSON article object or array of articles.', 400, 'invalid_json');
  }

  if (items.length === 0) {
    throw new AiBlogGenerationError('JSON payload contains no articles.', 400, 'empty_import');
  }
  if (items.length > 25) {
    throw new AiBlogGenerationError('Import up to 25 articles per batch.', 400, 'import_too_large');
  }

  const drafts: GeneratedBlogDraft[] = [];
  const rejected: Array<{ index: number; reason: string }> = [];
  const runningInventory = [...inventory.items];

  items.forEach((entry, index) => {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
      rejected.push({ index, reason: 'Entry is not a JSON object.' });
      return;
    }
    const rec = entry as Record<string, unknown>;
    const title = typeof rec.title === 'string' ? rec.title.trim().slice(0, BLUEPRINT_LIMITS.blogArticle.title) : '';
    const bodyRaw = typeof rec.bodyMarkdown === 'string' ? rec.bodyMarkdown : '';
    const bodyMarkdown = sanitizeBlogMarkdown(bodyRaw.trim().slice(0, BLUEPRINT_LIMITS.blogArticle.bodyMarkdown));

    if (!title) {
      rejected.push({ index, reason: 'Missing required "title" string.' });
      return;
    }
    if (bodyMarkdown.length < 120) {
      rejected.push({ index, reason: `"${title}" bodyMarkdown must be at least 120 characters.` });
      return;
    }
    if (/<script[\s>]|javascript:|vbscript:/i.test(bodyRaw)) {
      rejected.push({ index, reason: `"${title}" contains unsafe HTML/script content.` });
      return;
    }
    if (typeof rec.featuredImageUrl === 'string' && rec.featuredImageUrl.trim() && !isSafeBlogImageUrl(rec.featuredImageUrl.trim())) {
      rejected.push({ index, reason: `"${title}" has an unsafe featuredImageUrl.` });
      return;
    }

    const slug = normalizeSlugStrict(typeof rec.slug === 'string' ? rec.slug : title, `import-draft-${index + 1}`);
    const description = typeof rec.description === 'string'
      ? rec.description.trim().slice(0, BLUEPRINT_LIMITS.blogArticle.description)
      : '';
    const excerpt = typeof rec.excerpt === 'string' && rec.excerpt.trim()
      ? rec.excerpt.trim().slice(0, BLUEPRINT_LIMITS.blogArticle.excerpt)
      : description;
    const finalDescription = description || excerpt.slice(0, BLUEPRINT_LIMITS.blogArticle.description);
    if (!finalDescription) {
      rejected.push({ index, reason: `"${title}" requires either "description" or "excerpt".` });
      return;
    }

    const service = resolveValidServiceRoute(
      typeof rec.relatedServicePath === 'string' ? rec.relatedServicePath : undefined,
      typeof rec.relatedServiceLabel === 'string' ? rec.relatedServiceLabel : undefined
    );
    const companion = resolveValidCompanionPost(
      typeof rec.companionPostPath === 'string' ? rec.companionPostPath : undefined,
      typeof rec.companionPostLabel === 'string' ? rec.companionPostLabel : undefined,
      inventory
    );
    const primaryTopic =
      typeof rec.primaryTopic === 'string' && rec.primaryTopic.trim()
        ? rec.primaryTopic.trim().slice(0, 90)
        : title;

    const similarityWarnings = evaluateBlogSimilarity({ title, slug, primaryTopic }, runningInventory);
    const verificationFlags = detectVerificationFlags(`${title}\n${finalDescription}\n${bodyMarkdown}`);

    runningInventory.push({
      slug,
      title,
      category: typeof rec.category === 'string' ? rec.category.trim() : 'Technical Guide',
      status: 'draft',
      source: 'cms',
      primaryHint: `${title} ${primaryTopic}`,
    });

    drafts.push({
      clientRequestId: crypto.randomUUID(),
      title,
      slug,
      metaTitle: (typeof rec.metaTitle === 'string' && rec.metaTitle.trim() ? rec.metaTitle.trim() : title).slice(0, BLUEPRINT_LIMITS.blogArticle.metaTitle),
      description: finalDescription,
      excerpt,
      summaryAnswer: (typeof rec.summaryAnswer === 'string' && rec.summaryAnswer.trim() ? rec.summaryAnswer.trim() : excerpt).slice(0, BLUEPRINT_LIMITS.blogArticle.summaryAnswer),
      category: (typeof rec.category === 'string' && rec.category.trim() ? rec.category.trim() : 'Technical Guide').slice(0, BLUEPRINT_LIMITS.blogArticle.category),
      tags: cleanStringList(rec.tags, BLUEPRINT_LIMITS.blogArticle.maxTags, BLUEPRINT_LIMITS.blogArticle.tag),
      primaryTopic,
      relatedKeywords: cleanStringList(rec.relatedKeywords, 8, 60),
      featuredImageSuggestion: typeof rec.featuredImageSuggestion === 'string' ? rec.featuredImageSuggestion.trim().slice(0, 220) : '',
      featuredImageAlt: (typeof rec.featuredImageAlt === 'string' && rec.featuredImageAlt.trim() ? rec.featuredImageAlt.trim() : title).slice(0, BLUEPRINT_LIMITS.blogArticle.featuredImageAlt),
      imagePrompt: typeof rec.imagePrompt === 'string' ? rec.imagePrompt.trim().slice(0, 600) : '',
      relatedServicePath: service.path,
      relatedServiceLabel: service.label,
      companionPostPath: companion.path,
      companionPostLabel: companion.label,
      readingTime: estimateReadingTime(bodyMarkdown),
      author: (typeof rec.author === 'string' && rec.author.trim() ? rec.author.trim() : AI_BLOG_DEFAULT_AUTHOR).slice(0, BLUEPRINT_LIMITS.blogArticle.author),
      bodyMarkdown,
      // STRICT MANDATORY RULE: Imported drafts are NEVER auto-published.
      status: 'draft',
      createdAt: new Date().toISOString(),
      generationSource: 'manual_json_import',
      modelUsed: null,
      similarityWarnings,
      verificationFlags,
    });
  });

  return { drafts, rejected };
}

export function validatePublishReadiness(
  post: BlogArticleDoc,
  allCmsPosts: BlogArticleDoc[],
  builtInSlugs?: Set<string>
): PublishReadinessResult {
  const builtIns = builtInSlugs ?? getBuiltInBlogSlugsServer();
  const blockers: string[] = [];
  const warnings: string[] = [];
  const checks: PublishReadinessResult['checks'] = [];

  const titleOk = Boolean(post.title && post.title.trim().length >= 10);
  checks.push({
    id: 'title',
    label: 'Article title',
    passed: titleOk,
    detail: titleOk ? 'Title is present and descriptive.' : 'Title must be at least 10 characters.',
  });
  if (!titleOk) blockers.push('Article title must be at least 10 characters.');

  const slugValid = Boolean(post.slug && /^[a-z0-9-]+$/.test(post.slug));
  const cmsDup = allCmsPosts.find(
    (other) => other.id !== post.id && other.slug.toLowerCase() === post.slug.toLowerCase()
  );
  const builtInConflict = builtIns.has(post.slug.toLowerCase()) && !post.isBuiltInOverride;
  const slugOk = slugValid && !cmsDup && !builtInConflict;
  checks.push({
    id: 'slug',
    label: 'Unique URL slug',
    passed: slugOk,
    detail: !slugValid
      ? 'Slug must contain lowercase letters, numbers, and hyphens only.'
      : cmsDup
        ? `Collides with existing CMS post "${cmsDup.title}".`
        : builtInConflict
          ? `Reserved by built-in published guide "/blog/${post.slug}/".`
          : `/blog/${post.slug}/ is unique.`,
  });
  if (!slugOk) {
    blockers.push(
      !slugValid
        ? 'URL slug format is invalid.'
        : cmsDup
          ? `Slug "/blog/${post.slug}/" is already used by "${cmsDup.title}".`
          : `Slug "/blog/${post.slug}/" is reserved by a built-in published guide.`
    );
  }

  const descLen = (post.description || '').trim().length;
  const descOk = descLen >= 40 && descLen <= BLUEPRINT_LIMITS.blogArticle.description;
  checks.push({
    id: 'description',
    label: 'Meta description',
    passed: descOk,
    detail: descOk
      ? `${descLen} characters (good for search snippets).`
      : `Meta description should be 40–${BLUEPRINT_LIMITS.blogArticle.description} characters (currently ${descLen}).`,
  });
  if (!descOk) blockers.push(`Meta description must be 40–${BLUEPRINT_LIMITS.blogArticle.description} characters.`);

  const metaTitleLen = (post.metaTitle || post.title || '').trim().length;
  const metaTitleOk = metaTitleLen >= 10 && metaTitleLen <= BLUEPRINT_LIMITS.blogArticle.metaTitle;
  checks.push({
    id: 'metaTitle',
    label: 'SEO meta title',
    passed: metaTitleOk,
    detail: metaTitleOk
      ? `${metaTitleLen} characters.`
      : `SEO title should be 10–${BLUEPRINT_LIMITS.blogArticle.metaTitle} characters (currently ${metaTitleLen}).`,
  });
  if (!metaTitleOk) warnings.push(`SEO title length (${metaTitleLen}) is outside recommended range.`);

  const bodyWords = (post.bodyMarkdown || '').trim().split(/\s+/).filter(Boolean).length;
  const bodyOk = bodyWords >= 120 && (post.bodyMarkdown || '').trim().length >= 500;
  checks.push({
    id: 'body',
    label: 'Article body content',
    passed: bodyOk,
    detail: bodyOk
      ? `${bodyWords} words ready for publication.`
      : `Article body is too short (${bodyWords} words; minimum 120 words required).`,
  });
  if (!bodyOk) blockers.push('Article body must contain at least 120 words (500+ characters) before publishing.');

  const catOk = Boolean(post.category && post.category.trim().length > 0);
  const authorOk = Boolean(post.author && post.author.trim().length > 0);
  checks.push({
    id: 'meta',
    label: 'Category & author',
    passed: catOk && authorOk,
    detail: catOk && authorOk ? `${post.category} · ${post.author}` : 'Category and author are required.',
  });
  if (!catOk || !authorOk) blockers.push('Category and author are required before publishing.');

  const serviceOk =
    Boolean(post.relatedServicePath) &&
    (VALID_ROUTE_SET.has(post.relatedServicePath) ||
      (post.relatedServicePath.startsWith('/') && !post.relatedServicePath.startsWith('//')));
  checks.push({
    id: 'internalLink',
    label: 'Related service link',
    passed: serviceOk,
    detail: serviceOk ? post.relatedServicePath : 'Choose a valid internal service link.',
  });
  if (!serviceOk) blockers.push('Related service link must be a valid internal site path.');

  const bannedHit = BANNED_COMPARATIVE_PATTERNS.find((pat) =>
    pat.test(`${post.title}\n${post.description}\n${post.bodyMarkdown}`)
  );
  checks.push({
    id: 'brandGuard',
    label: 'Brand & contact rules',
    passed: !bannedHit,
    detail: bannedHit
      ? `Blocked restricted phrase/email (${bannedHit.source}).`
      : 'No restricted brand phrases or forbidden emails detected.',
  });
  if (bannedHit) {
    blockers.push(`Remove restricted phrase or email (${bannedHit.source}) before publishing.`);
  }

  const contentFlags = detectVerificationFlags(`${post.title}\n${post.description}\n${post.bodyMarkdown}`);
  for (const flag of contentFlags) {
    warnings.push(flag);
  }

  return {
    canPublish: blockers.length === 0,
    blockers,
    warnings: Array.from(new Set(warnings)),
    checks,
  };
}
