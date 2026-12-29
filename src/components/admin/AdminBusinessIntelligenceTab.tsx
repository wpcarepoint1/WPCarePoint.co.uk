import { useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Download,
  FileBarChart2,
  Info,
  Loader2,
  Printer,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Users,
} from 'lucide-react';
import type {
  BiBusinessRecommendation,
  BiDataKind,
  BiGrowthAnalyticsPayload,
  BiPeriodPreset,
  BiReportCategory,
  BiReportPayload,
  BusinessHealthStatus,
  BusinessIntelligenceSnapshot,
} from '../../types/aiAdvisor';
import { AdminGrowthAnalyticsView } from './AdminGrowthAnalyticsView';

type BiSectionId =
  | 'growth'
  | 'overview'
  | 'reports'
  | 'seo_content'
  | 'conversion_leads'
  | 'operations'
  | 'recommendations';

const REPORT_CATEGORY_OPTIONS: Array<{ id: BiReportCategory; label: string }> = [
  { id: 'growth_analytics', label: 'Growth, Attribution & Conversion Report' },
  { id: 'executive', label: 'Executive Performance Report' },
  { id: 'seo_activity', label: 'SEO Activity Report' },
  { id: 'content_strategy', label: 'Content Strategy Report' },
  { id: 'conversion_intelligence', label: 'Conversion Intelligence Report' },
  { id: 'lead_pipeline', label: 'Lead Pipeline Report (Aggregated)' },
  { id: 'automation_operational', label: 'Automation & Operational Report' },
  { id: 'approval_execution', label: 'Approval & Execution Report' },
];

const PERIOD_OPTIONS: Array<{ id: BiPeriodPreset; label: string }> = [
  { id: 'today', label: 'Today (UTC)' },
  { id: '7d', label: 'Last 7 Days' },
  { id: '30d', label: 'Last 30 Days' },
  { id: '90d', label: 'Last 90 Days' },
  { id: 'all', label: 'All Records' },
  { id: 'custom', label: 'Custom Range' },
];

function healthBadgeClass(status: BusinessHealthStatus): string {
  switch (status) {
    case 'Healthy':
      return 'bg-emerald-50 text-emerald-800 border-emerald-200';
    case 'Needs Attention':
      return 'bg-amber-50 text-amber-800 border-amber-200';
    case 'Action Required':
      return 'bg-rose-50 text-rose-800 border-rose-200';
    case 'Insufficient Data':
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200';
  }
}

function dataKindBadge(kind: BiDataKind): { label: string; cls: string } {
  switch (kind) {
    case 'verified':
      return { label: 'Verified Data', cls: 'bg-[#00749c]/10 text-[#003b4f] border-[#00749c]/25' };
    case 'local_activity':
      return { label: 'Local Activity', cls: 'bg-slate-100 text-slate-700 border-slate-200' };
    case 'ai_interpretation':
      return { label: 'AI Interpretation', cls: 'bg-indigo-50 text-indigo-800 border-indigo-200' };
    case 'unavailable':
    default:
      return { label: 'Unavailable', cls: 'bg-amber-50 text-amber-800 border-amber-200' };
  }
}

function priorityClass(priority: string): string {
  if (priority === 'critical') return 'bg-rose-50 text-rose-800 border-rose-200';
  if (priority === 'high') return 'bg-amber-50 text-amber-800 border-amber-200';
  return 'bg-sky-50 text-[#003b4f] border-[#00749c]/25';
}

