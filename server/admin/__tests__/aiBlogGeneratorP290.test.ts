import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { getBuiltInBlogPostsServer, getBuiltInBlogSlugsServer } from '../blogCatalog.ts';
import {
  AiBlogGenerationError,
  buildContentInventory,
  buildDraftSavePayload,
  checkGeminiBlogConfig,
  evaluateBlogSimilarity,
  parseAndValidateManualBlogJsonImport,
  proposeTwentyBlogTopics,
  validatePublishReadiness,
} from '../aiBlogGenerator.ts';
import { getBlogCmsRepository } from '../cmsPersistence/index.ts';
import { getPublicCmsPayload } from '../workspaceStore.ts';
import {
  mergePublishedPostsIntoRssXml,
  mergePublishedPostsIntoSitemapXml,
} from '../feedBuilder.ts';
import type { BlogArticleDoc } from '../../../src/lib/adminTypes.ts';

const TMP_SLUG_A = 'p290-tmp-ai-draft-alpha';
const TMP_SLUG_B = 'p290-tmp-ai-draft-beta';

const VALID_BODY_MARKDOWN = [
  '## Practical Overview for UK Teams',
  '',
  'Planning a modern web architecture requires balancing maintainability, performance, accessibility, and operational security from the first discovery workshop. Teams benefit from documenting hosting boundaries, content workflows, deployment checks, and measurable editorial responsibilities before engineering work begins.',
  '',
  '## Key Architectural Checks',
  '',
  '- Define clear staging and backup routines before each release.',
  '- Map canonical URLs and internal links across core service pages.',
  '- Review accessibility contrast, keyboard focus paths, and responsive layout behaviour.',
  '- Validate meta titles, descriptions, and structured data templates before launch.',
  '',
  '### Decision Checklist',
  '',
  '| Factor | Option A | Option B |',
  '| --- | --- | --- |',
  '| Editorial speed | Structured CMS workflow | Git-backed content review |',
  '| Maintenance | Scheduled dependency audits | Automated integration tests |',
  '',
  'For structured implementation support, review our [Website Development](/services/website-development/) service or [Book a consultation](/book-appointment/).',
  '',
  '## Frequently Asked Questions',
  '',
  '### Should drafts stay private before editorial review?',
  '',
  'Yes. Keeping generated drafts private prevents incomplete guidance, duplicate slugs, or unverified claims from reaching public search indexes, sitemaps, or RSS feeds.',
  '',
  '### Can multiple platforms work within one digital roadmap?',
  '',
  'Yes. WordPress, React, Next.js, Laravel, PHP, and hosted platforms each serve specific operational needs and integrate cleanly through documented APIs.',
].join('\n');

test('WPCP-P2.90: 12 built-in published guides remain untouched and intact', () => {
  const builtIn = getBuiltInBlogPostsServer();
  assert.equal(builtIn.length, 12);
  const slugs = getBuiltInBlogSlugsServer();
  assert.ok(slugs.has('wordpress-maintenance-checklist-uk'));
  assert.ok(slugs.has('woocommerce-checkout-uk-vat-stripe-sca'));
  assert.ok(slugs.has('wordpress-wcag-22-aa-accessibility-uk'));
});

test('WPCP-P2.90: buildContentInventory includes published guides and counts drafts accurately', async () => {
  const repo = getBlogCmsRepository();
  const cmsPosts = await repo.getAllPostsRaw();
  const inventory = buildContentInventory(cmsPosts);

  assert.equal(inventory.builtInPublishedCount, 12);
  assert.ok(inventory.cmsDraftCount >= 10);
  assert.ok(inventory.publishedCompanionLinks.length >= 12);
});

