import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { BlogArticleDoc } from '../../../src/lib/adminTypes.ts';
import { isPubliclyEligibleBlogPost } from '../../../src/lib/blogDiscovery.ts';
import {
  BlogStoreError,
  deleteServerBlogArticle,
  getAdminWorkspaceSnapshot,
  getPaginatedServerBlogPosts,
  getServerBlogArticleById,
  saveServerBlogArticle,
  updateServerBlogArticleStatus,
  type BlogListQueryOptions,
  type PaginatedBlogListResult,
} from '../workspaceStore.ts';
import { BlogConflictError, BlogValidationError } from './errors.ts';
import {
  EXT_TO_MIME,
  computeBufferSha256,
  isSafeMediaFilename,
  normalizeSlug,
} from './mediaValidation.ts';
import type {
  BlogCategoryRecord,
  BlogCmsBackupManifest,
  BlogCmsRepository,
  BlogCmsStatsSnapshot,
  BlogCmsStorageStatus,
  BlogMediaBlobObject,
  BlogMediaBlobStore,
  BlogMediaRecord,
  BlogTagRecord,
  SaveBlogPostOptions,
} from './types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_CACHE_DIR = path.resolve(__dirname, '../../.cache');
const DEFAULT_MEDIA_DIR = path.join(DEFAULT_CACHE_DIR, 'blog-media');
const DEFAULT_MEDIA_META_FILE = path.join(DEFAULT_CACHE_DIR, 'blog-media-metadata.json');
const DEFAULT_BACKUPS_DIR = path.join(DEFAULT_CACHE_DIR, 'blog-backups');
const DEFAULT_BACKUP_MANIFESTS_FILE = path.join(DEFAULT_BACKUPS_DIR, 'manifests.json');

