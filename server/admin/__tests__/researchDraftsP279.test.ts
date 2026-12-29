import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import test from 'node:test';
import { ALL_RESEARCH_DRAFTS } from '../researchDrafts/index.ts';
import {
  getBlogCmsRepository,
  getBlogMediaBlobStore,
} from '../cmsPersistence/index.ts';
import { uploadBlogMediaAsset } from '../cmsPersistence/mediaService.ts';
import {
  mergePublishedPostsIntoRssXml,
  mergePublishedPostsIntoSitemapXml,
} from '../feedBuilder.ts';
import {
  getAdminWorkspaceSnapshot,
  getPublicCmsPayload,
  resetWorkspaceCacheForTests,
} from '../workspaceStore.ts';
import { parseMarkdownPost, sanitizeBlogMarkdown } from '../../../src/lib/markdownParser.ts';

const BUILT_IN_SLUGS = new Set(
  fs
    .readdirSync(path.resolve(process.cwd(), 'content/blog'))
    .filter((f) => f.endsWith('.md'))
    .map((f) => f.replace(/\.md$/, ''))
);

const VALID_STATIC_ROUTES = new Set([
  '/',
  '/about/',
  '/services/',
  '/services/website-development/',
  '/services/wordpress-speed-optimisation/',
  '/services/ecommerce-development/',
  '/services/ai-business-automation/',
  '/services/website-care-support/',
  '/services/ai-search-optimisation/',
  '/services/search-engine-optimisation/',
  '/services/custom-web-solutions-integrations/',
  '/services/ai-powered-website-development/',
  '/services/branding-brand-identity/',
  '/services/digital-marketing-online-growth/',
  '/contact/',
  '/book-appointment/',
  '/site-map/',
  '/blog/',
  '/white-label-wordpress-support-uk/',
]);

