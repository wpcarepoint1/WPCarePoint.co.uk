-- ============================================================================
-- WPCarePoint Durable Blog Management CMS — Additive Forward-Only Migration
-- Task: WPCP-P2.78-V01
--
-- Purpose:
--   Adds durable PostgreSQL persistence for the Blog Management CMS introduced
--   in WPCP-P2.77-V01, separating content metadata from binary media objects
--   and strictly isolating unpublished drafts/archived posts from public access.
--
-- Security & Governance Guarantees:
--   - Additive and forward-only: NEVER alters or drops existing tables
--     (preserves public.customer_profiles and decommissioned affiliate tables).
--   - Strict Row Level Security (RLS + FORCE ROW LEVEL SECURITY) on every table.
--   - Public (anon / authenticated) roles may SELECT ONLY published blog posts,
--     categories, tags, and public media attached to published posts.
--   - Zero client-side INSERT / UPDATE / DELETE privileges: all mutations execute
--     strictly server-side via the Express backend using SUPABASE_SERVICE_ROLE_KEY
--     behind password-only /69admin/ session authentication.
--   - NOT applied to any live database automatically.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. Neutral timestamp trigger helper (no affiliate dependencies)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.blog_cms_set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  NEW.updated_at := timezone('utc', now());
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.blog_cms_set_updated_at() FROM PUBLIC, anon, authenticated;

-- ----------------------------------------------------------------------------
-- 2. Blog Categories
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.blog_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL CHECK (slug ~ '^[a-z0-9-]+$' AND char_length(slug) BETWEEN 1 AND 80),
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 80),
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE UNIQUE INDEX IF NOT EXISTS ux_blog_categories_slug
  ON public.blog_categories (lower(slug));

DROP TRIGGER IF EXISTS trg_blog_categories_updated_at ON public.blog_categories;
CREATE TRIGGER trg_blog_categories_updated_at
  BEFORE UPDATE ON public.blog_categories
  FOR EACH ROW EXECUTE FUNCTION public.blog_cms_set_updated_at();

-- ----------------------------------------------------------------------------
-- 3. Blog Tags
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.blog_tags (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL CHECK (slug ~ '^[a-z0-9-]+$' AND char_length(slug) BETWEEN 1 AND 60),
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 60),
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE UNIQUE INDEX IF NOT EXISTS ux_blog_tags_slug
  ON public.blog_tags (lower(slug));

