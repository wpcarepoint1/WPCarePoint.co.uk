import {
  Activity,
  ArrowRight,
  BookOpen,
  Bot,
  Calendar,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Database,
  Globe,
  Inbox,
  Layers,
  Loader2,
  MapPin,
  Plus,
  Radar,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { BLOG_POSTS, BUILTIN_BLOG_SLUGS } from '../../lib/blogContent';
import { evaluateSeoCatalogHealth } from '../../lib/seoRegistry';
import {
  LEAD_STATUSES,
  LEAD_STATUS_META,
  type AdminRole,
} from '../../lib/adminTypes';
import type { AdminWorkspaceSnapshot } from '../../lib/adminService';
import type { AiAdvisorStoreSnapshot } from '../../types/aiAdvisor';

export interface OverviewTabProps {
  snapshot: AdminWorkspaceSnapshot;
  role: AdminRole;
  seeding: boolean;
  loadingData?: boolean;
  lastRefreshedAt: string | null;
  onSeedDefaults: () => void;
  onSelectTab: (tab: string) => void;
  advisorSnapshot?: AiAdvisorStoreSnapshot | null;
  advisorRunningAudit?: boolean;
  advisorScanningCompetitors?: boolean;
  advisorRunningUkResearch?: boolean;
  advisorBackendUnavailable?: boolean;
  onRunAdvisorAudit?: () => void;
  onScanCompetitors?: () => void;
  onRunUkResearch?: () => void;
}

export function AdminOverviewTab({
  snapshot,
  role,
  seeding,
  loadingData = false,
  lastRefreshedAt,
  onSeedDefaults,
  onSelectTab,
  advisorSnapshot = null,
  advisorRunningAudit = false,
  advisorScanningCompetitors = false,
  advisorRunningUkResearch = false,
  advisorBackendUnavailable = false,
  onRunAdvisorAudit,
  onScanCompetitors,
  onRunUkResearch,
}: OverviewTabProps) {
  const isAdmin = role === 'admin';
  const isUnseeded =
    !snapshot.siteSettings &&
    snapshot.services.length === 0 &&
    snapshot.carePlans.length === 0 &&
    snapshot.faqs.length === 0;

  const todayIso = new Date().toISOString().slice(0, 10);
  const newLeadCount = snapshot.leads.filter((l) => l.status === 'new').length;
  const openLeadCount = snapshot.leads.filter(
    (l) => l.status === 'new' || l.status === 'qualified' || l.status === 'proposal'
  ).length;
  const dueLeadCount = snapshot.leads.filter(
    (l) =>
      Boolean(l.followUpDate) &&
      l.followUpDate! <= todayIso &&
      l.status !== 'won' &&
      l.status !== 'archived'
  ).length;

  const customPublishedGuides = snapshot.blogPosts.filter(
    (b) => b.status === 'published' && !BUILTIN_BLOG_SLUGS.has(b.slug)
  ).length;
  const draftGuidesCount = snapshot.blogPosts.filter(
    (b) => b.status === 'draft'
  ).length;
  const publishedGuidesTotal = BLOG_POSTS.length + customPublishedGuides;

  const seoAudit = evaluateSeoCatalogHealth(snapshot.seoPages);
  const seoTotalRoutes = seoAudit.entries.length;
  const seoCustomisedCount = seoAudit.entries.filter((e) => Boolean(e.override)).length;
  const seoWarningCount = seoAudit.warningCount;

  const kpis = isAdmin
    ? [
        {
          label: 'Client Enquiries',
          value: snapshot.leads.length,
          sub:
            dueLeadCount > 0
              ? `${dueLeadCount} follow-up due · ${openLeadCount} open`
              : `${newLeadCount} new · ${openLeadCount} active pipeline`,
          icon: Inbox,
          tab: 'leads',
        },
        {
          label: 'Services & Plans',
          value: snapshot.services.length + snapshot.carePlans.length,
          sub: `${snapshot.services.filter((s) => s.visible).length} services · ${snapshot.carePlans.length} plans · ${snapshot.faqs.length} FAQs`,
          icon: Layers,
          tab: 'services',
        },
        {
          label: 'Blog & Guides',
          value: publishedGuidesTotal,
          sub:
            draftGuidesCount > 0
              ? `${publishedGuidesTotal} live · ${draftGuidesCount} CMS drafts`
              : `${BLOG_POSTS.length} built-in · ${customPublishedGuides} custom`,
          icon: BookOpen,
          tab: 'guides',
        },
        {
          label: 'SEO Route Health',
          value: `${seoTotalRoutes - seoWarningCount}/${seoTotalRoutes}`,
          sub:
            seoWarningCount > 0
              ? `${seoWarningCount} route warnings · ${seoCustomisedCount} custom`
              : `${seoCustomisedCount} customised · All clean`,
          icon: Search,
          tab: 'seo',
        },
      ]
    : [
        {
          label: 'Core Services',
          value: snapshot.services.length,
          sub: `${snapshot.services.filter((s) => s.visible).length} visible on site`,
          icon: Layers,
          tab: 'services',
        },
        {
          label: 'Care Plans & FAQs',
          value: snapshot.carePlans.length + snapshot.faqs.length,
          sub: `${snapshot.carePlans.length} plans · ${snapshot.faqs.length} FAQs`,
          icon: ShieldCheck,
          tab: 'carePlans',
        },
        {
          label: 'Blog & Guides',
          value: publishedGuidesTotal,
          sub:
            draftGuidesCount > 0
              ? `${publishedGuidesTotal} live · ${draftGuidesCount} drafts`
              : `${BLOG_POSTS.length} UK guides live`,
          icon: BookOpen,
          tab: 'guides',
        },
        {
          label: 'SEO Route Health',
          value: `${seoTotalRoutes - seoWarningCount}/${seoTotalRoutes}`,
          sub:
            seoWarningCount > 0
              ? `${seoWarningCount} route warnings`
              : `${seoCustomisedCount} customised · All clean`,
          icon: Search,
          tab: 'seo',
        },
      ];

  const leadCounts = LEAD_STATUSES.map((st) => ({
    status: st,
    count: snapshot.leads.filter((l) => l.status === st).length,
    meta: LEAD_STATUS_META[st],
  }));

  const totalLeads = snapshot.leads.length || 1;
  const recentLeads = snapshot.leads.slice(0, 4);

  return (
    <div className="space-y-6">
      {/* Quick Actions & Status Strip */}
      <div className="rounded-2xl border border-[#dde6eb] bg-white p-4 sm:p-5 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold uppercase tracking-[0.12em] text-[#0d653b]">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              Admin Backend Connected
            </span>
            {loadingData && (
              <span className="inline-flex items-center gap-1 text-xs font-mono text-[#00749c]">
                <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                Syncing…
              </span>
            )}
            {lastRefreshedAt && !loadingData && (
              <span className="text-xs font-mono text-[#57626c] tabular-nums">
                · Synced {new Date(lastRefreshedAt).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}
              </span>
            )}
          </div>
          <p className="text-sm text-[#2e2e2e]">
            Manage live wpcarepoint.co.uk content, 31-route SEO metadata, appointments, blog guides, enquiries, CareBot UK, and admin password security.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {isAdmin && (
            <button
              type="button"
              onClick={() => onSelectTab('appointments')}
              className="inline-flex items-center gap-1.5 min-h-[38px] rounded-xl bg-[#003b4f] hover:bg-[#00749c] text-white px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer"
            >
              <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Appointments ({snapshot.appointments.length})</span>
            </button>
          )}
          {isAdmin && (
            <button
              type="button"
              onClick={() => onSelectTab('leads')}
              className="inline-flex items-center gap-1.5 min-h-[38px] rounded-xl bg-[#00749c] hover:bg-[#003b4f] text-white px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Leads CRM</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onSelectTab('seo')}
            className="inline-flex items-center gap-1.5 min-h-[38px] rounded-xl border border-[#ccd9e0] bg-white hover:border-[#00749c] text-[#003b4f] px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer"
          >
            <Search className="h-3.5 w-3.5 text-[#00749c]" aria-hidden="true" />
            <span>SEO &amp; Metadata</span>
          </button>
          <button
            type="button"
            onClick={() => onSelectTab('seo-analyzer')}
            className="inline-flex items-center gap-1.5 min-h-[38px] rounded-xl border border-[#ccd9e0] bg-white hover:border-[#00749c] text-[#003b4f] px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#00749c]" aria-hidden="true" />
            <span>Service Meta Analyzer</span>
          </button>
          <button
            type="button"
            onClick={() => onSelectTab('seo-cwv-audit')}
            className="inline-flex items-center gap-1.5 min-h-[38px] rounded-xl border border-[#00749c] bg-[#e6f5fa] hover:bg-[#d7eff7] text-[#003b4f] px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer"
          >
            <Activity className="h-3.5 w-3.5 text-[#00749c]" aria-hidden="true" />
            <span>CWV &amp; SEO Audit</span>
          </button>
          <button
            type="button"
            onClick={() => onSelectTab('guides')}
            className="inline-flex items-center gap-1.5 min-h-[38px] rounded-xl border border-[#ccd9e0] bg-white hover:border-[#00749c] text-[#003b4f] px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer"
          >
            <BookOpen className="h-3.5 w-3.5 text-[#00749c]" aria-hidden="true" />
            <span>Blog &amp; Guides</span>
          </button>
          <button
            type="button"
            onClick={() => onSelectTab('brand')}
            className="inline-flex items-center gap-1.5 min-h-[38px] rounded-xl border border-[#ccd9e0] bg-white hover:border-[#00749c] text-[#003b4f] px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer"
          >
            <Settings className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Brand Settings</span>
          </button>
          <button
            type="button"
            onClick={() => onSelectTab('advisor')}
            className="inline-flex items-center gap-1.5 min-h-[38px] rounded-xl bg-[#00749c] hover:bg-[#003b4f] text-white px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer"
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>AI Advisor</span>
          </button>
          <button
            type="button"
            onClick={() => onSelectTab('system')}
            className="inline-flex items-center gap-1.5 min-h-[38px] rounded-xl border border-[#ccd9e0] bg-white hover:border-[#00749c] text-[#003b4f] px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer"
          >
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span>System &amp; Backup</span>
          </button>
        </div>
      </div>

      {/* Daily AI Growth, Competitor & Search Advisor Summary (Directly Under Overview) */}
      <section className="rounded-2xl border border-[#dde6eb] bg-white p-5 sm:p-6 space-y-4">
        <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-mono text-[#57626c]">
              <span className="font-semibold text-[#00749c]">
                Daily AI Advisor
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {advisorSnapshot?.latestReport?.modelUsed ||
                  'Python 3.11 + C++17 + Gemini AI'}
              </span>
              {advisorSnapshot?.latestReport && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    {advisorSnapshot.latestReport.ukTimestampLabel}
                  </span>
                </>
              )}
            </div>
            <h2 className="text-base sm:text-lg font-semibold text-[#003b4f]">
              {advisorSnapshot?.latestReport
                ? advisorSnapshot.latestReport.headline
                : 'Audit full site, benchmark UK competitors, and track live UK search demand'}
            </h2>
            <p className="text-xs sm:text-sm text-[#57626c] max-w-3xl leading-relaxed">
              {advisorBackendUnavailable
                ? 'Launch the full-stack Node.js server to activate Python 3.11, native C++17 scoring, competitor HTML inspection, and Google Search grounded Gemini 4 reports.'
                : advisorSnapshot?.latestReport
                  ? advisorSnapshot.latestReport.executiveSummary
                  : 'Combines Experience Marketer, UK Researcher, SEO & AI Search Expert (Google, ChatGPT, Perplexity, Gemini, Claude), Senior Developer, and Business Mentor in one workspace.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {onRunAdvisorAudit && !advisorBackendUnavailable && (
              <button
                type="button"
                disabled={advisorRunningAudit}
                onClick={onRunAdvisorAudit}
                className="inline-flex items-center gap-1.5 h-9 rounded-xl bg-[#003b4f] hover:bg-[#00749c] disabled:opacity-60 text-white px-3.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
              >
                {advisorRunningAudit ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>
                  {advisorRunningAudit ? 'Auditing Site…' : 'Run Daily Audit Now'}
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onSelectTab('advisor')}
              className="inline-flex items-center gap-1.5 h-9 rounded-xl border border-[#00749c] bg-[#eef8fc] hover:bg-[#dff1f9] text-[#003b4f] px-3.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <span>Open AI Advisor</span>
              <ArrowRight className="h-3.5 w-3.5 text-[#00749c]" aria-hidden="true" />
            </button>
          </div>
        </div>

        {advisorSnapshot?.latestReport && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-[#e9eff2] text-xs font-mono tabular-nums">
            <div>
              <p className="text-[#57626c]">Overall Score</p>
              <p className="mt-0.5 text-lg font-semibold text-[#003b4f]">
                {advisorSnapshot.latestReport.quantitative.scores.overall}/100
              </p>
            </div>
            <div>
              <p className="text-[#57626c]">Google &amp; Bing SEO</p>
              <p className="mt-0.5 text-lg font-semibold text-[#003b4f]">
                {advisorSnapshot.latestReport.quantitative.scores.googleSeo}/100
              </p>
            </div>
            <div>
              <p className="text-[#57626c]">AI / LLM Rank Ready</p>
              <p className="mt-0.5 text-lg font-semibold text-[#003b4f]">
                {advisorSnapshot.latestReport.quantitative.scores.aiLlmRank}/100
              </p>
            </div>
            <div>
              <p className="text-[#57626c]">UX &amp; Visitor Views</p>
              <p className="mt-0.5 text-lg font-semibold text-[#003b4f]">
                {advisorSnapshot.latestReport.quantitative.scores.uxAndWebVitals}/100 ·{' '}
                {advisorSnapshot.telemetry.totalViews} views
              </p>
            </div>
          </div>
        )}

        {/* Pending Approvals & Clear Plain-English SEO / Blog Advice */}
        {!advisorBackendUnavailable && (() => {
          const allProposals = advisorSnapshot?.proposals || [];
          const pendingProposals = allProposals.filter((p) => p.status === 'pending');
          const pendingBlogs = pendingProposals.filter((p) => p.kind === 'blog');
          const pendingSeos = pendingProposals.filter((p) => p.kind === 'seo');
          const pendingImps = pendingProposals.filter((p) => p.kind === 'improvement');
          const recentActivity = (advisorSnapshot?.activityLog || []).slice(0, 4);
          const isBootstrapping =
            !advisorSnapshot ||
            !advisorSnapshot.latestReport ||
            !advisorSnapshot.liveCompetitorScan ||
            !advisorSnapshot.ukLocalResearch;

          return (
            <div className="space-y-4 pt-3 border-t border-[#e9eff2]">
              <div className="rounded-xl bg-[#eef8fc] p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-mono text-[#00749c]">
                    <span className="font-semibold">Approval Queue</span>
                    <span aria-hidden="true" className="text-[#8cbccf]">·</span>
                    <span>
                      {isBootstrapping
                        ? 'Preparing live insights in background'
                        : 'Waiting for your review'}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-[#003b4f]">
                    {pendingProposals.length > 0
                      ? `${pendingBlogs.length} ready blog ${pendingBlogs.length === 1 ? 'post' : 'posts'} · ${pendingSeos.length} SEO metadata ${pendingSeos.length === 1 ? 'fix' : 'fixes'} · ${pendingImps.length} UX & code tasks`
                      : 'AI Advisor prepares competitor-beating blog posts and SEO upgrades automatically'}
                  </p>
                  {pendingBlogs[0]?.blogDraft && (
                    <p className="text-xs text-[#2e2e2e] truncate">
                      <span className="font-semibold text-[#003b4f]">Next ready post: </span>
                      “{pendingBlogs[0].blogDraft.title}”
                      <span className="text-[#57626c]"> · {pendingBlogs[0].advisedBy}</span>
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => onSelectTab('advisor:queue')}
                  className="inline-flex items-center gap-1.5 h-9 rounded-xl bg-[#003b4f] hover:bg-[#00749c] text-white px-4 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>
                    {pendingProposals.length > 0
                      ? `Review & Approve (${pendingProposals.length})`
                      : 'Open Approvals & Activity'}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                <div className="rounded-xl bg-[#f7f9fa] p-3.5 space-y-1.5">
                  <p className="font-semibold text-[#003b4f]">SEO Work Needed</p>
                  <p className="text-[#57626c] leading-relaxed">
                    {pendingSeos.length > 0
                      ? `${pendingSeos.length} ready SEO metadata updates drafted (priority route: ${pendingSeos[0]?.seoDraft?.routePath || '/'}).${seoWarningCount > 0 ? ` ${seoWarningCount} catalogue warnings.` : ''}`
                      : seoWarningCount > 0
                        ? `${seoWarningCount} routes have metadata warnings in SEO & Metadata.`
                        : 'Route metadata looks healthy; run a fresh audit for new CTR gains.'}
                  </p>
                </div>

                <div className="rounded-xl bg-[#f7f9fa] p-3.5 space-y-1.5">
                  <p className="font-semibold text-[#003b4f]">Blog Plan &amp; Live Posts</p>
                  <p className="text-[#57626c] leading-relaxed">
                    {publishedGuidesTotal} live {publishedGuidesTotal === 1 ? 'post' : 'posts'} ({BLOG_POSTS.length} built-in, {customPublishedGuides} custom).{' '}
                    {pendingBlogs.length > 0
                      ? `${pendingBlogs.length} full draft${pendingBlogs.length === 1 ? '' : 's'} ready for 1-click publish.`
                      : 'New competitor-beating drafts appear automatically after scans.'}
                  </p>
                </div>

                <div className="rounded-xl bg-[#f7f9fa] p-3.5 space-y-1.5">
                  <p className="font-semibold text-[#003b4f]">Latest AI Advisor Activity</p>
                  {recentActivity.length > 0 ? (
                    <ul className="space-y-1 text-[#2e2e2e]">
                      {recentActivity.map((act) => (
                        <li key={act.id} className="truncate" title={act.summary}>
                          <span className="font-mono tabular-nums text-[#00749c]">
                            {new Date(act.timestampIso).toLocaleTimeString('en-GB', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>{' '}
                          · {act.summary}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-[#57626c] leading-relaxed">
                      Running initial audit, competitor scan, and UK keyword research in the background.
                    </p>
                  )}
                </div>
              </div>
            </div>
          );
        })()}

        {/* Live UK Competitor Tracking + UK & Surrey Local Intent Research Overview Grid */}
        {!advisorBackendUnavailable && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-3 border-t border-[#e9eff2]">
            {/* Live Competitor Tracking Strip */}
            <div className="rounded-xl bg-[#f7f9fa] p-4 flex flex-col justify-between gap-3">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#003b4f]">
                    <Radar className="h-3.5 w-3.5 text-[#00749c]" aria-hidden="true" />
                    Live UK Competitor Tracker
                  </span>
                  <span className="text-[#57626c] tabular-nums">
                    {advisorSnapshot?.liveCompetitorScan
                      ? `${advisorSnapshot.liveCompetitorScan.agenciesReachable}/${advisorSnapshot.liveCompetitorScan.agenciesScanned} reachable · ${new Date(
                          advisorSnapshot.liveCompetitorScan.scannedAtIso
                        ).toLocaleTimeString('en-GB', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}`
                      : `${advisorSnapshot?.competitorWatchlist.length || 4} queued · scanning`}
                  </span>
                </div>

                {advisorSnapshot?.liveCompetitorScan ? (
                  <div className="space-y-1.5 text-xs text-[#2e2e2e]">
                    <p>
                      <span className="font-semibold text-[#003b4f]">Top Keyword Gaps: </span>
                      <span className="font-mono text-[#00749c]">
                        {advisorSnapshot.liveCompetitorScan.keywordGapMatrix
                          .slice(0, 5)
                          .map((g) => `${g.keyword} (+${g.gap})`)
                          .join(' · ') || 'Aligned closely with watchlist'}
                      </span>
                    </p>
                    <p className="text-[#57626c]">
                      <span className="font-semibold text-[#003b4f]">Schema &amp; Funnel: </span>
                      {advisorSnapshot.liveCompetitorScan.schemaPatternsSummary[0] ||
                        'JSON-LD @type inspection ready.'}
                    </p>
                  </div>
                ) : (
                  <p className="text-xs text-[#57626c] leading-relaxed">
                    Scanning top UK WordPress agencies live to extract JSON-LD schema types, pricing/CTA strategies, and keyword gaps.
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                {onScanCompetitors && (
                  <button
                    type="button"
                    disabled={advisorScanningCompetitors}
                    onClick={onScanCompetitors}
                    className="inline-flex items-center gap-1.5 h-8 rounded-lg bg-[#003b4f] hover:bg-[#00749c] disabled:opacity-60 text-white px-3 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {advisorScanningCompetitors ? (
                      <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                    ) : (
                      <Radar className="h-3 w-3" aria-hidden="true" />
                    )}
                    <span>
                      {advisorScanningCompetitors
                        ? 'Scanning UK Agencies…'
                        : 'Scan Competitors'}
                    </span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onSelectTab('advisor:competitors')}
                  className="inline-flex items-center gap-1 h-8 rounded-lg border border-[#ccd9e0] bg-white hover:border-[#00749c] px-3 text-xs font-semibold text-[#003b4f] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Inspect Matrix</span>
                  <ArrowRight className="h-3 w-3 text-[#00749c]" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* UK & Surrey Local Intent Keyword Research Strip */}
            <div className="rounded-xl bg-[#f7f9fa] p-4 flex flex-col justify-between gap-3">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#003b4f]">
                    <MapPin className="h-3.5 w-3.5 text-[#00749c]" aria-hidden="true" />
                    UK &amp; Surrey Local Search
                  </span>
                  <span className="text-[#57626c] tabular-nums">
                    {advisorSnapshot?.ukLocalResearch
                      ? `Readiness ${advisorSnapshot.ukLocalResearch.ukLocalReadinessScore}/100 · ${advisorSnapshot.ukLocalResearch.regionFocus}`
                      : 'Surrey RH1 & England'}
                  </span>
                </div>

                {advisorSnapshot?.ukLocalResearch ? (
                  <div className="space-y-1.5 text-xs text-[#2e2e2e]">
                    <p>
                      <span className="font-semibold text-[#003b4f]">Seasonal Window: </span>
                      <span>{advisorSnapshot.ukLocalResearch.seasonalContextLabel}</span>
                    </p>
                    <p className="text-[#57626c]">
                      <span className="font-semibold text-[#003b4f]">Regional Signals: </span>
                      <span className="font-mono tabular-nums text-[#00749c]">
                        {advisorSnapshot.ukLocalResearch.surreyMentionCount} Surrey ·{' '}
                        {advisorSnapshot.ukLocalResearch.ukEntityMentionCount} UK terms ·{' '}
                        {advisorSnapshot.ukLocalResearch.regionalSearchQueries.length} queries
                      </span>
                    </p>
                  </div>
                ) : (
                  <p className="text-xs text-[#57626c] leading-relaxed">
                    Analysing real-time regional search queries across Surrey, London &amp; England, seasonal demand triggers, and target SEO structures.
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                {onRunUkResearch && (
                  <button
                    type="button"
                    disabled={advisorRunningUkResearch}
                    onClick={onRunUkResearch}
                    className="inline-flex items-center gap-1.5 h-8 rounded-lg bg-[#00749c] hover:bg-[#003b4f] disabled:opacity-60 text-white px-3 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {advisorRunningUkResearch ? (
                      <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                    ) : (
                      <MapPin className="h-3 w-3" aria-hidden="true" />
                    )}
                    <span>
                      {advisorRunningUkResearch
                        ? 'Researching…'
                        : 'Research UK & Surrey'}
                    </span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onSelectTab('advisor:ukLocal')}
                  className="inline-flex items-center gap-1 h-8 rounded-lg border border-[#ccd9e0] bg-white hover:border-[#00749c] px-3 text-xs font-semibold text-[#003b4f] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Open Keyword Module</span>
                  <ArrowRight className="h-3 w-3 text-[#00749c]" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* First-Time Seed Notice */}
      {isAdmin && isUnseeded && (
        <div className="rounded-2xl border border-[#b4dfee] bg-[#eef8fc] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <p className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold uppercase tracking-[0.1em] text-[#00749c]">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              First-Time Workspace Setup
            </p>
            <h2 className="text-lg font-semibold text-[#003b4f]">
              Import current wpcarepoint.co.uk content into Admin Workspace
            </h2>
            <p className="text-sm text-[#2e2e2e] max-w-2xl">
              Your admin workspace store is ready and currently has no admin-managed records. Seed your baseline brand settings, 5 core services, 3 Care Plans, homepage FAQs, portfolio proof card, and UK CareBot AI defaults with one click.
            </p>
          </div>
          <button
            type="button"
            disabled={seeding}
            onClick={onSeedDefaults}
            className="shrink-0 inline-flex items-center justify-center gap-2 min-h-[44px] rounded-xl bg-[#003b4f] hover:bg-[#00749c] disabled:opacity-60 text-white px-5 py-2.5 text-sm font-semibold transition-colors cursor-pointer"
          >
            {seeding ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Database className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{seeding ? 'Importing...' : 'Seed Default Site Data'}</span>
          </button>
        </div>
      )}

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpis.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.label}
              type="button"
              onClick={() => onSelectTab(item.tab)}
              className="text-left rounded-2xl border border-[#dde6eb] bg-white p-5 hover:border-[#00749c] hover:shadow-[0_12px_28px_-18px_rgba(0,59,79,0.22)] transition-all cursor-pointer group"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#57626c]">
                  {item.label}
                </span>
                <span className="h-9 w-9 rounded-xl bg-[#f2f7f9] text-[#00749c] inline-flex items-center justify-center group-hover:bg-[#00749c] group-hover:text-white transition-colors">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-3 text-3xl font-semibold tracking-tight text-[#003b4f] font-mono tabular-nums">
                {item.value}
              </p>
              <div className="mt-1.5 flex items-center justify-between gap-2 text-xs text-[#57626c]">
                <span>{item.sub}</span>
                <ArrowRight
                  className="h-3.5 w-3.5 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 text-[#00749c] transition-all"
                  aria-hidden="true"
                />
              </div>
            </button>
          );
        })}
      </div>

      {/* Pipeline & Operational Snapshot */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {isAdmin ? (
          <div className="lg:col-span-7 rounded-2xl border border-[#dde6eb] bg-white p-5 sm:p-6 space-y-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-[#003b4f]">
                  Client Leads Pipeline
                </h2>
                <p className="text-xs text-[#57626c]">
                  {snapshot.leads.length} enquiry {snapshot.leads.length === 1 ? 'record' : 'records'} stored in Admin Workspace
                </p>
              </div>
              <button
                type="button"
                onClick={() => onSelectTab('leads')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#00749c] hover:text-[#003b4f] underline underline-offset-4 cursor-pointer"
              >
                <span>Open Leads CRM</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              {leadCounts.map(({ status, count, meta }) => {
                const pct = snapshot.leads.length > 0 ? Math.round((count / totalLeads) * 100) : 0;
                return (
                  <button
                    key={status}
                    type="button"
                    onClick={() => onSelectTab('leads')}
                    className="rounded-xl border border-[#e9eff2] bg-[#f7f9fa] hover:border-[#00749c] p-3 text-left transition-colors cursor-pointer"
                  >
                    <span
                      className={`inline-block rounded-md border px-2 py-0.5 text-[11px] font-semibold ${meta.badgeClass}`}
                    >
                      {meta.label}
                    </span>
                    <p className="mt-2 text-2xl font-semibold text-[#003b4f] font-mono tabular-nums">
                      {count}
                    </p>
                    <div className="mt-2 h-1 w-full rounded-full bg-[#e1eaef] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#00749c]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Recent Enquiries */}
            <div className="pt-2 border-t border-[#e9eff2] space-y-2.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#57626c]">
                Latest Enquiries
              </p>
              {recentLeads.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#ccd9e0] bg-[#f7f9fa] p-4 text-xs text-[#57626c] flex flex-wrap items-center justify-between gap-2">
                  <span>No leads logged yet. Enquiries logged in Leads CRM appear here.</span>
                  <button
                    type="button"
                    onClick={() => onSelectTab('leads')}
                    className="font-semibold text-[#00749c] hover:text-[#003b4f] underline underline-offset-4 cursor-pointer"
                  >
                    Log first lead
                  </button>
                </div>
              ) : (
                <ul className="divide-y divide-[#e9eff2]">
                  {recentLeads.map((lead) => {
                    const meta = LEAD_STATUS_META[lead.status] || LEAD_STATUS_META.new;
                    return (
                      <li
                        key={lead.id}
                        className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="font-semibold text-[#003b4f] truncate">
                            {lead.clientName}
                            {lead.company ? ` · ${lead.company}` : ''}
                          </p>
                          <p className="text-[#57626c] truncate">
                            {lead.clientEmail} · {lead.serviceInterest || 'General scope'}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span
                            className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold ${meta.badgeClass}`}
                          >
                            {meta.label}
                          </span>
                          <span className="font-mono text-[#57626c] tabular-nums">
                            {new Date(lead.updatedAt).toLocaleDateString('en-GB')}
                          </span>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        ) : (
          <div className="lg:col-span-7 rounded-2xl border border-[#dde6eb] bg-white p-5 sm:p-6 space-y-4">
            <h2 className="text-base font-semibold text-[#003b4f]">
              Website Content Coverage
            </h2>
            <p className="text-xs text-[#57626c]">
              Overview of active website sections editable by your Editor role.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                { label: 'Services', total: snapshot.services.length, visible: snapshot.services.filter((s) => s.visible).length, tab: 'services' },
                { label: 'Care Plans', total: snapshot.carePlans.length, visible: snapshot.carePlans.filter((p) => p.visible).length, tab: 'carePlans' },
                { label: 'FAQs', total: snapshot.faqs.length, visible: snapshot.faqs.filter((f) => f.visible).length, tab: 'faqs' },
                { label: 'Portfolio', total: snapshot.portfolio.length, visible: snapshot.portfolio.filter((p) => p.visible).length, tab: 'portfolio' },
              ].map((row) => (
                <button
                  key={row.label}
                  type="button"
                  onClick={() => onSelectTab(row.tab)}
                  className="rounded-xl border border-[#e9eff2] bg-[#f7f9fa] hover:border-[#00749c] p-4 text-left transition-colors cursor-pointer"
                >
                  <p className="text-xs font-semibold text-[#57626c]">{row.label}</p>
                  <p className="mt-1 text-xl font-semibold text-[#003b4f] font-mono tabular-nums">
                    {row.visible} / {row.total} visible
                  </p>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* System Snapshot */}
        <div className="lg:col-span-5 rounded-2xl border border-[#dde6eb] bg-white p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-[#003b4f]">
              Site &amp; System Snapshot
            </h2>
            <span className="text-[11px] font-mono text-[#57626c]">en-GB</span>
          </div>
          <div className="space-y-2.5 text-sm">
            <div className="flex items-center justify-between py-2 border-b border-[#e9eff2]">
              <span className="inline-flex items-center gap-2 text-[#2e2e2e]">
                <Bot className="h-4 w-4 text-[#00749c]" aria-hidden="true" />
                CareBot AI (UK)
              </span>
              <span
                className={`text-xs font-mono font-semibold ${
                  snapshot.carebotConfig?.enabled === false
                    ? 'text-[#57626c]'
                    : 'text-[#0d653b]'
                }`}
              >
                {snapshot.carebotConfig?.enabled === false ? 'Hidden' : 'Active'}
              </span>
            </div>

            <div className="flex items-center justify-between py-2 border-b border-[#e9eff2]">
              <span className="inline-flex items-center gap-2 text-[#2e2e2e]">
                <Globe className="h-4 w-4 text-[#00749c]" aria-hidden="true" />
                Announcement Bar
              </span>
              <span
                className={`text-xs font-mono font-semibold ${
                  snapshot.siteSettings?.announcementEnabled
                    ? 'text-[#0d653b]'
                    : 'text-[#57626c]'
                }`}
              >
                {snapshot.siteSettings?.announcementEnabled ? 'Live' : 'Off'}
              </span>
            </div>

            <div className="flex items-center justify-between py-2 border-b border-[#e9eff2]">
              <span className="inline-flex items-center gap-2 text-[#2e2e2e]">
                <BookOpen className="h-4 w-4 text-[#00749c]" aria-hidden="true" />
                UK Blog &amp; Guides
              </span>
              <button
                type="button"
                onClick={() => onSelectTab('guides')}
                className="text-xs font-mono font-semibold text-[#00749c] hover:text-[#003b4f] underline underline-offset-4 tabular-nums cursor-pointer"
              >
                {publishedGuidesTotal} live{draftGuidesCount > 0 ? ` · ${draftGuidesCount} drafts` : ''}
              </button>
            </div>

            <div className="flex items-center justify-between py-2 border-b border-[#e9eff2]">
              <span className="inline-flex items-center gap-2 text-[#2e2e2e]">
                <Search className="h-4 w-4 text-[#00749c]" aria-hidden="true" />
                SEO Route Overrides
              </span>
              <button
                type="button"
                onClick={() => onSelectTab('seo')}
                className="text-xs font-mono font-semibold text-[#00749c] hover:text-[#003b4f] underline underline-offset-4 tabular-nums cursor-pointer"
              >
                {seoCustomisedCount}/{seoTotalRoutes} customised
              </button>
            </div>

            {isAdmin && (
              <div className="flex items-center justify-between py-2 border-b border-[#e9eff2]">
                <span className="inline-flex items-center gap-2 text-[#2e2e2e]">
                  <Calendar className="h-4 w-4 text-[#00749c]" aria-hidden="true" />
                  Upcoming Appointments
                </span>
                <button
                  type="button"
                  onClick={() => onSelectTab('appointments')}
                  className="text-xs font-mono font-semibold text-[#00749c] hover:text-[#003b4f] underline underline-offset-4 tabular-nums cursor-pointer"
                >
                  {
                    snapshot.appointments.filter(
                      (a) =>
                        (a.status === 'confirmed' || a.status === 'rescheduled') &&
                        a.date >= todayIso
                    ).length
                  }{' '}
                  active
                </button>
              </div>
            )}

            {isAdmin && (
              <div className="flex items-center justify-between py-2 border-b border-[#e9eff2]">
                <span className="inline-flex items-center gap-2 text-[#2e2e2e]">
                  <CalendarClock className="h-4 w-4 text-[#00749c]" aria-hidden="true" />
                  Lead Follow-ups Due
                </span>
                <button
                  type="button"
                  onClick={() => onSelectTab('leads')}
                  className={`text-xs font-mono font-semibold underline underline-offset-4 tabular-nums cursor-pointer ${
                    dueLeadCount > 0 ? 'text-[#8a5300]' : 'text-[#00749c] hover:text-[#003b4f]'
                  }`}
                >
                  {dueLeadCount} due
                </button>
              </div>
            )}

            <div className="flex items-center justify-between py-2 border-b border-[#e9eff2]">
              <span className="inline-flex items-center gap-2 text-[#2e2e2e]">
                <ShieldCheck className="h-4 w-4 text-[#00749c]" aria-hidden="true" />
                Access Control
              </span>
              <span className="text-xs font-mono font-semibold text-[#0d653b]">
                Password Only
              </span>
            </div>

            <div className="flex items-center justify-between py-2">
              <span className="inline-flex items-center gap-2 text-[#2e2e2e]">
                <Database className="h-4 w-4 text-[#00749c]" aria-hidden="true" />
                Workspace Content State
              </span>
              <span className="text-xs font-semibold text-[#003b4f]">
                {isUnseeded ? 'Unseeded (Using code defaults)' : 'Live overrides active'}
              </span>
            </div>

            {isAdmin && !isUnseeded && (
              <div className="pt-2 border-t border-[#e9eff2]">
                <button
                  type="button"
                  disabled={seeding}
                  onClick={onSeedDefaults}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#00749c] hover:text-[#003b4f] cursor-pointer disabled:opacity-60"
                >
                  {seeding ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Database className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>Re-sync / Seed Default Site Data</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Recent Audit Activity */}
      {isAdmin && (
        <div className="rounded-2xl border border-[#dde6eb] bg-white p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ClipboardList className="h-4 w-4 text-[#00749c]" aria-hidden="true" />
              <h2 className="text-base font-semibold text-[#003b4f]">
                Recent Admin Activity
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onSelectTab('audit')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#00749c] hover:text-[#003b4f] underline underline-offset-4 cursor-pointer"
            >
              <span>View Full Audit Log</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
          {snapshot.auditLogs.length === 0 ? (
            <p className="text-sm text-[#57626c]">
              No admin edits recorded yet. Changes saved across Brand, Content, Leads, CareBot, or Team appear here automatically.
            </p>
          ) : (
            <ul className="divide-y divide-[#e9eff2]">
              {snapshot.auditLogs.slice(0, 6).map((log) => (
                <li
                  key={log.id}
                  className="py-2.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 text-sm"
                >
                  <div className="min-w-0 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <span className="text-[11px] font-mono font-semibold uppercase text-[#00749c]">
                      {log.action}
                    </span>
                    <span aria-hidden="true" className="text-[#ccd9e0]">·</span>
                    <span className="text-xs font-mono text-[#57626c]">{log.entity}</span>
                    <span className="text-[#2e2e2e]">{log.summary}</span>
                  </div>
                  <span className="text-xs text-[#57626c] font-mono tabular-nums shrink-0">
                    {log.actorEmail} ·{' '}
                    {new Date(log.createdAt).toLocaleString('en-GB', {
                      dateStyle: 'short',
                      timeStyle: 'short',
                    })}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
