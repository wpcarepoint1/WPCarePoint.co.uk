export type AdminRole = 'admin' | 'editor';
export type LeadStatus = 'new' | 'qualified' | 'proposal' | 'won' | 'archived';
export type AppointmentStatus = 'confirmed' | 'completed' | 'cancelled' | 'rescheduled';
export type BookingChannel = 'Google Meet Video Call' | 'Written Scoping Reply';

export const APPOINTMENT_STATUSES: readonly AppointmentStatus[] = [
  'confirmed',
  'rescheduled',
  'completed',
  'cancelled',
] as const;

export const APPOINTMENT_STATUS_META: Record<
  AppointmentStatus,
  { label: string; badgeClass: string }
> = {
  confirmed: {
    label: 'Confirmed',
    badgeClass: 'bg-[#e6f5fa] text-[#005f80] border-[#b4dfee]',
  },
  rescheduled: {
    label: 'Rescheduled',
    badgeClass: 'bg-[#fef6e4] text-[#8a5300] border-[#f6dc9c]',
  },
  completed: {
    label: 'Completed',
    badgeClass: 'bg-[#e7f7ef] text-[#0d653b] border-[#b3e4cc]',
  },
  cancelled: {
    label: 'Cancelled',
    badgeClass: 'bg-[#f1f4f6] text-[#57626c] border-[#d5dfe5]',
  },
};

export const LEAD_STATUSES: readonly LeadStatus[] = [
  'new',
  'qualified',
  'proposal',
  'won',
  'archived',
] as const;

export const LEAD_STATUS_META: Record<
  LeadStatus,
  { label: string; badgeClass: string }
> = {
  new: {
    label: 'New',
    badgeClass: 'bg-[#e6f5fa] text-[#005f80] border-[#b4dfee]',
  },
  qualified: {
    label: 'Qualified',
    badgeClass: 'bg-[#e8f0fe] text-[#1a4b99] border-[#bdd2fb]',
  },
  proposal: {
    label: 'Proposal',
    badgeClass: 'bg-[#fef6e4] text-[#8a5300] border-[#f6dc9c]',
  },
  won: {
    label: 'Won',
    badgeClass: 'bg-[#e7f7ef] text-[#0d653b] border-[#b3e4cc]',
  },
  archived: {
    label: 'Archived',
    badgeClass: 'bg-[#f1f4f6] text-[#57626c] border-[#d5dfe5]',
  },
};

export type LeadPriority = 'high' | 'medium' | 'low';

export const LEAD_PRIORITIES: readonly LeadPriority[] = ['high', 'medium', 'low'] as const;

export const LEAD_PRIORITY_META: Record<
  LeadPriority,
  { label: string; badgeClass: string }
> = {
  high: {
    label: 'High',
    badgeClass: 'bg-[#fef2f2] text-[#b91c1c] border-[#fecaca]',
  },
  medium: {
    label: 'Medium',
    badgeClass: 'bg-[#fef6e4] text-[#8a5300] border-[#f6dc9c]',
  },
  low: {
    label: 'Low',
    badgeClass: 'bg-[#f1f4f6] text-[#57626c] border-[#d5dfe5]',
  },
};

export type LeadSourceCategory =
  | 'organic_search'
  | 'direct'
  | 'referral'
  | 'campaign'
  | 'contact_form'
  | 'consultation'
  | 'unknown';

export const LEAD_SOURCE_CATEGORIES: readonly LeadSourceCategory[] = [
  'organic_search',
  'direct',
  'referral',
  'campaign',
  'contact_form',
  'consultation',
  'unknown',
] as const;

export const LEAD_SOURCE_LABELS: Record<LeadSourceCategory, string> = {
  organic_search: 'Organic Search',
  direct: 'Direct Visit',
  referral: 'Referral Traffic',
  campaign: 'Campaign Traffic',
  contact_form: 'Contact Form',
  consultation: 'Consultation Request',
  unknown: 'Unknown (Not Recorded)',
};

