import express, { type NextFunction, type Request, type Response as ExpressResponse } from 'express';
import dns from 'node:dns';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';
import type {
  DnsDiagnostics,
  DomainDiagnosticReport,
  ExtractedWaybackContent,
  HttpDiagnostics,
  LossScenarioId,
  RdapDiagnostics,
  WaybackDiagnostics,
  WaybackSnapshot,
} from './src/types/recovery.ts';
import { initializeKnowledgeBase } from './server/carebot/knowledgeSync.ts';
import { registerCareBotRoutes } from './server/carebot/routes.ts';
import { createRateLimiter, getClientIp } from './server/carebot/security.ts';
import {
  changeClaimedAdminPassword,
  getAdminPasswordAuthStatus,
  loginWithAdminPassword,
  revokeAdminSessionToken,
  setupFirstRunAdminPassword,
  verifyAdminSessionToken,
} from './server/auth/adminPasswordAuth.ts';
import {
  createPublicServerBooking,
  deleteServerAppointment,
  deleteServerBlogArticle,
  deleteServerCarePlan,
  deleteServerClientLead,
  deleteServerFaqItem,
  deleteServerPageSeo,
  deleteServerPortfolioItem,
  deleteServerServiceTrack,
  getAdminWorkspaceSnapshot,
  getPublicBookingAvailabilityFromServer,
  getPublicCmsPayload,
  markServerAppointmentConverted,
  rescheduleServerAppointment,
  saveServerBlogArticle,
  saveServerBookingSchedule,
  saveServerCareBotConfig,
  saveServerCarePlan,
  saveServerClientLead,
  saveServerFaqItem,
  saveServerPageSeo,
  saveServerPortfolioItem,
  saveServerServiceTrack,
  saveServerSiteSettings,
  seedDefaultServerWorkspace,
  toggleServerManualSlotBlock,
  updateServerAppointment,
} from './server/admin/workspaceStore.ts';
import {
  runCwvSeoUrlAudit,
  verifyAdminBearerToken,
} from './server/audit/cwvSeoAudit.ts';
import { recordTelemetryBeacon } from './server/advisor/telemetryStore.ts';
import {
  approveAdvisorProposal,
  askAiAdvisorQuestion,
  dismissAdvisorProposal,
  ensureAdvisorBackgroundBootstrap,
  generateAdvisorWorkProposals,
  getAiAdvisorStoreSnapshot,
  runDailyAiAdvisorAudit,
  runLiveCompetitorTrackingScan,
  runUkKeywordLocalResearch,
  startDailyAdvisorScheduler,
  updateAdvisorProposal,
  updateAdvisorSettings,
} from './server/advisor/aiAdvisorEngine.ts';
import type { UkRegionFocus } from './src/types/aiAdvisor.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

function normalizeDomain(raw: string): string | null {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .split('/')[0]
    .split('?')[0]
    .split('#')[0]
    .replace(/:\d+$/, '');

  // Strict hostname validation to prevent SSRF or invalid lookups
  if (
    !cleaned ||
    cleaned.length > 253 ||
    !/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/.test(cleaned)
  ) {
    return null;
  }

  if (
    cleaned === 'localhost' ||
    cleaned.endsWith('.local') ||
    cleaned.endsWith('.internal')
  ) {
    return null;
  }

  return cleaned;
}

function formatWaybackTimestamp(ts: string): string {
  if (!/^\d{14}$/.test(ts)) return ts;
  const year = ts.slice(0, 4);
  const month = ts.slice(4, 6);
  const day = ts.slice(6, 8);
  return `${year}-${month}-${day}`;
}

function ipv4ToInt(ip: string): number {
  const parts = ip.split('.').map((part) => Number.parseInt(part, 10));
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
    return 0;
  }
  return (
    ((parts[0] << 24) >>> 0) +
    ((parts[1] << 16) >>> 0) +
    ((parts[2] << 8) >>> 0) +
    (parts[3] >>> 0)
  ) >>> 0;
}

function isPrivateOrReservedIp(rawIp: string): boolean {
  const ip = rawIp.trim().toLowerCase().replace(/^\[|\]$/g, '');
  const version = net.isIP(ip);
  if (!version) return true;

  if (version === 4) {
    const num = ipv4ToInt(ip);
    const inCidr = (base: string, maskBits: number) => {
      const mask = maskBits === 0 ? 0 : (~0 << (32 - maskBits)) >>> 0;
      return (num & mask) === (ipv4ToInt(base) & mask);
    };
    return (
      inCidr('0.0.0.0', 8) ||
      inCidr('10.0.0.0', 8) ||
      inCidr('100.64.0.0', 10) ||
      inCidr('127.0.0.0', 8) ||
      inCidr('169.254.0.0', 16) ||
      inCidr('172.16.0.0', 12) ||
      inCidr('192.0.0.0', 24) ||
      inCidr('192.0.2.0', 24) ||
      inCidr('192.168.0.0', 16) ||
      inCidr('198.18.0.0', 15) ||
      inCidr('198.51.100.0', 24) ||
      inCidr('203.0.113.0', 24) ||
      inCidr('224.0.0.0', 4) ||
      inCidr('240.0.0.0', 4)
    );
  }

  // IPv6 checks including mapped IPv4 (::ffff:a.b.c.d)
  if (ip.startsWith('::ffff:')) {
    const mapped = ip.slice('::ffff:'.length);
    if (net.isIP(mapped) === 4) {
      return isPrivateOrReservedIp(mapped);
    }
  }
  const bare = ip.split('%')[0];
  if (bare === '::' || bare === '::1') return true;
  if (bare.startsWith('fc') || bare.startsWith('fd')) return true;
  if (bare.startsWith('fe8') || bare.startsWith('fe9') || bare.startsWith('fea') || bare.startsWith('feb')) {
    return true;
  }
  if (bare.startsWith('ff') || bare.startsWith('2001:db8:')) return true;
  return false;
}

async function assertPublicHostname(hostname: string): Promise<void> {
  if (net.isIP(hostname) !== 0) {
    throw new Error('IP literal destinations are not permitted.');
  }
  const records = await dns.promises.lookup(hostname, { all: true, verbatim: true });
  if (!records.length) {
    throw new Error('Hostname could not be resolved to a public IP address.');
  }
  for (const record of records) {
    if (isPrivateOrReservedIp(record.address)) {
      throw new Error('Target domain resolves to a restricted or non-public IP address.');
    }
  }
}

async function fetchWithTimeout(
  url: string,
  timeoutMs = 7000,
  init: RequestInit = {}
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      ...init,
      signal: controller.signal,
      headers: {
        'User-Agent': 'SiteRecover-Diagnostic/1.0 (+https://archive.org)',
        ...(init.headers || {}),
      },
    });
  } finally {
    clearTimeout(timer);
  }
}

