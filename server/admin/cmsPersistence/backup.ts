import crypto from 'node:crypto';
import type { BlogArticleDoc } from '../../../src/lib/adminTypes.ts';
import { BlogPersistenceUnavailableError, BlogValidationError } from './errors.ts';
import type {
  BlogCmsBackupManifest,
  BlogCmsBackupPayload,
  BlogCmsRepository,
} from './types.ts';

const BACKUP_SCHEMA_VERSION = 'wpcarepoint-blog-cms-backup/v1' as const;

function computePayloadIntegrityHash(payload: {
  posts: BlogArticleDoc[];
  categories: BlogCmsBackupPayload['categories'];
  tags: BlogCmsBackupPayload['tags'];
  media: BlogCmsBackupPayload['media'];
}): string {
  const canonical = JSON.stringify({
    posts: [...payload.posts].sort((a, b) => a.slug.localeCompare(b.slug)),
    categories: [...payload.categories].sort((a, b) => a.slug.localeCompare(b.slug)),
    tags: [...payload.tags].sort((a, b) => a.slug.localeCompare(b.slug)),
    media: [...payload.media].sort((a, b) => a.filename.localeCompare(b.filename)),
  });
  return crypto.createHash('sha256').update(canonical).digest('hex');
}

/**
 * Creates a strictly scoped CMS backup payload containing ONLY blog posts,
 * categories, tags, and media metadata. Never includes credentials, customer
 * accounts, CRM leads, appointments, or unrelated tables.
 */
export async function createBlogCmsBackup(
  repo: BlogCmsRepository,
  actorLabel = 'Password Session'
): Promise<{ payload: BlogCmsBackupPayload; manifest: BlogCmsBackupManifest }> {
  const status = await repo.getStatus();
  if (status.mode === 'unconfigured_production') {
    throw new BlogPersistenceUnavailableError(
      status.blockingReason || 'Cannot create CMS backup while storage is unconfigured.'
    );
  }

  const [posts, categories, tags, media] = await Promise.all([
    repo.getAllPostsRaw(),
    repo.listCategories(),
    repo.listTags(),
    repo.listMediaRecords(),
  ]);

  const sha256 = computePayloadIntegrityHash({ posts, categories, tags, media });
  const exportedAt = new Date().toISOString();
  const payload: BlogCmsBackupPayload = {
    schemaVersion: BACKUP_SCHEMA_VERSION,
    exportedAt,
    sourceMode: status.mode,
    posts,
    categories,
    tags,
    media,
    integrity: {
      algorithm: 'sha256',
      postCount: posts.length,
      mediaCount: media.length,
      categoryCount: categories.length,
      tagCount: tags.length,
      sha256,
    },
  };

  const manifest: BlogCmsBackupManifest = {
    id: `bk-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`,
    schemaVersion: BACKUP_SCHEMA_VERSION,
    sourceMode: status.mode,
    postCount: posts.length,
    mediaCount: media.length,
    categoryCount: categories.length,
    tagCount: tags.length,
    sha256,
    status: 'verified',
    createdBy: actorLabel,
    createdAt: exportedAt,
  };

  const savedManifest = await repo.recordBackupManifest(manifest);
  await repo.appendAuditLog({
    action: 'backup',
    entity: 'blogPosts',
    summary: `Verified CMS backup exported (${posts.length} posts, ${media.length} media records, sha256:${sha256.slice(0, 12)})`,
    actorLabel,
  });

  return { payload, manifest: savedManifest };
}

export function verifyBlogCmsBackupPayload(raw: unknown): {
  valid: boolean;
  reason?: string;
  payload?: BlogCmsBackupPayload;
} {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { valid: false, reason: 'Backup payload must be a JSON object.' };
  }
  const obj = raw as Partial<BlogCmsBackupPayload>;
  if (obj.schemaVersion !== BACKUP_SCHEMA_VERSION) {
    return { valid: false, reason: `Unsupported backup schema version: ${String(obj.schemaVersion)}` };
  }
  if (!Array.isArray(obj.posts) || !Array.isArray(obj.categories) || !Array.isArray(obj.tags) || !Array.isArray(obj.media)) {
    return { valid: false, reason: 'Backup payload is missing required posts, categories, tags, or media arrays.' };
  }
  if (!obj.integrity || obj.integrity.algorithm !== 'sha256' || typeof obj.integrity.sha256 !== 'string') {
    return { valid: false, reason: 'Backup integrity block or SHA-256 checksum is missing.' };
  }
  if (
    obj.integrity.postCount !== obj.posts.length ||
    obj.integrity.mediaCount !== obj.media.length ||
    obj.integrity.categoryCount !== obj.categories.length ||
    obj.integrity.tagCount !== obj.tags.length
  ) {
    return { valid: false, reason: 'Backup record counts do not match the integrity manifest.' };
  }
  const recomputed = computePayloadIntegrityHash({
    posts: obj.posts,
    categories: obj.categories,
    tags: obj.tags,
    media: obj.media,
  });
  if (recomputed !== obj.integrity.sha256) {
    return {
      valid: false,
      reason: 'SHA-256 integrity checksum mismatch. Backup may have been altered or truncated.',
    };
  }
  return { valid: true, payload: obj as BlogCmsBackupPayload };
}

