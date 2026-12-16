import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  CAREBOT_COPY,
  CAREBOT_QUICK_QUESTIONS,
} from '../../src/components/carebot/carebot.config.ts';
import { DEFAULT_BOOKING_SCHEDULE } from '../../src/data/bookingPageData.ts';
import {
  BRAND_INFO,
  CARE_PLAN_TIERS,
  CORE_SERVICE_TRACKS,
  FIVERR_PORTFOLIO_SHOWCASE,
  FIVERR_PROOF_LINKS,
  HOMEPAGE_FAQS,
} from '../../src/data/homepageData.ts';
import {
  BLUEPRINT_LIMITS,
  cleanStringList,
  isSafeHttpUrl,
  isValidEmail,
  slugifyDocId,
  trimTo,
  type AppointmentDoc,
  type AppointmentSlotDoc,
  type AppointmentStatus,
  type AuditLogDoc,
  type BlogArticleDoc,
  type BookingChannel,
  type BookingScheduleDoc,
  type CareBotConfigDoc,
  type CarePlanDoc,
  type ClientLeadDoc,
  type FaqItemDoc,
  type LeadStatus,
  type PageSeoDoc,
  type PortfolioItemDoc,
  type ServiceTrackDoc,
  type SiteSettingsDoc,
} from '../../src/lib/adminTypes.ts';
import { CORE_PROTECTED_ROUTE_SET } from '../../src/lib/coreProtectedRoutes.ts';

