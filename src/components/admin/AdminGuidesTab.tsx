import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Archive,
  ArrowLeft,
  Bold,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Code,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Globe,
  HardDrive,
  Heading2,
  Heading3,
  Image as ImageIcon,
  Italic,
  Link2,
  List,
  ListOrdered,
  Loader2,
  Plus,
  Quote,
  RotateCcw,
  Save,
  Search,
  Sparkles,
  Table2,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  BLOG_POSTS,
  BUILTIN_BLOG_SLUGS,
  getBuiltInBlogRawBody,
} from '../../lib/blogContent';
import {
  BLUEPRINT_LIMITS,
  slugifyDocId,
  type BlogArticleDoc,
  type BlogArticleStatus,
} from '../../lib/adminTypes';
import {
  AdminRequestError,
  checkBlogPublishReadiness,
  fetchBlogMediaList,
  makePublishBlogArticle,
  uploadBlogMedia,
  type BlogMediaItem,
  type BlogPublishCheckResponse,
} from '../../lib/adminService';
import {
  estimateReadingTime,
  isSafeBlogImageUrl,
  isSafeCanonicalUrl,
  isStaticDocumentPath,
  parseMarkdownPost,
  sanitizeBlogMarkdown,
  tokeniseInlineMarkdown,
} from '../../lib/markdownParser';
import { STUDIO_IMAGES } from '../../data/imageSeoData';
import { BlogStorageBackupPanel } from './BlogStorageBackupPanel';
import { AdminBlogAiGeneratorPanel } from './AdminBlogAiGeneratorPanel';

export interface AdminBlogDraftSeed {
  title: string;
  metaTitle: string;
  slug: string;
  description: string;
  summaryAnswer: string;
  category: string;
  readingTime: string;
  relatedServicePath: string;
  relatedServiceLabel: string;
  companionPostPath?: string;
  companionPostLabel?: string;
  bodyMarkdown: string;
}

interface AdminGuidesTabProps {
  cmsArticles: BlogArticleDoc[];
  canDelete: boolean;
  authToken?: string | null;
  initialDraft?: AdminBlogDraftSeed | null;
  createSignal?: number;
  onConsumeInitialDraft?: () => void;
  onSave: (
    existingId: string | null,
    input: Omit<BlogArticleDoc, 'id' | 'updatedAt' | 'updatedBy'> & {
      expectedUpdatedAt?: string;
    }
  ) => Promise<BlogArticleDoc | void>;
  onStatusChange?: (
    id: string,
    status: BlogArticleStatus,
    expectedUpdatedAt?: string
  ) => Promise<void>;
  onDelete: (id: string, title: string) => Promise<void>;
  onArticlesMutated?: (docs: BlogArticleDoc[]) => void;
}

const INPUT_CLASS =
  'w-full rounded-lg border border-[#d1dde4] bg-white px-3 py-2 text-sm text-[#003b4f] placeholder:text-[#57626c]/70 focus:border-[#00749c] focus:outline-none focus:ring-2 focus:ring-[#00749c]/20';

const DEFAULT_CATEGORIES = [
  'Technical Guide',
  'WordPress Maintenance',
  'WooCommerce',
  'Performance & CWV',
  'Accessibility',
  'Security & Recovery',
  'AI & Search (GEO)',
  'Agency Delivery',
  'Compliance & GDPR',
];

const RELATED_SERVICE_OPTIONS = [
  { path: '/services/', label: 'Explore Services' },
  { path: '/services/website-development/', label: 'Website Development' },
  { path: '/services/ecommerce-development/', label: 'WooCommerce Development' },
  { path: '/services/website-care-support/', label: 'WordPress Care & Support' },
  { path: '/services/ai-business-automation/', label: 'AI & Business Automation' },
  { path: '/services/ai-search-optimisation/', label: 'AI Search Optimisation' },
  { path: '/wordpress-speed-optimisation/', label: 'WordPress Speed Optimisation' },
  { path: '/white-label-wordpress-support-uk/', label: 'White-Label Support' },
  { path: '/wordpress-security-recovery/', label: 'Security & Recovery' },
  { path: '/wordpress-accessibility-wcag/', label: 'WCAG Accessibility' },
  { path: '/wordpress-migration-service/', label: 'WordPress Migration' },
  { path: '/wordpress-brand-design-system/', label: 'Brand Design System' },
];

const AUTOSAVE_RECOVERY_KEY = 'wpc_blog_cms_recovery_v1';
const PAGE_SIZE = 10;

type StatusTab = 'all' | 'published' | 'draft' | 'archived' | 'builtin';

interface CombinedRow {
  key: string;
  id: string;
  slug: string;
  title: string;
  category: string;
  status: BlogArticleStatus;
  source: 'builtin' | 'cms' | 'override';
  author: string;
  datePublished: string;
  dateModified: string;
  updatedAt: string;
  cmsDoc: BlogArticleDoc | null;
}

interface RecoverySnapshot {
  existingId: string | null;
  savedAtIso: string;
  baseUpdatedAt: string | null;
  title: string;
  slug: string;
  metaTitle: string;
  description: string;
  excerpt: string;
  summaryAnswer: string;
  category: string;
  tags: string[];
  featuredImageUrl: string;
  featuredImageAlt: string;
  canonicalUrl: string;
  ogTitle: string;
  ogDescription: string;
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
}

const STUDIO_IMAGE_CHOICES = Object.entries(STUDIO_IMAGES).map(([key, img]) => ({
  key,
  label: img.alt.split(' ').slice(0, 6).join(' '),
  url: img.webpUrl,
  alt: img.alt,
}));

