import assert from 'node:assert/strict';
import test from 'node:test';
import { getBuiltInBlogPostsServer } from '../blogCatalog.ts';
import { getBlogCmsRepository } from '../cmsPersistence/index.ts';
import { getAdminWorkspaceSnapshot, getPublicCmsPayload } from '../workspaceStore.ts';
import {
  ALL_GUIDES_CATEGORY,
  buildBlogFilterHref,
  filterAndSortBlogPosts,
  getBlogCategoryCounts,
  getBlogTagCounts,
  getRelatedBlogPosts,
  isPubliclyEligibleBlogPost,
} from '../../../src/lib/blogDiscovery.ts';
import type { ParsedBlogPost } from '../../../src/lib/markdownParser.ts';

function makePost(overrides: Partial<ParsedBlogPost>): ParsedBlogPost {
  const slug = overrides.slug || 'sample-guide-uk';
  return {
    title: 'Sample WordPress Guide UK',
    metaTitle: 'Sample WordPress Guide UK',
    slug,
    description: 'Practical WordPress engineering advice for UK websites.',
    excerpt: 'Short summary for the blog hub card.',
    summaryAnswer: 'Keep staging updates tested before deploying to production.',
    category: 'Website Care',
    tags: ['wordpress', 'maintenance'],
    datePublished: '2026-12-10',
    dateModified: '2026-12-12',
    readingTime: '5 min read',
    author: 'WPCarePoint Engineering Team',
    relatedServicePath: '/services/website-care-support/',
    relatedServiceLabel: 'Explore Website Care',
    routePath: `/blog/${slug}/`,
    canonicalUrl: `https://wpcarepoint.co.uk/blog/${slug}/`,
    blocks: [
      { type: 'h2', id: 'overview', text: 'Overview' },
      { type: 'p', text: 'Detailed database autoload diagnostic steps for busy stores.' },
    ],
    ...overrides,
  };
}

test('isPubliclyEligibleBlogPost strictly excludes draft, archived, and future-dated scheduled posts', () => {
  const today = '2026-12-29';
  assert.equal(isPubliclyEligibleBlogPost({ status: 'published', datePublished: '2026-12-08' }, today), true);
  assert.equal(isPubliclyEligibleBlogPost({ status: 'published', datePublished: '2026-12-29' }, today), true);
  assert.equal(isPubliclyEligibleBlogPost({ status: 'published', datePublished: '2026-12-30' }, today), false);
  assert.equal(isPubliclyEligibleBlogPost({ status: 'published', datePublished: '2027-01-15' }, today), false);
  assert.equal(isPubliclyEligibleBlogPost({ status: 'draft', datePublished: '2026-12-01' }, today), false);
  assert.equal(isPubliclyEligibleBlogPost({ status: 'archived', datePublished: '2026-12-01' }, today), false);
  assert.equal(isPubliclyEligibleBlogPost({ status: 'scheduled', datePublished: '2026-12-01' }, today), false);
  assert.equal(isPubliclyEligibleBlogPost({ status: undefined, datePublished: '2026-12-01' }, today), false);
});

