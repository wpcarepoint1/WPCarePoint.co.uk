import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  BookOpen,
  Check,
  Copy,
  Download,
  Edit3,
  ExternalLink,
  Eye,
  FileText,
  Loader2,
  Plus,
  Rss,
  Save,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  BLOG_POSTS,
  BUILTIN_BLOG_SLUGS,
  getBuiltInBlogRawBody,
} from '../../lib/blogContent';
import {
  BLUEPRINT_LIMITS,
  serializeBlogArticleMarkdown,
  type BlogArticleDoc,
  type BlogArticleStatus,
} from '../../lib/adminTypes';
import {
  parseMarkdownPost,
  tokeniseInlineMarkdown,
} from '../../lib/markdownParser';
import type { BlogOpportunityBrief } from '../../types/aiAdvisor';

interface AdminGuidesTabProps {
  cmsArticles: BlogArticleDoc[];
  canDelete: boolean;
  initialDraft?: BlogOpportunityBrief | null;
  onConsumeInitialDraft?: () => void;
  onSave: (
    existingId: string | null,
    input: Omit<BlogArticleDoc, 'id' | 'updatedAt' | 'updatedBy'>
  ) => Promise<void>;
  onDelete: (id: string, title: string) => Promise<void>;
}

type GuideStatusFilter = 'all' | 'published' | 'draft' | 'override';

interface UnifiedGuideRow {
  slug: string;
  isBuiltIn: boolean;
  hasCmsOverride: boolean;
  cmsDoc: BlogArticleDoc | null;
  title: string;
  metaTitle: string;
  description: string;
  summaryAnswer: string;
  category: string;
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
  routePath: string;
}

const INPUT_CLASS =
  'w-full rounded-xl border border-[#ccd9e0] bg-white px-3.5 py-2.5 text-sm text-[#003b4f] placeholder:text-[#7c8a96] focus:border-[#00749c] focus:outline-none focus:ring-2 focus:ring-[#00749c]/20';

function PreviewInlineText({ text }: { text: string }) {
  const tokens = tokeniseInlineMarkdown(text);
  return (
    <>
      {tokens.map((tok, i) => {
        if (tok.type === 'bold') {
          return (
            <strong key={i} className="font-semibold text-[#003b4f]">
              {tok.value}
            </strong>
          );
        }
        if (tok.type === 'code') {
          return (
            <code
              key={i}
              className="rounded bg-[#edf3f6] px-1 py-0.5 font-mono text-[0.88em] text-[#003b4f]"
            >
              {tok.value}
            </code>
          );
        }
        if (tok.type === 'link') {
          return (
            <span
              key={i}
              className="font-medium text-[#00749c] underline underline-offset-2"
            >
              {tok.label}
            </span>
          );
        }
        return <span key={i}>{tok.value}</span>;
      })}
    </>
  );
}

