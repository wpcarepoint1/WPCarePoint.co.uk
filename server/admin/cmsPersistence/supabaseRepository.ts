import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { isPubliclyEligibleBlogPost } from '../../../src/lib/blogDiscovery.ts';
import {
  BLUEPRINT_LIMITS,
  cleanStringList,
  slugifyDocId,
  trimTo,
  type AuditLogDoc,
  type BlogArticleDoc,
  type BlogArticleStatus,
} from '../../../src/lib/adminTypes.ts';
import {
  estimateReadingTime,
  isSafeBlogImageUrl,
  isSafeCanonicalUrl,
  sanitizeBlogMarkdown,
} from '../../../src/lib/markdownParser.ts';
import { getBuiltInBlogSlugsServer } from '../blogCatalog.ts';
import type { BlogListQueryOptions, PaginatedBlogListResult } from '../workspaceStore.ts';
import {
  BlogConflictError,
  BlogPersistenceUnavailableError,
  BlogValidationError,
} from './errors.ts';
import { isSafeMediaFilename, normalizeSlug } from './mediaValidation.ts';
import type {
  BlogCategoryRecord,
  BlogCmsBackupManifest,
  BlogCmsRepository,
  BlogCmsStatsSnapshot,
  BlogCmsStorageStatus,
  BlogMediaBlobObject,
  BlogMediaBlobStore,
  BlogMediaRecord,
  BlogTagRecord,
  SaveBlogPostOptions,
} from './types.ts';

interface SupabaseBlogPostRow {
  id: string;
  legacy_id: string | null;
  slug: string;
  title: string;
  meta_title: string;
  description: string;
  excerpt: string;
  summary_answer: string;
  category_name: string;
  featured_image_media_id: string | null;
  featured_image_url: string;
  featured_image_alt: string;
  canonical_url: string;
  og_title: string;
  og_description: string;
  date_published: string;
  date_modified: string;
  reading_time: string;
  author: string;
  related_service_path: string;
  related_service_label: string;
  companion_post_path: string;
  companion_post_label: string;
  body_markdown: string;
  status: BlogArticleStatus;
  is_built_in_override: boolean;
  revision: number;
  published_at: string | null;
  archived_at: string | null;
  created_at: string;
  updated_at: string;
  updated_by: string;
}

interface SupabaseBlogMediaRow {
  id: string;
  storage_provider: 'supabase_storage' | 'local_dev_disk' | 'external_https';
  bucket_name: string | null;
  storage_key: string;
  filename: string;
  public_url: string;
  mime_type: 'image/png' | 'image/jpeg' | 'image/webp' | 'image/avif';
  size_bytes: number;
  sha256: string;
  visibility: 'public' | 'private';
  alt_text: string;
  uploaded_by: string;
  created_at: string;
}

