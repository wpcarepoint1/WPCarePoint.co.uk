import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  Download,
  HardDrive,
  Loader2,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react';
import {
  createBlogBackup,
  fetchBlogStorageStatus,
  previewBlogCacheMigration,
  type BlogMigrationPreviewResponse,
  type BlogStorageStatusResponse,
} from '../../lib/adminService';

interface BlogStorageBackupPanelProps {
  authToken?: string | null;
  builtInCount: number;
}

export function BlogStorageBackupPanel({
  authToken,
  builtInCount,
}: BlogStorageBackupPanelProps) {
  const [status, setStatus] = useState<BlogStorageStatusResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [backingUp, setBackingUp] = useState(false);
  const [previewingMigration, setPreviewingMigration] = useState(false);
  const [feedback, setFeedback] = useState<{
    kind: 'success' | 'error' | 'info';
    text: string;
  } | null>(null);
  const [migrationPreview, setMigrationPreview] =
    useState<BlogMigrationPreviewResponse | null>(null);

  const loadStatus = useCallback(async () => {
    if (!authToken) return;
    setLoading(true);
    try {
      const data = await fetchBlogStorageStatus(authToken);
      setStatus(data);
    } catch {
      setStatus(null);
    } finally {
      setLoading(false);
    }
  }, [authToken]);

  useEffect(() => {
    void loadStatus();
  }, [loadStatus]);

  const handleBackupDownload = async () => {
    if (!authToken || backingUp) return;
    setBackingUp(true);
    setFeedback(null);
    try {
      const { payload, manifest } = await createBlogBackup(authToken);
      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: 'application/json;charset=utf-8',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `wpcarepoint-blog-backup-${manifest.createdAt.slice(0, 10)}-${manifest.id}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setFeedback({
        kind: 'success',
        text: `Verified backup downloaded (${manifest.postCount} posts, ${manifest.mediaCount} media records, SHA-256 ${manifest.sha256.slice(0, 12)}…).`,
      });
      void loadStatus();
    } catch (err) {
      setFeedback({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Unable to create CMS backup.',
      });
    } finally {
      setBackingUp(false);
    }
  };

  const handleMigrationPreview = async () => {
    if (!authToken || previewingMigration) return;
    setPreviewingMigration(true);
    setFeedback(null);
    try {
      const result = await previewBlogCacheMigration(authToken);
      setMigrationPreview(result);
      setFeedback({
        kind: 'info',
        text: `Dry-run migration preview: ${result.postsDiscovered} post(s) & ${result.mediaDiscovered} media file(s) discovered; ${result.conflicts.length} conflict(s), zero writes executed.`,
      });
    } catch (err) {
      setFeedback({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Unable to preview cache migration.',
      });
    } finally {
      setPreviewingMigration(false);
    }
  };

  const isDurable = status?.mode === 'supabase_postgres';
  const isBlocked = status?.mode === 'unconfigured_production';

  return (
    <div
      className={`rounded-xl border px-4 py-3 text-xs space-y-2.5 ${
        isBlocked
          ? 'border-[#f4b4b4] bg-[#fef2f2] text-[#991b1b]'
          : isDurable
            ? 'border-[#b7e2c8] bg-[#f1faf5] text-[#0d653b]'
            : 'border-[#dde6eb] bg-[#f7f9fa] text-[#57626c]'
      }`}
    >
      <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start gap-2.5">
          {isBlocked ? (
            <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5 text-[#991b1b]" aria-hidden="true" />
          ) : isDurable ? (
            <Database className="h-4 w-4 shrink-0 mt-0.5 text-[#0d653b]" aria-hidden="true" />
          ) : (
            <HardDrive className="h-4 w-4 shrink-0 mt-0.5 text-[#00749c]" aria-hidden="true" />
          )}
          <div className="space-y-0.5">
            <p className="font-semibold text-[#003b4f]">
              {status ? status.label : 'Checking Blog CMS storage mode…'}
              {status?.durableAcrossRedeploys ? (
                <span className="ml-2 inline-block font-mono text-[10px] uppercase tracking-wider text-[#0d653b]">
                  Durable
                </span>
              ) : isBlocked ? (
                <span className="ml-2 inline-block font-mono text-[10px] uppercase tracking-wider text-[#991b1b]">
                  Writes Locked
                </span>
              ) : (
                <span className="ml-2 inline-block font-mono text-[10px] uppercase tracking-wider text-[#92400e]">
                  Dev-Only / Ephemeral
                </span>
              )}
            </p>
            <p>
              Built-in Markdown guides ({builtInCount}) are preserved verbatim.{' '}
              {status
                ? status.blockingReason || status.note
                : 'Loading storage readiness and backup metadata.'}
              {status && status.backupCount > 0 && status.lastBackupAt && (
                <>
                  {' '}
                  Last verified backup: <strong className="font-semibold">{status.lastBackupAt.slice(0, 10)}</strong> ({status.backupCount} recorded).
                </>
              )}
            </p>
            {status && !isDurable && status.missingEnvVars.length > 0 && (
              <p className="font-mono text-[11px]">
                Missing server env vars: {status.missingEnvVars.join(', ')}
              </p>
            )}
          </div>
        </div>

        {authToken && (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void handleMigrationPreview()}
              disabled={previewingMigration || loading}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[#d1dde4] bg-white px-2.5 text-xs font-semibold text-[#003b4f] hover:border-[#00749c] hover:text-[#00749c] disabled:opacity-60 cursor-pointer"
            >
              {previewingMigration ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>Migration Dry Run</span>
            </button>
            <button
              type="button"
              onClick={() => void handleBackupDownload()}
              disabled={backingUp || isBlocked}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[#00749c] bg-white px-2.5 text-xs font-semibold text-[#00749c] hover:bg-[#00749c] hover:text-white disabled:opacity-60 transition-colors cursor-pointer"
            >
              {backingUp ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>Export Verified Backup</span>
            </button>
          </div>
        )}
      </div>

      {feedback && (
        <div
          role={feedback.kind === 'error' ? 'alert' : 'status'}
          className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-xs ${
            feedback.kind === 'error'
              ? 'border-[#f4b4b4] bg-white text-[#991b1b]'
              : feedback.kind === 'success'
                ? 'border-[#b7e2c8] bg-white text-[#0d653b]'
                : 'border-[#d7e1e7] bg-white text-[#003b4f]'
          }`}
        >
          {feedback.kind === 'error' ? (
            <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 mt-0.5" aria-hidden="true" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {migrationPreview && migrationPreview.conflicts.length > 0 && (
        <div className="rounded-lg border border-[#f5d08a] bg-[#fffbeb] px-3 py-2 text-[#92400e] space-y-1">
          <p className="font-semibold">
            {migrationPreview.conflicts.length} migration conflict(s) detected (no files overwritten):
          </p>
          <ul className="list-disc pl-4 space-y-0.5">
            {migrationPreview.conflicts.slice(0, 5).map((c, idx) => (
              <li key={idx}>
                <span className="font-mono">{c.type}:{c.identifier}</span> — {c.reason}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
