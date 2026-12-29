import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const BLOG_MEDIA_DIR = path.resolve(__dirname, '../.cache/blog-media');

export const MAX_BLOG_MEDIA_BYTES = 2 * 1024 * 1024; // 2 MB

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

const SAFE_MEDIA_FILENAME_RE = /^[a-z0-9][a-z0-9_-]{8,64}\.(png|jpg|webp|avif)$/;

export interface StoredBlogMediaResult {
  filename: string;
  url: string;
  mimeType: string;
  sizeBytes: number;
  uploadedAt: string;
}

export class BlogMediaError extends Error {
  public readonly statusCode: number;
  constructor(message: string, statusCode = 400) {
    super(message);
    this.name = 'BlogMediaError';
    this.statusCode = statusCode;
  }
}

/**
 * Verifies file magic bytes so renamed scripts/SVGs cannot be uploaded disguised as raster images.
 */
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

export function saveBlogMediaBase64(input: {
  dataUrlOrBase64: string;
  mimeType?: string;
}): StoredBlogMediaResult {
  if (!input || typeof input.dataUrlOrBase64 !== 'string') {
    throw new BlogMediaError('Image payload is required.', 400);
  }

  let declaredMime = (input.mimeType || '').trim().toLowerCase();
  let rawBase64 = input.dataUrlOrBase64.trim();

  const dataUrlMatch = rawBase64.match(/^data:([a-z0-9/+.-]+);base64,([A-Za-z0-9+/=\s]+)$/i);
  if (dataUrlMatch) {
    declaredMime = dataUrlMatch[1].toLowerCase();
    rawBase64 = dataUrlMatch[2].replace(/\s+/g, '');
  } else {
    rawBase64 = rawBase64.replace(/\s+/g, '');
  }

  if (declaredMime === 'image/jpg') {
    declaredMime = 'image/jpeg';
  }

  const ext = ALLOWED_MIME_TO_EXT[declaredMime];
  if (!ext) {
    throw new BlogMediaError(
      'Unsupported image format. Only PNG, JPEG, WebP, and AVIF raster images are allowed (SVG uploads are blocked for security).',
      415
    );
  }

  if (!/^[A-Za-z0-9+/=]+$/.test(rawBase64)) {
    throw new BlogMediaError('Image data must be valid base64.', 400);
  }

  const approxBytes = Math.floor((rawBase64.length * 3) / 4);
  if (approxBytes > MAX_BLOG_MEDIA_BYTES + 1024) {
    throw new BlogMediaError('Image exceeds the 2 MB upload limit.', 413);
  }

  const buffer = Buffer.from(rawBase64, 'base64');
  if (buffer.length === 0) {
    throw new BlogMediaError('Uploaded image file is empty.', 400);
  }
  if (buffer.length > MAX_BLOG_MEDIA_BYTES) {
    throw new BlogMediaError('Image exceeds the 2 MB upload limit.', 413);
  }

  if (!matchesImageMagicBytes(buffer, declaredMime)) {
    throw new BlogMediaError(
      'File signature does not match the declared image format. Upload rejected.',
      400
    );
  }

  fs.mkdirSync(BLOG_MEDIA_DIR, { recursive: true, mode: 0o700 });
  const filename = `blog-${Date.now().toString(36)}-${crypto.randomBytes(6).toString('hex')}.${ext}`;
  const targetPath = path.resolve(BLOG_MEDIA_DIR, filename);
  if (!targetPath.startsWith(BLOG_MEDIA_DIR + path.sep)) {
    throw new BlogMediaError('Invalid storage path.', 400);
  }

  fs.writeFileSync(targetPath, buffer, { mode: 0o600 });
  return {
    filename,
    url: `/api/media/blog/${filename}`,
    mimeType: declaredMime,
    sizeBytes: buffer.length,
    uploadedAt: new Date().toISOString(),
  };
}

export function readBlogMediaFile(filename: string): { buffer: Buffer; mimeType: string } | null {
  if (!filename || typeof filename !== 'string') return null;
  const clean = filename.trim().toLowerCase();
  if (!SAFE_MEDIA_FILENAME_RE.test(clean)) return null;

  const targetPath = path.resolve(BLOG_MEDIA_DIR, clean);
  if (!targetPath.startsWith(BLOG_MEDIA_DIR + path.sep)) return null;
  if (!fs.existsSync(targetPath)) return null;

  const ext = path.extname(clean).slice(1);
  const mimeType = EXT_TO_MIME[ext];
  if (!mimeType) return null;

  try {
    const buffer = fs.readFileSync(targetPath);
    return { buffer, mimeType };
  } catch {
    return null;
  }
}

export function listBlogMediaFiles(): Array<{
  filename: string;
  url: string;
  mimeType: string;
  sizeBytes: number;
  uploadedAt: string;
}> {
  try {
    if (!fs.existsSync(BLOG_MEDIA_DIR)) return [];
    return fs
      .readdirSync(BLOG_MEDIA_DIR)
      .filter((f) => SAFE_MEDIA_FILENAME_RE.test(f))
      .map((filename) => {
        const fullPath = path.resolve(BLOG_MEDIA_DIR, filename);
        const stat = fs.statSync(fullPath);
        const ext = path.extname(filename).slice(1);
        return {
          filename,
          url: `/api/media/blog/${filename}`,
          mimeType: EXT_TO_MIME[ext] || 'application/octet-stream',
          sizeBytes: stat.size,
          uploadedAt: stat.mtime.toISOString(),
        };
      })
      .sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt))
      .slice(0, 60);
  } catch {
    return [];
  }
}
