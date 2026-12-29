import {
  CAREBOT_COPY,
  CAREBOT_QUICK_QUESTIONS,
} from '../components/carebot/carebot.config';
import { DEFAULT_BOOKING_SCHEDULE } from '../data/bookingPageData';
import {
  BRAND_INFO,
  CARE_PLAN_TIERS,
  CORE_SERVICE_TRACKS,
  FIVERR_PORTFOLIO_SHOWCASE,
  FIVERR_PROOF_LINKS,
  HOMEPAGE_FAQS,
} from '../data/homepageData';
import {
  slugifyDocId,
  type AppointmentDoc,
  type AppointmentSlotDoc,
  type AppointmentStatus,
  type AuditLogDoc,
  type BlogArticleDoc,
  type BookingScheduleDoc,
  type CareBotConfigDoc,
  type CarePlanDoc,
  type ClientLeadDoc,
  type FaqItemDoc,
  type PageSeoDoc,
  type PortfolioItemDoc,
  type ServiceTrackDoc,
  type SiteSettingsDoc,
} from './adminTypes';
import { CORE_PROTECTED_ROUTE_SET } from './coreProtectedRoutes';
import { routePathToSeoDocId } from './seoRegistry';

export const STATIC_ADMIN_TOKEN = '__wpc_static_admin_session__';
const STATIC_WORKSPACE_STORAGE_KEY = 'wpc_static_admin_workspace_v1';

// Non-reversible salted PBKDF2-SHA256 (150,000 iterations) verifier for static hosts
// where the Express /api/admin/* backend is unavailable (e.g. static preview / GitHub Pages).
const STATIC_PBKDF2_SALT_HEX = '0c85a5667dbf320ed8ee8a9df9e69e93';
const STATIC_PBKDF2_HASH_HEX =
  '2136125a4577e576dda33b1ddff001b1d17d51210288d2dba4c6b40b55f50750';
const STATIC_PBKDF2_ITERATIONS = 150000;

export interface StaticAdminWorkspaceState {
  siteSettings: SiteSettingsDoc | null;
  services: ServiceTrackDoc[];
  carePlans: CarePlanDoc[];
  faqs: FaqItemDoc[];
  portfolio: PortfolioItemDoc[];
  seoPages: PageSeoDoc[];
  blogPosts: BlogArticleDoc[];
  leads: ClientLeadDoc[];
  appointments: AppointmentDoc[];
  blockedSlots: AppointmentSlotDoc[];
  bookingSchedule: BookingScheduleDoc | null;
  carebotConfig: CareBotConfigDoc | null;
  auditLogs: AuditLogDoc[];
}

