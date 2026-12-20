import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Database,
  Globe,
  Link2,
  Loader2,
  RefreshCw,
  ShieldCheck,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import type {
  GoogleSearchConsoleState,
  SeoAuditIssueTrack,
  SeoPerformanceIntelligence,
} from '../../types/aiAdvisor';

function formatUkDateTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-GB', {
    dateStyle: 'short',
    timeStyle: 'short',
  });
}

function DeltaPill({ value }: { value: number | null }) {
  if (value === null) {
    return <span className="font-mono text-[11px] text-[#57626c]">no baseline</span>;
  }
  if (value === 0) {
    return <span className="font-mono text-[11px] text-[#57626c]">0.0</span>;
  }
  const positive = value > 0;
  return (
    <span
      className={`inline-flex items-center gap-0.5 font-mono text-[11px] font-semibold tabular-nums ${
        positive ? 'text-[#0d653b]' : 'text-[#b91c1c]'
      }`}
    >
      {positive ? (
        <TrendingUp className="h-3 w-3" aria-hidden="true" />
      ) : (
        <TrendingDown className="h-3 w-3" aria-hidden="true" />
      )}
      {positive ? '+' : ''}
      {value.toFixed(1)}
    </span>
  );
}

function verificationBadgeClass(status: string): string {
  switch (status) {
    case 'verified':
      return 'text-[#0d653b]';
    case 'partial':
      return 'text-[#8a5300]';
    case 'failed':
      return 'text-[#b91c1c]';
    case 'manual_required':
      return 'text-[#00749c]';
    default:
      return 'text-[#57626c]';
  }
}

