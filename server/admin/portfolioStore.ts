import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  ALLOWED_PORTFOLIO_SERVICE_ROUTES,
  didMaterialVerificationChange,
  extractLocalPortfolioMediaFilename,
  getPortfolioPublicationBlockers,
  getProjectCompletionChecklist,
  isPortfolioProjectPublic,
  isSafeHttpUrl,
  isSafePortfolioImageUrl,
  parseCsvRows,
  PORTFOLIO_ALLOWED_PROJECT_KEYS,
  PORTFOLIO_BACKUP_SCHEMA_VERSION,
  PORTFOLIO_CATEGORIES,
  PORTFOLIO_PROJECT_SCHEMA_VERSION,
  PORTFOLIO_PUBLIC_SNAPSHOT_SCHEMA_VERSION,
  PORTFOLIO_WORKSPACE_SCHEMA_VERSION,
  SAFE_PORTFOLIO_SLUG_RE,
  sanitizePortfolioSlug,
  toPublicPortfolioCaseStudy,
  type PortfolioActivityAction,
  type PortfolioActivityEntry,
  type PortfolioAssetManifestEntry,
  type PortfolioAttributionType,
  type PortfolioBackupPayload,
  type PortfolioCaseStudyDoc,
  type PortfolioCategory,
  type PortfolioGalleryImage,
  type PortfolioImportCandidate,
  type PortfolioPermissionStatus,
  type PortfolioPublicationStatus,
  type PortfolioSourceType,
  type PortfolioStorageMode,
  type PortfolioStorageStatus,
  type PortfolioVerificationStatus,
  type PublicPortfolioCaseStudy,
} from '../../src/lib/portfolioTypes.ts';
import {
  CACHE_PORTFOLIO_MEDIA_DIR,
  deletePortfolioMediaFile,
  exportPortfolioMediaBlobs,
  isSafePortfolioMediaFilename,
  listPortfolioMediaFiles,
  readPortfolioMediaFile,
  REPO_PORTFOLIO_MEDIA_DIR,
  savePortfolioMediaBase64,
  syncPublicStaticPortfolioMedia,
} from './portfolioMediaStore.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const REPO_PORTFOLIO_WORKSPACE_PATH = path.resolve(
  __dirname,
  '../../content/portfolio/workspace.json'
);
export const LEGACY_CACHE_PORTFOLIO_PATH = path.resolve(
  __dirname,
  '../.cache/portfolio-workspace.json'
);
export const PORTFOLIO_SNAPSHOTS_DIR = path.resolve(
  __dirname,
  '../.cache/portfolio-snapshots'
);
export const PUBLIC_PORTFOLIO_SNAPSHOT_PATH = path.resolve(
  __dirname,
  '../../public/data/portfolio-public.json'
);

const MAX_ACTIVITY_GLOBAL = 200;
const MAX_ACTIVITY_PER_PROJECT = 30;
const MAX_SNAPSHOTS_KEEP = 10;

interface PortfolioWorkspaceData {
  schemaVersion: typeof PORTFOLIO_WORKSPACE_SCHEMA_VERSION;
  updatedAt: string;
  projects: PortfolioCaseStudyDoc[];
  candidates: PortfolioImportCandidate[];
  activityLog: PortfolioActivityEntry[];
}

export class PortfolioValidationError extends Error {
  public readonly statusCode: number;
  constructor(message: string, statusCode = 400) {
    super(message);
    this.name = 'PortfolioValidationError';
    this.statusCode = statusCode;
  }
}

export const DEFAULT_CANDIDATES: PortfolioImportCandidate[] = [
  {
    id: 'cand-fiverr-profile-hdhiren',
    sourceUrl: 'https://www.fiverr.com/hdhiren',
    sourceDescription: 'Founder public Fiverr profile reference (automated web search returned no indexed project items).',
    title: 'Fiverr Profile (@hdhiren) — Manual Owner Audit Required',
    category: 'WordPress',
    relatedServiceRoutes: ['/services/website-development/'],
    technologies: [],
    publicProjectUrl: 'https://www.fiverr.com/hdhiren',
    screenshotNotes: '',
    workDelivered: '',
    technicalChallenge: '',
    implementedSolution: '',
    availableEvidence: 'Public profile URL provided by owner. Automated extraction could not access individual listings or reviews.',
    missingInformation: 'Individual project titles, verified live URLs, authorised screenshots, technical stacks, and client publication permissions.',
    attributionType: 'founder_led_freelance',
    permissionStatus: 'pending',
    verificationStatus: 'awaiting_approval',
    publicationStatus: 'not_imported',
    reviewerNotes: 'Do not treat Fiverr profile, gigs, or reviews as individual case studies. Owner to review manually and enter authorised projects.',
    updatedAt: '2026-12-30T00:00:00.000Z',
  },
  {
    id: 'cand-fiverr-portfolio-hdhiren',
    sourceUrl: 'https://www.fiverr.com/users/hdhiren/portfolio',
    sourceDescription: 'Founder public Fiverr portfolio gallery reference (automated extraction unavailable).',
    title: 'Fiverr Portfolio Gallery (@hdhiren) — Manual Import Queue',
    category: 'Website Development',
    relatedServiceRoutes: ['/services/website-development/', '/services/ecommerce-development/'],
    technologies: [],
    publicProjectUrl: 'https://www.fiverr.com/users/hdhiren/portfolio',
    screenshotNotes: '',
    workDelivered: '',
    technicalChallenge: '',
    implementedSolution: '',
    availableEvidence: 'Public portfolio URL provided by owner. No individual items were accessible via automated research.',
    missingInformation: 'Screenshots downloaded with permission, approved project titles (or anonymous titles), scope/solution notes, and confirmed permission status.',
    attributionType: 'founder_led_freelance',
    permissionStatus: 'pending',
    verificationStatus: 'awaiting_approval',
    publicationStatus: 'not_imported',
    reviewerNotes: 'Do not hotlink Fiverr CDN images. Upload optimised local copies only after confirming reuse rights.',
    updatedAt: '2026-12-30T00:00:00.000Z',
  },
  {
    id: 'cand-direct-agency-intake',
    sourceUrl: 'Internal / Direct Client Intake',
    sourceDescription: 'Slot for future direct WPCarePoint UK agency engagements approved for case study publication.',
    title: 'Direct WPCarePoint Client Projects — Owner Intake',
    category: 'Business Solutions',
    relatedServiceRoutes: ['/services/custom-software-development/'],
    technologies: [],
    publicProjectUrl: '',
    screenshotNotes: '',
    workDelivered: '',
    technicalChallenge: '',
    implementedSolution: '',
    availableEvidence: 'None added yet. Awaiting signed client permission and staging/live verification.',
    missingInformation: 'Project brief, implemented solution, verified tech stack, approved images, and written publication sign-off.',
    attributionType: 'wpcarepoint_direct',
    permissionStatus: 'pending',
    verificationStatus: 'not_publishable',
    publicationStatus: 'not_imported',
    reviewerNotes: 'Keep strictly unpublished until evidence and permission are both recorded.',
    updatedAt: '2026-12-30T00:00:00.000Z',
  },
];

export function resolvePortfolioStorageStatus(
  env: NodeJS.ProcessEnv = process.env
): PortfolioStorageStatus {
  const isProd = (env.NODE_ENV || '').trim().toLowerCase() === 'production';
  const requestedMode = (env.PORTFOLIO_STORAGE_MODE || '').trim().toLowerCase();
  const allowRepoWritesInProd =
    (env.ALLOW_REPO_PORTFOLIO_WRITES || '').trim().toLowerCase() === 'true';

  if (requestedMode === 'local_cache') {
    return {
      mode: 'local_dev_cache',
      label: 'Local Development Cache',
      engine: 'local-cache-json',
      durable: false,
      durableInProduction: false,
      writable: true,
      workspacePath: 'server/.cache/portfolio-workspace.json',
      mediaPath: 'server/.cache/portfolio-media/',
      publicSnapshotPath: 'public/data/portfolio-public.json',
      note: 'Temporary local cache (server/.cache/). Not committed to Git and not durable in production. Export backups regularly or switch to repository-backed storage.',
      missingDependencies: [
        'No external durable production database configured for portfolio data.',
      ],
    };
  }

  if (isProd && !allowRepoWritesInProd) {
    return {
      mode: 'unconfigured',
      label: 'Configuration Incomplete (Read-Only)',
      engine: 'repository-read-only',
      durable: false,
      durableInProduction: false,
      writable: false,
      workspacePath: 'content/portfolio/workspace.json',
      mediaPath: 'content/portfolio/media/',
      publicSnapshotPath: 'public/data/portfolio-public.json',
      note: 'No durable production database is configured and runtime repository writes are disabled in production mode. Reads use the committed repository snapshot; writes return HTTP 503. Edit locally, commit to Git, and redeploy, or export backups.',
      missingDependencies: [
        'Production durable database / object storage provider not authorised or configured.',
        'GitHub Pages static hosting cannot execute Express writes or persist uploaded files at runtime.',
      ],
    };
  }

  return {
    mode: 'repository_backed',
    label: 'Repository-Backed Content',
    engine: 'repo-json-v2',
    durable: true,
    durableInProduction: false,
    writable: true,
    workspacePath: 'content/portfolio/workspace.json',
    mediaPath: 'content/portfolio/media/',
    publicSnapshotPath: 'public/data/portfolio-public.json',
    note: 'Saved directly to versioned repository files (content/portfolio/workspace.json & content/portfolio/media/). Changes persist permanently once committed to Git. Public site reads /data/portfolio-public.json on static hosting.',
    missingDependencies: [
      'Hosted production database & object storage not configured (not required for Git-backed static workflow, required only for live browser-to-prod edits on GitHub Pages).',
    ],
  };
}

