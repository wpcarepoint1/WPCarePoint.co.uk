import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  BarChart3,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  ExternalLink,
  FileEdit,
  Globe,
  HardDrive,
  Layers,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  Server,
  Settings,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import {
  fetchAdminOverview,
  type AdminOverviewResponse,
  type AdminWorkspaceSnapshot,
} from '../../lib/adminService';
import { BLOG_POSTS } from '../../lib/blogContent';
import type { AiAdvisorStoreSnapshot } from '../../types/aiAdvisor';
import { BiHorizontalBarChart, BiTrendChart } from './BiGrowthCharts';

interface AdminOverviewTabProps {
  snapshot: AdminWorkspaceSnapshot;
  role: 'admin' | 'editor';
  seeding: boolean;
  loadingData: boolean;
  lastRefreshedAt: string | null;
  onSeedDefaults: () => void;
  onSelectTab: (tab: string) => void;
  authToken?: string | null;
  onCreateBlogPost?: () => void;
  advisorSnapshot?: AiAdvisorStoreSnapshot | null;
  advisorRunningAudit?: boolean;
  advisorScanningCompetitors?: boolean;
  advisorRunningUkResearch?: boolean;
  advisorBackendUnavailable?: boolean;
  onRunAdvisorAudit?: () => void;
  onScanCompetitors?: () => void;
  onRunUkResearch?: () => void;
}

type OverviewPeriod = 'today' | '7d' | '30d' | '90d' | 'all';

const PERIOD_OPTIONS: Array<{ value: OverviewPeriod; label: string }> = [
  { value: 'today', label: 'Today' },
  { value: '7d', label: '7 Days' },
  { value: '30d', label: '30 Days' },
  { value: '90d', label: '90 Days' },
  { value: 'all', label: 'All Time' },
];

function formatRelativeTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return iso;
  const diffMin = Math.floor((Date.now() - ms) / 60000);
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 30) return `${diffDay}d ago`;
  return iso.slice(0, 10);
}

function statusLabelAndStyle(status: 'operational' | 'attention' | 'not_configured' | 'unavailable'): {
  label: string;
  className: string;
} {
  switch (status) {
    case 'operational':
      return {
        label: 'Operational',
        className: 'text-[#0d653b] bg-[#ebf7f0] border-[#b7e2c8]',
      };
    case 'attention':
      return {
        label: 'Needs attention',
        className: 'text-[#92400e] bg-[#fef3c7] border-[#f5d08a]',
      };
    case 'not_configured':
      return {
        label: 'Not configured',
        className: 'text-[#57626c] bg-[#f2f5f7] border-[#d7e1e7]',
      };
    default:
      return {
        label: 'Unavailable',
        className: 'text-[#991b1b] bg-[#fee2e2] border-[#f4b4b4]',
      };
  }
}

