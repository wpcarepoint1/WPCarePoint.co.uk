import type { BlogArticleDoc, PageSeoDoc } from './adminTypes';
import { BUILTIN_BLOG_SLUGS } from './blogContent';
import {
  evaluateSeoCatalogHealth,
  routePathToSeoDocId,
  SEO_DESCRIPTION_RECOMMENDED_MAX,
  SEO_TITLE_RECOMMENDED_MAX,
  type CanonicalRouteSeoEntry,
} from './seoRegistry';

export type ServiceTier = 'Core Service' | 'Supporting Service' | 'Hub & Partner';
export type AuditCheckStatus = 'pass' | 'warn' | 'fail';
export type ServiceAuditSeverity = 'healthy' | 'warning' | 'critical';

export const SERP_TITLE_DESKTOP_MAX_PX = 580;
export const SERP_TITLE_DESKTOP_WARN_PX = 550;
export const SERP_TITLE_MIN_CHARS = 30;
export const SERP_DESC_DESKTOP_MAX_PX = 920;
export const SERP_DESC_MOBILE_WARN_PX = 680;
export const SERP_DESC_MIN_CHARS = 110;
export const SERP_DESC_HARD_MIN_CHARS = 70;

export interface ServiceMetadataCheck {
  id:
    | 'title-length'
    | 'title-pixel-width'
    | 'title-unique'
    | 'title-topic-uk'
    | 'desc-length'
    | 'desc-pixel-width'
    | 'desc-unique'
    | 'desc-cta-alignment';
  field: 'title' | 'description' | 'cross-route';
  label: string;
  status: AuditCheckStatus;
  detail: string;
  suggestion?: string;
}

export interface ServiceMetadataAuditItem {
  routePath: string;
  docId: string;
  canonicalUrl: string;
  pageLabel: string;
  tier: ServiceTier;
  schemaType: string;
  coreProtected: boolean;
  isCustomised: boolean;
  override: PageSeoDoc | null;
  base: CanonicalRouteSeoEntry;
  defaultTitle: string;
  defaultDescription: string;
  effectiveTitle: string;
  effectiveDescription: string;
  effectiveOgTitle: string;
  effectiveOgDescription: string;
  robotsIndex: boolean;
  titleLength: number;
  titlePixelWidth: number;
  descLength: number;
  descPixelWidth: number;
  duplicateTitleRoutes: string[];
  duplicateDescRoutes: string[];
  similarTitleSibling: { routePath: string; pageLabel: string; similarityPct: number } | null;
  checks: ServiceMetadataCheck[];
  checksPassed: number;
  checksTotal: number;
  severity: ServiceAuditSeverity;
  primaryIssue: string | null;
  topicKeywords: string[];
}

export interface ServiceMetadataAuditSummary {
  auditedAt: string;
  totalServices: number;
  coreCount: number;
  supportingCount: number;
  hubPartnerCount: number;
  healthyCount: number;
  warningCount: number;
  criticalCount: number;
  customisedCount: number;
  totalChecksPassed: number;
  totalChecksPossible: number;
  duplicateCollisions: number;
  noindexCount: number;
  items: ServiceMetadataAuditItem[];
}

interface ServiceProfileSpec {
  tier: ServiceTier;
  topicKeywords: string[];
}

