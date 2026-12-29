import { BlogPersistenceUnavailableError } from './errors.ts';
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
} from './types.ts';
import type { BlogArticleDoc } from '../../../src/lib/adminTypes.ts';
import type { PaginatedBlogListResult } from '../workspaceStore.ts';

/**
 * Fail-closed production guard used when NODE_ENV=production and no durable
 * database/storage provider is configured. Prevents silently reporting
 * permanent saves to ephemeral local container disk.
 */
export class UnconfiguredProductionBlogMediaBlobStore implements BlogMediaBlobStore {
  public readonly provider = 'none' as const;
  public readonly durable = false;
  private readonly reason: string;

  constructor(reason: string) {
    this.reason = reason;
  }

  async putObject(): Promise<void> {
    throw new BlogPersistenceUnavailableError(this.reason, 'production_storage_unconfigured');
  }

  async getObject(): Promise<BlogMediaBlobObject | null> {
    return null;
  }

  async exists(): Promise<boolean> {
    return false;
  }

  async deleteObject(): Promise<void> {
    throw new BlogPersistenceUnavailableError(this.reason, 'production_storage_unconfigured');
  }
}

export class UnconfiguredProductionBlogCmsRepository implements BlogCmsRepository {
  public readonly mode = 'unconfigured_production' as const;
  public readonly durableAcrossRedeploys = false;
  private readonly reason: string;
  private readonly missingEnvVars: string[];

  constructor(reason: string, missingEnvVars: string[]) {
    this.reason = reason;
    this.missingEnvVars = missingEnvVars;
  }

  async getStatus(): Promise<BlogCmsStorageStatus> {
    return {
      mode: 'unconfigured_production',
      label: 'Durable storage NOT configured (writes disabled)',
      databaseConfigured: false,
      databaseProvider: 'none',
      mediaProvider: 'none',
      mediaBucket: null,
      mediaDurable: false,
      durableAcrossRedeploys: false,
      writesAllowed: false,
      isProduction: true,
      ephemeralOverrideActive: false,
      scheduledPublishingSupported: false,
      missingEnvVars: this.missingEnvVars,
      blockingReason: this.reason,
      note: 'Production CMS writes are blocked to prevent silent data loss on ephemeral storage. Configure SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY on the server.',
      backupCount: 0,
      lastBackupAt: null,
    };
  }

  async listPosts(): Promise<PaginatedBlogListResult> {
    return {
      items: [],
      total: 0,
      page: 1,
      pageSize: 10,
      totalPages: 1,
      counts: { all: 0, published: 0, draft: 0, archived: 0, builtInOverrides: 0 },
      categories: [],
    };
  }

  async getPostById(): Promise<BlogArticleDoc | null> {
    return null;
  }

  async getPublishedPosts(): Promise<BlogArticleDoc[]> {
    return [];
  }

  async getAllPostsRaw(): Promise<BlogArticleDoc[]> {
    return [];
  }

  async savePost(): Promise<BlogArticleDoc> {
    throw new BlogPersistenceUnavailableError(this.reason, 'production_storage_unconfigured');
  }

  async updatePostStatus(): Promise<BlogArticleDoc> {
    throw new BlogPersistenceUnavailableError(this.reason, 'production_storage_unconfigured');
  }

  async deletePost(): Promise<void> {
    throw new BlogPersistenceUnavailableError(this.reason, 'production_storage_unconfigured');
  }

  async listCategories(): Promise<BlogCategoryRecord[]> {
    return [];
  }

  async listTags(): Promise<BlogTagRecord[]> {
    return [];
  }

  async listMediaRecords(): Promise<BlogMediaRecord[]> {
    return [];
  }

  async findMediaByFilename(): Promise<BlogMediaRecord | null> {
    return null;
  }

  async saveMediaRecord(): Promise<BlogMediaRecord> {
    throw new BlogPersistenceUnavailableError(this.reason, 'production_storage_unconfigured');
  }

  async isMediaPubliclyAccessible(): Promise<boolean> {
    return false;
  }

  async getBlogStats(): Promise<BlogCmsStatsSnapshot> {
    return {
      total: 0,
      published: 0,
      draft: 0,
      archived: 0,
      builtInOverrides: 0,
      uploadedMediaCount: 0,
      posts: [],
      recentAuditLogs: [],
    };
  }

  async appendAuditLog(): Promise<void> {
    // no-op when unconfigured
  }

  async recordBackupManifest(): Promise<BlogCmsBackupManifest> {
    throw new BlogPersistenceUnavailableError(this.reason, 'production_storage_unconfigured');
  }

  async listBackupManifests(): Promise<BlogCmsBackupManifest[]> {
    return [];
  }
}