function getWorkspacePathForMode(mode: PortfolioStorageMode): string {
  return mode === 'local_dev_cache'
    ? LEGACY_CACHE_PORTFOLIO_PATH
    : REPO_PORTFOLIO_WORKSPACE_PATH;
}

function isLocalCacheModeActive(): boolean {
  return resolvePortfolioStorageStatus().mode === 'local_dev_cache';
}

function assertWritableStorage(): PortfolioStorageStatus {
  const status = resolvePortfolioStorageStatus();
  if (!status.writable) {
    throw new PortfolioValidationError(
      status.note || 'Portfolio storage is read-only / unconfigured for writes.',
      503
    );
  }
  return status;
}

function cleanStr(raw: unknown, maxLen: number): string {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLen);
}

function cleanStrArray(raw: unknown, maxItems: number, maxLen: number): string[] {
  if (Array.isArray(raw)) {
    return raw
      .map((item) => cleanStr(item, maxLen))
      .filter(Boolean)
      .slice(0, maxItems);
  }
  if (typeof raw === 'string') {
    return raw
      .split(/\r?\n|\||,/)
      .map((s) => cleanStr(s, maxLen))
      .filter(Boolean)
      .slice(0, maxItems);
  }
  return [];
}

function cleanCategory(raw: unknown): PortfolioCategory {
  if (typeof raw === 'string' && (PORTFOLIO_CATEGORIES as readonly string[]).includes(raw)) {
    return raw as PortfolioCategory;
  }
  return 'Website Development';
}

function cleanVerificationStatus(raw: unknown): PortfolioVerificationStatus {
  if (
    raw === 'verified' ||
    raw === 'partially_verified' ||
    raw === 'awaiting_approval' ||
    raw === 'not_publishable'
  ) {
    return raw;
  }
  return 'awaiting_approval';
}

function cleanPermissionStatus(raw: unknown): PortfolioPermissionStatus {
  if (
    raw === 'approved' ||
    raw === 'anonymous_approved' ||
    raw === 'pending' ||
    raw === 'declined'
  ) {
    return raw;
  }
  return 'pending';
}

function cleanPublicationStatus(raw: unknown): PortfolioPublicationStatus {
  if (raw === 'draft' || raw === 'published' || raw === 'archived') {
    return raw;
  }
  return 'draft';
}

function cleanAttribution(raw: unknown): PortfolioAttributionType {
  if (
    raw === 'wpcarepoint_direct' ||
    raw === 'founder_led_freelance' ||
    raw === 'partner_white_label'
  ) {
    return raw;
  }
  return 'founder_led_freelance';
}

function cleanSourceType(raw: unknown): PortfolioSourceType {
  if (
    raw === 'fiverr' ||
    raw === 'direct_client' ||
    raw === 'agency_partner' ||
    raw === 'internal'
  ) {
    return raw;
  }
  return 'fiverr';
}

function cleanGallery(raw: unknown): PortfolioGalleryImage[] {
  if (!Array.isArray(raw)) return [];
  const items: PortfolioGalleryImage[] = [];
  for (const entry of raw.slice(0, 12)) {
    if (!entry || typeof entry !== 'object') continue;
    const obj = entry as Record<string, unknown>;
    const url = cleanStr(obj.url, 500);
    const alt = cleanStr(obj.alt, 220);
    if (!url || !isSafePortfolioImageUrl(url)) continue;
    const kind =
      obj.kind === 'before' || obj.kind === 'after' || obj.kind === 'standard'
        ? obj.kind
        : 'standard';
    items.push({
      url,
      alt: alt || 'Approved project screenshot',
      caption: cleanStr(obj.caption, 200) || undefined,
      kind,
    });
  }
  return items;
}

function makeActivityEntry(
  action: PortfolioActivityAction,
  entityType: PortfolioActivityEntry['entityType'],
  entityId: string,
  summary: string,
  actor = 'wpc-owner'
): PortfolioActivityEntry {
  return {
    id: `act-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`,
    timestamp: new Date().toISOString(),
    actor: cleanStr(actor, 60) || 'wpc-owner',
    action,
    entityType,
    entityId: cleanStr(entityId, 80) || 'workspace',
    summary: cleanStr(summary, 320),
  };
}

function appendGlobalActivity(
  ws: PortfolioWorkspaceData,
  entry: PortfolioActivityEntry
): void {
  ws.activityLog = [entry, ...(ws.activityLog || [])].slice(0, MAX_ACTIVITY_GLOBAL);
}

function defaultWorkspace(): PortfolioWorkspaceData {
  return {
    schemaVersion: PORTFOLIO_WORKSPACE_SCHEMA_VERSION,
    updatedAt: new Date().toISOString(),
    projects: [],
    candidates: DEFAULT_CANDIDATES.map((c) => ({ ...c })),
    activityLog: [],
  };
}

function normalizeLoadedWorkspace(raw: unknown): PortfolioWorkspaceData {
  if (!raw || typeof raw !== 'object') return defaultWorkspace();
  const obj = raw as Partial<PortfolioWorkspaceData>;
  return {
    schemaVersion: PORTFOLIO_WORKSPACE_SCHEMA_VERSION,
    updatedAt: typeof obj.updatedAt === 'string' ? obj.updatedAt : new Date().toISOString(),
    projects: Array.isArray(obj.projects)
      ? obj.projects.map((p) => ({
          ...p,
          schemaVersion: PORTFOLIO_PROJECT_SCHEMA_VERSION,
          fullDescription: p.fullDescription || p.overview || '',
          activityHistory: Array.isArray(p.activityHistory) ? p.activityHistory : [],
        }))
      : [],
    candidates:
      Array.isArray(obj.candidates) && obj.candidates.length > 0
        ? obj.candidates
        : DEFAULT_CANDIDATES.map((c) => ({ ...c })),
    activityLog: Array.isArray(obj.activityLog) ? obj.activityLog.slice(0, MAX_ACTIVITY_GLOBAL) : [],
  };
}

function readPortfolioWorkspace(): PortfolioWorkspaceData {
  const status = resolvePortfolioStorageStatus();
  const primaryPath = getWorkspacePathForMode(status.mode);

  try {
    if (fs.existsSync(primaryPath)) {
      return normalizeLoadedWorkspace(JSON.parse(fs.readFileSync(primaryPath, 'utf8')));
    }
    // Safe migration fallback: read P2.86 legacy cache without modifying or deleting it
    if (
      primaryPath !== LEGACY_CACHE_PORTFOLIO_PATH &&
      fs.existsSync(LEGACY_CACHE_PORTFOLIO_PATH)
    ) {
      return normalizeLoadedWorkspace(
        JSON.parse(fs.readFileSync(LEGACY_CACHE_PORTFOLIO_PATH, 'utf8'))
      );
    }
    return defaultWorkspace();
  } catch {
    return defaultWorkspace();
  }
}

function saveRollbackSnapshot(ws: PortfolioWorkspaceData): void {
  try {
    fs.mkdirSync(PORTFOLIO_SNAPSHOTS_DIR, { recursive: true, mode: 0o700 });
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    const file = path.join(PORTFOLIO_SNAPSHOTS_DIR, `snapshot-${stamp}.json`);
    fs.writeFileSync(file, JSON.stringify(ws, null, 2), { encoding: 'utf8', mode: 0o600 });
    const all = fs
      .readdirSync(PORTFOLIO_SNAPSHOTS_DIR)
      .filter((f) => f.startsWith('snapshot-') && f.endsWith('.json'))
      .sort()
      .reverse();
    for (const stale of all.slice(MAX_SNAPSHOTS_KEEP)) {
      const p = path.resolve(PORTFOLIO_SNAPSHOTS_DIR, stale);
      if (p.startsWith(PORTFOLIO_SNAPSHOTS_DIR + path.sep)) {
        fs.unlinkSync(p);
      }
    }
  } catch {
    // Non-fatal fallback
  }
}

