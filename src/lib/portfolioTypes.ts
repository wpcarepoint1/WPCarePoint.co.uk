export type PortfolioCategory =
  | 'Website Development'
  | 'WordPress'
  | 'eCommerce'
  | 'Custom Development'
  | 'Website Redesign'
  | 'Bug Fixes & Technical Improvements'
  | 'Speed & SEO'
  | 'Business Solutions';

export const PORTFOLIO_CATEGORIES: readonly PortfolioCategory[] = [
  'Website Development',
  'WordPress',
  'eCommerce',
  'Custom Development',
  'Website Redesign',
  'Bug Fixes & Technical Improvements',
  'Speed & SEO',
  'Business Solutions',
] as const;

export const PORTFOLIO_SERVICE_OPTIONS: ReadonlyArray<{ route: string; label: string }> = [
  { route: '/services/website-development/', label: 'Website Design & Development' },
  { route: '/services/ecommerce-development/', label: 'eCommerce & WooCommerce' },
  { route: '/services/ai-business-automation/', label: 'AI & Business Automation' },
  { route: '/services/website-care-support/', label: 'Website Care & Support' },
  { route: '/services/ai-search-optimisation/', label: 'SEO & AI Search' },
  { route: '/wordpress-speed-optimisation/', label: 'WordPress Speed Optimisation' },
  { route: '/services/search-engine-optimisation/', label: 'Technical SEO' },
  { route: '/services/custom-web-solutions-integrations/', label: 'Custom Integrations' },
  { route: '/services/ai-powered-website-development/', label: 'AI-Powered Websites' },
  { route: '/services/branding-brand-identity/', label: 'Branding & Identity' },
  { route: '/services/digital-marketing-online-growth/', label: 'Digital Growth' },
  { route: '/services/cybersecurity-website-protection/', label: 'Website Security' },
  { route: '/services/booking-appointment-systems/', label: 'Booking Systems' },
  { route: '/services/ai-chatbot-development/', label: 'AI Chatbots' },
  { route: '/services/custom-software-development/', label: 'Custom Software' },
  { route: '/services/erp-business-management-systems/', label: 'ERP & Business Systems' },
  { route: '/services/mobile-app-development/', label: 'Mobile Apps' },
  { route: '/industries/healthcare-solutions/', label: 'Healthcare Solutions' },
];

export const ALLOWED_PORTFOLIO_SERVICE_ROUTES = new Set<string>(
  PORTFOLIO_SERVICE_OPTIONS.map((o) => o.route)
);

export const PORTFOLIO_SERVICE_LABEL_BY_ROUTE: Record<string, string> =
  PORTFOLIO_SERVICE_OPTIONS.reduce<Record<string, string>>((acc, opt) => {
    acc[opt.route] = opt.label;
    return acc;
  }, {});

export const PORTFOLIO_WORKSPACE_SCHEMA_VERSION = 'wpcarepoint-portfolio-workspace/v2' as const;
export const PORTFOLIO_PROJECT_SCHEMA_VERSION = 'wpcarepoint-portfolio-project/v2' as const;
export const PORTFOLIO_BACKUP_SCHEMA_VERSION = 'wpcarepoint-portfolio-backup/v1' as const;
export const PORTFOLIO_PUBLIC_SNAPSHOT_SCHEMA_VERSION = 'wpcarepoint-portfolio-public/v1' as const;

export type PortfolioVerificationStatus =
  | 'verified'
  | 'partially_verified'
  | 'awaiting_approval'
  | 'not_publishable';

export const PORTFOLIO_VERIFICATION_STATUSES: readonly PortfolioVerificationStatus[] = [
  'verified',
  'partially_verified',
  'awaiting_approval',
  'not_publishable',
] as const;

export const PORTFOLIO_VERIFICATION_META: Record<
  PortfolioVerificationStatus,
  { label: string; badgeClass: string; description: string }
> = {
  verified: {
    label: 'Verified',
    badgeClass: 'bg-[#e7f7ef] text-[#0d653b] border-[#b3e4cc]',
    description: 'Evidence, attribution, and technical details checked and confirmed.',
  },
  partially_verified: {
    label: 'Partially Verified',
    badgeClass: 'bg-[#fef6e4] text-[#8a5300] border-[#f6dc9c]',
    description: 'Some details confirmed; missing evidence or imagery must be resolved.',
  },
  awaiting_approval: {
    label: 'Awaiting Approval',
    badgeClass: 'bg-[#e6f5fa] text-[#005f80] border-[#b4dfee]',
    description: 'Awaiting owner review or client permission before publication.',
  },
  not_publishable: {
    label: 'Not Publishable',
    badgeClass: 'bg-[#fef2f2] text-[#b91c1c] border-[#fecaca]',
    description: 'Excluded due to missing evidence, confidentiality, or declined permission.',
  },
};

