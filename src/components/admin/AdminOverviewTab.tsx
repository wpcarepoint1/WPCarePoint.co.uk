import {
  Activity,
  AlertTriangle,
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
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { BLOG_POSTS, BUILTIN_BLOG_SLUGS } from '../../lib/blogContent';
import { evaluateSeoCatalogHealth } from '../../lib/seoRegistry';
import {
  LEAD_STATUSES,
  LEAD_STATUS_META,
  type AdminRole,
} from '../../lib/adminTypes';
import type { AdminWorkspaceSnapshot } from '../../lib/adminService';

export interface OverviewTabProps {
  snapshot: AdminWorkspaceSnapshot;
  role: AdminRole;
  seeding: boolean;
  loadingData?: boolean;
  lastRefreshedAt: string | null;
  onSeedDefaults: () => void;
  onSelectTab: (tab: string) => void;
}

export function AdminOverviewTab({
  snapshot,
  role,
  seeding,
  loadingData = false,
  lastRefreshedAt,
  onSeedDefaults,
  onSelectTab,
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
            {snapshot.partialRuleSyncWarning ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold uppercase tracking-[0.12em] text-[#8a5300]">
                <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                Partial Rule Sync
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold uppercase tracking-[0.12em] text-[#0d653b]">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                Firestore Live Connected
              </span>
            )}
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
            Manage live wpcarepoint.co.uk content, 31-route SEO metadata, appointments, blog guides, enquiries, CareBot UK, and RBAC permissions.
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
            onClick={() => onSelectTab('system')}
            className="inline-flex items-center gap-1.5 min-h-[38px] rounded-xl border border-[#ccd9e0] bg-white hover:border-[#00749c] text-[#003b4f] px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer"
          >
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span>System &amp; Backup</span>
          </button>
        </div>
      </div>

      {/* First-Time Seed Notice */}
      {isAdmin && isUnseeded && (
        <div className="rounded-2xl border border-[#b4dfee] bg-[#eef8fc] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <p className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold uppercase tracking-[0.1em] text-[#00749c]">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              First-Time Firestore Setup
            </p>
            <h2 className="text-lg font-semibold text-[#003b4f]">
              Import current wpcarepoint.co.uk content into Firestore
            </h2>
            <p className="text-sm text-[#2e2e2e] max-w-2xl">
              Your database is connected and currently has no admin-managed records. Seed your baseline brand settings, 5 core services, 3 Care Plans, homepage FAQs, portfolio proof card, and UK CareBot AI defaults with one click.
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
                  {snapshot.leads.length} enquiry {snapshot.leads.length === 1 ? 'record' : 'records'} stored in Firestore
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
                className={`rounded-md px-2 py-0.5 text-xs font-semibold ${
                  snapshot.carebotConfig?.enabled === false
                    ? 'bg-[#f1f4f6] text-[#57626c]'
                    : 'bg-[#e7f7ef] text-[#0d653b]'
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
                className={`rounded-md px-2 py-0.5 text-xs font-semibold ${
                  snapshot.siteSettings?.announcementEnabled
                    ? 'bg-[#e7f7ef] text-[#0d653b]'
                    : 'bg-[#f1f4f6] text-[#57626c]'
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

            {isAdmin && (
              <div className="flex items-center justify-between py-2 border-b border-[#e9eff2]">
                <span className="inline-flex items-center gap-2 text-[#2e2e2e]">
                  <Users className="h-4 w-4 text-[#00749c]" aria-hidden="true" />
                  Extra Team Accounts
                </span>
                <span className="text-xs font-mono font-semibold text-[#003b4f] tabular-nums">
                  {snapshot.adminUsers.length}
                </span>
              </div>
            )}

            <div className="flex items-center justify-between py-2">
              <span className="inline-flex items-center gap-2 text-[#2e2e2e]">
                <Database className="h-4 w-4 text-[#00749c]" aria-hidden="true" />
                Firestore Content State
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
                  <div className="min-w-0 flex flex-wrap items-center gap-2">
                    <span className="inline-block rounded bg-[#f2f7f9] px-1.5 py-0.5 text-[11px] font-mono font-semibold uppercase text-[#00749c]">
                      {log.action}
                    </span>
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