const SERVICE_ROUTE_PROFILES: Record<string, ServiceProfileSpec> = {
  '/services/': {
    tier: 'Hub & Partner',
    topicKeywords: ['services', 'wordpress', 'woocommerce', 'ai'],
  },
  '/services/website-development/': {
    tier: 'Core Service',
    topicKeywords: ['website', 'development', 'wordpress', 'react'],
  },
  '/services/ecommerce-development/': {
    tier: 'Core Service',
    topicKeywords: ['woocommerce', 'ecommerce', 'store', 'checkout'],
  },
  '/services/ai-business-automation/': {
    tier: 'Core Service',
    topicKeywords: ['ai', 'automation', 'workflow', 'workflows'],
  },
  '/services/website-care-support/': {
    tier: 'Core Service',
    topicKeywords: ['maintenance', 'care', 'wordpress', 'support'],
  },
  '/services/ai-search-optimisation/': {
    tier: 'Core Service',
    topicKeywords: ['seo', 'ai search', 'aio', 'geo'],
  },
  '/wordpress-speed-optimisation/': {
    tier: 'Core Service',
    topicKeywords: ['speed', 'cwv', 'core web vitals', 'wordpress'],
  },
  '/services/search-engine-optimisation/': {
    tier: 'Supporting Service',
    topicKeywords: ['seo', 'technical', 'on-page', 'search'],
  },
  '/services/custom-web-solutions-integrations/': {
    tier: 'Supporting Service',
    topicKeywords: ['custom', 'api', 'integrations', 'wordpress'],
  },
  '/services/ai-powered-website-development/': {
    tier: 'Supporting Service',
    topicKeywords: ['ai', 'website', 'development', 'ai-powered'],
  },
  '/services/branding-brand-identity/': {
    tier: 'Supporting Service',
    topicKeywords: ['branding', 'brand', 'identity', 'visual'],
  },
  '/services/digital-marketing-online-growth/': {
    tier: 'Supporting Service',
    topicKeywords: ['marketing', 'growth', 'conversion', 'seo'],
  },
  '/services/cybersecurity-website-protection/': {
    tier: 'Supporting Service',
    topicKeywords: ['cybersecurity', 'security', 'hardening', 'malware', 'protection'],
  },
  '/services/booking-appointment-systems/': {
    tier: 'Supporting Service',
    topicKeywords: ['booking', 'appointment', 'scheduling', 'calendar'],
  },
  '/services/ai-chatbot-development/': {
    tier: 'Supporting Service',
    topicKeywords: ['chatbot', 'ai', 'assistant', 'handover'],
  },
  '/services/custom-software-development/': {
    tier: 'Supporting Service',
    topicKeywords: ['software', 'portal', 'dashboard', 'application'],
  },
  '/services/erp-business-management-systems/': {
    tier: 'Supporting Service',
    topicKeywords: ['erp', 'inventory', 'crm', 'business management'],
  },
  '/services/mobile-app-development/': {
    tier: 'Supporting Service',
    topicKeywords: ['mobile', 'app', 'cross-platform', 'pwa'],
  },
  '/industries/healthcare-solutions/': {
    tier: 'Hub & Partner',
    topicKeywords: ['healthcare', 'clinic', 'patient', 'appointment'],
  },
  '/white-label-wordpress-support-uk/': {
    tier: 'Hub & Partner',
    topicKeywords: ['white-label', 'white label', 'wordpress', 'agencies', 'agency'],
  },
  '/technology-solutions/': {
    tier: 'Hub & Partner',
    topicKeywords: ['technologies', 'solutions', 'development', 'web'],
  },
  '/portfolio/': {
    tier: 'Hub & Partner',
    topicKeywords: ['portfolio', 'projects', 'case studies', 'development'],
  },
};

export const SERVICE_ROUTE_SET = new Set(Object.keys(SERVICE_ROUTE_PROFILES));

const UK_SIGNALS = [
  'uk',
  'united kingdom',
  'gbp',
  'surrey',
  'british',
  'en-gb',
  'vat',
  'pecr',
];

const CTA_SIGNALS = [
  'enquire',
  'request',
  'explore',
  'scope',
  'start',
  'book',
  'view',
  'discuss',
  'get in touch',
  'see our',
  'contact',
  'schedule',
  'audit',
];

const STOP_WORDS = new Set([
  'and',
  'for',
  'the',
  'with',
  'your',
  'our',
  'into',
  'from',
  'that',
  'this',
  'built',
  'clean',
  'full',
  'uk',
  'wpcarepoint',
]);

// Character width factors at 20px Arial (Google desktop SERP title font)
const NARROW_CHARS = new Set(['i', 'l', 'I', 'j', 'f', 't', 'r', '.', ',', ':', ';', '!', '|', "'", '`', ' ']);
const SEMI_NARROW_CHARS = new Set(['(', ')', '[', ']', '-', '/', '1']);
const WIDE_LOWER_CHARS = new Set(['m', 'w']);
const WIDE_UPPER_CHARS = new Set(['M', 'W', 'G', 'O', 'Q', 'D', 'H', 'N', 'U', 'C', '&', '@', '%']);

/**
 * Estimates proportional SERP pixel width for Arial 20px titles and 14px descriptions.
 * Google UK truncates desktop titles around ~580px and desktop descriptions around ~920px.
 */