-- ----------------------------------------------------------------------------
-- 4. Blog Media Metadata (stored separately from binary object storage)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.blog_media (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  storage_provider text NOT NULL DEFAULT 'supabase_storage'
    CHECK (storage_provider IN ('supabase_storage', 'local_dev_disk', 'external_https')),
  bucket_name text CHECK (bucket_name IS NULL OR char_length(bucket_name) <= 120),
  storage_key text NOT NULL CHECK (char_length(btrim(storage_key)) BETWEEN 1 AND 260),
  filename text NOT NULL CHECK (filename ~ '^[a-z0-9][a-z0-9_-]{8,64}\.(png|jpg|webp|avif)$'),
  public_url text NOT NULL CHECK (
    char_length(public_url) BETWEEN 1 AND 400 AND
    (public_url ~ '^https://' OR public_url ~ '^/[^/]')
  ),
  mime_type text NOT NULL CHECK (mime_type IN ('image/png', 'image/jpeg', 'image/webp', 'image/avif')),
  size_bytes integer NOT NULL CHECK (size_bytes > 0 AND size_bytes <= 2097152),
  sha256 text NOT NULL CHECK (sha256 ~ '^[a-f0-9]{64}$'),
  visibility text NOT NULL DEFAULT 'private' CHECK (visibility IN ('public', 'private')),
  alt_text text NOT NULL DEFAULT '' CHECK (char_length(alt_text) <= 240),
  uploaded_by text NOT NULL DEFAULT 'wpc-owner' CHECK (char_length(uploaded_by) <= 80),
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE UNIQUE INDEX IF NOT EXISTS ux_blog_media_storage_key
  ON public.blog_media (storage_key);

CREATE UNIQUE INDEX IF NOT EXISTS ux_blog_media_filename
  ON public.blog_media (filename);

CREATE INDEX IF NOT EXISTS ix_blog_media_visibility_created
  ON public.blog_media (visibility, created_at DESC);

DROP TRIGGER IF EXISTS trg_blog_media_updated_at ON public.blog_media;
CREATE TRIGGER trg_blog_media_updated_at
  BEFORE UPDATE ON public.blog_media
  FOR EACH ROW EXECUTE FUNCTION public.blog_cms_set_updated_at();

-- ----------------------------------------------------------------------------
-- 5. Blog Posts
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.blog_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  legacy_id text CHECK (legacy_id IS NULL OR char_length(legacy_id) BETWEEN 1 AND 128),
  slug text NOT NULL CHECK (slug ~ '^[a-z0-9-]+$' AND char_length(slug) BETWEEN 2 AND 100),
  title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 160),
  meta_title text NOT NULL DEFAULT '' CHECK (char_length(meta_title) <= 120),
  description text NOT NULL DEFAULT '' CHECK (char_length(description) <= 260),
  excerpt text NOT NULL DEFAULT '' CHECK (char_length(excerpt) <= 400),
  summary_answer text NOT NULL DEFAULT '' CHECK (char_length(summary_answer) <= 600),
  category_id uuid REFERENCES public.blog_categories(id) ON DELETE SET NULL,
  category_name text NOT NULL DEFAULT 'Technical Guide' CHECK (char_length(category_name) BETWEEN 1 AND 80),
  featured_image_media_id uuid REFERENCES public.blog_media(id) ON DELETE SET NULL,
  featured_image_url text NOT NULL DEFAULT '' CHECK (
    featured_image_url = '' OR
    featured_image_url ~ '^https://' OR
    featured_image_url ~ '^/[^/]'
  ),
  featured_image_alt text NOT NULL DEFAULT '' CHECK (char_length(featured_image_alt) <= 240),
  canonical_url text NOT NULL DEFAULT '' CHECK (
    canonical_url = '' OR
    canonical_url ~ '^https://' OR
    canonical_url ~ '^/[^/]'
  ),
  og_title text NOT NULL DEFAULT '' CHECK (char_length(og_title) <= 120),
  og_description text NOT NULL DEFAULT '' CHECK (char_length(og_description) <= 260),
  date_published date NOT NULL DEFAULT (timezone('utc', now()))::date,
  date_modified date NOT NULL DEFAULT (timezone('utc', now()))::date,
  reading_time text NOT NULL DEFAULT '1 min read' CHECK (char_length(reading_time) <= 40),
  author text NOT NULL DEFAULT 'WPCarePoint Engineering Team' CHECK (char_length(author) BETWEEN 1 AND 100),
  related_service_path text NOT NULL DEFAULT '/services/' CHECK (related_service_path ~ '^/[^/]?' AND char_length(related_service_path) <= 160),
  related_service_label text NOT NULL DEFAULT 'Explore Services' CHECK (char_length(related_service_label) <= 100),
  companion_post_path text NOT NULL DEFAULT '' CHECK (companion_post_path = '' OR companion_post_path ~ '^https://' OR companion_post_path ~ '^/[^/]'),
  companion_post_label text NOT NULL DEFAULT '' CHECK (char_length(companion_post_label) <= 120),
  body_markdown text NOT NULL DEFAULT '' CHECK (char_length(body_markdown) <= 32000),
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
  is_built_in_override boolean NOT NULL DEFAULT false,
  revision integer NOT NULL DEFAULT 1 CHECK (revision >= 1),
  published_at timestamptz,
  archived_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_by text NOT NULL DEFAULT 'wpc-owner' CHECK (char_length(updated_by) <= 80),
  -- Ensure published posts always carry non-empty content and description
  CONSTRAINT chk_blog_posts_publishable CHECK (
    status <> 'published' OR (
      char_length(btrim(title)) > 0 AND
      char_length(btrim(description)) > 0 AND
      char_length(btrim(body_markdown)) > 0
    )
  )
);

CREATE UNIQUE INDEX IF NOT EXISTS ux_blog_posts_slug
  ON public.blog_posts (lower(slug));

CREATE UNIQUE INDEX IF NOT EXISTS ux_blog_posts_legacy_id
  ON public.blog_posts (legacy_id)
  WHERE legacy_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS ix_blog_posts_status_updated
  ON public.blog_posts (status, updated_at DESC);

CREATE INDEX IF NOT EXISTS ix_blog_posts_status_published
  ON public.blog_posts (status, date_published DESC)
  WHERE status = 'published';

CREATE INDEX IF NOT EXISTS ix_blog_posts_category_id
  ON public.blog_posts (category_id);

DROP TRIGGER IF EXISTS trg_blog_posts_updated_at ON public.blog_posts;
CREATE TRIGGER trg_blog_posts_updated_at
  BEFORE UPDATE ON public.blog_posts
  FOR EACH ROW EXECUTE FUNCTION public.blog_cms_set_updated_at();