function escapeFrontmatter(val: string): string {
  return val.replace(/[\r\n]+/g, ' ').replace(/"/g, '\\"').trim();
}

function buildMarkdownExport(doc: {
  title: string;
  metaTitle: string;
  slug: string;
  description: string;
  excerpt?: string;
  summaryAnswer?: string;
  category: string;
  tags?: string[];
  featuredImageUrl?: string;
  featuredImageAlt?: string;
  datePublished: string;
  dateModified: string;
  readingTime: string;
  author: string;
  relatedServicePath: string;
  relatedServiceLabel: string;
  bodyMarkdown: string;
}): string {
  const fm = [
    '---',
    `title: "${escapeFrontmatter(doc.title)}"`,
    `metaTitle: "${escapeFrontmatter(doc.metaTitle || doc.title)}"`,
    `slug: "${escapeFrontmatter(doc.slug)}"`,
    `description: "${escapeFrontmatter(doc.description)}"`,
    doc.excerpt ? `excerpt: "${escapeFrontmatter(doc.excerpt)}"` : '',
    doc.summaryAnswer ? `summaryAnswer: "${escapeFrontmatter(doc.summaryAnswer)}"` : '',
    `category: "${escapeFrontmatter(doc.category)}"`,
    doc.tags?.length ? `tags: "${escapeFrontmatter(doc.tags.join(', '))}"` : '',
    doc.featuredImageUrl ? `featuredImageUrl: "${escapeFrontmatter(doc.featuredImageUrl)}"` : '',
    doc.featuredImageAlt ? `featuredImageAlt: "${escapeFrontmatter(doc.featuredImageAlt)}"` : '',
    `datePublished: "${doc.datePublished}"`,
    `dateModified: "${doc.dateModified}"`,
    `readingTime: "${escapeFrontmatter(doc.readingTime)}"`,
    `author: "${escapeFrontmatter(doc.author)}"`,
    `relatedServicePath: "${escapeFrontmatter(doc.relatedServicePath)}"`,
    `relatedServiceLabel: "${escapeFrontmatter(doc.relatedServiceLabel)}"`,
    '---',
    '',
    doc.bodyMarkdown.trim(),
    '',
  ]
    .filter((l) => l !== '')
    .join('\n');
  return fm;
}

function triggerMarkdownDownload(slug: string, content: string): void {
  const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${slug || 'post'}.md`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function PreviewInline({ text }: { text: string }) {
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
        if (tok.type === 'italic') {
          return (
            <em key={i} className="italic">
              {tok.value}
            </em>
          );
        }
        if (tok.type === 'code') {
          return (
            <code
              key={i}
              className="rounded bg-[#edf3f6] px-1.5 py-0.5 font-mono text-[0.88em] text-[#003b4f]"
            >
              {tok.value}
            </code>
          );
        }
        if (tok.type === 'link') {
          const isStatic = isStaticDocumentPath(tok.href);
          return (
            <a
              key={i}
              href={tok.href}
              target={isStatic || tok.href.startsWith('https://') ? '_blank' : undefined}
              rel="noopener noreferrer"
              onClick={(e) => e.preventDefault()}
              className="font-medium text-[#00749c] underline underline-offset-4"
            >
              {tok.label}
            </a>
          );
        }
        return <span key={i}>{tok.value}</span>;
      })}
    </>
  );
}

const PRIVATE_MEDIA_RE = /^\/api\/media\/blog\/([a-z0-9][a-z0-9._-]{0,120}\.(?:png|jpe?g|webp|avif))$/i;

function AdminMediaImage({
  src,
  alt,
  authToken,
  className,
}: {
  src: string;
  alt: string;
  authToken?: string | null;
  className?: string;
}) {
  const [resolvedSrc, setResolvedSrc] = useState<string>(src);

  useEffect(() => {
    const match = src.trim().match(PRIVATE_MEDIA_RE);
    if (!match || !authToken) {
      setResolvedSrc(src);
      return;
    }
    let active = true;
    let objectUrl: string | null = null;
    fetch(`/api/admin/blog-media/${encodeURIComponent(match[1])}`, {
      headers: { Authorization: `Bearer ${authToken}` },
    })
      .then((res) => (res.ok ? res.blob() : null))
      .then((blob) => {
        if (!active || !blob) return;
        objectUrl = URL.createObjectURL(blob);
        setResolvedSrc(objectUrl);
      })
      .catch(() => {
        // Fallback keeps original src so published assets still render if auth fetch fails
      });
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [src, authToken]);

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      className={className}
    />
  );
}

function SafeArticlePreview({
  title,
  category,
  author,
  datePublished,
  readingTime,
  description,
  excerpt,
  summaryAnswer,
  featuredImageUrl,
  featuredImageAlt,
  tags,
  bodyMarkdown,
  slug,
  authToken,
}: {
  title: string;
  category: string;
  author: string;
  datePublished: string;
  readingTime: string;
  description: string;
  excerpt: string;
  summaryAnswer: string;
  featuredImageUrl: string;
  featuredImageAlt: string;
  tags: string[];
  bodyMarkdown: string;
  slug: string;
  authToken?: string | null;
}) {
  const safeSlug = /^[a-z0-9-]+$/.test(slug) ? slug : 'preview-post';
  const parsed = useMemo(() => {
    try {
      const md = buildMarkdownExport({
        title: title || 'Untitled post',
        metaTitle: title || 'Untitled post',
        slug: safeSlug,
        description: description || excerpt || 'Preview description',
        excerpt,
        summaryAnswer,
        category: category || 'Technical Guide',
        tags,
        featuredImageUrl: isSafeBlogImageUrl(featuredImageUrl) ? featuredImageUrl : '',
        featuredImageAlt,
        datePublished: datePublished || new Date().toISOString().slice(0, 10),
        dateModified: new Date().toISOString().slice(0, 10),
        readingTime: readingTime || estimateReadingTime(bodyMarkdown),
        author: author || 'WPCarePoint Engineering Team',
        relatedServicePath: '/services/',
        relatedServiceLabel: 'Explore Services',
        bodyMarkdown: sanitizeBlogMarkdown(bodyMarkdown || '*Start writing your article above to preview it here.*'),
      });
      return parseMarkdownPost(md);
    } catch {
      return null;
    }
  }, [
    title,
    safeSlug,
    description,
    excerpt,
    summaryAnswer,
    category,
    tags,
    featuredImageUrl,
    featuredImageAlt,
    datePublished,
    readingTime,
    author,
    bodyMarkdown,
  ]);

  if (!parsed) {
    return (
      <div className="rounded-xl border border-[#dde6eb] bg-[#f7f9fa] p-6 text-sm text-[#57626c]">
        Unable to render preview. Check your title, slug, and content fields.
      </div>
    );
  }

  return (
    <article className="mx-auto max-w-3xl rounded-xl border border-[#dde6eb] bg-white p-6 sm:p-10 space-y-6">
      <header className="space-y-3 border-b border-[#dde6eb] pb-5">
        <p className="text-[11px] font-mono font-semibold uppercase tracking-[0.12em] text-[#00749c]">
          {parsed.category} · Safe Preview (No scripts executed)
        </p>
        <h2 className="font-display text-2xl sm:text-4xl font-semibold tracking-tight text-[#003b4f] leading-tight">
          {parsed.title}
        </h2>
        {(excerpt || description) && (
          <p className="text-base text-[#57626c] leading-relaxed">{excerpt || description}</p>
        )}
        <p className="text-xs text-[#57626c]">
          {parsed.author} · {parsed.datePublished} · {parsed.readingTime}
        </p>
      </header>

      {featuredImageUrl && isSafeBlogImageUrl(featuredImageUrl) && (
        <figure className="overflow-hidden rounded-xl border border-[#dde6eb] bg-[#f7f9fa]">
          <AdminMediaImage
            src={featuredImageUrl}
            alt={featuredImageAlt || parsed.title}
            authToken={authToken}
            className="w-full max-h-80 object-cover"
          />
          {featuredImageAlt && (
            <figcaption className="px-4 py-2 text-xs text-[#57626c] bg-white border-t border-[#edf2f5]">
              {featuredImageAlt}
            </figcaption>
          )}
        </figure>
      )}

      {parsed.summaryAnswer && (
        <div className="rounded-xl border border-[#00749c]/35 bg-[#f7f9fa] p-4">
          <p className="text-[11px] font-mono font-semibold uppercase tracking-[0.1em] text-[#00749c] mb-1">
            Quick Answer
          </p>
          <p className="text-sm text-[#003b4f] leading-relaxed">
            <PreviewInline text={parsed.summaryAnswer} />
          </p>
        </div>
      )}

      <div className="space-y-4 text-sm sm:text-base text-[#2e2e2e] leading-relaxed">
        {parsed.blocks.map((block, idx) => {
          if (block.type === 'h2') {
            return (
              <h3 key={idx} className="font-display text-xl sm:text-2xl font-semibold text-[#003b4f] pt-3">
                {block.text}
              </h3>
            );
          }
          if (block.type === 'h3') {
            return (
              <h4 key={idx} className="font-display text-lg font-semibold text-[#003b4f] pt-2">
                {block.text}
              </h4>
            );
          }
          if (block.type === 'p') {
            return (
              <p key={idx}>
                <PreviewInline text={block.text} />
              </p>
            );
          }
          if (block.type === 'ul') {
            return (
              <ul key={idx} className="list-disc pl-6 space-y-1.5">
                {block.items.map((item, i) => (
                  <li key={i}>
                    <PreviewInline text={item} />
                  </li>
                ))}
              </ul>
            );
          }
          if (block.type === 'ol') {
            return (
              <ol key={idx} className="list-decimal pl-6 space-y-1.5">
                {block.items.map((item, i) => (
                  <li key={i}>
                    <PreviewInline text={item} />
                  </li>
                ))}
              </ol>
            );
          }
          if (block.type === 'blockquote') {
            return (
              <blockquote
                key={idx}
                className="rounded-lg bg-[#f2f7f9] border border-[#d6e4ec] px-4 py-3 text-sm text-[#003b4f] italic space-y-1"
              >
                {block.lines.map((line, i) => (
                  <p key={i}>
                    <PreviewInline text={line} />
                  </p>
                ))}
              </blockquote>
            );
          }
          if (block.type === 'image') {
            return (
              <figure key={idx} className="overflow-hidden rounded-lg border border-[#dde6eb]">
                <img
                  src={block.src}
                  alt={block.alt}
                  referrerPolicy="no-referrer"
                  className="w-full max-h-96 object-cover bg-[#f7f9fa]"
                />
                {block.alt && (
                  <figcaption className="px-3 py-2 text-xs text-[#57626c] bg-[#f7f9fa]">
                    {block.alt}
                  </figcaption>
                )}
              </figure>
            );
          }
          if (block.type === 'table') {
            return (
              <div key={idx} className="overflow-x-auto rounded-lg border border-[#dde6eb]">
                <table className="min-w-full text-left text-xs sm:text-sm divide-y divide-[#dde6eb]">
                  <thead className="bg-[#f2f7f9] text-[#003b4f]">
                    <tr>
                      {block.headers.map((h, i) => (
                        <th key={i} className="px-3 py-2 font-semibold">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#edf2f5] bg-white">
                    {block.rows.map((r, ri) => (
                      <tr key={ri}>
                        {r.map((cell, ci) => (
                          <td key={ci} className="px-3 py-2">
                            <PreviewInline text={cell} />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          }
          return null;
        })}
      </div>

      {tags.length > 0 && (
        <div className="pt-4 border-t border-[#dde6eb] flex flex-wrap items-center gap-2 text-xs text-[#57626c]">
          <span className="font-semibold text-[#003b4f]">Tags:</span>
          {tags.map((t) => (
            <span key={t} className="font-mono">
              #{t}
            </span>
          ))}
        </div>
      )}
    </article>
  );
}

export function AdminGuidesTab({
  cmsArticles,
  canDelete,
  authToken,
  initialDraft,
  createSignal = 0,
  onConsumeInitialDraft,
  onSave,
  onStatusChange,
  onDelete,
  onArticlesMutated,
}: AdminGuidesTabProps) {
  // List / filter state
  const [workspaceMode, setWorkspaceMode] = useState<'articles' | 'ai_generator'>('articles');
  const [statusTab, setStatusTab] = useState<StatusTab>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [sortBy, setSortBy] = useState<'updated_desc' | 'published_desc' | 'title_asc'>('updated_desc');
  const [page, setPage] = useState(1);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [busyRowId, setBusyRowId] = useState<string | null>(null);
  const [listFeedback, setListFeedback] = useState<{ kind: 'ok' | 'error'; message: string } | null>(null);

  // Explicit single-article "Make Publish" confirmation modal state
  const [makePublishTarget, setMakePublishTarget] = useState<{
    id: string;
    title: string;
    slug: string;
    updatedAt: string;
  } | null>(null);
  const [publishCheck, setPublishCheck] = useState<BlogPublishCheckResponse | null>(null);
  const [checkingPublish, setCheckingPublish] = useState(false);
  const [confirmingPublish, setConfirmingPublish] = useState(false);
  const [publishModalError, setPublishModalError] = useState<string | null>(null);

  // Editor state
  const [editorOpen, setEditorOpen] = useState(false);
  const [editorView, setEditorView] = useState<'write' | 'preview'>('write');
  const [existingId, setExistingId] = useState<string | null>(null);
  const [baseUpdatedAt, setBaseUpdatedAt] = useState<string | null>(null);
  const [slugTouched, setSlugTouched] = useState(false);

  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [metaTitle, setMetaTitle] = useState('');
  const [description, setDescription] = useState('');
  const [excerpt, setExcerpt] = useState('');
  const [summaryAnswer, setSummaryAnswer] = useState('');
  const [category, setCategory] = useState('Technical Guide');
  const [tags, setTags] = useState<string[]>([]);
  const [tagDraft, setTagDraft] = useState('');
  const [featuredImageUrl, setFeaturedImageUrl] = useState('');
  const [featuredImageAlt, setFeaturedImageAlt] = useState('');
  const [canonicalUrl, setCanonicalUrl] = useState('');
  const [ogTitle, setOgTitle] = useState('');
  const [ogDescription, setOgDescription] = useState('');
  const [datePublished, setDatePublished] = useState(() => new Date().toISOString().slice(0, 10));
  const [dateModified, setDateModified] = useState(() => new Date().toISOString().slice(0, 10));
  const [readingTime, setReadingTime] = useState('5 min read');
  const [author, setAuthor] = useState('WPCarePoint Engineering Team');
  const [relatedServicePath, setRelatedServicePath] = useState('/services/');
  const [relatedServiceLabel, setRelatedServiceLabel] = useState('Explore Services');
  const [companionPostPath, setCompanionPostPath] = useState('');
  const [companionPostLabel, setCompanionPostLabel] = useState('');
  const [bodyMarkdown, setBodyMarkdown] = useState('');
  const [status, setStatus] = useState<BlogArticleStatus>('draft');
  const [isBuiltInOverride, setIsBuiltInOverride] = useState(false);

  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [autosaveState, setAutosaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [editorError, setEditorError] = useState<string | null>(null);
  const [conflictState, setConflictState] = useState<{ message: string; latestUpdatedAt?: string } | null>(null);
  const [showMediaPicker, setShowMediaPicker] = useState(false);
  const [uploadedMedia, setUploadedMedia] = useState<BlogMediaItem[]>([]);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [mediaError, setMediaError] = useState<string | null>(null);
  const [recoveryCandidate, setRecoveryCandidate] = useState<RecoverySnapshot | null>(null);
  const [showSeoPanel, setShowSeoPanel] = useState(true);

  const bodyRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const lastCreateSignalRef = useRef<number>(createSignal);

  // Check for interrupted local recovery draft on mount
  useEffect(() => {
    try {
      const raw = window.sessionStorage.getItem(AUTOSAVE_RECOVERY_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as RecoverySnapshot;
        if (parsed && (parsed.title || parsed.bodyMarkdown)) {
          setRecoveryCandidate(parsed);
        }
      }
    } catch {
      // Ignore storage access errors
    }
  }, []);

  // Load uploaded media library when picker opens
  useEffect(() => {
    if (!showMediaPicker || !authToken) return;
    void fetchBlogMediaList(authToken)
      .then((items) => setUploadedMedia(items))
      .catch(() => setUploadedMedia([]));
  }, [showMediaPicker, authToken]);

  const clearRecovery = () => {
    try {
      window.sessionStorage.removeItem(AUTOSAVE_RECOVERY_KEY);
    } catch {
      // ignore
    }
    setRecoveryCandidate(null);
  };

  const resetEditorFields = useCallback((seed?: Partial<RecoverySnapshot>) => {
    const today = new Date().toISOString().slice(0, 10);
    setExistingId(seed?.existingId ?? null);
    setBaseUpdatedAt(seed?.baseUpdatedAt ?? null);
    setSlugTouched(Boolean(seed?.slug));
    setTitle(seed?.title ?? '');
    setSlug(seed?.slug ?? '');
    setMetaTitle(seed?.metaTitle ?? '');
    setDescription(seed?.description ?? '');
    setExcerpt(seed?.excerpt ?? '');
    setSummaryAnswer(seed?.summaryAnswer ?? '');
    setCategory(seed?.category ?? 'Technical Guide');
    setTags(seed?.tags ?? []);
    setTagDraft('');
    setFeaturedImageUrl(seed?.featuredImageUrl ?? '');
    setFeaturedImageAlt(seed?.featuredImageAlt ?? '');
    setCanonicalUrl(seed?.canonicalUrl ?? '');
    setOgTitle(seed?.ogTitle ?? '');
    setOgDescription(seed?.ogDescription ?? '');
    setDatePublished(seed?.datePublished ?? today);
    setDateModified(seed?.dateModified ?? today);
    setReadingTime(seed?.readingTime ?? '5 min read');
    setAuthor(seed?.author ?? 'WPCarePoint Engineering Team');
    setRelatedServicePath(seed?.relatedServicePath ?? '/services/');
    setRelatedServiceLabel(seed?.relatedServiceLabel ?? 'Explore Services');
    setCompanionPostPath(seed?.companionPostPath ?? '');
    setCompanionPostLabel(seed?.companionPostLabel ?? '');
    setBodyMarkdown(seed?.bodyMarkdown ?? '');
    setStatus(seed?.status ?? 'draft');
    setIsBuiltInOverride(Boolean(seed?.isBuiltInOverride));
    setDirty(false);
    setEditorError(null);
    setConflictState(null);
    setAutosaveState('idle');
    setEditorView('write');
  }, []);

  const openNewPost = useCallback(() => {
    resetEditorFields();
    setEditorOpen(true);
  }, [resetEditorFields]);

  const openEditCmsDoc = useCallback(
    (doc: BlogArticleDoc) => {
      resetEditorFields({
        existingId: doc.id,
        baseUpdatedAt: doc.updatedAt,
        title: doc.title,
        slug: doc.slug,
        metaTitle: doc.metaTitle || doc.title,
        description: doc.description || '',
        excerpt: doc.excerpt || '',
        summaryAnswer: doc.summaryAnswer || '',
        category: doc.category || 'Technical Guide',
        tags: doc.tags || [],
        featuredImageUrl: doc.featuredImageUrl || '',
        featuredImageAlt: doc.featuredImageAlt || '',
        canonicalUrl: doc.canonicalUrl || '',
        ogTitle: doc.ogTitle || '',
        ogDescription: doc.ogDescription || '',
        datePublished: doc.datePublished,
        dateModified: doc.dateModified,
        readingTime: doc.readingTime || '5 min read',
        author: doc.author || 'WPCarePoint Engineering Team',
        relatedServicePath: doc.relatedServicePath || '/services/',
        relatedServiceLabel: doc.relatedServiceLabel || 'Explore Services',
        companionPostPath: doc.companionPostPath || '',
        companionPostLabel: doc.companionPostLabel || '',
        bodyMarkdown: doc.bodyMarkdown || '',
        status: doc.status,
        isBuiltInOverride: Boolean(doc.isBuiltInOverride),
      });
      setLastSavedAt(doc.updatedAt);
      setEditorOpen(true);
    },
    [resetEditorFields]
  );

  const openEditBuiltIn = useCallback(
    (slugKey: string) => {
      const existingOverride = cmsArticles.find((a) => a.slug === slugKey);
      if (existingOverride) {
        openEditCmsDoc(existingOverride);
        return;
      }
      const builtIn = BLOG_POSTS.find((p) => p.slug === slugKey);
      if (!builtIn) return;
      resetEditorFields({
        existingId: builtIn.slug,
        baseUpdatedAt: null,
        title: builtIn.title,
        slug: builtIn.slug,
        metaTitle: builtIn.metaTitle,
        description: builtIn.description,
        excerpt: builtIn.excerpt || '',
        summaryAnswer: builtIn.summaryAnswer || '',
        category: builtIn.category,
        tags: builtIn.tags || [],
        featuredImageUrl: builtIn.featuredImageUrl || '',
        featuredImageAlt: builtIn.featuredImageAlt || '',
        canonicalUrl: builtIn.canonicalOverride || '',
        ogTitle: builtIn.ogTitle || '',
        ogDescription: builtIn.ogDescription || '',
        datePublished: builtIn.datePublished,
        dateModified: new Date().toISOString().slice(0, 10),
        readingTime: builtIn.readingTime,
        author: builtIn.author,
        relatedServicePath: builtIn.relatedServicePath,
        relatedServiceLabel: builtIn.relatedServiceLabel,
        companionPostPath: builtIn.companionPostPath || '',
        companionPostLabel: builtIn.companionPostLabel || '',
        bodyMarkdown: getBuiltInBlogRawBody(builtIn.slug),
        status: 'published',
        isBuiltInOverride: true,
      });
      setEditorOpen(true);
    },
    [cmsArticles, openEditCmsDoc, resetEditorFields]
  );

  // Consume AI Advisor draft handoff
  useEffect(() => {
    if (!initialDraft) return;
    resetEditorFields({
      title: initialDraft.title,
      metaTitle: initialDraft.metaTitle,
      slug: initialDraft.slug,
      description: initialDraft.description,
      excerpt: initialDraft.description,
      summaryAnswer: initialDraft.summaryAnswer,
      category: initialDraft.category,
      readingTime: initialDraft.readingTime,
      relatedServicePath: initialDraft.relatedServicePath,
      relatedServiceLabel: initialDraft.relatedServiceLabel,
      companionPostPath: initialDraft.companionPostPath || '',
      companionPostLabel: initialDraft.companionPostLabel || '',
      bodyMarkdown: initialDraft.bodyMarkdown,
      status: 'draft',
    });
    setEditorOpen(true);
    onConsumeInitialDraft?.();
  }, [initialDraft, onConsumeInitialDraft, resetEditorFields]);

  // Open new post editor when triggered from Overview Command Centre Quick Actions
  useEffect(() => {
    if (createSignal > 0 && createSignal !== lastCreateSignalRef.current) {
      lastCreateSignalRef.current = createSignal;
      openNewPost();
    }
  }, [createSignal, openNewPost]);

  // Keep sessionStorage recovery draft updated whenever dirty
  useEffect(() => {
    if (!editorOpen || !dirty) return;
    const snap: RecoverySnapshot = {
      existingId,
      savedAtIso: new Date().toISOString(),
      baseUpdatedAt,
      title,
      slug,
      metaTitle,
      description,
      excerpt,
      summaryAnswer,
      category,
      tags,
      featuredImageUrl,
      featuredImageAlt,
      canonicalUrl,
      ogTitle,
      ogDescription,
      datePublished,
      dateModified,
      readingTime,
      author,
      relatedServicePath,
      relatedServiceLabel,
      companionPostPath,
      companionPostLabel,
      bodyMarkdown,
      status,
      isBuiltInOverride,
    };
    try {
      window.sessionStorage.setItem(AUTOSAVE_RECOVERY_KEY, JSON.stringify(snap));
    } catch {
      // ignore storage quota errors
    }
  }, [
    editorOpen,
    dirty,
    existingId,
    baseUpdatedAt,
    title,
    slug,
    metaTitle,
    description,
    excerpt,
    summaryAnswer,
    category,
    tags,
    featuredImageUrl,
    featuredImageAlt,
    canonicalUrl,
    ogTitle,
    ogDescription,
    datePublished,
    dateModified,
    readingTime,
    author,
    relatedServicePath,
    relatedServiceLabel,
    companionPostPath,
    companionPostLabel,
    bodyMarkdown,
    status,
    isBuiltInOverride,
  ]);

  // Live slug collision check
  const normalizedSlug = useMemo(() => {
    const raw = (slug || title).trim().toLowerCase();
    return slugifyDocId(raw, '').replace(/[^a-z0-9-]/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');
  }, [slug, title]);

  const slugCollisionError = useMemo(() => {
    if (!normalizedSlug) return null;
    const dupCustom = cmsArticles.find(
      (a) => a.slug.toLowerCase() === normalizedSlug && (!existingId || a.id !== existingId)
    );
    if (dupCustom) {
      return `Slug "/blog/${normalizedSlug}/" is already used by "${dupCustom.title}".`;
    }
    if (BUILTIN_BLOG_SLUGS.has(normalizedSlug) && !isBuiltInOverride) {
      return `Slug "/blog/${normalizedSlug}/" belongs to a built-in guide. Choose a unique slug.`;
    }
    return null;
  }, [normalizedSlug, cmsArticles, existingId, isBuiltInOverride]);

  // Combined row list
  const allRows = useMemo<CombinedRow[]>(() => {
    const map = new Map<string, CombinedRow>();
    for (const bp of BLOG_POSTS) {
      map.set(bp.slug, {
        key: `builtin:${bp.slug}`,
        id: bp.slug,
        slug: bp.slug,
        title: bp.title,
        category: bp.category,
        status: 'published',
        source: 'builtin',
        author: bp.author,
        datePublished: bp.datePublished,
        dateModified: bp.dateModified,
        updatedAt: `${bp.dateModified}T00:00:00.000Z`,
        cmsDoc: null,
      });
    }
    for (const doc of cmsArticles) {
      const isOverride = doc.isBuiltInOverride || BUILTIN_BLOG_SLUGS.has(doc.slug);
      map.set(doc.slug, {
        key: `cms:${doc.id}`,
        id: doc.id,
        slug: doc.slug,
        title: doc.title,
        category: doc.category,
        status: doc.status,
        source: isOverride ? 'override' : 'cms',
        author: doc.author,
        datePublished: doc.datePublished,
        dateModified: doc.dateModified,
        updatedAt: doc.updatedAt,
        cmsDoc: doc,
      });
    }
    return Array.from(map.values());
  }, [cmsArticles]);

  const counts = useMemo(
    () => ({
      all: allRows.length,
      published: allRows.filter((r) => r.status === 'published').length,
      draft: allRows.filter((r) => r.status === 'draft').length,
      archived: allRows.filter((r) => r.status === 'archived').length,
      builtin: allRows.filter((r) => r.source === 'builtin' || r.source === 'override').length,
    }),
    [allRows]
  );

  const availableCategories = useMemo(
    () =>
      Array.from(new Set([...DEFAULT_CATEGORIES, ...allRows.map((r) => r.category)])).sort((a, b) =>
        a.localeCompare(b)
      ),
    [allRows]
  );

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allRows
      .filter((r) => {
        if (statusTab === 'builtin') return r.source === 'builtin' || r.source === 'override';
        if (statusTab !== 'all' && r.status !== statusTab) return false;
        if (categoryFilter !== 'all' && r.category !== categoryFilter) return false;
        if (q) {
          const hay = `${r.title} ${r.slug} ${r.category} ${r.author} ${(r.cmsDoc?.tags || []).join(' ')}`.toLowerCase();
          return hay.includes(q);
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'title_asc') return a.title.localeCompare(b.title);
        if (sortBy === 'published_desc') return b.datePublished.localeCompare(a.datePublished);
        return b.updatedAt.localeCompare(a.updatedAt);
      });
  }, [allRows, statusTab, categoryFilter, searchQuery, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = filteredRows.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  useEffect(() => {
    setPage(1);
  }, [statusTab, categoryFilter, searchQuery, sortBy]);

  // Validation checklist
  const publishValidation = useMemo(() => {
    const issues: string[] = [];
    if (!title.trim()) issues.push('Post title is required.');
    if (!normalizedSlug) issues.push('A valid URL slug is required.');
    if (slugCollisionError) issues.push(slugCollisionError);
    if (!description.trim() && !excerpt.trim()) issues.push('Meta description or excerpt is required.');
    if (!bodyMarkdown.trim()) issues.push('Article content body is required.');
    if (featuredImageUrl.trim() && !isSafeBlogImageUrl(featuredImageUrl.trim())) {
      issues.push('Featured image URL must be a relative site path or HTTPS URL.');
    }
    if (canonicalUrl.trim() && !isSafeCanonicalUrl(canonicalUrl.trim())) {
      issues.push('Canonical URL must be a root-relative path or HTTPS URL.');
    }
    const warnings: string[] = [];
    if (featuredImageUrl.trim() && !featuredImageAlt.trim()) {
      warnings.push('Featured image has no alt text (recommended for accessibility & SEO).');
    }
    if ((metaTitle || title).length > 60) {
      warnings.push(`SEO title is ${(metaTitle || title).length} chars (recommended ≤ 60).`);
    }
    if (description.length > 155) {
      warnings.push(`Meta description is ${description.length} chars (recommended ≤ 155).`);
    }
    return { issues, warnings, canPublish: issues.length === 0 };
  }, [
    title,
    normalizedSlug,
    slugCollisionError,
    description,
    excerpt,
    bodyMarkdown,
    featuredImageUrl,
    featuredImageAlt,
    canonicalUrl,
    metaTitle,
  ]);

  const markDirty = () => {
    setDirty(true);
    setAutosaveState('idle');
    setEditorError(null);
  };

  const buildPayload = (
    overrideStatus?: BlogArticleStatus,
    skipConflict = false
  ): Omit<BlogArticleDoc, 'id' | 'updatedAt' | 'updatedBy'> & { expectedUpdatedAt?: string } => {
    const targetStatus = overrideStatus ?? status;
    const today = new Date().toISOString().slice(0, 10);
    return {
      slug: normalizedSlug || 'uk-guide',
      title: title.trim(),
      metaTitle: (metaTitle || title).trim(),
      description: (description || excerpt).trim().slice(0, BLUEPRINT_LIMITS.blogArticle.description),
      ...(excerpt.trim() ? { excerpt: excerpt.trim() } : {}),
      summaryAnswer: summaryAnswer.trim(),
      category: category.trim() || 'Technical Guide',
      ...(tags.length > 0 ? { tags } : {}),
      ...(featuredImageUrl.trim() ? { featuredImageUrl: featuredImageUrl.trim() } : {}),
      ...(featuredImageUrl.trim() && featuredImageAlt.trim()
        ? { featuredImageAlt: featuredImageAlt.trim() }
        : {}),
      ...(canonicalUrl.trim() ? { canonicalUrl: canonicalUrl.trim() } : {}),
      ...(ogTitle.trim() ? { ogTitle: ogTitle.trim() } : {}),
      ...(ogDescription.trim() ? { ogDescription: ogDescription.trim() } : {}),
      datePublished: datePublished || today,
      dateModified: today,
      readingTime: readingTime.trim() || estimateReadingTime(bodyMarkdown),
      author: author.trim() || 'WPCarePoint Engineering Team',
      relatedServicePath: relatedServicePath.trim() || '/services/',
      relatedServiceLabel: relatedServiceLabel.trim() || 'Explore Services',
      companionPostPath: companionPostPath.trim(),
      companionPostLabel: companionPostLabel.trim(),
      bodyMarkdown: sanitizeBlogMarkdown(bodyMarkdown),
      status: targetStatus,
      isBuiltInOverride,
      ...(!skipConflict && baseUpdatedAt ? { expectedUpdatedAt: baseUpdatedAt } : {}),
    };
  };

  const handleSave = async (
    targetStatus?: BlogArticleStatus,
    options?: { isAutosave?: boolean; skipConflict?: boolean }
  ) => {
    const nextStatus = targetStatus ?? status;
    if (nextStatus === 'published' && !publishValidation.canPublish) {
      setEditorError(publishValidation.issues[0]);
      return;
    }
    if (!title.trim() || !normalizedSlug || slugCollisionError) {
      if (!options?.isAutosave) {
        setEditorError(slugCollisionError || 'Title and unique URL slug are required.');
      }
      return;
    }
    if (options?.isAutosave) {
      setAutosaveState('saving');
    } else {
      setSaving(true);
      setEditorError(null);
      setConflictState(null);
    }

    try {
      const payload = buildPayload(nextStatus, options?.skipConflict);
      const saved = await onSave(existingId, payload);
      if (saved) {
        setExistingId(saved.id);
        setBaseUpdatedAt(saved.updatedAt);
        setLastSavedAt(saved.updatedAt);
        setStatus(saved.status);
        setSlug(saved.slug);
        setDateModified(saved.dateModified);
      } else {
        setStatus(nextStatus);
        setLastSavedAt(new Date().toISOString());
      }
      setDirty(false);
      setAutosaveState('saved');
      clearRecovery();
    } catch (err) {
      const isConflict = err instanceof AdminRequestError && err.statusCode === 409;
      const msg = err instanceof Error ? err.message : 'Unable to save blog post.';
      if (isConflict) {
        setConflictState({ message: msg });
        setAutosaveState('error');
      } else if (!options?.isAutosave) {
        setEditorError(msg);
      } else {
        setAutosaveState('error');
      }
    } finally {
      if (!options?.isAutosave) setSaving(false);
    }
  };

  // Gentle debounced server autosave ONLY for existing drafts (never auto-publishes!)
  useEffect(() => {
    if (!editorOpen || !dirty || status !== 'draft' || !existingId || !title.trim() || slugCollisionError) {
      return;
    }
    if (!description.trim() && !bodyMarkdown.trim()) return;
    const timer = window.setTimeout(() => {
      void handleSave('draft', { isAutosave: true });
    }, 5000);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editorOpen, dirty, status, existingId, title, description, excerpt, bodyMarkdown, slugCollisionError]);

  const insertMarkdownSnippet = (before: string, after = '', fallback = '') => {
    const el = bodyRef.current;
    if (!el) {
      setBodyMarkdown((prev) => `${prev}${prev ? '\n\n' : ''}${before}${fallback}${after}`);
      markDirty();
      return;
    }
    const start = el.selectionStart ?? bodyMarkdown.length;
    const end = el.selectionEnd ?? bodyMarkdown.length;
    const selected = bodyMarkdown.slice(start, end) || fallback;
    const next = `${bodyMarkdown.slice(0, start)}${before}${selected}${after}${bodyMarkdown.slice(end)}`;
    setBodyMarkdown(next);
    markDirty();
    window.requestAnimationFrame(() => {
      el.focus();
      const cursor = start + before.length + selected.length;
      el.setSelectionRange(cursor, cursor);
    });
  };

  const handleUploadFile = async (file: File) => {
    if (!authToken) {
      setMediaError('Sign in to the Express backend to upload images.');
      return;
    }
    if (!['image/png', 'image/jpeg', 'image/webp', 'image/avif'].includes(file.type)) {
      setMediaError('Only PNG, JPEG, WebP, and AVIF images are permitted.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setMediaError('Image must be 2 MB or smaller.');
      return;
    }
    setUploadingMedia(true);
    setMediaError(null);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Failed to read selected file.'));
        reader.readAsDataURL(file);
      });
      const uploaded = await uploadBlogMedia(authToken, { dataUrl, mimeType: file.type });
      setUploadedMedia((prev) => [uploaded, ...prev]);
      setFeaturedImageUrl(uploaded.url);
      if (!featuredImageAlt.trim()) {
        setFeaturedImageAlt(title.trim() || file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' '));
      }
      markDirty();
      setShowMediaPicker(false);
    } catch (err) {
      setMediaError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploadingMedia(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleAddTag = () => {
    const clean = tagDraft.trim().slice(0, BLUEPRINT_LIMITS.blogArticle.tag);
    if (!clean) return;
    if (tags.length >= BLUEPRINT_LIMITS.blogArticle.maxTags) return;
    if (!tags.some((t) => t.toLowerCase() === clean.toLowerCase())) {
      setTags((prev) => [...prev, clean]);
      markDirty();
    }
    setTagDraft('');
  };

  const handleRowStatusAction = async (row: CombinedRow, nextStatus: BlogArticleStatus) => {
    if (!row.cmsDoc) return;
    setBusyRowId(row.id);
    setListFeedback(null);
    try {
      if (onStatusChange) {
        await onStatusChange(row.id, nextStatus, row.cmsDoc.updatedAt);
      } else {
        await onSave(row.id, {
          ...row.cmsDoc,
          status: nextStatus,
          dateModified: new Date().toISOString().slice(0, 10),
          expectedUpdatedAt: row.cmsDoc.updatedAt,
        });
      }
      setListFeedback({
        kind: 'ok',
        message: `"${row.title}" moved to ${nextStatus}.`,
      });
    } catch (err) {
      setListFeedback({
        kind: 'error',
        message: err instanceof Error ? err.message : 'Failed to update post status.',
      });
    } finally {
      setBusyRowId(null);
    }
  };

  const openMakePublishModal = async (target: {
    id: string;
    title: string;
    slug: string;
    updatedAt: string;
  }) => {
    setMakePublishTarget(target);
    setPublishCheck(null);
    setPublishModalError(null);
    if (!authToken) {
      setPublishModalError('Sign in to the backend server to verify and publish this article.');
      return;
    }
    setCheckingPublish(true);
    try {
      const check = await checkBlogPublishReadiness(authToken, target.id);
      setPublishCheck(check);
    } catch (err) {
      setPublishModalError(
        err instanceof Error ? err.message : 'Unable to run publish readiness validation.'
      );
    } finally {
      setCheckingPublish(false);
    }
  };

  const handleConfirmMakePublish = async () => {
    if (!makePublishTarget || !authToken) return;
    setConfirmingPublish(true);
    setPublishModalError(null);
    try {
      const result = await makePublishBlogArticle(
        authToken,
        makePublishTarget.id,
        makePublishTarget.updatedAt
      );
      const publishedDoc = result.post;
      if (onArticlesMutated) {
        onArticlesMutated([publishedDoc]);
      }
      if (editorOpen && existingId === publishedDoc.id) {
        setStatus(publishedDoc.status);
        setBaseUpdatedAt(publishedDoc.updatedAt);
        setLastSavedAt(publishedDoc.updatedAt);
        setDateModified(publishedDoc.dateModified);
        setDirty(false);
      }
      setListFeedback({
        kind: 'ok',
        message: `Published "${publishedDoc.title}" (/blog/${publishedDoc.slug}/). All other drafts remain private.`,
      });
      setMakePublishTarget(null);
      setPublishCheck(null);
    } catch (err) {
      setPublishModalError(
        err instanceof Error ? err.message : 'Unable to publish this article.'
      );
    } finally {
      setConfirmingPublish(false);
    }
  };

  const handleConfirmDelete = async (row: CombinedRow) => {
    if (!row.cmsDoc) return;
    setBusyRowId(row.id);
    setListFeedback(null);
    try {
      await onDelete(row.id, row.title);
      setConfirmDeleteId(null);
      setListFeedback({
        kind: 'ok',
        message:
          row.source === 'override'
            ? `Reverted "${row.title}" to its built-in Markdown guide.`
            : `Removed "${row.title}".`,
      });
    } catch (err) {
      setListFeedback({
        kind: 'error',
        message: err instanceof Error ? err.message : 'Unable to delete post.',
      });
    } finally {
      setBusyRowId(null);
    }
  };

  /* ==========================================================================
   * EDITOR VIEW (WordPress-Style 2-Column Writing Canvas + Inspector)
   * ======================================================================== */
  if (editorOpen) {
    return (
      <div className="space-y-4">
        {/* Top Editor Bar */}
        <div className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#dde6eb] bg-white px-4 py-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setEditorOpen(false)}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#d7e1e7] bg-[#f7f9fa] px-3 text-xs font-semibold text-[#003b4f] hover:border-[#00749c] cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>All Posts</span>
            </button>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#003b4f] truncate">
                {existingId ? (isBuiltInOverride ? 'Editing Built-in Guide Override' : 'Edit Post') : 'New Blog Post'}
              </p>
              <p className="text-[11px] text-[#57626c] font-mono truncate">
                {saving || autosaveState === 'saving'
                  ? 'Saving…'
                  : dirty
                    ? 'Unsaved changes'
                    : lastSavedAt
                      ? `Saved ${lastSavedAt.slice(11, 16) || 'locally'}`
                      : 'Draft ready'}
                {status === 'draft' ? ' · Private draft' : status === 'archived' ? ' · Archived' : ' · Live'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label="Editor view mode"
              className="inline-flex rounded-lg border border-[#d7e1e7] bg-[#f7f9fa] p-0.5"
            >
              <button
                type="button"
                aria-pressed={editorView === 'write'}
                onClick={() => setEditorView('write')}
                className={`rounded-md px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                  editorView === 'write' ? 'bg-white text-[#003b4f] shadow-xs' : 'text-[#57626c]'
                }`}
              >
                Write
              </button>
              <button
                type="button"
                aria-pressed={editorView === 'preview'}
                onClick={() => setEditorView('preview')}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                  editorView === 'preview' ? 'bg-white text-[#003b4f] shadow-xs' : 'text-[#57626c]'
                }`}
              >
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Preview</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => void handleSave('draft')}
              disabled={saving}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#d1dde4] bg-white px-3 text-xs font-semibold text-[#003b4f] hover:border-[#00749c] disabled:opacity-60 cursor-pointer"
            >
              <Save className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Save Draft</span>
            </button>

            {status === 'draft' && existingId && !dirty ? (
              <button
                type="button"
                onClick={() =>
                  void openMakePublishModal({
                    id: existingId,
                    title: title || 'Untitled draft',
                    slug: normalizedSlug || existingId,
                    updatedAt: baseUpdatedAt || '',
                  })
                }
                disabled={saving}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#00749c] hover:bg-[#003b4f] px-4 text-xs font-semibold text-white disabled:opacity-50 cursor-pointer"
              >
                <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Make Publish</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  if (status === 'draft') {
                    void (async () => {
                      await handleSave('draft');
                      if (existingId && !slugCollisionError) {
                        void openMakePublishModal({
                          id: existingId,
                          title: title || 'Untitled draft',
                          slug: normalizedSlug || existingId,
                          updatedAt: '',
                        });
                      }
                    })();
                  } else {
                    void handleSave('published');
                  }
                }}
                disabled={saving || !publishValidation.canPublish}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#00749c] hover:bg-[#003b4f] px-4 text-xs font-semibold text-white disabled:opacity-50 cursor-pointer"
              >
                {saving ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>{status === 'published' ? 'Update Published' : 'Make Publish'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Conflict / Error Banners */}
        {conflictState && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#f5d08a] bg-[#fffbeb] px-4 py-3 text-xs text-[#92400e]"
          >
            <div className="flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
              <p>
                <strong>Edit conflict:</strong> {conflictState.message}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const fresh = cmsArticles.find((a) => a.id === existingId);
                  if (fresh) openEditCmsDoc(fresh);
                  setConflictState(null);
                }}
                className="rounded-lg border border-[#d97706] bg-white px-2.5 py-1 text-xs font-semibold text-[#92400e] cursor-pointer"
              >
                Reload Latest
              </button>
              <button
                type="button"
                onClick={() => void handleSave(status, { skipConflict: true })}
                className="rounded-lg bg-[#92400e] px-2.5 py-1 text-xs font-semibold text-white cursor-pointer"
              >
                Overwrite Server
              </button>
            </div>
          </div>
        )}

        {editorError && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-xl border border-[#f4b4b4] bg-[#fee2e2] px-4 py-2.5 text-xs text-[#991b1b]"
          >
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{editorError}</span>
          </div>
        )}

        {/* Two-Column Editor Body */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* Main Writing Canvas */}
          <div className="xl:col-span-8 space-y-4">
            {editorView === 'preview' ? (
              <SafeArticlePreview
                title={title}
                category={category}
                author={author}
                datePublished={datePublished}
                readingTime={readingTime}
                description={description}
                excerpt={excerpt}
                summaryAnswer={summaryAnswer}
                featuredImageUrl={featuredImageUrl}
                featuredImageAlt={featuredImageAlt}
                tags={tags}
                bodyMarkdown={bodyMarkdown}
                slug={normalizedSlug}
                authToken={authToken}
              />
            ) : (
              <div className="rounded-xl border border-[#dde6eb] bg-white p-5 sm:p-6 space-y-5">
                {/* Title */}
                <label className="block space-y-1">
                  <span className="sr-only">Post Title</span>
                  <input
                    type="text"
                    required
                    maxLength={BLUEPRINT_LIMITS.blogArticle.title}
                    value={title}
                    onChange={(e) => {
                      const val = e.target.value;
                      setTitle(val);
                      if (!slugTouched && !existingId) {
                        setSlug(slugifyDocId(val, ''));
                      }
                      markDirty();
                    }}
                    placeholder="Add post title…"
                    className="w-full border-0 border-b border-[#dde6eb] pb-3 font-display text-2xl sm:text-3xl font-semibold text-[#003b4f] placeholder:text-[#57626c]/55 focus:border-[#00749c] focus:outline-none"
                  />
                </label>

                {/* Slug Permalink */}
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#57626c]">
                    <span className="font-mono">Permalink: https://wpcarepoint.co.uk/blog/</span>
                    <input
                      type="text"
                      aria-label="URL slug"
                      maxLength={BLUEPRINT_LIMITS.blogArticle.slug}
                      value={slug}
                      disabled={isBuiltInOverride}
                      onChange={(e) => {
                        setSlugTouched(true);
                        setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'));
                        markDirty();
                      }}
                      placeholder="your-post-slug"
                      className="min-w-[180px] flex-1 rounded-md border border-[#d1dde4] bg-[#f7f9fa] px-2 py-1 font-mono text-xs text-[#003b4f] focus:border-[#00749c] focus:outline-none disabled:opacity-65"
                    />
                    <span className="font-mono">/</span>
                  </div>
                  {slugCollisionError && (
                    <p className="text-xs font-medium text-[#991b1b]">{slugCollisionError}</p>
                  )}
                </div>

                {/* Formatting Toolbar */}
                <div className="space-y-1.5">
                  <div
                    role="toolbar"
                    aria-label="Markdown formatting toolbar"
                    className="flex flex-wrap items-center gap-1 rounded-t-lg border border-[#d1dde4] bg-[#f7f9fa] p-1.5"
                  >
                    {[
                      { label: 'Heading 2', icon: Heading2, fn: () => insertMarkdownSnippet('\n## ', '\n', 'Section Heading') },
                      { label: 'Heading 3', icon: Heading3, fn: () => insertMarkdownSnippet('\n### ', '\n', 'Subheading') },
                      { label: 'Bold', icon: Bold, fn: () => insertMarkdownSnippet('**', '**', 'bold text') },
                      { label: 'Italic', icon: Italic, fn: () => insertMarkdownSnippet('*', '*', 'italic text') },
                      { label: 'Bullet list', icon: List, fn: () => insertMarkdownSnippet('\n- ', '\n- Second item', 'First item') },
                      { label: 'Numbered list', icon: ListOrdered, fn: () => insertMarkdownSnippet('\n1. ', '\n2. Second step', 'First step') },
                      { label: 'Blockquote', icon: Quote, fn: () => insertMarkdownSnippet('\n> ', '\n', 'Key takeaway quote') },
                      { label: 'Inline code', icon: Code, fn: () => insertMarkdownSnippet('`', '`', 'code') },
                      { label: 'Link', icon: Link2, fn: () => insertMarkdownSnippet('[', '](https://wpcarepoint.co.uk/services/)', 'link label') },
                      { label: 'Image', icon: ImageIcon, fn: () => insertMarkdownSnippet('\n![', '](/assets/aistudio/WPCarePoint_logo_aa1597be.png)\n', 'Describe image') },
                      { label: 'Table', icon: Table2, fn: () => insertMarkdownSnippet('\n| Column A | Column B |\n| --- | --- |\n| Value 1 | Value 2 |\n', '', '') },
                    ].map((tool) => {
                      const Icon = tool.icon;
                      return (
                        <button
                          key={tool.label}
                          type="button"
                          title={tool.label}
                          aria-label={tool.label}
                          onClick={tool.fn}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[#003b4f] hover:bg-white hover:text-[#00749c] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]"
                        >
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      onClick={() => {
                        setReadingTime(estimateReadingTime(bodyMarkdown));
                        markDirty();
                      }}
                      className="ml-auto rounded-md px-2 py-1 text-[11px] font-semibold text-[#00749c] hover:bg-white cursor-pointer"
                    >
                      Auto reading time
                    </button>
                  </div>

                  <textarea
                    ref={bodyRef}
                    rows={16}
                    aria-label="Article Markdown content"
                    maxLength={BLUEPRINT_LIMITS.blogArticle.bodyMarkdown}
                    value={bodyMarkdown}
                    onChange={(e) => {
                      setBodyMarkdown(e.target.value);
                      markDirty();
                    }}
                    placeholder="Write your article in Markdown (supports ##, ###, lists, blockquotes, tables, images, **bold**, *italic*, `code`, and links). Unsafe HTML and scripts are stripped automatically."
                    className="w-full rounded-b-lg border border-t-0 border-[#d1dde4] bg-white p-3.5 font-mono text-xs sm:text-[13px] leading-relaxed text-[#2e2e2e] focus:border-[#00749c] focus:outline-none focus:ring-2 focus:ring-[#00749c]/20"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#57626c]">
                    <span>Safe Markdown renderer · zero raw HTML injection</span>
                    <span className="tabular-nums">
                      {bodyMarkdown.split(/\s+/).filter(Boolean).length} words · {estimateReadingTime(bodyMarkdown)}
                    </span>
                  </div>
                </div>

                {/* Excerpt & Quick Answer */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-[#edf2f5]">
                  <label className="block space-y-1">
                    <span className="text-xs font-semibold text-[#003b4f]">Excerpt</span>
                    <textarea
                      rows={3}
                      maxLength={BLUEPRINT_LIMITS.blogArticle.excerpt}
                      value={excerpt}
                      onChange={(e) => {
                        setExcerpt(e.target.value);
                        markDirty();
                      }}
                      placeholder="Short reader-facing summary shown on the blog index…"
                      className={INPUT_CLASS}
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs font-semibold text-[#003b4f]">Quick Answer (AIO / GEO Box)</span>
                    <textarea
                      rows={3}
                      maxLength={BLUEPRINT_LIMITS.blogArticle.summaryAnswer}
                      value={summaryAnswer}
                      onChange={(e) => {
                        setSummaryAnswer(e.target.value);
                        markDirty();
                      }}
                      placeholder="Direct 2-sentence answer displayed at the top of the guide…"
                      className={INPUT_CLASS}
                    />
                  </label>
                </div>
              </div>
            )}

            {/* SEO & Social Panel */}
            <div className="rounded-xl border border-[#dde6eb] bg-white">
              <button
                type="button"
                aria-expanded={showSeoPanel}
                onClick={() => setShowSeoPanel((prev) => !prev)}
                className="flex w-full items-center justify-between gap-2 px-5 py-3.5 text-left text-sm font-semibold text-[#003b4f] cursor-pointer"
              >
                <span>SEO, Canonical &amp; Social Sharing</span>
                <span className="text-xs font-normal text-[#57626c]">
                  {showSeoPanel ? 'Hide' : 'Show'}
                </span>
              </button>

              {showSeoPanel && (
                <div className="border-t border-[#edf2f5] p-5 space-y-4">
                  {/* Live SERP Preview */}
                  <div className="rounded-lg border border-[#e6edf1] bg-[#f7f9fa] p-3.5 space-y-1">
                    <p className="text-[11px] font-mono text-[#57626c] truncate">
                      {canonicalUrl.trim() || `https://wpcarepoint.co.uk/blog/${normalizedSlug || 'post-slug'}/`}
                    </p>
                    <p className="text-base font-medium text-[#1a0dab] truncate">
                      {(metaTitle || title || 'Post Title').slice(0, 68)}
                    </p>
                    <p className="text-xs text-[#4d5156] line-clamp-2">
                      {description || excerpt || 'Add a meta description to preview how this guide appears in Google Search results.'}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <label className="block space-y-1">
                      <span className="flex justify-between text-xs font-semibold text-[#003b4f]">
                        <span>SEO Title</span>
                        <span className="font-mono text-[#57626c] tabular-nums">
                          {(metaTitle || title).length}/60
                        </span>
                      </span>
                      <input
                        type="text"
                        maxLength={BLUEPRINT_LIMITS.blogArticle.metaTitle}
                        value={metaTitle}
                        onChange={(e) => {
                          setMetaTitle(e.target.value);
                          markDirty();
                        }}
                        placeholder={title || 'SEO page title'}
                        className={INPUT_CLASS}
                      />
                    </label>
                    <label className="block space-y-1">
                      <span className="text-xs font-semibold text-[#003b4f]">Canonical URL (optional override)</span>
                      <input
                        type="text"
                        maxLength={BLUEPRINT_LIMITS.blogArticle.canonicalUrl}
                        value={canonicalUrl}
                        onChange={(e) => {
                          setCanonicalUrl(e.target.value);
                          markDirty();
                        }}
                        placeholder={`/blog/${normalizedSlug || 'post-slug'}/`}
                        className={`${INPUT_CLASS} font-mono text-xs`}
                      />
                    </label>
                  </div>

                  <label className="block space-y-1">
                    <span className="flex justify-between text-xs font-semibold text-[#003b4f]">
                      <span>Meta Description</span>
                      <span className="font-mono text-[#57626c] tabular-nums">
                        {description.length}/155
                      </span>
                    </span>
                    <textarea
                      rows={2}
                      maxLength={BLUEPRINT_LIMITS.blogArticle.description}
                      value={description}
                      onChange={(e) => {
                        setDescription(e.target.value);
                        markDirty();
                      }}
                      placeholder="Concise summary targeting search intent (recommended 120–155 chars)…"
                      className={INPUT_CLASS}
                    />
                  </label>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <label className="block space-y-1">
                      <span className="text-xs font-semibold text-[#003b4f]">Social / OG Title (optional)</span>
                      <input
                        type="text"
                        maxLength={BLUEPRINT_LIMITS.blogArticle.ogTitle}
                        value={ogTitle}
                        onChange={(e) => {
                          setOgTitle(e.target.value);
                          markDirty();
                        }}
                        placeholder="Defaults to SEO title"
                        className={INPUT_CLASS}
                      />
                    </label>
                    <label className="block space-y-1">
                      <span className="text-xs font-semibold text-[#003b4f]">Social / OG Description (optional)</span>
                      <input
                        type="text"
                        maxLength={BLUEPRINT_LIMITS.blogArticle.ogDescription}
                        value={ogDescription}
                        onChange={(e) => {
                          setOgDescription(e.target.value);
                          markDirty();
                        }}
                        placeholder="Defaults to meta description"
                        className={INPUT_CLASS}
                      />
                    </label>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right Inspector Sidebar */}
          <aside className="xl:col-span-4 space-y-4">
            {/* Publishing & Validation */}
            <div className="rounded-xl border border-[#dde6eb] bg-white p-4 space-y-3">
              <h3 className="text-xs font-mono font-semibold uppercase tracking-[0.1em] text-[#00749c]">
                Publishing
              </h3>
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-[#003b4f]">Status</span>
                <select
                  value={status}
                  onChange={(e) => {
                    setStatus(e.target.value as BlogArticleStatus);
                    markDirty();
                  }}
                  className={INPUT_CLASS}
                >
                  <option value="draft">Draft (private)</option>
                  <option value="published">Published (public)</option>
                  <option value="archived">Archived (hidden)</option>
                </select>
              </label>

              <div className="grid grid-cols-2 gap-2.5">
                <label className="block space-y-1">
                  <span className="text-[11px] font-semibold text-[#003b4f]">Published</span>
                  <input
                    type="date"
                    value={datePublished}
                    onChange={(e) => {
                      setDatePublished(e.target.value);
                      markDirty();
                    }}
                    className={`${INPUT_CLASS} text-xs px-2`}
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-[11px] font-semibold text-[#003b4f]">Modified</span>
                  <input
                    type="date"
                    value={dateModified}
                    onChange={(e) => {
                      setDateModified(e.target.value);
                      markDirty();
                    }}
                    className={`${INPUT_CLASS} text-xs px-2`}
                  />
                </label>
              </div>

              <div className="space-y-1.5 pt-2 border-t border-[#edf2f5] text-[11px]">
                {publishValidation.issues.length > 0 ? (
                  <ul className="space-y-1 text-[#991b1b]">
                    {publishValidation.issues.map((issue) => (
                      <li key={issue} className="flex items-start gap-1.5">
                        <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                        <span>{issue}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="flex items-center gap-1.5 text-[#0d653b] font-medium">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Ready to publish</span>
                  </p>
                )}
                {publishValidation.warnings.map((warn) => (
                  <p key={warn} className="flex items-start gap-1.5 text-[#92400e]">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{warn}</span>
                  </p>
                ))}
              </div>

              {existingId && status === 'published' && (
                <button
                  type="button"
                  onClick={() => void handleSave('draft')}
                  disabled={saving}
                  className="w-full rounded-lg border border-[#d1dde4] bg-[#f7f9fa] py-2 text-xs font-semibold text-[#003b4f] hover:border-[#00749c] cursor-pointer"
                >
                  Unpublish &amp; Revert to Draft
                </button>
              )}
              {existingId && status !== 'archived' && (
                <button
                  type="button"
                  onClick={() => void handleSave('archived')}
                  disabled={saving}
                  className="w-full rounded-lg border border-[#e6edf1] py-1.5 text-xs font-medium text-[#57626c] hover:text-[#003b4f] cursor-pointer"
                >
                  Archive Post
                </button>
              )}
              <button
                type="button"
                onClick={() =>
                  triggerMarkdownDownload(
                    normalizedSlug || 'post',
                    buildMarkdownExport({
                      title,
                      metaTitle,
                      slug: normalizedSlug || 'post',
                      description,
                      excerpt,
                      summaryAnswer,
                      category,
                      tags,
                      featuredImageUrl,
                      featuredImageAlt,
                      datePublished,
                      dateModified,
                      readingTime,
                      author,
                      relatedServicePath,
                      relatedServiceLabel,
                      bodyMarkdown,
                    })
                  )
                }
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#e6edf1] py-1.5 text-xs font-medium text-[#57626c] hover:text-[#003b4f] cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Export as Markdown (.md)</span>
              </button>
            </div>

            {/* Featured Image */}
            <div className="rounded-xl border border-[#dde6eb] bg-white p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-mono font-semibold uppercase tracking-[0.1em] text-[#00749c]">
                  Featured Image
                </h3>
                <button
                  type="button"
                  onClick={() => setShowMediaPicker((p) => !p)}
                  className="text-xs font-semibold text-[#00749c] hover:text-[#003b4f] underline underline-offset-4 cursor-pointer"
                >
                  {showMediaPicker ? 'Close Library' : 'Choose / Upload'}
                </button>
              </div>

              {featuredImageUrl && isSafeBlogImageUrl(featuredImageUrl) && (
                <div className="relative overflow-hidden rounded-lg border border-[#dde6eb] bg-[#f7f9fa]">
                  <AdminMediaImage
                    src={featuredImageUrl}
                    alt={featuredImageAlt || 'Featured preview'}
                    authToken={authToken}
                    className="h-36 w-full object-cover"
                  />
                  <button
                    type="button"
                    aria-label="Remove featured image"
                    onClick={() => {
                      setFeaturedImageUrl('');
                      setFeaturedImageAlt('');
                      markDirty();
                    }}
                    className="absolute right-2 top-2 inline-flex h-7 w-7 items-center justify-center rounded-md bg-white/95 text-[#003b4f] border border-[#d1dde4] cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              )}

              <input
                type="text"
                aria-label="Featured image URL"
                maxLength={BLUEPRINT_LIMITS.blogArticle.featuredImageUrl}
                value={featuredImageUrl}
                onChange={(e) => {
                  setFeaturedImageUrl(e.target.value);
                  markDirty();
                }}
                placeholder="/assets/... or https://..."
                className={`${INPUT_CLASS} text-xs font-mono`}
              />
              <input
                type="text"
                aria-label="Featured image alt text"
                maxLength={BLUEPRINT_LIMITS.blogArticle.featuredImageAlt}
                value={featuredImageAlt}
                onChange={(e) => {
                  setFeaturedImageAlt(e.target.value);
                  markDirty();
                }}
                placeholder="Descriptive alt text for accessibility & SEO"
                className={`${INPUT_CLASS} text-xs`}
              />

              {showMediaPicker && (
                <div className="rounded-lg border border-[#d7e1e7] bg-[#f7f9fa] p-3 space-y-3">
                  <div className="space-y-1.5">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/avif"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) void handleUploadFile(file);
                      }}
                    />
                    <button
                      type="button"
                      disabled={uploadingMedia}
                      onClick={() => fileInputRef.current?.click()}
                      className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#00749c] bg-white py-2 text-xs font-semibold text-[#00749c] hover:bg-[#00749c] hover:text-white disabled:opacity-60 cursor-pointer"
                    >
                      {uploadingMedia ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span>Upload Raster Image (max 2 MB)</span>
                    </button>
                    {mediaError && <p className="text-[11px] text-[#991b1b]">{mediaError}</p>}
                  </div>

                  {uploadedMedia.length > 0 && (
                    <div className="space-y-1.5">
                      <p className="text-[11px] font-semibold text-[#003b4f]">Uploaded Media</p>
                      <div className="grid grid-cols-3 gap-1.5">
                        {uploadedMedia.slice(0, 6).map((m) => (
                          <button
                            key={m.filename}
                            type="button"
                            onClick={() => {
                              setFeaturedImageUrl(m.url);
                              markDirty();
                              setShowMediaPicker(false);
                            }}
                            className="overflow-hidden rounded border border-[#d1dde4] hover:border-[#00749c] cursor-pointer"
                          >
                            <AdminMediaImage src={m.url} alt={m.filename} authToken={authToken} className="h-14 w-full object-cover" />
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <p className="text-[11px] font-semibold text-[#003b4f]">Site Image Library</p>
                    <div className="grid grid-cols-3 gap-1.5 max-h-40 overflow-y-auto">
                      {STUDIO_IMAGE_CHOICES.map((choice) => (
                        <button
                          key={choice.key}
                          type="button"
                          title={choice.alt}
                          onClick={() => {
                            setFeaturedImageUrl(choice.url);
                            setFeaturedImageAlt(choice.alt);
                            markDirty();
                            setShowMediaPicker(false);
                          }}
                          className="overflow-hidden rounded border border-[#d1dde4] hover:border-[#00749c] cursor-pointer"
                        >
                          <img src={choice.url} alt={choice.label} className="h-14 w-full object-cover" />
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Taxonomy & Attribution */}
            <div className="rounded-xl border border-[#dde6eb] bg-white p-4 space-y-3">
              <h3 className="text-xs font-mono font-semibold uppercase tracking-[0.1em] text-[#00749c]">
                Category, Tags &amp; Author
              </h3>
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-[#003b4f]">Category</span>
                <select
                  value={category}
                  onChange={(e) => {
                    setCategory(e.target.value);
                    markDirty();
                  }}
                  className={INPUT_CLASS}
                >
                  {availableCategories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>

              <div className="space-y-1.5">
                <span className="text-xs font-semibold text-[#003b4f]">Tags</span>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={tagDraft}
                    maxLength={BLUEPRINT_LIMITS.blogArticle.tag}
                    onChange={(e) => setTagDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ',') {
                        e.preventDefault();
                        handleAddTag();
                      }
                    }}
                    placeholder="Add tag & press Enter"
                    className={`${INPUT_CLASS} text-xs`}
                  />
                  <button
                    type="button"
                    onClick={handleAddTag}
                    className="rounded-lg border border-[#d1dde4] bg-[#f7f9fa] px-2.5 text-xs font-semibold text-[#003b4f] hover:border-[#00749c] cursor-pointer"
                  >
                    Add
                  </button>
                </div>
                {tags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {tags.map((t) => (
                      <span
                        key={t}
                        className="inline-flex items-center gap-1 rounded border border-[#d1dde4] bg-[#f7f9fa] px-2 py-0.5 text-[11px] text-[#003b4f]"
                      >
                        {t}
                        <button
                          type="button"
                          aria-label={`Remove tag ${t}`}
                          onClick={() => {
                            setTags((prev) => prev.filter((item) => item !== t));
                            markDirty();
                          }}
                          className="text-[#57626c] hover:text-[#991b1b] cursor-pointer"
                        >
                          <X className="h-3 w-3" aria-hidden="true" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <label className="block space-y-1">
                <span className="text-xs font-semibold text-[#003b4f]">Author</span>
                <input
                  type="text"
                  maxLength={BLUEPRINT_LIMITS.blogArticle.author}
                  value={author}
                  onChange={(e) => {
                    setAuthor(e.target.value);
                    markDirty();
                  }}
                  className={INPUT_CLASS}
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-semibold text-[#003b4f]">Reading Time</span>
                <input
                  type="text"
                  maxLength={BLUEPRINT_LIMITS.blogArticle.readingTime}
                  value={readingTime}
                  onChange={(e) => {
                    setReadingTime(e.target.value);
                    markDirty();
                  }}
                  className={INPUT_CLASS}
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-semibold text-[#003b4f]">Related Service</span>
                <select
                  value={relatedServicePath}
                  onChange={(e) => {
                    const match = RELATED_SERVICE_OPTIONS.find((s) => s.path === e.target.value);
                    setRelatedServicePath(e.target.value);
                    if (match) setRelatedServiceLabel(match.label);
                    markDirty();
                  }}
                  className={INPUT_CLASS}
                >
                  {RELATED_SERVICE_OPTIONS.map((opt) => (
                    <option key={opt.path} value={opt.path}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </aside>
        </div>
      </div>
    );
  }

  /* ==========================================================================
   * POST MANAGEMENT LIST VIEW
   * ======================================================================== */
  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-[#dde6eb] pb-4">
        <div className="space-y-1">
          <p className="text-[11px] font-mono font-semibold uppercase tracking-[0.12em] text-[#00749c]">
            WordPress-Style Publishing Workspace
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#003b4f]">
            Blog Management
          </h2>
          <p className="text-sm text-[#57626c]">
            Create, draft, preview, publish, archive, and update every blog post without leaving the admin workspace. Drafts remain strictly private and excluded from public pages, sitemap, and RSS.
          </p>
        </div>
        <button
          type="button"
          onClick={openNewPost}
          className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-2 rounded-lg bg-[#00749c] hover:bg-[#003b4f] px-4 text-sm font-semibold text-white transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00b2d4] focus-visible:ring-offset-2"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>New Blog Post</span>
        </button>
      </div>

      {/* Blog Workspace Mode Switch */}
      <div
        role="tablist"
        aria-label="Blog management workspace"
        className="flex flex-wrap items-center gap-2"
      >
        <button
          type="button"
          role="tab"
          aria-selected={workspaceMode === 'articles'}
          onClick={() => setWorkspaceMode('articles')}
          className={`inline-flex min-h-[38px] items-center gap-2 rounded-lg border px-3.5 text-xs font-semibold transition-colors cursor-pointer ${
            workspaceMode === 'articles'
              ? 'border-[#003b4f] bg-[#003b4f] text-white'
              : 'border-[#d7e1e7] bg-white text-[#003b4f] hover:border-[#00749c]'
          }`}
        >
          <FileText className="h-3.5 w-3.5" aria-hidden="true" />
          <span>All Articles ({counts.all})</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={workspaceMode === 'ai_generator'}
          onClick={() => setWorkspaceMode('ai_generator')}
          className={`inline-flex min-h-[38px] items-center gap-2 rounded-lg border px-3.5 text-xs font-semibold transition-colors cursor-pointer ${
            workspaceMode === 'ai_generator'
              ? 'border-[#00749c] bg-[#00749c] text-white'
              : 'border-[#d7e1e7] bg-white text-[#003b4f] hover:border-[#00749c]'
          }`}
        >
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          <span>AI Draft Generator (20-Article Queue)</span>
        </button>
      </div>

      {workspaceMode === 'ai_generator' ? (
        <AdminBlogAiGeneratorPanel
          authToken={authToken}
          onDraftsSaved={(docs) => {
            if (onArticlesMutated) onArticlesMutated(docs);
          }}
          onOpenDraftInEditor={(doc) => {
            setWorkspaceMode('articles');
            openEditCmsDoc(doc);
          }}
        />
      ) : (
        <>
          {/* Durable Persistence Status, Backup Export & Migration Dry-Run Panel */}
          <BlogStorageBackupPanel authToken={authToken} builtInCount={BLOG_POSTS.length} />

      {/* Interrupted Recovery Banner */}
      {recoveryCandidate && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#00749c]/40 bg-[#f0f9fc] px-4 py-3 text-xs text-[#003b4f]">
          <p>
            <strong>Recovered unsaved draft:</strong> &ldquo;{recoveryCandidate.title || 'Untitled post'}&rdquo; from{' '}
            {recoveryCandidate.savedAtIso.slice(0, 16).replace('T', ' ')} UTC.
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                resetEditorFields(recoveryCandidate);
                setDirty(true);
                setEditorOpen(true);
                clearRecovery();
              }}
              className="rounded-lg bg-[#00749c] px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
            >
              Restore Draft
            </button>
            <button
              type="button"
              onClick={clearRecovery}
              className="rounded-lg border border-[#b9d2de] bg-white px-3 py-1.5 text-xs font-semibold text-[#003b4f] cursor-pointer"
            >
              Discard
            </button>
          </div>
        </div>
      )}

      {listFeedback && (
        <div
          role="status"
          className={`flex items-center justify-between gap-2 rounded-xl border px-4 py-2.5 text-xs ${
            listFeedback.kind === 'ok'
              ? 'border-[#b7e2c8] bg-[#ebf7f0] text-[#0d653b]'
              : 'border-[#f4b4b4] bg-[#fee2e2] text-[#991b1b]'
          }`}
        >
          <span>{listFeedback.message}</span>
          <button
            type="button"
            aria-label="Dismiss notice"
            onClick={() => setListFeedback(null)}
            className="cursor-pointer"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Status Filter Tabs & Search Controls */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div
          role="tablist"
          aria-label="Filter posts by status"
          className="flex flex-wrap items-center gap-1 rounded-lg border border-[#d7e1e7] bg-white p-1"
        >
          {(
            [
              { id: 'all', label: 'All', count: counts.all },
              { id: 'published', label: 'Published', count: counts.published },
              { id: 'draft', label: 'Drafts', count: counts.draft },
              { id: 'archived', label: 'Archived', count: counts.archived },
              { id: 'builtin', label: 'Built-in Guides', count: counts.builtin },
            ] as const
          ).map((tab) => {
            const active = statusTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setStatusTab(tab.id)}
                className={`min-h-[34px] rounded-md px-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#003b4f] text-white'
                    : 'text-[#57626c] hover:text-[#003b4f] hover:bg-[#f2f6f8]'
                }`}
              >
                {tab.label} <span className="ml-1 opacity-80 tabular-nums">({tab.count})</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 sm:w-56">
            <Search
              className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#57626c]"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Search blog posts"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search title, slug, tag…"
              className="w-full rounded-lg border border-[#d1dde4] bg-white py-2 pl-8 pr-3 text-xs text-[#003b4f] focus:border-[#00749c] focus:outline-none"
            />
          </div>
          <select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-lg border border-[#d1dde4] bg-white px-2.5 py-2 text-xs text-[#003b4f] focus:border-[#00749c] focus:outline-none"
          >
            <option value="all">All categories</option>
            {availableCategories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <select
            aria-label="Sort posts"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="rounded-lg border border-[#d1dde4] bg-white px-2.5 py-2 text-xs text-[#003b4f] focus:border-[#00749c] focus:outline-none"
          >
            <option value="updated_desc">Recently Modified</option>
            <option value="published_desc">Publish Date</option>
            <option value="title_asc">Title (A–Z)</option>
          </select>
        </div>
      </div>

      {/* Posts Table */}
      <div className="overflow-x-auto rounded-xl border border-[#dde6eb] bg-white">
        <table className="min-w-full divide-y divide-[#e6edf1] text-left text-xs">
          <thead className="bg-[#f7f9fa] text-[#003b4f]">
            <tr>
              <th className="px-4 py-3 font-semibold">Title &amp; Slug</th>
              <th className="px-3 py-3 font-semibold">Status</th>
              <th className="px-3 py-3 font-semibold hidden md:table-cell">Category</th>
              <th className="px-3 py-3 font-semibold hidden lg:table-cell">Author</th>
              <th className="px-3 py-3 font-semibold hidden sm:table-cell">Modified</th>
              <th className="px-4 py-3 font-semibold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#edf2f5]">
            {pageRows.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-sm text-[#57626c]">
                  <FileText className="mx-auto mb-2 h-6 w-6 text-[#00749c]/70" aria-hidden="true" />
                  No blog posts match your current filters.
                </td>
              </tr>
            ) : (
              pageRows.map((row) => {
                const isBusy = busyRowId === row.id;
                const confirming = confirmDeleteId === row.id;
                return (
                  <tr key={row.key} className="hover:bg-[#fafcfd]">
                    <td className="px-4 py-3 align-top max-w-sm">
                      <button
                        type="button"
                        onClick={() =>
                          row.cmsDoc ? openEditCmsDoc(row.cmsDoc) : openEditBuiltIn(row.slug)
                        }
                        className="text-left text-sm font-semibold text-[#003b4f] hover:text-[#00749c] cursor-pointer leading-snug"
                      >
                        {row.title}
                      </button>
                      <div className="mt-0.5 flex flex-wrap items-center gap-2 font-mono text-[11px] text-[#57626c]">
                        <span>/blog/{row.slug}/</span>
                        <span>·</span>
                        <span>
                          {row.source === 'builtin'
                            ? 'Built-in Markdown'
                            : row.source === 'override'
                              ? 'Built-in Override'
                              : 'CMS Post'}
                        </span>
                      </div>
                    </td>
                    <td className="px-3 py-3 align-top whitespace-nowrap">
                      <span
                        className={`inline-block rounded border px-2 py-0.5 text-[11px] font-semibold capitalize ${
                          row.status === 'published'
                            ? 'border-[#b7e2c8] bg-[#ebf7f0] text-[#0d653b]'
                            : row.status === 'draft'
                              ? 'border-[#f5d08a] bg-[#fef3c7] text-[#92400e]'
                              : 'border-[#d7e1e7] bg-[#f2f5f7] text-[#57626c]'
                        }`}
                      >
                        {row.status}
                      </span>
                    </td>
                    <td className="px-3 py-3 align-top hidden md:table-cell text-[#2e2e2e]">
                      {row.category}
                    </td>
                    <td className="px-3 py-3 align-top hidden lg:table-cell text-[#57626c]">
                      {row.author}
                    </td>
                    <td className="px-3 py-3 align-top hidden sm:table-cell text-[#57626c] tabular-nums whitespace-nowrap">
                      {row.dateModified}
                    </td>
                    <td className="px-4 py-3 align-top text-right whitespace-nowrap">
                      {confirming ? (
                        <div className="inline-flex items-center gap-1.5">
                          <span className="text-[11px] text-[#991b1b] font-medium">
                            {row.source === 'override' ? 'Revert?' : 'Delete?'}
                          </span>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleConfirmDelete(row)}
                            className="rounded bg-[#991b1b] px-2 py-1 text-[11px] font-semibold text-white cursor-pointer"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="rounded border border-[#d1dde4] bg-white px-2 py-1 text-[11px] text-[#003b4f] cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              row.cmsDoc ? openEditCmsDoc(row.cmsDoc) : openEditBuiltIn(row.slug)
                            }
                            className="rounded-md border border-[#d7e1e7] bg-white px-2 py-1 text-[11px] font-semibold text-[#003b4f] hover:border-[#00749c] cursor-pointer"
                          >
                            Edit
                          </button>
                          {row.status === 'published' && (
                            <a
                              href={`/blog/${row.slug}/`}
                              target="_blank"
                              rel="noopener noreferrer"
                              title="View live post"
                              className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[#d7e1e7] bg-white text-[#00749c] hover:border-[#00749c]"
                            >
                              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                            </a>
                          )}
                          {row.cmsDoc && row.status === 'draft' && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                void openMakePublishModal({
                                  id: row.id,
                                  title: row.title,
                                  slug: row.slug,
                                  updatedAt: row.cmsDoc!.updatedAt,
                                })
                              }
                              className="rounded-md border border-[#00749c] bg-[#00749c] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#003b4f] cursor-pointer"
                            >
                              Make Publish
                            </button>
                          )}
                          {row.cmsDoc && row.status === 'published' && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleRowStatusAction(row, 'draft')}
                              title="Revert to draft"
                              className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[#d7e1e7] bg-white text-[#57626c] hover:text-[#003b4f] cursor-pointer"
                            >
                              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          )}
                          {row.cmsDoc && row.status !== 'archived' && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleRowStatusAction(row, 'archived')}
                              title="Archive post"
                              className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[#d7e1e7] bg-white text-[#57626c] hover:text-[#003b4f] cursor-pointer"
                            >
                              <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          )}
                          {canDelete && row.cmsDoc && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => setConfirmDeleteId(row.id)}
                              title={row.source === 'override' ? 'Revert to built-in' : 'Delete post'}
                              aria-label={row.source === 'override' ? `Revert ${row.title}` : `Delete ${row.title}`}
                              className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[#e6edf1] bg-white text-[#991b1b] hover:border-[#f4b4b4] cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-[#57626c]">
          <span className="tabular-nums">
            Showing {(safePage - 1) * PAGE_SIZE + 1}–{Math.min(safePage * PAGE_SIZE, filteredRows.length)} of{' '}
            {filteredRows.length} posts
          </span>
          <div className="inline-flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#d1dde4] bg-white text-[#003b4f] disabled:opacity-40 cursor-pointer"
              aria-label="Previous page"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <span className="px-2 font-mono tabular-nums">
              {safePage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#d1dde4] bg-white text-[#003b4f] disabled:opacity-40 cursor-pointer"
              aria-label="Next page"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
        </>
      )}

      {/* Explicit Single-Article Make Publish Confirmation Modal */}
      {makePublishTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Confirm publishing blog article"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#002430]/55 p-4"
        >
          <div className="w-full max-w-lg rounded-2xl border border-[#d7e1e7] bg-white p-5 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-mono font-semibold uppercase tracking-wider text-[#00749c]">
                  Manual Owner Approval
                </p>
                <h3 className="text-lg font-semibold text-[#003b4f]">
                  Make Publish This Single Article?
                </h3>
              </div>
              <button
                type="button"
                aria-label="Close publish confirmation"
                onClick={() => setMakePublishTarget(null)}
                className="rounded-lg border border-[#d7e1e7] p-1 text-[#57626c] hover:text-[#003b4f] cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="rounded-xl border border-[#e6edf1] bg-[#f7f9fa] p-3 text-xs space-y-1">
              <p className="font-semibold text-[#003b4f]">{makePublishTarget.title}</p>
              <p className="font-mono text-[11px] text-[#57626c]">
                /blog/{makePublishTarget.slug}/
              </p>
              <p className="text-[11px] text-[#57626c]">
                Only this single article will become public on the blog, sitemap, and RSS feed. All other drafts stay private.
              </p>
            </div>

            {checkingPublish && (
              <div className="flex items-center gap-2 text-xs text-[#00749c]">
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Running validation and duplicate-slug checks…</span>
              </div>
            )}

            {publishCheck && (
              <div className="space-y-2">
                <ul className="space-y-1.5 text-xs">
                  {publishCheck.checks.map((chk) => (
                    <li
                      key={chk.id}
                      className={`flex items-start gap-2 rounded-lg border px-2.5 py-1.5 ${
                        chk.passed
                          ? 'border-[#b7e2c8] bg-[#f4fbf7] text-[#0d653b]'
                          : 'border-[#f4b4b4] bg-[#fef2f2] text-[#991b1b]'
                      }`}
                    >
                      {chk.passed ? (
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                      ) : (
                        <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                      )}
                      <span>
                        <strong>{chk.label}:</strong> {chk.detail}
                      </span>
                    </li>
                  ))}
                </ul>

                {publishCheck.warnings.length > 0 && (
                  <div className="rounded-lg border border-[#f5d08a] bg-[#fffbeb] p-2.5 text-[11px] text-[#92400e] space-y-1">
                    <p className="font-semibold">Human review reminders:</p>
                    <ul className="list-disc pl-4 space-y-0.5">
                      {publishCheck.warnings.map((w, wi) => (
                        <li key={wi}>{w}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {publishModalError && (
              <div
                role="alert"
                className="rounded-lg border border-[#f4b4b4] bg-[#fee2e2] px-3 py-2 text-xs text-[#991b1b]"
              >
                {publishModalError}
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#edf2f5]">
              <button
                type="button"
                onClick={() => setMakePublishTarget(null)}
                className="rounded-lg border border-[#d1dde4] bg-white px-3.5 py-2 text-xs font-semibold text-[#003b4f] cursor-pointer"
              >
                Cancel (Keep Draft)
              </button>
              <button
                type="button"
                disabled={
                  checkingPublish ||
                  confirmingPublish ||
                  Boolean(publishCheck && !publishCheck.canPublish)
                }
                onClick={() => void handleConfirmMakePublish()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#00749c] hover:bg-[#003b4f] px-4 py-2 text-xs font-semibold text-white disabled:opacity-50 cursor-pointer"
              >
                {confirmingPublish ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>Confirm Make Publish</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
