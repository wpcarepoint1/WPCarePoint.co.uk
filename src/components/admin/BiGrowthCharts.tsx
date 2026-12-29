import type {
  BiFunnelStage,
  BiTrendBucket,
} from '../../types/aiAdvisor';

interface BarItem {
  key: string;
  label: string;
  value: number;
  sublabel?: string;
  secondaryValue?: number;
  secondaryLabel?: string;
}

/**
 * Accessible horizontal bar chart in WPCarePoint brand palette (#003b4f, #00749c, #00b2d4).
 * Zero decorative animation, zero external chart dependency.
 */
export function BiHorizontalBarChart({
  title,
  subtitle,
  items,
  emptyMessage = 'No recorded activity in the selected period.',
  primaryLabel = 'Count',
  accentColor = '#00749c',
}: {
  title: string;
  subtitle?: string;
  items: BarItem[];
  emptyMessage?: string;
  primaryLabel?: string;
  accentColor?: string;
}) {
  const maxVal = items.reduce((m, it) => Math.max(m, it.value), 0);
  const total = items.reduce((s, it) => s + it.value, 0);

  return (
    <figure
      className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm print:break-inside-avoid"
      aria-label={title}
    >
      <figcaption className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h5 className="text-sm font-bold text-[#003b4f]">{title}</h5>
          {subtitle && <p className="mt-0.5 text-xs text-[#6c757d]">{subtitle}</p>}
        </div>
        {total > 0 && (
          <span className="text-[11px] font-semibold text-[#6c757d]">
            Total: <span className="text-[#003b4f]">{total}</span>
          </span>
        )}
      </figcaption>

      {items.length === 0 || maxVal === 0 ? (
        <div className="mt-4 rounded-lg border border-dashed border-slate-200 bg-[#f7f9fa] px-4 py-6 text-center text-xs text-[#6c757d]">
          {emptyMessage}
        </div>
      ) : (
        <div className="mt-4 space-y-3" role="list" aria-label={`${title} values`}>
          {items.map((item) => {
            const pctWidth = Math.max(2, Math.round((item.value / maxVal) * 100));
            return (
              <div key={item.key} role="listitem" className="space-y-1">
                <div className="flex items-baseline justify-between gap-2 text-xs">
                  <span className="font-medium text-[#2e2e2e] truncate" title={item.label}>
                    {item.label}
                  </span>
                  <span className="shrink-0 font-semibold text-[#003b4f]">
                    {item.value}
                    {item.sublabel ? (
                      <span className="ml-1.5 font-normal text-[#6c757d]">{item.sublabel}</span>
                    ) : null}
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#f7f9fa] border border-slate-100">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${pctWidth}%`,
                      backgroundColor: accentColor,
                    }}
                    role="progressbar"
                    aria-valuenow={item.value}
                    aria-valuemin={0}
                    aria-valuemax={maxVal}
                    aria-label={`${item.label}: ${item.value} ${primaryLabel}`}
                  />
                </div>
                {item.secondaryLabel && (
                  <p className="text-[11px] text-[#6c757d]">{item.secondaryLabel}</p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </figure>
  );
}

/**
 * Accessible SVG vertical bar trend chart comparing unique enquiries & consultation bookings.
 * Includes a collapsible screen-reader/audit data table alternative.
 */
export function BiTrendChart({
  title,
  subtitle,
  buckets,
  granularity,
  emptyMessage = 'No enquiry or booking records fall inside this date window.',
}: {
  title: string;
  subtitle: string;
  buckets: BiTrendBucket[];
  granularity: 'daily' | 'weekly';
  emptyMessage?: string;
}) {
  const totalEnq = buckets.reduce((s, b) => s + b.uniqueEnquiries, 0);
  const totalBook = buckets.reduce((s, b) => s + b.consultations, 0);
  const hasAny = totalEnq > 0 || totalBook > 0;

  const width = 680;
  const height = 210;
  const padLeft = 36;
  const padRight = 14;
  const padTop = 14;
  const padBottom = 34;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const maxY = Math.max(
    1,
    ...buckets.map((b) => Math.max(b.uniqueEnquiries, b.consultations))
  );
  const yTicks = maxY <= 4 ? Array.from({ length: maxY + 1 }, (_, i) => i) : [0, Math.round(maxY / 2), maxY];

  const slotW = buckets.length > 0 ? plotW / buckets.length : plotW;
  const barW = Math.max(2, Math.min(18, slotW * 0.36));
  const labelEvery = buckets.length <= 10 ? 1 : buckets.length <= 24 ? 3 : Math.ceil(buckets.length / 8);

  return (
    <figure
      className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm print:break-inside-avoid"
      aria-label={title}
    >
      <figcaption className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h5 className="text-sm font-bold text-[#003b4f]">{title}</h5>
          <p className="mt-0.5 text-xs text-[#6c757d]">{subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-[11px] font-medium text-[#2e2e2e]">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-sm bg-[#00749c]" aria-hidden="true" />
            Unique Enquiries ({totalEnq})
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-sm bg-[#00b2d4]" aria-hidden="true" />
            Consultations ({totalBook})
          </span>
        </div>
      </figcaption>

      {!hasAny || buckets.length === 0 ? (
        <div className="mt-4 rounded-lg border border-dashed border-slate-200 bg-[#f7f9fa] px-4 py-10 text-center text-xs text-[#6c757d]">
          {emptyMessage}
        </div>
      ) : (
        <div className="mt-4">
          <div className="overflow-x-auto">
            <svg
              viewBox={`0 0 ${width} ${height}`}
              className="h-auto w-full min-w-[340px]"
              role="img"
              aria-label={`${title}: ${totalEnq} unique enquiries and ${totalBook} consultations across ${buckets.length} ${granularity} intervals.`}
            >
              <title>{title}</title>
              {yTicks.map((tick) => {
                const y = padTop + plotH - (tick / maxY) * plotH;
                return (
                  <g key={tick}>
                    <line
                      x1={padLeft}
                      y1={y}
                      x2={width - padRight}
                      y2={y}
                      stroke="#e2e8f0"
                      strokeDasharray={tick === 0 ? undefined : '3 3'}
                    />
                    <text
                      x={padLeft - 8}
                      y={y + 4}
                      textAnchor="end"
                      fontSize="10"
                      fill="#6c757d"
                    >
                      {tick}
                    </text>
                  </g>
                );
              })}

              {buckets.map((b, idx) => {
                const cx = padLeft + idx * slotW + slotW / 2;
                const hEnq = (b.uniqueEnquiries / maxY) * plotH;
                const hBook = (b.consultations / maxY) * plotH;
                return (
                  <g key={b.dateKey}>
                    <title>
                      {`${b.label}: ${b.uniqueEnquiries} unique enquiries, ${b.consultations} consultations, ${b.carebotEnquiries} CareBot, ${b.wonLeads} won`}
                    </title>
                    {b.uniqueEnquiries > 0 && (
                      <rect
                        x={cx - barW - 0.5}
                        y={padTop + plotH - hEnq}
                        width={barW}
                        height={Math.max(2, hEnq)}
                        rx={2}
                        fill="#00749c"
                      />
                    )}
                    {b.consultations > 0 && (
                      <rect
                        x={cx + 0.5}
                        y={padTop + plotH - hBook}
                        width={barW}
                        height={Math.max(2, hBook)}
                        rx={2}
                        fill="#00b2d4"
                      />
                    )}
                    {idx % labelEvery === 0 && (
                      <text
                        x={cx}
                        y={height - 10}
                        textAnchor="middle"
                        fontSize="9.5"
                        fill="#6c757d"
                      >
                        {b.label}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>

          <details className="mt-3 text-xs text-[#6c757d]">
            <summary className="cursor-pointer font-medium text-[#00749c] hover:underline">
              View accessible data table ({buckets.length} {granularity} intervals)
            </summary>
            <div className="mt-2 max-h-56 overflow-auto rounded-lg border border-slate-200">
              <table className="min-w-full divide-y divide-slate-200 text-left text-[11px]">
                <thead className="sticky top-0 bg-[#f7f9fa] text-[#003b4f]">
                  <tr>
                    <th className="px-2.5 py-1.5 font-semibold">Date</th>
                    <th className="px-2.5 py-1.5 font-semibold">Unique Enquiries</th>
                    <th className="px-2.5 py-1.5 font-semibold">CRM Leads</th>
                    <th className="px-2.5 py-1.5 font-semibold">Consultations</th>
                    <th className="px-2.5 py-1.5 font-semibold">CareBot</th>
                    <th className="px-2.5 py-1.5 font-semibold">Won</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {buckets.map((b) => (
                    <tr key={b.dateKey}>
                      <td className="px-2.5 py-1 text-[#2e2e2e]">{b.dateKey}</td>
                      <td className="px-2.5 py-1 font-semibold text-[#003b4f]">{b.uniqueEnquiries}</td>
                      <td className="px-2.5 py-1">{b.crmLeads}</td>
                      <td className="px-2.5 py-1">{b.consultations}</td>
                      <td className="px-2.5 py-1">{b.carebotEnquiries}</td>
                      <td className="px-2.5 py-1">{b.wonLeads}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </div>
      )}
    </figure>
  );
}

/**
 * Conversion funnel showing explicit stage scopes (cumulative vs date-filtered vs unavailable)
 * and exact denominators so percentages are never misleading.
 */
export function BiConversionFunnelChart({
  stages,
}: {
  stages: BiFunnelStage[];
}) {
  const dateFilteredMax = stages
    .filter((s) => s.dataScope === 'date_filtered' && typeof s.value === 'number')
    .reduce((m, s) => Math.max(m, s.value ?? 0), 0);

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm print:break-inside-avoid">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h5 className="text-sm font-bold text-[#003b4f]">Verified Conversion Funnel</h5>
          <p className="mt-0.5 text-xs text-[#6c757d]">
            Stages keep lifetime telemetry separate from date-filtered records; missing denominators display Unavailable or N/A.
          </p>
        </div>
      </div>

      <ol className="mt-4 space-y-3" aria-label="Conversion funnel stages">
        {stages.map((stage, index) => {
          const scopeBadge =
            stage.dataScope === 'cumulative_telemetry'
              ? { label: 'Cumulative Telemetry', cls: 'bg-[#f7f9fa] text-[#003b4f] border-slate-300' }
              : stage.dataScope === 'date_filtered'
                ? { label: 'Date-Filtered', cls: 'bg-[#e6f5fa] text-[#003b4f] border-[#00749c]/30' }
                : { label: 'Unavailable', cls: 'bg-amber-50 text-amber-800 border-amber-200' };

          const barPct =
            stage.dataScope === 'date_filtered' && stage.value !== null && dateFilteredMax > 0
              ? Math.max(stage.value > 0 ? 4 : 0, Math.round((stage.value / dateFilteredMax) * 100))
              : stage.ratePct !== null
                ? Math.max(stage.ratePct > 0 ? 4 : 0, Math.min(100, Math.round(stage.ratePct)))
                : 0;

          return (
            <li
              key={stage.id}
              className="rounded-lg border border-slate-200 bg-[#f7f9fa] p-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#003b4f] text-[10px] font-bold text-white">
                    {index + 1}
                  </span>
                  <span className="text-xs font-bold text-[#003b4f]">{stage.label}</span>
                  <span className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${scopeBadge.cls}`}>
                    {scopeBadge.label}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-sm font-bold text-[#003b4f]">
                    {stage.available && stage.value !== null ? stage.value : 'Unavailable'}
                  </span>
                  {stage.ratePct !== null && (
                    <span className="ml-2 text-xs font-semibold text-[#00749c]">
                      {stage.ratePct}%
                    </span>
                  )}
                </div>
              </div>

              {stage.available && (
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white border border-slate-200">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${barPct}%`,
                      backgroundColor:
                        stage.dataScope === 'cumulative_telemetry' ? '#6c757d' : '#00749c',
                    }}
                  />
                </div>
              )}

              <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#6c757d]">
                <span>{stage.note}</span>
                <span className="shrink-0 font-medium">
                  Denominator: {stage.denominatorLabel}
                  {stage.denominatorValue !== null ? ` (${stage.denominatorValue})` : ''}
                </span>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
