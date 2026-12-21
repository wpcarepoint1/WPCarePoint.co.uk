import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { redactSensitiveSecrets } from '../care/careOperationsStore.ts';

export type ProviderFailureCategory =
  | 'config_missing'
  | 'auth_error'
  | 'permission_denied'
  | 'validation_error'
  | 'rate_limited'
  | 'temporarily_unavailable'
  | 'timeout'
  | 'cancelled'
  | 'upstream_error'
  | 'unknown';

export type ProviderAvailabilityState =
  | 'connected'
  | 'config_required'
  | 'rate_limited'
  | 'degraded'
  | 'unavailable'
  | 'timeout';

export interface ClassifiedProviderError {
  category: ProviderFailureCategory;
  retryable: boolean;
  statusCode: number | null;
  retryAfterMs: number | null;
  safeMessage: string;
}

export interface ProviderCallTelemetryRecord {
  id: string;
  atIso: string;
  provider: string;
  model: string;
  operation: string;
  durationMs: number;
  retryCount: number;
  status: 'succeeded' | 'failed' | 'cancelled';
  category: ProviderFailureCategory | null;
  statusCode: number | null;
  safeError: string | null;
}

export interface ProviderResilienceSnapshot {
  provider: string;
  configured: boolean;
  availability: ProviderAvailabilityState;
  lastCheckedIso: string;
  lastSuccessIso: string | null;
  lastFailureIso: string | null;
  lastFailureCategory: ProviderFailureCategory | null;
  lastFailureMessage: string | null;
  totalRecordedCalls: number;
  recentSucceeded: number;
  recentFailed: number;
  recentCancelled: number;
  totalRetries: number;
  failureCategoryCounts: Partial<Record<ProviderFailureCategory, number>>;
  recentCalls: ProviderCallTelemetryRecord[];
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '../..');
const CACHE_DIR = path.join(ROOT_DIR, 'server', '.cache');
const TELEMETRY_PATH = path.join(CACHE_DIR, 'ai-provider-telemetry.json');
const MAX_RECORDS = 60;
const MAX_RETRY_AFTER_MS = 12_000;

export function redactProviderText(raw: unknown, maxLen = 280): string {
  let text = redactSensitiveSecrets(String(raw ?? ''));
  // Strip Google API keys, Bearer tokens, URL query keys, cookie headers, and private prompt blocks
  text = text
    .replace(/AIza[0-9A-Za-z_-]{20,}/g, '[REDACTED_API_KEY]')
    .replace(/Bearer\s+[A-Za-z0-9._~+/=-]{8,}/gi, 'Bearer [REDACTED_TOKEN]')
    .replace(/([?&](?:key|api_key|token|access_token)=)[^&\s]+/gi, '$1[REDACTED]')
    .replace(/(cookie|set-cookie|authorization)\s*:\s*[^\r\n]+/gi, '$1: [REDACTED]')
    .replace(/<untrusted_project_data>[\s\S]*?<\/untrusted_project_data>/gi, '[REDACTED_PROJECT_CONTEXT]')
    .replace(/\s+/g, ' ')
    .trim();
  return text.slice(0, maxLen);
}

function parseRetryAfterHeader(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value) && value >= 0) {
    return Math.min(Math.round(value * 1000), MAX_RETRY_AFTER_MS);
  }
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  const seconds = Number(trimmed);
  if (Number.isFinite(seconds) && seconds >= 0) {
    return Math.min(Math.round(seconds * 1000), MAX_RETRY_AFTER_MS);
  }
  const dateMs = Date.parse(trimmed);
  if (!Number.isNaN(dateMs)) {
    return Math.min(Math.max(0, dateMs - Date.now()), MAX_RETRY_AFTER_MS);
  }
  return null;
}

