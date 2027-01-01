#!/usr/bin/env node
/**
 * Idempotent Draft-Only Blog CMS Seeder (20 Unique UK Articles)
 *
 * Seeds:
 *   - Orders 1–10:  WPCP-P2.79 research drafts (server/admin/researchDrafts/)
 *   - Orders 11–20: Expanded multi-stack & digital solution drafts (server/admin/expandedDrafts/)
 *
 * All 20 articles are saved strictly as status: 'draft' with validated private
 * featured images (automatically promoted to public only when the admin clicks
 * Publish in /69admin/). Existing published or edited posts are never modified.
 *
 * Usage:
 *   npx tsx scripts/seed-20-blog-drafts.mjs --dry-run
 *   npx tsx scripts/seed-20-blog-drafts.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { ALL_RESEARCH_DRAFTS } from '../server/admin/researchDrafts/index.ts';
import { ALL_EXPANDED_DRAFTS } from '../server/admin/expandedDrafts/index.ts';
import {
  getBlogCmsRepository,
  getBlogCmsStorageStatus,
  getBlogMediaBlobStore,
} from '../server/admin/cmsPersistence/index.ts';
import { uploadBlogMediaAsset } from '../server/admin/cmsPersistence/mediaService.ts';
import { estimateReadingTime } from '../src/lib/markdownParser.ts';

const dryRun = process.argv.includes('--dry-run');
const ALL_20_DRAFTS = [...ALL_RESEARCH_DRAFTS, ...ALL_EXPANDED_DRAFTS];

async function main() {
  const status = await getBlogCmsStorageStatus();
  const repo = getBlogCmsRepository();
  const blobStore = getBlogMediaBlobStore();

  console.log('=== WPCarePoint 20 Blog Drafts Seeder ===');
  console.log(`Storage mode: ${status.mode} (${status.label})`);
  console.log(`Execution mode: ${dryRun ? 'DRY RUN (zero writes)' : 'DRAFT-ONLY WRITE'}`);
  console.log(`Total draft specs: ${ALL_20_DRAFTS.length}`);

  if (!status.writesAllowed && !dryRun) {
    throw new Error(
      `CMS writes are disabled (${status.blockingReason || 'storage unavailable'}).`
    );
  }

  let createdCount = 0;
  let skippedCount = 0;
  const results = [];

  for (const spec of ALL_20_DRAFTS) {
    const existing = await repo.getPostById(spec.slug);
    if (existing) {
      skippedCount += 1;
      results.push({
        order: spec.order,
        slug: spec.slug,
        action: 'skipped_existing',
        status: existing.status,
      });
      continue;
    }

    const imageAbsPath = path.resolve(process.cwd(), spec.sourceImageRelativePath);
    if (!fs.existsSync(imageAbsPath)) {
      throw new Error(`Missing source featured image: ${imageAbsPath}`);
    }
    const imageBytes = fs.readFileSync(imageAbsPath);
    const dataUrl = `data:image/jpeg;base64,${imageBytes.toString('base64')}`;
    const readingTime = estimateReadingTime(spec.bodyMarkdown);

    if (dryRun) {
      results.push({
        order: spec.order,
        slug: spec.slug,
        action: 'would_create_draft',
        metaTitleLen: spec.metaTitle.length,
        descriptionLen: spec.description.length,
        readingTime,
      });
      continue;
    }

    const actorLabel = spec.order <= 10 ? 'p279-research-seeder' : 'expanded-20-drafts-seeder';
    const mediaRecord = await uploadBlogMediaAsset({
      dataUrlOrBase64: dataUrl,
      mimeType: 'image/jpeg',
      altText: spec.featuredImageAlt,
      actorLabel,
      repo,
      blobStore,
    });

    const saved = await repo.savePost(
      null,
      {
        slug: spec.slug,
        title: spec.title,
        metaTitle: spec.metaTitle,
        description: spec.description,
        excerpt: spec.excerpt,
        summaryAnswer: spec.summaryAnswer,
        category: spec.category,
        tags: spec.tags,
        featuredImageUrl: mediaRecord.url,
        featuredImageAlt: spec.featuredImageAlt,
        canonicalUrl: spec.canonicalUrl,
        ogTitle: spec.ogTitle,
        ogDescription: spec.ogDescription,
        datePublished: spec.datePublished,
        dateModified: spec.dateModified,
        readingTime,
        author: spec.author,
        relatedServicePath: spec.relatedServicePath,
        relatedServiceLabel: spec.relatedServiceLabel,
        companionPostPath: spec.companionPostPath,
        companionPostLabel: spec.companionPostLabel,
        bodyMarkdown: spec.bodyMarkdown,
        status: 'draft', // STRICT: never publish automatically
      },
      {
        actorLabel,
        enforceConflictCheck: true,
      }
    );

    if (saved.status !== 'draft') {
      throw new Error(`Safety violation: draft "${spec.slug}" was saved as "${saved.status}"`);
    }

    createdCount += 1;
    results.push({
      order: spec.order,
      slug: saved.slug,
      action: 'created_draft',
      status: saved.status,
      readingTime: saved.readingTime,
      mediaVisibility: mediaRecord.visibility,
    });
  }

  console.log(JSON.stringify({ total: ALL_20_DRAFTS.length, createdCount, skippedCount, results }, null, 2));
}

main().catch((err) => {
  console.error('20 blog drafts seeding failed:', err instanceof Error ? err.message : err);
  process.exit(1);
});
