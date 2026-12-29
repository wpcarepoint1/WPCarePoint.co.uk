import type { BlogArticleDoc } from '../../src/lib/adminTypes.ts';
import { getBuiltInBlogPostsServer } from './blogCatalog.ts';

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function toRfc822Date(isoDate: string): string {
  const parsed = new Date(isoDate.length === 10 ? `${isoDate}T09:00:00Z` : isoDate);
  return Number.isNaN(parsed.getTime()) ? new Date().toUTCString() : parsed.toUTCString();
}

/**
 * Merges newly published custom CMS blog posts into the base static sitemap.xml
 * while strictly excluding drafts and archived articles.
 */
export function mergePublishedPostsIntoSitemapXml(
  baseSitemapXml: string,
  publishedDocs: BlogArticleDoc[]
): string {
  const builtInSlugs = new Set(getBuiltInBlogPostsServer().map((p) => p.slug));
  const eligible = publishedDocs.filter(
    (doc) => doc.status === 'published' && doc.slug && !builtInSlugs.has(doc.slug)
  );
  if (eligible.length === 0) {
    return baseSitemapXml;
  }

  const additions = eligible
    .filter((doc) => {
      const loc = `https://wpcarepoint.co.uk/blog/${doc.slug}/`;
      return !baseSitemapXml.includes(`<loc>${loc}</loc>`);
    })
    .map((doc) => {
      const loc = `https://wpcarepoint.co.uk/blog/${escapeXml(doc.slug)}/`;
      const lastmod = escapeXml((doc.dateModified || doc.datePublished || new Date().toISOString().slice(0, 10)).slice(0, 10));
      return [
        '  <url>',
        `    <loc>${loc}</loc>`,
        `    <lastmod>${lastmod}</lastmod>`,
        '    <changefreq>monthly</changefreq>',
        '    <priority>0.7</priority>',
        '  </url>',
      ].join('\n');
    })
    .join('\n');

  if (!additions) {
    return baseSitemapXml;
  }
  return baseSitemapXml.replace('</urlset>', `${additions}\n</urlset>`);
}

/**
 * Builds an up-to-date RSS 2.0 XML feed merging built-in Markdown guides and
 * published CMS posts (strictly excluding drafts and archived entries).
 */
export function mergePublishedPostsIntoRssXml(
  baseRssXml: string,
  publishedDocs: BlogArticleDoc[]
): string {
  const builtInPosts = getBuiltInBlogPostsServer();
  const builtInSlugs = new Set(builtInPosts.map((p) => p.slug));
  const eligible = publishedDocs.filter(
    (doc) => doc.status === 'published' && doc.slug && !builtInSlugs.has(doc.slug)
  );
  if (eligible.length === 0 && baseRssXml) {
    return baseRssXml;
  }

  const bySlug = new Map<
    string,
    {
      slug: string;
      title: string;
      description: string;
      category: string;
      datePublished: string;
      dateModified: string;
      author: string;
    }
  >();

  for (const post of builtInPosts) {
    bySlug.set(post.slug, {
      slug: post.slug,
      title: post.title,
      description: post.description,
      category: post.category,
      datePublished: post.datePublished,
      dateModified: post.dateModified,
      author: post.author,
    });
  }

  for (const doc of publishedDocs) {
    if (doc.status !== 'published' || !doc.slug) continue;
    bySlug.set(doc.slug, {
      slug: doc.slug,
      title: doc.title,
      description: doc.description || doc.excerpt || '',
      category: doc.category,
      datePublished: doc.datePublished,
      dateModified: doc.dateModified,
      author: doc.author,
    });
  }

  const items = Array.from(bySlug.values())
    .sort((a, b) => b.datePublished.localeCompare(a.datePublished))
    .map((item) => {
      const link = `https://wpcarepoint.co.uk/blog/${escapeXml(item.slug)}/`;
      return [
        '    <item>',
        `      <title>${escapeXml(item.title)}</title>`,
        `      <link>${link}</link>`,
        `      <guid isPermaLink="true">${link}</guid>`,
        `      <description>${escapeXml(item.description)}</description>`,
        `      <category>${escapeXml(item.category)}</category>`,
        `      <pubDate>${escapeXml(toRfc822Date(item.datePublished))}</pubDate>`,
        '    </item>',
      ].join('\n');
    })
    .join('\n');

  const lastBuild = toRfc822Date(new Date().toISOString());
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    '  <channel>',
    '    <title>WPCarePoint UK — WordPress &amp; WooCommerce Guides</title>',
    '    <link>https://wpcarepoint.co.uk/blog/</link>',
    '    <description>Practical British English engineering guides on WordPress maintenance, WooCommerce, performance, accessibility and SEO.</description>',
    '    <language>en-GB</language>',
    `    <lastBuildDate>${escapeXml(lastBuild)}</lastBuildDate>`,
    '    <atom:link href="https://wpcarepoint.co.uk/rss.xml" rel="self" type="application/rss+xml" />',
    items,
    '  </channel>',
    '</rss>',
  ].join('\n');
}