function extractRetryAfterMs(err: unknown): number | null {
  if (!err || typeof err !== 'object') return null;
  const obj = err as Record<string, unknown>;
  const direct = parseRetryAfterHeader(obj.retryAfter ?? obj['retry-after']);
  if (direct !== null) return direct;

  const headers = (obj.headers ?? (obj.response as Record<string, unknown> | undefined)?.headers) as
    | { get?: (k: string) => string | null }
    | Record<string, unknown>
    | undefined;
  if (headers && typeof headers === 'object') {
    if (typeof (headers as { get?: unknown }).get === 'function') {
      const hVal = (headers as { get: (k: string) => string | null }).get('retry-after');
      const parsed = parseRetryAfterHeader(hVal);
      if (parsed !== null) return parsed;
    } else {
      const rec = headers as Record<string, unknown>;
      const parsed = parseRetryAfterHeader(rec['retry-after'] ?? rec['Retry-After']);
      if (parsed !== null) return parsed;
    }
  }

  const msg = err instanceof Error ? err.message : String(err);
  const match = msg.match(/retry[-_\s]?after[:\s]+(\d+(?:\.\d+)?)\s*(s|sec|seconds|ms)?/i);
  if (match) {
    const n = Number(match[1]);
    if (Number.isFinite(n) && n >= 0) {
      const unit = (match[2] || 's').toLowerCase();
      return Math.min(Math.round(unit === 'ms' ? n : n * 1000), MAX_RETRY_AFTER_MS);
    }
  }
  return null;
}

function extractStatusCode(err: unknown): number | null {
  if (err && typeof err === 'object') {
    const obj = err as Record<string, unknown>;
    const raw = obj.status ?? obj.statusCode ?? (obj.response as Record<string, unknown> | undefined)?.status;
    if (typeof raw === 'number' && raw >= 100 && raw <= 599) return raw;
  }
  const msg = err instanceof Error ? err.message : String(err);
  const match = msg.match(/\b(400|401|403|404|408|409|422|429|500|502|503|504)\b/);
  return match ? Number(match[1]) : null;
}

export function classifyProviderError(err: unknown): ClassifiedProviderError {
  const rawMsg = err instanceof Error ? err.message : String(err ?? 'Unknown provider error');
  const safeMessage = redactProviderText(rawMsg) || 'Provider request failed.';
  const statusCode = extractStatusCode(err);
  const retryAfterMs = extractRetryAfterMs(err);

  if (/abort(ed|error)?|cancelled by caller/i.test(rawMsg) && !/timed?\s*out/i.test(rawMsg)) {
    return { category: 'cancelled', retryable: false, statusCode, retryAfterMs: null, safeMessage };
  }
  if (/GEMINI_API_KEY.*not configured|missing.*api.?key|api key is not configured/i.test(rawMsg)) {
    return { category: 'config_missing', retryable: false, statusCode, retryAfterMs: null, safeMessage };
  }
  if (statusCode === 401 || /API_KEY_INVALID|UNAUTHENTICATED|invalid api key|unauthorized/i.test(rawMsg)) {
    return { category: 'auth_error', retryable: false, statusCode: statusCode ?? 401, retryAfterMs: null, safeMessage };
  }
  if (statusCode === 403 || /PERMISSION_DENIED|forbidden|access denied/i.test(rawMsg)) {
    return { category: 'permission_denied', retryable: false, statusCode: statusCode ?? 403, retryAfterMs: null, safeMessage };
  }
  if (statusCode === 400 || statusCode === 422 || statusCode === 404 || /INVALID_ARGUMENT|NOT_FOUND|schema mismatch/i.test(rawMsg)) {
    return { category: 'validation_error', retryable: false, statusCode, retryAfterMs: null, safeMessage };
  }
  if (statusCode === 429 || /RESOURCE_EXHAUSTED|quota|rate[-_\s]?limit|too many requests/i.test(rawMsg)) {
    return { category: 'rate_limited', retryable: true, statusCode: statusCode ?? 429, retryAfterMs, safeMessage };
  }
  if (statusCode === 408 || /timed?\s*out|timeout|DEADLINE_EXCEEDED|ETIMEDOUT/i.test(rawMsg)) {
    return { category: 'timeout', retryable: true, statusCode: statusCode ?? 408, retryAfterMs, safeMessage };
  }
  if (statusCode === 503 || /service_unavailable|UNAVAILABLE|high demand|overloaded/i.test(rawMsg)) {
    return { category: 'temporarily_unavailable', retryable: true, statusCode: statusCode ?? 503, retryAfterMs, safeMessage };
  }
  if (
    statusCode === 500 ||
    statusCode === 502 ||
    statusCode === 504 ||
    /ECONNRESET|ECONNREFUSED|EAI_AGAIN|socket hang up|network error|fetch failed/i.test(rawMsg)
  ) {
    return { category: 'upstream_error', retryable: true, statusCode, retryAfterMs, safeMessage };
  }
  return { category: 'unknown', retryable: false, statusCode, retryAfterMs: null, safeMessage };
}

