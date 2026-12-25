import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { TelemetrySnapshot } from '../../src/types/aiAdvisor.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const CACHE_DIR = path.resolve(__dirname, '../.cache');
const TELEMETRY_FILE = path.join(CACHE_DIR, 'visitor-telemetry.json');

interface PersistedRouteStats {
  views: number;
  mobileViews: number;
  desktopViews: number;
  scrollSum: number;
  scrollSamples: number;
  dwellSumSec: number;
  dwellSamples: number;
}

interface PersistedTelemetry {
  updatedAt: string;
  totalViews: number;
  totalCtaClicks: number;
  totalConversions: number;
  routes: Record<string, PersistedRouteStats>;
  ctas: Record<string, number>;
  conversions: Record<string, number>;
  carebotTopics: Record<string, number>;
  lcpSamples: number[];
  clsSamples: number[];
  inpSamples: number[];
}

const ALLOWED_CONVERSION_EVENTS = new Set([
  'hero_primary_cta',
  'service_cta',
  'booking_started',
  'booking_completed',
  'carebot_enquiry_submitted',
]);

const MAX_METRIC_SAMPLES = 250;
let cachedTelemetry: PersistedTelemetry | null = null;

function emptyTelemetry(): PersistedTelemetry {
  return {
    updatedAt: new Date().toISOString(),
    totalViews: 0,
    totalCtaClicks: 0,
    totalConversions: 0,
    routes: {},
    ctas: {},
    conversions: {},
    carebotTopics: {},
    lcpSamples: [],
    clsSamples: [],
    inpSamples: [],
  };
}

function readTelemetry(): PersistedTelemetry {
  if (cachedTelemetry) return cachedTelemetry;
  try {
    if (!fs.existsSync(TELEMETRY_FILE)) {
      cachedTelemetry = emptyTelemetry();
      return cachedTelemetry;
    }
    const raw = JSON.parse(
      fs.readFileSync(TELEMETRY_FILE, 'utf-8')
    ) as Partial<PersistedTelemetry>;
    cachedTelemetry = {
      updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : new Date().toISOString(),
      totalViews: typeof raw.totalViews === 'number' ? raw.totalViews : 0,
      totalCtaClicks: typeof raw.totalCtaClicks === 'number' ? raw.totalCtaClicks : 0,
      totalConversions:
        typeof raw.totalConversions === 'number' ? raw.totalConversions : 0,
      routes: raw.routes && typeof raw.routes === 'object' ? raw.routes : {},
      ctas: raw.ctas && typeof raw.ctas === 'object' ? raw.ctas : {},
      conversions:
        raw.conversions && typeof raw.conversions === 'object' ? raw.conversions : {},
      carebotTopics:
        raw.carebotTopics && typeof raw.carebotTopics === 'object'
          ? raw.carebotTopics
          : {},
      lcpSamples: Array.isArray(raw.lcpSamples) ? raw.lcpSamples.slice(-MAX_METRIC_SAMPLES) : [],
      clsSamples: Array.isArray(raw.clsSamples) ? raw.clsSamples.slice(-MAX_METRIC_SAMPLES) : [],
      inpSamples: Array.isArray(raw.inpSamples) ? raw.inpSamples.slice(-MAX_METRIC_SAMPLES) : [],
    };
    return cachedTelemetry;
  } catch {
    cachedTelemetry = emptyTelemetry();
    return cachedTelemetry;
  }
}

function writeTelemetry(next: PersistedTelemetry): void {
  cachedTelemetry = next;
  try {
    fs.mkdirSync(CACHE_DIR, { recursive: true, mode: 0o700 });
    fs.writeFileSync(TELEMETRY_FILE, JSON.stringify(next, null, 2), { mode: 0o600 });
  } catch {
    // Non-fatal on read-only containers
  }
}

function sanitizeTelemetryPath(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const clean = raw.trim().toLowerCase().split('?')[0].split('#')[0];
  if (!clean.startsWith('/') || clean.startsWith('/69admin') || clean.startsWith('/api/')) {
    return null;
  }
  if (clean.length > 140) return null;
  return clean === '/' ? '/' : clean.endsWith('/') ? clean : `${clean}/`;
}

function sanitizeTag(raw: unknown, maxLen = 60): string {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLen);
}

function pushBounded(list: number[], val: number): void {
  if (!Number.isFinite(val)) return;
  list.push(val);
  if (list.length > MAX_METRIC_SAMPLES) {
    list.splice(0, list.length - MAX_METRIC_SAMPLES);
  }
}

function percentile75(samples: number[], decimals = 0): number | null {
  if (!samples.length) return null;
  const sorted = [...samples].sort((a, b) => a - b);
  const idx = Math.min(sorted.length - 1, Math.floor(sorted.length * 0.75));
  const factor = Math.pow(10, decimals);
  return Math.round(sorted[idx] * factor) / factor;
}

