import type { MarkdownBlock, ParsedBlogPost } from './markdownParser';

export type BlogSortOrder = 'newest' | 'oldest';

export interface BlogFilterState {
  query: string;
  category: string;
  tag: string;
  sort: BlogSortOrder;
}

export interface BlogCategoryCount {
  name: string;
  count: number;
}

export interface BlogTagCount {
  name: string;
  count: number;
}

export const ALL_GUIDES_CATEGORY = 'All Guides';

/**
 * Returns today's ISO date (`YYYY-MM-DD`) in Europe/London timezone so
 * scheduled-for-future posts stay hidden on the UK publication calendar.
 */
export function getCurrentUkIsoDate(referenceDate: Date = new Date()): string {
  try {
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Europe/London',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    const formatted = formatter.format(referenceDate);
    if (/^\d{4}-\d{2}-\d{2}$/.test(formatted)) {
      return formatted;
    }
  } catch {
    // Fallback to UTC ISO slice below
  }
  return referenceDate.toISOString().slice(0, 10);
}

/**
 * Determines whether a CMS blog record is eligible for public display.
 * Strictly requires `status === 'published'` and a non-future `datePublished`.
 */
export function isPubliclyEligibleBlogPost(
  record: { status?: string | null; datePublished?: string | null },
  todayIso: string = getCurrentUkIsoDate()
): boolean {
  if (record.status !== 'published') {
    return false;
  }
  const pub = (record.datePublished || '').trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(pub) && pub > todayIso) {
    return false;
  }
  return true;
}

function extractBlockSearchText(blocks: MarkdownBlock[] | undefined): string {
  if (!Array.isArray(blocks) || blocks.length === 0) return '';
  const parts: string[] = [];
  for (const block of blocks) {
    switch (block.type) {
      case 'h2':
      case 'h3':
      case 'p':
        parts.push(block.text);
        break;
      case 'ul':
      case 'ol':
        parts.push(block.items.join(' '));
        break;
      case 'blockquote':
        parts.push(block.lines.join(' '));
        break;
      case 'table':
        parts.push(block.headers.join(' '));
        for (const row of block.rows) {
          parts.push(row.join(' '));
        }
        break;
      case 'image':
        if (block.alt) parts.push(block.alt);
        break;
    }
  }
  return parts.join(' ');
}

function buildPostSearchIndex(post: ParsedBlogPost): string {
  return [
    post.title,
    post.metaTitle,
    post.excerpt || '',
    post.description,
    post.summaryAnswer || '',
    post.category,
    (post.tags || []).join(' '),
    post.author,
    extractBlockSearchText(post.blocks),
  ]
    .join(' ')
    .toLowerCase();
}

export function normalizeTagValue(raw: string): string {
  return raw.trim().toLowerCase();
}

/**
 * Computes real category counts from the eligible published posts array.
 */
export function getBlogCategoryCounts(posts: ParsedBlogPost[]): BlogCategoryCount[] {
  const counts = new Map<string, number>();
  for (const post of posts) {
    const cat = (post.category || 'Technical Guide').trim();
    counts.set(cat, (counts.get(cat) ?? 0) + 1);
  }
  const sortedCategories = Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([name, count]) => ({ name, count }));

  return [{ name: ALL_GUIDES_CATEGORY, count: posts.length }, ...sortedCategories];
}

/**
 * Computes real topic/tag counts from eligible published posts.
 * Returns an empty array if no published posts define tags.
 */
export function getBlogTagCounts(
  posts: ParsedBlogPost[],
  maxTags = 12
): BlogTagCount[] {
  const counts = new Map<string, { label: string; count: number }>();
  for (const post of posts) {
    if (!post.tags || post.tags.length === 0) continue;
    const seenOnPost = new Set<string>();
    for (const rawTag of post.tags) {
      const cleaned = rawTag.trim();
      const key = normalizeTagValue(cleaned);
      if (!key || seenOnPost.has(key)) continue;
      seenOnPost.add(key);
      const existing = counts.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        counts.set(key, { label: cleaned, count: 1 });
      }
    }
  }

  return Array.from(counts.values())
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
    .slice(0, maxTags)
    .map((entry) => ({ name: entry.label, count: entry.count }));
}

export function sortBlogPosts(
  posts: ParsedBlogPost[],
  sort: BlogSortOrder
): ParsedBlogPost[] {
  const copy = [...posts];
  copy.sort((a, b) => {
    const dateDiff =
      sort === 'oldest'
        ? a.datePublished.localeCompare(b.datePublished)
        : b.datePublished.localeCompare(a.datePublished);
    if (dateDiff !== 0) return dateDiff;
    const modDiff =
      sort === 'oldest'
        ? a.dateModified.localeCompare(b.dateModified)
        : b.dateModified.localeCompare(a.dateModified);
    if (modDiff !== 0) return modDiff;
    return a.slug.localeCompare(b.slug);
  });
  return copy;
}

