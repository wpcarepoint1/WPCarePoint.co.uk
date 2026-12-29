#!/usr/bin/env node
/**
 * WPCP-P2.79-V01 — Idempotent Draft-Only CMS Seeder
 *
 * Saves all 10 research-driven blog articles into the configured Blog CMS
 * repository STRICTLY as status: 'draft', along with validated featured image
 * uploads via uploadBlogMediaAsset() (initially private, promoted to public
 * automatically when the owner clicks Publish in /69admin/).
 *
 * Never publishes, never schedules, never overwrites already-published or
 * manually edited articles.
 *
 * Usage:
 *   npx tsx scripts/seed-research-drafts-p279.mjs
 *   npx tsx scripts/seed-research-drafts-p279.mjs --dry-run
 */
import fs from 'node:fs';
import path from 'node:path';
import { ALL_RESEARCH_DRAFTS } from '../server/admin/researchDrafts/index.ts';
import {
  getBlogCmsRepository,
  getBlogCmsStorageStatus,
  getBlogMediaBlobStore,
} from '../server/admin/cmsPersistence/index.ts';
import { uploadBlogMediaAsset } from '../server/admin/cmsPersistence/mediaService.ts';
import { estimateReadingTime } from '../src/lib/markdownParser.ts';

const dryRun = process.argv.includes('--dry-run');

async function main() {
  const status = await getBlogCmsStorageStatus();
  const repo = getBlogCmsRepository();
  const blobStore = getBlogMediaBlobStore();

  console.log('=== WPCarePoint P2.79 Research Draft Seeder ===');
  console.log(`Storage mode: ${status.mode} (${status.label})`);
  console.log(`Durable across redeploys: ${status.durableAcrossRedeploys}`);
  console.log(`Execution mode: ${dryRun ? 'DRY RUN (zero writes)' : 'DRAFT-ONLY WRITE'}`);
  console.log(`Total draft specs: ${ALL_RESEARCH_DRAFTS.length}`);

  if (!status.writesAllowed && !dryRun) {
    throw new Error(
      `CMS writes are disabled (${status.blockingReason || 'storage unavailable'}).`
    );
  }

  const results = [];

  for (const spec of ALL_RESEARCH_DRAFTS) {
    const existing = await repo.getPostById(spec.slug);
    if (existing) {
      results.push({
        order: spec.order,
        slug: spec.slug,
        action: 'skipped_existing',
        id: existing.id,
        status: existing.status,
        featuredImageUrl: existing.featuredImageUrl || null,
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
        status: 'draft',
        metaTitleLen: spec.metaTitle.length,
        descriptionLen: spec.description.length,
        readingTime,
        sourceImageBytes: imageBytes.length,
      });
      continue;
    }

    const mediaRecord = await uploadBlogMediaAsset({
      dataUrlOrBase64: dataUrl,
      mimeType: 'image/jpeg',
      altText: spec.featuredImageAlt,
      actorLabel: 'p279-research-seeder',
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
        actorLabel: 'p279-research-seeder',
        enforceConflictCheck: true,
      }
    );

    if (saved.status !== 'draft') {
      throw new Error(`Safety violation: draft "${spec.slug}" was saved with status "${saved.status}"`);
    }

    results.push({
      order: spec.order,
      slug: saved.slug,
      action: 'created_draft',
      id: saved.id,
      status: saved.status,
      readingTime: saved.readingTime,
      featuredImageUrl: saved.featuredImageUrl,
      mediaId: mediaRecord.id,
      mediaVisibility: mediaRecord.visibility,
      mediaSizeBytes: mediaRecord.sizeBytes,
      mediaSha256: mediaRecord.sha256,
    });
  }

  console.log(JSON.stringify({ storageMode: status.mode, results }, null, 2));
}

main().catch((err) => {
  console.error('Research draft seeding failed:', err instanceof Error ? err.message : err);
  process.exit(1);
});