export function recordTelemetryBeacon(input: Record<string, unknown>): void {
  const type = sanitizeTag(input.type, 24);
  const routePath = sanitizeTelemetryPath(input.path);
  if (!routePath) return;

  const store = readTelemetry();
  store.updatedAt = new Date().toISOString();

  if (!store.routes[routePath]) {
    store.routes[routePath] = {
      views: 0,
      mobileViews: 0,
      desktopViews: 0,
      scrollSum: 0,
      scrollSamples: 0,
      dwellSumSec: 0,
      dwellSamples: 0,
    };
  }
  const routeStat = store.routes[routePath];

  if (type === 'pageview') {
    const viewport = input.viewport === 'mobile' ? 'mobile' : 'desktop';
    store.totalViews += 1;
    routeStat.views += 1;
    if (viewport === 'mobile') routeStat.mobileViews += 1;
    else routeStat.desktopViews += 1;
  } else if (type === 'engagement') {
    const scroll = Number(input.scrollDepth);
    if (Number.isFinite(scroll) && scroll >= 0 && scroll <= 100) {
      routeStat.scrollSum += Math.round(scroll);
      routeStat.scrollSamples += 1;
    }
    const dwell = Number(input.dwellSeconds);
    if (Number.isFinite(dwell) && dwell >= 1 && dwell <= 1800) {
      routeStat.dwellSumSec += Math.round(dwell);
      routeStat.dwellSamples += 1;
    }
  } else if (type === 'vital') {
    const metric = sanitizeTag(input.metric, 12).toUpperCase();
    const value = Number(input.value);
    if (metric === 'LCP' && Number.isFinite(value) && value >= 50 && value <= 30000) {
      pushBounded(store.lcpSamples, Math.round(value));
    } else if (metric === 'CLS' && Number.isFinite(value) && value >= 0 && value <= 5) {
      pushBounded(store.clsSamples, Math.round(value * 1000) / 1000);
    } else if (metric === 'INP' && Number.isFinite(value) && value >= 5 && value <= 10000) {
      pushBounded(store.inpSamples, Math.round(value));
    }
  } else if (type === 'cta') {
    const label = sanitizeTag(input.label, 64);
    if (label) {
      store.totalCtaClicks += 1;
      store.ctas[label] = (store.ctas[label] || 0) + 1;
    }
  } else if (type === 'conversion') {
    const event = sanitizeTag(input.event, 48).toLowerCase();
    if (ALLOWED_CONVERSION_EVENTS.has(event)) {
      store.totalConversions += 1;
      store.conversions[event] = (store.conversions[event] || 0) + 1;
    }
  }

  // Cap stored route buckets safely
  const routeKeys = Object.keys(store.routes);
  if (routeKeys.length > 60) {
    routeKeys
      .sort((a, b) => store.routes[a].views - store.routes[b].views)
      .slice(0, routeKeys.length - 60)
      .forEach((k) => {
        delete store.routes[k];
      });
  }

  writeTelemetry(store);
}

export function classifyAndRecordCareBotTopic(userMessage: string): void {
  const lower = userMessage.toLowerCase();
  let topic = 'General WordPress Enquiry';
  if (/speed|slow|cwv|vitals|lcp|cls|inp|ttfb|cache/.test(lower)) {
    topic = 'Speed & Core Web Vitals';
  } else if (/woo|checkout|stripe|vat|shop|ecommerce|store/.test(lower)) {
    topic = 'WooCommerce & eCommerce';
  } else if (/hack|malware|security|backup|care|plan|maintenance/.test(lower)) {
    topic = 'Care Plans & Security';
  } else if (/seo|ai|search|llms|schema|rank|google|chatgpt|perplexity/.test(lower)) {
    topic = 'SEO & AI Search Visibility';
  } else if (/white.?label|agency|partner|nda/.test(lower)) {
    topic = 'White-Label Agency Support';
  } else if (/book|call|meeting|quote|price|cost/.test(lower)) {
    topic = 'Consultation & Pricing Scope';
  } else if (/redesign|build|new website|gutenberg|react/.test(lower)) {
    topic = 'Website Build & Redesign';
  }

  const store = readTelemetry();
  store.updatedAt = new Date().toISOString();
  store.carebotTopics[topic] = (store.carebotTopics[topic] || 0) + 1;
  writeTelemetry(store);
}

export function getTelemetrySnapshot(): TelemetrySnapshot {
  const store = readTelemetry();
  let totalMobile = 0;
  let totalRecorded = 0;

  const topRoutes = Object.entries(store.routes)
    .map(([routePath, s]) => {
      totalMobile += s.mobileViews;
      totalRecorded += s.views;
      return {
        path: routePath,
        views: s.views,
        mobileViews: s.mobileViews,
        desktopViews: s.desktopViews,
        avgScrollDepth:
          s.scrollSamples > 0 ? Math.round(s.scrollSum / s.scrollSamples) : 0,
        avgDwellSeconds:
          s.dwellSamples > 0 ? Math.round(s.dwellSumSec / s.dwellSamples) : 0,
      };
    })
    .sort((a, b) => b.views - a.views)
    .slice(0, 12);

  const topCtas = Object.entries(store.ctas)
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  const topCarebotTopics = Object.entries(store.carebotTopics)
    .map(([topic, count]) => ({ topic, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  const conversionEvents = Object.entries(store.conversions)
    .map(([event, count]) => ({ event, count }))
    .sort((a, b) => b.count - a.count);

  return {
    updatedAt: store.updatedAt,
    totalViews: store.totalViews,
    totalCtaClicks: store.totalCtaClicks,
    lcpP75Ms: percentile75(store.lcpSamples, 0),
    clsP75: percentile75(store.clsSamples, 3),
    inpP75Ms: percentile75(store.inpSamples, 0),
    mobileSharePct:
      totalRecorded > 0 ? Math.round((totalMobile / totalRecorded) * 100) : 0,
    topRoutes,
    topCtas,
    topCarebotTopics,
    totalConversions: store.totalConversions,
    conversionEvents,
  };
}