function hexToArrayBuffer(hex: string): ArrayBuffer {
  const buf = new ArrayBuffer(hex.length / 2);
  const view = new Uint8Array(buf);
  for (let i = 0; i < view.length; i++) {
    view[i] = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return buf;
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function timingSafeHexCompare(aHex: string, bHex: string): boolean {
  if (aHex.length !== bHex.length) return false;
  let diff = 0;
  for (let i = 0; i < aHex.length; i++) {
    diff |= aHex.charCodeAt(i) ^ bHex.charCodeAt(i);
  }
  return diff === 0;
}

// Pure-JS SHA-256 + HMAC-SHA256 + PBKDF2 fallback when crypto.subtle is unavailable
const SHA256_K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1,
  0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3,
  0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786,
  0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147,
  0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13,
  0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b,
  0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a,
  0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208,
  0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

function sha256Bytes(msg: Uint8Array): Uint8Array {
  const bitLen = msg.length * 8;
  const padded = new Uint8Array(Math.ceil((msg.length + 9) / 64) * 64);
  padded.set(msg);
  padded[msg.length] = 0x80;
  const view = new DataView(padded.buffer);
  view.setUint32(padded.length - 4, bitLen >>> 0, false);
  view.setUint32(padded.length - 8, Math.floor(bitLen / 0x100000000), false);

  let h0 = 0x6a09e667;
  let h1 = 0xbb67ae85;
  let h2 = 0x3c6ef372;
  let h3 = 0xa54ff53a;
  let h4 = 0x510e527f;
  let h5 = 0x9b05688c;
  let h6 = 0x1f83d9ab;
  let h7 = 0x5be0cd19;

  const w = new Uint32Array(64);
  const rotr = (x: number, n: number) => (x >>> n) | (x << (32 - n));

  for (let offset = 0; offset < padded.length; offset += 64) {
    for (let i = 0; i < 16; i++) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }

    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;
    let e = h4;
    let f = h5;
    let g = h6;
    let h = h7;

    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + SHA256_K[i] + w[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    h0 = (h0 + a) >>> 0;
    h1 = (h1 + b) >>> 0;
    h2 = (h2 + c) >>> 0;
    h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0;
    h5 = (h5 + f) >>> 0;
    h6 = (h6 + g) >>> 0;
    h7 = (h7 + h) >>> 0;
  }

  const out = new Uint8Array(32);
  const outView = new DataView(out.buffer);
  outView.setUint32(0, h0, false);
  outView.setUint32(4, h1, false);
  outView.setUint32(8, h2, false);
  outView.setUint32(12, h3, false);
  outView.setUint32(16, h4, false);
  outView.setUint32(20, h5, false);
  outView.setUint32(24, h6, false);
  outView.setUint32(28, h7, false);
  return out;
}

function hmacSha256Sync(keyBytes: Uint8Array, message: Uint8Array): Uint8Array {
  const k = keyBytes.length > 64 ? sha256Bytes(keyBytes) : keyBytes;
  const iKey = new Uint8Array(64);
  const oKey = new Uint8Array(64);
  iKey.fill(0x36);
  oKey.fill(0x5c);
  for (let i = 0; i < k.length; i++) {
    iKey[i] ^= k[i];
    oKey[i] ^= k[i];
  }
  const innerInput = new Uint8Array(64 + message.length);
  innerInput.set(iKey, 0);
  innerInput.set(message, 64);
  const innerHash = sha256Bytes(innerInput);
  const outerInput = new Uint8Array(64 + 32);
  outerInput.set(oKey, 0);
  outerInput.set(innerHash, 64);
  return sha256Bytes(outerInput);
}

function pbkdf2Sha256FallbackHex(
  passwordBytes: Uint8Array,
  saltBytes: Uint8Array,
  iterations: number
): string {
  const input = new Uint8Array(saltBytes.length + 4);
  input.set(saltBytes, 0);
  input[saltBytes.length + 3] = 1;
  let u = hmacSha256Sync(passwordBytes, input);
  const t = new Uint8Array(u);
  for (let i = 1; i < iterations; i++) {
    u = hmacSha256Sync(passwordBytes, u);
    for (let j = 0; j < 32; j++) {
      t[j] ^= u[j];
    }
  }
  return bytesToHex(t);
}

export async function verifyStaticAdminPassword(password: string): Promise<boolean> {
  if (!password || password.length > 256) return false;
  const rawBytes = new TextEncoder().encode(password);
  const pwBuffer = new ArrayBuffer(rawBytes.length);
  new Uint8Array(pwBuffer).set(rawBytes);
  const saltBuffer = hexToArrayBuffer(STATIC_PBKDF2_SALT_HEX);

  if (typeof window !== 'undefined' && window.crypto?.subtle) {
    try {
      const keyMaterial = await window.crypto.subtle.importKey(
        'raw',
        pwBuffer,
        'PBKDF2',
        false,
        ['deriveBits']
      );
      const derived = await window.crypto.subtle.deriveBits(
        {
          name: 'PBKDF2',
          hash: 'SHA-256',
          salt: saltBuffer,
          iterations: STATIC_PBKDF2_ITERATIONS,
        },
        keyMaterial,
        256
      );
      const derivedHex = bytesToHex(new Uint8Array(derived));
      return timingSafeHexCompare(derivedHex, STATIC_PBKDF2_HASH_HEX);
    } catch {
      // Fall through to synchronous JS PBKDF2
    }
  }

  const derivedHex = pbkdf2Sha256FallbackHex(
    new Uint8Array(pwBuffer),
    new Uint8Array(saltBuffer),
    STATIC_PBKDF2_ITERATIONS
  );
  return timingSafeHexCompare(derivedHex, STATIC_PBKDF2_HASH_HEX);
}

function buildDefaultStaticWorkspace(): StaticAdminWorkspaceState {
  const now = new Date().toISOString();
  const actor = 'Static Browser Session';
  return {
    siteSettings: {
      name: BRAND_INFO.name,
      positioning: BRAND_INFO.positioning,
      heroHeadline: BRAND_INFO.heroHeadline,
      tagline: BRAND_INFO.tagline,
      email: BRAND_INFO.email,
      address: BRAND_INFO.address,
      channelNote: BRAND_INFO.channelNote,
      announcementEnabled: false,
      announcementText: '',
      announcementHref: '/contact/',
      fiverrProfileUrl: FIVERR_PROOF_LINKS.profileUrl,
      fiverrPortfolioUrl: FIVERR_PROOF_LINKS.portfolioUrl,
      updatedAt: now,
      updatedBy: actor,
    },
    services: CORE_SERVICE_TRACKS.map((track, idx) => ({
      id: track.id,
      index: track.index,
      title: track.title,
      subtitle: track.subtitle,
      description: track.description,
      standards: track.standards,
      deliverables: [...track.deliverables],
      routePath: track.routePath || '',
      anchorId: track.anchorId,
      visible: true,
      sortOrder: idx + 1,
      updatedAt: now,
      updatedBy: actor,
    })),
    carePlans: CARE_PLAN_TIERS.map((plan, idx) => ({
      id: plan.id,
      name: plan.name,
      audience: plan.audience,
      pricingLabel: plan.pricingLabel,
      summary: plan.summary,
      highlights: [...plan.highlights],
      highlighted: Boolean(plan.highlighted),
      visible: true,
      sortOrder: idx + 1,
      updatedAt: now,
      updatedBy: actor,
    })),
    faqs: HOMEPAGE_FAQS.map((faq, idx) => ({
      id: faq.id,
      question: faq.question,
      answer: faq.answer,
      category: 'Homepage',
      visible: true,
      sortOrder: idx + 1,
      updatedAt: now,
      updatedBy: actor,
    })),
    portfolio: [
      {
        id: FIVERR_PORTFOLIO_SHOWCASE.id,
        eyebrow: FIVERR_PORTFOLIO_SHOWCASE.eyebrow,
        scope: FIVERR_PORTFOLIO_SHOWCASE.scope,
        title: FIVERR_PORTFOLIO_SHOWCASE.title,
        summary: FIVERR_PORTFOLIO_SHOWCASE.summary,
        serviceTracks: [...FIVERR_PORTFOLIO_SHOWCASE.serviceTracks],
        externalLabel: FIVERR_PORTFOLIO_SHOWCASE.externalLabel,
        externalUrl: FIVERR_PORTFOLIO_SHOWCASE.externalUrl,
        imageUrl: FIVERR_PORTFOLIO_SHOWCASE.imageUrl,
        imageAlt: FIVERR_PORTFOLIO_SHOWCASE.imageAlt,
        visible: true,
        sortOrder: 1,
        updatedAt: now,
        updatedBy: actor,
      },
    ],
    seoPages: [],
    blogPosts: [],
    leads: [],
    appointments: [],
    blockedSlots: [],
    bookingSchedule: {
      enabled: DEFAULT_BOOKING_SCHEDULE.enabled,
      timezone: DEFAULT_BOOKING_SCHEDULE.timezone,
      workingDays: [...DEFAULT_BOOKING_SCHEDULE.workingDays],
      timeSlots: [...DEFAULT_BOOKING_SCHEDULE.timeSlots],
      blockedDates: [...DEFAULT_BOOKING_SCHEDULE.blockedDates],
      leadDaysAhead: DEFAULT_BOOKING_SCHEDULE.leadDaysAhead,
      noticeText: DEFAULT_BOOKING_SCHEDULE.noticeText,
      updatedAt: now,
      updatedBy: actor,
    },
    carebotConfig: {
      enabled: true,
      launcherLabel: 'CareBot AI',
      launcherSubLabel: 'Ask CareBot',
      welcomeMessage: CAREBOT_COPY.welcomeMessage,
      quickPrompts: CAREBOT_QUICK_QUESTIONS.slice(0, 7),
      customNotes: '',
      updatedAt: now,
      updatedBy: actor,
    },
    auditLogs: [],
  };
}

function readStaticState(): StaticAdminWorkspaceState {
  if (typeof window === 'undefined') {
    return buildDefaultStaticWorkspace();
  }
  try {
    const raw = window.localStorage.getItem(STATIC_WORKSPACE_STORAGE_KEY);
    if (!raw) {
      const defaults = buildDefaultStaticWorkspace();
      window.localStorage.setItem(
        STATIC_WORKSPACE_STORAGE_KEY,
        JSON.stringify(defaults)
      );
      return defaults;
    }
    const parsed = JSON.parse(raw) as Partial<StaticAdminWorkspaceState>;
    const defaults = buildDefaultStaticWorkspace();
    return {
      siteSettings: parsed.siteSettings ?? defaults.siteSettings,
      services: Array.isArray(parsed.services) ? parsed.services : defaults.services,
      carePlans: Array.isArray(parsed.carePlans) ? parsed.carePlans : defaults.carePlans,
      faqs: Array.isArray(parsed.faqs) ? parsed.faqs : defaults.faqs,
      portfolio: Array.isArray(parsed.portfolio) ? parsed.portfolio : defaults.portfolio,
      seoPages: Array.isArray(parsed.seoPages) ? parsed.seoPages : [],
      blogPosts: Array.isArray(parsed.blogPosts) ? parsed.blogPosts : [],
      leads: Array.isArray(parsed.leads) ? parsed.leads : [],
      appointments: Array.isArray(parsed.appointments) ? parsed.appointments : [],
      blockedSlots: Array.isArray(parsed.blockedSlots) ? parsed.blockedSlots : [],
      bookingSchedule: parsed.bookingSchedule ?? defaults.bookingSchedule,
      carebotConfig: parsed.carebotConfig ?? defaults.carebotConfig,
      auditLogs: Array.isArray(parsed.auditLogs) ? parsed.auditLogs : [],
    };
  } catch {
    return buildDefaultStaticWorkspace();
  }
}

function writeStaticState(
  state: StaticAdminWorkspaceState,
  action?: string,
  entity?: string,
  summary?: string
): StaticAdminWorkspaceState {
  const next = { ...state };
  if (action && entity) {
    const entry: AuditLogDoc = {
      id: `static-audit-${Date.now()}`,
      action,
      entity,
      summary: summary || `${action} on ${entity}`,
      actorUid: 'wpc-static-owner',
      actorEmail: 'Static Browser Session',
      createdAt: new Date().toISOString(),
    };
    next.auditLogs = [entry, ...next.auditLogs].slice(0, 60);
  }
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STATIC_WORKSPACE_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors cleanly
    }
  }
  return next;
}

