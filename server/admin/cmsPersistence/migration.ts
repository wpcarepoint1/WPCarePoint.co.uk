import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { BlogArticleDoc } from '../../../src/lib/adminTypes.ts';
import {
  EXT_TO_MIME,
  MAX_BLOG_MEDIA_BYTES,
  computeBufferSha256,
  isSafeMediaFilename,
  matchesImageMagicBytes,
} from './mediaValidation.ts';
import type {
  BlogCmsRepository,
  BlogMediaBlobStore,
  BlogMediaRecord,
} from './types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_CACHE_DIR = path.resolve(__dirname, '../../.cache');

export interface MigrationConflictItem {
  type: 'post' | 'media';
  identifier: string;
  reason: string;
}

export interface CacheMigrationSummary {
  dryRun: boolean;
  sourceWorkspaceFile: string;
  sourceMediaDir: string;
  sourceDeleted: false;
  postsDiscovered: number;
  postsImported: number;
  postsSkippedIdempotent: number;
  mediaDiscovered: number;
  mediaImported: number;
  mediaSkippedIdempotent: number;
  conflicts: MigrationConflictItem[];
  errors: Array<{ type: 'post' | 'media'; identifier: string; message: string }>;
  ranAt: string;
}

function postsContentEqual(a: BlogArticleDoc, b: BlogArticleDoc): boolean {
  return (
    a.slug.toLowerCase() === b.slug.toLowerCase() &&
    a.title === b.title &&
    a.status === b.status &&
    a.bodyMarkdown === b.bodyMarkdown &&
    a.description === b.description
  );
}

/**
 * Discovers and safely migrates P2.77 local cache blog posts and media files
 * into the target BlogCmsRepository + BlogMediaBlobStore.
 *
 * Guarantees:
 *   - Dry-run enabled by default (`dryRun: true`).
 *   - Repeat runs are idempotent (identical records are skipped cleanly).
 *   - Conflicting records (same slug/ID, different content) are reported and NEVER overwritten.
 *   - Source files under `server/.cache/` are NEVER deleted automatically.
 */
