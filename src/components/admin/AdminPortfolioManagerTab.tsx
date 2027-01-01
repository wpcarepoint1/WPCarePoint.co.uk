import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Database,
  Edit3,
  ExternalLink,
  Eye,
  History,
  ImagePlus,
  Plus,
  Search,
  ShieldCheck,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  filterProjectsByAdminView,
  getCandidateAuditCompletion,
  getPortfolioPublicationBlockers,
  getProjectCompletionChecklist,
  isPortfolioProjectPublic,
  PORTFOLIO_ATTRIBUTION_LABELS,
  PORTFOLIO_CATEGORIES,
  PORTFOLIO_PERMISSION_META,
  PORTFOLIO_SERVICE_OPTIONS,
  PORTFOLIO_SOURCE_LABELS,
  PORTFOLIO_VERIFICATION_META,
  PORTFOLIO_VERIFICATION_STATUSES,
  sanitizePortfolioSlug,
  toPublicPortfolioCaseStudy,
  type PortfolioActivityEntry,
  type PortfolioAdminFilterView,
  type PortfolioAssetManifestEntry,
  type PortfolioAttributionType,
  type PortfolioCaseStudyDoc,
  type PortfolioCategory,
  type PortfolioGalleryImage,
  type PortfolioImportCandidate,
  type PortfolioPermissionStatus,
  type PortfolioPublicationStatus,
  type PortfolioSourceType,
  type PortfolioStorageStatus,
  type PortfolioVerificationStatus,
  type PublicPortfolioCaseStudy,
} from '../../lib/portfolioTypes';
import { PortfolioCaseStudyArticle } from '../portfolio/PortfolioCaseStudyView';
import { PortfolioProjectCard } from '../portfolio/PortfolioProjectCard';
import { PortfolioBackupImportPanel } from './PortfolioBackupImportPanel';
import { PortfolioMediaLibraryPanel } from './PortfolioMediaLibraryPanel';

interface AdminPortfolioManagerTabProps {
  authToken: string;
  onUnauthorized?: () => void;
}

interface MediaSummaryPayload {
  assets: PortfolioAssetManifestEntry[];
  missingReferences: Array<{
    filename: string;
    projectIds: string[];
    slugs: string[];
    published: boolean;
  }>;
  duplicateCount: number;
  unusedCount: number;
}

type SubTab = 'projects' | 'featured' | 'candidates' | 'backup' | 'media' | 'activity';

const INPUT_CLS =
  'w-full rounded-xl border border-[#ccd9e0] bg-white px-3 py-2 text-sm text-[#003b4f] focus:border-[#00749c] focus:outline-none';

const PAGE_SIZE = 10;

const PROJECT_VIEWS: Array<{ id: PortfolioAdminFilterView; label: string }> = [
  { id: 'all', label: 'All Projects' },
  { id: 'draft', label: 'Drafts' },
  { id: 'awaiting_evidence', label: 'Awaiting Evidence' },
  { id: 'awaiting_permission', label: 'Awaiting Permission' },
  { id: 'ready_for_review', label: 'Ready for Review' },
  { id: 'published', label: 'Published' },
  { id: 'archived', label: 'Archived' },
];

function emptyProjectDraft(): Partial<PortfolioCaseStudyDoc> {
  return {
    title: '',
    slug: '',
    isAnonymousTitle: false,
    category: 'Website Development',
    relatedServiceRoutes: [],
    technologies: [],
    summary: '',
    overview: '',
    fullDescription: '',
    clientIndustry: '',
    background: '',
    requirements: [],
    challenges: '',
    solution: '',
    deliveredFunctionality: [],
    verifiedOutcomes: [],
    featuredImageUrl: '',
    featuredImageAlt: '',
    gallery: [],
    externalUrl: '',
    sourceType: 'fiverr',
    sourceUrl: '',
    attributionType: 'founder_led_freelance',
    evidenceSummary: '',
    missingInformation: '',
    evidenceStatus: 'awaiting_approval',
    permissionStatus: 'pending',
    reviewerNotes: '',
    seoTitle: '',
    seoDescription: '',
    status: 'draft',
    publicationApproved: false,
    featuredOnHome: false,
    relatedProjectSlugs: [],
    sortOrder: 1,
  };
}

function getStorageBannerClass(storage: PortfolioStorageStatus | null): string {
  if (!storage || storage.mode === 'unconfigured') {
    return 'border-red-200 bg-red-50 text-red-900';
  }
  if (storage.mode === 'repository_backed') {
    return 'border-[#b4dfee] bg-[#f0f9fc] text-[#003b4f]';
  }
  if (storage.mode === 'durable_connected') {
    return 'border-[#b3e4cc] bg-[#e7f7ef] text-[#0d653b]';
  }
  return 'border-[#f6dc9c] bg-[#fefaf0] text-[#6f4300]';
}