export type PortfolioPermissionStatus =
  | 'approved'
  | 'anonymous_approved'
  | 'pending'
  | 'declined';

export const PORTFOLIO_PERMISSION_META: Record<
  PortfolioPermissionStatus,
  { label: string; badgeClass: string }
> = {
  approved: {
    label: 'Permission Confirmed',
    badgeClass: 'bg-[#e7f7ef] text-[#0d653b] border-[#b3e4cc]',
  },
  anonymous_approved: {
    label: 'Anonymous Display Approved',
    badgeClass: 'bg-[#e6f5fa] text-[#005f80] border-[#b4dfee]',
  },
  pending: {
    label: 'Permission Pending',
    badgeClass: 'bg-[#fef6e4] text-[#8a5300] border-[#f6dc9c]',
  },
  declined: {
    label: 'Permission Declined',
    badgeClass: 'bg-[#fef2f2] text-[#b91c1c] border-[#fecaca]',
  },
};

export type PortfolioPublicationStatus = 'draft' | 'published' | 'archived';

export type PortfolioAttributionType =
  | 'wpcarepoint_direct'
  | 'founder_led_freelance'
  | 'partner_white_label';

export const PORTFOLIO_ATTRIBUTION_LABELS: Record<PortfolioAttributionType, string> = {
  wpcarepoint_direct: 'WPCarePoint Direct Engagement',
  founder_led_freelance: 'Founder-Led Freelance Engagement (via Fiverr @hdhiren)',
  partner_white_label: 'Agency Partner / White-Label Delivery',
};

export type PortfolioSourceType =
  | 'fiverr'
  | 'direct_client'
  | 'agency_partner'
  | 'internal';

export const PORTFOLIO_SOURCE_LABELS: Record<PortfolioSourceType, string> = {
  fiverr: 'Fiverr (@hdhiren)',
  direct_client: 'Direct Client Contract',
  agency_partner: 'UK Agency Partner',
  internal: 'Internal Engineering',
};

export type PortfolioStorageMode =
  | 'durable_connected'
  | 'repository_backed'
  | 'local_dev_cache'
  | 'unconfigured';

export interface PortfolioStorageStatus {
  mode: PortfolioStorageMode;
  label: string;
  engine: string;
  durable: boolean;
  durableInProduction: boolean;
  writable: boolean;
  workspacePath: string;
  mediaPath: string;
  publicSnapshotPath: string;
  note: string;
  missingDependencies: string[];
}

export type PortfolioActivityAction =
  | 'created'
  | 'updated'
  | 'status_changed'
  | 'published'
  | 'unpublished'
  | 'archived'
  | 'rereview_triggered'
  | 'deleted'
  | 'backup_exported'
  | 'backup_restored'
  | 'bulk_imported'
  | 'candidate_saved'
  | 'candidate_deleted'
  | 'media_uploaded'
  | 'media_replaced'
  | 'media_deleted'
  | 'featured_updated'
  | 'public_snapshot_synced';

export interface PortfolioActivityEntry {
  id: string;
  timestamp: string;
  actor: string;
  action: PortfolioActivityAction;
  entityType: 'project' | 'candidate' | 'media' | 'backup' | 'workspace';
  entityId: string;
  summary: string;
}

export interface PortfolioGalleryImage {
  url: string;
  alt: string;
  caption?: string;
  kind?: 'standard' | 'before' | 'after';
}

export interface PortfolioCaseStudyDoc {
  schemaVersion?: typeof PORTFOLIO_PROJECT_SCHEMA_VERSION;
  id: string;
  slug: string;
  title: string;
  isAnonymousTitle: boolean;
  category: PortfolioCategory;
  relatedServiceRoutes: string[];
  technologies: string[];
  summary: string;
  overview: string;
  fullDescription?: string;
  clientIndustry: string;
  background: string;
  requirements: string[];
  challenges: string;
  solution: string;
  deliveredFunctionality: string[];
  verifiedOutcomes: string[];
  featuredImageUrl: string;
  featuredImageAlt: string;
  gallery: PortfolioGalleryImage[];
  externalUrl: string;
  sourceType: PortfolioSourceType;
  sourceUrl: string;
  attributionType: PortfolioAttributionType;
  evidenceSummary: string;
  missingInformation: string;
  evidenceStatus: PortfolioVerificationStatus;
  permissionStatus: PortfolioPermissionStatus;
  reviewerNotes: string;
  seoTitle: string;
  seoDescription: string;
  status: PortfolioPublicationStatus;
  publicationApproved: boolean;
  featuredOnHome: boolean;
  featuredOrder?: number;
  relatedProjectSlugs: string[];
  sortOrder: number;
  lastMaterialChangeAt?: string;
  activityHistory?: PortfolioActivityEntry[];
  createdAt: string;
  updatedAt: string;
  updatedBy: string;
}