async function checkDns(domain: string): Promise<DnsDiagnostics> {
  const resolver = new dns.promises.Resolver();
  resolver.setServers(['1.1.1.1', '8.8.8.8']);

  try {
    const [aRes, aaaaRes, nsRes, mxRes, txtRes] = await Promise.allSettled([
      resolver.resolve4(domain),
      resolver.resolve6(domain),
      resolver.resolveNs(domain),
      resolver.resolveMx(domain),
      resolver.resolveTxt(domain),
    ]);

    const aRecords = aRes.status === 'fulfilled' ? aRes.value : [];
    const aaaaRecords = aaaaRes.status === 'fulfilled' ? aaaaRes.value : [];
    const nsRecords = nsRes.status === 'fulfilled' ? nsRes.value : [];
    const mxRecords = mxRes.status === 'fulfilled' ? mxRes.value : [];
    const txtRecords =
      txtRes.status === 'fulfilled'
        ? txtRes.value.map((chunks) => chunks.join(''))
        : [];

    const hasAny =
      aRecords.length > 0 ||
      aaaaRecords.length > 0 ||
      nsRecords.length > 0 ||
      mxRecords.length > 0;

    if (!hasAny) {
      const firstErr = [aRes, nsRes]
        .find((r) => r.status === 'rejected') as PromiseRejectedResult | undefined;
      const errCode = (firstErr?.reason as NodeJS.ErrnoException | undefined)?.code;
      return {
        status: errCode === 'ENOTFOUND' || errCode === 'ENODATA' ? 'nxdomain' : 'error',
        aRecords: [],
        aaaaRecords: [],
        nsRecords: [],
        mxRecords: [],
        txtRecords: [],
        error: errCode ? `DNS lookup returned ${errCode}` : 'No active DNS records found',
      };
    }

    return {
      status: 'resolved',
      aRecords,
      aaaaRecords,
      nsRecords,
      mxRecords: mxRecords.sort((a, b) => a.priority - b.priority),
      txtRecords,
    };
  } catch (err) {
    return {
      status: 'error',
      aRecords: [],
      aaaaRecords: [],
      nsRecords: [],
      mxRecords: [],
      txtRecords: [],
      error: err instanceof Error ? err.message : 'DNS lookup failed',
    };
  }
}

interface RdapEntity {
  roles?: string[];
  vcardArray?: [string, Array<[string, Record<string, unknown>, string, string]>];
}

interface RdapEvent {
  eventAction?: string;
  eventDate?: string;
}

interface RdapPayload {
  ldhName?: string;
  status?: string[];
  events?: RdapEvent[];
  nameservers?: Array<{ ldhName?: string }>;
  entities?: RdapEntity[];
}

function extractRegistrar(entities?: RdapEntity[]): string | undefined {
  if (!entities) return undefined;
  const registrar = entities.find((e) => e.roles?.includes('registrar'));
  if (!registrar?.vcardArray?.[1]) return undefined;
  const fnEntry = registrar.vcardArray[1].find((item) => item[0] === 'fn');
  return typeof fnEntry?.[3] === 'string' ? fnEntry[3] : undefined;
}

async function checkRdap(domain: string): Promise<RdapDiagnostics> {
  const isUk = domain.endsWith('.uk');
  const rdapUrl = isUk
    ? `https://rdap.nominet.uk/uk/domain/${encodeURIComponent(domain)}`
    : `https://rdap.org/domain/${encodeURIComponent(domain)}`;

  try {
    const response = await fetchWithTimeout(rdapUrl, 7000, {
      headers: { Accept: 'application/rdap+json, application/json' },
    });

    if (response.status === 404) {
      return {
        status: 'not-found',
        statuses: [],
        nameservers: [],
        rdapUrl,
        error: 'Domain is not currently registered or has been deleted from the registry.',
      };
    }

    if (!response.ok) {
      return {
        status: 'error',
        statuses: [],
        nameservers: [],
        rdapUrl,
        error: `Registry RDAP responded with HTTP ${response.status}`,
      };
    }

    const data = (await response.json()) as RdapPayload;
    const events = data.events || [];
    const findEvent = (action: string) =>
      events.find((e) => e.eventAction?.toLowerCase().includes(action))?.eventDate;

    return {
      status: 'found',
      registrar: extractRegistrar(data.entities),
      statuses: data.status || [],
      registeredAt: findEvent('registration'),
      expiresAt: findEvent('expiration'),
      updatedAt: findEvent('last changed') || findEvent('last update'),
      nameservers: (data.nameservers || [])
        .map((ns) => ns.ldhName?.toLowerCase())
        .filter((v): v is string => Boolean(v)),
      rdapUrl,
    };
  } catch (err) {
    return {
      status: 'error',
      statuses: [],
      nameservers: [],
      rdapUrl,
      error: err instanceof Error ? err.message : 'RDAP query timed out',
    };
  }
}