function formatIsoShort(iso: string | null | undefined): string {
  if (!iso) return 'Not recorded';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Invalid timestamp';
  return d.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

interface AdminBusinessIntelligenceTabProps {
  data: BusinessIntelligenceSnapshot;
  busy?: boolean;
  onRefresh: () => void;
  onFetchReport: (params: {
    category: BiReportCategory;
    period: BiPeriodPreset;
    startDate?: string;
    endDate?: string;
  }) => Promise<BiReportPayload>;
  onExportReportCsv: (params: {
    category: BiReportCategory;
    period: BiPeriodPreset;
    startDate?: string;
    endDate?: string;
  }) => Promise<{ filename: string }>;
  onQueueRecommendation: (rec: BiBusinessRecommendation) => Promise<void>;
  onOpenQueueTab: () => void;
  onOpenLeadsTab: () => void;
  onFetchGrowthAnalytics?: (params: {
    period: BiPeriodPreset;
    startDate?: string;
    endDate?: string;
  }) => Promise<BiGrowthAnalyticsPayload>;
  onExportGrowthAnalyticsCsv?: (params: {
    period: BiPeriodPreset;
    startDate?: string;
    endDate?: string;
  }) => Promise<{ filename: string }>;
}

export function AdminBusinessIntelligenceTab({
  data,
  busy = false,
  onRefresh,
  onFetchReport,
  onExportReportCsv,
  onQueueRecommendation,
  onOpenQueueTab,
  onOpenLeadsTab,
  onFetchGrowthAnalytics,
  onExportGrowthAnalyticsCsv,
}: AdminBusinessIntelligenceTabProps) {
  const [section, setSection] = useState<BiSectionId>(
    onFetchGrowthAnalytics ? 'growth' : 'overview'
  );
  const [reportCategory, setReportCategory] = useState<BiReportCategory>('executive');
  const [reportPeriod, setReportPeriod] = useState<BiPeriodPreset>('30d');
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');
  const [activeReport, setActiveReport] = useState<BiReportPayload | null>(null);
  const [reportLoading, setReportLoading] = useState(false);
  const [exportingCsv, setExportingCsv] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);
  const [queueingRecId, setQueueingRecId] = useState<string | null>(null);

  const handleGenerateReport = async () => {
    setReportError(null);
    if (reportPeriod === 'custom' && (!customStartDate || !customEndDate)) {
      setReportError('Please select both a start date and an end date for a custom range.');
      return;
    }
    setReportLoading(true);
    try {
      const payload = await onFetchReport({
        category: reportCategory,
        period: reportPeriod,
        ...(reportPeriod === 'custom'
          ? { startDate: customStartDate, endDate: customEndDate }
          : {}),
      });
      setActiveReport(payload);
    } catch (err) {
      setActiveReport(null);
      setReportError(
        err instanceof Error ? err.message : 'Unable to generate Business Intelligence report.'
      );
    } finally {
      setReportLoading(false);
    }
  };

  const handleExportCsv = async () => {
    setReportError(null);
    if (reportPeriod === 'custom' && (!customStartDate || !customEndDate)) {
      setReportError('Select both start and end dates before exporting a custom CSV.');
      return;
    }
    setExportingCsv(true);
    try {
      await onExportReportCsv({
        category: reportCategory,
        period: reportPeriod,
        ...(reportPeriod === 'custom'
          ? { startDate: customStartDate, endDate: customEndDate }
          : {}),
      });
    } catch (err) {
      setReportError(
        err instanceof Error ? err.message : 'Unable to export CSV report.'
      );
    } finally {
      setExportingCsv(false);
    }
  };

  const handlePrintPdf = () => {
    window.print();
  };

  const handleQueue = async (rec: BiBusinessRecommendation) => {
    setQueueingRecId(rec.id);
    try {
      await onQueueRecommendation(rec);
    } finally {
      setQueueingRecId(null);
    }
  };

  const navItems: Array<{ id: BiSectionId; label: string; icon: typeof BarChart3; badge?: number }> = [
    ...(onFetchGrowthAnalytics
      ? [{ id: 'growth' as BiSectionId, label: 'Growth & Conversion', icon: TrendingUp }]
      : []),
    { id: 'overview', label: 'Executive Overview', icon: BarChart3 },
    { id: 'reports', label: 'Performance Reports', icon: FileBarChart2 },
    { id: 'seo_content', label: 'SEO & Content', icon: TrendingUp },
    { id: 'conversion_leads', label: 'Conversion & Leads', icon: Users },
    {
      id: 'operations',
      label: 'Operational Health',
      icon: Activity,
      badge: data.operationalSummary.failedJobs || undefined,
    },
    {
      id: 'recommendations',
      label: 'AI Recommendations',
      icon: Sparkles,
      badge: data.recommendations.filter((r) => !r.alreadyInQueue).length || undefined,
    },
  ];

  const { seoContentOverview: seoContent, conversionLeadOverview: convLead, operationalSummary: ops } = data;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="rounded-xl border border-[#003b4f]/15 bg-[#003b4f] p-5 text-white shadow-sm print:bg-white print:text-[#2e2e2e] print:border-slate-300">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#00b2d4] print:text-[#00749c]">
              <BarChart3 className="h-4 w-4" />
              Unified Business Intelligence &amp; Reporting Centre
            </div>
            <h3 className="mt-1 text-xl font-bold tracking-tight">
              Executive Performance &amp; Decision Intelligence
            </h3>
            <p className="mt-1 max-w-3xl text-xs leading-relaxed text-slate-200 print:text-[#57626c]">
              {data.dataIntegrityNotice}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 print:hidden">
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 text-[11px] font-medium text-slate-100">
              <Clock className="h-3.5 w-3.5 text-[#00b2d4]" />
              Updated {formatIsoShort(data.generatedAtIso)}
            </span>
            <button
              type="button"
              onClick={onRefresh}
              disabled={busy}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#00749c] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#00b2d4] hover:text-[#003b4f] disabled:opacity-60 cursor-pointer"
            >
              {busy ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5" />
              )}
              Refresh BI Data
            </button>
          </div>
        </div>
      </div>

      {/* Sub-navigation */}
      <div
        role="tablist"
        aria-label="Business Intelligence views"
        className="flex flex-wrap gap-2 rounded-xl border border-slate-200 bg-[#f7f9fa] p-2 print:hidden"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = section === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSection(item.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                active
                  ? 'bg-[#00749c] text-white shadow-sm'
                  : 'bg-white text-[#2e2e2e] border border-slate-200 hover:border-[#00749c] hover:text-[#00749c]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {item.label}
              {item.badge !== undefined && item.badge > 0 && (
                <span
                  className={`ml-0.5 rounded px-1.5 py-0.5 text-[10px] font-bold ${
                    active ? 'bg-white/20 text-white' : 'bg-[#003b4f] text-white'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* 0. GROWTH & CONVERSION ANALYTICS (WPCP-P2.72-V01) */}
      {section === 'growth' && onFetchGrowthAnalytics && (
        <AdminGrowthAnalyticsView
          onFetchGrowth={onFetchGrowthAnalytics}
          onExportGrowthCsv={
            onExportGrowthAnalyticsCsv ??
            (async () => {
              throw new Error('Growth analytics CSV export is unavailable.');
            })
          }
        />
      )}

      {/* 1. EXECUTIVE OVERVIEW */}
      {section === 'overview' && (
        <div className="space-y-6">
          <div>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-sm font-bold text-[#003b4f]">
                Executive KPIs ({data.executiveKpis.length} Verified &amp; Activity Metrics)
              </h4>
              <span className="text-[11px] text-[#57626c]">
                No fabricated traffic, revenue, or ranking estimates shown.
              </span>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {data.executiveKpis.map((kpi) => {
                const kindMeta = dataKindBadge(kpi.dataKind);
                return (
                  <div
                    key={kpi.id}
                    className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-sm print:break-inside-avoid"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-xs font-semibold text-[#57626c]">{kpi.title}</span>
                        <span
                          className={`shrink-0 rounded border px-2 py-0.5 text-[10px] font-semibold ${healthBadgeClass(kpi.status)}`}
                        >
                          {kpi.status}
                        </span>
                      </div>
                      <div className="mt-2 text-2xl font-bold tracking-tight text-[#003b4f]">
                        {kpi.displayValue}
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-[#2e2e2e]">
                        {kpi.explanation}
                      </p>
                    </div>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-1.5 border-t border-slate-100 pt-2.5 text-[10px] text-[#57626c]">
                      <span className={`rounded border px-1.5 py-0.5 font-semibold ${kindMeta.cls}`}>
                        {kindMeta.label}
                      </span>
                      <span className="truncate max-w-[160px]" title={kpi.dataSource}>
                        {kpi.dataSource}
                      </span>
                    </div>
                    <div className="mt-1 text-[10px] text-[#6c757d]">
                      Last updated: {formatIsoShort(kpi.lastUpdatedIso)}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {data.careOperations && (
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm print:break-inside-avoid">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-sm font-bold text-[#003b4f]">
                  Care &amp; Maintenance Operations (Aggregated, Zero Client PII)
                </h4>
                <span className="text-[11px] text-[#57626c]">
                  Linked live from Care &amp; Maintenance Operations Centre
                </span>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6 text-xs">
                <div className="rounded-lg bg-[#f7f9fa] p-2.5">
                  <div className="text-[10px] font-semibold uppercase text-[#57626c]">Active Websites</div>
                  <div className="mt-0.5 text-lg font-bold text-[#003b4f]">{data.careOperations.activeWebsites}</div>
                </div>
                <div className="rounded-lg bg-[#f7f9fa] p-2.5">
                  <div className="text-[10px] font-semibold uppercase text-[#57626c]">Healthy Sites</div>
                  <div className="mt-0.5 text-lg font-bold text-emerald-700">{data.careOperations.healthyWebsites}</div>
                </div>
                <div className="rounded-lg bg-[#f7f9fa] p-2.5">
                  <div className="text-[10px] font-semibold uppercase text-[#57626c]">Overdue Tasks</div>
                  <div className="mt-0.5 text-lg font-bold text-rose-700">{data.careOperations.overdueTasks}</div>
                </div>
                <div className="rounded-lg bg-[#f7f9fa] p-2.5">
                  <div className="text-[10px] font-semibold uppercase text-[#57626c]">Open Incidents</div>
                  <div className="mt-0.5 text-lg font-bold text-amber-700">{data.careOperations.openIncidents}</div>
                </div>
                <div className="rounded-lg bg-[#f7f9fa] p-2.5">
                  <div className="text-[10px] font-semibold uppercase text-[#57626c]">Verified Backups</div>
                  <div className="mt-0.5 text-lg font-bold text-emerald-700">{data.careOperations.verifiedBackups}</div>
                </div>
                <div className="rounded-lg bg-[#f7f9fa] p-2.5">
                  <div className="text-[10px] font-semibold uppercase text-[#57626c]">Open Security</div>
                  <div className="mt-0.5 text-lg font-bold text-rose-700">{data.careOperations.openSecurityIssues}</div>
                </div>
              </div>
            </div>
          )}

          {data.supportDesk && (
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm print:break-inside-avoid">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-sm font-bold text-[#003b4f]">
                  Support Desk Operations (Aggregated, Zero Client PII)
                </h4>
                <span className="text-[11px] text-[#57626c]">
                  Linked live from Support Desk &amp; Technical Ticketing
                </span>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6 text-xs">
                <div className="rounded-lg bg-[#f7f9fa] p-2.5">
                  <div className="text-[10px] font-semibold uppercase text-[#57626c]">Active Tickets</div>
                  <div className="mt-0.5 text-lg font-bold text-[#003b4f]">{data.supportDesk.activeTickets}</div>
                </div>
                <div className="rounded-lg bg-[#f7f9fa] p-2.5">
                  <div className="text-[10px] font-semibold uppercase text-[#57626c]">New Requests</div>
                  <div className="mt-0.5 text-lg font-bold text-sky-700">{data.supportDesk.newTickets}</div>
                </div>
                <div className="rounded-lg bg-[#f7f9fa] p-2.5">
                  <div className="text-[10px] font-semibold uppercase text-[#57626c]">Escalated</div>
                  <div className="mt-0.5 text-lg font-bold text-rose-700">{data.supportDesk.escalatedTickets}</div>
                </div>
                <div className="rounded-lg bg-[#f7f9fa] p-2.5">
                  <div className="text-[10px] font-semibold uppercase text-[#57626c]">Overdue SLA</div>
                  <div className="mt-0.5 text-lg font-bold text-amber-700">{data.supportDesk.overdueTickets}</div>
                </div>
                <div className="rounded-lg bg-[#f7f9fa] p-2.5">
                  <div className="text-[10px] font-semibold uppercase text-[#57626c]">Resolved</div>
                  <div className="mt-0.5 text-lg font-bold text-emerald-700">{data.supportDesk.resolvedTickets}</div>
                </div>
                <div className="rounded-lg bg-[#f7f9fa] p-2.5">
                  <div className="text-[10px] font-semibold uppercase text-[#57626c]">Avg 1st Response</div>
                  <div className="mt-0.5 text-lg font-bold text-[#003b4f]">
                    {data.supportDesk.avgFirstResponseMinutes !== null
                      ? `${data.supportDesk.avgFirstResponseMinutes}m`
                      : '—'}
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="rounded-xl border border-slate-200 bg-[#f7f9fa] p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="text-sm font-bold text-[#003b4f]">
                  Business Health Indicators ({data.healthIndicators.length} Areas)
                </h4>
                <p className="text-xs text-[#57626c]">
                  Status reflects deterministic workspace rules; heuristic areas are explicitly labelled.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSection('reports')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#00749c] bg-white px-3 py-1.5 text-xs font-semibold text-[#00749c] hover:bg-[#00749c] hover:text-white transition-colors cursor-pointer print:hidden"
              >
                <FileBarChart2 className="h-3.5 w-3.5" />
                Open Performance Reports
              </button>
            </div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
              {data.healthIndicators.map((ind) => (
                <div
                  key={ind.id}
                  className="rounded-lg border border-slate-200 bg-white p-4 print:break-inside-avoid"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-bold text-[#003b4f]">{ind.area}</span>
                    <span
                      className={`shrink-0 rounded border px-2 py-0.5 text-[10px] font-semibold ${healthBadgeClass(ind.status)}`}
                    >
                      {ind.status}
                    </span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-[#2e2e2e]">{ind.reason}</p>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-1 text-[10px] text-[#57626c]">
                    <span>{ind.dataSource}</span>
                    <span
                      className={`rounded px-1.5 py-0.5 font-semibold ${
                        ind.isHeuristic
                          ? 'bg-indigo-50 text-indigo-700'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {ind.isHeuristic ? 'Heuristic Rule' : 'Direct Count'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 2. PERFORMANCE REPORTS */}
      {section === 'reports' && (
        <div className="space-y-5">
          <div className="rounded-xl border border-slate-200 bg-[#f7f9fa] p-5 print:hidden">
            <h4 className="text-sm font-bold text-[#003b4f]">
              Generate &amp; Export Structured Performance Reports
            </h4>
            <p className="mt-1 text-xs text-[#57626c]">
              Choose one of the 7 report categories and period window. Exports exclude all personal lead details and neutralize CSV spreadsheet formulas.
            </p>
            <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4">
              <label className="block text-xs font-semibold text-[#2e2e2e]">
                Report Category
                <select
                  value={reportCategory}
                  onChange={(e) => setReportCategory(e.target.value as BiReportCategory)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-[#2e2e2e] focus:border-[#00749c] focus:outline-none"
                >
                  {REPORT_CATEGORY_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block text-xs font-semibold text-[#2e2e2e]">
                Reporting Period
                <select
                  value={reportPeriod}
                  onChange={(e) => setReportPeriod(e.target.value as BiPeriodPreset)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-[#2e2e2e] focus:border-[#00749c] focus:outline-none"
                >
                  {PERIOD_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>

              {reportPeriod === 'custom' && (
                <>
                  <label className="block text-xs font-semibold text-[#2e2e2e]">
                    Start Date
                    <input
                      type="date"
                      value={customStartDate}
                      onChange={(e) => setCustomStartDate(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-[#2e2e2e] focus:border-[#00749c] focus:outline-none"
                    />
                  </label>
                  <label className="block text-xs font-semibold text-[#2e2e2e]">
                    End Date
                    <input
                      type="date"
                      value={customEndDate}
                      onChange={(e) => setCustomEndDate(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-[#2e2e2e] focus:border-[#00749c] focus:outline-none"
                    />
                  </label>
                </>
              )}
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => void handleGenerateReport()}
                disabled={reportLoading}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#00749c] px-4 py-2 text-xs font-semibold text-white hover:bg-[#003b4f] disabled:opacity-60 cursor-pointer transition-colors"
              >
                {reportLoading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <FileBarChart2 className="h-3.5 w-3.5" />
                )}
                Generate Report
              </button>
              <button
                type="button"
                onClick={() => void handleExportCsv()}
                disabled={exportingCsv}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#00749c] bg-white px-4 py-2 text-xs font-semibold text-[#00749c] hover:bg-[#00749c] hover:text-white disabled:opacity-60 cursor-pointer transition-colors"
              >
                {exportingCsv ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Download className="h-3.5 w-3.5" />
                )}
                Export CSV
              </button>
              <button
                type="button"
                onClick={handlePrintPdf}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-[#2e2e2e] hover:border-[#003b4f] hover:text-[#003b4f] cursor-pointer transition-colors"
              >
                <Printer className="h-3.5 w-3.5" />
                Print / Save PDF
              </button>
            </div>

            {reportError && (
              <div
                role="alert"
                className="mt-4 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-800"
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{reportError}</span>
              </div>
            )}
          </div>

          {!activeReport && !reportLoading && (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center">
              <FileBarChart2 className="mx-auto h-8 w-8 text-[#00749c]/70" />
              <p className="mt-2 text-sm font-semibold text-[#003b4f]">
                No report generated yet in this view
              </p>
              <p className="mt-1 text-xs text-[#57626c]">
                Select a category and period above, then click <strong>Generate Report</strong> to preview findings, comparisons, and data limitations before exporting.
              </p>
            </div>
          )}

          {reportLoading && (
            <div className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white p-10 text-xs font-semibold text-[#003b4f]">
              <Loader2 className="h-4 w-4 animate-spin text-[#00749c]" />
              Building structured report from verified workspace records...
            </div>
          )}

          {activeReport && !reportLoading && (
            <div className="space-y-5 rounded-xl border border-slate-200 bg-white p-5 shadow-sm print:border-slate-300 print:shadow-none">
              <div className="flex flex-col gap-2 border-b border-slate-200 pb-4 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#00749c]">
                    {activeReport.periodLabel}
                  </span>
                  <h4 className="text-lg font-bold text-[#003b4f]">{activeReport.categoryLabel}</h4>
                  <p className="mt-0.5 text-xs text-[#57626c]">
                    Generated {formatIsoShort(activeReport.generatedAtIso)} · {activeReport.comparisonReason}
                  </p>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1 rounded border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-800">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  PII Excluded
                </span>
              </div>

              <div className="rounded-lg border border-[#00749c]/25 bg-[#f7f9fa] px-3.5 py-2.5 text-xs text-[#003b4f]">
                <strong>Privacy Notice:</strong> {activeReport.privacyNotice}
              </div>

              {activeReport.metrics.length > 0 && (
                <div>
                  <h5 className="mb-2 text-xs font-bold uppercase tracking-wider text-[#003b4f]">
                    Period-over-Period Metrics
                  </h5>
                  <div className="overflow-x-auto rounded-lg border border-slate-200">
                    <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                      <thead className="bg-[#f7f9fa] text-[#003b4f]">
                        <tr>
                          <th className="px-3 py-2 font-semibold">Metric</th>
                          <th className="px-3 py-2 font-semibold">Current</th>
                          <th className="px-3 py-2 font-semibold">Previous</th>
                          <th className="px-3 py-2 font-semibold">Abs Delta</th>
                          <th className="px-3 py-2 font-semibold">% Delta</th>
                          <th className="px-3 py-2 font-semibold">Source</th>
                          <th className="px-3 py-2 font-semibold">Note</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 bg-white">
                        {activeReport.metrics.map((m) => {
                          const km = dataKindBadge(m.dataKind);
                          return (
                            <tr key={m.id}>
                              <td className="px-3 py-2 font-medium text-[#2e2e2e]">{m.label}</td>
                              <td className="px-3 py-2 font-bold text-[#003b4f]">{m.currentValue}</td>
                              <td className="px-3 py-2 text-[#57626c]">
                                {m.previousValue === null ? '—' : m.previousValue}
                              </td>
                              <td className="px-3 py-2 text-[#57626c]">
                                {m.absoluteDelta === null
                                  ? '—'
                                  : m.absoluteDelta > 0
                                    ? `+${m.absoluteDelta}`
                                    : m.absoluteDelta}
                              </td>
                              <td className="px-3 py-2 text-[#57626c]">
                                {m.percentageDelta === null ? 'N/A' : `${m.percentageDelta}%`}
                              </td>
                              <td className="px-3 py-2">
                                <span className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${km.cls}`}>
                                  {km.label}
                                </span>
                              </td>
                              <td className="px-3 py-2 text-[#57626c]">{m.deltaNote}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              <div>
                <h5 className="mb-2 text-xs font-bold uppercase tracking-wider text-[#003b4f]">
                  Detailed Breakdown
                </h5>
                <div className="overflow-x-auto rounded-lg border border-slate-200">
                  <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                    <thead className="bg-[#f7f9fa] text-[#003b4f]">
                      <tr>
                        <th className="px-3 py-2 font-semibold">Item</th>
                        <th className="px-3 py-2 font-semibold">Value</th>
                        <th className="px-3 py-2 font-semibold">Classification</th>
                        <th className="px-3 py-2 font-semibold">Context</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 bg-white">
                      {activeReport.rows.map((row, idx) => {
                        const km = dataKindBadge(row.dataKind);
                        return (
                          <tr key={`${row.label}-${idx}`}>
                            <td className="px-3 py-2 font-medium text-[#2e2e2e]">{row.label}</td>
                            <td className="px-3 py-2 font-semibold text-[#003b4f]">{row.value}</td>
                            <td className="px-3 py-2">
                              <span className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${km.cls}`}>
                                {km.label}
                              </span>
                            </td>
                            <td className="px-3 py-2 text-[#57626c]">{row.note || '—'}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {activeReport.findings.length > 0 && (
                  <div className="rounded-lg border border-slate-200 bg-[#f7f9fa] p-4">
                    <h5 className="text-xs font-bold text-[#003b4f]">Key Findings</h5>
                    <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-[#2e2e2e]">
                      {activeReport.findings.map((f, i) => (
                        <li key={i}>{f}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {activeReport.completedActions.length > 0 && (
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50/60 p-4">
                    <h5 className="text-xs font-bold text-emerald-900">Completed Actions</h5>
                    <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-emerald-900">
                      {activeReport.completedActions.map((c, i) => (
                        <li key={i}>{c}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {activeReport.outstandingIssues.length > 0 && (
                  <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-4">
                    <h5 className="text-xs font-bold text-amber-900">Outstanding Issues</h5>
                    <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-amber-900">
                      {activeReport.outstandingIssues.map((issue, i) => (
                        <li key={i}>{issue}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {activeReport.recommendedNextSteps.length > 0 && (
                  <div className="rounded-lg border border-[#00749c]/25 bg-sky-50/50 p-4">
                    <h5 className="text-xs font-bold text-[#003b4f]">Recommended Next Steps</h5>
                    <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-[#2e2e2e]">
                      {activeReport.recommendedNextSteps.map((step, i) => (
                        <li key={i}>{step}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {activeReport.dataLimitations.length > 0 && (
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#003b4f]">
                    <Info className="h-3.5 w-3.5 text-[#00749c]" />
                    Data Limitations
                  </div>
                  <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-[#57626c]">
                    {activeReport.dataLimitations.map((lim, i) => (
                      <li key={i}>{lim}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* 3. SEO & CONTENT INSIGHTS */}
      {section === 'seo_content' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <h4 className="text-sm font-bold text-[#003b4f]">SEO Execution Overview</h4>
              <p className="mt-1 text-xs text-[#57626c]">
                Recorded approval &amp; execution lifecycle from the local Advisor workspace.
              </p>
              <dl className="mt-4 grid grid-cols-2 gap-3 text-xs">
                {[
                  ['Recommendations Created', seoContent.execution.recommendationsCreated],
                  ['Recommendations Approved', seoContent.execution.recommendationsApproved],
                  ['Executed Changes', seoContent.execution.recommendationsExecuted],
                  ['Awaiting Execution', seoContent.execution.recommendationsAwaitingExecution],
                  ['Verification Failures', seoContent.execution.verificationFailures],
                  ['Rollbacks Recorded', seoContent.execution.rollbackCount],
                ].map(([label, val]) => (
                  <div key={String(label)} className="rounded-lg border border-slate-100 bg-[#f7f9fa] p-3">
                    <dt className="text-[#57626c]">{label}</dt>
                    <dd className="mt-1 text-lg font-bold text-[#003b4f]">{val}</dd>
                  </div>
                ))}
              </dl>
              <div className="mt-4 flex flex-wrap gap-2 text-[11px] text-[#57626c]">
                <span>Open technical issues: <strong className="text-[#003b4f]">{seoContent.unresolvedSeoIssues}</strong></span>
                <span>·</span>
                <span>Last competitor scan: <strong>{formatIsoShort(seoContent.competitorScanAtIso)}</strong></span>
                <span>·</span>
                <span>Last UK research: <strong>{formatIsoShort(seoContent.ukResearchAtIso)}</strong></span>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <h4 className="text-sm font-bold text-[#003b4f]">Content Strategy Overview</h4>
              <p className="mt-1 text-xs text-[#57626c]">
                Coverage across canonical public routes and saved local briefs.
              </p>
              <dl className="mt-4 grid grid-cols-2 gap-3 text-xs">
                {[
                  ['Pages Analysed', seoContent.content.pagesAnalyzed],
                  ['Content Briefs Created', seoContent.content.contentBriefsCreated],
                  ['Awaiting Approval', seoContent.content.improvementsAwaitingApproval],
                  ['Internal Link Opps', seoContent.content.internalLinkOpportunities],
                  ['Overlap Alerts', seoContent.content.overlapAlerts],
                  ['Cannibalisation Alerts', seoContent.content.cannibalisationAlerts],
                ].map(([label, val]) => (
                  <div key={String(label)} className="rounded-lg border border-slate-100 bg-[#f7f9fa] p-3">
                    <dt className="text-[#57626c]">{label}</dt>
                    <dd className="mt-1 text-lg font-bold text-[#003b4f]">{val}</dd>
                  </div>
                ))}
              </dl>
              <div className="mt-4 text-[11px] text-[#57626c]">
                Keyword map entries tracked: <strong className="text-[#003b4f]">{seoContent.content.keywordMapCoverage}</strong>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-[#f7f9fa] p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-sm font-bold text-[#003b4f]">
                Google Search Console Status (Strict Verified-Only Display)
              </h4>
              <span
                className={`rounded border px-2 py-0.5 text-[11px] font-semibold ${
                  seoContent.searchConsoleStatus === 'connected'
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    : 'bg-amber-50 text-amber-800 border-amber-200'
                }`}
              >
                {seoContent.searchConsoleStatus}
              </span>
            </div>
            {seoContent.searchConsoleSummary ? (
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  ['Clicks', seoContent.searchConsoleSummary.clicks],
                  ['Impressions', seoContent.searchConsoleSummary.impressions],
                  ['CTR', `${(seoContent.searchConsoleSummary.ctr * 100).toFixed(2)}%`],
                  ['Avg Position', seoContent.searchConsoleSummary.position.toFixed(1)],
                ].map(([label, val]) => (
                  <div key={String(label)} className="rounded-lg border border-slate-200 bg-white p-3">
                    <div className="text-xs text-[#57626c]">{label}</div>
                    <div className="mt-1 text-lg font-bold text-[#003b4f]">{val}</div>
                  </div>
                ))}
                <p className="col-span-full text-[11px] text-[#57626c]">
                  Verified range: {seoContent.searchConsoleSummary.startDate} to {seoContent.searchConsoleSummary.endDate}
                </p>
              </div>
            ) : (
              <p className="mt-2 text-xs leading-relaxed text-[#57626c]">
                Search Console is currently not connected. Clicks, impressions, CTR, rankings, and organic traffic estimates are intentionally withheld rather than fabricated.
              </p>
            )}
          </div>
        </div>
      )}

      {/* 4. CONVERSION & LEAD INSIGHTS (AGGREGATED, ZERO PII) */}
      {section === 'conversion_leads' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#00749c]/25 bg-[#f7f9fa] px-4 py-3 text-xs text-[#003b4f]">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[#00749c]" />
              <span>{convLead.privacyNote}</span>
            </div>
            <button
              type="button"
              onClick={onOpenLeadsTab}
              className="rounded-lg border border-[#00749c] bg-white px-3 py-1.5 text-[11px] font-semibold text-[#00749c] hover:bg-[#00749c] hover:text-white cursor-pointer print:hidden"
            >
              Open Private Leads CRM
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {[
              ['Total Leads', convLead.totalLeads],
              ['New Leads', convLead.newLeads],
              ['High Priority Open', convLead.highPriorityOpenLeads],
              ['Scheduled Follow-ups', convLead.followUpsScheduled],
              ['Overdue Follow-ups', convLead.overdueFollowUps],
              ['No Follow-up Date', convLead.leadsWithoutFollowUp],
            ].map(([label, val]) => (
              <div key={String(label)} className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm">
                <div className="text-[11px] font-medium text-[#57626c]">{label}</div>
                <div className="mt-1 text-2xl font-bold text-[#003b4f]">{val}</div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#003b4f]">
                Lead Pipeline Status Distribution
              </h4>
              {convLead.byStatus.length === 0 ? (
                <p className="mt-3 text-xs text-[#57626c]">No leads recorded yet.</p>
              ) : (
                <ul className="mt-3 space-y-2 text-xs">
                  {convLead.byStatus.map((s) => (
                    <li key={s.status} className="flex items-center justify-between border-b border-slate-100 pb-1.5">
                      <span className="text-[#2e2e2e]">{s.label}</span>
                      <span className="font-bold text-[#003b4f]">{s.count}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#003b4f]">
                Enquiry Sources (Non-Guessed)
              </h4>
              {convLead.bySource.length === 0 ? (
                <p className="mt-3 text-xs text-[#57626c]">No attribution records yet.</p>
              ) : (
                <ul className="mt-3 space-y-2 text-xs">
                  {convLead.bySource.map((src) => (
                    <li key={src.sourceCategory} className="flex items-center justify-between border-b border-slate-100 pb-1.5 gap-2">
                      <div>
                        <span className="font-medium text-[#2e2e2e]">{src.label}</span>
                        {!src.verified && (
                          <span className="ml-1.5 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-600">
                            Unverified / Unknown
                          </span>
                        )}
                      </div>
                      <span className="font-bold text-[#003b4f]">
                        {src.count} ({src.percentage}%)
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#003b4f]">
                Landing Pages Generating Enquiries
              </h4>
              {convLead.landingPages.length === 0 ? (
                <p className="mt-3 text-xs text-[#57626c]">No landing page paths recorded yet.</p>
              ) : (
                <ul className="mt-3 space-y-2 text-xs">
                  {convLead.landingPages.map((lp) => (
                    <li key={lp.routePath} className="flex items-center justify-between border-b border-slate-100 pb-1.5 gap-2">
                      <code className="text-[11px] text-[#00749c]">{lp.routePath}</code>
                      <span className="font-bold text-[#003b4f]">{lp.count}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-sm font-bold text-[#003b4f]">
                Conversion Recommendations &amp; Approval Status
              </h4>
              <span className="text-xs text-[#57626c]">
                {convLead.conversionPagesWithOpportunities} route(s) with structural friction flags
              </span>
            </div>
            {convLead.conversionRecommendations.length === 0 ? (
              <p className="mt-3 text-xs text-[#57626c]">No conversion recommendations recorded.</p>
            ) : (
              <div className="mt-3 overflow-x-auto rounded-lg border border-slate-200">
                <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                  <thead className="bg-[#f7f9fa] text-[#003b4f]">
                    <tr>
                      <th className="px-3 py-2 font-semibold">Route</th>
                      <th className="px-3 py-2 font-semibold">Recommendation</th>
                      <th className="px-3 py-2 font-semibold">Priority</th>
                      <th className="px-3 py-2 font-semibold">Approval Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {convLead.conversionRecommendations.map((r) => (
                      <tr key={r.id}>
                        <td className="px-3 py-2 font-mono text-[11px] text-[#00749c]">{r.targetRoute}</td>
                        <td className="px-3 py-2 text-[#2e2e2e]">{r.title}</td>
                        <td className="px-3 py-2">
                          <span className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold uppercase ${priorityClass(r.priority)}`}>
                            {r.priority}
                          </span>
                        </td>
                        <td className="px-3 py-2 font-medium text-[#003b4f]">
                          {r.approvalStatus.replace(/_/g, ' ')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 5. OPERATIONAL HEALTH */}
      {section === 'operations' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {[
              ['Total Jobs', ops.totalJobs],
              ['Succeeded', ops.successfulJobs],
              ['Failed', ops.failedJobs],
              ['Pending / Idle', ops.pendingOrIdleJobs],
              ['Total Retries', ops.totalRetries],
            ].map(([label, val]) => (
              <div key={String(label)} className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm">
                <div className="text-[11px] font-medium text-[#57626c]">{label}</div>
                <div className="mt-1 text-2xl font-bold text-[#003b4f]">{val}</div>
              </div>
            ))}
          </div>

          {ops.recurringFailures.length > 0 && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-4">
              <div className="flex items-center gap-2 text-xs font-bold text-rose-900">
                <AlertTriangle className="h-4 w-4" />
                Recurring Failure Alerts
              </div>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-rose-800">
                {ops.recurringFailures.map((rf, i) => (
                  <li key={i}>{rf}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#57626c]">
              <h4 className="text-sm font-bold text-[#003b4f]">Scheduled Automation Jobs</h4>
              <span>
                Last success: <strong>{formatIsoShort(ops.lastSuccessAtIso)}</strong> · Last failure:{' '}
                <strong>{formatIsoShort(ops.lastFailureAtIso)}</strong>
              </span>
            </div>
            <div className="overflow-x-auto rounded-lg border border-slate-200">
              <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                <thead className="bg-[#f7f9fa] text-[#003b4f]">
                  <tr>
                    <th className="px-3 py-2 font-semibold">Job</th>
                    <th className="px-3 py-2 font-semibold">Enabled</th>
                    <th className="px-3 py-2 font-semibold">Status</th>
                    <th className="px-3 py-2 font-semibold">Retries</th>
                    <th className="px-3 py-2 font-semibold">Last Run</th>
                    <th className="px-3 py-2 font-semibold">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {ops.jobs.map((job) => (
                    <tr key={job.id}>
                      <td className="px-3 py-2 font-semibold text-[#2e2e2e]">{job.label}</td>
                      <td className="px-3 py-2">{job.enabled ? 'Yes' : 'No'}</td>
                      <td className="px-3 py-2">
                        <span
                          className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
                            job.status === 'succeeded'
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : job.status === 'failed'
                                ? 'bg-rose-50 text-rose-800 border-rose-200'
                                : 'bg-slate-100 text-slate-700 border-slate-200'
                          }`}
                        >
                          {job.status}
                        </span>
                      </td>
                      <td className="px-3 py-2">{job.retryCount}</td>
                      <td className="px-3 py-2 text-[#57626c]">{formatIsoShort(job.lastRunAtIso)}</td>
                      <td className="px-3 py-2 text-[#57626c]">
                        {job.lastError || job.lastSummary || '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h4 className="mb-3 text-sm font-bold text-[#003b4f]">
              Recent Administrative Activity (Sanitised)
            </h4>
            {ops.recentAdminActivity.length === 0 ? (
              <p className="text-xs text-[#57626c]">No administrative activity recorded yet.</p>
            ) : (
              <ul className="divide-y divide-slate-100 text-xs">
                {ops.recentAdminActivity.map((entry, idx) => (
                  <li key={`${entry.timestampIso}-${idx}`} className="py-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="rounded bg-[#f7f9fa] border border-slate-200 px-1.5 py-0.5 text-[10px] font-semibold text-[#003b4f]">
                          {entry.actionType}
                        </span>
                        <span className="font-semibold text-[#2e2e2e]">{entry.actor}</span>
                      </div>
                      <span className="text-[11px] text-[#6c757d]">
                        {formatIsoShort(entry.timestampIso)}
                      </span>
                    </div>
                    <p className="mt-1 text-[#57626c]">{entry.summary}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {/* 6. AI BUSINESS RECOMMENDATIONS */}
      {section === 'recommendations' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#00749c]/25 bg-[#f7f9fa] px-4 py-3 text-xs text-[#003b4f]">
            <span>
              Every recommendation separates <strong>Verified Evidence</strong>, <strong>AI Interpretation</strong>, and <strong>Suggested Action</strong>. Queueing creates a <em>pending</em> item for explicit human approval — nothing auto-executes.
            </span>
            <button
              type="button"
              onClick={onOpenQueueTab}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#00749c] bg-white px-3 py-1.5 text-[11px] font-semibold text-[#00749c] hover:bg-[#00749c] hover:text-white cursor-pointer print:hidden"
            >
              <ClipboardCheck className="h-3.5 w-3.5" />
              Open Approval Queue
            </button>
          </div>

          {data.recommendations.length === 0 ? (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-6 text-center text-xs text-emerald-900">
              <CheckCircle2 className="mx-auto h-7 w-7 text-emerald-700" />
              <p className="mt-2 font-semibold">No urgent BI recommendations flagged right now.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {data.recommendations.map((rec) => {
                const isQueueing = queueingRecId === rec.id;
                return (
                  <div
                    key={rec.id}
                    className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm print:break-inside-avoid"
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <div className="flex flex-wrap items-center gap-2 text-[10px] font-semibold uppercase">
                          <span className={`rounded border px-2 py-0.5 ${priorityClass(rec.priority)}`}>
                            {rec.priority}
                          </span>
                          <span className="rounded border border-slate-200 bg-[#f7f9fa] px-2 py-0.5 text-[#003b4f]">
                            {rec.businessArea}
                          </span>
                          <span className="rounded border border-slate-200 bg-white px-2 py-0.5 text-[#57626c]">
                            Confidence: {rec.dataConfidence}
                          </span>
                          <span className="font-mono text-[#00749c]">{rec.targetRouteOrModule}</span>
                        </div>
                        <h4 className="mt-2 text-base font-bold text-[#003b4f]">{rec.title}</h4>
                        <p className="mt-0.5 text-[11px] text-[#6c757d]">
                          Created: {formatIsoShort(rec.createdAtIso)}
                        </p>
                      </div>
                      <div className="shrink-0 print:hidden">
                        {rec.alreadyInQueue ? (
                          <button
                            type="button"
                            onClick={onOpenQueueTab}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 cursor-pointer"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Already in Queue
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={isQueueing || busy}
                            onClick={() => void handleQueue(rec)}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-[#00749c] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#003b4f] disabled:opacity-60 cursor-pointer transition-colors"
                          >
                            {isQueueing ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Sparkles className="h-3.5 w-3.5" />
                            )}
                            Queue for Human Approval
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="mt-4 grid grid-cols-1 gap-3 lg:grid-cols-3">
                      <div className="rounded-lg border border-[#00749c]/25 bg-[#f7f9fa] p-3.5">
                        <div className="text-[11px] font-bold uppercase tracking-wider text-[#003b4f]">
                          Verified Evidence
                        </div>
                        <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-[#2e2e2e]">
                          {rec.verifiedEvidence.map((ev, i) => (
                            <li key={i}>{ev}</li>
                          ))}
                        </ul>
                      </div>
                      <div className="rounded-lg border border-indigo-200 bg-indigo-50/40 p-3.5">
                        <div className="text-[11px] font-bold uppercase tracking-wider text-indigo-900">
                          AI Interpretation
                        </div>
                        <p className="mt-1.5 text-xs leading-relaxed text-[#2e2e2e]">
                          {rec.aiInterpretation}
                        </p>
                        <p className="mt-2 text-[11px] text-[#57626c]">
                          <strong>Potential Benefit:</strong> {rec.expectedBenefit}
                        </p>
                      </div>
                      <div className="rounded-lg border border-emerald-200 bg-emerald-50/40 p-3.5">
                        <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-900">
                          Suggested Action
                        </div>
                        <ol className="mt-1.5 list-decimal space-y-1 pl-4 text-xs text-[#2e2e2e]">
                          {rec.implementationSteps.map((step, i) => (
                            <li key={i}>{step}</li>
                          ))}
                        </ol>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
