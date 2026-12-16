import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from 'react';
import type { User } from 'firebase/auth';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Edit3,
  ExternalLink,
  Gauge,
  Globe,
  Loader2,
  Lock,
  RotateCcw,
  Save,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import {
  BLUEPRINT_LIMITS,
  type BlogArticleDoc,
  type PageSeoDoc,
} from '../../lib/adminTypes';
import { BUILTIN_BLOG_SLUGS } from '../../lib/blogContent';
import {
  evaluateSeoCatalogHealth,
  routePathToSeoDocId,
  SEO_DESCRIPTION_RECOMMENDED_MAX,
  SEO_TITLE_RECOMMENDED_MAX,
  type CanonicalRouteSeoEntry,
} from '../../lib/seoRegistry';
import { auditServiceMetadataCatalog } from '../../lib/serviceMetadataAudit';
import { ServiceMetadataAnalyzer } from './ServiceMetadataAnalyzer';
import { AdminSiteAuditTool } from './AdminSiteAuditTool';

export type SeoWorkspaceView = 'routes' | 'analyzer' | 'cwvAudit';

interface AdminSeoTabProps {
  user?: User | null;
  seoPages: PageSeoDoc[];
  blogArticles: BlogArticleDoc[];
  canDelete: boolean;
  initialView?: SeoWorkspaceView;
  initialViewKey?: number;
  onSave: (
    input: Omit<PageSeoDoc, 'id' | 'updatedAt' | 'updatedBy'>
  ) => Promise<void>;
  onDelete: (id: string, routePath: string) => Promise<void>;
}

type SeoFilter = 'all' | 'warnings' | 'customised';

const INPUT_CLASS =
  'w-full rounded-xl border border-[#ccd9e0] bg-white px-3.5 py-2.5 text-sm text-[#003b4f] placeholder:text-[#7c8a96] focus:border-[#00749c] focus:outline-none focus:ring-2 focus:ring-[#00749c]/20';

