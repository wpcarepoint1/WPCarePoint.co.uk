import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { PortfolioMediaBlobEntry } from '../../src/lib/portfolioTypes.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const REPO_PORTFOLIO_MEDIA_DIR = path.resolve(
  __dirname,
  '../../content/portfolio/media'
);
export const CACHE_PORTFOLIO_MEDIA_DIR = path.resolve(
  __dirname,
  '../.cache/portfolio-media'
);
export const PUBLIC_STATIC_PORTFOLIO_MEDIA_DIR = path.resolve(
  __dirname,
  '../../public/portfolio-media'
);

export const MAX_PORTFOLIO_MEDIA_BYTES = 2 * 1024 * 1024; // 2 MB per image
export const MAX_BACKUP_MEDIA_TOTAL_BYTES = 15 * 1024 * 1024; // 15 MB per backup archive

const ALLOWED_MIME_TO_EXT: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'image/avif': 'avif',
};

const EXT_TO_MIME: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  webp: 'image/webp',
  avif: 'image/avif',
};

export const SAFE_PORTFOLIO_MEDIA_FILENAME_RE =
  /^[a-z0-9][a-z0-9_-]{8,64}\.(png|jpg|webp|avif)$/;

export interface StoredPortfolioMediaResult {
  filename: string;
  url: string;
  mimeType: string;
  sizeBytes: number;
  sha256: string;
  uploadedAt: string;
  storageLocation: 'repository' | 'local_cache';
  duplicateOfFilename?: string;
}

export class PortfolioMediaError extends Error {
  public readonly statusCode: number;
  constructor(message: string, statusCode = 400) {
    super(message);
    this.name = 'PortfolioMediaError';
    this.statusCode = statusCode;
  }
}

export function getActiveMediaDir(useLocalCacheOnly = false): string {
  if (useLocalCacheOnly) return CACHE_PORTFOLIO_MEDIA_DIR;
  return REPO_PORTFOLIO_MEDIA_DIR;
}

function getAllReadableMediaDirs(): Array<{ dir: string; location: 'repository' | 'local_cache' }> {
  return [
    { dir: REPO_PORTFOLIO_MEDIA_DIR, location: 'repository' },
    { dir: CACHE_PORTFOLIO_MEDIA_DIR, location: 'local_cache' },
  ];
}