function atomicWriteJson(filePath: string, payload: unknown): void {
  const dir = path.dirname(filePath);
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  const tmpFile = `${filePath}.${crypto.randomBytes(6).toString('hex')}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(payload, null, 2), {
    encoding: 'utf-8',
    mode: 0o600,
  });
  fs.renameSync(tmpFile, filePath);
}

function readJsonArray<T>(filePath: string): T[] {
  try {
    if (!fs.existsSync(filePath)) return [];
    const parsed = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

export class LocalDevMediaBlobStore implements BlogMediaBlobStore {
  public readonly provider = 'local_dev_disk' as const;
  public readonly durable = false;
  private readonly baseDir: string;

  constructor(baseDir = DEFAULT_MEDIA_DIR) {
    this.baseDir = path.resolve(baseDir);
  }

  private resolveSafeKey(storageKey: string): string | null {
    if (!storageKey || typeof storageKey !== 'string') return null;
    const filename = path.basename(storageKey.trim()).toLowerCase();
    if (!isSafeMediaFilename(filename)) return null;
    const resolved = path.resolve(this.baseDir, filename);
    if (!resolved.startsWith(this.baseDir + path.sep)) return null;
    return resolved;
  }

  async putObject(input: {
    storageKey: string;
    buffer: Buffer;
    mimeType: string;
  }): Promise<void> {
    const targetPath = this.resolveSafeKey(input.storageKey);
    if (!targetPath) {
      throw new BlogValidationError('Invalid media storage path.', 400);
    }
    fs.mkdirSync(this.baseDir, { recursive: true, mode: 0o700 });
    const tmpPath = `${targetPath}.${crypto.randomBytes(6).toString('hex')}.tmp`;
    fs.writeFileSync(tmpPath, input.buffer, { mode: 0o600 });
    fs.renameSync(tmpPath, targetPath);
  }

  async getObject(storageKey: string): Promise<BlogMediaBlobObject | null> {
    const targetPath = this.resolveSafeKey(storageKey);
    if (!targetPath || !fs.existsSync(targetPath)) return null;
    const ext = path.extname(targetPath).slice(1).toLowerCase();
    const mimeType = EXT_TO_MIME[ext];
    if (!mimeType) return null;
    try {
      return { buffer: fs.readFileSync(targetPath), mimeType };
    } catch {
      return null;
    }
  }

  async exists(storageKey: string): Promise<boolean> {
    const targetPath = this.resolveSafeKey(storageKey);
    return Boolean(targetPath && fs.existsSync(targetPath));
  }

  async deleteObject(storageKey: string): Promise<void> {
    const targetPath = this.resolveSafeKey(storageKey);
    if (!targetPath) return;
    try {
      if (fs.existsSync(targetPath)) fs.unlinkSync(targetPath);
    } catch {
      // ignore cleanup error
    }
  }

  public getDirectoryPath(): string {
    return this.baseDir;
  }
}

export class LocalDevBlogCmsRepository implements BlogCmsRepository {
  public readonly mode = 'local_dev_cache' as const;
  public readonly durableAcrossRedeploys = false;
  private readonly mediaDir: string;
  private readonly mediaMetaFile: string;
  private readonly backupManifestsFile: string;
  private readonly isProduction: boolean;
  private readonly ephemeralOverrideActive: boolean;
  private readonly missingEnvVars: string[];

  constructor(opts?: {
    mediaDir?: string;
    mediaMetaFile?: string;
    backupManifestsFile?: string;
    isProduction?: boolean;
    ephemeralOverrideActive?: boolean;
    missingEnvVars?: string[];
  }) {
    this.mediaDir = path.resolve(opts?.mediaDir || DEFAULT_MEDIA_DIR);
    this.mediaMetaFile = path.resolve(opts?.mediaMetaFile || DEFAULT_MEDIA_META_FILE);
    this.backupManifestsFile = path.resolve(
      opts?.backupManifestsFile || DEFAULT_BACKUP_MANIFESTS_FILE
    );
    this.isProduction = Boolean(opts?.isProduction);
    this.ephemeralOverrideActive = Boolean(opts?.ephemeralOverrideActive);
    this.missingEnvVars = opts?.missingEnvVars || ['SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY'];
  }

  private mapStoreError(err: unknown): never {
    if (err instanceof BlogStoreError) {
      if (err.statusCode === 409) {
        throw new BlogConflictError(err.message, {
          latestUpdatedAt: err.latestUpdatedAt,
          latestRevision: err.latestRevision,
        });
      }
      throw new BlogValidationError(err.message, err.statusCode);
    }
    throw err;
  }

  async getStatus(): Promise<BlogCmsStorageStatus> {
    const manifests = await this.listBackupManifests();
    return {
      mode: 'local_dev_cache',
      label: 'Development-only local file storage (server/.cache/)',
      databaseConfigured: false,
      databaseProvider: 'local_dev_json',
      mediaProvider: 'local_dev_disk',
      mediaBucket: null,
      mediaDurable: false,
      durableAcrossRedeploys: false,
      writesAllowed: true,
      isProduction: this.isProduction,
      ephemeralOverrideActive: this.ephemeralOverrideActive,
      scheduledPublishingSupported: false,
      missingEnvVars: this.missingEnvVars,
      blockingReason: null,
      note:
        'Using development-only local file storage under server/.cache/ because SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are not configured. Data is NOT durable across static hosts or ephemeral container redeploys.',
      backupCount: manifests.length,
      lastBackupAt: manifests[0]?.createdAt ?? null,
    };
  }

  async listPosts(opts?: BlogListQueryOptions): Promise<PaginatedBlogListResult> {
    return getPaginatedServerBlogPosts(opts);
  }

  async getPostById(id: string): Promise<BlogArticleDoc | null> {
    return getServerBlogArticleById(id);
  }

  async getPublishedPosts(): Promise<BlogArticleDoc[]> {
    return getAdminWorkspaceSnapshot().blogPosts.filter((p) =>
      isPubliclyEligibleBlogPost(p)
    );
  }

  async getAllPostsRaw(): Promise<BlogArticleDoc[]> {
    return getAdminWorkspaceSnapshot().blogPosts;
  }

  async savePost(
    existingId: string | null,
    body: Record<string, unknown>,
    options?: SaveBlogPostOptions
  ): Promise<BlogArticleDoc> {
    try {
      const saved = saveServerBlogArticle(existingId, body, {
        actorLabel: options?.actorLabel,
        enforceConflictCheck: options?.enforceConflictCheck,
      });
      await this.syncMediaVisibilityForPost(saved);
      return saved;
    } catch (err) {
      this.mapStoreError(err);
    }
  }

  async updatePostStatus(
    id: string,
    nextStatus: unknown,
    expectedUpdatedAt?: string,
    actorLabel?: string
  ): Promise<BlogArticleDoc> {
    try {
      const updated = updateServerBlogArticleStatus(id, nextStatus, expectedUpdatedAt, actorLabel);
      await this.syncMediaVisibilityForPost(updated);
      return updated;
    } catch (err) {
      this.mapStoreError(err);
    }
  }

  async deletePost(id: string): Promise<void> {
    deleteServerBlogArticle(id);
  }

  async listCategories(): Promise<BlogCategoryRecord[]> {
    const posts = getAdminWorkspaceSnapshot().blogPosts;
    const map = new Map<string, BlogCategoryRecord>();
    for (const post of posts) {
      const name = (post.category || '').trim();
      if (!name) continue;
      const slug = normalizeSlug(name, 'guide');
      if (!map.has(slug)) map.set(slug, { slug, name });
    }
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
  }

  async listTags(): Promise<BlogTagRecord[]> {
    const posts = getAdminWorkspaceSnapshot().blogPosts;
    const map = new Map<string, BlogTagRecord>();
    for (const post of posts) {
      for (const rawTag of post.tags || []) {
        const name = rawTag.trim();
        if (!name) continue;
        const slug = normalizeSlug(name, 'tag');
        if (!map.has(slug)) map.set(slug, { slug, name });
      }
    }
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
  }

  private readMediaMetadataRaw(): BlogMediaRecord[] {
    const stored = readJsonArray<BlogMediaRecord>(this.mediaMetaFile);
    const byFilename = new Map<string, BlogMediaRecord>();
    for (const rec of stored) {
      if (rec && isSafeMediaFilename(rec.filename)) {
        byFilename.set(rec.filename.toLowerCase(), rec);
      }
    }

    // Reconcile any pre-P2.78 media files in blog-media/ that predate the metadata index
    try {
      if (fs.existsSync(this.mediaDir)) {
        for (const filename of fs.readdirSync(this.mediaDir)) {
          const clean = filename.toLowerCase();
          if (!isSafeMediaFilename(clean) || byFilename.has(clean)) continue;
          const fullPath = path.resolve(this.mediaDir, clean);
          if (!fullPath.startsWith(this.mediaDir + path.sep)) continue;
          const stat = fs.statSync(fullPath);
          const ext = path.extname(clean).slice(1);
          const mimeType = EXT_TO_MIME[ext];
          if (!mimeType) continue;
          const buf = fs.readFileSync(fullPath);
          byFilename.set(clean, {
            id: `media-${clean.replace(/\./g, '-')}`,
            storageProvider: 'local_dev_disk',
            bucketName: null,
            storageKey: `blog/${clean}`,
            filename: clean,
            url: `/api/media/blog/${clean}`,
            mimeType,
            sizeBytes: stat.size,
            sha256: computeBufferSha256(buf),
            visibility: 'private',
            altText: '',
            uploadedBy: 'legacy-cache',
            uploadedAt: stat.mtime.toISOString(),
          });
        }
      }
    } catch {
      // ignore disk enumeration error
    }

    return Array.from(byFilename.values()).sort((a, b) =>
      b.uploadedAt.localeCompare(a.uploadedAt)
    );
  }

  async listMediaRecords(): Promise<BlogMediaRecord[]> {
    return this.readMediaMetadataRaw().slice(0, 100);
  }

  async findMediaByFilename(filename: string): Promise<BlogMediaRecord | null> {
    if (!isSafeMediaFilename(filename)) return null;
    const clean = filename.trim().toLowerCase();
    return this.readMediaMetadataRaw().find((r) => r.filename.toLowerCase() === clean) ?? null;
  }

  async saveMediaRecord(record: BlogMediaRecord): Promise<BlogMediaRecord> {
    const existing = readJsonArray<BlogMediaRecord>(this.mediaMetaFile).filter(
      (r) => r.filename.toLowerCase() !== record.filename.toLowerCase()
    );
    const updated = [record, ...existing].slice(0, 500);
    atomicWriteJson(this.mediaMetaFile, updated);
    return record;
  }

  private async syncMediaVisibilityForPost(post: BlogArticleDoc): Promise<void> {
    const url = (post.featuredImageUrl || '').trim();
    if (!url.startsWith('/api/media/blog/')) return;
    const filename = url.slice('/api/media/blog/'.length).split('?')[0].toLowerCase();
    if (!isSafeMediaFilename(filename)) return;
    const rec = await this.findMediaByFilename(filename);
    if (!rec) return;

    const allPublished = await this.getPublishedPosts();
    const isReferencedByPublished = allPublished.some(
      (p) =>
        (p.featuredImageUrl || '').includes(filename) ||
        (p.bodyMarkdown || '').includes(filename)
    );
    const targetVisibility = isReferencedByPublished ? 'public' : 'private';
    if (rec.visibility !== targetVisibility) {
      await this.saveMediaRecord({ ...rec, visibility: targetVisibility });
    }
  }

  async isMediaPubliclyAccessible(filename: string): Promise<boolean> {
    if (!isSafeMediaFilename(filename)) return false;
    const clean = filename.trim().toLowerCase();
    const rec = await this.findMediaByFilename(clean);
    if (!rec) return false;
    const publishedPosts = await this.getPublishedPosts();
    const referencedByPublished = publishedPosts.some(
      (p) =>
        (p.featuredImageUrl || '').toLowerCase().includes(clean) ||
        (p.bodyMarkdown || '').toLowerCase().includes(clean)
    );
    return rec.visibility === 'public' || referencedByPublished;
  }

  async getBlogStats(): Promise<BlogCmsStatsSnapshot> {
    const ws = getAdminWorkspaceSnapshot();
    const posts = ws.blogPosts;
    const media = this.readMediaMetadataRaw();
    return {
      total: posts.length,
      published: posts.filter((p) => p.status === 'published').length,
      draft: posts.filter((p) => p.status === 'draft').length,
      archived: posts.filter((p) => p.status === 'archived').length,
      builtInOverrides: posts.filter((p) => p.isBuiltInOverride).length,
      uploadedMediaCount: media.length,
      posts,
      recentAuditLogs: ws.auditLogs.filter((l) => l.entity.toLowerCase().includes('blog')),
    };
  }

  async appendAuditLog(): Promise<void> {
    // workspaceStore already appends audit logs atomically with each mutation
  }

  async recordBackupManifest(manifest: BlogCmsBackupManifest): Promise<BlogCmsBackupManifest> {
    const existing = readJsonArray<BlogCmsBackupManifest>(this.backupManifestsFile);
    const updated = [manifest, ...existing].slice(0, 50);
    atomicWriteJson(this.backupManifestsFile, updated);
    return manifest;
  }

  async listBackupManifests(): Promise<BlogCmsBackupManifest[]> {
    return readJsonArray<BlogCmsBackupManifest>(this.backupManifestsFile).sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt)
    );
  }
}
