import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import {
  BlogConflictError,
  BlogPersistenceUnavailableError,
  BlogValidationError,
  resolveBlogCmsEnvConfig,
} from '../cmsPersistence/index.ts';
import {
  LocalDevBlogCmsRepository,
  LocalDevMediaBlobStore,
} from '../cmsPersistence/localDevRepository.ts';
import { UnconfiguredProductionBlogCmsRepository } from '../cmsPersistence/unconfiguredRepository.ts';
import { uploadBlogMediaAsset } from '../cmsPersistence/mediaService.ts';
import { migrateLocalBlogCache } from '../cmsPersistence/migration.ts';
import {
  createBlogCmsBackup,
  restoreBlogCmsBackup,
  verifyBlogCmsBackupPayload,
} from '../cmsPersistence/backup.ts';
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
} from '../cmsPersistence/types.ts';
import type { BlogArticleDoc } from '../../../src/lib/adminTypes.ts';
import type { PaginatedBlogListResult } from '../workspaceStore.ts';
import {
  deleteServerBlogArticle,
  resetWorkspaceCacheForTests,
} from '../workspaceStore.ts';

// Minimal valid 1x1 PNG buffer
const TINY_PNG_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

class InMemoryBlogRepo implements BlogCmsRepository {
  public readonly mode = 'supabase_postgres' as const;
  public readonly durableAcrossRedeploys = true;
  public posts = new Map<string, BlogArticleDoc>();
  public media = new Map<string, BlogMediaRecord>();
  public backups: BlogCmsBackupManifest[] = [];
  public failNextMediaSave = false;
  public simulateUnavailable = false;

  async getStatus(): Promise<BlogCmsStorageStatus> {
    return {
      mode: 'supabase_postgres',
      label: 'In-memory test durable repo',
      databaseConfigured: true,
      databaseProvider: 'supabase_postgres',
      mediaProvider: 'supabase_storage',
      mediaBucket: 'blog-media',
      mediaDurable: true,
      durableAcrossRedeploys: true,
      writesAllowed: !this.simulateUnavailable,
      isProduction: false,
      ephemeralOverrideActive: false,
      scheduledPublishingSupported: false,
      missingEnvVars: [],
      blockingReason: null,
      note: 'Test double',
      backupCount: this.backups.length,
      lastBackupAt: this.backups[0]?.createdAt ?? null,
    };
  }

  async listPosts(): Promise<PaginatedBlogListResult> {
    const items = Array.from(this.posts.values());
    return {
      items,
      total: items.length,
      page: 1,
      pageSize: 10,
      totalPages: 1,
      counts: {
        all: items.length,
        published: items.filter((p) => p.status === 'published').length,
        draft: items.filter((p) => p.status === 'draft').length,
        archived: items.filter((p) => p.status === 'archived').length,
        builtInOverrides: items.filter((p) => p.isBuiltInOverride).length,
      },
      categories: Array.from(new Set(items.map((p) => p.category))),
    };
  }

  async getPostById(id: string): Promise<BlogArticleDoc | null> {
    for (const p of this.posts.values()) {
      if (p.id === id || p.slug === id) return p;
    }
    return null;
  }

  async getPublishedPosts(): Promise<BlogArticleDoc[]> {
    return Array.from(this.posts.values()).filter((p) => p.status === 'published');
  }

  async getAllPostsRaw(): Promise<BlogArticleDoc[]> {
    return Array.from(this.posts.values());
  }

