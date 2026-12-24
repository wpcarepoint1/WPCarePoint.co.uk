/**
 * Unified Account — Redacted Partner Attribution & Lead Insights
 * Task: WPCP-P2.68-V01
 *
 * Rendered strictly INSIDE AccountAffiliateUnlockedPanel (behind server-verified
 * P2.67 approval + active entitlement). Queries ONLY the redacted SECURITY DEFINER
 * RPC affiliate_get_my_conversion_summary(). Zero customer PII, full references,
 * or internal admin notes are ever fetched or displayed.
 */

import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { affiliateService } from '../../affiliate/affiliateService';
import {
  ATTRIBUTION_RANGE_OPTIONS,
  CONVERSION_STATUS_LABELS,
  CONVERSION_WORKFLOW_LABELS,
} from '../../affiliate/attributionHelpers';
import { formatShortDate } from '../../affiliate/dashboardHelpers';
import type { AffiliateConversionSummary } from '../../affiliate/types';

export function AffiliateAttributionInsights() {
  const [selectedDays, setSelectedDays] = useState<number | null>(30);
  const [summary, setSummary] = useState<AffiliateConversionSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadSummary = useCallback(async (days: number | null) => {
    setLoading(true);
    setError(null);
    try {
      const next = await affiliateService.getMyConversionSummary(days);
      setSummary(next);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load server-confirmed attribution metrics right now.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSummary(selectedDays);
  }, [selectedDays, loadSummary]);

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-[#dde6eb] bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <h3 className="text-base font-semibold text-[#003b4f]">
              Referral Attribution &amp; Lead Funnel
            </h3>
            <p className="text-xs text-[#57626c]">
              Server-confirmed visits and attributed customer actions. Visits,
              registrations, CareBot enquiries, and booking requests require admin
              verification before becoming commission eligible.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div
              role="group"
              aria-label="Select attribution date range"
              className="inline-flex items-center gap-1 rounded-lg bg-[#eef3f6] p-1"
            >
              {ATTRIBUTION_RANGE_OPTIONS.map((opt) => {
                const active = selectedDays === opt.days;
                return (
                  <button
                    key={opt.label}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSelectedDays(opt.days)}
                    className={`px-2.5 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-white text-[#003b4f] shadow-sm'
                        : 'text-[#57626c] hover:text-[#003b4f]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              aria-label="Refresh attribution metrics"
              disabled={loading}
              onClick={() => void loadSummary(selectedDays)}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#b9ccd6] text-[#003b4f] hover:bg-[#f7f9fa] disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-[#f0c7c7] bg-[#fdf3f3] p-3 text-xs text-[#8a1f1f]"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          {[
            { label: 'Visits', value: summary?.visits ?? 0 },
            { label: 'Attributed Leads', value: summary?.attributed_leads ?? 0 },
            { label: 'Pending Review', value: summary?.pending_conversions ?? 0 },
            { label: 'Verified', value: summary?.verified_conversions ?? 0 },
            { label: 'Commission Eligible', value: summary?.commission_eligible ?? 0 },
            { label: 'Rejected / Cancelled', value: summary?.rejected_or_cancelled ?? 0 },
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-xl border border-[#e3ecef] bg-[#f8fbfc] p-3.5 space-y-1"
            >
              <p className="text-[11px] font-medium text-[#57626c]">{item.label}</p>
              <p className="text-xl font-bold text-[#003b4f] font-mono">
                {loading && !summary ? '—' : item.value}
              </p>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-[#dde6eb] bg-white overflow-hidden">
        <div className="px-5 py-4 border-b border-[#e9eff2] flex items-center justify-between gap-2">
          <h4 className="text-sm font-semibold text-[#003b4f]">
            Recent Attributed Activity (Redacted)
          </h4>
          <span className="text-[11px] text-[#57626c]">
            Customer personal details are strictly hidden for privacy
          </span>
        </div>

        {loading && !summary ? (
          <div className="p-6 text-xs text-[#57626c]">Loading attributed activity…</div>
        ) : !summary || summary.recent_activity.length === 0 ? (
          <div className="p-6 text-xs text-[#57626c]">
            No attributed leads or registrations recorded in this date window yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#f7f9fa] border-b border-[#e9eff2] text-[11px] uppercase tracking-wide text-[#57626c]">
                <tr>
                  <th className="py-2.5 px-4">Workflow</th>
                  <th className="py-2.5 px-4">Reference</th>
                  <th className="py-2.5 px-4">Status</th>
                  <th className="py-2.5 px-4">Commission Queue</th>
                  <th className="py-2.5 px-4">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eef3f6]">
                {summary.recent_activity.map((row) => (
                  <tr key={row.id}>
                    <td className="py-2.5 px-4 font-medium text-[#003b4f]">
                      {CONVERSION_WORKFLOW_LABELS[row.workflow_type]}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-[#57626c]">
                      {row.masked_reference}
                    </td>
                    <td className="py-2.5 px-4 text-[#2e2e2e]">
                      {CONVERSION_STATUS_LABELS[row.status]}
                    </td>
                    <td className="py-2.5 px-4 text-[#57626c]">
                      {row.has_linked_referral ? 'Queued for review' : '—'}
                    </td>
                    <td className="py-2.5 px-4 text-[#57626c] whitespace-nowrap">
                      {formatShortDate(row.created_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