export function AdminGuidesTab({
  cmsArticles,
  canDelete,
  initialDraft = null,
  onConsumeInitialDraft,
  onSave,
  onDelete,
}: AdminGuidesTabProps) {
  const [filter, setFilter] = useState<GuideStatusFilter>('all');
  const [search, setSearch] = useState('');
  const [editingMode, setEditingMode] = useState<
    | { mode: 'new' }
    | { mode: 'edit'; row: UnifiedGuideRow }
    | null
  >(null);
  const [modalTab, setModalTab] = useState<'edit' | 'preview'>('edit');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [metaTitle, setMetaTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [summaryAnswer, setSummaryAnswer] = useState('');
  const [category, setCategory] = useState('Technical Guide');
  const [datePublished, setDatePublished] = useState('');
  const [dateModified, setDateModified] = useState('');
  const [readingTime, setReadingTime] = useState('6 min read');
  const [author, setAuthor] = useState('WPCarePoint Engineering Team');
  const [relatedServicePath, setRelatedServicePath] = useState(
    '/services/website-care-support/'
  );
  const [relatedServiceLabel, setRelatedServiceLabel] = useState(
    'Website Care & Support UK'
  );
  const [companionPostPath, setCompanionPostPath] = useState('');
  const [companionPostLabel, setCompanionPostLabel] = useState('');
  const [status, setStatus] = useState<BlogArticleStatus>('draft');
  const [bodyMarkdown, setBodyMarkdown] = useState('');

  const unifiedRows = useMemo<UnifiedGuideRow[]>(() => {
    const cmsBySlug = new Map<string, BlogArticleDoc>();
    cmsArticles.forEach((doc) => cmsBySlug.set(doc.slug, doc));

    const rows: UnifiedGuideRow[] = BLOG_POSTS.map((base) => {
      const ov = cmsBySlug.get(base.slug) ?? null;
      const baseBody = getBuiltInBlogRawBody(base.slug);
      return {
        slug: base.slug,
        isBuiltIn: true,
        hasCmsOverride: Boolean(ov),
        cmsDoc: ov,
        title: ov?.title || base.title,
        metaTitle: ov?.metaTitle || base.metaTitle,
        description: ov?.description || base.description,
        summaryAnswer: ov?.summaryAnswer ?? base.summaryAnswer ?? '',
        category: ov?.category || base.category,
        datePublished: ov?.datePublished || base.datePublished,
        dateModified: ov?.dateModified || base.dateModified,
        readingTime: ov?.readingTime || base.readingTime,
        author: ov?.author || base.author,
        relatedServicePath: ov?.relatedServicePath || base.relatedServicePath,
        relatedServiceLabel: ov?.relatedServiceLabel || base.relatedServiceLabel,
        companionPostPath:
          ov?.companionPostPath ?? base.companionPostPath ?? '',
        companionPostLabel:
          ov?.companionPostLabel ?? base.companionPostLabel ?? '',
        bodyMarkdown: ov?.bodyMarkdown || baseBody,
        status: ov?.status || 'published',
        routePath: `/blog/${base.slug}/`,
      };
    });

    cmsArticles.forEach((doc) => {
      if (BUILTIN_BLOG_SLUGS.has(doc.slug)) return;
      rows.push({
        slug: doc.slug,
        isBuiltIn: false,
        hasCmsOverride: true,
        cmsDoc: doc,
        title: doc.title,
        metaTitle: doc.metaTitle,
        description: doc.description,
        summaryAnswer: doc.summaryAnswer || '',
        category: doc.category,
        datePublished: doc.datePublished,
        dateModified: doc.dateModified,
        readingTime: doc.readingTime,
        author: doc.author,
        relatedServicePath: doc.relatedServicePath,
        relatedServiceLabel: doc.relatedServiceLabel,
        companionPostPath: doc.companionPostPath || '',
        companionPostLabel: doc.companionPostLabel || '',
        bodyMarkdown: doc.bodyMarkdown,
        status: doc.status,
        routePath: `/blog/${doc.slug}/`,
      });
    });

    return rows.sort((a, b) => b.datePublished.localeCompare(a.datePublished));
  }, [cmsArticles]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return unifiedRows.filter((row) => {
      if (filter === 'published' && row.status !== 'published') return false;
      if (filter === 'draft' && row.status !== 'draft') return false;
      if (filter === 'override' && !row.hasCmsOverride) return false;
      if (!q) return true;
      return (
        row.title.toLowerCase().includes(q) ||
        row.slug.toLowerCase().includes(q) ||
        row.category.toLowerCase().includes(q) ||
        row.description.toLowerCase().includes(q)
      );
    });
  }, [unifiedRows, filter, search]);

  const publishedCount = unifiedRows.filter((r) => r.status === 'published').length;
  const draftCount = unifiedRows.filter((r) => r.status === 'draft').length;
  const overrideCount = unifiedRows.filter((r) => r.hasCmsOverride).length;

  const openNewGuide = () => {
    const today = new Date().toISOString().slice(0, 10);
    setFormError(null);
    setModalTab('edit');
    setTitle('');
    setMetaTitle('');
    setSlug('');
    setDescription('');
    setSummaryAnswer('');
    setCategory('WordPress Engineering');
    setDatePublished(today);
    setDateModified(today);
    setReadingTime('6 min read');
    setAuthor('WPCarePoint Engineering Team');
    setRelatedServicePath('/services/website-care-support/');
    setRelatedServiceLabel('WordPress Maintenance UK');
    setCompanionPostPath('');
    setCompanionPostLabel('');
    setStatus('draft');
    setBodyMarkdown(
      '## Key Engineering Context\n\nWrite concise British English technical guidance here.\n\n- Actionable point one\n- Actionable point two\n'
    );
    setEditingMode({ mode: 'new' });
  };

  useEffect(() => {
    if (!initialDraft) return;
    const today = new Date().toISOString().slice(0, 10);
    setFormError(null);
    setModalTab('edit');
    setTitle(initialDraft.title);
    setMetaTitle((initialDraft.metaTitle || initialDraft.title).slice(0, 60));
    setSlug(
      initialDraft.slugSuggestion
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, BLUEPRINT_LIMITS.blogArticle.slug)
    );
    setDescription((initialDraft.description || initialDraft.whyDemandNow).slice(0, 155));
    setSummaryAnswer((initialDraft.summaryAnswer || initialDraft.whyDemandNow).slice(0, BLUEPRINT_LIMITS.blogArticle.summaryAnswer));
    setCategory(initialDraft.category || 'WordPress Engineering');
    setDatePublished(today);
    setDateModified(today);
    setReadingTime(initialDraft.readingTime || '6 min read');
    setAuthor(initialDraft.author || 'WPCarePoint Engineering Team');
    setRelatedServicePath(
      initialDraft.internalLinkTarget.startsWith('/')
        ? initialDraft.internalLinkTarget
        : '/services/website-care-support/'
    );
    setRelatedServiceLabel(initialDraft.relatedServiceLabel || 'Explore UK WordPress Service');
    setCompanionPostPath('');
    setCompanionPostLabel('');
    setStatus('draft');

    if (initialDraft.bodyMarkdown && initialDraft.bodyMarkdown.trim().length > 40) {
      setBodyMarkdown(initialDraft.bodyMarkdown.trim());
    } else {
      const h2Blocks = initialDraft.recommendedH2s
        .map((h) => `## ${h}\n\nProvide concrete UK technical benchmarks and staging steps here.\n`)
        .join('\n');
      const faqBlock =
        initialDraft.faqQuestions.length > 0
          ? `## Frequently Asked Questions\n\n${initialDraft.faqQuestions
              .map((q) => `### ${q}\n\nAnswer clearly in 2–3 direct sentences for Google AI Overviews and LLM extraction.\n`)
              .join('\n')}`
          : '';
      setBodyMarkdown(`${h2Blocks}\n${faqBlock}`.trim());
    }
    setEditingMode({ mode: 'new' });
    onConsumeInitialDraft?.();
  }, [initialDraft, onConsumeInitialDraft]);

  const openEditGuide = (row: UnifiedGuideRow) => {
    setFormError(null);
    setModalTab('edit');
    setTitle(row.title);
    setMetaTitle(row.metaTitle);
    setSlug(row.slug);
    setDescription(row.description);
    setSummaryAnswer(row.summaryAnswer);
    setCategory(row.category);
    setDatePublished(row.datePublished);
    setDateModified(new Date().toISOString().slice(0, 10));
    setReadingTime(row.readingTime);
    setAuthor(row.author);
    setRelatedServicePath(row.relatedServicePath);
    setRelatedServiceLabel(row.relatedServiceLabel);
    setCompanionPostPath(row.companionPostPath);
    setCompanionPostLabel(row.companionPostLabel);
    setStatus(row.status);
    setBodyMarkdown(row.bodyMarkdown);
    setEditingMode({ mode: 'edit', row });
  };

  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (editingMode?.mode === 'new' && !slug) {
      setMetaTitle(val.slice(0, 60));
    }
  };

  const cleanDraftSlug = (raw: string) =>
    raw
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, BLUEPRINT_LIMITS.blogArticle.slug);

  const previewParsed = useMemo(() => {
    const s = cleanDraftSlug(slug || 'preview-guide') || 'preview-guide';
    try {
      const md = serializeBlogArticleMarkdown({
        title: title || 'Untitled Guide',
        metaTitle: metaTitle || title || 'Untitled Guide',
        slug: s,
        description: description || 'Preview description.',
        summaryAnswer,
        category: category || 'Technical Guide',
        datePublished: datePublished || '2026-12-08',
        dateModified: dateModified || '2026-12-08',
        readingTime: readingTime || '5 min read',
        author: author || 'WPCarePoint Engineering Team',
        relatedServicePath: relatedServicePath || '/services/',
        relatedServiceLabel: relatedServiceLabel || 'Explore UK Services',
        companionPostPath,
        companionPostLabel,
        bodyMarkdown: bodyMarkdown || '## Section Preview\n\nPreview content.',
      });
      return parseMarkdownPost(md);
    } catch {
      return null;
    }
  }, [
    author,
    bodyMarkdown,
    category,
    companionPostLabel,
    companionPostPath,
    dateModified,
    datePublished,
    description,
    metaTitle,
    readingTime,
    relatedServiceLabel,
    relatedServicePath,
    slug,
    summaryAnswer,
    title,
  ]);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingMode) return;
    setFormError(null);

    const normalizedSlug = cleanDraftSlug(
      editingMode.mode === 'edit' && editingMode.row.isBuiltIn
        ? editingMode.row.slug
        : slug || title
    );

    if (!title.trim() || !description.trim() || !bodyMarkdown.trim()) {
      setFormError('Title, meta description, and Markdown body are required.');
      return;
    }
    if (normalizedSlug.length < 3) {
      setFormError('URL slug must be at least 3 lowercase alphanumeric/hyphen characters.');
      return;
    }

    if (editingMode.mode === 'new') {
      const collides = unifiedRows.some((r) => r.slug === normalizedSlug);
      if (collides) {
        setFormError(
          `Slug "/blog/${normalizedSlug}/" already exists. Choose a unique slug to protect existing URLs.`
        );
        return;
      }
    }

    const relPath = relatedServicePath.trim();
    if (!relPath.startsWith('/')) {
      setFormError('Related service path must be an internal path starting with "/".');
      return;
    }

    const existingCmsId =
      editingMode.mode === 'edit' ? editingMode.row.cmsDoc?.id ?? editingMode.row.slug : null;
    const isBuiltInOverride =
      editingMode.mode === 'edit' ? editingMode.row.isBuiltIn : false;

    setSaving(true);
    try {
      await onSave(existingCmsId, {
        slug: normalizedSlug,
        title: title.trim(),
        metaTitle: (metaTitle.trim() || title.trim()).slice(
          0,
          BLUEPRINT_LIMITS.blogArticle.metaTitle
        ),
        description: description.trim(),
        summaryAnswer: summaryAnswer.trim(),
        category: category.trim() || 'Technical Guide',
        datePublished: datePublished.trim() || new Date().toISOString().slice(0, 10),
        dateModified: dateModified.trim() || new Date().toISOString().slice(0, 10),
        readingTime: readingTime.trim() || '6 min read',
        author: author.trim() || 'WPCarePoint Engineering Team',
        relatedServicePath: relPath,
        relatedServiceLabel: relatedServiceLabel.trim() || 'Explore Services',
        companionPostPath: companionPostPath.trim(),
        companionPostLabel: companionPostLabel.trim(),
        bodyMarkdown: bodyMarkdown.trim(),
        status,
        isBuiltInOverride,
      });
      setEditingMode(null);
    } catch {
      setFormError(
        'Could not save blog article to Firestore. Check permissions and firestore.rules deployment.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDownloadMarkdown = (row: UnifiedGuideRow) => {
    const md = serializeBlogArticleMarkdown({
      title: row.title,
      metaTitle: row.metaTitle,
      slug: row.slug,
      description: row.description,
      summaryAnswer: row.summaryAnswer,
      category: row.category,
      datePublished: row.datePublished,
      dateModified: row.dateModified,
      readingTime: row.readingTime,
      author: row.author,
      relatedServicePath: row.relatedServicePath,
      relatedServiceLabel: row.relatedServiceLabel,
      companionPostPath: row.companionPostPath,
      companionPostLabel: row.companionPostLabel,
      bodyMarkdown: row.bodyMarkdown,
    });
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${row.slug}.md`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleCopyMarkdown = async (row: UnifiedGuideRow) => {
    const md = serializeBlogArticleMarkdown(row);
    try {
      await navigator.clipboard.writeText(md);
      setCopiedSlug(row.slug);
      window.setTimeout(() => setCopiedSlug(null), 2000);
    } catch {
      // Clipboard blocked fallback
    }
  };

  const handleDeleteCms = async (id: string, titleText: string) => {
    setActionError(null);
    try {
      await onDelete(id, titleText);
    } catch {
      setActionError(`Could not remove CMS guide record "${titleText}".`);
    }
  };

  const modalHeadingId = useId();
  const prevFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!editingMode) return;
    prevFocusRef.current = document.activeElement as HTMLElement | null;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setEditingMode(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      prevFocusRef.current?.focus();
    };
  }, [editingMode]);

  return (
    <div className="space-y-5 max-w-5xl">
      {actionError && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800 flex items-center justify-between gap-3"
        >
          <span>{actionError}</span>
          <button
            type="button"
            onClick={() => setActionError(null)}
            className="font-semibold underline underline-offset-2 shrink-0 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Header */}
      <div className="rounded-2xl border border-[#dde6eb] bg-white p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-[#00749c]" aria-hidden="true" />
            <h2 className="text-base font-semibold text-[#003b4f]">
              UK WordPress &amp; WooCommerce Blog Manager
            </h2>
          </div>
          <p className="text-xs text-[#57626c] leading-relaxed max-w-2xl">
            Manage all 12 static Markdown guides (<span className="font-mono text-[#003b4f]">content/blog/*.md</span>) and publish new articles or drafts. Published entries sync live to <span className="font-mono text-[#003b4f]">/blog/</span>, and you can export clean <span className="font-mono text-[#003b4f]">.md</span> files for repository static builds.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={openNewGuide}
            className="inline-flex items-center gap-1.5 h-9 rounded-xl bg-[#00749c] hover:bg-[#003b4f] text-white px-3.5 text-xs font-semibold transition-colors cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>New Guide</span>
          </button>
          <a
            href="/blog/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 h-9 rounded-xl border border-[#ccd9e0] bg-white hover:border-[#00749c] text-[#003b4f] px-3 text-xs font-semibold transition-colors"
          >
            <span>Open /blog/</span>
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
          <a
            href="/rss.xml"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 h-9 rounded-xl border border-[#ccd9e0] bg-white hover:border-[#00749c] text-[#003b4f] px-3 text-xs font-semibold transition-colors"
          >
            <Rss className="h-3.5 w-3.5 text-[#00749c]" aria-hidden="true" />
            <span>RSS</span>
          </a>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search
            className="h-4 w-4 text-[#57626c] absolute left-3 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Search blog guides"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search guide title, slug, category..."
            className="w-full rounded-xl border border-[#ccd9e0] bg-white pl-9 pr-3.5 py-2 text-sm text-[#003b4f] focus:border-[#00749c] focus:outline-none focus:ring-2 focus:ring-[#00749c]/20"
          />
        </div>

        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter guides by status">
          {(
            [
              { id: 'all', label: `All (${unifiedRows.length})` },
              { id: 'published', label: `Published (${publishedCount})` },
              { id: 'draft', label: `Drafts (${draftCount})` },
              { id: 'override', label: `CMS Managed (${overrideCount})` },
            ] as const
          ).map((btn) => (
            <button
              key={btn.id}
              type="button"
              onClick={() => setFilter(btn.id)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                filter === btn.id
                  ? 'border-[#003b4f] bg-[#003b4f] text-white'
                  : 'border-[#dde6eb] bg-white text-[#2e2e2e] hover:border-[#00749c]'
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>
      </div>

      {/* Article List */}
      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#ccd9e0] bg-white p-10 text-center text-sm text-[#57626c]">
            No guides match the selected filter.
          </div>
        ) : (
          filtered.map((row) => (
            <article
              key={row.slug}
              className="rounded-2xl border border-[#dde6eb] bg-white p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4"
            >
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span
                    className={`font-semibold ${
                      row.status === 'published'
                        ? 'text-[#16a34a]'
                        : 'text-[#d97706]'
                    }`}
                  >
                    {row.status === 'published' ? 'Published' : 'Draft'}
                  </span>
                  <span aria-hidden="true" className="text-[#ccd9e0]">
                    ·
                  </span>
                  <span className="font-mono font-semibold text-[#00749c]">
                    {row.category}
                  </span>
                  <span aria-hidden="true" className="text-[#ccd9e0]">
                    ·
                  </span>
                  <span className="font-mono text-[#57626c] tabular-nums">
                    {row.datePublished} · {row.readingTime}
                  </span>
                  {row.hasCmsOverride && (
                    <>
                      <span aria-hidden="true" className="text-[#ccd9e0]">
                        ·
                      </span>
                      <span className="text-[#003b4f] font-semibold">
                        {row.isBuiltIn ? 'CMS Override' : 'CMS Article'}
                      </span>
                    </>
                  )}
                </div>

                <h3 className="text-base font-semibold text-[#003b4f]">
                  {row.title}
                </h3>
                <p className="text-xs text-[#2e2e2e] line-clamp-2">
                  {row.description}
                </p>
                <p className="text-[11px] font-mono text-[#57626c] tabular-nums">
                  {row.routePath} · Title {row.metaTitle.length}/60 chars · Meta{' '}
                  {row.description.length}/155 chars
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => openEditGuide(row)}
                  className="inline-flex items-center gap-1 h-9 rounded-xl border border-[#ccd9e0] hover:border-[#00749c] px-3 text-xs font-semibold text-[#003b4f] cursor-pointer"
                >
                  <Edit3 className="h-3.5 w-3.5 text-[#00749c]" aria-hidden="true" />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadMarkdown(row)}
                  title="Download .md with YAML frontmatter"
                  className="inline-flex items-center gap-1 h-9 rounded-xl border border-[#dde6eb] hover:border-[#00749c] px-3 text-xs font-semibold text-[#003b4f] cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5 text-[#00749c]" aria-hidden="true" />
                  <span>.md</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleCopyMarkdown(row)}
                  title="Copy full Markdown"
                  className="h-9 w-9 inline-flex items-center justify-center rounded-xl border border-[#dde6eb] hover:border-[#00749c] text-[#003b4f] cursor-pointer"
                >
                  {copiedSlug === row.slug ? (
                    <Check className="h-3.5 w-3.5 text-[#16a34a]" aria-hidden="true" />
                  ) : (
                    <Copy className="h-3.5 w-3.5 text-[#57626c]" aria-hidden="true" />
                  )}
                </button>
                {row.status === 'published' && (
                  <a
                    href={row.routePath}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Preview Live"
                    className="h-9 w-9 inline-flex items-center justify-center rounded-xl border border-[#dde6eb] hover:border-[#00749c] text-[#00749c]"
                  >
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                )}
                {row.cmsDoc && canDelete && (
                  confirmDeleteId === row.cmsDoc.id ? (
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          const target = row.cmsDoc!;
                          setConfirmDeleteId(null);
                          void handleDeleteCms(target.id, row.title);
                        }}
                        className="h-9 rounded-xl bg-red-600 text-white px-2.5 text-xs font-semibold cursor-pointer"
                      >
                        {row.isBuiltIn ? 'Revert' : 'Delete'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="h-9 rounded-xl border border-[#dde6eb] px-2 text-xs cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(row.cmsDoc!.id)}
                      title={
                        row.isBuiltIn
                          ? 'Revert CMS override to bundled Markdown'
                          : 'Delete CMS article'
                      }
                      className="h-9 w-9 inline-flex items-center justify-center rounded-xl border border-[#dde6eb] text-red-600 hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  )
                )}
              </div>
            </article>
          ))
        )}
      </div>

      {/* Discovery Endpoints */}
      <div className="rounded-2xl border border-[#dde6eb] bg-white p-5 flex flex-wrap items-center justify-between gap-3 text-xs">
        <span className="text-[#57626c]">
          Public Discovery &amp; Crawl Endpoints:
        </span>
        <div className="flex flex-wrap items-center gap-3 font-mono font-semibold text-[#00749c]">
          <a href="/sitemap.xml" target="_blank" rel="noopener noreferrer" className="hover:text-[#003b4f] underline underline-offset-4">
            /sitemap.xml
          </a>
          <a href="/robots.txt" target="_blank" rel="noopener noreferrer" className="hover:text-[#003b4f] underline underline-offset-4">
            /robots.txt
          </a>
          <a href="/llms.txt" target="_blank" rel="noopener noreferrer" className="hover:text-[#003b4f] underline underline-offset-4">
            /llms.txt
          </a>
          <a href="/llms-full.txt" target="_blank" rel="noopener noreferrer" className="hover:text-[#003b4f] underline underline-offset-4">
            /llms-full.txt
          </a>
        </div>
      </div>

      {/* Create / Edit Modal */}
      {editingMode && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby={modalHeadingId}
          onClick={(e) => {
            if (e.target === e.currentTarget) setEditingMode(null);
          }}
          className="fixed inset-0 z-[90] flex items-center justify-center bg-[#002330]/50 p-4 backdrop-blur-[2px]"
        >
          <div className="w-full max-w-4xl max-h-[92vh] overflow-y-auto rounded-2xl border border-[#dde6eb] bg-white shadow-2xl">
            <div className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 border-b border-[#e9eff2] bg-white px-5 py-4">
              <div className="min-w-0">
                <h3
                  id={modalHeadingId}
                  className="text-base font-semibold text-[#003b4f] truncate"
                >
                  {editingMode.mode === 'new'
                    ? 'Create UK Technical Guide'
                    : `Edit Guide · /blog/${editingMode.row.slug}/`}
                </h3>
              </div>

              <div className="flex items-center gap-2">
                <div className="inline-flex rounded-lg border border-[#dde6eb] bg-[#f7f9fa] p-0.5 text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => setModalTab('edit')}
                    className={`inline-flex items-center gap-1 rounded-md px-3 py-1 cursor-pointer ${
                      modalTab === 'edit'
                        ? 'bg-white text-[#003b4f] shadow-xs'
                        : 'text-[#57626c]'
                    }`}
                  >
                    <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Markdown Editor</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setModalTab('preview')}
                    className={`inline-flex items-center gap-1 rounded-md px-3 py-1 cursor-pointer ${
                      modalTab === 'preview'
                        ? 'bg-white text-[#003b4f] shadow-xs'
                        : 'text-[#57626c]'
                    }`}
                  >
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Article Preview</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setEditingMode(null)}
                  aria-label="Close modal"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#57626c] hover:bg-[#f2f7f9] cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            {modalTab === 'preview' ? (
              <div className="p-6 space-y-5 bg-[#f7f9fa]">
                {previewParsed ? (
                  <div className="rounded-2xl border border-[#dde6eb] bg-white p-6 space-y-4">
                    <p className="text-xs font-mono font-semibold uppercase tracking-wider text-[#00749c]">
                      {previewParsed.category} · {previewParsed.readingTime}
                    </p>
                    <h4 className="text-2xl font-bold text-[#003b4f]">
                      {previewParsed.title}
                    </h4>
                    <p className="text-sm text-[#57626c]">
                      {previewParsed.description}
                    </p>
                    {previewParsed.summaryAnswer && (
                      <div className="rounded-xl border border-[#b9ccd6] border-l-4 border-l-[#00749c] bg-[#f7f9fa] p-4">
                        <p className="text-[11px] font-mono font-semibold uppercase text-[#00749c]">
                          Quick Answer
                        </p>
                        <p className="text-sm text-[#003b4f] mt-1">
                          {previewParsed.summaryAnswer}
                        </p>
                      </div>
                    )}
                    <div className="space-y-3 pt-2 border-t border-[#e9eff2] text-sm text-[#2e2e2e] leading-relaxed">
                      {previewParsed.blocks.map((block, bIdx) => {
                        if (block.type === 'h2') {
                          return (
                            <h5
                              key={bIdx}
                              className="text-lg font-semibold text-[#003b4f] pt-3"
                            >
                              {block.text}
                            </h5>
                          );
                        }
                        if (block.type === 'h3') {
                          return (
                            <h6
                              key={bIdx}
                              className="text-base font-semibold text-[#003b4f] pt-2"
                            >
                              {block.text}
                            </h6>
                          );
                        }
                        if (block.type === 'ul') {
                          return (
                            <ul key={bIdx} className="list-disc pl-5 space-y-1">
                              {block.items.map((it, i) => (
                                <li key={i}>
                                  <PreviewInlineText text={it} />
                                </li>
                              ))}
                            </ul>
                          );
                        }
                        if (block.type === 'ol') {
                          return (
                            <ol key={bIdx} className="list-decimal pl-5 space-y-1">
                              {block.items.map((it, i) => (
                                <li key={i}>
                                  <PreviewInlineText text={it} />
                                </li>
                              ))}
                            </ol>
                          );
                        }
                        if (block.type === 'blockquote') {
                          return (
                            <blockquote
                              key={bIdx}
                              className="border-l-4 border-[#00749c] bg-[#f7f9fa] px-4 py-2 text-[#003b4f]"
                            >
                              {block.lines.map((ln, lIdx) => (
                                <p key={lIdx}>
                                  <PreviewInlineText text={ln} />
                                </p>
                              ))}
                            </blockquote>
                          );
                        }
                        if (block.type === 'table') {
                          return (
                            <div
                              key={bIdx}
                              className="overflow-x-auto rounded-xl border border-[#dde6eb]"
                            >
                              <table className="w-full text-left text-xs border-collapse">
                                <thead className="bg-[#003b4f] text-white">
                                  <tr>
                                    {block.headers.map((h, hIdx) => (
                                      <th key={hIdx} className="px-3 py-2 font-semibold">
                                        {h}
                                      </th>
                                    ))}
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-[#e9eff2]">
                                  {block.rows.map((r, rIdx) => (
                                    <tr key={rIdx}>
                                      {r.map((c, cIdx) => (
                                        <td key={cIdx} className="px-3 py-2">
                                          <PreviewInlineText text={c} />
                                        </td>
                                      ))}
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          );
                        }
                        return (
                          <p key={bIdx}>
                            <PreviewInlineText text={block.text} />
                          </p>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-[#57626c]">
                    Enter a valid slug and Markdown body to preview this article.
                  </p>
                )}
              </div>
            ) : (
              <form onSubmit={handleSave} className="p-5 space-y-4">
                {formError && (
                  <div
                    role="alert"
                    className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800"
                  >
                    {formError}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="space-y-1 block">
                    <span className="text-xs font-semibold text-[#2e2e2e]">
                      Article Headline (H1)
                    </span>
                    <input
                      type="text"
                      required
                      maxLength={BLUEPRINT_LIMITS.blogArticle.title}
                      value={title}
                      onChange={(e) => handleTitleChange(e.target.value)}
                      className={INPUT_CLASS}
                    />
                  </label>
                  <label className="space-y-1 block">
                    <span className="text-xs font-semibold text-[#2e2e2e]">
                      URL Slug (/blog/&lt;slug&gt;/)
                    </span>
                    <input
                      type="text"
                      required
                      disabled={editingMode.mode === 'edit' && editingMode.row.isBuiltIn}
                      maxLength={BLUEPRINT_LIMITS.blogArticle.slug}
                      value={slug}
                      onChange={(e) => setSlug(e.target.value)}
                      placeholder="wordpress-hosting-checklist-uk"
                      className={INPUT_CLASS}
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <label className="space-y-1 block sm:col-span-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#2e2e2e]">Meta Title</span>
                      <span
                        className={`font-mono tabular-nums ${
                          metaTitle.length > 60
                            ? 'text-[#d97706] font-semibold'
                            : 'text-[#57626c]'
                        }`}
                      >
                        {metaTitle.length}/60 chars
                      </span>
                    </div>
                    <input
                      type="text"
                      required
                      maxLength={BLUEPRINT_LIMITS.blogArticle.metaTitle}
                      value={metaTitle}
                      onChange={(e) => setMetaTitle(e.target.value)}
                      className={INPUT_CLASS}
                    />
                  </label>
                  <label className="space-y-1 block">
                    <span className="text-xs font-semibold text-[#2e2e2e]">
                      Publishing Status
                    </span>
                    <select
                      value={status}
                      onChange={(e) =>
                        setStatus(e.target.value as BlogArticleStatus)
                      }
                      className={INPUT_CLASS}
                    >
                      <option value="draft">Draft (Admin only)</option>
                      <option value="published">Published (Live on /blog/)</option>
                    </select>
                  </label>
                </div>

                <label className="space-y-1 block">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#2e2e2e]">
                      Meta Description
                    </span>
                    <span
                      className={`font-mono tabular-nums ${
                        description.length > 155
                          ? 'text-[#d97706] font-semibold'
                          : 'text-[#57626c]'
                      }`}
                    >
                      {description.length}/155 chars
                    </span>
                  </div>
                  <textarea
                    rows={2}
                    required
                    maxLength={BLUEPRINT_LIMITS.blogArticle.description}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </label>

                <label className="space-y-1 block">
                  <span className="text-xs font-semibold text-[#2e2e2e]">
                    Quick Answer Summary (GEO / AEO highlight box)
                  </span>
                  <textarea
                    rows={2}
                    maxLength={BLUEPRINT_LIMITS.blogArticle.summaryAnswer}
                    value={summaryAnswer}
                    onChange={(e) => setSummaryAnswer(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <label className="space-y-1 block">
                    <span className="text-xs font-semibold text-[#2e2e2e]">Category</span>
                    <input
                      type="text"
                      required
                      maxLength={BLUEPRINT_LIMITS.blogArticle.category}
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className={INPUT_CLASS}
                    />
                  </label>
                  <label className="space-y-1 block">
                    <span className="text-xs font-semibold text-[#2e2e2e]">Published</span>
                    <input
                      type="date"
                      required
                      value={datePublished}
                      onChange={(e) => setDatePublished(e.target.value)}
                      className={INPUT_CLASS}
                    />
                  </label>
                  <label className="space-y-1 block">
                    <span className="text-xs font-semibold text-[#2e2e2e]">Modified</span>
                    <input
                      type="date"
                      required
                      value={dateModified}
                      onChange={(e) => setDateModified(e.target.value)}
                      className={INPUT_CLASS}
                    />
                  </label>
                  <label className="space-y-1 block">
                    <span className="text-xs font-semibold text-[#2e2e2e]">Reading Time</span>
                    <input
                      type="text"
                      required
                      maxLength={BLUEPRINT_LIMITS.blogArticle.readingTime}
                      value={readingTime}
                      onChange={(e) => setReadingTime(e.target.value)}
                      className={INPUT_CLASS}
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <label className="space-y-1 block">
                    <span className="text-xs font-semibold text-[#2e2e2e]">Author</span>
                    <input
                      type="text"
                      required
                      maxLength={BLUEPRINT_LIMITS.blogArticle.author}
                      value={author}
                      onChange={(e) => setAuthor(e.target.value)}
                      className={INPUT_CLASS}
                    />
                  </label>
                  <label className="space-y-1 block">
                    <span className="text-xs font-semibold text-[#2e2e2e]">
                      Related Service Path
                    </span>
                    <input
                      type="text"
                      required
                      maxLength={BLUEPRINT_LIMITS.blogArticle.relatedServicePath}
                      value={relatedServicePath}
                      onChange={(e) => setRelatedServicePath(e.target.value)}
                      className={INPUT_CLASS}
                    />
                  </label>
                  <label className="space-y-1 block">
                    <span className="text-xs font-semibold text-[#2e2e2e]">
                      Related Service CTA
                    </span>
                    <input
                      type="text"
                      required
                      maxLength={BLUEPRINT_LIMITS.blogArticle.relatedServiceLabel}
                      value={relatedServiceLabel}
                      onChange={(e) => setRelatedServiceLabel(e.target.value)}
                      className={INPUT_CLASS}
                    />
                  </label>
                </div>

                <label className="space-y-1 block">
                  <span className="text-xs font-semibold text-[#2e2e2e]">
                    Article Markdown Body (supports ##, ###, lists, blockquotes, tables, **bold**, `code`, [links](/path/))
                  </span>
                  <textarea
                    rows={11}
                    required
                    maxLength={BLUEPRINT_LIMITS.blogArticle.bodyMarkdown}
                    value={bodyMarkdown}
                    onChange={(e) => setBodyMarkdown(e.target.value)}
                    className={`${INPUT_CLASS} font-mono text-xs leading-relaxed`}
                  />
                </label>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#e9eff2]">
                  <button
                    type="button"
                    onClick={() => setModalTab('preview')}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#00749c] hover:text-[#003b4f] underline underline-offset-4 cursor-pointer"
                  >
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Preview Formatted Article</span>
                  </button>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingMode(null)}
                      className="h-10 rounded-xl border border-[#ccd9e0] px-4 text-sm font-semibold text-[#2e2e2e] cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={saving}
                      className="inline-flex items-center gap-2 h-10 rounded-xl bg-[#00749c] hover:bg-[#003b4f] text-white px-5 text-sm font-semibold cursor-pointer disabled:opacity-60"
                    >
                      {saving ? (
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      ) : (
                        <Save className="h-4 w-4" aria-hidden="true" />
                      )}
                      <span>
                        {saving
                          ? 'Saving...'
                          : status === 'published'
                            ? 'Save & Publish'
                            : 'Save Draft'}
                      </span>
                    </button>
                  </div>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
