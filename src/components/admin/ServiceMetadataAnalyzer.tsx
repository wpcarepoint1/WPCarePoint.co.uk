import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpDown,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Edit3,
  ExternalLink,
  Globe,
  Loader2,
  Lock,
  Monitor,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  SlidersHorizontal,
  Smartphone,
  XCircle,
} from 'lucide-react';
import {
  BLUEPRINT_LIMITS,
  type BlogArticleDoc,
  type PageSeoDoc,
} from '../../lib/adminTypes';
import {
  evaluateSeoCatalogHealth,
  SEO_DESCRIPTION_RECOMMENDED_MAX,
  SEO_TITLE_RECOMMENDED_MAX,
} from '../../lib/seoRegistry';
import {
  auditServiceMetadataCatalog,
  buildCustomBlogSeoEntries,
  buildServiceMetadataAuditCsv,
  evaluateSingleServiceMetadataDraft,
  SERP_DESC_DESKTOP_MAX_PX,
  SERP_DESC_MOBILE_WARN_PX,
  SERP_TITLE_DESKTOP_MAX_PX,
  type AuditCheckStatus,
  type ServiceAuditSeverity,
  type ServiceMetadataAuditItem,
} from '../../lib/serviceMetadataAudit';

interface ServiceMetadataAnalyzerProps {
  seoPages: PageSeoDoc[];
  blogArticles: BlogArticleDoc[];
  canDelete: boolean;
  onSave: (
    input: Omit<PageSeoDoc, 'id' | 'updatedAt' | 'updatedBy'>
  ) => Promise<void>;
  onDelete: (id: string, routePath: string) => Promise<void>;
  onOpenModalEditor: (routePath: string) => void;
}

type TierFilter = 'all' | 'core' | 'supporting' | 'hub' | 'issues';
type SortMode = 'tier' | 'issues' | 'titlePx' | 'descPx';
type SerpDevice = 'desktop' | 'mobile';

const SEVERITY_META: Record<
  ServiceAuditSeverity,
  { label: string; textClass: string; Icon: typeof CheckCircle2 }
> = {
  healthy: {
    label: 'Passing',
    textClass: 'text-[#16a34a]',
    Icon: CheckCircle2,
  },
  warning: {
    label: 'Review',
    textClass: 'text-[#d97706]',
    Icon: AlertTriangle,
  },
  critical: {
    label: 'Action Required',
    textClass: 'text-[#dc2626]',
    Icon: XCircle,
  },
};

const CHECK_STATUS_META: Record<
  AuditCheckStatus,
  { label: string; textClass: string; Icon: typeof CheckCircle2 }
> = {
  pass: { label: 'Pass', textClass: 'text-[#16a34a]', Icon: CheckCircle2 },
  warn: { label: 'Warn', textClass: 'text-[#d97706]', Icon: AlertTriangle },
  fail: { label: 'Fail', textClass: 'text-[#dc2626]', Icon: XCircle },
};