export function computeBackoffDelayMs(params: {
  attempt: number;
  baseMs?: number;
  maxMs?: number;
  retryAfterMs?: number | null;
  jitterRatio?: number;
  randomFn?: () => number;
}): number {
  const baseMs = params.baseMs ?? 600;
  const maxMs = params.maxMs ?? MAX_RETRY_AFTER_MS;
  const jitterRatio = params.jitterRatio ?? 0.25;
  const rand = params.randomFn ? params.randomFn() : Math.random();

  if (typeof params.retryAfterMs === 'number' && params.retryAfterMs > 0) {
    const jitter = Math.round(params.retryAfterMs * jitterRatio * rand);
    return Math.min(params.retryAfterMs + jitter, maxMs);
  }
  const exp = Math.min(baseMs * Math.pow(2, Math.max(0, params.attempt)), maxMs);
  const jitter = Math.round(exp * jitterRatio * rand);
  return Math.min(exp + jitter, maxMs);
}

function readTelemetryStore(): ProviderCallTelemetryRecord[] {
  try {
    if (!fs.existsSync(TELEMETRY_PATH)) return [];
    const parsed = JSON.parse(fs.readFileSync(TELEMETRY_PATH, 'utf-8')) as unknown;
    return Array.isArray(parsed) ? (parsed as ProviderCallTelemetryRecord[]).slice(0, MAX_RECORDS) : [];
  } catch {
    return [];
  }
}

function writeTelemetryStore(records: ProviderCallTelemetryRecord[]): void {
  try {
    fs.mkdirSync(CACHE_DIR, { recursive: true });
    const tmp = `${TELEMETRY_PATH}.tmp.${process.pid}.${crypto.randomBytes(2).toString('hex')}`;
    fs.writeFileSync(tmp, JSON.stringify(records.slice(0, MAX_RECORDS), null, 2), 'utf-8');
    fs.renameSync(tmp, TELEMETRY_PATH);
  } catch {
    // non-fatal observability write
  }
}