/**
 * Public-facing sanitised projection. Never exposes private reviewer notes,
 * missing evidence logs, internal IDs, or private source metadata.
 */
export interface PublicPortfolioCaseStudy {
  slug: string;
  title: string;
  isAnonymousTitle: boolean;
  category: PortfolioCategory;
  relatedServiceRoutes: string[];
  technologies: string[];
  summary: string;
  overview: string;
  clientIndustry: string;
  background: string;
  requirements: string[];
  challenges: string;
  solution: string;
  deliveredFunctionality: string[];
  verifiedOutcomes: string[];
  featuredImageUrl: string;
  featuredImageAlt: string;
  gallery: PortfolioGalleryImage[];
  externalUrl: string;
  sourceType: PortfolioSourceType;
  attributionType: PortfolioAttributionType;
  seoTitle: string;
  seoDescription: string;
  featuredOnHome: boolean;
  featuredOrder?: number;
  relatedProjectSlugs: string[];
  sortOrder: number;
  updatedAt: string;
}

export interface PortfolioImportCandidate {
  id: string;
  sourceUrl: string;
  sourceDescription: string;
  title: string;
  category: PortfolioCategory;
  relatedServiceRoutes?: string[];
  technologies?: string[];
  publicProjectUrl?: string;
  screenshotNotes?: string;
  workDelivered?: string;
  technicalChallenge?: string;
  implementedSolution?: string;
  availableEvidence: string;
  missingInformation: string;
  attributionType: PortfolioAttributionType;
  permissionStatus: PortfolioPermissionStatus;
  verificationStatus: PortfolioVerificationStatus;
  publicationStatus: 'not_imported' | 'draft_created' | 'published' | 'excluded';
  reviewerNotes: string;
  linkedProjectId?: string;
  updatedAt: string;
}

export interface PortfolioAssetManifestEntry {
  filename: string;
  url: string;
  mimeType: string;
  sizeBytes: number;
  sha256: string;
  uploadedAt: string;
  existsOnDisk: boolean;
  referencedByProjectIds: string[];
  referencedBySlugs: string[];
  referencedByPublished: boolean;
  isDuplicateHash: boolean;
  duplicateOfFilename?: string;
}

export interface PortfolioMediaBlobEntry {
  filename: string;
  mimeType: string;
  sha256: string;
  sizeBytes: number;
  base64: string;
}

export interface PortfolioBackupPayload {
  schemaVersion: typeof PORTFOLIO_BACKUP_SCHEMA_VERSION;
  exportedAt: string;
  sourceMode: PortfolioStorageMode;
  includesPrivateData: boolean;
  projects: PortfolioCaseStudyDoc[];
  candidates: PortfolioImportCandidate[];
  activityLog: PortfolioActivityEntry[];
  assetManifest: PortfolioAssetManifestEntry[];
  mediaBlobs?: PortfolioMediaBlobEntry[];
  integrity: {
    algorithm: 'sha256';
    projectCount: number;
    candidateCount: number;
    assetCount: number;
    mediaBlobCount: number;
    sha256: string;
  };
}

export const PORTFOLIO_ALLOWED_PROJECT_KEYS = new Set<string>([
  'schemaVersion',
  'id',
  'slug',
  'title',
  'isAnonymousTitle',
  'category',
  'relatedServiceRoutes',
  'technologies',
  'summary',
  'overview',
  'fullDescription',
  'clientIndustry',
  'background',
  'requirements',
  'challenges',
  'solution',
  'deliveredFunctionality',
  'verifiedOutcomes',
  'featuredImageUrl',
  'featuredImageAlt',
  'gallery',
  'externalUrl',
  'sourceType',
  'sourceUrl',
  'attributionType',
  'evidenceSummary',
  'missingInformation',
  'evidenceStatus',
  'permissionStatus',
  'reviewerNotes',
  'seoTitle',
  'seoDescription',
  'status',
  'publicationApproved',
  'featuredOnHome',
  'featuredOrder',
  'relatedProjectSlugs',
  'sortOrder',
  'lastMaterialChangeAt',
  'activityHistory',
  'createdAt',
  'updatedAt',
  'updatedBy',
  'confirmReReview',
]);

