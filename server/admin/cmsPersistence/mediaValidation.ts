import crypto from 'node:crypto';
import { BlogValidationError } from './errors.ts';

export const MAX_BLOG_MEDIA_BYTES = 2 * 1024 * 1024; // 2 MB

export const ALLOWED_MIME_TO_EXT: Record<string, 'png' | 'jpg' | 'webp' | 'avif'> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'image/avif': 'avif',
};

export const EXT_TO_MIME: Record<string, 'image/png' | 'image/jpeg' | 'image/webp' | 'image/avif'> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  webp: 'image/webp',
  avif: 'image/avif',
};

export const SAFE_MEDIA_FILENAME_RE = /^[a-z0-9][a-z0-9_-]{8,64}\.(png|jpg|webp|avif)$/;

export function isSafeMediaFilename(filename: string): boolean {
  if (!filename || typeof filename !== 'string') return false;
  return SAFE_MEDIA_FILENAME_RE.test(filename.trim().toLowerCase());
}

/**
 * Verifies file magic bytes so renamed scripts/SVGs cannot pass as raster images.
 */
export function matchesImageMagicBytes(buf: Buffer, mimeType: string): boolean {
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

export interface ValidatedBlogMediaUpload {
  filename: string;
  storageKey: string;
  buffer: Buffer;
  mimeType: 'image/png' | 'image/jpeg' | 'image/webp' | 'image/avif';
  ext: 'png' | 'jpg' | 'webp' | 'avif';
  sizeBytes: number;
  sha256: string;
}

export function validateBlogMediaBase64(input: {
  dataUrlOrBase64: string;
  mimeType?: string;
}): ValidatedBlogMediaUpload {
  if (!input || typeof input.dataUrlOrBase64 !== 'string') {
    throw new BlogValidationError('Image payload is required.', 400);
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
    throw new BlogValidationError(
      'Unsupported image format. Only PNG, JPEG, WebP, and AVIF raster images are allowed (SVG uploads are blocked for security).',
      415,
      'unsupported_media_type'
    );
  }

  if (!/^[A-Za-z0-9+/=]+$/.test(rawBase64)) {
    throw new BlogValidationError('Image data must be valid base64.', 400);
  }

  const approxBytes = Math.floor((rawBase64.length * 3) / 4);
  if (approxBytes > MAX_BLOG_MEDIA_BYTES + 1024) {
    throw new BlogValidationError('Image exceeds the 2 MB upload limit.', 413, 'payload_too_large');
  }

  const buffer = Buffer.from(rawBase64, 'base64');
  if (buffer.length === 0) {
    throw new BlogValidationError('Uploaded image file is empty.', 400);
  }
  if (buffer.length > MAX_BLOG_MEDIA_BYTES) {
    throw new BlogValidationError('Image exceeds the 2 MB upload limit.', 413, 'payload_too_large');
  }

  if (!matchesImageMagicBytes(buffer, declaredMime)) {
    throw new BlogValidationError(
      'File signature does not match the declared image format. Upload rejected.',
      400,
      'invalid_file_signature'
    );
  }

  const filename = `blog-${Date.now().toString(36)}-${crypto.randomBytes(6).toString('hex')}.${ext}`;
  const sha256 = crypto.createHash('sha256').update(buffer).digest('hex');

  return {
    filename,
    storageKey: `blog/${filename}`,
    buffer,
    mimeType: declaredMime as ValidatedBlogMediaUpload['mimeType'],
    ext,
    sizeBytes: buffer.length,
    sha256,
  };
}

export function computeBufferSha256(buf: Buffer): string {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

export function normalizeSlug(raw: string, fallback = 'item'): string {
  const cleaned = raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return (cleaned || fallback).slice(0, 80);
}
