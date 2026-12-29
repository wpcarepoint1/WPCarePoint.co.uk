-- ============================================================================
-- WPCarePoint Durable Blog CMS Migration Verification Test (WPCP-P2.78-V01)
-- Execute inside a PostgreSQL transaction against a staging/local Supabase DB
-- after running 20261228001000_durable_blog_cms.sql. Always rolls back.
-- ============================================================================

BEGIN;

-- 1. Verify all 7 CMS tables exist
DO $$
DECLARE
  v_table text;
  v_tables text[] := ARRAY[
    'blog_categories',
    'blog_tags',
    'blog_media',
    'blog_posts',
    'blog_post_tags',
    'blog_cms_audit_logs',
    'blog_cms_backups'
  ];
BEGIN
  FOREACH v_table IN ARRAY v_tables LOOP
    IF to_regclass('public.' || v_table) IS NULL THEN
      RAISE EXCEPTION 'Missing expected table public.%', v_table;
    END IF;
  END LOOP;
END;
$$;

-- 2. Verify FORCE ROW LEVEL SECURITY is enabled on every CMS table
DO $$
DECLARE
  v_missing integer;
BEGIN
  SELECT count(*) INTO v_missing
  FROM pg_class c
  JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public'
    AND c.relname IN (
      'blog_categories',
      'blog_tags',
      'blog_media',
      'blog_posts',
      'blog_post_tags',
      'blog_cms_audit_logs',
      'blog_cms_backups'
    )
    AND (NOT c.relrowsecurity OR NOT c.relforcerowsecurity);

  IF v_missing > 0 THEN
    RAISE EXCEPTION '% CMS tables missing ENABLE/FORCE ROW LEVEL SECURITY', v_missing;
  END IF;
END;
$$;

-- 3. Insert sample category, tag, media, draft post, and published post
INSERT INTO public.blog_categories (slug, name)
VALUES ('wpcp-test-cat', 'Test Category')
ON CONFLICT ((lower(slug))) DO NOTHING;

INSERT INTO public.blog_tags (slug, name)
VALUES ('wpcp-test-tag', 'test-tag')
ON CONFLICT ((lower(slug))) DO NOTHING;

INSERT INTO public.blog_media (
  storage_provider, bucket_name, storage_key, filename, public_url,
  mime_type, size_bytes, sha256, visibility, alt_text
) VALUES (
  'supabase_storage',
  'blog-media',
  'blog/blog-test123456-abcdef.webp',
  'blog-test123456-abcdef.webp',
  '/api/media/blog/blog-test123456-abcdef.webp',
  'image/webp',
  1024,
  repeat('a', 64),
  'private',
  'Draft only test image'
);

INSERT INTO public.blog_posts (
  legacy_id, slug, title, description, body_markdown, status
) VALUES (
  'wpcp-test-draft-1',
  'wpcp-test-draft-slug',
  'Draft Post Isolation Test',
  'Internal draft description',
  'Draft body content',
  'draft'
);

INSERT INTO public.blog_posts (
  legacy_id, slug, title, description, body_markdown, status, published_at
) VALUES (
  'wpcp-test-pub-1',
  'wpcp-test-pub-slug',
  'Published Post Test',
  'Public description',
  'Published body content',
  'published',
  timezone('utc', now())
);

-- 4. Assert duplicate slug (case-insensitive) raises unique_violation
DO $$
BEGIN
  INSERT INTO public.blog_posts (slug, title, description, body_markdown, status)
  VALUES ('WPCP-TEST-PUB-SLUG', 'Dup Slug', 'Desc', 'Body', 'draft');
  RAISE EXCEPTION 'Expected unique_violation for duplicate slug';
EXCEPTION WHEN unique_violation THEN
  NULL;
END;
$$;

-- 5. Assert invalid status raises check_violation
DO $$
BEGIN
  INSERT INTO public.blog_posts (slug, title, description, body_markdown, status)
  VALUES ('wpcp-bad-status', 'Bad Status', 'Desc', 'Body', 'scheduled');
  RAISE EXCEPTION 'Expected check_violation for invalid status';
EXCEPTION WHEN check_violation THEN
  NULL;
END;
$$;

-- 6. Assert publishing empty content raises check_violation
DO $$
BEGIN
  INSERT INTO public.blog_posts (slug, title, description, body_markdown, status)
  VALUES ('wpcp-empty-pub', 'Empty Pub', '', '', 'published');
  RAISE EXCEPTION 'Expected check_violation for incomplete published post';
EXCEPTION WHEN check_violation THEN
  NULL;
END;
$$;

-- 7. Verify anon role can read ONLY published posts and CANNOT read drafts or audit logs
SET LOCAL ROLE anon;

DO $$
DECLARE
  v_draft_count integer;
  v_pub_count integer;
BEGIN
  SELECT count(*) INTO v_draft_count FROM public.blog_posts WHERE slug = 'wpcp-test-draft-slug';
  SELECT count(*) INTO v_pub_count FROM public.blog_posts WHERE slug = 'wpcp-test-pub-slug';
  IF v_draft_count <> 0 THEN
    RAISE EXCEPTION 'RLS failure: anon role read % draft posts', v_draft_count;
  END IF;
  IF v_pub_count <> 1 THEN
    RAISE EXCEPTION 'RLS failure: anon role expected 1 published post, saw %', v_pub_count;
  END IF;
END;
$$;

DO $$
BEGIN
  INSERT INTO public.blog_posts (slug, title, description, body_markdown, status)
  VALUES ('wpcp-anon-write', 'Forbidden', 'Desc', 'Body', 'draft');
  RAISE EXCEPTION 'Security failure: anon role inserted into blog_posts';
EXCEPTION WHEN insufficient_privilege THEN
  NULL;
END;
$$;

DO $$
BEGIN
  PERFORM 1 FROM public.blog_cms_audit_logs LIMIT 1;
  RAISE EXCEPTION 'Security failure: anon role read blog_cms_audit_logs';
EXCEPTION WHEN insufficient_privilege THEN
  NULL;
END;
$$;

ROLLBACK;
