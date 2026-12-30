import crypto from 'node:crypto';
import { isPubliclyEligibleBlogPost } from '../../src/lib/blogDiscovery.ts';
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
  LEAD_PRIORITIES,
  LEAD_SOURCE_CATEGORIES,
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
  type EnquiryNotificationConfigStatus,
  type EnquiryNotificationStatus,
  type FaqItemDoc,
  type FollowUpStatus,
  type LeadActivityEvent,
  type LeadAttribution,
  type LeadEnquiryChannel,
  type LeadFollowUpRecord,
  type LeadPriority,
  type LeadSourceCategory,
  type LeadStatus,
  type PageSeoDoc,
  type PortfolioItemDoc,
  type ServiceTrackDoc,
  type SiteSettingsDoc,
} from '../../src/lib/adminTypes.ts';
import {
  isProjectRequirementCategoryId,
  matchProjectServices,
  type MatchedServiceRecommendation,
  type ProjectRequirementCategoryId,
} from '../../src/lib/serviceMatcher.ts';
import { CORE_PROTECTED_ROUTE_SET } from '../../src/lib/coreProtectedRoutes.ts';
import {
  estimateReadingTime,
  isSafeBlogImageUrl,
  isSafeCanonicalUrl,
  sanitizeBlogMarkdown,
} from '../../src/lib/markdownParser.ts';
import { getBuiltInBlogSlugsServer } from './blogCatalog.ts';

export class BlogStoreError extends Error {
  public readonly statusCode: number;
  public readonly latestUpdatedAt?: string;
  public readonly latestRevision?: number;
  constructor(
    message: string,
    statusCode = 400,
    meta?: { latestUpdatedAt?: string; latestRevision?: number }
  ) {
    super(message);
    this.name = 'BlogStoreError';
    this.statusCode = statusCode;
    this.latestUpdatedAt = meta?.latestUpdatedAt;
    this.latestRevision = meta?.latestRevision;
  }
}

function routePathToSeoDocId(routePath: string): string {
  const clean = routePath.trim().toLowerCase().replace(/^\/+|\/+$/g, '');
  if (!clean) return 'home';
  return clean.replace(/[^a-z0-9]+/g, '-').slice(0, 100);
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const CACHE_DIR = path.resolve(__dirname, '../.cache');
const WORKSPACE_FILE = path.join(CACHE_DIR, 'admin-workspace.json');

interface EnquiryNotificationAttempt {
  timestampIso: string;
  enquiryRef: string;
  status: EnquiryNotificationStatus;
  summary: string;
}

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
  notificationAttempts?: EnquiryNotificationAttempt[];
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
  'in_review',
  'qualified',
  'awaiting_response',
  'consultation_requested',
  'proposal',
  'converted',
  'won',
  'closed',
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

export function resetWorkspaceCacheForTests(): void {
  cachedWorkspace = null;
}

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
    blogPosts: ws.blogPosts.filter((p) => isPubliclyEligibleBlogPost(p)),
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

  const rawCanonical =
    typeof body.canonicalUrl === 'string' ? body.canonicalUrl.trim() : '';
  const canonicalUrl = rawCanonical
    ? rawCanonical.startsWith('https://wpcarepoint.co.uk/')
      ? rawCanonical.slice(0, 260)
      : rawCanonical.startsWith('/') && !rawCanonical.startsWith('//')
        ? `https://wpcarepoint.co.uk${rawCanonical}`.slice(0, 260)
        : undefined
    : undefined;

  const rawLinks = Array.isArray(body.internalLinks) ? body.internalLinks : [];
  const internalLinks = rawLinks
    .filter(
      (item): item is { anchorText: string; targetPath: string } =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as { anchorText?: unknown }).anchorText === 'string' &&
        typeof (item as { targetPath?: unknown }).targetPath === 'string'
    )
    .map((item) => ({
      anchorText: cleanText(item.anchorText, 120),
      targetPath: cleanText(item.targetPath, 180),
    }))
    .filter((item) => item.anchorText.length >= 2 && item.targetPath.startsWith('/'))
    .slice(0, 12);

  const contentOptimizationNote = cleanText(body.contentOptimizationNote, 1200);
  const appliedProposalId = cleanText(body.appliedProposalId, 120);

  const existing = ws.seoPages.find((p) => p.id === docId);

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
    ...(canonicalUrl || existing?.canonicalUrl
      ? { canonicalUrl: canonicalUrl || existing?.canonicalUrl }
      : {}),
    ...(internalLinks.length > 0
      ? { internalLinks }
      : existing?.internalLinks
        ? { internalLinks: existing.internalLinks }
        : {}),
    ...(contentOptimizationNote
      ? { contentOptimizationNote }
      : existing?.contentOptimizationNote
        ? { contentOptimizationNote: existing.contentOptimizationNote }
        : {}),
    ...(appliedProposalId
      ? { appliedProposalId }
      : existing?.appliedProposalId
        ? { appliedProposalId: existing.appliedProposalId }
        : {}),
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

export interface BlogListQueryOptions {
  status?: 'all' | 'draft' | 'published' | 'archived';
  category?: string;
  search?: string;
  sort?: 'updated_desc' | 'published_desc' | 'title_asc';
  page?: number;
  pageSize?: number;
}