function PixelBar({
  value,
  max,
}: {
  value: number;
  max: number;
}) {
  const pct = Math.min(100, Math.round((value / max) * 100));
  const over = value > max;
  const near = !over && pct >= 90;
  return (
    <div className="h-1.5 w-full rounded-sm bg-[#e4ecef] overflow-hidden">
      <div
        className={`h-full transition-all ${
          over ? 'bg-[#dc2626]' : near ? 'bg-[#d97706]' : 'bg-[#00749c]'
        }`}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

export function ServiceMetadataAnalyzer({
  seoPages,
  blogArticles,
  canDelete,
  onSave,
  onDelete,
  onOpenModalEditor,
}: ServiceMetadataAnalyzerProps) {
  const [tierFilter, setTierFilter] = useState<TierFilter>('all');
  const [sortBy, setSortBy] = useState<SortMode>('tier');
  const [search, setSearch] = useState('');
  const [reAuditTick, setReAuditTick] = useState(0);
  const [lastAuditTime, setLastAuditTime] = useState<string>(() =>
    new Date().toLocaleTimeString('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    })
  );

  const [selectedRoute, setSelectedRoute] = useState<string>(
    '/services/website-development/'
  );
  const [serpDevice, setSerpDevice] = useState<SerpDevice>('desktop');
  const [draftTitle, setDraftTitle] = useState('');
  const [draftDesc, setDraftDesc] = useState('');
  const [savingDraft, setSavingDraft] = useState(false);
  const [sandboxError, setSandboxError] = useState<string | null>(null);
  const [sandboxSuccess, setSandboxSuccess] = useState<string | null>(null);
  const [confirmResetId, setConfirmResetId] = useState<string | null>(null);
  const [resetting, setResetting] = useState(false);

  const summary = useMemo(() => {
    void reAuditTick;
    return auditServiceMetadataCatalog(seoPages, blogArticles);
  }, [seoPages, blogArticles, reAuditTick]);

  const fullHealth = useMemo(() => {
    const customBlogEntries = buildCustomBlogSeoEntries(blogArticles);
    return evaluateSeoCatalogHealth(seoPages, customBlogEntries);
  }, [seoPages, blogArticles]);

  const { allCatalogTitlesByRoute, allCatalogDescsByRoute, otherServiceTokens } =
    useMemo(() => {
      const titlesMap = new Map<string, string>();
      const descsMap = new Map<string, string>();
      const serviceTokens: Array<{
        routePath: string;
        pageLabel: string;
        tokens: Set<string>;
      }> = [];

      for (const entry of fullHealth.entries) {
        titlesMap.set(entry.base.routePath, entry.effectiveTitle);
        descsMap.set(entry.base.routePath, entry.effectiveDescription);
      }

      for (const item of summary.items) {
        const tokens = new Set(
          item.effectiveTitle
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, ' ')
            .split(/\s+/)
            .filter(
              (w) =>
                w.length >= 2 &&
                !['and', 'for', 'the', 'with', 'uk', 'wpcarepoint'].includes(w)
            )
        );
        serviceTokens.push({
          routePath: item.routePath,
          pageLabel: item.pageLabel,
          tokens,
        });
      }

      return {
        allCatalogTitlesByRoute: titlesMap,
        allCatalogDescsByRoute: descsMap,
        otherServiceTokens: serviceTokens,
      };
    }, [fullHealth.entries, summary.items]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = summary.items.filter((item) => {
      if (tierFilter === 'core' && item.tier !== 'Core Service') return false;
      if (tierFilter === 'supporting' && item.tier !== 'Supporting Service')
        return false;
      if (tierFilter === 'hub' && item.tier !== 'Hub & Partner') return false;
      if (tierFilter === 'issues' && item.severity === 'healthy') return false;

      if (!q) return true;
      return (
        item.pageLabel.toLowerCase().includes(q) ||
        item.routePath.toLowerCase().includes(q) ||
        item.effectiveTitle.toLowerCase().includes(q) ||
        item.effectiveDescription.toLowerCase().includes(q) ||
        (item.primaryIssue || '').toLowerCase().includes(q)
      );
    });

    const sorted = [...list];
    if (sortBy === 'issues') {
      const sevWeight: Record<ServiceAuditSeverity, number> = {
        critical: 0,
        warning: 1,
        healthy: 2,
      };
      sorted.sort(
        (a, b) =>
          sevWeight[a.severity] - sevWeight[b.severity] ||
          a.checksPassed - b.checksPassed
      );
    } else if (sortBy === 'titlePx') {
      sorted.sort((a, b) => b.titlePixelWidth - a.titlePixelWidth);
    } else if (sortBy === 'descPx') {
      sorted.sort((a, b) => b.descPixelWidth - a.descPixelWidth);
    }
    return sorted;
  }, [summary.items, tierFilter, search, sortBy]);

  const selectedItem: ServiceMetadataAuditItem = useMemo(() => {
    return (
      summary.items.find((i) => i.routePath === selectedRoute) ||
      summary.items[0]
    );
  }, [summary.items, selectedRoute]);

  useEffect(() => {
    if (!selectedItem) return;
    setDraftTitle(selectedItem.effectiveTitle);
    setDraftDesc(selectedItem.effectiveDescription);
    setSandboxError(null);
    setSandboxSuccess(null);
  }, [
    selectedItem?.routePath,
    selectedItem?.effectiveTitle,
    selectedItem?.effectiveDescription,
  ]);

  const liveDraftAudit = useMemo(() => {
    if (!selectedItem) return null;
    return evaluateSingleServiceMetadataDraft(draftTitle, draftDesc, {
      routePath: selectedItem.routePath,
      tier: selectedItem.tier,
      topicKeywords: selectedItem.topicKeywords,
      allCatalogTitlesByRoute,
      allCatalogDescsByRoute,
      otherServiceTitleTokens: otherServiceTokens,
      robotsIndex: selectedItem.robotsIndex,
    });
  }, [
    selectedItem,
    draftTitle,
    draftDesc,
    allCatalogTitlesByRoute,
    allCatalogDescsByRoute,
    otherServiceTokens,
  ]);

  const hasUnsavedDraftChanges = Boolean(
    selectedItem &&
      (draftTitle.trim() !== selectedItem.effectiveTitle ||
        draftDesc.trim() !== selectedItem.effectiveDescription)
  );

  const selectedIndex = summary.items.findIndex(
    (i) => i.routePath === selectedItem?.routePath
  );

  const handleSelectPrevNext = (delta: -1 | 1) => {
    if (summary.items.length === 0) return;
    const nextIdx =
      (selectedIndex + delta + summary.items.length) % summary.items.length;
    setSelectedRoute(summary.items[nextIdx].routePath);
  };

  const handleRunAudit = () => {
    setReAuditTick((t) => t + 1);
    setLastAuditTime(
      new Date().toLocaleTimeString('en-GB', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    );
  };

  const handleExportCsv = () => {
    const csv = buildServiceMetadataAuditCsv(summary);
    const blob = new Blob(['\uFEFF' + csv], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `wpcarepoint-service-metadata-audit-${new Date()
      .toISOString()
      .slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const handleSaveSandbox = async () => {
    if (!selectedItem) return;
    setSandboxError(null);
    setSandboxSuccess(null);
    const cleanTitle = draftTitle.trim();
    const cleanDesc = draftDesc.trim();
    if (cleanTitle.length < 3) {
      setSandboxError('Meta title must be at least 3 characters.');
      return;
    }
    if (cleanDesc.length < 15) {
      setSandboxError('Meta description must be at least 15 characters.');
      return;
    }

    setSavingDraft(true);
    try {
      await onSave({
        routePath: selectedItem.routePath,
        pageLabel: selectedItem.pageLabel,
        metaTitle: cleanTitle,
        metaDescription: cleanDesc,
        ogTitle: selectedItem.override?.ogTitle || '',
        ogDescription: selectedItem.override?.ogDescription || '',
        robotsIndex: selectedItem.coreProtected
          ? true
          : selectedItem.robotsIndex,
        schemaType: selectedItem.schemaType,
      });
      setSandboxSuccess(
        `Saved updated metadata for ${selectedItem.routePath} to Firestore.`
      );
    } catch {
      setSandboxError(
        'Could not save metadata changes to Firestore. Verify permissions and try again.'
      );
    } finally {
      setSavingDraft(false);
    }
  };

  const handleRevertOverride = async (id: string, routePath: string) => {
    setResetting(true);
    setSandboxError(null);
    setSandboxSuccess(null);
    try {
      await onDelete(id, routePath);
      setConfirmResetId(null);
      setSandboxSuccess(`Reverted ${routePath} to built-in default metadata.`);
    } catch {
      setSandboxError(`Could not revert override for ${routePath}.`);
    } finally {
      setResetting(false);
    }
  };

  const issuesTotal = summary.warningCount + summary.criticalCount;

  return (
    <div className="space-y-5">
      {/* Analyzer Action Header */}
      <div className="rounded-xl border border-[#dde6eb] bg-white p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-[#57626c]">
            <span className="font-semibold uppercase tracking-[0.12em] text-[#00749c]">
              Service Pages SERP &amp; Metadata Audit
            </span>
            <span className="tabular-nums">· Audited {lastAuditTime} UK</span>
          </div>
          <p className="text-sm text-[#2e2e2e]">
            Audits character lengths, estimated Google UK pixel widths (580px headline / 920px snippet), cross-route duplicates, topic &amp; UK intent, and CTAs across all {summary.totalServices} service pages.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleRunAudit}
            className="inline-flex items-center gap-1.5 h-9 rounded-lg border border-[#ccd9e0] bg-white hover:border-[#00749c] px-3 text-xs font-semibold text-[#003b4f] cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5 text-[#00749c]" aria-hidden="true" />
            <span>Re-Run Audit</span>
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 h-9 rounded-lg bg-[#003b4f] hover:bg-[#00749c] px-3.5 text-xs font-semibold text-white cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Export Audit CSV</span>
          </button>
        </div>
      </div>

      {/* 4 Crisp Summary Metrics (Tabular Numerals, Hairline Borders, Explicit Icons) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-[#dde6eb] bg-white p-4 sm:p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#57626c]">
            Service Pages
          </p>
          <p className="mt-2 text-2xl font-semibold text-[#003b4f] font-mono tabular-nums">
            {summary.totalServices}
          </p>
          <p className="mt-1 text-xs text-[#57626c] font-mono tabular-nums">
            {summary.coreCount} Core · {summary.supportingCount} Support · {summary.hubPartnerCount} Hub/Partner
          </p>
        </div>

        <div className="rounded-xl border border-[#dde6eb] bg-white p-4 sm:p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#57626c]">
            Checks Passing
          </p>
          <p className="mt-2 text-2xl font-semibold text-[#003b4f] font-mono tabular-nums">
            {summary.totalChecksPassed}/{summary.totalChecksPossible}
          </p>
          <p className="mt-1 text-xs text-[#57626c] font-mono tabular-nums">
            {summary.healthyCount}/{summary.totalServices} pages passing all 8 rules
          </p>
        </div>

        <div className="rounded-xl border border-[#dde6eb] bg-white p-4 sm:p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#57626c]">
            Metadata Advisories
          </p>
          <div
            className={`mt-2 flex items-center gap-2 text-2xl font-semibold font-mono tabular-nums ${
              issuesTotal > 0 ? 'text-[#d97706]' : 'text-[#16a34a]'
            }`}
          >
            {issuesTotal > 0 ? (
              <AlertTriangle className="h-5 w-5 shrink-0" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
            )}
            <span>{issuesTotal}</span>
          </div>
          <p className="mt-1 text-xs text-[#57626c]">
            {issuesTotal > 0
              ? `${summary.criticalCount} critical · ${summary.warningCount} review`
              : 'All titles & descriptions healthy'}
          </p>
        </div>

        <div className="rounded-xl border border-[#dde6eb] bg-white p-4 sm:p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#57626c]">
            Collisions &amp; Overrides
          </p>
          <div
            className={`mt-2 flex items-center gap-2 text-2xl font-semibold font-mono tabular-nums ${
              summary.duplicateCollisions > 0 || summary.noindexCount > 0
                ? 'text-[#dc2626]'
                : 'text-[#003b4f]'
            }`}
          >
            {summary.duplicateCollisions > 0 || summary.noindexCount > 0 ? (
              <XCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="h-5 w-5 text-[#16a34a] shrink-0" aria-hidden="true" />
            )}
            <span>{summary.duplicateCollisions + summary.noindexCount}</span>
          </div>
          <p className="mt-1 text-xs text-[#57626c] font-mono tabular-nums">
            {summary.customisedCount} active CMS overrides
          </p>
        </div>
      </div>

      {/* Selected Service SERP Simulator & 8-Check Inspector */}
      {selectedItem && liveDraftAudit && (
        <section
          aria-label="Interactive service metadata inspector"
          className="rounded-xl border border-[#dde6eb] bg-white overflow-hidden"
        >
          {/* Inspector Top Bar */}
          <div className="border-b border-[#e9eff2] bg-[#f7f9fa] px-4 sm:px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-[#57626c]">
                <span className="font-semibold text-[#00749c]">
                  {selectedItem.tier}
                </span>
                <span>·</span>
                <span className="break-all">{selectedItem.routePath}</span>
                <span>·</span>
                <span>
                  {selectedItem.isCustomised
                    ? 'Firestore Override Active'
                    : 'Built-in Code Default'}
                </span>
              </div>
              <h2 className="text-base font-semibold text-[#003b4f] truncate mt-0.5">
                {selectedItem.pageLabel}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => handleSelectPrevNext(-1)}
                aria-label="Inspect previous service page"
                className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-[#ccd9e0] bg-white text-[#003b4f] hover:border-[#00749c] cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <span className="px-2 text-xs font-mono text-[#57626c] tabular-nums">
                {selectedIndex + 1}/{summary.items.length}
              </span>
              <button
                type="button"
                onClick={() => handleSelectPrevNext(1)}
                aria-label="Inspect next service page"
                className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-[#ccd9e0] bg-white text-[#003b4f] hover:border-[#00749c] cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <a
                href={selectedItem.routePath}
                target="_blank"
                rel="noopener noreferrer"
                className="h-8 inline-flex items-center gap-1 rounded-lg border border-[#ccd9e0] bg-white hover:border-[#00749c] px-2.5 text-xs font-semibold text-[#003b4f]"
              >
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
                <span>Live Page</span>
              </a>
              <button
                type="button"
                onClick={() => onOpenModalEditor(selectedItem.routePath)}
                className="h-8 inline-flex items-center gap-1 rounded-lg border border-[#ccd9e0] bg-white hover:border-[#00749c] px-2.5 text-xs font-semibold text-[#003b4f] cursor-pointer"
              >
                <SlidersHorizontal className="h-3 w-3 text-[#00749c]" aria-hidden="true" />
                <span>OG &amp; Schema</span>
              </button>
            </div>
          </div>

          {/* Two-Column Workbench (Hairline Divider, Zero Nested Cards) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#e9eff2]">
            {/* Left: Google UK SERP Preview + Live Title/Description Workbench */}
            <div className="lg:col-span-7 p-4 sm:p-5 space-y-4">
              {sandboxError && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800"
                >
                  {sandboxError}
                </div>
              )}
              {sandboxSuccess && (
                <div
                  role="status"
                  aria-live="polite"
                  className="rounded-lg border border-[#b3e4cc] bg-[#e7f7ef] px-3 py-2 text-xs text-[#0d653b] font-medium"
                >
                  {sandboxSuccess}
                </div>
              )}

              {/* Live SERP Preview Header */}
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-semibold uppercase tracking-wider text-[#57626c]">
                    <Globe className="h-3.5 w-3.5 text-[#00749c]" aria-hidden="true" />
                    <span>Google UK Snippet Preview</span>
                  </span>
                  <div
                    className="inline-flex rounded-lg border border-[#dde6eb] bg-[#f7f9fa] p-0.5"
                    role="group"
                    aria-label="SERP preview viewport"
                  >
                    <button
                      type="button"
                      onClick={() => setSerpDevice('desktop')}
                      className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                        serpDevice === 'desktop'
                          ? 'bg-white text-[#003b4f] shadow-xs'
                          : 'text-[#57626c] hover:text-[#003b4f]'
                      }`}
                    >
                      <Monitor className="h-3 w-3" aria-hidden="true" />
                      <span>Desktop</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSerpDevice('mobile')}
                      className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                        serpDevice === 'mobile'
                          ? 'bg-white text-[#003b4f] shadow-xs'
                          : 'text-[#57626c] hover:text-[#003b4f]'
                      }`}
                    >
                      <Smartphone className="h-3 w-3" aria-hidden="true" />
                      <span>Mobile</span>
                    </button>
                  </div>
                </div>

                {/* Realistic Google Search Result Box */}
                <div
                  className={`rounded-lg border border-[#e3ebef] bg-[#fcfdfe] p-4 space-y-1 transition-all ${
                    serpDevice === 'mobile' ? 'max-w-[380px]' : 'max-w-[612px]'
                  }`}
                >
                  <p className="text-xs text-[#202124] truncate">
                    wpcarepoint.co.uk › {selectedItem.routePath.replace(/^\/|\/$/g, '') || 'services'}
                  </p>
                  <p
                    className={`font-medium leading-snug text-[#1a0dab] ${
                      serpDevice === 'desktop' ? 'text-[18px] truncate' : 'text-[17px] line-clamp-2'
                    }`}
                  >
                    {draftTitle.trim() || selectedItem.defaultTitle}
                  </p>
                  <p className="text-[13px] text-[#4d5156] leading-[1.48] break-words">
                    {draftDesc.trim() || selectedItem.defaultDescription}
                  </p>
                </div>
              </div>

              {/* Sandbox Inputs with Real-time Char & Pixel Telemetry */}
              <div className="space-y-3 pt-1">
                <label className="block space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[#003b4f]">
                      Meta Title (What-If Analyzer &amp; Quick Editor)
                    </span>
                    <span
                      className={`font-mono tabular-nums ${
                        liveDraftAudit.titleLength > SEO_TITLE_RECOMMENDED_MAX ||
                        liveDraftAudit.titlePixelWidth > SERP_TITLE_DESKTOP_MAX_PX
                          ? 'text-[#dc2626] font-semibold'
                          : liveDraftAudit.titleLength < 30
                            ? 'text-[#d97706] font-semibold'
                            : 'text-[#16a34a] font-semibold'
                      }`}
                    >
                      {liveDraftAudit.titleLength}/{SEO_TITLE_RECOMMENDED_MAX} chars · ~
                      {liveDraftAudit.titlePixelWidth}/{SERP_TITLE_DESKTOP_MAX_PX}px
                    </span>
                  </div>
                  <input
                    type="text"
                    maxLength={BLUEPRINT_LIMITS.pageSeo.metaTitle}
                    value={draftTitle}
                    onChange={(e) => {
                      setDraftTitle(e.target.value);
                      setSandboxSuccess(null);
                    }}
                    className="w-full rounded-lg border border-[#ccd9e0] bg-white px-3.5 py-2 text-sm text-[#003b4f] focus:border-[#00749c] focus:outline-none focus:ring-2 focus:ring-[#00749c]/20"
                  />
                  <PixelBar
                    value={liveDraftAudit.titlePixelWidth}
                    max={SERP_TITLE_DESKTOP_MAX_PX}
                  />
                </label>

                <label className="block space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[#003b4f]">
                      Meta Description
                    </span>
                    <span
                      className={`font-mono tabular-nums ${
                        liveDraftAudit.descLength > SEO_DESCRIPTION_RECOMMENDED_MAX ||
                        liveDraftAudit.descPixelWidth > SERP_DESC_DESKTOP_MAX_PX
                          ? 'text-[#dc2626] font-semibold'
                          : liveDraftAudit.descLength < 110
                            ? 'text-[#d97706] font-semibold'
                            : 'text-[#16a34a] font-semibold'
                      }`}
                    >
                      {liveDraftAudit.descLength}/{SEO_DESCRIPTION_RECOMMENDED_MAX} chars · ~
                      {liveDraftAudit.descPixelWidth}/{SERP_DESC_DESKTOP_MAX_PX}px
                      {liveDraftAudit.descPixelWidth > SERP_DESC_MOBILE_WARN_PX &&
                      liveDraftAudit.descPixelWidth <= SERP_DESC_DESKTOP_MAX_PX
                        ? ' (Desktop Full)'
                        : ''}
                    </span>
                  </div>
                  <textarea
                    rows={3}
                    maxLength={BLUEPRINT_LIMITS.pageSeo.metaDescription}
                    value={draftDesc}
                    onChange={(e) => {
                      setDraftDesc(e.target.value);
                      setSandboxSuccess(null);
                    }}
                    className="w-full rounded-lg border border-[#ccd9e0] bg-white px-3.5 py-2 text-sm text-[#003b4f] focus:border-[#00749c] focus:outline-none focus:ring-2 focus:ring-[#00749c]/20"
                  />
                  <PixelBar
                    value={liveDraftAudit.descPixelWidth}
                    max={SERP_DESC_DESKTOP_MAX_PX}
                  />
                </label>
              </div>

              {/* Action Row & Override Diff */}
              <div className="pt-2 border-t border-[#e9eff2] flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={savingDraft || !hasUnsavedDraftChanges}
                    onClick={() => void handleSaveSandbox()}
                    className="inline-flex items-center gap-1.5 h-9 rounded-lg bg-[#00749c] hover:bg-[#003b4f] text-white px-3.5 text-xs font-semibold cursor-pointer disabled:opacity-50"
                  >
                    {savingDraft ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <Save className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span>
                      {savingDraft ? 'Saving...' : 'Save Live to Firestore'}
                    </span>
                  </button>

                  {hasUnsavedDraftChanges && (
                    <button
                      type="button"
                      onClick={() => {
                        setDraftTitle(selectedItem.effectiveTitle);
                        setDraftDesc(selectedItem.effectiveDescription);
                      }}
                      className="inline-flex items-center gap-1 h-9 rounded-lg border border-[#ccd9e0] px-3 text-xs font-semibold text-[#57626c] hover:text-[#003b4f] cursor-pointer"
                    >
                      Discard Draft
                    </button>
                  )}

                  {(draftTitle.trim() !== selectedItem.defaultTitle ||
                    draftDesc.trim() !== selectedItem.defaultDescription) && (
                    <button
                      type="button"
                      onClick={() => {
                        setDraftTitle(selectedItem.defaultTitle);
                        setDraftDesc(selectedItem.defaultDescription);
                      }}
                      className="inline-flex items-center gap-1 h-9 rounded-lg border border-[#ccd9e0] px-3 text-xs font-semibold text-[#003b4f] hover:border-[#00749c] cursor-pointer"
                    >
                      Load Built-in Default
                    </button>
                  )}
                </div>

                {selectedItem.override && canDelete && (
                  confirmResetId === selectedItem.override.id ? (
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={resetting}
                        onClick={() =>
                          void handleRevertOverride(
                            selectedItem.override!.id,
                            selectedItem.routePath
                          )
                        }
                        className="h-8 rounded-lg bg-red-600 text-white px-2.5 text-xs font-semibold cursor-pointer disabled:opacity-60"
                      >
                        {resetting ? 'Reverting...' : 'Confirm Reset'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmResetId(null)}
                        className="h-8 rounded-lg border border-[#dde6eb] px-2.5 text-xs text-[#2e2e2e] cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmResetId(selectedItem.override!.id)}
                      className="inline-flex items-center gap-1 h-9 rounded-lg border border-[#dde6eb] px-3 text-xs font-semibold text-[#57626c] hover:text-red-600 hover:bg-red-50 cursor-pointer"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Revert CMS Override</span>
                    </button>
                  )
                )}
              </div>

              {selectedItem.isCustomised && (
                <div className="pt-2 border-t border-[#e9eff2] text-xs space-y-1 text-[#57626c]">
                  <p className="font-semibold text-[#003b4f]">
                    Built-in Code Default Comparison
                  </p>
                  <p>
                    <span className="font-mono">Title:</span> {selectedItem.defaultTitle}
                  </p>
                  <p>
                    <span className="font-mono">Desc:</span> {selectedItem.defaultDescription}
                  </p>
                </div>
              )}
            </div>

            {/* Right: Deterministic 8-Point Audit Checklist */}
            <div className="lg:col-span-5 p-4 sm:p-5 space-y-3 bg-[#fcfdfe]">
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#e9eff2]">
                <div>
                  <h3 className="text-sm font-semibold text-[#003b4f]">
                    Diagnostic Audit ({liveDraftAudit.checksPassed}/
                    {liveDraftAudit.checksTotal})
                  </h3>
                  <p className="text-[11px] text-[#57626c]">
                    {hasUnsavedDraftChanges
                      ? 'Live sandbox results (unsaved)'
                      : 'Active canonical route diagnostics'}
                  </p>
                </div>
                <span
                  className={`inline-flex items-center gap-1 text-xs font-semibold ${
                    SEVERITY_META[liveDraftAudit.severity].textClass
                  }`}
                >
                  {(() => {
                    const SevIcon = SEVERITY_META[liveDraftAudit.severity].Icon;
                    return <SevIcon className="h-3.5 w-3.5" aria-hidden="true" />;
                  })()}
                  <span>{SEVERITY_META[liveDraftAudit.severity].label}</span>
                </span>
              </div>

              <ul className="divide-y divide-[#edf2f5]">
                {liveDraftAudit.checks.map((chk) => {
                  const meta = CHECK_STATUS_META[chk.status];
                  const Icon = meta.Icon;
                  return (
                    <li key={chk.id} className="py-2.5 first:pt-1 last:pb-1 space-y-1">
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-xs font-semibold text-[#003b4f]">
                          {chk.label}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 text-[11px] font-mono font-semibold shrink-0 ${meta.textClass}`}
                        >
                          <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{meta.label}</span>
                        </span>
                      </div>
                      <p className="text-xs text-[#57626c] leading-relaxed">
                        {chk.detail}
                      </p>
                      {chk.status !== 'pass' && chk.suggestion && (
                        <p className="text-[11px] font-medium text-[#00749c]">
                          Fix: {chk.suggestion}
                        </p>
                      )}
                    </li>
                  );
                })}
              </ul>

              <div className="pt-2 border-t border-[#e9eff2] flex items-center justify-between text-[11px] text-[#57626c]">
                <span className="inline-flex items-center gap-1 font-medium text-[#0d653b]">
                  <Lock className="h-3 w-3" aria-hidden="true" />
                  {selectedItem.robotsIndex ? 'index, follow' : 'noindex'}
                  {selectedItem.coreProtected ? ' (Core Protected)' : ''}
                </span>
                <span className="font-mono">{selectedItem.schemaType}</span>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Filter & Search Bar */}
      <div className="rounded-xl border border-[#dde6eb] bg-white p-4 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3">
        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 flex-1">
          <div className="relative flex-1 max-w-md">
            <Search
              className="h-4 w-4 text-[#57626c] absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Search service routes and metadata"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search service page, route, title, or diagnostic..."
              className="w-full rounded-lg border border-[#ccd9e0] bg-white pl-9 pr-3.5 py-2 text-sm text-[#003b4f] focus:border-[#00749c] focus:outline-none focus:ring-2 focus:ring-[#00749c]/20"
            />
          </div>

          <div className="inline-flex items-center gap-1.5 shrink-0">
            <ArrowUpDown className="h-3.5 w-3.5 text-[#57626c]" aria-hidden="true" />
            <label htmlFor="wpc-service-audit-sort" className="sr-only">
              Sort service audit list
            </label>
            <select
              id="wpc-service-audit-sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortMode)}
              className="rounded-lg border border-[#ccd9e0] bg-white px-2.5 py-2 text-xs font-semibold text-[#003b4f] focus:border-[#00749c] focus:outline-none"
            >
              <option value="tier">Sort: Service Tier</option>
              <option value="issues">Sort: Issues First</option>
              <option value="titlePx">Sort: Title Width (px)</option>
              <option value="descPx">Sort: Description Width (px)</option>
            </select>
          </div>
        </div>

        <div
          className="flex flex-wrap items-center gap-1.5"
          role="group"
          aria-label="Filter analysed service pages"
        >
          {(
            [
              { id: 'all', label: `All (${summary.totalServices})` },
              { id: 'core', label: `Core (${summary.coreCount})` },
              { id: 'supporting', label: `Supporting (${summary.supportingCount})` },
              { id: 'hub', label: `Hub & Partner (${summary.hubPartnerCount})` },
              { id: 'issues', label: `Advisories (${issuesTotal})` },
            ] as const
          ).map((btn) => (
            <button
              key={btn.id}
              type="button"
              onClick={() => setTierFilter(btn.id)}
              className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                tierFilter === btn.id
                  ? 'border-[#003b4f] bg-[#003b4f] text-white'
                  : 'border-[#dde6eb] bg-white text-[#2e2e2e] hover:border-[#00749c]'
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>
      </div>

      {/* Desktop Service Audit Matrix */}
      <div className="hidden md:block overflow-x-auto rounded-xl border border-[#dde6eb] bg-white">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="border-b border-[#e9eff2] bg-[#f7f9fa] text-xs font-semibold text-[#57626c]">
              <th className="px-4 py-3">Service Page</th>
              <th className="px-4 py-3">Meta Title &amp; Description</th>
              <th className="px-4 py-3 whitespace-nowrap">Length / SERP Width</th>
              <th className="px-4 py-3 whitespace-nowrap">Audit Result</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#e9eff2]">
            {filteredItems.length === 0 ? (
              <tr>
                <td
                  colSpan={5}
                  className="px-4 py-10 text-center text-sm text-[#57626c]"
                >
                  No service pages match your current filter. Try switching to &ldquo;All ({summary.totalServices})&rdquo;.
                </td>
              </tr>
            ) : (
              filteredItems.map((item) => {
                const isSelected = selectedItem?.routePath === item.routePath;
                const sevMeta = SEVERITY_META[item.severity];
                const SevIcon = sevMeta.Icon;

                return (
                  <tr
                    key={item.routePath}
                    onClick={() => setSelectedRoute(item.routePath)}
                    className={`align-top cursor-pointer transition-colors ${
                      isSelected ? 'bg-[#eef7fa]' : 'hover:bg-[#f9fbfc]'
                    }`}
                  >
                    <td className="px-4 py-3.5 max-w-[230px]">
                      <p className="font-semibold text-[#003b4f] text-xs leading-snug">
                        {item.pageLabel}
                      </p>
                      <p className="font-mono text-[11px] text-[#00749c] break-all mt-0.5">
                        {item.routePath}
                      </p>
                      <p className="text-[11px] text-[#57626c] mt-1">
                        {item.tier}
                        {item.isCustomised ? ' · CMS Override' : ''}
                      </p>
                    </td>

                    <td className="px-4 py-3.5 max-w-md space-y-1">
                      <p className="font-semibold text-[#003b4f] text-xs leading-snug">
                        {item.effectiveTitle}
                      </p>
                      <p className="text-xs text-[#57626c] line-clamp-2 leading-relaxed">
                        {item.effectiveDescription}
                      </p>
                      {item.primaryIssue && (
                        <p className="text-[11px] font-medium text-[#d97706] pt-0.5">
                          {item.primaryIssue}
                        </p>
                      )}
                    </td>

                    <td className="px-4 py-3.5 text-xs font-mono tabular-nums whitespace-nowrap space-y-1.5 min-w-[165px]">
                      <div className="space-y-0.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[#57626c]">T:</span>
                          <span
                            className={
                              item.titleLength > SEO_TITLE_RECOMMENDED_MAX ||
                              item.titlePixelWidth > SERP_TITLE_DESKTOP_MAX_PX
                                ? 'text-[#dc2626] font-semibold'
                                : 'text-[#003b4f]'
                            }
                          >
                            {item.titleLength}ch · ~{item.titlePixelWidth}px
                          </span>
                        </div>
                        <PixelBar
                          value={item.titlePixelWidth}
                          max={SERP_TITLE_DESKTOP_MAX_PX}
                        />
                      </div>

                      <div className="space-y-0.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[#57626c]">D:</span>
                          <span
                            className={
                              item.descLength > SEO_DESCRIPTION_RECOMMENDED_MAX ||
                              item.descPixelWidth > SERP_DESC_DESKTOP_MAX_PX
                                ? 'text-[#dc2626] font-semibold'
                                : 'text-[#57626c]'
                            }
                          >
                            {item.descLength}ch · ~{item.descPixelWidth}px
                          </span>
                        </div>
                        <PixelBar
                          value={item.descPixelWidth}
                          max={SERP_DESC_DESKTOP_MAX_PX}
                        />
                      </div>
                    </td>

                    <td className="px-4 py-3.5 text-xs whitespace-nowrap space-y-1">
                      <span
                        className={`inline-flex items-center gap-1 font-semibold ${sevMeta.textClass}`}
                      >
                        <SevIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>{sevMeta.label}</span>
                      </span>
                      <p className="font-mono text-[11px] text-[#57626c] tabular-nums">
                        {item.checksPassed}/{item.checksTotal} checks
                      </p>
                    </td>

                    <td
                      className="px-4 py-3.5 text-right whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedRoute(item.routePath)}
                          className={`h-8 rounded-lg border px-2.5 text-xs font-semibold cursor-pointer ${
                            isSelected
                              ? 'border-[#003b4f] bg-[#003b4f] text-white'
                              : 'border-[#dde6eb] bg-white text-[#003b4f] hover:border-[#00749c]'
                          }`}
                        >
                          {isSelected ? 'Inspecting' : 'Inspect'}
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenModalEditor(item.routePath)}
                          aria-label={`Edit full SEO metadata for ${item.pageLabel}`}
                          className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-[#dde6eb] bg-white text-[#57626c] hover:text-[#00749c] hover:border-[#00749c] cursor-pointer"
                        >
                          <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Mobile Audit Cards */}
      <div className="md:hidden space-y-3">
        {filteredItems.length === 0 ? (
          <div className="rounded-xl border border-[#dde6eb] bg-white p-6 text-center text-sm text-[#57626c]">
            No service pages match your current filter.
          </div>
        ) : (
          filteredItems.map((item) => {
            const isSelected = selectedItem?.routePath === item.routePath;
            const sevMeta = SEVERITY_META[item.severity];
            const SevIcon = sevMeta.Icon;

            return (
              <div
                key={item.routePath}
                className={`rounded-xl border p-4 space-y-2.5 ${
                  isSelected
                    ? 'border-[#00749c] bg-[#eef7fa]'
                    : 'border-[#dde6eb] bg-white'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#003b4f] truncate">
                      {item.pageLabel}
                    </p>
                    <p className="text-xs font-mono text-[#00749c] break-all">
                      {item.routePath}
                    </p>
                    <p className="text-[11px] text-[#57626c] mt-0.5">
                      {item.tier}
                      {item.isCustomised ? ' · CMS Override' : ''}
                    </p>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 text-xs font-semibold shrink-0 ${sevMeta.textClass}`}
                  >
                    <SevIcon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {item.checksPassed}/{item.checksTotal}
                    </span>
                  </span>
                </div>

                <p className="text-xs font-semibold text-[#003b4f]">
                  {item.effectiveTitle}
                </p>
                <p className="text-xs text-[#57626c] line-clamp-2">
                  {item.effectiveDescription}
                </p>
                {item.primaryIssue && (
                  <p className="text-[11px] text-[#d97706] font-medium">
                    {item.primaryIssue}
                  </p>
                )}

                <div className="pt-2 border-t border-[#e9eff2] flex items-center justify-between gap-2 text-xs">
                  <span className="font-mono text-[#57626c] tabular-nums">
                    T {item.titleLength}ch (~{item.titlePixelWidth}px) · D{' '}
                    {item.descLength}ch (~{item.descPixelWidth}px)
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setSelectedRoute(item.routePath)}
                      className="h-8 rounded-lg border border-[#ccd9e0] bg-white px-2.5 text-xs font-semibold text-[#003b4f] cursor-pointer"
                    >
                      {isSelected ? 'Selected' : 'Inspect'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenModalEditor(item.routePath)}
                      className="h-8 rounded-lg border border-[#ccd9e0] bg-white px-2.5 text-xs font-semibold text-[#003b4f] cursor-pointer"
                    >
                      Edit
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