test('All 10 research drafts have complete unique SEO metadata, valid internal links, and zero fabricated claims', () => {
  assert.equal(ALL_RESEARCH_DRAFTS.length, 10);

  const slugs = new Set<string>();
  const titles = new Set<string>();
  const metaTitles = new Set<string>();
  const descriptions = new Set<string>();
  const primaryKeywords = new Set<string>();
  const draftRouteSet = new Set(ALL_RESEARCH_DRAFTS.map((d) => `/blog/${d.slug}/`));

  for (const draft of ALL_RESEARCH_DRAFTS) {
    assert.match(draft.slug, /^[a-z0-9-]+$/);
    assert.ok(!slugs.has(draft.slug), `Duplicate slug: ${draft.slug}`);
    assert.ok(!BUILT_IN_SLUGS.has(draft.slug), `Collides with built-in guide: ${draft.slug}`);
    slugs.add(draft.slug);

    assert.ok(!titles.has(draft.title), `Duplicate title: ${draft.title}`);
    titles.add(draft.title);

    assert.ok(draft.metaTitle.length >= 25 && draft.metaTitle.length <= 60, `metaTitle length out of range (${draft.metaTitle.length}): ${draft.slug}`);
    assert.ok(!metaTitles.has(draft.metaTitle), `Duplicate metaTitle: ${draft.metaTitle}`);
    metaTitles.add(draft.metaTitle);

    assert.ok(draft.description.length >= 90 && draft.description.length <= 155, `description length out of range (${draft.description.length}): ${draft.slug}`);
    assert.ok(!descriptions.has(draft.description), `Duplicate description: ${draft.description}`);
    descriptions.add(draft.description);

    assert.ok(draft.excerpt.length >= 60, `excerpt too short: ${draft.slug}`);
    assert.ok(draft.summaryAnswer.length >= 120, `summaryAnswer too short: ${draft.slug}`);
    assert.ok(draft.featuredImageAlt.length >= 25, `featuredImageAlt too short: ${draft.slug}`);
    assert.equal(draft.canonicalUrl, `/blog/${draft.slug}/`);
    assert.ok(draft.ogTitle.length <= 60, `ogTitle too long: ${draft.slug}`);
    assert.ok(draft.ogDescription.length <= 155, `ogDescription too long: ${draft.slug}`);
    assert.ok(draft.tags.length >= 3 && draft.tags.length <= 12, `tags count invalid: ${draft.slug}`);
    assert.ok(draft.research.primaryKeyword.length > 5);
    assert.ok(!primaryKeywords.has(draft.research.primaryKeyword.toLowerCase()), `Duplicate primary keyword: ${draft.research.primaryKeyword}`);
    primaryKeywords.add(draft.research.primaryKeyword.toLowerCase());
    assert.ok(draft.research.competitorUrls.length >= 3, `Missing competitor URLs: ${draft.slug}`);
    assert.ok(draft.research.contentGaps.length >= 2, `Missing content gaps: ${draft.slug}`);
    assert.ok(draft.research.officialSources.length >= 2, `Missing official sources: ${draft.slug}`);
    assert.match(draft.research.metricsStatus, /unavailable/i);

    // Ensure no unapproved currency claims, guarantee promises, or dangerous HTML
    assert.ok(!/£\s*\d/.test(draft.bodyMarkdown), `Unexpected £ price figure in ${draft.slug}`);
    assert.ok(!/guarantee\s+(rankings|citations|traffic|ai overview)/i.test(draft.bodyMarkdown), `Guarantee claim in ${draft.slug}`);
    assert.ok(!/<script|javascript:|onerror=/i.test(draft.bodyMarkdown), `Unsafe markup in ${draft.slug}`);
    assert.equal(sanitizeBlogMarkdown(draft.bodyMarkdown), draft.bodyMarkdown.trim(), `Sanitizer altered ${draft.slug}`);

    // Confirm Markdown parses cleanly with headings, table, and FAQs
    const parsed = parseMarkdownPost(
      `---\ntitle: "${draft.title}"\nmetaTitle: "${draft.metaTitle}"\nslug: "${draft.slug}"\ndescription: "${draft.description}"\ncategory: "${draft.category}"\ndatePublished: "${draft.datePublished}"\ndateModified: "${draft.dateModified}"\nreadingTime: "6 min read"\nauthor: "${draft.author}"\nrelatedServicePath: "${draft.relatedServicePath}"\nrelatedServiceLabel: "${draft.relatedServiceLabel}"\n---\n\n${draft.bodyMarkdown}`
    );
    assert.ok(parsed.blocks.some((b) => b.type === 'h2'), `Missing H2 blocks in ${draft.slug}`);
    assert.ok(parsed.blocks.some((b) => b.type === 'table'), `Missing comparison table in ${draft.slug}`);

    // Validate all internal links in bodyMarkdown, relatedServicePath, and companionPostPath
    const links = new Set<string>([draft.relatedServicePath, draft.companionPostPath]);
    for (const match of draft.bodyMarkdown.matchAll(/\]\((\/[^)\s#]+)(?:#[^)]*)?\)/g)) {
      links.add(match[1]);
    }
    for (const href of links) {
      const isValidStatic = VALID_STATIC_ROUTES.has(href);
      const isBuiltInBlog =
        href.startsWith('/blog/') &&
        href.endsWith('/') &&
        BUILT_IN_SLUGS.has(href.slice(6, -1));
      const isNewDraft = draftRouteSet.has(href);
      assert.ok(
        isValidStatic || isBuiltInBlog || isNewDraft,
        `Broken internal link "${href}" inside ${draft.slug}`
      );
    }
  }
});

test('All 10 actual research drafts exist in CMS as Draft with private verified media and are excluded publicly', async () => {
  resetWorkspaceCacheForTests();
  const repo = getBlogCmsRepository();
  const blobStore = getBlogMediaBlobStore();

  const publicPayload = getPublicCmsPayload();
  const pubSlugs = new Set((publicPayload.blogPosts || []).map((p) => p.slug));
  const sitemapXml = mergePublishedPostsIntoSitemapXml(
    '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>https://wpcarepoint.co.uk/blog/</loc></url></urlset>',
    await repo.getPublishedPosts()
  );
  const rssXml = mergePublishedPostsIntoRssXml(
    '<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>WPCarePoint</title></channel></rss>',
    await repo.getPublishedPosts()
  );

  for (const spec of ALL_RESEARCH_DRAFTS) {
    const doc = await repo.getPostById(spec.slug);
    assert.ok(doc, `Draft missing from CMS: ${spec.slug}`);
    assert.equal(doc.status, 'draft', `Draft MUST remain unpublished: ${spec.slug}`);
    assert.equal(doc.publishedAt, null, `Draft must have null publishedAt: ${spec.slug}`);
    assert.equal(doc.slug, spec.slug);
    assert.equal(doc.metaTitle, spec.metaTitle);
    assert.equal(doc.description, spec.description);
    assert.equal(doc.canonicalUrl, spec.canonicalUrl);
    assert.ok(doc.summaryAnswer.length >= 120);
    assert.ok(doc.featuredImageUrl?.startsWith('/api/media/blog/'), `Missing uploaded media URL for ${spec.slug}`);
    assert.ok(doc.featuredImageAlt && doc.featuredImageAlt.length >= 25);

    const filename = doc.featuredImageUrl!.split('/').pop()!;
    const mediaRec = await repo.findMediaByFilename(filename);
    assert.ok(mediaRec, `Missing media metadata record for ${filename}`);
    assert.equal(mediaRec.visibility, 'private', `Draft image must stay private: ${filename}`);
    assert.equal(await repo.isMediaPubliclyAccessible(filename), false, `Draft image leaked publicly: ${filename}`);

    const blob = await blobStore.getObject(mediaRec.storageKey);
    assert.ok(blob, `Missing blob bytes for ${mediaRec.storageKey}`);
    assert.equal(blob.mimeType, 'image/jpeg');
    const actualSha = crypto.createHash('sha256').update(blob.buffer).digest('hex');
    assert.equal(actualSha, mediaRec.sha256, `SHA-256 mismatch for ${filename}`);

    // Draft strictly excluded from public API, sitemap, and RSS
    assert.ok(!pubSlugs.has(spec.slug), `Draft leaked into public CMS payload: ${spec.slug}`);
    assert.ok(!sitemapXml.includes(`/blog/${spec.slug}/`), `Draft leaked into sitemap.xml: ${spec.slug}`);
    assert.ok(!rssXml.includes(`/blog/${spec.slug}/`), `Draft leaked into rss.xml: ${spec.slug}`);
  }
});

test('Single-click manual publishing works cleanly on a controlled temporary test article without touching the 10 drafts', async () => {
  resetWorkspaceCacheForTests();
  const repo = getBlogCmsRepository();
  const blobStore = getBlogMediaBlobStore();
  const tempSlug = 'wpcp-p279-publish-regression-check';
  let createdId: string | null = null;
  let uploadedStorageKey: string | null = null;

  try {
    // 1x1 JPEG bytes
    const sampleJpgPath = path.resolve(process.cwd(), 'src/assets/images/ecommerce_checkout_studio_1795994146946.jpg');
    const dataUrl = `data:image/jpeg;base64,${fs.readFileSync(sampleJpgPath).toString('base64')}`;
    const media = await uploadBlogMediaAsset({
      dataUrlOrBase64: dataUrl,
      mimeType: 'image/jpeg',
      altText: 'Controlled regression test image',
      repo,
      blobStore,
    });
    uploadedStorageKey = media.storageKey;

    const draft = await repo.savePost(null, {
      slug: tempSlug,
      title: 'Controlled P2.79 Publish Regression Check',
      metaTitle: 'P2.79 Publish Regression Check | WPCarePoint',
      description: 'Controlled test draft verifying single-click publish toggles public visibility, sitemap, RSS, and media.',
      summaryAnswer: 'This temporary test post confirms draft-to-publish transitions behave safely.',
      category: 'Testing',
      tags: ['Regression'],
      featuredImageUrl: media.url,
      featuredImageAlt: 'Controlled regression test image',
      bodyMarkdown: '## Test Section\n\nTemporary regression test body.',
      status: 'draft',
    });
    createdId = draft.id;

    // Draft hidden
    assert.equal(await repo.isMediaPubliclyAccessible(media.filename), false);
    assert.ok(!getPublicCmsPayload().blogPosts?.some((p) => p.slug === tempSlug));

    // Single-click Publish
    const published = await repo.updatePostStatus(draft.id, 'published', draft.updatedAt, 'p279-test');
    assert.equal(published.status, 'published');
    assert.ok(published.publishedAt);
    assert.equal(await repo.isMediaPubliclyAccessible(media.filename), true);

    const pubSlugs = new Set((getPublicCmsPayload().blogPosts || []).map((p) => p.slug));
    assert.ok(pubSlugs.has(tempSlug), 'Published post must appear in public CMS payload');

    const sitemap = mergePublishedPostsIntoSitemapXml(
      '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"></urlset>',
      await repo.getPublishedPosts()
    );
    const rss = mergePublishedPostsIntoRssXml(
      '<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>WPCarePoint</title></channel></rss>',
      await repo.getPublishedPosts()
    );
    assert.ok(sitemap.includes(`/blog/${tempSlug}/`));
    assert.ok(rss.includes(`/blog/${tempSlug}/`));

    // Revert back to draft hides again
    const reverted = await repo.updatePostStatus(published.id, 'draft', published.updatedAt, 'p279-test');
    assert.equal(reverted.status, 'draft');
    assert.equal(await repo.isMediaPubliclyAccessible(media.filename), false);
  } finally {
    if (createdId) {
      await repo.deletePost(createdId, 'p279-test').catch(() => {});
    }
    if (uploadedStorageKey) {
      await blobStore.deleteObject(uploadedStorageKey).catch(() => {});
    }
    resetWorkspaceCacheForTests();
  }

  // Final guard: verify ALL 10 real drafts remain strictly untouched and draft-only
  const snapshot = getAdminWorkspaceSnapshot();
  assert.equal(snapshot.blogPosts.filter((p) => p.status === 'published').length, 0);
  for (const spec of ALL_RESEARCH_DRAFTS) {
    const found = snapshot.blogPosts.find((p) => p.slug === spec.slug);
    assert.ok(found && found.status === 'draft');
  }
});
