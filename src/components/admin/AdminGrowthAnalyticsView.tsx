import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  Calendar,
  Clock,
  Download,
  Info,
  Loader2,
  RefreshCw,
  ShieldCheck,
  TrendingUp,
  Users,
} from 'lucide-react';
import type {
  BiDataKind,
  BiGrowthAnalyticsPayload,
  BiPeriodPreset,
} from '../../types/aiAdvisor';
import {
  BiConversionFunnelChart,
  BiHorizontalBarChart,
  BiTrendChart,
} from './BiGrowthCharts';

const GROWTH_PERIOD_OPTIONS: Array<{ id: BiPeriodPreset; label: string }> = [
  { id: 'today', label: 'Today' },
  { id: '7d', label: 'Last 7 Days' },
  { id: '30d', label: 'Last 30 Days' },
  { id: '90d', label: 'Last 90 Days' },
  { id: 'all', label: 'All Records' },
  { id: 'custom', label: 'Custom Range' },
];

const UTM_PAGE_SIZE = 10;

function formatShortTime(iso: string | null | undefined): string {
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

function dataKindTag(kind: BiDataKind): { label: string; cls: string } {
  switch (kind) {
    case 'verified':
      return {
        label: 'Verified Record',
        cls: 'bg-[#e6f5fa] text-[#003b4f] border-[#00749c]/25',
      };
    case 'local_activity':
      return {
        label: 'Local Activity',
        cls: 'bg-[#f7f9fa] text-[#2e2e2e] border-slate-300',
      };
    case 'ai_interpretation':
      return {
        label: 'Derived Insight',
        cls: 'bg-[#e6f5fa] text-[#003b4f] border-[#00b2d4]/40',
      };
    case 'unavailable':
    default:
      return {
        label: 'Unavailable',
        cls: 'bg-amber-50 text-amber-800 border-amber-200',
      };
  }
}

interface AdminGrowthAnalyticsViewProps {
  onFetchGrowth: (params: {
    period: BiPeriodPreset;
    startDate?: string;
    endDate?: string;
  }) => Promise<BiGrowthAnalyticsPayload>;
  onExportGrowthCsv: (params: {
    period: BiPeriodPreset;
    startDate?: string;
    endDate?: string;
  }) => Promise<{ filename: string }>;
}

export function AdminGrowthAnalyticsView({
  onFetchGrowth,
  onExportGrowthCsv,
}: AdminGrowthAnalyticsViewProps) {
  const [period, setPeriod] = useState<BiPeriodPreset>('30d');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [payload, setPayload] = useState<BiGrowthAnalyticsPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [utmPage, setUtmPage] = useState(0);

  const loadData = useCallback(
    async (
      nextPeriod: BiPeriodPreset,
      startDate?: string,
      endDate?: string
    ) => {
      if (nextPeriod === 'custom' && (!startDate || !endDate)) {
        setError('Please select both a start date and end date for a custom range.');
        return;
      }
      setLoading(true);
      setError(null);
      try {
        const res = await onFetchGrowth({
          period: nextPeriod,
          ...(nextPeriod === 'custom' ? { startDate, endDate } : {}),
        });
        setPayload(res);
        setUtmPage(0);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : 'Unable to load Growth & Conversion analytics.'
        );
      } finally {
        setLoading(false);
      }
    },
    [onFetchGrowth]
  );

  useEffect(() => {
    if (period !== 'custom') {
      void loadData(period);
    }
  }, [period, loadData]);

  const handleExport = async () => {
    if (period === 'custom' && (!customStart || !customEnd)) {
      setError('Select both start and end dates before exporting a custom CSV.');
      return;
    }
    setExporting(true);
    setError(null);
    try {
      await onExportGrowthCsv({
        period,
        ...(period === 'custom' ? { startDate: customStart, endDate: customEnd } : {}),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to export Growth CSV.');
    } finally {
      setExporting(false);
    }
  };

  const totalUtmPages = payload
    ? Math.max(1, Math.ceil(payload.utmCampaigns.length / UTM_PAGE_SIZE))
    : 1;
  const safeUtmPage = Math.min(utmPage, totalUtmPages - 1);
  const pagedUtms = payload
    ? payload.utmCampaigns.slice(
        safeUtmPage * UTM_PAGE_SIZE,
        (safeUtmPage + 1) * UTM_PAGE_SIZE
      )
    : [];

  return (
    <div className="space-y-6">
      {/* Date filter & action bar */}
      <div className="rounded-xl border border-slate-200 bg-[#f7f9fa] p-4 print:hidden">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex flex-wrap items-end gap-2">
            <div>
              <span className="block text-[11px] font-semibold uppercase tracking-wider text-[#6c757d]">
                Date Range Filter
              </span>
              <div
                className="mt-1.5 flex flex-wrap gap-1.5"
                role="group"
                aria-label="Analytics date range presets"
              >
                {GROWTH_PERIOD_OPTIONS.map((opt) => {
                  const active = period === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setPeriod(opt.id)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#00749c] text-white shadow-sm'
                          : 'bg-white text-[#2e2e2e] border border-slate-200 hover:border-[#00749c] hover:text-[#00749c]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {period === 'custom' && (
              <div className="flex flex-wrap items-end gap-2">
                <label className="text-[11px] font-semibold text-[#2e2e2e]">
                  Start
                  <input
                    type="date"
                    value={customStart}
                    onChange={(e) => setCustomStart(e.target.value)}
                    className="mt-1 block rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-[#2e2e2e] focus:border-[#00749c] focus:outline-none"
                  />
                </label>
                <label className="text-[11px] font-semibold text-[#2e2e2e]">
                  End
                  <input
                    type="date"
                    value={customEnd}
                    onChange={(e) => setCustomEnd(e.target.value)}
                    className="mt-1 block rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-[#2e2e2e] focus:border-[#00749c] focus:outline-none"
                  />
                </label>
                <button
                  type="button"
                  onClick={() => void loadData('custom', customStart, customEnd)}
                  disabled={loading}
                  className="rounded-lg bg-[#003b4f] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#00749c] disabled:opacity-60 cursor-pointer"
                >
                  Apply
                </button>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {payload && (
              <span className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] text-[#6c757d]">
                <Clock className="h-3.5 w-3.5 text-[#00749c]" aria-hidden="true" />
                Refreshed {formatShortTime(payload.generatedAtIso)}
              </span>
            )}
            <button
              type="button"
              onClick={() =>
                void loadData(
                  period,
                  period === 'custom' ? customStart : undefined,
                  period === 'custom' ? customEnd : undefined
                )
              }
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#00749c] bg-white px-3 py-1.5 text-xs font-semibold text-[#00749c] hover:bg-[#00749c] hover:text-white disabled:opacity-60 cursor-pointer transition-colors"
            >
              {loading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              Refresh
            </button>
            <button
              type="button"
              onClick={() => void handleExport()}
              disabled={exporting || !payload}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#00749c] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#003b4f] disabled:opacity-60 cursor-pointer transition-colors"
            >
              {exporting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              Export Filtered CSV
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {loading && !payload && (
        <div className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white p-12 text-xs font-semibold text-[#003b4f]">
          <Loader2 className="h-4 w-4 animate-spin text-[#00749c]" aria-hidden="true" />
          Aggregating verified Business Intelligence data...
        </div>
      )}

      {payload && (
        <>
          {/* Privacy & Deduplication Banner */}
          <div className="flex flex-col gap-1.5 rounded-xl border border-[#00749c]/25 bg-white px-4 py-3 text-xs text-[#2e2e2e] shadow-sm sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#00749c]" aria-hidden="true" />
              <div>
                <span className="font-semibold text-[#003b4f]">{payload.periodLabel}.</span>{' '}
                {payload.deduplicationNote}
              </div>
            </div>
            <span className="shrink-0 text-[11px] text-[#6c757d]">
              {payload.comparisonReason}
            </span>
          </div>

          {/* A. Executive KPI Strip */}
          <div>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-sm font-bold text-[#003b4f]">
                Growth &amp; Conversion KPIs
              </h4>
              <span className="text-[11px] text-[#6c757d]">
                Zero fabricated revenue, rankings, or registration counts
              </span>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {payload.kpis.map((kpi) => {
                const badge = dataKindTag(kpi.dataKind);
                return (
                  <div
                    key={kpi.id}
                    className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-sm print:break-inside-avoid"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-xs font-semibold text-[#6c757d]">
                          {kpi.title}
                        </span>
                        <span
                          className={`shrink-0 rounded border px-1.5 py-0.5 text-[10px] font-semibold ${badge.cls}`}
                        >
                          {badge.label}
                        </span>
                      </div>
                      <div
                        className={`mt-2 text-2xl font-bold tracking-tight ${
                          kpi.value === null ? 'text-[#6c757d]' : 'text-[#003b4f]'
                        }`}
                      >
                        {kpi.displayValue}
                      </div>
                      {kpi.comparisonAvailable && kpi.absoluteDelta !== null && (
                        <p className="mt-1 text-[11px] font-semibold text-[#00749c]">
                          {kpi.comparisonNote}
                        </p>
                      )}
                      {!kpi.comparisonAvailable && (
                        <p className="mt-1 text-[11px] text-[#6c757d]">
                          {kpi.comparisonNote}
                        </p>
                      )}
                      <p className="mt-2 text-[11px] leading-relaxed text-[#2e2e2e]">
                        <span className="font-semibold text-[#003b4f]">Formula:</span>{' '}
                        {kpi.formula}
                      </p>
                      {kpi.note && (
                        <p className="mt-1 text-[11px] text-[#6c757d]">{kpi.note}</p>
                      )}
                    </div>
                    <div className="mt-3 border-t border-slate-100 pt-2 text-[10px] text-[#6c757d]">
                      Source: {kpi.dataSource}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Trend Chart */}
          <BiTrendChart
            title="Enquiry & Consultation Trend"
            subtitle={`${payload.granularity === 'weekly' ? 'Weekly' : 'Daily'} activity for ${payload.periodLabel}. Cancelled bookings are excluded from consultation bars.`}
            buckets={payload.trend}
            granularity={payload.granularity}
          />

          {/* B. Acquisition Sources & C. Service Performance */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <BiHorizontalBarChart
              title="Acquisition Source Distribution"
              subtitle="Missing attribution stays strictly Unknown — never classified as Organic Search."
              primaryLabel="enquiries"
              accentColor="#00749c"
              items={payload.acquisitionSources.map((s) => ({
                key: s.category,
                label: s.label,
                value: s.enquiries,
                sublabel: `(${s.sharePct}%)`,
                secondaryLabel: `CRM: ${s.leads} · Bookings: ${s.consultations} · CareBot: ${s.carebotEnquiries} · Won: ${s.wonLeads}${s.verified ? '' : ' · Unverified / Missing'}`,
              }))}
              emptyMessage="No enquiries recorded in this period."
            />

            <BiHorizontalBarChart
              title="Service Demand Comparison"
              subtitle="Deduplicated enquiries grouped by WPCarePoint service category."
              primaryLabel="enquiries"
              accentColor="#003b4f"
              items={payload.servicePerformance.map((svc) => ({
                key: svc.serviceKey,
                label: svc.serviceLabel,
                value: svc.totalEnquiries,
                sublabel:
                  svc.bookingRatePct !== null
                    ? `(${svc.bookingRatePct}% booked)`
                    : undefined,
                secondaryLabel: `CRM: ${svc.crmLeads} · Bookings: ${svc.consultations} (${svc.completedConsultations} completed) · CareBot: ${svc.carebotEnquiries} · Won: ${svc.wonLeads}`,
              }))}
              emptyMessage="No service enquiries recorded in this period."
            />
          </div>

          {/* UTM Campaign Table (Paginated) */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm print:break-inside-avoid">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h5 className="text-sm font-bold text-[#003b4f]">
                  UTM Campaign Attribution (Aggregated)
                </h5>
                <p className="mt-0.5 text-xs text-[#6c757d]">
                  Preserves explicit utm_source, utm_medium, and utm_campaign parameters with zero personal contact data.
                </p>
              </div>
              <span className="text-[11px] font-semibold text-[#6c757d]">
                {payload.utmCampaigns.length} campaign group(s)
              </span>
            </div>
            {payload.utmCampaigns.length === 0 ? (
              <div className="mt-4 rounded-lg border border-dashed border-slate-200 bg-[#f7f9fa] px-4 py-6 text-center text-xs text-[#6c757d]">
                No UTM-tagged enquiries recorded in {payload.periodLabel}.
              </div>
            ) : (
              <>
                <div className="mt-3 overflow-x-auto rounded-lg border border-slate-200">
                  <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                    <thead className="bg-[#f7f9fa] text-[#003b4f]">
                      <tr>
                        <th className="px-3 py-2 font-semibold">Source</th>
                        <th className="px-3 py-2 font-semibold">Medium</th>
                        <th className="px-3 py-2 font-semibold">Campaign</th>
                        <th className="px-3 py-2 font-semibold">Enquiries</th>
                        <th className="px-3 py-2 font-semibold">CRM</th>
                        <th className="px-3 py-2 font-semibold">Bookings</th>
                        <th className="px-3 py-2 font-semibold">CareBot</th>
                        <th className="px-3 py-2 font-semibold">Won</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 bg-white">
                      {pagedUtms.map((row) => (
                        <tr key={`${row.utmSource}|${row.utmMedium}|${row.utmCampaign}`}>
                          <td className="px-3 py-2 font-medium text-[#2e2e2e]">{row.utmSource}</td>
                          <td className="px-3 py-2 text-[#6c757d]">{row.utmMedium}</td>
                          <td className="px-3 py-2 text-[#2e2e2e]">{row.utmCampaign}</td>
                          <td className="px-3 py-2 font-bold text-[#003b4f]">{row.enquiries}</td>
                          <td className="px-3 py-2">{row.leads}</td>
                          <td className="px-3 py-2">{row.consultations}</td>
                          <td className="px-3 py-2">{row.carebotEnquiries}</td>
                          <td className="px-3 py-2">{row.wonLeads}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {totalUtmPages > 1 && (
                  <div className="mt-3 flex items-center justify-between text-xs text-[#6c757d]">
                    <span>
                      Page {safeUtmPage + 1} of {totalUtmPages}
                    </span>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={safeUtmPage === 0}
                        onClick={() => setUtmPage((p) => Math.max(0, p - 1))}
                        className="rounded border border-slate-300 bg-white px-2.5 py-1 font-semibold text-[#2e2e2e] disabled:opacity-50 cursor-pointer"
                      >
                        Previous
                      </button>
                      <button
                        type="button"
                        disabled={safeUtmPage + 1 >= totalUtmPages}
                        onClick={() =>
                          setUtmPage((p) => Math.min(totalUtmPages - 1, p + 1))
                        }
                        className="rounded border border-slate-300 bg-white px-2.5 py-1 font-semibold text-[#2e2e2e] disabled:opacity-50 cursor-pointer"
                      >
                        Next
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          {/* D. Consultation Analytics & E. CareBot Performance */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-4 print:break-inside-avoid">
              <div className="flex items-start gap-2.5">
                <Calendar className="mt-0.5 h-4 w-4 text-[#00749c]" aria-hidden="true" />
                <div>
                  <h5 className="text-sm font-bold text-[#003b4f]">
                    Consultation Booking Analytics
                  </h5>
                  <p className="mt-0.5 text-xs text-[#6c757d]">
                    {payload.consultations.statusNote}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 text-xs">
                {[
                  ['Confirmed', payload.consultations.confirmed, 'text-[#00749c]'],
                  ['Rescheduled', payload.consultations.rescheduled, 'text-amber-700'],
                  ['Completed', payload.consultations.completed, 'text-emerald-700'],
                  ['Cancelled', payload.consultations.cancelled, 'text-[#6c757d]'],
                ].map(([label, val, cls]) => (
                  <div
                    key={String(label)}
                    className="rounded-lg border border-slate-200 bg-[#f7f9fa] p-3"
                  >
                    <div className="text-[11px] font-medium text-[#6c757d]">{label}</div>
                    <div className={`mt-1 text-xl font-bold ${cls}`}>{val}</div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
                <div className="rounded-lg border border-slate-100 bg-[#f7f9fa] p-3">
                  <div className="font-semibold text-[#003b4f]">Lead Linkage</div>
                  <p className="mt-1 text-[#2e2e2e]">
                    <strong>{payload.consultations.linkedToLead}</strong> linked via{' '}
                    <code>convertedLeadId</code> ·{' '}
                    <strong>{payload.consultations.unlinkedCount}</strong> standalone
                  </p>
                </div>
                <div className="rounded-lg border border-slate-100 bg-[#f7f9fa] p-3">
                  <div className="font-semibold text-[#003b4f]">By Channel</div>
                  {payload.consultations.byChannel.length === 0 ? (
                    <p className="mt-1 text-[#6c757d]">No bookings in period.</p>
                  ) : (
                    <ul className="mt-1 space-y-0.5 text-[#2e2e2e]">
                      {payload.consultations.byChannel.map((c) => (
                        <li key={c.channel} className="flex justify-between">
                          <span>{c.channel}</span>
                          <span className="font-semibold text-[#003b4f]">{c.count}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-4 print:break-inside-avoid">
              <div className="flex items-start gap-2.5">
                <Bot className="mt-0.5 h-4 w-4 text-[#00749c]" aria-hidden="true" />
                <div>
                  <h5 className="text-sm font-bold text-[#003b4f]">
                    CareBot Enquiry Performance
                  </h5>
                  <p className="mt-0.5 text-xs text-[#6c757d]">
                    {payload.carebot.retentionCapNote}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 text-xs">
                <div className="rounded-lg border border-slate-200 bg-[#f7f9fa] p-3">
                  <div className="text-[11px] font-medium text-[#6c757d]">In Period</div>
                  <div className="mt-1 text-xl font-bold text-[#003b4f]">
                    {payload.carebot.totalInPeriod}
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200 bg-[#f7f9fa] p-3">
                  <div className="text-[11px] font-medium text-[#6c757d]">Retained</div>
                  <div className="mt-1 text-xl font-bold text-[#00749c]">
                    {payload.carebot.totalRetainedRecords}
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200 bg-[#f7f9fa] p-3">
                  <div className="text-[11px] font-medium text-[#6c757d]">Linked Calls</div>
                  <div className="mt-1 text-xl font-bold text-[#003b4f]">
                    {payload.carebot.linkedConsultations}
                  </div>
                </div>
              </div>

              <p className="text-[11px] text-[#6c757d]">
                {payload.carebot.followUpStatusNote}
              </p>

              {payload.carebot.topChatTopicsCumulative.length > 0 ? (
                <div className="rounded-lg border border-slate-100 bg-[#f7f9fa] p-3 text-xs">
                  <div className="font-semibold text-[#003b4f]">
                    Recorded Chat Topics (Cumulative Telemetry)
                  </div>
                  <ul className="mt-1.5 space-y-1">
                    {payload.carebot.topChatTopicsCumulative.slice(0, 6).map((t) => (
                      <li key={t.topic} className="flex justify-between text-[#2e2e2e]">
                        <span>{t.topic}</span>
                        <span className="font-semibold text-[#003b4f]">{t.count}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (
                <div className="rounded-lg border border-dashed border-slate-200 bg-[#f7f9fa] px-3 py-4 text-center text-xs text-[#6c757d]">
                  No CareBot chat topics recorded in telemetry yet.
                </div>
              )}
            </div>
          </div>

          {/* F. Customer Conversion & Conversion Funnel */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-4 print:break-inside-avoid">
              <div className="flex items-start gap-2.5">
                <Users className="mt-0.5 h-4 w-4 text-[#00749c]" aria-hidden="true" />
                <div>
                  <h5 className="text-sm font-bold text-[#003b4f]">
                    Customer Conversion &amp; Lifecycle
                  </h5>
                  <p className="mt-0.5 text-xs text-[#6c757d]">
                    {payload.customerConversion.linkingMethodologyNote}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-lg border border-slate-200 bg-[#f7f9fa] p-3">
                  <div className="text-[11px] font-medium text-[#6c757d]">
                    CRM Won Leads
                  </div>
                  <div className="mt-1 text-xl font-bold text-[#003b4f]">
                    {payload.customerConversion.convertedCrmWonLeads}
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200 bg-[#f7f9fa] p-3">
                  <div className="text-[11px] font-medium text-[#6c757d]">
                    Qualified / Proposal
                  </div>
                  <div className="mt-1 text-xl font-bold text-[#00749c]">
                    {payload.customerConversion.qualifiedLeads} /{' '}
                    {payload.customerConversion.proposalLeads}
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200 bg-[#f7f9fa] p-3">
                  <div className="text-[11px] font-medium text-[#6c757d]">
                    Won via Consultation Link
                  </div>
                  <div className="mt-1 text-xl font-bold text-[#003b4f]">
                    {payload.customerConversion.customersFromConsultationLink}
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200 bg-[#f7f9fa] p-3">
                  <div className="text-[11px] font-medium text-[#6c757d]">
                    Won via CareBot Tag
                  </div>
                  <div className="mt-1 text-xl font-bold text-[#003b4f]">
                    {payload.customerConversion.customersFromCareBotSource}
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <h6 className="text-xs font-bold uppercase tracking-wider text-[#003b4f]">
                  External Data Provider Status
                </h6>
                {payload.providerStatuses.map((ps) => (
                  <div
                    key={ps.id}
                    className="flex flex-wrap items-start justify-between gap-2 rounded-lg border border-slate-200 bg-[#f7f9fa] px-3 py-2 text-xs"
                  >
                    <div className="min-w-0 flex-1">
                      <span className="font-semibold text-[#003b4f]">{ps.label}</span>
                      <p className="mt-0.5 text-[11px] text-[#6c757d]">{ps.detail}</p>
                    </div>
                    <span
                      className={`shrink-0 rounded border px-2 py-0.5 text-[10px] font-semibold ${
                        ps.status === 'connected'
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : ps.status === 'local_only'
                            ? 'bg-[#e6f5fa] text-[#003b4f] border-[#00749c]/25'
                            : 'bg-amber-50 text-amber-800 border-amber-200'
                      }`}
                    >
                      {ps.status === 'connected'
                        ? 'Connected'
                        : ps.status === 'local_only'
                          ? 'Local Only'
                          : 'Not Configured'}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <BiConversionFunnelChart stages={payload.funnel} />
          </div>

          {/* Evidence-Based Business Insights */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm print:break-inside-avoid">
            <div className="flex items-start gap-2.5">
              <TrendingUp className="mt-0.5 h-4 w-4 text-[#00749c]" aria-hidden="true" />
              <div>
                <h5 className="text-sm font-bold text-[#003b4f]">
                  Evidence-Based Business Insights ({payload.insights.length})
                </h5>
                <p className="mt-0.5 text-xs text-[#6c757d]">
                  Deterministic insights separating Observed Facts, Interpretations, and Recommended Actions.
                </p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
              {payload.insights.map((ins) => (
                <article
                  key={ins.id}
                  className="rounded-xl border border-slate-200 bg-[#f7f9fa] p-4 space-y-2.5 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h6 className="font-bold text-[#003b4f]">{ins.title}</h6>
                    <span
                      className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
                        ins.severity === 'attention'
                          ? 'bg-amber-50 text-amber-800 border-amber-200'
                          : ins.severity === 'positive'
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : 'bg-white text-[#003b4f] border-slate-300'
                      }`}
                    >
                      {ins.supportingMetric}
                    </span>
                  </div>
                  <p className="text-[#2e2e2e]">
                    <strong className="text-[#003b4f]">Observed Fact:</strong> {ins.observedFact}
                  </p>
                  <p className="text-[#2e2e2e]">
                    <strong className="text-[#003b4f]">Interpretation:</strong> {ins.interpretation}
                  </p>
                  <p className="text-[#2e2e2e]">
                    <strong className="text-[#00749c]">Recommended Action:</strong>{' '}
                    {ins.recommendedAction}
                  </p>
                  <div className="border-t border-slate-200 pt-1.5 text-[10px] text-[#6c757d]">
                    Period: {ins.dateRangeLabel} · Classification: {dataKindTag(ins.dataKind).label}
                  </div>
                </article>
              ))}
            </div>
          </div>

          {/* Data Limitations */}
          <div className="rounded-xl border border-slate-200 bg-[#f7f9fa] p-4 text-xs text-[#6c757d]">
            <div className="flex items-center gap-1.5 font-bold text-[#003b4f]">
              <Info className="h-3.5 w-3.5 text-[#00749c]" aria-hidden="true" />
              Data Scope &amp; Limitations
            </div>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              {payload.dataLimitations.map((lim, i) => (
                <li key={i}>{lim}</li>
              ))}
            </ul>
          </div>
        </>
      )}
    </div>
  );
}