function routePathToSeoDocId(routePath: string): string {
  const clean = routePath.trim().toLowerCase().replace(/^\/+|\/+$/g, '');
  if (!clean) return 'home';
  return clean.replace(/[^a-z0-9]+/g, '-').slice(0, 100);
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const CACHE_DIR = path.resolve(__dirname, '../.cache');
const WORKSPACE_FILE = path.join(CACHE_DIR, 'admin-workspace.json');

interface PersistedWorkspaceData {
  siteSettings: SiteSettingsDoc | null;
  services: ServiceTrackDoc[];
  carePlans: CarePlanDoc[];
  faqs: FaqItemDoc[];
  portfolio: PortfolioItemDoc[];
  seoPages: PageSeoDoc[];
  blogPosts: BlogArticleDoc[];
  leads: ClientLeadDoc[];
  appointments: AppointmentDoc[];
  appointmentSlots: Record<string, AppointmentSlotDoc>;
  bookingSchedule: BookingScheduleDoc | null;
  carebotConfig: CareBotConfigDoc | null;
  auditLogs: AuditLogDoc[];
}

export interface ServerAdminWorkspaceSnapshot {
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

const VALID_LEAD_STATUSES = new Set<LeadStatus>([
  'new',
  'qualified',
  'proposal',
  'won',
  'archived',
]);

const VALID_APPOINTMENT_STATUSES = new Set<AppointmentStatus>([
  'confirmed',
  'rescheduled',
  'completed',
  'cancelled',
]);

const VALID_BOOKING_CHANNELS = new Set<BookingChannel>([
  'Google Meet Video Call',
  'Written Scoping Reply',
]);

function stripControlChars(input: string): string {
  return input.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '');
}

function cleanText(raw: unknown, maxLen: number): string {
  if (typeof raw !== 'string') return '';
  return trimTo(stripControlChars(raw), maxLen);
}

function cleanMarkdown(raw: unknown, maxLen: number): string {
  if (typeof raw !== 'string') return '';
  return stripControlChars(raw).trim().slice(0, maxLen);
}

function cleanStringArrayInput(
  raw: unknown,
  maxItems: number,
  maxItemLen = 180
): string[] {
  if (!Array.isArray(raw)) return [];
  const items = raw
    .filter((v): v is string => typeof v === 'string')
    .map((v) => stripControlChars(v));
  return cleanStringList(items, maxItems, maxItemLen);
}

function normalizeRuleUrl(raw: unknown, maxLen: number): string {
  if (typeof raw !== 'string') return '';
  const trimmed = stripControlChars(raw).trim().slice(0, maxLen);
  if (!trimmed) return '';
  if (trimmed.startsWith('https://') || (trimmed.startsWith('/') && !trimmed.startsWith('//'))) {
    return trimmed;
  }
  if (trimmed.startsWith('http://')) {
    return `https://${trimmed.slice('http://'.length)}`.slice(0, maxLen);
  }
  return '';
}

function emptyWorkspace(): PersistedWorkspaceData {
  return {
    siteSettings: null,
    services: [],
    carePlans: [],
    faqs: [],
    portfolio: [],
    seoPages: [],
    blogPosts: [],
    leads: [],
    appointments: [],
    appointmentSlots: {},
    bookingSchedule: null,
    carebotConfig: null,
    auditLogs: [],
  };
}

let cachedWorkspace: PersistedWorkspaceData | null = null;

function readWorkspace(): PersistedWorkspaceData {
  if (cachedWorkspace) return cachedWorkspace;
  try {
    if (!fs.existsSync(WORKSPACE_FILE)) {
      cachedWorkspace = emptyWorkspace();
      return cachedWorkspace;
    }
    const raw = JSON.parse(
      fs.readFileSync(WORKSPACE_FILE, 'utf-8')
    ) as Partial<PersistedWorkspaceData>;
    const base = emptyWorkspace();
    cachedWorkspace = {
      siteSettings: raw.siteSettings ?? null,
      services: Array.isArray(raw.services) ? raw.services : base.services,
      carePlans: Array.isArray(raw.carePlans) ? raw.carePlans : base.carePlans,
      faqs: Array.isArray(raw.faqs) ? raw.faqs : base.faqs,
      portfolio: Array.isArray(raw.portfolio) ? raw.portfolio : base.portfolio,
      seoPages: Array.isArray(raw.seoPages) ? raw.seoPages : base.seoPages,
      blogPosts: Array.isArray(raw.blogPosts) ? raw.blogPosts : base.blogPosts,
      leads: Array.isArray(raw.leads) ? raw.leads : base.leads,
      appointments: Array.isArray(raw.appointments) ? raw.appointments : base.appointments,
      appointmentSlots:
        raw.appointmentSlots && typeof raw.appointmentSlots === 'object'
          ? raw.appointmentSlots
          : base.appointmentSlots,
      bookingSchedule: raw.bookingSchedule ?? null,
      carebotConfig: raw.carebotConfig ?? null,
      auditLogs: Array.isArray(raw.auditLogs) ? raw.auditLogs : base.auditLogs,
    };
    return cachedWorkspace;
  } catch {
    cachedWorkspace = emptyWorkspace();
    return cachedWorkspace;
  }
}

function writeWorkspace(data: PersistedWorkspaceData): void {
  fs.mkdirSync(CACHE_DIR, { recursive: true, mode: 0o700 });
  const tmpFile = `${WORKSPACE_FILE}.${crypto.randomBytes(6).toString('hex')}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(data, null, 2), {
    encoding: 'utf-8',
    mode: 0o600,
  });
  fs.renameSync(tmpFile, WORKSPACE_FILE);
  cachedWorkspace = data;
}

function appendAudit(
  ws: PersistedWorkspaceData,
  action: string,
  entity: string,
  summary: string
): void {
  const entry: AuditLogDoc = {
    id: `audit-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`,
    action: trimTo(action, BLUEPRINT_LIMITS.audit.action) || 'update',
    entity: trimTo(entity, BLUEPRINT_LIMITS.audit.entity) || 'workspace',
    summary: trimTo(summary, BLUEPRINT_LIMITS.audit.summary) || 'Admin update applied',
    actorUid: 'wpc-owner',
    actorEmail: 'Password Session',
    createdAt: new Date().toISOString(),
  };
  ws.auditLogs = [entry, ...ws.auditLogs].slice(0, 120);
}

export function getAdminWorkspaceSnapshot(): ServerAdminWorkspaceSnapshot {
  const ws = readWorkspace();
  const blockedSlots = Object.values(ws.appointmentSlots)
    .filter((slot) => slot.status === 'blocked')
    .sort((a, b) => a.slotKey.localeCompare(b.slotKey));

  return {
    siteSettings: ws.siteSettings,
    services: [...ws.services].sort((a, b) => a.sortOrder - b.sortOrder),
    carePlans: [...ws.carePlans].sort((a, b) => a.sortOrder - b.sortOrder),
    faqs: [...ws.faqs].sort((a, b) => a.sortOrder - b.sortOrder),
    portfolio: [...ws.portfolio].sort((a, b) => a.sortOrder - b.sortOrder),
    seoPages: [...ws.seoPages].sort((a, b) => a.routePath.localeCompare(b.routePath)),
    blogPosts: [...ws.blogPosts].sort((a, b) =>
      b.datePublished.localeCompare(a.datePublished)
    ),
    leads: [...ws.leads].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    appointments: [...ws.appointments].sort((a, b) =>
      `${a.date}_${a.time}`.localeCompare(`${b.date}_${b.time}`)
    ),
    blockedSlots,
    bookingSchedule: ws.bookingSchedule,
    carebotConfig: ws.carebotConfig,
    auditLogs: ws.auditLogs.slice(0, 80),
  };
}

export function getPublicCmsPayload() {
  const ws = readWorkspace();
  return {
    siteSettings: ws.siteSettings,
    services: ws.services,
    carePlans: ws.carePlans,
    faqs: ws.faqs,
    portfolio: ws.portfolio,
    seoPages: ws.seoPages,
    blogPosts: ws.blogPosts.filter((p) => p.status === 'published'),
    carebotConfig: ws.carebotConfig,
  };
}

export function saveServerSiteSettings(body: Record<string, unknown>): SiteSettingsDoc {
  const ws = readWorkspace();
  const name = cleanText(body.name, BLUEPRINT_LIMITS.siteSettings.name);
  const heroHeadline = cleanText(
    body.heroHeadline,
    BLUEPRINT_LIMITS.siteSettings.heroHeadline
  );
  const tagline = cleanText(body.tagline, BLUEPRINT_LIMITS.siteSettings.tagline);
  const email = cleanText(body.email, BLUEPRINT_LIMITS.siteSettings.email);
  const address = cleanText(body.address, BLUEPRINT_LIMITS.siteSettings.address);

  if (!name || !heroHeadline || !tagline || !isValidEmail(email) || !address) {
    throw new Error('Brand name, headline, tagline, valid email, and address are required.');
  }

  const payload: SiteSettingsDoc = {
    name,
    positioning: cleanText(body.positioning, BLUEPRINT_LIMITS.siteSettings.positioning),
    heroHeadline,
    tagline,
    email,
    address,
    channelNote: cleanText(body.channelNote, BLUEPRINT_LIMITS.siteSettings.channelNote),
    announcementEnabled: Boolean(body.announcementEnabled),
    announcementText: cleanText(
      body.announcementText,
      BLUEPRINT_LIMITS.siteSettings.announcementText
    ),
    announcementHref: normalizeRuleUrl(
      body.announcementHref,
      BLUEPRINT_LIMITS.siteSettings.announcementHref
    ),
    fiverrProfileUrl: normalizeRuleUrl(
      body.fiverrProfileUrl,
      BLUEPRINT_LIMITS.siteSettings.fiverrProfileUrl
    ),
    fiverrPortfolioUrl: normalizeRuleUrl(
      body.fiverrPortfolioUrl,
      BLUEPRINT_LIMITS.siteSettings.fiverrPortfolioUrl
    ),
    updatedAt: new Date().toISOString(),
    updatedBy: 'wpc-owner',
  };

  ws.siteSettings = payload;
  appendAudit(ws, 'update', 'siteSettings', `Updated brand & site settings (${payload.name})`);
  writeWorkspace(ws);
  return payload;
}

export function saveServerServiceTrack(
  id: string | null,
  body: Record<string, unknown>
): ServiceTrackDoc {
  const ws = readWorkspace();
  const title = cleanText(body.title, BLUEPRINT_LIMITS.service.title);
  const description = cleanText(body.description, BLUEPRINT_LIMITS.service.description);
  if (!title || !description) {
    throw new Error('Service title and description are required.');
  }

  const docId = id ? slugifyDocId(id, 'service') : slugifyDocId(title, 'service');
  const saved: ServiceTrackDoc = {
    id: docId,
    index: cleanText(body.index || '01.', BLUEPRINT_LIMITS.service.index) || '01.',
    title,
    subtitle: cleanText(body.subtitle, BLUEPRINT_LIMITS.service.subtitle),
    description,
    standards: cleanText(body.standards, BLUEPRINT_LIMITS.service.standards),
    deliverables: cleanStringArrayInput(
      body.deliverables,
      BLUEPRINT_LIMITS.service.maxDeliverables
    ),
    routePath: cleanText(body.routePath, BLUEPRINT_LIMITS.service.routePath),
    anchorId: cleanText(body.anchorId || docId, BLUEPRINT_LIMITS.service.anchorId) || docId,
    visible: Boolean(body.visible),
    sortOrder: typeof body.sortOrder === 'number' && Number.isFinite(body.sortOrder)
      ? body.sortOrder
      : 0,
    updatedAt: new Date().toISOString(),
    updatedBy: 'wpc-owner',
  };

  ws.services = [...ws.services.filter((s) => s.id !== docId), saved];
  appendAudit(
    ws,
    id ? 'update' : 'create',
    'services',
    `${id ? 'Updated' : 'Created'} service "${saved.title}"`
  );
  writeWorkspace(ws);
  return saved;
}

export function deleteServerServiceTrack(id: string): void {
  const ws = readWorkspace();
  const existing = ws.services.find((s) => s.id === id);
  ws.services = ws.services.filter((s) => s.id !== id);
  appendAudit(ws, 'delete', 'services', `Deleted service "${existing?.title || id}"`);
  writeWorkspace(ws);
}

export function saveServerCarePlan(
  id: string | null,
  body: Record<string, unknown>
): CarePlanDoc {
  const ws = readWorkspace();
  const name = cleanText(body.name, BLUEPRINT_LIMITS.carePlan.name);
  const pricingLabel = cleanText(body.pricingLabel, BLUEPRINT_LIMITS.carePlan.pricingLabel);
  const summary = cleanText(body.summary, BLUEPRINT_LIMITS.carePlan.summary);
  if (!name || !pricingLabel || !summary) {
    throw new Error('Care plan name, pricing label, and summary are required.');
  }

  const docId = id ? slugifyDocId(id, 'plan') : slugifyDocId(name, 'plan');
  const saved: CarePlanDoc = {
    id: docId,
    name,
    audience: cleanText(body.audience, BLUEPRINT_LIMITS.carePlan.audience),
    pricingLabel,
    summary,
    highlights: cleanStringArrayInput(
      body.highlights,
      BLUEPRINT_LIMITS.carePlan.maxHighlights
    ),
    highlighted: Boolean(body.highlighted),
    visible: Boolean(body.visible),
    sortOrder: typeof body.sortOrder === 'number' && Number.isFinite(body.sortOrder)
      ? body.sortOrder
      : 0,
    updatedAt: new Date().toISOString(),
    updatedBy: 'wpc-owner',
  };

  ws.carePlans = [...ws.carePlans.filter((p) => p.id !== docId), saved];
  appendAudit(
    ws,
    id ? 'update' : 'create',
    'carePlans',
    `${id ? 'Updated' : 'Created'} care plan "${saved.name}"`
  );
  writeWorkspace(ws);
  return saved;
}

export function deleteServerCarePlan(id: string): void {
  const ws = readWorkspace();
  const existing = ws.carePlans.find((p) => p.id === id);
  ws.carePlans = ws.carePlans.filter((p) => p.id !== id);
  appendAudit(ws, 'delete', 'carePlans', `Deleted care plan "${existing?.name || id}"`);
  writeWorkspace(ws);
}

export function saveServerFaqItem(
  id: string | null,
  body: Record<string, unknown>
): FaqItemDoc {
  const ws = readWorkspace();
  const question = cleanText(body.question, BLUEPRINT_LIMITS.faq.question);
  const answer = cleanText(body.answer, BLUEPRINT_LIMITS.faq.answer);
  if (question.length < 3 || answer.length < 3) {
    throw new Error('FAQ question and answer must each be at least 3 characters.');
  }

  const docId = id ? slugifyDocId(id, 'faq') : slugifyDocId(question, 'faq');
  const saved: FaqItemDoc = {
    id: docId,
    question,
    answer,
    category: cleanText(body.category || 'General', BLUEPRINT_LIMITS.faq.category) || 'General',
    visible: Boolean(body.visible),
    sortOrder: typeof body.sortOrder === 'number' && Number.isFinite(body.sortOrder)
      ? body.sortOrder
      : 0,
    updatedAt: new Date().toISOString(),
    updatedBy: 'wpc-owner',
  };

  ws.faqs = [...ws.faqs.filter((f) => f.id !== docId), saved];
  appendAudit(
    ws,
    id ? 'update' : 'create',
    'faqs',
    `${id ? 'Updated' : 'Created'} FAQ "${saved.question.slice(0, 70)}"`
  );
  writeWorkspace(ws);
  return saved;
}

export function deleteServerFaqItem(id: string): void {
  const ws = readWorkspace();
  const existing = ws.faqs.find((f) => f.id === id);
  ws.faqs = ws.faqs.filter((f) => f.id !== id);
  appendAudit(
    ws,
    'delete',
    'faqs',
    `Deleted FAQ "${(existing?.question || id).slice(0, 70)}"`
  );
  writeWorkspace(ws);
}

export function saveServerPortfolioItem(
  id: string | null,
  body: Record<string, unknown>
): PortfolioItemDoc {
  const ws = readWorkspace();
  const eyebrow = cleanText(body.eyebrow, BLUEPRINT_LIMITS.portfolio.eyebrow);
  const scope = cleanText(body.scope, BLUEPRINT_LIMITS.portfolio.scope);
  const title = cleanText(body.title, BLUEPRINT_LIMITS.portfolio.title);
  const summary = cleanText(body.summary, BLUEPRINT_LIMITS.portfolio.summary);
  if (!eyebrow || !scope || !title || !summary) {
    throw new Error('Portfolio eyebrow, scope, title, and summary are required.');
  }

  const docId = id ? slugifyDocId(id, 'portfolio') : slugifyDocId(title, 'portfolio');
  const saved: PortfolioItemDoc = {
    id: docId,
    eyebrow,
    scope,
    title,
    summary,
    serviceTracks: cleanStringArrayInput(
      body.serviceTracks,
      BLUEPRINT_LIMITS.portfolio.maxTracks
    ),
    externalLabel:
      cleanText(body.externalLabel || 'View Project', BLUEPRINT_LIMITS.portfolio.externalLabel) ||
      'View Project',
    externalUrl: normalizeRuleUrl(
      body.externalUrl,
      BLUEPRINT_LIMITS.portfolio.externalUrl
    ),
    imageUrl: normalizeRuleUrl(body.imageUrl, BLUEPRINT_LIMITS.portfolio.imageUrl),
    imageAlt: cleanText(body.imageAlt, BLUEPRINT_LIMITS.portfolio.imageAlt),
    visible: Boolean(body.visible),
    sortOrder: typeof body.sortOrder === 'number' && Number.isFinite(body.sortOrder)
      ? body.sortOrder
      : 0,
    updatedAt: new Date().toISOString(),
    updatedBy: 'wpc-owner',
  };

  ws.portfolio = [...ws.portfolio.filter((p) => p.id !== docId), saved];
  appendAudit(
    ws,
    id ? 'update' : 'create',
    'portfolio',
    `${id ? 'Updated' : 'Created'} portfolio item "${saved.title}"`
  );
  writeWorkspace(ws);
  return saved;
}

export function deleteServerPortfolioItem(id: string): void {
  const ws = readWorkspace();
  const existing = ws.portfolio.find((p) => p.id === id);
  ws.portfolio = ws.portfolio.filter((p) => p.id !== id);
  appendAudit(
    ws,
    'delete',
    'portfolio',
    `Deleted portfolio item "${existing?.title || id}"`
  );
  writeWorkspace(ws);
}

export function saveServerPageSeo(body: Record<string, unknown>): PageSeoDoc {
  const ws = readWorkspace();
  let cleanRoute = cleanText(body.routePath, BLUEPRINT_LIMITS.pageSeo.routePath);
  if (!cleanRoute.startsWith('/')) cleanRoute = `/${cleanRoute}`;
  if (cleanRoute !== '/' && !cleanRoute.endsWith('/')) cleanRoute = `${cleanRoute}/`;

  const docId = routePathToSeoDocId(cleanRoute);
  const protectedCore = CORE_PROTECTED_ROUTE_SET.has(cleanRoute);
  const pageLabel = cleanText(body.pageLabel, BLUEPRINT_LIMITS.pageSeo.pageLabel);
  const metaTitle = cleanText(body.metaTitle, BLUEPRINT_LIMITS.pageSeo.metaTitle);
  const metaDescription = cleanText(
    body.metaDescription,
    BLUEPRINT_LIMITS.pageSeo.metaDescription
  );
  if (!pageLabel || metaTitle.length < 3 || metaDescription.length < 15) {
    throw new Error('Route label, meta title (3+ chars), and meta description (15+ chars) are required.');
  }

  const saved: PageSeoDoc = {
    id: docId,
    routePath: cleanRoute,
    pageLabel,
    metaTitle,
    metaDescription,
    ogTitle: cleanText(body.ogTitle, BLUEPRINT_LIMITS.pageSeo.ogTitle),
    ogDescription: cleanText(
      body.ogDescription,
      BLUEPRINT_LIMITS.pageSeo.ogDescription
    ),
    robotsIndex: protectedCore ? true : Boolean(body.robotsIndex),
    schemaType:
      cleanText(body.schemaType || 'WebPage', BLUEPRINT_LIMITS.pageSeo.schemaType) ||
      'WebPage',
    updatedAt: new Date().toISOString(),
    updatedBy: 'wpc-owner',
  };

  ws.seoPages = [...ws.seoPages.filter((p) => p.id !== docId), saved];
  appendAudit(ws, 'update', 'seoPages', `Updated SEO metadata for ${cleanRoute}`);
  writeWorkspace(ws);
  return saved;
}

export function deleteServerPageSeo(id: string): void {
  const ws = readWorkspace();
  const existing = ws.seoPages.find((p) => p.id === id);
  ws.seoPages = ws.seoPages.filter((p) => p.id !== id);
  appendAudit(
    ws,
    'delete',
    'seoPages',
    `Reverted SEO override for ${existing?.routePath || id} back to built-in default`
  );
  writeWorkspace(ws);
}

export function saveServerBlogArticle(
  existingId: string | null,
  body: Record<string, unknown>
): BlogArticleDoc {
  const ws = readWorkspace();
  const title = cleanText(body.title, BLUEPRINT_LIMITS.blogArticle.title);
  const description = cleanText(
    body.description,
    BLUEPRINT_LIMITS.blogArticle.description
  );
  const bodyMarkdown = cleanMarkdown(
    body.bodyMarkdown,
    BLUEPRINT_LIMITS.blogArticle.bodyMarkdown
  );
  if (!title || !description || !bodyMarkdown) {
    throw new Error('Article title, description, and body Markdown are required.');
  }

  const rawSlug = cleanText(body.slug, BLUEPRINT_LIMITS.blogArticle.slug) || title;
  const cleanSlug = slugifyDocId(rawSlug, 'uk-guide')
    .replace(/[^a-z0-9-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, BLUEPRINT_LIMITS.blogArticle.slug);

  const docId = existingId ? slugifyDocId(existingId, cleanSlug) : cleanSlug;
  const rawRelService = cleanText(
    body.relatedServicePath,
    BLUEPRINT_LIMITS.blogArticle.relatedServicePath
  );
  const relService = rawRelService.startsWith('/') ? rawRelService : '/services/';

  const saved: BlogArticleDoc = {
    id: docId,
    slug: cleanSlug,
    title,
    metaTitle: cleanText(
      body.metaTitle || title,
      BLUEPRINT_LIMITS.blogArticle.metaTitle
    ),
    description,
    summaryAnswer: cleanText(
      body.summaryAnswer,
      BLUEPRINT_LIMITS.blogArticle.summaryAnswer
    ),
    category:
      cleanText(body.category || 'Technical Guide', BLUEPRINT_LIMITS.blogArticle.category) ||
      'Technical Guide',
    datePublished:
      cleanText(body.datePublished, BLUEPRINT_LIMITS.blogArticle.date) ||
      new Date().toISOString().slice(0, 10),
    dateModified:
      cleanText(body.dateModified, BLUEPRINT_LIMITS.blogArticle.date) ||
      new Date().toISOString().slice(0, 10),
    readingTime:
      cleanText(body.readingTime || '6 min read', BLUEPRINT_LIMITS.blogArticle.readingTime) ||
      '6 min read',
    author:
      cleanText(
        body.author || 'WPCarePoint Engineering Team',
        BLUEPRINT_LIMITS.blogArticle.author
      ) || 'WPCarePoint Engineering Team',
    relatedServicePath: relService,
    relatedServiceLabel:
      cleanText(
        body.relatedServiceLabel || 'Explore Services',
        BLUEPRINT_LIMITS.blogArticle.relatedServiceLabel
      ) || 'Explore Services',
    companionPostPath: normalizeRuleUrl(
      body.companionPostPath,
      BLUEPRINT_LIMITS.blogArticle.companionPostPath
    ),
    companionPostLabel: cleanText(
      body.companionPostLabel,
      BLUEPRINT_LIMITS.blogArticle.companionPostLabel
    ),
    bodyMarkdown,
    status: body.status === 'published' ? 'published' : 'draft',
    isBuiltInOverride: Boolean(body.isBuiltInOverride),
    updatedAt: new Date().toISOString(),
    updatedBy: 'wpc-owner',
  };

  ws.blogPosts = [saved, ...ws.blogPosts.filter((b) => b.id !== docId)];
  appendAudit(
    ws,
    existingId ? 'update' : 'create',
    'blogPosts',
    `${existingId ? 'Updated' : 'Created'} ${saved.status} guide "/blog/${saved.slug}/"`
  );
  writeWorkspace(ws);
  return saved;
}

export function deleteServerBlogArticle(id: string): void {
  const ws = readWorkspace();
  const existing = ws.blogPosts.find((b) => b.id === id);
  ws.blogPosts = ws.blogPosts.filter((b) => b.id !== id);
  appendAudit(
    ws,
    'delete',
    'blogPosts',
    `Removed blog record "${existing?.title || id}"`
  );
  writeWorkspace(ws);
}

export function saveServerClientLead(
  id: string | null,
  body: Record<string, unknown>
): ClientLeadDoc {
  const ws = readWorkspace();
  const existing = id ? ws.leads.find((l) => l.id === id) || null : null;
  const clientName = cleanText(body.clientName, BLUEPRINT_LIMITS.lead.clientName);
  const clientEmail = cleanText(body.clientEmail, BLUEPRINT_LIMITS.lead.clientEmail);
  const rawStatus = typeof body.status === 'string' ? body.status : 'new';
  const status: LeadStatus = VALID_LEAD_STATUSES.has(rawStatus as LeadStatus)
    ? (rawStatus as LeadStatus)
    : 'new';

  if (clientName.length < 1 || !isValidEmail(clientEmail)) {
    throw new Error('Client name and valid email address are required.');
  }

  const now = new Date().toISOString();
  const docId =
    existing?.id || `lead-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`;

  const saved: ClientLeadDoc = {
    id: docId,
    clientName,
    clientEmail,
    company: cleanText(body.company, BLUEPRINT_LIMITS.lead.company),
    serviceInterest: cleanText(
      body.serviceInterest,
      BLUEPRINT_LIMITS.lead.serviceInterest
    ),
    budgetGbp: cleanText(body.budgetGbp, BLUEPRINT_LIMITS.lead.budgetGbp),
    status,
    followUpDate: cleanText(body.followUpDate, BLUEPRINT_LIMITS.lead.followUpDate),
    nextAction: cleanText(body.nextAction, BLUEPRINT_LIMITS.lead.nextAction),
    source: cleanText(body.source, BLUEPRINT_LIMITS.lead.source),
    notes: cleanText(body.notes, BLUEPRINT_LIMITS.lead.notes),
    createdAt: existing ? existing.createdAt : now,
    updatedAt: now,
    ownerUid: 'wpc-owner',
  };

  ws.leads = [saved, ...ws.leads.filter((l) => l.id !== docId)];
  appendAudit(
    ws,
    existing ? 'update' : 'create',
    'leads',
    `${existing ? 'Updated' : 'Added'} lead "${saved.clientName}" (${saved.status})`
  );
  writeWorkspace(ws);
  return saved;
}

export function deleteServerClientLead(id: string): void {
  const ws = readWorkspace();
  const existing = ws.leads.find((l) => l.id === id);
  ws.leads = ws.leads.filter((l) => l.id !== id);
  appendAudit(
    ws,
    'delete',
    'leads',
    `Deleted lead "${existing?.clientName || id}"`
  );
  writeWorkspace(ws);
}

export function saveServerCareBotConfig(
  body: Record<string, unknown>
): CareBotConfigDoc {
  const ws = readWorkspace();
  const launcherLabel = cleanText(
    body.launcherLabel,
    BLUEPRINT_LIMITS.carebot.launcherLabel
  );
  const launcherSubLabel = cleanText(
    body.launcherSubLabel,
    BLUEPRINT_LIMITS.carebot.launcherSubLabel
  );
  const welcomeMessage = cleanText(
    body.welcomeMessage,
    BLUEPRINT_LIMITS.carebot.welcomeMessage
  );
  if (!launcherLabel || !launcherSubLabel || !welcomeMessage) {
    throw new Error('CareBot launcher labels and welcome message are required.');
  }

  const saved: CareBotConfigDoc = {
    enabled: Boolean(body.enabled),
    launcherLabel,
    launcherSubLabel,
    welcomeMessage,
    quickPrompts: cleanStringArrayInput(
      body.quickPrompts,
      BLUEPRINT_LIMITS.carebot.maxPrompts,
      140
    ),
    customNotes: cleanText(body.customNotes, BLUEPRINT_LIMITS.carebot.customNotes),
    updatedAt: new Date().toISOString(),
    updatedBy: 'wpc-owner',
  };

  ws.carebotConfig = saved;
  appendAudit(
    ws,
    'update',
    'carebotConfig',
    `Updated CareBot AI UK config (${saved.enabled ? 'enabled' : 'disabled'})`
  );
  writeWorkspace(ws);
  return saved;
}

export function saveServerBookingSchedule(
  body: Record<string, unknown>
): BookingScheduleDoc {
  const ws = readWorkspace();
  const rawWorkingDays = Array.isArray(body.workingDays) ? body.workingDays : [];
  const workingDays = Array.from(
    new Set(
      rawWorkingDays.filter(
        (d): d is number => typeof d === 'number' && Number.isInteger(d) && d >= 1 && d <= 7
      )
    )
  ).sort((a, b) => a - b);

  const rawTimeSlots = Array.isArray(body.timeSlots) ? body.timeSlots : [];
  const timeSlots = Array.from(
    new Set(
      rawTimeSlots
        .filter((t): t is string => typeof t === 'string')
        .map((t) => t.trim())
        .filter((t) => /^\d{2}:\d{2}$/.test(t))
    )
  )
    .sort()
    .slice(0, BLUEPRINT_LIMITS.bookingSchedule.maxTimeSlots);

  const rawBlockedDates = Array.isArray(body.blockedDates) ? body.blockedDates : [];
  const blockedDates = Array.from(
    new Set(
      rawBlockedDates
        .filter((d): d is string => typeof d === 'string')
        .map((d) => d.trim())
        .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))
    )
  )
    .sort()
    .slice(0, BLUEPRINT_LIMITS.bookingSchedule.maxBlockedDates);

  const rawLeadDays =
    typeof body.leadDaysAhead === 'number' && Number.isFinite(body.leadDaysAhead)
      ? body.leadDaysAhead
      : 30;

  const saved: BookingScheduleDoc = {
    enabled: Boolean(body.enabled),
    timezone: 'Europe/London',
    workingDays: workingDays.length > 0 ? workingDays : [1, 2, 3, 4, 5],
    timeSlots:
      timeSlots.length > 0
        ? timeSlots
        : ['09:30', '10:30', '11:30', '14:00', '15:00', '16:00'],
    blockedDates,
    leadDaysAhead: Math.max(1, Math.min(90, Math.round(rawLeadDays))),
    noticeText: cleanText(body.noticeText, BLUEPRINT_LIMITS.bookingSchedule.noticeText),
    updatedAt: new Date().toISOString(),
    updatedBy: 'wpc-owner',
  };

  ws.bookingSchedule = saved;
  appendAudit(
    ws,
    'update',
    'bookingSettings',
    `Updated UK booking availability (${saved.enabled ? 'enabled' : 'paused'}, ${saved.timeSlots.length} daily slots)`
  );
  writeWorkspace(ws);
  return saved;
}

export function getPublicBookingAvailabilityFromServer(
  fromDateIso: string,
  toDateIso: string
): {
  schedule: BookingScheduleDoc;
  slotsByKey: Record<string, AppointmentSlotDoc>;
} {
  const ws = readWorkspace();
  const schedule: BookingScheduleDoc = ws.bookingSchedule || {
    ...DEFAULT_BOOKING_SCHEDULE,
    workingDays: [...DEFAULT_BOOKING_SCHEDULE.workingDays],
    timeSlots: [...DEFAULT_BOOKING_SCHEDULE.timeSlots],
    blockedDates: [...DEFAULT_BOOKING_SCHEDULE.blockedDates],
    updatedAt: '',
    updatedBy: 'default',
  };

  const slotsByKey: Record<string, AppointmentSlotDoc> = {};
  for (const slot of Object.values(ws.appointmentSlots)) {
    if (
      (!fromDateIso || slot.date >= fromDateIso) &&
      (!toDateIso || slot.date <= toDateIso)
    ) {
      slotsByKey[slot.slotKey] = {
        id: slot.id,
        slotKey: slot.slotKey,
        date: slot.date,
        time: slot.time,
        status: slot.status,
        createdAt: slot.createdAt,
        updatedAt: slot.updatedAt,
      };
    }
  }

  return { schedule, slotsByKey };
}

export function createPublicServerBooking(body: Record<string, unknown>): AppointmentDoc {
  const ws = readWorkspace();
  const date = typeof body.date === 'string' ? body.date.trim() : '';
  const time = typeof body.time === 'string' ? body.time.trim() : '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) {
    throw new Error('Please choose a valid UK consultation date and time slot.');
  }

  const clientName = cleanText(body.clientName, BLUEPRINT_LIMITS.appointment.clientName);
  const clientEmail = cleanText(body.clientEmail, BLUEPRINT_LIMITS.appointment.clientEmail);
  const company = cleanText(body.company, BLUEPRINT_LIMITS.appointment.company);
  const rawWebsite = cleanText(body.websiteUrl, BLUEPRINT_LIMITS.appointment.websiteUrl);
  const normalizedSite = rawWebsite
    ? /^https?:\/\//i.test(rawWebsite)
      ? rawWebsite
      : `https://${rawWebsite}`
    : '';
  const websiteUrl = trimTo(normalizedSite, BLUEPRINT_LIMITS.appointment.websiteUrl);
  const serviceInterest = cleanText(
    body.serviceInterest,
    BLUEPRINT_LIMITS.appointment.serviceInterest
  );
  const consultationType = cleanText(
    body.consultationType,
    BLUEPRINT_LIMITS.appointment.consultationType
  );
  const notes = cleanText(body.notes, BLUEPRINT_LIMITS.appointment.notes);
  const durationMinutes =
    body.durationMinutes === 15 || body.durationMinutes === 45
      ? body.durationMinutes
      : 30;
  const rawChannel = body.meetingChannel;
  const meetingChannel: BookingChannel = VALID_BOOKING_CHANNELS.has(
    rawChannel as BookingChannel
  )
    ? (rawChannel as BookingChannel)
    : 'Google Meet Video Call';

  if (clientName.length < 2) {
    throw new Error('Please enter your full name.');
  }
  if (!isValidEmail(clientEmail)) {
    throw new Error('Please enter a valid work or personal email address.');
  }
  if (websiteUrl && !isSafeHttpUrl(websiteUrl)) {
    throw new Error('Please enter a valid website URL starting with https:// or http://.');
  }
  if (!serviceInterest) {
    throw new Error('Please select the primary service area for your consultation.');
  }

  const slotKey = `${date}_${time.replace(':', '')}`;
  if (ws.appointmentSlots[slotKey]) {
    const conflictErr = new Error(
      'That UK time slot has just been reserved or closed. Please choose another available time.'
    );
    (conflictErr as Error & { statusCode?: number }).statusCode = 409;
    throw conflictErr;
  }

  const now = new Date().toISOString();
  const ts = Date.now().toString(36).toUpperCase();
  const rnd = crypto.randomBytes(2).toString('hex').toUpperCase();
  const bookingId = `apt-${ts.toLowerCase()}-${rnd.toLowerCase()}`;
  const bookingRef = `WPC-APT-${ts.slice(-5)}-${rnd}`;

  const appointment: AppointmentDoc = {
    id: bookingId,
    bookingRef,
    slotKey,
    date,
    time,
    durationMinutes,
    timezone: 'Europe/London',
    consultationType: consultationType || 'Consultation',
    meetingChannel,
    clientName,
    clientEmail,
    company,
    websiteUrl,
    serviceInterest,
    notes,
    status: 'confirmed',
    createdAt: now,
    updatedAt: now,
  };

  ws.appointmentSlots[slotKey] = {
    id: slotKey,
    slotKey,
    date,
    time,
    status: 'booked',
    appointmentId: bookingId,
    createdAt: now,
    updatedAt: now,
  };
  ws.appointments = [...ws.appointments, appointment];
  writeWorkspace(ws);
  return appointment;
}

export function updateServerAppointment(
  id: string,
  body: Record<string, unknown>
): AppointmentDoc {
  const ws = readWorkspace();
  const existing = ws.appointments.find((a) => a.id === id);
  if (!existing) {
    const err = new Error('Appointment not found.');
    (err as Error & { statusCode?: number }).statusCode = 404;
    throw err;
  }

  const rawStatus = body.status;
  if (!VALID_APPOINTMENT_STATUSES.has(rawStatus as AppointmentStatus)) {
    throw new Error('Invalid appointment status.');
  }
  const nextStatus = rawStatus as AppointmentStatus;
  const adminNotes =
    body.adminNotes !== undefined
      ? cleanText(body.adminNotes, BLUEPRINT_LIMITS.appointment.adminNotes)
      : existing.adminNotes;
  const now = new Date().toISOString();

  const existingSlot = ws.appointmentSlots[existing.slotKey];
  if (nextStatus === 'cancelled') {
    if (existingSlot && existingSlot.appointmentId === existing.id) {
      delete ws.appointmentSlots[existing.slotKey];
    }
  } else if (existing.status === 'cancelled') {
    if (existingSlot) {
      if (existingSlot.status === 'blocked') {
        throw new Error('Cannot restore this slot because that UK time is manually blocked.');
      }
      if (existingSlot.appointmentId && existingSlot.appointmentId !== existing.id) {
        throw new Error('Cannot restore this slot because another booking occupies that UK time.');
      }
    } else {
      ws.appointmentSlots[existing.slotKey] = {
        id: existing.slotKey,
        slotKey: existing.slotKey,
        date: existing.date,
        time: existing.time,
        status: 'booked',
        appointmentId: existing.id,
        createdAt: now,
        updatedAt: now,
      };
    }
  }

  const updated: AppointmentDoc = {
    ...existing,
    status: nextStatus,
    ...(adminNotes !== undefined ? { adminNotes } : {}),
    updatedAt: now,
  };
  ws.appointments = ws.appointments.map((a) => (a.id === id ? updated : a));
  appendAudit(
    ws,
    'update',
    'appointments',
    `Set booking ${existing.bookingRef} (${existing.clientName}) to ${nextStatus}`
  );
  writeWorkspace(ws);
  return updated;
}

export function rescheduleServerAppointment(
  id: string,
  newDate: string,
  newTime: string
): AppointmentDoc {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(newDate) || !/^\d{2}:\d{2}$/.test(newTime)) {
    throw new Error('Please choose a valid UK date and HH:MM time.');
  }

  const ws = readWorkspace();
  const existing = ws.appointments.find((a) => a.id === id);
  if (!existing) {
    const err = new Error('Appointment not found.');
    (err as Error & { statusCode?: number }).statusCode = 404;
    throw err;
  }

  const newSlotKey = `${newDate}_${newTime.replace(':', '')}`;
  if (newSlotKey === existing.slotKey) {
    throw new Error('Selected slot matches the current booking date and time.');
  }
  if (ws.appointmentSlots[newSlotKey]) {
    throw new Error(
      'That target UK time slot is already booked or blocked. Please choose an open slot.'
    );
  }

  if (ws.appointmentSlots[existing.slotKey]?.appointmentId === existing.id) {
    delete ws.appointmentSlots[existing.slotKey];
  }

  const now = new Date().toISOString();
  ws.appointmentSlots[newSlotKey] = {
    id: newSlotKey,
    slotKey: newSlotKey,
    date: newDate,
    time: newTime,
    status: 'booked',
    appointmentId: existing.id,
    createdAt: now,
    updatedAt: now,
  };

  const updated: AppointmentDoc = {
    ...existing,
    slotKey: newSlotKey,
    date: newDate,
    time: newTime,
    status: 'rescheduled',
    updatedAt: now,
  };
  ws.appointments = ws.appointments.map((a) => (a.id === id ? updated : a));
  appendAudit(
    ws,
    'update',
    'appointments',
    `Rescheduled ${existing.bookingRef} to ${newDate} ${newTime} UK`
  );
  writeWorkspace(ws);
  return updated;
}