export function AdminPortfolioManagerTab({
  authToken,
  onUnauthorized,
}: AdminPortfolioManagerTabProps) {
  const [subTab, setSubTab] = useState<SubTab>('projects');
  const [projects, setProjects] = useState<PortfolioCaseStudyDoc[]>([]);
  const [candidates, setCandidates] = useState<PortfolioImportCandidate[]>([]);
  const [activityLog, setActivityLog] = useState<PortfolioActivityEntry[]>([]);
  const [mediaSummary, setMediaSummary] = useState<MediaSummaryPayload | null>(null);
  const [storage, setStorage] = useState<PortfolioStorageStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Operational filter / search / pagination
  const [activeView, setActiveView] = useState<PortfolioAdminFilterView>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [page, setPage] = useState(1);

  // Project editor state
  const [editing, setEditing] = useState<Partial<PortfolioCaseStudyDoc> | null>(null);
  const [confirmReReview, setConfirmReReview] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [techText, setTechText] = useState('');
  const [reqText, setReqText] = useState('');
  const [funcText, setFuncText] = useState('');
  const [outcomesText, setOutcomesText] = useState('');

  // Candidate editor state
  const [candForm, setCandForm] = useState<Partial<PortfolioImportCandidate> | null>(null);
  const [candTechText, setCandTechText] = useState('');

  // Featured showcase ordering state
  const [featuredIds, setFeaturedIds] = useState<string[]>([]);
  const [savingFeatured, setSavingFeatured] = useState(false);

  // Authenticated layout preview modal state
  const [previewLoadingId, setPreviewLoadingId] = useState<string | null>(null);
  const [previewState, setPreviewState] = useState<{
    project: PublicPortfolioCaseStudy;
    status: string;
    isPublic: boolean;
    blockers: string[];
    completion: { completed: number; total: number; percent: number };
  } | null>(null);

  const authHeaders = useCallback(
    () => ({
      'Content-Type': 'application/json',
      Authorization: `Bearer ${authToken}`,
    }),
    [authToken]
  );

  const loadAll = useCallback(async () => {
    if (!authToken) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/portfolio-projects', {
        headers: { Authorization: `Bearer ${authToken}` },
        cache: 'no-store',
      });
      if (res.status === 401) {
        onUnauthorized?.();
        return;
      }
      if (!res.ok) throw new Error('Unable to load portfolio workspace.');
      const data = (await res.json()) as {
        projects?: PortfolioCaseStudyDoc[];
        candidates?: PortfolioImportCandidate[];
        activityLog?: PortfolioActivityEntry[];
        mediaSummary?: MediaSummaryPayload;
        storage?: PortfolioStorageStatus;
      };
      const loadedProjects = Array.isArray(data.projects) ? data.projects : [];
      setProjects(loadedProjects);
      setFeaturedIds(
        loadedProjects
          .filter((p) => isPortfolioProjectPublic(p) && p.featuredOnHome)
          .sort((a, b) => {
            const oa = typeof a.featuredOrder === 'number' ? a.featuredOrder : a.sortOrder;
            const ob = typeof b.featuredOrder === 'number' ? b.featuredOrder : b.sortOrder;
            return oa - ob;
          })
          .map((p) => p.id)
      );
      setCandidates(Array.isArray(data.candidates) ? data.candidates : []);
      setActivityLog(Array.isArray(data.activityLog) ? data.activityLog : []);
      setMediaSummary(data.mediaSummary ?? null);
      setStorage(data.storage ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load portfolio.');
    } finally {
      setLoading(false);
    }
  }, [authToken, onUnauthorized]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (!previewState) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPreviewState(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [previewState]);

  const filteredProjects = useMemo(() => {
    const viewMatched = filterProjectsByAdminView(projects, activeView);
    const q = searchQuery.trim().toLowerCase();
    return viewMatched.filter((p) => {
      if (categoryFilter !== 'ALL' && p.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.slug.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        (p.technologies || []).some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [projects, activeView, categoryFilter, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredProjects.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedProjects = filteredProjects.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const openProjectEditor = (proj: Partial<PortfolioCaseStudyDoc>) => {
    setError(null);
    setNotice(null);
    setConfirmReReview(false);
    setEditing({ ...proj });
    setTechText((proj.technologies || []).join(', '));
    setReqText((proj.requirements || []).join('\n'));
    setFuncText((proj.deliveredFunctionality || []).join('\n'));
    setOutcomesText((proj.verifiedOutcomes || []).join('\n'));
  };

  const openCandidateEditor = (cand: Partial<PortfolioImportCandidate>) => {
    setError(null);
    setNotice(null);
    setCandForm({ ...cand });
    setCandTechText((cand.technologies || []).join(', '));
  };

  const handleImageUpload = async (file: File, target: 'featured' | 'gallery') => {
    if (!editing) return;
    const allowed = ['image/png', 'image/jpeg', 'image/webp', 'image/avif'];
    if (!allowed.includes(file.type)) {
      setError('Only PNG, JPEG, WebP, or AVIF images are allowed (SVG blocked).');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError('Image exceeds the 2 MB upload limit.');
      return;
    }
    setUploadingImage(true);
    setError(null);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Failed to read selected file.'));
        reader.readAsDataURL(file);
      });
      const res = await fetch('/api/admin/portfolio-media', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ dataUrl, mimeType: file.type }),
      });
      const payload = (await res.json()) as {
        url?: string;
        duplicateOfFilename?: string;
        storageLocation?: string;
        error?: string;
      };
      if (res.status === 401) {
        onUnauthorized?.();
        return;
      }
      if (!res.ok || !payload.url) {
        throw new Error(payload.error || 'Image upload failed.');
      }
      if (target === 'featured') {
        setEditing((prev) =>
          prev ? { ...prev, featuredImageUrl: payload.url } : prev
        );
      } else {
        const item: PortfolioGalleryImage = {
          url: payload.url,
          alt: editing.featuredImageAlt || 'Approved project screenshot',
          kind: 'standard',
        };
        setEditing((prev) =>
          prev ? { ...prev, gallery: [...(prev.gallery || []), item] } : prev
        );
      }
      setNotice(
        `Image uploaded to ${payload.storageLocation === 'repository' ? 'content/portfolio/media/' : 'local cache'}${payload.duplicateOfFilename ? ` (note: duplicate of ${payload.duplicateOfFilename})` : ''}.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSaveProject = async (e: FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const payload = {
        ...editing,
        confirmReReview,
        slug: editing.slug?.trim() || sanitizePortfolioSlug(editing.title || ''),
        fullDescription: editing.overview || editing.fullDescription || '',
        technologies: techText
          .split(/,|\r?\n/)
          .map((s) => s.trim())
          .filter(Boolean),
        requirements: reqText
          .split(/\r?\n/)
          .map((s) => s.trim())
          .filter(Boolean),
        deliveredFunctionality: funcText
          .split(/\r?\n/)
          .map((s) => s.trim())
          .filter(Boolean),
        verifiedOutcomes: outcomesText
          .split(/\r?\n/)
          .map((s) => s.trim())
          .filter(Boolean),
      };
      const url = editing.id
        ? `/api/admin/portfolio-projects/${encodeURIComponent(editing.id)}`
        : '/api/admin/portfolio-projects';
      const res = await fetch(url, {
        method: editing.id ? 'PUT' : 'POST',
        headers: authHeaders(),
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as PortfolioCaseStudyDoc & {
        error?: string;
        reReviewTriggered?: boolean;
        reReviewReasons?: string[];
        storage?: PortfolioStorageStatus;
      };
      if (res.status === 401) {
        onUnauthorized?.();
        return;
      }
      if (!res.ok) {
        throw new Error(data.error || 'Could not save project.');
      }

      const modeHint =
        data.storage?.mode === 'repository_backed'
          ? 'Saved to content/portfolio/workspace.json (commit to Git for permanent static deployment).'
          : data.storage?.mode === 'durable_connected'
            ? 'Confirmed saved in durable storage.'
            : 'Saved to local development cache only (not production-durable).';

      if (data.reReviewTriggered) {
        setNotice(
          `Material change detected (${(data.reReviewReasons || []).join(', ')}). "${data.title}" was automatically returned to draft for re-review. ${modeHint}`
        );
      } else {
        setNotice(`Saved "${data.title}" (${data.status}). ${modeHint}`);
      }
      setEditing(null);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteProject = async (id: string, title: string) => {
    setError(null);
    const res = await fetch(`/api/admin/portfolio-projects/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${authToken}` },
    });
    if (res.status === 401) {
      onUnauthorized?.();
      return;
    }
    if (!res.ok) {
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      setError(body.error || `Could not delete "${title}".`);
      return;
    }
    setNotice(`Deleted "${title}".`);
    await loadAll();
  };

  const handleSaveCandidate = async (e: FormEvent) => {
    e.preventDefault();
    if (!candForm) return;
    setError(null);
    const res = await fetch('/api/admin/portfolio-candidates', {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({
        ...candForm,
        technologies: candTechText
          .split(/,|\r?\n/)
          .map((s) => s.trim())
          .filter(Boolean),
      }),
    });
    const data = (await res.json()) as PortfolioImportCandidate & { error?: string };
    if (res.status === 401) {
      onUnauthorized?.();
      return;
    }
    if (!res.ok) {
      setError(data.error || 'Could not save candidate.');
      return;
    }
    setNotice(`Saved audit candidate "${data.title}" to workspace.`);
    setCandForm(null);
    await loadAll();
  };

  const handleConvertCandidateToDraft = (cand: PortfolioImportCandidate) => {
    setSubTab('projects');
    openProjectEditor({
      ...emptyProjectDraft(),
      title: cand.title.replace(/\s+—.*$/, '').trim(),
      category: cand.category,
      relatedServiceRoutes: cand.relatedServiceRoutes || [],
      technologies: cand.technologies || [],
      externalUrl: cand.publicProjectUrl || '',
      overview: cand.workDelivered || '',
      challenges: cand.technicalChallenge || '',
      solution: cand.implementedSolution || '',
      sourceType: cand.sourceUrl.includes('fiverr.com') ? 'fiverr' : 'direct_client',
      sourceUrl: cand.sourceUrl.startsWith('http') ? cand.sourceUrl : '',
      attributionType: cand.attributionType,
      evidenceSummary: cand.availableEvidence,
      missingInformation: cand.missingInformation,
      evidenceStatus:
        cand.verificationStatus === 'verified' ? 'partially_verified' : cand.verificationStatus,
      permissionStatus: cand.permissionStatus,
      reviewerNotes: cand.reviewerNotes,
      status: 'draft',
      publicationApproved: false,
    });
  };

  const moveGalleryItem = (index: number, delta: -1 | 1) => {
    if (!editing) return;
    const list = [...(editing.gallery || [])];
    const target = index + delta;
    if (target < 0 || target >= list.length) return;
    const [item] = list.splice(index, 1);
    list.splice(target, 0, item);
    setEditing({ ...editing, gallery: list });
  };

  const updateGalleryItem = (index: number, patch: Partial<PortfolioGalleryImage>) => {
    if (!editing) return;
    const list = [...(editing.gallery || [])];
    if (!list[index]) return;
    list[index] = { ...list[index], ...patch };
    setEditing({ ...editing, gallery: list });
  };

  const removeGalleryItem = (index: number) => {
    if (!editing) return;
    setEditing({
      ...editing,
      gallery: (editing.gallery || []).filter((_, i) => i !== index),
    });
  };

  const handlePreviewSavedProject = async (id: string) => {
    setPreviewLoadingId(id);
    setError(null);
    try {
      const res = await fetch(`/api/admin/portfolio-projects/${encodeURIComponent(id)}/preview`, {
        headers: { Authorization: `Bearer ${authToken}` },
        cache: 'no-store',
      });
      if (res.status === 401) {
        onUnauthorized?.();
        return;
      }
      const data = (await res.json()) as {
        project?: PublicPortfolioCaseStudy;
        status?: string;
        isPublic?: boolean;
        blockers?: string[];
        completion?: { completed: number; total: number; percent: number };
        error?: string;
      };
      if (!res.ok || !data.project) {
        throw new Error(data.error || 'Could not load project preview.');
      }
      setPreviewState({
        project: data.project,
        status: data.status || 'draft',
        isPublic: Boolean(data.isPublic),
        blockers: Array.isArray(data.blockers) ? data.blockers : [],
        completion: data.completion || { completed: 0, total: 13, percent: 0 },
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Preview failed.');
    } finally {
      setPreviewLoadingId(null);
    }
  };

  const handlePreviewDraftInEditor = () => {
    if (!editing) return;
    const slug = editing.slug?.trim() || sanitizePortfolioSlug(editing.title || '') || 'draft-preview';
    const synthetic: PortfolioCaseStudyDoc = {
      schemaVersion: 'wpcarepoint-portfolio-project/v2',
      id: editing.id || 'preview',
      slug,
      title: editing.title?.trim() || 'Untitled Draft Project',
      isAnonymousTitle: Boolean(editing.isAnonymousTitle),
      category: editing.category || 'Website Development',
      relatedServiceRoutes: editing.relatedServiceRoutes || [],
      technologies: techText
        .split(/,|\r?\n/)
        .map((s) => s.trim())
        .filter(Boolean),
      summary: editing.summary?.trim() || '',
      overview: editing.overview?.trim() || editing.fullDescription?.trim() || '',
      fullDescription: editing.fullDescription?.trim() || editing.overview?.trim() || '',
      clientIndustry: editing.clientIndustry?.trim() || '',
      background: editing.background?.trim() || '',
      requirements: reqText
        .split(/\r?\n/)
        .map((s) => s.trim())
        .filter(Boolean),
      challenges: editing.challenges?.trim() || '',
      solution: editing.solution?.trim() || '',
      deliveredFunctionality: funcText
        .split(/\r?\n/)
        .map((s) => s.trim())
        .filter(Boolean),
      verifiedOutcomes: outcomesText
        .split(/\r?\n/)
        .map((s) => s.trim())
        .filter(Boolean),
      featuredImageUrl: editing.featuredImageUrl?.trim() || '',
      featuredImageAlt: editing.featuredImageAlt?.trim() || editing.title?.trim() || 'Project preview image',
      gallery: editing.gallery || [],
      externalUrl: editing.externalUrl?.trim() || '',
      sourceType: editing.sourceType || 'direct_client',
      sourceUrl: '',
      attributionType: editing.attributionType || 'founder_led_freelance',
      evidenceSummary: '',
      missingInformation: '',
      evidenceStatus: editing.evidenceStatus || 'awaiting_approval',
      permissionStatus: editing.permissionStatus || 'pending',
      reviewerNotes: '',
      seoTitle: editing.seoTitle?.trim() || '',
      seoDescription: editing.seoDescription?.trim() || '',
      status: editing.status || 'draft',
      publicationApproved: Boolean(editing.publicationApproved),
      featuredOnHome: Boolean(editing.featuredOnHome),
      featuredOrder: editing.featuredOrder,
      relatedProjectSlugs: editing.relatedProjectSlugs || [],
      sortOrder: editing.sortOrder ?? 1,
      createdAt: editing.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      updatedBy: editing.updatedBy || 'wpc-owner',
    };
    const checklist = getProjectCompletionChecklist(synthetic);
    setPreviewState({
      project: toPublicPortfolioCaseStudy(synthetic),
      status: synthetic.status,
      isPublic: isPortfolioProjectPublic(synthetic),
      blockers: getPortfolioPublicationBlockers(synthetic),
      completion: {
        completed: checklist.completed,
        total: checklist.total,
        percent: checklist.percent,
      },
    });
  };

  const publishedProjects = useMemo(
    () => projects.filter((p) => isPortfolioProjectPublic(p)),
    [projects]
  );

  const featuredOrderedProjects = useMemo(() => {
    const byId = new Map(publishedProjects.map((p) => [p.id, p]));
    return featuredIds.map((id) => byId.get(id)).filter((p): p is PortfolioCaseStudyDoc => Boolean(p));
  }, [featuredIds, publishedProjects]);

  const toggleFeaturedId = (id: string) => {
    setFeaturedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const moveFeaturedId = (index: number, delta: -1 | 1) => {
    setFeaturedIds((prev) => {
      const target = index + delta;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      const [item] = next.splice(index, 1);
      next.splice(target, 0, item);
      return next;
    });
  };

  const handleSaveFeatured = async () => {
    setSavingFeatured(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch('/api/admin/portfolio-featured', {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify({ featuredOrderedIds: featuredIds }),
      });
      if (res.status === 401) {
        onUnauthorized?.();
        return;
      }
      const data = (await res.json()) as { featuredCount?: number; error?: string };
      if (!res.ok) {
        throw new Error(data.error || 'Could not update Featured Showcase.');
      }
      setNotice(`Saved Featured Showcase order (${data.featuredCount ?? featuredIds.length} project(s)).`);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Featured Showcase save failed.');
    } finally {
      setSavingFeatured(false);
    }
  };

  const editingSnapshot = editing
    ? {
        ...editing,
        slug: editing.slug?.trim() || sanitizePortfolioSlug(editing.title || ''),
        technologies: techText
          .split(/,|\r?\n/)
          .map((s) => s.trim())
          .filter(Boolean),
        requirements: reqText
          .split(/\r?\n/)
          .map((s) => s.trim())
          .filter(Boolean),
        deliveredFunctionality: funcText
          .split(/\r?\n/)
          .map((s) => s.trim())
          .filter(Boolean),
        verifiedOutcomes: outcomesText
          .split(/\r?\n/)
          .map((s) => s.trim())
          .filter(Boolean),
      }
    : null;

  const currentBlockers = editingSnapshot ? getPortfolioPublicationBlockers(editingSnapshot) : [];
  const currentChecklist = editingSnapshot ? getProjectCompletionChecklist(editingSnapshot) : null;

  return (
    <div className="space-y-6">
      {/* Honest Storage Mode Status Banner */}
      <div className={`rounded-2xl border px-4 py-3 text-xs sm:text-sm flex items-start gap-2.5 ${getStorageBannerClass(storage)}`}>
        {storage?.mode === 'repository_backed' ? (
          <Database className="h-4 w-4 shrink-0 mt-0.5 text-[#00749c]" aria-hidden="true" />
        ) : (
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-[#a16207]" aria-hidden="true" />
        )}
        <div className="space-y-0.5">
          <p>
            <strong className="font-semibold">
              Storage Mode: {storage?.label || 'Checking storage…'}
            </strong>{' '}
            {storage?.note}
          </p>
          {storage?.missingDependencies?.length ? (
            <p className="text-[11px] opacity-85">
              Production note: {storage.missingDependencies.join(' ')}
            </p>
          ) : null}
        </div>
      </div>

      {/* Primary Workspace Sub-Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#dde6eb] pb-3">
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'projects' as const, label: `Projects (${projects.length})` },
            { id: 'featured' as const, label: `Featured Showcase (${publishedProjects.filter((p) => p.featuredOnHome).length})` },
            { id: 'candidates' as const, label: `Import Register (${candidates.length})` },
            { id: 'backup' as const, label: 'Backup & Restore' },
            { id: 'media' as const, label: `Media Library (${mediaSummary?.assets.length ?? 0})` },
            { id: 'activity' as const, label: `Activity (${activityLog.length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={`min-h-[38px] rounded-xl px-3.5 text-xs sm:text-sm font-semibold cursor-pointer ${
                subTab === tab.id
                  ? 'bg-[#003b4f] text-white'
                  : 'bg-[#f4f8fa] text-[#003b4f] border border-[#d6e2e8]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-2">
          <a
            href="/portfolio/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#d6e2e8] bg-white px-3 text-xs font-semibold text-[#003b4f] hover:border-[#00749c]"
          >
            <span>Open Public /portfolio/</span>
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
          {subTab === 'projects' && (
            <button
              type="button"
              disabled={storage ? !storage.writable : false}
              onClick={() => openProjectEditor(emptyProjectDraft())}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#00749c] hover:bg-[#003b4f] text-white px-4 text-xs font-semibold cursor-pointer disabled:opacity-50"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Add Project</span>
            </button>
          )}
          {subTab === 'candidates' && (
            <button
              type="button"
              disabled={storage ? !storage.writable : false}
              onClick={() =>
                openCandidateEditor({
                  sourceUrl: '',
                  sourceDescription: '',
                  title: '',
                  category: 'WordPress',
                  relatedServiceRoutes: [],
                  technologies: [],
                  availableEvidence: '',
                  missingInformation: '',
                  attributionType: 'founder_led_freelance',
                  permissionStatus: 'pending',
                  verificationStatus: 'awaiting_approval',
                  publicationStatus: 'not_imported',
                  reviewerNotes: '',
                })
              }
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#00749c] hover:bg-[#003b4f] text-white px-4 text-xs font-semibold cursor-pointer disabled:opacity-50"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Add Candidate</span>
            </button>
          )}
        </div>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs sm:text-sm text-red-800">
          {error}
        </div>
      )}
      {notice && (
        <div role="status" className="rounded-xl border border-[#b3e4cc] bg-[#e7f7ef] px-4 py-3 text-xs sm:text-sm text-[#0d653b]">
          {notice}
        </div>
      )}

      {loading ? (
        <div className="rounded-2xl border border-[#dde6eb] bg-white p-8 text-sm text-[#57626c]">
          Loading portfolio workspace…
        </div>
      ) : subTab === 'backup' ? (
        <PortfolioBackupImportPanel
          authToken={authToken}
          storage={storage}
          onUnauthorized={onUnauthorized}
          onChanged={loadAll}
        />
      ) : subTab === 'media' ? (
        <PortfolioMediaLibraryPanel
          authToken={authToken}
          storage={storage}
          projects={projects}
          mediaSummary={mediaSummary}
          onUnauthorized={onUnauthorized}
          onChanged={loadAll}
        />
      ) : subTab === 'activity' ? (
        <div className="rounded-2xl border border-[#dde6eb] bg-white p-5 space-y-3">
          <div className="flex items-center gap-2 text-[#003b4f]">
            <History className="h-4 w-4 text-[#00749c]" aria-hidden="true" />
            <h3 className="text-sm font-semibold">Portfolio Activity &amp; Audit History</h3>
          </div>
          {activityLog.length === 0 ? (
            <p className="text-xs text-[#57626c]">No activity recorded yet.</p>
          ) : (
            <div className="space-y-2">
              {activityLog.map((ev) => (
                <div
                  key={ev.id}
                  className="rounded-xl border border-[#e6eef2] bg-[#fbfdfe] px-3.5 py-2.5 text-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5"
                >
                  <div>
                    <span className="font-mono text-[10px] uppercase rounded bg-[#eef4f7] text-[#003b4f] px-1.5 py-0.5 mr-2">
                      {ev.action}
                    </span>
                    <span className="text-[#003b4f]">{ev.summary}</span>
                  </div>
                  <span className="text-[11px] text-[#57626c] shrink-0">
                    {ev.actor} · {new Date(ev.timestamp).toLocaleString('en-GB')}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : subTab === 'featured' ? (
        <div className="space-y-6">
          <div className="rounded-2xl border border-[#dde6eb] bg-white p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1">
                <h3 className="text-base font-semibold text-[#003b4f] flex items-center gap-2">
                  <Star className="h-4 w-4 text-[#00749c]" aria-hidden="true" />
                  <span>Featured Showcase</span>
                </h3>
                <p className="text-xs text-[#57626c] max-w-2xl">
                  Only verified, published projects with confirmed client permission can be featured on the homepage and portfolio lead slot. Drafts, unverified records, and archived projects are automatically excluded.
                </p>
              </div>
              <button
                type="button"
                disabled={savingFeatured || (storage ? !storage.writable : false) || publishedProjects.length === 0}
                onClick={() => void handleSaveFeatured()}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#00749c] hover:bg-[#003b4f] text-white px-4 text-xs sm:text-sm font-semibold cursor-pointer disabled:opacity-50"
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                <span>{savingFeatured ? 'Saving…' : 'Save Featured Order'}</span>
              </button>
            </div>

            {publishedProjects.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#ccd9e0] bg-[#f7f9fa] p-6 text-center space-y-1.5">
                <p className="text-sm font-semibold text-[#003b4f]">No published projects available to feature yet.</p>
                <p className="text-xs text-[#57626c] max-w-lg mx-auto">
                  Complete verification, client permission approval, and publication for a project in the Projects tab before selecting it for the Featured Showcase.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="space-y-2.5">
                  <h4 className="text-xs font-mono font-semibold uppercase tracking-wider text-[#00749c]">
                    Published Projects ({publishedProjects.length})
                  </h4>
                  <div className="space-y-2">
                    {publishedProjects.map((p) => {
                      const isFeatured = featuredIds.includes(p.id);
                      return (
                        <div
                          key={p.id}
                          className="rounded-xl border border-[#dde6eb] bg-[#fbfdfe] p-3 flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <p className="text-xs sm:text-sm font-semibold text-[#003b4f] truncate">{p.title}</p>
                            <p className="text-[11px] text-[#57626c] truncate">
                              /portfolio/{p.slug}/ · {p.category}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => toggleFeaturedId(p.id)}
                            className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                              isFeatured
                                ? 'bg-[#003b4f] text-white'
                                : 'border border-[#00749c] bg-white text-[#00749c] hover:bg-[#00749c] hover:text-white'
                            }`}
                          >
                            {isFeatured ? 'Featured' : 'Feature'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2.5">
                  <h4 className="text-xs font-mono font-semibold uppercase tracking-wider text-[#00749c]">
                    Homepage Order ({featuredOrderedProjects.length})
                  </h4>
                  {featuredOrderedProjects.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-[#ccd9e0] p-4 text-xs text-[#57626c]">
                      Select one or more published projects to set their homepage showcase order.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {featuredOrderedProjects.map((p, idx) => (
                        <div
                          key={p.id}
                          className="rounded-xl border border-[#b4dfee] bg-[#f0f9fc] p-3 flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <p className="text-xs sm:text-sm font-semibold text-[#003b4f] truncate">
                              <span className="font-mono text-[#00749c] mr-2">#{idx + 1}</span>
                              {p.title}
                            </p>
                            <p className="text-[11px] text-[#57626c]">
                              {idx === 0 ? 'Lead Featured Slot' : `Secondary Showcase Slot ${idx + 1}`}
                            </p>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              aria-label={`Move ${p.title} up`}
                              disabled={idx === 0}
                              onClick={() => moveFeaturedId(idx, -1)}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#c5d6de] bg-white text-[#003b4f] disabled:opacity-40 cursor-pointer"
                            >
                              <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              aria-label={`Move ${p.title} down`}
                              disabled={idx === featuredOrderedProjects.length - 1}
                              onClick={() => moveFeaturedId(idx, 1)}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#c5d6de] bg-white text-[#003b4f] disabled:opacity-40 cursor-pointer"
                            >
                              <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              aria-label={`Remove ${p.title} from featured`}
                              onClick={() => toggleFeaturedId(p.id)}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#c5d6de] bg-white text-red-600 hover:bg-red-50 cursor-pointer"
                            >
                              <X className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {featuredOrderedProjects.length > 0 && (
            <div className="rounded-2xl border border-[#dde6eb] bg-[#f7f9fa] p-5 sm:p-6 space-y-4">
              <p className="text-xs font-mono font-semibold uppercase tracking-wider text-[#00749c]">
                Live Homepage Showcase Preview
              </p>
              <PortfolioProjectCard
                project={toPublicPortfolioCaseStudy(featuredOrderedProjects[0])}
                variant="featured"
              />
              {featuredOrderedProjects.length > 1 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {featuredOrderedProjects.slice(1, 3).map((p) => (
                    <PortfolioProjectCard
                      key={p.id}
                      project={toPublicPortfolioCaseStudy(p)}
                      variant="preview"
                    />
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      ) : subTab === 'projects' ? (
        <div className="space-y-5">
          {/* Operational View Filters */}
          <div className="flex flex-wrap gap-2">
            {PROJECT_VIEWS.map((view) => {
              const count = filterProjectsByAdminView(projects, view.id).length;
              return (
                <button
                  key={view.id}
                  type="button"
                  onClick={() => {
                    setActiveView(view.id);
                    setPage(1);
                  }}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                    activeView === view.id
                      ? 'border-[#00749c] bg-[#e6f5fa] text-[#003b4f]'
                      : 'border-[#dde6eb] bg-white text-[#57626c] hover:text-[#003b4f]'
                  }`}
                >
                  {view.label} ({count})
                </button>
              );
            })}
          </div>

          {/* Search & Category Filter */}
          <div className="flex flex-col sm:flex-row gap-3">
            <label className="relative flex-1 block">
              <Search className="h-4 w-4 text-[#57626c] absolute left-3 top-2.5" aria-hidden="true" />
              <input
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Search title, slug, category, or technology…"
                className="w-full rounded-xl border border-[#ccd9e0] bg-white pl-9 pr-3 py-2 text-xs sm:text-sm text-[#003b4f] focus:border-[#00749c] focus:outline-none"
              />
            </label>
            <select
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter projects by category"
              className="rounded-xl border border-[#ccd9e0] bg-white px-3 py-2 text-xs sm:text-sm text-[#003b4f]"
            >
              <option value="ALL">All Categories</option>
              {PORTFOLIO_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          {editing && (
            <form
              onSubmit={handleSaveProject}
              className="rounded-2xl border border-[#00749c]/40 bg-white p-5 sm:p-6 space-y-5 shadow-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e9eff2] pb-3">
                <h3 className="text-base font-semibold text-[#003b4f]">
                  {editing.id ? `Edit Project: ${editing.title}` : 'New Portfolio Project'}
                </h3>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={handlePreviewDraftInEditor}
                    className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[#00749c] bg-white px-3 text-xs font-semibold text-[#00749c] hover:bg-[#00749c] hover:text-white cursor-pointer"
                  >
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Preview Public Layout</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditing(null)}
                    className="text-xs font-semibold text-[#57626c] hover:text-[#003b4f] cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </div>

              {/* 13-Step Case Study Completion Checklist */}
              {currentChecklist && (
                <div className="rounded-xl border border-[#b4dfee] bg-[#f4fafd] p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[#003b4f]">
                      Case Study Readiness: {currentChecklist.completed}/{currentChecklist.total} steps complete ({currentChecklist.percent}%)
                    </span>
                    <span className="font-mono text-[11px] text-[#00749c]">
                      {currentBlockers.length === 0 ? 'Eligible to publish' : `${currentBlockers.length} blocker(s)`}
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[#dceaf0] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#00749c] transition-all duration-200"
                      style={{ width: `${currentChecklist.percent}%` }}
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5 text-[11px]">
                    {currentChecklist.items.map((item) => (
                      <div
                        key={item.id}
                        className={`flex items-center gap-1.5 rounded-lg px-2 py-1 ${
                          item.done
                            ? 'bg-[#e7f7ef] text-[#0d653b]'
                            : item.required
                            ? 'bg-white text-[#57626c] border border-[#e3edf2]'
                            : 'bg-white/70 text-[#57626c]'
                        }`}
                      >
                        <CheckCircle2
                          className={`h-3.5 w-3.5 shrink-0 ${item.done ? 'text-[#0d653b]' : 'text-[#b5c4cd]'}`}
                          aria-hidden="true"
                        />
                        <span className="truncate">{item.label}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Publication Readiness Gate */}
              <div className="rounded-xl border border-[#dde6eb] bg-[#f7f9fa] p-4 space-y-2">
                <p className="text-xs font-semibold text-[#003b4f] flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-[#00749c]" aria-hidden="true" />
                  <span>
                    {currentBlockers.length === 0
                      ? 'Ready for publication (all verification & permission gates satisfied)'
                      : `Publication blocked until ${currentBlockers.length} item(s) are resolved:`}
                  </span>
                </p>
                {currentBlockers.length > 0 && (
                  <ul className="list-disc pl-5 text-xs text-[#57626c] space-y-0.5">
                    {currentBlockers.map((b) => (
                      <li key={b}>{b}</li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <label className="space-y-1 block">
                  <span className="text-xs font-semibold text-[#2e2e2e]">Approved Title *</span>
                  <input
                    required
                    value={editing.title || ''}
                    onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                    className={INPUT_CLS}
                  />
                </label>
                <label className="space-y-1 block">
                  <span className="text-xs font-semibold text-[#2e2e2e]">URL Slug *</span>
                  <input
                    value={editing.slug || ''}
                    placeholder={sanitizePortfolioSlug(editing.title || '') || 'project-slug'}
                    onChange={(e) =>
                      setEditing({ ...editing, slug: sanitizePortfolioSlug(e.target.value) })
                    }
                    className={INPUT_CLS}
                  />
                </label>
                <label className="space-y-1 block">
                  <span className="text-xs font-semibold text-[#2e2e2e]">Category *</span>
                  <select
                    value={editing.category || 'Website Development'}
                    onChange={(e) =>
                      setEditing({ ...editing, category: e.target.value as PortfolioCategory })
                    }
                    className={INPUT_CLS}
                  >
                    {PORTFOLIO_CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1 block">
                  <span className="text-xs font-semibold text-[#2e2e2e]">Industry (or Anonymous)</span>
                  <input
                    value={editing.clientIndustry || ''}
                    onChange={(e) => setEditing({ ...editing, clientIndustry: e.target.value })}
                    placeholder="e.g. UK Retail, Private Healthcare Clinic"
                    className={INPUT_CLS}
                  />
                </label>
                <label className="space-y-1 block">
                  <span className="text-xs font-semibold text-[#2e2e2e]">Attribution *</span>
                  <select
                    value={editing.attributionType || 'founder_led_freelance'}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        attributionType: e.target.value as PortfolioAttributionType,
                      })
                    }
                    className={INPUT_CLS}
                  >
                    {Object.entries(PORTFOLIO_ATTRIBUTION_LABELS).map(([k, v]) => (
                      <option key={k} value={k}>{v}</option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1 block">
                  <span className="text-xs font-semibold text-[#2e2e2e]">Source</span>
                  <select
                    value={editing.sourceType || 'fiverr'}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        sourceType: e.target.value as PortfolioSourceType,
                      })
                    }
                    className={INPUT_CLS}
                  >
                    {Object.entries(PORTFOLIO_SOURCE_LABELS).map(([k, v]) => (
                      <option key={k} value={k}>{v}</option>
                    ))}
                  </select>
                </label>
              </div>

              <label className="space-y-1 block">
                <span className="text-xs font-semibold text-[#2e2e2e]">Short Summary *</span>
                <textarea
                  rows={2}
                  value={editing.summary || ''}
                  onChange={(e) => setEditing({ ...editing, summary: e.target.value })}
                  className={INPUT_CLS}
                />
              </label>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <label className="space-y-1 block">
                  <span className="text-xs font-semibold text-[#2e2e2e]">Project Overview / Full Description *</span>
                  <textarea
                    rows={3}
                    value={editing.overview || ''}
                    onChange={(e) => setEditing({ ...editing, overview: e.target.value })}
                    className={INPUT_CLS}
                  />
                </label>
                <label className="space-y-1 block">
                  <span className="text-xs font-semibold text-[#2e2e2e]">Implemented Solution *</span>
                  <textarea
                    rows={3}
                    value={editing.solution || ''}
                    onChange={(e) => setEditing({ ...editing, solution: e.target.value })}
                    className={INPUT_CLS}
                  />
                </label>
                <label className="space-y-1 block">
                  <span className="text-xs font-semibold text-[#2e2e2e]">Background</span>
                  <textarea
                    rows={2}
                    value={editing.background || ''}
                    onChange={(e) => setEditing({ ...editing, background: e.target.value })}
                    className={INPUT_CLS}
                  />
                </label>
                <label className="space-y-1 block">
                  <span className="text-xs font-semibold text-[#2e2e2e]">Technical Challenges</span>
                  <textarea
                    rows={2}
                    value={editing.challenges || ''}
                    onChange={(e) => setEditing({ ...editing, challenges: e.target.value })}
                    className={INPUT_CLS}
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <label className="space-y-1 block">
                  <span className="text-xs font-semibold text-[#2e2e2e]">Verified Technologies (comma-separated)</span>
                  <input
                    value={techText}
                    onChange={(e) => setTechText(e.target.value)}
                    placeholder="WordPress, WooCommerce, PHP, MySQL"
                    className={INPUT_CLS}
                  />
                </label>
                <label className="space-y-1 block">
                  <span className="text-xs font-semibold text-[#2e2e2e]">External Project URL (http/https)</span>
                  <input
                    value={editing.externalUrl || ''}
                    onChange={(e) => setEditing({ ...editing, externalUrl: e.target.value })}
                    className={INPUT_CLS}
                  />
                </label>
                <label className="space-y-1 block">
                  <span className="text-xs font-semibold text-[#2e2e2e]">Requirements (one per line)</span>
                  <textarea rows={2} value={reqText} onChange={(e) => setReqText(e.target.value)} className={INPUT_CLS} />
                </label>
                <label className="space-y-1 block">
                  <span className="text-xs font-semibold text-[#2e2e2e]">Delivered Functionality (one per line)</span>
                  <textarea rows={2} value={funcText} onChange={(e) => setFuncText(e.target.value)} className={INPUT_CLS} />
                </label>
              </div>

              <label className="space-y-1 block">
                <span className="text-xs font-semibold text-[#2e2e2e]">
                  Verified Outcomes (optional, one per line — never invent metrics)
                </span>
                <textarea rows={2} value={outcomesText} onChange={(e) => setOutcomesText(e.target.value)} className={INPUT_CLS} />
              </label>

              {/* Featured Image Upload */}
              <div className="rounded-xl border border-[#dde6eb] bg-[#f7f9fa] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#003b4f] flex items-center gap-1.5">
                    <ImagePlus className="h-4 w-4 text-[#00749c]" aria-hidden="true" />
                    <span>Featured Image &amp; Gallery (PNG/JPEG/WebP/AVIF, max 2 MB)</span>
                  </span>
                  <div className="flex flex-wrap gap-2">
                    <label className="inline-flex items-center gap-1.5 rounded-lg bg-[#003b4f] text-white px-3 py-1.5 text-xs font-semibold cursor-pointer">
                      <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{uploadingImage ? 'Uploading…' : 'Upload Featured'}</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/avif"
                        className="sr-only"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) void handleImageUpload(file, 'featured');
                        }}
                      />
                    </label>
                    <label className="inline-flex items-center gap-1.5 rounded-lg border border-[#00749c] bg-white text-[#00749c] px-3 py-1.5 text-xs font-semibold cursor-pointer">
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Add Gallery Image</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/avif"
                        className="sr-only"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) void handleImageUpload(file, 'gallery');
                        }}
                      />
                    </label>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <input
                    value={editing.featuredImageUrl || ''}
                    onChange={(e) => setEditing({ ...editing, featuredImageUrl: e.target.value })}
                    placeholder="/api/media/portfolio/... (no Fiverr hotlinking)"
                    className={INPUT_CLS}
                  />
                  <input
                    value={editing.featuredImageAlt || ''}
                    onChange={(e) => setEditing({ ...editing, featuredImageAlt: e.target.value })}
                    placeholder="Descriptive alt text for featured image *"
                    className={INPUT_CLS}
                  />
                </div>

                {/* Gallery Ordering, Kind & Alt Editor */}
                {(editing.gallery || []).length > 0 && (
                  <div className="space-y-2.5 pt-2 border-t border-[#dde6eb]">
                    <p className="text-xs font-semibold text-[#003b4f]">
                      Gallery Images ({(editing.gallery || []).length}) — reorder, tag Before/After, and edit alt text
                    </p>
                    <div className="space-y-2">
                      {(editing.gallery || []).map((img, idx) => (
                        <div
                          key={`${img.url}-${idx}`}
                          className="rounded-xl border border-[#d6e2e8] bg-white p-3 grid grid-cols-1 lg:grid-cols-12 gap-3 items-center"
                        >
                          <div className="lg:col-span-2 flex items-center gap-2">
                            <img
                              src={img.url}
                              alt={img.alt || 'Gallery thumbnail'}
                              className="h-12 w-16 rounded-lg object-cover border border-[#dde6eb] bg-[#eef3f6] shrink-0"
                            />
                            <span className="font-mono text-[11px] text-[#57626c]">#{idx + 1}</span>
                          </div>
                          <div className="lg:col-span-2">
                            <select
                              aria-label={`Image ${idx + 1} type`}
                              value={img.kind || 'standard'}
                              onChange={(e) =>
                                updateGalleryItem(idx, {
                                  kind: e.target.value as 'standard' | 'before' | 'after',
                                })
                              }
                              className="w-full rounded-lg border border-[#ccd9e0] bg-white px-2 py-1.5 text-xs text-[#003b4f]"
                            >
                              <option value="standard">Gallery</option>
                              <option value="before">Before</option>
                              <option value="after">After</option>
                            </select>
                          </div>
                          <div className="lg:col-span-3">
                            <input
                              value={img.alt || ''}
                              onChange={(e) => updateGalleryItem(idx, { alt: e.target.value })}
                              placeholder="Alt text *"
                              aria-label={`Image ${idx + 1} alt text`}
                              className="w-full rounded-lg border border-[#ccd9e0] bg-white px-2.5 py-1.5 text-xs text-[#003b4f]"
                            />
                          </div>
                          <div className="lg:col-span-3">
                            <input
                              value={img.caption || ''}
                              onChange={(e) => updateGalleryItem(idx, { caption: e.target.value })}
                              placeholder="Optional caption"
                              aria-label={`Image ${idx + 1} caption`}
                              className="w-full rounded-lg border border-[#ccd9e0] bg-white px-2.5 py-1.5 text-xs text-[#003b4f]"
                            />
                          </div>
                          <div className="lg:col-span-2 flex items-center justify-end gap-1">
                            <button
                              type="button"
                              aria-label={`Move gallery image ${idx + 1} up`}
                              disabled={idx === 0}
                              onClick={() => moveGalleryItem(idx, -1)}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#d6e2e8] text-[#003b4f] disabled:opacity-40 cursor-pointer"
                            >
                              <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              aria-label={`Move gallery image ${idx + 1} down`}
                              disabled={idx === (editing.gallery || []).length - 1}
                              onClick={() => moveGalleryItem(idx, 1)}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#d6e2e8] text-[#003b4f] disabled:opacity-40 cursor-pointer"
                            >
                              <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              aria-label={`Remove gallery image ${idx + 1}`}
                              onClick={() => removeGalleryItem(idx)}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#d6e2e8] text-red-600 hover:bg-red-50 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Related Services */}
              <div className="space-y-2">
                <span className="text-xs font-semibold text-[#2e2e2e]">Related Services</span>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {PORTFOLIO_SERVICE_OPTIONS.map((svc) => {
                    const checked = (editing.relatedServiceRoutes || []).includes(svc.route);
                    return (
                      <label
                        key={svc.route}
                        className="flex items-center gap-2 rounded-lg border border-[#e3edf2] px-2.5 py-1.5 text-xs text-[#003b4f] cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) => {
                            const next = e.target.checked
                              ? [...(editing.relatedServiceRoutes || []), svc.route]
                              : (editing.relatedServiceRoutes || []).filter((r) => r !== svc.route);
                            setEditing({ ...editing, relatedServiceRoutes: next });
                          }}
                        />
                        <span className="truncate">{svc.label}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Verification & Publication */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-[#e9eff2] pt-4">
                <label className="space-y-1 block">
                  <span className="text-xs font-semibold text-[#2e2e2e]">Evidence Status</span>
                  <select
                    value={editing.evidenceStatus || 'awaiting_approval'}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        evidenceStatus: e.target.value as PortfolioVerificationStatus,
                      })
                    }
                    className={INPUT_CLS}
                  >
                    {PORTFOLIO_VERIFICATION_STATUSES.map((s) => (
                      <option key={s} value={s}>{PORTFOLIO_VERIFICATION_META[s].label}</option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1 block">
                  <span className="text-xs font-semibold text-[#2e2e2e]">Client Permission</span>
                  <select
                    value={editing.permissionStatus || 'pending'}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        permissionStatus: e.target.value as PortfolioPermissionStatus,
                      })
                    }
                    className={INPUT_CLS}
                  >
                    {Object.entries(PORTFOLIO_PERMISSION_META).map(([k, v]) => (
                      <option key={k} value={k}>{v.label}</option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1 block">
                  <span className="text-xs font-semibold text-[#2e2e2e]">Publication State</span>
                  <select
                    value={editing.status || 'draft'}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        status: e.target.value as PortfolioPublicationStatus,
                      })
                    }
                    className={INPUT_CLS}
                  >
                    <option value="draft">Draft (private)</option>
                    <option value="published">Published (public)</option>
                    <option value="archived">Archived (private)</option>
                  </select>
                </label>
              </div>

              <div className="flex flex-wrap gap-5 text-xs text-[#003b4f]">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(editing.publicationApproved)}
                    onChange={(e) =>
                      setEditing({ ...editing, publicationApproved: e.target.checked })
                    }
                  />
                  <span>Owner confirms publication approval</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(editing.isAnonymousTitle)}
                    onChange={(e) =>
                      setEditing({ ...editing, isAnonymousTitle: e.target.checked })
                    }
                  />
                  <span>Anonymous client title</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(editing.featuredOnHome)}
                    onChange={(e) =>
                      setEditing({ ...editing, featuredOnHome: e.target.checked })
                    }
                  />
                  <span>Feature on homepage</span>
                </label>
                {editing.status === 'published' && (
                  <label className="inline-flex items-center gap-2 cursor-pointer text-[#8a5300]">
                    <input
                      type="checkbox"
                      checked={confirmReReview}
                      onChange={(e) => setConfirmReReview(e.target.checked)}
                    />
                    <span>Re-confirm approval after material edit</span>
                  </label>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <label className="space-y-1 block">
                  <span className="flex items-center justify-between text-xs font-semibold text-[#2e2e2e]">
                    <span>SEO Title</span>
                    <span className={`font-mono text-[11px] ${(editing.seoTitle?.length || 0) > 65 ? 'text-amber-700' : 'text-[#57626c]'}`}>
                      {editing.seoTitle?.length || 0}/65
                    </span>
                  </span>
                  <input
                    value={editing.seoTitle || ''}
                    onChange={(e) => setEditing({ ...editing, seoTitle: e.target.value })}
                    className={INPUT_CLS}
                  />
                </label>
                <label className="space-y-1 block">
                  <span className="flex items-center justify-between text-xs font-semibold text-[#2e2e2e]">
                    <span>SEO Description</span>
                    <span className={`font-mono text-[11px] ${(editing.seoDescription?.length || 0) > 155 ? 'text-amber-700' : 'text-[#57626c]'}`}>
                      {editing.seoDescription?.length || 0}/155
                    </span>
                  </span>
                  <input
                    value={editing.seoDescription || ''}
                    onChange={(e) => setEditing({ ...editing, seoDescription: e.target.value })}
                    className={INPUT_CLS}
                  />
                </label>
                <label className="space-y-1 block md:col-span-2">
                  <span className="text-xs font-semibold text-[#2e2e2e]">Evidence Summary (private)</span>
                  <textarea
                    rows={2}
                    value={editing.evidenceSummary || ''}
                    onChange={(e) => setEditing({ ...editing, evidenceSummary: e.target.value })}
                    className={INPUT_CLS}
                  />
                </label>
                <label className="space-y-1 block md:col-span-2">
                  <span className="text-xs font-semibold text-[#2e2e2e]">Private Reviewer Notes (never exposed publicly)</span>
                  <textarea
                    rows={2}
                    value={editing.reviewerNotes || ''}
                    onChange={(e) => setEditing({ ...editing, reviewerNotes: e.target.value })}
                    className={INPUT_CLS}
                  />
                </label>
              </div>

              <div className="flex flex-wrap justify-end gap-3">
                <button
                  type="button"
                  onClick={handlePreviewDraftInEditor}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[#00749c] bg-white hover:bg-[#00749c] text-[#00749c] hover:text-white px-4 text-sm font-semibold cursor-pointer"
                >
                  <Eye className="h-4 w-4" aria-hidden="true" />
                  <span>Preview Layout</span>
                </button>
                <button
                  type="submit"
                  disabled={saving || (storage ? !storage.writable : false)}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#00749c] hover:bg-[#003b4f] text-white px-5 text-sm font-semibold cursor-pointer disabled:opacity-60"
                >
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  <span>{saving ? 'Saving…' : 'Save Project'}</span>
                </button>
              </div>
            </form>
          )}

          {pagedProjects.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#ccd9e0] bg-white p-8 text-center space-y-2">
              <p className="text-sm font-semibold text-[#003b4f]">
                {projects.length === 0
                  ? 'No portfolio case studies have been added yet.'
                  : 'No projects match the current view or search filters.'}
              </p>
              <p className="text-xs text-[#57626c] max-w-lg mx-auto">
                {projects.length === 0
                  ? 'Use the Import Register tab to prepare candidate projects, import drafts via Backup & Restore, or click "Add Project".'
                  : 'Clear filters or select "All Projects" to see every record.'}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {pagedProjects.map((p) => {
                const verMeta = PORTFOLIO_VERIFICATION_META[p.evidenceStatus];
                const permMeta = PORTFOLIO_PERMISSION_META[p.permissionStatus];
                return (
                  <div
                    key={p.id}
                    className="rounded-2xl border border-[#dde6eb] bg-white p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-semibold text-[#003b4f]">{p.title}</h3>
                        <span className={`rounded border px-2 py-0.5 text-[11px] font-semibold ${verMeta.badgeClass}`}>
                          {verMeta.label}
                        </span>
                        <span className={`rounded border px-2 py-0.5 text-[11px] font-semibold ${permMeta.badgeClass}`}>
                          {permMeta.label}
                        </span>
                        <span className="rounded border border-[#d6e2e8] bg-[#f4f8fa] px-2 py-0.5 text-[11px] font-mono text-[#003b4f] uppercase">
                          {p.status}
                        </span>
                        {p.featuredOnHome && isPortfolioProjectPublic(p) && (
                          <span className="inline-flex items-center gap-1 rounded border border-[#b4dfee] bg-[#e6f5fa] px-2 py-0.5 text-[11px] font-semibold text-[#003b4f]">
                            <Star className="h-3 w-3" aria-hidden="true" />
                            <span>Featured</span>
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#57626c]">
                        /portfolio/{p.slug}/ · {p.category} · {PORTFOLIO_ATTRIBUTION_LABELS[p.attributionType]}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={previewLoadingId === p.id}
                        onClick={() => void handlePreviewSavedProject(p.id)}
                        className="inline-flex h-9 items-center gap-1 rounded-lg border border-[#00749c]/50 px-3 text-xs font-semibold text-[#00749c] hover:bg-[#00749c] hover:text-white cursor-pointer disabled:opacity-50"
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{previewLoadingId === p.id ? 'Loading…' : 'Preview'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openProjectEditor(p)}
                        className="inline-flex h-9 items-center gap-1 rounded-lg border border-[#d6e2e8] px-3 text-xs font-semibold text-[#003b4f] hover:border-[#00749c] cursor-pointer"
                      >
                        <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        disabled={storage ? !storage.writable : false}
                        onClick={() => void handleDeleteProject(p.id, p.title)}
                        aria-label={`Delete ${p.title}`}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#d6e2e8] text-red-600 hover:bg-red-50 cursor-pointer disabled:opacity-40"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                );
              })}

              {totalPages > 1 && (
                <div className="flex items-center justify-between pt-2 text-xs text-[#57626c]">
                  <span>Page {safePage} of {totalPages} ({filteredProjects.length} projects)</span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={safePage <= 1}
                      onClick={() => setPage((n) => Math.max(1, n - 1))}
                      className="rounded-lg border border-[#d6e2e8] px-3 py-1 font-semibold text-[#003b4f] disabled:opacity-40 cursor-pointer"
                    >
                      Previous
                    </button>
                    <button
                      type="button"
                      disabled={safePage >= totalPages}
                      onClick={() => setPage((n) => Math.min(totalPages, n + 1))}
                      className="rounded-lg border border-[#d6e2e8] px-3 py-1 font-semibold text-[#003b4f] disabled:opacity-40 cursor-pointer"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      ) : (
        /* Owner Portfolio Audit Workspace (Import Register) */
        <div className="space-y-4">
          {candForm && (
            <form
              onSubmit={handleSaveCandidate}
              className="rounded-2xl border border-[#00749c]/40 bg-white p-5 space-y-4"
            >
              <div className="flex items-center justify-between border-b border-[#e9eff2] pb-2">
                <h3 className="text-sm font-semibold text-[#003b4f]">
                  {candForm.id ? 'Edit Audit Candidate' : 'Add Audit Candidate'}
                </h3>
                <button type="button" onClick={() => setCandForm(null)} className="text-xs font-semibold text-[#57626c] cursor-pointer">
                  Cancel
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <label className="space-y-1 block">
                  <span className="text-xs font-semibold text-[#2e2e2e]">Project Name or Anonymous Title *</span>
                  <input required value={candForm.title || ''} onChange={(e) => setCandForm({ ...candForm, title: e.target.value })} className={INPUT_CLS} />
                </label>
                <label className="space-y-1 block">
                  <span className="text-xs font-semibold text-[#2e2e2e]">Original Source URL or Label</span>
                  <input value={candForm.sourceUrl || ''} onChange={(e) => setCandForm({ ...candForm, sourceUrl: e.target.value })} className={INPUT_CLS} />
                </label>
                <label className="space-y-1 block">
                  <span className="text-xs font-semibold text-[#2e2e2e]">Category</span>
                  <select value={candForm.category || 'WordPress'} onChange={(e) => setCandForm({ ...candForm, category: e.target.value as PortfolioCategory })} className={INPUT_CLS}>
                    {PORTFOLIO_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </label>
                <label className="space-y-1 block">
                  <span className="text-xs font-semibold text-[#2e2e2e]">Actual Platform / Technology (comma-separated)</span>
                  <input value={candTechText} onChange={(e) => setCandTechText(e.target.value)} placeholder="WordPress, WooCommerce, PHP" className={INPUT_CLS} />
                </label>
                <label className="space-y-1 block">
                  <span className="text-xs font-semibold text-[#2e2e2e]">Public Project URL (optional)</span>
                  <input value={candForm.publicProjectUrl || ''} onChange={(e) => setCandForm({ ...candForm, publicProjectUrl: e.target.value })} className={INPUT_CLS} />
                </label>
                <label className="space-y-1 block">
                  <span className="text-xs font-semibold text-[#2e2e2e]">Screenshot Notes / Rights</span>
                  <input value={candForm.screenshotNotes || ''} onChange={(e) => setCandForm({ ...candForm, screenshotNotes: e.target.value })} placeholder="Saved locally, Fiverr hotlink avoided" className={INPUT_CLS} />
                </label>
                <label className="space-y-1 block">
                  <span className="text-xs font-semibold text-[#2e2e2e]">Attribution Type</span>
                  <select value={candForm.attributionType || 'founder_led_freelance'} onChange={(e) => setCandForm({ ...candForm, attributionType: e.target.value as PortfolioAttributionType })} className={INPUT_CLS}>
                    {Object.entries(PORTFOLIO_ATTRIBUTION_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                </label>
                <label className="space-y-1 block">
                  <span className="text-xs font-semibold text-[#2e2e2e]">Client Permission Status</span>
                  <select value={candForm.permissionStatus || 'pending'} onChange={(e) => setCandForm({ ...candForm, permissionStatus: e.target.value as PortfolioPermissionStatus })} className={INPUT_CLS}>
                    {Object.entries(PORTFOLIO_PERMISSION_META).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                  </select>
                </label>
                <label className="space-y-1 block md:col-span-2">
                  <span className="text-xs font-semibold text-[#2e2e2e]">Description of Work Delivered</span>
                  <textarea rows={2} value={candForm.workDelivered || ''} onChange={(e) => setCandForm({ ...candForm, workDelivered: e.target.value })} className={INPUT_CLS} />
                </label>
                <label className="space-y-1 block">
                  <span className="text-xs font-semibold text-[#2e2e2e]">Main Technical Challenge</span>
                  <textarea rows={2} value={candForm.technicalChallenge || ''} onChange={(e) => setCandForm({ ...candForm, technicalChallenge: e.target.value })} className={INPUT_CLS} />
                </label>
                <label className="space-y-1 block">
                  <span className="text-xs font-semibold text-[#2e2e2e]">Implemented Solution</span>
                  <textarea rows={2} value={candForm.implementedSolution || ''} onChange={(e) => setCandForm({ ...candForm, implementedSolution: e.target.value })} className={INPUT_CLS} />
                </label>
                <label className="space-y-1 block">
                  <span className="text-xs font-semibold text-[#2e2e2e]">Evidence of Delivery</span>
                  <textarea rows={2} value={candForm.availableEvidence || ''} onChange={(e) => setCandForm({ ...candForm, availableEvidence: e.target.value })} className={INPUT_CLS} />
                </label>
                <label className="space-y-1 block">
                  <span className="text-xs font-semibold text-[#2e2e2e]">Missing Information</span>
                  <textarea rows={2} value={candForm.missingInformation || ''} onChange={(e) => setCandForm({ ...candForm, missingInformation: e.target.value })} className={INPUT_CLS} />
                </label>
                <label className="space-y-1 block md:col-span-2">
                  <span className="text-xs font-semibold text-[#2e2e2e]">Verification Notes (private)</span>
                  <textarea rows={2} value={candForm.reviewerNotes || ''} onChange={(e) => setCandForm({ ...candForm, reviewerNotes: e.target.value })} className={INPUT_CLS} />
                </label>
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setCandForm(null)} className="px-3 py-1.5 text-xs font-semibold text-[#57626c] cursor-pointer">Cancel</button>
                <button type="submit" disabled={storage ? !storage.writable : false} className="rounded-xl bg-[#00749c] text-white px-4 py-1.5 text-xs font-semibold cursor-pointer disabled:opacity-50">Save Candidate</button>
              </div>
            </form>
          )}

          {candidates.map((cand) => {
            const verMeta = PORTFOLIO_VERIFICATION_META[cand.verificationStatus];
            const permMeta = PORTFOLIO_PERMISSION_META[cand.permissionStatus];
            const completion = getCandidateAuditCompletion(cand);
            return (
              <div
                key={cand.id}
                className="rounded-2xl border border-[#dde6eb] bg-white p-4 sm:p-5 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[11px] text-[#57626c]">{cand.id}</span>
                      <span className={`rounded border px-2 py-0.5 text-[11px] font-semibold ${verMeta.badgeClass}`}>
                        {verMeta.label}
                      </span>
                      <span className={`rounded border px-2 py-0.5 text-[11px] font-semibold ${permMeta.badgeClass}`}>
                        {permMeta.label}
                      </span>
                      <span className="rounded border border-[#d6e2e8] bg-[#f4f8fa] px-2 py-0.5 text-[11px] font-semibold text-[#003b4f]">
                        {completion.completed}/{completion.total} complete ({completion.percent}%)
                      </span>
                    </div>
                    <h3 className="text-sm font-semibold text-[#003b4f]">{cand.title}</h3>
                    <p className="text-xs text-[#57626c]">
                      Source: {cand.sourceUrl || cand.sourceDescription} · Attribution: {PORTFOLIO_ATTRIBUTION_LABELS[cand.attributionType]}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => openCandidateEditor(cand)}
                      className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-[#d6e2e8] px-3 text-xs font-semibold text-[#003b4f] hover:border-[#00749c] cursor-pointer"
                    >
                      <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Edit Audit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleConvertCandidateToDraft(cand)}
                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#00749c] px-3 text-xs font-semibold text-[#00749c] hover:bg-[#00749c] hover:text-white cursor-pointer"
                    >
                      <span>Create Draft Project</span>
                    </button>
                  </div>
                </div>

                {/* Audit Completion Bar */}
                <div className="space-y-1">
                  <div className="h-1.5 w-full rounded-full bg-[#e6eef2] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#00749c] transition-all"
                      style={{ width: `${completion.percent}%` }}
                    />
                  </div>
                  {completion.missing.length > 0 && (
                    <p className="text-[11px] text-[#57626c]">
                      <strong>Still needed:</strong> {completion.missing.slice(0, 5).join(', ')}
                      {completion.missing.length > 5 ? ` (+${completion.missing.length - 5} more)` : ''}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-[#2e2e2e] pt-2 border-t border-[#eef3f6]">
                  <p><strong>Available evidence:</strong> {cand.availableEvidence}</p>
                  <p><strong>Missing information:</strong> {cand.missingInformation}</p>
                </div>
                {cand.reviewerNotes && (
                  <p className="text-xs text-[#57626c]"><strong>Reviewer notes:</strong> {cand.reviewerNotes}</p>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Authenticated Public Layout / Draft Preview Modal */}
      {previewState && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Case study public layout preview"
          className="fixed inset-0 z-[90] flex flex-col bg-[#001d28]/80 backdrop-blur-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 bg-[#003b4f] text-white px-4 sm:px-6 py-3 border-b border-white/15 shrink-0">
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <span className="font-semibold">
                Authenticated Preview · {previewState.isPublic ? 'Published' : `Private (${previewState.status})`}
              </span>
              <span className="text-white/75">
                {previewState.completion.completed}/{previewState.completion.total} checklist steps ({previewState.completion.percent}%)
              </span>
              {previewState.blockers.length > 0 && (
                <span className="text-[#fde68a]">
                  {previewState.blockers.length} publication blocker(s)
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => setPreviewState(null)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-white/15 hover:bg-white/25 px-3 text-xs font-semibold text-white cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
              <span>Close Preview</span>
            </button>
          </div>
          <div className="flex-1 overflow-y-auto bg-white">
            <PortfolioCaseStudyArticle
              project={previewState.project}
              isDraftPreview={!previewState.isPublic}
            />
          </div>
        </div>
      )}
    </div>
  );
}