export type FollowUpStatus = 'scheduled' | 'completed' | 'missed' | 'cancelled';

export interface LeadAttribution {
  sourceCategory: LeadSourceCategory;
  landingPage?: string;
  referrer?: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  utmTerm?: string;
  utmContent?: string;
}

export interface LeadFollowUpRecord {
  id: string;
  scheduledAtIso: string;
  status: FollowUpStatus;
  channel: 'email' | 'call' | 'meeting' | 'note';
  summary: string;
  createdAtIso: string;
  completedAtIso?: string;
  createdBy: string;
}

export interface LeadActivityEvent {
  id: string;
  timestampIso: string;
  actor: string;
  type:
    | 'created'
    | 'updated'
    | 'status_changed'
    | 'priority_changed'
    | 'note_added'
    | 'followup_scheduled'
    | 'followup_updated'
    | 'attribution_updated'
    | 'appointment_converted';
  summary: string;
}

export interface SiteSettingsDoc {
  name: string;
  positioning: string;
  heroHeadline: string;
  tagline: string;
  email: string;
  address: string;
  channelNote: string;
  announcementEnabled: boolean;
  announcementText: string;
  announcementHref: string;
  fiverrProfileUrl: string;
  fiverrPortfolioUrl: string;
  updatedAt: string;
  updatedBy: string;
}

export interface ServiceTrackDoc {
  id: string;
  index: string;
  title: string;
  subtitle: string;
  description: string;
  standards: string;
  deliverables: string[];
  routePath: string;
  anchorId: string;
  visible: boolean;
  sortOrder: number;
  updatedAt: string;
  updatedBy: string;
}

export interface CarePlanDoc {
  id: string;
  name: string;
  audience: string;
  pricingLabel: string;
  summary: string;
  highlights: string[];
  highlighted: boolean;
  visible: boolean;
  sortOrder: number;
  updatedAt: string;
  updatedBy: string;
}

export interface FaqItemDoc {
  id: string;
  question: string;
  answer: string;
  category: string;
  visible: boolean;
  sortOrder: number;
  updatedAt: string;
  updatedBy: string;
}

export interface PortfolioItemDoc {
  id: string;
  eyebrow: string;
  scope: string;
  title: string;
  summary: string;
  serviceTracks: string[];
  externalLabel: string;
  externalUrl: string;
  imageUrl: string;
  imageAlt: string;
  visible: boolean;
  sortOrder: number;
  updatedAt: string;
  updatedBy: string;
}

export interface ClientLeadDoc {
  id: string;
  clientName: string;
  clientEmail: string;
  company: string;
  serviceInterest: string;
  budgetGbp: string;
  status: LeadStatus;
  priority?: LeadPriority;
  followUpDate?: string;
  followUpStatus?: FollowUpStatus;
  nextAction?: string;
  source?: string;
  attribution?: LeadAttribution;
  followUps?: LeadFollowUpRecord[];
  activityLog?: LeadActivityEvent[];
  notes: string;
  createdAt: string;
  updatedAt: string;
  ownerUid: string;
}

export type BlogArticleStatus = 'draft' | 'published' | 'archived';

export interface PageSeoDoc {
  id: string;
  routePath: string;
  pageLabel: string;
  metaTitle: string;
  metaDescription: string;
  ogTitle: string;
  ogDescription: string;
  robotsIndex: boolean;
  schemaType: string;
  canonicalUrl?: string;
  internalLinks?: Array<{ anchorText: string; targetPath: string }>;
  contentOptimizationNote?: string;
  appliedProposalId?: string;
  updatedAt: string;
  updatedBy: string;
}