export function deleteServerAppointment(id: string): void {
  const ws = readWorkspace();
  const existing = ws.appointments.find((a) => a.id === id);
  if (!existing) return;
  if (ws.appointmentSlots[existing.slotKey]?.appointmentId === existing.id) {
    delete ws.appointmentSlots[existing.slotKey];
  }
  ws.appointments = ws.appointments.filter((a) => a.id !== id);
  appendAudit(
    ws,
    'delete',
    'appointments',
    `Deleted appointment ${existing.bookingRef} (${existing.clientName})`
  );
  writeWorkspace(ws);
}

export function markServerAppointmentConverted(
  id: string,
  leadId: string
): AppointmentDoc {
  const ws = readWorkspace();
  const existing = ws.appointments.find((a) => a.id === id);
  if (!existing) {
    throw new Error('Appointment not found.');
  }
  const updated: AppointmentDoc = {
    ...existing,
    convertedLeadId: cleanText(leadId, 128),
    updatedAt: new Date().toISOString(),
  };
  ws.appointments = ws.appointments.map((a) => (a.id === id ? updated : a));
  writeWorkspace(ws);
  return updated;
}

export function toggleServerManualSlotBlock(
  dateIso: string,
  timeHHMM: string,
  currentlyBlocked: boolean
): AppointmentSlotDoc | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateIso) || !/^\d{2}:\d{2}$/.test(timeHHMM)) {
    throw new Error('Invalid date or time format.');
  }
  const ws = readWorkspace();
  const slotKey = `${dateIso}_${timeHHMM.replace(':', '')}`;
  const now = new Date().toISOString();

  if (currentlyBlocked) {
    delete ws.appointmentSlots[slotKey];
    appendAudit(
      ws,
      'delete',
      'appointmentSlots',
      `Unblocked UK booking slot ${dateIso} ${timeHHMM}`
    );
    writeWorkspace(ws);
    return null;
  }

  if (ws.appointmentSlots[slotKey]) {
    throw new Error('That UK time slot is already booked or blocked.');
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
  ws.appointmentSlots[slotKey] = slot;
  appendAudit(
    ws,
    'create',
    'appointmentSlots',
    `Blocked UK booking slot ${dateIso} ${timeHHMM}`
  );
  writeWorkspace(ws);
  return slot;
}

