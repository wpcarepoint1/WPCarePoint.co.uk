import {
  parseMarkdownPost,
  type ParsedBlogPost,
} from './markdownParser';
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
  eyebrow: 'Technical Guides · WPCarePoint UK',
  headline: 'WordPress, WooCommerce & Performance Guides',
  description:
    'Honest, engineering-led guides written in British English for UK business owners and partner agencies. Published from Markdown with an RSS feed and zero fluff.',
};

let livePublishedArticles: ParsedBlogPost[] = [];

export function parseBlogArticleDocToPost(doc: BlogArticleDoc): ParsedBlogPost | null {
  try {
    const rawFrontmatter = [
      '---',
      `title: "${doc.title.replace(/"/g, '\\"')}"`,
      `metaTitle: "${doc.metaTitle.replace(/"/g, '\\"')}"`,
      `slug: "${doc.slug.replace(/"/g, '\\"')}"`,
      `description: "${doc.description.replace(/"/g, '\\"')}"`,
      doc.summaryAnswer ? `summaryAnswer: "${doc.summaryAnswer.replace(/"/g, '\\"')}"` : '',
      `category: "${doc.category.replace(/"/g, '\\"')}"`,
      `datePublished: "${doc.datePublished}"`,
      `dateModified: "${doc.dateModified}"`,
      `readingTime: "${doc.readingTime.replace(/"/g, '\\"')}"`,
      `author: "${doc.author.replace(/"/g, '\\"')}"`,
      `relatedServicePath: "${doc.relatedServicePath.replace(/"/g, '\\"')}"`,
      `relatedServiceLabel: "${doc.relatedServiceLabel.replace(/"/g, '\\"')}"`,
      doc.companionPostPath ? `companionPostPath: "${doc.companionPostPath.replace(/"/g, '\\"')}"` : '',
      doc.companionPostLabel ? `companionPostLabel: "${doc.companionPostLabel.replace(/"/g, '\\"')}"` : '',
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
  const published = docs.filter((d) => d.status === 'published');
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