function writePortfolioWorkspaceAtomic(
  data: PortfolioWorkspaceData,
  opts: { createRollbackSnapshot?: boolean; syncPublicSnapshot?: boolean } = {}
): PortfolioStorageStatus {
  const status = assertWritableStorage();
  const targetPath = getWorkspacePathForMode(status.mode);

  if (opts.createRollbackSnapshot && fs.existsSync(targetPath)) {
    try {
      const prev = JSON.parse(fs.readFileSync(targetPath, 'utf8')) as PortfolioWorkspaceData;
      saveRollbackSnapshot(normalizeLoadedWorkspace(prev));
    } catch {
      // Ignore corrupt pre-existing snapshot read
    }
  }

  data.schemaVersion = PORTFOLIO_WORKSPACE_SCHEMA_VERSION;
  data.updatedAt = new Date().toISOString();

  const dir = path.dirname(targetPath);
  fs.mkdirSync(dir, { recursive: true, mode: status.mode === 'local_dev_cache' ? 0o700 : 0o755 });

  const tmpPath = `${targetPath}.tmp-${process.pid}-${Date.now()}`;
  const fileMode = status.mode === 'local_dev_cache' ? 0o600 : 0o644;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2) + '\n', {
    encoding: 'utf8',
    mode: fileMode,
  });
  fs.renameSync(tmpPath, targetPath);

  if (opts.syncPublicSnapshot !== false && status.mode === 'repository_backed') {
    syncPublicPortfolioSnapshotFiles(data);
  }

  return status;
}

export function syncPublicPortfolioSnapshotFiles(
  workspace?: PortfolioWorkspaceData
): { projectCount: number; mediaCopied: number; mediaRemoved: number; missingMedia: string[] } {
  const ws = workspace ?? readPortfolioWorkspace();
  const publicProjects = ws.projects
    .filter((p) => isPortfolioProjectPublic(p))
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map(toPublicPortfolioCaseStudy);

  const referencedFilenames: string[] = [];
  for (const p of publicProjects) {
    const f1 = extractLocalPortfolioMediaFilename(p.featuredImageUrl);
    if (f1) referencedFilenames.push(f1);
    for (const g of p.gallery || []) {
      const fg = extractLocalPortfolioMediaFilename(g.url);
      if (fg) referencedFilenames.push(fg);
    }
  }

  const mediaSync = syncPublicStaticPortfolioMedia(referencedFilenames);

  const snapshotPayload = {
    schemaVersion: PORTFOLIO_PUBLIC_SNAPSHOT_SCHEMA_VERSION,
    generatedAt: new Date().toISOString(),
    projects: publicProjects,
  };
  fs.mkdirSync(path.dirname(PUBLIC_PORTFOLIO_SNAPSHOT_PATH), { recursive: true, mode: 0o755 });
  const tmp = `${PUBLIC_PORTFOLIO_SNAPSHOT_PATH}.tmp-${process.pid}-${Date.now()}`;
  fs.writeFileSync(tmp, JSON.stringify(snapshotPayload, null, 2) + '\n', {
    encoding: 'utf8',
    mode: 0o644,
  });
  fs.renameSync(tmp, PUBLIC_PORTFOLIO_SNAPSHOT_PATH);

  return {
    projectCount: publicProjects.length,
    mediaCopied: mediaSync.copied,
    mediaRemoved: mediaSync.removed,
    missingMedia: mediaSync.missing,
  };
}

export function getPortfolioStorageStatus(): PortfolioStorageStatus {
  return resolvePortfolioStorageStatus();
}

export function listAdminPortfolioProjects(): PortfolioCaseStudyDoc[] {
  const ws = readPortfolioWorkspace();
  return [...ws.projects].sort((a, b) => a.sortOrder - b.sortOrder);
}

export function listPortfolioActivityLog(): PortfolioActivityEntry[] {
  return readPortfolioWorkspace().activityLog || [];
}

export function listPublicPortfolioProjects(): PublicPortfolioCaseStudy[] {
  const ws = readPortfolioWorkspace();
  return ws.projects
    .filter((p) => isPortfolioProjectPublic(p))
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map(toPublicPortfolioCaseStudy);
}

export function getPublicPortfolioProjectBySlug(
  slug: string
): PublicPortfolioCaseStudy | null {
  const clean = slug.trim().toLowerCase();
  if (!SAFE_PORTFOLIO_SLUG_RE.test(clean)) return null;
  return listPublicPortfolioProjects().find((p) => p.slug === clean) ?? null;
}

export function isPortfolioMediaPubliclyAccessible(filename: string): boolean {
  const clean = filename.trim().toLowerCase();
  if (!isSafePortfolioMediaFilename(clean)) return false;
  const published = listPublicPortfolioProjects();
  return published.some((p) => {
    const f1 = extractLocalPortfolioMediaFilename(p.featuredImageUrl);
    if (f1 === clean) return true;
    return p.gallery.some((g) => extractLocalPortfolioMediaFilename(g.url) === clean);
  });
}

function collectReferencedMediaMap(
  projects: PortfolioCaseStudyDoc[]
): Map<string, { projectIds: string[]; slugs: string[]; published: boolean }> {
  const map = new Map<string, { projectIds: string[]; slugs: string[]; published: boolean }>();
  const addRef = (url: string, p: PortfolioCaseStudyDoc, isPub: boolean) => {
    const fname = extractLocalPortfolioMediaFilename(url);
    if (!fname) return;
    const entry = map.get(fname) || { projectIds: [], slugs: [], published: false };
    if (!entry.projectIds.includes(p.id)) entry.projectIds.push(p.id);
    if (!entry.slugs.includes(p.slug)) entry.slugs.push(p.slug);
    if (isPub) entry.published = true;
    map.set(fname, entry);
  };

  for (const p of projects) {
    const isPub = isPortfolioProjectPublic(p);
    addRef(p.featuredImageUrl, p, isPub);
    for (const g of p.gallery || []) {
      addRef(g.url, p, isPub);
    }
  }
  return map;
}

export function buildPortfolioAssetManifest(
  wsInput?: PortfolioWorkspaceData
): {
  assets: PortfolioAssetManifestEntry[];
  missingReferences: Array<{ filename: string; projectIds: string[]; slugs: string[]; published: boolean }>;
  duplicateCount: number;
  unusedCount: number;
} {
  const ws = wsInput ?? readPortfolioWorkspace();
  const refMap = collectReferencedMediaMap(ws.projects);
  const diskFiles = listPortfolioMediaFiles();
  const diskByName = new Map(diskFiles.map((f) => [f.filename, f]));

  const assets: PortfolioAssetManifestEntry[] = diskFiles.map((f) => {
    const refs = refMap.get(f.filename);
    return {
      filename: f.filename,
      url: f.url,
      mimeType: f.mimeType,
      sizeBytes: f.sizeBytes,
      sha256: f.sha256,
      uploadedAt: f.uploadedAt,
      existsOnDisk: true,
      referencedByProjectIds: refs?.projectIds || [],
      referencedBySlugs: refs?.slugs || [],
      referencedByPublished: Boolean(refs?.published),
      isDuplicateHash: Boolean(f.duplicateOfFilename),
      duplicateOfFilename: f.duplicateOfFilename,
    };
  });

  const missingReferences: Array<{
    filename: string;
    projectIds: string[];
    slugs: string[];
    published: boolean;
  }> = [];
  for (const [filename, refs] of refMap.entries()) {
    if (!diskByName.has(filename)) {
      missingReferences.push({
        filename,
        projectIds: refs.projectIds,
        slugs: refs.slugs,
        published: refs.published,
      });
    }
  }

  return {
    assets,
    missingReferences,
    duplicateCount: assets.filter((a) => a.isDuplicateHash).length,
    unusedCount: assets.filter((a) => a.referencedByProjectIds.length === 0).length,
  };
}