export interface BackupRestoreResult {
  dryRun: boolean;
  checksumVerified: boolean;
  postsRestored: number;
  postsSkippedIdempotent: number;
  mediaMetadataRestored: number;
  conflicts: Array<{ type: 'post' | 'media'; identifier: string; reason: string }>;
  errors: Array<{ type: 'post' | 'media'; identifier: string; message: string }>;
  restoredAt: string;
}

export async function restoreBlogCmsBackup(opts: {
  repo: BlogCmsRepository;
  rawPayload: unknown;
  dryRun?: boolean;
  actorLabel?: string;
}): Promise<BackupRestoreResult> {
  const verified = verifyBlogCmsBackupPayload(opts.rawPayload);
  if (!verified.valid || !verified.payload) {
    throw new BlogValidationError(verified.reason || 'Invalid backup payload.', 400);
  }
  const status = await opts.repo.getStatus();
  if (status.mode === 'unconfigured_production') {
    throw new BlogPersistenceUnavailableError(
      status.blockingReason || 'Cannot restore CMS backup while storage is unconfigured.'
    );
  }

  const dryRun = opts.dryRun !== false;
  const payload = verified.payload;
  const result: BackupRestoreResult = {
    dryRun,
    checksumVerified: true,
    postsRestored: 0,
    postsSkippedIdempotent: 0,
    mediaMetadataRestored: 0,
    conflicts: [],
    errors: [],
    restoredAt: new Date().toISOString(),
  };

  // Restore media metadata records without overwriting differing records
  for (const media of payload.media) {
    const existing = await opts.repo.findMediaByFilename(media.filename);
    if (existing) {
      if (existing.sha256 !== media.sha256) {
        result.conflicts.push({
          type: 'media',
          identifier: media.filename,
          reason: 'Existing media record has a different SHA-256 checksum.',
        });
      }
      continue;
    }
    if (!dryRun) {
      try {
        await opts.repo.saveMediaRecord(media);
        result.mediaMetadataRestored += 1;
      } catch (err) {
        result.errors.push({
          type: 'media',
          identifier: media.filename,
          message: err instanceof Error ? err.message : 'Unable to restore media metadata.',
        });
      }
    } else {
      result.mediaMetadataRestored += 1;
    }
  }

  // Restore posts idempotently with conflict reporting
  const existingPosts = await opts.repo.getAllPostsRaw();
  const bySlug = new Map(existingPosts.map((p) => [p.slug.toLowerCase(), p]));

  for (const post of payload.posts) {
    const slug = (post.slug || '').trim().toLowerCase();
    if (!slug) {
      result.errors.push({ type: 'post', identifier: String(post.id), message: 'Missing post slug.' });
      continue;
    }
    const existing = bySlug.get(slug);
    if (existing) {
      const same =
        existing.title === post.title &&
        existing.status === post.status &&
        existing.bodyMarkdown === post.bodyMarkdown &&
        existing.description === post.description;
      if (same) {
        result.postsSkippedIdempotent += 1;
      } else {
        result.conflicts.push({
          type: 'post',
          identifier: slug,
          reason: 'Post already exists with different content; skipped to prevent overwrite.',
        });
      }
      continue;
    }

    if (!dryRun) {
      try {
        await opts.repo.savePost(
          null,
          { ...post },
          {
            actorLabel: opts.actorLabel || 'backup-restore',
            enforceConflictCheck: false,
            preserveTimestamps: true,
            preserveId: post.id,
          }
        );
        result.postsRestored += 1;
      } catch (err) {
        result.errors.push({
          type: 'post',
          identifier: slug,
          message: err instanceof Error ? err.message : 'Unable to restore post.',
        });
      }
    } else {
      result.postsRestored += 1;
    }
  }

  if (!dryRun) {
    await opts.repo.appendAuditLog({
      action: 'restore',
      entity: 'blogPosts',
      summary: `CMS backup restore completed (${result.postsRestored} restored, ${result.postsSkippedIdempotent} skipped, ${result.conflicts.length} conflicts)`,
      actorLabel: opts.actorLabel,
    });
  }

  return result;
}
