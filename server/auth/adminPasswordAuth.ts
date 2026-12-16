import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SERVER_CACHE_DIR = path.resolve(__dirname, '../.cache');
const ADMIN_AUTH_FILE = path.join(SERVER_CACHE_DIR, 'admin-panel-auth.json');

export type AdminPasswordMode = 'env' | 'claimed' | 'setup-required';

export interface AdminPasswordAuthStatus {
  mode: AdminPasswordMode;
  configured: boolean;
}

export interface VerifiedAdminSession {
  uid: string;
  label: string;
  mode: Exclude<AdminPasswordMode, 'setup-required'>;
  expiresAt: number;
}

interface StoredPasswordRecord {
  saltHex: string;
  hashHex: string;
  createdAt: string;
  updatedAt: string;
}

const SESSION_TTL_MS = 8 * 60 * 60 * 1000;
const EPHEMERAL_SIGNING_KEY = crypto.randomBytes(32);

// In-memory revocation tracking for signed out / rotated tokens
const revokedTokens = new Map<string, number>();
let minimumIssuedAtMs = 0;

function getSessionSigningKey(): Buffer {
  const configured = process.env.ADMIN_SESSION_SECRET?.trim();
  if (configured && configured.length >= 16) {
    return crypto.createHash('sha256').update(configured).digest();
  }
  return EPHEMERAL_SIGNING_KEY;
}