export function estimateSerpPixelWidth(
  rawText: string,
  variant: 'title' | 'description'
): number {
  const text = rawText.trim();
  if (!text) return 0;

  const scale = variant === 'title' ? 1 : 0.62; // ~5.95px avg per char for descriptions (920px ≈ 155 chars)
  let width20px = 0;

  for (const ch of text) {
    if (ch === ' ') {
      width20px += 5.4;
    } else if (NARROW_CHARS.has(ch)) {
      width20px += ch === 'f' || ch === 't' || ch === 'r' ? 6.8 : 4.8;
    } else if (SEMI_NARROW_CHARS.has(ch)) {
      width20px += 7.2;
    } else if (WIDE_UPPER_CHARS.has(ch)) {
      width20px += ch === 'M' || ch === 'W' ? 18.2 : 14.8;
    } else if (WIDE_LOWER_CHARS.has(ch)) {
      width20px += ch === 'w' ? 14.4 : 16.4;
    } else if (ch >= 'A' && ch <= 'Z') {
      width20px += 13.2;
    } else if (ch >= '0' && ch <= '9') {
      width20px += 11.1;
    } else if (ch === '—' || ch === '–') {
      width20px += ch === '—' ? 18.0 : 11.0;
    } else {
      width20px += 10.6;
    }
  }

  return Math.round(width20px * scale);
}

function tokenizeSignificantWords(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 2 && !STOP_WORDS.has(w))
  );
}

function computeJaccardPct(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let intersection = 0;
  for (const word of a) {
    if (b.has(word)) intersection += 1;
  }
  const union = a.size + b.size - intersection;
  return union > 0 ? Math.round((intersection / union) * 100) : 0;
}

function containsAnySignal(text: string, signals: string[]): boolean {
  const lower = text.toLowerCase();
  return signals.some((sig) => lower.includes(sig));
}

export function buildCustomBlogSeoEntries(
  blogArticles: BlogArticleDoc[]
): CanonicalRouteSeoEntry[] {
  return blogArticles
    .filter((a) => a.status === 'published' && !BUILTIN_BLOG_SLUGS.has(a.slug))
    .map((a) => {
      const routePath = `/blog/${a.slug}/`;
      return {
        docId: routePathToSeoDocId(routePath),
        routePath,
        canonicalUrl: `https://wpcarepoint.co.uk${routePath}`,
        pageLabel: a.title,
        category: 'Partner & Guides',
        schemaType: 'Article + BreadcrumbList',
        defaultTitle: a.metaTitle || a.title,
        defaultDescription: a.description,
        coreProtected: false,
      };
    });
}

export interface DraftEvaluationContext {
  routePath: string;
  tier: ServiceTier;
  topicKeywords: string[];
  allCatalogTitlesByRoute: Map<string, string>;
  allCatalogDescsByRoute: Map<string, string>;
  otherServiceTitleTokens: Array<{
    routePath: string;
    pageLabel: string;
    tokens: Set<string>;
  }>;
  robotsIndex: boolean;
}

