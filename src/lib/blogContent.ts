import {
  parseMarkdownPost,
  type ParsedBlogPost,
} from './markdownParser';
import { isPubliclyEligibleBlogPost } from './blogDiscovery';
import type { BlogArticleDoc } from './adminTypes';

const rawBlogFiles = import.meta.glob('../../content/blog/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

function extractMarkdownBody(raw: string): string {
  const normalized = raw.replace(/\r\n/g, '\n').trim();
  const match = normalized.match(/^---\n[\s\S]*?\n---\n?([\s\S]*)$/);
  return match ? match[1].trim() : normalized;
}

const BUILTIN_BODY_BY_SLUG = new Map<string, string>();

export const BLOG_POSTS: ParsedBlogPost[] = Object.values(rawBlogFiles)
  .map((raw) => {
    const parsed = parseMarkdownPost(raw);
    BUILTIN_BODY_BY_SLUG.set(parsed.slug, extractMarkdownBody(raw));
    return parsed;
  })
  .sort((a, b) => b.datePublished.localeCompare(a.datePublished));

export const BUILTIN_BLOG_SLUGS = new Set<string>(
  BLOG_POSTS.map((post) => post.slug)
);

export function getBuiltInBlogRawBody(slug: string): string {
  return BUILTIN_BODY_BY_SLUG.get(slug) ?? '';
}

export const BLOG_INDEX_SEO = {
  routePath: '/blog/',
  canonicalUrl: 'https://wpcarepoint.co.uk/blog/',
  metaTitle: 'WordPress & WooCommerce Blog UK',
  metaDescription:
    'Practical British English guides on WordPress maintenance, staging updates, WooCommerce Core Web Vitals and UK web engineering. Read & subscribe.',
  eyebrow: 'Resource Centre · WPCarePoint UK',
  headline: 'WordPress, WooCommerce & Performance Guides',
  description:
    'Practical, engineering-led articles written in British English for UK business owners, marketing leads, and partner agencies covering builds, speed, care plans, and technical SEO.',
};

let livePublishedArticles: ParsedBlogPost[] = [];

function escapeFrontmatterValue(val: string | undefined): string {
  return (val || '').replace(/[\r\n]+/g, ' ').replace(/"/g, '\\"').trim();
}

export function parseBlogArticleDocToPost(doc: BlogArticleDoc): ParsedBlogPost | null {
  try {
    const rawFrontmatter = [
      '---',
      `title: "${escapeFrontmatterValue(doc.title)}"`,
      `metaTitle: "${escapeFrontmatterValue(doc.metaTitle || doc.title)}"`,
      `slug: "${escapeFrontmatterValue(doc.slug)}"`,
      `description: "${escapeFrontmatterValue(doc.description)}"`,
      doc.excerpt ? `excerpt: "${escapeFrontmatterValue(doc.excerpt)}"` : '',
      doc.summaryAnswer ? `summaryAnswer: "${escapeFrontmatterValue(doc.summaryAnswer)}"` : '',
      `category: "${escapeFrontmatterValue(doc.category)}"`,
      doc.tags && doc.tags.length > 0 ? `tags: "${escapeFrontmatterValue(doc.tags.join(', '))}"` : '',
      doc.featuredImageUrl ? `featuredImageUrl: "${escapeFrontmatterValue(doc.featuredImageUrl)}"` : '',
      doc.featuredImageAlt ? `featuredImageAlt: "${escapeFrontmatterValue(doc.featuredImageAlt)}"` : '',
      doc.canonicalUrl ? `canonicalUrl: "${escapeFrontmatterValue(doc.canonicalUrl)}"` : '',
      doc.ogTitle ? `ogTitle: "${escapeFrontmatterValue(doc.ogTitle)}"` : '',
      doc.ogDescription ? `ogDescription: "${escapeFrontmatterValue(doc.ogDescription)}"` : '',
      `datePublished: "${escapeFrontmatterValue(doc.datePublished)}"`,
      `dateModified: "${escapeFrontmatterValue(doc.dateModified)}"`,
      `readingTime: "${escapeFrontmatterValue(doc.readingTime)}"`,
      `author: "${escapeFrontmatterValue(doc.author)}"`,
      `relatedServicePath: "${escapeFrontmatterValue(doc.relatedServicePath)}"`,
      `relatedServiceLabel: "${escapeFrontmatterValue(doc.relatedServiceLabel)}"`,
      doc.companionPostPath ? `companionPostPath: "${escapeFrontmatterValue(doc.companionPostPath)}"` : '',
      doc.companionPostLabel ? `companionPostLabel: "${escapeFrontmatterValue(doc.companionPostLabel)}"` : '',
      '---',
      '',
      doc.bodyMarkdown,
    ]
      .filter((line) => line !== '')
      .join('\n');
    return parseMarkdownPost(rawFrontmatter);
  } catch {
    return null;
  }
}

export function registerLiveBlogArticles(docs: BlogArticleDoc[]): ParsedBlogPost[] {
  const published = docs.filter((d) => isPubliclyEligibleBlogPost(d));
  const parsed: ParsedBlogPost[] = [];
  for (const doc of published) {
    const post = parseBlogArticleDocToPost(doc);
    if (post) parsed.push(post);
  }
  livePublishedArticles = parsed;
  return getMergedBlogPosts();
}

export function getMergedBlogPosts(): ParsedBlogPost[] {
  if (livePublishedArticles.length === 0) {
    return BLOG_POSTS;
  }
  const bySlug = new Map<string, ParsedBlogPost>();
  BLOG_POSTS.forEach((p) => bySlug.set(p.slug, p));
  livePublishedArticles.forEach((p) => bySlug.set(p.slug, p));
  return Array.from(bySlug.values()).sort((a, b) =>
    b.datePublished.localeCompare(a.datePublished)
  );
}

export function getBlogPostByPath(normalizedPath: string): ParsedBlogPost | null {
  return (
    getMergedBlogPosts().find((post) => post.routePath === normalizedPath) ??
    null
  );
}

export function isKnownBlogPostPath(normalizedPath: string): boolean {
  return getMergedBlogPosts().some((post) => post.routePath === normalizedPath);
}