  async savePost(
    existingId: string | null,
    body: Record<string, unknown>,
    options?: SaveBlogPostOptions
  ): Promise<BlogArticleDoc> {
    if (this.simulateUnavailable) {
      throw new BlogPersistenceUnavailableError('Database offline');
    }
    const slug = String(body.slug || '').toLowerCase();
    const existing = existingId ? this.posts.get(existingId) : undefined;
    for (const p of this.posts.values()) {
      if (p.slug === slug && (!existing || p.id !== existing.id)) {
        throw new BlogConflictError(`Duplicate slug: ${slug}`);
      }
    }
    if (
      existing &&
      options?.enforceConflictCheck !== false &&
      typeof body.expectedUpdatedAt === 'string' &&
      existing.updatedAt !== body.expectedUpdatedAt
    ) {
      throw new BlogConflictError('Conflict detected', {
        latestUpdatedAt: existing.updatedAt,
        latestRevision: existing.revision,
      });
    }
    const now = new Date().toISOString();
    const doc: BlogArticleDoc = {
      id: options?.preserveId || existing?.id || slug,
      slug,
      title: String(body.title || ''),
      metaTitle: String(body.metaTitle || body.title || ''),
      description: String(body.description || ''),
      excerpt: typeof body.excerpt === 'string' ? body.excerpt : undefined,
      summaryAnswer: typeof body.summaryAnswer === 'string' ? body.summaryAnswer : '',
      category: String(body.category || 'Technical Guide'),
      tags: Array.isArray(body.tags) ? (body.tags as string[]) : undefined,
      featuredImageUrl:
        typeof body.featuredImageUrl === 'string' ? body.featuredImageUrl : undefined,
      featuredImageAlt:
        typeof body.featuredImageAlt === 'string' ? body.featuredImageAlt : undefined,
      datePublished: String(body.datePublished || now.slice(0, 10)),
      dateModified: String(body.dateModified || now.slice(0, 10)),
      readingTime: String(body.readingTime || '2 min read'),
      author: String(body.author || 'WPCarePoint Engineering Team'),
      relatedServicePath: String(body.relatedServicePath || '/services/'),
      relatedServiceLabel: String(body.relatedServiceLabel || 'Explore Services'),
      companionPostPath: typeof body.companionPostPath === 'string' ? body.companionPostPath : '',
      companionPostLabel: typeof body.companionPostLabel === 'string' ? body.companionPostLabel : '',
      bodyMarkdown: String(body.bodyMarkdown || ''),
      status: (body.status === 'published' || body.status === 'archived'
        ? body.status
        : 'draft'),
      isBuiltInOverride: Boolean(body.isBuiltInOverride),
      revision: (existing?.revision ?? 0) + 1,
      createdAt: existing?.createdAt || now,
      publishedAt:
        body.status === 'published'
          ? (typeof body.publishedAt === 'string' ? body.publishedAt : now)
          : existing?.publishedAt ?? null,
      archivedAt:
        body.status === 'archived'
          ? (typeof body.archivedAt === 'string' ? body.archivedAt : now)
          : null,
      updatedAt: now,
      updatedBy: options?.actorLabel || 'test',
    };
    this.posts.set(doc.id, doc);
    return doc;
  }

  async updatePostStatus(
    id: string,
    nextStatus: unknown,
    expectedUpdatedAt?: string
  ): Promise<BlogArticleDoc> {
    const existing = await this.getPostById(id);
    if (!existing) throw new BlogValidationError('Not found', 404);
    if (expectedUpdatedAt && existing.updatedAt !== expectedUpdatedAt) {
      throw new BlogConflictError('Conflict');
    }
    const updated: BlogArticleDoc = {
      ...existing,
      status: nextStatus === 'published' ? 'published' : nextStatus === 'archived' ? 'archived' : 'draft',
      updatedAt: new Date(Date.now() + 5).toISOString(),
      revision: (existing.revision ?? 1) + 1,
    };
    this.posts.set(updated.id, updated);
    return updated;
  }

  async deletePost(id: string): Promise<void> {
    this.posts.delete(id);
  }

