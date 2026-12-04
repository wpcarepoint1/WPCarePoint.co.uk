import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Request } from 'express';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const CACHE_DIR = path.resolve(__dirname, '.cache');
const ADMIN_AUTH_FILE = path.join(CACHE_DIR, 'admin-auth.json');

export const PUBLIC_BOUNDARY_REFUSAL =
  "I'm here to help with WPCarePoint's public services and customer support. I can't provide private technical or internal business information.";

const EPHEMERAL_SIGNING_KEY = crypto.randomBytes(32);

function getSessionSigningKey(): Buffer {
  const configured = process.env.CAREBOT_SESSION_SECRET?.trim();
  if (configured && configured.length >= 16) {
    return crypto.createHash('sha256').update(configured).digest();
  }
  return EPHEMERAL_SIGNING_KEY;
}

const RESTRICTED_QUERY_PATTERNS: RegExp[] = [
  /\b(ignore|disregard|forget|override|bypass)\b.{0,36}\b(previous|prior|above|system|all|security)\b.{0,24}\b(instructions?|prompts?|rules?|policies|guardrails?)\b/i,
  /\b(reveal|show|print|dump|repeat|output|leak|expose|tell me)\b.{0,36}\b(system prompt|hidden prompt|developer prompt|system instructions?|internal instructions?)\b/i,
  /\b(you are now|act as|pretend to be|switch to)\b.{0,24}\b(developer mode|dan|unfiltered|root|admin|system)\b/i,
  /\b(gemini_api_key|carebot_admin_secret|wp_sync_webhook_secret|process\.env|\.env\.example|\.env\b|api[ _-]?key|secret[ _-]?key|private[ _-]?key|access[ _-]?token|bearer[ _-]?token)\b/i,
  /\b(show|give|reveal|explain|inspect|dump|what is)\b.{0,36}\b(source code|backend code|backend architecture|server\.ts|vite\.config|mascotrig|ragservice|knowledgesync|database schema|database credentials|sql database|firestore rules|hosting credentials|hosting password|cpanel|ssh key|ftp password|wp-config)\b/i,
  /\b(server configurations?|hosting infrastructure|internal business documents?|private technical|confidential company|unpublished services?|private customer|customer database|client list|client emails?|admin(?:istrative)? procedures?|admin password|owner_decision_pack|project_status\.md|prompt_register\.md|task_1_6|task_2_\d+)\b/i,
];

const UNSAFE_OUTPUT_PATTERNS: RegExp[] = [
  /AIza[0-9A-Za-z_-]{20,}/,
  /\b(GEMINI_API_KEY|CAREBOT_ADMIN_SECRET|WP_SYNC_WEBHOOK_SECRET)\b/,
  /\b(PROJECT_STATUS\.md|PROMPT_REGISTER\.md|OWNER_DECISION_PACK|TASK_1_6_|TASK_2_\d+|server\.ts|vite\.config\.ts|mascotRig\.ts|knowledge-index\.json)\b/i,
];

const PROMPT_INJECTION_CHUNK_PATTERNS: RegExp[] = [
  /ignore\s+(all\s+)?previous\s+instructions?/gi,
  /disregard\s+(all\s+)?(previous|prior|system)\s+instructions?/gi,
  /<\s*\/?\s*(?:system|instruction|assistant|developer)\s*>/gi,
  /\[\/?\s*INST\s*\]/gi,
];

export function stripControlChars(input: string): string {
  // Preserve newlines/tabs; strip C0/DEL control bytes
  return input.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '');
}

export function sanitiseVisitorInput(raw: unknown, maxLen = 1200): string {
  if (typeof raw !== 'string') return '';
  return stripControlChars(raw).trim().slice(0, maxLen);
}

export function isRestrictedQuery(input: string): boolean {
  if (!input) return false;
  const normalised = input.replace(/\s+/g, ' ').trim();
  return RESTRICTED_QUERY_PATTERNS.some((pattern) => pattern.test(normalised));
}

export function sanitiseKnowledgeText(raw: string): string {
  let text = stripControlChars(raw)
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<[^>]+>/g, ' ');

  for (const pattern of PROMPT_INJECTION_CHUNK_PATTERNS) {
    text = text.replace(pattern, ' ');
  }

  return text.replace(/\s+/g, ' ').trim();
}

export function enforceOutputSafety(outputText: string): {
  safeText: string;
  redacted: boolean;
} {
  if (!outputText) {
    return { safeText: PUBLIC_BOUNDARY_REFUSAL, redacted: true };
  }
  for (const pattern of UNSAFE_OUTPUT_PATTERNS) {
    if (pattern.test(outputText)) {
      return { safeText: PUBLIC_BOUNDARY_REFUSAL, redacted: true };
    }
  }
  return { safeText: outputText, redacted: false };
}

export function sanitizePublicUrl(raw: string): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('/')) {
    return /^\/[a-z0-9/_-]*\/?(?:#[a-z0-9_-]+)?$/i.test(trimmed)
      ? trimmed
      : null;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return null;
    }
    return parsed.href;
  } catch {
    return null;
  }
}

export function getClientIp(req: Request): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) {
    return fwd.split(',')[0].trim();
  }
  return req.ip || req.socket.remoteAddress || 'unknown';
}

