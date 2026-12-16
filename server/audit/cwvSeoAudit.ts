import crypto from 'node:crypto';
import dns from 'node:dns';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type {
  AuditStrategy,
  CwvSeoAuditReport,
  HtmlSeoTelemetry,
  ImageAuditSample,
  MetricRating,
  PsiLighthouseSummary,
  RecommendationCategory,
  RecommendationSeverity,
  RedirectHop,
  StructuredRecommendation,
  WebVitalMetric,
} from '../../src/types/cwvAudit.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '../..');

interface FirebasePublicConfig {
  projectId: string;
  apiKey: string;
  firestoreDatabaseId: string;
}

const PRIMARY_ADMIN_EMAIL = 'wpcarepoint@gmail.com';
const MAX_REDIRECT_HOPS = 4;
const MAX_HTML_BYTES = 2 * 1024 * 1024;
const AUDIT_FETCH_TIMEOUT_MS = 10_000;
const PSI_TIMEOUT_MS = 22_000;

let cachedFirebaseConfig: FirebasePublicConfig | null = null;
function getFirebaseConfig(): FirebasePublicConfig {
  if (cachedFirebaseConfig) return cachedFirebaseConfig;
  const cfgPath = path.join(ROOT_DIR, 'firebase-applet-config.json');
  const parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf8')) as Partial<FirebasePublicConfig>;
  if (!parsed.projectId || !parsed.apiKey || !parsed.firestoreDatabaseId) {
    throw new Error('Firebase configuration is incomplete.');
  }
  cachedFirebaseConfig = {
    projectId: parsed.projectId,
    apiKey: parsed.apiKey,
    firestoreDatabaseId: parsed.firestoreDatabaseId,
  };
  return cachedFirebaseConfig;
}

/* ============================================================================
 * SSRF & URL Validation Helpers
 * ========================================================================== */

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

export function isPrivateOrReservedIp(rawIp: string): boolean {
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

  if (ip.startsWith('::ffff:')) {
    const mapped = ip.slice('::ffff:'.length);
    if (net.isIP(mapped) === 4) {
      return isPrivateOrReservedIp(mapped);
    }
  }
  const bare = ip.split('%')[0];
  if (bare === '::' || bare === '::1') return true;
  if (bare.startsWith('fc') || bare.startsWith('fd')) return true;
  if (
    bare.startsWith('fe8') ||
    bare.startsWith('fe9') ||
    bare.startsWith('fea') ||
    bare.startsWith('feb')
  ) {
    return true;
  }
  if (bare.startsWith('ff') || bare.startsWith('2001:db8:')) return true;
  return false;
}

export function validateAndNormalizeAuditUrl(rawInput: string): URL {
  const trimmed = rawInput.trim();
  if (!trimmed || trimmed.length > 2048) {
    throw new Error('Please enter a valid public URL (up to 2,048 characters).');
  }

  const withScheme = /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;

  let parsed: URL;
  try {
    parsed = new URL(withScheme);
  } catch {
    throw new Error('Please enter a well-formed URL, such as https://wpcarepoint.co.uk/.');
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new Error('Only public http:// and https:// URLs can be audited.');
  }

  if (parsed.username || parsed.password) {
    throw new Error('Embedded URL credentials are not allowed.');
  }

  if (parsed.port && parsed.port !== '80' && parsed.port !== '443') {
    throw new Error('Custom network ports are restricted for security.');
  }

  const host = parsed.hostname.toLowerCase().replace(/\.$/, '');
  if (
    !host ||
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host.endsWith('.arpa') ||
    net.isIP(host) !== 0 ||
    !host.includes('.')
  ) {
    throw new Error('Internal hostnames, loopback targets, and direct IP literals cannot be audited.');
  }

  return parsed;
}

async function assertPublicDns(hostname: string): Promise<void> {
  if (net.isIP(hostname) !== 0) {
    throw new Error('Direct IP destinations are restricted.');
  }
  const records = await dns.promises.lookup(hostname, { all: true, verbatim: true });
  if (!records.length) {
    throw new Error(`Hostname "${hostname}" did not resolve to any public IP address.`);
  }
  for (const record of records) {
    if (isPrivateOrReservedIp(record.address)) {
      throw new Error(`Hostname "${hostname}" resolves to a non-public or restricted IP address.`);
    }
  }
}

/* ============================================================================
 * Firebase Bearer Auth Verification for /api/admin/cwv-seo-audit
 * ========================================================================== */

export interface VerifiedAdminCaller {
  uid: string;
  email: string;
  role: 'admin' | 'editor';
}

export async function verifyAdminBearerToken(
  authHeader: string | undefined
): Promise<VerifiedAdminCaller> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    const err = new Error('Administrator sign-in is required to run URL audits.');
    (err as Error & { statusCode?: number }).statusCode = 401;
    throw err;
  }

  const idToken = authHeader.slice('Bearer '.length).trim();
  if (!idToken || idToken.length > 4096) {
    const err = new Error('Invalid authentication token.');
    (err as Error & { statusCode?: number }).statusCode = 401;
    throw err;
  }

  const cfg = getFirebaseConfig();
  const lookupRes = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(cfg.apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken }),
      signal: AbortSignal.timeout(6000),
    }
  );

  if (!lookupRes.ok) {
    const err = new Error('Your administrator session has expired or is invalid. Please sign in again.');
    (err as Error & { statusCode?: number }).statusCode = 401;
    throw err;
  }

  const lookupPayload = (await lookupRes.json()) as {
    users?: Array<{
      localId?: string;
      email?: string;
      emailVerified?: boolean;
      disabled?: boolean;
    }>;
  };
  const account = lookupPayload.users?.[0];
  if (!account?.localId || !account.email || account.disabled) {
    const err = new Error('Administrator account could not be verified.');
    (err as Error & { statusCode?: number }).statusCode = 401;
    throw err;
  }

  if (!account.emailVerified) {
    const err = new Error('Verified administrator email is required.');
    (err as Error & { statusCode?: number }).statusCode = 403;
    throw err;
  }

  const emailLower = account.email.toLowerCase();
  if (emailLower === PRIMARY_ADMIN_EMAIL) {
    return { uid: account.localId, email: emailLower, role: 'admin' };
  }

  const firestoreUrl =
    `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(cfg.projectId)}` +
    `/databases/${encodeURIComponent(cfg.firestoreDatabaseId)}/documents/adminUsers/${encodeURIComponent(account.localId)}`;

  const roleRes = await fetch(firestoreUrl, {
    headers: { Authorization: `Bearer ${idToken}` },
    signal: AbortSignal.timeout(6000),
  });

  if (!roleRes.ok) {
    const err = new Error('Your account does not have admin or editor access for URL audits.');
    (err as Error & { statusCode?: number }).statusCode = 403;
    throw err;
  }

  const docJson = (await roleRes.json()) as {
    fields?: { role?: { stringValue?: string } };
  };
  const role = docJson.fields?.role?.stringValue;
  if (role !== 'admin' && role !== 'editor') {
    const err = new Error('Insufficient permissions to run URL audits.');
    (err as Error & { statusCode?: number }).statusCode = 403;
    throw err;
  }

  return { uid: account.localId, email: emailLower, role };
}

