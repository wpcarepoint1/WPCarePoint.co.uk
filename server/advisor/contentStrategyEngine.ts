import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { CORE_PROTECTED_ROUTES } from '../../src/lib/coreProtectedRoutes.ts';
import type {
  BlogArticleDoc,
  FaqItemDoc,
  PageSeoDoc,
  ServiceTrackDoc,
} from '../../src/lib/adminTypes.ts';
import type {
  AdvisorApprovalProposal,
  AdvisorAutomationConfig,
  AdvisorExecutionRecord,
  ContentBrief,
  ContentBriefInput,
  ContentGapHistorySnapshot,
  ContentGapOpportunity,
  ContentImprovementSuggestion,
  ContentIntentType,
  ContentOverlapFinding,
  ContentQualityAssessment,
  ContentStrategySnapshot,
  DailyAiAdvisorReport,
  ExecutionVerificationStatus,
  GoogleSearchConsoleState,
  InternalLinkingOpportunity,
  KeywordToPageMapItem,
  LiveCompetitorScanReport,
  PageContentIntelligenceItem,
  QualityCheckDimension,
  ResearchFreshnessItem,
  UkLocalKeywordResearchReport,
} from '../../src/types/aiAdvisor.ts';

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'your', 'you', 'our',
  'are', 'was', 'were', 'been', 'being', 'have', 'has', 'had', 'not', 'but',
  'can', 'will', 'all', 'any', 'into', 'over', 'more', 'than', 'when', 'where',
  'what', 'which', 'who', 'how', 'why', 'also', 'just', 'about', 'after',
  'before', 'between', 'such', 'only', 'other', 'very', 'well', 'most', 'some',
  'make', 'made', 'like', 'help', 'helps', 'need', 'needs', 'using', 'used',
  'use', 'site', 'sites', 'page', 'pages', 'home', 'wpcarepoint', 'carepoint',
  'read', 'view', 'learn', 'book', 'contact', 'get', 'now', 'free', 'call',
  'including', 'across', 'within', 'through', 'without', 'their', 'they',
  'them', 'its', 'his', 'her', 'out', 'off', 'one', 'two', 'three', 'new',
  'best', 'high', 'full', 'each', 'both', 'every', 'while', 'does', 'done',
  'don', 'amp', 'quot', 'nbsp', 'http', 'https', 'www', 'com', 'org', 'co',
]);

const INTERNAL_HEURISTIC_DISCLAIMER =
  'Internal heuristic assessment based on local page structure, metadata, links, and readability — not actual Google ranking factors.';

const DATA_INTEGRITY_NOTICE =
  'All content intelligence, overlaps, internal link counts, and gaps are derived strictly from WPCarePoint local route files, workspace CMS records, live competitor scan evidence, and UK local research. No search volumes, rankings, or traffic figures are invented.';

interface RawRouteCorpusItem {
  routePath: string;
  pageType: PageContentIntelligenceItem['pageType'];
  title: string;
  metaDescription: string;
  h1: string;
  h2s: string[];
  bodyText: string;
  wordCount: number;
  outboundLinks: string[];
  isBuiltInGuide: boolean;
  hasSeoOverride: boolean;
  hasFaqCoverage: boolean;
  lastModifiedIso: string | null;
  tokenSet: Set<string>;
  termFreq: Map<string, number>;
}

function classifyPageType(routePath: string): PageContentIntelligenceItem['pageType'] {
  if (routePath === '/') return 'home';
  if (routePath.startsWith('/blog/') && routePath !== '/blog/') return 'blog';
  if (routePath === '/blog/' || routePath === '/services/' || routePath === '/site-map/') return 'hub';
  if (routePath.startsWith('/services/') || routePath === '/wordpress-speed-optimisation/') return 'service';
  if (routePath === '/book-appointment/') return 'booking';
  if (routePath === '/contact/') return 'contact';
  return 'other';
}

function stripHtmlTags(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&#39;|&rsquo;|&lsquo;/gi, "'")
    .replace(/&quot;|&ldquo;|&rdquo;/gi, '"')
    .replace(/\s+/g, ' ')
    .trim();
}

function decodeBasicEntities(value: string): string {
  return value
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeInternalHref(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.startsWith('#') || trimmed.startsWith('mailto:') || trimmed.startsWith('tel:') || trimmed.startsWith('javascript:')) {
    return null;
  }
  let pathname = '';
  if (trimmed.startsWith('/')) {
    pathname = trimmed.split('#')[0].split('?')[0];
  } else if (/^https?:\/\/(?:www\.)?wpcarepoint\.co\.uk/i.test(trimmed)) {
    try {
      pathname = new URL(trimmed).pathname;
    } catch {
      return null;
    }
  } else {
    return null;
  }
  if (!pathname || pathname.startsWith('/assets/') || pathname.startsWith('/api/') || /\.(png|jpg|jpeg|webp|svg|ico|xml|txt|json|pdf|css|js)$/i.test(pathname)) {
    return null;
  }
  if (pathname === '/69admin' || pathname.startsWith('/69admin/')) return null;
  if (!pathname.endsWith('/')) pathname = `${pathname}/`;
  return pathname;
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .map((w) => w.replace(/^-+|-+$/g, ''))
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w) && !/^\d+$/.test(w));
}

function buildTermFreq(tokens: string[]): Map<string, number> {
  const map = new Map<string, number>();
  for (const t of tokens) {
    map.set(t, (map.get(t) || 0) + 1);
  }
  return map;
}

function countSyllables(word: string): number {
  const cleaned = word.toLowerCase().replace(/[^a-z]/g, '');
  if (!cleaned) return 0;
  if (cleaned.length <= 3) return 1;
  const trimmed = cleaned.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '').replace(/^y/, '');
  const matches = trimmed.match(/[aeiouy]{1,2}/g);
  return matches ? Math.max(1, matches.length) : 1;
}

function estimateFleschEase(text: string): number {
  const sentences = text.split(/[.!?]+/).filter((s) => s.trim().length > 10);
  const words = text.match(/[A-Za-z]{2,}/g) || [];
  if (words.length < 20) return 55;
  const sentenceCount = Math.max(1, sentences.length);
  const syllables = words.reduce((sum, w) => sum + countSyllables(w), 0);
  const score = 206.835 - 1.015 * (words.length / sentenceCount) - 84.6 * (syllables / words.length);
  return Math.max(10, Math.min(95, Math.round(score)));
}

function classifyIntent(
  routePath: string,
  title: string,
  bodySample: string
): ContentIntentType {
  const text = `${routePath} ${title} ${bodySample.slice(0, 400)}`.toLowerCase();
  if (routePath === '/book-appointment/' || routePath === '/contact/') {
    return 'Transactional';
  }
  if (routePath === '/' || routePath === '/about/' || routePath === '/site-map/') {
    return 'Navigational';
  }
  if (/\b(surrey|redhill|reigate|guildford|woking|nutfield|london|south east)\b/.test(text) && (routePath.startsWith('/services/') || routePath === '/')) {
    return 'Local Commercial';
  }
  if (routePath.startsWith('/blog/') && routePath !== '/blog/') {
    return /\b(cost|pricing|agency|hire|choose|vs|partner)\b/.test(title.toLowerCase())
      ? 'Commercial'
      : 'Informational';
  }
  if (routePath.startsWith('/services/') || routePath === '/wordpress-speed-optimisation/') {
    return 'Commercial';
  }
  if (/\b(book|quote|audit|schedule|hire|enquir|pricing|care plan)\b/.test(text)) {
    return 'Transactional';
  }
  return 'Informational';
}

function slugToReadableLabel(routePath: string): string {
  if (routePath === '/') return 'WordPress agency UK';
  const last = routePath.replace(/^\/|\/+$/g, '').split('/').pop() || routePath;
  return last
    .replace(/-/g, ' ')
    .replace(/\buk\b/gi, 'UK')
    .replace(/\bwordpress\b/gi, 'WordPress')
    .replace(/\bwoocommerce\b/gi, 'WooCommerce')
    .replace(/\bai\b/gi, 'AI')
    .replace(/\bseo\b/gi, 'SEO')
    .replace(/\bgdpr\b/gi, 'GDPR')
    .replace(/\bpecr\b/gi, 'PECR')
    .replace(/\bwcag\b/gi, 'WCAG')
    .replace(/\bttfb\b/gi, 'TTFB')
    .replace(/\bvat\b/gi, 'VAT')
    .replace(/\bsca\b/gi, 'SCA');
}