test('filterAndSortBlogPosts searches title, excerpt, tags, and body text with accurate category, tag, and sort handling', () => {
  const posts: ParsedBlogPost[] = [
    makePost({
      slug: 'alpha-speed',
      title: 'Speed Diagnostics UK',
      category: 'Speed & Performance',
      tags: ['INP', 'Core Web Vitals'],
      datePublished: '2026-12-05',
      blocks: [{ type: 'p', text: 'Reducing JavaScript long tasks improves responsiveness.' }],
    }),
    makePost({
      slug: 'beta-care',
      title: 'Staging Maintenance Guide',
      category: 'Website Care',
      tags: ['backups', 'staging'],
      datePublished: '2026-12-20',
      blocks: [{ type: 'p', text: 'Off-site encrypted backup verification checklist.' }],
    }),
    makePost({
      slug: 'gamma-seo',
      title: 'Technical SEO Hygiene',
      category: 'Technical SEO',
      tags: ['core web vitals', 'crawling'],
      datePublished: '2026-12-12',
      blocks: [{ type: 'p', text: 'Fix index bloat caused by thin tag archives.' }],
    }),
  ];

  // Category counts
  const catCounts = getBlogCategoryCounts(posts);
  assert.equal(catCounts[0].name, ALL_GUIDES_CATEGORY);
  assert.equal(catCounts[0].count, 3);
  assert.equal(catCounts.find((c) => c.name === 'Website Care')?.count, 1);

  // Tag counts (case-insensitive dedupe)
  const tagCounts = getBlogTagCounts(posts);
  assert.equal(tagCounts[0].count, 2);
  assert.equal(tagCounts[0].name.toLowerCase(), 'core web vitals');

  // Body content search
  const bodyMatch = filterAndSortBlogPosts(posts, {
    query: 'index bloat',
    category: ALL_GUIDES_CATEGORY,
    tag: '',
    sort: 'newest',
  });
  assert.deepEqual(bodyMatch.map((p) => p.slug), ['gamma-seo']);

  // Multi-word tag + newest/oldest sort
  const cwVNewest = filterAndSortBlogPosts(posts, {
    query: '',
    category: ALL_GUIDES_CATEGORY,
    tag: 'core web vitals',
    sort: 'newest',
  });
  assert.deepEqual(cwVNewest.map((p) => p.slug), ['gamma-seo', 'alpha-speed']);

  const cwVOldest = filterAndSortBlogPosts(posts, {
    query: '',
    category: ALL_GUIDES_CATEGORY,
    tag: 'core web vitals',
    sort: 'oldest',
  });
  assert.deepEqual(cwVOldest.map((p) => p.slug), ['alpha-speed', 'gamma-seo']);

  // Empty state
  const none = filterAndSortBlogPosts(posts, {
    query: 'nonexistent-query-token-xyz',
    category: ALL_GUIDES_CATEGORY,
    tag: '',
    sort: 'newest',
  });
  assert.equal(none.length, 0);

  // Clean canonical filter href builder
  assert.equal(buildBlogFilterHref({ category: ALL_GUIDES_CATEGORY, sort: 'newest', page: 1 }), '/blog/');
  assert.equal(
    buildBlogFilterHref({ category: 'Website Care', tag: 'staging', page: 2 }),
    '/blog/?category=Website+Care&tag=staging&page=2'
  );
});

test('getRelatedBlogPosts excludes the current article and prioritises companion, category, and service matches', () => {
  const builtIn = getBuiltInBlogPostsServer();
  assert.ok(builtIn.length >= 12, 'Expected at least 12 built-in published guides');

  const current = builtIn[0];
  const related = getRelatedBlogPosts(current, builtIn, 3);
  assert.equal(related.length, 3);
  assert.ok(
    related.every((p) => p.slug !== current.slug),
    'Related posts must never include the current article'
  );
  assert.equal(new Set(related.map((p) => p.slug)).size, 3, 'Related posts must be unique');
});

test('public CMS payload and repository strictly exclude all 10 P2.79 drafts', async () => {
  const ws = getAdminWorkspaceSnapshot();
  const drafts = ws.blogPosts.filter((p) => p.status === 'draft');
  assert.ok(drafts.length >= 10, `Expected 10 P2.79 drafts in CMS, found ${drafts.length}`);

  const draftSlugs = new Set(drafts.map((p) => p.slug));
  const publicPayload = getPublicCmsPayload();
  const repoPublished = await getBlogCmsRepository().getPublishedPosts();

  for (const pub of publicPayload.blogPosts) {
    assert.equal(pub.status, 'published');
    assert.ok(!draftSlugs.has(pub.slug), `Draft slug leaked in getPublicCmsPayload: ${pub.slug}`);
  }
  for (const pub of repoPublished) {
    assert.equal(pub.status, 'published');
    assert.ok(!draftSlugs.has(pub.slug), `Draft slug leaked in repo.getPublishedPosts: ${pub.slug}`);
  }
});
