import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import {
  estimateReadingTime,
  isSafeBlogImageUrl,
  isSafeCanonicalUrl,
  parseMarkdownPost,
  sanitizeBlogMarkdown,
  tokeniseInlineMarkdown,
} from '../../../src/lib/markdownParser.ts';
import {
  BlogMediaError,
  readBlogMediaFile,
  saveBlogMediaBase64,
} from '../blogMediaStore.ts';
import { getBuiltInBlogPostsServer } from '../blogCatalog.ts';
import {
  mergePublishedPostsIntoRssXml,
  mergePublishedPostsIntoSitemapXml,
} from '../feedBuilder.ts';
import { buildAdminOverviewPayload } from '../overviewService.ts';
import { buildGrowthAnalytics } from '../../advisor/growthAnalyticsEngine.ts';
import {
  BlogStoreError,
  deleteServerBlogArticle,
  getPaginatedServerBlogPosts,
  getPublicCmsPayload,
  getServerBlogArticleById,
  saveServerBlogArticle,
  updateServerBlogArticleStatus,
} from '../workspaceStore.ts';
import type { BlogArticleDoc } from '../../../src/lib/adminTypes.ts';

const TMP_TEST_SLUG = 'test-cms-unit-post-wpcp277';
const TMP_TEST_SLUG_2 = 'test-cms-unit-post-wpcp277-b';

function cleanupTestPosts() {
  for (const id of [TMP_TEST_SLUG, TMP_TEST_SLUG_2]) {
    try {
      deleteServerBlogArticle(id);
    } catch {
      // ignore if absent
    }
  }
}

test('Markdown parser: safe image blocks, inline italic, and reading time', () => {
  const md = [
    '---',
    'title: "Test Post"',
    'metaTitle: "Test Post"',
    'slug: "unit-parser-check"',
    'description: "Short test description."',
    'category: "Technical Guide"',
    'tags: "wordpress, security"',
    'featuredImageUrl: "/assets/test.webp"',
    'featuredImageAlt: "Test cover"',
    'datePublished: "2026-12-28"',
    'dateModified: "2026-12-28"',
    'author: "WPCarePoint Engineering Team"',
    'relatedServicePath: "/services/"',
    'relatedServiceLabel: "Explore Services"',
    '---',
    '',
    'A paragraph with *italic emphasis* and **bold text**.',
    '',
    '![Diagram caption](/assets/diagram.webp)',
    '',
    '![Blocked](javascript:alert(1))',
  ].join('\n');

  const parsed = parseMarkdownPost(md);
  assert.deepEqual(parsed.tags, ['wordpress', 'security']);
  assert.equal(parsed.featuredImageUrl, '/assets/test.webp');
  assert.equal(parsed.featuredImageAlt, 'Test cover');

  const imgBlocks = parsed.blocks.filter((b) => b.type === 'image');
  assert.equal(imgBlocks.length, 1);
  assert.equal(imgBlocks[0].src, '/assets/diagram.webp');

  const tokens = tokeniseInlineMarkdown('Hello *world* and **team**');
  assert.ok(tokens.some((t) => t.type === 'italic' && t.value === 'world'));
  assert.ok(tokens.some((t) => t.type === 'bold' && t.value === 'team'));
  assert.equal(estimateReadingTime('word '.repeat(440)), '2 min read');
});

test('XSS sanitization and URL validation block dangerous inputs', () => {
  const dirty = [
    'Safe intro.',
    '<script>alert("xss")</script>',
    '<iframe src="https://evil.example"></iframe>',
    '<svg onload="alert(1)"><circle/></svg>',
    '<img src="x" onerror="alert(1)">',
    '[Bad link](javascript:alert(1))',
    '[Data link](data:text/html,<script>alert(1)</script>)',
    '[Safe link](https://wpcarepoint.co.uk/services/)',
  ].join('\n');

  const clean = sanitizeBlogMarkdown(dirty);
  assert.ok(!/<script/i.test(clean));
  assert.ok(!/<iframe/i.test(clean));
  assert.ok(!/<svg/i.test(clean));
  assert.ok(!/onerror=/i.test(clean));
  assert.ok(!/javascript:/i.test(clean));
  assert.ok(!/data:text\/html/i.test(clean));
  assert.ok(clean.includes('[Safe link](https://wpcarepoint.co.uk/services/)'));

  assert.equal(isSafeBlogImageUrl('/assets/aistudio/logo.png'), true);
  assert.equal(isSafeBlogImageUrl('https://wpcarepoint.co.uk/cover.webp'), true);
  assert.equal(isSafeBlogImageUrl('javascript:alert(1)'), false);
  assert.equal(isSafeBlogImageUrl('data:image/svg+xml,<svg/>'), false);
  assert.equal(isSafeBlogImageUrl('//evil.example/a.png'), false);
  assert.equal(isSafeBlogImageUrl('/assets/../../secret.png'), false);

  assert.equal(isSafeCanonicalUrl('/blog/test-post/'), true);
  assert.equal(isSafeCanonicalUrl('https://wpcarepoint.co.uk/blog/test-post/'), true);
  assert.equal(isSafeCanonicalUrl('javascript:alert(1)'), false);
});

