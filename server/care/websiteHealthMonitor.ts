import crypto from 'node:crypto';
import dns from 'node:dns';
import net from 'node:net';
import tls from 'node:tls';
import { performance } from 'node:perf_hooks';
import {
  isPrivateOrReservedIp,
  validateAndNormalizeAuditUrl,
} from '../audit/cwvSeoAudit.ts';
import type {
  CareCheckErrorClassification,
  CareHealthStatus,
  CareMonitoringCheckRecord,
  CareRedirectHop,
  CareWebsiteDoc,
} from '../../src/types/careOperations.ts';

const MAX_REDIRECTS = 3;
const CHECK_TIMEOUT_MS = 8_000;
const TLS_TIMEOUT_MS = 5_000;
const MAX_BODY_BYTES = 128 * 1024;
const RATE_LIMIT_WINDOW_MS = 60_000;
const MAX_CHECKS_PER_SITE_PER_MIN = 3;
const MAX_CHECKS_PER_ACTOR_PER_MIN = 12;

const siteRateBuckets = new Map<string, number[]>();
const actorRateBuckets = new Map<string, number[]>();

function checkRateLimit(bucket: Map<string, number[]>, key: string, max: number): boolean {
  const now = Date.now();
  const recent = (bucket.get(key) || []).filter((ts) => now - ts < RATE_LIMIT_WINDOW_MS);
  if (recent.length >= max) {
    bucket.set(key, recent);
    return false;
  }
  recent.push(now);
  bucket.set(key, recent);
  return true;
}

export function enforceCareCheckRateLimit(websiteId: string, actorKey: string): void {
  if (!checkRateLimit(siteRateBuckets, websiteId, MAX_CHECKS_PER_SITE_PER_MIN)) {
    throw new Error('RATE_LIMITED: This website was checked recently. Please wait a minute before checking again.');
  }
  if (!checkRateLimit(actorRateBuckets, actorKey, MAX_CHECKS_PER_ACTOR_PER_MIN)) {
    throw new Error('RATE_LIMITED: Too many health checks requested in a short period. Please slow down.');
  }
}

async function resolveAndAssertPublicIp(hostname: string): Promise<string> {
  if (net.isIP(hostname) !== 0) {
    throw new Error('PRIVATE_BLOCKED: Direct IP targets are not permitted.');
  }
  let records: dns.LookupAddress[];
  try {
    records = await dns.promises.lookup(hostname, { all: true, verbatim: true });
  } catch {
    throw new Error('DNS_ERROR: Unable to resolve public DNS for this domain.');
  }
  if (!records.length) {
    throw new Error('DNS_ERROR: Domain did not resolve to any IP address.');
  }
  for (const record of records) {
    if (isPrivateOrReservedIp(record.address)) {
      throw new Error('PRIVATE_BLOCKED: Target resolves to a restricted or non-public network address.');
    }
  }
  return records[0].address;
}

