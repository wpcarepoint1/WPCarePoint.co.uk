import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { AdvisorBackendHealthResponse } from '../../src/types/advisorPlatform.ts';
import type {
  BiGrowthAnalyticsPayload,
  BiPeriodPreset,
  GoogleSearchConsoleState,
} from '../../src/types/aiAdvisor.ts';
import type { AuditLogDoc, BlogArticleDoc } from '../../src/lib/adminTypes.ts';
import { CORE_PROTECTED_ROUTES } from '../../src/lib/coreProtectedRoutes.ts';
import { getBuiltInBlogPostsServer } from './blogCatalog.ts';
import { getAdminWorkspaceSnapshot } from './workspaceStore.ts';
import { listBlogMediaFiles } from './blogMediaStore.ts';
import type { BlogCmsStatsSnapshot, BlogCmsStorageStatus } from './cmsPersistence/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PACKAGE_JSON_PATH = path.resolve(__dirname, '../../package.json');

const SEO_TITLE_RECOMMENDED_MAX = 60;
const SEO_DESCRIPTION_RECOMMENDED_MAX = 155;

export interface OverviewContentAttentionItem {
  id: string;
  slug: string;
  title: string;
  status: 'draft' | 'published' | 'archived';
  source: 'cms' | 'built_in';
  issue: string;
  severity: 'warning' | 'info';
  updatedAt: string;
}

export interface OverviewBlogSummaryItem {
  id: string;
  slug: string;
  title: string;
  category: string;
  status: 'draft' | 'published' | 'archived';
  source: 'cms' | 'built_in';
  author: string;
  datePublished: string;
  dateModified: string;
  updatedAt: string;
}

export interface OverviewActivityItem {
  id: string;
  action: string;
  entity: string;
  summary: string;
  createdAt: string;
}

export interface AdminOverviewPayload {
  generatedAtIso: string;
  period: BiPeriodPreset;
  privacyNotice: string;
  persistence: {
    mode: 'supabase_postgres' | 'local_dev_cache' | 'unconfigured_production' | 'express_local_json';
    label: string;
    databaseConfigured: boolean;
    mediaProvider: 'supabase_storage' | 'local_dev_disk' | 'none';
    mediaDurable: boolean;
    durableAcrossRedeploys: boolean;
    writesAllowed: boolean;
    scheduledPublishingSupported: boolean;
    missingEnvVars: string[];
    blockingReason: string | null;
    backupCount: number;
    lastBackupAt: string | null;
    note: string;
  };
  performance: {
    period: BiPeriodPreset;
    dateWindowLabel: string;
    websiteVisits: {
      value: number | null;
      status: 'recorded' | 'unavailable';
      note: string;
    };
    publishedBlogPosts: number;
    builtInBlogPosts: number;
    customPublishedBlogPosts: number;
    publishedServicePages: number;
    uniqueEnquiries: number;
    consultationBookings: number;
    carebotEnquiries: number;
    conversionRatePercent: number | null;
    previousPeriodAvailable: boolean;
  };
  business: BiGrowthAnalyticsPayload;
  seoVisibility: {
    gscStatus: GoogleSearchConsoleState['status'];
    gscStatusMessage: string;
    gscPropertyUrl: string | null;
    gscLastSyncedIso: string | null;
    gscMetricsAvailable: boolean;
    gscTotals: {
      clicks: number;
      impressions: number;
      ctr: number;
      position: number;
      dateRangeStart: string | null;
      dateRangeEnd: string | null;
    } | null;
    topQueries: Array<{
      query: string;
      clicks: number;
      impressions: number;
      ctr: number;
      position: number;
    }>;
    canonicalRoutesCount: number;
    sitemapRoutesCount: number;
    seoOverridesCount: number;
    seoWarningsCount: number;
    aioGeoAssets: {
      hasSitemapXml: boolean;
      hasRssXml: boolean;
      hasRobotsTxt: boolean;
      hasLlmsTxt: boolean;
      hasLlmsFullTxt: boolean;
    };
  };
  contentOverview: {
    totalPublished: number;
    builtInGuides: number;
    customPublished: number;
    drafts: number;
    archived: number;
    builtInOverrides: number;
    uploadedMediaCount: number;
    recentlyUpdated: OverviewBlogSummaryItem[];
    latestPublished: OverviewBlogSummaryItem[];
    needingAttention: OverviewContentAttentionItem[];
  };
  healthOperations: {
    appVersion: string;
    environment: string;
    backendStatus: string;
    authMode: string;
    storageStatus: string;
    aiProviderStatus: string;
    aiProviderIssue: string | null;
    gscStatus: string;
    supabaseConfigured: boolean;
    billingConfigured: boolean;
    publicDirReady: boolean;
    recentErrorsCount: number;
    checks: Array<{
      id: string;
      label: string;
      status: 'operational' | 'attention' | 'not_configured' | 'unavailable';
      detail: string;
    }>;
    missingConfig: string[];
  };
  recentActivity: OverviewActivityItem[];
}