export function saveAdminPortfolioProject(
  id: string | null,
  body: Record<string, unknown>,
  actorLabel = 'wpc-owner'
): {
  project: PortfolioCaseStudyDoc;
  reReviewTriggered: boolean;
  reReviewReasons: string[];
  storage: PortfolioStorageStatus;
} {
  assertWritableStorage();
  const ws = readPortfolioWorkspace();
  const now = new Date().toISOString();
  const existing = id ? ws.projects.find((p) => p.id === id) : undefined;

  const title = cleanStr(body.title, 160);
  if (!title) {
    throw new PortfolioValidationError('Project title is required.', 400);
  }

  const rawSlug = typeof body.slug === 'string' && body.slug.trim() ? body.slug : title;
  const slug = sanitizePortfolioSlug(rawSlug);
  if (!slug || !SAFE_PORTFOLIO_SLUG_RE.test(slug)) {
    throw new PortfolioValidationError('A valid lowercase URL slug is required.', 400);
  }

  const duplicateSlug = ws.projects.find((p) => p.slug === slug && p.id !== existing?.id);
  if (duplicateSlug) {
    throw new PortfolioValidationError(
      `Another portfolio project already uses the slug "${slug}".`,
      409
    );
  }

  const externalUrl = cleanStr(body.externalUrl, 400);
  if (externalUrl && !isSafeHttpUrl(externalUrl)) {
    throw new PortfolioValidationError(
      'External project URL must use http:// or https://.',
      400
    );
  }

  const sourceUrl = cleanStr(body.sourceUrl, 400);
  if (sourceUrl && !isSafeHttpUrl(sourceUrl)) {
    throw new PortfolioValidationError(
      'Source URL must use http:// or https://.',
      400
    );
  }

  const featuredImageUrl = cleanStr(body.featuredImageUrl, 500);
  if (featuredImageUrl && !isSafePortfolioImageUrl(featuredImageUrl)) {
    throw new PortfolioValidationError(
      'Featured image must be a local uploaded asset or approved HTTPS URL (Fiverr hotlinking is blocked).',
      400
    );
  }

  let status = cleanPublicationStatus(body.status);
  let evidenceStatus = cleanVerificationStatus(body.evidenceStatus);
  const permissionStatus = cleanPermissionStatus(body.permissionStatus);
  let publicationApproved = Boolean(body.publicationApproved);
  const confirmReReview = Boolean(body.confirmReReview);

  const overview = cleanStr(body.overview, 2400) || cleanStr(body.fullDescription, 2400);
  const fullDescription = cleanStr(body.fullDescription, 2400) || overview;

  // Material-change re-review rule on previously published projects
  let reReviewTriggered = false;
  let reReviewReasons: string[] = [];
  if (existing && existing.status === 'published') {
    reReviewReasons = didMaterialVerificationChange(existing, {
      attributionType: cleanAttribution(body.attributionType),
      permissionStatus,
      sourceType: cleanSourceType(body.sourceType),
      sourceUrl,
      evidenceSummary: cleanStr(body.evidenceSummary, 1000),
      verifiedOutcomes: cleanStrArray(body.verifiedOutcomes, 12, 220),
    });

    const stillEligible =
      evidenceStatus === 'verified' &&
      (permissionStatus === 'approved' || permissionStatus === 'anonymous_approved');

    if (reReviewReasons.length > 0 && (!confirmReReview || !stillEligible)) {
      reReviewTriggered = true;
      status = 'draft';
      publicationApproved = false;
      if (
        reReviewReasons.includes('evidence summary') ||
        reReviewReasons.includes('verified outcomes')
      ) {
        evidenceStatus = 'awaiting_approval';
      }
    }
  }

  const projectId = existing?.id || `pf-${crypto.randomBytes(6).toString('hex')}`;
  const history = [...(existing?.activityHistory || [])];

  const saved: PortfolioCaseStudyDoc = {
    schemaVersion: PORTFOLIO_PROJECT_SCHEMA_VERSION,
    id: projectId,
    slug,
    title,
    isAnonymousTitle: Boolean(body.isAnonymousTitle),
    category: cleanCategory(body.category),
    relatedServiceRoutes: cleanStrArray(body.relatedServiceRoutes, 10, 120).filter((r) =>
      ALLOWED_PORTFOLIO_SERVICE_ROUTES.has(r)
    ),
    technologies: cleanStrArray(body.technologies, 16, 60),
    summary: cleanStr(body.summary, 320),
    overview,
    fullDescription,
    clientIndustry: cleanStr(body.clientIndustry, 120),
    background: cleanStr(body.background, 2000),
    requirements: cleanStrArray(body.requirements, 15, 220),
    challenges: cleanStr(body.challenges, 2000),
    solution: cleanStr(body.solution, 2400),
    deliveredFunctionality: cleanStrArray(body.deliveredFunctionality, 20, 220),
    verifiedOutcomes: cleanStrArray(body.verifiedOutcomes, 12, 220),
    featuredImageUrl,
    featuredImageAlt: cleanStr(body.featuredImageAlt, 220),
    gallery: cleanGallery(body.gallery),
    externalUrl,
    sourceType: cleanSourceType(body.sourceType),
    sourceUrl,
    attributionType: cleanAttribution(body.attributionType),
    evidenceSummary: cleanStr(body.evidenceSummary, 1000),
    missingInformation: cleanStr(body.missingInformation, 1000),
    evidenceStatus,
    permissionStatus,
    reviewerNotes: cleanStr(body.reviewerNotes, 1500),
    seoTitle: cleanStr(body.seoTitle, 80),
    seoDescription: cleanStr(body.seoDescription, 180),
    status,
    publicationApproved,
    featuredOnHome: status === 'published' ? Boolean(body.featuredOnHome) : false,
    ...(typeof body.featuredOrder === 'number' && Number.isFinite(body.featuredOrder)
      ? { featuredOrder: Math.max(1, Math.round(body.featuredOrder)) }
      : typeof existing?.featuredOrder === 'number'
        ? { featuredOrder: existing.featuredOrder }
        : {}),
    relatedProjectSlugs: cleanStrArray(body.relatedProjectSlugs, 6, 80),
    sortOrder:
      typeof body.sortOrder === 'number' && Number.isFinite(body.sortOrder)
        ? body.sortOrder
        : existing?.sortOrder ?? ws.projects.length + 1,
    lastMaterialChangeAt: reReviewReasons.length > 0 ? now : existing?.lastMaterialChangeAt,
    activityHistory: history,
    createdAt: existing?.createdAt || now,
    updatedAt: now,
    updatedBy: cleanStr(actorLabel, 60) || 'wpc-owner',
  };

  if (saved.status === 'published') {
    const blockers = getPortfolioPublicationBlockers(saved);
    if (blockers.length > 0) {
      throw new PortfolioValidationError(
        `Project cannot be published yet: ${blockers[0]}`,
        400
      );
    }
  }

  let action: PortfolioActivityAction = existing ? 'updated' : 'created';
  let summaryText = existing
    ? `Updated "${saved.title}" (${saved.status}).`
    : `Created draft project "${saved.title}".`;

  if (reReviewTriggered) {
    action = 'rereview_triggered';
    summaryText = `Material change (${reReviewReasons.join(', ')}) reverted "${saved.title}" to draft for re-review.`;
  } else if (existing?.status !== 'published' && saved.status === 'published') {
    action = 'published';
    summaryText = `Published verified project "${saved.title}" (/portfolio/${saved.slug}/).`;
  } else if (existing?.status === 'published' && saved.status === 'draft') {
    action = 'unpublished';
    summaryText = `Unpublished "${saved.title}" back to draft.`;
  } else if (saved.status === 'archived' && existing?.status !== 'archived') {
    action = 'archived';
    summaryText = `Archived "${saved.title}".`;
  }

  const entry = makeActivityEntry(action, 'project', saved.id, summaryText, actorLabel);
  saved.activityHistory = [entry, ...history].slice(0, MAX_ACTIVITY_PER_PROJECT);
  appendGlobalActivity(ws, entry);

  ws.projects = [...ws.projects.filter((p) => p.id !== saved.id), saved];
  const storage = writePortfolioWorkspaceAtomic(ws, {
    createRollbackSnapshot: Boolean(existing?.status === 'published' || saved.status === 'published'),
  });

  return { project: saved, reReviewTriggered, reReviewReasons, storage };
}

export function deleteAdminPortfolioProject(
  id: string,
  actorLabel = 'wpc-owner'
): boolean {
  assertWritableStorage();
  const ws = readPortfolioWorkspace();
  const target = ws.projects.find((p) => p.id === id);
  if (!target) return false;
  ws.projects = ws.projects.filter((p) => p.id !== id);
  appendGlobalActivity(
    ws,
    makeActivityEntry(
      'deleted',
      'project',
      target.id,
      `Deleted project "${target.title}" (/portfolio/${target.slug}/).`,
      actorLabel
    )
  );
  writePortfolioWorkspaceAtomic(ws, { createRollbackSnapshot: true });
  return true;
}

export function deletePortfolioMediaSafely(
  filename: string,
  actorLabel = 'wpc-owner'
): { deleted: boolean; filename: string } {
  assertWritableStorage();
  const clean = filename.trim().toLowerCase();
  if (!isSafePortfolioMediaFilename(clean)) {
    throw new PortfolioValidationError('Invalid media filename.', 400);
  }

  const ws = readPortfolioWorkspace();
  const refMap = collectReferencedMediaMap(ws.projects);
  const refs = refMap.get(clean);
  if (refs?.published) {
    throw new PortfolioValidationError(
      `Cannot delete "${clean}" because it is still referenced by published project(s): ${refs.slugs.join(', ')}. Replace or unpublish first.`,
      409
    );
  }
  if (refs && refs.projectIds.length > 0) {
    throw new PortfolioValidationError(
      `Asset "${clean}" is currently attached to draft project(s): ${refs.slugs.join(', ')}. Remove or replace it on those projects before deleting.`,
      409
    );
  }

  const ok = deletePortfolioMediaFile(clean);
  if (!ok) {
    throw new PortfolioValidationError(`Asset "${clean}" not found.`, 404);
  }
  appendGlobalActivity(
    ws,
    makeActivityEntry(
      'media_deleted',
      'media',
      clean,
      `Deleted unused portfolio image "${clean}".`,
      actorLabel
    )
  );
  writePortfolioWorkspaceAtomic(ws, { syncPublicSnapshot: false });
  return { deleted: true, filename: clean };
}