async function inspectTlsCertificate(
  hostname: string,
  pinnedIp: string
): Promise<{
  httpsAvailable: boolean;
  sslValid: boolean | null;
  sslExpiresAtIso: string | null;
  sslDaysRemaining: number | null;
  sslIssuer: string | null;
  note: string;
}> {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (result: {
      httpsAvailable: boolean;
      sslValid: boolean | null;
      sslExpiresAtIso: string | null;
      sslDaysRemaining: number | null;
      sslIssuer: string | null;
      note: string;
    }) => {
      if (settled) return;
      settled = true;
      resolve(result);
    };

    const socket = tls.connect(
      {
        host: pinnedIp,
        port: 443,
        servername: hostname,
        rejectUnauthorized: false, // Read-only inspection only to capture expiry/issuer details safely
        timeout: TLS_TIMEOUT_MS,
      },
      () => {
        try {
          const cert = socket.getPeerCertificate();
          const authorized = socket.authorized;
          socket.end();
          if (!cert || !cert.valid_to) {
            finish({
              httpsAvailable: true,
              sslValid: null,
              sslExpiresAtIso: null,
              sslDaysRemaining: null,
              sslIssuer: null,
              note: 'TLS handshake completed, certificate details unavailable.',
            });
            return;
          }
          const expMs = Date.parse(cert.valid_to);
          const hasExp = Number.isFinite(expMs);
          const daysRemaining = hasExp ? Math.floor((expMs - Date.now()) / 86_400_000) : null;
          const issuerName =
            typeof cert.issuer?.O === 'string'
              ? cert.issuer.O.slice(0, 80)
              : typeof cert.issuer?.CN === 'string'
                ? cert.issuer.CN.slice(0, 80)
                : null;
          const isValid = authorized && (daysRemaining === null || daysRemaining >= 0);
          finish({
            httpsAvailable: true,
            sslValid: isValid,
            sslExpiresAtIso: hasExp ? new Date(expMs).toISOString() : null,
            sslDaysRemaining: daysRemaining,
            sslIssuer: issuerName,
            note: isValid
              ? `TLS valid (${daysRemaining ?? '?'} days remaining).`
              : `TLS warning: ${authorized ? 'certificate expired' : 'untrusted or hostname mismatch'}.`,
          });
        } catch {
          socket.destroy();
          finish({
            httpsAvailable: false,
            sslValid: null,
            sslExpiresAtIso: null,
            sslDaysRemaining: null,
            sslIssuer: null,
            note: 'Unable to inspect TLS certificate details.',
          });
        }
      }
    );

    socket.setTimeout(TLS_TIMEOUT_MS, () => {
      socket.destroy();
      finish({
        httpsAvailable: false,
        sslValid: null,
        sslExpiresAtIso: null,
        sslDaysRemaining: null,
        sslIssuer: null,
        note: 'TLS check timed out.',
      });
    });

    socket.on('error', () => {
      socket.destroy();
      finish({
        httpsAvailable: false,
        sslValid: null,
        sslExpiresAtIso: null,
        sslDaysRemaining: null,
        sslIssuer: null,
        note: 'TLS connection unavailable from monitoring environment.',
      });
    });
  });
}

async function readBoundedBodySnippet(res: Response): Promise<string> {
  const reader = res.body?.getReader();
  if (!reader) return '';
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (total < MAX_BODY_BYTES) {
      const { value, done } = await reader.read();
      if (done || !value) break;
      const remaining = MAX_BODY_BYTES - total;
      const slice = value.byteLength > remaining ? value.subarray(0, remaining) : value;
      chunks.push(slice);
      total += slice.byteLength;
      if (total >= MAX_BODY_BYTES) {
        await reader.cancel().catch(() => {});
        break;
      }
    }
  } finally {
    reader.releaseLock();
  }
  const merged = new Uint8Array(total);
  let offset = 0;
  for (const c of chunks) {
    merged.set(c, offset);
    offset += c.byteLength;
  }
  return new TextDecoder('utf-8', { fatal: false }).decode(merged);
}

function classifyError(err: unknown): {
  classification: CareCheckErrorClassification;
  message: string;
} {
  const raw = err instanceof Error ? err.message : String(err || '');
  if (raw.startsWith('PRIVATE_BLOCKED:')) {
    return { classification: 'private_blocked', message: 'Blocked: target resolves to a private or restricted network address.' };
  }
  if (raw.startsWith('REDIRECT_BLOCKED:')) {
    return { classification: 'redirect_blocked', message: raw.replace('REDIRECT_BLOCKED:', '').trim() };
  }
  if (raw.startsWith('DNS_ERROR:')) {
    return { classification: 'dns_error', message: 'Monitoring could not resolve DNS for this domain. This does not confirm the website is offline.' };
  }
  if (raw.includes('AbortError') || /timeout|timed out/i.test(raw)) {
    return { classification: 'timeout', message: 'Health check timed out before a response arrived. This does not confirm the website is offline.' };
  }
  if (/certificate|tls|ssl/i.test(raw)) {
    return { classification: 'tls_error', message: 'TLS/SSL handshake could not be completed during monitoring.' };
  }
  return {
    classification: 'monitoring_unavailable',
    message: 'Monitoring request could not reach the target from this environment. This is NOT proof that the website is offline.',
  };
}