export const PORTFOLIO_PAGE_SEO = {
  routePath: '/portfolio/',
  canonicalUrl: 'https://wpcarepoint.co.uk/portfolio/',
  metaTitle: 'Website Development Portfolio & Project Case Studies | WPCarePoint',
  metaDescription:
    'Explore verified WordPress, WooCommerce, React, website redesign & custom development case studies from WPCarePoint UK. View work and book a consultation.',
  eyebrow: 'Verified Delivery Portfolio · WPCarePoint UK',
  headline: 'Our Work: Websites, eCommerce & Digital Solutions',
  description:
    'Genuine website, eCommerce, and technical delivery projects published strictly after verification and client permission approval.',
} as const;

export const SAFE_PORTFOLIO_SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function sanitizePortfolioSlug(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

export function isSafeHttpUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isSafePortfolioImageUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  if (
    (trimmed.startsWith('/api/media/portfolio/') ||
      trimmed.startsWith('/portfolio-media/')) &&
    !trimmed.includes('..')
  ) {
    return true;
  }
  if (
    (trimmed.startsWith('/src/assets/') || trimmed.startsWith('/assets/')) &&
    !trimmed.includes('..')
  ) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return false;
    // Block permanent hotlinking to Fiverr CDN assets
    const host = parsed.hostname.toLowerCase();
    if (host.endsWith('fiverr.com') || host.endsWith('fiverrcdn.com')) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export function extractLocalPortfolioMediaFilename(url: string): string | null {
  const trimmed = url.trim().toLowerCase();
  if (trimmed.startsWith('/api/media/portfolio/')) {
    const file = trimmed.slice('/api/media/portfolio/'.length).split('?')[0];
    return file && !file.includes('/') && !file.includes('..') ? file : null;
  }
  if (trimmed.startsWith('/portfolio-media/')) {
    const file = trimmed.slice('/portfolio-media/'.length).split('?')[0];
    return file && !file.includes('/') && !file.includes('..') ? file : null;
  }
  return null;
}

export function getPortfolioPublicationBlockers(
  project: Partial<PortfolioCaseStudyDoc>
): string[] {
  const blockers: string[] = [];
  if (!project.title?.trim()) blockers.push('Approved project title is required.');
  if (!project.slug?.trim() || !SAFE_PORTFOLIO_SLUG_RE.test(project.slug.trim())) {
    blockers.push('Valid lowercase URL slug is required.');
  }
  if (!project.category || !PORTFOLIO_CATEGORIES.includes(project.category)) {
    blockers.push('Valid project category is required.');
  }
  if (!project.summary?.trim()) blockers.push('Short project summary is required.');
  if (!project.overview?.trim() && !project.fullDescription?.trim()) {
    blockers.push('Project overview is required.');
  }
  if (!project.solution?.trim()) blockers.push('Implemented solution description is required.');
  if (!project.featuredImageUrl?.trim()) {
    blockers.push('Genuine approved featured image is required.');
  } else if (!isSafePortfolioImageUrl(project.featuredImageUrl)) {
    blockers.push(
      'Featured image URL must be a local uploaded asset or approved HTTPS URL (Fiverr hotlinking is blocked).'
    );
  }
  if (!project.featuredImageAlt?.trim()) {
    blockers.push('Descriptive alt text for the featured image is required.');
  }
  if (project.externalUrl?.trim() && !isSafeHttpUrl(project.externalUrl)) {
    blockers.push('External project URL must use http:// or https://.');
  }
  if (project.evidenceStatus !== 'verified') {
    blockers.push('Verification status must be set to Verified.');
  }
  if (
    project.permissionStatus !== 'approved' &&
    project.permissionStatus !== 'anonymous_approved'
  ) {
    blockers.push('Client permission must be Confirmed or Anonymous Display Approved.');
  }
  if (!project.publicationApproved) {
    blockers.push('Publication approval checkbox must be confirmed.');
  }
  return blockers;
}

export function isPortfolioProjectPublic(doc: PortfolioCaseStudyDoc): boolean {
  return doc.status === 'published' && getPortfolioPublicationBlockers(doc).length === 0;
}

/**
 * Checks whether updating a previously published project changed material
 * verification, attribution, source, or permission details that require re-review.
 */
export function didMaterialVerificationChange(
  previous: PortfolioCaseStudyDoc,
  next: Partial<PortfolioCaseStudyDoc>
): string[] {
  const reasons: string[] = [];
  if (
    typeof next.attributionType === 'string' &&
    next.attributionType !== previous.attributionType
  ) {
    reasons.push('attribution type');
  }
  if (
    typeof next.permissionStatus === 'string' &&
    next.permissionStatus !== previous.permissionStatus
  ) {
    reasons.push('client permission status');
  }
  if (
    typeof next.sourceType === 'string' &&
    next.sourceType !== previous.sourceType
  ) {
    reasons.push('project source type');
  }
  if (
    typeof next.sourceUrl === 'string' &&
    next.sourceUrl.trim() !== (previous.sourceUrl || '').trim()
  ) {
    reasons.push('source URL');
  }
  if (
    typeof next.evidenceSummary === 'string' &&
    next.evidenceSummary.trim() !== (previous.evidenceSummary || '').trim()
  ) {
    reasons.push('evidence summary');
  }
  if (
    Array.isArray(next.verifiedOutcomes) &&
    JSON.stringify(next.verifiedOutcomes.map((s) => s.trim()).filter(Boolean)) !==
      JSON.stringify((previous.verifiedOutcomes || []).map((s) => s.trim()).filter(Boolean))
  ) {
    reasons.push('verified outcomes');
  }
  return reasons;
}

export function getCandidateAuditCompletion(cand: PortfolioImportCandidate): {
  completed: number;
  total: number;
  percent: number;
  missing: string[];
} {
  const checks: Array<{ label: string; ok: boolean }> = [
    { label: 'Project title or anonymous title', ok: Boolean(cand.title?.trim()) },
    { label: 'Original source', ok: Boolean(cand.sourceUrl?.trim() || cand.sourceDescription?.trim()) },
    { label: 'Category', ok: Boolean(cand.category && PORTFOLIO_CATEGORIES.includes(cand.category)) },
    { label: 'Relevant service link', ok: Boolean(cand.relatedServiceRoutes && cand.relatedServiceRoutes.length > 0) },
    { label: 'Actual platform / technology', ok: Boolean(cand.technologies && cand.technologies.length > 0) },
    { label: 'Screenshot notes or asset', ok: Boolean(cand.screenshotNotes?.trim()) },
    { label: 'Work delivered description', ok: Boolean(cand.workDelivered?.trim()) },
    { label: 'Technical challenge', ok: Boolean(cand.technicalChallenge?.trim()) },
    { label: 'Implemented solution', ok: Boolean(cand.implementedSolution?.trim()) },
    { label: 'Evidence of delivery', ok: Boolean(cand.availableEvidence?.trim() && !cand.availableEvidence.toLowerCase().startsWith('none added')) },
    { label: 'Attribution type', ok: Boolean(cand.attributionType) },
    {
      label: 'Client permission confirmed/anonymous',
      ok: cand.permissionStatus === 'approved' || cand.permissionStatus === 'anonymous_approved',
    },
  ];
  const completed = checks.filter((c) => c.ok).length;
  const total = checks.length;
  return {
    completed,
    total,
    percent: Math.round((completed / total) * 100),
    missing: checks.filter((c) => !c.ok).map((c) => c.label),
  };
}

export type PortfolioAdminFilterView =
  | 'all'
  | 'draft'
  | 'awaiting_evidence'
  | 'awaiting_permission'
  | 'ready_for_review'
  | 'published'
  | 'archived';

export function filterProjectsByAdminView(
  projects: PortfolioCaseStudyDoc[],
  view: PortfolioAdminFilterView
): PortfolioCaseStudyDoc[] {
  switch (view) {
    case 'draft':
      return projects.filter((p) => p.status === 'draft');
    case 'awaiting_evidence':
      return projects.filter(
        (p) => p.status !== 'archived' && p.evidenceStatus !== 'verified'
      );
    case 'awaiting_permission':
      return projects.filter(
        (p) =>
          p.status !== 'archived' &&
          (p.permissionStatus === 'pending' || p.permissionStatus === 'declined')
      );
    case 'ready_for_review':
      return projects.filter((p) => {
        if (p.status !== 'draft') return false;
        const blockersWithoutCheckbox = getPortfolioPublicationBlockers({
          ...p,
          publicationApproved: true,
        });
        return blockersWithoutCheckbox.length === 0;
      });
    case 'published':
      return projects.filter((p) => isPortfolioProjectPublic(p));
    case 'archived':
      return projects.filter((p) => p.status === 'archived');
    case 'all':
    default:
      return projects;
  }
}

export function toPublicPortfolioCaseStudy(
  doc: PortfolioCaseStudyDoc
): PublicPortfolioCaseStudy {
  const effectiveOverview = doc.overview?.trim() || doc.fullDescription?.trim() || '';
  return {
    slug: doc.slug,
    title: doc.title,
    isAnonymousTitle: doc.isAnonymousTitle,
    category: doc.category,
    relatedServiceRoutes: doc.relatedServiceRoutes,
    technologies: doc.technologies,
    summary: doc.summary,
    overview: effectiveOverview,
    clientIndustry: doc.clientIndustry,
    background: doc.background,
    requirements: doc.requirements,
    challenges: doc.challenges,
    solution: doc.solution,
    deliveredFunctionality: doc.deliveredFunctionality,
    verifiedOutcomes: doc.verifiedOutcomes,
    featuredImageUrl: doc.featuredImageUrl,
    featuredImageAlt: doc.featuredImageAlt,
    gallery: doc.gallery,
    externalUrl: isSafeHttpUrl(doc.externalUrl) ? doc.externalUrl : '',
    sourceType: doc.sourceType,
    attributionType: doc.attributionType,
    seoTitle: doc.seoTitle || `${doc.title} | WPCarePoint Portfolio`,
    seoDescription: doc.seoDescription || doc.summary.slice(0, 155),
    featuredOnHome: doc.featuredOnHome,
    ...(typeof doc.featuredOrder === 'number' && Number.isFinite(doc.featuredOrder)
      ? { featuredOrder: doc.featuredOrder }
      : {}),
    relatedProjectSlugs: doc.relatedProjectSlugs,
    sortOrder: doc.sortOrder,
    updatedAt: doc.updatedAt,
  };
}

export function getActivePortfolioCategories(
  projects: PublicPortfolioCaseStudy[]
): PortfolioCategory[] {
  const present = new Set(projects.map((p) => p.category));
  return PORTFOLIO_CATEGORIES.filter((cat) => present.has(cat));
}

export function getActivePortfolioTechnologies(
  projects: PublicPortfolioCaseStudy[]
): Array<{ name: string; count: number }> {
  const counts = new Map<string, { label: string; count: number }>();
  for (const project of projects) {
    const seenInProject = new Set<string>();
    for (const raw of project.technologies || []) {
      const label = raw.trim();
      if (!label) continue;
      const key = label.toLowerCase();
      if (seenInProject.has(key)) continue;
      seenInProject.add(key);
      const existing = counts.get(key);
      if (existing) existing.count += 1;
      else counts.set(key, { label, count: 1 });
    }
  }
  return Array.from(counts.values())
    .map((entry) => ({ name: entry.label, count: entry.count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

export function getActivePortfolioServices(
  projects: PublicPortfolioCaseStudy[]
): Array<{ route: string; label: string; count: number }> {
  const counts = new Map<string, number>();
  for (const project of projects) {
    const uniqueRoutes = new Set(
      (project.relatedServiceRoutes || []).filter((r) => ALLOWED_PORTFOLIO_SERVICE_ROUTES.has(r))
    );
    for (const route of uniqueRoutes) {
      counts.set(route, (counts.get(route) ?? 0) + 1);
    }
  }
  return Array.from(counts.entries())
    .map(([route, count]) => ({
      route,
      label: PORTFOLIO_SERVICE_LABEL_BY_ROUTE[route] || route,
      count,
    }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
}

export interface PortfolioDiscoveryFilters {
  category?: 'all' | PortfolioCategory;
  technology?: string;
  serviceRoute?: string;
  query?: string;
}

export function filterPublishedPortfolioProjects(
  projects: PublicPortfolioCaseStudy[],
  filters: PortfolioDiscoveryFilters
): PublicPortfolioCaseStudy[] {
  const category = filters.category && filters.category !== 'all' ? filters.category : null;
  const techNeedle = (filters.technology || '').trim().toLowerCase();
  const serviceNeedle = (filters.serviceRoute || '').trim().toLowerCase();
  const queryNeedle = (filters.query || '').trim().toLowerCase();

  return projects.filter((project) => {
    if (category && project.category !== category) return false;
    if (
      techNeedle &&
      !(project.technologies || []).some((t) => t.trim().toLowerCase() === techNeedle)
    ) {
      return false;
    }
    if (
      serviceNeedle &&
      !(project.relatedServiceRoutes || []).some((r) => r.trim().toLowerCase() === serviceNeedle)
    ) {
      return false;
    }
    if (queryNeedle) {
      const haystack = [
        project.title,
        project.summary,
        project.overview,
        project.clientIndustry,
        project.category,
        ...(project.technologies || []),
        ...(project.deliveredFunctionality || []),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(queryNeedle)) return false;
    }
    return true;
  });
}

export function getFeaturedHomepageProjects(
  projects: PublicPortfolioCaseStudy[],
  limit = 3
): PublicPortfolioCaseStudy[] {
  return projects
    .filter((p) => p.featuredOnHome)
    .sort((a, b) => {
      const orderA =
        typeof a.featuredOrder === 'number' && Number.isFinite(a.featuredOrder)
          ? a.featuredOrder
          : a.sortOrder;
      const orderB =
        typeof b.featuredOrder === 'number' && Number.isFinite(b.featuredOrder)
          ? b.featuredOrder
          : b.sortOrder;
      if (orderA !== orderB) return orderA - orderB;
      return b.updatedAt.localeCompare(a.updatedAt);
    })
    .slice(0, limit);
}

export function getProjectCompletionChecklist(
  project: Partial<PortfolioCaseStudyDoc>
): {
  completed: number;
  total: number;
  percent: number;
  items: Array<{ id: string; label: string; done: boolean; required: boolean }>;
} {
  const slugOk = Boolean(project.slug?.trim() && SAFE_PORTFOLIO_SLUG_RE.test(project.slug.trim()));
  const imageOk = Boolean(
    project.featuredImageUrl?.trim() &&
      isSafePortfolioImageUrl(project.featuredImageUrl) &&
      project.featuredImageAlt?.trim()
  );
  const galleryOrderedOk =
    !Array.isArray(project.gallery) ||
    project.gallery.length === 0 ||
    project.gallery.every((g) => isSafePortfolioImageUrl(g.url) && Boolean(g.alt?.trim()));
  const permOk =
    project.permissionStatus === 'approved' || project.permissionStatus === 'anonymous_approved';
  const verOk = project.evidenceStatus === 'verified';
  const items = [
    {
      id: 'info',
      label: 'Project information (title, slug & summary)',
      done: Boolean(project.title?.trim() && slugOk && project.summary?.trim()),
      required: true,
    },
    {
      id: 'attribution',
      label: 'Project attribution & source recorded',
      done: Boolean(project.attributionType && project.sourceType),
      required: true,
    },
    {
      id: 'mapping',
      label: 'Category & related service mapping',
      done: Boolean(
        project.category &&
          PORTFOLIO_CATEGORIES.includes(project.category) &&
          Array.isArray(project.relatedServiceRoutes) &&
          project.relatedServiceRoutes.length > 0
      ),
      required: false,
    },
    {
      id: 'technology',
      label: 'Verified platform or technology tags',
      done: Boolean(Array.isArray(project.technologies) && project.technologies.length > 0),
      required: false,
    },
    {
      id: 'description',
      label: 'Project overview / description',
      done: Boolean(project.overview?.trim() || project.fullDescription?.trim()),
      required: true,
    },
    {
      id: 'narrative',
      label: 'Challenge & implemented solution',
      done: Boolean(project.solution?.trim() && project.challenges?.trim()),
      required: true,
    },
    {
      id: 'featured-image',
      label: 'Approved featured screenshot & alt text',
      done: imageOk,
      required: true,
    },
    {
      id: 'gallery',
      label: 'Gallery screenshots ordered with alt text',
      done: Boolean(Array.isArray(project.gallery) && project.gallery.length > 0 && galleryOrderedOk),
      required: false,
    },
    {
      id: 'seo',
      label: 'Custom SEO title & meta description',
      done: Boolean(project.seoTitle?.trim() && project.seoDescription?.trim()),
      required: false,
    },
    {
      id: 'evidence',
      label: 'Evidence verification confirmed',
      done: verOk,
      required: true,
    },
    {
      id: 'permission',
      label: 'Client permission or anonymous display approved',
      done: permOk,
      required: true,
    },
    {
      id: 'preview',
      label: 'Ready for public layout preview',
      done: Boolean(project.title?.trim() && project.summary?.trim() && project.solution?.trim() && imageOk),
      required: false,
    },
    {
      id: 'approval',
      label: 'Final publication approval ticked',
      done: Boolean(project.publicationApproved),
      required: true,
    },
  ];
  const completed = items.filter((item) => item.done).length;
  const total = items.length;
  return {
    completed,
    total,
    percent: Math.round((completed / total) * 100),
    items,
  };
}

export function getRelatedProjectsForService(
  projects: PublicPortfolioCaseStudy[],
  serviceRoutePath: string,
  limit = 4
): PublicPortfolioCaseStudy[] {
  const norm = serviceRoutePath.trim().toLowerCase();
  return projects
    .filter((p) =>
      p.relatedServiceRoutes.some((r) => r.trim().toLowerCase() === norm)
    )
    .sort((a, b) => {
      if (a.featuredOnHome !== b.featuredOnHome) return a.featuredOnHome ? -1 : 1;
      const orderA =
        typeof a.featuredOrder === 'number' && Number.isFinite(a.featuredOrder)
          ? a.featuredOrder
          : a.sortOrder;
      const orderB =
        typeof b.featuredOrder === 'number' && Number.isFinite(b.featuredOrder)
          ? b.featuredOrder
          : b.sortOrder;
      if (orderA !== orderB) return orderA - orderB;
      return b.updatedAt.localeCompare(a.updatedAt);
    })
    .slice(0, limit);
}

/**
 * RFC-4180 CSV parser supporting quoted fields, escaped quotes, and multiline cells.
 */
export function parseCsvRows(csvText: string): Array<Record<string, string>> {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;
  const text = csvText.replace(/^\uFEFF/, '');

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    const next = text[i + 1];
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell.trim());
      cell = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(cell.trim());
      rows.push(row);
      row = [];
      cell = '';
      i += 1;
    } else if (ch === '\n' || ch === '\r') {
      row.push(cell.trim());
      rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell.trim());
    rows.push(row);
  }

  const nonEmptyRows = rows.filter((r) => r.some((c) => c.length > 0));
  if (nonEmptyRows.length < 2) return [];
  const headers = nonEmptyRows[0].map((h) => h.trim());
  return nonEmptyRows.slice(1).map((r) => {
    const record: Record<string, string> = {};
    headers.forEach((h, idx) => {
      if (h) record[h] = r[idx] ?? '';
    });
    return record;
  });
}

export function getPortfolioJsonImportTemplate(): string {
  return JSON.stringify(
    {
      projects: [
        {
          title: 'Example Anonymous UK Storefront Redesign',
          slug: 'example-uk-storefront-redesign',
          isAnonymousTitle: true,
          category: 'eCommerce',
          relatedServiceRoutes: ['/services/ecommerce-development/'],
          technologies: ['WordPress', 'WooCommerce', 'PHP'],
          summary: 'Concise factual summary of work delivered (replace before saving).',
          overview: 'Full verified overview of scope and technical delivery.',
          clientIndustry: 'UK Retail',
          background: 'Context provided by client brief.',
          requirements: ['Responsive product pages', 'Accessible checkout flow'],
          challenges: 'Describe the main technical challenge observed.',
          solution: 'Describe the implemented technical solution.',
          deliveredFunctionality: ['Custom category layout', 'Performance tuning'],
          verifiedOutcomes: [],
          featuredImageUrl: '',
          featuredImageAlt: 'Descriptive alt text for approved local screenshot',
          externalUrl: '',
          sourceType: 'fiverr',
          sourceUrl: '',
          attributionType: 'founder_led_freelance',
          evidenceSummary: 'Record verifiable evidence here (never leave fabricated claims).',
          missingInformation: 'Upload approved screenshot and confirm client permission.',
          evidenceStatus: 'awaiting_approval',
          permissionStatus: 'pending',
          reviewerNotes: 'Imported as draft — review before publishing.',
          seoTitle: 'Example Case Study | WPCarePoint Portfolio',
          seoDescription: 'Short factual description (max 155 characters).',
        },
      ],
    },
    null,
    2
  );
}

export function getPortfolioCsvImportTemplate(): string {
  const headers = [
    'title',
    'slug',
    'isAnonymousTitle',
    'category',
    'relatedServiceRoutes',
    'technologies',
    'summary',
    'overview',
    'clientIndustry',
    'challenges',
    'solution',
    'featuredImageUrl',
    'featuredImageAlt',
    'externalUrl',
    'sourceType',
    'sourceUrl',
    'attributionType',
    'evidenceSummary',
    'missingInformation',
    'evidenceStatus',
    'permissionStatus',
    'reviewerNotes',
  ];
  const sample = [
    'Example Anonymous UK Website Build',
    'example-uk-website-build',
    'true',
    'WordPress',
    '/services/website-development/|/services/website-care-support/',
    'WordPress|PHP|CSS',
    'Concise factual summary of work delivered.',
    'Full verified overview of scope and delivery.',
    'Professional Services',
    'Main technical challenge observed.',
    'Implemented technical solution.',
    '',
    'Descriptive alt text for approved screenshot',
    '',
    'fiverr',
    '',
    'founder_led_freelance',
    'Describe verified delivery evidence.',
    'Upload approved screenshot and confirm permission.',
    'awaiting_approval',
    'pending',
    'Always imports as draft.',
  ];
  const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
  return [headers.map(esc).join(','), sample.map(esc).join(',')].join('\r\n');
}