export function replaceProjectMediaAsset(opts: {
  projectId: string;
  target: 'featured' | 'gallery';
  oldUrl?: string;
  newUrl: string;
  alt?: string;
  actorLabel?: string;
}): PortfolioCaseStudyDoc {
  assertWritableStorage();
  if (!isSafePortfolioImageUrl(opts.newUrl)) {
    throw new PortfolioValidationError(
      'Replacement image URL must be an approved local upload or non-Fiverr HTTPS URL.',
      400
    );
  }
  const ws = readPortfolioWorkspace();
  const proj = ws.projects.find((p) => p.id === opts.projectId);
  if (!proj) {
    throw new PortfolioValidationError('Project not found.', 404);
  }
  if (opts.target === 'featured') {
    proj.featuredImageUrl = opts.newUrl;
    if (opts.alt?.trim()) proj.featuredImageAlt = cleanStr(opts.alt, 220);
  } else {
    if (!opts.oldUrl) {
      throw new PortfolioValidationError('Original gallery image URL is required.', 400);
    }
    let replaced = false;
    proj.gallery = (proj.gallery || []).map((g) => {
      if (!replaced && g.url === opts.oldUrl) {
        replaced = true;
        return { ...g, url: opts.newUrl, alt: opts.alt?.trim() || g.alt };
      }
      return g;
    });
    if (!replaced) {
      throw new PortfolioValidationError('Original gallery image not found on project.', 404);
    }
  }
  proj.updatedAt = new Date().toISOString();
  const entry = makeActivityEntry(
    'media_replaced',
    'project',
    proj.id,
    `Replaced ${opts.target} image on "${proj.title}".`,
    opts.actorLabel
  );
  proj.activityHistory = [entry, ...(proj.activityHistory || [])].slice(0, MAX_ACTIVITY_PER_PROJECT);
  appendGlobalActivity(ws, entry);
  writePortfolioWorkspaceAtomic(ws, { createRollbackSnapshot: true });
  return proj;
}

export function listPortfolioCandidates(): PortfolioImportCandidate[] {
  return readPortfolioWorkspace().candidates;
}

export function savePortfolioCandidate(
  body: Record<string, unknown>,
  actorLabel = 'wpc-owner'
): PortfolioImportCandidate {
  assertWritableStorage();
  const ws = readPortfolioWorkspace();
  const now = new Date().toISOString();
  const rawId = cleanStr(body.id, 80);
  const existing = rawId ? ws.candidates.find((c) => c.id === rawId) : undefined;
  const title = cleanStr(body.title, 180);
  if (!title) {
    throw new PortfolioValidationError('Candidate title is required.', 400);
  }
  const sourceUrl = cleanStr(body.sourceUrl, 400);
  if (sourceUrl && /^https?:\/\//i.test(sourceUrl) && !isSafeHttpUrl(sourceUrl)) {
    throw new PortfolioValidationError('Source URL must be valid http/https.', 400);
  }
  const publicProjectUrl = cleanStr(body.publicProjectUrl, 400);
  if (publicProjectUrl && !isSafeHttpUrl(publicProjectUrl)) {
    throw new PortfolioValidationError('Public project URL must be valid http/https.', 400);
  }

  const pubStatus =
    body.publicationStatus === 'draft_created' ||
    body.publicationStatus === 'published' ||
    body.publicationStatus === 'excluded' ||
    body.publicationStatus === 'not_imported'
      ? body.publicationStatus
      : existing?.publicationStatus ?? 'not_imported';

  const saved: PortfolioImportCandidate = {
    id: existing?.id || `cand-${crypto.randomBytes(5).toString('hex')}`,
    sourceUrl,
    sourceDescription: cleanStr(body.sourceDescription, 500),
    title,
    category: cleanCategory(body.category),
    relatedServiceRoutes: cleanStrArray(body.relatedServiceRoutes, 10, 120).filter((r) =>
      ALLOWED_PORTFOLIO_SERVICE_ROUTES.has(r)
    ),
    technologies: cleanStrArray(body.technologies, 16, 60),
    publicProjectUrl,
    screenshotNotes: cleanStr(body.screenshotNotes, 600),
    workDelivered: cleanStr(body.workDelivered, 1200),
    technicalChallenge: cleanStr(body.technicalChallenge, 1000),
    implementedSolution: cleanStr(body.implementedSolution, 1200),
    availableEvidence: cleanStr(body.availableEvidence, 1000),
    missingInformation: cleanStr(body.missingInformation, 1000),
    attributionType: cleanAttribution(body.attributionType),
    permissionStatus: cleanPermissionStatus(body.permissionStatus),
    verificationStatus: cleanVerificationStatus(body.verificationStatus),
    publicationStatus: pubStatus,
    reviewerNotes: cleanStr(body.reviewerNotes, 1200),
    linkedProjectId: cleanStr(body.linkedProjectId, 80) || existing?.linkedProjectId,
    updatedAt: now,
  };

  ws.candidates = [...ws.candidates.filter((c) => c.id !== saved.id), saved];
  appendGlobalActivity(
    ws,
    makeActivityEntry(
      'candidate_saved',
      'candidate',
      saved.id,
      `${existing ? 'Updated' : 'Added'} audit candidate "${saved.title}".`,
      actorLabel
    )
  );
  writePortfolioWorkspaceAtomic(ws, { syncPublicSnapshot: false });
  return saved;
}

export function deletePortfolioCandidate(id: string, actorLabel = 'wpc-owner'): boolean {
  assertWritableStorage();
  const ws = readPortfolioWorkspace();
  const target = ws.candidates.find((c) => c.id === id);
  if (!target) return false;
  ws.candidates = ws.candidates.filter((c) => c.id !== id);
  appendGlobalActivity(
    ws,
    makeActivityEntry(
      'candidate_deleted',
      'candidate',
      target.id,
      `Removed audit candidate "${target.title}".`,
      actorLabel
    )
  );
  writePortfolioWorkspaceAtomic(ws, { syncPublicSnapshot: false });
  return true;
}

function computeBackupSha256(payload: {
  projects: PortfolioCaseStudyDoc[];
  candidates: PortfolioImportCandidate[];
  assetManifest: PortfolioAssetManifestEntry[];
}): string {
  const canonical = JSON.stringify({
    projects: [...payload.projects].sort((a, b) => a.id.localeCompare(b.id)),
    candidates: [...payload.candidates].sort((a, b) => a.id.localeCompare(b.id)),
    assetManifest: [...payload.assetManifest].sort((a, b) =>
      a.filename.localeCompare(b.filename)
    ),
  });
  return crypto.createHash('sha256').update(canonical).digest('hex');
}

export function createPortfolioBackupExport(opts: {
  includeMediaBlobs?: boolean;
  actorLabel?: string;
} = {}): {
  payload: PortfolioBackupPayload;
  skippedMedia: Array<{ filename: string; reason: string }>;
} {
  const status = resolvePortfolioStorageStatus();
  const ws = readPortfolioWorkspace();
  const { assets } = buildPortfolioAssetManifest(ws);

  let mediaBlobs: PortfolioBackupPayload['mediaBlobs'];
  let skippedMedia: Array<{ filename: string; reason: string }> = [];
  if (opts.includeMediaBlobs) {
    const exported = exportPortfolioMediaBlobs(assets.map((a) => a.filename));
    mediaBlobs = exported.blobs;
    skippedMedia = exported.skipped;
  }

  const sha256 = computeBackupSha256({
    projects: ws.projects,
    candidates: ws.candidates,
    assetManifest: assets,
  });

  const payload: PortfolioBackupPayload = {
    schemaVersion: PORTFOLIO_BACKUP_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    sourceMode: status.mode,
    includesPrivateData: true,
    projects: ws.projects,
    candidates: ws.candidates,
    activityLog: ws.activityLog || [],
    assetManifest: assets,
    ...(mediaBlobs ? { mediaBlobs } : {}),
    integrity: {
      algorithm: 'sha256',
      projectCount: ws.projects.length,
      candidateCount: ws.candidates.length,
      assetCount: assets.length,
      mediaBlobCount: mediaBlobs?.length ?? 0,
      sha256,
    },
  };

  if (status.writable) {
    appendGlobalActivity(
      ws,
      makeActivityEntry(
        'backup_exported',
        'backup',
        `sha256:${sha256.slice(0, 10)}`,
        `Exported authenticated backup (${ws.projects.length} projects, ${ws.candidates.length} candidates, ${mediaBlobs?.length ?? 0} embedded media files).`,
        opts.actorLabel
      )
    );
    writePortfolioWorkspaceAtomic(ws, { syncPublicSnapshot: false });
  }

  return { payload, skippedMedia };
}

export function createPublicSanitizedPortfolioExport() {
  const projects = listPublicPortfolioProjects();
  return {
    schemaVersion: PORTFOLIO_PUBLIC_SNAPSHOT_SCHEMA_VERSION,
    generatedAt: new Date().toISOString(),
    projects,
  };
}

export interface BackupPreviewReport {
  valid: boolean;
  checksumVerified: boolean;
  errors: string[];
  duplicateIds: string[];
  duplicateSlugs: string[];
  missingMedia: string[];
  unknownFields: Array<{ scope: 'project'; identifier: string; fields: string[] }>;
  invalidRecords: Array<{ identifier: string; reason: string }>;
  wouldDowngradePublished: Array<{ slug: string; blockers: string[] }>;
  toCreateProjects: number;
  toConflictProjects: string[];
  toSkipIdempotentProjects: number;
  toCreateCandidates: number;
  mediaBlobsIncluded: number;
}