function readPackageVersion(): string {
  try {
    const raw = JSON.parse(fs.readFileSync(PACKAGE_JSON_PATH, 'utf-8')) as {
      version?: string;
    };
    return typeof raw.version === 'string' && raw.version.trim()
      ? raw.version.trim()
      : '0.0.0';
  } catch {
    return '0.0.0';
  }
}

/**
 * Redacts personal identifiers (emails, phone numbers, quoted lead/client names)
 * so aggregated Overview activity remains strictly PII-free.
 */
function sanitizeAuditSummaryForOverview(entry: AuditLogDoc): string {
  const entity = (entry.entity || '').toLowerCase();
  const action = (entry.action || 'update').toLowerCase();

  if (entity.includes('lead') || entity === 'leads') {
    if (action === 'create') return 'CRM enquiry record created';
    if (action === 'delete') return 'CRM enquiry record removed';
    return 'CRM enquiry record updated';
  }
  if (entity.includes('appointment') || entity === 'appointments') {
    if (action === 'create') return 'Consultation booking recorded';
    if (action === 'reschedule') return 'Consultation booking rescheduled';
    if (action === 'convert') return 'Consultation booking linked to CRM enquiry';
    if (action === 'delete') return 'Consultation booking removed';
    return 'Consultation booking status updated';
  }
  if (entity.includes('carebot')) {
    return 'CareBot AI configuration updated';
  }

  return (entry.summary || `${action} on ${entity}`)
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[redacted-email]')
    .replace(/\+?\d[\d\s()-]{8,}\d/g, '[redacted-phone]')
    .slice(0, 180);
}

function isRelevantOverviewEntity(entry: AuditLogDoc): boolean {
  const entity = (entry.entity || '').toLowerCase();
  return (
    entity.includes('blog') ||
    entity.includes('seo') ||
    entity.includes('site') ||
    entity.includes('service') ||
    entity.includes('careplan') ||
    entity.includes('faq') ||
    entity.includes('portfolio') ||
    entity.includes('lead') ||
    entity.includes('appointment') ||
    entity.includes('booking') ||
    entity.includes('carebot') ||
    entity.includes('workspace') ||
    entity.includes('auth') ||
    entity.includes('system')
  );
}

function findKpiValue(report: BiGrowthAnalyticsPayload, id: string): number | null {
  const found = report.kpis.find((k) => k.id === id);
  return found ? found.value : null;
}

function countSitemapUrls(publicDir: string): number {
  try {
    const sitemapPath = path.join(publicDir, 'sitemap.xml');
    if (!fs.existsSync(sitemapPath)) return 0;
    const xml = fs.readFileSync(sitemapPath, 'utf-8');
    const matches = xml.match(/<loc>/g);
    return matches ? matches.length : 0;
  } catch {
    return 0;
  }
}