-- ----------------------------------------------------------------------------
-- 6. Post <-> Tag Join Table
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.blog_post_tags (
  post_id uuid NOT NULL REFERENCES public.blog_posts(id) ON DELETE CASCADE,
  tag_id uuid NOT NULL REFERENCES public.blog_tags(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  PRIMARY KEY (post_id, tag_id)
);

CREATE INDEX IF NOT EXISTS ix_blog_post_tags_tag_id
  ON public.blog_post_tags (tag_id);

-- ----------------------------------------------------------------------------
-- 7. Non-PII CMS Administrative Audit Logs
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.blog_cms_audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  action text NOT NULL CHECK (char_length(action) BETWEEN 1 AND 80),
  entity text NOT NULL DEFAULT 'blogPosts' CHECK (char_length(entity) BETWEEN 1 AND 80),
  post_id uuid REFERENCES public.blog_posts(id) ON DELETE SET NULL,
  summary text NOT NULL CHECK (char_length(summary) BETWEEN 1 AND 300),
  actor_label text NOT NULL DEFAULT 'Password Session' CHECK (char_length(actor_label) <= 120),
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS ix_blog_cms_audit_logs_created
  ON public.blog_cms_audit_logs (created_at DESC);

-- ----------------------------------------------------------------------------
-- 8. CMS Backup Manifest Records (metadata only; never stores secrets/PII)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.blog_cms_backups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  schema_version text NOT NULL DEFAULT 'wpcarepoint-blog-cms-backup/v1',
  source_mode text NOT NULL CHECK (source_mode IN ('supabase_postgres', 'local_dev_cache')),
  post_count integer NOT NULL CHECK (post_count >= 0),
  media_count integer NOT NULL CHECK (media_count >= 0),
  category_count integer NOT NULL CHECK (category_count >= 0),
  tag_count integer NOT NULL CHECK (tag_count >= 0),
  sha256 text NOT NULL CHECK (sha256 ~ '^[a-f0-9]{64}$'),
  status text NOT NULL DEFAULT 'verified' CHECK (status IN ('verified', 'failed')),
  created_by text NOT NULL DEFAULT 'Password Session' CHECK (char_length(created_by) <= 120),
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS ix_blog_cms_backups_created
  ON public.blog_cms_backups (created_at DESC);

-- ----------------------------------------------------------------------------
-- 9. Strict Row Level Security (Draft & Admin Isolation)
-- ----------------------------------------------------------------------------
ALTER TABLE public.blog_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blog_categories FORCE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.blog_categories FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.blog_categories TO anon, authenticated;
DROP POLICY IF EXISTS blog_categories_public_read ON public.blog_categories;
CREATE POLICY blog_categories_public_read
  ON public.blog_categories
  FOR SELECT
  TO anon, authenticated
  USING (true);

ALTER TABLE public.blog_tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blog_tags FORCE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.blog_tags FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.blog_tags TO anon, authenticated;
DROP POLICY IF EXISTS blog_tags_public_read ON public.blog_tags;
CREATE POLICY blog_tags_public_read
  ON public.blog_tags
  FOR SELECT
  TO anon, authenticated
  USING (true);

ALTER TABLE public.blog_media ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blog_media FORCE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.blog_media FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.blog_media TO anon, authenticated;
DROP POLICY IF EXISTS blog_media_public_published_only ON public.blog_media;
CREATE POLICY blog_media_public_published_only
  ON public.blog_media
  FOR SELECT
  TO anon, authenticated
  USING (
    visibility = 'public'
    AND EXISTS (
      SELECT 1
      FROM public.blog_posts bp
      WHERE bp.status = 'published'
        AND (bp.featured_image_media_id = blog_media.id OR bp.featured_image_url = blog_media.public_url)
    )
  );

ALTER TABLE public.blog_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blog_posts FORCE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.blog_posts FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.blog_posts TO anon, authenticated;
DROP POLICY IF EXISTS blog_posts_public_published_only ON public.blog_posts;
CREATE POLICY blog_posts_public_published_only
  ON public.blog_posts
  FOR SELECT
  TO anon, authenticated
  USING (status = 'published');

ALTER TABLE public.blog_post_tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blog_post_tags FORCE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.blog_post_tags FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.blog_post_tags TO anon, authenticated;
DROP POLICY IF EXISTS blog_post_tags_public_published_only ON public.blog_post_tags;
CREATE POLICY blog_post_tags_public_published_only
  ON public.blog_post_tags
  FOR SELECT
  TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.blog_posts bp
      WHERE bp.id = blog_post_tags.post_id
        AND bp.status = 'published'
    )
  );

-- Strictly server-side only (service_role bypasses RLS): zero client reads/writes
ALTER TABLE public.blog_cms_audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blog_cms_audit_logs FORCE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.blog_cms_audit_logs FROM PUBLIC, anon, authenticated;

ALTER TABLE public.blog_cms_backups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blog_cms_backups FORCE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.blog_cms_backups FROM PUBLIC, anon, authenticated;

-- ----------------------------------------------------------------------------
-- 10. Supabase Storage Bucket Setup Notes (MANUAL — NOT auto-executed)
--     Create a private bucket named 'blog-media' (matching SUPABASE_BLOG_MEDIA_BUCKET)
--     with allowed MIME types: image/png, image/jpeg, image/webp, image/avif
--     and file_size_limit: 2097152 (2 MB). SVG MUST stay disallowed.
--     Because the Express route /api/media/blog/:filename validates visibility
--     and publication status before streaming bytes, keeping the bucket private
--     ensures draft/archived assets are never directly readable via storage URLs.
--
--     Example SQL (run manually by owner when provisioning Supabase Storage):
--       INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
--       VALUES (
--         'blog-media',
--         'blog-media',
--         false,
--         2097152,
--         ARRAY['image/png', 'image/jpeg', 'image/webp', 'image/avif']
--       )
--       ON CONFLICT (id) DO NOTHING;
-- ============================================================================