export function previewPortfolioBackupRestore(raw: unknown): BackupPreviewReport {
  const report: BackupPreviewReport = {
    valid: false,
    checksumVerified: false,
    errors: [],
    duplicateIds: [],
    duplicateSlugs: [],
    missingMedia: [],
    unknownFields: [],
    invalidRecords: [],
    wouldDowngradePublished: [],
    toCreateProjects: 0,
    toConflictProjects: [],
    toSkipIdempotentProjects: 0,
    toCreateCandidates: 0,
    mediaBlobsIncluded: 0,
  };

  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    report.errors.push('Backup file must be a JSON object.');
    return report;
  }

  const obj = raw as Partial<PortfolioBackupPayload>;
  if (obj.schemaVersion !== PORTFOLIO_BACKUP_SCHEMA_VERSION) {
    report.errors.push(
      `Unsupported backup schema version: "${String(obj.schemaVersion)}". Expected "${PORTFOLIO_BACKUP_SCHEMA_VERSION}".`
    );
    return report;
  }
  if (!Array.isArray(obj.projects) || !Array.isArray(obj.candidates) || !Array.isArray(obj.assetManifest)) {
    report.errors.push('Backup must contain projects, candidates, and assetManifest arrays.');
    return report;
  }
  if (!obj.integrity || obj.integrity.algorithm !== 'sha256' || typeof obj.integrity.sha256 !== 'string') {
    report.errors.push('Backup integrity block or SHA-256 checksum is missing.');
    return report;
  }
  if (
    obj.integrity.projectCount !== obj.projects.length ||
    obj.integrity.candidateCount !== obj.candidates.length ||
    obj.integrity.assetCount !== obj.assetManifest.length
  ) {
    report.errors.push('Backup record counts do not match integrity manifest.');
    return report;
  }

  const recomputed = computeBackupSha256({
    projects: obj.projects,
    candidates: obj.candidates,
    assetManifest: obj.assetManifest,
  });
  if (recomputed !== obj.integrity.sha256) {
    report.errors.push('SHA-256 checksum mismatch. Backup file may be corrupted or modified.');
    return report;
  }
  report.checksumVerified = true;

  const existingWs = readPortfolioWorkspace();
  const existingById = new Map(existingWs.projects.map((p) => [p.id, p]));
  const existingBySlug = new Map(existingWs.projects.map((p) => [p.slug.toLowerCase(), p]));
  const existingCandIds = new Set(existingWs.candidates.map((c) => c.id));
  const diskFiles = new Set(listPortfolioMediaFiles().map((f) => f.filename));
  const blobNames = new Set(
    Array.isArray(obj.mediaBlobs)
      ? obj.mediaBlobs
          .filter((b) => b && typeof b.filename === 'string' && isSafePortfolioMediaFilename(b.filename))
          .map((b) => b.filename.trim().toLowerCase())
      : []
  );
  report.mediaBlobsIncluded = blobNames.size;

  const seenIds = new Set<string>();
  const seenSlugs = new Set<string>();

  for (const p of obj.projects) {
    if (!p || typeof p !== 'object') {
      report.invalidRecords.push({ identifier: 'unknown', reason: 'Non-object project record.' });
      continue;
    }
    const unknown = Object.keys(p).filter((k) => !PORTFOLIO_ALLOWED_PROJECT_KEYS.has(k));
    if (unknown.length > 0) {
      report.unknownFields.push({
        scope: 'project',
        identifier: String(p.slug || p.id || 'unknown'),
        fields: unknown,
      });
    }
    const slug = sanitizePortfolioSlug(String(p.slug || p.title || ''));
    const id = String(p.id || '').trim();
    if (!p.title?.trim() || !slug || !SAFE_PORTFOLIO_SLUG_RE.test(slug)) {
      report.invalidRecords.push({
        identifier: String(id || slug || 'unknown'),
        reason: 'Missing valid title or lowercase URL slug.',
      });
      continue;
    }
    if (p.externalUrl && !isSafeHttpUrl(p.externalUrl)) {
      report.invalidRecords.push({ identifier: slug, reason: 'Unsafe externalUrl scheme.' });
      continue;
    }
    if (p.featuredImageUrl && !isSafePortfolioImageUrl(p.featuredImageUrl)) {
      report.invalidRecords.push({
        identifier: slug,
        reason: 'Unsafe featuredImageUrl or blocked Fiverr hotlink.',
      });
      continue;
    }
    if (id && seenIds.has(id)) report.duplicateIds.push(id);
    if (seenSlugs.has(slug)) report.duplicateSlugs.push(slug);
    if (id) seenIds.add(id);
    seenSlugs.add(slug);

    const mediaRefs = [
      extractLocalPortfolioMediaFilename(p.featuredImageUrl || ''),
      ...(p.gallery || []).map((g) => extractLocalPortfolioMediaFilename(g.url || '')),
    ].filter((x): x is string => Boolean(x));

    for (const mf of mediaRefs) {
      if (!diskFiles.has(mf) && !blobNames.has(mf) && !report.missingMedia.includes(mf)) {
        report.missingMedia.push(mf);
      }
    }

    if (p.status === 'published') {
      const blockers = getPortfolioPublicationBlockers({ ...p, slug });
      if (blockers.length > 0) {
        report.wouldDowngradePublished.push({ slug, blockers });
      }
    }

    const match = (id ? existingById.get(id) : undefined) || existingBySlug.get(slug);
    if (match) {
      const same =
        match.title === p.title &&
        match.status === p.status &&
        match.updatedAt === p.updatedAt;
      if (same) report.toSkipIdempotentProjects += 1;
      else report.toConflictProjects.push(slug);
    } else {
      report.toCreateProjects += 1;
    }
  }

  for (const c of obj.candidates) {
    if (c && typeof c.id === 'string' && !existingCandIds.has(c.id)) {
      report.toCreateCandidates += 1;
    }
  }

  report.valid =
    report.errors.length === 0 &&
    report.duplicateIds.length === 0 &&
    report.duplicateSlugs.length === 0;
  return report;
}

