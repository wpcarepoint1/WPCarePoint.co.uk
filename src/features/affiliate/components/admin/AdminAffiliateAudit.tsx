import React, { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Download,
  Search,
} from 'lucide-react';
import {
  type FinancialActivityFilters,
  buildAdminFinancialCsv,
  buildFinancialActivityRows,
  filterFinancialActivity,
} from '../../adminHelpers';
import { formatAffiliateCurrency, formatRatePercent } from '../../currency';
import { formatShortDate, paginateItems } from '../../dashboardHelpers';
import type {
  AffiliateAdminDirectoryRow,
  AffiliateAuditLog,
  AffiliateLedgerEntry,
} from '../../types';

const EMPTY_FILTERS: FinancialActivityFilters = {
  search: '',
  recordKind: 'all',
  market: 'all',
  affiliateId: '',
  entityType: 'all',
  entityId: '',
  txType: '',
  actorUserId: '',
  status: '',
  fromDate: '',
  toDate: '',
};

export function AdminAffiliateAudit({
  affiliates,
  ledger,
  auditLogs,
  onNotify,
}: {
  affiliates: ReadonlyArray<AffiliateAdminDirectoryRow>;
  ledger: ReadonlyArray<AffiliateLedgerEntry>;
  auditLogs: ReadonlyArray<AffiliateAuditLog>;
  onNotify: (kind: 'success' | 'error', message: string) => void;
}) {
  const [filters, setFilters] = useState<FinancialActivityFilters>(EMPTY_FILTERS);
  const [page, setPage] = useState(1);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const affiliateLookup = useMemo(
    () => new Map(affiliates.map((a) => [a.id, a])),
    [affiliates],
  );
  const allRows = useMemo(
    () => buildFinancialActivityRows(ledger, auditLogs),
    [ledger, auditLogs],
  );
  const filtered = useMemo(
    () => filterFinancialActivity(allRows, filters),
    [allRows, filters],
  );
  const paged = useMemo(() => paginateItems(filtered, page, 15), [filtered, page]);

  const handleExportCsv = () => {
    if (filtered.length === 0) {
      onNotify('error', 'No filtered ledger or audit records available to export.');
      return;
    }
    const csv = buildAdminFinancialCsv(filtered);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    const stamp = new Date().toISOString().slice(0, 10);
    anchor.href = url;
    anchor.download = `wpcarepoint-affiliate-audit-${stamp}.csv`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
    onNotify(
      'success',
      `Exported ${filtered.length} filtered audit/ledger records (PII and payout accounts excluded, formulas neutralized).`,
    );
  };

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-[#003b4f]">
              Financial Ledger & Admin Audit Trail
            </h3>
            <p className="text-xs text-[#57626c]">
              Append-only database records. CSV exports exclude payout PII and neutralize
              spreadsheet formulas.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setFilters(EMPTY_FILTERS);
                setPage(1);
              }}
              className="text-xs font-semibold text-[#00749c] hover:underline"
            >
              Reset filters
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#003b4f] hover:bg-[#00749c] text-white text-xs font-semibold"
            >
              <Download className="w-3.5 h-3.5" />
              Export Filtered CSV
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-sm">
          <div className="relative lg:col-span-2">
            <Search className="w-4 h-4 text-[#57626c] absolute left-3 top-2.5" />
            <input
              type="text"
              value={filters.search}
              onChange={(e) => {
                setFilters((f) => ({ ...f, search: e.target.value }));
                setPage(1);
              }}
              placeholder="Search summary, reference, transaction, or actor…"
              className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg"
            />
          </div>

          <select
            value={filters.recordKind}
            onChange={(e) => {
              setFilters((f) => ({
                ...f,
                recordKind: e.target.value as FinancialActivityFilters['recordKind'],
              }));
              setPage(1);
            }}
            className="px-3 py-2 border border-slate-300 rounded-lg bg-white"
            aria-label="Filter by record type"
          >
            <option value="all">Ledger + Audit Logs</option>
            <option value="ledger">Immutable Ledger Only</option>
            <option value="audit">Admin Audit Logs Only</option>
          </select>

          <select
            value={filters.market}
            onChange={(e) => {
              setFilters((f) => ({
                ...f,
                market: e.target.value as FinancialActivityFilters['market'],
              }));
              setPage(1);
            }}
            className="px-3 py-2 border border-slate-300 rounded-lg bg-white"
            aria-label="Filter by currency"
          >
            <option value="all">All Markets</option>
            <option value="BDT">BDT</option>
            <option value="USD">USD</option>
          </select>

          <select
            value={filters.affiliateId}
            onChange={(e) => {
              setFilters((f) => ({ ...f, affiliateId: e.target.value }));
              setPage(1);
            }}
            className="px-3 py-2 border border-slate-300 rounded-lg bg-white"
            aria-label="Filter by affiliate"
          >
            <option value="">All Affiliates</option>
            {affiliates.map((a) => (
              <option key={a.id} value={a.id}>
                {a.display_name} ({a.referral_code})
              </option>
            ))}
          </select>

          <select
            value={filters.entityType}
            onChange={(e) => {
              setFilters((f) => ({
                ...f,
                entityType: e.target.value as FinancialActivityFilters['entityType'],
              }));
              setPage(1);
            }}
            className="px-3 py-2 border border-slate-300 rounded-lg bg-white"
            aria-label="Filter by entity type"
          >
            <option value="all">All Entities</option>
            <option value="referral">Referral</option>
            <option value="payout">Payout</option>
            <option value="affiliate">Affiliate</option>
            <option value="settings">Settings</option>
            <option value="ledger">Ledger</option>
          </select>

          <input
            type="text"
            value={filters.entityId}
            onChange={(e) => {
              setFilters((f) => ({ ...f, entityId: e.target.value }));
              setPage(1);
            }}
            placeholder="Entity / Referral / Payout ID"
            className="px-3 py-2 border border-slate-300 rounded-lg font-mono text-xs"
          />

          <input
            type="text"
            value={filters.txType}
            onChange={(e) => {
              setFilters((f) => ({ ...f, txType: e.target.value }));
              setPage(1);
            }}
            placeholder="Transaction / Action type"
            className="px-3 py-2 border border-slate-300 rounded-lg text-xs"
          />

          <input
            type="text"
            value={filters.actorUserId}
            onChange={(e) => {
              setFilters((f) => ({ ...f, actorUserId: e.target.value }));
              setPage(1);
            }}
            placeholder="Admin Actor UUID"
            className="px-3 py-2 border border-slate-300 rounded-lg font-mono text-xs"
          />

          <input
            type="text"
            value={filters.status}
            onChange={(e) => {
              setFilters((f) => ({ ...f, status: e.target.value }));
              setPage(1);
            }}
            placeholder="Status (e.g. posted, approved)"
            className="px-3 py-2 border border-slate-300 rounded-lg text-xs"
          />

          <input
            type="date"
            value={filters.fromDate}
            onChange={(e) => {
              setFilters((f) => ({ ...f, fromDate: e.target.value }));
              setPage(1);
            }}
            className="px-3 py-2 border border-slate-300 rounded-lg bg-white text-xs"
            aria-label="Audit from date"
          />

          <input
            type="date"
            value={filters.toDate}
            onChange={(e) => {
              setFilters((f) => ({ ...f, toDate: e.target.value }));
              setPage(1);
            }}
            className="px-3 py-2 border border-slate-300 rounded-lg bg-white text-xs"
            aria-label="Audit to date"
          />
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead className="bg-[#f7f9fa] border-b border-slate-200 text-xs uppercase tracking-wide text-[#57626c]">
              <tr>
                <th className="py-3 px-4 font-semibold">Kind / Time</th>
                <th className="py-3 px-4 font-semibold">Summary & Action</th>
                <th className="py-3 px-4 font-semibold">Affiliate / Entity</th>
                <th className="py-3 px-4 font-semibold">Amount / Rate</th>
                <th className="py-3 px-4 font-semibold">Actor</th>
                <th className="py-3 px-4 font-semibold text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paged.items.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-sm text-[#57626c]">
                    {allRows.length === 0
                      ? 'No ledger entries or admin audit records yet.'
                      : 'No activity matches the active filters.'}
                  </td>
                </tr>
              ) : (
                paged.items.map((row) => {
                  const isOpen = expandedId === row.id;
                  const aff = row.affiliateId
                    ? affiliateLookup.get(row.affiliateId)
                    : undefined;
                  return (
                    <React.Fragment key={row.id}>
                      <tr className="hover:bg-slate-50/70">
                        <td className="py-3 px-4 text-xs whitespace-nowrap">
                          <span
                            className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded border uppercase ${
                              row.recordKind === 'ledger'
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                : 'bg-sky-50 text-[#00749c] border-sky-200'
                            }`}
                          >
                            {row.recordKind}
                          </span>
                          <p className="text-[#57626c] mt-1">
                            {formatShortDate(row.timestamp)}
                          </p>
                        </td>
                        <td className="py-3 px-4 text-xs">
                          <p className="font-semibold text-[#003b4f]">{row.summary}</p>
                          <p className="font-mono text-[#57626c]">
                            {row.txType} · {row.status}
                          </p>
                        </td>
                        <td className="py-3 px-4 text-xs">
                          <p className="font-semibold text-[#2e2e2e]">
                            {aff?.display_name ?? row.entityType.toUpperCase()}
                          </p>
                          <p className="font-mono text-[#57626c]">
                            {row.entityId ? row.entityId.slice(0, 14) : '—'}
                          </p>
                        </td>
                        <td className="py-3 px-4 font-mono text-xs">
                          {row.amount && row.market ? (
                            <p className="font-semibold text-[#003b4f]">
                              {formatAffiliateCurrency(row.amount, row.market)}
                            </p>
                          ) : (
                            <span className="text-[#57626c]">—</span>
                          )}
                          {row.commissionRate && (
                            <p className="text-[#57626c]">
                              {formatRatePercent(row.commissionRate)}
                            </p>
                          )}
                        </td>
                        <td className="py-3 px-4 font-mono text-[11px] text-[#57626c]">
                          {row.actorUserId ? row.actorUserId.slice(0, 12) : 'system'}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => setExpandedId(isOpen ? null : row.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded border border-slate-300 text-[#003b4f] hover:bg-slate-50"
                          >
                            {isOpen ? (
                              <>
                                Hide <ChevronUp className="w-3.5 h-3.5" />
                              </>
                            ) : (
                              <>
                                JSON <ChevronDown className="w-3.5 h-3.5" />
                              </>
                            )}
                          </button>
                        </td>
                      </tr>
                      {isOpen && (
                        <tr className="bg-[#f7f9fa]">
                          <td colSpan={6} className="p-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                              <div>
                                <p className="font-bold text-[#003b4f] mb-1">
                                  Before State
                                </p>
                                <pre className="p-3 rounded-lg border border-slate-200 bg-white overflow-x-auto font-mono text-[11px] max-h-60">
                                  {row.beforeState
                                    ? JSON.stringify(row.beforeState, null, 2)
                                    : 'null'}
                                </pre>
                              </div>
                              <div>
                                <p className="font-bold text-[#003b4f] mb-1">
                                  After State / Metadata
                                </p>
                                <pre className="p-3 rounded-lg border border-slate-200 bg-white overflow-x-auto font-mono text-[11px] max-h-60">
                                  {row.afterState
                                    ? JSON.stringify(row.afterState, null, 2)
                                    : 'null'}
                                </pre>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="px-4 py-3 border-t border-slate-200 bg-[#f7f9fa] flex items-center justify-between text-xs text-[#57626c]">
          <span>
            Showing {paged.items.length} of {filtered.length} records
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={paged.page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="p-1.5 rounded border border-slate-300 bg-white disabled:opacity-40"
              aria-label="Previous audit page"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="font-semibold text-[#2e2e2e]">
              {paged.page} / {paged.totalPages}
            </span>
            <button
              type="button"
              disabled={paged.page >= paged.totalPages}
              onClick={() => setPage((p) => Math.min(paged.totalPages, p + 1))}
              className="p-1.5 rounded border border-slate-300 bg-white disabled:opacity-40"
              aria-label="Next audit page"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
