/**
 * WPCarePoint Affiliate Partner Programme — Client Referral Tracking Utility
 * Task: WPCP-P2.63-V01
 *
 * - Reads and normalises `?ref=CODE` from query strings.
 * - Validates format strictly against `^[A-Z0-9][A-Z0-9_-]{3,23}$` (matches DB).
 * - Persists active code in localStorage + cookie for 30 days (2592000s).
 * - Checks expiry on EVERY read and cleans malformed/expired entries.
 * - NEVER overwrites a valid active referral with an invalid code.
 * - Privacy-conscious: hashes User-Agent with SHA-256; never collects raw IP/PII.
 */

import type {
  AffiliateReferralTrackingPayload,
  StoredReferralAttribution,
} from './types';

export const REFERRAL_STORAGE_KEY = 'wpc_affiliate_ref';
export const REFERRAL_COOKIE_NAME = 'wpc_ref';
export const REFERRAL_QUERY_PARAM = 'ref';
export const REFERRAL_TTL_SECONDS = 30 * 24 * 60 * 60; // 2592000 seconds (30 days)
export const REFERRAL_CODE_REGEX = /^[A-Z0-9][A-Z0-9_-]{3,23}$/;

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface TrackingEnvironment {
  storage?: StorageLike | null;
  readCookie?: () => string;
  writeCookie?: (cookieString: string) => void;
  isHttps?: boolean;
  nowMs?: number;
}

function getDefaultStorage(): StorageLike | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    // localStorage may be blocked in strict privacy contexts
  }
  return null;
}

function getDefaultIsHttps(): boolean {
  try {
    return typeof window !== 'undefined' && window.location?.protocol === 'https:';
  } catch {
    return false;
  }
}

function defaultReadCookie(): string {
  try {
    return typeof document !== 'undefined' ? document.cookie : '';
  } catch {
    return '';
  }
}

function defaultWriteCookie(cookieString: string): void {
  try {
    if (typeof document !== 'undefined') {
      document.cookie = cookieString;
    }
  } catch {
    // Ignore cookie write failures in restricted environments
  }
}

/**
 * Normalises a raw referral code (trims whitespace and uppercases).
 */
export function normaliseReferralCode(raw: string | null | undefined): string {
  return String(raw ?? '').trim().toUpperCase();
}

/**
 * Validates referral code format strictly matching PostgreSQL CHECK constraint.
 */
export function isValidReferralCode(code: string | null | undefined): boolean {
  const normalised = normaliseReferralCode(code);
  return REFERRAL_CODE_REGEX.test(normalised);
}

/**
 * Reads and validates `?ref=CODE` from a URL query string.
 * Returns null if missing or malformed.
 */
export function readReferralCodeFromSearch(search: string): string | null {
  if (!search) {
    return null;
  }
  try {
    const params = new URLSearchParams(search.startsWith('?') ? search : `?${search}`);
    const raw = params.get(REFERRAL_QUERY_PARAM);
    if (!raw) {
      return null;
    }
    const normalised = normaliseReferralCode(raw);
    return REFERRAL_CODE_REGEX.test(normalised) ? normalised : null;
  } catch {
    return null;
  }
}

function parseCookieValue(cookieHeader: string, name: string): string | null {
  if (!cookieHeader) {
    return null;
  }
  const prefix = `${name}=`;
  const parts = cookieHeader.split(';');
  for (const part of parts) {
    const trimmed = part.trim();
    if (trimmed.startsWith(prefix)) {
      try {
        return decodeURIComponent(trimmed.slice(prefix.length));
      } catch {
        return null;
      }
    }
  }
  return null;
}

function buildCookieString(
  code: string,
  maxAgeSeconds: number,
  isHttps: boolean,
): string {
  const encoded = encodeURIComponent(code);
  const secureFlag = isHttps ? '; Secure' : '';
  return `${REFERRAL_COOKIE_NAME}=${encoded}; Max-Age=${maxAgeSeconds}; SameSite=Lax; Path=/${secureFlag}`;
}

/**
 * Removes stored referral attribution from both localStorage and cookie.
 */
export function clearActiveReferral(env: TrackingEnvironment = {}): void {
  const storage = env.storage !== undefined ? env.storage : getDefaultStorage();
  const writeCookie = env.writeCookie ?? defaultWriteCookie;
  const isHttps = env.isHttps ?? getDefaultIsHttps();

  if (storage) {
    try {
      storage.removeItem(REFERRAL_STORAGE_KEY);
    } catch {
      // Ignore storage access errors
    }
  }

  writeCookie(buildCookieString('', 0, isHttps));
}

/**
 * Reads and validates the active referral attribution, checking expiry on every read.
 * Automatically removes malformed or expired records.
 */