export interface BlogArticleDoc {
  id: string;
  slug: string;
  title: string;
  metaTitle: string;
  description: string;
  excerpt?: string;
  summaryAnswer: string;
  category: string;
  tags?: string[];
  featuredImageUrl?: string;
  featuredImageAlt?: string;
  canonicalUrl?: string;
  ogTitle?: string;
  ogDescription?: string;
  datePublished: string;
  dateModified: string;
  readingTime: string;
  author: string;
  relatedServicePath: string;
  relatedServiceLabel: string;
  companionPostPath: string;
  companionPostLabel: string;
  bodyMarkdown: string;
  status: BlogArticleStatus;
  isBuiltInOverride: boolean;
  revision?: number;
  createdAt?: string;
  publishedAt?: string | null;
  archivedAt?: string | null;
  updatedAt: string;
  updatedBy: string;
}

export interface CareBotConfigDoc {
  enabled: boolean;
  launcherLabel: string;
  launcherSubLabel: string;
  welcomeMessage: string;
  quickPrompts: string[];
  customNotes: string;
  updatedAt: string;
  updatedBy: string;
}

export interface BookingScheduleDoc {
  enabled: boolean;
  timezone: 'Europe/London';
  workingDays: number[];
  timeSlots: string[];
  blockedDates: string[];
  leadDaysAhead: number;
  noticeText: string;
  updatedAt: string;
  updatedBy: string;
}

export interface AppointmentSlotDoc {
  id: string;
  slotKey: string;
  date: string;
  time: string;
  status: 'booked' | 'blocked';
  appointmentId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AppointmentDoc {
  id: string;
  bookingRef: string;
  slotKey: string;
  date: string;
  time: string;
  durationMinutes: number;
  timezone: 'Europe/London';
  consultationType: string;
  meetingChannel: BookingChannel;
  clientName: string;
  clientEmail: string;
  company: string;
  websiteUrl: string;
  serviceInterest: string;
  notes: string;
  status: AppointmentStatus;
  adminNotes?: string;
  convertedLeadId?: string;
  attribution?: LeadAttribution;
  createdAt: string;
  updatedAt: string;
}

export interface AdminUserDoc {
  id: string; // Firebase Auth UID
  email: string;
  displayName: string;
  role: AdminRole;
  addedAt: string;
  addedBy: string;
}

export interface AuditLogDoc {
  id: string;
  action: string;
  entity: string;
  summary: string;
  actorUid: string;
  actorEmail: string;
  createdAt: string;
}

export const BLUEPRINT_LIMITS = {
  siteSettings: {
    name: 80,
    positioning: 160,
    heroHeadline: 180,
    tagline: 200,
    email: 120,
    address: 240,
    channelNote: 240,
    announcementText: 200,
    announcementHref: 200,
    fiverrProfileUrl: 240,
    fiverrPortfolioUrl: 240,
  },
  service: {
    index: 10,
    title: 120,
    subtitle: 180,
    description: 1000,
    standards: 240,
    maxDeliverables: 12,
    routePath: 120,
    anchorId: 80,
  },
  carePlan: {
    name: 80,
    audience: 180,
    pricingLabel: 80,
    summary: 600,
    maxHighlights: 12,
  },
  faq: {
    question: 260,
    answer: 1600,
    category: 60,
  },
  portfolio: {
    eyebrow: 80,
    scope: 120,
    title: 140,
    summary: 800,
    maxTracks: 10,
    externalLabel: 80,
    externalUrl: 300,
    imageUrl: 300,
    imageAlt: 240,
  },
  lead: {
    clientName: 120,
    clientEmail: 160,
    company: 140,
    serviceInterest: 120,
    budgetGbp: 60,
    followUpDate: 20,
    nextAction: 200,
    source: 80,
    landingPage: 200,
    referrer: 240,
    utm: 100,
    notes: 2000,
  },
  pageSeo: {
    routePath: 160,
    pageLabel: 120,
    metaTitle: 120,
    metaDescription: 260,
    ogTitle: 120,
    ogDescription: 260,
    schemaType: 80,
  },
  blogArticle: {
    slug: 100,
    title: 160,
    metaTitle: 120,
    description: 260,
    excerpt: 360,
    summaryAnswer: 600,
    category: 80,
    maxTags: 12,
    tag: 40,
    featuredImageUrl: 500,
    featuredImageAlt: 220,
    canonicalUrl: 300,
    ogTitle: 120,
    ogDescription: 260,
    date: 20,
    readingTime: 40,
    author: 100,
    relatedServicePath: 160,
    relatedServiceLabel: 100,
    companionPostPath: 160,
    companionPostLabel: 120,
    bodyMarkdown: 32000,
  },
  carebot: {
    launcherLabel: 40,
    launcherSubLabel: 40,
    welcomeMessage: 800,
    maxPrompts: 8,
    customNotes: 3000,
  },
  adminUser: {
    email: 160,
    displayName: 120,
  },
  audit: {
    action: 80,
    entity: 80,
    summary: 300,
  },
  bookingSchedule: {
    maxTimeSlots: 16,
    maxBlockedDates: 120,
    noticeText: 300,
  },
  appointment: {
    bookingRef: 32,
    consultationType: 120,
    clientName: 120,
    clientEmail: 160,
    company: 140,
    websiteUrl: 300,
    serviceInterest: 120,
    notes: 2000,
    adminNotes: 2000,
  },
} as const;

export function trimTo(value: string, max: number): string {
  return value.trim().slice(0, max);
}

export function cleanStringList(
  items: string[],
  maxItems: number,
  maxItemLen = 180
): string[] {
  return items
    .map((s) => s.trim().slice(0, maxItemLen))
    .filter((s) => s.length > 0)
    .slice(0, maxItems);
}

export function isValidEmail(value: string): boolean {
  const trimmed = value.trim();
  return (
    trimmed.length >= 5 &&
    trimmed.length <= 160 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)
  );
}