export function evaluateSingleServiceMetadataDraft(
  draftTitle: string,
  draftDescription: string,
  ctx: DraftEvaluationContext
): {
  titleLength: number;
  titlePixelWidth: number;
  descLength: number;
  descPixelWidth: number;
  duplicateTitleRoutes: string[];
  duplicateDescRoutes: string[];
  similarTitleSibling: { routePath: string; pageLabel: string; similarityPct: number } | null;
  checks: ServiceMetadataCheck[];
  checksPassed: number;
  checksTotal: number;
  severity: ServiceAuditSeverity;
  primaryIssue: string | null;
} {
  const title = draftTitle.trim();
  const desc = draftDescription.trim();
  const titleLength = title.length;
  const descLength = desc.length;
  const titlePixelWidth = estimateSerpPixelWidth(title, 'title');
  const descPixelWidth = estimateSerpPixelWidth(desc, 'description');

  const normTitle = title.toLowerCase();
  const normDesc = desc.toLowerCase();

  const duplicateTitleRoutes: string[] = [];
  if (normTitle) {
    for (const [r, t] of ctx.allCatalogTitlesByRoute.entries()) {
      if (r !== ctx.routePath && t.trim().toLowerCase() === normTitle) {
        duplicateTitleRoutes.push(r);
      }
    }
  }

  const duplicateDescRoutes: string[] = [];
  if (normDesc) {
    for (const [r, d] of ctx.allCatalogDescsByRoute.entries()) {
      if (r !== ctx.routePath && d.trim().toLowerCase() === normDesc) {
        duplicateDescRoutes.push(r);
      }
    }
  }

  const myTitleTokens = tokenizeSignificantWords(title);
  let similarTitleSibling: {
    routePath: string;
    pageLabel: string;
    similarityPct: number;
  } | null = null;
  for (const sib of ctx.otherServiceTitleTokens) {
    if (sib.routePath === ctx.routePath) continue;
    const pct = computeJaccardPct(myTitleTokens, sib.tokens);
    if (pct >= 75 && (!similarTitleSibling || pct > similarTitleSibling.similarityPct)) {
      similarTitleSibling = {
        routePath: sib.routePath,
        pageLabel: sib.pageLabel,
        similarityPct: pct,
      };
    }
  }

  // 1. Title length check
  let titleLengthCheck: ServiceMetadataCheck;
  if (titleLength === 0) {
    titleLengthCheck = {
      id: 'title-length',
      field: 'title',
      label: 'Title character budget (30–60)',
      status: 'fail',
      detail: 'Meta title is empty.',
      suggestion: 'Write a 30–60 char service title naming the capability and UK market.',
    };
  } else if (titleLength < 20) {
    titleLengthCheck = {
      id: 'title-length',
      field: 'title',
      label: 'Title character budget (30–60)',
      status: 'fail',
      detail: `${titleLength} chars — critically short (under 20 chars).`,
      suggestion: 'Expand to 30–60 characters with the service scope and UK qualifier.',
    };
  } else if (titleLength < SERP_TITLE_MIN_CHARS) {
    titleLengthCheck = {
      id: 'title-length',
      field: 'title',
      label: 'Title character budget (30–60)',
      status: 'warn',
      detail: `${titleLength} chars — slightly brief (recommended 30–60 chars).`,
      suggestion: 'Add a clarifying modifier (e.g. Agency, Services, or UK scope) up to 60 chars.',
    };
  } else if (titleLength > SEO_TITLE_RECOMMENDED_MAX + 6) {
    titleLengthCheck = {
      id: 'title-length',
      field: 'title',
      label: 'Title character budget (30–60)',
      status: 'fail',
      detail: `${titleLength} chars — exceeds recommended ${SEO_TITLE_RECOMMENDED_MAX} chars and risks ellipsis truncation.`,
      suggestion: `Trim ${titleLength - SEO_TITLE_RECOMMENDED_MAX} characters to stay within 60 chars.`,
    };
  } else if (titleLength > SEO_TITLE_RECOMMENDED_MAX) {
    titleLengthCheck = {
      id: 'title-length',
      field: 'title',
      label: 'Title character budget (30–60)',
      status: 'warn',
      detail: `${titleLength} chars — slightly above ${SEO_TITLE_RECOMMENDED_MAX}-char guideline.`,
      suggestion: `Trim ${titleLength - SEO_TITLE_RECOMMENDED_MAX} character(s) if pixel width exceeds ${SERP_TITLE_DESKTOP_MAX_PX}px.`,
    };
  } else {
    titleLengthCheck = {
      id: 'title-length',
      field: 'title',
      label: 'Title character budget (30–60)',
      status: 'pass',
      detail: `${titleLength}/${SEO_TITLE_RECOMMENDED_MAX} chars — fits cleanly inside recommended window.`,
    };
  }

  // 2. Title pixel width check
  let titlePixelCheck: ServiceMetadataCheck;
  if (titlePixelWidth === 0) {
    titlePixelCheck = {
      id: 'title-pixel-width',
      field: 'title',
      label: `Title SERP pixel width (≤ ${SERP_TITLE_DESKTOP_MAX_PX}px)`,
      status: 'fail',
      detail: '0px — no title rendered in Google UK results.',
    };
  } else if (titlePixelWidth > SERP_TITLE_DESKTOP_MAX_PX + 35) {
    titlePixelCheck = {
      id: 'title-pixel-width',
      field: 'title',
      label: `Title SERP pixel width (≤ ${SERP_TITLE_DESKTOP_MAX_PX}px)`,
      status: 'fail',
      detail: `~${titlePixelWidth}px — exceeds Google UK ~${SERP_TITLE_DESKTOP_MAX_PX}px desktop headline limit.`,
      suggestion: 'Shorten wide characters/words (W/M or separators) below 580px.',
    };
  } else if (titlePixelWidth > SERP_TITLE_DESKTOP_MAX_PX) {
    titlePixelCheck = {
      id: 'title-pixel-width',
      field: 'title',
      label: `Title SERP pixel width (≤ ${SERP_TITLE_DESKTOP_MAX_PX}px)`,
      status: 'warn',
      detail: `~${titlePixelWidth}px — borderline vs Google UK ~${SERP_TITLE_DESKTOP_MAX_PX}px threshold.`,
      suggestion: 'Trim 1 short word or punctuation to avoid mid-word ellipsis on 20px Arial.',
    };
  } else {
    titlePixelCheck = {
      id: 'title-pixel-width',
      field: 'title',
      label: `Title SERP pixel width (≤ ${SERP_TITLE_DESKTOP_MAX_PX}px)`,
      status: 'pass',
      detail: `~${titlePixelWidth}px / ${SERP_TITLE_DESKTOP_MAX_PX}px (${Math.round(
        (titlePixelWidth / SERP_TITLE_DESKTOP_MAX_PX) * 100
      )}% used) — no desktop truncation.`,
    };
  }

  // 3. Title uniqueness & sibling cannibalisation check
  let titleUniqueCheck: ServiceMetadataCheck;
  if (duplicateTitleRoutes.length > 0) {
    titleUniqueCheck = {
      id: 'title-unique',
      field: 'cross-route',
      label: 'Title uniqueness across site',
      status: 'fail',
      detail: `Exact duplicate meta title also used by ${duplicateTitleRoutes.join(', ')}.`,
      suggestion: 'Differentiate the primary service noun or qualifier from colliding route(s).',
    };
  } else if (similarTitleSibling) {
    titleUniqueCheck = {
      id: 'title-unique',
      field: 'cross-route',
      label: 'Title uniqueness across site',
      status: 'warn',
      detail: `High word overlap (${similarTitleSibling.similarityPct}%) with "${similarTitleSibling.pageLabel}" (${similarTitleSibling.routePath}).`,
      suggestion: 'Ensure target intent stays distinct to prevent service keyword cannibalisation.',
    };
  } else {
    titleUniqueCheck = {
      id: 'title-unique',
      field: 'cross-route',
      label: 'Title uniqueness across site',
      status: 'pass',
      detail: 'Unique title across all canonical site pages, services, and blog guides.',
    };
  }

  // 4. Title topic & UK geo relevance
  const hasTopicMatch =
    ctx.topicKeywords.length === 0 || containsAnySignal(title, ctx.topicKeywords);
  const hasUkInTitle = containsAnySignal(title, UK_SIGNALS);
  let titleTopicUkCheck: ServiceMetadataCheck;
  if (!hasTopicMatch && !hasUkInTitle) {
    titleTopicUkCheck = {
      id: 'title-topic-uk',
      field: 'title',
      label: 'Service topic & UK intent',
      status: 'fail',
      detail: `Missing both core service topic (${ctx.topicKeywords.slice(0, 2).join(' / ')}) and UK targeting.`,
      suggestion: `Include "${ctx.topicKeywords[0]}" and "UK" in the title for Google UK relevance.`,
    };
  } else if (!hasTopicMatch) {
    titleTopicUkCheck = {
      id: 'title-topic-uk',
      field: 'title',
      label: 'Service topic & UK intent',
      status: 'warn',
      detail: `Title does not clearly include expected service terms (${ctx.topicKeywords.slice(0, 3).join(', ')}).`,
      suggestion: `Retain "${ctx.topicKeywords[0]}" near the start of the title tag.`,
    };
  } else if (!hasUkInTitle) {
    titleTopicUkCheck = {
      id: 'title-topic-uk',
      field: 'title',
      label: 'Service topic & UK intent',
      status: 'warn',
      detail: 'Topic matches, but explicit "UK" market qualifier is absent from the title.',
      suggestion: 'Append "UK" so British searchers recognise regional service alignment.',
    };
  } else {
    titleTopicUkCheck = {
      id: 'title-topic-uk',
      field: 'title',
      label: 'Service topic & UK intent',
      status: 'pass',
      detail: 'Clear primary service term paired with UK regional targeting.',
    };
  }

  // 5. Description length check
  let descLengthCheck: ServiceMetadataCheck;
  if (descLength === 0) {
    descLengthCheck = {
      id: 'desc-length',
      field: 'description',
      label: 'Description length (110–155)',
      status: 'fail',
      detail: 'Meta description is empty.',
      suggestion: 'Write 120–155 chars covering scope, UK relevance, and next step CTA.',
    };
  } else if (descLength < SERP_DESC_HARD_MIN_CHARS) {
    descLengthCheck = {
      id: 'desc-length',
      field: 'description',
      label: 'Description length (110–155)',
      status: 'fail',
      detail: `${descLength} chars — under minimum ${SERP_DESC_HARD_MIN_CHARS}-char threshold.`,
      suggestion: 'Expand with specific deliverables and a UK enquiry cue (target 120–155 chars).',
    };
  } else if (descLength < SERP_DESC_MIN_CHARS) {
    descLengthCheck = {
      id: 'desc-length',
      field: 'description',
      label: 'Description length (110–155)',
      status: 'warn',
      detail: `${descLength} chars — short of ideal ${SERP_DESC_MIN_CHARS}–${SEO_DESCRIPTION_RECOMMENDED_MAX} range.`,
      suggestion: 'Use remaining snippet space for technical standards (WCAG, HPOS, staging) or CTA.',
    };
  } else if (descLength > SEO_DESCRIPTION_RECOMMENDED_MAX + 10) {
    descLengthCheck = {
      id: 'desc-length',
      field: 'description',
      label: 'Description length (110–155)',
      status: 'fail',
      detail: `${descLength} chars — exceeds ${SEO_DESCRIPTION_RECOMMENDED_MAX} chars; tail CTA likely truncated.`,
      suggestion: `Trim ${descLength - SEO_DESCRIPTION_RECOMMENDED_MAX} characters so the closing CTA stays visible.`,
    };
  } else if (descLength > SEO_DESCRIPTION_RECOMMENDED_MAX) {
    descLengthCheck = {
      id: 'desc-length',
      field: 'description',
      label: 'Description length (110–155)',
      status: 'warn',
      detail: `${descLength} chars — slightly over ${SEO_DESCRIPTION_RECOMMENDED_MAX}-char guideline.`,
      suggestion: `Trim ${descLength - SEO_DESCRIPTION_RECOMMENDED_MAX} character(s) to guarantee clean display.`,
    };
  } else {
    descLengthCheck = {
      id: 'desc-length',
      field: 'description',
      label: 'Description length (110–155)',
      status: 'pass',
      detail: `${descLength}/${SEO_DESCRIPTION_RECOMMENDED_MAX} chars — optimal snippet utilisation.`,
    };
  }

  // 6. Description pixel width check
  let descPixelCheck: ServiceMetadataCheck;
  if (descPixelWidth === 0) {
    descPixelCheck = {
      id: 'desc-pixel-width',
      field: 'description',
      label: `Description SERP width (≤ ${SERP_DESC_DESKTOP_MAX_PX}px)`,
      status: 'fail',
      detail: '0px — Google will auto-generate a snippet from page body.',
    };
  } else if (descPixelWidth > SERP_DESC_DESKTOP_MAX_PX + 40) {
    descPixelCheck = {
      id: 'desc-pixel-width',
      field: 'description',
      label: `Description SERP width (≤ ${SERP_DESC_DESKTOP_MAX_PX}px)`,
      status: 'fail',
      detail: `~${descPixelWidth}px — exceeds Google UK ~${SERP_DESC_DESKTOP_MAX_PX}px 2-line budget.`,
      suggestion: 'Tighten phrasing below 920px so the closing CTA is never cut off.',
    };
  } else if (descPixelWidth > SERP_DESC_DESKTOP_MAX_PX) {
    descPixelCheck = {
      id: 'desc-pixel-width',
      field: 'description',
      label: `Description SERP width (≤ ${SERP_DESC_DESKTOP_MAX_PX}px)`,
      status: 'warn',
      detail: `~${descPixelWidth}px — borderline vs ${SERP_DESC_DESKTOP_MAX_PX}px desktop truncation threshold.`,
      suggestion: 'Trim 1–2 words to keep full snippet intact on desktop & mobile.',
    };
  } else {
    descPixelCheck = {
      id: 'desc-pixel-width',
      field: 'description',
      label: `Description SERP width (≤ ${SERP_DESC_DESKTOP_MAX_PX}px)`,
      status: 'pass',
      detail: `~${descPixelWidth}px / ${SERP_DESC_DESKTOP_MAX_PX}px — fits cleanly inside desktop SERP lines.`,
    };
  }

  // 7. Description uniqueness & distinctness from title
  let descUniqueCheck: ServiceMetadataCheck;
  if (duplicateDescRoutes.length > 0) {
    descUniqueCheck = {
      id: 'desc-unique',
      field: 'cross-route',
      label: 'Description uniqueness across site',
      status: 'fail',
      detail: `Duplicate meta description also used by ${duplicateDescRoutes.join(', ')}.`,
      suggestion: 'Author a distinct summary tailored strictly to this service route.',
    };
  } else if (normDesc && normDesc === normTitle) {
    descUniqueCheck = {
      id: 'desc-unique',
      field: 'description',
      label: 'Description uniqueness across site',
      status: 'fail',
      detail: 'Meta description duplicates the meta title verbatim.',
      suggestion: 'Expand with specific deliverables, standards, and a closing CTA.',
    };
  } else {
    descUniqueCheck = {
      id: 'desc-unique',
      field: 'cross-route',
      label: 'Description uniqueness across site',
      status: 'pass',
      detail: 'Unique meta description across all canonical site pages and guides.',
    };
  }

  // 8. Description CTA & UK/topic alignment
  const hasCta = containsAnySignal(desc, CTA_SIGNALS);
  const hasDescContext =
    containsAnySignal(desc, UK_SIGNALS) ||
    (ctx.topicKeywords.length > 0 && containsAnySignal(desc, ctx.topicKeywords));
  let descCtaCheck: ServiceMetadataCheck;
  if (!hasCta && !hasDescContext) {
    descCtaCheck = {
      id: 'desc-cta-alignment',
      field: 'description',
      label: 'Action CTA & UK/service alignment',
      status: 'warn',
      detail: 'Missing both an action CTA cue (e.g. "Request scope", "Enquire") and UK/service context.',
      suggestion: 'End with a direct 2–3 word CTA and mention UK delivery scope.',
    };
  } else if (!hasCta) {
    descCtaCheck = {
      id: 'desc-cta-alignment',
      field: 'description',
      label: 'Action CTA & UK/service alignment',
      status: 'warn',
      detail: 'No clear closing call-to-action cue detected (e.g. "Enquire", "Request scope", "Explore options").',
      suggestion: 'Append a crisp, plain-English invitation such as "Request scope." or "Enquire now."',
    };
  } else if (!hasDescContext) {
    descCtaCheck = {
      id: 'desc-cta-alignment',
      field: 'description',
      label: 'Action CTA & UK/service alignment',
      status: 'warn',
      detail: 'Description lacks UK audience or primary service terminology.',
      suggestion: 'Reference UK businesses/sites and the core engineering deliverable.',
    };
  } else {
    descCtaCheck = {
      id: 'desc-cta-alignment',
      field: 'description',
      label: 'Action CTA & UK/service alignment',
      status: 'pass',
      detail: 'Includes UK/service specifics paired with a clear next-step CTA.',
    };
  }

  const checks: ServiceMetadataCheck[] = [
    titleLengthCheck,
    titlePixelCheck,
    titleUniqueCheck,
    titleTopicUkCheck,
    descLengthCheck,
    descPixelCheck,
    descUniqueCheck,
    descCtaCheck,
  ];

  const checksPassed = checks.filter((c) => c.status === 'pass').length;
  const checksTotal = checks.length;
  const firstFail = checks.find((c) => c.status === 'fail');
  const firstWarn = checks.find((c) => c.status === 'warn');

  let severity: ServiceAuditSeverity = 'healthy';
  let primaryIssue: string | null = null;
  if (!ctx.robotsIndex) {
    severity = 'critical';
    primaryIssue = 'Service page is set to noindex (blocked from Google UK search).';
  } else if (firstFail) {
    severity = 'critical';
    primaryIssue = firstFail.detail;
  } else if (firstWarn) {
    severity = 'warning';
    primaryIssue = firstWarn.detail;
  }

  return {
    titleLength,
    titlePixelWidth,
    descLength,
    descPixelWidth,
    duplicateTitleRoutes,
    duplicateDescRoutes,
    similarTitleSibling,
    checks,
    checksPassed,
    checksTotal,
    severity,
    primaryIssue,
  };
}

