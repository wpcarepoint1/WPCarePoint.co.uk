import { resolveBlogCmsEnvConfig } from './config.ts';
import {
  LocalDevBlogCmsRepository,
  LocalDevMediaBlobStore,
} from './localDevRepository.ts';
import {
  SupabaseBlogCmsRepository,
  SupabaseBlogMediaBlobStore,
} from './supabaseRepository.ts';
import {
  UnconfiguredProductionBlogCmsRepository,
  UnconfiguredProductionBlogMediaBlobStore,
} from './unconfiguredRepository.ts';
import type {
  BlogCmsRepository,
  BlogCmsStorageStatus,
  BlogMediaBlobStore,
} from './types.ts';

let cachedRepo: BlogCmsRepository | null = null;
let cachedBlobStore: BlogMediaBlobStore | null = null;
let cachedEnvSignature = '';

function currentEnvSignature(env: NodeJS.ProcessEnv = process.env): string {
  return [
    env.NODE_ENV || '',
    env.SUPABASE_URL || '',
    env.SUPABASE_SERVICE_ROLE_KEY ? 'set' : '',
    env.SUPABASE_BLOG_MEDIA_BUCKET || '',
    env.ALLOW_EPHEMERAL_CMS_STORAGE || '',
  ].join('|');
}

export function getBlogCmsRepository(): BlogCmsRepository {
  const sig = currentEnvSignature();
  if (cachedRepo && cachedEnvSignature === sig) return cachedRepo;
  const cfg = resolveBlogCmsEnvConfig();
  cachedEnvSignature = sig;

  if (cfg.mode === 'supabase_postgres' && cfg.supabaseUrl && cfg.supabaseServiceRoleKey) {
    cachedRepo = new SupabaseBlogCmsRepository({
      supabaseUrl: cfg.supabaseUrl,
      supabaseServiceRoleKey: cfg.supabaseServiceRoleKey,
      mediaBucket: cfg.mediaBucket,
      isProduction: cfg.isProduction,
    });
    cachedBlobStore = new SupabaseBlogMediaBlobStore(
      cfg.supabaseUrl,
      cfg.supabaseServiceRoleKey,
      cfg.mediaBucket
    );
  } else if (cfg.mode === 'unconfigured_production') {
    const reason =
      cfg.blockingReason ||
      'Durable Blog CMS storage is not configured for production.';
    cachedRepo = new UnconfiguredProductionBlogCmsRepository(reason, cfg.missingEnvVars);
    cachedBlobStore = new UnconfiguredProductionBlogMediaBlobStore(reason);
  } else {
    cachedRepo = new LocalDevBlogCmsRepository({
      isProduction: cfg.isProduction,
      ephemeralOverrideActive: cfg.ephemeralOverrideActive,
      missingEnvVars: cfg.missingEnvVars,
    });
    cachedBlobStore = new LocalDevMediaBlobStore();
  }

  return cachedRepo;
}

export function getBlogMediaBlobStore(): BlogMediaBlobStore {
  if (!cachedBlobStore || cachedEnvSignature !== currentEnvSignature()) {
    getBlogCmsRepository();
  }
  return cachedBlobStore!;
}

export async function getBlogCmsStorageStatus(): Promise<BlogCmsStorageStatus> {
  return getBlogCmsRepository().getStatus();
}

export function setBlogCmsProvidersForTests(
  repo: BlogCmsRepository,
  blobStore: BlogMediaBlobStore
): void {
  cachedRepo = repo;
  cachedBlobStore = blobStore;
  cachedEnvSignature = currentEnvSignature();
}

export function resetBlogCmsProviders(): void {
  cachedRepo = null;
  cachedBlobStore = null;
  cachedEnvSignature = '';
}

export * from './errors.ts';
export * from './types.ts';
export * from './config.ts';
export * from './mediaValidation.ts';
