import type { AuditLogDoc, BlogArticleDoc, BlogArticleStatus } from '../../../src/lib/adminTypes.ts';
import type { BlogListQueryOptions, PaginatedBlogListResult } from '../workspaceStore.ts';

export type BlogCmsPersistenceMode =
  | 'supabase_postgres'
  | 'local_dev_cache'
  | 'unconfigured_production';

export type BlogMediaStorageProvider = 'supabase_storage' | 'local_dev_disk' | 'none';

export type BlogMediaVisibility = 'public' | 'private';

export interface BlogMediaRecord {
  id: string;
  storageProvider: Exclude<BlogMediaStorageProvider, 'none'> | 'external_https';
  bucketName: string | null;
  storageKey: string;
  filename: string;
  url: string;
  mimeType: 'image/png' | 'image/jpeg' | 'image/webp' | 'image/avif';
  sizeBytes: number;
  sha256: string;
  visibility: BlogMediaVisibility;
  altText: string;
  uploadedBy: string;
  uploadedAt: string;
}

export interface BlogCategoryRecord {
  slug: string;
  name: string;
}

export interface BlogTagRecord {
  slug: string;
  name: string;
}

export interface BlogCmsBackupManifest {
  id: string;
  schemaVersion: 'wpcarepoint-blog-cms-backup/v1';
  sourceMode: Exclude<BlogCmsPersistenceMode, 'unconfigured_production'>;
  postCount: number;
  mediaCount: number;
  categoryCount: number;
  tagCount: number;
  sha256: string;
  status: 'verified' | 'failed';
  createdBy: string;
  createdAt: string;
}

export interface BlogCmsBackupPayload {
  schemaVersion: 'wpcarepoint-blog-cms-backup/v1';
  exportedAt: string;
  sourceMode: Exclude<BlogCmsPersistenceMode, 'unconfigured_production'>;
  posts: BlogArticleDoc[];
  categories: BlogCategoryRecord[];
  tags: BlogTagRecord[];
  media: BlogMediaRecord[];
  integrity: {
    algorithm: 'sha256';
    postCount: number;
    mediaCount: number;
    categoryCount: number;
    tagCount: number;
    sha256: string;
  };
}

export interface BlogCmsStorageStatus {
  mode: BlogCmsPersistenceMode;
  label: string;
  databaseConfigured: boolean;
  databaseProvider: 'supabase_postgres' | 'local_dev_json' | 'none';
  mediaProvider: BlogMediaStorageProvider;
  mediaBucket: string | null;
  mediaDurable: boolean;
  durableAcrossRedeploys: boolean;
  writesAllowed: boolean;
  isProduction: boolean;
  ephemeralOverrideActive: boolean;
  scheduledPublishingSupported: boolean;
  missingEnvVars: string[];
  blockingReason: string | null;
  note: string;
  backupCount: number;
  lastBackupAt: string | null;
}

export interface BlogCmsStatsSnapshot {
  total: number;
  published: number;
  draft: number;
  archived: number;
  builtInOverrides: number;
  uploadedMediaCount: number;
  posts: BlogArticleDoc[];
  recentAuditLogs: AuditLogDoc[];
}

export interface BlogMediaBlobObject {
  buffer: Buffer;
  mimeType: string;
}

export interface BlogMediaBlobStore {
  readonly provider: BlogMediaStorageProvider;
  readonly durable: boolean;
  putObject(input: {
    storageKey: string;
    buffer: Buffer;
    mimeType: string;
  }): Promise<void>;
  getObject(storageKey: string): Promise<BlogMediaBlobObject | null>;
  exists(storageKey: string): Promise<boolean>;
  deleteObject(storageKey: string): Promise<void>;
}

export interface SaveBlogPostOptions {
  actorLabel?: string;
  enforceConflictCheck?: boolean;
  preserveTimestamps?: boolean;
  preserveId?: string | null;
}

export interface BlogCmsRepository {
  readonly mode: BlogCmsPersistenceMode;
  readonly durableAcrossRedeploys: boolean;
  getStatus(): Promise<BlogCmsStorageStatus>;
  listPosts(opts?: BlogListQueryOptions): Promise<PaginatedBlogListResult>;
  getPostById(id: string): Promise<BlogArticleDoc | null>;
  getPublishedPosts(): Promise<BlogArticleDoc[]>;
  getAllPostsRaw(): Promise<BlogArticleDoc[]>;
  savePost(
    existingId: string | null,
    body: Record<string, unknown>,
    options?: SaveBlogPostOptions
  ): Promise<BlogArticleDoc>;
  updatePostStatus(
    id: string,
    nextStatus: unknown,
    expectedUpdatedAt?: string,
    actorLabel?: string
  ): Promise<BlogArticleDoc>;
  deletePost(id: string, actorLabel?: string): Promise<void>;
  listCategories(): Promise<BlogCategoryRecord[]>;
  listTags(): Promise<BlogTagRecord[]>;
  listMediaRecords(): Promise<BlogMediaRecord[]>;
  findMediaByFilename(filename: string): Promise<BlogMediaRecord | null>;
  saveMediaRecord(record: BlogMediaRecord): Promise<BlogMediaRecord>;
  isMediaPubliclyAccessible(filename: string): Promise<boolean>;
  getBlogStats(): Promise<BlogCmsStatsSnapshot>;
  appendAuditLog(input: {
    action: string;
    entity: string;
    summary: string;
    actorLabel?: string;
  }): Promise<void>;
  recordBackupManifest(manifest: BlogCmsBackupManifest): Promise<BlogCmsBackupManifest>;
  listBackupManifests(): Promise<BlogCmsBackupManifest[]>;
}
