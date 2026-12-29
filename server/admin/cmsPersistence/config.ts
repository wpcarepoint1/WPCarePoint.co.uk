import type { BlogCmsPersistenceMode } from './types.ts';

export interface ResolvedBlogCmsEnvConfig {
  mode: BlogCmsPersistenceMode;
  isProduction: boolean;
  ephemeralOverrideActive: boolean;
  supabaseUrl: string | null;
  supabaseServiceRoleKey: string | null;
  mediaBucket: string;
  missingEnvVars: string[];
  blockingReason: string | null;
}

export function resolveBlogCmsEnvConfig(
  env: NodeJS.ProcessEnv = process.env
): ResolvedBlogCmsEnvConfig {
  const isProduction = (env.NODE_ENV || '').trim().toLowerCase() === 'production';
  const rawUrl = (env.SUPABASE_URL || '').trim();
  const rawServiceKey = (env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  const mediaBucket =
    (env.SUPABASE_BLOG_MEDIA_BUCKET || 'blog-media')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-_]/g, '') || 'blog-media';
  const ephemeralOverrideActive =
    (env.ALLOW_EPHEMERAL_CMS_STORAGE || '').trim().toLowerCase() === 'true';

  const hasValidUrl = rawUrl.length > 0 && /^https?:\/\//i.test(rawUrl);
  const hasServiceKey = rawServiceKey.length > 0;
  const missingEnvVars: string[] = [];
  if (!hasValidUrl) missingEnvVars.push('SUPABASE_URL');
  if (!hasServiceKey) missingEnvVars.push('SUPABASE_SERVICE_ROLE_KEY');

  if (hasValidUrl && hasServiceKey) {
    return {
      mode: 'supabase_postgres',
      isProduction,
      ephemeralOverrideActive,
      supabaseUrl: rawUrl,
      supabaseServiceRoleKey: rawServiceKey,
      mediaBucket,
      missingEnvVars: [],
      blockingReason: null,
    };
  }

  if (isProduction && !ephemeralOverrideActive) {
    return {
      mode: 'unconfigured_production',
      isProduction,
      ephemeralOverrideActive: false,
      supabaseUrl: null,
      supabaseServiceRoleKey: null,
      mediaBucket,
      missingEnvVars,
      blockingReason:
        'Durable database storage is not configured for production. Set server-side SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (never VITE_*) before enabling Blog CMS writes.',
    };
  }

  return {
    mode: 'local_dev_cache',
    isProduction,
    ephemeralOverrideActive,
    supabaseUrl: null,
    supabaseServiceRoleKey: null,
    mediaBucket,
    missingEnvVars,
    blockingReason: null,
  };
}