test('Blog media store rejects SVG, spoofed magic bytes, and path traversal', () => {
  assert.throws(
    () =>
      saveBlogMediaBase64({
        dataUrlOrBase64: 'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=',
      }),
    (err: unknown) => err instanceof BlogMediaError && err.statusCode === 415
  );

  // Fake PNG bytes (plain ASCII)
  assert.throws(
    () =>
      saveBlogMediaBase64({
        dataUrlOrBase64: `data:image/png;base64,${Buffer.from('not-a-real-png-file').toString('base64')}`,
      }),
    (err: unknown) => err instanceof BlogMediaError && err.statusCode === 400
  );

  assert.equal(readBlogMediaFile('../admin-workspace.json'), null);
  assert.equal(readBlogMediaFile('../../package.json'), null);
  assert.equal(readBlogMediaFile('bad.svg'), null);
});

test('Blog CMS lifecycle: draft privacy, slug collision, conflict check, publish/unpublish/archive, and feeds', () => {
  cleanupTestPosts();
  try {
    const builtIns = getBuiltInBlogPostsServer();
    assert.equal(builtIns.length, 12);

    // Built-in slug collision blocked unless explicit override
    assert.throws(
      () =>
        saveServerBlogArticle(null, {
          title: 'Collision attempt',
          slug: builtIns[0].slug,
          description: 'Trying to overwrite built-in slug.',
          bodyMarkdown: '## Body\n\nContent.',
          status: 'draft',
        }),
      (err: unknown) => err instanceof BlogStoreError && err.statusCode === 409
    );

    // Create draft
    const draft = saveServerBlogArticle(null, {
      title: 'Test CMS Draft Post',
      slug: TMP_TEST_SLUG,
      description: 'Draft description for WPCP-P2.77 unit verification.',
      excerpt: 'Short draft excerpt.',
      tags: ['cms', 'testing'],
      bodyMarkdown: '## Heading\n\nSafe body content with <script>alert(1)</script>.',
      status: 'draft',
    });
    assert.equal(draft.status, 'draft');
    assert.ok(!draft.bodyMarkdown.includes('<script'));
    assert.equal(getServerBlogArticleById(draft.id)?.slug, TMP_TEST_SLUG);

    // Duplicate custom slug blocked
    assert.throws(
      () =>
        saveServerBlogArticle(null, {
          title: 'Duplicate Slug Post',
          slug: TMP_TEST_SLUG,
          description: 'Should fail.',
          bodyMarkdown: 'Content.',
          status: 'draft',
        }),
      (err: unknown) => err instanceof BlogStoreError && err.statusCode === 409
    );

    // Draft strictly excluded from public CMS, sitemap, and RSS
    assert.ok(!getPublicCmsPayload().blogPosts.some((p) => p.slug === TMP_TEST_SLUG));
    const baseSitemap =
      '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n</urlset>';
    assert.ok(
      !mergePublishedPostsIntoSitemapXml(baseSitemap, getPublicCmsPayload().blogPosts).includes(
        TMP_TEST_SLUG
      )
    );
    assert.ok(
      !mergePublishedPostsIntoRssXml('', getPublicCmsPayload().blogPosts).includes(TMP_TEST_SLUG)
    );

    // Optimistic concurrency conflict detection
    assert.throws(
      () =>
        saveServerBlogArticle(draft.id, {
          title: 'Stale Write',
          slug: TMP_TEST_SLUG,
          description: 'Stale update.',
          bodyMarkdown: 'Stale body.',
          status: 'draft',
          expectedUpdatedAt: '2020-01-01T00:00:00.000Z',
        }),
      (err: unknown) => err instanceof BlogStoreError && err.statusCode === 409
    );

    // Publish post -> appears in public CMS, sitemap, and RSS
    const published = updateServerBlogArticleStatus(draft.id, 'published', draft.updatedAt);
    assert.equal(published.status, 'published');
    assert.ok(published.publishedAt);
    assert.ok(getPublicCmsPayload().blogPosts.some((p) => p.slug === TMP_TEST_SLUG));
    assert.ok(
      mergePublishedPostsIntoSitemapXml(baseSitemap, getPublicCmsPayload().blogPosts).includes(
        `https://wpcarepoint.co.uk/blog/${TMP_TEST_SLUG}/`
      )
    );
    assert.ok(
      mergePublishedPostsIntoRssXml('', getPublicCmsPayload().blogPosts).includes(
        `https://wpcarepoint.co.uk/blog/${TMP_TEST_SLUG}/`
      )
    );

    // Pagination/filtering works accurately
    const draftPage = getPaginatedServerBlogPosts({
      status: 'published',
      search: TMP_TEST_SLUG,
      page: 1,
      pageSize: 5,
    });
    assert.equal(draftPage.total, 1);
    assert.equal(draftPage.items[0].slug, TMP_TEST_SLUG);

    // Archive removes from public feeds
    const archived = updateServerBlogArticleStatus(draft.id, 'archived', published.updatedAt);
    assert.equal(archived.status, 'archived');
    assert.ok(!getPublicCmsPayload().blogPosts.some((p) => p.slug === TMP_TEST_SLUG));
    assert.ok(
      !mergePublishedPostsIntoSitemapXml(baseSitemap, getPublicCmsPayload().blogPosts).includes(
        TMP_TEST_SLUG
      )
    );

    // Revert to draft
    const reverted = updateServerBlogArticleStatus(draft.id, 'draft', archived.updatedAt);
    assert.equal(reverted.status, 'draft');
  } finally {
    cleanupTestPosts();
  }
});