export function recordProviderCallTelemetry(
  record: Omit<ProviderCallTelemetryRecord, 'id' | 'atIso'>
): ProviderCallTelemetryRecord {
  const entry: ProviderCallTelemetryRecord = {
    id: `prv-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
    atIso: new Date().toISOString(),
    provider: record.provider,
    model: record.model,
    operation: record.operation,
    durationMs: Math.max(0, Math.round(record.durationMs)),
    retryCount: Math.max(0, Math.round(record.retryCount)),
    status: record.status,
    category: record.category,
    statusCode: record.statusCode,
    safeError: record.safeError ? redactProviderText(record.safeError) : null,
  };
  const existing = readTelemetryStore();
  writeTelemetryStore([entry, ...existing].slice(0, MAX_RECORDS));
  return entry;
}

export class ResilientProviderError extends Error {
  readonly classified: ClassifiedProviderError;
  readonly retryCount: number;
  readonly provider: string;
  readonly model: string;

  constructor(classified: ClassifiedProviderError, meta: { retryCount: number; provider: string; model: string }) {
    super(classified.safeMessage);
    this.name = 'ResilientProviderError';
    this.classified = classified;
    this.retryCount = meta.retryCount;
    this.provider = meta.provider;
    this.model = meta.model;
  }
}

function sleepWithAbort(ms: number, signal?: AbortSignal): Promise<void> {
  if (ms <= 0) return Promise.resolve();
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new Error('Cancelled by caller.'));
      return;
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(new Error('Cancelled by caller.'));
    };
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

export async function executeWithProviderResilience<T>(params: {
  provider: string;
  model: string;
  operation: string;
  fn: (ctx: { attempt: number; signal: AbortSignal }) => Promise<T>;
  maxRetries?: number;
  timeoutMs?: number;
  baseBackoffMs?: number;
  signal?: AbortSignal;
  recordTelemetry?: boolean;
  sleepFn?: (ms: number, signal?: AbortSignal) => Promise<void>;
  randomFn?: () => number;
}): Promise<{ value: T; retryCount: number; durationMs: number }> {
  const maxRetries = Math.max(0, Math.min(params.maxRetries ?? 2, 4));
  const timeoutMs = Math.max(100, params.timeoutMs ?? 25_000);
  const sleeper = params.sleepFn ?? sleepWithAbort;
  const startedAt = Date.now();
  let lastClassified: ClassifiedProviderError | null = null;
  let retriesUsed = 0;

  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    if (params.signal?.aborted) {
      const cancelled: ClassifiedProviderError = {
        category: 'cancelled',
        retryable: false,
        statusCode: null,
        retryAfterMs: null,
        safeMessage: 'Request cancelled by caller.',
      };
      if (params.recordTelemetry !== false) {
        recordProviderCallTelemetry({
          provider: params.provider,
          model: params.model,
          operation: params.operation,
          durationMs: Date.now() - startedAt,
          retryCount: retriesUsed,
          status: 'cancelled',
          category: 'cancelled',
          statusCode: null,
          safeError: cancelled.safeMessage,
        });
      }
      throw new ResilientProviderError(cancelled, {
        retryCount: retriesUsed,
        provider: params.provider,
        model: params.model,
      });
    }

    const controller = new AbortController();
    const onOuterAbort = () => controller.abort();
    params.signal?.addEventListener('abort', onOuterAbort, { once: true });
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, timeoutMs);

    try {
      const callPromise = params.fn({ attempt, signal: controller.signal });
      callPromise.catch(() => {});
      const value = await new Promise<T>((resolve, reject) => {
        const onAbort = () => {
          reject(
            timedOut
              ? new Error(`${params.model} ${params.operation} timed out after ${timeoutMs}ms`)
              : new Error('Cancelled by caller.')
          );
        };
        if (controller.signal.aborted) {
          onAbort();
          return;
        }
        controller.signal.addEventListener('abort', onAbort, { once: true });
        callPromise.then(
          (res) => {
            controller.signal.removeEventListener('abort', onAbort);
            resolve(res);
          },
          (err) => {
            controller.signal.removeEventListener('abort', onAbort);
            reject(err);
          }
        );
      });

      const durationMs = Date.now() - startedAt;
      if (params.recordTelemetry !== false) {
        recordProviderCallTelemetry({
          provider: params.provider,
          model: params.model,
          operation: params.operation,
          durationMs,
          retryCount: retriesUsed,
          status: 'succeeded',
          category: null,
          statusCode: 200,
          safeError: null,
        });
      }
      return { value, retryCount: retriesUsed, durationMs };
    } catch (err) {
      const classified = classifyProviderError(err);
      lastClassified = classified;
      if (classified.category === 'cancelled') {
        if (params.recordTelemetry !== false) {
          recordProviderCallTelemetry({
            provider: params.provider,
            model: params.model,
            operation: params.operation,
            durationMs: Date.now() - startedAt,
            retryCount: retriesUsed,
            status: 'cancelled',
            category: 'cancelled',
            statusCode: null,
            safeError: classified.safeMessage,
          });
        }
        throw new ResilientProviderError(classified, {
          retryCount: retriesUsed,
          provider: params.provider,
          model: params.model,
        });
      }

      if (!classified.retryable || attempt >= maxRetries) {
        if (params.recordTelemetry !== false) {
          recordProviderCallTelemetry({
            provider: params.provider,
            model: params.model,
            operation: params.operation,
            durationMs: Date.now() - startedAt,
            retryCount: retriesUsed,
            status: 'failed',
            category: classified.category,
            statusCode: classified.statusCode,
            safeError: classified.safeMessage,
          });
        }
        throw new ResilientProviderError(classified, {
          retryCount: retriesUsed,
          provider: params.provider,
          model: params.model,
        });
      }

      retriesUsed += 1;
      const delayMs = computeBackoffDelayMs({
        attempt,
        baseMs: params.baseBackoffMs ?? 600,
        retryAfterMs: classified.retryAfterMs,
        randomFn: params.randomFn,
      });
      await sleeper(delayMs, params.signal);
    } finally {
      clearTimeout(timer);
      params.signal?.removeEventListener('abort', onOuterAbort);
    }
  }

  const fallback = lastClassified ?? classifyProviderError('Provider call exhausted retries.');
  throw new ResilientProviderError(fallback, {
    retryCount: retriesUsed,
    provider: params.provider,
    model: params.model,
  });
}

export function getProviderResilienceSnapshot(options?: {
  provider?: string;
  configured?: boolean;
}): ProviderResilienceSnapshot {
  const provider = options?.provider ?? 'gemini';
  const rawKey = (process.env.GEMINI_API_KEY || '').trim();
  const configured = options?.configured ?? Boolean(rawKey && rawKey !== 'MY_GEMINI_API_KEY');
  const records = readTelemetryStore();

  const recentSucceeded = records.filter((r) => r.status === 'succeeded').length;
  const recentFailed = records.filter((r) => r.status === 'failed').length;
  const recentCancelled = records.filter((r) => r.status === 'cancelled').length;
  const totalRetries = records.reduce((acc, r) => acc + r.retryCount, 0);

  const failureCategoryCounts: Partial<Record<ProviderFailureCategory, number>> = {};
  for (const r of records) {
    if (r.status === 'failed' && r.category) {
      failureCategoryCounts[r.category] = (failureCategoryCounts[r.category] ?? 0) + 1;
    }
  }

  const lastSuccess = records.find((r) => r.status === 'succeeded') ?? null;
  const lastFailure = records.find((r) => r.status === 'failed') ?? null;
  const latest = records[0] ?? null;

  let availability: ProviderAvailabilityState = 'connected';
  if (!configured) {
    availability = 'config_required';
  } else if (latest && latest.status === 'failed') {
    if (latest.category === 'rate_limited') availability = 'rate_limited';
    else if (latest.category === 'timeout') availability = 'timeout';
    else if (latest.category === 'temporarily_unavailable' || latest.category === 'upstream_error') {
      availability = 'degraded';
    } else if (latest.category === 'auth_error' || latest.category === 'permission_denied' || latest.category === 'config_missing') {
      availability = 'unavailable';
    } else {
      availability = 'degraded';
    }
  }

  return {
    provider,
    configured,
    availability,
    lastCheckedIso: new Date().toISOString(),
    lastSuccessIso: lastSuccess?.atIso ?? null,
    lastFailureIso: lastFailure?.atIso ?? null,
    lastFailureCategory: lastFailure?.category ?? null,
    lastFailureMessage: lastFailure?.safeError ?? null,
    totalRecordedCalls: records.length,
    recentSucceeded,
    recentFailed,
    recentCancelled,
    totalRetries,
    failureCategoryCounts,
    recentCalls: records.slice(0, 12),
  };
}
