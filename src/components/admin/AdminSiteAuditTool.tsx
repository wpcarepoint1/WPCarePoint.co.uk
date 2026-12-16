import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Copy,
  Download,
  Edit3,
  ExternalLink,
  FileCode2,
  Gauge,
  Globe,
  Image as ImageIcon,
  Loader2,
  Monitor,
  RefreshCw,
  Search,
  ShieldCheck,
  Smartphone,
  Trash2,
  XCircle,
} from 'lucide-react';
import { isStaticAdminSession } from '../../lib/adminService';
import { getCanonicalRouteCatalog } from '../../lib/seoRegistry';
import type {
  AuditStrategy,
  CwvSeoAuditReport,
  MetricRating,
  RecommendationCategory,
  RecommendationSeverity,
  StructuredRecommendation,
} from '../../types/cwvAudit';

interface AdminSiteAuditToolProps {
  authToken: string | null;
  onOpenRouteEditor?: (routePath: string) => void;
}

type ReportInspectorTab = 'recommendations' | 'serp-seo' | 'assets-headers';
type SeverityFilter = 'all' | 'actionable' | RecommendationSeverity;
type CategoryFilter = 'all' | RecommendationCategory;

const LOCAL_HISTORY_KEY = 'wpc_admin_cwv_seo_audits_v1';
const MAX_HISTORY_ITEMS = 8;

const CATEGORY_LABELS: Record<RecommendationCategory, string> = {
  lcp: 'CWV · LCP',
  inp: 'CWV · INP',
  cls: 'CWV · CLS',
  'technical-seo': 'Technical SEO',
  'on-page-seo': 'On-Page SEO',
  'structured-data': 'Structured Data & Social',
  'security-caching': 'Security & Caching',
};

const SEVERITY_CONFIG: Record<
  RecommendationSeverity,
  {
    label: string;
    borderClass: string;
    accentTextClass: string;
    Icon: typeof CheckCircle2;
  }
> = {
  critical: {
    label: 'Critical',
    borderClass: 'border-red-200 bg-red-50/40',
    accentTextClass: 'text-[#b91c1c]',
    Icon: XCircle,
  },
  high: {
    label: 'High Priority',
    borderClass: 'border-[#f5d08a] bg-[#fffaf0]',
    accentTextClass: 'text-[#8a5300]',
    Icon: AlertTriangle,
  },
  medium: {
    label: 'Opportunity',
    borderClass: 'border-[#b9dfed] bg-[#f5fafc]',
    accentTextClass: 'text-[#005f80]',
    Icon: AlertCircle,
  },
  pass: {
    label: 'Passed',
    borderClass: 'border-[#bfe5d0] bg-[#f4fbf7]',
    accentTextClass: 'text-[#0d653b]',
    Icon: CheckCircle2,
  },
};

const RATING_META: Record<
  MetricRating,
  { label: string; textClass: string; barClass: string }
> = {
  good: { label: 'Good', textClass: 'text-[#0d653b]', barClass: 'bg-[#0d653b]' },
  'needs-improvement': {
    label: 'Needs Improvement',
    textClass: 'text-[#8a5300]',
    barClass: 'bg-[#d97706]',
  },
  poor: { label: 'Poor', textClass: 'text-[#b91c1c]', barClass: 'bg-[#dc2626]' },
  unknown: { label: 'Pending', textClass: 'text-[#57626c]', barClass: 'bg-[#9aa8b4]' },
};

function scoreColorClass(score: number | null): string {
  if (score === null) return 'text-[#57626c]';
  if (score >= 90) return 'text-[#0d653b]';
  if (score >= 50) return 'text-[#8a5300]';
  return 'text-[#b91c1c]';
}

function scoreBarClass(score: number | null): string {
  if (score === null) return 'bg-[#9aa8b4]';
  if (score >= 90) return 'bg-[#0d653b]';
  if (score >= 50) return 'bg-[#d97706]';
  return 'bg-[#dc2626]';
}

function isSafeHttpUrl(url: string): boolean {
  return url.startsWith('https://') || url.startsWith('http://');
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  return `${(bytes / 1024).toFixed(1)} KB`;
}

function csvEscape(val: string): string {
  const clean = val.replace(/\r?\n/g, ' ');
  return `"${clean.replace(/"/g, '""')}"`;
}

function buildRecommendationsCsv(report: CwvSeoAuditReport): string {
  const headers = [
    'URL',
    'Strategy',
    'Audited At',
    'Severity',
    'Category',
    'Tags',
    'Title',
    'Measured Value',
    'Target Value',
    'Estimated Gain',
    'Summary',
    'Action Steps',
  ];
  const rows = report.recommendations.map((rec) => [
    report.finalUrl,
    report.strategy,
    report.auditedAt,
    rec.severity.toUpperCase(),
    CATEGORY_LABELS[rec.category],
    rec.tags.join(' | '),
    rec.title,
    rec.measuredValue,
    rec.targetValue,
    rec.estimatedGain || '',
    rec.summary,
    rec.actionSteps.join(' -> '),
  ]);
  return [headers, ...rows].map((row) => row.map(csvEscape).join(',')).join('\n');
}

function buildMarkdownActionPlan(report: CwvSeoAuditReport): string {
  const lines: string[] = [
    `# Core Web Vitals & SEO Audit — ${report.finalUrl}`,
    `Strategy: ${report.strategy.toUpperCase()} | Status: HTTP ${report.httpStatus} | TTFB: ${report.ttfbMs} ms | Audited: ${new Date(report.auditedAt).toLocaleString('en-GB')}`,
    `Scores — Performance: ${report.scores.performance}/100 | SEO: ${report.scores.seo}/100 | CWV Readiness: ${report.scores.cwvReadiness}/100`,
    '',
    '## Core Web Vitals',
    ...report.vitals.map(
      (v) => `- **${v.label}**: ${v.displayValue} (${v.rating}, target ${v.targetValue})`
    ),
    '',
    '## Structured Optimisation Recommendations',
  ];

  for (const rec of report.recommendations) {
    lines.push(
      `### [${rec.severity.toUpperCase()}] ${rec.title}`,
      `- Category: ${CATEGORY_LABELS[rec.category]} (${rec.tags.join(', ')})`,
      `- Measured: \`${rec.measuredValue}\` | Target: \`${rec.targetValue}\`${rec.estimatedGain ? ` | Gain: ${rec.estimatedGain}` : ''}`,
      `- ${rec.summary}`,
      ...rec.actionSteps.map((step, i) => `  ${i + 1}. ${step}`),
      ''
    );
  }
  return lines.join('\n');
}