export interface PaginatedBlogListResult {
  items: BlogArticleDoc[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  counts: {
    all: number;
    published: number;
    draft: number;
    archived: number;
    builtInOverrides: number;
  };
  categories: string[];
}

export function getPaginatedServerBlogPosts(
  opts: BlogListQueryOptions = {}
): PaginatedBlogListResult {
  const ws = readWorkspace();
  const statusFilter = opts.status || 'all';
  const categoryFilter = (opts.category || '').trim().toLowerCase();
  const searchQuery = (opts.search || '').trim().toLowerCase();
  const sort = opts.sort || 'updated_desc';
  const pageSize = Math.min(50, Math.max(1, Math.floor(opts.pageSize || 10)));

  const counts = {
    all: ws.blogPosts.length,
    published: ws.blogPosts.filter((p) => p.status === 'published').length,
    draft: ws.blogPosts.filter((p) => p.status === 'draft').length,
    archived: ws.blogPosts.filter((p) => p.status === 'archived').length,
    builtInOverrides: ws.blogPosts.filter((p) => p.isBuiltInOverride).length,
  };

  const categories = Array.from(
    new Set(ws.blogPosts.map((p) => p.category).filter(Boolean))
  ).sort((a, b) => a.localeCompare(b));

  let filtered = [...ws.blogPosts];
  if (statusFilter !== 'all') {
    filtered = filtered.filter((p) => p.status === statusFilter);
  }
  if (categoryFilter && categoryFilter !== 'all') {
    filtered = filtered.filter((p) => p.category.toLowerCase() === categoryFilter);
  }
  if (searchQuery) {
    filtered = filtered.filter((p) => {
      const haystack = [
        p.title,
        p.slug,
        p.description,
        p.excerpt || '',
        p.category,
        p.author,
        ...(p.tags || []),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(searchQuery);
    });
  }

  filtered.sort((a, b) => {
    if (sort === 'title_asc') return a.title.localeCompare(b.title);
    if (sort === 'published_desc') {
      return (b.datePublished || '').localeCompare(a.datePublished || '');
    }
    return (b.updatedAt || '').localeCompare(a.updatedAt || '');
  });

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(totalPages, Math.max(1, Math.floor(opts.page || 1)));
  const start = (page - 1) * pageSize;
  const items = filtered.slice(start, start + pageSize);

  return { items, total, page, pageSize, totalPages, counts, categories };
}

export function getServerBlogArticleById(id: string): BlogArticleDoc | null {
  const cleanId = cleanText(id, 120);
  if (!cleanId) return null;
  const ws = readWorkspace();
  return (
    ws.blogPosts.find((p) => p.id === cleanId || p.slug === cleanId.toLowerCase()) ??
    null
  );
}

function normalizeBlogStatus(raw: unknown): 'draft' | 'published' | 'archived' {
  if (raw === 'published') return 'published';
  if (raw === 'archived') return 'archived';
  return 'draft';
}

export function saveServerBlogArticle(
  existingId: string | null,
  body: Record<string, unknown>,
  options?: { actorLabel?: string; enforceConflictCheck?: boolean }
): BlogArticleDoc {
  const ws = readWorkspace();
  const title = cleanText(body.title, BLUEPRINT_LIMITS.blogArticle.title);
  const rawDescription = cleanText(
    body.description,
    BLUEPRINT_LIMITS.blogArticle.description
  );
  const excerpt = cleanText(body.excerpt, BLUEPRINT_LIMITS.blogArticle.excerpt);
  const description = rawDescription || excerpt.slice(0, BLUEPRINT_LIMITS.blogArticle.description);
  const bodyMarkdown = sanitizeBlogMarkdown(
    cleanMarkdown(body.bodyMarkdown, BLUEPRINT_LIMITS.blogArticle.bodyMarkdown)
  );
  const nextStatus = normalizeBlogStatus(body.status);

  if (!title) {
    throw new BlogStoreError('Post title is required.', 400);
  }
  if (nextStatus === 'published' && (!description || !bodyMarkdown)) {
    throw new BlogStoreError(
      'Publishing requires a post title, meta description (or excerpt), and article content.',
      400
    );
  }
  if (!description && !bodyMarkdown) {
    throw new BlogStoreError('Article description and body Markdown are required.', 400);
  }

  const rawSlug = cleanText(body.slug, BLUEPRINT_LIMITS.blogArticle.slug) || title;
  const cleanSlug = slugifyDocId(rawSlug, 'uk-guide')
    .replace(/[^a-z0-9-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, BLUEPRINT_LIMITS.blogArticle.slug);

  if (!cleanSlug || !/^[a-z0-9-]+$/.test(cleanSlug)) {
    throw new BlogStoreError('URL slug must contain lowercase letters, numbers, and hyphens only.', 400);
  }

  const normalizedExistingId = existingId ? slugifyDocId(existingId, cleanSlug) : null;
  const existing = normalizedExistingId
    ? ws.blogPosts.find((b) => b.id === normalizedExistingId) ?? null
    : null;

  // Optimistic concurrency check to prevent silent overwrites
  if (
    existing &&
    options?.enforceConflictCheck !== false &&
    typeof body.expectedUpdatedAt === 'string' &&
    body.expectedUpdatedAt.trim() &&
    existing.updatedAt !== body.expectedUpdatedAt.trim()
  ) {
    throw new BlogStoreError(
      'This post was modified by another session. Refresh to load the latest version before saving.',
      409,
      {
        latestUpdatedAt: existing.updatedAt,
        latestRevision: existing.revision ?? 1,
      }
    );
  }

  const isBuiltInOverride = Boolean(body.isBuiltInOverride ?? existing?.isBuiltInOverride);
  const builtInSlugs = getBuiltInBlogSlugsServer();

  // Prevent slug collisions across custom CMS posts
  const duplicateCustom = ws.blogPosts.find(
    (b) => b.slug.toLowerCase() === cleanSlug && (!existing || b.id !== existing.id)
  );
  if (duplicateCustom) {
    throw new BlogStoreError(
      `The URL slug "/blog/${cleanSlug}/" is already used by "${duplicateCustom.title}". Choose a unique slug.`,
      409
    );
  }

  // Prevent non-override custom posts from hijacking built-in Markdown guide URLs
  if (
    builtInSlugs.has(cleanSlug) &&
    !isBuiltInOverride &&
    (!existing || existing.slug !== cleanSlug)
  ) {
    throw new BlogStoreError(
      `The URL slug "/blog/${cleanSlug}/" is reserved by a built-in guide. Choose a different slug or edit the built-in guide explicitly.`,
      409
    );
  }

  const docId = existing ? existing.id : normalizedExistingId || cleanSlug;

  // Validate optional featured image URL strictly
  let featuredImageUrl = '';
  if (typeof body.featuredImageUrl === 'string' && body.featuredImageUrl.trim()) {
    const candidate = body.featuredImageUrl.trim().slice(0, BLUEPRINT_LIMITS.blogArticle.featuredImageUrl);
    if (!isSafeBlogImageUrl(candidate)) {
      throw new BlogStoreError(
        'Featured image URL must be a relative site path (e.g. /assets/...) or an HTTPS URL.',
        400
      );
    }
    featuredImageUrl = candidate;
  }

  // Validate optional canonical URL strictly
  let canonicalUrl = '';
  if (typeof body.canonicalUrl === 'string' && body.canonicalUrl.trim()) {
    const candidate = body.canonicalUrl.trim().slice(0, BLUEPRINT_LIMITS.blogArticle.canonicalUrl);
    if (!isSafeCanonicalUrl(candidate)) {
      throw new BlogStoreError(
        'Canonical URL must be an HTTPS URL or a root-relative path (e.g. /blog/your-slug/).',
        400
      );
    }
    canonicalUrl = candidate;
  }

  const rawRelService = cleanText(
    body.relatedServicePath,
    BLUEPRINT_LIMITS.blogArticle.relatedServicePath
  );
  const relService =
    rawRelService.startsWith('/') && !rawRelService.startsWith('//')
      ? rawRelService
      : '/services/';

  const rawTags = Array.isArray(body.tags)
    ? body.tags
    : typeof body.tags === 'string'
      ? body.tags.split(',')
      : [];
  const tags = cleanStringArrayInput(
    rawTags,
    BLUEPRINT_LIMITS.blogArticle.maxTags,
    BLUEPRINT_LIMITS.blogArticle.tag
  );

  const nowIso = new Date().toISOString();
  const todayIso = nowIso.slice(0, 10);
  const validDate = (val: unknown, fallback: string) => {
    const s = cleanText(val, BLUEPRINT_LIMITS.blogArticle.date);
    return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : fallback;
  };

  const nextRevision = (existing?.revision ?? 0) + 1;
  const publishedAt =
    nextStatus === 'published'
      ? existing?.publishedAt || nowIso
      : existing?.publishedAt ?? null;
  const archivedAt =
    nextStatus === 'archived'
      ? existing?.archivedAt || nowIso
      : null;

  const saved: BlogArticleDoc = {
    id: docId,
    slug: cleanSlug,
    title,
    metaTitle: cleanText(
      body.metaTitle || title,
      BLUEPRINT_LIMITS.blogArticle.metaTitle
    ),
    description,
    ...(excerpt ? { excerpt } : {}),
    summaryAnswer: cleanText(
      body.summaryAnswer,
      BLUEPRINT_LIMITS.blogArticle.summaryAnswer
    ),
    category:
      cleanText(body.category || 'Technical Guide', BLUEPRINT_LIMITS.blogArticle.category) ||
      'Technical Guide',
    ...(tags.length > 0 ? { tags } : {}),
    ...(featuredImageUrl ? { featuredImageUrl } : {}),
    ...(featuredImageUrl || body.featuredImageAlt
      ? {
          featuredImageAlt: cleanText(
            body.featuredImageAlt,
            BLUEPRINT_LIMITS.blogArticle.featuredImageAlt
          ),
        }
      : {}),
    ...(canonicalUrl ? { canonicalUrl } : {}),
    ...(cleanText(body.ogTitle, BLUEPRINT_LIMITS.blogArticle.ogTitle)
      ? { ogTitle: cleanText(body.ogTitle, BLUEPRINT_LIMITS.blogArticle.ogTitle) }
      : {}),
    ...(cleanText(body.ogDescription, BLUEPRINT_LIMITS.blogArticle.ogDescription)
      ? { ogDescription: cleanText(body.ogDescription, BLUEPRINT_LIMITS.blogArticle.ogDescription) }
      : {}),
    datePublished: validDate(body.datePublished, existing?.datePublished || todayIso),
    dateModified: validDate(body.dateModified, todayIso),
    readingTime:
      cleanText(body.readingTime, BLUEPRINT_LIMITS.blogArticle.readingTime) ||
      estimateReadingTime(bodyMarkdown),
    author:
      cleanText(
        body.author || existing?.author || 'WPCarePoint Engineering Team',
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
    status: nextStatus,
    isBuiltInOverride,
    revision: nextRevision,
    createdAt: existing?.createdAt || nowIso,
    publishedAt,
    archivedAt,
    updatedAt: nowIso,
    updatedBy: cleanText(options?.actorLabel || 'wpc-owner', 80) || 'wpc-owner',
  };

  ws.blogPosts = [saved, ...ws.blogPosts.filter((b) => b.id !== docId)];

  let auditAction = existing ? 'update' : 'create';
  if (existing && existing.status !== saved.status) {
    auditAction =
      saved.status === 'published'
        ? 'publish'
        : saved.status === 'archived'
          ? 'archive'
          : 'unpublish';
  } else if (!existing && saved.status === 'published') {
    auditAction = 'publish';
  }

  appendAudit(
    ws,
    auditAction,
    'blogPosts',
    `${auditAction === 'publish' ? 'Published' : auditAction === 'unpublish' ? 'Reverted to draft' : auditAction === 'archive' ? 'Archived' : existing ? 'Updated' : 'Created'} guide "/blog/${saved.slug}/" (${saved.status})`
  );
  writeWorkspace(ws);
  return saved;
}

export function updateServerBlogArticleStatus(
  id: string,
  nextStatusRaw: unknown,
  expectedUpdatedAt?: string,
  actorLabel = 'wpc-owner'
): BlogArticleDoc {
  const ws = readWorkspace();
  const existing = ws.blogPosts.find((b) => b.id === id || b.slug === id);
  if (!existing) {
    throw new BlogStoreError(`Blog post "${id}" was not found.`, 404);
  }
  if (
    expectedUpdatedAt &&
    expectedUpdatedAt.trim() &&
    existing.updatedAt !== expectedUpdatedAt.trim()
  ) {
    throw new BlogStoreError(
      'This post was modified in another session. Refresh before changing its status.',
      409,
      {
        latestUpdatedAt: existing.updatedAt,
        latestRevision: existing.revision ?? 1,
      }
    );
  }
  const nextStatus = normalizeBlogStatus(nextStatusRaw);
  if (nextStatus === 'published' && (!existing.title || !existing.description || !existing.bodyMarkdown)) {
    throw new BlogStoreError(
      'Cannot publish an incomplete post. Title, description, and body content are required.',
      400
    );
  }

  const nowIso = new Date().toISOString();
  const updated: BlogArticleDoc = {
    ...existing,
    status: nextStatus,
    publishedAt: nextStatus === 'published' ? existing.publishedAt || nowIso : existing.publishedAt ?? null,
    archivedAt: nextStatus === 'archived' ? nowIso : null,
    dateModified: nowIso.slice(0, 10),
    revision: (existing.revision ?? 1) + 1,
    updatedAt: nowIso,
    updatedBy: cleanText(actorLabel, 80) || 'wpc-owner',
  };

  ws.blogPosts = [updated, ...ws.blogPosts.filter((b) => b.id !== existing.id)];
  const actionLabel =
    nextStatus === 'published'
      ? 'publish'
      : nextStatus === 'archived'
        ? 'archive'
        : 'unpublish';
  appendAudit(
    ws,
    actionLabel,
    'blogPosts',
    `${nextStatus === 'published' ? 'Published' : nextStatus === 'archived' ? 'Archived' : 'Reverted to draft'} guide "/blog/${updated.slug}/"`
  );
  writeWorkspace(ws);
  return updated;
}

export function deleteServerBlogArticle(id: string): void {
  const ws = readWorkspace();
  const existing = ws.blogPosts.find((b) => b.id === id);
  if (!existing) {
    return;
  }
  ws.blogPosts = ws.blogPosts.filter((b) => b.id !== id);
  appendAudit(
    ws,
    'delete',
    'blogPosts',
    `Removed blog record "${existing.title}" (/blog/${existing.slug}/)`
  );
  writeWorkspace(ws);
}

const VALID_LEAD_PRIORITY_SET = new Set<string>(LEAD_PRIORITIES);
const VALID_LEAD_SOURCE_SET = new Set<string>(LEAD_SOURCE_CATEGORIES);
const VALID_FOLLOWUP_STATUS_SET = new Set<FollowUpStatus>([
  'scheduled',
  'completed',
  'missed',
  'cancelled',
]);
const VALID_FOLLOWUP_CHANNEL_SET = new Set<'email' | 'call' | 'meeting' | 'note'>([
  'email',
  'call',
  'meeting',
  'note',
]);

function sanitizeLeadPriority(raw: unknown, fallback: LeadPriority = 'medium'): LeadPriority {
  return typeof raw === 'string' && VALID_LEAD_PRIORITY_SET.has(raw)
    ? (raw as LeadPriority)
    : fallback;
}

function sanitizeFollowUpStatus(raw: unknown): FollowUpStatus | undefined {
  return typeof raw === 'string' && VALID_FOLLOWUP_STATUS_SET.has(raw as FollowUpStatus)
    ? (raw as FollowUpStatus)
    : undefined;
}

function sanitizeLeadAttribution(raw: unknown): LeadAttribution | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return undefined;
  }
  const obj = raw as Record<string, unknown>;
  // Never guess missing attribution — strictly preserve 'unknown' when absent or invalid.
  const sourceCategory: LeadSourceCategory =
    typeof obj.sourceCategory === 'string' && VALID_LEAD_SOURCE_SET.has(obj.sourceCategory)
      ? (obj.sourceCategory as LeadSourceCategory)
      : 'unknown';
  const rawLanding = cleanText(obj.landingPage, BLUEPRINT_LIMITS.lead.landingPage);
  const landingPage =
    rawLanding && rawLanding.startsWith('/') && !rawLanding.startsWith('//') && !rawLanding.startsWith('/69admin') && !rawLanding.startsWith('/api')
      ? rawLanding
      : '';
  const referrer = cleanText(obj.referrer, BLUEPRINT_LIMITS.lead.referrer);
  const utmSource = cleanText(obj.utmSource, BLUEPRINT_LIMITS.lead.utm);
  const utmMedium = cleanText(obj.utmMedium, BLUEPRINT_LIMITS.lead.utm);
  const utmCampaign = cleanText(obj.utmCampaign, BLUEPRINT_LIMITS.lead.utm);
  const utmTerm = cleanText(obj.utmTerm, BLUEPRINT_LIMITS.lead.utm);
  const utmContent = cleanText(obj.utmContent, BLUEPRINT_LIMITS.lead.utm);

  const result: LeadAttribution = { sourceCategory };
  if (landingPage) result.landingPage = landingPage;
  if (referrer) result.referrer = referrer;
  if (utmSource) result.utmSource = utmSource;
  if (utmMedium) result.utmMedium = utmMedium;
  if (utmCampaign) result.utmCampaign = utmCampaign;
  if (utmTerm) result.utmTerm = utmTerm;
  if (utmContent) result.utmContent = utmContent;
  return result;
}

function makeLeadActivity(
  actor: string,
  type: LeadActivityEvent['type'],
  summary: string
): LeadActivityEvent {
  return {
    id: `lrev-${Date.now().toString(36)}-${crypto.randomBytes(2).toString('hex')}`,
    timestampIso: new Date().toISOString(),
    actor: cleanText(actor, 60) || 'Admin',
    type,
    summary: cleanText(summary, 280) || 'Lead updated',
  };
}

function pushLeadActivity(
  existing: LeadActivityEvent[] | undefined,
  event: LeadActivityEvent
): LeadActivityEvent[] {
  return [event, ...(Array.isArray(existing) ? existing : [])].slice(0, 40);
}

export function saveServerClientLead(
  id: string | null,
  body: Record<string, unknown>,
  actorLabel = 'Admin'
): ClientLeadDoc {
  const ws = readWorkspace();
  const existing = id ? ws.leads.find((l) => l.id === id) || null : null;
  const clientName = cleanText(body.clientName, BLUEPRINT_LIMITS.lead.clientName);
  const clientEmail = cleanText(body.clientEmail, BLUEPRINT_LIMITS.lead.clientEmail);
  const rawStatus = typeof body.status === 'string' ? body.status : existing?.status || 'new';
  const status: LeadStatus = VALID_LEAD_STATUSES.has(rawStatus as LeadStatus)
    ? (rawStatus as LeadStatus)
    : 'new';

  if (clientName.length < 1 || !isValidEmail(clientEmail)) {
    throw new Error('Client name and valid email address are required.');
  }

  const now = new Date().toISOString();
  const docId =
    existing?.id || `lead-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`;

  const priority = sanitizeLeadPriority(body.priority, existing?.priority || 'medium');
  const followUpDate = cleanText(
    body.followUpDate !== undefined ? body.followUpDate : existing?.followUpDate || '',
    BLUEPRINT_LIMITS.lead.followUpDate
  );
  const followUpStatus =
    sanitizeFollowUpStatus(body.followUpStatus) ??
    (followUpDate ? existing?.followUpStatus || 'scheduled' : existing?.followUpStatus);

  const sanitizedAttribution =
    body.attribution !== undefined
      ? sanitizeLeadAttribution(body.attribution) || { sourceCategory: 'unknown' }
      : existing?.attribution || { sourceCategory: 'unknown' };

  let activityLog: LeadActivityEvent[] = Array.isArray(existing?.activityLog)
    ? [...existing.activityLog]
    : [];

  if (!existing) {
    activityLog = pushLeadActivity(
      activityLog,
      makeLeadActivity(
        actorLabel,
        'created',
        `Lead added (${status}, ${priority} priority, source: ${sanitizedAttribution.sourceCategory})`
      )
    );
  } else {
    const changes: string[] = [];
    if (existing.status !== status) {
      activityLog = pushLeadActivity(
        activityLog,
        makeLeadActivity(
          actorLabel,
          'status_changed',
          `Status changed from ${existing.status} to ${status}`
        )
      );
      changes.push('status');
    }
    if ((existing.priority || 'medium') !== priority) {
      activityLog = pushLeadActivity(
        activityLog,
        makeLeadActivity(
          actorLabel,
          'priority_changed',
          `Priority changed from ${existing.priority || 'medium'} to ${priority}`
        )
      );
      changes.push('priority');
    }
    const prevSource = existing.attribution?.sourceCategory || 'unknown';
    const prevLanding = existing.attribution?.landingPage || '';
    if (
      prevSource !== sanitizedAttribution.sourceCategory ||
      prevLanding !== (sanitizedAttribution.landingPage || '')
    ) {
      activityLog = pushLeadActivity(
        activityLog,
        makeLeadActivity(
          actorLabel,
          'attribution_updated',
          `Attribution updated to ${sanitizedAttribution.sourceCategory}${sanitizedAttribution.landingPage ? ` (${sanitizedAttribution.landingPage})` : ''}`
        )
      );
      changes.push('attribution');
    }
    if (changes.length === 0) {
      activityLog = pushLeadActivity(
        activityLog,
        makeLeadActivity(actorLabel, 'updated', 'Lead details updated')
      );
    }
  }

  const existingWebsiteRaw =
    body.existingWebsiteUrl !== undefined
      ? cleanText(body.existingWebsiteUrl, BLUEPRINT_LIMITS.lead.existingWebsiteUrl)
      : existing?.existingWebsiteUrl || '';
  const safeExistingWebsite =
    existingWebsiteRaw && isSafeHttpUrl(existingWebsiteRaw) ? existingWebsiteRaw : '';

  const saved: ClientLeadDoc = {
    id: docId,
    ...(existing?.enquiryRef ? { enquiryRef: existing.enquiryRef } : {}),
    ...(existing?.enquiryChannel
      ? { enquiryChannel: existing.enquiryChannel }
      : { enquiryChannel: 'manual' }),
    clientName,
    clientEmail,
    company: cleanText(body.company, BLUEPRINT_LIMITS.lead.company),
    ...(body.region !== undefined || existing?.region
      ? {
          region: cleanText(
            body.region !== undefined ? body.region : existing?.region || '',
            BLUEPRINT_LIMITS.lead.region
          ),
        }
      : {}),
    serviceInterest: cleanText(
      body.serviceInterest,
      BLUEPRINT_LIMITS.lead.serviceInterest
    ),
    ...(existing?.projectCategories?.length
      ? { projectCategories: existing.projectCategories }
      : {}),
    ...(body.platformPreference !== undefined || existing?.platformPreference
      ? {
          platformPreference: cleanText(
            body.platformPreference !== undefined
              ? body.platformPreference
              : existing?.platformPreference || '',
            BLUEPRINT_LIMITS.lead.platformPreference
          ),
        }
      : {}),
    ...(safeExistingWebsite ? { existingWebsiteUrl: safeExistingWebsite } : {}),
    ...(body.objectives !== undefined || existing?.objectives
      ? {
          objectives: cleanText(
            body.objectives !== undefined ? body.objectives : existing?.objectives || '',
            BLUEPRINT_LIMITS.lead.objectives
          ),
        }
      : {}),
    ...(body.requiredFunctionality !== undefined || existing?.requiredFunctionality
      ? {
          requiredFunctionality: cleanText(
            body.requiredFunctionality !== undefined
              ? body.requiredFunctionality
              : existing?.requiredFunctionality || '',
            BLUEPRINT_LIMITS.lead.requiredFunctionality
          ),
        }
      : {}),
    ...(body.timeframe !== undefined || existing?.timeframe
      ? {
          timeframe: cleanText(
            body.timeframe !== undefined ? body.timeframe : existing?.timeframe || '',
            BLUEPRINT_LIMITS.lead.timeframe
          ),
        }
      : {}),
    ...(body.additionalInfo !== undefined || existing?.additionalInfo
      ? {
          additionalInfo: cleanText(
            body.additionalInfo !== undefined
              ? body.additionalInfo
              : existing?.additionalInfo || '',
            BLUEPRINT_LIMITS.lead.additionalInfo
          ),
        }
      : {}),
    budgetGbp: cleanText(body.budgetGbp, BLUEPRINT_LIMITS.lead.budgetGbp),
    status,
    priority,
    followUpDate,
    ...(followUpStatus ? { followUpStatus } : {}),
    nextAction: cleanText(body.nextAction, BLUEPRINT_LIMITS.lead.nextAction),
    source: cleanText(body.source, BLUEPRINT_LIMITS.lead.source),
    ...(existing?.sourcePage ? { sourcePage: existing.sourcePage } : {}),
    ...(existing?.recommendedServices?.length
      ? { recommendedServices: existing.recommendedServices }
      : {}),
    ...(existing?.linkedBookingRef
      ? { linkedBookingRef: existing.linkedBookingRef }
      : {}),
    ...(existing?.notificationStatus
      ? { notificationStatus: existing.notificationStatus }
      : {}),
    ...(existing?.enquiryConsentAt
      ? { enquiryConsentAt: existing.enquiryConsentAt }
      : {}),
    attribution: sanitizedAttribution,
    followUps: Array.isArray(existing?.followUps) ? existing.followUps : [],
    activityLog,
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
    `${existing ? 'Updated' : 'Added'} lead "${saved.clientName}" (${saved.status}, ${saved.priority} priority)`
  );
  writeWorkspace(ws);
  return saved;
}

export function addServerLeadFollowUp(
  leadId: string,
  input: Record<string, unknown>,
  actorLabel = 'Admin'
): ClientLeadDoc {
  const ws = readWorkspace();
  const idx = ws.leads.findIndex((l) => l.id === leadId);
  if (idx === -1) {
    const err = new Error('Lead not found.');
    (err as Error & { statusCode?: number }).statusCode = 404;
    throw err;
  }
  const existing = ws.leads[idx];
  const rawDate = cleanText(input.scheduledAtIso || input.scheduledDate, 40);
  if (!rawDate || !/^\d{4}-\d{2}-\d{2}/.test(rawDate)) {
    throw new Error('A valid follow-up date (YYYY-MM-DD) is required.');
  }
  const scheduledAtIso = rawDate.length === 10 ? `${rawDate}T09:00:00.000Z` : rawDate;
  const rawChannel = typeof input.channel === 'string' ? input.channel : 'email';
  const channel: LeadFollowUpRecord['channel'] = VALID_FOLLOWUP_CHANNEL_SET.has(
    rawChannel as LeadFollowUpRecord['channel']
  )
    ? (rawChannel as LeadFollowUpRecord['channel'])
    : 'email';
  const summary = cleanText(input.summary, 280);
  if (summary.length < 2) {
    throw new Error('Please provide a short follow-up summary.');
  }
  const now = new Date().toISOString();
  const record: LeadFollowUpRecord = {
    id: `fu-${Date.now().toString(36)}-${crypto.randomBytes(2).toString('hex')}`,
    scheduledAtIso,
    status: 'scheduled',
    channel,
    summary,
    createdAtIso: now,
    createdBy: cleanText(actorLabel, 60) || 'Admin',
  };

  const updatedFollowUps = [record, ...(existing.followUps || [])].slice(0, 40);
  const updated: ClientLeadDoc = {
    ...existing,
    followUpDate: scheduledAtIso.slice(0, 10),
    followUpStatus: 'scheduled',
    nextAction: summary.slice(0, BLUEPRINT_LIMITS.lead.nextAction),
    followUps: updatedFollowUps,
    activityLog: pushLeadActivity(
      existing.activityLog,
      makeLeadActivity(
        actorLabel,
        'followup_scheduled',
        `Scheduled ${channel} follow-up for ${scheduledAtIso.slice(0, 10)}: "${summary}"`
      )
    ),
    updatedAt: now,
  };
  ws.leads[idx] = updated;
  appendAudit(
    ws,
    'update',
    'leads',
    `Scheduled follow-up for "${updated.clientName}" on ${scheduledAtIso.slice(0, 10)}`
  );
  writeWorkspace(ws);
  return updated;
}

export function updateServerLeadFollowUp(
  leadId: string,
  followUpId: string,
  patch: Record<string, unknown>,
  actorLabel = 'Admin'
): ClientLeadDoc {
  const ws = readWorkspace();
  const idx = ws.leads.findIndex((l) => l.id === leadId);
  if (idx === -1) {
    const err = new Error('Lead not found.');
    (err as Error & { statusCode?: number }).statusCode = 404;
    throw err;
  }
  const existing = ws.leads[idx];
  const followUps = [...(existing.followUps || [])];
  const fuIdx = followUps.findIndex((f) => f.id === followUpId);
  if (fuIdx === -1) {
    const err = new Error('Follow-up record not found.');
    (err as Error & { statusCode?: number }).statusCode = 404;
    throw err;
  }
  const current = followUps[fuIdx];
  const nextStatus = sanitizeFollowUpStatus(patch.status) || current.status;
  const rawDate = patch.scheduledAtIso || patch.scheduledDate;
  const nextDate =
    typeof rawDate === 'string' && /^\d{4}-\d{2}-\d{2}/.test(rawDate.trim())
      ? rawDate.trim().length === 10
        ? `${rawDate.trim()}T09:00:00.000Z`
        : rawDate.trim()
      : current.scheduledAtIso;
  const nextSummary =
    typeof patch.summary === 'string' && patch.summary.trim().length >= 2
      ? cleanText(patch.summary, 280)
      : current.summary;
  const now = new Date().toISOString();

  followUps[fuIdx] = {
    ...current,
    status: nextStatus,
    scheduledAtIso: nextDate,
    summary: nextSummary,
    ...(nextStatus === 'completed' ? { completedAtIso: now } : {}),
  };

  const nextScheduled = followUps
    .filter((f) => f.status === 'scheduled')
    .sort((a, b) => a.scheduledAtIso.localeCompare(b.scheduledAtIso))[0];

  const updated: ClientLeadDoc = {
    ...existing,
    followUpDate: nextScheduled ? nextScheduled.scheduledAtIso.slice(0, 10) : '',
    followUpStatus: nextScheduled ? 'scheduled' : nextStatus,
    followUps,
    activityLog: pushLeadActivity(
      existing.activityLog,
      makeLeadActivity(
        actorLabel,
        'followup_updated',
        `Follow-up "${nextSummary}" marked ${nextStatus}`
      )
    ),
    updatedAt: now,
  };
  ws.leads[idx] = updated;
  appendAudit(
    ws,
    'update',
    'leads',
    `Updated follow-up for "${updated.clientName}" (${nextStatus})`
  );
  writeWorkspace(ws);
  return updated;
}

export function addServerLeadNote(
  leadId: string,
  noteText: string,
  actorLabel = 'Admin'
): ClientLeadDoc {
  const ws = readWorkspace();
  const idx = ws.leads.findIndex((l) => l.id === leadId);
  if (idx === -1) {
    const err = new Error('Lead not found.');
    (err as Error & { statusCode?: number }).statusCode = 404;
    throw err;
  }
  const cleanNote = cleanText(noteText, 600);
  if (cleanNote.length < 2) {
    throw new Error('Please enter a note of at least 2 characters.');
  }
  const existing = ws.leads[idx];
  const now = new Date().toISOString();
  const stamp = now.slice(0, 10);
  const appended = existing.notes?.trim()
    ? `[${stamp}] ${cleanNote}\n${existing.notes.trim()}`
    : `[${stamp}] ${cleanNote}`;

  const updated: ClientLeadDoc = {
    ...existing,
    notes: appended.slice(0, BLUEPRINT_LIMITS.lead.notes),
    activityLog: pushLeadActivity(
      existing.activityLog,
      makeLeadActivity(actorLabel, 'note_added', cleanNote.slice(0, 220))
    ),
    updatedAt: now,
  };
  ws.leads[idx] = updated;
  appendAudit(ws, 'update', 'leads', `Added note on lead "${updated.clientName}"`);
  writeWorkspace(ws);
  return updated;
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

export function resolveEnquiryNotificationConfig(): {
  configured: boolean;
  provider: 'none' | 'webhook' | 'smtp_env';
  statusLabel: string;
  ownerNote: string;
} {
  const hasWebhook = Boolean(process.env.ENQUIRY_WEBHOOK_URL?.trim());
  const hasSmtp = Boolean(
    process.env.SMTP_HOST?.trim() &&
      process.env.SMTP_USER?.trim() &&
      process.env.ENQUIRY_NOTIFY_EMAIL?.trim()
  );

  if (hasWebhook) {
    return {
      configured: true,
      provider: 'webhook',
      statusLabel: 'Webhook Alert Env Configured',
      ownerNote:
        'An outbound webhook URL is set in environment variables. VER-17 domain email remains ON HOLD.',
    };
  }
  if (hasSmtp) {
    return {
      configured: true,
      provider: 'smtp_env',
      statusLabel: 'SMTP Env Configured (Unverified)',
      ownerNote:
        'SMTP environment variables are present, though delivery verification requires live host testing. VER-17 remains ON HOLD.',
    };
  }
  return {
    configured: false,
    provider: 'none',
    statusLabel: 'Notifications Not Configured (VER-17 ON HOLD)',
    ownerNote:
      'Enquiries are stored in the server workspace for review inside /69admin/. Outbound email alerts are not configured while VER-17 remains ON HOLD.',
  };
}

export function getAdminEnquiryNotificationStatus(): EnquiryNotificationConfigStatus {
  const ws = readWorkspace();
  const cfg = resolveEnquiryNotificationConfig();
  return {
    configured: cfg.configured,
    provider: cfg.provider,
    ver17Status: 'on_hold',
    statusLabel: cfg.statusLabel,
    ownerNote: cfg.ownerNote,
    recentAttempts: Array.isArray(ws.notificationAttempts)
      ? ws.notificationAttempts.slice(0, 20)
      : [],
  };
}

export interface SubmitProjectEnquiryResult {
  ok: true;
  enquiryRef: string;
  receivedAt: string;
  notificationStatus: EnquiryNotificationStatus;
  recommendedServices: MatchedServiceRecommendation[];
  recommendedTrackId: 'quick-check' | 'project-scoping' | 'architecture-audit';
  recommendedBookingService: string;
  message: string;
}

const DUPLICATE_WINDOW_MS = 15 * 60 * 1000;

function safePublicSourcePath(raw: unknown): string {
  const cleaned = cleanText(raw, BLUEPRINT_LIMITS.lead.sourcePage);
  if (!cleaned) return '';
  const pathOnly = cleaned.split('?')[0].split('#')[0].trim();
  if (
    !pathOnly.startsWith('/') ||
    pathOnly.startsWith('//') ||
    pathOnly.startsWith('/69admin') ||
    pathOnly.startsWith('/api/')
  ) {
    return '';
  }
  return pathOnly === '/' ? '/' : pathOnly.endsWith('/') ? pathOnly : `${pathOnly}/`;
}

export function submitPublicProjectEnquiry(
  body: Record<string, unknown>,
  channel: LeadEnquiryChannel = 'project_brief'
): SubmitProjectEnquiryResult {
  // Honeypot anti-spam trap: silently refuse if bots populate hidden fields
  const honeypot =
    cleanText(body.websiteConfirm, 120) || cleanText(body.faxNumber, 120);
  if (honeypot) {
    const err = new Error('Submission could not be verified. Please try again.');
    (err as Error & { statusCode?: number }).statusCode = 400;
    throw err;
  }

  const clientName = cleanText(
    body.name ?? body.clientName,
    BLUEPRINT_LIMITS.lead.clientName
  );
  const clientEmail = cleanText(
    body.email ?? body.clientEmail,
    BLUEPRINT_LIMITS.lead.clientEmail
  ).toLowerCase();
  const company = cleanText(
    body.businessName ?? body.company,
    BLUEPRINT_LIMITS.lead.company
  );
  const region = cleanText(body.region, BLUEPRINT_LIMITS.lead.region);
  const rawWebsite = cleanText(
    body.existingWebsiteUrl ?? body.websiteUrl,
    BLUEPRINT_LIMITS.lead.existingWebsiteUrl
  );
  let normalizedWebsite = '';
  if (rawWebsite) {
    const candidate = /^https?:\/\//i.test(rawWebsite)
      ? rawWebsite
      : `https://${rawWebsite}`;
    if (!isSafeHttpUrl(candidate)) {
      const err = new Error(
        'Please enter a valid website URL starting with https:// or http://.'
      );
      (err as Error & { statusCode?: number }).statusCode = 400;
      throw err;
    }
    normalizedWebsite = trimTo(candidate, BLUEPRINT_LIMITS.lead.existingWebsiteUrl);
  }

  const objectives = cleanText(
    body.objectives ?? body.description,
    BLUEPRINT_LIMITS.lead.objectives
  );
  const requiredFunctionality = cleanText(
    body.requiredFunctionality,
    BLUEPRINT_LIMITS.lead.requiredFunctionality
  );
  const timeframe = cleanText(body.timeframe, BLUEPRINT_LIMITS.lead.timeframe);
  const budgetGbp = cleanText(
    body.budgetRange ?? body.budgetGbp,
    BLUEPRINT_LIMITS.lead.budgetGbp
  );
  const platformPreference = cleanText(
    body.platformPreference,
    BLUEPRINT_LIMITS.lead.platformPreference
  );
  const additionalInfo = cleanText(
    body.additionalInfo,
    BLUEPRINT_LIMITS.lead.additionalInfo
  );
  const rawServiceInterest = cleanText(
    body.serviceInterest ?? body.service,
    BLUEPRINT_LIMITS.lead.serviceInterest
  );
  const sourcePage = safePublicSourcePath(body.sourcePage);
  const consent = body.consent === true;

  const rawCategories = Array.isArray(body.projectCategories)
    ? body.projectCategories
    : typeof body.category === 'string' && body.category.trim()
      ? [body.category.trim()]
      : [];
  const projectCategories: ProjectRequirementCategoryId[] = Array.from(
    new Set(
      rawCategories
        .filter((c): c is string => typeof c === 'string')
        .map((c) => c.trim().toLowerCase())
        .filter(isProjectRequirementCategoryId)
    )
  ).slice(0, 6);

  if (clientName.length < 2) {
    const err = new Error('Please enter your full name.');
    (err as Error & { statusCode?: number }).statusCode = 400;
    throw err;
  }
  if (!isValidEmail(clientEmail)) {
    const err = new Error('Please enter a valid email address.');
    (err as Error & { statusCode?: number }).statusCode = 400;
    throw err;
  }
  if (!consent) {
    const err = new Error(
      'Please confirm consent so WPCarePoint can review and respond to your enquiry.'
    );
    (err as Error & { statusCode?: number }).statusCode = 400;
    throw err;
  }
  if (projectCategories.length === 0 && objectives.length < 8 && !rawServiceInterest) {
    const err = new Error(
      'Please select at least one project requirement or briefly describe your project.'
    );
    (err as Error & { statusCode?: number }).statusCode = 400;
    throw err;
  }

  const matchResult = matchProjectServices({
    categories: projectCategories,
    description: [rawServiceInterest, objectives, requiredFunctionality].filter(Boolean).join(' '),
    platformPreference,
    sourcePage: sourcePage || undefined,
    limit: 4,
  });

  const serviceInterest = trimTo(
    rawServiceInterest || matchResult.recommendedBookingService || 'Website Design & Development',
    BLUEPRINT_LIMITS.lead.serviceInterest
  );

  // Dedupe guard over rolling 15-minute window
  const ws = readWorkspace();
  const nowMs = Date.now();
  const fingerprint = crypto
    .createHash('sha256')
    .update(`${clientEmail}|${serviceInterest.toLowerCase()}|${objectives.slice(0, 140).toLowerCase()}`)
    .digest('hex')
    .slice(0, 20);

  const duplicateLead = ws.leads.find((lead) => {
    const createdMs = Date.parse(lead.createdAt);
    if (!Number.isFinite(createdMs) || nowMs - createdMs > DUPLICATE_WINDOW_MS) {
      return false;
    }
    const existingFp = crypto
      .createHash('sha256')
      .update(
        `${(lead.clientEmail || '').toLowerCase()}|${(lead.serviceInterest || '').toLowerCase()}|${(lead.objectives || lead.notes || '').slice(0, 140).toLowerCase()}`
      )
      .digest('hex')
      .slice(0, 20);
    return existingFp === fingerprint;
  });

  if (duplicateLead) {
    const dupErr = new Error(
      duplicateLead.enquiryRef
        ? `A matching enquiry (${duplicateLead.enquiryRef}) was already received recently. You can continue to booking or email wpcarepoint@gmail.com to add details.`
        : 'A matching enquiry was already received recently. Please wait a few minutes before resubmitting.'
    );
    (dupErr as Error & { statusCode?: number; enquiryRef?: string }).statusCode = 409;
    if (duplicateLead.enquiryRef) {
      (dupErr as Error & { enquiryRef?: string }).enquiryRef = duplicateLead.enquiryRef;
    }
    throw dupErr;
  }

  const nowIso = new Date().toISOString();
  const ts = nowMs.toString(36).toUpperCase();
  const rnd = crypto.randomBytes(2).toString('hex').toUpperCase();
  const leadId = `lead-${ts.toLowerCase()}-${rnd.toLowerCase()}`;
  const enquiryRef = `WPC-ENQ-${ts.slice(-5)}-${rnd}`;

  const rawAttribution = sanitizeLeadAttribution(body.attribution);
  const attribution: LeadAttribution =
    rawAttribution && rawAttribution.sourceCategory !== 'unknown'
      ? {
          ...rawAttribution,
          ...(sourcePage && !rawAttribution.landingPage ? { landingPage: sourcePage } : {}),
        }
      : {
          sourceCategory: channel === 'carebot' ? 'carebot' : 'project_enquiry',
          ...(sourcePage ? { landingPage: sourcePage } : {}),
        };

  const notifCfg = resolveEnquiryNotificationConfig();
  const notificationStatus: EnquiryNotificationStatus = notifCfg.configured
    ? 'recorded_pending'
    : 'not_configured';

  const noteLines: string[] = [];
  if (objectives) noteLines.push(`Objectives: ${objectives}`);
  if (requiredFunctionality) noteLines.push(`Required functionality: ${requiredFunctionality}`);
  if (platformPreference) noteLines.push(`Platform preference: ${platformPreference}`);
  if (timeframe) noteLines.push(`Timeframe: ${timeframe}`);
  if (normalizedWebsite) noteLines.push(`Existing website: ${normalizedWebsite}`);
  if (additionalInfo) noteLines.push(`Additional info: ${additionalInfo}`);

  const saved: ClientLeadDoc = {
    id: leadId,
    enquiryRef,
    enquiryChannel: channel,
    clientName,
    clientEmail,
    company,
    ...(region ? { region } : {}),
    serviceInterest,
    ...(projectCategories.length > 0 ? { projectCategories } : {}),
    ...(platformPreference ? { platformPreference } : {}),
    ...(normalizedWebsite ? { existingWebsiteUrl: normalizedWebsite } : {}),
    ...(objectives ? { objectives } : {}),
    ...(requiredFunctionality ? { requiredFunctionality } : {}),
    ...(timeframe ? { timeframe } : {}),
    ...(additionalInfo ? { additionalInfo } : {}),
    budgetGbp,
    status: 'new',
    priority: channel === 'carebot' ? 'medium' : 'high',
    followUpDate: '',
    nextAction:
      channel === 'carebot'
        ? 'Review CareBot enquiry and follow up with scoping guidance'
        : 'Review project brief and reply with recommended approach',
    source: channel === 'carebot' ? 'CareBot Assistant' : 'Project Brief Matcher',
    ...(sourcePage ? { sourcePage } : {}),
    recommendedServices: matchResult.services.map((s) => s.title),
    notificationStatus,
    enquiryConsentAt: nowIso,
    attribution,
    followUps: [],
    activityLog: [
      makeLeadActivity(
        'Public Enquiry',
        'created',
        `Received ${enquiryRef} via ${channel === 'carebot' ? 'CareBot' : 'Project Brief'}${sourcePage ? ` from ${sourcePage}` : ''} (${serviceInterest})`
      ),
    ],
    notes: trimTo(noteLines.join('\n'), BLUEPRINT_LIMITS.lead.notes),
    createdAt: nowIso,
    updatedAt: nowIso,
    ownerUid: 'wpc-owner',
  };

  ws.leads = [saved, ...ws.leads];
  const attempt: EnquiryNotificationAttempt = {
    timestampIso: nowIso,
    enquiryRef,
    status: notificationStatus,
    summary: notifCfg.configured
      ? `Stored enquiry; outbound ${notifCfg.provider} dispatch pending runtime integration.`
      : 'Stored enquiry in workspace; outbound email notification not configured (VER-17 ON HOLD).',
  };
  ws.notificationAttempts = [attempt, ...(ws.notificationAttempts || [])].slice(0, 40);
  appendAudit(
    ws,
    'create',
    'leads',
    `Captured public enquiry ${enquiryRef} (${saved.serviceInterest})`
  );
  writeWorkspace(ws);

  return {
    ok: true,
    enquiryRef,
    receivedAt: nowIso,
    notificationStatus,
    recommendedServices: matchResult.services,
    recommendedTrackId: matchResult.recommendedTrackId,
    recommendedBookingService: matchResult.recommendedBookingService,
    message: notifCfg.configured
      ? `Your enquiry (${enquiryRef}) has been recorded and queued for review. You can now book a consultation slot or keep this reference.`
      : `Your enquiry (${enquiryRef}) has been recorded inside our intake queue for review. Outbound email alerts are not enabled in this environment, so please keep your reference or email wpcarepoint@gmail.com if urgent.`,
  };
}

export function listServerLeadsForExport(): ClientLeadDoc[] {
  const ws = readWorkspace();
  return [...ws.leads].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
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

  const optionalAttribution = sanitizeLeadAttribution(body.attribution);
  const linkedEnquiryRef = cleanText(body.linkedEnquiryRef, 40).toUpperCase();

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
    notes:
      linkedEnquiryRef && !notes.includes(linkedEnquiryRef)
        ? `Linked Enquiry Ref: ${linkedEnquiryRef}${notes ? `\n\n${notes}` : ''}`.slice(
            0,
            BLUEPRINT_LIMITS.appointment.notes
          )
        : notes,
    status: 'confirmed',
    ...(optionalAttribution ? { attribution: optionalAttribution } : {}),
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

  // Link booking directly to an existing project brief enquiry instead of creating a duplicate lead
  if (linkedEnquiryRef && /^WPC-ENQ-[A-Z0-9-]+$/.test(linkedEnquiryRef)) {
    const matchedIdx = ws.leads.findIndex(
      (l) => (l.enquiryRef || '').toUpperCase() === linkedEnquiryRef
    );
    if (matchedIdx !== -1) {
      const existingLead = ws.leads[matchedIdx];
      ws.leads[matchedIdx] = {
        ...existingLead,
        linkedBookingRef: bookingRef,
        status: existingLead.status === 'new' || existingLead.status === 'in_review'
          ? 'consultation_requested'
          : existingLead.status,
        nextAction: `Prepare for ${date} ${time} UK consultation (${bookingRef})`,
        activityLog: pushLeadActivity(
          existingLead.activityLog,
          makeLeadActivity(
            'Public Booking',
            'appointment_converted',
            `Linked UK consultation booking ${bookingRef} (${date} ${time} UK)`
          )
        ),
        updatedAt: now,
      };
      appointment.convertedLeadId = existingLead.id;
    }
  }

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
  leadId: string,
  actorLabel = 'Admin'
): AppointmentDoc {
  const ws = readWorkspace();
  const existing = ws.appointments.find((a) => a.id === id);
  if (!existing) {
    throw new Error('Appointment not found.');
  }
  const cleanLeadId = cleanText(leadId, 128);
  const now = new Date().toISOString();
  const updated: AppointmentDoc = {
    ...existing,
    convertedLeadId: cleanLeadId,
    updatedAt: now,
  };
  ws.appointments = ws.appointments.map((a) => (a.id === id ? updated : a));

  const leadIdx = ws.leads.findIndex((l) => l.id === cleanLeadId);
  if (leadIdx !== -1) {
    const lead = ws.leads[leadIdx];
    const hasExplicitAttribution =
      lead.attribution && lead.attribution.sourceCategory !== 'unknown';
    const nextAttribution: LeadAttribution = hasExplicitAttribution
      ? lead.attribution!
      : existing.attribution && existing.attribution.sourceCategory !== 'unknown'
        ? existing.attribution
        : {
            sourceCategory: 'consultation',
            landingPage: '/book-appointment/',
          };
    ws.leads[leadIdx] = {
      ...lead,
      attribution: nextAttribution,
      activityLog: pushLeadActivity(
        lead.activityLog,
        makeLeadActivity(
          actorLabel,
          'appointment_converted',
          `Converted from consultation booking ${existing.bookingRef} (${existing.date} ${existing.time})`
        )
      ),
      updatedAt: now,
    };
  }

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

export function restoreServerPageSeoSnapshot(
  routePath: string,
  previousDoc: PageSeoDoc | null
): PageSeoDoc | null {
  const ws = readWorkspace();
  const cleanRoute = routePath.startsWith('/') ? routePath : `/${routePath}`;
  const normalizedRoute =
    cleanRoute !== '/' && !cleanRoute.endsWith('/') ? `${cleanRoute}/` : cleanRoute;
  const docId = routePathToSeoDocId(normalizedRoute);

  if (!previousDoc) {
    ws.seoPages = ws.seoPages.filter(
      (p) => p.id !== docId && p.routePath !== normalizedRoute
    );
    appendAudit(
      ws,
      'delete',
      'seoPages',
      `Rolled back SEO override for ${normalizedRoute} to built-in default`
    );
    writeWorkspace(ws);
    return null;
  }

  const restored: PageSeoDoc = {
    ...previousDoc,
    id: previousDoc.id || docId,
    routePath: previousDoc.routePath || normalizedRoute,
    updatedAt: new Date().toISOString(),
    updatedBy: 'wpc-owner',
  };
  ws.seoPages = [
    ...ws.seoPages.filter(
      (p) => p.id !== restored.id && p.routePath !== restored.routePath
    ),
    restored,
  ];
  appendAudit(
    ws,
    'update',
    'seoPages',
    `Rolled back SEO metadata for ${restored.routePath} to previous snapshot`
  );
  writeWorkspace(ws);
  return restored;
}

export function restoreServerBlogSnapshot(
  slug: string,
  previousDoc: BlogArticleDoc | null
): BlogArticleDoc | null {
  const ws = readWorkspace();
  const cleanSlug = slugifyDocId(slug, 'uk-guide');

  if (!previousDoc) {
    ws.blogPosts = ws.blogPosts.filter(
      (b) => b.slug !== cleanSlug && b.id !== cleanSlug
    );
    appendAudit(
      ws,
      'delete',
      'blogPosts',
      `Rolled back newly created blog post "/blog/${cleanSlug}/"`
    );
    writeWorkspace(ws);
    return null;
  }

  const restored: BlogArticleDoc = {
    ...previousDoc,
    id: previousDoc.id || cleanSlug,
    slug: previousDoc.slug || cleanSlug,
    updatedAt: new Date().toISOString(),
    updatedBy: 'wpc-owner',
  };
  ws.blogPosts = [
    restored,
    ...ws.blogPosts.filter(
      (b) => b.id !== restored.id && b.slug !== restored.slug
    ),
  ];
  appendAudit(
    ws,
    'update',
    'blogPosts',
    `Rolled back blog post "/blog/${restored.slug}/" to previous snapshot`
  );
  writeWorkspace(ws);
  return restored;
}

export function removeServerFaqsByIds(faqIds: string[]): number {
  if (!Array.isArray(faqIds) || faqIds.length === 0) return 0;
  const idSet = new Set(faqIds.filter((id) => typeof id === 'string' && id.trim().length > 0));
  if (idSet.size === 0) return 0;
  const ws = readWorkspace();
  const beforeCount = ws.faqs.length;
  ws.faqs = ws.faqs.filter((f) => !idSet.has(f.id));
  const removed = beforeCount - ws.faqs.length;
  if (removed > 0) {
    appendAudit(
      ws,
      'delete',
      'faqs',
      `Rolled back ${removed} FAQ item(s) created by an advisor execution`
    );
    writeWorkspace(ws);
  }
  return removed;
}