export function applyPortfolioBackupRestore(opts: {
  rawPayload: unknown;
  dryRun?: boolean;
  allowOverwriteConflicts?: boolean;
  restoreMediaBlobs?: boolean;
  actorLabel?: string;
}): {
  dryRun: boolean;
  preview: BackupPreviewReport;
  projectsRestored: number;
  projectsUpdated: number;
  projectsSkipped: number;
  downgradedToDraft: string[];
  candidatesRestored: number;
  mediaRestored: number;
  mediaErrors: Array<{ filename: string; reason: string }>;
} {
  const preview = previewPortfolioBackupRestore(opts.rawPayload);
  if (!preview.valid) {
    throw new PortfolioValidationError(
      preview.errors[0] ||
        (preview.duplicateIds.length > 0
          ? `Duplicate project ID(s): ${preview.duplicateIds.join(', ')}`
          : `Duplicate slug(s): ${preview.duplicateSlugs.join(', ')}`),
      400
    );
  }

  const dryRun = opts.dryRun !== false;
  if (dryRun) {
    return {
      dryRun: true,
      preview,
      projectsRestored: preview.toCreateProjects,
      projectsUpdated: opts.allowOverwriteConflicts ? preview.toConflictProjects.length : 0,
      projectsSkipped:
        preview.toSkipIdempotentProjects +
        (opts.allowOverwriteConflicts ? 0 : preview.toConflictProjects.length),
      downgradedToDraft: preview.wouldDowngradePublished.map((d) => d.slug),
      candidatesRestored: preview.toCreateCandidates,
      mediaRestored: opts.restoreMediaBlobs ? preview.mediaBlobsIncluded : 0,
      mediaErrors: [],
    };
  }

  assertWritableStorage();
  const useLocalCache = isLocalCacheModeActive();
  const payload = opts.rawPayload as PortfolioBackupPayload;
  const ws = readPortfolioWorkspace();

  let mediaRestored = 0;
  const mediaErrors: Array<{ filename: string; reason: string }> = [];
  if (opts.restoreMediaBlobs && Array.isArray(payload.mediaBlobs)) {
    for (const blob of payload.mediaBlobs) {
      try {
        savePortfolioMediaBase64({
          dataUrlOrBase64: blob.base64,
          mimeType: blob.mimeType,
          useLocalCacheOnly: useLocalCache,
          preferredFilename: blob.filename,
          expectedSha256: blob.sha256,
        });
        mediaRestored += 1;
      } catch (err) {
        mediaErrors.push({
          filename: blob.filename,
          reason: err instanceof Error ? err.message : 'Unable to restore media blob.',
        });
      }
    }
  }

  let projectsRestored = 0;
  let projectsUpdated = 0;
  let projectsSkipped = 0;
  const downgradedToDraft: string[] = [];

  for (const rawProj of payload.projects) {
    const slug = sanitizePortfolioSlug(String(rawProj.slug || rawProj.title || ''));
    if (!rawProj.title?.trim() || !slug || !SAFE_PORTFOLIO_SLUG_RE.test(slug)) {
      projectsSkipped += 1;
      continue;
    }
    if (rawProj.externalUrl && !isSafeHttpUrl(rawProj.externalUrl)) {
      projectsSkipped += 1;
      continue;
    }
    if (rawProj.featuredImageUrl && !isSafePortfolioImageUrl(rawProj.featuredImageUrl)) {
      projectsSkipped += 1;
      continue;
    }

    const existing = ws.projects.find((p) => p.id === rawProj.id || p.slug === slug);
    if (existing) {
      const same =
        existing.title === rawProj.title &&
        existing.status === rawProj.status &&
        existing.updatedAt === rawProj.updatedAt;
      if (same || !opts.allowOverwriteConflicts) {
        projectsSkipped += 1;
        continue;
      }
    }

    // Never allow backup restore to bypass the publication gate
    let safeStatus = cleanPublicationStatus(rawProj.status);
    let safeApproved = Boolean(rawProj.publicationApproved);
    const candidateDoc: PortfolioCaseStudyDoc = {
      schemaVersion: PORTFOLIO_PROJECT_SCHEMA_VERSION,
      id: existing?.id || cleanStr(rawProj.id, 80) || `pf-${crypto.randomBytes(6).toString('hex')}`,
      slug,
      title: cleanStr(rawProj.title, 160),
      isAnonymousTitle: Boolean(rawProj.isAnonymousTitle),
      category: cleanCategory(rawProj.category),
      relatedServiceRoutes: cleanStrArray(rawProj.relatedServiceRoutes, 10, 120).filter((r) =>
        ALLOWED_PORTFOLIO_SERVICE_ROUTES.has(r)
      ),
      technologies: cleanStrArray(rawProj.technologies, 16, 60),
      summary: cleanStr(rawProj.summary, 320),
      overview: cleanStr(rawProj.overview, 2400),
      fullDescription: cleanStr(rawProj.fullDescription || rawProj.overview, 2400),
      clientIndustry: cleanStr(rawProj.clientIndustry, 120),
      background: cleanStr(rawProj.background, 2000),
      requirements: cleanStrArray(rawProj.requirements, 15, 220),
      challenges: cleanStr(rawProj.challenges, 2000),
      solution: cleanStr(rawProj.solution, 2400),
      deliveredFunctionality: cleanStrArray(rawProj.deliveredFunctionality, 20, 220),
      verifiedOutcomes: cleanStrArray(rawProj.verifiedOutcomes, 12, 220),
      featuredImageUrl: cleanStr(rawProj.featuredImageUrl, 500),
      featuredImageAlt: cleanStr(rawProj.featuredImageAlt, 220),
      gallery: cleanGallery(rawProj.gallery),
      externalUrl: cleanStr(rawProj.externalUrl, 400),
      sourceType: cleanSourceType(rawProj.sourceType),
      sourceUrl: cleanStr(rawProj.sourceUrl, 400),
      attributionType: cleanAttribution(rawProj.attributionType),
      evidenceSummary: cleanStr(rawProj.evidenceSummary, 1000),
      missingInformation: cleanStr(rawProj.missingInformation, 1000),
      evidenceStatus: cleanVerificationStatus(rawProj.evidenceStatus),
      permissionStatus: cleanPermissionStatus(rawProj.permissionStatus),
      reviewerNotes: cleanStr(rawProj.reviewerNotes, 1500),
      seoTitle: cleanStr(rawProj.seoTitle, 80),
      seoDescription: cleanStr(rawProj.seoDescription, 180),
      status: safeStatus,
      publicationApproved: safeApproved,
      featuredOnHome: Boolean(rawProj.featuredOnHome),
      relatedProjectSlugs: cleanStrArray(rawProj.relatedProjectSlugs, 6, 80),
      sortOrder: typeof rawProj.sortOrder === 'number' ? rawProj.sortOrder : ws.projects.length + 1,
      lastMaterialChangeAt:
        typeof rawProj.lastMaterialChangeAt === 'string' ? rawProj.lastMaterialChangeAt : undefined,
      activityHistory: Array.isArray(rawProj.activityHistory)
        ? rawProj.activityHistory.slice(0, MAX_ACTIVITY_PER_PROJECT)
        : [],
      createdAt: rawProj.createdAt || new Date().toISOString(),
      updatedAt: rawProj.updatedAt || new Date().toISOString(),
      updatedBy: cleanStr(opts.actorLabel, 60) || 'backup-restore',
    };

    if (safeStatus === 'published' && getPortfolioPublicationBlockers(candidateDoc).length > 0) {
      safeStatus = 'draft';
      safeApproved = false;
      candidateDoc.status = safeStatus;
      candidateDoc.publicationApproved = safeApproved;
      downgradedToDraft.push(slug);
    }

    if (existing) {
      ws.projects = [...ws.projects.filter((p) => p.id !== existing.id), candidateDoc];
      projectsUpdated += 1;
    } else {
      ws.projects.push(candidateDoc);
      projectsRestored += 1;
    }
  }

  let candidatesRestored = 0;
  for (const c of payload.candidates) {
    if (!c || !c.id || !c.title?.trim()) continue;
    if (!ws.candidates.some((ex) => ex.id === c.id)) {
      ws.candidates.push({ ...c });
      candidatesRestored += 1;
    }
  }

  appendGlobalActivity(
    ws,
    makeActivityEntry(
      'backup_restored',
      'backup',
      `sha256:${payload.integrity.sha256.slice(0, 10)}`,
      `Restored backup (${projectsRestored} created, ${projectsUpdated} updated, ${projectsSkipped} skipped, ${mediaRestored} media restored, ${downgradedToDraft.length} downgraded to draft).`,
      opts.actorLabel
    )
  );
  writePortfolioWorkspaceAtomic(ws, { createRollbackSnapshot: true });

  return {
    dryRun: false,
    preview,
    projectsRestored,
    projectsUpdated,
    projectsSkipped,
    downgradedToDraft,
    candidatesRestored,
    mediaRestored,
    mediaErrors,
  };
}

export interface BulkImportRowOutcome {
  index: number;
  title: string;
  slug: string;
  status: 'imported' | 'updated' | 'skipped' | 'rejected';
  reasons: string[];
}

export interface BulkImportResult {
  dryRun: boolean;
  format: 'json' | 'csv';
  totalRows: number;
  imported: number;
  updated: number;
  skipped: number;
  rejected: number;
  rows: BulkImportRowOutcome[];
}