export function isSafeHttpUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isSafeRelativeOrHttpUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('/') || trimmed.startsWith('#') || trimmed.startsWith('mailto:')) {
    return !trimmed.startsWith('//');
  }
  return isSafeHttpUrl(trimmed);
}

export function slugifyDocId(input: string, fallbackPrefix = 'item'): string {
  const cleaned = input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  if (cleaned.length >= 2) return cleaned;
  return `${fallbackPrefix}-${Date.now().toString(36)}`;
}

export function serializeBlogArticleMarkdown(article: {
  title: string;
  metaTitle: string;
  slug: string;
  description: string;
  summaryAnswer?: string;
  category: string;
  datePublished: string;
  dateModified: string;
  readingTime: string;
  author: string;
  relatedServicePath: string;
  relatedServiceLabel: string;
  companionPostPath?: string;
  companionPostLabel?: string;
  bodyMarkdown: string;
}): string {
  const esc = (v: string) => v.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\r?\n/g, ' ').trim();
  const lines = [
    '---',
    `title: "${esc(article.title)}"`,
    `metaTitle: "${esc(article.metaTitle)}"`,
    `slug: "${esc(article.slug)}"`,
    `description: "${esc(article.description)}"`,
  ];
  if (article.summaryAnswer?.trim()) {
    lines.push(`summaryAnswer: "${esc(article.summaryAnswer)}"`);
  }
  lines.push(
    `category: "${esc(article.category)}"`,
    `datePublished: "${esc(article.datePublished)}"`,
    `dateModified: "${esc(article.dateModified)}"`,
    `readingTime: "${esc(article.readingTime)}"`,
    `author: "${esc(article.author)}"`,
    `relatedServicePath: "${esc(article.relatedServicePath)}"`,
    `relatedServiceLabel: "${esc(article.relatedServiceLabel)}"`
  );
  if (article.companionPostPath?.trim()) {
    lines.push(`companionPostPath: "${esc(article.companionPostPath)}"`);
  }
  if (article.companionPostLabel?.trim()) {
    lines.push(`companionPostLabel: "${esc(article.companionPostLabel)}"`);
  }
  lines.push('---', '', article.bodyMarkdown.trim(), '');
  return lines.join('\n');
}