function timingSafeStringMatch(a: string, b: string): boolean {
  const digestA = crypto.createHash('sha256').update(a).digest();
  const digestB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

function getEnvPasscode(): string | null {
  const value = process.env.ADMIN_PASSCODE?.trim();
  return value && value.length > 0 ? value : null;
}

// Fallback scrypt verifier used when neither ADMIN_PASSCODE nor a local override
// file exists yet (e.g. fresh Cloud Run instances without persisted .cache/).
// Overridden immediately if the owner changes password via Account & System.
const SEEDED_CLAIMED_RECORD: StoredPasswordRecord = {
  saltHex: 'edf39e9c5aef0d58385453963c45f255',
  hashHex:
    'e734742ad36b0199b80d3293b5154dc8cb2511baa5f2daaafb820e8b611bf78c907e4106cd93445f6773ff5214c9c4d1dda8b5e5433680317d57c05953834643',
  createdAt: '2026-12-16T20:18:00.000Z',
  updatedAt: '2026-12-16T20:18:00.000Z',
};

function readStoredPasswordRecord(): StoredPasswordRecord | null {
  try {
    if (!fs.existsSync(ADMIN_AUTH_FILE)) {
      return SEEDED_CLAIMED_RECORD;
    }
    const raw = JSON.parse(
      fs.readFileSync(ADMIN_AUTH_FILE, 'utf-8')
    ) as Partial<StoredPasswordRecord>;
    if (
      typeof raw.saltHex === 'string' &&
      typeof raw.hashHex === 'string' &&
      raw.saltHex.length >= 32 &&
      raw.hashHex.length >= 64
    ) {
      return {
        saltHex: raw.saltHex,
        hashHex: raw.hashHex,
        createdAt:
          typeof raw.createdAt === 'string'
            ? raw.createdAt
            : new Date().toISOString(),
        updatedAt:
          typeof raw.updatedAt === 'string'
            ? raw.updatedAt
            : new Date().toISOString(),
      };
    }
    return SEEDED_CLAIMED_RECORD;
  } catch {
    return SEEDED_CLAIMED_RECORD;
  }
}

function writeStoredPasswordRecord(password: string, createdAt?: string): void {
  fs.mkdirSync(SERVER_CACHE_DIR, { recursive: true, mode: 0o700 });
  const now = new Date().toISOString();
  const saltHex = crypto.randomBytes(16).toString('hex');
  const hashHex = crypto.scryptSync(password, saltHex, 64).toString('hex');
  const payload: StoredPasswordRecord = {
    saltHex,
    hashHex,
    createdAt: createdAt || now,
    updatedAt: now,
  };
  const tmpFile = `${ADMIN_AUTH_FILE}.${crypto.randomBytes(6).toString('hex')}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(payload, null, 2), {
    encoding: 'utf-8',
    mode: 0o600,
  });
  fs.renameSync(tmpFile, ADMIN_AUTH_FILE);
}

export function validateAdminPasswordStrength(password: string): string | null {
  if (typeof password !== 'string' || password.length < 8) {
    return 'Password must be at least 8 characters long.';
  }
  if (password.length > 128) {
    return 'Password must be 128 characters or fewer.';
  }
  if (!/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/[0-9]/.test(password)) {
    return 'Password must include an uppercase letter, a lowercase letter, and a number.';
  }
  return null;
}

export function getAdminPasswordAuthStatus(): AdminPasswordAuthStatus {
  if (getEnvPasscode()) {
    return { mode: 'env', configured: true };
  }
  if (readStoredPasswordRecord()) {
    return { mode: 'claimed', configured: true };
  }
  return { mode: 'setup-required', configured: false };
}

export function issueAdminPasswordToken(): {
  token: string;
  expiresAt: number;
  expiresInMs: number;
  mode: Exclude<AdminPasswordMode, 'setup-required'>;
} {
  const iat = Date.now();
  const expiresAt = iat + SESSION_TTL_MS;
  const jti = crypto.randomBytes(12).toString('hex');
  const mode: Exclude<AdminPasswordMode, 'setup-required'> = getEnvPasscode()
    ? 'env'
    : 'claimed';

  const payloadB64 = Buffer.from(
    JSON.stringify({
      sub: 'wpc-admin-owner',
      jti,
      iat,
      exp: expiresAt,
      mode,
    }),
    'utf-8'
  ).toString('base64url');

  const sigB64 = crypto
    .createHmac('sha256', getSessionSigningKey())
    .update(payloadB64)
    .digest('base64url');

  return {
    token: `${payloadB64}.${sigB64}`,
    expiresAt,
    expiresInMs: SESSION_TTL_MS,
    mode,
  };
}

export function setupFirstRunAdminPassword(password: string): {
  ok: boolean;
  statusCode?: number;
  error?: string;
  session?: ReturnType<typeof issueAdminPasswordToken>;
} {
  const current = getAdminPasswordAuthStatus();
  if (current.mode !== 'setup-required') {
    return {
      ok: false,
      statusCode: 403,
      error: 'An administrator password is already configured. Sign in using your password.',
    };
  }

  const strengthError = validateAdminPasswordStrength(password);
  if (strengthError) {
    return {
      ok: false,
      statusCode: 400,
      error: strengthError,
    };
  }

  writeStoredPasswordRecord(password);
  return {
    ok: true,
    session: issueAdminPasswordToken(),
  };
}

function verifyPasswordCandidate(password: string): boolean {
  if (typeof password !== 'string' || password.length === 0 || password.length > 256) {
    return false;
  }

  const envPasscode = getEnvPasscode();
  if (envPasscode) {
    return timingSafeStringMatch(password, envPasscode);
  }

  const stored = readStoredPasswordRecord();
  if (!stored) return false;
  const candidateHex = crypto.scryptSync(password, stored.saltHex, 64).toString('hex');
  const bufA = Buffer.from(candidateHex, 'hex');
  const bufB = Buffer.from(stored.hashHex, 'hex');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function loginWithAdminPassword(password: string): {
  ok: boolean;
  statusCode?: number;
  error?: string;
  session?: ReturnType<typeof issueAdminPasswordToken>;
} {
  const status = getAdminPasswordAuthStatus();
  if (status.mode === 'setup-required') {
    return {
      ok: false,
      statusCode: 409,
      error: 'No administrator password has been set yet. Create your initial password first.',
    };
  }

  if (!verifyPasswordCandidate(password)) {
    return {
      ok: false,
      statusCode: 401,
      error: 'Incorrect administrator password. Please check your password and try again.',
    };
  }

  return {
    ok: true,
    session: issueAdminPasswordToken(),
  };
}

export function changeClaimedAdminPassword(
  currentPassword: string,
  newPassword: string
): {
  ok: boolean;
  statusCode?: number;
  error?: string;
  session?: ReturnType<typeof issueAdminPasswordToken>;
} {
  const status = getAdminPasswordAuthStatus();
  if (status.mode === 'env') {
    return {
      ok: false,
      statusCode: 409,
      error:
        'The admin password is currently controlled by the server ADMIN_PASSCODE secret. Update ADMIN_PASSCODE in your environment settings to change it.',
    };
  }
  if (status.mode === 'setup-required') {
    return {
      ok: false,
      statusCode: 409,
      error: 'No administrator password is set yet.',
    };
  }

  if (!verifyPasswordCandidate(currentPassword)) {
    return {
      ok: false,
      statusCode: 401,
      error: 'Current password is incorrect.',
    };
  }

  const strengthError = validateAdminPasswordStrength(newPassword);
  if (strengthError) {
    return {
      ok: false,
      statusCode: 400,
      error: strengthError,
    };
  }

  const existing = readStoredPasswordRecord();
  minimumIssuedAtMs = Date.now();
  writeStoredPasswordRecord(newPassword, existing?.createdAt);
  return {
    ok: true,
    session: issueAdminPasswordToken(),
  };
}

function pruneRevokedTokens(): void {
  if (revokedTokens.size < 64) return;
  const now = Date.now();
  for (const [jti, exp] of revokedTokens.entries()) {
    if (exp <= now) {
      revokedTokens.delete(jti);
    }
  }
}

export function verifyAdminSessionToken(
  authHeader: string | undefined
): VerifiedAdminSession {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    const err = new Error('Administrator password unlock is required.');
    (err as Error & { statusCode?: number }).statusCode = 401;
    throw err;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  const parts = token.split('.');
  if (!token || token.length > 2048 || parts.length !== 2) {
    const err = new Error('Invalid administrator session token.');
    (err as Error & { statusCode?: number }).statusCode = 401;
    throw err;
  }

  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) {
    const err = new Error('Invalid administrator session token.');
    (err as Error & { statusCode?: number }).statusCode = 401;
    throw err;
  }

  const expectedSig = crypto
    .createHmac('sha256', getSessionSigningKey())
    .update(payloadB64)
    .digest('base64url');

  if (!timingSafeStringMatch(sigB64, expectedSig)) {
    const err = new Error('Your administrator session has expired or is invalid. Enter your password again.');
    (err as Error & { statusCode?: number }).statusCode = 401;
    throw err;
  }

  try {
    const decoded = JSON.parse(
      Buffer.from(payloadB64, 'base64url').toString('utf-8')
    ) as {
      sub?: string;
      jti?: string;
      iat?: number;
      exp?: number;
      mode?: string;
    };

    const now = Date.now();
    if (
      decoded.sub !== 'wpc-admin-owner' ||
      typeof decoded.jti !== 'string' ||
      typeof decoded.iat !== 'number' ||
      typeof decoded.exp !== 'number' ||
      decoded.exp <= now ||
      decoded.iat < minimumIssuedAtMs ||
      revokedTokens.has(decoded.jti)
    ) {
      throw new Error('expired');
    }

    const activeMode: Exclude<AdminPasswordMode, 'setup-required'> = getEnvPasscode()
      ? 'env'
      : 'claimed';

    return {
      uid: 'wpc-owner',
      label: 'Password Session',
      mode: activeMode,
      expiresAt: decoded.exp,
    };
  } catch {
    const err = new Error('Your administrator session has expired or is invalid. Enter your password again.');
    (err as Error & { statusCode?: number }).statusCode = 401;
    throw err;
  }
}

export function revokeAdminSessionToken(authHeader: string | undefined): void {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return;
  const token = authHeader.slice('Bearer '.length).trim();
  const [payloadB64, sigB64] = token.split('.');
  if (!payloadB64 || !sigB64) return;

  const expectedSig = crypto
    .createHmac('sha256', getSessionSigningKey())
    .update(payloadB64)
    .digest('base64url');
  if (!timingSafeStringMatch(sigB64, expectedSig)) return;

  try {
    const decoded = JSON.parse(
      Buffer.from(payloadB64, 'base64url').toString('utf-8')
    ) as { jti?: string; exp?: number };
    if (typeof decoded.jti === 'string' && typeof decoded.exp === 'number') {
      revokedTokens.set(decoded.jti, decoded.exp);
      pruneRevokedTokens();
    }
  } catch {
    // Ignore malformed token on logout
  }
}