export function previewOrApplyBulkImport(opts: {
  format: 'json' | 'csv';
  content: string;
  dryRun?: boolean;
  updateExisting?: boolean;
  actorLabel?: string;
}): BulkImportResult {
  const dryRun = opts.dryRun !== false;
  if (!dryRun) assertWritableStorage();

  let rawRecords: Array<Record<string, unknown>> = [];
  if (opts.format === 'json') {
    let parsed: unknown;
    try {
      parsed = JSON.parse(opts.content);
    } catch {
      throw new PortfolioValidationError('Malformed JSON import payload.', 400);
    }
    if (Array.isArray(parsed)) {
      rawRecords = parsed.filter(
        (r): r is Record<string, unknown> => Boolean(r && typeof r === 'object' && !Array.isArray(r))
      );
    } else if (parsed && typeof parsed === 'object' && Array.isArray((parsed as Record<string, unknown>).projects)) {
      rawRecords = ((parsed as Record<string, unknown>).projects as unknown[]).filter(
        (r): r is Record<string, unknown> => Boolean(r && typeof r === 'object' && !Array.isArray(r))
      );
    } else {
      throw new PortfolioValidationError(
        'JSON import must be an array of projects or an object containing a "projects" array.',
        400
      );
    }
  } else {
    rawRecords = parseCsvRows(opts.content);
    if (rawRecords.length === 0) {
      throw new PortfolioValidationError(
        'CSV import must include a header row and at least one data row.',
        400
      );
    }
  }

  if (rawRecords.length > 100) {
    throw new PortfolioValidationError('Bulk import is limited to 100 records per batch.', 400);
  }

  const ws = readPortfolioWorkspace();
  const seenSlugsInBatch = new Set<string>();
  const rows: BulkImportRowOutcome[] = [];
  let imported = 0;
  let updated = 0;
  let skipped = 0;
  let rejected = 0;

  for (let i = 0; i < rawRecords.length; i += 1) {
    const rec = rawRecords[i];
    const reasons: string[] = [];
    const title = cleanStr(rec.title, 160);
    const rawSlug = typeof rec.slug === 'string' && rec.slug.trim() ? rec.slug : title;
    const slug = sanitizePortfolioSlug(rawSlug);

    if (!title) reasons.push('Missing required title.');
    if (!slug || !SAFE_PORTFOLIO_SLUG_RE.test(slug)) reasons.push('Missing or invalid slug.');
    if (slug && seenSlugsInBatch.has(slug)) reasons.push(`Duplicate slug "${slug}" within import batch.`);
    if (rec.category && !(PORTFOLIO_CATEGORIES as readonly string[]).includes(String(rec.category))) {
      reasons.push(`Unknown category "${String(rec.category)}".`);
    }
    const rawServices = cleanStrArray(rec.relatedServiceRoutes, 10, 120);
    const invalidServices = rawServices.filter((r) => !ALLOWED_PORTFOLIO_SERVICE_ROUTES.has(r));
    if (invalidServices.length > 0) {
      reasons.push(`Invalid service route(s): ${invalidServices.join(', ')}.`);
    }
    const extUrl = cleanStr(rec.externalUrl, 400);
    if (extUrl && !isSafeHttpUrl(extUrl)) {
      reasons.push('externalUrl must use http:// or https://.');
    }
    const srcUrl = cleanStr(rec.sourceUrl, 400);
    if (srcUrl && !isSafeHttpUrl(srcUrl)) {
      reasons.push('sourceUrl must use http:// or https://.');
    }
    const imgUrl = cleanStr(rec.featuredImageUrl, 500);
    if (imgUrl && !isSafePortfolioImageUrl(imgUrl)) {
      reasons.push('featuredImageUrl blocked (must be local upload or approved non-Fiverr HTTPS URL).');
    }

    if (reasons.length > 0) {
      rejected += 1;
      rows.push({ index: i + 1, title: title || '(untitled)', slug, status: 'rejected', reasons });
      continue;
    }

    seenSlugsInBatch.add(slug);
    const existing = ws.projects.find((p) => p.slug === slug);

    if (existing && !opts.updateExisting) {
      skipped += 1;
      rows.push({
        index: i + 1,
        title,
        slug,
        status: 'skipped',
        reasons: ['Existing slug preserved (enable "Update existing" to modify as draft).'],
      });
      continue;
    }

    const now = new Date().toISOString();
    // Bulk imports NEVER auto-publish!
    const doc: PortfolioCaseStudyDoc = {
      schemaVersion: PORTFOLIO_PROJECT_SCHEMA_VERSION,
      id: existing?.id || `pf-${crypto.randomBytes(6).toString('hex')}`,
      slug,
      title,
      isAnonymousTitle: String(rec.isAnonymousTitle).toLowerCase() === 'true' || rec.isAnonymousTitle === true,
      category: cleanCategory(rec.category),
      relatedServiceRoutes: rawServices,
      technologies: cleanStrArray(rec.technologies, 16, 60),
      summary: cleanStr(rec.summary, 320),
      overview: cleanStr(rec.overview, 2400),
      fullDescription: cleanStr(rec.fullDescription || rec.overview, 2400),
      clientIndustry: cleanStr(rec.clientIndustry, 120),
      background: cleanStr(rec.background, 2000),
      requirements: cleanStrArray(rec.requirements, 15, 220),
      challenges: cleanStr(rec.challenges, 2000),
      solution: cleanStr(rec.solution, 2400),
      deliveredFunctionality: cleanStrArray(rec.deliveredFunctionality, 20, 220),
      verifiedOutcomes: cleanStrArray(rec.verifiedOutcomes, 12, 220),
      featuredImageUrl: imgUrl,
      featuredImageAlt: cleanStr(rec.featuredImageAlt, 220),
      gallery: existing?.gallery || [],
      externalUrl: extUrl,
      sourceType: cleanSourceType(rec.sourceType),
      sourceUrl: srcUrl,
      attributionType: cleanAttribution(rec.attributionType),
      evidenceSummary: cleanStr(rec.evidenceSummary, 1000),
      missingInformation: cleanStr(rec.missingInformation, 1000),
      evidenceStatus:
        rec.evidenceStatus === 'not_publishable' || rec.evidenceStatus === 'partially_verified'
          ? rec.evidenceStatus
          : 'awaiting_approval',
      permissionStatus:
        rec.permissionStatus === 'declined' ||
        rec.permissionStatus === 'approved' ||
        rec.permissionStatus === 'anonymous_approved'
          ? rec.permissionStatus
          : 'pending',
      reviewerNotes: cleanStr(rec.reviewerNotes, 1500),
      seoTitle: cleanStr(rec.seoTitle, 80),
      seoDescription: cleanStr(rec.seoDescription, 180),
      status: 'draft',
      publicationApproved: false,
      featuredOnHome: false,
      relatedProjectSlugs: existing?.relatedProjectSlugs || [],
      sortOrder: existing?.sortOrder ?? ws.projects.length + 1,
      activityHistory: existing?.activityHistory || [],
      createdAt: existing?.createdAt || now,
      updatedAt: now,
      updatedBy: cleanStr(opts.actorLabel, 60) || 'bulk-import',
    };

    if (!dryRun) {
      ws.projects = [...ws.projects.filter((p) => p.id !== doc.id), doc];
    }

    if (existing) {
      updated += 1;
      rows.push({
        index: i + 1,
        title,
        slug,
        status: 'updated',
        reasons: ['Updated existing record as draft (re-approval required).'],
      });
    } else {
      imported += 1;
      rows.push({
        index: i + 1,
        title,
        slug,
        status: 'imported',
        reasons: ['Queued as private draft (never auto-published).'],
      });
    }
  }

  if (!dryRun && (imported > 0 || updated > 0)) {
    appendGlobalActivity(
      ws,
      makeActivityEntry(
        'bulk_imported',
        'workspace',
        `bulk-${opts.format}`,
        `Bulk ${opts.format.toUpperCase()} import: ${imported} imported, ${updated} updated, ${skipped} skipped, ${rejected} rejected (all saved as drafts).`,
        opts.actorLabel
      )
    );
    writePortfolioWorkspaceAtomic(ws, { createRollbackSnapshot: true, syncPublicSnapshot: false });
  }

  return {
    dryRun,
    format: opts.format,
    totalRows: rawRecords.length,
    imported,
    updated,
    skipped,
    rejected,
    rows,
  };
}

export function getPortfolioMediaAdminSummary() {
  const ws = readPortfolioWorkspace();
  const manifest = buildPortfolioAssetManifest(ws);
  return {
    storage: resolvePortfolioStorageStatus(),
    repoMediaDir: REPO_PORTFOLIO_MEDIA_DIR,
    cacheMediaDir: CACHE_PORTFOLIO_MEDIA_DIR,
    ...manifest,
    hasReadableMissing: (filename: string) => Boolean(readPortfolioMediaFile(filename)),
  };
}

export function getAdminPortfolioProjectPreview(idOrSlug: string): {
  project: PublicPortfolioCaseStudy;
  status: PortfolioPublicationStatus;
  isPublic: boolean;
  blockers: string[];
  completion: ReturnType<typeof getProjectCompletionChecklist>;
} | null {
  const clean = idOrSlug.trim().toLowerCase();
  if (!clean) return null;
  const ws = readPortfolioWorkspace();
  const doc = ws.projects.find(
    (p) => p.id.toLowerCase() === clean || p.slug.toLowerCase() === clean
  );
  if (!doc) return null;
  const blockers = getPortfolioPublicationBlockers(doc);
  return {
    project: toPublicPortfolioCaseStudy(doc),
    status: doc.status,
    isPublic: isPortfolioProjectPublic(doc),
    blockers,
    completion: getProjectCompletionChecklist(doc),
  };
}

export function updateFeaturedPortfolioProjects(
  featuredOrderedIds: string[],
  actorLabel = 'wpc-owner'
): {
  projects: PortfolioCaseStudyDoc[];
  featuredCount: number;
  storage: PortfolioStorageStatus;
} {
  assertWritableStorage();
  if (!Array.isArray(featuredOrderedIds)) {
    throw new PortfolioValidationError('featuredOrderedIds must be an array.', 400);
  }
  const cleanIds = Array.from(
    new Set(
      featuredOrderedIds
        .filter((item): item is string => typeof item === 'string')
        .map((s) => s.trim())
        .filter(Boolean)
    )
  ).slice(0, 12);

  const ws = readPortfolioWorkspace();
  const byId = new Map(ws.projects.map((p) => [p.id, p]));

  for (const id of cleanIds) {
    const proj = byId.get(id);
    if (!proj) {
      throw new PortfolioValidationError(`Portfolio project "${id}" was not found.`, 404);
    }
    if (!isPortfolioProjectPublic(proj)) {
      throw new PortfolioValidationError(
        `Only verified, approved, and published projects can be featured ("${proj.title}" is not public).`,
        400
      );
    }
  }

  const orderMap = new Map<string, number>();
  cleanIds.forEach((id, idx) => orderMap.set(id, idx + 1));

  const now = new Date().toISOString();
  ws.projects = ws.projects.map((proj) => {
    const nextOrder = orderMap.get(proj.id);
    const shouldFeature = nextOrder !== undefined;
    if (
      proj.featuredOnHome === shouldFeature &&
      (shouldFeature ? proj.featuredOrder === nextOrder : proj.featuredOrder === undefined)
    ) {
      return proj;
    }
    const next: PortfolioCaseStudyDoc = {
      ...proj,
      featuredOnHome: shouldFeature,
      ...(shouldFeature ? { featuredOrder: nextOrder } : {}),
      updatedAt: now,
      updatedBy: cleanStr(actorLabel, 60) || 'wpc-owner',
    };
    if (!shouldFeature) {
      delete next.featuredOrder;
    }
    return next;
  });

  appendGlobalActivity(
    ws,
    makeActivityEntry(
      'featured_updated',
      'workspace',
      'featured-showcase',
      `Updated homepage featured showcase order (${cleanIds.length} approved project${cleanIds.length === 1 ? '' : 's'}).`,
      actorLabel
    )
  );
  const storage = writePortfolioWorkspaceAtomic(ws, {
    createRollbackSnapshot: true,
    syncPublicSnapshot: true,
  });
  return {
    projects: listAdminPortfolioProjects(),
    featuredCount: cleanIds.length,
    storage,
  };
}