test('WPCP-P2.90: evaluateBlogSimilarity catches built-in slug collisions and near duplicates', async () => {
  const repo = getBlogCmsRepository();
  const cmsPosts = await repo.getAllPostsRaw();
  const inventory = buildContentInventory(cmsPosts);

  const slugHit = evaluateBlogSimilarity(
    {
      title: 'Different Title Altogether',
      slug: 'wordpress-maintenance-checklist-uk',
    },
    inventory.items
  );
  assert.ok(slugHit.some((w) => w.kind === 'slug_collision' && w.severity === 'error'));

  const builtInTarget = getBuiltInBlogPostsServer().find(
    (p) => p.slug === 'wordpress-maintenance-checklist-uk'
  );
  assert.ok(builtInTarget);
  const titleDup = evaluateBlogSimilarity(
    {
      title: builtInTarget.title,
      slug: 'unique-slug-check-290',
    },
    inventory.items
  );
  assert.ok(titleDup.length >= 1);
  assert.ok(titleDup.some((w) => w.severity === 'error' && w.kind === 'title_duplicate'));
});

test('WPCP-P2.90: buildDraftSavePayload strictly forces status=draft and blocks override hijacking', () => {
  const payload = buildDraftSavePayload({
    title: 'Test AI Draft Payload',
    slug: 'test-ai-draft-payload',
    description: 'Valid meta description explaining the test draft safely for UK business owners.',
    bodyMarkdown: VALID_BODY_MARKDOWN,
    // Attempt to sneak published / override flags into AI save payload:
    ...({ status: 'published', isBuiltInOverride: true } as unknown as Record<string, unknown>),
  });

  assert.equal(payload.status, 'draft');
  assert.equal(payload.isBuiltInOverride, false);
});

test('WPCP-P2.90: manual JSON import validates fields, forces draft, and rejects unsafe items on partial batch', async () => {
  const repo = getBlogCmsRepository();
  const cmsPosts = await repo.getAllPostsRaw();
  const inventory = buildContentInventory(cmsPosts);

  const res = parseAndValidateManualBlogJsonImport(
    [
      {
        title: 'Safe Manual Import Guide UK',
        slug: 'safe-manual-import-guide-uk',
        description: 'Practical checklist for reviewing manually imported UK blog drafts before publishing.',
        category: 'Technical Guide',
        tags: ['Testing', 'Editorial QA'],
        relatedServicePath: '/services/website-development/',
        status: 'published', // Must be ignored and forced to 'draft'
        bodyMarkdown: VALID_BODY_MARKDOWN,
      },
      {
        title: 'Unsafe Script Draft',
        slug: 'unsafe-script-draft',
        description: 'Should be rejected for script content.',
        bodyMarkdown: `## Bad\n\n<script>alert("xss")</script>\n\n${VALID_BODY_MARKDOWN}`,
      },
      {
        title: 'Unsafe Image Draft',
        slug: 'unsafe-image-draft',
        description: 'Should be rejected for javascript image URL.',
        featuredImageUrl: 'javascript:alert(1)',
        bodyMarkdown: VALID_BODY_MARKDOWN,
      },
      {
        title: 'Too Short Draft',
        slug: 'too-short-draft',
        description: 'Should be rejected for short body.',
        bodyMarkdown: 'Too short.',
      },
    ],
    inventory
  );

  assert.equal(res.drafts.length, 1);
  assert.equal(res.drafts[0].status, 'draft');
  assert.equal(res.drafts[0].generationSource, 'manual_json_import');
  assert.equal(res.rejected.length, 3);
});