function extractTitle(html: string): string | null {
  const match = html.match(/<title[^>]*>([\s\S]{1,180}?)<\/title>/i);
  if (!match) return null;
  return match[1].replace(/\s+/g, ' ').replace(/[<>]/g, '').trim().slice(0, 120) || null;
}

export async function runSafeWebsiteHealthCheck(
  website: CareWebsiteDoc,
  actorKey: string
): Promise<CareMonitoringCheckRecord> {
  if (website.archived) {
    throw new Error('Cannot run health checks on an archived website.');
  }
  enforceCareCheckRateLimit(website.id, actorKey);

  const checkId = `chk-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`;
  const checkedAtIso = new Date().toISOString();
  const redirectChain: CareRedirectHop[] = [];
  let currentUrl: URL;

  try {
    currentUrl = validateAndNormalizeAuditUrl(website.url);
  } catch (err) {
    return {
      id: checkId,
      websiteId: website.id,
      clientId: website.clientId,
      checkedAtIso,
      category: 'availability_ssl_basic',
      result: 'Monitoring Unavailable',
      completionStatus: 'blocked',
      monitoringSource: 'read_only_http_tls_probe',
      statusCode: null,
      responseTimeMs: null,
      httpsAvailable: null,
      sslValid: null,
      sslExpiresAtIso: null,
      sslDaysRemaining: null,
      sslIssuer: null,
      redirectChain,
      finalUrl: null,
      accessibilityOk: null,
      titleSnippet: null,
      consistencyNote: err instanceof Error ? err.message : 'Website URL failed safety validation.',
      errorClassification: 'private_blocked',
      errorMessage: 'URL rejected by safe monitoring guardrails.',
    };
  }

  let tlsInfo: Awaited<ReturnType<typeof inspectTlsCertificate>> = {
    httpsAvailable: false,
    sslValid: null,
    sslExpiresAtIso: null,
    sslDaysRemaining: null,
    sslIssuer: null,
    note: 'Not checked.',
  };

  const startedAt = performance.now();
  try {
    let response: Response | null = null;
    for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
      const host = currentUrl.hostname.toLowerCase().replace(/\.$/, '');
      const pinnedIp = await resolveAndAssertPublicIp(host);

      if (hop === 0 && currentUrl.protocol === 'https:') {
        tlsInfo = await inspectTlsCertificate(host, pinnedIp);
      }

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), CHECK_TIMEOUT_MS);
      try {
        response = await fetch(currentUrl.toString(), {
          method: 'GET',
          redirect: 'manual',
          signal: controller.signal,
          headers: {
            'User-Agent': 'WPCarePoint-Operations-Monitor/1.0 (read-only health check)',
            Accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.5',
          },
        });
      } finally {
        clearTimeout(timer);
      }

      if (response.status >= 300 && response.status < 400) {
        const location = response.headers.get('location');
        await response.body?.cancel().catch(() => {});
        if (!location) break;
        if (hop >= MAX_REDIRECTS) {
          throw new Error(`REDIRECT_BLOCKED: Exceeded maximum redirect limit (${MAX_REDIRECTS}).`);
        }
        const nextUrlRaw = new URL(location, currentUrl).toString();
        const nextUrl = validateAndNormalizeAuditUrl(nextUrlRaw);
        redirectChain.push({
          fromUrl: currentUrl.toString(),
          toUrl: nextUrl.toString(),
          statusCode: response.status,
        });
        currentUrl = nextUrl;
        if (currentUrl.protocol === 'https:' && !tlsInfo.httpsAvailable) {
          const nextHost = currentUrl.hostname.toLowerCase().replace(/\.$/, '');
          const nextIp = await resolveAndAssertPublicIp(nextHost);
          tlsInfo = await inspectTlsCertificate(nextHost, nextIp);
        }
        continue;
      }
      break;
    }

    const elapsedMs = Math.max(1, Math.round(performance.now() - startedAt));
    if (!response) {
      throw new Error('No response received.');
    }

    const statusCode = response.status;
    const contentType = response.headers.get('content-type') || '';
    const isHtml = contentType.toLowerCase().includes('html');
    const bodySnippet = isHtml ? await readBoundedBodySnippet(response) : '';
    if (!isHtml) {
      await response.body?.cancel().catch(() => {});
    }

    const titleSnippet = isHtml ? extractTitle(bodySnippet) : null;
    const hasFatalWpMarker =
      /there has been a critical error on this website|error establishing a database connection/i.test(
        bodySnippet
      );
    const accessibilityOk = statusCode >= 200 && statusCode < 400 && !hasFatalWpMarker;

    let result: CareHealthStatus = 'Healthy';
    let errorClassification: CareCheckErrorClassification = 'none';
    let consistencyNote = `HTTP ${statusCode} in ${elapsedMs}ms.${titleSnippet ? ` Title: "${titleSnippet}".` : ''} ${tlsInfo.note}`;

    if (hasFatalWpMarker) {
      result = 'Critical';
      errorClassification = 'http_error';
      consistencyNote = 'WordPress critical/database error text detected in public HTML response.';
    } else if (statusCode >= 500) {
      result = 'Critical';
      errorClassification = 'http_error';
      consistencyNote = `Server error response (HTTP ${statusCode}) observed in ${elapsedMs}ms.`;
    } else if (statusCode >= 400) {
      result = 'Needs Attention';
      errorClassification = 'http_error';
      consistencyNote = `Client/HTTP error response (HTTP ${statusCode}) observed in ${elapsedMs}ms.`;
    } else if (tlsInfo.sslValid === false) {
      result = 'Needs Attention';
      errorClassification = 'tls_error';
      consistencyNote = `Page responded HTTP ${statusCode}, but TLS certificate needs attention. ${tlsInfo.note}`;
    } else if (tlsInfo.sslDaysRemaining !== null && tlsInfo.sslDaysRemaining <= 14) {
      result = 'Needs Attention';
      consistencyNote = `Page responded HTTP ${statusCode}, TLS certificate expires in ${tlsInfo.sslDaysRemaining} day(s).`;
    } else if (elapsedMs > 4000) {
      result = 'Needs Attention';
      consistencyNote = `Page responded HTTP ${statusCode}, slow response time (${elapsedMs}ms).`;
    }

    return {
      id: checkId,
      websiteId: website.id,
      clientId: website.clientId,
      checkedAtIso,
      category: 'availability_ssl_basic',
      result,
      completionStatus: 'completed',
      monitoringSource: 'read_only_http_tls_probe',
      statusCode,
      responseTimeMs: elapsedMs,
      httpsAvailable: currentUrl.protocol === 'https:' ? true : tlsInfo.httpsAvailable,
      sslValid: tlsInfo.sslValid,
      sslExpiresAtIso: tlsInfo.sslExpiresAtIso,
      sslDaysRemaining: tlsInfo.sslDaysRemaining,
      sslIssuer: tlsInfo.sslIssuer,
      redirectChain,
      finalUrl: currentUrl.toString(),
      accessibilityOk,
      titleSnippet,
      consistencyNote: consistencyNote.slice(0, 300),
      errorClassification,
      errorMessage: null,
    };
  } catch (err) {
    const elapsedMs = Math.max(1, Math.round(performance.now() - startedAt));
    const classified = classifyError(err);
    const blocked =
      classified.classification === 'private_blocked' ||
      classified.classification === 'redirect_blocked';
    return {
      id: checkId,
      websiteId: website.id,
      clientId: website.clientId,
      checkedAtIso,
      category: 'availability_ssl_basic',
      result: 'Monitoring Unavailable',
      completionStatus: blocked ? 'blocked' : 'unavailable',
      monitoringSource: 'read_only_http_tls_probe',
      statusCode: null,
      responseTimeMs: elapsedMs,
      httpsAvailable: tlsInfo.httpsAvailable || null,
      sslValid: tlsInfo.sslValid,
      sslExpiresAtIso: tlsInfo.sslExpiresAtIso,
      sslDaysRemaining: tlsInfo.sslDaysRemaining,
      sslIssuer: tlsInfo.sslIssuer,
      redirectChain,
      finalUrl: null,
      accessibilityOk: null,
      titleSnippet: null,
      consistencyNote: classified.message,
      errorClassification: classified.classification,
      errorMessage: classified.message,
    };
  }
}
