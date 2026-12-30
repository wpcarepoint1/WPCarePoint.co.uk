import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileJson,
  FileSpreadsheet,
  RefreshCw,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import {
  getPortfolioCsvImportTemplate,
  getPortfolioJsonImportTemplate,
  type PortfolioStorageStatus,
} from '../../lib/portfolioTypes';

interface BackupPreview {
  valid: boolean;
  checksumVerified: boolean;
  errors: string[];
  duplicateIds: string[];
  duplicateSlugs: string[];
  missingMedia: string[];
  unknownFields: Array<{ scope: string; identifier: string; fields: string[] }>;
  invalidRecords: Array<{ identifier: string; reason: string }>;
  wouldDowngradePublished: Array<{ slug: string; blockers: string[] }>;
  toCreateProjects: number;
  toConflictProjects: string[];
  toSkipIdempotentProjects: number;
  toCreateCandidates: number;
  mediaBlobsIncluded: number;
}

interface BulkImportRow {
  index: number;
  title: string;
  slug: string;
  status: 'imported' | 'updated' | 'skipped' | 'rejected';
  reasons: string[];
}

interface BulkImportReport {
  dryRun: boolean;
  format: 'json' | 'csv';
  totalRows: number;
  imported: number;
  updated: number;
  skipped: number;
  rejected: number;
  rows: BulkImportRow[];
}

interface Props {
  authToken: string;
  storage: PortfolioStorageStatus | null;
  onUnauthorized?: () => void;
  onChanged: () => Promise<void>;
}

function downloadTextFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function PortfolioBackupImportPanel({
  authToken,
  storage,
  onUnauthorized,
  onChanged,
}: Props) {
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Restore state
  const [restoreText, setRestoreText] = useState('');
  const [restorePreview, setRestorePreview] = useState<BackupPreview | null>(null);
  const [allowOverwrite, setAllowOverwrite] = useState(false);
  const [restoreMedia, setRestoreMedia] = useState(true);

  // Bulk import state
  const [importFormat, setImportFormat] = useState<'json' | 'csv'>('json');
  const [importText, setImportText] = useState('');
  const [updateExisting, setUpdateExisting] = useState(false);
  const [importReport, setImportReport] = useState<BulkImportReport | null>(null);

  const authHeaders = () => ({
    'Content-Type': 'application/json',
    Authorization: `Bearer ${authToken}`,
  });

  const handleExportBackup = async (includeMedia: boolean) => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(
        `/api/admin/portfolio-backup?includeMedia=${includeMedia ? 'true' : 'false'}`,
        { headers: { Authorization: `Bearer ${authToken}` }, cache: 'no-store' }
      );
      if (res.status === 401) {
        onUnauthorized?.();
        return;
      }
      if (!res.ok) throw new Error('Unable to generate backup export.');
      const data = (await res.json()) as {
        payload: { integrity?: { sha256?: string; projectCount?: number; mediaBlobCount?: number } };
        skippedMedia?: Array<{ filename: string; reason: string }>;
      };
      const stamp = new Date().toISOString().slice(0, 10);
      downloadTextFile(
        `wpcarepoint-portfolio-backup-${stamp}${includeMedia ? '-with-media' : ''}.json`,
        JSON.stringify(data.payload, null, 2),
        'application/json'
      );
      const skippedCount = data.skippedMedia?.length || 0;
      setNotice(
        `Downloaded authenticated backup (${data.payload.integrity?.projectCount ?? 0} projects, ${data.payload.integrity?.mediaBlobCount ?? 0} embedded media files${skippedCount ? `, ${skippedCount} skipped` : ''}). Keep private backups secure — they contain reviewer notes.`
      );
      await onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Backup export failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleExportPublicOnly = async () => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch('/api/admin/portfolio-public-export', {
        headers: { Authorization: `Bearer ${authToken}` },
        cache: 'no-store',
      });
      if (res.status === 401) {
        onUnauthorized?.();
        return;
      }
      if (!res.ok) throw new Error('Unable to export public snapshot.');
      const data = await res.json();
      downloadTextFile(
        'portfolio-public.json',
        JSON.stringify(data, null, 2),
        'application/json'
      );
      setNotice(
        `Exported sanitised public-only snapshot (${Array.isArray(data.projects) ? data.projects.length : 0} published projects). Zero private notes or draft records included.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Public export failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleSyncStaticSnapshot = async () => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch('/api/admin/portfolio-sync-public', {
        method: 'POST',
        headers: authHeaders(),
      });
      const data = (await res.json()) as {
        error?: string;
        projectCount?: number;
        mediaCopied?: number;
        mediaRemoved?: number;
        missingMedia?: string[];
      };
      if (res.status === 401) {
        onUnauthorized?.();
        return;
      }
      if (!res.ok) throw new Error(data.error || 'Snapshot sync failed.');
      setNotice(
        `Synced public/data/portfolio-public.json (${data.projectCount ?? 0} published projects; ${data.mediaCopied ?? 0} media copied, ${data.mediaRemoved ?? 0} stale removed${data.missingMedia?.length ? `; ${data.missingMedia.length} missing` : ''}). Commit changes to Git for static deployment.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Snapshot sync failed.');
    } finally {
      setBusy(false);
    }
  };

  const handlePreviewRestore = async () => {
    setError(null);
    setNotice(null);
    setRestorePreview(null);
    let parsed: unknown;
    try {
      parsed = JSON.parse(restoreText);
    } catch {
      setError('Backup file is not valid JSON.');
      return;
    }
    setBusy(true);
    try {
      const res = await fetch('/api/admin/portfolio-backup/preview', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify(parsed),
      });
      if (res.status === 401) {
        onUnauthorized?.();
        return;
      }
      const data = (await res.json()) as BackupPreview;
      setRestorePreview(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not validate backup.');
    } finally {
      setBusy(false);
    }
  };

  const handleApplyRestore = async () => {
    if (!restorePreview?.valid) return;
    let parsed: unknown;
    try {
      parsed = JSON.parse(restoreText);
    } catch {
      setError('Backup JSON is invalid.');
      return;
    }
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch('/api/admin/portfolio-backup/restore', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          payload: parsed,
          dryRun: false,
          allowOverwriteConflicts: allowOverwrite,
          restoreMediaBlobs: restoreMedia,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        projectsRestored?: number;
        projectsUpdated?: number;
        projectsSkipped?: number;
        downgradedToDraft?: string[];
        candidatesRestored?: number;
        mediaRestored?: number;
      };
      if (res.status === 401) {
        onUnauthorized?.();
        return;
      }
      if (!res.ok) throw new Error(data.error || 'Restore failed.');
      setNotice(
        `Restore complete: ${data.projectsRestored ?? 0} projects created, ${data.projectsUpdated ?? 0} updated, ${data.projectsSkipped ?? 0} skipped, ${data.candidatesRestored ?? 0} candidates restored, ${data.mediaRestored ?? 0} media restored${data.downgradedToDraft?.length ? ` (${data.downgradedToDraft.length} downgraded to draft by publication gate)` : ''}.`
      );
      setRestorePreview(null);
      setRestoreText('');
      await onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Restore failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleRunBulkImport = async (dryRun: boolean) => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch('/api/admin/portfolio-import', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          format: importFormat,
          content: importText,
          dryRun,
          updateExisting,
        }),
      });
      const data = (await res.json()) as BulkImportReport & { error?: string };
      if (res.status === 401) {
        onUnauthorized?.();
        return;
      }
      if (!res.ok) throw new Error(data.error || 'Bulk import failed.');
      setImportReport(data);
      if (!dryRun) {
        setNotice(
          `Bulk import applied as drafts: ${data.imported} imported, ${data.updated} updated, ${data.skipped} skipped, ${data.rejected} rejected.`
        );
        await onChanged();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Bulk import failed.');
    } finally {
      setBusy(false);
    }
  };

  const readFileInto = (file: File, setter: (val: string) => void) => {
    const reader = new FileReader();
    reader.onload = () => setter(String(reader.result || ''));
    reader.onerror = () => setError('Could not read selected file.');
    reader.readAsText(file);
  };

  return (
    <div className="space-y-6">
      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs sm:text-sm text-red-800">
          {error}
        </div>
      )}
      {notice && (
        <div role="status" className="rounded-xl border border-[#b3e4cc] bg-[#e7f7ef] px-4 py-3 text-xs sm:text-sm text-[#0d653b]">
          {notice}
        </div>
      )}

      {/* Export & Static Snapshot */}
      <section className="rounded-2xl border border-[#dde6eb] bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-[#003b4f]">Export Backups &amp; Static Snapshot</h3>
            <p className="text-xs text-[#57626c]">
              Authenticated backups carry a SHA-256 integrity checksum and include private notes. Public-only exports strip all private data.
            </p>
          </div>
          {storage && !storage.writable && (
            <span className="rounded-full border border-[#f6dc9c] bg-[#fefaf0] px-2.5 py-0.5 text-[11px] font-semibold text-[#8a5300]">
              Read-Only Mode
            </span>
          )}
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleExportBackup(false)}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#003b4f] text-white px-4 text-xs font-semibold cursor-pointer disabled:opacity-60"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Export JSON Backup</span>
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleExportBackup(true)}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#00749c] bg-white text-[#00749c] px-4 text-xs font-semibold cursor-pointer hover:bg-[#f0f9fc] disabled:opacity-60"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Export Backup + Media (≤15 MB)</span>
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleExportPublicOnly()}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#d6e2e8] bg-white text-[#003b4f] px-4 text-xs font-semibold cursor-pointer disabled:opacity-60"
          >
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Export Public-Only JSON</span>
          </button>
          <button
            type="button"
            disabled={busy || !storage?.writable}
            onClick={() => void handleSyncStaticSnapshot()}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#d6e2e8] bg-[#f4f8fa] text-[#003b4f] px-4 text-xs font-semibold cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Sync Static Public Snapshot</span>
          </button>
        </div>
      </section>

      {/* Restore Backup */}
      <section className="rounded-2xl border border-[#dde6eb] bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-[#003b4f]">Validate &amp; Restore Backup</h3>
            <p className="text-xs text-[#57626c]">
              Preview is required before applying changes. Any published record missing verification or permission is automatically downgraded to draft.
            </p>
          </div>
          <label className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[#d6e2e8] bg-[#f7f9fa] px-3 text-xs font-semibold text-[#003b4f] cursor-pointer">
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Load .json file</span>
            <input
              type="file"
              accept="application/json,.json"
              className="sr-only"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  setRestorePreview(null);
                  readFileInto(file, setRestoreText);
                }
              }}
            />
          </label>
        </div>

        <textarea
          rows={5}
          value={restoreText}
          onChange={(e) => {
            setRestoreText(e.target.value);
            setRestorePreview(null);
          }}
          placeholder="Paste backup JSON payload here or load a .json backup file…"
          className="w-full rounded-xl border border-[#ccd9e0] bg-[#fbfdfe] p-3 font-mono text-xs text-[#003b4f] focus:border-[#00749c] focus:outline-none"
        />

        <div className="flex flex-wrap items-center gap-5 text-xs text-[#003b4f]">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={allowOverwrite}
              onChange={(e) => setAllowOverwrite(e.target.checked)}
            />
            <span>Allow overwriting conflicting existing projects</span>
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={restoreMedia}
              onChange={(e) => setRestoreMedia(e.target.checked)}
            />
            <span>Restore embedded authorised media files</span>
          </label>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            disabled={busy || !restoreText.trim()}
            onClick={() => void handlePreviewRestore()}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#00749c] text-white px-4 text-xs font-semibold cursor-pointer disabled:opacity-60"
          >
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Preview &amp; Verify Checksum</span>
          </button>
          {restorePreview?.valid && (
            <button
              type="button"
              disabled={busy || !storage?.writable}
              onClick={() => void handleApplyRestore()}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#0d653b] text-white px-4 text-xs font-semibold cursor-pointer disabled:opacity-60"
            >
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Apply Verified Restore</span>
            </button>
          )}
        </div>

        {restorePreview && (
          <div className="rounded-xl border border-[#dde6eb] bg-[#f7f9fa] p-4 space-y-2 text-xs text-[#003b4f]">
            <p className="font-semibold flex items-center gap-1.5">
              {restorePreview.valid ? (
                <CheckCircle2 className="h-4 w-4 text-[#0d653b]" aria-hidden="true" />
              ) : (
                <AlertTriangle className="h-4 w-4 text-red-600" aria-hidden="true" />
              )}
              <span>
                {restorePreview.valid
                  ? `Valid backup (SHA-256 verified) — ${restorePreview.toCreateProjects} new project(s), ${restorePreview.toConflictProjects.length} conflict(s), ${restorePreview.toSkipIdempotentProjects} unchanged, ${restorePreview.toCreateCandidates} new candidate(s), ${restorePreview.mediaBlobsIncluded} media blob(s).`
                  : 'Backup validation failed — cannot restore.'}
              </span>
            </p>
            {restorePreview.errors.length > 0 && (
              <ul className="list-disc pl-5 text-red-700 space-y-0.5">
                {restorePreview.errors.map((e) => <li key={e}>{e}</li>)}
              </ul>
            )}
            {restorePreview.duplicateIds.length > 0 && (
              <p className="text-red-700">Duplicate IDs: {restorePreview.duplicateIds.join(', ')}</p>
            )}
            {restorePreview.duplicateSlugs.length > 0 && (
              <p className="text-red-700">Duplicate slugs: {restorePreview.duplicateSlugs.join(', ')}</p>
            )}
            {restorePreview.missingMedia.length > 0 && (
              <p className="text-[#8a5300]">Missing media references: {restorePreview.missingMedia.join(', ')}</p>
            )}
            {restorePreview.wouldDowngradePublished.length > 0 && (
              <p className="text-[#8a5300]">
                Will downgrade to draft (gate failed): {restorePreview.wouldDowngradePublished.map((d) => d.slug).join(', ')}
              </p>
            )}
            {restorePreview.invalidRecords.length > 0 && (
              <p className="text-red-700">
                Invalid records skipped: {restorePreview.invalidRecords.map((r) => `${r.identifier} (${r.reason})`).join('; ')}
              </p>
            )}
            {restorePreview.unknownFields.length > 0 && (
              <p className="text-[#57626c]">
                Unsupported fields noted (ignored safely): {restorePreview.unknownFields.map((u) => `${u.identifier}: ${u.fields.join(', ')}`).join('; ')}
              </p>
            )}
          </div>
        )}
      </section>

      {/* Bulk Import (JSON / CSV) */}
      <section className="rounded-2xl border border-[#dde6eb] bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-[#003b4f]">Bulk Import (JSON or CSV)</h3>
            <p className="text-xs text-[#57626c]">
              Imported records are always saved as private <strong>drafts</strong> and never auto-published. Remote Fiverr image URLs are blocked.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() =>
                downloadTextFile('portfolio-import-template.json', getPortfolioJsonImportTemplate(), 'application/json')
              }
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[#d6e2e8] px-3 text-xs font-semibold text-[#003b4f] cursor-pointer"
            >
              <FileJson className="h-3.5 w-3.5" aria-hidden="true" />
              <span>JSON Template</span>
            </button>
            <button
              type="button"
              onClick={() =>
                downloadTextFile('portfolio-import-template.csv', getPortfolioCsvImportTemplate(), 'text/csv')
              }
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[#d6e2e8] px-3 text-xs font-semibold text-[#003b4f] cursor-pointer"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />
              <span>CSV Template</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex rounded-lg border border-[#d6e2e8] p-0.5 bg-[#f4f8fa]">
            {(['json', 'csv'] as const).map((fmt) => (
              <button
                key={fmt}
                type="button"
                onClick={() => {
                  setImportFormat(fmt);
                  setImportReport(null);
                }}
                className={`rounded-md px-3 py-1 text-xs font-semibold uppercase cursor-pointer ${
                  importFormat === fmt ? 'bg-[#003b4f] text-white' : 'text-[#003b4f]'
                }`}
              >
                {fmt}
              </button>
            ))}
          </div>
          <label className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[#d6e2e8] bg-[#f7f9fa] px-3 text-xs font-semibold text-[#003b4f] cursor-pointer">
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Load .{importFormat} file</span>
            <input
              type="file"
              accept={importFormat === 'json' ? 'application/json,.json' : 'text/csv,.csv'}
              className="sr-only"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  setImportReport(null);
                  readFileInto(file, setImportText);
                }
              }}
            />
          </label>
          <label className="inline-flex items-center gap-2 text-xs text-[#003b4f] cursor-pointer">
            <input
              type="checkbox"
              checked={updateExisting}
              onChange={(e) => setUpdateExisting(e.target.checked)}
            />
            <span>Update existing slugs as draft</span>
          </label>
        </div>

        <textarea
          rows={5}
          value={importText}
          onChange={(e) => {
            setImportText(e.target.value);
            setImportReport(null);
          }}
          placeholder={`Paste ${importFormat.toUpperCase()} import content here (max 100 rows per batch)…`}
          className="w-full rounded-xl border border-[#ccd9e0] bg-[#fbfdfe] p-3 font-mono text-xs text-[#003b4f] focus:border-[#00749c] focus:outline-none"
        />

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            disabled={busy || !importText.trim()}
            onClick={() => void handleRunBulkImport(true)}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#00749c] text-white px-4 text-xs font-semibold cursor-pointer disabled:opacity-60"
          >
            <span>Preview Import</span>
          </button>
          {importReport && importReport.dryRun && (importReport.imported > 0 || importReport.updated > 0) && (
            <button
              type="button"
              disabled={busy || !storage?.writable}
              onClick={() => void handleRunBulkImport(false)}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#0d653b] text-white px-4 text-xs font-semibold cursor-pointer disabled:opacity-60"
            >
              <span>Import {importReport.imported + importReport.updated} Draft(s)</span>
            </button>
          )}
        </div>

        {importReport && (
          <div className="rounded-xl border border-[#dde6eb] bg-[#f7f9fa] p-4 space-y-2 text-xs">
            <p className="font-semibold text-[#003b4f]">
              {importReport.dryRun ? 'Preview Summary' : 'Applied Summary'}:{' '}
              <span className="text-[#0d653b]">{importReport.imported} imported</span> ·{' '}
              <span className="text-[#00749c]">{importReport.updated} updated</span> ·{' '}
              <span className="text-[#57626c]">{importReport.skipped} skipped</span> ·{' '}
              <span className="text-red-700">{importReport.rejected} rejected</span>
            </p>
            <div className="max-h-56 overflow-y-auto space-y-1.5">
              {importReport.rows.map((r) => (
                <div
                  key={`${r.index}-${r.slug}`}
                  className="rounded-lg border border-[#e3edf2] bg-white px-3 py-2 flex flex-wrap items-center justify-between gap-2"
                >
                  <div>
                    <span className="font-mono text-[11px] text-[#57626c]">#{r.index}</span>{' '}
                    <strong className="text-[#003b4f]">{r.title}</strong>{' '}
                    <span className="text-[#57626c]">({r.slug || 'no-slug'})</span>
                    {r.reasons.length > 0 && (
                      <p className="text-[11px] text-[#57626c]">{r.reasons.join(' ')}</p>
                    )}
                  </div>
                  <span
                    className={`rounded border px-2 py-0.5 text-[10px] font-semibold uppercase ${
                      r.status === 'imported'
                        ? 'bg-[#e7f7ef] text-[#0d653b] border-[#b3e4cc]'
                        : r.status === 'updated'
                          ? 'bg-[#e6f5fa] text-[#005f80] border-[#b4dfee]'
                          : r.status === 'rejected'
                            ? 'bg-red-50 text-red-700 border-red-200'
                            : 'bg-[#f4f8fa] text-[#57626c] border-[#d6e2e8]'
                    }`}
                  >
                    {r.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