export function AdminSeoTab({
  user = null,
  seoPages,
  blogArticles,
  canDelete,
  initialView = 'routes',
  initialViewKey = 0,
  onSave,
  onDelete,
}: AdminSeoTabProps) {
  const [activeView, setActiveView] = useState<SeoWorkspaceView>(initialView);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<SeoFilter>('all');
  const [editingEntry, setEditingEntry] = useState<
    ReturnType<typeof evaluateSeoCatalogHealth>['entries'][number] | null
  >(null);
  const [confirmRevertId, setConfirmRevertId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    setActiveView(initialView);
  }, [initialView, initialViewKey]);

  const [metaTitle, setMetaTitle] = useState('');
  const [metaDescription, setMetaDescription] = useState('');
  const [ogTitle, setOgTitle] = useState('');
  const [ogDescription, setOgDescription] = useState('');
  const [robotsIndex, setRobotsIndex] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const customBlogEntries = useMemo<CanonicalRouteSeoEntry[]>(() => {
    return blogArticles
      .filter((a) => a.status === 'published' && !BUILTIN_BLOG_SLUGS.has(a.slug))
      .map((a) => {
        const routePath = `/blog/${a.slug}/`;
        return {
          docId: routePathToSeoDocId(routePath),
          routePath,
          canonicalUrl: `https://wpcarepoint.co.uk${routePath}`,
          pageLabel: a.title,
          category: 'Partner & Guides',
          schemaType: 'Article + BreadcrumbList',
          defaultTitle: a.metaTitle || a.title,
          defaultDescription: a.description,
          coreProtected: false,
        };
      });
  }, [blogArticles]);

  const audit = useMemo(
    () => evaluateSeoCatalogHealth(seoPages, customBlogEntries),
    [seoPages, customBlogEntries]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return audit.entries.filter((item) => {
      if (filter === 'warnings' && item.warnings.length === 0) return false;
      if (filter === 'customised' && !item.override) return false;
      if (!q) return true;
      return (
        item.base.routePath.toLowerCase().includes(q) ||
        item.base.pageLabel.toLowerCase().includes(q) ||
        item.effectiveTitle.toLowerCase().includes(q) ||
        item.effectiveDescription.toLowerCase().includes(q)
      );
    });
  }, [audit.entries, filter, search]);

  const openEditor = (
    entry: ReturnType<typeof evaluateSeoCatalogHealth>['entries'][number]
  ) => {
    setFormError(null);
    setEditingEntry(entry);
    setMetaTitle(entry.override?.metaTitle || entry.effectiveTitle);
    setMetaDescription(
      entry.override?.metaDescription || entry.effectiveDescription
    );
    setOgTitle(entry.override?.ogTitle || '');
    setOgDescription(entry.override?.ogDescription || '');
    setRobotsIndex(entry.base.coreProtected ? true : entry.robotsIndex);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingEntry) return;
    setFormError(null);
    const cleanTitle = metaTitle.trim();
    const cleanDesc = metaDescription.trim();
    if (cleanTitle.length < 3) {
      setFormError('Meta title must be at least 3 characters.');
      return;
    }
    if (cleanDesc.length < 15) {
      setFormError('Meta description must be at least 15 characters.');
      return;
    }
    setSaving(true);
    try {
      await onSave({
        routePath: editingEntry.base.routePath,
        pageLabel: editingEntry.base.pageLabel,
        metaTitle: cleanTitle,
        metaDescription: cleanDesc,
        ogTitle: ogTitle.trim(),
        ogDescription: ogDescription.trim(),
        robotsIndex: editingEntry.base.coreProtected ? true : robotsIndex,
        schemaType: editingEntry.base.schemaType,
      });
      setEditingEntry(null);
    } catch {
      setFormError(
        'Could not save SEO override to Firestore. Ensure firestore.rules are synced and try again.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleRevert = async (id: string, routePath: string) => {
    setActionError(null);
    try {
      await onDelete(id, routePath);
    } catch {
      setActionError(`Could not revert SEO override for ${routePath}. Verify admin permissions.`);
    }
  };

  const modalHeadingId = useId();
  const prevFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!editingEntry) return;
    prevFocusRef.current = document.activeElement as HTMLElement | null;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setEditingEntry(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      prevFocusRef.current?.focus();
    };
  }, [editingEntry]);

  const serviceAuditSummary = useMemo(
    () => auditServiceMetadataCatalog(seoPages, blogArticles),
    [seoPages, blogArticles]
  );
  const serviceIssueCount =
    serviceAuditSummary.warningCount + serviceAuditSummary.criticalCount;

  const openModalByRoutePath = (routePath: string) => {
    const match = audit.entries.find((e) => e.base.routePath === routePath);
    if (match) {
      openEditor(match);
    }
  };

  return (
    <div className="space-y-5">
      {/* Workspace View Switcher */}
      <div className="rounded-2xl border border-[#dde6eb] bg-white p-2 sm:p-2.5 flex flex-wrap items-center justify-between gap-2">
        <div
          className="inline-flex flex-wrap items-center gap-1.5"
          role="tablist"
          aria-label="SEO workspace views"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeView === 'routes'}
            onClick={() => setActiveView('routes')}
            className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
              activeView === 'routes'
                ? 'bg-[#003b4f] text-white'
                : 'text-[#2e2e2e] hover:bg-[#f2f7f9] hover:text-[#003b4f]'
            }`}
          >
            <Globe className="h-3.5 w-3.5" aria-hidden="true" />
            <span>All Canonical Routes ({audit.entries.length})</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeView === 'analyzer'}
            onClick={() => setActiveView('analyzer')}
            className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
              activeView === 'analyzer'
                ? 'bg-[#003b4f] text-white'
                : 'text-[#2e2e2e] hover:bg-[#f2f7f9] hover:text-[#003b4f]'
            }`}
          >
            <Gauge className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              Service Metadata Analyzer ({serviceAuditSummary.totalServices})
              {serviceIssueCount > 0 ? ` · ${serviceIssueCount} advisories` : ''}
            </span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeView === 'cwvAudit'}
            onClick={() => setActiveView('cwvAudit')}
            className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
              activeView === 'cwvAudit'
                ? 'bg-[#003b4f] text-white'
                : 'text-[#2e2e2e] hover:bg-[#f2f7f9] hover:text-[#003b4f]'
            }`}
          >
            <Activity className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Live CWV &amp; SEO Audit</span>
          </button>
        </div>

        <span className="hidden sm:inline text-xs font-mono text-[#57626c] px-2 tabular-nums">
          {serviceAuditSummary.totalChecksPassed}/{serviceAuditSummary.totalChecksPossible}{' '}
          service checks passing
        </span>
      </div>

      {actionError && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800 flex items-center justify-between gap-3"
        >
          <span>{actionError}</span>
          <button
            type="button"
            onClick={() => setActionError(null)}
            className="font-semibold underline underline-offset-2 shrink-0 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {activeView === 'cwvAudit' ? (
        <AdminSiteAuditTool
          user={user}
          onOpenRouteEditor={openModalByRoutePath}
        />
      ) : activeView === 'analyzer' ? (
        <ServiceMetadataAnalyzer
          seoPages={seoPages}
          blogArticles={blogArticles}
          canDelete={canDelete}
          onSave={onSave}
          onDelete={onDelete}
          onOpenModalEditor={openModalByRoutePath}
        />
      ) : (
        <>
          {/* SEO Health KPIs */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-[#dde6eb] bg-white p-4 sm:p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#57626c]">
            Canonical Routes
          </p>
          <p className="mt-2 text-2xl font-semibold text-[#003b4f] font-mono tabular-nums">
            {audit.entries.length}
          </p>
          <p className="mt-1 text-xs text-[#57626c]">
            Public indexable UK routes
          </p>
        </div>

        <div className="rounded-2xl border border-[#dde6eb] bg-white p-4 sm:p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#57626c]">
            CMS Overrides
          </p>
          <p className="mt-2 text-2xl font-semibold text-[#003b4f] font-mono tabular-nums">
            {seoPages.length}
          </p>
          <p className="mt-1 text-xs text-[#57626c]">
            Live Firestore metadata entries
          </p>
        </div>

        <div className="rounded-2xl border border-[#dde6eb] bg-white p-4 sm:p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#57626c]">
            Length &amp; Index Warnings
          </p>
          <p
            className={`mt-2 text-2xl font-semibold font-mono tabular-nums ${
              audit.warningCount > 0 ? 'text-[#d97706]' : 'text-[#16a34a]'
            }`}
          >
            {audit.warningCount}
          </p>
          <p className="mt-1 text-xs text-[#57626c]">
            Recommended ≤ 60 / ≤ 155 chars
          </p>
        </div>

        <div className="rounded-2xl border border-[#dde6eb] bg-white p-4 sm:p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#57626c]">
            Duplicate Meta
          </p>
          <p
            className={`mt-2 text-2xl font-semibold font-mono tabular-nums ${
              audit.duplicateTitles + audit.duplicateDescriptions > 0
                ? 'text-[#dc2626]'
                : 'text-[#16a34a]'
            }`}
          >
            {audit.duplicateTitles + audit.duplicateDescriptions}
          </p>
          <p className="mt-1 text-xs text-[#57626c]">
            Cross-route title/desc collisions
          </p>
        </div>
      </div>

      {/* Controls */}
      <div className="rounded-2xl border border-[#dde6eb] bg-white p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search
            className="h-4 w-4 text-[#57626c] absolute left-3 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Search routes and metadata"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by route, page title, or meta description..."
            className="w-full rounded-xl border border-[#ccd9e0] bg-white pl-9 pr-3.5 py-2 text-sm text-[#003b4f] focus:border-[#00749c] focus:outline-none focus:ring-2 focus:ring-[#00749c]/20"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter SEO routes">
          {(
            [
              { id: 'all', label: `All Routes (${audit.entries.length})` },
              { id: 'warnings', label: `Warnings (${audit.warningCount})` },
              { id: 'customised', label: `Customised (${seoPages.length})` },
            ] as const
          ).map((btn) => (
            <button
              key={btn.id}
              type="button"
              onClick={() => setFilter(btn.id)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                filter === btn.id
                  ? 'border-[#003b4f] bg-[#003b4f] text-white'
                  : 'border-[#dde6eb] bg-white text-[#2e2e2e] hover:border-[#00749c]'
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>
      </div>

      {/* Duplicate Alert */}
      {(audit.duplicateTitles > 0 || audit.duplicateDescriptions > 0) && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800 flex items-start gap-2.5"
        >
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <p className="font-semibold">Duplicate metadata detected across routes</p>
            <p className="mt-0.5">
              {audit.duplicateTitles} route(s) share a duplicate meta title and{' '}
              {audit.duplicateDescriptions} share a duplicate meta description. Edit highlighted routes below to keep every canonical UK page unique.
            </p>
          </div>
        </div>
      )}

      {/* Desktop Table */}
      <div className="hidden md:block overflow-x-auto rounded-2xl border border-[#dde6eb] bg-white">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="border-b border-[#e9eff2] bg-[#f7f9fa] text-xs font-semibold text-[#57626c]">
              <th className="px-4 py-3">Route &amp; Schema</th>
              <th className="px-4 py-3">Effective Title &amp; Description</th>
              <th className="px-4 py-3 whitespace-nowrap">Lengths</th>
              <th className="px-4 py-3 whitespace-nowrap">Indexing</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#e9eff2]">
            {filtered.map((item) => {
              const titleWarn =
                item.effectiveTitle.length > SEO_TITLE_RECOMMENDED_MAX ||
                item.effectiveTitle.length < 20;
              const descWarn =
                item.effectiveDescription.length > SEO_DESCRIPTION_RECOMMENDED_MAX ||
                item.effectiveDescription.length < 70;
              return (
                <tr key={item.base.routePath} className="hover:bg-[#f9fbfc] align-top">
                  <td className="px-4 py-3.5 max-w-[230px]">
                    <p className="font-semibold text-[#003b4f] text-xs">
                      {item.base.pageLabel}
                    </p>
                    <p className="font-mono text-[11px] text-[#00749c] break-all mt-0.5">
                      {item.base.routePath}
                    </p>
                    <p className="text-[11px] text-[#57626c] mt-1">
                      {item.base.schemaType}
                      {item.override ? ' · CMS Override' : ''}
                    </p>
                  </td>
                  <td className="px-4 py-3.5 max-w-md space-y-1">
                    <p className="font-semibold text-[#003b4f] text-xs leading-snug">
                      {item.effectiveTitle}
                    </p>
                    <p className="text-xs text-[#57626c] line-clamp-2 leading-relaxed">
                      {item.effectiveDescription}
                    </p>
                    {item.warnings.length > 0 && (
                      <p className="text-[11px] text-[#d97706] font-medium pt-0.5">
                        {item.warnings[0]}
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-3.5 text-xs font-mono tabular-nums whitespace-nowrap space-y-1">
                    <p className={titleWarn ? 'text-[#d97706] font-semibold' : 'text-[#003b4f]'}>
                      T: {item.effectiveTitle.length}/{SEO_TITLE_RECOMMENDED_MAX}
                    </p>
                    <p className={descWarn ? 'text-[#d97706] font-semibold' : 'text-[#57626c]'}>
                      D: {item.effectiveDescription.length}/{SEO_DESCRIPTION_RECOMMENDED_MAX}
                    </p>
                  </td>
                  <td className="px-4 py-3.5 text-xs whitespace-nowrap">
                    <span
                      className={`inline-flex items-center gap-1 font-semibold ${
                        item.robotsIndex ? 'text-[#16a34a]' : 'text-[#dc2626]'
                      }`}
                    >
                      {item.base.coreProtected ? (
                        <Lock className="h-3 w-3" aria-hidden="true" />
                      ) : (
                        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                      )}
                      <span>{item.robotsIndex ? 'index' : 'noindex'}</span>
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <a
                        href={item.base.routePath}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={`Open ${item.base.routePath}`}
                        className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-[#dde6eb] text-[#57626c] hover:text-[#00749c] hover:border-[#00749c]"
                      >
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                      <button
                        type="button"
                        onClick={() => openEditor(item)}
                        className="h-8 inline-flex items-center gap-1 rounded-lg border border-[#dde6eb] px-2.5 text-xs font-semibold text-[#003b4f] hover:border-[#00749c] cursor-pointer"
                      >
                        <Edit3 className="h-3 w-3" aria-hidden="true" />
                        <span>Edit</span>
                      </button>
                      {item.override && canDelete && (
                        confirmRevertId === item.override.id ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                const ov = item.override!;
                                setConfirmRevertId(null);
                                void handleRevert(ov.id, ov.routePath);
                              }}
                              className="h-8 rounded-lg bg-red-600 text-white px-2 text-xs font-semibold cursor-pointer"
                            >
                              Reset
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmRevertId(null)}
                              className="h-8 rounded-lg border border-[#dde6eb] px-2 text-xs cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmRevertId(item.override!.id)}
                            title="Revert to built-in default"
                            className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-[#dde6eb] text-[#57626c] hover:text-red-600 hover:bg-red-50 cursor-pointer"
                          >
                            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        )
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile Cards */}
      <div className="md:hidden space-y-3">
        {filtered.map((item) => (
          <div
            key={item.base.routePath}
            className="rounded-2xl border border-[#dde6eb] bg-white p-4 space-y-2.5"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#003b4f] truncate">
                  {item.base.pageLabel}
                </p>
                <p className="text-xs font-mono text-[#00749c] break-all">
                  {item.base.routePath}
                </p>
              </div>
              <span className="text-[11px] font-mono text-[#57626c] tabular-nums shrink-0">
                {item.effectiveTitle.length} / {item.effectiveDescription.length}
              </span>
            </div>
            <p className="text-xs font-semibold text-[#003b4f]">{item.effectiveTitle}</p>
            <p className="text-xs text-[#57626c] line-clamp-2">{item.effectiveDescription}</p>
            {item.warnings.length > 0 && (
              <p className="text-[11px] text-[#d97706] font-medium">{item.warnings[0]}</p>
            )}
            <div className="pt-2 border-t border-[#e9eff2] flex items-center justify-between gap-2">
              <span className="text-xs text-[#57626c]">
                {item.robotsIndex ? 'Indexed' : 'Noindex'}
                {item.override ? ' · Overridden' : ''}
              </span>
              <button
                type="button"
                onClick={() => openEditor(item)}
                className="h-8 inline-flex items-center gap-1 rounded-lg border border-[#dde6eb] px-3 text-xs font-semibold text-[#003b4f] cursor-pointer"
              >
                <Edit3 className="h-3 w-3" aria-hidden="true" />
                <span>Edit Meta</span>
              </button>
              </div>
            </div>
          ))}
        </div>
        </>
      )}

      {/* Edit Metadata Modal */}
      {editingEntry && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby={modalHeadingId}
          onClick={(e) => {
            if (e.target === e.currentTarget) setEditingEntry(null);
          }}
          className="fixed inset-0 z-[90] flex items-center justify-center bg-[#002330]/50 p-4 backdrop-blur-[2px]"
        >
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-[#dde6eb] bg-white shadow-2xl">
            <div className="sticky top-0 flex items-center justify-between border-b border-[#e9eff2] bg-white px-5 py-4 z-10">
              <div className="min-w-0">
                <p className="text-[11px] font-mono text-[#00749c] truncate">
                  {editingEntry.base.routePath}
                </p>
                <h3
                  id={modalHeadingId}
                  className="text-base font-semibold text-[#003b4f] truncate"
                >
                  Edit SEO Metadata · {editingEntry.base.pageLabel}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingEntry(null)}
                aria-label="Close modal"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#57626c] hover:bg-[#f2f7f9] cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-5 space-y-4">
              {formError && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800"
                >
                  {formError}
                </div>
              )}

              {/* Google UK SERP Preview */}
              <div className="rounded-xl border border-[#dde6eb] bg-[#f7f9fa] p-4 space-y-1">
                <p className="text-[10px] font-mono font-semibold uppercase tracking-wider text-[#57626c] flex items-center gap-1.5">
                  <Globe className="h-3 w-3 text-[#00749c]" aria-hidden="true" />
                  <span>Google UK Search Snippet Preview</span>
                </p>
                <p className="text-xs text-[#202124] truncate pt-1">
                  {editingEntry.base.canonicalUrl}
                </p>
                <p className="text-base font-medium text-[#1a0dab] leading-snug break-words">
                  {metaTitle.trim() || editingEntry.base.defaultTitle}
                </p>
                <p className="text-xs text-[#4d5156] leading-relaxed break-words">
                  {metaDescription.trim() || editingEntry.base.defaultDescription}
                </p>
              </div>

              <label className="space-y-1 block">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#2e2e2e]">Meta Title</span>
                  <span
                    className={`font-mono tabular-nums ${
                      metaTitle.trim().length > SEO_TITLE_RECOMMENDED_MAX
                        ? 'text-[#d97706] font-semibold'
                        : 'text-[#57626c]'
                    }`}
                  >
                    {metaTitle.trim().length}/{SEO_TITLE_RECOMMENDED_MAX} recommended
                  </span>
                </div>
                <input
                  type="text"
                  required
                  maxLength={BLUEPRINT_LIMITS.pageSeo.metaTitle}
                  value={metaTitle}
                  onChange={(e) => setMetaTitle(e.target.value)}
                  className={INPUT_CLASS}
                />
              </label>

              <label className="space-y-1 block">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#2e2e2e]">
                    Meta Description
                  </span>
                  <span
                    className={`font-mono tabular-nums ${
                      metaDescription.trim().length > SEO_DESCRIPTION_RECOMMENDED_MAX
                        ? 'text-[#d97706] font-semibold'
                        : 'text-[#57626c]'
                    }`}
                  >
                    {metaDescription.trim().length}/{SEO_DESCRIPTION_RECOMMENDED_MAX}{' '}
                    recommended
                  </span>
                </div>
                <textarea
                  rows={3}
                  required
                  maxLength={BLUEPRINT_LIMITS.pageSeo.metaDescription}
                  value={metaDescription}
                  onChange={(e) => setMetaDescription(e.target.value)}
                  className={INPUT_CLASS}
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="space-y-1 block">
                  <span className="text-xs font-semibold text-[#2e2e2e]">
                    Open Graph Title (optional)
                  </span>
                  <input
                    type="text"
                    placeholder="Defaults to Meta Title"
                    maxLength={BLUEPRINT_LIMITS.pageSeo.ogTitle}
                    value={ogTitle}
                    onChange={(e) => setOgTitle(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </label>
                <label className="space-y-1 block">
                  <span className="text-xs font-semibold text-[#2e2e2e]">
                    Open Graph Description (optional)
                  </span>
                  <input
                    type="text"
                    placeholder="Defaults to Meta Description"
                    maxLength={BLUEPRINT_LIMITS.pageSeo.ogDescription}
                    value={ogDescription}
                    onChange={(e) => setOgDescription(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </label>
              </div>

              <div className="rounded-xl border border-[#e9eff2] bg-[#f7f9fa] p-3.5 space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-[#003b4f] inline-flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5 text-[#00749c]" aria-hidden="true" />
                    Search Indexing Control
                  </span>
                  <span className="font-mono text-[#57626c]">
                    Schema: {editingEntry.base.schemaType}
                  </span>
                </div>

                {editingEntry.base.coreProtected ? (
                  <p className="text-[#0d653b] flex items-center gap-1.5 font-medium">
                    <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>
                      Core public route protection enabled: indexing is locked to{' '}
                      <code className="font-mono">index, follow</code> so primary pages cannot be accidentally de-indexed.
                    </span>
                  </p>
                ) : (
                  <label className="inline-flex items-center gap-2 cursor-pointer text-[#003b4f] font-medium">
                    <input
                      type="checkbox"
                      checked={robotsIndex}
                      onChange={(e) => setRobotsIndex(e.target.checked)}
                      className="h-4 w-4 rounded"
                    />
                    <span>
                      Allow search engine indexing (<code>index, follow</code>)
                    </span>
                  </label>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#e9eff2]">
                <span className="text-[11px] font-mono text-[#57626c]">
                  Canonical: {editingEntry.base.canonicalUrl}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingEntry(null)}
                    className="h-10 rounded-xl border border-[#ccd9e0] px-4 text-sm font-semibold text-[#2e2e2e] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-2 h-10 rounded-xl bg-[#00749c] hover:bg-[#003b4f] text-white px-5 text-sm font-semibold cursor-pointer disabled:opacity-60"
                  >
                    {saving ? (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <Save className="h-4 w-4" aria-hidden="true" />
                    )}
                    <span>{saving ? 'Saving...' : 'Save SEO Meta'}</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