function computeSha256(buf: Buffer): string {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function matchesImageMagicBytes(buf: Buffer, mimeType: string): boolean {
  if (buf.length < 12) return false;
  if (mimeType === 'image/png') {
    return (
      buf[0] === 0x89 &&
      buf[1] === 0x50 &&
      buf[2] === 0x4e &&
      buf[3] === 0x47 &&
      buf[4] === 0x0d &&
      buf[5] === 0x0a &&
      buf[6] === 0x1a &&
      buf[7] === 0x0a
    );
  }
  if (mimeType === 'image/jpeg') {
    return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (mimeType === 'image/webp') {
    return (
      buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buf.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  if (mimeType === 'image/avif') {
    const ftyp = buf.subarray(4, 8).toString('ascii');
    const brand = buf.subarray(8, 12).toString('ascii');
    return ftyp === 'ftyp' && (brand === 'avif' || brand === 'avis' || brand === 'mif1');
  }
  return false;
}

export function isSafePortfolioMediaFilename(filename: string): boolean {
  if (!filename || typeof filename !== 'string') return false;
  return SAFE_PORTFOLIO_MEDIA_FILENAME_RE.test(filename.trim().toLowerCase());
}

function resolveConfinedPath(baseDir: string, filename: string): string | null {
  const clean = filename.trim().toLowerCase();
  if (!isSafePortfolioMediaFilename(clean)) return null;
  const resolved = path.resolve(baseDir, clean);
  if (!resolved.startsWith(baseDir + path.sep)) return null;
  return resolved;
}

export function listPortfolioMediaFiles(): StoredPortfolioMediaResult[] {
  const seen = new Map<string, StoredPortfolioMediaResult>();
  const shaToFirst = new Map<string, string>();

  for (const { dir, location } of getAllReadableMediaDirs()) {
    try {
      if (!fs.existsSync(dir)) continue;
      const entries = fs
        .readdirSync(dir)
        .filter((f) => SAFE_PORTFOLIO_MEDIA_FILENAME_RE.test(f));

      for (const filename of entries) {
        if (seen.has(filename)) continue;
        const fullPath = resolveConfinedPath(dir, filename);
        if (!fullPath) continue;
        const stat = fs.statSync(fullPath);
        if (!stat.isFile()) continue;
        const buf = fs.readFileSync(fullPath);
        const sha256 = computeSha256(buf);
        const ext = path.extname(filename).slice(1);
        const duplicateOfFilename = shaToFirst.get(sha256);
        if (!duplicateOfFilename) shaToFirst.set(sha256, filename);

        seen.set(filename, {
          filename,
          url: `/api/media/portfolio/${filename}`,
          mimeType: EXT_TO_MIME[ext] || 'application/octet-stream',
          sizeBytes: stat.size,
          sha256,
          uploadedAt: stat.mtime.toISOString(),
          storageLocation: location,
          duplicateOfFilename,
        });
      }
    } catch {
      // Skip unreadable directory gracefully
    }
  }

  return [...seen.values()].sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt));
}

export function savePortfolioMediaBase64(input: {
  dataUrlOrBase64: string;
  mimeType?: string;
  useLocalCacheOnly?: boolean;
  preferredFilename?: string;
  expectedSha256?: string;
}): StoredPortfolioMediaResult {
  if (!input || typeof input.dataUrlOrBase64 !== 'string') {
    throw new PortfolioMediaError('Image payload is required.', 400);
  }

  let declaredMime = (input.mimeType || '').trim().toLowerCase();
  let rawBase64 = input.dataUrlOrBase64.trim();

  const dataUrlMatch = rawBase64.match(
    /^data:([a-z0-9/+.-]+);base64,([A-Za-z0-9+/=\s]+)$/i
  );
  if (dataUrlMatch) {
    declaredMime = dataUrlMatch[1].toLowerCase();
    rawBase64 = dataUrlMatch[2].replace(/\s+/g, '');
  } else {
    rawBase64 = rawBase64.replace(/\s+/g, '');
  }

  if (declaredMime === 'image/jpg') declaredMime = 'image/jpeg';

  const ext = ALLOWED_MIME_TO_EXT[declaredMime];
  if (!ext) {
    throw new PortfolioMediaError(
      'Unsupported image format. Only PNG, JPEG, WebP, and AVIF images are permitted (SVG uploads are blocked for security).',
      415
    );
  }

  if (!/^[A-Za-z0-9+/=]+$/.test(rawBase64)) {
    throw new PortfolioMediaError('Image data must be valid base64.', 400);
  }

  const approxBytes = Math.floor((rawBase64.length * 3) / 4);
  if (approxBytes > MAX_PORTFOLIO_MEDIA_BYTES + 1024) {
    throw new PortfolioMediaError('Image exceeds the 2 MB upload limit.', 413);
  }

  const buffer = Buffer.from(rawBase64, 'base64');
  if (buffer.length === 0) {
    throw new PortfolioMediaError('Uploaded image file is empty.', 400);
  }
  if (buffer.length > MAX_PORTFOLIO_MEDIA_BYTES) {
    throw new PortfolioMediaError('Image exceeds the 2 MB upload limit.', 413);
  }

  if (!matchesImageMagicBytes(buffer, declaredMime)) {
    throw new PortfolioMediaError(
      'File signature does not match the declared image format. Upload rejected.',
      400
    );
  }

  const sha256 = computeSha256(buffer);
  if (input.expectedSha256 && input.expectedSha256.toLowerCase() !== sha256.toLowerCase()) {
    throw new PortfolioMediaError(
      'Image checksum mismatch during restore. File rejected.',
      400
    );
  }

  const existingByHash = listPortfolioMediaFiles().find((f) => f.sha256 === sha256);

  const targetDir = getActiveMediaDir(Boolean(input.useLocalCacheOnly));
  fs.mkdirSync(targetDir, { recursive: true, mode: 0o700 });

  let filename = `pf-${Date.now().toString(36)}-${crypto.randomBytes(6).toString('hex')}.${ext}`;
  if (input.preferredFilename && isSafePortfolioMediaFilename(input.preferredFilename)) {
    const pref = input.preferredFilename.trim().toLowerCase();
    const prefExt = path.extname(pref).slice(1);
    if (prefExt === ext) {
      filename = pref;
    }
  }

  const targetPath = resolveConfinedPath(targetDir, filename);
  if (!targetPath) {
    throw new PortfolioMediaError('Invalid storage path.', 400);
  }

  const tmpPath = `${targetPath}.tmp-${process.pid}-${Date.now()}`;
  fs.writeFileSync(tmpPath, buffer, { mode: 0o600 });
  fs.renameSync(tmpPath, targetPath);

  return {
    filename,
    url: `/api/media/portfolio/${filename}`,
    mimeType: declaredMime,
    sizeBytes: buffer.length,
    sha256,
    uploadedAt: new Date().toISOString(),
    storageLocation: input.useLocalCacheOnly ? 'local_cache' : 'repository',
    duplicateOfFilename:
      existingByHash && existingByHash.filename !== filename
        ? existingByHash.filename
        : undefined,
  };
}

export function readPortfolioMediaFile(
  filename: string
): { buffer: Buffer; mimeType: string; sha256: string; sizeBytes: number } | null {
  if (!isSafePortfolioMediaFilename(filename)) return null;
  const clean = filename.trim().toLowerCase();
  const ext = path.extname(clean).slice(1);
  const mimeType = EXT_TO_MIME[ext];
  if (!mimeType) return null;

  for (const { dir } of getAllReadableMediaDirs()) {
    const targetPath = resolveConfinedPath(dir, clean);
    if (!targetPath || !fs.existsSync(targetPath)) continue;
    try {
      const buffer = fs.readFileSync(targetPath);
      return {
        buffer,
        mimeType,
        sha256: computeSha256(buffer),
        sizeBytes: buffer.length,
      };
    } catch {
      continue;
    }
  }
  return null;
}

export function deletePortfolioMediaFile(filename: string): boolean {
  if (!isSafePortfolioMediaFilename(filename)) return false;
  const clean = filename.trim().toLowerCase();
  let deleted = false;

  for (const { dir } of getAllReadableMediaDirs()) {
    const targetPath = resolveConfinedPath(dir, clean);
    if (!targetPath || !fs.existsSync(targetPath)) continue;
    try {
      fs.unlinkSync(targetPath);
      deleted = true;
    } catch {
      // Ignore individual unlink failures
    }
  }

  const staticPath = resolveConfinedPath(PUBLIC_STATIC_PORTFOLIO_MEDIA_DIR, clean);
  if (staticPath && fs.existsSync(staticPath)) {
    try {
      fs.unlinkSync(staticPath);
    } catch {
      // Ignore
    }
  }

  return deleted;
}

export function exportPortfolioMediaBlobs(
  filenames: string[]
): { blobs: PortfolioMediaBlobEntry[]; skipped: Array<{ filename: string; reason: string }> } {
  const blobs: PortfolioMediaBlobEntry[] = [];
  const skipped: Array<{ filename: string; reason: string }> = [];
  let totalBytes = 0;

  const unique = [...new Set(filenames.map((f) => f.trim().toLowerCase()).filter(Boolean))];
  for (const filename of unique) {
    if (!isSafePortfolioMediaFilename(filename)) {
      skipped.push({ filename, reason: 'Unsafe or unsupported filename.' });
      continue;
    }
    const file = readPortfolioMediaFile(filename);
    if (!file) {
      skipped.push({ filename, reason: 'File not found on disk.' });
      continue;
    }
    if (file.sizeBytes > MAX_PORTFOLIO_MEDIA_BYTES) {
      skipped.push({ filename, reason: 'Exceeds 2 MB per-image limit.' });
      continue;
    }
    if (totalBytes + file.sizeBytes > MAX_BACKUP_MEDIA_TOTAL_BYTES) {
      skipped.push({ filename, reason: 'Backup media archive 15 MB cap reached.' });
      continue;
    }
    totalBytes += file.sizeBytes;
    blobs.push({
      filename,
      mimeType: file.mimeType,
      sha256: file.sha256,
      sizeBytes: file.sizeBytes,
      base64: file.buffer.toString('base64'),
    });
  }

  return { blobs, skipped };
}

/**
 * Mirrors ONLY approved images belonging to currently published, verified
 * case studies into public/portfolio-media/ for static hosting builds.
 * Removes any stale file no longer referenced by a published project so
 * draft/unpublished assets are never exposed statically.
 */
export function syncPublicStaticPortfolioMedia(
  publishedFilenames: string[]
): { copied: number; removed: number; missing: string[] } {
  const allowed = new Set(
    publishedFilenames
      .map((f) => f.trim().toLowerCase())
      .filter((f) => isSafePortfolioMediaFilename(f))
  );
  let copied = 0;
  let removed = 0;
  const missing: string[] = [];

  if (allowed.size === 0 && !fs.existsSync(PUBLIC_STATIC_PORTFOLIO_MEDIA_DIR)) {
    return { copied, removed, missing };
  }

  fs.mkdirSync(PUBLIC_STATIC_PORTFOLIO_MEDIA_DIR, { recursive: true, mode: 0o755 });

  // Remove stale or unpublished files from public static dir
  for (const existing of fs.readdirSync(PUBLIC_STATIC_PORTFOLIO_MEDIA_DIR)) {
    const clean = existing.trim().toLowerCase();
    if (!allowed.has(clean)) {
      const target = path.resolve(PUBLIC_STATIC_PORTFOLIO_MEDIA_DIR, existing);
      if (target.startsWith(PUBLIC_STATIC_PORTFOLIO_MEDIA_DIR + path.sep)) {
        try {
          fs.unlinkSync(target);
          removed += 1;
        } catch {
          // ignore
        }
      }
    }
  }

  // Copy approved published assets
  for (const filename of allowed) {
    const file = readPortfolioMediaFile(filename);
    if (!file) {
      missing.push(filename);
      continue;
    }
    const target = resolveConfinedPath(PUBLIC_STATIC_PORTFOLIO_MEDIA_DIR, filename);
    if (!target) continue;
    const needsWrite =
      !fs.existsSync(target) ||
      computeSha256(fs.readFileSync(target)) !== file.sha256;
    if (needsWrite) {
      const tmp = `${target}.tmp-${process.pid}-${Date.now()}`;
      fs.writeFileSync(tmp, file.buffer, { mode: 0o644 });
      fs.renameSync(tmp, target);
      copied += 1;
    }
  }

  return { copied, removed, missing };
}
