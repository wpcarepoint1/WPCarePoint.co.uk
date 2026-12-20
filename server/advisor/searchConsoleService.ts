import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type {
  GscDateRangeSummary,
  GscMetricRow,
  GscPerformanceSnapshot,
  GoogleSearchConsoleState,
} from '../../src/types/aiAdvisor.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const CACHE_DIR = path.resolve(__dirname, '../.cache');
const GSC_HISTORY_FILE = path.join(CACHE_DIR, 'gsc-history.json');
const MAX_GSC_HISTORY = 20;
const GSC_SCOPE = 'https://www.googleapis.com/auth/webmasters.readonly';
const GSC_TOKEN_URL = 'https://oauth2.googleapis.com/token';
const GSC_REQUEST_TIMEOUT_MS = 12_000;

interface PersistedGscStore {
  history: GscPerformanceSnapshot[];
  lastError: string | null;
}

interface GscServiceAccountJson {
  client_email: string;
  private_key: string;
  token_uri?: string;
}

function readGscStore(): PersistedGscStore {
  try {
    if (!fs.existsSync(GSC_HISTORY_FILE)) {
      return { history: [], lastError: null };
    }
    const raw = fs.readFileSync(GSC_HISTORY_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<PersistedGscStore>;
    return {
      history: Array.isArray(parsed.history) ? parsed.history.slice(0, MAX_GSC_HISTORY) : [],
      lastError: typeof parsed.lastError === 'string' ? parsed.lastError : null,
    };
  } catch {
    return { history: [], lastError: null };
  }
}

function writeGscStore(store: PersistedGscStore): void {
  if (!fs.existsSync(CACHE_DIR)) {
    fs.mkdirSync(CACHE_DIR, { recursive: true, mode: 0o700 });
  }
  const tmpPath = `${GSC_HISTORY_FILE}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(
    tmpPath,
    JSON.stringify(
      {
        history: store.history.slice(0, MAX_GSC_HISTORY),
        lastError: store.lastError,
      },
      null,
      2
    ),
    { encoding: 'utf8', mode: 0o600 }
  );
  fs.renameSync(tmpPath, GSC_HISTORY_FILE);
}

function getGscConfig(): {
  siteUrl: string | null;
  authMethod: 'service_account' | 'access_token' | 'none';
  serviceAccount: GscServiceAccountJson | null;
  accessToken: string | null;
  configError: string | null;
} {
  const rawSiteUrl = (process.env.GSC_SITE_URL || '').trim();
  const rawSa = (process.env.GSC_SERVICE_ACCOUNT_JSON || '').trim();
  const rawToken = (process.env.GSC_ACCESS_TOKEN || '').trim();

  if (!rawSiteUrl) {
    return {
      siteUrl: null,
      authMethod: 'none',
      serviceAccount: null,
      accessToken: null,
      configError: null,
    };
  }

  if (rawSa) {
    try {
      const parsed = JSON.parse(rawSa) as Partial<GscServiceAccountJson>;
      if (!parsed.client_email || !parsed.private_key) {
        return {
          siteUrl: rawSiteUrl,
          authMethod: 'service_account',
          serviceAccount: null,
          accessToken: null,
          configError:
            'GSC_SERVICE_ACCOUNT_JSON is missing client_email or private_key.',
        };
      }
      return {
        siteUrl: rawSiteUrl,
        authMethod: 'service_account',
        serviceAccount: {
          client_email: parsed.client_email,
          private_key: parsed.private_key.replace(/\\n/g, '\n'),
          token_uri:
            typeof parsed.token_uri === 'string' && parsed.token_uri.startsWith('https://')
              ? parsed.token_uri
              : GSC_TOKEN_URL,
        },
        accessToken: null,
        configError: null,
      };
    } catch {
      return {
        siteUrl: rawSiteUrl,
        authMethod: 'service_account',
        serviceAccount: null,
        accessToken: null,
        configError: 'GSC_SERVICE_ACCOUNT_JSON is not valid JSON.',
      };
    }
  }

  if (rawToken) {
    return {
      siteUrl: rawSiteUrl,
      authMethod: 'access_token',
      serviceAccount: null,
      accessToken: rawToken,
      configError: null,
    };
  }

  return {
    siteUrl: rawSiteUrl,
    authMethod: 'none',
    serviceAccount: null,
    accessToken: null,
    configError:
      'GSC_SITE_URL is set, but neither GSC_SERVICE_ACCOUNT_JSON nor GSC_ACCESS_TOKEN is configured.',
  };
}

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function sanitizeErrorMessage(msg: string): string {
  // Never leak private keys, bearer tokens, or raw JSON secrets.
  return msg
    .replace(/-----BEGIN[^-]+-----END[^-]+-----/gs, '[REDACTED_KEY]')
    .replace(/ya29\.[A-Za-z0-9\-._]+/g, '[REDACTED_TOKEN]')
    .replace(/Bearer\s+[A-Za-z0-9\-._]+/gi, 'Bearer [REDACTED]')
    .slice(0, 320);
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs = GSC_REQUEST_TIMEOUT_MS
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function getBearerAccessToken(
  cfg: ReturnType<typeof getGscConfig>
): Promise<string> {
  if (cfg.accessToken) return cfg.accessToken;
  if (!cfg.serviceAccount) {
    throw new Error('No Google Search Console credentials are configured on the server.');
  }

  const nowSec = Math.floor(Date.now() / 1000);
  const tokenUri = cfg.serviceAccount.token_uri || GSC_TOKEN_URL;
  const header = base64UrlEncode(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claim = base64UrlEncode(
    JSON.stringify({
      iss: cfg.serviceAccount.client_email,
      scope: GSC_SCOPE,
      aud: tokenUri,
      iat: nowSec,
      exp: nowSec + 3600,
    })
  );
  const signingInput = `${header}.${claim}`;
  const signer = crypto.createSign('RSA-SHA256');
  signer.update(signingInput);
  signer.end();
  const signature = base64UrlEncode(signer.sign(cfg.serviceAccount.private_key));
  const assertion = `${signingInput}.${signature}`;

  const body = new URLSearchParams({
    grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
    assertion,
  });

  const resp = await fetchWithTimeout(tokenUri, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  });

  if (!resp.ok) {
    const errText = await resp.text().catch(() => '');
    throw new Error(
      `GSC token exchange failed (HTTP ${resp.status}): ${sanitizeErrorMessage(errText)}`
    );
  }

  const data = (await resp.json()) as { access_token?: string };
  if (!data.access_token) {
    throw new Error('GSC token response did not contain an access_token.');
  }
  return data.access_token;
}

function formatDateYmd(date: Date): string {
  return date.toISOString().slice(0, 10);
}

interface SearchAnalyticsApiResponse {
  rows?: Array<{
    keys?: string[];
    clicks?: number;
    impressions?: number;
    ctr?: number;
    position?: number;
  }>;
}

async function querySearchAnalytics(
  siteUrl: string,
  accessToken: string,
  payload: Record<string, unknown>
): Promise<SearchAnalyticsApiResponse> {
  const endpoint = `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(
    siteUrl
  )}/searchAnalytics/query`;
  const resp = await fetchWithTimeout(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });
  if (!resp.ok) {
    const errText = await resp.text().catch(() => '');
    throw new Error(
      `Search Console API error (HTTP ${resp.status}): ${sanitizeErrorMessage(errText)}`
    );
  }
  return (await resp.json()) as SearchAnalyticsApiResponse;
}

function toSummary(
  startDate: string,
  endDate: string,
  resp: SearchAnalyticsApiResponse
): GscDateRangeSummary {
  const row = resp.rows?.[0];
  return {
    startDate,
    endDate,
    clicks: typeof row?.clicks === 'number' ? Math.round(row.clicks) : 0,
    impressions: typeof row?.impressions === 'number' ? Math.round(row.impressions) : 0,
    ctr: typeof row?.ctr === 'number' ? Number((row.ctr * 100).toFixed(2)) : 0,
    position: typeof row?.position === 'number' ? Number(row.position.toFixed(1)) : 0,
  };
}

function toMetricRows(resp: SearchAnalyticsApiResponse): GscMetricRow[] {
  return (resp.rows || []).slice(0, 15).map((r) => ({
    key: r.keys?.[0] || '(unknown)',
    clicks: typeof r.clicks === 'number' ? Math.round(r.clicks) : 0,
    impressions: typeof r.impressions === 'number' ? Math.round(r.impressions) : 0,
    ctr: typeof r.ctr === 'number' ? Number((r.ctr * 100).toFixed(2)) : 0,
    position: typeof r.position === 'number' ? Number(r.position.toFixed(1)) : 0,
  }));
}

export function getSearchConsoleState(): GoogleSearchConsoleState {
  const cfg = getGscConfig();
  const persisted = readGscStore();
  const latestSnapshot = persisted.history[0] || null;
  const setupHint =
    'Set server-side env vars GSC_SITE_URL plus either GSC_SERVICE_ACCOUNT_JSON (read-only Search Console access) or GSC_ACCESS_TOKEN in your runtime environment. Secrets never leave the server.';

  if (cfg.authMethod === 'none' && !cfg.configError) {
    return {
      status: 'not_configured',
      siteUrl: null,
      authMethod: 'none',
      lastSyncedAtIso: latestSnapshot?.syncedAtIso || null,
      errorMessage: null,
      setupHint,
      latestSnapshot,
      history: persisted.history,
    };
  }

  if (cfg.configError) {
    return {
      status: 'error',
      siteUrl: cfg.siteUrl,
      authMethod: cfg.authMethod,
      lastSyncedAtIso: latestSnapshot?.syncedAtIso || null,
      errorMessage: cfg.configError,
      setupHint,
      latestSnapshot,
      history: persisted.history,
    };
  }

  if (persisted.lastError) {
    return {
      status: 'error',
      siteUrl: cfg.siteUrl,
      authMethod: cfg.authMethod,
      lastSyncedAtIso: latestSnapshot?.syncedAtIso || null,
      errorMessage: persisted.lastError,
      setupHint,
      latestSnapshot,
      history: persisted.history,
    };
  }

  return {
    status: 'connected',
    siteUrl: cfg.siteUrl,
    authMethod: cfg.authMethod,
    lastSyncedAtIso: latestSnapshot?.syncedAtIso || null,
    errorMessage: null,
    setupHint,
    latestSnapshot,
    history: persisted.history,
  };
}

export async function syncSearchConsoleMetrics(options?: {
  days?: number;
}): Promise<{
  synced: boolean;
  message: string;
  state: GoogleSearchConsoleState;
}> {
  const cfg = getGscConfig();
  const persisted = readGscStore();

  if (cfg.authMethod === 'none' || !cfg.siteUrl || cfg.configError) {
    return {
      synced: false,
      message:
        cfg.configError ||
        'Google Search Console is not configured on this server. No metrics were fabricated.',
      state: getSearchConsoleState(),
    };
  }

  const days = Math.min(90, Math.max(7, Math.round(Number(options?.days) || 28)));
  // GSC data typically lags by ~2-3 days
  const now = new Date();
  const endDateObj = new Date(now.getTime() - 2 * 86_400_000);
  const startDateObj = new Date(endDateObj.getTime() - (days - 1) * 86_400_000);
  const prevEndObj = new Date(startDateObj.getTime() - 86_400_000);
  const prevStartObj = new Date(prevEndObj.getTime() - (days - 1) * 86_400_000);

  const startDate = formatDateYmd(startDateObj);
  const endDate = formatDateYmd(endDateObj);
  const prevStart = formatDateYmd(prevStartObj);
  const prevEnd = formatDateYmd(prevEndObj);

  try {
    const token = await getBearerAccessToken(cfg);
    const [curTotals, prevTotals, topQueriesResp, topPagesResp] = await Promise.all([
      querySearchAnalytics(cfg.siteUrl, token, {
        startDate,
        endDate,
        dataState: 'final',
      }),
      querySearchAnalytics(cfg.siteUrl, token, {
        startDate: prevStart,
        endDate: prevEnd,
        dataState: 'final',
      }),
      querySearchAnalytics(cfg.siteUrl, token, {
        startDate,
        endDate,
        dimensions: ['query'],
        rowLimit: 15,
        dataState: 'final',
      }),
      querySearchAnalytics(cfg.siteUrl, token, {
        startDate,
        endDate,
        dimensions: ['page'],
        rowLimit: 15,
        dataState: 'final',
      }),
    ]);

    const snapshot: GscPerformanceSnapshot = {
      syncedAtIso: new Date().toISOString(),
      siteUrl: cfg.siteUrl,
      currentRange: toSummary(startDate, endDate, curTotals),
      previousRange: toSummary(prevStart, prevEnd, prevTotals),
      topQueries: toMetricRows(topQueriesResp),
      topPages: toMetricRows(topPagesResp),
    };

    persisted.history = [snapshot, ...persisted.history].slice(0, MAX_GSC_HISTORY);
    persisted.lastError = null;
    writeGscStore(persisted);

    return {
      synced: true,
      message: `Synced ${days}-day Search Console snapshot (${startDate} to ${endDate}).`,
      state: getSearchConsoleState(),
    };
  } catch (err) {
    const safeErr = sanitizeErrorMessage(
      err instanceof Error ? err.message : String(err)
    );
    persisted.lastError = safeErr;
    writeGscStore(persisted);
    return {
      synced: false,
      message: safeErr,
      state: getSearchConsoleState(),
    };
  }
}