export function buildAdminOverviewPayload(deps: {
  period: BiPeriodPreset;
  businessReport: BiGrowthAnalyticsPayload;
  searchConsole: GoogleSearchConsoleState;
  backendHealth: AdvisorBackendHealthResponse;
  publicDir: string;
  cmsStorageStatus?: BlogCmsStorageStatus;
  cmsStats?: BlogCmsStatsSnapshot;
}): AdminOverviewPayload {
  const { period, businessReport, searchConsole, backendHealth, publicDir, cmsStorageStatus, cmsStats } = deps;
  const ws = getAdminWorkspaceSnapshot();
  const builtInPosts = getBuiltInBlogPostsServer();
  const builtInSlugSet = new Set(builtInPosts.map((p) => p.slug));

  const customPosts = cmsStats ? cmsStats.posts : ws.blogPosts;
  const customPublished = customPosts.filter((p) => p.status === 'published');
  const drafts = customPosts.filter((p) => p.status === 'draft');
  const archived = customPosts.filter((p) => p.status === 'archived');
  const builtInOverrides = customPosts.filter((p) => p.isBuiltInOverride);

  // Deduplicated published count: built-in slugs + custom published slugs not overriding built-in
  const publishedSlugSet = new Set<string>(builtInPosts.map((p) => p.slug));
  for (const post of customPublished) {
    publishedSlugSet.add(post.slug);
  }
  const totalPublished = publishedSlugSet.size;
  const nonOverrideCustomPublished = customPublished.filter(
    (p) => !builtInSlugSet.has(p.slug)
  ).length;

  // Build combined published/updated lists without duplicates
  const summaryBySlug = new Map<string, OverviewBlogSummaryItem>();
  for (const bp of builtInPosts) {
    summaryBySlug.set(bp.slug, {
      id: bp.slug,
      slug: bp.slug,
      title: bp.title,
      category: bp.category,
      status: 'published',
      source: 'built_in',
      author: bp.author,
      datePublished: bp.datePublished,
      dateModified: bp.dateModified,
      updatedAt: `${bp.dateModified}T00:00:00.000Z`,
    });
  }
  for (const cp of customPosts) {
    summaryBySlug.set(cp.slug, {
      id: cp.id,
      slug: cp.slug,
      title: cp.title,
      category: cp.category,
      status: cp.status,
      source: 'cms',
      author: cp.author,
      datePublished: cp.datePublished,
      dateModified: cp.dateModified,
      updatedAt: cp.updatedAt,
    });
  }

  const allSummaries = Array.from(summaryBySlug.values());
  const recentlyUpdated = [...allSummaries]
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, 6);

  const latestPublished = allSummaries
    .filter((item) => item.status === 'published')
    .sort((a, b) => b.datePublished.localeCompare(a.datePublished))
    .slice(0, 6);

  // Identify posts needing editorial or SEO attention (factual checks only)
  const needingAttention: OverviewContentAttentionItem[] = [];
  const checkCmsPost = (post: BlogArticleDoc) => {
    if (post.status === 'archived') return;
    if (post.status === 'draft') {
      const ageDays = Math.floor(
        (Date.now() - Date.parse(post.updatedAt || post.createdAt || new Date().toISOString())) /
          86400000
      );
      if (Number.isFinite(ageDays) && ageDays >= 7) {
        needingAttention.push({
          id: post.id,
          slug: post.slug,
          title: post.title,
          status: post.status,
          source: 'cms',
          issue: `Unpublished draft untouched for ${ageDays} days`,
          severity: 'info',
          updatedAt: post.updatedAt,
        });
      }
    }
    if (!post.excerpt && !post.description) {
      needingAttention.push({
        id: post.id,
        slug: post.slug,
        title: post.title,
        status: post.status,
        source: 'cms',
        issue: 'Missing excerpt and meta description',
        severity: 'warning',
        updatedAt: post.updatedAt,
      });
    } else if (post.description && post.description.length > SEO_DESCRIPTION_RECOMMENDED_MAX) {
      needingAttention.push({
        id: post.id,
        slug: post.slug,
        title: post.title,
        status: post.status,
        source: 'cms',
        issue: `Meta description exceeds ${SEO_DESCRIPTION_RECOMMENDED_MAX} chars (${post.description.length})`,
        severity: 'warning',
        updatedAt: post.updatedAt,
      });
    }
    if (post.metaTitle && post.metaTitle.length > SEO_TITLE_RECOMMENDED_MAX) {
      needingAttention.push({
        id: post.id,
        slug: post.slug,
        title: post.title,
        status: post.status,
        source: 'cms',
        issue: `SEO title exceeds ${SEO_TITLE_RECOMMENDED_MAX} chars (${post.metaTitle.length})`,
        severity: 'info',
        updatedAt: post.updatedAt,
      });
    }
    if (post.featuredImageUrl && !post.featuredImageAlt?.trim()) {
      needingAttention.push({
        id: post.id,
        slug: post.slug,
        title: post.title,
        status: post.status,
        source: 'cms',
        issue: 'Featured image is missing alt text',
        severity: 'warning',
        updatedAt: post.updatedAt,
      });
    }
  };
  customPosts.forEach(checkCmsPost);

  // Published service pages = 12 (Services Hub + 11 dedicated service pages)
  const publishedServicePages = Math.max(
    12,
    ws.services.filter((s) => s.visible !== false).length
  );

  const staticSitemapCount = countSitemapUrls(publicDir);
  const canonicalRoutesCount =
    staticSitemapCount > 0
      ? staticSitemapCount
      : CORE_PROTECTED_ROUTES.length + builtInPosts.length;
  const sitemapRoutesCount = canonicalRoutesCount + nonOverrideCustomPublished;

  let seoWarningsCount = 0;
  for (const override of ws.seoPages) {
    if (
      (override.metaTitle && override.metaTitle.length > SEO_TITLE_RECOMMENDED_MAX) ||
      (override.metaDescription &&
        override.metaDescription.length > SEO_DESCRIPTION_RECOMMENDED_MAX)
    ) {
      seoWarningsCount += 1;
    }
  }

  const gscStatusMessage =
    searchConsole.status === 'connected'
      ? `Connected to ${searchConsole.siteUrl || 'Search Console property'}.`
      : searchConsole.status === 'error'
        ? searchConsole.errorMessage || 'Search Console returned an error.'
        : searchConsole.setupHint || 'Google Search Console credentials are not configured.';

  const latestGsc = searchConsole.latestSnapshot ?? null;
  const gscTotals =
    searchConsole.status === 'connected' && latestGsc
      ? {
          clicks: latestGsc.currentRange.clicks,
          impressions: latestGsc.currentRange.impressions,
          ctr: latestGsc.currentRange.ctr,
          position: latestGsc.currentRange.position,
          dateRangeStart: latestGsc.currentRange.startDate ?? null,
          dateRangeEnd: latestGsc.currentRange.endDate ?? null,
        }
      : null;

  const topQueries =
    searchConsole.status === 'connected' && latestGsc
      ? latestGsc.topQueries.slice(0, 6).map((q) => ({
          query: q.key,
          clicks: q.clicks,
          impressions: q.impressions,
          ctr: q.ctr,
          position: q.position,
        }))
      : [];

  const hasFile = (name: string) => fs.existsSync(path.join(publicDir, name));
  const aioGeoAssets = {
    hasSitemapXml: hasFile('sitemap.xml'),
    hasRssXml: hasFile('rss.xml'),
    hasRobotsTxt: hasFile('robots.txt'),
    hasLlmsTxt: hasFile('llms.txt'),
    hasLlmsFullTxt: hasFile('llms-full.txt'),
  };

  // Reuse BI funnel/stage 1 for website visits without duplicating telemetry logic
  const visitsStage = businessReport.funnel.find((s) => s.id === 'visitors_views');
  const visitsAvailable = Boolean(visitsStage?.available && typeof visitsStage.value === 'number');
  const websiteVisitsValue = visitsAvailable ? (visitsStage?.value ?? null) : null;

  const uniqueEnquiries = findKpiValue(businessReport, 'unique_enquiries') ?? 0;
  const consultationBookings = findKpiValue(businessReport, 'consultation_bookings') ?? 0;
  const carebotEnquiries = findKpiValue(businessReport, 'carebot_enquiries') ?? 0;
  const conversionRatePercent = findKpiValue(businessReport, 'crm_conversion_rate');

  // Provider / integration config checks
  const supabaseConfigured = Boolean(
    (process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || '').trim() &&
      (process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY || '').trim()
  );
  const billingConfigured = Boolean((process.env.STRIPE_SECRET_KEY || '').trim());
  const missingConfig: string[] = [];
  if (backendHealth.provider.status === 'provider_config_required') {
    missingConfig.push('AI provider key (GEMINI_API_KEY) not configured for live AI analysis');
  }
  if (searchConsole.status === 'not_configured') {
    missingConfig.push('Google Search Console credentials not connected');
  }
  if (!supabaseConfigured) {
    missingConfig.push('External database (Supabase) not configured; using Express local JSON store');
  }
  if (!billingConfigured) {
    missingConfig.push('Payment provider (Stripe) not configured in Stage 2');
  }

  const checks: AdminOverviewPayload['healthOperations']['checks'] = [
    {
      id: 'express-backend',
      label: 'Express Admin Backend',
      status: backendHealth.backend.status === 'connected' ? 'operational' : 'unavailable',
      detail: backendHealth.backend.message,
    },
    {
      id: 'local-storage',
      label: 'Workspace & CMS Storage',
      status:
        cmsStorageStatus?.mode === 'unconfigured_production'
          ? 'unavailable'
          : cmsStorageStatus?.mode === 'supabase_postgres'
            ? 'operational'
            : backendHealth.storage.status === 'connected'
              ? 'attention'
              : 'unavailable',
      detail: cmsStorageStatus
        ? cmsStorageStatus.blockingReason || cmsStorageStatus.note
        : backendHealth.storage.status === 'connected'
          ? 'Development-only local JSON store active (server/.cache/admin-workspace.json).'
          : 'Workspace store reported an error.',
    },
    {
      id: 'ai-provider',
      label: 'AI Provider (Gemini)',
      status:
        backendHealth.provider.status === 'connected'
          ? 'operational'
          : backendHealth.provider.status === 'provider_config_required'
            ? 'not_configured'
            : 'attention',
      detail: backendHealth.provider.issue || 'AI synthesis endpoint ready.',
    },
    {
      id: 'search-console',
      label: 'Google Search Console',
      status:
        searchConsole.status === 'connected'
          ? 'operational'
          : searchConsole.status === 'not_configured'
            ? 'not_configured'
            : 'attention',
      detail: gscStatusMessage,
    },
    {
      id: 'seo-assets',
      label: 'Sitemap, RSS & AI Discovery Files',
      status:
        aioGeoAssets.hasSitemapXml && aioGeoAssets.hasRssXml && aioGeoAssets.hasLlmsTxt
          ? 'operational'
          : 'attention',
      detail: `sitemap.xml: ${aioGeoAssets.hasSitemapXml ? 'present' : 'missing'}, rss.xml: ${aioGeoAssets.hasRssXml ? 'present' : 'missing'}, llms.txt: ${aioGeoAssets.hasLlmsTxt ? 'present' : 'missing'}`,
    },
    {
      id: 'blog-scheduler',
      label: 'Scheduled Post Publishing',
      status: 'not_configured',
      detail: 'Disabled in local Stage 2 because no persistent background job queue is configured.',
    },
  ];

  const combinedAuditLogs = cmsStats
    ? [...cmsStats.recentAuditLogs, ...ws.auditLogs.filter((l) => !l.entity.toLowerCase().includes('blog'))]
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    : ws.auditLogs;

  const recentActivity: OverviewActivityItem[] = combinedAuditLogs
    .filter(isRelevantOverviewEntity)
    .slice(0, 14)
    .map((entry) => ({
      id: entry.id,
      action: entry.action,
      entity: entry.entity,
      summary: sanitizeAuditSummaryForOverview(entry),
      createdAt: entry.createdAt,
    }));

  const uploadedMediaCount = cmsStats ? cmsStats.uploadedMediaCount : listBlogMediaFiles().length;
  const resolvedPersistence: AdminOverviewPayload['persistence'] = cmsStorageStatus
    ? {
        mode: cmsStorageStatus.mode,
        label: cmsStorageStatus.label,
        databaseConfigured: cmsStorageStatus.databaseConfigured,
        mediaProvider: cmsStorageStatus.mediaProvider,
        mediaDurable: cmsStorageStatus.mediaDurable,
        durableAcrossRedeploys: cmsStorageStatus.durableAcrossRedeploys,
        writesAllowed: cmsStorageStatus.writesAllowed,
        scheduledPublishingSupported: cmsStorageStatus.scheduledPublishingSupported,
        missingEnvVars: cmsStorageStatus.missingEnvVars,
        blockingReason: cmsStorageStatus.blockingReason,
        backupCount: cmsStorageStatus.backupCount,
        lastBackupAt: cmsStorageStatus.lastBackupAt,
        note: cmsStorageStatus.note,
      }
    : {
        mode: 'local_dev_cache',
        label: 'Development-only local file storage (server/.cache/)',
        databaseConfigured: false,
        mediaProvider: 'local_dev_disk',
        mediaDurable: false,
        durableAcrossRedeploys: false,
        writesAllowed: true,
        scheduledPublishingSupported: false,
        missingEnvVars: ['SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY'],
        blockingReason: null,
        backupCount: 0,
        lastBackupAt: null,
        note: 'Content changes persist across requests on this running Node.js server. Static builds (GitHub Pages) and ephemeral container redeploys require a persistent database or mounted volume for durable production storage.',
      };

  return {
    generatedAtIso: new Date().toISOString(),
    period,
    privacyNotice:
      'Aggregated Command Centre report: customer names, email addresses, phone numbers, and private enquiry notes are excluded.',
    persistence: resolvedPersistence,
    performance: {
      period,
      dateWindowLabel: businessReport.periodLabel,
      websiteVisits: {
        value: websiteVisitsValue,
        status: visitsAvailable ? 'recorded' : 'unavailable',
        note: visitsStage?.note || 'No telemetry beacon views recorded yet.',
      },
      publishedBlogPosts: totalPublished,
      builtInBlogPosts: builtInPosts.length,
      customPublishedBlogPosts: nonOverrideCustomPublished,
      publishedServicePages,
      uniqueEnquiries,
      consultationBookings,
      carebotEnquiries,
      conversionRatePercent,
      previousPeriodAvailable: businessReport.comparisonAvailable,
    },
    business: businessReport,
    seoVisibility: {
      gscStatus: searchConsole.status,
      gscStatusMessage,
      gscPropertyUrl: searchConsole.siteUrl ?? null,
      gscLastSyncedIso: searchConsole.lastSyncedAtIso ?? null,
      gscMetricsAvailable: Boolean(gscTotals),
      gscTotals,
      topQueries,
      canonicalRoutesCount,
      sitemapRoutesCount,
      seoOverridesCount: ws.seoPages.length,
      seoWarningsCount,
      aioGeoAssets,
    },
    contentOverview: {
      totalPublished,
      builtInGuides: builtInPosts.length,
      customPublished: nonOverrideCustomPublished,
      drafts: drafts.length,
      archived: archived.length,
      builtInOverrides: builtInOverrides.length,
      uploadedMediaCount,
      recentlyUpdated,
      latestPublished,
      needingAttention: needingAttention.slice(0, 10),
    },
    healthOperations: {
      appVersion: readPackageVersion(),
      environment: process.env.NODE_ENV === 'production' ? 'production-local' : 'development',
      backendStatus: backendHealth.backend.status,
      authMode: backendHealth.auth.mode,
      storageStatus: backendHealth.storage.status,
      aiProviderStatus: backendHealth.provider.status,
      aiProviderIssue: backendHealth.provider.issue ?? null,
      gscStatus: searchConsole.status,
      supabaseConfigured,
      billingConfigured,
      publicDirReady: fs.existsSync(publicDir),
      recentErrorsCount: backendHealth.provider.issue ? 1 : 0,
      checks,
      missingConfig,
    },
    recentActivity,
  };
}