export function loadStaticAdminWorkspace(): StaticAdminWorkspaceState {
  return readStaticState();
}

export function seedStaticDefaultWorkspace(): StaticAdminWorkspaceState {
  const current = readStaticState();
  const defaults = buildDefaultStaticWorkspace();
  return writeStaticState(
    {
      ...defaults,
      seoPages: current.seoPages,
      blogPosts: current.blogPosts,
      leads: current.leads,
      appointments: current.appointments,
      blockedSlots: current.blockedSlots,
      auditLogs: current.auditLogs,
    },
    'seed',
    'workspace',
    'Imported default WPCarePoint UK site content into browser workspace'
  );
}

export function saveStaticSiteSettings(
  input: Omit<SiteSettingsDoc, 'updatedAt' | 'updatedBy'>
): SiteSettingsDoc {
  const state = readStaticState();
  const record: SiteSettingsDoc = {
    ...input,
    updatedAt: new Date().toISOString(),
    updatedBy: 'Static Browser Session',
  };
  writeStaticState(
    { ...state, siteSettings: record },
    'update',
    'siteSettings/brand',
    'Updated brand identity and announcement settings'
  );
  return record;
}

export function saveStaticServiceTrack(
  id: string | null,
  input: Omit<ServiceTrackDoc, 'id' | 'updatedAt' | 'updatedBy'>
): ServiceTrackDoc {
  const state = readStaticState();
  const docId = id || slugifyDocId(input.title || `service-${Date.now()}`);
  const record: ServiceTrackDoc = {
    id: docId,
    ...input,
    updatedAt: new Date().toISOString(),
    updatedBy: 'Static Browser Session',
  };
  const next = state.services.filter((s) => s.id !== docId);
  next.push(record);
  next.sort((a, b) => a.sortOrder - b.sortOrder);
  writeStaticState(
    { ...state, services: next },
    id ? 'update' : 'create',
    `services/${docId}`,
    `Saved service track "${record.title}"`
  );
  return record;
}