function extractPrimaryAndSecondaryKeywords(
  routePath: string,
  title: string,
  h1: string,
  termFreq: Map<string, number>
): { primaryKeyword: string; secondaryKeywords: string[] } {
  const cleanTitle = title.split(/[|–—]/)[0].trim();
  const primaryBase =
    routePath === '/'
      ? 'WordPress care & development agency UK'
      : slugToReadableLabel(routePath);

  const primaryKeyword =
    primaryBase.length >= 6 && primaryBase.length <= 58
      ? primaryBase
      : cleanTitle.slice(0, 58) || primaryBase;

  const topTerms = Array.from(termFreq.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([t]) => t)
    .filter((t) => !primaryKeyword.toLowerCase().includes(t) && t.length >= 4)
    .slice(0, 5);

  return { primaryKeyword, secondaryKeywords: topTerms };
}

function dimensionFromScore(score: number, reason: string): QualityCheckDimension {
  const bounded = Math.max(0, Math.min(100, Math.round(score)));
  const status: QualityCheckDimension['status'] =
    bounded >= 75 ? 'strong' : bounded >= 50 ? 'needs_work' : 'weak';
  return { score: bounded, status, reason };
}

function slugifyBriefTitle(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 68) || 'wordpress-uk-guide';
}

function collectRawRouteCorpus(input: {
  rootDir: string;
  seoPages: PageSeoDoc[];
  blogPosts: BlogArticleDoc[];
  faqs: FaqItemDoc[];
  services: ServiceTrackDoc[];
}): RawRouteCorpusItem[] {
  const distDir = path.join(input.rootDir, 'dist');
  const contentBlogDir = path.join(input.rootDir, 'content', 'blog');
  const seoMap = new Map(input.seoPages.map((p) => [p.routePath, p]));
  const cmsBlogMap = new Map(
    input.blogPosts.map((b) => [`/blog/${b.slug.replace(/^\/+|\/+$/g, '')}/`, b])
  );
  const serviceMap = new Map<string, ServiceTrackDoc>();
  for (const s of input.services) {
    if (s.routePath) {
      const normalized = s.routePath.endsWith('/') ? s.routePath : `${s.routePath}/`;
      serviceMap.set(normalized, s);
    }
  }

  const builtInBlogFiles = new Map<string, string>();
  if (fs.existsSync(contentBlogDir)) {
    for (const file of fs.readdirSync(contentBlogDir)) {
      if (!file.endsWith('.md')) continue;
      const slug = file.slice(0, -3);
      builtInBlogFiles.set(`/blog/${slug}/`, path.join(contentBlogDir, file));
    }
  }

  const SUPPORTING_SERVICE_ROUTES = [
    '/services/search-engine-optimisation/',
    '/services/custom-web-solutions-integrations/',
    '/services/ai-powered-website-development/',
    '/services/branding-brand-identity/',
    '/services/digital-marketing-online-growth/',
  ];

  const allRoutes = Array.from(
    new Set([
      ...CORE_PROTECTED_ROUTES,
      ...SUPPORTING_SERVICE_ROUTES,
      ...builtInBlogFiles.keys(),
      ...cmsBlogMap.keys(),
    ])
  ).sort();

  const faqTextCombined = input.faqs.map((f) => `${f.question} ${f.answer}`).join(' ').toLowerCase();

  return allRoutes.map((routePath) => {
    const pageType = classifyPageType(routePath);
    const mdPath = builtInBlogFiles.get(routePath);
    const isBuiltInGuide = Boolean(mdPath);
    const cmsBlog = cmsBlogMap.get(routePath);
    const seoOverride = seoMap.get(routePath);
    const serviceDoc = serviceMap.get(routePath);

    let title = '';
    let metaDescription = '';
    let h1 = '';
    let h2s: string[] = [];
    let bodyText = '';
    const outboundLinksSet = new Set<string>();
    let lastModifiedIso: string | null = null;

    if (mdPath) {
      try {
        const md = fs.readFileSync(mdPath, 'utf-8');
        const fmMatch = md.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
        const fm = fmMatch?.[1] || '';
        const body = fmMatch?.[2] || md;
        const tMatch = fm.match(/^title:\s*(.+)$/m);
        const dMatch = fm.match(/^description:\s*(.+)$/m);
        const dateMatch = fm.match(/^(?:dateModified|datePublished|date):\s*(.+)$/m);
        title = (tMatch?.[1] || slugToReadableLabel(routePath)).replace(/^["']|["']$/g, '').trim();
        metaDescription = (dMatch?.[1] || '').replace(/^["']|["']$/g, '').trim();
        const h1Match = body.match(/^#\s+(.+)$/m);
        h1 = h1Match?.[1]?.trim() || title;
        h2s = [...body.matchAll(/^##\s+(.+)$/gm)].map((m) => m[1].trim()).slice(0, 12);
        for (const m of body.matchAll(/\[[^\]]+\]\(([^)]+)\)/g)) {
          const norm = normalizeInternalHref(m[1]);
          if (norm && norm !== routePath) outboundLinksSet.add(norm);
        }
        bodyText = body
          .replace(/```[\s\S]*?```/g, ' ')
          .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
          .replace(/[#*_`>|]/g, ' ')
          .replace(/\s+/g, ' ')
          .trim();
        if (dateMatch?.[1]) {
          const d = new Date(dateMatch[1].replace(/^["']|["']$/g, '').trim());
          if (!Number.isNaN(d.getTime())) lastModifiedIso = d.toISOString();
        }
        if (!lastModifiedIso) {
          lastModifiedIso = fs.statSync(mdPath).mtime.toISOString();
        }
      } catch {
        // Ignore read error
      }
    } else if (cmsBlog) {
      title = cmsBlog.metaTitle || cmsBlog.title;
      metaDescription = cmsBlog.description || '';
      h1 = cmsBlog.title;
      h2s = [...cmsBlog.bodyMarkdown.matchAll(/^##\s+(.+)$/gm)].map((m) => m[1].trim()).slice(0, 12);
      for (const m of cmsBlog.bodyMarkdown.matchAll(/\[[^\]]+\]\(([^)]+)\)/g)) {
        const norm = normalizeInternalHref(m[1]);
        if (norm && norm !== routePath) outboundLinksSet.add(norm);
      }
      bodyText = cmsBlog.bodyMarkdown.replace(/[#*_`>|]/g, ' ').replace(/\s+/g, ' ').trim();
      lastModifiedIso = cmsBlog.dateModified || cmsBlog.datePublished || cmsBlog.updatedAt || null;
    }

    const relHtml =
      routePath === '/'
        ? 'index.html'
        : path.join(routePath.replace(/^\/|\/+$/g, ''), 'index.html');
    const distFile = path.join(distDir, relHtml);

    if (fs.existsSync(distFile)) {
      try {
        const html = fs.readFileSync(distFile, 'utf-8').slice(0, 350_000);
        if (!title) {
          const tm = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
          if (tm?.[1]) title = decodeBasicEntities(tm[1]);
        }
        if (!metaDescription) {
          const dm =
            html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["']/i) ||
            html.match(/<meta[^>]+content=["']([^"']*)["'][^>]+name=["']description["']/i);
          if (dm?.[1]) metaDescription = decodeBasicEntities(dm[1]);
        }
        if (!h1) {
          const h1m = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
          if (h1m?.[1]) h1 = decodeBasicEntities(stripHtmlTags(h1m[1]));
        }
        if (h2s.length === 0) {
          h2s = [...html.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/gi)]
            .map((m) => decodeBasicEntities(stripHtmlTags(m[1])))
            .filter((s) => s.length > 2 && s.length < 120)
            .slice(0, 12);
        }
        for (const lm of html.matchAll(/<a[^>]+href=["']([^"']+)["']/gi)) {
          const norm = normalizeInternalHref(lm[1]);
          if (norm && norm !== routePath) outboundLinksSet.add(norm);
        }
        if (!bodyText) {
          const mainMatch = html.match(/<main[^>]*>([\s\S]*?)<\/main>/i);
          bodyText = stripHtmlTags(mainMatch?.[1] || html);
        }
        if (!lastModifiedIso) {
          lastModifiedIso = fs.statSync(distFile).mtime.toISOString();
        }
      } catch {
        // Ignore unreadable HTML
      }
    }

    if (serviceDoc) {
      if (!bodyText) {
        bodyText = [serviceDoc.title, serviceDoc.subtitle, serviceDoc.description, ...(serviceDoc.deliverables || [])].join(' ');
      }
      if (!title) title = serviceDoc.title;
      if (!metaDescription) metaDescription = serviceDoc.subtitle || serviceDoc.description || '';
    }

    if (seoOverride) {
      if (seoOverride.metaTitle) title = seoOverride.metaTitle;
      if (seoOverride.metaDescription) metaDescription = seoOverride.metaDescription;
      if (seoOverride.updatedAt && (!lastModifiedIso || seoOverride.updatedAt > lastModifiedIso)) {
        lastModifiedIso = seoOverride.updatedAt;
      }
      const managedLinks = seoOverride.internalLinks;
      if (Array.isArray(managedLinks)) {
        for (const ml of managedLinks) {
          const norm = normalizeInternalHref(ml.targetPath);
          if (norm && norm !== routePath) outboundLinksSet.add(norm);
        }
      }
    }

    if (!title) {
      title = `${slugToReadableLabel(routePath)} | WPCarePoint UK`;
    }
    if (!h1) {
      h1 = title.split(/[|–—]/)[0].trim();
    }

    const words = bodyText.match(/[A-Za-z0-9'-]+/g) || [];
    const tokens = tokenize(`${title} ${h1} ${h2s.join(' ')} ${bodyText.slice(0, 6000)}`);
    const termFreq = buildTermFreq(tokens);

    const routeSlugWord = slugToReadableLabel(routePath).toLowerCase().split(' ').filter((w) => w.length > 4)[0];
    const hasFaqCoverage =
      h2s.some((h) => /\bfaq|frequently asked|questions\b/i.test(h)) ||
      (Boolean(routeSlugWord) && faqTextCombined.includes(routeSlugWord));

    return {
      routePath,
      pageType,
      title,
      metaDescription,
      h1,
      h2s,
      bodyText,
      wordCount: words.length,
      outboundLinks: Array.from(outboundLinksSet),
      isBuiltInGuide,
      hasSeoOverride: Boolean(seoOverride),
      hasFaqCoverage,
      lastModifiedIso,
      tokenSet: new Set(tokens),
      termFreq,
    };
  });
}

function jaccardSimilarity(a: Set<string>, b: Set<string>): { score: number; shared: string[] } {
  if (a.size === 0 || b.size === 0) return { score: 0, shared: [] };
  const shared: string[] = [];
  const smaller = a.size <= b.size ? a : b;
  const larger = a.size <= b.size ? b : a;
  for (const t of smaller) {
    if (larger.has(t)) shared.push(t);
  }
  const union = a.size + b.size - shared.length;
  return {
    score: union > 0 ? shared.length / union : 0,
    shared,
  };
}

function computeQualityAssessment(
  item: RawRouteCorpusItem,
  inboundLinkCount: number,
  maxOverlapScore: number,
  primaryKeyword: string
): ContentQualityAssessment {
  const titleLen = item.title.length;
  const descLen = item.metaDescription.length;
  const pkTerms = tokenize(primaryKeyword);
  const titleLower = item.title.toLowerCase();
  const h1Lower = item.h1.toLowerCase();

  // 1. Search intent alignment
  const pkInTitle = pkTerms.filter((t) => titleLower.includes(t)).length;
  const pkInH1 = pkTerms.filter((t) => h1Lower.includes(t)).length;
  const intentScore =
    pkTerms.length === 0
      ? 70
      : 45 + (pkInTitle / pkTerms.length) * 30 + (pkInH1 / pkTerms.length) * 25;
  const intentReason =
    intentScore >= 75
      ? 'Primary topic terminology appears clearly in both the SEO title and H1 heading.'
      : 'Align the SEO title and H1 heading more closely with the page’s core search intent.';

  // 2. Topical completeness
  const targetWords = item.pageType === 'blog' ? 900 : item.pageType === 'service' || item.pageType === 'home' ? 450 : 200;
  const wordRatio = Math.min(1, item.wordCount / Math.max(1, targetWords));
  const topicalScore = wordRatio * 75 + (item.hasFaqCoverage ? 25 : 5);
  const topicalReason =
    item.wordCount < targetWords
      ? `Body length is ~${item.wordCount} words vs recommended ~${targetWords}+ for ${item.pageType} pages${item.hasFaqCoverage ? '' : ', and FAQ coverage is missing'}.`
      : item.hasFaqCoverage
        ? `Strong depth (~${item.wordCount} words) with FAQ coverage detected.`
        : `Good depth (~${item.wordCount} words); adding a concise FAQ section can improve topical breadth.`;

  // 3. Content clarity
  const hasUkAnchor = /\b(uk|united kingdom|surrey|redhill|reigate|guildford|london|gbp|£|gdpr|pecr)\b/i.test(
    `${item.title} ${item.metaDescription} ${item.bodyText.slice(0, 1500)}`
  );
  const clarityScore =
    (item.h1.length >= 12 && item.h1.length <= 90 ? 45 : 25) +
    (hasUkAnchor ? 30 : 10) +
    (descLen >= 90 ? 25 : 10);
  const clarityReason = hasUkAnchor
    ? 'Clear heading focus with explicit UK / regional relevance signals.'
    : 'Clarify audience, outcome, and UK relevance in the opening copy and meta summary.';

  // 4. Heading structure
  const headingScore =
    (item.h1 ? 35 : 0) +
    (item.h2s.length >= 3 ? 45 : item.h2s.length >= 1 ? 28 : 5) +
    (item.h2s.length <= 12 ? 20 : 10);
  const headingReason =
    item.h2s.length >= 3
      ? `H1 present with ${item.h2s.length} structured H2 sections.`
      : `Only ${item.h2s.length} H2 section(s) detected; add clearer subheadings to improve scannability.`;

  // 5. Internal linking
  const outScore = Math.min(50, item.outboundLinks.length * 10);
  const inScore = Math.min(50, inboundLinkCount * 15);
  const linkScore = outScore + inScore;
  const linkReason =
    inboundLinkCount <= 1 || item.outboundLinks.length < 3
      ? `${item.outboundLinks.length} outbound and ${inboundLinkCount} inbound internal link(s) detected — strengthen contextual linking.`
      : `Well-connected internally (${item.outboundLinks.length} outbound, ${inboundLinkCount} inbound).`;

  // 6. Duplicate risk (higher score = safer / lower risk)
  const dupSafetyScore = Math.max(15, Math.round((1 - Math.min(0.85, maxOverlapScore)) * 100));
  const dupReason =
    maxOverlapScore >= 0.35
      ? `Elevated lexical overlap (${Math.round(maxOverlapScore * 100)}%) with another route — differentiate topic angle and metadata.`
      : `Low content overlap (${Math.round(maxOverlapScore * 100)}% max Jaccard similarity with peer routes).`;

  // 7. Metadata completeness
  const titleOk = titleLen >= 35 && titleLen <= 68;
  const descOk = descLen >= 110 && descLen <= 165;
  const metaScore =
    (titleOk ? 50 : titleLen > 0 ? 28 : 0) + (descOk ? 50 : descLen > 0 ? 26 : 0);
  const metaReason =
    titleOk && descOk
      ? `SEO title (${titleLen} chars) and meta description (${descLen} chars) are within recommended length ranges.`
      : `Review metadata length: title ${titleLen} chars (target 35–68), description ${descLen} chars (target 110–165).`;

  // 8. Readability
  const flesch = estimateFleschEase(item.bodyText);
  const readabilityScore =
    flesch >= 45 && flesch <= 75 ? 85 : flesch >= 32 ? 68 : 48;
  const readabilityReason = `Estimated Flesch Reading Ease: ${flesch} (${flesch >= 55 ? 'accessible plain English' : 'slightly dense technical phrasing'}).`;

  const searchIntentAlignment = dimensionFromScore(intentScore, intentReason);
  const topicalCompleteness = dimensionFromScore(topicalScore, topicalReason);
  const contentClarity = dimensionFromScore(clarityScore, clarityReason);
  const headingStructure = dimensionFromScore(headingScore, headingReason);
  const internalLinking = dimensionFromScore(linkScore, linkReason);
  const duplicateRisk = dimensionFromScore(dupSafetyScore, dupReason);
  const metadataCompleteness = dimensionFromScore(metaScore, metaReason);
  const readability = dimensionFromScore(readabilityScore, readabilityReason);

  const overallHeuristicScore = Math.round(
    searchIntentAlignment.score * 0.16 +
      topicalCompleteness.score * 0.15 +
      contentClarity.score * 0.12 +
      headingStructure.score * 0.11 +
      internalLinking.score * 0.14 +
      duplicateRisk.score * 0.12 +
      metadataCompleteness.score * 0.12 +
      readability.score * 0.08
  );

  return {
    searchIntentAlignment,
    topicalCompleteness,
    contentClarity,
    headingStructure,
    internalLinking,
    duplicateRisk,
    metadataCompleteness,
    readability,
    overallHeuristicScore,
    disclaimer: INTERNAL_HEURISTIC_DISCLAIMER,
  };
}

function inferRegionFromText(text: string): 'Surrey' | 'London & South East' | 'England' | 'UK' {
  const lower = text.toLowerCase();
  if (/\b(surrey|redhill|reigate|guildford|woking|nutfield|epsom|leatherhead|dorking)\b/.test(lower)) {
    return 'Surrey';
  }
  if (/\b(london|south east|kent|sussex|hampshire|home counties)\b/.test(lower)) {
    return 'London & South East';
  }
  if (/\bengland\b/.test(lower)) return 'England';
  return 'UK';
}

function buildTrimmedMetaTitle(baseTitle: string, primaryKeyword: string): string {
  const clean = baseTitle.replace(/\s*\|\s*WPCarePoint.*$/i, '').trim();
  const base = clean.length >= 20 ? clean : `${primaryKeyword} for UK Businesses`;
  const candidate = `${base} | WPCarePoint UK`;
  if (candidate.length <= 64) return candidate;
  const shortened = base.slice(0, 48).replace(/\s+\S*$/, '').trim();
  return `${shortened} | WPCarePoint`;
}

function buildTrimmedMetaDescription(
  primaryKeyword: string,
  pageType: PageContentIntelligenceItem['pageType']
): string {
  const suffix =
    pageType === 'service'
      ? 'Explore deliverables, UK support standards, and book a practical WordPress review with WPCarePoint in Surrey.'
      : pageType === 'blog'
        ? 'Practical UK WordPress guidance with concrete checks, architecture advice, and next steps from WPCarePoint.'
        : 'Reliable UK WordPress engineering, WooCommerce care, and performance support from our Surrey-based team.';
  const draft = `${primaryKeyword.charAt(0).toUpperCase()}${primaryKeyword.slice(1)}: ${suffix}`;
  if (draft.length <= 158) return draft;
  return `${draft.slice(0, 155).replace(/\s+\S*$/, '').trim()}.`;
}

function buildResearchFreshnessSummary(input: {
  latestReport: DailyAiAdvisorReport | null;
  reportCount: number;
  liveCompetitorScan: LiveCompetitorScanReport | null;
  competitorHistoryCount: number;
  ukLocalResearch: UkLocalKeywordResearchReport | null;
  ukHistoryCount: number;
  searchConsole: GoogleSearchConsoleState;
  automationConfig: AdvisorAutomationConfig;
  lastStrategyRefreshIso: string | null;
  gapHistoryCount: number;
}): ResearchFreshnessItem[] {
  const nowMs = Date.now();
  const makeItem = (
    key: ResearchFreshnessItem['key'],
    label: string,
    lastRunAtIso: string | null,
    staleAfterHours: number,
    source: string,
    historyCount: number,
    reusableNote: string
  ): ResearchFreshnessItem => {
    const parsed = lastRunAtIso ? new Date(lastRunAtIso).getTime() : NaN;
    const ageHours =
      Number.isFinite(parsed) && parsed <= nowMs + 60_000
        ? Math.round(((nowMs - parsed) / 3_600_000) * 10) / 10
        : null;
    const isStale = ageHours === null || ageHours > staleAfterHours;
    return {
      key,
      label,
      lastRunAtIso,
      ageHours,
      staleAfterHours,
      isStale,
      source,
      historyCount,
      reusableNote,
    };
  };

  return [
    makeItem(
      'dailyAudit',
      'Full-Site SEO Audit',
      input.latestReport?.generatedAtIso || null,
      24,
      input.latestReport?.modelUsed || 'Python 3.11 + C++17',
      input.reportCount,
      'Reuses latest stored audit until daily refresh or manual run.'
    ),
    makeItem(
      'competitorScan',
      'UK Competitor Scan',
      input.liveCompetitorScan?.scannedAtIso || null,
      Math.max(12, input.automationConfig.competitorScanIntervalHours || 24),
      input.liveCompetitorScan?.modelUsed || 'Live HTML Fetch + Python/C++',
      input.competitorHistoryCount,
      'Deduplicated inside a 10-minute cooldown window to avoid redundant external fetches.'
    ),
    makeItem(
      'ukResearch',
      'UK & Surrey Keyword Research',
      input.ukLocalResearch?.generatedAtIso || null,
      Math.max(24, input.automationConfig.keywordResearchIntervalHours || 48),
      input.ukLocalResearch?.regionFocus || 'All England & Surrey',
      input.ukHistoryCount,
      'Reuses matching region & seed-topic scans within 10 minutes unless forced.'
    ),
    makeItem(
      'gsc',
      'Google Search Console',
      input.searchConsole.lastSyncedAtIso,
      24,
      input.searchConsole.status === 'connected' ? 'GSC API' : `Status: ${input.searchConsole.status}`,
      input.searchConsole.history.length,
      input.searchConsole.status === 'connected'
        ? 'Uses verified Search Console snapshots with 28-day period comparisons.'
        : 'Not connected yet — strategy runs strictly from local site & research evidence.'
    ),
    makeItem(
      'contentStrategy',
      'Content Strategy Snapshot',
      input.lastStrategyRefreshIso,
      24,
      'Local HTML + Markdown + Workspace',
      input.gapHistoryCount,
      'Computed deterministically from live stored artifacts; zero extra API cost.'
    ),
  ];
}

export function buildContentBriefFromInput(
  input: ContentBriefInput,
  existingRoutes: string[],
  actorLabel: string,
  gapSource?: ContentGapOpportunity | null
): ContentBrief {
  const nowIso = new Date().toISOString();
  const primaryKeyword = input.primaryKeyword.trim().slice(0, 120);
  const region = input.region || gapSource?.region || 'UK';
  const targetType = input.targetType;
  const targetIntent: ContentIntentType =
    input.targetIntent ||
    (targetType === 'service'
      ? region === 'Surrey'
        ? 'Local Commercial'
        : 'Commercial'
      : 'Informational');

  const rawTitle = (input.title || '').trim();
  const title =
    rawTitle ||
    (targetType === 'service'
      ? `${primaryKeyword} for ${region} Businesses`
      : `${primaryKeyword}: Practical ${region} Guide`);

  const slugSuggestion = slugifyBriefTitle(title);
  const targetRoute =
    targetType === 'service'
      ? `/services/${slugSuggestion}/`
      : `/blog/${slugSuggestion}/`;

  const secondarySet = new Set<string>(
    (input.secondaryTopics || []).map((t) => t.trim()).filter(Boolean).slice(0, 8)
  );
  if (gapSource) {
    secondarySet.add(`${region} WordPress support`);
    secondarySet.add('UK Core Web Vitals & technical standards');
  }
  if (secondarySet.size === 0) {
    secondarySet.add(`${primaryKeyword} checklist`);
    secondarySet.add(`${region} business requirements`);
    secondarySet.add('ongoing WordPress maintenance');
  }

  const pkTokens = tokenize(primaryKeyword);
  const relevantExistingPages = existingRoutes
    .filter((r) => {
      if (r === '/site-map/') return false;
      const rLower = r.toLowerCase();
      return pkTokens.some((t) => t.length >= 4 && rLower.includes(t));
    })
    .slice(0, 5);

  if (relevantExistingPages.length === 0) {
    relevantExistingPages.push('/services/', '/book-appointment/');
  }

  const internalLinkOpportunities = relevantExistingPages.slice(0, 4).map((route) => ({
    targetRoute: route,
    anchorText: slugToReadableLabel(route),
  }));
  if (!internalLinkOpportunities.some((l) => l.targetRoute === '/book-appointment/')) {
    internalLinkOpportunities.push({
      targetRoute: '/book-appointment/',
      anchorText: 'book a WordPress consultation',
    });
  }

  const suggestedHeadings =
    targetType === 'service'
      ? [
          `Why ${region} businesses need reliable ${primaryKeyword}`,
          'Core deliverables & technical standards',
          'Our UK delivery, security, and reporting workflow',
          'Typical timelines, care options, and next steps',
          'Frequently asked questions',
        ]
      : [
          `What ${primaryKeyword} means for ${region} WordPress sites`,
          'Common issues and diagnostic checks to run first',
          'Practical implementation roadmap',
          'When to manage in-house vs bring in a UK specialist',
          'Frequently asked questions',
        ];

  const questionsToAnswer = [
    `What should a UK business expect from ${primaryKeyword}?`,
    `How do we measure whether ${primaryKeyword} is actually working without risking downtime?`,
    `Which WordPress or WooCommerce setups in ${region} benefit most from this approach?`,
    'What preventative steps avoid recurring technical debt afterwards?',
  ];

  const suggestedStructure = [
    'Opening summary answering the primary reader question in 2–3 direct sentences',
    'Evidence-backed checklist or comparison table (keep claims factual and verifiable)',
    'Actionable implementation sections mapped to the H2 headings above',
    'Contextual internal links to relevant WPCarePoint services and existing guides',
    'Concise FAQ block + calm call-to-action to /book-appointment/',
  ];

  return {
    id: `brief-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`,
    createdAtIso: nowIso,
    updatedAtIso: nowIso,
    createdBy: actorLabel || 'Admin',
    status: 'draft',
    targetType,
    title,
    slugSuggestion,
    targetRoute,
    targetIntent,
    primaryKeyword,
    secondaryTopics: Array.from(secondarySet),
    suggestedHeadings,
    questionsToAnswer,
    internalLinkOpportunities,
    relevantExistingPages,
    recommendedMetaTitle: buildTrimmedMetaTitle(title, primaryKeyword),
    recommendedMetaDescription: buildTrimmedMetaDescription(primaryKeyword, targetType),
    suggestedStructure,
    notes:
      input.notes?.trim() ||
      gapSource?.aiInterpretation ||
      `Brief prepared to target ${targetIntent.toLowerCase()} intent for ${region}. Review and edit every heading before sending to the approval queue.`,
    ...(gapSource?.id ? { sourceGapId: gapSource.id } : {}),
  };
}

export function buildContentStrategySnapshot(input: {
  rootDir: string;
  seoPages: PageSeoDoc[];
  blogPosts: BlogArticleDoc[];
  faqs: FaqItemDoc[];
  services: ServiceTrackDoc[];
  latestReport: DailyAiAdvisorReport | null;
  reportCount: number;
  liveCompetitorScan: LiveCompetitorScanReport | null;
  competitorHistoryCount: number;
  ukLocalResearch: UkLocalKeywordResearchReport | null;
  ukHistoryCount: number;
  searchConsole: GoogleSearchConsoleState;
  proposals: AdvisorApprovalProposal[];
  executions: AdvisorExecutionRecord[];
  briefs: ContentBrief[];
  gapHistory: ContentGapHistorySnapshot[];
  automationConfig: AdvisorAutomationConfig;
  lastStrategyRefreshIso: string | null;
}): ContentStrategySnapshot {
  const corpus = collectRawRouteCorpus({
    rootDir: input.rootDir,
    seoPages: input.seoPages,
    blogPosts: input.blogPosts,
    faqs: input.faqs,
    services: input.services,
  });

  const knownRouteSet = new Set(corpus.map((c) => c.routePath));

  // Build real inbound link graph across all canonical routes
  const inboundCountMap = new Map<string, number>();
  for (const item of corpus) {
    if (!inboundCountMap.has(item.routePath)) inboundCountMap.set(item.routePath, 0);
    for (const target of item.outboundLinks) {
      if (knownRouteSet.has(target)) {
        inboundCountMap.set(target, (inboundCountMap.get(target) || 0) + 1);
      }
    }
  }

  // Pairwise lexical overlap (compare non-hub content routes)
  const overlaps: ContentOverlapFinding[] = [];
  const maxOverlapByRoute = new Map<string, number>();
  const overlappingPeersByRoute = new Map<string, Set<string>>();

  const overlapEligible = corpus.filter(
    (c) => c.wordCount >= 80 && c.pageType !== 'hub' && c.routePath !== '/contact/' && c.routePath !== '/book-appointment/'
  );
  for (let i = 0; i < overlapEligible.length; i++) {
    for (let j = i + 1; j < overlapEligible.length; j++) {
      const a = overlapEligible[i];
      const b = overlapEligible[j];
      const sim = jaccardSimilarity(a.tokenSet, b.tokenSet);
      if (sim.score >= 0.3) {
        const rounded = Math.round(sim.score * 100);
        maxOverlapByRoute.set(a.routePath, Math.max(maxOverlapByRoute.get(a.routePath) || 0, sim.score));
        maxOverlapByRoute.set(b.routePath, Math.max(maxOverlapByRoute.get(b.routePath) || 0, sim.score));
        if (!overlappingPeersByRoute.has(a.routePath)) overlappingPeersByRoute.set(a.routePath, new Set());
        if (!overlappingPeersByRoute.has(b.routePath)) overlappingPeersByRoute.set(b.routePath, new Set());
        overlappingPeersByRoute.get(a.routePath)!.add(b.routePath);
        overlappingPeersByRoute.get(b.routePath)!.add(a.routePath);
        overlaps.push({
          routes: [a.routePath, b.routePath],
          overlapScore: rounded,
          sharedTerms: sim.shared.slice(0, 8),
          severity: rounded >= 42 ? 'high' : 'medium',
          recommendation:
            rounded >= 42
              ? `Differentiate the primary topic angle and H1/meta targeting between ${a.routePath} and ${b.routePath}, or link clearly to establish one canonical hub.`
              : `Check that ${a.routePath} and ${b.routePath} serve distinct search intents and cross-link clearly with descriptive anchor text.`,
        });
      }
    }
  }
  overlaps.sort((a, b) => b.overlapScore - a.overlapScore);

  // Build competitor/UK keyword gap corpus & evidence
  const contentGaps: ContentGapOpportunity[] = [];
  const seenGapKey = new Set<string>();
  const siteCombinedText = corpus.map((c) => `${c.title} ${c.h1} ${c.h2s.join(' ')}`).join(' ').toLowerCase();

  if (input.liveCompetitorScan) {
    for (const entry of input.liveCompetitorScan.keywordGapMatrix.slice(0, 12)) {
      const kw = entry.keyword.trim();
      const key = kw.toLowerCase();
      if (!kw || seenGapKey.has(key) || kw.length < 3) continue;
      if (entry.gap <= 0) continue;
      seenGapKey.add(key);

      const matchingRoute = corpus.find((c) =>
        `${c.routePath} ${c.title} ${c.h1}`.toLowerCase().includes(key)
      );
      const priority: ContentGapOpportunity['priority'] =
        entry.gap >= 6 ? 'critical' : entry.gap >= 3 ? 'high' : 'medium';
      const businessValue: ContentGapOpportunity['businessValue'] =
        /\b(woocommerce|speed|care|maintenance|support|security|migration|agency|audit|ecommerce|seo|hosting|backup|accessibility|gdpr)\b/i.test(kw)
          ? 'High'
          : entry.gap >= 4
            ? 'Medium'
            : 'Low';

      contentGaps.push({
        id: `gap-comp-${slugifyBriefTitle(kw).slice(0, 32)}`,
        topic: kw,
        targetType: matchingRoute ? 'section_update' : /\b(service|agency|support|care|maintenance|hosting)\b/i.test(kw) ? 'service' : 'blog',
        region: 'UK',
        priority,
        businessValue,
        relevanceScore: Math.min(98, 45 + entry.gap * 7 + (businessValue === 'High' ? 12 : 0)),
        competitorEvidence: [
          `Observed in ${input.liveCompetitorScan.agenciesReachable} reachable UK competitor site(s): term frequency ${entry.competitorFreq} vs WPCarePoint ${entry.wpcFreq} (gap +${entry.gap}).`,
          `Scan timestamp: ${input.liveCompetitorScan.ukTimestampLabel}.`,
        ],
        aiInterpretation: matchingRoute
          ? `Heuristic interpretation: ${matchingRoute.routePath} mentions related language, so expanding H2 depth and FAQ answers there is preferable to creating a duplicate URL.`
          : `Heuristic interpretation: Competitors emphasise "${kw}" more frequently; consider an original UK-focused guide or service section addressing practical buyer questions without copying competitor framing.`,
        suggestedTargetRoute: matchingRoute?.routePath || `/blog/${slugifyBriefTitle(kw)}-uk/`,
        recommendedAction: matchingRoute
          ? `Strengthen ${matchingRoute.routePath} with a focused section and FAQ addressing "${kw}".`
          : `Draft an editable content brief for a UK guide covering "${kw}".`,
        source: 'competitor-scan',
      });
    }
  }

  if (input.ukLocalResearch) {
    for (const q of input.ukLocalResearch.regionalSearchQueries.slice(0, 10)) {
      const key = q.query.trim().toLowerCase();
      if (!key || seenGapKey.has(key)) continue;
      seenGapKey.add(key);

      const existsRoute = knownRouteSet.has(q.targetRoute);
      const isCoveredInHeadings = siteCombinedText.includes(key);
      if (isCoveredInHeadings && existsRoute) continue;

      const businessValue: ContentGapOpportunity['businessValue'] =
        q.intent === 'Transactional' || q.intent === 'Local Commercial' ? 'High' : 'Medium';

      contentGaps.push({
        id: `gap-uk-${slugifyBriefTitle(q.query).slice(0, 32)}`,
        topic: q.query,
        targetType: existsRoute ? 'section_update' : 'blog',
        region: q.region,
        priority: q.region === 'Surrey' || businessValue === 'High' ? 'high' : 'medium',
        businessValue,
        relevanceScore: q.region === 'Surrey' ? 88 : businessValue === 'High' ? 82 : 70,
        competitorEvidence: [
          `Source: UK & Surrey Local Intent Research (${input.ukLocalResearch.regionFocus}, ${input.ukLocalResearch.ukTimestampLabel}).`,
          `Recorded intent: ${q.intent}; seasonal driver: ${q.seasonalDriver}.`,
        ],
        aiInterpretation: existsRoute
          ? `Heuristic interpretation: Target route ${q.targetRoute} exists but does not explicitly echo this regional query angle in headings/metadata.`
          : `Heuristic interpretation: No dedicated route currently matches this regional query — evaluate creating a targeted UK guide brief.`,
        suggestedTargetRoute: existsRoute ? q.targetRoute : `/blog/${slugifyBriefTitle(q.query)}/`,
        recommendedAction: existsRoute
          ? `Add regional proof, H2 subheading, or FAQ addressing "${q.query}" on ${q.targetRoute}.`
          : `Generate an editable brief targeting "${q.query}" for ${q.region}.`,
        source: 'uk-research',
      });
    }
  }

  // Also check core missing topical coverage directly on WPCarePoint (zero invented competitor data)
  const expectedUkTopics: Array<{
    topic: string;
    regex: RegExp;
    targetType: 'blog' | 'service';
    suggestedTargetRoute: string;
    reason: string;
  }> = [
    {
      topic: 'Surrey WordPress support & care plans',
      regex: /surrey.*(care|support|maintenance)/i,
      targetType: 'blog',
      suggestedTargetRoute: '/services/website-care-support/',
      reason: 'Ensure local Surrey & South East relevance is reflected on core WordPress care pages without creating thin doorway pages.',
    },
    {
      topic: 'WooCommerce checkout speed & UK payment resilience',
      regex: /woocommerce.*(checkout|stripe|sca)/i,
      targetType: 'blog',
      suggestedTargetRoute: '/blog/woocommerce-checkout-uk-vat-stripe-sca/',
      reason: 'Cross-link existing WooCommerce checkout technical guide strongly from commercial e-commerce service pages.',
    },
    {
      topic: 'WordPress website redesign & SEO migration checklist',
      regex: /redesign.*migration|301 redirect/i,
      targetType: 'blog',
      suggestedTargetRoute: '/blog/wordpress-301-redirect-migration-guide-uk/',
      reason: 'Pair redirect migration guidance with Website Development & SEO service routes.',
    },
  ];
  for (const t of expectedUkTopics) {
    if (!siteCombinedText.match(t.regex) && !seenGapKey.has(t.topic.toLowerCase())) {
      contentGaps.push({
        id: `gap-site-${slugifyBriefTitle(t.topic).slice(0, 32)}`,
        topic: t.topic,
        targetType: t.targetType,
        region: t.topic.toLowerCase().includes('surrey') ? 'Surrey' : 'UK',
        priority: 'medium',
        businessValue: 'Medium',
        relevanceScore: 66,
        competitorEvidence: [
          'Derived from internal canonical route heading audit (no external competitor claim implied).',
        ],
        aiInterpretation: `Heuristic interpretation: ${t.reason}`,
        suggestedTargetRoute: t.suggestedTargetRoute,
        recommendedAction: `Review topical coverage on ${t.suggestedTargetRoute} and strengthen contextual internal links.`,
        source: 'site-coverage',
      });
    }
  }

  contentGaps.sort((a, b) => b.relevanceScore - a.relevanceScore);

  // Build Page Content Intelligence items
  const internalLinkOpportunities: InternalLinkingOpportunity[] = [];
  const seenLinkPair = new Set<string>();

  const pages: PageContentIntelligenceItem[] = corpus.map((item) => {
    const inboundLinkCount = inboundCountMap.get(item.routePath) || 0;
    const { primaryKeyword, secondaryKeywords } = extractPrimaryAndSecondaryKeywords(
      item.routePath,
      item.title,
      item.h1,
      item.termFreq
    );
    const intent = classifyIntent(item.routePath, item.title, item.bodyText);
    const maxOverlap = maxOverlapByRoute.get(item.routePath) || 0;
    const qualityAssessment = computeQualityAssessment(
      item,
      inboundLinkCount,
      maxOverlap,
      primaryKeyword
    );

    const improvementFlags: string[] = [];
    if (qualityAssessment.metadataCompleteness.status !== 'strong') {
      improvementFlags.push('Metadata length');
    }
    if (qualityAssessment.headingStructure.status !== 'strong') {
      improvementFlags.push('Heading structure');
    }
    if (qualityAssessment.internalLinking.status !== 'strong') {
      improvementFlags.push('Internal links');
    }
    if (qualityAssessment.topicalCompleteness.status !== 'strong') {
      improvementFlags.push('Topical depth / FAQs');
    }
    if (qualityAssessment.duplicateRisk.status !== 'strong') {
      improvementFlags.push('Content overlap');
    }

    // Freshness check (stale if > 180 days)
    let freshnessStatus: PageContentIntelligenceItem['freshnessStatus'] = 'unknown';
    if (item.lastModifiedIso) {
      const ageDays = (Date.now() - new Date(item.lastModifiedIso).getTime()) / 86_400_000;
      freshnessStatus = ageDays > 180 ? 'review' : 'fresh';
    }

    // Suggest topically relevant outbound internal links not already present
    const suggestedInternalLinks: PageContentIntelligenceItem['suggestedInternalLinks'] = [];
    const peerCandidates = corpus
      .filter((other) => other.routePath !== item.routePath && !item.outboundLinks.includes(other.routePath) && other.routePath !== '/site-map/')
      .map((other) => ({
        other,
        sim: jaccardSimilarity(item.tokenSet, other.tokenSet).score,
      }))
      .filter((c) => c.sim >= 0.08 || (item.pageType === 'blog' && c.other.pageType === 'service'))
      .sort((a, b) => b.sim - a.sim)
      .slice(0, 3);

    for (const cand of peerCandidates) {
      const anchorText = slugToReadableLabel(cand.other.routePath);
      const reason =
        cand.other.pageType === 'service'
          ? `Connect informational/supporting content on ${item.routePath} to commercial service route ${cand.other.routePath}.`
          : `Shared topic vocabulary (${Math.round(cand.sim * 100)}% similarity) supports contextual cross-linking.`;
      suggestedInternalLinks.push({
        targetRoute: cand.other.routePath,
        suggestedAnchorText: anchorText,
        reason,
      });
      const pairKey = `${item.routePath}->${cand.other.routePath}`;
      if (
        !seenLinkPair.has(pairKey) &&
        ((inboundCountMap.get(cand.other.routePath) || 0) <= 3 || item.outboundLinks.length < 4)
      ) {
        seenLinkPair.add(pairKey);
        internalLinkOpportunities.push({
          fromRoute: item.routePath,
          toRoute: cand.other.routePath,
          suggestedAnchorText: anchorText,
          reason,
          priority: (inboundCountMap.get(cand.other.routePath) || 0) <= 1 ? 'high' : 'medium',
        });
      }
    }

    const missingTopics = contentGaps
      .filter((g) => g.suggestedTargetRoute === item.routePath)
      .map((g) => g.topic)
      .slice(0, 4);

    return {
      routePath: item.routePath,
      pageType: item.pageType,
      title: item.title,
      metaDescription: item.metaDescription,
      h1: item.h1,
      h2s: item.h2s,
      wordCount: item.wordCount,
      internalLinkCount: item.outboundLinks.length,
      inboundLinkCount,
      primaryKeyword,
      secondaryKeywords,
      intent,
      isBuiltInGuide: item.isBuiltInGuide,
      hasSeoOverride: item.hasSeoOverride,
      hasFaqCoverage: item.hasFaqCoverage,
      lastModifiedIso: item.lastModifiedIso,
      freshnessStatus,
      qualityAssessment,
      improvementFlags,
      overlappingRoutes: Array.from(overlappingPeersByRoute.get(item.routePath) || []),
      missingTopics,
      suggestedInternalLinks,
    };
  });

  // Sort weakest first so high-priority opportunities appear at the top
  pages.sort((a, b) => a.qualityAssessment.overallHeuristicScore - b.qualityAssessment.overallHeuristicScore);

  // Dedupe & cap internal link opportunities
  const dedupedLinks = internalLinkOpportunities
    .sort((a, b) => (a.priority === b.priority ? 0 : a.priority === 'high' ? -1 : 1))
    .slice(0, 24);

  // Keyword-to-page mapping & cannibalisation detection (ZERO invented volumes/rankings)
  const keywordMap: KeywordToPageMapItem[] = [];
  const keywordRoutesTracker = new Map<string, Set<string>>();
  const seenKwKey = new Set<string>();

  const registerKwRoute = (kw: string, route: string) => {
    const key = kw.trim().toLowerCase();
    if (!key) return;
    if (!keywordRoutesTracker.has(key)) keywordRoutesTracker.set(key, new Set());
    keywordRoutesTracker.get(key)!.add(route);
  };

  for (const p of pages) {
    registerKwRoute(p.primaryKeyword, p.routePath);
  }

  // Add UK research queries first (regional intent)
  if (input.ukLocalResearch) {
    for (const q of input.ukLocalResearch.regionalSearchQueries) {
      const key = q.query.trim().toLowerCase();
      if (!key || seenKwKey.has(key)) continue;
      seenKwKey.add(key);
      const qTokens = tokenize(q.query);
      const matchingRoutes = pages
        .filter((p) => {
          const text = `${p.routePath} ${p.title} ${p.primaryKeyword}`.toLowerCase();
          return qTokens.length > 0 && qTokens.filter((t) => text.includes(t)).length >= Math.min(2, qTokens.length);
        })
        .map((p) => p.routePath);
      const targetRoute = knownRouteSet.has(q.targetRoute)
        ? q.targetRoute
        : matchingRoutes[0] || `/blog/${slugifyBriefTitle(q.query)}/`;
      const pageExists = knownRouteSet.has(targetRoute);
      const conflictingRoutes = matchingRoutes.filter((r) => r !== targetRoute).slice(0, 3);
      keywordMap.push({
        primaryKeyword: q.query,
        secondaryKeywords: q.recommendedSchema.slice(0, 3),
        intent:
          q.intent === 'Local Commercial'
            ? 'Local Commercial'
            : q.intent === 'Transactional'
              ? 'Transactional'
              : 'Informational',
        region: q.region,
        targetRoute,
        pageExists,
        coverageStatus: !pageExists
          ? 'missing_page'
          : conflictingRoutes.length >= 2
            ? 'cannibalised'
            : 'mapped',
        conflictingRoutes,
        suggestedInternalLinkFrom: pages
          .filter((p) => p.routePath !== targetRoute && p.pageType === 'blog')
          .slice(0, 2)
          .map((p) => p.routePath),
        source: 'uk-research',
      });
    }
  }

  // Add competitor keyword gaps
  if (input.liveCompetitorScan) {
    for (const entry of input.liveCompetitorScan.keywordGapMatrix.slice(0, 10)) {
      const key = entry.keyword.trim().toLowerCase();
      if (!key || seenKwKey.has(key) || entry.gap <= 0) continue;
      seenKwKey.add(key);
      const matching = pages.filter((p) =>
        `${p.title} ${p.h1} ${p.secondaryKeywords.join(' ')}`.toLowerCase().includes(key)
      );
      const targetRoute = matching[0]?.routePath || `/blog/${slugifyBriefTitle(entry.keyword)}-uk/`;
      const pageExists = knownRouteSet.has(targetRoute);
      keywordMap.push({
        primaryKeyword: entry.keyword,
        secondaryKeywords: [],
        intent: 'Commercial',
        region: 'UK',
        targetRoute,
        pageExists,
        coverageStatus: !pageExists
          ? 'missing_page'
          : matching.length >= 3
            ? 'cannibalised'
            : 'weak',
        conflictingRoutes: matching.slice(1, 4).map((m) => m.routePath),
        suggestedInternalLinkFrom: matching.slice(0, 2).map((m) => m.routePath),
        source: 'competitor-scan',
      });
    }
  }

  // Add core site page primary keywords
  for (const p of pages) {
    const key = p.primaryKeyword.trim().toLowerCase();
    if (!key || seenKwKey.has(key)) continue;
    seenKwKey.add(key);
    const conflictRoutes = Array.from(keywordRoutesTracker.get(key) || []).filter(
      (r) => r !== p.routePath
    );
    const isWeak = p.qualityAssessment.overallHeuristicScore < 65;
    keywordMap.push({
      primaryKeyword: p.primaryKeyword,
      secondaryKeywords: p.secondaryKeywords,
      intent: p.intent,
      region: inferRegionFromText(`${p.title} ${p.metaDescription}`),
      targetRoute: p.routePath,
      pageExists: true,
      coverageStatus:
        conflictRoutes.length > 0
          ? 'cannibalised'
          : isWeak
            ? 'weak'
            : 'mapped',
      conflictingRoutes: conflictRoutes,
      suggestedInternalLinkFrom: dedupedLinks
        .filter((l) => l.toRoute === p.routePath)
        .slice(0, 2)
        .map((l) => l.fromRoute),
      source: 'site-content',
    });
  }

  // Map queued/completed SEO proposals to routes
  const activeSeoProposalByRoute = new Map<string, AdvisorApprovalProposal>();
  const completedSeoRoutes = new Set<string>();
  for (const p of input.proposals) {
    if (p.kind !== 'seo' || !p.seoDraft?.routePath) continue;
    if (p.status === 'completed') {
      completedSeoRoutes.add(p.seoDraft.routePath);
    } else if (p.status === 'new' || p.status === 'pending' || p.status === 'approved' || p.status === 'in_progress') {
      if (!activeSeoProposalByRoute.has(p.seoDraft.routePath)) {
        activeSeoProposalByRoute.set(p.seoDraft.routePath, p);
      }
    }
  }

  // Content Improvement Suggestions for pages with improvement flags
  const improvements: ContentImprovementSuggestion[] = pages
    .filter((p) => p.improvementFlags.length > 0 || p.qualityAssessment.overallHeuristicScore < 78)
    .map((p) => {
      const qa = p.qualityAssessment;
      const priority: ContentImprovementSuggestion['priority'] =
        qa.overallHeuristicScore < 55
          ? 'critical'
          : qa.overallHeuristicScore < 70 || p.improvementFlags.length >= 3
            ? 'high'
            : 'medium';

      const reasons = [
        ...(qa.metadataCompleteness.status !== 'strong' ? [qa.metadataCompleteness.reason] : []),
        ...(qa.headingStructure.status !== 'strong' ? [qa.headingStructure.reason] : []),
        ...(qa.internalLinking.status !== 'strong' ? [qa.internalLinking.reason] : []),
        ...(qa.topicalCompleteness.status !== 'strong' ? [qa.topicalCompleteness.reason] : []),
        ...(qa.duplicateRisk.status !== 'strong' ? [qa.duplicateRisk.reason] : []),
      ];
      if (reasons.length === 0) {
        reasons.push(`Heuristic quality score is ${qa.overallHeuristicScore}/100 with room to sharpen intent clarity and internal links.`);
      }

      const headingImprovements: string[] = [];
      if (p.h2s.length < 3) {
        headingImprovements.push(
          `Add 2–3 clear H2 sections covering deliverables/steps, UK requirements, and FAQs for "${p.primaryKeyword}".`
        );
      }
      if (!p.h1.toLowerCase().includes(p.primaryKeyword.toLowerCase().split(' ')[0] || '')) {
        headingImprovements.push(`Clarify the H1 so it reflects "${p.primaryKeyword}" naturally.`);
      }

      const structureImprovements: string[] = [];
      if (p.wordCount < (p.pageType === 'blog' ? 900 : 400)) {
        structureImprovements.push('Add a concise summary block and concrete UK checklist or comparison section.');
      }
      if (p.overlappingRoutes.length > 0) {
        structureImprovements.push(
          `Differentiate opening framing from overlapping route(s): ${p.overlappingRoutes.slice(0, 2).join(', ')}.`
        );
      }

      const faqSuggestions = p.hasFaqCoverage
        ? []
        : [
            `How does ${p.primaryKeyword} work for UK businesses?`,
            `What should we verify before making changes on ${p.routePath}?`,
          ];

      const semanticKeywordsToAdd = Array.from(
        new Set([...p.secondaryKeywords.slice(0, 3), ...p.missingTopics.slice(0, 2)])
      ).slice(0, 5);

      const linkedProposal = activeSeoProposalByRoute.get(p.routePath);

      return {
        id: `imp-${slugifyBriefTitle(p.routePath === '/' ? 'home' : p.routePath).slice(0, 40)}`,
        routePath: p.routePath,
        pageType: p.pageType,
        isPublishedProtected: p.isBuiltInGuide || CORE_PROTECTED_ROUTES.includes(p.routePath),
        priority,
        reasons,
        currentTitle: p.title,
        currentMetaDescription: p.metaDescription,
        recommendedTitle:
          qa.metadataCompleteness.status !== 'strong' || p.title.length > 68 || p.title.length < 35
            ? buildTrimmedMetaTitle(p.title, p.primaryKeyword)
            : p.title,
        recommendedMetaDescription:
          p.metaDescription.length < 110 || p.metaDescription.length > 165
            ? buildTrimmedMetaDescription(p.primaryKeyword, p.pageType)
            : p.metaDescription,
        headingImprovements,
        structureImprovements,
        faqSuggestions,
        internalLinkSuggestions: p.suggestedInternalLinks.slice(0, 3).map((l) => ({
          targetRoute: l.targetRoute,
          anchorText: l.suggestedAnchorText,
        })),
        semanticKeywordsToAdd,
        freshnessRecommendation:
          p.freshnessStatus === 'review'
            ? 'Last updated over 180 days ago — review UK technical details, PHP/WP versions, and links.'
            : 'Keep dates accurate and update only when substantive technical guidance changes.',
        alreadyInQueue: Boolean(linkedProposal),
        ...(linkedProposal ? { linkedProposalId: linkedProposal.id } : {}),
        alreadyCompleted: completedSeoRoutes.has(p.routePath),
      };
    });

  const approvedContentRecommendations = input.proposals
    .filter((p) => p.status === 'approved' || p.status === 'in_progress')
    .slice(0, 20)
    .map((p) => ({
      proposalId: p.id,
      title:
        p.blogDraft?.title ||
        p.seoDraft?.pageLabel ||
        p.improvementDraft?.action ||
        p.id,
      target:
        p.seoDraft?.routePath ||
        (p.blogDraft?.slug ? `/blog/${p.blogDraft.slug}/` : p.improvementDraft?.targetPath || '/'),
      kind: p.kind,
      status: p.status,
      ...(p.approvedBy ? { approvedBy: p.approvedBy } : {}),
      ...(p.approvedAtIso ? { approvedAtIso: p.approvedAtIso } : {}),
    }));

  const completedOptimisations: ContentStrategySnapshot['completedOptimisations'] = input.executions
    .filter((e) => e.status === 'completed' && !e.rolledBackAtIso)
    .slice(0, 25)
    .map((e) => ({
      executionId: e.id,
      proposalId: e.proposalId,
      target: e.target,
      operation: e.operation,
      completedAtIso: e.completedAtIso,
      verificationStatus: (e.verification?.status || 'unverified') as
        | ExecutionVerificationStatus
        | 'unverified',
      summary: e.summary,
    }));

  const researchFreshness = buildResearchFreshnessSummary({
    latestReport: input.latestReport,
    reportCount: input.reportCount,
    liveCompetitorScan: input.liveCompetitorScan,
    competitorHistoryCount: input.competitorHistoryCount,
    ukLocalResearch: input.ukLocalResearch,
    ukHistoryCount: input.ukHistoryCount,
    searchConsole: input.searchConsole,
    automationConfig: input.automationConfig,
    lastStrategyRefreshIso: input.lastStrategyRefreshIso,
    gapHistoryCount: input.gapHistory.length,
  });

  const activeBriefs = input.briefs.filter((b) => b.status !== 'archived');

  return {
    generatedAtIso: new Date().toISOString(),
    pagesAnalyzed: pages.length,
    pages,
    overlaps,
    contentGaps,
    gapHistory: input.gapHistory.slice(0, 12),
    keywordMap: keywordMap.slice(0, 80),
    internalLinkOpportunities: dedupedLinks,
    improvements,
    briefs: input.briefs,
    researchFreshness,
    counts: {
      pagesNeedingImprovement: improvements.length,
      contentOpportunities: contentGaps.length,
      highValueOpportunities: contentGaps.filter((g) => g.businessValue === 'High').length,
      overlapAlerts: overlaps.length,
      cannibalisationAlerts: keywordMap.filter((k) => k.coverageStatus === 'cannibalised').length,
      internalLinkOpportunities: dedupedLinks.length,
      pendingBriefs: activeBriefs.filter((b) => b.status === 'draft' || b.status === 'approved').length,
      approvedContentRecommendations: approvedContentRecommendations.length,
      completedOptimisations: completedOptimisations.length,
    },
    approvedContentRecommendations,
    completedOptimisations,
    dataIntegrityNotice: DATA_INTEGRITY_NOTICE,
  };
}