test('WPCP-P2.90: validatePublishReadiness enforces quality, uniqueness, and brand/contact rules', () => {
  const baseValid: BlogArticleDoc = {
    id: 'test-valid',
    slug: 'unique-valid-p290-guide',
    title: 'Structured Deployment Checklists for UK Web Teams',
    metaTitle: 'Structured Deployment Checklists UK',
    description: 'A practical UK deployment checklist covering staging QA, backups, accessibility, and rollback steps.',
    summaryAnswer: 'Use a written staging, backup, and accessibility checklist before every release.',
    category: 'Technical Guide',
    datePublished: '2026-12-31',
    dateModified: '2026-12-31',
    readingTime: '5 min read',
    author: 'WPCarePoint Engineering Team',
    relatedServicePath: '/services/website-development/',
    relatedServiceLabel: 'Website Development',
    companionPostPath: '/blog/wordpress-maintenance-checklist-uk/',
    companionPostLabel: 'WordPress Maintenance Checklist',
    bodyMarkdown: VALID_BODY_MARKDOWN,
    status: 'draft',
    isBuiltInOverride: false,
    updatedAt: new Date().toISOString(),
    updatedBy: 'wpc-owner',
  };

  const ok = validatePublishReadiness(baseValid, [baseValid]);
  assert.equal(ok.canPublish, true);
  assert.equal(ok.blockers.length, 0);

  // Colliding built-in slug blocked
  const colliding = { ...baseValid, slug: 'wordpress-maintenance-checklist-uk' };
  assert.equal(validatePublishReadiness(colliding, [colliding]).canPublish, false);

  // Banned comparative phrase blocked
  const bannedBrand = {
    ...baseValid,
    bodyMarkdown: `${VALID_BODY_MARKDOWN}\n\nWe offer web development Beyond WordPress.`,
  };
  assert.equal(validatePublishReadiness(bannedBrand, [bannedBrand]).canPublish, false);

  // Forbidden email blocked
  const bannedEmail = {
    ...baseValid,
    bodyMarkdown: `${VALID_BODY_MARKDOWN}\n\nEmail contact@wpcarepoint.co.uk for help.`,
  };
  assert.equal(validatePublishReadiness(bannedEmail, [bannedEmail]).canPublish, false);

  // Short body blocked
  const shortBody = { ...baseValid, bodyMarkdown: 'Just a short sentence.' };
  assert.equal(validatePublishReadiness(shortBody, [shortBody]).canPublish, false);
});

test('WPCP-P2.90: draft isolation & single-article manual Make Publish leaves sibling drafts private', async () => {
  const repo = getBlogCmsRepository();
  const baseSitemap = '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"></urlset>';

  // Cleanup in case a previous interrupted run left temp slugs behind
  for (const s of [TMP_SLUG_A, TMP_SLUG_B]) {
    const existing = await repo.getPostById(s);
    if (existing) await repo.deletePost(existing.id, 'p290-test-cleanup');
  }

  let draftA: BlogArticleDoc | null = null;
  let draftB: BlogArticleDoc | null = null;

  try {
    draftA = await repo.savePost(
      null,
      buildDraftSavePayload({
        title: 'P290 Temporary Alpha Draft Article',
        slug: TMP_SLUG_A,
        description: 'Temporary integration test draft A verifying strict draft privacy and manual Make Publish.',
        bodyMarkdown: VALID_BODY_MARKDOWN,
      }),
      { actorLabel: 'p290-test' }
    );
    draftB = await repo.savePost(
      null,
      buildDraftSavePayload({
        title: 'P290 Temporary Beta Draft Article',
        slug: TMP_SLUG_B,
        description: 'Temporary integration test draft B confirming sibling drafts stay strictly unpublished.',
        bodyMarkdown: VALID_BODY_MARKDOWN,
      }),
      { actorLabel: 'p290-test' }
    );

    assert.equal(draftA.status, 'draft');
    assert.equal(draftB.status, 'draft');

    // Both drafts must be strictly excluded from public payload, sitemap, and RSS
    const pubBefore = getPublicCmsPayload().blogPosts;
    assert.ok(!pubBefore.some((p) => p.slug === TMP_SLUG_A));
    assert.ok(!pubBefore.some((p) => p.slug === TMP_SLUG_B));
    assert.ok(!mergePublishedPostsIntoSitemapXml(baseSitemap, pubBefore).includes(TMP_SLUG_A));
    assert.ok(!mergePublishedPostsIntoRssXml('', pubBefore).includes(TMP_SLUG_A));

    // Manually publish ONLY Alpha
    const allBeforePublish = await repo.getAllPostsRaw();
    const readiness = validatePublishReadiness(draftA, allBeforePublish);
    assert.equal(readiness.canPublish, true);

    const publishedA = await repo.updatePostStatus(draftA.id, 'published', draftA.updatedAt, 'p290-owner');
    assert.equal(publishedA.status, 'published');

    // Alpha is now live publicly, Beta MUST remain strictly private!
    const pubAfter = getPublicCmsPayload().blogPosts;
    assert.ok(pubAfter.some((p) => p.slug === TMP_SLUG_A));
    assert.ok(!pubAfter.some((p) => p.slug === TMP_SLUG_B));
    assert.ok(mergePublishedPostsIntoSitemapXml(baseSitemap, pubAfter).includes(TMP_SLUG_A));
    assert.ok(!mergePublishedPostsIntoSitemapXml(baseSitemap, pubAfter).includes(TMP_SLUG_B));
    assert.ok(mergePublishedPostsIntoRssXml('', pubAfter).includes(TMP_SLUG_A));
    assert.ok(!mergePublishedPostsIntoRssXml('', pubAfter).includes(TMP_SLUG_B));
  } finally {
    if (draftA) await repo.deletePost(draftA.id, 'p290-test-cleanup').catch(() => undefined);
    if (draftB) await repo.deletePost(draftB.id, 'p290-test-cleanup').catch(() => undefined);
  }
});