export function auditServiceMetadataCatalog(
  seoPages: PageSeoDoc[],
  blogArticles: BlogArticleDoc[] = []
): ServiceMetadataAuditSummary {
  const customBlogEntries = buildCustomBlogSeoEntries(blogArticles);
  const fullHealth = evaluateSeoCatalogHealth(seoPages, customBlogEntries);

  const allCatalogTitlesByRoute = new Map<string, string>();
  const allCatalogDescsByRoute = new Map<string, string>();
  const otherServiceTitleTokens: Array<{
    routePath: string;
    pageLabel: string;
    tokens: Set<string>;
  }> = [];

  for (const entry of fullHealth.entries) {
    allCatalogTitlesByRoute.set(entry.base.routePath, entry.effectiveTitle);
    allCatalogDescsByRoute.set(entry.base.routePath, entry.effectiveDescription);
    if (SERVICE_ROUTE_SET.has(entry.base.routePath)) {
      otherServiceTitleTokens.push({
        routePath: entry.base.routePath,
        pageLabel: entry.base.pageLabel,
        tokens: tokenizeSignificantWords(entry.effectiveTitle),
      });
    }
  }

  const serviceEntries = fullHealth.entries.filter((e) =>
    SERVICE_ROUTE_SET.has(e.base.routePath)
  );

  const items: ServiceMetadataAuditItem[] = serviceEntries.map((entry) => {
    const profile = SERVICE_ROUTE_PROFILES[entry.base.routePath];
    const evalResult = evaluateSingleServiceMetadataDraft(
      entry.effectiveTitle,
      entry.effectiveDescription,
      {
        routePath: entry.base.routePath,
        tier: profile.tier,
        topicKeywords: profile.topicKeywords,
        allCatalogTitlesByRoute,
        allCatalogDescsByRoute,
        otherServiceTitleTokens,
        robotsIndex: entry.robotsIndex,
      }
    );

    return {
      routePath: entry.base.routePath,
      docId: entry.base.docId,
      canonicalUrl: entry.base.canonicalUrl,
      pageLabel: entry.base.pageLabel,
      tier: profile.tier,
      schemaType: entry.base.schemaType,
      coreProtected: entry.base.coreProtected,
      isCustomised: Boolean(entry.override),
      override: entry.override,
      base: entry.base,
      defaultTitle: entry.base.defaultTitle,
      defaultDescription: entry.base.defaultDescription,
      effectiveTitle: entry.effectiveTitle,
      effectiveDescription: entry.effectiveDescription,
      effectiveOgTitle: entry.effectiveOgTitle,
      effectiveOgDescription: entry.effectiveOgDescription,
      robotsIndex: entry.robotsIndex,
      topicKeywords: profile.topicKeywords,
      ...evalResult,
    };
  });

  // Sort strictly: Core Services -> Supporting Services -> Hub & Partner (preserving catalog order within tier)
  const tierOrder: Record<ServiceTier, number> = {
    'Core Service': 0,
    'Supporting Service': 1,
    'Hub & Partner': 2,
  };
  items.sort((a, b) => tierOrder[a.tier] - tierOrder[b.tier]);

  return {
    auditedAt: new Date().toISOString(),
    totalServices: items.length,
    coreCount: items.filter((i) => i.tier === 'Core Service').length,
    supportingCount: items.filter((i) => i.tier === 'Supporting Service').length,
    hubPartnerCount: items.filter((i) => i.tier === 'Hub & Partner').length,
    healthyCount: items.filter((i) => i.severity === 'healthy').length,
    warningCount: items.filter((i) => i.severity === 'warning').length,
    criticalCount: items.filter((i) => i.severity === 'critical').length,
    customisedCount: items.filter((i) => i.isCustomised).length,
    totalChecksPassed: items.reduce((acc, i) => acc + i.checksPassed, 0),
    totalChecksPossible: items.reduce((acc, i) => acc + i.checksTotal, 0),
    duplicateCollisions: items.filter(
      (i) => i.duplicateTitleRoutes.length > 0 || i.duplicateDescRoutes.length > 0
    ).length,
    noindexCount: items.filter((i) => !i.robotsIndex).length,
    items,
  };
}

