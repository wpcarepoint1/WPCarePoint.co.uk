import { useState } from 'react';
import {
  AlertTriangle,
  Image as ImageIcon,
  RefreshCw,
  Trash2,
  Upload,
} from 'lucide-react';
import type {
  PortfolioAssetManifestEntry,
  PortfolioCaseStudyDoc,
  PortfolioStorageStatus,
} from '../../lib/portfolioTypes';

interface MissingRef {
  filename: string;
  projectIds: string[];
  slugs: string[];
  published: boolean;
}

interface MediaSummary {
  assets: PortfolioAssetManifestEntry[];
  missingReferences: MissingRef[];
  duplicateCount: number;
  unusedCount: number;
}

interface Props {
  authToken: string;
  storage: PortfolioStorageStatus | null;
  projects: PortfolioCaseStudyDoc[];
  mediaSummary: MediaSummary | null;
  onUnauthorized?: () => void;
  onChanged: () => Promise<void>;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function PortfolioMediaLibraryPanel({
  authToken,
  storage,
  projects,
  mediaSummary,
  onUnauthorized,
  onChanged,
}: Props) {
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [replaceProjectId, setReplaceProjectId] = useState('');
  const [replaceNewUrl, setReplaceNewUrl] = useState('');
  const [replaceAlt, setReplaceAlt] = useState('');

  const handleUploadStandalone = async (file: File) => {
    const allowed = ['image/png', 'image/jpeg', 'image/webp', 'image/avif'];
    if (!allowed.includes(file.type)) {
      setError('Only PNG, JPEG, WebP, or AVIF images are allowed (SVG uploads blocked).');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError('Image exceeds the 2 MB upload limit.');
      return;
    }
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Failed to read file.'));
        reader.readAsDataURL(file);
      });
      const res = await fetch('/api/admin/portfolio-media', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ dataUrl, mimeType: file.type }),
      });
      const data = (await res.json()) as {
        filename?: string;
        duplicateOfFilename?: string;
        error?: string;
      };
      if (res.status === 401) {
        onUnauthorized?.();
        return;
      }
      if (!res.ok) throw new Error(data.error || 'Upload failed.');
      setNotice(
        `Uploaded "${data.filename}" safely${data.duplicateOfFilename ? ` (duplicate content of ${data.duplicateOfFilename} detected)` : ''}. Draft assets stay private until attached to a verified, published project.`
      );
      await onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteAsset = async (filename: string) => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/admin/portfolio-media/${encodeURIComponent(filename)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      const data = (await res.json()) as { error?: string };
      if (res.status === 401) {
        onUnauthorized?.();
        return;
      }
      if (!res.ok) throw new Error(data.error || 'Could not delete asset.');
      setNotice(`Deleted unused asset "${filename}".`);
      await onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleReplaceFeatured = async () => {
    if (!replaceProjectId || !replaceNewUrl.trim()) {
      setError('Select a project and provide an approved replacement image URL.');
      return;
    }
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch('/api/admin/portfolio-media/replace', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          projectId: replaceProjectId,
          target: 'featured',
          newUrl: replaceNewUrl.trim(),
          alt: replaceAlt.trim() || undefined,
        }),
      });
      const data = (await res.json()) as { title?: string; error?: string };
      if (res.status === 401) {
        onUnauthorized?.();
        return;
      }
      if (!res.ok) throw new Error(data.error || 'Could not replace image.');
      setNotice(`Replaced featured image on "${data.title || 'project'}".`);
      setReplaceNewUrl('');
      setReplaceAlt('');
      await onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Replace failed.');
    } finally {
      setBusy(false);
    }
  };

  const assets = mediaSummary?.assets || [];
  const missing = mediaSummary?.missingReferences || [];

  return (
    <div className="space-y-5">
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

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#dde6eb] bg-white p-4">
        <div className="space-y-0.5">
          <h3 className="text-sm font-semibold text-[#003b4f]">
            Portfolio Media Library ({assets.length} file{assets.length === 1 ? '' : 's'})
          </h3>
          <p className="text-xs text-[#57626c]">
            Path: <code>{storage?.mediaPath || 'content/portfolio/media/'}</code> ·{' '}
            {mediaSummary?.unusedCount ?? 0} unused · {mediaSummary?.duplicateCount ?? 0} duplicate hash · {missing.length} missing reference(s)
          </p>
        </div>
        <label className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#00749c] text-white px-4 text-xs font-semibold cursor-pointer">
          <Upload className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{busy ? 'Uploading…' : 'Upload Approved Image'}</span>
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp,image/avif"
            disabled={busy || !storage?.writable}
            className="sr-only"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void handleUploadStandalone(file);
            }}
          />
        </label>
      </div>

      {missing.length > 0 && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 space-y-1.5 text-xs text-red-800">
          <p className="font-semibold flex items-center gap-1.5">
            <AlertTriangle className="h-4 w-4" aria-hidden="true" />
            <span>Missing media files referenced by project records:</span>
          </p>
          <ul className="list-disc pl-5 space-y-0.5">
            {missing.map((m) => (
              <li key={m.filename}>
                <code>{m.filename}</code> — referenced by {m.slugs.join(', ')}
                {m.published ? ' (PUBLISHED — restore immediately)' : ' (draft)'}
              </li>
            ))}
          </ul>
        </div>
      )}

      {assets.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#ccd9e0] bg-white p-8 text-center space-y-1.5">
          <ImageIcon className="h-6 w-6 mx-auto text-[#57626c]" aria-hidden="true" />
          <p className="text-sm font-semibold text-[#003b4f]">No uploaded portfolio media yet.</p>
          <p className="text-xs text-[#57626c]">
            PNG, JPEG, WebP, and AVIF screenshots up to 2 MB can be uploaded safely. Draft media stays private and is never mirrored into public static output until a project is published.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {assets.map((asset) => {
            const locked = asset.referencedByProjectIds.length > 0;
            return (
              <div
                key={asset.filename}
                className="rounded-2xl border border-[#dde6eb] bg-white p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <code className="text-xs font-semibold text-[#003b4f] break-all">{asset.filename}</code>
                    <span className="rounded border border-[#d6e2e8] bg-[#f4f8fa] px-2 py-0.5 text-[10px] font-semibold text-[#003b4f]">
                      {asset.mimeType} · {formatBytes(asset.sizeBytes)}
                    </span>
                    {asset.referencedByPublished ? (
                      <span className="rounded border border-[#b3e4cc] bg-[#e7f7ef] px-2 py-0.5 text-[10px] font-semibold text-[#0d653b]">
                        Public (Published)
                      </span>
                    ) : locked ? (
                      <span className="rounded border border-[#f6dc9c] bg-[#fefaf0] px-2 py-0.5 text-[10px] font-semibold text-[#8a5300]">
                        Private (Draft)
                      </span>
                    ) : (
                      <span className="rounded border border-[#d6e2e8] bg-white px-2 py-0.5 text-[10px] font-semibold text-[#57626c]">
                        Unused
                      </span>
                    )}
                    {asset.isDuplicateHash && (
                      <span className="rounded border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                        Duplicate of {asset.duplicateOfFilename}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-[#57626c] font-mono break-all">
                    URL: {asset.url} · SHA-256: {asset.sha256.slice(0, 16)}…
                  </p>
                  {asset.referencedBySlugs.length > 0 && (
                    <p className="text-xs text-[#57626c]">
                      Used by: {asset.referencedBySlugs.join(', ')}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  disabled={busy || locked || !storage?.writable}
                  title={
                    locked
                      ? 'Cannot delete an asset while referenced by a project.'
                      : 'Delete unused asset'
                  }
                  onClick={() => void handleDeleteAsset(asset.filename)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#d6e2e8] px-3 text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Delete</span>
                </button>
              </div>
            );
          })}
        </div>
      )}

      {projects.length > 0 && (
        <section className="rounded-2xl border border-[#dde6eb] bg-white p-5 space-y-3">
          <h4 className="text-sm font-semibold text-[#003b4f] flex items-center gap-1.5">
            <RefreshCw className="h-4 w-4 text-[#00749c]" aria-hidden="true" />
            <span>Safely Replace Project Featured Image</span>
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <select
              value={replaceProjectId}
              onChange={(e) => setReplaceProjectId(e.target.value)}
              className="rounded-xl border border-[#ccd9e0] bg-white px-3 py-2 text-xs text-[#003b4f]"
            >
              <option value="">Select project…</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>{p.title}</option>
              ))}
            </select>
            <input
              value={replaceNewUrl}
              onChange={(e) => setReplaceNewUrl(e.target.value)}
              placeholder="/api/media/portfolio/... or https://..."
              className="rounded-xl border border-[#ccd9e0] bg-white px-3 py-2 text-xs text-[#003b4f]"
            />
            <input
              value={replaceAlt}
              onChange={(e) => setReplaceAlt(e.target.value)}
              placeholder="Updated alt text (optional)"
              className="rounded-xl border border-[#ccd9e0] bg-white px-3 py-2 text-xs text-[#003b4f]"
            />
          </div>
          <button
            type="button"
            disabled={busy || !storage?.writable}
            onClick={() => void handleReplaceFeatured()}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-[#003b4f] text-white px-4 text-xs font-semibold cursor-pointer disabled:opacity-60"
          >
            <span>Replace Featured Image</span>
          </button>
        </section>
      )}
    </div>
  );
}