test('WPCP-P2.90: unconfigured GEMINI_API_KEY fails honestly with 503 (never fakes AI generation)', async () => {
  const prev = process.env.GEMINI_API_KEY;
  try {
    delete process.env.GEMINI_API_KEY;
    const storage = await getBlogCmsRepository().getStatus();
    const cfg = checkGeminiBlogConfig(storage);
    assert.equal(cfg.configured, false);
    await assert.rejects(
      () => proposeTwentyBlogTopics(buildContentInventory([]), '', 5),
      (err: unknown) => {
        assert.ok(err instanceof AiBlogGenerationError);
        assert.equal(err.statusCode, 503);
        assert.equal(err.code, 'gemini_not_configured');
        return true;
      }
    );
  } finally {
    if (prev !== undefined) process.env.GEMINI_API_KEY = prev;
  }
});

test('WPCP-P2.90: client bundle safety — no Gemini SDK, no API key exposure, no dangerouslySetInnerHTML', () => {
  const panelCode = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/admin/AdminBlogAiGeneratorPanel.tsx'),
    'utf-8'
  );
  const guidesCode = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/admin/AdminGuidesTab.tsx'),
    'utf-8'
  );
  const serviceCode = fs.readFileSync(
    path.resolve(process.cwd(), 'src/lib/adminService.ts'),
    'utf-8'
  );

  for (const [name, code] of [
    ['AdminBlogAiGeneratorPanel.tsx', panelCode],
    ['AdminGuidesTab.tsx', guidesCode],
    ['adminService.ts', serviceCode],
  ] as const) {
    assert.ok(!code.includes('@google/genai'), `${name} must not import @google/genai`);
    assert.ok(!code.includes('dangerouslySetInnerHTML'), `${name} must not use dangerouslySetInnerHTML`);
    assert.ok(!/process\.env\.GEMINI_API_KEY|VITE_GEMINI_API_KEY/.test(code), `${name} must not access Gemini API key env vars`);
    assert.ok(!code.includes('contact@wpcarepoint.co.uk'), `${name} must not contain forbidden email`);
  }

  assert.ok(!panelCode.includes('GEMINI_API_KEY'), 'AdminBlogAiGeneratorPanel.tsx must not expose env var names in UI copy');
  // Ensure UI never asks users to paste an API key
  assert.ok(!/enter\s+(?:your\s+)?(?:gemini|api)\s+key/i.test(panelCode));
  assert.ok(guidesCode.includes('Make Publish'));
});