function loadSavedHistory(): CwvSeoAuditReport[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as CwvSeoAuditReport[]).slice(0, MAX_HISTORY_ITEMS) : [];
  } catch {
    return [];
  }
}

export function AdminSiteAuditTool({
  authToken,
  onOpenRouteEditor,
}: AdminSiteAuditToolProps) {
  const canonicalCatalog = useMemo(() => getCanonicalRouteCatalog(), []);
  const quickPresetRoutes = useMemo(
    () =>
      canonicalCatalog.slice(0, 14).map((entry) => ({
        label: entry.pageLabel,
        routePath: entry.routePath,
        url: entry.canonicalUrl,
      })),
    [canonicalCatalog]
  );

  const [urlInput, setUrlInput] = useState('https://wpcarepoint.co.uk/');
  const [strategy, setStrategy] = useState<AuditStrategy>('mobile');
  const [running, setRunning] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [report, setReport] = useState<CwvSeoAuditReport | null>(() => {
    const saved = loadSavedHistory();
    return saved[0] ?? null;
  });
  const [history, setHistory] = useState<CwvSeoAuditReport[]>(() => loadSavedHistory());

  const [inspectorTab, setInspectorTab] = useState<ReportInspectorTab>('recommendations');
  const [severityFilter, setSeverityFilter] = useState<SeverityFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [recSearch, setRecSearch] = useState('');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [copiedMarkdown, setCopiedMarkdown] = useState(false);
  const [serpDevice, setSerpDevice] = useState<AuditStrategy>('desktop');

  useEffect(() => {
    try {
      window.localStorage.setItem(
        LOCAL_HISTORY_KEY,
        JSON.stringify(history.slice(0, MAX_HISTORY_ITEMS))
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [history]);

  const executeAudit = async (targetUrl: string, targetStrategy: AuditStrategy) => {
    const cleanUrl = targetUrl.trim();
    if (!cleanUrl) {
      setErrorMsg('Please enter a public URL to test.');
      return;
    }
    if (!authToken) {
      setErrorMsg('Unlock the admin workspace with your password before running a live URL audit.');
      return;
    }

    if (isStaticAdminSession(authToken)) {
      setErrorMsg(
        'Live URL HTML auditing requires the WPCarePoint backend server (/api/admin/cwv-seo-audit). Run npm run dev or deploy the full-stack Node service to run server-side audits.'
      );
      return;
    }

    setRunning(true);
    setErrorMsg(null);
    setCopiedMarkdown(false);

    try {
      const response = await fetch('/api/admin/cwv-seo-audit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          url: cleanUrl,
          strategy: targetStrategy,
        }),
      });

      const contentType = response.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        throw new Error(
          'Live URL auditing requires the WPCarePoint backend server (/api/admin/cwv-seo-audit). Run npm run dev or deploy the full-stack Node service to enable server-side scanning.'
        );
      }

      const payload = (await response.json()) as CwvSeoAuditReport & { error?: string };
      if (!response.ok) {
        throw new Error(payload.error || `Audit failed with HTTP ${response.status}.`);
      }

      setReport(payload);
      setSerpDevice(payload.strategy);
      setInspectorTab('recommendations');
      setSeverityFilter('all');
      setCategoryFilter('all');
      setRecSearch('');

      // Expand critical and high items by default for rapid triage
      const autoExpand: Record<string, boolean> = {};
      for (const rec of payload.recommendations) {
        if (rec.severity === 'critical' || rec.severity === 'high') {
          autoExpand[rec.id] = true;
        }
      }
      setExpandedIds(autoExpand);

      setHistory((prev) => {
        const deduped = prev.filter(
          (item) =>
            !(
              item.finalUrl === payload.finalUrl &&
              item.strategy === payload.strategy
            )
        );
        return [payload, ...deduped].slice(0, MAX_HISTORY_ITEMS);
      });
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Could not complete Core Web Vitals & SEO audit.'
      );
    } finally {
      setRunning(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void executeAudit(urlInput, strategy);
  };

  const matchedWpcRoute = useMemo(() => {
    if (!report) return null;
    try {
      const parsed = new URL(report.finalUrl);
      if (parsed.hostname.replace(/^www\./, '').toLowerCase() !== 'wpcarepoint.co.uk') {
        return null;
      }
      const normPath = parsed.pathname.endsWith('/')
        ? parsed.pathname
        : `${parsed.pathname}/`;
      return canonicalCatalog.find((c) => c.routePath === normPath) ?? null;
    } catch {
      return null;
    }
  }, [report, canonicalCatalog]);

  const filteredRecommendations = useMemo(() => {
    if (!report) return [];
    const q = recSearch.trim().toLowerCase();
    return report.recommendations.filter((rec) => {
      if (severityFilter === 'actionable' && rec.severity === 'pass') return false;
      if (
        severityFilter !== 'all' &&
        severityFilter !== 'actionable' &&
        rec.severity !== severityFilter
      ) {
        return false;
      }
      if (categoryFilter !== 'all' && rec.category !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      return (
        rec.title.toLowerCase().includes(q) ||
        rec.summary.toLowerCase().includes(q) ||
        rec.measuredValue.toLowerCase().includes(q) ||
        rec.actionSteps.some((s) => s.toLowerCase().includes(q)) ||
        rec.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [report, severityFilter, categoryFilter, recSearch]);

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const downloadFile = (filename: string, content: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleCopyMarkdown = async () => {
    if (!report) return;
    try {
      await navigator.clipboard.writeText(buildMarkdownActionPlan(report));
      setCopiedMarkdown(true);
      window.setTimeout(() => setCopiedMarkdown(false), 2500);
    } catch {
      setErrorMsg('Clipboard access unavailable. Use Export JSON or Export CSV instead.');
    }
  };

  const renderRecommendationCard = (rec: StructuredRecommendation) => {
    const meta = SEVERITY_CONFIG[rec.severity];
    const StatusIcon = meta.Icon;
    const isExpanded = Boolean(expandedIds[rec.id]);

    return (
      <article
        key={rec.id}
        className={`rounded-2xl border p-4 sm:p-5 transition-colors ${meta.borderClass}`}
      >
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
          <div className="space-y-1.5 min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-mono">
              <span className={`inline-flex items-center gap-1.5 font-semibold ${meta.accentTextClass}`}>
                <StatusIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                {meta.label}
              </span>
              <span className="text-[#9aa8b4]" aria-hidden="true">·</span>
              <span className="text-[#3f4a54] font-semibold">
                {CATEGORY_LABELS[rec.category]}
              </span>
              <span className="text-[#9aa8b4]" aria-hidden="true">·</span>
              <span className="text-[#57626c]">
                {rec.tags.join(' · ')}
              </span>
              <span className="text-[#9aa8b4]" aria-hidden="true">·</span>
              <span className="text-[#57626c]">
                {rec.source === 'lighthouse' ? 'Google Lighthouse' : 'Live DOM Inspector'}
              </span>
            </div>

            <h3 className="text-sm sm:text-base font-semibold text-[#003b4f] leading-snug">
              {rec.title}
            </h3>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#2e2e2e] pt-0.5">
              <span>
                <strong className="font-semibold text-[#003b4f]">Measured:</strong>{' '}
                <code className="font-mono text-[#003b4f] bg-white/80 px-1.5 py-0.5 rounded border border-[#dde6eb]">
                  {rec.measuredValue}
                </code>
              </span>
              <span>
                <strong className="font-semibold text-[#003b4f]">Target:</strong>{' '}
                <span className="font-mono text-[#57626c]">{rec.targetValue}</span>
              </span>
              {rec.estimatedGain && (
                <span className="font-semibold text-[#0d653b]">
                  Impact: {rec.estimatedGain}
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => toggleExpand(rec.id)}
            aria-expanded={isExpanded}
            className="inline-flex items-center gap-1.5 self-start shrink-0 rounded-xl border border-[#ccd9e0] bg-white hover:border-[#00749c] px-3 py-1.5 text-xs font-semibold text-[#003b4f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] cursor-pointer"
          >
            {isExpanded ? (
              <>
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Hide Steps</span>
              </>
            ) : (
              <>
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Fix Steps ({rec.actionSteps.length})</span>
              </>
            )}
          </button>
        </div>

        {isExpanded && (
          <div className="mt-4 pt-3.5 border-t border-[#dde6eb]/80 space-y-3">
            <p className="text-xs sm:text-sm text-[#2e2e2e] leading-relaxed">
              {rec.summary}
            </p>

            {rec.affectedItems && rec.affectedItems.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#57626c]">
                  Detected on Page
                </p>
                <ul className="space-y-1 rounded-xl border border-[#dde6eb] bg-white p-2.5">
                  {rec.affectedItems.map((item, idx) => (
                    <li
                      key={`${rec.id}-item-${idx}`}
                      className="text-xs font-mono text-[#003b4f] break-all"
                    >
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#57626c]">
                Recommended Optimisation Steps
              </p>
              <ol className="space-y-1.5 pl-4 list-decimal text-xs sm:text-sm text-[#003b4f]">
                {rec.actionSteps.map((step, idx) => (
                  <li key={`${rec.id}-step-${idx}`} className="leading-relaxed">
                    {step}
                  </li>
                ))}
              </ol>
            </div>
          </div>
        )}
      </article>
    );
  };

  return (
    <div className="space-y-5">
      {/* Scanner Form */}
      <section
        aria-label="Live URL Core Web Vitals and SEO Audit Runner"
        className="rounded-2xl border border-[#dde6eb] bg-white p-4 sm:p-6 space-y-4"
      >
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2">
          <div>
            <h2 className="text-base sm:text-lg font-semibold text-[#003b4f]">
              Live Core Web Vitals &amp; SEO URL Auditor
            </h2>
            <p className="text-xs sm:text-sm text-[#57626c] mt-0.5">
              Test any public webpage URL for TTFB, LCP/INP/CLS readiness, Lighthouse scores, structured JSON-LD schema, and actionable optimisation steps.
            </p>
          </div>
          <div className="inline-flex items-center gap-1 rounded-xl border border-[#dde6eb] bg-[#f7f9fa] p-1 self-start">
            <button
              type="button"
              onClick={() => setStrategy('mobile')}
              aria-pressed={strategy === 'mobile'}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                strategy === 'mobile'
                  ? 'bg-[#003b4f] text-white'
                  : 'text-[#2e2e2e] hover:text-[#003b4f]'
              }`}
            >
              <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Mobile</span>
            </button>
            <button
              type="button"
              onClick={() => setStrategy('desktop')}
              aria-pressed={strategy === 'desktop'}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                strategy === 'desktop'
                  ? 'bg-[#003b4f] text-white'
                  : 'text-[#2e2e2e] hover:text-[#003b4f]'
              }`}
            >
              <Monitor className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Desktop</span>
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-3">
          <div className="lg:col-span-6 relative">
            <label htmlFor="wpc-cwv-url-input" className="sr-only">
              Target public URL to audit
            </label>
            <Globe
              className="h-4 w-4 text-[#57626c] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="wpc-cwv-url-input"
              type="text"
              inputMode="url"
              required
              disabled={running}
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="https://wpcarepoint.co.uk/ or any public URL"
              className="w-full min-h-[44px] rounded-xl border border-[#ccd9e0] bg-white pl-10 pr-3.5 py-2.5 text-sm text-[#003b4f] placeholder:text-[#7c8a96] focus:border-[#00749c] focus:outline-none focus:ring-2 focus:ring-[#00749c]/20 disabled:opacity-60"
            />
          </div>

          <div className="lg:col-span-4">
            <label htmlFor="wpc-cwv-preset-select" className="sr-only">
              Quick-select a WPCarePoint canonical URL
            </label>
            <select
              id="wpc-cwv-preset-select"
              disabled={running}
              value={
                quickPresetRoutes.some((r) => r.url === urlInput.trim())
                  ? urlInput.trim()
                  : ''
              }
              onChange={(e) => {
                if (e.target.value) {
                  setUrlInput(e.target.value);
                }
              }}
              className="w-full min-h-[44px] rounded-xl border border-[#ccd9e0] bg-white px-3.5 py-2.5 text-sm text-[#003b4f] focus:border-[#00749c] focus:outline-none focus:ring-2 focus:ring-[#00749c]/20 disabled:opacity-60"
            >
              <option value="">Quick-pick WPCarePoint URL…</option>
              {quickPresetRoutes.map((preset) => (
                <option key={preset.routePath} value={preset.url}>
                  {preset.label} ({preset.routePath})
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <button
              type="submit"
              disabled={running}
              className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#00749c] hover:bg-[#003b4f] disabled:opacity-60 text-white px-4 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] focus-visible:ring-offset-2 cursor-pointer"
            >
              {running ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Auditing…</span>
                </>
              ) : (
                <>
                  <Activity className="h-4 w-4" aria-hidden="true" />
                  <span>Run Audit</span>
                </>
              )}
            </button>
          </div>
        </form>

        {errorMsg && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs sm:text-sm text-red-800 flex items-start justify-between gap-3"
          >
            <span>{errorMsg}</span>
            <button
              type="button"
              onClick={() => setErrorMsg(null)}
              className="font-semibold underline underline-offset-2 shrink-0 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Recent Audits Switcher */}
        {history.length > 0 && (
          <div className="pt-2 border-t border-[#eef3f6] flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#57626c] mr-1">
                Recent Runs:
              </span>
              {history.map((item) => {
                const isSelected = report?.auditId === item.auditId;
                return (
                  <button
                    key={item.auditId}
                    type="button"
                    onClick={() => {
                      setReport(item);
                      setUrlInput(item.finalUrl);
                      setStrategy(item.strategy);
                      setSerpDevice(item.strategy);
                    }}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-mono transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-[#003b4f] bg-[#003b4f] text-white'
                        : 'border-[#dde6eb] bg-[#f7f9fa] text-[#003b4f] hover:border-[#00749c]'
                    }`}
                  >
                    {item.hostname}
                    {new URL(item.finalUrl).pathname !== '/'
                      ? new URL(item.finalUrl).pathname.slice(0, 18)
                      : '/'}{' '}
                    · {item.strategy === 'mobile' ? 'M' : 'D'} · {item.scores.performance}/{item.scores.seo}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => {
                setHistory([]);
                window.localStorage.removeItem(LOCAL_HISTORY_KEY);
              }}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#57626c] hover:text-[#b91c1c] cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Clear History</span>
            </button>
          </div>
        )}
      </section>

      {/* Initial Empty / Quick-Start State */}
      {!report && !running && (
        <section className="rounded-2xl border border-dashed border-[#c7d6df] bg-white p-6 sm:p-8 text-center space-y-4">
          <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#e6f5fa] text-[#00749c]">
            <Gauge className="h-6 w-6" aria-hidden="true" />
          </div>
          <div className="max-w-xl mx-auto space-y-1.5">
            <h3 className="text-base font-semibold text-[#003b4f]">
              Ready to Benchmark Core Web Vitals &amp; SEO
            </h3>
            <p className="text-xs sm:text-sm text-[#57626c] leading-relaxed">
              Enter any public website or pick a canonical WPCarePoint UK route above and select <strong>Run Audit</strong> to inspect live TTFB latency, LCP/INP/CLS readiness, Lighthouse opportunities, heading/meta/JSON-LD hygiene, and exportable engineering fixes.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-2 pt-1">
            {[
              { label: 'Audit WPCarePoint Homepage', url: 'https://wpcarepoint.co.uk/' },
              {
                label: 'Audit Speed Service',
                url: 'https://wpcarepoint.co.uk/wordpress-speed-optimisation/',
              },
              { label: 'Audit All Services Hub', url: 'https://wpcarepoint.co.uk/services/' },
            ].map((sample) => (
              <button
                key={sample.url}
                type="button"
                onClick={() => {
                  setUrlInput(sample.url);
                  void executeAudit(sample.url, strategy);
                }}
                className="rounded-xl border border-[#ccd9e0] bg-[#f7f9fa] hover:border-[#00749c] hover:bg-white px-3.5 py-2 text-xs font-semibold text-[#003b4f] transition-colors cursor-pointer"
              >
                {sample.label}
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Active Audit Report */}
      {report && (
        <div className="space-y-5">
          {/* Audited URL Header & Summary */}
          <section className="rounded-2xl border border-[#dde6eb] bg-white p-4 sm:p-5 space-y-4">
            <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-mono text-[#57626c]">
                  <span
                    className={`font-semibold ${
                      report.httpStatus >= 200 && report.httpStatus < 300
                        ? 'text-[#0d653b]'
                        : 'text-[#b91c1c]'
                    }`}
                  >
                    HTTP {report.httpStatus}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{report.strategy.toUpperCase()}</span>
                  <span aria-hidden="true">·</span>
                  <span>TTFB {report.ttfbMs} ms</span>
                  <span aria-hidden="true">·</span>
                  <span>{report.redirects.length} redirects</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    Audited{' '}
                    {new Date(report.auditedAt).toLocaleTimeString('en-GB', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm sm:text-base font-semibold text-[#003b4f] break-all">
                    {report.finalUrl}
                  </h3>
                  {isSafeHttpUrl(report.finalUrl) && (
                    <a
                      href={report.finalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Open ${report.finalUrl} in new tab`}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#00749c] hover:text-[#003b4f]"
                    >
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  )}
                </div>

                <p className="text-xs sm:text-sm text-[#2e2e2e]">
                  {report.summary.headline}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {matchedWpcRoute && onOpenRouteEditor && (
                  <button
                    type="button"
                    onClick={() => onOpenRouteEditor(matchedWpcRoute.routePath)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#003b4f] hover:bg-[#00749c] text-white px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Edit Route SEO Override</span>
                  </button>
                )}
                <button
                  type="button"
                  disabled={running}
                  onClick={() => void executeAudit(report.requestedUrl, strategy)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#ccd9e0] bg-white hover:border-[#00749c] px-3.5 py-2 text-xs font-semibold text-[#003b4f] transition-colors cursor-pointer disabled:opacity-60"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Re-Scan ({strategy})</span>
                </button>
              </div>
            </div>

            {report.psi.status === 'unavailable' && report.psi.unavailableReason && (
              <div
                role="status"
                className="rounded-xl border border-[#f5d08a] bg-[#fffaf0] px-3.5 py-2.5 text-xs text-[#8a5300]"
              >
                {report.psi.unavailableReason}
              </div>
            )}

            {/* Top 4 Score KPI Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 pt-1">
              {[
                {
                  label: 'Performance Score',
                  score: report.scores.performance,
                  note:
                    report.scores.performanceSource === 'psi-lighthouse'
                      ? 'Google Lighthouse Lab'
                      : 'HTML & TTFB Heuristic',
                },
                {
                  label: 'CWV Readiness',
                  score: report.scores.cwvReadiness,
                  note: 'LCP · INP · CLS DOM signals',
                },
                {
                  label: 'SEO Health Score',
                  score: report.scores.seo,
                  note:
                    report.scores.seoSource === 'blended'
                      ? 'Lighthouse + Technical Audit'
                      : 'Technical & On-Page Audit',
                },
                {
                  label:
                    report.scores.accessibility !== null
                      ? 'Accessibility & Best Practices'
                      : 'Actionable Recommendations',
                  score:
                    report.scores.accessibility !== null &&
                    report.scores.bestPractices !== null
                      ? Math.round(
                          (report.scores.accessibility + report.scores.bestPractices) / 2
                        )
                      : null,
                  customValue:
                    report.scores.accessibility !== null &&
                    report.scores.bestPractices !== null
                      ? `${report.scores.accessibility}/${report.scores.bestPractices}`
                      : `${report.summary.criticalCount + report.summary.highCount} priority`,
                  note:
                    report.scores.accessibility !== null
                      ? `A11y ${report.scores.accessibility} · BP ${report.scores.bestPractices}`
                      : `${report.summary.passCount} checks passed`,
                },
              ].map((card) => (
                <div
                  key={card.label}
                  className="rounded-xl border border-[#e3ecf0] bg-[#f9fbfc] p-3.5 space-y-2"
                >
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#57626c]">
                    {card.label}
                  </p>
                  <p
                    className={`text-2xl font-semibold font-mono tabular-nums ${scoreColorClass(
                      card.score
                    )}`}
                  >
                    {card.customValue ?? `${card.score}/100`}
                  </p>
                  <div className="h-1.5 w-full rounded-sm bg-[#e4ecef] overflow-hidden">
                    <div
                      className={`h-full ${scoreBarClass(card.score)}`}
                      style={{ width: `${card.score ?? 100}%` }}
                    />
                  </div>
                  <p className="text-[11px] text-[#57626c]">{card.note}</p>
                </div>
              ))}
            </div>

            {/* Core Web Vitals Metric Strip */}
            <div className="space-y-2 pt-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-[#57626c]">
                  Core Web Vitals Telemetry
                </h4>
                {report.psi.fieldMetrics.metrics.length > 0 && (
                  <span className="text-xs font-mono text-[#005f80]">
                    CrUX 28-Day Field Summary: {report.psi.fieldMetrics.overallCategory || 'Recorded'}
                    {report.psi.fieldMetrics.originFallback ? ' (Origin-level)' : ''}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {report.vitals.map((vital) => {
                  const rm = RATING_META[vital.rating];
                  return (
                    <div
                      key={`${vital.source}-${vital.id}`}
                      className="rounded-xl border border-[#e3ecf0] bg-white p-3.5 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#003b4f] truncate">
                          {vital.label}
                        </p>
                        <p className="text-[11px] text-[#57626c] font-mono mt-0.5">
                          Target {vital.targetValue} · {rm.label}
                        </p>
                      </div>
                      <span
                        className={`text-sm sm:text-base font-semibold font-mono tabular-nums shrink-0 ${rm.textClass}`}
                      >
                        {vital.displayValue}
                      </span>
                    </div>
                  );
                })}
              </div>

              {report.psi.fieldMetrics.metrics.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
                  {report.psi.fieldMetrics.metrics.map((fm) => {
                    const rm = RATING_META[fm.rating];
                    return (
                      <div
                        key={`field-${fm.id}`}
                        className="rounded-lg border border-[#e3ecf0] bg-[#f7f9fa] px-3 py-2 flex items-center justify-between gap-2"
                      >
                        <span className="text-[11px] font-medium text-[#57626c] truncate">
                          {fm.label}
                        </span>
                        <span className={`text-xs font-mono font-semibold tabular-nums ${rm.textClass}`}>
                          {fm.displayValue}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>

          {/* Inspector Sub-Navigation & Export Strip */}
          <div className="rounded-2xl border border-[#dde6eb] bg-white p-2.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Audit details view">
              {(
                [
                  {
                    id: 'recommendations',
                    label: `Recommendations (${report.recommendations.length})`,
                  },
                  { id: 'serp-seo', label: 'SERP Preview & On-Page SEO' },
                  { id: 'assets-headers', label: 'Assets, Scripts & Security Headers' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={inspectorTab === tab.id}
                  onClick={() => setInspectorTab(tab.id)}
                  className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                    inspectorTab === tab.id
                      ? 'bg-[#003b4f] text-white'
                      : 'text-[#2e2e2e] hover:bg-[#f2f7f9] hover:text-[#003b4f]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void handleCopyMarkdown()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#ccd9e0] bg-white hover:border-[#00749c] px-3 py-1.5 text-xs font-semibold text-[#003b4f] cursor-pointer"
              >
                {copiedMarkdown ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#0d653b]" aria-hidden="true" />
                    <span>Copied Markdown</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Copy Plan (MD)</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() =>
                  downloadFile(
                    `cwv-seo-audit-${report.hostname}.csv`,
                    buildRecommendationsCsv(report),
                    'text/csv;charset=utf-8'
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#ccd9e0] bg-white hover:border-[#00749c] px-3 py-1.5 text-xs font-semibold text-[#003b4f] cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>CSV</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  downloadFile(
                    `cwv-seo-audit-${report.hostname}.json`,
                    JSON.stringify(report, null, 2),
                    'application/json;charset=utf-8'
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#ccd9e0] bg-white hover:border-[#00749c] px-3 py-1.5 text-xs font-semibold text-[#003b4f] cursor-pointer"
              >
                <FileCode2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>JSON</span>
              </button>
            </div>
          </div>

          {/* Tab 1: Structured Optimization Recommendations */}
          {inspectorTab === 'recommendations' && (
            <section className="space-y-4">
              <div className="rounded-2xl border border-[#dde6eb] bg-white p-4 space-y-3">
                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
                  <div className="relative flex-1 max-w-md">
                    <Search
                      className="h-4 w-4 text-[#57626c] absolute left-3 top-1/2 -translate-y-1/2"
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      aria-label="Filter optimization recommendations"
                      value={recSearch}
                      onChange={(e) => setRecSearch(e.target.value)}
                      placeholder="Filter recommendations by metric, element, or fix..."
                      className="w-full rounded-xl border border-[#ccd9e0] bg-white pl-9 pr-3.5 py-2 text-xs sm:text-sm text-[#003b4f] focus:border-[#00749c] focus:outline-none focus:ring-2 focus:ring-[#00749c]/20"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by severity">
                    {(
                      [
                        { id: 'all', label: `All (${report.recommendations.length})` },
                        {
                          id: 'actionable',
                          label: `Needs Action (${
                            report.summary.criticalCount +
                            report.summary.highCount +
                            report.summary.mediumCount
                          })`,
                        },
                        { id: 'critical', label: `Critical (${report.summary.criticalCount})` },
                        { id: 'high', label: `High (${report.summary.highCount})` },
                        { id: 'medium', label: `Opportunity (${report.summary.mediumCount})` },
                        { id: 'pass', label: `Passed (${report.summary.passCount})` },
                      ] as const
                    ).map((btn) => (
                      <button
                        key={btn.id}
                        type="button"
                        onClick={() => setSeverityFilter(btn.id)}
                        className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                          severityFilter === btn.id
                            ? 'border-[#003b4f] bg-[#003b4f] text-white'
                            : 'border-[#dde6eb] bg-white text-[#2e2e2e] hover:border-[#00749c]'
                        }`}
                      >
                        {btn.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-[#eef3f6]">
                  <button
                    type="button"
                    onClick={() => setCategoryFilter('all')}
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                      categoryFilter === 'all'
                        ? 'bg-[#e6f5fa] text-[#003b4f]'
                        : 'text-[#57626c] hover:text-[#003b4f]'
                    }`}
                  >
                    All Categories
                  </button>
                  {(Object.keys(CATEGORY_LABELS) as RecommendationCategory[]).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategoryFilter(cat)}
                      className={`rounded-lg px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                        categoryFilter === cat
                          ? 'bg-[#e6f5fa] text-[#003b4f]'
                          : 'text-[#57626c] hover:text-[#003b4f]'
                      }`}
                    >
                      {CATEGORY_LABELS[cat]}
                    </button>
                  ))}
                </div>
              </div>

              {filteredRecommendations.length === 0 ? (
                <div className="rounded-2xl border border-[#dde6eb] bg-white p-8 text-center text-sm text-[#57626c]">
                  No recommendations match the current filter criteria.
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredRecommendations.map(renderRecommendationCard)}
                </div>
              )}
            </section>
          )}

          {/* Tab 2: SERP Preview & On-Page SEO */}
          {inspectorTab === 'serp-seo' && (
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Left: Google SERP Snippet Simulator */}
              <div className="lg:col-span-7 rounded-2xl border border-[#dde6eb] bg-white p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-sm font-semibold text-[#003b4f]">
                    Google SERP Snippet Preview
                  </h4>
                  <div className="inline-flex items-center gap-1 rounded-lg border border-[#dde6eb] bg-[#f7f9fa] p-0.5">
                    <button
                      type="button"
                      onClick={() => setSerpDevice('desktop')}
                      className={`rounded-md px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                        serpDevice === 'desktop'
                          ? 'bg-[#003b4f] text-white'
                          : 'text-[#57626c]'
                      }`}
                    >
                      Desktop
                    </button>
                    <button
                      type="button"
                      onClick={() => setSerpDevice('mobile')}
                      className={`rounded-md px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                        serpDevice === 'mobile'
                          ? 'bg-[#003b4f] text-white'
                          : 'text-[#57626c]'
                      }`}
                    >
                      Mobile
                    </button>
                  </div>
                </div>

                <div
                  className={`rounded-xl border border-[#e3ecf0] bg-white p-4 space-y-1.5 ${
                    serpDevice === 'mobile' ? 'max-w-[380px]' : 'w-full'
                  }`}
                >
                  <p className="text-xs text-[#202124] truncate font-sans">
                    {report.finalUrl}
                  </p>
                  <p className="text-[18px] leading-snug text-[#1a0dab] font-normal">
                    {report.telemetry.title || '(Missing <title> tag)'}
                  </p>
                  <p className="text-[13px] leading-relaxed text-[#4d5156]">
                    {report.telemetry.metaDescription ||
                      '(No meta description declared — Google will auto-extract snippet copy from the body.)'}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div className="rounded-xl border border-[#e3ecf0] bg-[#f9fbfc] p-3 space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#003b4f]">Title Pixel Width</span>
                      <span className="font-mono text-[#57626c] tabular-nums">
                        {report.telemetry.titleLength} ch · {report.telemetry.titlePixelWidth}/580px
                      </span>
                    </div>
                    <div className="h-1.5 rounded-sm bg-[#e4ecef] overflow-hidden">
                      <div
                        className={`h-full ${
                          report.telemetry.titlePixelWidth > 580
                            ? 'bg-[#dc2626]'
                            : 'bg-[#00749c]'
                        }`}
                        style={{
                          width: `${Math.min(
                            100,
                            Math.round((report.telemetry.titlePixelWidth / 580) * 100)
                          )}%`,
                        }}
                      />
                    </div>
                  </div>

                  <div className="rounded-xl border border-[#e3ecf0] bg-[#f9fbfc] p-3 space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#003b4f]">Description Width</span>
                      <span className="font-mono text-[#57626c] tabular-nums">
                        {report.telemetry.metaDescriptionLength} ch ·{' '}
                        {report.telemetry.metaDescriptionPixelWidth}/920px
                      </span>
                    </div>
                    <div className="h-1.5 rounded-sm bg-[#e4ecef] overflow-hidden">
                      <div
                        className={`h-full ${
                          report.telemetry.metaDescriptionPixelWidth > 920
                            ? 'bg-[#dc2626]'
                            : 'bg-[#00749c]'
                        }`}
                        style={{
                          width: `${Math.min(
                            100,
                            Math.round(
                              (report.telemetry.metaDescriptionPixelWidth / 920) * 100
                            )
                          )}%`,
                        }}
                      />
                    </div>
                  </div>
                </div>

                {/* Headings Outline */}
                <div className="space-y-2 pt-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#003b4f]">
                      Document Heading Outline
                    </span>
                    <span className="font-mono text-[#57626c]">
                      H1: {report.telemetry.h1Count} · H2: {report.telemetry.h2Count} · H3:{' '}
                      {report.telemetry.h3Count}
                    </span>
                  </div>
                  {report.telemetry.headingsSample.length === 0 ? (
                    <p className="text-xs text-[#b91c1c]">
                      No H1–H3 headings detected in initial HTML response.
                    </p>
                  ) : (
                    <ul className="space-y-1.5 rounded-xl border border-[#e3ecf0] bg-[#f9fbfc] p-3 max-h-60 overflow-y-auto">
                      {report.telemetry.headingsSample.map((h, i) => (
                        <li key={`hd-${i}`} className="text-xs flex items-start gap-2">
                          <span className="font-mono font-semibold text-[#00749c] shrink-0">
                            {h.level}
                          </span>
                          <span className="text-[#003b4f]">{h.text}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>

              {/* Right: Technical SEO, Structured Data & Link Summary */}
              <div className="lg:col-span-5 space-y-4">
                <div className="rounded-2xl border border-[#dde6eb] bg-white p-5 space-y-3">
                  <h4 className="text-sm font-semibold text-[#003b4f]">
                    Indexability, Schema &amp; Social Signals
                  </h4>
                  <dl className="space-y-2.5 text-xs">
                    {[
                      {
                        label: 'Canonical URL',
                        val: report.telemetry.canonicalUrl || 'Missing',
                        ok: report.telemetry.canonicalMatchesFinalUrl,
                      },
                      {
                        label: 'Indexability',
                        val: report.telemetry.isIndexable
                          ? report.telemetry.robotsMeta || 'Indexable'
                          : `Blocked (${report.telemetry.robotsMeta || report.telemetry.xRobotsTag})`,
                        ok: report.telemetry.isIndexable,
                      },
                      {
                        label: 'Document Language',
                        val: report.telemetry.lang || 'Missing',
                        ok: Boolean(report.telemetry.lang),
                      },
                      {
                        label: 'Schema JSON-LD',
                        val:
                          report.telemetry.jsonLdBlocksCount > 0
                            ? `${report.telemetry.jsonLdBlocksCount} blocks (${
                                report.telemetry.jsonLdTypes.join(', ') || 'Parsed'
                              })`
                            : 'None found',
                        ok:
                          report.telemetry.jsonLdBlocksCount > 0 &&
                          report.telemetry.jsonLdInvalidCount === 0,
                      },
                      {
                        label: 'OpenGraph Image',
                        val: report.telemetry.openGraph.image ? 'Configured' : 'Missing',
                        ok: Boolean(report.telemetry.openGraph.image),
                      },
                      {
                        label: 'Content Volume',
                        val: `${report.telemetry.wordCount.toLocaleString()} words · ${formatBytes(
                          report.telemetry.htmlBytes
                        )} HTML`,
                        ok: report.telemetry.wordCount >= 120,
                      },
                    ].map((row) => (
                      <div
                        key={row.label}
                        className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-1 pb-2 border-b border-[#eef3f6] last:border-b-0 last:pb-0"
                      >
                        <dt className="font-semibold text-[#57626c] shrink-0">
                          {row.label}
                        </dt>
                        <dd
                          className={`font-mono break-all sm:text-right ${
                            row.ok ? 'text-[#003b4f]' : 'text-[#b91c1c]'
                          }`}
                        >
                          {row.val}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>

                <div className="rounded-2xl border border-[#dde6eb] bg-white p-5 space-y-3">
                  <h4 className="text-sm font-semibold text-[#003b4f]">
                    Link Hygiene Summary
                  </h4>
                  <div className="grid grid-cols-3 gap-2.5 text-center">
                    <div className="rounded-xl border border-[#e3ecf0] bg-[#f9fbfc] p-2.5">
                      <p className="text-lg font-semibold font-mono text-[#003b4f]">
                        {report.telemetry.links.internal}
                      </p>
                      <p className="text-[11px] text-[#57626c]">Internal</p>
                    </div>
                    <div className="rounded-xl border border-[#e3ecf0] bg-[#f9fbfc] p-2.5">
                      <p className="text-lg font-semibold font-mono text-[#003b4f]">
                        {report.telemetry.links.external}
                      </p>
                      <p className="text-[11px] text-[#57626c]">External</p>
                    </div>
                    <div className="rounded-xl border border-[#e3ecf0] bg-[#f9fbfc] p-2.5">
                      <p
                        className={`text-lg font-semibold font-mono ${
                          report.telemetry.links.emptyAnchors > 0
                            ? 'text-[#b91c1c]'
                            : 'text-[#0d653b]'
                        }`}
                      >
                        {report.telemetry.links.emptyAnchors}
                      </p>
                      <p className="text-[11px] text-[#57626c]">Empty Links</p>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* Tab 3: Assets, Scripts & Security Headers */}
          {inspectorTab === 'assets-headers' && (
            <section className="space-y-5">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <div className="rounded-2xl border border-[#dde6eb] bg-white p-5 space-y-3">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-[#00749c]" aria-hidden="true" />
                    <h4 className="text-sm font-semibold text-[#003b4f]">
                      HTTP Delivery &amp; Security Headers
                    </h4>
                  </div>
                  <dl className="space-y-2 text-xs">
                    {[
                      {
                        k: 'Content-Encoding',
                        v: report.telemetry.securityHeaders.contentEncoding || 'None advertised',
                      },
                      {
                        k: 'Cache-Control',
                        v: report.telemetry.securityHeaders.cacheControl || 'Not set',
                      },
                      {
                        k: 'Strict-Transport-Security',
                        v: report.telemetry.securityHeaders.hsts ? 'Enabled' : 'Missing',
                      },
                      {
                        k: 'Content-Security-Policy',
                        v: report.telemetry.securityHeaders.csp ? 'Present' : 'Missing',
                      },
                      {
                        k: 'X-Content-Type-Options',
                        v: report.telemetry.securityHeaders.xContentTypeOptions
                          ? 'nosniff'
                          : 'Missing',
                      },
                      {
                        k: 'Referrer-Policy',
                        v: report.telemetry.securityHeaders.referrerPolicy ? 'Present' : 'Missing',
                      },
                      {
                        k: 'Server Signature',
                        v: report.telemetry.securityHeaders.serverHeader || 'Hidden / Generic',
                      },
                    ].map((row) => (
                      <div
                        key={row.k}
                        className="flex items-start justify-between gap-2 pb-1.5 border-b border-[#eef3f6] last:border-b-0"
                      >
                        <dt className="font-semibold text-[#57626c]">{row.k}</dt>
                        <dd className="font-mono text-[#003b4f] text-right break-all">{row.v}</dd>
                      </div>
                    ))}
                  </dl>
                </div>

                <div className="rounded-2xl border border-[#dde6eb] bg-white p-5 space-y-3">
                  <div className="flex items-center gap-2">
                    <FileCode2 className="h-4 w-4 text-[#00749c]" aria-hidden="true" />
                    <h4 className="text-sm font-semibold text-[#003b4f]">
                      DOM, Render-Blocking &amp; Third-Party Footprint
                    </h4>
                  </div>
                  <dl className="space-y-2 text-xs">
                    <div className="flex justify-between gap-2 pb-1.5 border-b border-[#eef3f6]">
                      <dt className="font-semibold text-[#57626c]">Estimated HTML Tags</dt>
                      <dd className="font-mono text-[#003b4f]">
                        {report.telemetry.domElementEstimate.toLocaleString()}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2 pb-1.5 border-b border-[#eef3f6]">
                      <dt className="font-semibold text-[#57626c]">Head Blocking Stylesheets</dt>
                      <dd className="font-mono text-[#003b4f]">
                        {report.telemetry.renderBlockingStylesheets.length}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2 pb-1.5 border-b border-[#eef3f6]">
                      <dt className="font-semibold text-[#57626c]">Head Blocking Scripts</dt>
                      <dd className="font-mono text-[#003b4f]">
                        {report.telemetry.blockingHeadScripts.length}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2 pb-1.5 border-b border-[#eef3f6]">
                      <dt className="font-semibold text-[#57626c]">Resource Hints (Preload / Preconnect)</dt>
                      <dd className="font-mono text-[#003b4f]">
                        {report.telemetry.preloadedAssetsCount} preload · {report.telemetry.preconnectCount}{' '}
                        preconnect
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2 pb-1.5 border-b border-[#eef3f6]">
                      <dt className="font-semibold text-[#57626c]">Inline JS / Inline CSS</dt>
                      <dd className="font-mono text-[#003b4f]">
                        {formatBytes(report.telemetry.inlineScriptBytes)} /{' '}
                        {formatBytes(report.telemetry.inlineStyleBytes)}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="font-semibold text-[#57626c]">External Script Hosts</dt>
                      <dd className="font-mono text-[#003b4f] text-right">
                        {report.telemetry.externalScriptDomains.length > 0
                          ? report.telemetry.externalScriptDomains.join(', ')
                          : 'None (Self-hosted)'}
                      </dd>
                    </div>
                  </dl>
                </div>
              </div>

              {/* Image Elements Sample Table */}
              <div className="rounded-2xl border border-[#dde6eb] bg-white p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <ImageIcon className="h-4 w-4 text-[#00749c]" aria-hidden="true" />
                    <h4 className="text-sm font-semibold text-[#003b4f]">
                      Image Delivery &amp; CLS Dimensions Inspection ({report.telemetry.imagesTotal} detected)
                    </h4>
                  </div>
                  <span className="text-xs font-mono text-[#57626c]">
                    Missing alt: {report.telemetry.imagesMissingAlt} · Missing width/height:{' '}
                    {report.telemetry.imagesMissingDimensions} · Legacy JPEG/PNG:{' '}
                    {report.telemetry.imagesLegacyFormat}
                  </span>
                </div>

                {report.telemetry.imageSamples.length === 0 ? (
                  <p className="text-xs text-[#57626c]">
                    No static &lt;img&gt; tags were present in the initial server HTML response.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-[#dde6eb] text-[11px] uppercase tracking-wider text-[#57626c]">
                          <th className="py-2 pr-3 font-semibold">Asset URL</th>
                          <th className="py-2 pr-3 font-semibold">Alt Text</th>
                          <th className="py-2 pr-3 font-semibold">Dimensions</th>
                          <th className="py-2 pr-3 font-semibold">Loading</th>
                          <th className="py-2 font-semibold">Format</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#eef3f6]">
                        {report.telemetry.imageSamples.map((img, idx) => (
                          <tr key={`img-${idx}`}>
                            <td className="py-2 pr-3 font-mono text-[#003b4f] max-w-[260px] truncate">
                              {img.src}
                            </td>
                            <td
                              className={`py-2 pr-3 max-w-[180px] truncate ${
                                img.alt === null ? 'text-[#b91c1c] font-semibold' : 'text-[#2e2e2e]'
                              }`}
                            >
                              {img.alt === null ? 'Missing alt' : img.alt}
                            </td>
                            <td
                              className={`py-2 pr-3 font-mono ${
                                img.hasDimensions ? 'text-[#0d653b]' : 'text-[#8a5300]'
                              }`}
                            >
                              {img.hasDimensions ? 'Declared' : 'Missing'}
                            </td>
                            <td className="py-2 pr-3 font-mono text-[#57626c]">
                              {img.loading || 'default'}
                              {img.fetchPriority ? ` · ${img.fetchPriority}` : ''}
                            </td>
                            <td
                              className={`py-2 font-mono ${
                                img.isModernFormat ? 'text-[#0d653b]' : 'text-[#8a5300]'
                              }`}
                            >
                              {img.isModernFormat ? 'Modern/SVG' : 'Legacy Raster'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