function createServerSupabaseClient(url: string, serviceRoleKey: string): SupabaseClient {
  return createClient(url, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

function stripControlChars(input: string): string {
  return input.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '');
}

function cleanText(raw: unknown, maxLen: number): string {
  if (typeof raw !== 'string') return '';
  return trimTo(stripControlChars(raw), maxLen);
}

function rowToBlogDoc(row: SupabaseBlogPostRow, tags: string[] = []): BlogArticleDoc {
  return {
    id: row.legacy_id || row.id,
    slug: row.slug,
    title: row.title,
    metaTitle: row.meta_title || row.title,
    description: row.description || '',
    ...(row.excerpt ? { excerpt: row.excerpt } : {}),
    summaryAnswer: row.summary_answer || '',
    category: row.category_name || 'Technical Guide',
    ...(tags.length > 0 ? { tags } : {}),
    ...(row.featured_image_url ? { featuredImageUrl: row.featured_image_url } : {}),
    ...(row.featured_image_alt ? { featuredImageAlt: row.featured_image_alt } : {}),
    ...(row.canonical_url ? { canonicalUrl: row.canonical_url } : {}),
    ...(row.og_title ? { ogTitle: row.og_title } : {}),
    ...(row.og_description ? { ogDescription: row.og_description } : {}),
    datePublished: row.date_published,
    dateModified: row.date_modified,
    readingTime: row.reading_time || '1 min read',
    author: row.author || 'WPCarePoint Engineering Team',
    relatedServicePath: row.related_service_path || '/services/',
    relatedServiceLabel: row.related_service_label || 'Explore Services',
    companionPostPath: row.companion_post_path || '',
    companionPostLabel: row.companion_post_label || '',
    bodyMarkdown: row.body_markdown || '',
    status: row.status,
    isBuiltInOverride: Boolean(row.is_built_in_override),
    revision: row.revision ?? 1,
    createdAt: row.created_at,
    publishedAt: row.published_at,
    archivedAt: row.archived_at,
    updatedAt: row.updated_at,
    updatedBy: row.updated_by || 'wpc-owner',
  };
}

function rowToMediaRecord(row: SupabaseBlogMediaRow): BlogMediaRecord {
  return {
    id: row.id,
    storageProvider: row.storage_provider,
    bucketName: row.bucket_name,
    storageKey: row.storage_key,
    filename: row.filename,
    url: row.public_url,
    mimeType: row.mime_type,
    sizeBytes: row.size_bytes,
    sha256: row.sha256,
    visibility: row.visibility,
    altText: row.alt_text || '',
    uploadedBy: row.uploaded_by || 'wpc-owner',
    uploadedAt: row.created_at,
  };
}

export class SupabaseBlogMediaBlobStore implements BlogMediaBlobStore {
  public readonly provider = 'supabase_storage' as const;
  public readonly durable = true;
  private readonly client: SupabaseClient;
  private readonly bucket: string;

  constructor(url: string, serviceRoleKey: string, bucket = 'blog-media') {
    this.client = createServerSupabaseClient(url, serviceRoleKey);
    this.bucket = bucket;
  }

  async putObject(input: {
    storageKey: string;
    buffer: Buffer;
    mimeType: string;
  }): Promise<void> {
    const filename = input.storageKey.split('/').pop() || '';
    if (!isSafeMediaFilename(filename)) {
      throw new BlogValidationError('Invalid media storage key.', 400);
    }
    const { error } = await this.client.storage
      .from(this.bucket)
      .upload(input.storageKey, input.buffer, {
        contentType: input.mimeType,
        upsert: false,
        cacheControl: '3600',
      });
    if (error) {
      throw new BlogPersistenceUnavailableError(
        `Supabase Storage upload failed (${error.message}). No database record was created.`
      );
    }
  }

  async getObject(storageKey: string): Promise<BlogMediaBlobObject | null> {
    const filename = storageKey.split('/').pop() || '';
    if (!isSafeMediaFilename(filename)) return null;
    const { data, error } = await this.client.storage.from(this.bucket).download(storageKey);
    if (error || !data) return null;
    const arrayBuffer = await data.arrayBuffer();
    return {
      buffer: Buffer.from(arrayBuffer),
      mimeType: data.type || 'application/octet-stream',
    };
  }

  async exists(storageKey: string): Promise<boolean> {
    const folder = storageKey.includes('/') ? storageKey.slice(0, storageKey.lastIndexOf('/')) : '';
    const name = storageKey.split('/').pop() || '';
    const { data, error } = await this.client.storage
      .from(this.bucket)
      .list(folder, { limit: 1, search: name });
    if (error || !data) return false;
    return data.some((item) => item.name === name);
  }

  async deleteObject(storageKey: string): Promise<void> {
    await this.client.storage.from(this.bucket).remove([storageKey]);
  }
}

export class SupabaseBlogCmsRepository implements BlogCmsRepository {
  public readonly mode = 'supabase_postgres' as const;
  public readonly durableAcrossRedeploys = true;
  private readonly client: SupabaseClient;
  private readonly mediaBucket: string;
  private readonly isProduction: boolean;

  constructor(opts: {
    supabaseUrl: string;
    supabaseServiceRoleKey: string;
    mediaBucket?: string;
    isProduction?: boolean;
  }) {
    this.client = createServerSupabaseClient(opts.supabaseUrl, opts.supabaseServiceRoleKey);
    this.mediaBucket = opts.mediaBucket || 'blog-media';
    this.isProduction = Boolean(opts.isProduction);
  }

  private handleDbError(error: { code?: string; message?: string } | null, context: string): never {
    const msg = error?.message || `Database error during ${context}.`;
    if (error?.code === '23505') {
      throw new BlogConflictError(`A blog record with this unique identifier or slug already exists (${context}).`);
    }
    if (error?.code === '23514' || error?.code === '22P02') {
      throw new BlogValidationError(`Database validation rejected the request (${msg}).`, 400);
    }
    throw new BlogPersistenceUnavailableError(`Durable database unavailable during ${context}. ${msg}`);
  }

  private async fetchTagsByPostIds(postUuids: string[]): Promise<Map<string, string[]>> {
    const map = new Map<string, string[]>();
    if (postUuids.length === 0) return map;
    const { data, error } = await this.client
      .from('blog_post_tags')
      .select('post_id, blog_tags(name)')
      .in('post_id', postUuids);
    if (error || !data) return map;
    for (const row of data as Array<{ post_id: string; blog_tags?: { name?: string } | Array<{ name?: string }> | null }>) {
      const joined = Array.isArray(row.blog_tags) ? row.blog_tags[0] : row.blog_tags;
      const name = joined?.name?.trim();
      if (!name) continue;
      const list = map.get(row.post_id) || [];
      list.push(name);
      map.set(row.post_id, list);
    }
    return map;
  }

  private async findRowByIdOrSlug(idOrSlug: string): Promise<SupabaseBlogPostRow | null> {
    const clean = idOrSlug.trim();
    if (!clean) return null;
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(clean);
    const filters = isUuid
      ? `id.eq.${clean},legacy_id.eq.${clean},slug.eq.${clean.toLowerCase()}`
      : `legacy_id.eq.${clean},slug.eq.${clean.toLowerCase()}`;
    const { data, error } = await this.client
      .from('blog_posts')
      .select('*')
      .or(filters)
      .limit(1)
      .maybeSingle();
    if (error) this.handleDbError(error, 'lookup');
    return (data as SupabaseBlogPostRow | null) ?? null;
  }

  private async upsertCategoryId(name: string): Promise<string | null> {
    const trimmed = name.trim().slice(0, 80);
    if (!trimmed) return null;
    const slug = normalizeSlug(trimmed, 'guide');
    const { data, error } = await this.client
      .from('blog_categories')
      .upsert({ slug, name: trimmed }, { onConflict: 'slug' })
      .select('id')
      .single();
    if (error || !data) return null;
    return (data as { id: string }).id;
  }

  private async syncPostTags(postUuid: string, tags: string[]): Promise<void> {
    await this.client.from('blog_post_tags').delete().eq('post_id', postUuid);
    if (tags.length === 0) return;

    const uniqueBySlug = new Map<string, string>();
    for (const raw of tags) {
      const trimmed = raw.trim().slice(0, 60);
      if (!trimmed) continue;
      const slug = normalizeSlug(trimmed, 'tag');
      if (!uniqueBySlug.has(slug)) uniqueBySlug.set(slug, trimmed);
    }

    const rows = Array.from(uniqueBySlug.entries()).map(([slug, name]) => ({ slug, name }));
    if (rows.length === 0) return;

    const { data: tagRows, error } = await this.client
      .from('blog_tags')
      .upsert(rows, { onConflict: 'slug' })
      .select('id');
    if (error || !tagRows) return;

    const links = (tagRows as Array<{ id: string }>).map((t) => ({
      post_id: postUuid,
      tag_id: t.id,
    }));
    await this.client.from('blog_post_tags').insert(links);
  }

  async getStatus(): Promise<BlogCmsStorageStatus> {
    const manifests = await this.listBackupManifests().catch(() => []);
    return {
      mode: 'supabase_postgres',
      label: `Supabase PostgreSQL + Storage (${this.mediaBucket})`,
      databaseConfigured: true,
      databaseProvider: 'supabase_postgres',
      mediaProvider: 'supabase_storage',
      mediaBucket: this.mediaBucket,
      mediaDurable: true,
      durableAcrossRedeploys: true,
      writesAllowed: true,
      isProduction: this.isProduction,
      ephemeralOverrideActive: false,
      scheduledPublishingSupported: false,
      missingEnvVars: [],
      blockingReason: null,
      note: 'Durable server-side PostgreSQL persistence active via SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY. Verify live migration 20261228001000_durable_blog_cms.sql and private blog-media bucket exist before production cutover.',
      backupCount: manifests.length,
      lastBackupAt: manifests[0]?.createdAt ?? null,
    };
  }

  async getAllPostsRaw(): Promise<BlogArticleDoc[]> {
    const { data, error } = await this.client
      .from('blog_posts')
      .select('*')
      .order('updated_at', { ascending: false });
    if (error) this.handleDbError(error, 'list posts');
    const rows = (data as SupabaseBlogPostRow[]) || [];
    const tagMap = await this.fetchTagsByPostIds(rows.map((r) => r.id));
    return rows.map((r) => rowToBlogDoc(r, tagMap.get(r.id) || []));
  }

  async listPosts(opts: BlogListQueryOptions = {}): Promise<PaginatedBlogListResult> {
    const allPosts = await this.getAllPostsRaw();
    const statusFilter = opts.status || 'all';
    const categoryFilter = (opts.category || '').trim().toLowerCase();
    const searchQuery = (opts.search || '').trim().toLowerCase();
    const sort = opts.sort || 'updated_desc';
    const pageSize = Math.min(50, Math.max(1, Math.floor(opts.pageSize || 10)));

    const counts = {
      all: allPosts.length,
      published: allPosts.filter((p) => p.status === 'published').length,
      draft: allPosts.filter((p) => p.status === 'draft').length,
      archived: allPosts.filter((p) => p.status === 'archived').length,
      builtInOverrides: allPosts.filter((p) => p.isBuiltInOverride).length,
    };
    const categories = Array.from(
      new Set(allPosts.map((p) => p.category).filter(Boolean))
    ).sort((a, b) => a.localeCompare(b));

    let filtered = [...allPosts];
    if (statusFilter !== 'all') {
      filtered = filtered.filter((p) => p.status === statusFilter);
    }
    if (categoryFilter && categoryFilter !== 'all') {
      filtered = filtered.filter((p) => p.category.toLowerCase() === categoryFilter);
    }
    if (searchQuery) {
      filtered = filtered.filter((p) =>
        [p.title, p.slug, p.description, p.excerpt || '', p.category, p.author, ...(p.tags || [])]
          .join(' ')
          .toLowerCase()
          .includes(searchQuery)
      );
    }

    filtered.sort((a, b) => {
      if (sort === 'title_asc') return a.title.localeCompare(b.title);
      if (sort === 'published_desc') return (b.datePublished || '').localeCompare(a.datePublished || '');
      return (b.updatedAt || '').localeCompare(a.updatedAt || '');
    });

    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const page = Math.min(totalPages, Math.max(1, Math.floor(opts.page || 1)));
    const start = (page - 1) * pageSize;

    return {
      items: filtered.slice(start, start + pageSize),
      total,
      page,
      pageSize,
      totalPages,
      counts,
      categories,
    };
  }

  async getPostById(id: string): Promise<BlogArticleDoc | null> {
    const row = await this.findRowByIdOrSlug(id);
    if (!row) return null;
    const tagMap = await this.fetchTagsByPostIds([row.id]);
    return rowToBlogDoc(row, tagMap.get(row.id) || []);
  }

  async getPublishedPosts(): Promise<BlogArticleDoc[]> {
    const { data, error } = await this.client
      .from('blog_posts')
      .select('*')
      .eq('status', 'published')
      .order('date_published', { ascending: false });
    if (error) this.handleDbError(error, 'list published posts');
    const rows = (data as SupabaseBlogPostRow[]) || [];
    const tagMap = await this.fetchTagsByPostIds(rows.map((r) => r.id));
    return rows
      .map((r) => rowToBlogDoc(r, tagMap.get(r.id) || []))
      .filter((p) => isPubliclyEligibleBlogPost(p));
  }

  async savePost(
    existingId: string | null,
    body: Record<string, unknown>,
    options?: SaveBlogPostOptions
  ): Promise<BlogArticleDoc> {
    const title = cleanText(body.title, BLUEPRINT_LIMITS.blogArticle.title);
    const rawDescription = cleanText(body.description, BLUEPRINT_LIMITS.blogArticle.description);
    const excerpt = cleanText(body.excerpt, BLUEPRINT_LIMITS.blogArticle.excerpt);
    const description = rawDescription || excerpt.slice(0, BLUEPRINT_LIMITS.blogArticle.description);
    const bodyMarkdown = sanitizeBlogMarkdown(
      typeof body.bodyMarkdown === 'string'
        ? stripControlChars(body.bodyMarkdown).trim().slice(0, BLUEPRINT_LIMITS.blogArticle.bodyMarkdown)
        : ''
    );
    const nextStatus: BlogArticleStatus =
      body.status === 'published' ? 'published' : body.status === 'archived' ? 'archived' : 'draft';

    if (!title) throw new BlogValidationError('Post title is required.', 400);
    if (nextStatus === 'published' && (!description || !bodyMarkdown)) {
      throw new BlogValidationError(
        'Publishing requires a post title, meta description (or excerpt), and article content.',
        400
      );
    }
    if (!description && !bodyMarkdown) {
      throw new BlogValidationError('Article description and body Markdown are required.', 400);
    }

    const rawSlug = cleanText(body.slug, BLUEPRINT_LIMITS.blogArticle.slug) || title;
    const cleanSlug = slugifyDocId(rawSlug, 'uk-guide')
      .replace(/[^a-z0-9-]/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, BLUEPRINT_LIMITS.blogArticle.slug);
    if (!cleanSlug || !/^[a-z0-9-]+$/.test(cleanSlug)) {
      throw new BlogValidationError('URL slug must contain lowercase letters, numbers, and hyphens only.', 400);
    }

    const existing = existingId ? await this.findRowByIdOrSlug(existingId) : null;
    if (
      existing &&
      options?.enforceConflictCheck !== false &&
      typeof body.expectedUpdatedAt === 'string' &&
      body.expectedUpdatedAt.trim() &&
      existing.updated_at !== body.expectedUpdatedAt.trim()
    ) {
      throw new BlogConflictError(
        'This post was modified by another session. Refresh to load the latest version before saving.',
        { latestUpdatedAt: existing.updated_at, latestRevision: existing.revision }
      );
    }

    const isBuiltInOverride = Boolean(body.isBuiltInOverride ?? existing?.is_built_in_override);
    const builtInSlugs = getBuiltInBlogSlugsServer();
    if (builtInSlugs.has(cleanSlug) && !isBuiltInOverride && (!existing || existing.slug !== cleanSlug)) {
      throw new BlogConflictError(
        `The URL slug "/blog/${cleanSlug}/" is reserved by a built-in guide.`
      );
    }

    let featuredImageUrl = '';
    if (typeof body.featuredImageUrl === 'string' && body.featuredImageUrl.trim()) {
      const candidate = body.featuredImageUrl.trim().slice(0, BLUEPRINT_LIMITS.blogArticle.featuredImageUrl);
      if (!isSafeBlogImageUrl(candidate)) {
        throw new BlogValidationError(
          'Featured image URL must be a relative site path or an HTTPS URL.',
          400
        );
      }
      featuredImageUrl = candidate;
    }

    let canonicalUrl = '';
    if (typeof body.canonicalUrl === 'string' && body.canonicalUrl.trim()) {
      const candidate = body.canonicalUrl.trim().slice(0, BLUEPRINT_LIMITS.blogArticle.canonicalUrl);
      if (!isSafeCanonicalUrl(candidate)) {
        throw new BlogValidationError('Canonical URL must be an HTTPS URL or root-relative path.', 400);
      }
      canonicalUrl = candidate;
    }

    const categoryName =
      cleanText(body.category || 'Technical Guide', BLUEPRINT_LIMITS.blogArticle.category) ||
      'Technical Guide';
    const categoryId = await this.upsertCategoryId(categoryName);

    let featuredImageMediaId: string | null = null;
    if (featuredImageUrl.startsWith('/api/media/blog/')) {
      const fn = featuredImageUrl.slice('/api/media/blog/'.length).split('?')[0].toLowerCase();
      const mediaRec = await this.findMediaByFilename(fn);
      if (mediaRec) featuredImageMediaId = mediaRec.id;
    }

    const rawTags = Array.isArray(body.tags)
      ? body.tags
      : typeof body.tags === 'string'
        ? body.tags.split(',')
        : [];
    const tags = cleanStringList(
      rawTags.filter((t): t is string => typeof t === 'string'),
      BLUEPRINT_LIMITS.blogArticle.maxTags,
      BLUEPRINT_LIMITS.blogArticle.tag
    );

    const nowIso = new Date().toISOString();
    const todayIso = nowIso.slice(0, 10);
    const validDate = (val: unknown, fallback: string) => {
      const s = cleanText(val, BLUEPRINT_LIMITS.blogArticle.date);
      return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : fallback;
    };

    const payload = {
      legacy_id: options?.preserveId || existing?.legacy_id || existingId || cleanSlug,
      slug: cleanSlug,
      title,
      meta_title: cleanText(body.metaTitle || title, BLUEPRINT_LIMITS.blogArticle.metaTitle),
      description,
      excerpt,
      summary_answer: cleanText(body.summaryAnswer, BLUEPRINT_LIMITS.blogArticle.summaryAnswer),
      category_id: categoryId,
      category_name: categoryName,
      featured_image_media_id: featuredImageMediaId,
      featured_image_url: featuredImageUrl,
      featured_image_alt: cleanText(body.featuredImageAlt, BLUEPRINT_LIMITS.blogArticle.featuredImageAlt),
      canonical_url: canonicalUrl,
      og_title: cleanText(body.ogTitle, BLUEPRINT_LIMITS.blogArticle.ogTitle),
      og_description: cleanText(body.ogDescription, BLUEPRINT_LIMITS.blogArticle.ogDescription),
      date_published: validDate(body.datePublished, existing?.date_published || todayIso),
      date_modified: validDate(body.dateModified, todayIso),
      reading_time:
        cleanText(body.readingTime, BLUEPRINT_LIMITS.blogArticle.readingTime) ||
        estimateReadingTime(bodyMarkdown),
      author:
        cleanText(body.author || existing?.author || 'WPCarePoint Engineering Team', BLUEPRINT_LIMITS.blogArticle.author) ||
        'WPCarePoint Engineering Team',
      related_service_path:
        cleanText(body.relatedServicePath, BLUEPRINT_LIMITS.blogArticle.relatedServicePath).startsWith('/')
          ? cleanText(body.relatedServicePath, BLUEPRINT_LIMITS.blogArticle.relatedServicePath)
          : '/services/',
      related_service_label:
        cleanText(body.relatedServiceLabel || 'Explore Services', BLUEPRINT_LIMITS.blogArticle.relatedServiceLabel) ||
        'Explore Services',
      companion_post_path: cleanText(body.companionPostPath, BLUEPRINT_LIMITS.blogArticle.companionPostPath),
      companion_post_label: cleanText(body.companionPostLabel, BLUEPRINT_LIMITS.blogArticle.companionPostLabel),
      body_markdown: bodyMarkdown,
      status: nextStatus,
      is_built_in_override: isBuiltInOverride,
      revision: (existing?.revision ?? 0) + 1,
      published_at:
        nextStatus === 'published'
          ? (options?.preserveTimestamps && typeof body.publishedAt === 'string'
              ? body.publishedAt
              : existing?.published_at || nowIso)
          : existing?.published_at ?? null,
      archived_at:
        nextStatus === 'archived'
          ? (options?.preserveTimestamps && typeof body.archivedAt === 'string'
              ? body.archivedAt
              : existing?.archived_at || nowIso)
          : null,
      updated_by: cleanText(options?.actorLabel || 'wpc-owner', 80) || 'wpc-owner',
    };

    const { data, error } = existing
      ? await this.client.from('blog_posts').update(payload).eq('id', existing.id).select('*').single()
      : await this.client.from('blog_posts').insert(payload).select('*').single();

    if (error || !data) this.handleDbError(error, 'save post');
    const savedRow = data as SupabaseBlogPostRow;
    await this.syncPostTags(savedRow.id, tags);

    if (featuredImageMediaId) {
      await this.client
        .from('blog_media')
        .update({ visibility: nextStatus === 'published' ? 'public' : 'private' })
        .eq('id', featuredImageMediaId);
    }

    await this.appendAuditLog({
      action: existing ? (existing.status !== nextStatus ? nextStatus : 'update') : 'create',
      entity: 'blogPosts',
      summary: `${existing ? 'Updated' : 'Created'} guide "/blog/${savedRow.slug}/" (${savedRow.status})`,
      actorLabel: options?.actorLabel,
    });

    return rowToBlogDoc(savedRow, tags);
  }

  async updatePostStatus(
    id: string,
    nextStatusRaw: unknown,
    expectedUpdatedAt?: string,
    actorLabel?: string
  ): Promise<BlogArticleDoc> {
    const existing = await this.findRowByIdOrSlug(id);
    if (!existing) {
      throw new BlogValidationError(`Blog post "${id}" was not found.`, 404);
    }
    if (
      expectedUpdatedAt &&
      expectedUpdatedAt.trim() &&
      existing.updated_at !== expectedUpdatedAt.trim()
    ) {
      throw new BlogConflictError(
        'This post was modified in another session. Refresh before changing its status.',
        { latestUpdatedAt: existing.updated_at, latestRevision: existing.revision }
      );
    }
    const nextStatus: BlogArticleStatus =
      nextStatusRaw === 'published'
        ? 'published'
        : nextStatusRaw === 'archived'
          ? 'archived'
          : 'draft';
    if (
      nextStatus === 'published' &&
      (!existing.title || !existing.description || !existing.body_markdown)
    ) {
      throw new BlogValidationError(
        'Cannot publish an incomplete post. Title, description, and body content are required.',
        400
      );
    }
    const nowIso = new Date().toISOString();
    const { data, error } = await this.client
      .from('blog_posts')
      .update({
        status: nextStatus,
        published_at: nextStatus === 'published' ? existing.published_at || nowIso : existing.published_at,
        archived_at: nextStatus === 'archived' ? nowIso : null,
        date_modified: nowIso.slice(0, 10),
        revision: (existing.revision ?? 1) + 1,
        updated_by: cleanText(actorLabel || 'wpc-owner', 80) || 'wpc-owner',
      })
      .eq('id', existing.id)
      .select('*')
      .single();

    if (error || !data) this.handleDbError(error, 'update status');
    const updatedRow = data as SupabaseBlogPostRow;

    if (updatedRow.featured_image_media_id) {
      await this.client
        .from('blog_media')
        .update({ visibility: nextStatus === 'published' ? 'public' : 'private' })
        .eq('id', updatedRow.featured_image_media_id);
    }

    await this.appendAuditLog({
      action: nextStatus === 'published' ? 'publish' : nextStatus === 'archived' ? 'archive' : 'unpublish',
      entity: 'blogPosts',
      summary: `Changed guide "/blog/${updatedRow.slug}/" status to ${nextStatus}`,
      actorLabel,
    });

    const tagMap = await this.fetchTagsByPostIds([updatedRow.id]);
    return rowToBlogDoc(updatedRow, tagMap.get(updatedRow.id) || []);
  }

  async deletePost(id: string, actorLabel?: string): Promise<void> {
    const existing = await this.findRowByIdOrSlug(id);
    if (!existing) return;
    const { error } = await this.client.from('blog_posts').delete().eq('id', existing.id);
    if (error) this.handleDbError(error, 'delete post');
    await this.appendAuditLog({
      action: 'delete',
      entity: 'blogPosts',
      summary: `Removed blog record "${existing.title}" (/blog/${existing.slug}/)`,
      actorLabel,
    });
  }

  async listCategories(): Promise<BlogCategoryRecord[]> {
    const { data, error } = await this.client
      .from('blog_categories')
      .select('slug, name')
      .order('name', { ascending: true });
    if (error) this.handleDbError(error, 'list categories');
    return (data as BlogCategoryRecord[]) || [];
  }

  async listTags(): Promise<BlogTagRecord[]> {
    const { data, error } = await this.client
      .from('blog_tags')
      .select('slug, name')
      .order('name', { ascending: true });
    if (error) this.handleDbError(error, 'list tags');
    return (data as BlogTagRecord[]) || [];
  }

  async listMediaRecords(): Promise<BlogMediaRecord[]> {
    const { data, error } = await this.client
      .from('blog_media')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100);
    if (error) this.handleDbError(error, 'list media');
    return ((data as SupabaseBlogMediaRow[]) || []).map(rowToMediaRecord);
  }

  async findMediaByFilename(filename: string): Promise<BlogMediaRecord | null> {
    if (!isSafeMediaFilename(filename)) return null;
    const { data, error } = await this.client
      .from('blog_media')
      .select('*')
      .eq('filename', filename.trim().toLowerCase())
      .limit(1)
      .maybeSingle();
    if (error) this.handleDbError(error, 'find media');
    return data ? rowToMediaRecord(data as SupabaseBlogMediaRow) : null;
  }

  async saveMediaRecord(record: BlogMediaRecord): Promise<BlogMediaRecord> {
    const { data, error } = await this.client
      .from('blog_media')
      .upsert(
        {
          storage_provider: record.storageProvider,
          bucket_name: record.bucketName,
          storage_key: record.storageKey,
          filename: record.filename.toLowerCase(),
          public_url: record.url,
          mime_type: record.mimeType,
          size_bytes: record.sizeBytes,
          sha256: record.sha256,
          visibility: record.visibility,
          alt_text: record.altText.slice(0, 240),
          uploaded_by: record.uploadedBy.slice(0, 80),
        },
        { onConflict: 'filename' }
      )
      .select('*')
      .single();
    if (error || !data) this.handleDbError(error, 'save media metadata');
    return rowToMediaRecord(data as SupabaseBlogMediaRow);
  }

  async isMediaPubliclyAccessible(filename: string): Promise<boolean> {
    if (!isSafeMediaFilename(filename)) return false;
    const clean = filename.trim().toLowerCase();
    const rec = await this.findMediaByFilename(clean);
    if (!rec) return false;
    if (rec.visibility === 'public') return true;
    const published = await this.getPublishedPosts();
    return published.some(
      (p) =>
        (p.featuredImageUrl || '').toLowerCase().includes(clean) ||
        (p.bodyMarkdown || '').toLowerCase().includes(clean)
    );
  }

  async getBlogStats(): Promise<BlogCmsStatsSnapshot> {
    const [posts, media, auditRes] = await Promise.all([
      this.getAllPostsRaw(),
      this.listMediaRecords(),
      this.client
        .from('blog_cms_audit_logs')
        .select('id, action, entity, summary, actor_label, created_at')
        .order('created_at', { ascending: false })
        .limit(25),
    ]);
    const recentAuditLogs: AuditLogDoc[] = ((auditRes.data as Array<{
      id: string;
      action: string;
      entity: string;
      summary: string;
      actor_label: string;
      created_at: string;
    }>) || []).map((row) => ({
      id: row.id,
      action: row.action,
      entity: row.entity,
      summary: row.summary,
      actorUid: 'wpc-owner',
      actorEmail: row.actor_label || 'Password Session',
      createdAt: row.created_at,
    }));

    return {
      total: posts.length,
      published: posts.filter((p) => p.status === 'published').length,
      draft: posts.filter((p) => p.status === 'draft').length,
      archived: posts.filter((p) => p.status === 'archived').length,
      builtInOverrides: posts.filter((p) => p.isBuiltInOverride).length,
      uploadedMediaCount: media.length,
      posts,
      recentAuditLogs,
    };
  }

  async appendAuditLog(input: {
    action: string;
    entity: string;
    summary: string;
    actorLabel?: string;
  }): Promise<void> {
    await this.client.from('blog_cms_audit_logs').insert({
      action: cleanText(input.action, 80) || 'update',
      entity: cleanText(input.entity, 80) || 'blogPosts',
      summary: cleanText(input.summary, 300) || 'Blog CMS change recorded',
      actor_label: cleanText(input.actorLabel || 'Password Session', 120) || 'Password Session',
    });
  }

  async recordBackupManifest(manifest: BlogCmsBackupManifest): Promise<BlogCmsBackupManifest> {
    const { data, error } = await this.client
      .from('blog_cms_backups')
      .insert({
        schema_version: manifest.schemaVersion,
        source_mode: manifest.sourceMode,
        post_count: manifest.postCount,
        media_count: manifest.mediaCount,
        category_count: manifest.categoryCount,
        tag_count: manifest.tagCount,
        sha256: manifest.sha256,
        status: manifest.status,
        created_by: manifest.createdBy.slice(0, 120),
      })
      .select('*')
      .single();
    if (error || !data) this.handleDbError(error, 'record backup manifest');
    const row = data as {
      id: string;
      schema_version: 'wpcarepoint-blog-cms-backup/v1';
      source_mode: 'supabase_postgres' | 'local_dev_cache';
      post_count: number;
      media_count: number;
      category_count: number;
      tag_count: number;
      sha256: string;
      status: 'verified' | 'failed';
      created_by: string;
      created_at: string;
    };
    return {
      id: row.id,
      schemaVersion: row.schema_version,
      sourceMode: row.source_mode,
      postCount: row.post_count,
      mediaCount: row.media_count,
      categoryCount: row.category_count,
      tagCount: row.tag_count,
      sha256: row.sha256,
      status: row.status,
      createdBy: row.created_by,
      createdAt: row.created_at,
    };
  }

  async listBackupManifests(): Promise<BlogCmsBackupManifest[]> {
    const { data, error } = await this.client
      .from('blog_cms_backups')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(30);
    if (error) return [];
    return ((data as Array<{
      id: string;
      schema_version: 'wpcarepoint-blog-cms-backup/v1';
      source_mode: 'supabase_postgres' | 'local_dev_cache';
      post_count: number;
      media_count: number;
      category_count: number;
      tag_count: number;
      sha256: string;
      status: 'verified' | 'failed';
      created_by: string;
      created_at: string;
    }>) || []).map((row) => ({
      id: row.id,
      schemaVersion: row.schema_version,
      sourceMode: row.source_mode,
      postCount: row.post_count,
      mediaCount: row.media_count,
      categoryCount: row.category_count,
      tagCount: row.tag_count,
      sha256: row.sha256,
      status: row.status,
      createdBy: row.created_by,
      createdAt: row.created_at,
    }));
  }
}