export function deleteStaticServiceTrack(id: string): void {
  const state = readStaticState();
  writeStaticState(
    { ...state, services: state.services.filter((s) => s.id !== id) },
    'delete',
    `services/${id}`,
    `Deleted service track "${id}"`
  );
}

export function saveStaticCarePlan(
  id: string | null,
  input: Omit<CarePlanDoc, 'id' | 'updatedAt' | 'updatedBy'>
): CarePlanDoc {
  const state = readStaticState();
  const docId = id || slugifyDocId(input.name || `plan-${Date.now()}`);
  const record: CarePlanDoc = {
    id: docId,
    ...input,
    updatedAt: new Date().toISOString(),
    updatedBy: 'Static Browser Session',
  };
  const next = state.carePlans.filter((p) => p.id !== docId);
  next.push(record);
  next.sort((a, b) => a.sortOrder - b.sortOrder);
  writeStaticState(
    { ...state, carePlans: next },
    id ? 'update' : 'create',
    `carePlans/${docId}`,
    `Saved care plan "${record.name}"`
  );
  return record;
}

export function deleteStaticCarePlan(id: string): void {
  const state = readStaticState();
  writeStaticState(
    { ...state, carePlans: state.carePlans.filter((p) => p.id !== id) },
    'delete',
    `carePlans/${id}`,
    `Deleted care plan "${id}"`
  );
}