async function checkHttp(domain: string): Promise<HttpDiagnostics> {
  const start = Date.now();
  let currentUrl = `https://${domain}`;
  try {
    let response: Response | null = null;
    for (let hop = 0; hop <= 3; hop++) {
      const parsedHop = new URL(currentUrl);
      if (parsedHop.protocol !== 'http:' && parsedHop.protocol !== 'https:') {
        throw new Error('Unsupported redirect protocol.');
      }
      const hopDomain = normalizeDomain(parsedHop.hostname);
      if (!hopDomain) {
        throw new Error('Invalid or restricted destination hostname.');
      }
      await assertPublicHostname(hopDomain);

      const res = await fetchWithTimeout(parsedHop.href, 7000, {
        redirect: 'manual',
      });

      if (res.status >= 300 && res.status < 400) {
        const location = res.headers.get('location');
        if (!location || hop === 3) {
          response = res;
          break;
        }
        currentUrl = new URL(location, parsedHop.href).href;
        continue;
      }

      response = res;
      break;
    }

    if (!response) {
      throw new Error('No HTTP response received.');
    }

    const elapsed = Date.now() - start;
    const contentType = response.headers.get('content-type') || undefined;
    const serverHeader = response.headers.get('server') || undefined;

    let title: string | undefined;
    let isWordPressHint = false;
    if (contentType?.includes('text/html')) {
      const body = (await response.text()).slice(0, 32000);
      const titleMatch = body.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
      if (titleMatch?.[1]) {
        title = titleMatch[1].replace(/\s+/g, ' ').trim().slice(0, 140);
      }
      isWordPressHint =
        body.includes('wp-content') ||
        body.includes('wp-includes') ||
        /generator["'][^>]*WordPress/i.test(body);
    }

    return {
      status: response.ok ? 'reachable' : 'http-error',
      httpCode: response.status,
      finalUrl: response.url || currentUrl,
      serverHeader,
      contentType,
      title,
      isWordPressHint,
      responseTimeMs: elapsed,
      error: response.ok ? undefined : `Site returned HTTP ${response.status}`,
    };
  } catch (err) {
    const elapsed = Date.now() - start;
    const msg =
      err instanceof Error
        ? err.name === 'AbortError'
          ? 'Connection timed out after 7s'
          : err.message
        : 'Connection failed';
    return {
      status: 'unreachable',
      responseTimeMs: elapsed,
      error: msg,
    };
  }
}

interface WaybackAvailablePayload {
  archived_snapshots?: {
    closest?: {
      available?: boolean;
      url?: string;
      timestamp?: string;
      status?: string;
    };
  };
}

async function checkWayback(domain: string): Promise<WaybackDiagnostics> {
  try {
    const [availRes, cdxRes] = await Promise.allSettled([
      fetchWithTimeout(
        `https://archive.org/wayback/available?url=${encodeURIComponent(domain)}`,
        8000
      ),
      fetchWithTimeout(
        `https://web.archive.org/cdx/search/cdx?url=${encodeURIComponent(
          domain
        )}/*&output=json&limit=35&filter=statuscode:200&filter=mimetype:text/html&collapse=urlkey`,
        12000
      ),
    ]);

    let closestSnapshotUrl: string | undefined;
    let closestTimestamp: string | undefined;

    if (availRes.status === 'fulfilled' && availRes.value.ok) {
      const availData = (await availRes.value.json()) as WaybackAvailablePayload;
      const closest = availData.archived_snapshots?.closest;
      if (closest?.available && closest.url && closest.timestamp) {
        closestSnapshotUrl = closest.url;
        closestTimestamp = closest.timestamp;
      }
    }

    const pages: WaybackSnapshot[] = [];
    if (cdxRes.status === 'fulfilled' && cdxRes.value.ok) {
      const rows = (await cdxRes.value.json()) as string[][];
      if (Array.isArray(rows) && rows.length > 1) {
        const headers = rows[0];
        const tsIdx = headers.indexOf('timestamp');
        const origIdx = headers.indexOf('original');
        const mimeIdx = headers.indexOf('mimetype');
        const statusIdx = headers.indexOf('statuscode');

        for (const row of rows.slice(1)) {
          const timestamp = row[tsIdx] || '';
          const original = row[origIdx] || '';
          if (!timestamp || !original) continue;
          pages.push({
            url: original,
            timestamp,
            formattedDate: formatWaybackTimestamp(timestamp),
            archiveUrl: `https://web.archive.org/web/${timestamp}/${original}`,
            mimeType: row[mimeIdx] || 'text/html',
            statusCode: row[statusIdx] || '200',
          });
        }
      }
    }

    if (pages.length === 0 && closestSnapshotUrl && closestTimestamp) {
      pages.push({
        url: `https://${domain}/`,
        timestamp: closestTimestamp,
        formattedDate: formatWaybackTimestamp(closestTimestamp),
        archiveUrl: closestSnapshotUrl.replace(/^http:\/\//, 'https://'),
        mimeType: 'text/html',
        statusCode: '200',
      });
    }

    if (!closestSnapshotUrl && pages.length === 0) {
      return {
        status: 'none',
        pages: [],
      };
    }

    return {
      status: 'archived',
      closestSnapshotUrl: closestSnapshotUrl || pages[0]?.archiveUrl,
      closestTimestamp: closestTimestamp || pages[0]?.timestamp,
      closestFormattedDate: formatWaybackTimestamp(
        closestTimestamp || pages[0]?.timestamp || ''
      ),
      pages,
    };
  } catch (err) {
    return {
      status: 'error',
      pages: [],
      error: err instanceof Error ? err.message : 'Wayback Machine query failed',
    };
  }
}

function deriveRecommendation(
  domain: string,
  dnsRes: DnsDiagnostics,
  rdapRes: RdapDiagnostics,
  httpRes: HttpDiagnostics,
  waybackRes: WaybackDiagnostics
): {
  recommendedScenario: LossScenarioId;
  summaryHeadline: string;
  summaryDetail: string;
} {
  const archivedCount = waybackRes.pages.length;
  const archiveNote =
    waybackRes.status === 'archived'
      ? `Wayback Machine holds recoverable snapshots${
          archivedCount > 0 ? ` (${archivedCount} HTML pages indexed)` : ''
        }.`
      : 'Check your hosting provider and local backups immediately.';

  const isExpired =
    rdapRes.status === 'not-found' ||
    (rdapRes.expiresAt ? new Date(rdapRes.expiresAt).getTime() < Date.now() : false) ||
    rdapRes.statuses.some((s) =>
      /pendingdelete|redemption|inactive|hold|expired/i.test(s)
    );

  if (isExpired) {
    return {
      recommendedScenario: 'domain-expired',
      summaryHeadline: `${domain} appears expired or suspended at the domain registry`,
      summaryDetail: `Registry status indicates a registration lapse or hold. Renewing with the registrar before deletion is the top priority. ${archiveNote}`,
    };
  }

  if (dnsRes.status !== 'resolved' || httpRes.status === 'unreachable') {
    return {
      recommendedScenario: 'hosting-lost',
      summaryHeadline: `${domain} is registered, but the web server or DNS is unreachable`,
      summaryDetail: `Your domain registration is intact, which means your website files or hosting plan disconnected or expired. ${archiveNote}`,
    };
  }

  if (httpRes.status === 'http-error') {
    return {
      recommendedScenario: 'wordpress-broken',
      summaryHeadline: `${domain} reached a server, but returned HTTP ${httpRes.httpCode ?? 'error'}`,
      summaryDetail: `The server is responding with an application or database error. Your WordPress files or wp-config.php database link can likely be repaired. ${archiveNote}`,
    };
  }

  return {
    recommendedScenario: 'migration-accident',
    summaryHeadline: `${domain} responds online (${httpRes.httpCode ?? 200}), verify if content is missing or replaced`,
    summaryDetail: `If the live page shows a default hosting page, parked page, or empty WordPress install, restore from your host backup or Wayback archive. ${archiveNote}`,
  };
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');

  const isProd = process.env.NODE_ENV === 'production';
  const cspHeader = isProd
    ? "default-src 'self'; script-src 'self' https://www.clarity.ms https://scripts.clarity.ms; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self'; connect-src 'self' https://*.googleapis.com https://*.firebaseio.com https://*.clarity.ms https://c.bing.com; frame-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self' mailto:"
    : "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.clarity.ms https://scripts.clarity.ms; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self'; connect-src 'self' ws: wss: https://*.googleapis.com https://*.firebaseio.com https://*.clarity.ms https://c.bing.com; frame-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self' mailto:";

  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader(
      'Permissions-Policy',
      'accelerometer=(), autoplay=(), camera=(), display-capture=(), geolocation=(), gyroscope=(), magnetometer=(), microphone=(), payment=(), usb=()'
    );
    res.setHeader('Content-Security-Policy', cspHeader);
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
    if (isProd) {
      res.setHeader(
        'Strict-Transport-Security',
        'max-age=63072000; includeSubDomains; preload'
      );
    }

    try {
      decodeURIComponent(req.path);
    } catch {
      res.status(400).type('text/plain').send('Bad Request');
      return;
    }

    next();
  });

  app.use(express.json({ limit: '128kb' }));

  const GSC_VERIFICATION_PATH = '/googlee26c6675c81dcfd5.html';
  const GSC_VERIFICATION_CONTENT = 'google-site-verification: googlee26c6675c81dcfd5.html';
  const getEffectiveRequestHost = (req: Request): string => {
    const forwardedHost = req.headers['x-forwarded-host'];
    const rawHost = Array.isArray(forwardedHost)
      ? forwardedHost[0]
      : forwardedHost || req.headers.host || req.hostname || '';
    const primaryHost = String(rawHost).split(',')[0]?.trim().toLowerCase() || '';
    return primaryHost.replace(/:\d+$/, '');
  };

  app.get(GSC_VERIFICATION_PATH, (req, res) => {
    if (getEffectiveRequestHost(req) !== 'wpcarepoint.co.uk') {
      res.setHeader('X-Robots-Tag', 'noindex, nofollow');
      res.setHeader('Cache-Control', 'no-store');
      res.status(404).type('text/plain').send('Not found');
      return;
    }
    res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
    res.status(200).type('html').send(GSC_VERIFICATION_CONTENT);
  });

  app.get('/api/diagnose', async (req, res) => {
    const rawDomain = typeof req.query.domain === 'string' ? req.query.domain : '';
    const domain = normalizeDomain(rawDomain);

    if (!domain) {
      res.status(400).json({
        error: 'Please enter a valid domain name such as wpcarepoint.co.uk.',
      });
      return;
    }

    const [dnsRes, rdapRes, httpRes, waybackRes] = await Promise.all([
      checkDns(domain),
      checkRdap(domain),
      checkHttp(domain),
      checkWayback(domain),
    ]);

    const { recommendedScenario, summaryHeadline, summaryDetail } =
      deriveRecommendation(domain, dnsRes, rdapRes, httpRes, waybackRes);

    const report: DomainDiagnosticReport = {
      domain,
      checkedAt: new Date().toISOString(),
      recommendedScenario,
      summaryHeadline,
      summaryDetail,
      dns: dnsRes,
      rdap: rdapRes,
      http: httpRes,
      wayback: waybackRes,
    };

    res.json(report);
  });

  app.get('/api/wayback-extract', async (req, res) => {
    const rawUrl = typeof req.query.url === 'string' ? req.query.url.trim() : '';
    let parsed: URL;
    try {
      parsed = new URL(rawUrl);
    } catch {
      res.status(400).json({ error: 'Invalid Wayback snapshot URL.' });
      return;
    }

    if (
      (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') ||
      parsed.username ||
      parsed.password ||
      parsed.port ||
      parsed.hostname !== 'web.archive.org' ||
      !/^\/web\/\d{14}(?:id_)?\/https?:\/\/.+/.test(parsed.pathname)
    ) {
      res
        .status(400)
        .json({ error: 'Only web.archive.org/web/* snapshot URLs are allowed.' });
      return;
    }

    const normalizedPath = parsed.pathname.replace(
      /^(\/web\/\d{14})(?:id_)?(\/)/,
      '$1id_$2'
    );
    const targetHref = `https://web.archive.org${normalizedPath}${parsed.search}`;

    try {
      let currentUrl = targetHref;
      let response: Response | null = null;
      for (let hop = 0; hop <= 3; hop++) {
        const hopParsed = new URL(currentUrl);
        if (
          hopParsed.protocol !== 'https:' ||
          (hopParsed.hostname !== 'web.archive.org' &&
            !hopParsed.hostname.endsWith('.archive.org'))
        ) {
          res.status(400).json({ error: 'Blocked redirect outside archive.org.' });
          return;
        }
        await assertPublicHostname(hopParsed.hostname);
        const resHop = await fetchWithTimeout(hopParsed.href, 12000, {
          redirect: 'manual',
        });
        if (resHop.status >= 300 && resHop.status < 400) {
          const location = resHop.headers.get('location');
          if (!location || hop === 3) {
            response = resHop;
            break;
          }
          currentUrl = new URL(location, hopParsed.href).href;
          continue;
        }
        response = resHop;
        break;
      }

      if (!response || !response.ok) {
        res.status(502).json({
          error: `Wayback Machine returned HTTP ${response?.status ?? 'error'} for this snapshot.`,
        });
        return;
      }

      const html = (await response.text()).slice(0, 500_000);
      const decodeEntities = (str: string) =>
        str
          .replace(/&amp;/g, '&')
          .replace(/&lt;/g, '<')
          .replace(/&gt;/g, '>')
          .replace(/&quot;/g, '"')
          .replace(/&#039;|&#39;/g, "'")
          .replace(/&#8211;|&ndash;/g, '–')
          .replace(/&#8212;|&mdash;/g, '—')
          .replace(/&nbsp;/g, ' ')
          .replace(/\s+/g, ' ')
          .trim();

      const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
      const title = titleMatch?.[1] ? decodeEntities(titleMatch[1]) : 'Untitled Page';

      const metaMatch =
        html.match(
          /<meta[^>]+name=["']description["'][^>]+content=["']([\s\S]*?)["'][^>]*>/i
        ) ||
        html.match(
          /<meta[^>]+content=["']([\s\S]*?)["'][^>]+name=["']description["'][^>]*>/i
        );
      const metaDescription = metaMatch?.[1] ? decodeEntities(metaMatch[1]) : '';

      const cleanedHtml = html
        .replace(/<script[\s\S]*?<\/script>/gi, ' ')
        .replace(/<style[\s\S]*?<\/style>/gi, ' ')
        .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
        .replace(/<!--[\s\S]*?-->/g, ' ');

      const stripTags = (s: string) => decodeEntities(s.replace(/<[^>]+>/g, ' '));

      const headings: string[] = [];
      for (const m of cleanedHtml.matchAll(/<h[1-3][^>]*>([\s\S]*?)<\/h[1-3]>/gi)) {
        const text = stripTags(m[1]);
        if (text && text.length > 1 && !headings.includes(text)) {
          headings.push(text);
        }
        if (headings.length >= 25) break;
      }

      const paragraphs: string[] = [];
      for (const m of cleanedHtml.matchAll(/<(p|li)[^>]*>([\s\S]*?)<\/\1>/gi)) {
        const text = stripTags(m[2]);
        if (text && text.length >= 25 && !paragraphs.includes(text)) {
          paragraphs.push(text);
        }
        if (paragraphs.length >= 45) break;
      }

      const imageUrls: string[] = [];
      for (const m of cleanedHtml.matchAll(/<img[^>]+src=["']([^"']+)["']/gi)) {
        const src = m[1]?.trim();
        if (src && !src.startsWith('data:') && !imageUrls.includes(src)) {
          imageUrls.push(src);
        }
        if (imageUrls.length >= 20) break;
      }

      const payload: ExtractedWaybackContent = {
        archiveUrl: `https://web.archive.org${parsed.pathname}${parsed.search}`,
        title,
        metaDescription,
        headings,
        paragraphs,
        imageUrls,
      };

      res.json(payload);
    } catch (err) {
      res.status(504).json({
        error:
          err instanceof Error
            ? err.message
            : 'Timed out fetching archived page from Wayback Machine.',
      });
    }
  });

  app.post('/api/contact', (req, res) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim() : '';
    const websiteUrl =
      typeof body.websiteUrl === 'string'
        ? body.websiteUrl.trim()
        : typeof body.website === 'string'
        ? body.website.trim()
        : '';
    const servicePlan =
      typeof body.servicePlan === 'string' ? body.servicePlan.trim() : '';
    const message = typeof body.message === 'string' ? body.message.trim() : '';

    if (
      name.length < 2 ||
      name.length > 120 ||
      email.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      websiteUrl.length > 250 ||
      servicePlan.length > 120 ||
      message.length > 4000
    ) {
      res.status(400).json({
        error: 'Please provide valid contact details within expected length limits.',
      });
      return;
    }

    if (websiteUrl) {
      try {
        const parsedSite = new URL(websiteUrl);
        if (parsedSite.protocol !== 'http:' && parsedSite.protocol !== 'https:') {
          res.status(400).json({ error: 'Website URL must use http or https.' });
          return;
        }
      } catch {
        res.status(400).json({ error: 'Please provide a valid website URL.' });
        return;
      }
    }

    const reference = `WPC-${Date.now().toString(36).toUpperCase()}`;
    res.status(201).json({
      ok: true,
      reference,
      receivedAt: new Date().toISOString(),
      summary: {
        name,
        email,
        websiteUrl,
        servicePlan,
        messageLength: message.length,
      },
    });
  });

  const cwvAuditRateLimiter = createRateLimiter({ windowMs: 5 * 60_000, maxRequests: 20 });
  const adminPasswordAuthLimiter = createRateLimiter({ windowMs: 5 * 60_000, maxRequests: 10 });
  const publicBookingLimiter = createRateLimiter({ windowMs: 10 * 60_000, maxRequests: 12 });
  const telemetryBeaconLimiter = createRateLimiter({ windowMs: 60_000, maxRequests: 120 });
  const advisorAskLimiter = createRateLimiter({ windowMs: 5 * 60_000, maxRequests: 25 });

  const requireAdminPasswordSession = (req: Request, res: ExpressResponse) => {
    try {
      return verifyAdminSessionToken(req.headers.authorization);
    } catch (err) {
      const statusCode =
        typeof err === 'object' &&
        err !== null &&
        'statusCode' in err &&
        typeof (err as { statusCode?: unknown }).statusCode === 'number'
          ? (err as { statusCode: number }).statusCode
          : 401;
      res.status(statusCode).json({
        error:
          err instanceof Error
            ? err.message
            : 'Administrator password unlock is required.',
      });
      return null;
    }
  };

  app.get('/api/cms/public', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json(getPublicCmsPayload());
  });

  app.get('/api/public/booking-availability', (req, res) => {
    const from = typeof req.query.from === 'string' ? req.query.from.trim() : '';
    const to = typeof req.query.to === 'string' ? req.query.to.trim() : '';
    res.setHeader('Cache-Control', 'no-store');
    res.json(getPublicBookingAvailabilityFromServer(from, to));
  });

  app.post('/api/public/bookings', (req, res) => {
    const ip = getClientIp(req);
    const rate = publicBookingLimiter.check(`booking:${ip}`);
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSec));
      res.status(429).json({
        error: 'Too many booking requests sent. Please wait a few minutes or email wpcarepoint@gmail.com.',
      });
      return;
    }
    try {
      const created = createPublicServerBooking((req.body || {}) as Record<string, unknown>);
      res.setHeader('Cache-Control', 'no-store');
      res.status(201).json(created);
    } catch (err) {
      const statusCode =
        typeof err === 'object' &&
        err !== null &&
        'statusCode' in err &&
        typeof (err as { statusCode?: unknown }).statusCode === 'number'
          ? (err as { statusCode: number }).statusCode
          : 400;
      res.status(statusCode).json({
        error: err instanceof Error ? err.message : 'Unable to complete booking request.',
      });
    }
  });

  app.get('/api/admin/auth/status', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json(getAdminPasswordAuthStatus());
  });

  app.get('/api/admin/auth/session', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    res.json({
      authenticated: true,
      mode: session.mode,
      expiresAt: session.expiresAt,
    });
  });

  app.post('/api/admin/auth/setup', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const ip = getClientIp(req);
    const rate = adminPasswordAuthLimiter.check(`admin-setup:${ip}`);
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSec));
      res.status(429).json({ error: 'Too many setup attempts. Please wait a few minutes.' });
      return;
    }
    const body = (req.body || {}) as Record<string, unknown>;
    const password = typeof body.password === 'string' ? body.password : '';
    const result = setupFirstRunAdminPassword(password);
    if (!result.ok || !result.session) {
      res.status(result.statusCode || 400).json({ error: result.error || 'Unable to set password.' });
      return;
    }
    res.status(201).json(result.session);
  });

  app.post('/api/admin/auth/login', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const ip = getClientIp(req);
    const rate = adminPasswordAuthLimiter.check(`admin-login:${ip}`);
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSec));
      res.status(429).json({
        error: 'Too many password attempts. Wait a few minutes before trying again.',
      });
      return;
    }
    const body = (req.body || {}) as Record<string, unknown>;
    const password = typeof body.password === 'string' ? body.password : '';
    const result = loginWithAdminPassword(password);
    if (!result.ok || !result.session) {
      res.status(result.statusCode || 401).json({ error: result.error || 'Authentication failed.' });
      return;
    }
    res.json(result.session);
  });

  app.post('/api/admin/auth/change-password', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const session = requireAdminPasswordSession(req, res);
    if (!session) return;
    const ip = getClientIp(req);
    const rate = adminPasswordAuthLimiter.check(`admin-chpw:${ip}`);
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSec));
      res.status(429).json({ error: 'Too many password update attempts. Wait a few minutes.' });
      return;
    }
    const body = (req.body || {}) as Record<string, unknown>;
    const currentPassword = typeof body.currentPassword === 'string' ? body.currentPassword : '';
    const newPassword = typeof body.newPassword === 'string' ? body.newPassword : '';
    const result = changeClaimedAdminPassword(currentPassword, newPassword);
    if (!result.ok || !result.session) {
      res.status(result.statusCode || 400).json({ error: result.error || 'Unable to update password.' });
      return;
    }
    res.json(result.session);
  });

  app.post('/api/admin/auth/logout', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    revokeAdminSessionToken(req.headers.authorization);
    res.json({ ok: true });
  });

  app.get('/api/admin/workspace', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    res.json(getAdminWorkspaceSnapshot());
  });

  app.post('/api/admin/seed-defaults', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    res.json(seedDefaultServerWorkspace());
  });

  app.put('/api/admin/site-settings', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    try {
      res.json(saveServerSiteSettings((req.body || {}) as Record<string, unknown>));
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Invalid site settings.' });
    }
  });

  app.post('/api/admin/services', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const id = typeof body.id === 'string' && body.id.trim() ? body.id.trim() : null;
      res.json(saveServerServiceTrack(id, body));
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Invalid service payload.' });
    }
  });

  app.delete('/api/admin/services/:id', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    deleteServerServiceTrack(req.params.id);
    res.json({ ok: true });
  });

  app.post('/api/admin/care-plans', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const id = typeof body.id === 'string' && body.id.trim() ? body.id.trim() : null;
      res.json(saveServerCarePlan(id, body));
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Invalid care plan payload.' });
    }
  });

  app.delete('/api/admin/care-plans/:id', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    deleteServerCarePlan(req.params.id);
    res.json({ ok: true });
  });

  app.post('/api/admin/faqs', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const id = typeof body.id === 'string' && body.id.trim() ? body.id.trim() : null;
      res.json(saveServerFaqItem(id, body));
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Invalid FAQ payload.' });
    }
  });

  app.delete('/api/admin/faqs/:id', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    deleteServerFaqItem(req.params.id);
    res.json({ ok: true });
  });

  app.post('/api/admin/portfolio', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const id = typeof body.id === 'string' && body.id.trim() ? body.id.trim() : null;
      res.json(saveServerPortfolioItem(id, body));
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Invalid portfolio payload.' });
    }
  });

  app.delete('/api/admin/portfolio/:id', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    deleteServerPortfolioItem(req.params.id);
    res.json({ ok: true });
  });

  app.post('/api/admin/seo-pages', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    try {
      res.json(saveServerPageSeo((req.body || {}) as Record<string, unknown>));
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Invalid SEO payload.' });
    }
  });

  app.delete('/api/admin/seo-pages/:id', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    deleteServerPageSeo(req.params.id);
    res.json({ ok: true });
  });

  app.post('/api/admin/blog-posts', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const existingId =
        typeof body.existingId === 'string' && body.existingId.trim()
          ? body.existingId.trim()
          : null;
      res.json(saveServerBlogArticle(existingId, body));
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Invalid blog article payload.' });
    }
  });

  app.delete('/api/admin/blog-posts/:id', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    deleteServerBlogArticle(req.params.id);
    res.json({ ok: true });
  });

  app.post('/api/admin/leads', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const id = typeof body.id === 'string' && body.id.trim() ? body.id.trim() : null;
      res.json(saveServerClientLead(id, body));
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Invalid lead payload.' });
    }
  });

  app.delete('/api/admin/leads/:id', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    deleteServerClientLead(req.params.id);
    res.json({ ok: true });
  });

  app.put('/api/admin/carebot-config', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    try {
      res.json(saveServerCareBotConfig((req.body || {}) as Record<string, unknown>));
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Invalid CareBot config.' });
    }
  });

  app.put('/api/admin/booking-schedule', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    try {
      res.json(saveServerBookingSchedule((req.body || {}) as Record<string, unknown>));
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Invalid booking schedule.' });
    }
  });

  app.patch('/api/admin/appointments/:id', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    try {
      res.json(
        updateServerAppointment(req.params.id, (req.body || {}) as Record<string, unknown>)
      );
    } catch (err) {
      const statusCode =
        typeof err === 'object' &&
        err !== null &&
        'statusCode' in err &&
        typeof (err as { statusCode?: unknown }).statusCode === 'number'
          ? (err as { statusCode: number }).statusCode
          : 400;
      res.status(statusCode).json({ error: err instanceof Error ? err.message : 'Update failed.' });
    }
  });

  app.post('/api/admin/appointments/:id/reschedule', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const newDate = typeof body.newDate === 'string' ? body.newDate.trim() : '';
      const newTime = typeof body.newTime === 'string' ? body.newTime.trim() : '';
      res.json(rescheduleServerAppointment(req.params.id, newDate, newTime));
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Reschedule failed.' });
    }
  });

  app.post('/api/admin/appointments/:id/convert', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const leadId = typeof body.leadId === 'string' ? body.leadId : '';
      res.json(markServerAppointmentConverted(req.params.id, leadId));
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Conversion failed.' });
    }
  });

  app.delete('/api/admin/appointments/:id', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    deleteServerAppointment(req.params.id);
    res.json({ ok: true });
  });

  app.post('/api/admin/booking-slots/toggle', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const dateIso = typeof body.dateIso === 'string' ? body.dateIso.trim() : '';
      const timeHHMM = typeof body.timeHHMM === 'string' ? body.timeHHMM.trim() : '';
      const currentlyBlocked = Boolean(body.currentlyBlocked);
      res.json({
        slot: toggleServerManualSlotBlock(dateIso, timeHHMM, currentlyBlocked),
      });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Slot update failed.' });
    }
  });

  app.post('/api/admin/cwv-seo-audit', async (req, res) => {
    try {
      const caller = await verifyAdminBearerToken(req.headers.authorization);
      const ip = getClientIp(req);
      const rate = cwvAuditRateLimiter.check(`cwv-audit:${caller.uid}:${ip}`);
      if (!rate.allowed) {
        res.setHeader('Retry-After', String(rate.retryAfterSec));
        res.status(429).json({
          error: 'Audit rate limit reached. Please wait a minute before scanning another URL.',
        });
        return;
      }

      const body = (req.body || {}) as Record<string, unknown>;
      const rawUrl = typeof body.url === 'string' ? body.url.trim() : '';
      const strategy = body.strategy === 'desktop' ? 'desktop' : 'mobile';

      if (!rawUrl || rawUrl.length > 2048) {
        res.status(400).json({
          error: 'Please enter a valid public URL (for example https://wpcarepoint.co.uk/).',
        });
        return;
      }

      const report = await runCwvSeoUrlAudit(rawUrl, strategy);
      res.setHeader('Cache-Control', 'no-store');
      res.json(report);
    } catch (err) {
      const statusCode =
        typeof err === 'object' &&
        err !== null &&
        'statusCode' in err &&
        typeof (err as { statusCode?: unknown }).statusCode === 'number'
          ? (err as { statusCode: number }).statusCode
          : 400;
      const message =
        err instanceof Error
          ? err.name === 'AbortError'
            ? 'The target website took too long to respond.'
            : err.message
          : 'Unable to audit that URL.';
      res.status(statusCode).json({ error: message });
    }
  });

  app.post('/api/telemetry/beacon', (req, res) => {
    const ip = getClientIp(req);
    const rate = telemetryBeaconLimiter.check(`beacon:${ip}`);
    if (rate.allowed && req.body && typeof req.body === 'object') {
      recordTelemetryBeacon(req.body as Record<string, unknown>);
    }
    res.status(204).end();
  });

  app.get('/api/admin/advisor/status', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    ensureAdvisorBackgroundBootstrap();
    res.json(getAiAdvisorStoreSnapshot());
  });

  app.post('/api/admin/advisor/run', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    const ip = getClientIp(req);
    const rate = cwvAuditRateLimiter.check(`advisor-run:${ip}`);
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSec));
      res.status(429).json({
        error: 'Advisor audit rate limit reached. Please wait a moment before running another full audit.',
      });
      return;
    }
    try {
      const report = await runDailyAiAdvisorAudit('manual');
      res.json({
        report,
        snapshot: getAiAdvisorStoreSnapshot(),
      });
    } catch (err) {
      res.status(500).json({
        error:
          err instanceof Error
            ? err.message
            : 'Unable to run daily AI Advisor site audit.',
      });
    }
  });

  app.put('/api/admin/advisor/watchlist', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const updated = updateAdvisorSettings({
        competitorWatchlist: body.competitorWatchlist,
        dailyAutoEnabled: body.dailyAutoEnabled,
      });
      res.json(updated);
    } catch (err) {
      res.status(400).json({
        error:
          err instanceof Error
            ? err.message
            : 'Invalid competitor watchlist settings.',
      });
    }
  });

  app.post('/api/admin/advisor/ask', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    const ip = getClientIp(req);
    const rate = advisorAskLimiter.check(`advisor-ask:${ip}`);
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSec));
      res.status(429).json({
        error: 'Advisor query rate limit reached. Please wait a moment before asking another question.',
      });
      return;
    }
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const question = typeof body.question === 'string' ? body.question : '';
      const targetKeywords = Array.isArray(body.targetKeywords)
        ? body.targetKeywords.filter((k): k is string => typeof k === 'string')
        : [];
      const turn = await askAiAdvisorQuestion(question, targetKeywords);
      res.json({
        turn,
        snapshot: getAiAdvisorStoreSnapshot(),
      });
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Unable to process AI Advisor question.';
      const statusCode = /not configured|GEMINI_API_KEY/i.test(msg)
        ? 503
        : /min 4 characters/i.test(msg)
          ? 400
          : 502;
      res.status(statusCode).json({ error: msg });
    }
  });

  app.post('/api/admin/advisor/competitors/scan', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    const ip = getClientIp(req);
    const rate = cwvAuditRateLimiter.check(`advisor-comp-scan:${ip}`);
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSec));
      res.status(429).json({
        error: 'Competitor scan rate limit reached. Please wait a moment before scanning again.',
      });
      return;
    }
    try {
      const scan = await runLiveCompetitorTrackingScan();
      res.json({
        scan,
        snapshot: getAiAdvisorStoreSnapshot(),
      });
    } catch (err) {
      res.status(500).json({
        error:
          err instanceof Error
            ? err.message
            : 'Unable to run live UK competitor tracking scan.',
      });
    }
  });

  const VALID_UK_REGION_FOCUS = new Set<UkRegionFocus>([
    'All England & Surrey',
    'Surrey & South East',
    'London & Home Counties',
    'UK National',
  ]);

  app.post('/api/admin/advisor/uk-research', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    const ip = getClientIp(req);
    const rate = cwvAuditRateLimiter.check(`advisor-uk-research:${ip}`);
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSec));
      res.status(429).json({
        error: 'UK keyword research rate limit reached. Please wait a moment before running another query.',
      });
      return;
    }
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const rawRegion =
        typeof body.regionFocus === 'string' ? body.regionFocus.trim() : '';
      const regionFocus: UkRegionFocus = VALID_UK_REGION_FOCUS.has(
        rawRegion as UkRegionFocus
      )
        ? (rawRegion as UkRegionFocus)
        : 'All England & Surrey';
      const seedTopic =
        typeof body.seedTopic === 'string'
          ? body.seedTopic.trim().slice(0, 160)
          : '';
      const research = await runUkKeywordLocalResearch(regionFocus, seedTopic);
      res.json({
        research,
        snapshot: getAiAdvisorStoreSnapshot(),
      });
    } catch (err) {
      res.status(500).json({
        error:
          err instanceof Error
            ? err.message
            : 'Unable to run UK & Surrey keyword research.',
      });
    }
  });

  app.post('/api/admin/advisor/proposals/generate', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    const ip = getClientIp(req);
    const rate = cwvAuditRateLimiter.check(`advisor-prop-gen:${ip}`);
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSec));
      res.status(429).json({
        error: 'Proposal generation rate limit reached. Please wait a moment and try again.',
      });
      return;
    }
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const customTopic =
        typeof body.customTopic === 'string'
          ? body.customTopic.trim().slice(0, 160)
          : undefined;
      const result = await generateAdvisorWorkProposals(customTopic || undefined);
      res.json(result);
    } catch (err) {
      res.status(500).json({
        error:
          err instanceof Error
            ? err.message
            : 'Unable to generate competitor-beating blog & SEO proposals.',
      });
    }
  });

  app.patch('/api/admin/advisor/proposals/:id', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const patch: {
        blogDraft?: Record<string, unknown>;
        seoDraft?: Record<string, unknown>;
        improvementDraft?: Record<string, unknown>;
      } = {};
      if (body.blogDraft && typeof body.blogDraft === 'object') {
        patch.blogDraft = body.blogDraft as Record<string, unknown>;
      }
      if (body.seoDraft && typeof body.seoDraft === 'object') {
        patch.seoDraft = body.seoDraft as Record<string, unknown>;
      }
      if (body.improvementDraft && typeof body.improvementDraft === 'object') {
        patch.improvementDraft = body.improvementDraft as Record<string, unknown>;
      }
      const result = updateAdvisorProposal(req.params.id, patch);
      res.json(result);
    } catch (err) {
      const statusCode =
        typeof err === 'object' &&
        err !== null &&
        'statusCode' in err &&
        typeof (err as { statusCode?: unknown }).statusCode === 'number'
          ? (err as { statusCode: number }).statusCode
          : 400;
      res.status(statusCode).json({
        error:
          err instanceof Error
            ? err.message
            : 'Unable to update AI Advisor proposal.',
      });
    }
  });

  app.post('/api/admin/advisor/proposals/:id/approve', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const blogStatus =
        body.blogStatus === 'draft' || body.blogStatus === 'published'
          ? body.blogStatus
          : undefined;
      const decisionNote =
        typeof body.decisionNote === 'string'
          ? body.decisionNote.trim().slice(0, 300)
          : undefined;
      const result = approveAdvisorProposal(req.params.id, {
        ...(blogStatus ? { blogStatus } : {}),
        ...(decisionNote ? { decisionNote } : {}),
      });
      res.json(result);
    } catch (err) {
      const statusCode =
        typeof err === 'object' &&
        err !== null &&
        'statusCode' in err &&
        typeof (err as { statusCode?: unknown }).statusCode === 'number'
          ? (err as { statusCode: number }).statusCode
          : 400;
      res.status(statusCode).json({
        error:
          err instanceof Error
            ? err.message
            : 'Unable to approve AI Advisor proposal.',
      });
    }
  });

  app.post('/api/admin/advisor/proposals/:id/dismiss', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!requireAdminPasswordSession(req, res)) return;
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const reason =
        typeof body.reason === 'string' ? body.reason.trim().slice(0, 300) : undefined;
      const result = dismissAdvisorProposal(req.params.id, reason);
      res.json(result);
    } catch (err) {
      const statusCode =
        typeof err === 'object' &&
        err !== null &&
        'statusCode' in err &&
        typeof (err as { statusCode?: unknown }).statusCode === 'number'
          ? (err as { statusCode: number }).statusCode
          : 400;
      res.status(statusCode).json({
        error:
          err instanceof Error
            ? err.message
            : 'Unable to dismiss AI Advisor proposal.',
      });
    }
  });

  registerCareBotRoutes(app);

  const APPROVED_CANONICAL_PATHS = new Set<string>([
    '/',
    '/services/',
    '/about/',
    '/contact/',
    '/book-appointment/',
    '/site-map/',
    '/wordpress-speed-optimisation/',
    '/services/website-development/',
    '/services/ecommerce-development/',
    '/services/ai-business-automation/',
    '/services/website-care-support/',
    '/services/ai-search-optimisation/',
    '/services/search-engine-optimisation/',
    '/services/custom-web-solutions-integrations/',
    '/services/ai-powered-website-development/',
    '/services/branding-brand-identity/',
    '/services/digital-marketing-online-growth/',
    '/white-label-wordpress-support-uk/',
    '/blog/',
    '/blog/wordpress-maintenance-checklist-uk/',
    '/blog/woocommerce-core-web-vitals-guide-uk/',
    '/blog/wordpress-hacked-site-recovery-uk/',
    '/blog/wordpress-301-redirect-migration-guide-uk/',
    '/blog/woocommerce-vs-custom-ecommerce-uk/',
    '/blog/woocommerce-checkout-uk-vat-stripe-sca/',
    '/blog/choose-white-label-wordpress-partner-uk/',
    '/blog/gutenberg-block-themes-vs-page-builders-uk/',
    '/blog/wordpress-speed-audit-ttfb-database-uk/',
    '/blog/wordpress-ai-search-optimisation-llms-txt-uk/',
    '/blog/wordpress-uk-gdpr-pecr-automation-guide/',
    '/blog/wordpress-wcag-22-aa-accessibility-uk/',
  ]);

  const ADMIN_ROUTE_PATH = '/69admin/';

  const toTrailingSlashRoute = (pathname: string): string => {
    const lower = pathname.trim().toLowerCase();
    if (!lower || lower === '/') return '/';
    return lower.endsWith('/') ? lower : `${lower}/`;
  };

  const isPublishedDynamicBlogRoute = (pathname: string): boolean => {
    const canonical = toTrailingSlashRoute(pathname);
    if (!canonical.startsWith('/blog/') || canonical === '/blog/') {
      return false;
    }
    return getPublicCmsPayload().blogPosts.some(
      (post) => post.status === 'published' && `/blog/${post.slug.toLowerCase()}/` === canonical
    );
  };

  const isApprovedAppRoute = (pathname: string): boolean => {
    const canonical = toTrailingSlashRoute(pathname);
    return (
      APPROVED_CANONICAL_PATHS.has(canonical) ||
      isPublishedDynamicBlogRoute(canonical)
    );
  };

  const isAdminEntryRoute = (pathname: string): boolean => {
    return toTrailingSlashRoute(pathname) === ADMIN_ROUTE_PATH;
  };

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use((_req, res, next) => {
      res.setHeader('Content-Language', 'en-GB');
      next();
    });
    app.use(async (req, res, next) => {
      if (req.method !== 'GET') {
        next();
        return;
      }
      const reqPath = req.path;
      const isViteOrStatic =
        reqPath.startsWith('/api/') ||
        reqPath.startsWith('/src/') ||
        reqPath.startsWith('/@') ||
        reqPath.startsWith('/node_modules/') ||
        /\.[a-z0-9]{1,8}$/i.test(reqPath);

      if (isAdminEntryRoute(reqPath)) {
        res.setHeader('X-Robots-Tag', 'noindex, nofollow');
        res.setHeader('Cache-Control', 'no-store');
        next();
        return;
      }

      if (isViteOrStatic || isApprovedAppRoute(reqPath)) {
        next();
        return;
      }

      const acceptsHtml = (req.headers.accept || '').includes('text/html');
      if (!acceptsHtml) {
        res.status(404).send('Not found');
        return;
      }

      try {
        const indexTemplate = fs.readFileSync(
          path.resolve(__dirname, 'index.html'),
          'utf-8'
        );
        const transformed = await vite.transformIndexHtml(
          req.originalUrl,
          indexTemplate
        );
        const notFoundDescription =
          'The requested page could not be found on WPCarePoint. Explore our UK web development, WooCommerce, Website Care, and SEO services.';
        const notFoundHtml = transformed
          .replace(
            /<title>[\s\S]*?<\/title>/,
            '<title>Page Not Found (404) | WPCarePoint</title>'
          )
          .replace(
            /<meta\s+name="robots"\s+content="[^"]*"\s*\/?>/,
            '<meta name="robots" content="noindex, nofollow" />'
          )
          .replace(
            /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/,
            `<meta name="description" content="${notFoundDescription}" />`
          )
          .replace(/<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>\s*/g, '')
          .replace(
            /<link\s+rel="alternate"\s+hreflang="[^"]*"\s+href="[^"]*"\s*\/?>\s*/g,
            ''
          )
          .replace(/<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>\s*/g, '')
          .replace(
            /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/,
            '<meta property="og:title" content="Page Not Found (404) | WPCarePoint" />'
          )
          .replace(
            /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/,
            `<meta property="og:description" content="${notFoundDescription}" />`
          )
          .replace(
            /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/,
            '<meta name="twitter:title" content="Page Not Found (404) | WPCarePoint" />'
          )
          .replace(
            /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/,
            `<meta name="twitter:description" content="${notFoundDescription}" />`
          )
          .replace(
            /<script(?:\s+id="[^"]*")?\s+type="application\/ld\+json">[\s\S]*?<\/script>/,
            '<script id="wpc-route-jsonld" type="application/ld+json">{"@context":"https://schema.org","@type":"WebPage","name":"Page Not Found (404) | WPCarePoint"}</script>'
          )
          .replace(/\s*<script[^>]+src="\/wpc-clarity\.js"[^>]*><\/script>\s*/gi, '\n');
        res
          .status(404)
          .setHeader('X-Robots-Tag', 'noindex, nofollow')
          .type('html')
          .send(notFoundHtml);
      } catch (err) {
        next(err);
      }
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    const COMPRESSIBLE_EXTS = new Set([
      '.html',
      '.js',
      '.mjs',
      '.css',
      '.svg',
      '.json',
      '.xml',
      '.txt',
      '.webmanifest',
    ]);
    const MIME_BY_EXT: Record<string, string> = {
      '.html': 'text/html; charset=utf-8',
      '.js': 'application/javascript; charset=utf-8',
      '.mjs': 'application/javascript; charset=utf-8',
      '.css': 'text/css; charset=utf-8',
      '.svg': 'image/svg+xml',
      '.json': 'application/json; charset=utf-8',
      '.xml': 'application/xml; charset=utf-8',
      '.txt': 'text/plain; charset=utf-8',
      '.webmanifest': 'application/manifest+json; charset=utf-8',
    };

    interface CachedStaticAsset {
      mtimeMs: number;
      contentType: string;
      raw: Buffer;
      br?: Buffer;
      gzip?: Buffer;
    }
    const staticAssetCache = new Map<string, CachedStaticAsset>();
    const MAX_STATIC_CACHE_ENTRIES = 256;

    const getCachedStaticAsset = (
      fullPath: string,
      contentType: string
    ): CachedStaticAsset | null => {
      if (!fs.existsSync(fullPath)) {
        return null;
      }
      const stat = fs.statSync(fullPath);
      if (!stat.isFile()) {
        return null;
      }
      const existing = staticAssetCache.get(fullPath);
      if (existing && existing.mtimeMs === stat.mtimeMs) {
        return existing;
      }
      const entry: CachedStaticAsset = {
        mtimeMs: stat.mtimeMs,
        contentType,
        raw: fs.readFileSync(fullPath),
      };
      if (staticAssetCache.size >= MAX_STATIC_CACHE_ENTRIES) {
        const firstKey = staticAssetCache.keys().next().value;
        if (firstKey) staticAssetCache.delete(firstKey);
      }
      staticAssetCache.set(fullPath, entry);
      return entry;
    };

    const setAssetCacheHeader = (res: ExpressResponse, urlPath: string) => {
      if (urlPath.startsWith('/assets/')) {
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      } else if (
        urlPath.startsWith('/src/assets/images/') ||
        urlPath === '/favicon.svg' ||
        /\.(?:webp|jpe?g|png|gif|ico|avif|woff2?)$/i.test(urlPath)
      ) {
        res.setHeader('Cache-Control', 'public, max-age=2592000');
      } else {
        res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
      }
    };

    const sendCompressedAsset = (
      req: Request,
      res: ExpressResponse,
      entry: CachedStaticAsset,
      statusCode = 200
    ) => {
      res.status(statusCode);
      res.setHeader('Content-Type', entry.contentType);
      res.setHeader('Vary', 'Accept-Encoding');

      const acceptEncoding = String(req.headers['accept-encoding'] || '');
      if (entry.raw.length >= 1024 && /\bbr\b/i.test(acceptEncoding)) {
        if (!entry.br) {
          entry.br = zlib.brotliCompressSync(entry.raw, {
            params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 5 },
          });
        }
        res.setHeader('Content-Encoding', 'br');
        res.setHeader('Content-Length', entry.br.length);
        res.end(req.method === 'HEAD' ? undefined : entry.br);
        return;
      }
      if (entry.raw.length >= 1024 && /\bgzip\b/i.test(acceptEncoding)) {
        if (!entry.gzip) {
          entry.gzip = zlib.gzipSync(entry.raw, { level: 6 });
        }
        res.setHeader('Content-Encoding', 'gzip');
        res.setHeader('Content-Length', entry.gzip.length);
        res.end(req.method === 'HEAD' ? undefined : entry.gzip);
        return;
      }
      res.setHeader('Content-Length', entry.raw.length);
      res.end(req.method === 'HEAD' ? undefined : entry.raw);
    };

    // Serve compressible static assets with cached brotli/gzip + long-term cache headers
    app.use((req, res, next) => {
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        next();
        return;
      }
      const ext = path.extname(req.path).toLowerCase();
      if (!COMPRESSIBLE_EXTS.has(ext) || ext === '.html') {
        next();
        return;
      }
      const safeRel = path.normalize(req.path).replace(/^(\.\.[/\\])+/, '').replace(/^[/\\]+/, '');
      const fullPath = path.resolve(distPath, safeRel);
      if (!fullPath.startsWith(distPath + path.sep)) {
        next();
        return;
      }
      const entry = getCachedStaticAsset(
        fullPath,
        MIME_BY_EXT[ext] || 'application/octet-stream'
      );
      if (!entry) {
        next();
        return;
      }
      setAssetCacheHeader(res, req.path);
      sendCompressedAsset(req, res, entry, 200);
    });

    app.use(
      express.static(distPath, {
        index: false,
        redirect: false,
        setHeaders(res, filePath) {
          const rel = '/' + path.relative(distPath, filePath).replace(/\\/g, '/');
          setAssetCacheHeader(res, rel);
        },
      })
    );
    app.get('*', (req, res) => {
      res.setHeader('Content-Language', 'en-GB');

      const canonicalRoute = toTrailingSlashRoute(req.path);
      if (canonicalRoute === ADMIN_ROUTE_PATH) {
        res.setHeader('X-Robots-Tag', 'noindex, nofollow');
        res.setHeader('Cache-Control', 'no-store');
        const adminEntry = getCachedStaticAsset(
          path.join(distPath, '69admin', 'index.html'),
          'text/html; charset=utf-8'
        );
        if (!adminEntry) {
          res.status(404).send('Not found');
          return;
        }
        sendCompressedAsset(req, res, adminEntry, 200);
        return;
      }

      res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');

      if (!isApprovedAppRoute(canonicalRoute)) {
        const notFoundEntry = getCachedStaticAsset(
          path.join(distPath, '404.html'),
          'text/html; charset=utf-8'
        );
        res.setHeader('X-Robots-Tag', 'noindex, nofollow');
        if (notFoundEntry) {
          sendCompressedAsset(req, res, notFoundEntry, 404);
          return;
        }
        res.status(404).send('Not found');
        return;
      }

      const targetFile =
        canonicalRoute === '/'
          ? path.join(distPath, 'index.html')
          : path.join(distPath, canonicalRoute.replace(/^\/|\/$/g, ''), 'index.html');

      const pageEntry =
        getCachedStaticAsset(targetFile, 'text/html; charset=utf-8') ||
        (canonicalRoute.startsWith('/blog/')
          ? getCachedStaticAsset(
              path.join(distPath, 'blog', 'index.html'),
              'text/html; charset=utf-8'
            ) ||
            getCachedStaticAsset(
              path.join(distPath, 'index.html'),
              'text/html; charset=utf-8'
            )
          : null);
      if (!pageEntry) {
        res.status(404).send('Not found');
        return;
      }

      sendCompressedAsset(req, res, pageEntry, 200);
    });
  }

  app.use(
    (
      err: unknown,
      req: Request,
      res: ExpressResponse,
      _next: NextFunction
    ) => {
      if (err instanceof SyntaxError && 'body' in err) {
        res.status(400).json({ error: 'Malformed JSON request body.' });
        return;
      }
      if (req.path.startsWith('/api/')) {
        res.status(500).json({ error: 'Internal server error.' });
        return;
      }
      res.status(400).type('text/plain').send('Bad Request');
    }
  );

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SiteRecover server running on http://0.0.0.0:${PORT}`);
    void initializeKnowledgeBase();
    startDailyAdvisorScheduler();
  });
}

startServer();