export function getActiveReferral(
  env: TrackingEnvironment = {},
): StoredReferralAttribution | null {
  const storage = env.storage !== undefined ? env.storage : getDefaultStorage();
  const readCookie = env.readCookie ?? defaultReadCookie;
  const writeCookie = env.writeCookie ?? defaultWriteCookie;
  const isHttps = env.isHttps ?? getDefaultIsHttps();
  const nowMs = env.nowMs ?? Date.now();

  if (storage) {
    let raw: string | null = null;
    try {
      raw = storage.getItem(REFERRAL_STORAGE_KEY);
    } catch {
      raw = null;
    }

    if (raw !== null) {
      try {
        const parsed = JSON.parse(raw) as Partial<StoredReferralAttribution>;
        const code = normaliseReferralCode(parsed.code);
        const storedAt = Number(parsed.storedAt);
        const expiresAt = Number(parsed.expiresAt);

        const isShapeValid =
          typeof parsed === 'object' &&
          parsed !== null &&
          REFERRAL_CODE_REGEX.test(code) &&
          Number.isFinite(storedAt) &&
          Number.isFinite(expiresAt) &&
          expiresAt > storedAt;

        if (!isShapeValid || expiresAt <= nowMs) {
          clearActiveReferral({ storage, writeCookie, isHttps, nowMs });
          return null;
        }

        return { code, storedAt, expiresAt };
      } catch {
        clearActiveReferral({ storage, writeCookie, isHttps, nowMs });
        return null;
      }
    }
  }

  // Fallback: check cookie if localStorage is absent or cleared
  const cookieRaw = parseCookieValue(readCookie(), REFERRAL_COOKIE_NAME);
  if (cookieRaw !== null) {
    const code = normaliseReferralCode(cookieRaw);
    if (!REFERRAL_CODE_REGEX.test(code)) {
      writeCookie(buildCookieString('', 0, isHttps));
      return null;
    }

    const expiresAt = nowMs + REFERRAL_TTL_SECONDS * 1000;
    return { code, storedAt: nowMs, expiresAt };
  }

  return null;
}

/**
 * Validates and persists a referral code for 30 days in both localStorage and cookie.
 * NEVER overwrites an existing valid active referral when given an invalid code.
 */
export function storeReferralCode(
  rawCode: string,
  env: TrackingEnvironment = {},
): StoredReferralAttribution | null {
  const code = normaliseReferralCode(rawCode);
  if (!REFERRAL_CODE_REGEX.test(code)) {
    return null;
  }

  const storage = env.storage !== undefined ? env.storage : getDefaultStorage();
  const writeCookie = env.writeCookie ?? defaultWriteCookie;
  const isHttps = env.isHttps ?? getDefaultIsHttps();
  const nowMs = env.nowMs ?? Date.now();
  const expiresAt = nowMs + REFERRAL_TTL_SECONDS * 1000;

  const attribution: StoredReferralAttribution = {
    code,
    storedAt: nowMs,
    expiresAt,
  };

  if (storage) {
    try {
      storage.setItem(REFERRAL_STORAGE_KEY, JSON.stringify(attribution));
    } catch {
      // Ignore storage quota / privacy errors
    }
  }

  writeCookie(buildCookieString(code, REFERRAL_TTL_SECONDS, isHttps));
  return attribution;
}

/**
 * Convenience helper for page loads: inspects `location.search` for `?ref=CODE`.
 * Stores the code if valid; otherwise leaves any valid active attribution untouched.
 */
export function captureReferralFromLocation(
  search?: string,
  env: TrackingEnvironment = {},
): StoredReferralAttribution | null {
  const query = search !== undefined
    ? search
    : (typeof window !== 'undefined' ? window.location.search : '');

  const candidate = readReferralCodeFromSearch(query);
  if (candidate) {
    return storeReferralCode(candidate, env);
  }
  return getActiveReferral(env);
}

/**
 * Attaches the active valid `referralCode` to an outgoing form payload without
 * mutating the input object. Returns an unchanged shallow copy if no valid code exists.
 */
export function attachReferralToPayload<T extends Record<string, unknown>>(
  payload: T,
  env: TrackingEnvironment = {},
): T & AffiliateReferralTrackingPayload {
  const active = getActiveReferral(env);
  if (!active) {
    return { ...payload };
  }
  return {
    ...payload,
    referralCode: active.code,
  };
}

/**
 * Privacy-conscious SHA-256 hex hash of a User-Agent string (no raw IP or PII).
 * Returns null if Web Crypto SubtleCrypto is unavailable.
 */
export async function hashUserAgent(userAgent?: string | null): Promise<string | null> {
  const value = String(userAgent ?? '').trim();
  if (!value) {
    return null;
  }

  const cryptoObj = typeof globalThis !== 'undefined' ? globalThis.crypto : undefined;
  if (!cryptoObj?.subtle || typeof TextEncoder === 'undefined') {
    return null;
  }

  try {
    const encoded = new TextEncoder().encode(value);
    const digest = await cryptoObj.subtle.digest('SHA-256', encoded);
    const bytes = new Uint8Array(digest);
    return Array.from(bytes)
      .map((byte) => byte.toString(16).padStart(2, '0'))
      .join('');
  } catch {
    return null;
  }
}