/* ============================================================================
 * HTML Parsing & Technical CWV/SEO Extraction
 * ========================================================================== */

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#039;|&#39;|&apos;/gi, "'")
    .replace(/&#8211;|&ndash;/gi, '–')
    .replace(/&#8212;|&mdash;/gi, '—')
    .replace(/&nbsp;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function estimateSerpPixelWidth(text: string, fontSizePx = 18): number {
  let width = 0;
  const scale = fontSizePx / 18;
  for (const ch of text) {
    if ('ilIjtf.,:;!|\'"` '.includes(ch)) width += 5.2;
    else if ('mwMWGOQ@#%&'.includes(ch)) width += 13.8;
    else if (ch >= 'A' && ch <= 'Z') width += 11.4;
    else width += 9.1;
  }
  return Math.round(width * scale);
}

function parseTagAttributes(rawAttrs: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  const attrRegex = /([a-zA-Z0-9:_-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  for (const match of rawAttrs.matchAll(attrRegex)) {
    const name = match[1].toLowerCase();
    const val = match[2] ?? match[3] ?? match[4] ?? '';
    attrs[name] = decodeHtmlEntities(val);
  }
  return attrs;
}

function extractMetaMap(html: string): Map<string, string> {
  const map = new Map<string, string>();
  for (const match of html.matchAll(/<meta\b([^>]+)>/gi)) {
    const attrs = parseTagAttributes(match[1]);
    const key = (attrs.name || attrs.property || attrs['http-equiv'] || '').toLowerCase();
    if (key && typeof attrs.content === 'string' && !map.has(key)) {
      map.set(key, attrs.content);
    }
  }
  return map;
}

function extractJsonLdTypes(node: unknown, out: Set<string>): void {
  if (!node || typeof node !== 'object') return;
  if (Array.isArray(node)) {
    for (const item of node) extractJsonLdTypes(item, out);
    return;
  }
  const obj = node as Record<string, unknown>;
  if (typeof obj['@type'] === 'string') {
    out.add(obj['@type']);
  } else if (Array.isArray(obj['@type'])) {
    for (const t of obj['@type']) {
      if (typeof t === 'string') out.add(t);
    }
  }
  if (Array.isArray(obj['@graph'])) {
    extractJsonLdTypes(obj['@graph'], out);
  }
  for (const val of Object.values(obj)) {
    if (val && typeof val === 'object') {
      extractJsonLdTypes(val, out);
    }
  }
}

function normalizeUrlForCompare(raw: string): string {
  try {
    const u = new URL(raw);
    const p = u.pathname === '/' ? '/' : u.pathname.replace(/\/+$/, '/');
    return `${u.protocol}//${u.hostname.toLowerCase()}${p}${u.search}`;
  } catch {
    return raw.trim();
  }
}

export function extractHtmlTelemetry(
  html: string,
  finalUrl: string,
  headers: Headers
): HtmlSeoTelemetry {
  const headMatch = html.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i);
  const headHtml = headMatch?.[1] ?? html.slice(0, 60_000);
  const metaMap = extractMetaMap(html);

  const htmlOpenMatch = html.match(/<html\b([^>]*)>/i);
  const htmlAttrs = htmlOpenMatch ? parseTagAttributes(htmlOpenMatch[1]) : {};
  const lang = htmlAttrs.lang || '';

  const titleMatch = html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch?.[1] ? decodeHtmlEntities(titleMatch[1]) : '';

  const metaDescription = metaMap.get('description') || '';
  const robotsMeta = metaMap.get('robots') || '';
  const viewport = metaMap.get('viewport') || '';

  let canonicalUrl = '';
  let hreflangCount = 0;
  const renderBlockingStylesheets: string[] = [];
  const externalFontLinks: string[] = [];
  let preloadedAssetsCount = 0;
  let preconnectCount = 0;

  for (const match of html.matchAll(/<link\b([^>]+)>/gi)) {
    const attrs = parseTagAttributes(match[1]);
    const relTokens = (attrs.rel || '')
      .toLowerCase()
      .split(/\s+/)
      .filter(Boolean);
    const href = attrs.href || '';

    if (relTokens.includes('canonical') && href && !canonicalUrl) {
      try {
        canonicalUrl = new URL(href, finalUrl).href;
      } catch {
        canonicalUrl = href;
      }
    }
    if (relTokens.includes('alternate') && attrs.hreflang) {
      hreflangCount += 1;
    }
    if (relTokens.includes('preload')) {
      preloadedAssetsCount += 1;
    }
    if (relTokens.includes('preconnect')) {
      preconnectCount += 1;
    }
    if (
      relTokens.includes('stylesheet') &&
      href &&
      (attrs.media || '').toLowerCase() !== 'print' &&
      !Object.prototype.hasOwnProperty.call(attrs, 'disabled')
    ) {
      const inHead = headHtml.toLowerCase().includes(href.toLowerCase());
      if (inHead) {
        renderBlockingStylesheets.push(href);
      }
    }
    if (/fonts\.(googleapis|gstatic)\.com|use\.typekit\.net|fonts\.bunny\.net/i.test(href)) {
      externalFontLinks.push(href);
    }
  }

  // Scripts analysis
  const blockingHeadScripts: string[] = [];
  const scriptHosts = new Set<string>();
  let inlineScriptBytes = 0;
  const targetOrigin = new URL(finalUrl).origin;

  for (const match of headHtml.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    const attrs = parseTagAttributes(match[1]);
    const src = attrs.src || '';
    const scriptType = (attrs.type || '').toLowerCase();
    const isExecutableJs =
      !scriptType ||
      scriptType === 'text/javascript' ||
      scriptType === 'application/javascript';

    if (
      src &&
      isExecutableJs &&
      !Object.prototype.hasOwnProperty.call(attrs, 'defer') &&
      !Object.prototype.hasOwnProperty.call(attrs, 'async')
    ) {
      blockingHeadScripts.push(src);
    }
  }

  for (const match of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    const attrs = parseTagAttributes(match[1]);
    const src = attrs.src || '';
    const scriptType = (attrs.type || '').toLowerCase();
    if (src) {
      try {
        const resolved = new URL(src, finalUrl);
        if (resolved.origin !== targetOrigin) {
          scriptHosts.add(resolved.hostname.toLowerCase());
        }
      } catch {
        // ignore relative malformed src
      }
    } else if (scriptType !== 'application/ld+json') {
      inlineScriptBytes += Buffer.byteLength(match[2] || '', 'utf8');
    }
  }

  let inlineStyleBytes = 0;
  for (const match of html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)) {
    inlineStyleBytes += Buffer.byteLength(match[1] || '', 'utf8');
  }

  // JSON-LD Structured Data
  let jsonLdBlocksCount = 0;
  let jsonLdInvalidCount = 0;
  const jsonLdTypes = new Set<string>();
  for (const match of html.matchAll(
    /<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi
  )) {
    jsonLdBlocksCount += 1;
    const rawJson = (match[1] || '').trim();
    if (!rawJson) {
      jsonLdInvalidCount += 1;
      continue;
    }
    try {
      const parsedJson = JSON.parse(rawJson) as unknown;
      extractJsonLdTypes(parsedJson, jsonLdTypes);
    } catch {
      jsonLdInvalidCount += 1;
    }
  }

  // Cleaned HTML for DOM content checks
  const cleanedBody = html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ');

  const stripTags = (s: string) => decodeHtmlEntities(s.replace(/<[^>]+>/g, ' '));

  const h1Texts: string[] = [];
  let h2Count = 0;
  let h3Count = 0;
  const headingsSample: Array<{ level: 'H1' | 'H2' | 'H3'; text: string }> = [];

  for (const match of cleanedBody.matchAll(/<(h[1-3])\b[^>]*>([\s\S]*?)<\/\1>/gi)) {
    const level = match[1].toUpperCase() as 'H1' | 'H2' | 'H3';
    const text = stripTags(match[2]);
    if (!text) continue;
    if (level === 'H1') h1Texts.push(text);
    else if (level === 'H2') h2Count += 1;
    else if (level === 'H3') h3Count += 1;

    if (headingsSample.length < 12) {
      headingsSample.push({ level, text: text.slice(0, 140) });
    }
  }

  // Word count from <body>
  const bodyInnerMatch = cleanedBody.match(/<body\b[^>]*>([\s\S]*?)<\/body>/i);
  const textOnly = stripTags(bodyInnerMatch?.[1] ?? cleanedBody);
  const wordCount = textOnly
    ? textOnly.split(/\s+/).filter((w) => w.length > 0).length
    : 0;

  // Approximate DOM element node count
  const tagMatches = html.match(/<[a-zA-Z][a-zA-Z0-9:-]*\b/g);
  const domElementEstimate = tagMatches ? tagMatches.length : 0;

  // Image audit
  const imageSamples: ImageAuditSample[] = [];
  let imagesTotal = 0;
  let imagesMissingAlt = 0;
  let imagesMissingDimensions = 0;
  let imagesLegacyFormat = 0;
  let heroImageLazyLoaded = false;

  for (const match of html.matchAll(/<img\b([^>]+)>/gi)) {
    const attrs = parseTagAttributes(match[1]);
    const src = attrs.src || attrs['data-src'] || '';
    if (!src) continue;
    imagesTotal += 1;

    const hasAlt = Object.prototype.hasOwnProperty.call(attrs, 'alt');
    const isDecorative = hasAlt && attrs.alt === '';
    if (!hasAlt) {
      imagesMissingAlt += 1;
    }

    const hasWidth = Boolean(attrs.width && /^\d+/.test(attrs.width));
    const hasHeight = Boolean(attrs.height && /^\d+/.test(attrs.height));
    const hasDimensions = hasWidth && hasHeight;
    if (!hasDimensions) {
      imagesMissingDimensions += 1;
    }

    const loading = attrs.loading ? attrs.loading.toLowerCase() : null;
    if (imagesTotal === 1 && loading === 'lazy') {
      heroImageLazyLoaded = true;
    }

    const lowerSrc = src.split('?')[0].toLowerCase();
    const isModernFormat =
      lowerSrc.endsWith('.webp') ||
      lowerSrc.endsWith('.avif') ||
      lowerSrc.endsWith('.svg') ||
      src.startsWith('data:image/svg');
    if (!isModernFormat && /\.(jpe?g|png|gif|bmp)$/i.test(lowerSrc)) {
      imagesLegacyFormat += 1;
    }

    if (imageSamples.length < 15) {
      imageSamples.push({
        src: src.slice(0, 220),
        alt: hasAlt ? (isDecorative ? '(decorative empty)' : attrs.alt.slice(0, 80)) : null,
        hasDimensions,
        loading,
        fetchPriority: attrs.fetchpriority ? attrs.fetchpriority.toLowerCase() : null,
        isModernFormat,
      });
    }
  }

  // Link audit
  const genericAnchorRe = /^(click here|read more|learn more|here|more|details|link)$/i;
  let linksTotal = 0;
  let linksInternal = 0;
  let linksExternal = 0;
  let emptyAnchors = 0;
  let genericAnchors = 0;
  let unsafeBlankTargets = 0;

  const targetHost = new URL(finalUrl).hostname.toLowerCase().replace(/^www\./, '');
  for (const match of cleanedBody.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)) {
    const attrs = parseTagAttributes(match[1]);
    const href = (attrs.href || '').trim();
    if (!href || href.startsWith('#') || href.startsWith('javascript:')) continue;

    linksTotal += 1;
    if (!href.startsWith('mailto:') && !href.startsWith('tel:')) {
      try {
        const resolved = new URL(href, finalUrl);
        const linkHost = resolved.hostname.toLowerCase().replace(/^www\./, '');
        if (linkHost === targetHost) {
          linksInternal += 1;
        } else {
          linksExternal += 1;
        }
      } catch {
        linksInternal += 1;
      }
    }

    const innerText = stripTags(match[2]);
    const hasAccessibleLabel = Boolean(
      attrs['aria-label'] ||
        attrs.title ||
        innerText ||
        /<img\b[^>]+alt=["'][^"']+["']/i.test(match[2])
    );
    if (!hasAccessibleLabel) {
      emptyAnchors += 1;
    } else if (innerText && genericAnchorRe.test(innerText)) {
      genericAnchors += 1;
    }

    if ((attrs.target || '').toLowerCase() === '_blank') {
      const rel = (attrs.rel || '').toLowerCase();
      if (!rel.includes('noopener') && !rel.includes('noreferrer')) {
        unsafeBlankTargets += 1;
      }
    }
  }

  const xRobotsTag = headers.get('x-robots-tag') || '';
  const combinedRobots = `${robotsMeta} ${xRobotsTag}`.toLowerCase();
  const isIndexable = !combinedRobots.includes('noindex');

  const canonicalMatchesFinalUrl = Boolean(
    canonicalUrl &&
      normalizeUrlForCompare(canonicalUrl) === normalizeUrlForCompare(finalUrl)
  );

  return {
    title,
    titleLength: title.length,
    titlePixelWidth: estimateSerpPixelWidth(title, 18),
    metaDescription,
    metaDescriptionLength: metaDescription.length,
    metaDescriptionPixelWidth: estimateSerpPixelWidth(metaDescription, 14),
    canonicalUrl,
    canonicalMatchesFinalUrl,
    robotsMeta,
    xRobotsTag,
    isIndexable,
    lang,
    viewport,
    hreflangCount,
    h1Count: h1Texts.length,
    h1Texts,
    h2Count,
    h3Count,
    headingsSample,
    wordCount,
    htmlBytes: Buffer.byteLength(html, 'utf8'),
    domElementEstimate,
    inlineScriptBytes,
    inlineStyleBytes,
    renderBlockingStylesheets: [...new Set(renderBlockingStylesheets)].slice(0, 12),
    blockingHeadScripts: [...new Set(blockingHeadScripts)].slice(0, 12),
    externalScriptDomains: [...scriptHosts].slice(0, 15),
    externalFontLinks: [...new Set(externalFontLinks)].slice(0, 8),
    preloadedAssetsCount,
    preconnectCount,
    imagesTotal,
    imagesMissingAlt,
    imagesMissingDimensions,
    imagesLegacyFormat,
    heroImageLazyLoaded,
    imageSamples,
    links: {
      total: linksTotal,
      internal: linksInternal,
      external: linksExternal,
      emptyAnchors,
      genericAnchors,
      unsafeBlankTargets,
    },
    openGraph: {
      title: metaMap.get('og:title') || '',
      description: metaMap.get('og:description') || '',
      image: metaMap.get('og:image') || '',
      url: metaMap.get('og:url') || '',
    },
    twitterCard: {
      card: metaMap.get('twitter:card') || '',
      image: metaMap.get('twitter:image') || '',
    },
    jsonLdBlocksCount,
    jsonLdInvalidCount,
    jsonLdTypes: [...jsonLdTypes].slice(0, 16),
    securityHeaders: {
      hsts: Boolean(headers.get('strict-transport-security')),
      csp: Boolean(headers.get('content-security-policy')),
      xContentTypeOptions:
        (headers.get('x-content-type-options') || '').toLowerCase() === 'nosniff',
      referrerPolicy: Boolean(headers.get('referrer-policy')),
      cacheControl: headers.get('cache-control') || '',
      contentEncoding: headers.get('content-encoding') || '',
      serverHeader: headers.get('server') || headers.get('x-powered-by') || '',
    },
  };
}

/* ============================================================================
 * Google PageSpeed Insights v5 API Integration (Optional Live Enrichment)
 * ========================================================================== */

interface PsiAuditRaw {
  id?: string;
  title?: string;
  description?: string;
  score?: number | null;
  numericValue?: number;
  numericUnit?: string;
  displayValue?: string;
  details?: {
    overallSavingsMs?: number;
    overallSavingsBytes?: number;
    items?: Array<Record<string, unknown>>;
  };
}

interface PsiCategoryRaw {
  score?: number | null;
}

interface PsiApiResponse {
  loadingExperience?: {
    overall_category?: string;
    origin_fallback?: boolean;
    metrics?: Record<
      string,
      {
        percentile?: number;
        category?: string;
      }
    >;
  };
  lighthouseResult?: {
    categories?: Record<string, PsiCategoryRaw>;
    audits?: Record<string, PsiAuditRaw>;
  };
}

function rateCwvValue(
  metric: 'lcp' | 'inp' | 'cls' | 'fcp' | 'tbt' | 'ttfb' | 'si',
  value: number | null
): MetricRating {
  if (value === null || Number.isNaN(value)) return 'unknown';
  switch (metric) {
    case 'lcp':
      return value <= 2500 ? 'good' : value <= 4000 ? 'needs-improvement' : 'poor';
    case 'fcp':
      return value <= 1800 ? 'good' : value <= 3000 ? 'needs-improvement' : 'poor';
    case 'cls':
      return value <= 0.1 ? 'good' : value <= 0.25 ? 'needs-improvement' : 'poor';
    case 'inp':
    case 'tbt':
      return value <= 200 ? 'good' : value <= 500 ? 'needs-improvement' : 'poor';
    case 'ttfb':
      return value <= 800 ? 'good' : value <= 1800 ? 'needs-improvement' : 'poor';
    case 'si':
      return value <= 3400 ? 'good' : value <= 5800 ? 'needs-improvement' : 'poor';
  }
}

function formatMsOrSec(ms: number | null): string {
  if (ms === null || Number.isNaN(ms)) return '—';
  if (ms >= 1000) return `${(ms / 1000).toFixed(2)} s`;
  return `${Math.round(ms)} ms`;
}

async function fetchPsiReport(
  targetUrl: string,
  strategy: AuditStrategy
): Promise<{
  summary: PsiLighthouseSummary;
  lighthouseRecommendations: StructuredRecommendation[];
}> {
  const apiKey = process.env.PSI_API_KEY?.trim();
  const params = new URLSearchParams();
  params.set('url', targetUrl);
  params.set('strategy', strategy);
  params.append('category', 'performance');
  params.append('category', 'seo');
  params.append('category', 'accessibility');
  params.append('category', 'best-practices');
  if (apiKey) {
    params.set('key', apiKey);
  }

  const psiEndpoint = `https://www.googleapis.com/pagespeedonline/v5/runPagespeed?${params.toString()}`;

  try {
    const res = await fetch(psiEndpoint, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(PSI_TIMEOUT_MS),
    });

    if (!res.ok) {
      const reason =
        res.status === 429
          ? 'Google PageSpeed Insights rate-limited this unkeyed request (add PSI_API_KEY in server environment for dedicated quota). Live HTML/CWV inspection still completed below.'
          : `Google PageSpeed Insights returned HTTP ${res.status}. Live HTML/CWV inspection still completed below.`;
      return {
        summary: {
          status: 'unavailable',
          strategy,
          fetchedAt: new Date().toISOString(),
          unavailableReason: reason,
          scores: { performance: null, seo: null, accessibility: null, bestPractices: null },
          labMetrics: [],
          fieldMetrics: { metrics: [] },
        },
        lighthouseRecommendations: [],
      };
    }

    const data = (await res.json()) as PsiApiResponse;
    const cats = data.lighthouseResult?.categories || {};
    const audits = data.lighthouseResult?.audits || {};

    const toPct = (c?: PsiCategoryRaw) =>
      typeof c?.score === 'number' ? Math.round(c.score * 100) : null;

    const extractLabMetric = (
      id: WebVitalMetric['id'],
      auditKey: string,
      label: string,
      targetValue: string
    ): WebVitalMetric | null => {
      const a = audits[auditKey];
      if (!a || typeof a.numericValue !== 'number') return null;
      const val = a.numericValue;
      return {
        id,
        label,
        valueMsOrScore: id === 'cls' ? Number(val.toFixed(3)) : Math.round(val),
        displayValue:
          a.displayValue ||
          (id === 'cls' ? val.toFixed(3) : formatMsOrSec(val)),
        targetValue,
        rating: rateCwvValue(id, val),
        source: 'psi-lab',
      };
    };

    const labMetrics = [
      extractLabMetric('lcp', 'largest-contentful-paint', 'Largest Contentful Paint (LCP)', '≤ 2.5 s'),
      extractLabMetric('tbt', 'total-blocking-time', 'Total Blocking Time (TBT)', '≤ 200 ms'),
      extractLabMetric('cls', 'cumulative-layout-shift', 'Cumulative Layout Shift (CLS)', '≤ 0.10'),
      extractLabMetric('fcp', 'first-contentful-paint', 'First Contentful Paint (FCP)', '≤ 1.8 s'),
      extractLabMetric('si', 'speed-index', 'Speed Index', '≤ 3.4 s'),
      extractLabMetric('ttfb', 'server-response-time', 'Server Response (TTFB)', '≤ 800 ms'),
    ].filter((m): m is WebVitalMetric => Boolean(m));

    const cruxRaw = data.loadingExperience?.metrics || {};
    const fieldMetricsList: WebVitalMetric[] = [];
    if (typeof cruxRaw.LARGEST_CONTENTFUL_PAINT_MS?.percentile === 'number') {
      const v = cruxRaw.LARGEST_CONTENTFUL_PAINT_MS.percentile;
      fieldMetricsList.push({
        id: 'lcp',
        label: 'CrUX Field LCP (p75)',
        valueMsOrScore: v,
        displayValue: formatMsOrSec(v),
        targetValue: '≤ 2.5 s',
        rating: rateCwvValue('lcp', v),
        source: 'psi-field',
      });
    }
    if (typeof cruxRaw.INTERACTION_TO_NEXT_PAINT?.percentile === 'number') {
      const v = cruxRaw.INTERACTION_TO_NEXT_PAINT.percentile;
      fieldMetricsList.push({
        id: 'inp',
        label: 'CrUX Field INP (p75)',
        valueMsOrScore: v,
        displayValue: `${v} ms`,
        targetValue: '≤ 200 ms',
        rating: rateCwvValue('inp', v),
        source: 'psi-field',
      });
    }
    if (typeof cruxRaw.CUMULATIVE_LAYOUT_SHIFT_SCORE?.percentile === 'number') {
      const v = cruxRaw.CUMULATIVE_LAYOUT_SHIFT_SCORE.percentile / 100;
      fieldMetricsList.push({
        id: 'cls',
        label: 'CrUX Field CLS (p75)',
        valueMsOrScore: v,
        displayValue: v.toFixed(2),
        targetValue: '≤ 0.10',
        rating: rateCwvValue('cls', v),
        source: 'psi-field',
      });
    }
    if (typeof cruxRaw.EXPERIMENTAL_TIME_TO_FIRST_BYTE?.percentile === 'number') {
      const v = cruxRaw.EXPERIMENTAL_TIME_TO_FIRST_BYTE.percentile;
      fieldMetricsList.push({
        id: 'ttfb',
        label: 'CrUX Field TTFB (p75)',
        valueMsOrScore: v,
        displayValue: formatMsOrSec(v),
        targetValue: '≤ 800 ms',
        rating: rateCwvValue('ttfb', v),
        source: 'psi-field',
      });
    }

    // Convert high-signal Lighthouse opportunities into structured recommendations
    const lighthouseAuditMapping: Array<{
      keys: string[];
      category: RecommendationCategory;
      tags: StructuredRecommendation['tags'];
      target: string;
      steps: string[];
    }> = [
      {
        keys: ['render-blocking-insight', 'render-blocking-resources'],
        category: 'lcp',
        tags: ['LCP', 'FCP'],
        target: '0 blocking head requests',
        steps: [
          'Inline critical above-the-fold CSS or split non-critical styles with media queries / async loading.',
          'Move synchronous scripts out of <head> or add defer / async attributes.',
        ],
      },
      {
        keys: ['unused-javascript', 'bootup-time', 'mainthread-work-breakdown', 'long-tasks'],
        category: 'inp',
        tags: ['INP'],
        target: 'Total Blocking Time ≤ 200 ms',
        steps: [
          'Code-split non-essential widgets, analytics, and route bundles using dynamic import().',
          'Remove unused WordPress plugin scripts on pages where they do not render UI.',
        ],
      },
      {
        keys: ['modern-image-formats', 'uses-optimized-images', 'offscreen-images', 'lcp-discovery-insight'],
        category: 'lcp',
        tags: ['LCP'],
        target: 'AVIF/WebP + eager fetchpriority="high" hero',
        steps: [
          'Serve images in AVIF or WebP with explicit srcset widths sized for mobile viewports.',
          'Ensure the hero LCP image uses fetchpriority="high" and never loading="lazy".',
        ],
      },
      {
        keys: ['uses-long-cache-ttl'],
        category: 'security-caching',
        tags: ['LCP', 'TTFB'],
        target: 'max-age=31536000, immutable for hashed assets',
        steps: [
          'Configure CDN/origin headers for versioned static assets (JS, CSS, WOFF2, images) with long Cache-Control lifetimes.',
          'Keep HTML documents short-cached or revalidated cleanly so updates deploy immediately.',
        ],
      },
      {
        keys: ['layout-shifts', 'unsized-images'],
        category: 'cls',
        tags: ['CLS'],
        target: 'CLS ≤ 0.10',
        steps: [
          'Set explicit width and height attributes or CSS aspect-ratio boxes on every image, embed, and banner.',
          'Avoid injecting promotional bars or hydration skeletons above existing viewport content.',
        ],
      },
      {
        keys: ['color-contrast', 'target-size'],
        category: 'on-page-seo',
        tags: ['A11y', 'SEO'],
        target: 'WCAG 2.2 AA contrast ≥ 4.5:1 & 24px+ targets',
        steps: [
          'Darken subtle foreground text or lighten card surfaces to meet 4.5:1 normal text contrast.',
          'Ensure mobile interactive buttons and links meet touch-target spacing guidelines.',
        ],
      },
    ];

    const lighthouseRecs: StructuredRecommendation[] = [];
    for (const mapItem of lighthouseAuditMapping) {
      const matchedAudit = mapItem.keys
        .map((k) => ({ key: k, audit: audits[k] }))
        .find((x) => x.audit && typeof x.audit.score === 'number' && x.audit.score < 0.9);
      if (!matchedAudit?.audit) continue;

      const audit = matchedAudit.audit;
      const score = audit.score ?? 1;
      const severity: RecommendationSeverity = score < 0.5 ? 'high' : 'medium';
      const savingsMs = audit.details?.overallSavingsMs;
      const savingsBytes = audit.details?.overallSavingsBytes;
      const gainParts: string[] = [];
      if (typeof savingsMs === 'number' && savingsMs >= 50) {
        gainParts.push(`~${Math.round(savingsMs)} ms faster`);
      }
      if (typeof savingsBytes === 'number' && savingsBytes >= 4096) {
        gainParts.push(`~${Math.round(savingsBytes / 1024)} KiB saved`);
      }

      const affectedItems: string[] = [];
      if (Array.isArray(audit.details?.items)) {
        for (const row of audit.details.items.slice(0, 5)) {
          const urlVal = typeof row.url === 'string' ? row.url : '';
          const nodeLabel =
            typeof (row.node as { snippet?: unknown } | undefined)?.snippet === 'string'
              ? String((row.node as { snippet?: string }).snippet)
              : '';
          const val = urlVal || nodeLabel;
          if (val) affectedItems.push(val.slice(0, 140));
        }
      }

      lighthouseRecs.push({
        id: `lh-${matchedAudit.key}`,
        source: 'lighthouse',
        category: mapItem.category,
        tags: mapItem.tags,
        severity,
        title: `Lighthouse: ${audit.title || matchedAudit.key}`,
        measuredValue: audit.displayValue || `${Math.round(score * 100)}/100 check`,
        targetValue: mapItem.target,
        summary: (audit.description || '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').slice(0, 260),
        affectedItems: affectedItems.length ? affectedItems : undefined,
        actionSteps: mapItem.steps,
        estimatedGain: gainParts.join(' · ') || undefined,
      });
    }

    return {
      summary: {
        status: 'ok',
        strategy,
        fetchedAt: new Date().toISOString(),
        scores: {
          performance: toPct(cats.performance),
          seo: toPct(cats.seo),
          accessibility: toPct(cats.accessibility),
          bestPractices: toPct(cats['best-practices']),
        },
        labMetrics,
        fieldMetrics: {
          overallCategory: data.loadingExperience?.overall_category,
          originFallback: data.loadingExperience?.origin_fallback,
          metrics: fieldMetricsList,
        },
      },
      lighthouseRecommendations: lighthouseRecs,
    };
  } catch (err) {
    return {
      summary: {
        status: 'unavailable',
        strategy,
        fetchedAt: new Date().toISOString(),
        unavailableReason:
          err instanceof Error && err.name === 'AbortError'
            ? 'Google PageSpeed Insights timed out after 22s; showing live server-measured HTTP, DOM, and SEO audit results.'
            : 'Could not reach Google PageSpeed Insights; showing live server-measured HTTP, DOM, and SEO audit results.',
        scores: { performance: null, seo: null, accessibility: null, bestPractices: null },
        labMetrics: [],
        fieldMetrics: { metrics: [] },
      },
      lighthouseRecommendations: [],
    };
  }
}

/* ============================================================================
 * Structured Recommendations & Score Synthesis
 * ========================================================================== */

export function buildStructuredRecommendationsAndScores(params: {
  finalUrl: string;
  httpStatus: number;
  redirects: RedirectHop[];
  ttfbMs: number;
  totalFetchMs: number;
  httpsEnforced: boolean;
  telemetry: HtmlSeoTelemetry;
  psi: PsiLighthouseSummary;
  lighthouseRecs: StructuredRecommendation[];
}): {
  recommendations: StructuredRecommendation[];
  scores: CwvSeoAuditReport['scores'];
  vitals: WebVitalMetric[];
  headline: string;
} {
  const {
    finalUrl,
    redirects,
    ttfbMs,
    httpsEnforced,
    telemetry,
    psi,
    lighthouseRecs,
  } = params;

  const recs: StructuredRecommendation[] = [];

  // 1. TTFB & Server Response (LCP / TTFB)
  if (ttfbMs > 1200) {
    recs.push({
      id: 'dom-ttfb-slow',
      source: 'html-inspector',
      category: 'lcp',
      tags: ['TTFB', 'LCP'],
      severity: 'critical',
      title: 'Slow Time to First Byte (TTFB) delays Largest Contentful Paint',
      measuredValue: `${ttfbMs} ms`,
      targetValue: '≤ 600 ms (≤ 800 ms max)',
      summary:
        'The origin server took over 1.2 seconds just to send the first HTTP response byte, delaying every downstream asset and LCP render.',
      actionSteps: [
        'Enable full-page edge caching / Cloudflare CDN caching for anonymous HTML routes.',
        'For WordPress, enable Redis/Memcached object caching and upgrade PHP 8.2+ OPcache.',
        'Audit redirect hops and slow database queries before first byte.',
      ],
      estimatedGain: `Up to -${Math.max(300, ttfbMs - 400)} ms faster LCP`,
    });
  } else if (ttfbMs > 600) {
    recs.push({
      id: 'dom-ttfb-moderate',
      source: 'html-inspector',
      category: 'lcp',
      tags: ['TTFB', 'LCP'],
      severity: 'medium',
      title: 'Optimize Time to First Byte (TTFB) via edge HTML caching',
      measuredValue: `${ttfbMs} ms`,
      targetValue: '≤ 600 ms',
      summary:
        'Server response headers arrived cleanly under 1.2s, but tightening origin/edge caching will give extra LCP headroom on slow 4G connections.',
      actionSteps: [
        'Add stale-while-revalidate caching or CDN edge HTML caching where appropriate.',
        'Pre-compress static assets with Brotli (br) to cut initial transfer latency.',
      ],
    });
  } else {
    recs.push({
      id: 'dom-ttfb-pass',
      source: 'html-inspector',
      category: 'lcp',
      tags: ['TTFB', 'LCP'],
      severity: 'pass',
      title: 'Fast initial server response (TTFB)',
      measuredValue: `${ttfbMs} ms`,
      targetValue: '≤ 600 ms',
      summary: 'The audited URL returned initial response headers within the fast Core Web Vitals threshold.',
      actionSteps: ['Maintain origin page caching and Brotli/Gzip compression.'],
    });
  }

  // 2. Hero LCP image anti-patterns
  if (telemetry.heroImageLazyLoaded) {
    recs.push({
      id: 'dom-lcp-lazy-hero',
      source: 'html-inspector',
      category: 'lcp',
      tags: ['LCP'],
      severity: 'critical',
      title: 'First/Hero image uses loading="lazy" (Core Web Vitals LCP anti-pattern)',
      measuredValue: 'loading="lazy" on #1 <img>',
      targetValue: 'loading="eager" + fetchpriority="high"',
      summary:
        'Lazy-loading the top above-the-fold image forces the browser to wait for layout intersection before downloading the primary hero visual.',
      affectedItems: telemetry.imageSamples.slice(0, 1).map((i) => i.src),
      actionSteps: [
        'Remove loading="lazy" from the primary above-the-fold hero <img>.',
        'Add fetchpriority="high" and decoding="sync" on the hero image element.',
        'Optionally add <link rel="preload" as="image" href="..."> for hero visuals.',
      ],
      estimatedGain: 'Substantial LCP reduction',
    });
  }

  // 3. Render-blocking head CSS & scripts
  if (telemetry.renderBlockingStylesheets.length > 1) {
    recs.push({
      id: 'dom-render-blocking-css',
      source: 'html-inspector',
      category: 'lcp',
      tags: ['LCP', 'FCP'],
      severity: telemetry.renderBlockingStylesheets.length >= 4 ? 'high' : 'medium',
      title: 'Render-blocking CSS stylesheets in <head>',
      measuredValue: `${telemetry.renderBlockingStylesheets.length} stylesheets`,
      targetValue: '≤ 1 critical stylesheet (or inlined critical CSS)',
      summary:
        'Multiple external stylesheets in <head> block first paint and Largest Contentful Paint until all CSS files download and parse.',
      affectedItems: telemetry.renderBlockingStylesheets.slice(0, 6),
      actionSteps: [
        'Inline small critical CSS or consolidate stylesheet bundles to a single CSS file.',
        'Defer non-critical CSS (theme extras, plugin styles) below the fold.',
      ],
    });
  }

  if (telemetry.blockingHeadScripts.length > 0) {
    recs.push({
      id: 'dom-blocking-head-js',
      source: 'html-inspector',
      category: 'inp',
      tags: ['INP', 'LCP', 'FCP'],
      severity: telemetry.blockingHeadScripts.length >= 3 ? 'critical' : 'high',
      title: 'Parser-blocking <script> tags in <head> without defer/async',
      measuredValue: `${telemetry.blockingHeadScripts.length} blocking scripts`,
      targetValue: '0 blocking scripts in <head>',
      summary:
        'Synchronous JavaScript inside <head> halts HTML parsing and competes with user interactions on the main thread.',
      affectedItems: telemetry.blockingHeadScripts.slice(0, 6),
      actionSteps: [
        'Add defer (preferred for execution order) or async to external script tags.',
        'Use type="module" for modern bundles, which defer automatically.',
      ],
      estimatedGain: 'Improves FCP, LCP & INP responsiveness',
    });
  } else {
    recs.push({
      id: 'dom-blocking-head-js-pass',
      source: 'html-inspector',
      category: 'inp',
      tags: ['INP', 'FCP'],
      severity: 'pass',
      title: 'Zero synchronous parser-blocking scripts in <head>',
      measuredValue: '0 blocking head scripts',
      targetValue: '0 blocking head scripts',
      summary: 'All head scripts either use defer/async/module attributes or execute asynchronously.',
      actionSteps: ['Keep third-party analytics and widgets deferred or loaded on idle.'],
    });
  }

  // 4. DOM Size & Main Thread INP risks
  if (telemetry.domElementEstimate > 1500) {
    recs.push({
      id: 'dom-excessive-nodes',
      source: 'html-inspector',
      category: 'inp',
      tags: ['INP', 'CLS'],
      severity: telemetry.domElementEstimate > 2500 ? 'high' : 'medium',
      title: 'Large DOM size increases style recalculation & INP interaction cost',
      measuredValue: `~${telemetry.domElementEstimate.toLocaleString()} HTML tags`,
      targetValue: '≤ 1,500 DOM elements',
      summary:
        'Oversized DOM trees slow down style recalculation, memory usage, and interaction responsiveness (INP) on mid-tier mobile devices.',
      actionSteps: [
        'Replace nested wrapper <div> elements from page builders with semantic CSS Grid/Flexbox.',
        'Paginate or lazy-render long accordion/FAQ/archive sections instead of mounting all nodes upfront.',
      ],
    });
  }

  // 5. Image dimensions (CLS) & formats (LCP payload)
  if (telemetry.imagesMissingDimensions > 0) {
    const missingSamples = telemetry.imageSamples
      .filter((i) => !i.hasDimensions)
      .slice(0, 5)
      .map((i) => i.src);
    recs.push({
      id: 'dom-cls-image-dimensions',
      source: 'html-inspector',
      category: 'cls',
      tags: ['CLS'],
      severity: telemetry.imagesMissingDimensions >= 3 ? 'high' : 'medium',
      title: 'Images missing explicit width and height attributes (CLS risk)',
      measuredValue: `${telemetry.imagesMissingDimensions}/${telemetry.imagesTotal} missing dimensions`,
      targetValue: '0 images missing width/height',
      summary:
        'Without explicit width and height HTML attributes (or CSS aspect-ratio), the browser reserves 0px height before image download, causing layout jumps.',
      affectedItems: missingSamples,
      actionSteps: [
        'Add intrinsic width="..." and height="..." HTML attributes on every <img> tag.',
        'Ensure CSS applies height: auto; alongside width attributes so responsive scaling preserves aspect ratio.',
      ],
      estimatedGain: 'Prevents unexpected layout shifts (CLS)',
    });
  } else if (telemetry.imagesTotal > 0) {
    recs.push({
      id: 'dom-cls-image-dimensions-pass',
      source: 'html-inspector',
      category: 'cls',
      tags: ['CLS'],
      severity: 'pass',
      title: 'All images declare explicit width & height dimensions',
      measuredValue: `${telemetry.imagesTotal}/${telemetry.imagesTotal} sized`,
      targetValue: '100% sized',
      summary: 'Browser layout reserves image aspect ratios before assets download, protecting CLS.',
      actionSteps: ['Keep intrinsic width/height attributes on future image uploads.'],
    });
  }

  if (telemetry.imagesLegacyFormat > 0) {
    const legacySamples = telemetry.imageSamples
      .filter((i) => !i.isModernFormat)
      .slice(0, 5)
      .map((i) => i.src);
    recs.push({
      id: 'dom-legacy-image-formats',
      source: 'html-inspector',
      category: 'lcp',
      tags: ['LCP'],
      severity: telemetry.imagesLegacyFormat >= 4 ? 'high' : 'medium',
      title: 'Serve modern WebP or AVIF image formats instead of JPEG/PNG',
      measuredValue: `${telemetry.imagesLegacyFormat} legacy raster images`,
      targetValue: '0 unoptimised JPEG/PNG images',
      summary:
        'WebP and AVIF typically cut image byte transfer by 30–65% compared to JPEG/PNG, accelerating LCP image delivery on mobile.',
      affectedItems: legacySamples,
      actionSteps: [
        'Convert hero and content images to AVIF/WebP and wrap fallbacks in <picture> if needed.',
        'Use responsive srcset sizes so mobile phones do not download 1920px desktop assets.',
      ],
    });
  }

  // 6. External Font Preconnect / Self-Hosting
  if (telemetry.externalFontLinks.length > 0 && telemetry.preconnectCount === 0) {
    recs.push({
      id: 'dom-font-preconnect',
      source: 'html-inspector',
      category: 'cls',
      tags: ['FCP', 'CLS', 'LCP'],
      severity: 'medium',
      title: 'External font stylesheet without preconnect or self-hosted WOFF2',
      measuredValue: `${telemetry.externalFontLinks.length} external font URLs`,
      targetValue: 'Self-hosted .woff2 or preconnect + font-display: swap',
      summary:
        'Loading third-party font CSS adds DNS/TLS round trips before text can swap, worsening FCP and layout shifts.',
      affectedItems: telemetry.externalFontLinks,
      actionSteps: [
        'Self-host WOFF2 font subsets locally under the same origin to eliminate external CSS chains.',
        'Set font-display: swap and preload the primary heading/body WOFF2 face.',
      ],
    });
  }

  // 7. Compression & HTML Weight
  if (
    telemetry.htmlBytes > 90_000 &&
    !telemetry.securityHeaders.contentEncoding.toLowerCase().includes('br') &&
    !telemetry.securityHeaders.contentEncoding.toLowerCase().includes('gzip')
  ) {
    recs.push({
      id: 'dom-missing-compression',
      source: 'html-inspector',
      category: 'security-caching',
      tags: ['LCP', 'FCP'],
      severity: 'high',
      title: 'Enable Brotli or Gzip compression on HTML responses',
      measuredValue: `${Math.round(telemetry.htmlBytes / 1024)} KB uncompressed`,
      targetValue: 'Content-Encoding: br or gzip',
      summary: 'Large HTML payloads sent without compression waste bandwidth and increase time to render.',
      actionSteps: ['Enable Brotli (br) / Gzip compression at Nginx, Apache, Cloudflare, or Express compression layer.'],
    });
  }

  // 8. HTTPS & Redirect Chain (Technical SEO)
  if (!httpsEnforced) {
    recs.push({
      id: 'seo-https-missing',
      source: 'html-inspector',
      category: 'technical-seo',
      tags: ['SEO', 'Security'],
      severity: 'critical',
      title: 'Final destination is not served over HTTPS',
      measuredValue: finalUrl.split(':')[0]?.toUpperCase() || 'HTTP',
      targetValue: 'HTTPS (TLS 1.2/1.3)',
      summary: 'Search engines treat HTTPS as a ranking & trust baseline and browsers mark HTTP pages as Not Secure.',
      actionSteps: ['Install a valid TLS certificate and issue a 301 redirect from http:// to https://.'],
    });
  }

  if (redirects.length > 1) {
    recs.push({
      id: 'seo-redirect-chain',
      source: 'html-inspector',
      category: 'technical-seo',
      tags: ['SEO', 'TTFB'],
      severity: 'medium',
      title: 'Multi-hop redirect chain before final HTML response',
      measuredValue: `${redirects.length} redirects`,
      targetValue: '0–1 redirect hops',
      summary: 'Each redirect hop adds a full network round trip to TTFB and leaks crawl budget.',
      affectedItems: redirects.map((r) => `${r.status} → ${r.url}`),
      actionSteps: ['Point links, sitemaps, and DNS rules directly to the final canonical https:// URL with a single 301 hop max.'],
    });
  }

  // 9. Indexability & Canonical (Technical SEO)
  if (!telemetry.isIndexable) {
    recs.push({
      id: 'seo-noindex-detected',
      source: 'html-inspector',
      category: 'technical-seo',
      tags: ['SEO'],
      severity: 'critical',
      title: 'Page is blocked from indexing (noindex directive present)',
      measuredValue: telemetry.robotsMeta || telemetry.xRobotsTag,
      targetValue: 'index, follow (for public landing pages)',
      summary: 'Search engines will drop this URL from search results while noindex is active.',
      actionSteps: [
        'Remove noindex from <meta name="robots"> or X-Robots-Tag headers if this page should rank organically.',
        'Keep noindex only on admin, internal utility, or private routes.',
      ],
    });
  }

  if (!telemetry.canonicalUrl) {
    recs.push({
      id: 'seo-missing-canonical',
      source: 'html-inspector',
      category: 'technical-seo',
      tags: ['SEO'],
      severity: 'high',
      title: 'Missing <link rel="canonical"> tag',
      measuredValue: 'Not declared',
      targetValue: 'Self-referencing canonical URL',
      summary: 'Missing canonical tags expose pages to duplicate-URL indexing across query parameters and trailing-slash variants.',
      actionSteps: [`Add <link rel="canonical" href="${finalUrl}" /> inside <head>.`],
    });
  } else if (!telemetry.canonicalMatchesFinalUrl) {
    recs.push({
      id: 'seo-canonical-mismatch',
      source: 'html-inspector',
      category: 'technical-seo',
      tags: ['SEO'],
      severity: 'medium',
      title: 'Canonical URL differs from audited destination URL',
      measuredValue: telemetry.canonicalUrl,
      targetValue: finalUrl,
      summary: 'Search engines treat this page as an alternate copy consolidating ranking signals into the declared canonical URL.',
      actionSteps: [
        'Confirm the canonical target is intentional (e.g. UTM parameters consolidated).',
        'If this URL should rank independently, update its canonical tag to match itself.',
      ],
    });
  } else {
    recs.push({
      id: 'seo-canonical-pass',
      source: 'html-inspector',
      category: 'technical-seo',
      tags: ['SEO'],
      severity: 'pass',
      title: 'Valid self-referencing canonical URL declared',
      measuredValue: telemetry.canonicalUrl,
      targetValue: 'Exact canonical match',
      summary: 'Search crawlers receive an unambiguous canonical signal matching the live URL.',
      actionSteps: ['Ensure internal links and sitemap.xml point to the same canonical trailing-slash format.'],
    });
  }

  if (!telemetry.lang) {
    recs.push({
      id: 'seo-missing-html-lang',
      source: 'html-inspector',
      category: 'technical-seo',
      tags: ['SEO', 'A11y'],
      severity: 'medium',
      title: 'Missing lang attribute on <html> root element',
      measuredValue: 'Missing <html lang="...">',
      targetValue: 'e.g. lang="en-GB"',
      summary: 'Screen readers and search engines rely on the document lang attribute for pronunciation and regional targeting.',
      actionSteps: ['Set <html lang="en-GB"> (or your primary locale) on the root HTML document.'],
    });
  }

  if (!telemetry.viewport || !/width\s*=\s*device-width/i.test(telemetry.viewport)) {
    recs.push({
      id: 'seo-missing-viewport',
      source: 'html-inspector',
      category: 'technical-seo',
      tags: ['SEO', 'A11y'],
      severity: 'critical',
      title: 'Missing responsive mobile viewport meta tag',
      measuredValue: telemetry.viewport || 'Not found',
      targetValue: 'width=device-width, initial-scale=1',
      summary: 'Without width=device-width, mobile browsers render desktop layouts zoomed out and fail mobile-friendliness checks.',
      actionSteps: ['Include <meta name="viewport" content="width=device-width, initial-scale=1" /> in <head>.'],
    });
  }

  // 10. On-Page Title, Meta Description, Headings & Image Alt
  if (!telemetry.title) {
    recs.push({
      id: 'seo-missing-title',
      source: 'html-inspector',
      category: 'on-page-seo',
      tags: ['SEO'],
      severity: 'critical',
      title: 'Missing <title> tag',
      measuredValue: '0 characters',
      targetValue: '30–60 chars (≤ 580px)',
      summary: 'The <title> tag is the primary on-page topical signal for both Google Search and AI search synthesis.',
      actionSteps: ['Add a unique, keyword-focused <title> tag between 40 and 60 characters.'],
    });
  } else if (telemetry.titleLength < 25 || telemetry.titleLength > 62 || telemetry.titlePixelWidth > 580) {
    recs.push({
      id: 'seo-title-length',
      source: 'html-inspector',
      category: 'on-page-seo',
      tags: ['SEO'],
      severity: telemetry.titleLength > 70 ? 'high' : 'medium',
      title:
        telemetry.titleLength < 25
          ? 'Page <title> is too short for full SERP intent coverage'
          : 'Page <title> exceeds recommended Google SERP pixel width',
      measuredValue: `${telemetry.titleLength} chars (~${telemetry.titlePixelWidth}px)`,
      targetValue: '30–60 chars (≤ 580px)',
      summary:
        telemetry.titleLength < 25
          ? 'Short titles miss valuable organic keyword specificity and CTR context.'
          : 'Titles wider than ~580px are truncated with ellipses in Google Search results.',
      actionSteps: [
        'Front-load the primary keyword and brand/location modifier within 50–60 characters.',
        'Check pixel truncation using the SERP Preview below.',
      ],
    });
  } else {
    recs.push({
      id: 'seo-title-pass',
      source: 'html-inspector',
      category: 'on-page-seo',
      tags: ['SEO'],
      severity: 'pass',
      title: 'Optimal <title> length and SERP pixel width',
      measuredValue: `${telemetry.titleLength} chars (~${telemetry.titlePixelWidth}px)`,
      targetValue: '30–60 chars (≤ 580px)',
      summary: 'The title renders cleanly without Google SERP truncation.',
      actionSteps: ['Keep primary intent keyword near the start of the title.'],
    });
  }

  if (!telemetry.metaDescription) {
    recs.push({
      id: 'seo-missing-desc',
      source: 'html-inspector',
      category: 'on-page-seo',
      tags: ['SEO'],
      severity: 'high',
      title: 'Missing meta description',
      measuredValue: '0 characters',
      targetValue: '110–155 chars (≤ 920px)',
      summary: 'Without a meta description, search engines auto-extract arbitrary snippets from body navigation or boilerplate.',
      actionSteps: ['Write a concise 120–155 character summary explaining the page value and next step.'],
    });
  } else if (telemetry.metaDescriptionLength < 70 || telemetry.metaDescriptionLength > 160) {
    recs.push({
      id: 'seo-desc-length',
      source: 'html-inspector',
      category: 'on-page-seo',
      tags: ['SEO'],
      severity: 'medium',
      title:
        telemetry.metaDescriptionLength < 70
          ? 'Meta description is under-utilised (< 70 chars)'
          : 'Meta description exceeds 155–160 chars and may truncate',
      measuredValue: `${telemetry.metaDescriptionLength} chars (~${telemetry.metaDescriptionPixelWidth}px)`,
      targetValue: '110–155 chars (≤ 920px)',
      summary: 'Descriptions outside the 110–155 char sweet spot lose CTR persuasiveness or get cut mid-sentence.',
      actionSteps: ['Tighten copy to 125–155 characters with clear UK service scope and action phrase.'],
    });
  }

  if (telemetry.h1Count === 0) {
    recs.push({
      id: 'seo-missing-h1',
      source: 'html-inspector',
      category: 'on-page-seo',
      tags: ['SEO', 'A11y'],
      severity: 'critical',
      title: 'No <h1> heading found in initial HTML response',
      measuredValue: '0 <h1> elements',
      targetValue: 'Exactly 1 descriptive <h1>',
      summary:
        'A missing <h1> weakens semantic topic extraction. For SPAs, ensure initial pre-rendered HTML includes the page <h1> rather than waiting purely for client JS.',
      actionSteps: ['Add one clear top-level <h1> summarizing the core subject of this URL.'],
    });
  } else if (telemetry.h1Count > 1) {
    recs.push({
      id: 'seo-multiple-h1',
      source: 'html-inspector',
      category: 'on-page-seo',
      tags: ['SEO', 'A11y'],
      severity: 'medium',
      title: 'Multiple <h1> tags present on the same page',
      measuredValue: `${telemetry.h1Count} <h1> elements`,
      targetValue: 'Exactly 1 <h1>',
      summary: 'Multiple H1 headings dilute primary document hierarchy for assistive technologies and semantic parsers.',
      affectedItems: telemetry.h1Texts.slice(0, 5),
      actionSteps: ['Demote secondary section titles from <h1> to <h2> and preserve a single primary <h1>.'],
    });
  }

  if (telemetry.imagesMissingAlt > 0) {
    recs.push({
      id: 'seo-images-missing-alt',
      source: 'html-inspector',
      category: 'on-page-seo',
      tags: ['SEO', 'A11y'],
      severity: telemetry.imagesMissingAlt >= 3 ? 'high' : 'medium',
      title: 'Images missing alt attributes',
      measuredValue: `${telemetry.imagesMissingAlt}/${telemetry.imagesTotal} missing alt`,
      targetValue: '0 images missing alt',
      summary: 'Images without alt attributes fail WCAG accessibility checks and lose image-search contextual indexing.',
      actionSteps: ['Provide descriptive alt text for informative photos and alt="" for purely decorative graphics.'],
    });
  }

  if (telemetry.links.emptyAnchors > 0 || telemetry.links.unsafeBlankTargets > 0) {
    const parts: string[] = [];
    if (telemetry.links.emptyAnchors > 0) {
      parts.push(`${telemetry.links.emptyAnchors} links without accessible text/aria-label`);
    }
    if (telemetry.links.unsafeBlankTargets > 0) {
      parts.push(`${telemetry.links.unsafeBlankTargets} target="_blank" links missing rel="noopener"`);
    }
    recs.push({
      id: 'seo-link-hygiene',
      source: 'html-inspector',
      category: 'on-page-seo',
      tags: ['SEO', 'A11y', 'Security'],
      severity: 'medium',
      title: 'Improve internal/external link accessibility and security attributes',
      measuredValue: parts.join(' · '),
      targetValue: '0 empty anchors · rel="noopener noreferrer"',
      summary: 'Unlabelled icon links confuse crawlers and screen readers, while unprotected _blank links create window.opener risks.',
      actionSteps: [
        'Add descriptive visible link text or aria-label on icon/card links.',
        'Include rel="noopener noreferrer" on all target="_blank" external links.',
      ],
    });
  }

  // 11. Structured Data (JSON-LD) & Social OpenGraph
  if (telemetry.jsonLdInvalidCount > 0) {
    recs.push({
      id: 'seo-invalid-jsonld',
      source: 'html-inspector',
      category: 'structured-data',
      tags: ['SEO'],
      severity: 'critical',
      title: 'Malformed JSON-LD structured data detected',
      measuredValue: `${telemetry.jsonLdInvalidCount} invalid script blocks`,
      targetValue: '0 JSON syntax errors',
      summary: 'Broken JSON syntax causes Google Rich Results and AI crawlers to silently ignore structured entities.',
      actionSteps: ['Validate each application/ld+json block with JSON.parse and Schema.org validator.'],
    });
  } else if (telemetry.jsonLdBlocksCount === 0) {
    recs.push({
      id: 'seo-missing-jsonld',
      source: 'html-inspector',
      category: 'structured-data',
      tags: ['SEO'],
      severity: 'high',
      title: 'No Schema.org JSON-LD structured data detected',
      measuredValue: '0 JSON-LD blocks',
      targetValue: '≥ 1 valid Schema.org graph',
      summary: 'Structured JSON-LD clarifies Service, Organization, FAQPage, or Article entities for Google Search and AI citations.',
      actionSteps: ['Inject Schema.org JSON-LD (e.g. WebPage, Organization, Service, BreadcrumbList, FAQPage) inside <head>.'],
    });
  } else {
    recs.push({
      id: 'seo-jsonld-pass',
      source: 'html-inspector',
      category: 'structured-data',
      tags: ['SEO'],
      severity: 'pass',
      title: 'Valid Schema.org JSON-LD structured data verified',
      measuredValue: `${telemetry.jsonLdBlocksCount} blocks (${telemetry.jsonLdTypes.join(', ') || 'Schema'})`,
      targetValue: 'Valid JSON-LD',
      summary: 'All JSON-LD blocks parsed cleanly and advertise clear machine-readable entity types.',
      actionSteps: ['Keep structured schema synced whenever service scope, FAQs, or publication dates change.'],
    });
  }

  if (!telemetry.openGraph.title || !telemetry.openGraph.description || !telemetry.openGraph.image) {
    const missingOg = [
      !telemetry.openGraph.title && 'og:title',
      !telemetry.openGraph.description && 'og:description',
      !telemetry.openGraph.image && 'og:image',
    ].filter(Boolean) as string[];
    recs.push({
      id: 'seo-incomplete-og',
      source: 'html-inspector',
      category: 'structured-data',
      tags: ['SEO'],
      severity: 'medium',
      title: 'Incomplete OpenGraph social preview metadata',
      measuredValue: `Missing ${missingOg.join(', ')}`,
      targetValue: 'og:title, og:description & 1200×630 og:image',
      summary: 'Incomplete OpenGraph tags cause broken or text-only cards when URLs are shared across LinkedIn, X, WhatsApp, or Slack.',
      actionSteps: ['Add og:title, og:description, og:url, and an absolute HTTPS og:image (1200×630).'],
    });
  }

  // 12. Security & Caching Headers
  const missingSecHeaders = [
    !telemetry.securityHeaders.hsts && httpsEnforced && 'Strict-Transport-Security',
    !telemetry.securityHeaders.csp && 'Content-Security-Policy',
    !telemetry.securityHeaders.xContentTypeOptions && 'X-Content-Type-Options: nosniff',
    !telemetry.securityHeaders.referrerPolicy && 'Referrer-Policy',
  ].filter(Boolean) as string[];

  if (missingSecHeaders.length >= 2) {
    recs.push({
      id: 'sec-headers-missing',
      source: 'html-inspector',
      category: 'security-caching',
      tags: ['Security'],
      severity: 'medium',
      title: 'Harden HTTP security headers',
      measuredValue: `${missingSecHeaders.length} recommended headers missing`,
      targetValue: 'HSTS, CSP, nosniff, Referrer-Policy',
      summary: 'Adding modern defense-in-depth headers improves Lighthouse Best Practices and protects visitors against XSS/MIME sniffing.',
      affectedItems: missingSecHeaders,
      actionSteps: [
        'Configure HSTS, Content-Security-Policy, X-Content-Type-Options: nosniff, and Referrer-Policy at the web server or CDN layer.',
      ],
    });
  } else {
    recs.push({
      id: 'sec-headers-pass',
      source: 'html-inspector',
      category: 'security-caching',
      tags: ['Security'],
      severity: 'pass',
      title: 'Core HTTP security headers present',
      measuredValue: 'Security baseline enforced',
      targetValue: 'HSTS / CSP / nosniff / Referrer-Policy',
      summary: 'Response headers enforce transport security and content-type protection cleanly.',
      actionSteps: ['Review CSP directives periodically when adding verified third-party tags.'],
    });
  }

  // Merge non-duplicate Lighthouse findings
  const merged = [...recs, ...lighthouseRecs];

  // Sort by severity priority: critical -> high -> medium -> pass
  const rank: Record<RecommendationSeverity, number> = {
    critical: 0,
    high: 1,
    medium: 2,
    pass: 3,
  };
  merged.sort((a, b) => rank[a.severity] - rank[b.severity]);

  // Calculate Heuristic SEO & Performance Scores when PSI unavailable or blended
  let htmlSeoScore = 100;
  let perfHeuristic = 98;
  let cwvReadiness = 100;

  for (const r of recs) {
    const isSeo =
      r.category === 'technical-seo' ||
      r.category === 'on-page-seo' ||
      r.category === 'structured-data';
    const isCwv = r.category === 'lcp' || r.category === 'inp' || r.category === 'cls';

    if (r.severity === 'critical') {
      if (isSeo) htmlSeoScore -= 18;
      if (isCwv) {
        perfHeuristic -= 18;
        cwvReadiness -= 24;
      }
    } else if (r.severity === 'high') {
      if (isSeo) htmlSeoScore -= 10;
      if (isCwv) {
        perfHeuristic -= 11;
        cwvReadiness -= 15;
      }
    } else if (r.severity === 'medium') {
      if (isSeo) htmlSeoScore -= 5;
      if (isCwv) {
        perfHeuristic -= 5;
        cwvReadiness -= 7;
      }
    }
  }

  htmlSeoScore = Math.max(0, Math.min(100, htmlSeoScore));
  perfHeuristic = Math.max(0, Math.min(100, perfHeuristic));
  cwvReadiness = Math.max(0, Math.min(100, cwvReadiness));

  const hasPsiPerf = psi.status === 'ok' && typeof psi.scores.performance === 'number';
  const hasPsiSeo = psi.status === 'ok' && typeof psi.scores.seo === 'number';

  const finalPerf = hasPsiPerf ? (psi.scores.performance as number) : perfHeuristic;
  const finalSeo = hasPsiSeo
    ? Math.round(((psi.scores.seo as number) * 0.45) + (htmlSeoScore * 0.55))
    : htmlSeoScore;

  // Build unified vitals strip preferring PSI lab metrics, falling back to measured server telemetry
  const vitals: WebVitalMetric[] =
    psi.status === 'ok' && psi.labMetrics.length > 0
      ? psi.labMetrics
      : [
          {
            id: 'ttfb',
            label: 'Measured TTFB',
            valueMsOrScore: ttfbMs,
            displayValue: formatMsOrSec(ttfbMs),
            targetValue: '≤ 600 ms',
            rating: rateCwvValue('ttfb', ttfbMs),
            source: 'server-measured',
          },
          {
            id: 'lcp',
            label: 'LCP Readiness (Heuristic)',
            valueMsOrScore: null,
            displayValue: telemetry.heroImageLazyLoaded
              ? 'At Risk (Lazy Hero)'
              : telemetry.renderBlockingStylesheets.length > 3
              ? 'Needs Tuning'
              : 'Good Signals',
            targetValue: '≤ 2.5 s',
            rating: telemetry.heroImageLazyLoaded
              ? 'poor'
              : telemetry.renderBlockingStylesheets.length > 2
              ? 'needs-improvement'
              : 'good',
            source: 'html-heuristic',
          },
          {
            id: 'inp',
            label: 'INP Main-Thread Risk',
            valueMsOrScore: telemetry.blockingHeadScripts.length,
            displayValue:
              telemetry.blockingHeadScripts.length > 0
                ? `${telemetry.blockingHeadScripts.length} blocking scripts`
                : telemetry.domElementEstimate > 1500
                ? `${telemetry.domElementEstimate} DOM nodes`
                : 'Low Risk',
            targetValue: '≤ 200 ms',
            rating:
              telemetry.blockingHeadScripts.length >= 3
                ? 'poor'
                : telemetry.blockingHeadScripts.length > 0 || telemetry.domElementEstimate > 1500
                ? 'needs-improvement'
                : 'good',
            source: 'html-heuristic',
          },
          {
            id: 'cls',
            label: 'CLS Stability Risk',
            valueMsOrScore: telemetry.imagesMissingDimensions,
            displayValue:
              telemetry.imagesMissingDimensions > 0
                ? `${telemetry.imagesMissingDimensions} unsized <img>`
                : 'Low Risk',
            targetValue: '≤ 0.10',
            rating:
              telemetry.imagesMissingDimensions >= 3
                ? 'poor'
                : telemetry.imagesMissingDimensions > 0
                ? 'needs-improvement'
                : 'good',
            source: 'html-heuristic',
          },
        ];

  const criticalCount = merged.filter((r) => r.severity === 'critical').length;
  const highCount = merged.filter((r) => r.severity === 'high').length;
  const mediumCount = merged.filter((r) => r.severity === 'medium').length;

  const headline =
    criticalCount > 0
      ? `${criticalCount} critical and ${highCount} high-priority fixes found across Core Web Vitals and SEO.`
      : highCount > 0
      ? `No critical blockers; ${highCount} high-priority optimisations recommended to push toward 100/100.`
      : mediumCount > 0
      ? `Strong Core Web Vitals & SEO baseline with ${mediumCount} refinement opportunities.`
      : 'All inspected Core Web Vitals and technical SEO checks passed cleanly.';

  return {
    recommendations: merged,
    scores: {
      performance: finalPerf,
      performanceSource: hasPsiPerf ? 'psi-lighthouse' : 'heuristic-estimate',
      seo: finalSeo,
      seoSource: hasPsiSeo ? 'blended' : 'html-audit',
      cwvReadiness,
      accessibility: psi.scores.accessibility,
      bestPractices: psi.scores.bestPractices,
    },
    vitals,
    headline,
  };
}

/* ============================================================================
 * Public Audited URL Fetcher + Full Orchestrator
 * ========================================================================== */

async function readResponseTextCapped(res: Response, maxBytes: number): Promise<string> {
  if (!res.body) {
    const txt = await res.text();
    return txt.slice(0, maxBytes);
  }
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      const remaining = maxBytes - total;
      if (remaining <= 0) {
        try {
          await reader.cancel();
        } catch {
          // ignore
        }
        break;
      }
      if (value.byteLength > remaining) {
        chunks.push(value.subarray(0, remaining));
        total += remaining;
        try {
          await reader.cancel();
        } catch {
          // ignore
        }
        break;
      }
      chunks.push(value);
      total += value.byteLength;
    }
  }
  return Buffer.concat(chunks.map((c) => Buffer.from(c))).toString('utf8');
}