  async listCategories(): Promise<BlogCategoryRecord[]> {
    return Array.from(new Set(Array.from(this.posts.values()).map((p) => p.category))).map(
      (name) => ({ slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-'), name })
    );
  }

  async listTags(): Promise<BlogTagRecord[]> {
    const tags = new Set<string>();
    for (const p of this.posts.values()) {
      for (const t of p.tags || []) tags.add(t);
    }
    return Array.from(tags).map((name) => ({
      slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      name,
    }));
  }

  async listMediaRecords(): Promise<BlogMediaRecord[]> {
    return Array.from(this.media.values());
  }

  async findMediaByFilename(filename: string): Promise<BlogMediaRecord | null> {
    return this.media.get(filename.toLowerCase()) ?? null;
  }

  async saveMediaRecord(record: BlogMediaRecord): Promise<BlogMediaRecord> {
    if (this.failNextMediaSave) {
      this.failNextMediaSave = false;
      throw new BlogPersistenceUnavailableError('Simulated metadata write failure');
    }
    this.media.set(record.filename.toLowerCase(), record);
    return record;
  }

  async isMediaPubliclyAccessible(filename: string): Promise<boolean> {
    const rec = await this.findMediaByFilename(filename);
    if (!rec) return false;
    return rec.visibility === 'public';
  }

  async getBlogStats(): Promise<BlogCmsStatsSnapshot> {
    const posts = Array.from(this.posts.values());
    return {
      total: posts.length,
      published: posts.filter((p) => p.status === 'published').length,
      draft: posts.filter((p) => p.status === 'draft').length,
      archived: posts.filter((p) => p.status === 'archived').length,
      builtInOverrides: 0,
      uploadedMediaCount: this.media.size,
      posts,
      recentAuditLogs: [],
    };
  }

  async appendAuditLog(): Promise<void> {}

  async recordBackupManifest(manifest: BlogCmsBackupManifest): Promise<BlogCmsBackupManifest> {
    this.backups.unshift(manifest);
    return manifest;
  }

  async listBackupManifests(): Promise<BlogCmsBackupManifest[]> {
    return [...this.backups];
  }
}

class InMemoryBlobStore implements BlogMediaBlobStore {
  public readonly provider = 'supabase_storage' as const;
  public readonly durable = true;
  public objects = new Map<string, BlogMediaBlobObject>();

  async putObject(input: { storageKey: string; buffer: Buffer; mimeType: string }): Promise<void> {
    this.objects.set(input.storageKey, { buffer: input.buffer, mimeType: input.mimeType });
  }

  async getObject(storageKey: string): Promise<BlogMediaBlobObject | null> {
    return this.objects.get(storageKey) ?? null;
  }

  async exists(storageKey: string): Promise<boolean> {
    return this.objects.has(storageKey);
  }

  async deleteObject(storageKey: string): Promise<void> {
    this.objects.delete(storageKey);
  }
}

test('SQL migration enforces tables, UUIDs, unique slugs, status checks, media FKs, and FORCE RLS', () => {
  const sql = fs.readFileSync(
    path.resolve(process.cwd(), 'supabase/migrations/20261228001000_durable_blog_cms.sql'),
    'utf-8'
  );
  for (const table of [
    'blog_categories',
    'blog_tags',
    'blog_media',
    'blog_posts',
    'blog_post_tags',
    'blog_cms_audit_logs',
    'blog_cms_backups',
  ]) {
    assert.ok(sql.includes(`CREATE TABLE IF NOT EXISTS public.${table}`), `Missing table ${table}`);
    assert.ok(sql.includes(`ALTER TABLE public.${table} FORCE ROW LEVEL SECURITY`), `Missing FORCE RLS on ${table}`);
    assert.ok(sql.includes(`REVOKE ALL ON TABLE public.${table} FROM PUBLIC, anon, authenticated`), `Missing REVOKE ALL on ${table}`);
  }
  assert.ok(sql.includes('ux_blog_posts_slug'));
  assert.ok(sql.includes("status IN ('draft', 'published', 'archived')"));
  assert.ok(sql.includes("USING (status = 'published')"));
  assert.ok(sql.includes('featured_image_media_id uuid REFERENCES public.blog_media(id)'));
  assert.ok(sql.includes('gen_random_uuid()'));
  assert.ok(sql.includes('chk_blog_posts_publishable'));
  assert.ok(!/GRANT\s+(INSERT|UPDATE|DELETE)/i.test(sql), 'Must not grant client write privileges');
});

test('Production config fails closed (HTTP 503) instead of silently using ephemeral local disk', async () => {
  const prodUnconfigured = resolveBlogCmsEnvConfig({ NODE_ENV: 'production' });
  assert.equal(prodUnconfigured.mode, 'unconfigured_production');
  assert.deepEqual(prodUnconfigured.missingEnvVars, ['SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY']);

  const repo: BlogCmsRepository = new UnconfiguredProductionBlogCmsRepository(
    prodUnconfigured.blockingReason!,
    prodUnconfigured.missingEnvVars
  );
  const status = await repo.getStatus();
  assert.equal(status.writesAllowed, false);
  assert.equal(status.durableAcrossRedeploys, false);

  await assert.rejects(
    () => repo.savePost(null, { title: 'Test', slug: 'test', description: 'd', bodyMarkdown: 'b' }),
    (err: unknown) =>
      err instanceof BlogPersistenceUnavailableError && err.statusCode === 503
  );

  const devConfig = resolveBlogCmsEnvConfig({ NODE_ENV: 'development' });
  assert.equal(devConfig.mode, 'local_dev_cache');

  const supabaseConfig = resolveBlogCmsEnvConfig({
    NODE_ENV: 'production',
    SUPABASE_URL: 'https://example.supabase.co',
    SUPABASE_SERVICE_ROLE_KEY: 'test-server-only-key',
  });
  assert.equal(supabaseConfig.mode, 'supabase_postgres');
});

test('Media upload validates signatures, rolls back orphan blobs on DB failure, and isolates private draft assets', async () => {
  const repo = new InMemoryBlogRepo();
  const blobStore = new InMemoryBlobStore();

  // SVG blocked
  await assert.rejects(
    () =>
      uploadBlogMediaAsset({
        dataUrlOrBase64: 'data:image/svg+xml;base64,' + Buffer.from('<svg/>').toString('base64'),
        repo,
        blobStore,
      }),
    (err: unknown) => err instanceof BlogValidationError && err.statusCode === 415
  );

  // Orphan blob rollback when metadata DB insert fails
  repo.failNextMediaSave = true;
  await assert.rejects(
    () =>
      uploadBlogMediaAsset({
        dataUrlOrBase64: `data:image/png;base64,${TINY_PNG_BASE64}`,
        repo,
        blobStore,
      }),
    BlogPersistenceUnavailableError
  );
  assert.equal(blobStore.objects.size, 0, 'Orphaned blob must be rolled back on metadata failure');

  // Successful upload defaults to private until referenced by a published post
  const uploaded = await uploadBlogMediaAsset({
    dataUrlOrBase64: `data:image/png;base64,${TINY_PNG_BASE64}`,
    altText: 'Draft diagram',
    repo,
    blobStore,
  });
  assert.equal(uploaded.visibility, 'private');
  assert.equal(await repo.isMediaPubliclyAccessible(uploaded.filename), false);
  assert.equal(uploaded.sha256.length, 64);

  // Verify local dev disk repository also isolates draft-only media from public route
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'wpcp-p278-local-'));
  const slug = 'wpcp-p278-draft-media-check';
  try {
    const localRepo = new LocalDevBlogCmsRepository({
      mediaDir: path.join(tmpDir, 'blog-media'),
      mediaMetaFile: path.join(tmpDir, 'blog-media-metadata.json'),
      backupManifestsFile: path.join(tmpDir, 'manifests.json'),
    });
    const localBlob = new LocalDevMediaBlobStore(path.join(tmpDir, 'blog-media'));
    const localUpload = await uploadBlogMediaAsset({
      dataUrlOrBase64: `data:image/png;base64,${TINY_PNG_BASE64}`,
      repo: localRepo,
      blobStore: localBlob,
    });
    await localRepo.savePost(null, {
      slug,
      title: 'Draft Post With Image',
      description: 'Desc',
      bodyMarkdown: 'Body content here.',
      featuredImageUrl: localUpload.url,
      status: 'draft',
    });
    assert.equal(await localRepo.isMediaPubliclyAccessible(localUpload.filename), false);

    // Publish -> asset becomes public
    await localRepo.updatePostStatus(slug, 'published');
    assert.equal(await localRepo.isMediaPubliclyAccessible(localUpload.filename), true);

    // Simulate server restart by clearing in-memory cache and re-reading from disk
    resetWorkspaceCacheForTests();
    const reloaded = await localRepo.getPostById(slug);
    assert.equal(reloaded?.status, 'published');

    // Revert to draft -> asset goes private again
    await localRepo.updatePostStatus(slug, 'draft');
    assert.equal(await localRepo.isMediaPubliclyAccessible(localUpload.filename), false);
  } finally {
    deleteServerBlogArticle(slug);
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Cache-to-database migration supports dry-run, idempotency, conflict reporting, and preserves source files', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'wpcp-p278-mig-'));
  const mediaDir = path.join(tmpDir, 'blog-media');
  const workspaceFile = path.join(tmpDir, 'admin-workspace.json');
  fs.mkdirSync(mediaDir, { recursive: true });
  const testMediaName = 'blog-migcheck01-abcdef.png';
  fs.writeFileSync(path.join(mediaDir, testMediaName), Buffer.from(TINY_PNG_BASE64, 'base64'));

  const sourcePosts: Partial<BlogArticleDoc>[] = [
    {
      id: 'legacy-post-1',
      slug: 'legacy-durable-post-one',
      title: 'Legacy Post One',
      metaTitle: 'Legacy Post One | WPCarePoint',
      description: 'Legacy SEO description preserved.',
      excerpt: 'Short excerpt',
      category: 'WordPress Maintenance',
      tags: ['backups', 'uk'],
      featuredImageUrl: `/api/media/blog/${testMediaName}`,
      featuredImageAlt: 'Backup diagram',
      datePublished: '2026-12-20',
      dateModified: '2026-12-22',
      readingTime: '3 min read',
      author: 'WPCarePoint Engineering Team',
      relatedServicePath: '/services/',
      relatedServiceLabel: 'Explore Services',
      bodyMarkdown: '## Heading\n\nPreserved body content.',
      status: 'published',
      isBuiltInOverride: false,
      updatedAt: '2026-12-22T10:00:00.000Z',
      updatedBy: 'wpc-owner',
    },
  ];
  fs.writeFileSync(workspaceFile, JSON.stringify({ blogPosts: sourcePosts }, null, 2));

  try {
    const repo = new InMemoryBlogRepo();
    const blob = new InMemoryBlobStore();

    // Dry run must NOT write anything
    const drySummary = await migrateLocalBlogCache({
      targetRepo: repo,
      targetBlobStore: blob,
      sourceWorkspaceFile: workspaceFile,
      sourceMediaDir: mediaDir,
      dryRun: true,
    });
    assert.equal(drySummary.postsDiscovered, 1);
    assert.equal(drySummary.postsImported, 1);
    assert.equal(drySummary.mediaDiscovered, 1);
    assert.equal(drySummary.mediaImported, 1);
    assert.equal(repo.posts.size, 0);
    assert.equal(blob.objects.size, 0);

    // Real migration imports post + media and preserves source files
    const liveSummary = await migrateLocalBlogCache({
      targetRepo: repo,
      targetBlobStore: blob,
      sourceWorkspaceFile: workspaceFile,
      sourceMediaDir: mediaDir,
      dryRun: false,
    });
    assert.equal(liveSummary.postsImported, 1);
    assert.equal(liveSummary.mediaImported, 1);
    assert.equal(liveSummary.conflicts.length, 0);
    assert.equal(liveSummary.sourceDeleted, false);
    assert.ok(fs.existsSync(workspaceFile), 'Source workspace file must never be deleted');
    assert.ok(fs.existsSync(path.join(mediaDir, testMediaName)), 'Source media must never be deleted');
    assert.equal((await repo.getPostById('legacy-post-1'))?.tags?.[0], 'backups');

    // Repeat run must be strictly idempotent
    const repeatSummary = await migrateLocalBlogCache({
      targetRepo: repo,
      targetBlobStore: blob,
      sourceWorkspaceFile: workspaceFile,
      sourceMediaDir: mediaDir,
      dryRun: false,
    });
    assert.equal(repeatSummary.postsImported, 0);
    assert.equal(repeatSummary.postsSkippedIdempotent, 1);
    assert.equal(repeatSummary.mediaImported, 0);
    assert.equal(repeatSummary.mediaSkippedIdempotent, 1);

    // Conflict detection: modify target post and re-run — must report conflict without overwriting
    const existing = await repo.getPostById('legacy-post-1');
    await repo.savePost(existing!.id, {
      ...existing,
      title: 'Updated Target Title',
      expectedUpdatedAt: existing!.updatedAt,
    });
    const conflictSummary = await migrateLocalBlogCache({
      targetRepo: repo,
      targetBlobStore: blob,
      sourceWorkspaceFile: workspaceFile,
      sourceMediaDir: mediaDir,
      dryRun: false,
    });
    assert.equal(conflictSummary.conflicts.length, 1);
    assert.equal((await repo.getPostById('legacy-post-1'))?.title, 'Updated Target Title');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Backup export generates SHA-256 checksum, excludes PII/secrets, detects tampering, and restores safely', async () => {
  const repo = new InMemoryBlogRepo();
  await repo.savePost(null, {
    slug: 'backup-check-post',
    title: 'Backup Test Post',
    description: 'Clean backup test',
    category: 'Security & Recovery',
    tags: ['backup'],
    bodyMarkdown: 'Body for backup verification.',
    status: 'published',
  });

  const { payload, manifest } = await createBlogCmsBackup(repo, 'test-admin');
  assert.equal(manifest.status, 'verified');
  assert.equal(manifest.postCount, 1);
  assert.equal(manifest.sha256, payload.integrity.sha256);

  const rawJson = JSON.stringify(payload);
  assert.ok(!rawJson.includes('SUPABASE_SERVICE_ROLE_KEY'));
  assert.ok(!rawJson.includes('ADMIN_PASSCODE'));
  assert.ok(!rawJson.includes('leads'));

  // Valid checksum passes
  assert.equal(verifyBlogCmsBackupPayload(payload).valid, true);

  // Tampered payload rejected
  const tampered = structuredClone(payload);
  tampered.posts[0].title = 'Tampered Title';
  assert.equal(verifyBlogCmsBackupPayload(tampered).valid, false);

  // Restore into fresh repo works and repeat is idempotent
  const targetRepo = new InMemoryBlogRepo();
  const dryRestore = await restoreBlogCmsBackup({
    repo: targetRepo,
    rawPayload: payload,
    dryRun: true,
  });
  assert.equal(dryRestore.postsRestored, 1);
  assert.equal(targetRepo.posts.size, 0);

  const liveRestore = await restoreBlogCmsBackup({
    repo: targetRepo,
    rawPayload: payload,
    dryRun: false,
  });
  assert.equal(liveRestore.postsRestored, 1);
  assert.equal(targetRepo.posts.size, 1);

  const repeatRestore = await restoreBlogCmsBackup({
    repo: targetRepo,
    rawPayload: payload,
    dryRun: false,
  });
  assert.equal(repeatRestore.postsRestored, 0);
  assert.equal(repeatRestore.postsSkippedIdempotent, 1);

  // Database unavailability never falsely confirms save
  repo.simulateUnavailable = true;
  await assert.rejects(
    () =>
      repo.savePost(null, {
        slug: 'should-fail',
        title: 'Fail',
        description: 'd',
        bodyMarkdown: 'b',
      }),
    BlogPersistenceUnavailableError
  );
});
