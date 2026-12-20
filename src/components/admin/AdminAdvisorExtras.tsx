import { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Clock,
  History,
  Loader2,
  Play,
  Radar,
  RefreshCw,
  RotateCcw,
  Save,
  ShieldAlert,
  ShieldCheck,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import type {
  AdvisorActivityLogEntry,
  AdvisorAutomationConfig,
  AdvisorAutomationJobState,
  AdvisorExecutionMonitoringMetrics,
  AdvisorExecutionRecord,
  CompetitorScanDiffSummary,
  KeywordIntelligenceSummary,
  LiveCompetitorScanReport,
  UkLocalKeywordResearchReport,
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

function jobStatusClass(status: AdvisorAutomationJobState['status']): string {
  switch (status) {
    case 'succeeded':
      return 'text-[#0d653b]';
    case 'failed':
      return 'text-[#b91c1c]';
    case 'running':
      return 'text-[#00749c]';
    case 'skipped':
      return 'text-[#8a5300]';
    default:
      return 'text-[#57626c]';
  }
}

function verificationTone(status?: string): string {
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

export function AdvisorExecutionHistorySection({
  records,
  busyExecutionId = null,
  onVerifyExecution,
  onRollbackExecution,
}: {
  records: AdvisorExecutionRecord[];
  busyExecutionId?: string | null;
  onVerifyExecution?: (executionId: string) => Promise<void>;
  onRollbackExecution?: (
    executionId: string,
    options: { confirmRollback: boolean; reason?: string }
  ) => Promise<void>;
}) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [confirmRollbackId, setConfirmRollbackId] = useState<string | null>(null);
  const [rollbackReason, setRollbackReason] = useState<string>('');

  return (
    <section className="rounded-2xl border border-[#dde6eb] bg-white p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <History className="h-4 w-4 text-[#00749c]" aria-hidden="true" />
          <h3 className="text-base font-semibold text-[#003b4f]">
            SEO Execution Verification, Comparison &amp; Safe Rollback
          </h3>
        </div>
        <span className="text-xs font-mono text-[#57626c] tabular-nums">
          {records.length} recorded execution{records.length === 1 ? '' : 's'}
        </span>
      </div>

      {records.length === 0 ? (
        <p className="text-xs text-[#57626c]">
          Controlled SEO updates, blog publications, verification results, before/after comparisons, and safe rollback actions appear here after approved execution.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-[#e9eff2] text-[#57626c]">
                <th className="py-2 pr-3 font-semibold">Completed (UK)</th>
                <th className="py-2 px-3 font-semibold">Target</th>
                <th className="py-2 px-3 font-semibold">Operation</th>
                <th className="py-2 px-3 font-semibold">Status</th>
                <th className="py-2 px-3 font-semibold">Verification</th>
                <th className="py-2 px-3 font-semibold">Actor</th>
                <th className="py-2 pl-3 font-semibold">Details, Diff &amp; Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e9eff2]">
              {records.map((rec) => {
                const isOpen = expandedId === rec.id;
                const isConfirmingRollback = confirmRollbackId === rec.id;
                const isBusy = busyExecutionId === rec.id;
                const hasDiff = Boolean(
                  (rec.fieldDiffs && rec.fieldDiffs.length > 0) ||
                    rec.beforeState ||
                    rec.afterState
                );
                const verStatus = rec.verification?.status || 'unverified';
                return (
                  <tr key={rec.id} className="align-top hover:bg-[#f7f9fa]">
                    <td className="py-2.5 pr-3 font-mono text-[#57626c] tabular-nums whitespace-nowrap">
                      {formatUkDateTime(rec.completedAtIso)}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[#003b4f] whitespace-nowrap">
                      {rec.target}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[#00749c] whitespace-nowrap">
                      {rec.operation}
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <span
                        className={`font-semibold uppercase ${
                          rec.status === 'completed'
                            ? 'text-[#0d653b]'
                            : 'text-[#b91c1c]'
                        }`}
                      >
                        {rec.status}
                      </span>
                      {rec.rolledBackAtIso && (
                        <span className="block font-mono text-[10px] text-[#8a5300]">
                          rolled back
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap font-mono font-semibold uppercase">
                      <span className={verificationTone(verStatus)}>
                        {verStatus.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[#57626c] whitespace-nowrap">
                      <span>{rec.actor}</span>
                      {rec.approvedBy && (
                        <span className="block text-[10px] text-[#57626c]">
                          Approved: {rec.approvedBy}
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 pl-3 text-[#2e2e2e] min-w-[300px] space-y-2">
                      <p>{rec.summary}</p>
                      <p className="font-mono text-[10px] text-[#57626c]">
                        Proposal: {rec.proposalId.slice(0, 16)} · Exec ID: {rec.id}
                        {rec.retryAttempt > 0 ? ` · Retries: ${rec.retryAttempt}` : ''}
                      </p>
                      {rec.errorMessage && (
                        <p className="text-[#b91c1c] font-mono text-[11px]">
                          Error: {rec.errorMessage}
                        </p>
                      )}

                      <div className="flex flex-wrap items-center gap-2 pt-0.5">
                        {hasDiff && (
                          <button
                            type="button"
                            onClick={() => setExpandedId(isOpen ? null : rec.id)}
                            className="text-[11px] font-semibold text-[#00749c] hover:text-[#003b4f] cursor-pointer"
                          >
                            {isOpen ? 'Hide Comparison & Checks' : 'Compare Before / After'}
                          </button>
                        )}
                        {onVerifyExecution && rec.status === 'completed' && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void onVerifyExecution(rec.id)}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#ccd9e0] bg-white hover:border-[#00749c] px-2 py-1 text-[11px] font-semibold text-[#003b4f] cursor-pointer disabled:opacity-50"
                          >
                            {isBusy ? (
                              <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                            ) : (
                              <ShieldCheck className="h-3 w-3 text-[#00749c]" aria-hidden="true" />
                            )}
                            <span>Re-Verify</span>
                          </button>
                        )}
                        {onRollbackExecution && rec.eligibleForRollback && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => {
                              setConfirmRollbackId(isConfirmingRollback ? null : rec.id);
                              setRollbackReason('');
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#efd9b2] bg-[#fdf6ea] hover:bg-[#fae9cb] px-2 py-1 text-[11px] font-semibold text-[#8a5300] cursor-pointer disabled:opacity-50"
                          >
                            <RotateCcw className="h-3 w-3" aria-hidden="true" />
                            <span>Roll Back</span>
                          </button>
                        )}
                      </div>

                      {!rec.eligibleForRollback &&
                        rec.rollbackBlockedReason &&
                        rec.operation !== 'improvement-record' &&
                        rec.operation !== 'seo-rollback' &&
                        rec.operation !== 'blog-rollback' && (
                          <p className="text-[10px] text-[#57626c]">
                            Rollback unavailable: {rec.rollbackBlockedReason}
                          </p>
                        )}

                      {isConfirmingRollback && onRollbackExecution && (
                        <div className="rounded-xl border border-[#efd9b2] bg-[#fdf6ea] p-3 space-y-2">
                          <p className="text-[11px] font-semibold text-[#8a5300]">
                            Confirm rollback of {rec.target} to its exact previous snapshot?
                          </p>
                          <input
                            type="text"
                            value={rollbackReason}
                            onChange={(e) => setRollbackReason(e.target.value)}
                            placeholder="Optional rollback reason..."
                            className="w-full rounded-lg border border-[#efd9b2] bg-white px-2.5 py-1.5 text-[11px] text-[#003b4f]"
                          />
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => {
                                void onRollbackExecution(rec.id, {
                                  confirmRollback: true,
                                  ...(rollbackReason.trim()
                                    ? { reason: rollbackReason.trim() }
                                    : {}),
                                }).then(() => {
                                  setConfirmRollbackId(null);
                                  setRollbackReason('');
                                });
                              }}
                              className="inline-flex items-center gap-1 rounded-lg bg-[#8a5300] hover:bg-[#6d4100] px-3 py-1 text-[11px] font-semibold text-white cursor-pointer disabled:opacity-50"
                            >
                              {isBusy && (
                                <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                              )}
                              <span>Confirm Rollback</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setConfirmRollbackId(null);
                                setRollbackReason('');
                              }}
                              className="rounded-lg border border-[#ccd9e0] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#57626c] cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      )}

                      {isOpen && (
                        <div className="mt-2 space-y-3">
                          {rec.fieldDiffs && rec.fieldDiffs.length > 0 && (
                            <div className="rounded-lg border border-[#e9eff2] bg-white overflow-x-auto">
                              <table className="w-full text-left text-[11px] border-collapse">
                                <thead>
                                  <tr className="bg-[#f7f9fa] border-b border-[#e9eff2] text-[#57626c]">
                                    <th className="py-1.5 px-2.5 font-semibold">Field</th>
                                    <th className="py-1.5 px-2.5 font-semibold">Previous</th>
                                    <th className="py-1.5 px-2.5 font-semibold">Updated</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-[#e9eff2]">
                                  {rec.fieldDiffs.map((diff) => (
                                    <tr
                                      key={diff.field}
                                      className={diff.changed ? 'bg-[#eef8fc]/50' : ''}
                                    >
                                      <td className="py-1.5 px-2.5 font-semibold text-[#003b4f] whitespace-nowrap">
                                        {diff.label}
                                        {diff.changed && (
                                          <span className="ml-1 font-mono text-[10px] text-[#00749c]">
                                            Δ
                                          </span>
                                        )}
                                      </td>
                                      <td className="py-1.5 px-2.5 text-[#57626c] break-words max-w-[240px]">
                                        {diff.previousValue}
                                      </td>
                                      <td className="py-1.5 px-2.5 text-[#003b4f] break-words max-w-[240px]">
                                        {diff.updatedValue}
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          )}

                          {rec.verification && (
                            <div className="rounded-lg border border-[#e9eff2] bg-[#f7f9fa] p-2.5 space-y-1.5 text-[11px]">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="font-semibold text-[#003b4f]">
                                  Verification Checks ({formatUkDateTime(rec.verification.verifiedAtIso)})
                                </span>
                                <span className={`font-mono font-semibold uppercase ${verificationTone(rec.verification.status)}`}>
                                  {rec.verification.status.replace('_', ' ')}
                                </span>
                              </div>
                              {rec.verification.checks.length > 0 && (
                                <ul className="space-y-1">
                                  {rec.verification.checks.map((chk, idx) => (
                                    <li key={idx} className="flex flex-wrap items-start gap-2">
                                      <span
                                        className={`font-mono font-bold ${
                                          chk.matched ? 'text-[#0d653b]' : 'text-[#b91c1c]'
                                        }`}
                                      >
                                        {chk.matched ? 'PASS' : 'MISMATCH'}
                                      </span>
                                      <span className="font-semibold text-[#003b4f]">
                                        {chk.field}
                                      </span>
                                      <span className="font-mono text-[10px] text-[#57626c]">
                                        [{chk.source}]
                                      </span>
                                      {!chk.matched && (
                                        <span className="text-[#57626c] break-all">
                                          expected &ldquo;{chk.expected}&rdquo;, got &ldquo;{chk.actual}&rdquo;
                                        </span>
                                      )}
                                    </li>
                                  ))}
                                </ul>
                              )}
                              {rec.verification.notes.map((n, idx) => (
                                <p key={idx} className="text-[#57626c]">
                                  {n}
                                </p>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export function AdvisorCompetitorHistorySection({
  diff,
  history,
}: {
  diff: CompetitorScanDiffSummary | null;
  history: LiveCompetitorScanReport[];
}) {
  return (
    <section className="rounded-2xl border border-[#dde6eb] bg-white p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Radar className="h-4 w-4 text-[#00749c]" aria-hidden="true" />
          <h3 className="text-base font-semibold text-[#003b4f]">
            Competitor Scan History &amp; Delta Comparison
          </h3>
        </div>
        <span className="text-xs font-mono text-[#57626c] tabular-nums">
          {history.length} saved scan{history.length === 1 ? '' : 's'}
        </span>
      </div>

      {diff ? (
        <div className="rounded-xl bg-[#f4f8fa] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <p className="font-semibold text-[#003b4f]">
              Latest Scan vs Previous ({formatUkDateTime(diff.previousScanAtIso)})
            </p>
            <div className="flex flex-wrap items-center gap-4 font-mono tabular-nums">
              <span className="inline-flex items-center gap-1">
                {diff.cosineDelta >= 0 ? (
                  <TrendingUp className="h-3.5 w-3.5 text-[#0d653b]" aria-hidden="true" />
                ) : (
                  <TrendingDown className="h-3.5 w-3.5 text-[#8a5300]" aria-hidden="true" />
                )}
                <span className="text-[#003b4f]">
                  Cosine Δ {diff.cosineDelta >= 0 ? '+' : ''}
                  {diff.cosineDelta.toFixed(3)}
                </span>
              </span>
              <span className="text-[#57626c]">
                Reachable Δ {diff.reachableDelta >= 0 ? '+' : ''}
                {diff.reachableDelta}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div className="rounded-lg bg-white border border-[#e9eff2] p-3 space-y-1">
              <p className="font-semibold text-[#8a5300]">
                New Gap Terms ({diff.addedGapTerms.length})
              </p>
              <p className="font-mono text-[#2e2e2e]">
                {diff.addedGapTerms.length > 0
                  ? diff.addedGapTerms.join(' · ')
                  : 'None added since last scan.'}
              </p>
            </div>
            <div className="rounded-lg bg-white border border-[#e9eff2] p-3 space-y-1">
              <p className="font-semibold text-[#0d653b]">
                Resolved Gap Terms ({diff.resolvedGapTerms.length})
              </p>
              <p className="font-mono text-[#2e2e2e]">
                {diff.resolvedGapTerms.length > 0
                  ? diff.resolvedGapTerms.join(' · ')
                  : 'No previous gaps closed yet.'}
              </p>
            </div>
          </div>

          {diff.changedCompetitors.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-[#dde6eb] text-[#57626c]">
                    <th className="py-1.5 pr-3 font-semibold">Competitor</th>
                    <th className="py-1.5 px-3 font-semibold text-right">Words Δ</th>
                    <th className="py-1.5 px-3 font-semibold text-right">AI Score Δ</th>
                    <th className="py-1.5 px-3 font-semibold">Schema Added</th>
                    <th className="py-1.5 pl-3 font-semibold">Schema Removed</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e9eff2] font-mono tabular-nums">
                  {diff.changedCompetitors.map((c) => (
                    <tr key={c.url}>
                      <td className="py-1.5 pr-3 text-[#003b4f] truncate max-w-[260px]">
                        {c.url}
                      </td>
                      <td className="py-1.5 px-3 text-right text-[#2e2e2e]">
                        {c.wordCountDelta >= 0 ? '+' : ''}
                        {c.wordCountDelta}
                      </td>
                      <td className="py-1.5 px-3 text-right text-[#2e2e2e]">
                        {c.aiScoreDelta >= 0 ? '+' : ''}
                        {c.aiScoreDelta}
                      </td>
                      <td className="py-1.5 px-3 text-[#0d653b]">
                        {c.addedSchemas.length > 0 ? c.addedSchemas.join(', ') : '—'}
                      </td>
                      <td className="py-1.5 pl-3 text-[#8a5300]">
                        {c.removedSchemas.length > 0 ? c.removedSchemas.join(', ') : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <p className="text-xs text-[#57626c]">
          Run at least two competitor scans to compare cosine similarity shifts, schema changes, and newly opened or resolved content gaps. Scans within 10 minutes are automatically deduplicated unless Force Rescan is selected.
        </p>
      )}

      {history.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-[#e9eff2] text-[#57626c]">
                <th className="py-2 pr-3 font-semibold">Scanned (UK)</th>
                <th className="py-2 px-3 font-semibold text-right">Reachable</th>
                <th className="py-2 px-3 font-semibold text-right">Cosine</th>
                <th className="py-2 px-3 font-semibold text-right">Gap Terms</th>
                <th className="py-2 pl-3 font-semibold">Top New Gaps</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e9eff2] font-mono tabular-nums">
              {history.map((scan) => (
                <tr key={scan.id} className="hover:bg-[#f7f9fa]">
                  <td className="py-2 pr-3 text-[#003b4f] whitespace-nowrap">
                    {formatUkDateTime(scan.scannedAtIso)}
                  </td>
                  <td className="py-2 px-3 text-right text-[#2e2e2e]">
                    {scan.agenciesReachable}/{scan.agenciesScanned}
                  </td>
                  <td className="py-2 px-3 text-right text-[#2e2e2e]">
                    {scan.ownVsCompetitorCosine.toFixed(3)}
                  </td>
                  <td className="py-2 px-3 text-right text-[#2e2e2e]">
                    {scan.competitorTermGaps.length}
                  </td>
                  <td className="py-2 pl-3 font-sans text-[#57626c]">
                    {scan.newGapTermsSinceLastScan.length > 0
                      ? scan.newGapTermsSinceLastScan.slice(0, 6).join(', ')
                      : scan.competitorTermGaps
                          .slice(0, 5)
                          .map((g) => g.term)
                          .join(', ') || '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export function AdvisorKeywordIntelligenceSection({
  intelligence,
  history,
}: {
  intelligence: KeywordIntelligenceSummary;
  history: UkLocalKeywordResearchReport[];
}) {
  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-[#dde6eb] bg-white p-5 sm:p-6 space-y-5">
        <div className="space-y-1">
          <h3 className="text-base font-semibold text-[#003b4f]">
            Keyword Mapping, Regional Clusters &amp; Cannibalisation Check
          </h3>
          <p className="text-xs text-[#57626c]">{intelligence.dataBoundaryNotice}</p>
        </div>

        {/* Regional keyword groups */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
          {intelligence.regionalGroups.map((group) => (
            <div
              key={group.region}
              className="rounded-xl bg-[#f7f9fa] border border-[#e9eff2] p-3.5 space-y-1.5"
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[#003b4f]">{group.region}</span>
                <span className="font-mono text-[#00749c] tabular-nums">
                  {group.keywords.length}
                </span>
              </div>
              <p className="text-[11px] font-mono text-[#57626c] leading-relaxed">
                {group.keywords.length > 0
                  ? group.keywords.slice(0, 8).join(' · ')
                  : 'No terms mapped yet.'}
              </p>
            </div>
          ))}
        </div>

        {/* Cannibalisation warnings */}
        {intelligence.cannibalisationWarnings.length > 0 && (
          <div className="rounded-xl bg-[#fdf6ea] border border-[#efd9b2] p-4 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#8a5300]">
              <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                Potential Keyword Cannibalisation Detected (
                {intelligence.cannibalisationWarnings.length})
              </span>
            </div>
            <ul className="divide-y divide-[#efd9b2]/70 text-xs">
              {intelligence.cannibalisationWarnings.map((warn) => (
                <li key={warn.keyword} className="py-2 first:pt-0 last:pb-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-semibold text-[#003b4f]">
                      {warn.keyword}
                    </span>
                    <span
                      className={`font-mono text-[11px] uppercase font-semibold ${
                        warn.severity === 'high' ? 'text-[#b91c1c]' : 'text-[#8a5300]'
                      }`}
                    >
                      {warn.severity}
                    </span>
                    <span className="font-mono text-[#57626c]">
                      {warn.routes.join(' vs ')}
                    </span>
                  </div>
                  <p className="text-[#2e2e2e]">{warn.recommendation}</p>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Mapping table */}
        {intelligence.mappings.length === 0 ? (
          <p className="text-xs text-[#57626c]">
            Run UK &amp; Surrey keyword research or a daily audit to populate keyword-to-route mappings with verified first-party view counts.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[#e9eff2] text-[#57626c]">
                  <th className="py-2 pr-3 font-semibold">Keyword / Query</th>
                  <th className="py-2 px-3 font-semibold">Region</th>
                  <th className="py-2 px-3 font-semibold">Intent</th>
                  <th className="py-2 px-3 font-semibold">Mapped Route(s)</th>
                  <th className="py-2 px-3 font-semibold">Source</th>
                  <th className="py-2 pl-3 font-semibold text-right">
                    1st-Party Views
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e9eff2]">
                {intelligence.mappings.map((m) => (
                  <tr key={`${m.keyword}-${m.region}`} className="hover:bg-[#f7f9fa]">
                    <td className="py-2 pr-3 font-medium text-[#003b4f]">
                      <span>{m.keyword}</span>
                      {m.cannibalised && (
                        <span className="ml-2 font-mono text-[10px] font-semibold uppercase text-[#8a5300]">
                          Overlap
                        </span>
                      )}
                    </td>
                    <td className="py-2 px-3 text-[#2e2e2e] whitespace-nowrap">
                      {m.region}
                    </td>
                    <td className="py-2 px-3 text-[#57626c] whitespace-nowrap">
                      {m.intent}
                    </td>
                    <td className="py-2 px-3 font-mono text-[#00749c]">
                      {m.mappedRoutes.join(', ')}
                    </td>
                    <td className="py-2 px-3 font-mono text-[#57626c] whitespace-nowrap">
                      {m.source}
                    </td>
                    <td className="py-2 pl-3 font-mono text-right tabular-nums text-[#2e2e2e]">
                      {typeof m.verifiedFirstPartyViews === 'number'
                        ? m.verifiedFirstPartyViews
                        : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Historical UK research runs */}
      <section className="rounded-2xl border border-[#dde6eb] bg-white p-5 sm:p-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-[#00749c]" aria-hidden="true" />
            <h3 className="text-base font-semibold text-[#003b4f]">
              UK &amp; Surrey Keyword Research History
            </h3>
          </div>
          <span className="text-xs font-mono text-[#57626c] tabular-nums">
            {history.length} saved run{history.length === 1 ? '' : 's'}
          </span>
        </div>

        {history.length === 0 ? (
          <p className="text-xs text-[#57626c]">
            Saved regional research runs will appear here so you can compare local readiness over time.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[#e9eff2] text-[#57626c]">
                  <th className="py-2 pr-3 font-semibold">Generated (UK)</th>
                  <th className="py-2 px-3 font-semibold">Region Focus</th>
                  <th className="py-2 px-3 font-semibold">Seed Topic</th>
                  <th className="py-2 px-3 font-semibold text-right">Readiness</th>
                  <th className="py-2 pl-3 font-semibold text-right">Queries</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e9eff2] font-mono tabular-nums">
                {history.map((run) => (
                  <tr key={run.id} className="hover:bg-[#f7f9fa]">
                    <td className="py-2 pr-3 text-[#003b4f] whitespace-nowrap">
                      {formatUkDateTime(run.generatedAtIso)}
                    </td>
                    <td className="py-2 px-3 font-sans text-[#2e2e2e]">
                      {run.regionFocus}
                    </td>
                    <td className="py-2 px-3 font-sans text-[#57626c]">
                      {run.seedTopic || 'General UK & Surrey'}
                    </td>
                    <td className="py-2 px-3 text-right font-semibold text-[#0d653b]">
                      {run.ukLocalReadinessScore}/100
                    </td>
                    <td className="py-2 pl-3 text-right text-[#2e2e2e]">
                      {run.regionalSearchQueries.length}
                    </td>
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

export function AdvisorAutomationAndLogsTab({
  config,
  jobs,
  activityLog,
  monitoring,
  saving,
  runningCycle,
  onSaveConfig,
  onRunCycle,
}: {
  config: AdvisorAutomationConfig;
  jobs: AdvisorAutomationJobState[];
  activityLog: AdvisorActivityLogEntry[];
  monitoring?: AdvisorExecutionMonitoringMetrics;
  saving: boolean;
  runningCycle: boolean;
  onSaveConfig: (patch: Partial<AdvisorAutomationConfig>) => Promise<void>;
  onRunCycle: (options?: { force?: boolean }) => Promise<void>;
}) {
  const [draft, setDraft] = useState<AdvisorAutomationConfig>(config);
  const [dirty, setDirty] = useState(false);
  const [logStatusFilter, setLogStatusFilter] = useState<
    'all' | 'info' | 'success' | 'warning' | 'error'
  >('all');

  const activeConfig = dirty ? draft : config;

  const updateField = <K extends keyof AdvisorAutomationConfig>(
    key: K,
    value: AdvisorAutomationConfig[K]
  ) => {
    setDraft((prev) => ({ ...(dirty ? prev : config), [key]: value }));
    setDirty(true);
  };

  const handleSave = async () => {
    await onSaveConfig(activeConfig);
    setDirty(false);
  };

  const filteredLogs = useMemo(() => {
    if (logStatusFilter === 'all') return activityLog;
    return activityLog.filter((entry) => (entry.status || 'info') === logStatusFilter);
  }, [activityLog, logStatusFilter]);

  return (
    <div className="space-y-6">
      {/* Execution Monitoring Dashboard */}
      {monitoring && (
        <section className="rounded-2xl border border-[#dde6eb] bg-white p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[#00749c]" aria-hidden="true" />
              <h3 className="text-base font-semibold text-[#003b4f]">
                Execution Monitoring &amp; Recovery Overview
              </h3>
            </div>
            <span className="text-[11px] font-mono text-[#57626c]">
              Live workspace metrics
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs font-mono tabular-nums">
            <div className="rounded-xl border border-[#e9eff2] bg-[#f7f9fa] p-3">
              <p className="font-sans text-[11px] text-[#57626c]">Total Attempts</p>
              <p className="text-xl font-bold text-[#003b4f] mt-0.5">{monitoring.totalAttempts}</p>
            </div>
            <div className="rounded-xl border border-[#e9eff2] bg-[#f7f9fa] p-3">
              <p className="font-sans text-[11px] text-[#57626c]">Completed</p>
              <p className="text-xl font-bold text-[#0d653b] mt-0.5">{monitoring.successfulExecutions}</p>
            </div>
            <div className="rounded-xl border border-[#e9eff2] bg-[#f7f9fa] p-3">
              <p className="font-sans text-[11px] text-[#57626c]">Failed</p>
              <p className="text-xl font-bold text-[#b91c1c] mt-0.5">{monitoring.failedExecutions}</p>
            </div>
            <div className="rounded-xl border border-[#e9eff2] bg-[#f7f9fa] p-3">
              <p className="font-sans text-[11px] text-[#57626c]">Pending Approval</p>
              <p className="text-xl font-bold text-[#8a5300] mt-0.5">{monitoring.pendingApprovals}</p>
            </div>
            <div className="rounded-xl border border-[#e9eff2] bg-[#f7f9fa] p-3">
              <p className="font-sans text-[11px] text-[#57626c]">Rollbacks</p>
              <p className="text-xl font-bold text-[#003b4f] mt-0.5">{monitoring.totalRollbacks}</p>
            </div>
            <div className="rounded-xl border border-[#e9eff2] bg-[#f7f9fa] p-3">
              <p className="font-sans text-[11px] text-[#57626c]">Manual / Partial</p>
              <p className="text-xl font-bold text-[#00749c] mt-0.5">
                {monitoring.manualVerificationRequired + monitoring.partialVerifications}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-[11px] font-mono text-[#57626c]">
            <span>Audit: {formatUkDateTime(monitoring.latestAuditAtIso)}</span>
            <span>Competitors: {formatUkDateTime(monitoring.latestCompetitorScanAtIso)}</span>
            <span>Keywords: {formatUkDateTime(monitoring.latestKeywordResearchAtIso)}</span>
            <span>Performance: {formatUkDateTime(monitoring.latestPerformanceReportAtIso)}</span>
          </div>
        </section>
      )}

      {/* Automation Schedule Controls */}
      <section className="rounded-2xl border border-[#dde6eb] bg-white p-5 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono text-[#00749c]">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="font-semibold">Scheduled Automation &amp; Safety Controls</span>
            </div>
            <h3 className="text-base font-semibold text-[#003b4f] mt-1">
              Background Research, Overlap Lock &amp; Bounded Retries
            </h3>
            <p className="text-xs text-[#57626c] mt-0.5">
              Automation only performs research, audits, and proposal drafting. Public SEO updates and blog publishing always require human approval and explicit execution confirmation.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={runningCycle}
              onClick={() => void onRunCycle({ force: false })}
              className="inline-flex items-center gap-1.5 h-9 rounded-xl border border-[#ccd9e0] bg-white hover:border-[#00749c] px-3.5 text-xs font-semibold text-[#003b4f] whitespace-nowrap cursor-pointer disabled:opacity-60"
            >
              {runningCycle ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Play className="h-3.5 w-3.5 text-[#00749c]" aria-hidden="true" />
              )}
              <span>Run Due Jobs</span>
            </button>
            <button
              type="button"
              disabled={runningCycle}
              onClick={() => void onRunCycle({ force: true })}
              className="inline-flex items-center gap-1.5 h-9 rounded-xl bg-[#003b4f] hover:bg-[#00749c] px-3.5 text-xs font-semibold text-white whitespace-nowrap cursor-pointer disabled:opacity-60"
            >
              {runningCycle ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>Force Full Cycle</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 text-xs">
          <label className="flex items-start gap-2.5 rounded-xl border border-[#e9eff2] bg-[#f7f9fa] p-3.5 cursor-pointer">
            <input
              type="checkbox"
              checked={activeConfig.dailyAuditEnabled}
              onChange={(e) => updateField('dailyAuditEnabled', e.target.checked)}
              className="mt-0.5 accent-[#003b4f]"
            />
            <span className="space-y-0.5">
              <span className="block font-semibold text-[#003b4f]">Daily Site Audit</span>
              <span className="block text-[#57626c]">
                Audits canonical routes, SEO scores, and telemetry once per UK day.
              </span>
            </span>
          </label>

          <div className="rounded-xl border border-[#e9eff2] bg-[#f7f9fa] p-3.5 space-y-2">
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={activeConfig.competitorScanEnabled}
                onChange={(e) =>
                  updateField('competitorScanEnabled', e.target.checked)
                }
                className="mt-0.5 accent-[#003b4f]"
              />
              <span className="space-y-0.5">
                <span className="block font-semibold text-[#003b4f]">
                  Competitor Watchlist Scan
                </span>
                <span className="block text-[#57626c]">
                  Tracks keyword gaps and schema changes automatically.
                </span>
              </span>
            </label>
            <div className="flex items-center gap-2 pl-6">
              <span className="text-[#57626c]">Interval (hours):</span>
              <input
                type="number"
                min={6}
                max={168}
                value={activeConfig.competitorScanIntervalHours}
                onChange={(e) =>
                  updateField(
                    'competitorScanIntervalHours',
                    Math.max(6, Math.min(168, Number(e.target.value) || 24))
                  )
                }
                className="w-20 rounded-lg border border-[#ccd9e0] bg-white px-2 py-1 font-mono text-[#003b4f]"
              />
            </div>
          </div>

          <div className="rounded-xl border border-[#e9eff2] bg-[#f7f9fa] p-3.5 space-y-2">
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={activeConfig.keywordResearchEnabled}
                onChange={(e) =>
                  updateField('keywordResearchEnabled', e.target.checked)
                }
                className="mt-0.5 accent-[#003b4f]"
              />
              <span className="space-y-0.5">
                <span className="block font-semibold text-[#003b4f]">
                  UK &amp; Surrey Keyword Research
                </span>
                <span className="block text-[#57626c]">
                  Refreshes regional intent clusters and seasonal drivers.
                </span>
              </span>
            </label>
            <div className="flex items-center gap-2 pl-6">
              <span className="text-[#57626c]">Interval (hours):</span>
              <input
                type="number"
                min={12}
                max={336}
                value={activeConfig.keywordResearchIntervalHours}
                onChange={(e) =>
                  updateField(
                    'keywordResearchIntervalHours',
                    Math.max(12, Math.min(336, Number(e.target.value) || 48))
                  )
                }
                className="w-20 rounded-lg border border-[#ccd9e0] bg-white px-2 py-1 font-mono text-[#003b4f]"
              />
            </div>
          </div>

          <label className="flex items-start gap-2.5 rounded-xl border border-[#e9eff2] bg-[#f7f9fa] p-3.5 cursor-pointer">
            <input
              type="checkbox"
              checked={activeConfig.autoProposalGenerationEnabled}
              onChange={(e) =>
                updateField('autoProposalGenerationEnabled', e.target.checked)
              }
              className="mt-0.5 accent-[#003b4f]"
            />
            <span className="space-y-0.5">
              <span className="block font-semibold text-[#003b4f]">
                Auto-Draft Proposals
              </span>
              <span className="block text-[#57626c]">
                Places new SEO and blog proposals in the approval queue only.
              </span>
            </span>
          </label>

          <div className="rounded-xl border border-[#e9eff2] bg-[#f7f9fa] p-3.5 flex items-center justify-between gap-3">
            <div>
              <span className="block font-semibold text-[#003b4f]">
                Max Bounded Retries
              </span>
              <span className="block text-[#57626c]">
                Per job attempt before recording a failure.
              </span>
            </div>
            <input
              type="number"
              min={0}
              max={5}
              value={activeConfig.maxRetries}
              onChange={(e) =>
                updateField(
                  'maxRetries',
                  Math.max(0, Math.min(5, Number(e.target.value) || 0))
                )
              }
              className="w-16 rounded-lg border border-[#ccd9e0] bg-white px-2 py-1 font-mono text-[#003b4f] text-right"
            />
          </div>

          <div className="rounded-xl border border-[#e9eff2] bg-[#eef8fc] p-3.5 flex items-center gap-2.5 text-[#003b4f]">
            <ShieldAlert className="h-4 w-4 text-[#00749c] shrink-0" aria-hidden="true" />
            <p className="leading-snug">
              Zero silent live publishing. Every public change requires manual approval and confirmation.
            </p>
          </div>
        </div>

        {dirty && (
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#e9eff2]">
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSave()}
              className="inline-flex items-center gap-1.5 h-9 rounded-xl bg-[#00749c] hover:bg-[#003b4f] px-4 text-xs font-semibold text-white cursor-pointer disabled:opacity-60"
            >
              {saving ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Save className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>Save Automation Settings</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setDraft(config);
                setDirty(false);
              }}
              className="inline-flex items-center gap-1.5 h-9 rounded-xl border border-[#ccd9e0] bg-white px-3.5 text-xs font-semibold text-[#57626c] cursor-pointer"
            >
              Cancel
            </button>
          </div>
        )}
      </section>

      {/* Job Status Table */}
      <section className="rounded-2xl border border-[#dde6eb] bg-white p-5 sm:p-6 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-[#00749c]" aria-hidden="true" />
            <h3 className="text-base font-semibold text-[#003b4f]">
              Automation Job Status &amp; Run History
            </h3>
          </div>
          <span className="text-xs font-mono text-[#57626c] tabular-nums">
            {jobs.length} tracked jobs
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-[#e9eff2] text-[#57626c]">
                <th className="py-2 pr-3 font-semibold">Job</th>
                <th className="py-2 px-3 font-semibold">Enabled</th>
                <th className="py-2 px-3 font-semibold">Status</th>
                <th className="py-2 px-3 font-semibold">Last Run</th>
                <th className="py-2 px-3 font-semibold">Last Success</th>
                <th className="py-2 px-3 font-semibold">Next Due</th>
                <th className="py-2 px-2 font-semibold text-right">Attempts</th>
                <th className="py-2 px-2 font-semibold text-right">Retries</th>
                <th className="py-2 px-2 font-semibold text-right">Duration</th>
                <th className="py-2 pl-3 font-semibold">Summary / Error</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e9eff2]">
              {jobs.map((job) => (
                <tr key={job.id} className="align-top hover:bg-[#f7f9fa]">
                  <td className="py-2.5 pr-3 font-semibold text-[#003b4f] whitespace-nowrap">
                    {job.label}
                  </td>
                  <td className="py-2.5 px-3 font-mono whitespace-nowrap">
                    <span className={job.enabled ? 'text-[#0d653b]' : 'text-[#57626c]'}>
                      {job.enabled ? 'Yes' : 'No'}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 font-mono uppercase font-semibold whitespace-nowrap">
                    <span className={jobStatusClass(job.status)}>{job.status}</span>
                  </td>
                  <td className="py-2.5 px-3 font-mono text-[#57626c] tabular-nums whitespace-nowrap">
                    {formatUkDateTime(job.lastRunAtIso)}
                  </td>
                  <td className="py-2.5 px-3 font-mono text-[#57626c] tabular-nums whitespace-nowrap">
                    {formatUkDateTime(job.lastSuccessAtIso)}
                  </td>
                  <td className="py-2.5 px-3 font-mono text-[#57626c] tabular-nums whitespace-nowrap">
                    {formatUkDateTime(job.nextDueAtIso)}
                  </td>
                  <td className="py-2.5 px-2 font-mono text-right tabular-nums text-[#2e2e2e]">
                    {job.attemptCount}
                  </td>
                  <td className="py-2.5 px-2 font-mono text-right tabular-nums text-[#2e2e2e]">
                    {job.retryCount}
                  </td>
                  <td className="py-2.5 px-2 font-mono text-right tabular-nums text-[#57626c] whitespace-nowrap">
                    {typeof job.durationMs === 'number'
                      ? `${(job.durationMs / 1000).toFixed(1)}s`
                      : '—'}
                  </td>
                  <td className="py-2.5 pl-3 text-[#2e2e2e] min-w-[200px]">
                    {job.lastSummary && <p>{job.lastSummary}</p>}
                    {job.lastError && (
                      <p className="text-[#b91c1c] font-mono text-[11px] mt-0.5">
                        {job.lastError}
                      </p>
                    )}
                    {!job.lastSummary && !job.lastError && <span className="text-[#57626c]">—</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Filterable Activity & Error Logs */}
      <section className="rounded-2xl border border-[#dde6eb] bg-white p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-[#00749c]" aria-hidden="true" />
            <h3 className="text-base font-semibold text-[#003b4f]">
              Activity, Approval &amp; Error Logs
            </h3>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {(['all', 'success', 'warning', 'error', 'info'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setLogStatusFilter(st)}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold capitalize cursor-pointer ${
                  logStatusFilter === st
                    ? 'bg-[#003b4f] text-white'
                    : 'bg-[#f7f9fa] text-[#57626c] hover:text-[#003b4f]'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        {filteredLogs.length === 0 ? (
          <p className="text-xs text-[#57626c]">
            No activity log entries match the selected status filter.
          </p>
        ) : (
          <div className="overflow-x-auto max-h-[420px] overflow-y-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="sticky top-0 bg-white">
                <tr className="border-b border-[#e9eff2] text-[#57626c]">
                  <th className="py-2 pr-3 font-semibold">Timestamp (UK)</th>
                  <th className="py-2 px-3 font-semibold">Status</th>
                  <th className="py-2 px-3 font-semibold">Actor</th>
                  <th className="py-2 px-3 font-semibold">Action</th>
                  <th className="py-2 px-3 font-semibold">Proposal</th>
                  <th className="py-2 px-2 font-semibold text-right">Retries</th>
                  <th className="py-2 pl-3 font-semibold">Summary / Error</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e9eff2]">
                {filteredLogs.map((entry) => {
                  const status = entry.status || 'info';
                  const statusTone =
                    status === 'success'
                      ? 'text-[#0d653b]'
                      : status === 'error'
                        ? 'text-[#b91c1c]'
                        : status === 'warning'
                          ? 'text-[#8a5300]'
                          : 'text-[#00749c]';
                  return (
                    <tr key={entry.id} className="align-top hover:bg-[#f7f9fa]">
                      <td className="py-2 pr-3 font-mono text-[#57626c] tabular-nums whitespace-nowrap">
                        {formatUkDateTime(entry.timestampIso)}
                      </td>
                      <td className={`py-2 px-3 font-mono uppercase font-semibold whitespace-nowrap ${statusTone}`}>
                        {status}
                      </td>
                      <td className="py-2 px-3 font-mono text-[#003b4f] whitespace-nowrap">
                        {entry.actor}
                      </td>
                      <td className="py-2 px-3 font-mono text-[#57626c] whitespace-nowrap">
                        {entry.actionType}
                      </td>
                      <td className="py-2 px-3 font-mono text-[#57626c] whitespace-nowrap">
                        {entry.relatedProposalId ? entry.relatedProposalId.slice(0, 12) : '—'}
                      </td>
                      <td className="py-2 px-2 font-mono text-right tabular-nums text-[#57626c]">
                        {typeof entry.retryCount === 'number' ? entry.retryCount : '—'}
                      </td>
                      <td className="py-2 pl-3 text-[#2e2e2e] min-w-[240px] space-y-0.5">
                        <p className="font-medium text-[#003b4f]">{entry.summary}</p>
                        {entry.details && (
                          <p className="text-[#57626c]">{entry.details}</p>
                        )}
                        {entry.errorMessage && (
                          <p className="text-[#b91c1c] font-mono text-[11px]">
                            {entry.errorMessage}
                          </p>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