export function AdminOverviewTab({
  snapshot,
  loadingData,
  lastRefreshedAt,
  onSelectTab,
  authToken,
  onCreateBlogPost,
  advisorBackendUnavailable = false,
}: AdminOverviewTabProps) {
  const [period, setPeriod] = useState<OverviewPeriod>('30d');
  const [overview, setOverview] = useState<AdminOverviewResponse | null>(null);
  const [overviewLoading, setOverviewLoading] = useState(false);
  const [overviewError, setOverviewError] = useState<string | null>(null);

  const loadOverview = useCallback(
    async (selectedPeriod: OverviewPeriod) => {
      if (!authToken) return;
      setOverviewLoading(true);
      setOverviewError(null);
      try {
        const data = await fetchAdminOverview(authToken, selectedPeriod);
        setOverview(data);
      } catch (err) {
        setOverviewError(
          err instanceof Error
            ? err.message
            : 'Unable to load live Overview metrics from the backend.'
        );
      } finally {
        setOverviewLoading(false);
      }
    },
    [authToken]
  );

  useEffect(() => {
    void loadOverview(period);
  }, [loadOverview, period]);

  // Accurate local fallback counts when backend Overview is unreachable (zero fabricated metrics)
  const localBuiltInCount = BLOG_POSTS.length;
  const localCustomPublished = snapshot.blogPosts.filter(
    (p) => p.status === 'published' && !BLOG_POSTS.some((b) => b.slug === p.slug)
  ).length;
  const localDraftCount = snapshot.blogPosts.filter((p) => p.status === 'draft').length;
  const localArchivedCount = snapshot.blogPosts.filter((p) => p.status === 'archived').length;

  const publishedTotal = overview?.contentOverview.totalPublished ?? localBuiltInCount + localCustomPublished;
  const draftsTotal = overview?.contentOverview.drafts ?? localDraftCount;
  const archivedTotal = overview?.contentOverview.archived ?? localArchivedCount;
  const servicePagesCount = overview?.performance.publishedServicePages ?? 12;

  const quickActions = [
    {
      id: 'create-blog',
      label: 'Create Blog Post',
      detail: 'Open WordPress-style editor',
      icon: Plus,
      primary: true,
      onClick: () => {
        if (onCreateBlogPost) {
          onCreateBlogPost();
        } else {
          onSelectTab('guides');
        }
      },
    },
    {
      id: 'manage-blogs',
      label: 'Manage All Blogs',
      detail: `${publishedTotal} published · ${draftsTotal} drafts`,
      icon: BookOpen,
      onClick: () => onSelectTab('guides'),
    },
    {
      id: 'view-site',
      label: 'View Website',
      detail: 'Open live homepage',
      icon: Globe,
      href: '/',
    },
    {
      id: 'view-services',
      label: 'View Services',
      detail: 'Open /services/ hub',
      icon: Layers,
      href: '/services/',
    },
    {
      id: 'view-enquiries',
      label: 'View Enquiries',
      detail: `${snapshot.leads.length} CRM records`,
      icon: Users,
      onClick: () => onSelectTab('leads'),
    },
    {
      id: 'view-consultations',
      label: 'Consultations',
      detail: `${snapshot.appointments.length} bookings`,
      icon: CalendarClock,
      onClick: () => onSelectTab('appointments'),
    },
    {
      id: 'open-seo',
      label: 'SEO Workspace',
      detail: `${snapshot.seoPages.length} custom overrides`,
      icon: Search,
      onClick: () => onSelectTab('seo'),
    },
    {
      id: 'open-bi',
      label: 'Business Intelligence',
      detail: 'Full attribution & CSV export',
      icon: BarChart3,
      onClick: () => onSelectTab('bi'),
    },
    {
      id: 'open-settings',
      label: 'System Settings',
      detail: 'Password, health & backups',
      icon: Settings,
      onClick: () => onSelectTab('system'),
    },
  ];

  const sourceChartItems = (overview?.business.acquisitionSources ?? []).slice(0, 6).map((row) => ({
    key: row.category,
    label: row.label,
    value: row.enquiries,
    sublabel: `${row.sharePct}%`,
    secondaryLabel: `${row.consultations} consultations · ${row.wonLeads} won`,
  }));

  const serviceChartItems = (overview?.business.servicePerformance ?? []).slice(0, 6).map((row) => ({
    key: row.serviceKey,
    label: row.serviceLabel,
    value: row.totalEnquiries,
    sublabel: row.bookingRatePct !== null ? `${row.bookingRatePct}% booked` : undefined,
    secondaryLabel: `${row.crmLeads} CRM · ${row.consultations} bookings · ${row.carebotEnquiries} CareBot`,
  }));

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between border-b border-[#dde6eb] pb-5">
        <div className="space-y-1">
          <p className="text-[11px] font-mono font-semibold uppercase tracking-[0.12em] text-[#00749c]">
            Website Report &amp; Operations Command Centre
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#003b4f]">
            Overview
          </h2>
          <p className="text-sm text-[#57626c]">
            Evidence-based summary across website content, business enquiries, search visibility, and backend operations. Zero customer PII is included in aggregated reports.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div
            role="group"
            aria-label="Reporting period"
            className="inline-flex rounded-lg border border-[#d7e1e7] bg-white p-0.5"
          >
            {PERIOD_OPTIONS.map((opt) => {
              const active = period === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setPeriod(opt.value)}
                  className={`min-h-[34px] rounded-md px-2.5 text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] ${
                    active
                      ? 'bg-[#003b4f] text-white'
                      : 'text-[#57626c] hover:text-[#003b4f] hover:bg-[#f2f6f8]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => void loadOverview(period)}
            disabled={overviewLoading || loadingData}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#d7e1e7] bg-white px-3 text-xs font-semibold text-[#003b4f] hover:border-[#00749c] hover:text-[#00749c] disabled:opacity-60 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]"
          >
            {overviewLoading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Persistence & Error Notices */}
      {(overviewError || advisorBackendUnavailable) && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-[#f5d08a] bg-[#fffbeb] px-4 py-3 text-xs text-[#92400e]"
        >
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-0.5">
            <p className="font-semibold">Live backend Overview metrics unavailable</p>
            <p>
              {overviewError ||
                'Running without a live Express backend. Showing local workspace content counts only; traffic, GSC, and BI reports require the running Node.js server.'}
            </p>
          </div>
        </div>
      )}

      {overview && (
        <div
          className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-4 py-2.5 text-xs ${
            overview.persistence.mode === 'unconfigured_production'
              ? 'border-[#f4b4b4] bg-[#fef2f2] text-[#991b1b]'
              : overview.persistence.durableAcrossRedeploys
                ? 'border-[#b7e2c8] bg-[#f1faf5] text-[#0d653b]'
                : 'border-[#dde6eb] bg-[#f7f9fa] text-[#57626c]'
          }`}
        >
          <span className="inline-flex items-center gap-2">
            <HardDrive className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>
              <strong className="font-semibold text-[#003b4f]">Storage:</strong>{' '}
              {overview.persistence.label}
              {overview.persistence.durableAcrossRedeploys
                ? ' — durable PostgreSQL & private media storage active.'
                : overview.persistence.mode === 'unconfigured_production'
                  ? ' — production writes blocked until SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are set.'
                  : ' — development-only local persistence (NOT durable across static hosting or ephemeral redeploys).'}
              {overview.persistence.backupCount > 0 && overview.persistence.lastBackupAt
                ? ` · Last backup ${overview.persistence.lastBackupAt.slice(0, 10)}`
                : ''}
            </span>
          </span>
          <span className="font-mono text-[11px] tabular-nums">
            Updated {formatRelativeTime(overview.generatedAtIso || lastRefreshedAt)}
          </span>
        </div>
      )}

      {/* A. Website Performance Summary */}
      <section aria-labelledby="overview-perf-heading" className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 id="overview-perf-heading" className="text-sm font-semibold text-[#003b4f]">
            Website Performance Summary
          </h3>
          <span className="text-xs text-[#57626c]">
            {overview?.performance.dateWindowLabel || `Period: ${period}`}
          </span>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
          {[
            {
              label: 'Website Visits',
              value:
                overview?.performance.websiteVisits.status === 'recorded' &&
                overview.performance.websiteVisits.value !== null
                  ? overview.performance.websiteVisits.value.toLocaleString('en-GB')
                  : 'Unavailable',
              sub:
                overview?.performance.websiteVisits.status === 'recorded'
                  ? 'Recorded telemetry views'
                  : 'No analytics beacon connected',
            },
            {
              label: 'Published Blogs',
              value: String(publishedTotal),
              sub: `${overview?.contentOverview.builtInGuides ?? localBuiltInCount} built-in · ${overview?.contentOverview.customPublished ?? localCustomPublished} CMS`,
            },
            {
              label: 'Service Pages',
              value: String(servicePagesCount),
              sub: 'Hub + 11 dedicated pages',
            },
            {
              label: 'Unique Enquiries',
              value: overview ? String(overview.performance.uniqueEnquiries) : 'Unavailable',
              sub: overview ? 'Deduplicated across sources' : 'Requires live backend',
            },
            {
              label: 'Consultations',
              value: overview ? String(overview.performance.consultationBookings) : 'Unavailable',
              sub: overview ? `${overview.performance.carebotEnquiries} CareBot enquiries` : 'Requires live backend',
            },
            {
              label: 'Lead → Won Rate',
              value:
                overview && overview.performance.conversionRatePercent !== null
                  ? `${overview.performance.conversionRatePercent}%`
                  : overview
                    ? '0%'
                    : 'Unavailable',
              sub: overview
                ? overview.performance.previousPeriodAvailable
                  ? 'Period comparison active'
                  : 'Limited prior history'
                : 'Requires live backend',
            },
          ].map((kpi) => (
            <div
              key={kpi.label}
              className="rounded-xl border border-[#dde6eb] bg-white p-4 flex flex-col justify-between gap-1.5"
            >
              <span className="text-[11px] font-medium text-[#57626c]">{kpi.label}</span>
              <span className="font-display text-2xl font-semibold tracking-tight text-[#003b4f] tabular-nums">
                {kpi.value}
              </span>
              <span className="text-[11px] text-[#57626c] leading-snug">{kpi.sub}</span>
            </div>
          ))}
        </div>
      </section>

      {/* F. Quick Actions */}
      <section aria-labelledby="overview-actions-heading" className="space-y-3">
        <h3 id="overview-actions-heading" className="text-sm font-semibold text-[#003b4f]">
          Quick Actions
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {quickActions.map((action) => {
            const Icon = action.icon;
            const sharedClass = action.primary
              ? 'flex items-center justify-between gap-3 rounded-xl border border-[#00749c] bg-[#00749c] hover:bg-[#003b4f] hover:border-[#003b4f] px-4 py-3 text-left text-white transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00b2d4] focus-visible:ring-offset-2'
              : 'flex items-center justify-between gap-3 rounded-xl border border-[#dde6eb] bg-white hover:border-[#00749c] px-4 py-3 text-left text-[#003b4f] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]';
            const inner = (
              <>
                <span className="flex items-center gap-3 min-w-0">
                  <Icon
                    className={`h-4 w-4 shrink-0 ${action.primary ? 'text-white' : 'text-[#00749c]'}`}
                    aria-hidden="true"
                  />
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold truncate">{action.label}</span>
                    <span
                      className={`block text-[11px] truncate ${
                        action.primary ? 'text-white/85' : 'text-[#57626c]'
                      }`}
                    >
                      {action.detail}
                    </span>
                  </span>
                </span>
                {action.href ? (
                  <ExternalLink
                    className={`h-3.5 w-3.5 shrink-0 ${action.primary ? 'text-white/80' : 'text-[#57626c]'}`}
                    aria-hidden="true"
                  />
                ) : (
                  <ArrowRight
                    className={`h-3.5 w-3.5 shrink-0 ${action.primary ? 'text-white/80' : 'text-[#57626c]'}`}
                    aria-hidden="true"
                  />
                )}
              </>
            );
            if (action.href) {
              return (
                <a
                  key={action.id}
                  href={action.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={sharedClass}
                >
                  {inner}
                </a>
              );
            }
            return (
              <button key={action.id} type="button" onClick={action.onClick} className={sharedClass}>
                {inner}
              </button>
            );
          })}
        </div>
      </section>

      {/* B. Leads & Business Activity (reusing BI API data directly — zero PII) */}
      <section aria-labelledby="overview-bi-heading" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 id="overview-bi-heading" className="text-sm font-semibold text-[#003b4f]">
              Leads &amp; Business Activity
            </h3>
            <p className="text-xs text-[#57626c]">
              Powered directly by the Business Intelligence engine (deduplicated counts, no personal contact details).
            </p>
          </div>
          <button
            type="button"
            onClick={() => onSelectTab('bi')}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#00749c] hover:text-[#003b4f] underline underline-offset-4 cursor-pointer"
          >
            <span>Open Full BI &amp; Export</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        {overviewLoading && !overview ? (
          <div className="rounded-xl border border-[#dde6eb] bg-white p-8 flex items-center justify-center gap-2 text-xs text-[#57626c]">
            <Loader2 className="h-4 w-4 animate-spin text-[#00749c]" aria-hidden="true" />
            <span>Loading aggregated business activity…</span>
          </div>
        ) : overview ? (
          <div className="space-y-4">
            <BiTrendChart
              title="Enquiry & Consultation Trend"
              subtitle={overview.business.periodLabel}
              buckets={overview.business.trend}
              granularity={overview.business.granularity}
            />
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <BiHorizontalBarChart
                title="Enquiries by Source"
                subtitle="Verified acquisition channels & attribution"
                items={sourceChartItems}
                primaryLabel="enquiries"
                accentColor="#00749c"
              />
              <BiHorizontalBarChart
                title="Most-Requested Services"
                subtitle="CRM enquiries, consultations & CareBot interest"
                items={serviceChartItems}
                primaryLabel="enquiries"
                accentColor="#003b4f"
              />
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-[#cfdbe2] bg-white p-6 text-center text-xs text-[#57626c]">
            Aggregated business analytics require the running Express backend.
          </div>
        )}
      </section>

      {/* C. SEO & Search Visibility + D. Content & Blog Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* C. SEO & Search Visibility */}
        <section
          aria-labelledby="overview-seo-heading"
          className="lg:col-span-6 rounded-xl border border-[#dde6eb] bg-white p-5 space-y-4"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 id="overview-seo-heading" className="text-sm font-semibold text-[#003b4f]">
                SEO &amp; Search Visibility
              </h3>
              <p className="text-xs text-[#57626c]">
                Real Search Console status, sitemap coverage, and AI discovery files.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onSelectTab('seo')}
              className="text-xs font-semibold text-[#00749c] hover:text-[#003b4f] underline underline-offset-4 cursor-pointer shrink-0"
            >
              Open SEO
            </button>
          </div>

          {overview ? (
            <>
              <div className="grid grid-cols-3 gap-2.5 text-center">
                <div className="rounded-lg border border-[#e6edf1] bg-[#f7f9fa] p-3">
                  <p className="text-[11px] text-[#57626c]">Sitemap URLs</p>
                  <p className="text-lg font-semibold text-[#003b4f] tabular-nums">
                    {overview.seoVisibility.sitemapRoutesCount}
                  </p>
                </div>
                <div className="rounded-lg border border-[#e6edf1] bg-[#f7f9fa] p-3">
                  <p className="text-[11px] text-[#57626c]">SEO Overrides</p>
                  <p className="text-lg font-semibold text-[#003b4f] tabular-nums">
                    {overview.seoVisibility.seoOverridesCount}
                  </p>
                </div>
                <div className="rounded-lg border border-[#e6edf1] bg-[#f7f9fa] p-3">
                  <p className="text-[11px] text-[#57626c]">Meta Warnings</p>
                  <p className="text-lg font-semibold text-[#003b4f] tabular-nums">
                    {overview.seoVisibility.seoWarningsCount}
                  </p>
                </div>
              </div>

              <div className="rounded-lg border border-[#e6edf1] bg-[#f7f9fa] p-3.5 space-y-2 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-[#003b4f]">Google Search Console</span>
                  <span
                    className={`rounded border px-2 py-0.5 text-[11px] font-semibold ${
                      overview.seoVisibility.gscStatus === 'connected'
                        ? 'text-[#0d653b] bg-[#ebf7f0] border-[#b7e2c8]'
                        : overview.seoVisibility.gscStatus === 'error'
                          ? 'text-[#991b1b] bg-[#fee2e2] border-[#f4b4b4]'
                          : 'text-[#57626c] bg-white border-[#d7e1e7]'
                    }`}
                  >
                    {overview.seoVisibility.gscStatus === 'connected'
                      ? 'Connected'
                      : overview.seoVisibility.gscStatus === 'error'
                        ? 'Error'
                        : 'Not configured'}
                  </span>
                </div>
                <p className="text-[#57626c] leading-relaxed">
                  {overview.seoVisibility.gscStatusMessage}
                </p>

                {overview.seoVisibility.gscTotals && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-[#dde6eb] tabular-nums">
                    <div>
                      <span className="text-[11px] text-[#57626c] block">Clicks</span>
                      <strong className="text-sm text-[#003b4f]">
                        {overview.seoVisibility.gscTotals.clicks.toLocaleString('en-GB')}
                      </strong>
                    </div>
                    <div>
                      <span className="text-[11px] text-[#57626c] block">Impressions</span>
                      <strong className="text-sm text-[#003b4f]">
                        {overview.seoVisibility.gscTotals.impressions.toLocaleString('en-GB')}
                      </strong>
                    </div>
                    <div>
                      <span className="text-[11px] text-[#57626c] block">CTR</span>
                      <strong className="text-sm text-[#003b4f]">
                        {overview.seoVisibility.gscTotals.ctr}%
                      </strong>
                    </div>
                    <div>
                      <span className="text-[11px] text-[#57626c] block">Avg Position</span>
                      <strong className="text-sm text-[#003b4f]">
                        {overview.seoVisibility.gscTotals.position}
                      </strong>
                    </div>
                  </div>
                )}

                {overview.seoVisibility.topQueries.length > 0 && (
                  <div className="pt-2 border-t border-[#dde6eb] space-y-1">
                    <p className="text-[11px] font-semibold text-[#003b4f]">Top Recorded Queries</p>
                    <ul className="divide-y divide-[#e6edf1]">
                      {overview.seoVisibility.topQueries.map((q) => (
                        <li
                          key={q.query}
                          className="py-1 flex items-center justify-between gap-2 text-[11px]"
                        >
                          <span className="text-[#2e2e2e] truncate">{q.query}</span>
                          <span className="shrink-0 font-mono text-[#57626c] tabular-nums">
                            {q.clicks} clicks · #{q.position}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <p className="text-[11px] font-semibold text-[#003b4f] inline-flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-[#00749c]" aria-hidden="true" />
                  <span>Discovery &amp; AIO/GEO Readiness Files</span>
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px]">
                  {[
                    { name: 'sitemap.xml', ok: overview.seoVisibility.aioGeoAssets.hasSitemapXml },
                    { name: 'rss.xml', ok: overview.seoVisibility.aioGeoAssets.hasRssXml },
                    { name: 'robots.txt', ok: overview.seoVisibility.aioGeoAssets.hasRobotsTxt },
                    { name: 'llms.txt', ok: overview.seoVisibility.aioGeoAssets.hasLlmsTxt },
                    { name: 'llms-full.txt', ok: overview.seoVisibility.aioGeoAssets.hasLlmsFullTxt },
                  ].map((f) => (
                    <div
                      key={f.name}
                      className="flex items-center justify-between gap-2 rounded-lg border border-[#e6edf1] px-2.5 py-1.5"
                    >
                      <span className="font-mono text-[#003b4f]">{f.name}</span>
                      <span className={f.ok ? 'text-[#0d653b] font-semibold' : 'text-[#991b1b] font-semibold'}>
                        {f.ok ? 'Present' : 'Missing'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <p className="text-xs text-[#57626c]">
              Search Console and discovery-file checks load when connected to the Express backend.
            </p>
          )}
        </section>

        {/* D. Content & Blog Overview */}
        <section
          aria-labelledby="overview-content-heading"
          className="lg:col-span-6 rounded-xl border border-[#dde6eb] bg-white p-5 space-y-4"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 id="overview-content-heading" className="text-sm font-semibold text-[#003b4f]">
                Content &amp; Blog Overview
              </h3>
              <p className="text-xs text-[#57626c]">
                Combined view of built-in Markdown guides and CMS-managed posts.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onSelectTab('guides')}
              className="text-xs font-semibold text-[#00749c] hover:text-[#003b4f] underline underline-offset-4 cursor-pointer shrink-0"
            >
              Manage Blogs
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
            <div className="rounded-lg border border-[#e6edf1] bg-[#f7f9fa] p-3">
              <p className="text-[11px] text-[#57626c]">Published</p>
              <p className="text-lg font-semibold text-[#003b4f] tabular-nums">{publishedTotal}</p>
            </div>
            <div className="rounded-lg border border-[#e6edf1] bg-[#f7f9fa] p-3">
              <p className="text-[11px] text-[#57626c]">Drafts</p>
              <p className="text-lg font-semibold text-[#003b4f] tabular-nums">{draftsTotal}</p>
            </div>
            <div className="rounded-lg border border-[#e6edf1] bg-[#f7f9fa] p-3">
              <p className="text-[11px] text-[#57626c]">Archived</p>
              <p className="text-lg font-semibold text-[#003b4f] tabular-nums">{archivedTotal}</p>
            </div>
            <div className="rounded-lg border border-[#e6edf1] bg-[#f7f9fa] p-3">
              <p className="text-[11px] text-[#57626c]">Media Files</p>
              <p className="text-lg font-semibold text-[#003b4f] tabular-nums">
                {overview?.contentOverview.uploadedMediaCount ?? 0}
              </p>
            </div>
          </div>

          {overview && overview.contentOverview.needingAttention.length > 0 && (
            <div className="rounded-lg border border-[#f5d08a] bg-[#fffbeb] p-3 space-y-1.5">
              <p className="text-xs font-semibold text-[#92400e] flex items-center gap-1.5">
                <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Content needing attention ({overview.contentOverview.needingAttention.length})</span>
              </p>
              <ul className="space-y-1 text-[11px] text-[#78350f]">
                {overview.contentOverview.needingAttention.slice(0, 4).map((item) => (
                  <li key={`${item.id}-${item.issue}`} className="flex items-start justify-between gap-2">
                    <span className="min-w-0 truncate">
                      <strong className="font-semibold">{item.title}:</strong> {item.issue}
                    </span>
                    <button
                      type="button"
                      onClick={() => onSelectTab('guides')}
                      className="shrink-0 font-semibold underline cursor-pointer"
                    >
                      Review
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="space-y-2">
            <p className="text-xs font-semibold text-[#003b4f] flex items-center gap-1.5">
              <FileEdit className="h-3.5 w-3.5 text-[#00749c]" aria-hidden="true" />
              <span>Recently Updated Posts</span>
            </p>
            <ul className="divide-y divide-[#edf2f5] border border-[#e6edf1] rounded-lg">
              {(overview?.contentOverview.recentlyUpdated ?? BLOG_POSTS.slice(0, 5).map((p) => ({
                id: p.slug,
                slug: p.slug,
                title: p.title,
                category: p.category,
                status: 'published' as const,
                source: 'built_in' as const,
                author: p.author,
                datePublished: p.datePublished,
                dateModified: p.dateModified,
                updatedAt: `${p.dateModified}T00:00:00.000Z`,
              }))).slice(0, 5).map((post) => (
                <li
                  key={post.slug}
                  className="px-3 py-2 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-[#003b4f] truncate">{post.title}</p>
                    <p className="text-[11px] text-[#57626c] font-mono truncate">
                      /blog/{post.slug}/ · {post.source === 'built_in' ? 'Built-in' : 'CMS'}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <span
                      className={`inline-block text-[11px] font-semibold capitalize ${
                        post.status === 'published'
                          ? 'text-[#0d653b]'
                          : post.status === 'draft'
                            ? 'text-[#92400e]'
                            : 'text-[#57626c]'
                      }`}
                    >
                      {post.status}
                    </span>
                    <span className="block text-[11px] text-[#57626c] tabular-nums">
                      {post.dateModified}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>

      {/* E. Website Health & Operations + G. Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* E. Health & Operations */}
        <section
          aria-labelledby="overview-health-heading"
          className="lg:col-span-7 rounded-xl border border-[#dde6eb] bg-white p-5 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 id="overview-health-heading" className="text-sm font-semibold text-[#003b4f] flex items-center gap-1.5">
                <Server className="h-4 w-4 text-[#00749c]" aria-hidden="true" />
                <span>Website Health &amp; Operations</span>
              </h3>
              <p className="text-xs text-[#57626c]">
                Real runtime checks for backend services, storage, providers, and configuration.
              </p>
            </div>
            {overview && (
              <span className="font-mono text-[11px] text-[#57626c] tabular-nums">
                v{overview.healthOperations.appVersion} · {overview.healthOperations.environment}
              </span>
            )}
          </div>

          {overview ? (
            <>
              <div className="divide-y divide-[#edf2f5] border border-[#e6edf1] rounded-lg">
                {overview.healthOperations.checks.map((chk) => {
                  const st = statusLabelAndStyle(chk.status);
                  return (
                    <div
                      key={chk.id}
                      className="px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#003b4f]">{chk.label}</p>
                        <p className="text-[11px] text-[#57626c] leading-snug">{chk.detail}</p>
                      </div>
                      <span
                        className={`self-start sm:self-center shrink-0 rounded border px-2 py-0.5 text-[11px] font-semibold ${st.className}`}
                      >
                        {st.label}
                      </span>
                    </div>
                  );
                })}
              </div>

              {overview.healthOperations.missingConfig.length > 0 && (
                <div className="rounded-lg border border-[#e6edf1] bg-[#f7f9fa] p-3 space-y-1">
                  <p className="text-[11px] font-semibold text-[#003b4f] flex items-center gap-1.5">
                    <ShieldCheck className="h-3.5 w-3.5 text-[#00749c]" aria-hidden="true" />
                    <span>Optional Integrations Not Configured</span>
                  </p>
                  <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-[#57626c]">
                    {overview.healthOperations.missingConfig.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          ) : (
            <div className="rounded-lg border border-dashed border-[#cfdbe2] p-5 text-xs text-[#57626c]">
              Health diagnostics load from the Express backend (<code className="font-mono">/api/admin/overview</code>).
            </div>
          )}
        </section>

        {/* G. Recent Activity */}
        <section
          aria-labelledby="overview-activity-heading"
          className="lg:col-span-5 rounded-xl border border-[#dde6eb] bg-white p-5 space-y-4"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 id="overview-activity-heading" className="text-sm font-semibold text-[#003b4f] flex items-center gap-1.5">
                <ClipboardList className="h-4 w-4 text-[#00749c]" aria-hidden="true" />
                <span>Recent Activity</span>
              </h3>
              <p className="text-xs text-[#57626c]">
                Chronological recorded admin and content events (PII redacted).
              </p>
            </div>
            <button
              type="button"
              onClick={() => onSelectTab('audit')}
              className="text-xs font-semibold text-[#00749c] hover:text-[#003b4f] underline underline-offset-4 cursor-pointer shrink-0"
            >
              Audit Log
            </button>
          </div>

          {overview && overview.recentActivity.length > 0 ? (
            <ol className="divide-y divide-[#edf2f5] border border-[#e6edf1] rounded-lg max-h-[340px] overflow-y-auto">
              {overview.recentActivity.map((event) => (
                <li key={event.id} className="px-3.5 py-2.5 flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-xs text-[#003b4f] font-medium leading-snug">
                      {event.summary}
                    </p>
                    <p className="text-[11px] font-mono text-[#57626c]">
                      {event.action} · {event.entity}
                    </p>
                  </div>
                  <span className="shrink-0 text-[11px] text-[#57626c] tabular-nums">
                    {formatRelativeTime(event.createdAt)}
                  </span>
                </li>
              ))}
            </ol>
          ) : (
            <div className="rounded-lg border border-dashed border-[#cfdbe2] bg-[#f7f9fa] p-6 text-center space-y-1">
              <CheckCircle2 className="h-5 w-5 text-[#00749c] mx-auto" aria-hidden="true" />
              <p className="text-xs font-medium text-[#003b4f]">No recorded events yet</p>
              <p className="text-[11px] text-[#57626c]">
                Creating, editing, publishing, or updating content will appear here automatically.
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