export function seedDefaultServerWorkspace(): ServerAdminWorkspaceSnapshot {
  const ws = readWorkspace();
  const now = new Date().toISOString();

  ws.siteSettings = {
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
    updatedBy: 'wpc-owner',
  };

  ws.services = CORE_SERVICE_TRACKS.map((track, idx) => ({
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
    updatedBy: 'wpc-owner',
  }));

  ws.carePlans = CARE_PLAN_TIERS.map((plan, idx) => ({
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
    updatedBy: 'wpc-owner',
  }));

  ws.faqs = HOMEPAGE_FAQS.map((faq, idx) => ({
    id: faq.id,
    question: faq.question,
    answer: faq.answer,
    category: 'Homepage',
    visible: true,
    sortOrder: idx + 1,
    updatedAt: now,
    updatedBy: 'wpc-owner',
  }));

  ws.portfolio = [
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
      updatedBy: 'wpc-owner',
    },
  ];

  ws.carebotConfig = {
    enabled: true,
    launcherLabel: 'CareBot AI',
    launcherSubLabel: 'Ask CareBot',
    welcomeMessage: CAREBOT_COPY.welcomeMessage,
    quickPrompts: CAREBOT_QUICK_QUESTIONS.slice(0, 7),
    customNotes: '',
    updatedAt: now,
    updatedBy: 'wpc-owner',
  };

  appendAudit(
    ws,
    'seed',
    'workspace',
    'Imported default WPCarePoint UK site content into server workspace'
  );
  writeWorkspace(ws);
  return getAdminWorkspaceSnapshot();
}