export async function migrateLocalBlogCache(opts: {
  targetRepo: BlogCmsRepository;
  targetBlobStore: BlogMediaBlobStore;
  sourceWorkspaceFile?: string;
  sourceMediaDir?: string;
  dryRun?: boolean;
  actorLabel?: string;
}): Promise<CacheMigrationSummary> {
  const dryRun = opts.dryRun !== false;
  const sourceWorkspaceFile = path.resolve(
    opts.sourceWorkspaceFile || path.join(DEFAULT_CACHE_DIR, 'admin-workspace.json')
  );
  const sourceMediaDir = path.resolve(
    opts.sourceMediaDir || path.join(DEFAULT_CACHE_DIR, 'blog-media')
  );

  const summary: CacheMigrationSummary = {
    dryRun,
    sourceWorkspaceFile,
    sourceMediaDir,
    sourceDeleted: false,
    postsDiscovered: 0,
    postsImported: 0,
    postsSkippedIdempotent: 0,
    mediaDiscovered: 0,
    mediaImported: 0,
    mediaSkippedIdempotent: 0,
    conflicts: [],
    errors: [],
    ranAt: new Date().toISOString(),
  };

  // 1. Discover & migrate media files first so post featuredImageUrl refs remain valid
  const mediaFiles: string[] = [];
  if (fs.existsSync(sourceMediaDir)) {
    for (const entry of fs.readdirSync(sourceMediaDir)) {
      if (isSafeMediaFilename(entry)) {
        const full = path.resolve(sourceMediaDir, entry);
        if (full.startsWith(sourceMediaDir + path.sep) && fs.statSync(full).isFile()) {
          mediaFiles.push(entry.toLowerCase());
        }
      }
    }
  }
  summary.mediaDiscovered = mediaFiles.length;

  for (const filename of mediaFiles) {
    const fullPath = path.resolve(sourceMediaDir, filename);
    const ext = path.extname(filename).slice(1).toLowerCase();
    const mimeType = EXT_TO_MIME[ext];
    if (!mimeType) {
      summary.errors.push({ type: 'media', identifier: filename, message: 'Unsupported file extension.' });
      continue;
    }

    let buffer: Buffer;
    try {
      buffer = fs.readFileSync(fullPath);
    } catch (err) {
      summary.errors.push({
        type: 'media',
        identifier: filename,
        message: err instanceof Error ? err.message : 'Unable to read media file.',
      });
      continue;
    }

    if (buffer.length === 0 || buffer.length > MAX_BLOG_MEDIA_BYTES) {
      summary.errors.push({
        type: 'media',
        identifier: filename,
        message: 'Media file exceeds 2 MB limit or is empty.',
      });
      continue;
    }

    if (!matchesImageMagicBytes(buffer, mimeType)) {
      summary.errors.push({
        type: 'media',
        identifier: filename,
        message: 'File signature does not match declared raster image type.',
      });
      continue;
    }

    const sha256 = computeBufferSha256(buffer);
    const existingMeta = await opts.targetRepo.findMediaByFilename(filename);
    if (existingMeta) {
      if (existingMeta.sha256 === sha256) {
        summary.mediaSkippedIdempotent += 1;
      } else {
        summary.conflicts.push({
          type: 'media',
          identifier: filename,
          reason: 'Target already contains a media record with the same filename but a different SHA-256 checksum.',
        });
      }
      continue;
    }

    if (dryRun) {
      summary.mediaImported += 1;
      continue;
    }

    const storageKey = `blog/${filename}`;
    let blobUploaded = false;
    try {
      await opts.targetBlobStore.putObject({ storageKey, buffer, mimeType });
      blobUploaded = true;
      const stat = fs.statSync(fullPath);
      const record: BlogMediaRecord = {
        id: `media-${filename.replace(/\./g, '-')}`,
        storageProvider:
          opts.targetBlobStore.provider === 'supabase_storage'
            ? 'supabase_storage'
            : 'local_dev_disk',
        bucketName: opts.targetBlobStore.provider === 'supabase_storage' ? 'blog-media' : null,
        storageKey,
        filename,
        url: `/api/media/blog/${filename}`,
        mimeType,
        sizeBytes: buffer.length,
        sha256,
        visibility: 'private',
        altText: '',
        uploadedBy: opts.actorLabel || 'cache-migration',
        uploadedAt: stat.mtime.toISOString(),
      };
      await opts.targetRepo.saveMediaRecord(record);
      summary.mediaImported += 1;
    } catch (err) {
      if (blobUploaded) {
        await opts.targetBlobStore.deleteObject(storageKey).catch(() => {});
      }
      summary.errors.push({
        type: 'media',
        identifier: filename,
        message: err instanceof Error ? err.message : 'Failed to migrate media asset.',
      });
    }
  }

  // 2. Discover & validate source blog posts
  let sourcePosts: BlogArticleDoc[] = [];
  if (fs.existsSync(sourceWorkspaceFile)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(sourceWorkspaceFile, 'utf-8')) as {
        blogPosts?: unknown;
      };
      if (Array.isArray(parsed.blogPosts)) {
        sourcePosts = parsed.blogPosts as BlogArticleDoc[];
      }
    } catch (err) {
      summary.errors.push({
        type: 'post',
        identifier: sourceWorkspaceFile,
        message: err instanceof Error ? err.message : 'Unable to parse admin-workspace.json.',
      });
      return summary;
    }
  }
  summary.postsDiscovered = sourcePosts.length;

  // Detect duplicate slugs within the source cache itself
  const seenSourceSlugs = new Set<string>();
  const existingPosts = await opts.targetRepo.getAllPostsRaw();
  const existingBySlug = new Map<string, BlogArticleDoc>();
  const existingById = new Map<string, BlogArticleDoc>();
  for (const ep of existingPosts) {
    existingBySlug.set(ep.slug.toLowerCase(), ep);
    existingById.set(ep.id, ep);
  }

  for (const post of sourcePosts) {
    if (!post || typeof post.slug !== 'string' || !post.slug.trim()) {
      summary.errors.push({
        type: 'post',
        identifier: String((post as { id?: unknown })?.id || 'unknown'),
        message: 'Source post is missing a valid slug.',
      });
      continue;
    }
    const slugLower = post.slug.trim().toLowerCase();
    if (seenSourceSlugs.has(slugLower)) {
      summary.conflicts.push({
        type: 'post',
        identifier: slugLower,
        reason: 'Duplicate slug detected within source local cache.',
      });
      continue;
    }
    seenSourceSlugs.add(slugLower);

    const existing = existingBySlug.get(slugLower) ?? existingById.get(post.id);
    if (existing) {
      if (postsContentEqual(existing, post)) {
        summary.postsSkippedIdempotent += 1;
      } else {
        summary.conflicts.push({
          type: 'post',
          identifier: slugLower,
          reason:
            'Target repository already contains a post with this slug/ID but different content. Skipped without overwriting either version.',
        });
      }
      continue;
    }

    if (dryRun) {
      summary.postsImported += 1;
      continue;
    }

    try {
      await opts.targetRepo.savePost(
        null,
        {
          slug: post.slug,
          title: post.title,
          metaTitle: post.metaTitle,
          description: post.description,
          excerpt: post.excerpt,
          summaryAnswer: post.summaryAnswer,
          category: post.category,
          tags: post.tags,
          featuredImageUrl: post.featuredImageUrl,
          featuredImageAlt: post.featuredImageAlt,
          canonicalUrl: post.canonicalUrl,
          ogTitle: post.ogTitle,
          ogDescription: post.ogDescription,
          datePublished: post.datePublished,
          dateModified: post.dateModified,
          readingTime: post.readingTime,
          author: post.author,
          relatedServicePath: post.relatedServicePath,
          relatedServiceLabel: post.relatedServiceLabel,
          companionPostPath: post.companionPostPath,
          companionPostLabel: post.companionPostLabel,
          bodyMarkdown: post.bodyMarkdown,
          status: post.status,
          isBuiltInOverride: post.isBuiltInOverride,
          publishedAt: post.publishedAt,
          archivedAt: post.archivedAt,
        },
        {
          actorLabel: opts.actorLabel || 'cache-migration',
          enforceConflictCheck: false,
          preserveTimestamps: true,
          preserveId: post.id,
        }
      );
      summary.postsImported += 1;
    } catch (err) {
      summary.errors.push({
        type: 'post',
        identifier: slugLower,
        message: err instanceof Error ? err.message : 'Failed to import blog post.',
      });
    }
  }

  return summary;
}