export function saveStaticFaqItem(
  id: string | null,
  input: Omit<FaqItemDoc, 'id' | 'updatedAt' | 'updatedBy'>
): FaqItemDoc {
  const state = readStaticState();
  const docId = id || slugifyDocId(input.question.slice(0, 48) || `faq-${Date.now()}`);
  const record: FaqItemDoc = {
    id: docId,
    ...input,
    updatedAt: new Date().toISOString(),
    updatedBy: 'Static Browser Session',
  };
  const next = state.faqs.filter((f) => f.id !== docId);
  next.push(record);
  next.sort((a, b) => a.sortOrder - b.sortOrder);
  writeStaticState(
    { ...state, faqs: next },
    id ? 'update' : 'create',
    `faqs/${docId}`,
    `Saved FAQ "${record.question.slice(0, 48)}"`
  );
  return record;
}

export function deleteStaticFaqItem(id: string): void {
  const state = readStaticState();
  writeStaticState(
    { ...state, faqs: state.faqs.filter((f) => f.id !== id) },
    'delete',
    `faqs/${id}`,
    `Deleted FAQ "${id}"`
  );
}

export function saveStaticPortfolioItem(
  id: string | null,
  input: Omit<PortfolioItemDoc, 'id' | 'updatedAt' | 'updatedBy'>
): PortfolioItemDoc {
  const state = readStaticState();
  const docId = id || slugifyDocId(input.title || `portfolio-${Date.now()}`);
  const record: PortfolioItemDoc = {
    id: docId,
    ...input,
    updatedAt: new Date().toISOString(),
    updatedBy: 'Static Browser Session',
  };
  const next = state.portfolio.filter((p) => p.id !== docId);
  next.push(record);
  next.sort((a, b) => a.sortOrder - b.sortOrder);
  writeStaticState(
    { ...state, portfolio: next },
    id ? 'update' : 'create',
    `portfolio/${docId}`,
    `Saved portfolio card "${record.title}"`
  );
  return record;
}

export function deleteStaticPortfolioItem(id: string): void {
  const state = readStaticState();
  writeStaticState(
    { ...state, portfolio: state.portfolio.filter((p) => p.id !== id) },
    'delete',
    `portfolio/${id}`,
    `Deleted portfolio card "${id}"`
  );
}

