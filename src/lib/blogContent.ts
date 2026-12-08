import {
  parseMarkdownPost,
  type ParsedBlogPost,
} from './markdownParser';

const rawBlogFiles = import.meta.glob('../../content/blog/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

export const BLOG_POSTS: ParsedBlogPost[] = Object.values(rawBlogFiles)
  .map((raw) => parseMarkdownPost(raw))
  .sort((a, b) => b.datePublished.localeCompare(a.datePublished));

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

export function getBlogPostByPath(normalizedPath: string): ParsedBlogPost | null {
  return BLOG_POSTS.find((post) => post.routePath === normalizedPath) ?? null;
}

export function isKnownBlogPostPath(normalizedPath: string): boolean {
  return BLOG_POSTS.some((post) => post.routePath === normalizedPath);
}