export function AdminAdvisorIntelligenceTab({
  intelligence,
  searchConsole,
  syncingGsc,
  onSyncSearchConsole,
}: {
  intelligence: SeoPerformanceIntelligence;
  searchConsole: GoogleSearchConsoleState;
  syncingGsc: boolean;
  onSyncSearchConsole: (days?: number) => Promise<void>;
}) {
  const [issueFilter, setIssueFilter] = useState<'all' | SeoAuditIssueTrack['status']>('all');
  const [gscDays, setGscDays] = useState<number>(28);

  const filteredIssues = useMemo(() => {
    if (issueFilter === 'all') return intelligence.technicalIssues.items;
    return intelligence.technicalIssues.items.filter((i) => i.status === issueFilter);
  }, [intelligence.technicalIssues.items, issueFilter]);

  const { auditComparison: ac } = intelligence;
  const gscSnap = searchConsole.latestSnapshot;

  return (
    <div className="space-y-6">
      {/* Data Integrity Boundary Notice */}
      <div className="rounded-2xl border border-[#ccd9e0] bg-[#eef8fc] px-5 py-3.5 flex items-start gap-3 text-xs text-[#003b4f]">
        <ShieldCheck className="h-4 w-4 text-[#00749c] shrink-0 mt-0.5" aria-hidden="true" />
        <p className="leading-relaxed">
          <span className="font-semibold">Data Integrity Notice:</span>{' '}
          {intelligence.dataIntegrityNotice}
        </p>
      </div>

      {/* Audit Progression & Score Deltas */}
      <section className="rounded-2xl border border-[#dde6eb] bg-white p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-[#00749c]" aria-hidden="true" />
            <h3 className="text-base font-semibold text-[#003b4f]">
              Historical Audit Comparison &amp; Score Progression
            </h3>
          </div>
          <span className="text-xs font-mono text-[#57626c]">
            {ac.latestDateKey || 'No audit yet'}
            {ac.previousDateKey ? ` vs ${ac.previousDateKey}` : ''}
          </span>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3">
          {[
            { label: 'Overall Score', score: ac.overallScore, delta: ac.overallDelta },
            { label: 'Google SEO', score: ac.googleSeoScore, delta: ac.googleSeoDelta },
            { label: 'AI / LLM Rank', score: ac.aiLlmRankScore, delta: ac.aiLlmRankDelta },
            { label: 'UX & Vitals', score: ac.uxScore, delta: ac.uxDelta },
            { label: 'UK Local Ready', score: ac.ukLocalScore, delta: ac.ukLocalDelta },
          ].map((card) => (
            <div
              key={card.label}
              className="rounded-xl border border-[#e9eff2] bg-[#f7f9fa] p-3.5 space-y-1"
            >
              <p className="text-[11px] font-semibold text-[#57626c]">{card.label}</p>
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-xl font-bold font-mono tabular-nums text-[#003b4f]">
                  {card.score !== null ? `${card.score}` : '—'}
                </span>
                <DeltaPill value={card.delta} />
              </div>
            </div>
          ))}
        </div>

        {ac.series.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[#e9eff2] text-[#57626c]">
                  <th className="py-2 pr-3 font-semibold">Audit Date (UK)</th>
                  <th className="py-2 px-3 font-semibold text-right">Overall</th>
                  <th className="py-2 px-3 font-semibold text-right">Google SEO</th>
                  <th className="py-2 px-3 font-semibold text-right">AI / LLM</th>
                  <th className="py-2 pl-3 font-semibold text-right">UX &amp; Vitals</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e9eff2] font-mono tabular-nums">
                {ac.series.map((pt, idx) => (
                  <tr key={`${pt.ukDateKey}-${idx}`} className="hover:bg-[#f7f9fa]">
                    <td className="py-2 pr-3 text-[#003b4f]">{pt.ukDateKey}</td>
                    <td className="py-2 px-3 text-right font-semibold text-[#003b4f]">
                      {pt.overall}
                    </td>
                    <td className="py-2 px-3 text-right text-[#2e2e2e]">{pt.googleSeo}</td>
                    <td className="py-2 px-3 text-right text-[#2e2e2e]">{pt.aiLlmRank}</td>
                    <td className="py-2 pl-3 text-right text-[#2e2e2e]">
                      {pt.uxAndWebVitals}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Implementation Progress Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <section className="rounded-2xl border border-[#dde6eb] bg-white p-5 space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#003b4f]">
            <CheckCircle2 className="h-4 w-4 text-[#0d653b]" aria-hidden="true" />
            <span>Content &amp; SEO Execution Progress</span>
          </div>
          <dl className="grid grid-cols-2 gap-2 text-xs font-mono tabular-nums">
            <div className="rounded-lg bg-[#f7f9fa] p-2.5">
              <dt className="font-sans text-[11px] text-[#57626c]">Published Blogs</dt>
              <dd className="text-base font-bold text-[#003b4f]">
                {intelligence.contentProgress.completedBlogPublishes}
              </dd>
            </div>
            <div className="rounded-lg bg-[#f7f9fa] p-2.5">
              <dt className="font-sans text-[11px] text-[#57626c]">Saved Drafts</dt>
              <dd className="text-base font-bold text-[#003b4f]">
                {intelligence.contentProgress.completedBlogDrafts}
              </dd>
            </div>
            <div className="rounded-lg bg-[#f7f9fa] p-2.5">
              <dt className="font-sans text-[11px] text-[#57626c]">SEO Updates</dt>
              <dd className="text-base font-bold text-[#0d653b]">
                {intelligence.contentProgress.completedSeoUpdates}
              </dd>
            </div>
            <div className="rounded-lg bg-[#f7f9fa] p-2.5">
              <dt className="font-sans text-[11px] text-[#57626c]">Pending Queue</dt>
              <dd className="text-base font-bold text-[#8a5300]">
                {intelligence.contentProgress.pendingProposals}
              </dd>
            </div>
          </dl>
        </section>

        <section className="rounded-2xl border border-[#dde6eb] bg-white p-5 space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#003b4f]">
            <Link2 className="h-4 w-4 text-[#00749c]" aria-hidden="true" />
            <span>Internal Linking Coverage</span>
          </div>
          <dl className="space-y-2 text-xs">
            <div className="flex items-center justify-between border-b border-[#e9eff2] pb-1.5">
              <dt className="text-[#57626c]">Pages with managed link overrides</dt>
              <dd className="font-mono font-bold tabular-nums text-[#003b4f]">
                {intelligence.internalLinkingProgress.pagesWithLinkOverrides}
              </dd>
            </div>
            <div className="flex items-center justify-between border-b border-[#e9eff2] pb-1.5">
              <dt className="text-[#57626c]">Total managed internal links</dt>
              <dd className="font-mono font-bold tabular-nums text-[#003b4f]">
                {intelligence.internalLinkingProgress.totalManagedInternalLinks}
              </dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-[#57626c]">Avg links / audited page</dt>
              <dd className="font-mono font-bold tabular-nums text-[#00749c]">
                {intelligence.internalLinkingProgress.averageInternalLinksPerAuditedPage ??
                  '—'}
              </dd>
            </div>
          </dl>
        </section>

        <section className="rounded-2xl border border-[#dde6eb] bg-white p-5 space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#003b4f]">
            <Database className="h-4 w-4 text-[#00749c]" aria-hidden="true" />
            <span>Keyword &amp; Gap Opportunities</span>
          </div>
          <dl className="space-y-2 text-xs">
            <div className="flex items-center justify-between border-b border-[#e9eff2] pb-1.5">
              <dt className="text-[#57626c]">Mapped keywords (Surrey subset)</dt>
              <dd className="font-mono font-bold tabular-nums text-[#003b4f]">
                {intelligence.keywordProgress.totalMappedKeywords} (
                {intelligence.keywordProgress.surreyKeywordCount})
              </dd>
            </div>
            <div className="flex items-center justify-between border-b border-[#e9eff2] pb-1.5">
              <dt className="text-[#57626c]">Cannibalisation warnings</dt>
              <dd className="font-mono font-bold tabular-nums text-[#8a5300]">
                {intelligence.keywordProgress.cannibalisationWarningCount}
              </dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-[#57626c]">Open gaps / resolved last scan</dt>
              <dd className="font-mono font-bold tabular-nums text-[#003b4f]">
                {intelligence.keywordProgress.currentCompetitorGapCount} /{' '}
                <span className="text-[#0d653b]">
                  {intelligence.keywordProgress.resolvedGapsSinceLastScan}
                </span>
              </dd>
            </div>
          </dl>
        </section>
      </div>

      {/* Optional Google Search Console Integration */}
      <section className="rounded-2xl border border-[#dde6eb] bg-white p-5 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Globe className="h-4 w-4 text-[#00749c]" aria-hidden="true" />
              <h3 className="text-base font-semibold text-[#003b4f]">
                Google Search Console Performance (Optional)
              </h3>
              <span
                className={`font-mono text-[11px] font-semibold uppercase ${
                  searchConsole.status === 'connected'
                    ? 'text-[#0d653b]'
                    : searchConsole.status === 'error'
                      ? 'text-[#b91c1c]'
                      : 'text-[#8a5300]'
                }`}
              >
                {searchConsole.status.replace('_', ' ')}
              </span>
            </div>
            <p className="text-xs text-[#57626c]">
              {searchConsole.siteUrl
                ? `Property: ${searchConsole.siteUrl} · Auth: ${searchConsole.authMethod} · Last sync: ${formatUkDateTime(searchConsole.lastSyncedAtIso)}`
                : 'No live Search Console credentials are configured on the server. Zero ranking, click, or impression metrics are fabricated.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <select
              aria-label="Search Console date range"
              value={gscDays}
              onChange={(e) => setGscDays(Number(e.target.value) || 28)}
              className="h-9 rounded-xl border border-[#ccd9e0] bg-white px-2.5 text-xs font-semibold text-[#003b4f]"
            >
              <option value={7}>Last 7 days</option>
              <option value={28}>Last 28 days</option>
              <option value={90}>Last 90 days</option>
            </select>
            <button
              type="button"
              disabled={syncingGsc}
              onClick={() => void onSyncSearchConsole(gscDays)}
              className="inline-flex items-center gap-1.5 h-9 rounded-xl bg-[#003b4f] hover:bg-[#00749c] px-3.5 text-xs font-semibold text-white cursor-pointer disabled:opacity-60"
            >
              {syncingGsc ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>Sync Search Console</span>
            </button>
          </div>
        </div>

        {searchConsole.errorMessage && (
          <div className="rounded-xl border border-[#f2c6c6] bg-red-50 px-4 py-3 text-xs text-[#b91c1c] flex items-start gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{searchConsole.errorMessage}</span>
          </div>
        )}

        {searchConsole.status === 'not_configured' && (
          <div className="rounded-xl border border-[#e9eff2] bg-[#f7f9fa] px-4 py-3 text-xs text-[#2e2e2e] space-y-1">
            <p className="font-semibold text-[#003b4f]">How to enable live Search Console data</p>
            <p className="text-[#57626c] leading-relaxed">{searchConsole.setupHint}</p>
          </div>
        )}

        {gscSnap && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <div className="rounded-xl bg-[#f7f9fa] border border-[#e9eff2] p-3.5">
                <p className="text-[#57626c]">Clicks ({gscSnap.currentRange.startDate} to {gscSnap.currentRange.endDate})</p>
                <p className="text-xl font-bold font-mono tabular-nums text-[#003b4f] mt-1">
                  {gscSnap.currentRange.clicks}
                </p>
                {gscSnap.previousRange && (
                  <p className="font-mono text-[11px] text-[#57626c]">
                    Prev: {gscSnap.previousRange.clicks}
                  </p>
                )}
              </div>
              <div className="rounded-xl bg-[#f7f9fa] border border-[#e9eff2] p-3.5">
                <p className="text-[#57626c]">Impressions</p>
                <p className="text-xl font-bold font-mono tabular-nums text-[#003b4f] mt-1">
                  {gscSnap.currentRange.impressions}
                </p>
                {gscSnap.previousRange && (
                  <p className="font-mono text-[11px] text-[#57626c]">
                    Prev: {gscSnap.previousRange.impressions}
                  </p>
                )}
              </div>
              <div className="rounded-xl bg-[#f7f9fa] border border-[#e9eff2] p-3.5">
                <p className="text-[#57626c]">Average CTR</p>
                <p className="text-xl font-bold font-mono tabular-nums text-[#003b4f] mt-1">
                  {gscSnap.currentRange.ctr}%
                </p>
                {gscSnap.previousRange && (
                  <p className="font-mono text-[11px] text-[#57626c]">
                    Prev: {gscSnap.previousRange.ctr}%
                  </p>
                )}
              </div>
              <div className="rounded-xl bg-[#f7f9fa] border border-[#e9eff2] p-3.5">
                <p className="text-[#57626c]">Average Position</p>
                <p className="text-xl font-bold font-mono tabular-nums text-[#003b4f] mt-1">
                  {gscSnap.currentRange.position}
                </p>
                {gscSnap.previousRange && (
                  <p className="font-mono text-[11px] text-[#57626c]">
                    Prev: {gscSnap.previousRange.position}
                  </p>
                )}
              </div>
            </div>

            {gscSnap.topQueries.length > 0 && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="overflow-x-auto">
                  <p className="text-xs font-semibold text-[#003b4f] mb-2">Top Search Queries</p>
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-[#e9eff2] text-[#57626c]">
                        <th className="py-1.5 pr-2 font-semibold">Query</th>
                        <th className="py-1.5 px-2 font-semibold text-right">Clicks</th>
                        <th className="py-1.5 px-2 font-semibold text-right">Impr.</th>
                        <th className="py-1.5 pl-2 font-semibold text-right">Pos.</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#e9eff2] font-mono tabular-nums">
                      {gscSnap.topQueries.slice(0, 10).map((row) => (
                        <tr key={row.key}>
                          <td className="py-1.5 pr-2 font-sans text-[#003b4f]">{row.key}</td>
                          <td className="py-1.5 px-2 text-right">{row.clicks}</td>
                          <td className="py-1.5 px-2 text-right">{row.impressions}</td>
                          <td className="py-1.5 pl-2 text-right">{row.position}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="overflow-x-auto">
                  <p className="text-xs font-semibold text-[#003b4f] mb-2">Top Pages</p>
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-[#e9eff2] text-[#57626c]">
                        <th className="py-1.5 pr-2 font-semibold">Page</th>
                        <th className="py-1.5 px-2 font-semibold text-right">Clicks</th>
                        <th className="py-1.5 px-2 font-semibold text-right">Impr.</th>
                        <th className="py-1.5 pl-2 font-semibold text-right">Pos.</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#e9eff2] font-mono tabular-nums">
                      {gscSnap.topPages.slice(0, 10).map((row) => (
                        <tr key={row.key}>
                          <td className="py-1.5 pr-2 text-[#00749c] truncate max-w-[240px]">
                            {row.key}
                          </td>
                          <td className="py-1.5 px-2 text-right">{row.clicks}</td>
                          <td className="py-1.5 px-2 text-right">{row.impressions}</td>
                          <td className="py-1.5 pl-2 text-right">{row.position}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Technical SEO Issue Tracker */}
      <section className="rounded-2xl border border-[#dde6eb] bg-white p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-[#003b4f]">
              Technical SEO Issue Tracker
            </h3>
            <p className="text-xs text-[#57626c]">
              {intelligence.technicalIssues.openCount} open ({intelligence.technicalIssues.persistentCount} persistent, {intelligence.technicalIssues.newCount} new) · {intelligence.technicalIssues.resolvedCount} resolved since previous audit
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {(['all', 'new', 'persistent', 'resolved'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setIssueFilter(st)}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold capitalize cursor-pointer ${
                  issueFilter === st
                    ? 'bg-[#003b4f] text-white'
                    : 'bg-[#f7f9fa] text-[#57626c] hover:text-[#003b4f]'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        {filteredIssues.length === 0 ? (
          <p className="text-xs text-[#57626c]">
            No technical SEO issues match this filter.
          </p>
        ) : (
          <div className="overflow-x-auto max-h-[340px] overflow-y-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="sticky top-0 bg-white">
                <tr className="border-b border-[#e9eff2] text-[#57626c]">
                  <th className="py-2 pr-3 font-semibold">Route</th>
                  <th className="py-2 px-3 font-semibold">Status</th>
                  <th className="py-2 pl-3 font-semibold">Issue Detail</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e9eff2]">
                {filteredIssues.map((item, idx) => (
                  <tr key={`${item.routePath}-${idx}`} className="hover:bg-[#f7f9fa]">
                    <td className="py-2 pr-3 font-mono text-[#003b4f] whitespace-nowrap">
                      {item.routePath}
                    </td>
                    <td className="py-2 px-3 font-mono uppercase font-semibold whitespace-nowrap">
                      <span
                        className={
                          item.status === 'resolved'
                            ? 'text-[#0d653b]'
                            : item.status === 'new'
                              ? 'text-[#8a5300]'
                              : 'text-[#b91c1c]'
                        }
                      >
                        {item.status}
                      </span>
                    </td>
                    <td className="py-2 pl-3 text-[#2e2e2e]">{item.issue}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Page-Level Improvement History */}
      <section className="rounded-2xl border border-[#dde6eb] bg-white p-5 sm:p-6 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-base font-semibold text-[#003b4f]">
            Page-Level Improvement &amp; Verification History
          </h3>
          <span className="text-xs font-mono text-[#57626c] tabular-nums">
            {intelligence.pageImprovementHistory.length} events
          </span>
        </div>

        {intelligence.pageImprovementHistory.length === 0 ? (
          <p className="text-xs text-[#57626c]">
            Executed SEO updates, blog publications, and rollbacks will appear here per route.
          </p>
        ) : (
          <div className="overflow-x-auto max-h-[340px] overflow-y-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="sticky top-0 bg-white">
                <tr className="border-b border-[#e9eff2] text-[#57626c]">
                  <th className="py-2 pr-3 font-semibold">Timestamp (UK)</th>
                  <th className="py-2 px-3 font-semibold">Target</th>
                  <th className="py-2 px-3 font-semibold">Operation</th>
                  <th className="py-2 px-3 font-semibold">Verification</th>
                  <th className="py-2 pl-3 font-semibold">Summary</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e9eff2]">
                {intelligence.pageImprovementHistory.map((item) => (
                  <tr key={item.executionId} className="hover:bg-[#f7f9fa]">
                    <td className="py-2 pr-3 font-mono text-[#57626c] whitespace-nowrap">
                      {formatUkDateTime(item.timestampIso)}
                    </td>
                    <td className="py-2 px-3 font-mono text-[#003b4f] whitespace-nowrap">
                      {item.routePath}
                    </td>
                    <td className="py-2 px-3 font-mono text-[#00749c] whitespace-nowrap">
                      {item.operation}
                    </td>
                    <td className="py-2 px-3 font-mono uppercase font-semibold whitespace-nowrap">
                      <span className={verificationBadgeClass(item.verificationStatus)}>
                        {item.verificationStatus.replace('_', ' ')}
                      </span>
                      {item.rolledBack && (
                        <span className="ml-1.5 text-[#8a5300]">(rolled back)</span>
                      )}
                    </td>
                    <td className="py-2 pl-3 text-[#2e2e2e]">{item.summary}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