export function saveStaticPageSeo(
  input: Omit<PageSeoDoc, 'id' | 'updatedAt' | 'updatedBy'>
): PageSeoDoc {
  const state = readStaticState();
  const docId = routePathToSeoDocId(input.routePath);
  const robotsIndex = CORE_PROTECTED_ROUTE_SET.has(input.routePath)
    ? true
    : Boolean(input.robotsIndex);
  const record: PageSeoDoc = {
    ...input,
    id: docId,
    robotsIndex,
    updatedAt: new Date().toISOString(),
    updatedBy: 'Static Browser Session',
  };
  const next = state.seoPages.filter((p) => p.id !== docId);
  next.push(record);
  writeStaticState(
    { ...state, seoPages: next },
    'update',
    `seoPages/${docId}`,
    `Saved SEO metadata for ${record.routePath}`
  );
  return record;
}

export function deleteStaticPageSeo(id: string): void {
  const state = readStaticState();
  writeStaticState(
    { ...state, seoPages: state.seoPages.filter((p) => p.id !== id) },
    'delete',
    `seoPages/${id}`,
    `Removed custom SEO override "${id}"`
  );
}

export function saveStaticBlogArticle(
  existingId: string | null,
  input: Omit<BlogArticleDoc, 'id' | 'updatedAt' | 'updatedBy'>
): BlogArticleDoc {
  const state = readStaticState();
  const cleanSlug = slugifyDocId(input.slug || input.title, 'uk-guide');
  const docId = existingId || cleanSlug;
  const duplicate = state.blogPosts.find(
    (p) => p.slug === cleanSlug && (!existingId || p.id !== existingId)
  );
  if (duplicate) {
    throw new Error(`Slug "/blog/${cleanSlug}/" is already used by "${duplicate.title}".`);
  }
  const now = new Date().toISOString();
  const existing = existingId ? state.blogPosts.find((p) => p.id === existingId) : null;
  const record: BlogArticleDoc = {
    ...input,
    id: docId,
    slug: cleanSlug,
    revision: (existing?.revision ?? 0) + 1,
    createdAt: existing?.createdAt || now,
    publishedAt:
      input.status === 'published'
        ? existing?.publishedAt || now
        : existing?.publishedAt ?? null,
    archivedAt: input.status === 'archived' ? existing?.archivedAt || now : null,
    updatedAt: now,
    updatedBy: 'Static Browser Session',
  };
  const next = state.blogPosts.filter((p) => p.id !== docId);
  next.push(record);
  writeStaticState(
    { ...state, blogPosts: next },
    existingId ? 'update' : 'create',
    `blogPosts/${docId}`,
    `Saved guide "${record.title}"`
  );
  return record;
}

export function deleteStaticBlogArticle(id: string): void {
  const state = readStaticState();
  writeStaticState(
    { ...state, blogPosts: state.blogPosts.filter((p) => p.id !== id) },
    'delete',
    `blogPosts/${id}`,
    `Deleted guide "${id}"`
  );
}

export function saveStaticClientLead(
  existing: ClientLeadDoc | null,
  input: Omit<ClientLeadDoc, 'id' | 'createdAt' | 'updatedAt' | 'ownerUid'>
): ClientLeadDoc {
  const state = readStaticState();
  const now = new Date().toISOString();
  const docId = existing?.id || `lead-${Date.now()}`;
  const record: ClientLeadDoc = {
    id: docId,
    ...input,
    ownerUid: existing?.ownerUid || 'wpc-static-owner',
    createdAt: existing?.createdAt || now,
    updatedAt: now,
  };
  const next = state.leads.filter((l) => l.id !== docId);
  next.unshift(record);
  writeStaticState(
    { ...state, leads: next },
    existing ? 'update' : 'create',
    `leads/${docId}`,
    `Saved lead "${record.clientName}"`
  );
  return record;
}

export function deleteStaticClientLead(id: string): void {
  const state = readStaticState();
  writeStaticState(
    { ...state, leads: state.leads.filter((l) => l.id !== id) },
    'delete',
    `leads/${id}`,
    `Deleted lead "${id}"`
  );
}

export function saveStaticCareBotConfig(
  input: Omit<CareBotConfigDoc, 'updatedAt' | 'updatedBy'>
): CareBotConfigDoc {
  const state = readStaticState();
  const record: CareBotConfigDoc = {
    ...input,
    updatedAt: new Date().toISOString(),
    updatedBy: 'Static Browser Session',
  };
  writeStaticState(
    { ...state, carebotConfig: record },
    'update',
    'carebotConfig/uk',
    'Updated CareBot AI configuration'
  );
  return record;
}