function escapeCsvCell(raw: string | number | boolean | null | undefined): string {
  const value = String(raw ?? '');
  const formulaSafe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${formulaSafe.replace(/"/g, '""')}"`;
}

export function buildServiceMetadataAuditCsv(
  summary: ServiceMetadataAuditSummary
): string {
  const headers = [
    'Service Tier',
    'Page Label',
    'Route Path',
    'Canonical URL',
    'Metadata Source',
    'Audit Status',
    'Checks Passed',
    'Effective Meta Title',
    'Title Chars',
    'Title Est px (Arial 20px)',
    'Effective Meta Description',
    'Description Chars',
    'Description Est px (Arial 14px)',
    'Robots Indexing',
    'Custom OG Override',
    'Findings',
  ];

  const rows = summary.items.map((item) => {
    const nonPassing = item.checks
      .filter((c) => c.status !== 'pass')
      .map((c) => `[${c.status.toUpperCase()}] ${c.detail}`);
    if (!item.robotsIndex) {
      nonPassing.unshift('[CRITICAL] Route is set to noindex');
    }

    return [
      item.tier,
      item.pageLabel,
      item.routePath,
      item.canonicalUrl,
      item.isCustomised ? 'Firestore CMS Override' : 'Built-in Code Default',
      item.severity.toUpperCase(),
      `${item.checksPassed}/${item.checksTotal}`,
      item.effectiveTitle,
      item.titleLength,
      item.titlePixelWidth,
      item.effectiveDescription,
      item.descLength,
      item.descPixelWidth,
      item.robotsIndex ? 'index, follow' : 'noindex, follow',
      item.override?.ogTitle || item.override?.ogDescription ? 'Yes' : 'Inherited',
      nonPassing.length > 0 ? nonPassing.join(' | ') : 'All 8 metadata checks passed',
    ]
      .map((cell) => escapeCsvCell(cell))
      .join(',');
  });

  return [headers.map((h) => escapeCsvCell(h)).join(','), ...rows].join('\r\n');
}