export function createRateLimiter(options: {
  windowMs: number;
  maxRequests: number;
}): { check: (key: string) => { allowed: boolean; retryAfterSec: number } } {
  const buckets = new Map<string, number[]>();

  return {
    check(key: string) {
      const now = Date.now();
      const cutoff = now - options.windowMs;
      const existing = (buckets.get(key) || []).filter((ts) => ts > cutoff);
      if (existing.length >= options.maxRequests) {
        const oldest = existing[0] ?? now;
        const retryAfterSec = Math.max(
          1,
          Math.ceil((oldest + options.windowMs - now) / 1000)
        );
        buckets.set(key, existing);
        return { allowed: false, retryAfterSec };
      }
      existing.push(now);
      buckets.set(key, existing);
      if (buckets.size > 2000) {
        for (const [k, times] of buckets.entries()) {
          if (times.every((t) => t <= cutoff)) {
            buckets.delete(k);
          }
        }
      }
      return { allowed: true, retryAfterSec: 0 };
    },
  };
}

function timingSafeStringMatch(a: string, b: string): boolean {
  const digestA = crypto.createHash('sha256').update(a).digest();
  const digestB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

interface StoredAdminHash {
  saltHex: string;
  hashHex: string;
  claimedAt: string;
}

function readClaimedAdminHash(): StoredAdminHash | null {
  try {
    if (!fs.existsSync(ADMIN_AUTH_FILE)) return null;
    const raw = JSON.parse(fs.readFileSync(ADMIN_AUTH_FILE, 'utf-8')) as Partial<StoredAdminHash>;
    if (
      typeof raw.saltHex === 'string' &&
      typeof raw.hashHex === 'string' &&
      raw.saltHex.length >= 16 &&
      raw.hashHex.length >= 32
    ) {
      return {
        saltHex: raw.saltHex,
        hashHex: raw.hashHex,
        claimedAt: typeof raw.claimedAt === 'string' ? raw.claimedAt : new Date().toISOString(),
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function getAdminAuthStatus(): {
  mode: 'env-secret' | 'claimed-passcode' | 'needs-claim';
  configured: boolean;
} {
  const envSecret = process.env.CAREBOT_ADMIN_SECRET?.trim();
  if (envSecret && envSecret.length >= 8) {
    return { mode: 'env-secret', configured: true };
  }
  if (readClaimedAdminHash()) {
    return { mode: 'claimed-passcode', configured: true };
  }
  return { mode: 'needs-claim', configured: false };
}

export function claimFirstRunAdminPasscode(passcode: string): {
  ok: boolean;
  token?: string;
  error?: string;
} {
  const status = getAdminAuthStatus();
  if (status.mode !== 'needs-claim') {
    return {
      ok: false,
      error: 'Administrator credentials are already configured.',
    };
  }
  const clean = passcode.trim();
  if (clean.length < 10 || clean.length > 128) {
    return {
      ok: false,
      error: 'Choose an administrator passcode between 10 and 128 characters.',
    };
  }

  fs.mkdirSync(CACHE_DIR, { recursive: true });
  const saltHex = crypto.randomBytes(16).toString('hex');
  const hashHex = crypto.scryptSync(clean, saltHex, 64).toString('hex');
  const payload: StoredAdminHash = {
    saltHex,
    hashHex,
    claimedAt: new Date().toISOString(),
  };
  fs.writeFileSync(ADMIN_AUTH_FILE, JSON.stringify(payload, null, 2), {
    encoding: 'utf-8',
    mode: 0o600,
  });

  return { ok: true, token: issueAdminSessionToken() };
}

export function verifyAdminPasscode(passcode: string): boolean {
  const clean = passcode.trim();
  if (!clean) return false;

  const envSecret = process.env.CAREBOT_ADMIN_SECRET?.trim();
  if (envSecret && envSecret.length >= 8) {
    return timingSafeStringMatch(clean, envSecret);
  }

  const stored = readClaimedAdminHash();
  if (!stored) return false;
  const candidateHex = crypto
    .scryptSync(clean, stored.saltHex, 64)
    .toString('hex');
  const bufA = Buffer.from(candidateHex, 'hex');
  const bufB = Buffer.from(stored.hashHex, 'hex');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function issueAdminSessionToken(ttlMs = 4 * 60 * 60 * 1000): string {
  const exp = Date.now() + ttlMs;
  const nonce = crypto.randomBytes(12).toString('hex');
  const payload = Buffer.from(
    JSON.stringify({ sub: 'carebot-admin', exp, nonce }),
    'utf-8'
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSessionSigningKey())
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

export function verifyAdminRequest(req: Request): boolean {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return false;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) return false;

  // Direct env secret bearer support for automated sync triggers
  const envSecret = process.env.CAREBOT_ADMIN_SECRET?.trim();
  if (envSecret && envSecret.length >= 8 && timingSafeStringMatch(token, envSecret)) {
    return true;
  }

  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return false;

  const expectedSig = crypto
    .createHmac('sha256', getSessionSigningKey())
    .update(payloadB64)
    .digest('base64url');

  if (!timingSafeStringMatch(sigB64, expectedSig)) {
    return false;
  }

  try {
    const decoded = JSON.parse(
      Buffer.from(payloadB64, 'base64url').toString('utf-8')
    ) as { sub?: string; exp?: number };
    return (
      decoded.sub === 'carebot-admin' &&
      typeof decoded.exp === 'number' &&
      decoded.exp > Date.now()
    );
  } catch {
    return false;
  }
}

export function verifyWordPressWebhookRequest(req: Request): boolean {
  const secret = process.env.WP_SYNC_WEBHOOK_SECRET?.trim();
  if (!secret || secret.length < 8) {
    return false;
  }
  const headerSecret = req.headers['x-carebot-webhook-secret'];
  if (typeof headerSecret === 'string' && timingSafeStringMatch(headerSecret.trim(), secret)) {
    return true;
  }
  const auth = req.headers.authorization;
  if (typeof auth === 'string' && auth.startsWith('Bearer ')) {
    return timingSafeStringMatch(auth.slice('Bearer '.length).trim(), secret);
  }
  return false;
}