export function filterAndSortBlogPosts(
  posts: ParsedBlogPost[],
  filters: BlogFilterState
): ParsedBlogPost[] {
  const trimmedQuery = filters.query.trim().toLowerCase();
  const queryTerms = trimmedQuery
    ? trimmedQuery.split(/\s+/).filter(Boolean)
    : [];
  const activeCategory = (filters.category || ALL_GUIDES_CATEGORY).trim();
  const activeTag = normalizeTagValue(filters.tag || '');

  const filtered = posts.filter((post) => {
    if (activeCategory !== ALL_GUIDES_CATEGORY && post.category !== activeCategory) {
      return false;
    }
    if (activeTag) {
      const postTags = (post.tags || []).map(normalizeTagValue);
      if (!postTags.includes(activeTag)) {
        return false;
      }
    }
    if (queryTerms.length > 0) {
      const haystack = buildPostSearchIndex(post);
      if (!queryTerms.every((term) => haystack.includes(term))) {
        return false;
      }
    }
    return true;
  });

  return sortBlogPosts(filtered, filters.sort);
}

/**
 * Selects up to `limit` related published posts using companion link,
 * shared category, related service track, shared tags, and recency.
 */
export function getRelatedBlogPosts(
  currentPost: ParsedBlogPost,
  eligiblePosts: ParsedBlogPost[],
  limit = 3
): ParsedBlogPost[] {
  const currentTags = new Set((currentPost.tags || []).map(normalizeTagValue));
  const candidates = eligiblePosts.filter((p) => p.slug !== currentPost.slug);

  const scored = candidates.map((candidate) => {
    let score = 0;
    if (
      currentPost.companionPostPath &&
      candidate.routePath === currentPost.companionPostPath
    ) {
      score += 5;
    }
    if (
      candidate.companionPostPath &&
      candidate.companionPostPath === currentPost.routePath
    ) {
      score += 3;
    }
    if (candidate.category === currentPost.category) {
      score += 4;
    }
    if (
      currentPost.relatedServicePath &&
      candidate.relatedServicePath === currentPost.relatedServicePath
    ) {
      score += 3;
    }
    if (currentTags.size > 0 && candidate.tags && candidate.tags.length > 0) {
      for (const t of candidate.tags) {
        if (currentTags.has(normalizeTagValue(t))) {
          score += 2;
        }
      }
    }
    return { candidate, score };
  });

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return b.candidate.datePublished.localeCompare(a.candidate.datePublished);
  });

  return scored.slice(0, limit).map((item) => item.candidate);
}

export function getLatestModifiedDate(posts: ParsedBlogPost[]): string | null {
  if (posts.length === 0) return null;
  let latest = posts[0].dateModified || posts[0].datePublished;
  for (const post of posts) {
    const candidate = post.dateModified || post.datePublished;
    if (candidate > latest) {
      latest = candidate;
    }
  }
  return latest || null;
}

export function buildBlogFilterHref(params: {
  category?: string;
  tag?: string;
  query?: string;
  sort?: BlogSortOrder;
  page?: number;
}): string {
  const search = new URLSearchParams();
  if (params.query && params.query.trim()) {
    search.set('q', params.query.trim());
  }
  if (params.category && params.category !== ALL_GUIDES_CATEGORY) {
    search.set('category', params.category);
  }
  if (params.tag && params.tag.trim()) {
    search.set('tag', params.tag.trim());
  }
  if (params.sort && params.sort !== 'newest') {
    search.set('sort', params.sort);
  }
  if (params.page && params.page > 1) {
    search.set('page', String(params.page));
  }
  const qs = search.toString();
  return qs ? `/blog/?${qs}` : '/blog/';
}

export interface ResourcePillar {
  index: string;
  title: string;
  summary: string;
  links: Array<{ label: string; href: string }>;
}

export const BLOG_RESOURCE_PILLARS: readonly ResourcePillar[] = [
  {
    index: '01.',
    title: 'Engineering, Speed & WooCommerce',
    summary:
      'Practical diagnostics covering Core Web Vitals, TTFB, database hygiene, Gutenberg block themes, and UK checkout reliability.',
    links: [
      { label: 'WordPress Development', href: '/services/website-development/' },
      { label: 'Speed Optimisation', href: '/wordpress-speed-optimisation/' },
      { label: 'WooCommerce Builds', href: '/services/ecommerce-development/' },
    ],
  },
  {
    index: '02.',
    title: 'Care, Security & Recovery',
    summary:
      'Staging-first maintenance checklists, incident recovery procedures, backup testing, and calm day-to-day operational support.',
    links: [
      { label: 'Website Care Plans', href: '/services/website-care-support/' },
      { label: 'White-Label Support', href: '/white-label-wordpress-support-uk/' },
    ],
  },
  {
    index: '03.',
    title: 'Search Visibility, Accessibility & Automation',
    summary:
      'Technical SEO migration safety, structured data, AI search readability, WCAG 2.2 AA standards, and UK GDPR/PECR workflows.',
    links: [
      { label: 'Technical SEO', href: '/services/search-engine-optimisation/' },
      { label: 'AI Search Optimisation', href: '/services/ai-search-optimisation/' },
      { label: 'AI & Automation', href: '/services/ai-business-automation/' },
    ],
  },
];