export function saveStaticBookingSchedule(
  input: Omit<BookingScheduleDoc, 'timezone' | 'updatedAt' | 'updatedBy'>
): BookingScheduleDoc {
  const state = readStaticState();
  const record: BookingScheduleDoc = {
    ...input,
    timezone: 'Europe/London',
    updatedAt: new Date().toISOString(),
    updatedBy: 'Static Browser Session',
  };
  writeStaticState(
    { ...state, bookingSchedule: record },
    'update',
    'bookingSettings/uk',
    'Updated consultation schedule'
  );
  return record;
}

export function updateStaticAppointment(
  existing: AppointmentDoc,
  nextStatus: AppointmentStatus,
  adminNotes?: string
): AppointmentDoc {
  const state = readStaticState();
  const updated: AppointmentDoc = {
    ...existing,
    status: nextStatus,
    ...(adminNotes !== undefined ? { adminNotes } : {}),
    updatedAt: new Date().toISOString(),
  };
  writeStaticState(
    {
      ...state,
      appointments: state.appointments.map((a) =>
        a.id === existing.id ? updated : a
      ),
    },
    'update',
    `appointments/${existing.id}`,
    `Updated appointment ${existing.bookingRef} to ${nextStatus}`
  );
  return updated;
}

export function rescheduleStaticAppointment(
  existing: AppointmentDoc,
  newDate: string,
  newTime: string
): AppointmentDoc {
  const state = readStaticState();
  const updated: AppointmentDoc = {
    ...existing,
    date: newDate,
    time: newTime,
    status: 'rescheduled',
    updatedAt: new Date().toISOString(),
  };
  writeStaticState(
    {
      ...state,
      appointments: state.appointments.map((a) =>
        a.id === existing.id ? updated : a
      ),
    },
    'reschedule',
    `appointments/${existing.id}`,
    `Rescheduled ${existing.bookingRef} to ${newDate} ${newTime}`
  );
  return updated;
}

export function convertStaticAppointment(
  existing: AppointmentDoc,
  leadId: string
): AppointmentDoc {
  const state = readStaticState();
  const updated: AppointmentDoc = {
    ...existing,
    convertedLeadId: leadId,
    updatedAt: new Date().toISOString(),
  };
  writeStaticState(
    {
      ...state,
      appointments: state.appointments.map((a) =>
        a.id === existing.id ? updated : a
      ),
    },
    'convert',
    `appointments/${existing.id}`,
    `Converted booking ${existing.bookingRef} to CRM lead`
  );
  return updated;
}

export function deleteStaticAppointment(existing: AppointmentDoc): void {
  const state = readStaticState();
  writeStaticState(
    {
      ...state,
      appointments: state.appointments.filter((a) => a.id !== existing.id),
    },
    'delete',
    `appointments/${existing.id}`,
    `Deleted appointment ${existing.bookingRef}`
  );
}

export function toggleStaticManualSlot(
  dateIso: string,
  timeHHMM: string,
  currentlyBlocked: boolean
): AppointmentSlotDoc | null {
  const state = readStaticState();
  const slotKey = `${dateIso}_${timeHHMM.replace(':', '')}`;
  const now = new Date().toISOString();
  if (currentlyBlocked) {
    writeStaticState(
      {
        ...state,
        blockedSlots: state.blockedSlots.filter((s) => s.id !== slotKey),
      },
      'unblock',
      `appointmentSlots/${slotKey}`,
      `Unblocked slot ${dateIso} ${timeHHMM}`
    );
    return null;
  }
  const slot: AppointmentSlotDoc = {
    id: slotKey,
    slotKey,
    date: dateIso,
    time: timeHHMM,
    status: 'blocked',
    createdAt: now,
    updatedAt: now,
  };
  const next = state.blockedSlots.filter((s) => s.id !== slotKey);
  next.push(slot);
  writeStaticState(
    { ...state, blockedSlots: next },
    'block',
    `appointmentSlots/${slotKey}`,
    `Blocked slot ${dateIso} ${timeHHMM}`
  );
  return slot;
}