export async function runCwvSeoUrlAudit(
  rawUrl: string,
  strategy: AuditStrategy = 'mobile'
): Promise<CwvSeoAuditReport> {
  const initialParsed = validateAndNormalizeAuditUrl(rawUrl);

  const redirects: RedirectHop[] = [];
  let currentUrl = initialParsed.href;
  let finalResponse: Response | null = null;
  let ttfbMs = 0;
  const startedAt = Date.now();

  for (let hop = 0; hop <= MAX_REDIRECT_HOPS; hop++) {
    const hopParsed = validateAndNormalizeAuditUrl(currentUrl);
    await assertPublicDns(hopParsed.hostname);

    const hopStart = Date.now();
    const res = await fetch(hopParsed.href, {
      redirect: 'manual',
      signal: AbortSignal.timeout(AUDIT_FETCH_TIMEOUT_MS),
      headers: {
        'User-Agent':
          strategy === 'mobile'
            ? 'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36 WPCarePoint-Audit/1.0'
            : 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36 WPCarePoint-Audit/1.0',
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Encoding': 'gzip, deflate, br',
      },
    });
    ttfbMs = Date.now() - hopStart;

    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get('location');
      if (!location || hop === MAX_REDIRECT_HOPS) {
        finalResponse = res;
        break;
      }
      redirects.push({ url: hopParsed.href, status: res.status });
      currentUrl = new URL(location, hopParsed.href).href;
      continue;
    }

    finalResponse = res;
    currentUrl = hopParsed.href;
    break;
  }

  if (!finalResponse) {
    throw new Error('Target server closed connection without an HTTP response.');
  }

  const contentType = (finalResponse.headers.get('content-type') || '').toLowerCase();
  const isHtmlLike =
    !contentType ||
    contentType.includes('text/html') ||
    contentType.includes('application/xhtml+xml');
  if (!isHtmlLike) {
    throw new Error(
      `Audited URL returned content-type "${contentType}" instead of an HTML webpage.`
    );
  }

  // Run HTML download & PSI API enrichment in parallel
  const [htmlResult, psiResult] = await Promise.all([
    readResponseTextCapped(finalResponse, MAX_HTML_BYTES),
    fetchPsiReport(currentUrl, strategy),
  ]);

  const totalFetchMs = Date.now() - startedAt;
  const finalParsed = new URL(currentUrl);
  const httpsEnforced = finalParsed.protocol === 'https:';
  const telemetry = extractHtmlTelemetry(htmlResult, currentUrl, finalResponse.headers);

  const synthesized = buildStructuredRecommendationsAndScores({
    finalUrl: currentUrl,
    httpStatus: finalResponse.status,
    redirects,
    ttfbMs,
    totalFetchMs,
    httpsEnforced,
    telemetry,
    psi: psiResult.summary,
    lighthouseRecs: psiResult.lighthouseRecommendations,
  });

  return {
    auditId: crypto.randomUUID(),
    requestedUrl: initialParsed.href,
    finalUrl: currentUrl,
    hostname: finalParsed.hostname.toLowerCase(),
    strategy,
    auditedAt: new Date().toISOString(),
    httpStatus: finalResponse.status,
    redirects,
    ttfbMs,
    totalFetchMs,
    httpsEnforced,
    scores: synthesized.scores,
    vitals: synthesized.vitals,
    psi: psiResult.summary,
    telemetry,
    recommendations: synthesized.recommendations,
    summary: {
      criticalCount: synthesized.recommendations.filter((r) => r.severity === 'critical').length,
      highCount: synthesized.recommendations.filter((r) => r.severity === 'high').length,
      mediumCount: synthesized.recommendations.filter((r) => r.severity === 'medium').length,
      passCount: synthesized.recommendations.filter((r) => r.severity === 'pass').length,
      headline: synthesized.headline,
    },
  };
}