test('Overview Command Centre payload reuses BI data, distinguishes unavailable vs 0, and leaks zero PII', () => {
  const searchConsole = {
    status: 'not_configured' as const,
    siteUrl: null,
    authMethod: 'none' as const,
    lastSyncedAtIso: null,
    errorMessage: null,
    setupHint: 'Configure Google Search Console credentials.',
    latestSnapshot: null,
    history: [],
  };

  const piiLead = {
    id: 'lead-pii-test',
    clientName: 'Private Test Customer',
    clientEmail: 'secret-customer@example.com',
    company: 'Secret Co',
    serviceInterest: 'WooCommerce Development',
    budgetGbp: '£2500',
    status: 'qualified' as const,
    notes: 'Confidential customer phone 07700900123',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    ownerUid: 'wpc-owner',
  };

  const businessReport = buildGrowthAnalytics(
    {
      leads: [piiLead],
      appointments: [],
      carebotLeads: [],
      telemetry: null,
      searchConsole,
    },
    { period: '30d' }
  );

  const tmpPublic = fs.mkdtempSync(path.join(os.tmpdir(), 'wpcp-overview-'));
  try {
    const overview = buildAdminOverviewPayload({
      period: '30d',
      businessReport,
      searchConsole,
      backendHealth: {
        ok: true,
        checkedAtIso: new Date().toISOString(),
        backend: { status: 'connected', service: 'Express', message: 'OK' },
        auth: { status: 'connected', mode: 'env', expiresAtIso: new Date().toISOString() },
        storage: {
          status: 'connected',
          advisorStoreReady: true,
          platformStoreReady: true,
          workspaceStoreReady: true,
          careStoreReady: true,
          supportStoreReady: true,
        },
        provider: {
          status: 'provider_config_required',
          providerName: 'Gemini',
          configured: false,
          primaryModel: 'gemini-2.5-flash',
          fallbackModel: 'gemini-2.5-flash',
          issue: 'GEMINI_API_KEY not set',
          recommendedAction: 'Set GEMINI_API_KEY',
          lastSuccessfulCallIso: null,
          lastFailedCallIso: null,
        },
        summary: {
          overallStatus: 'provider_config_required',
          activeFeatures: 0,
          configRequiredFeatures: 1,
          totalFeatures: 1,
          recommendedAction: 'Set GEMINI_API_KEY',
        },
      },
      publicDir: tmpPublic,
    });

    assert.equal(overview.performance.websiteVisits.status, 'unavailable');
    assert.equal(overview.performance.websiteVisits.value, null);
    assert.equal(overview.seoVisibility.gscMetricsAvailable, false);
    assert.equal(overview.seoVisibility.gscTotals, null);
    assert.equal(overview.persistence.scheduledPublishingSupported, false);
    assert.equal(overview.performance.uniqueEnquiries, 1);

    const serialized = JSON.stringify(overview);
    assert.ok(!serialized.includes('secret-customer@example.com'));
    assert.ok(!serialized.includes('Private Test Customer'));
    assert.ok(!serialized.includes('07700900123'));
  } finally {
    fs.rmSync(tmpPublic, { recursive: true, force: true });
  }
});

test('Unused BlogArticleDoc type check guard', () => {
  const sample: BlogArticleDoc['status'] = 'archived';
  assert.equal(sample, 'archived');
});
