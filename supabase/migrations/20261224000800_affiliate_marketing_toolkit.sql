-- ============================================================================
-- WPCarePoint Affiliate Partner Marketing Toolkit & Growth Centre
-- Task: WPCP-P2.69-V01 (Stage 2 Local Repository Only)
-- ============================================================================
-- Backwards-compatible migration extending P2.63-P2.68:
--   1. Widens public.affiliate_admin_audit_logs.entity_type CHECK to include
--      'marketing_content', 'marketing_resource', and 'campaign'.
--   2. Creates three tightly RLS-locked tables (FORCE ROW LEVEL SECURITY,
--      ZERO direct client writes, admin read only):
--        - public.affiliate_marketing_content
--        - public.affiliate_marketing_resources
--        - public.affiliate_campaigns
--   3. Seeds accurate, non-misleading WPCarePoint promotional templates and
--      genuine existing project asset metadata idempotently (ON CONFLICT DO
--      NOTHING). No fake URLs, images, discounts, bonuses, or metrics.
--   4. Campaigns NEVER override base commission rates, tiers, or 30-day
--      attribution rules.
--   5. Adds SECURITY DEFINER RPCs enforcing active approved entitlement for
--      affiliates (hiding unpublished/paused/archived rows and internal notes)
--      and affiliate_is_admin() + immutable audit logging for admin mutations.
--   6. Backwards-compatibly extends affiliate_get_my_conversion_summary(p_days)
--      with redacted integer workflow_breakdown counts (registrations, CareBot
--      enquiries, consultation bookings) while keeping every P2.68 key intact.
--
-- Rollback guidance (only if needed before live marketing rows are edited):
--   - Drop the 6 new marketing RPCs created below.
--   - Re-apply the P2.68 affiliate_get_my_conversion_summary(integer) body.
--   - Drop tables affiliate_campaigns, affiliate_marketing_resources, and
--     affiliate_marketing_content (only after confirming backup / empty).
--   - Restore P2.68 entity_type CHECK on affiliate_admin_audit_logs if no
--     marketing audit rows exist.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Widen public.affiliate_admin_audit_logs entity_type CHECK idempotently
-- ----------------------------------------------------------------------------
DO $$
DECLARE
  v_conname text;
BEGIN
  FOR v_conname IN
    SELECT c.conname
    FROM pg_constraint c
    JOIN pg_class t ON t.oid = c.conrelid
    JOIN pg_namespace n ON n.oid = t.relnamespace
    WHERE n.nspname = 'public'
      AND t.relname = 'affiliate_admin_audit_logs'
      AND c.contype = 'c'
      AND pg_get_constraintdef(c.oid) ILIKE '%entity_type%'
  LOOP
    EXECUTE format('ALTER TABLE public.affiliate_admin_audit_logs DROP CONSTRAINT %I', v_conname);
  END LOOP;
END;
$$;

ALTER TABLE public.affiliate_admin_audit_logs
  ADD CONSTRAINT affiliate_admin_audit_logs_entity_type_chk
  CHECK (
    entity_type IN (
      'settings',
      'affiliate',
      'referral',
      'payout',
      'ledger',
      'customer',
      'application',
      'conversion',
      'marketing_content',
      'marketing_resource',
      'campaign'
    )
  );

-- ----------------------------------------------------------------------------
-- 2. public.affiliate_marketing_content
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.affiliate_marketing_content (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE
    CHECK (slug ~ '^[a-z0-9][a-z0-9_-]{2,79}$'),
  title text NOT NULL
    CHECK (char_length(btrim(title)) BETWEEN 3 AND 140),
  category text NOT NULL
    CHECK (
      category IN (
        'website_design',
        'redesign',
        'woocommerce',
        'speed_optimisation',
        'seo',
        'maintenance',
        'bug_fixes',
        'security_support'
      )
    ),
  content_format text NOT NULL
    CHECK (
      content_format IN (
        'whatsapp',
        'facebook',
        'linkedin',
        'email',
        'short_cta',
        'service_intro'
      )
    ),
  body_template text NOT NULL
    CHECK (char_length(btrim(body_template)) BETWEEN 10 AND 2500),
  suggested_cta text NOT NULL
    CHECK (char_length(btrim(suggested_cta)) BETWEEN 3 AND 180),
  destination_path text NOT NULL
    CHECK (
      destination_path LIKE '/%'
      AND destination_path NOT LIKE '//%'
      AND destination_path NOT LIKE '%..%'
      AND destination_path !~ '^/(69admin|account|login|affiliate|api)(/|$)'
      AND char_length(destination_path) <= 255
    ),
  status text NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'published', 'archived')),
  sort_order integer NOT NULL DEFAULT 100
    CHECK (sort_order BETWEEN 0 AND 10000),
  admin_internal_note text
    CHECK (admin_internal_note IS NULL OR char_length(admin_internal_note) <= 2000),
  updated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS affiliate_marketing_content_status_cat_idx
  ON public.affiliate_marketing_content (status, category, sort_order ASC);

-- ----------------------------------------------------------------------------
-- 3. public.affiliate_marketing_resources (Genuine Project Asset Metadata Only)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.affiliate_marketing_resources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE
    CHECK (slug ~ '^[a-z0-9][a-z0-9_-]{2,79}$'),
  title text NOT NULL
    CHECK (char_length(btrim(title)) BETWEEN 3 AND 140),
  description text NOT NULL
    CHECK (char_length(btrim(description)) BETWEEN 10 AND 800),
  category text NOT NULL
    CHECK (
      category IN (
        'brand',
        'website_design',
        'redesign',
        'woocommerce',
        'speed_optimisation',
        'seo',
        'maintenance',
        'bug_fixes',
        'security_support'
      )
    ),
  resource_type text NOT NULL
    CHECK (
      resource_type IN (
        'brand_mark',
        'visual_preview',
        'service_card_visual'
      )
    ),
  availability_status text NOT NULL DEFAULT 'available'
    CHECK (availability_status IN ('available', 'coming_soon', 'archived')),
  asset_path text
    CHECK (
      asset_path IS NULL
      OR (
        (asset_path = '/favicon.svg' OR asset_path ~ '^/src/assets/images/[a-z0-9_-]+\.(webp|jpg|svg|png)$')
        AND asset_path NOT LIKE '%..%'
        AND char_length(asset_path) <= 255
      )
    ),
  preview_available boolean NOT NULL DEFAULT false,
  admin_internal_note text
    CHECK (admin_internal_note IS NULL OR char_length(admin_internal_note) <= 2000),
  updated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS affiliate_marketing_resources_avail_cat_idx
  ON public.affiliate_marketing_resources (availability_status, category);

-- ----------------------------------------------------------------------------
-- 4. public.affiliate_campaigns (Promotional Focus Only — Zero Commission Overrides)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.affiliate_campaigns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE
    CHECK (slug ~ '^[a-z0-9][a-z0-9_-]{2,79}$'),
  title text NOT NULL
    CHECK (char_length(btrim(title)) BETWEEN 3 AND 140),
  description text NOT NULL
    CHECK (char_length(btrim(description)) BETWEEN 10 AND 1200),
  supported_services text[] NOT NULL DEFAULT ARRAY[]::text[],
  starts_at timestamptz,
  ends_at timestamptz,
  promotional_copy text NOT NULL
    CHECK (char_length(btrim(promotional_copy)) BETWEEN 10 AND 2500),
  resource_ids uuid[] NOT NULL DEFAULT ARRAY[]::uuid[],
  destination_paths text[] NOT NULL DEFAULT ARRAY['/services/']::text[],
  status text NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'published', 'paused', 'archived')),
  admin_internal_note text
    CHECK (admin_internal_note IS NULL OR char_length(admin_internal_note) <= 2000),
  updated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT affiliate_campaigns_date_window_chk CHECK (
    ends_at IS NULL OR starts_at IS NULL OR ends_at >= starts_at
  )
);

CREATE INDEX IF NOT EXISTS affiliate_campaigns_status_dates_idx
  ON public.affiliate_campaigns (status, starts_at, ends_at);

-- Updated-at trigger helper reused for all 3 marketing tables
CREATE OR REPLACE FUNCTION public.affiliate_marketing_touch_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_affiliate_marketing_content_updated_at ON public.affiliate_marketing_content;
CREATE TRIGGER trg_affiliate_marketing_content_updated_at
  BEFORE UPDATE ON public.affiliate_marketing_content
  FOR EACH ROW EXECUTE FUNCTION public.affiliate_marketing_touch_updated_at();

DROP TRIGGER IF EXISTS trg_affiliate_marketing_resources_updated_at ON public.affiliate_marketing_resources;
CREATE TRIGGER trg_affiliate_marketing_resources_updated_at
  BEFORE UPDATE ON public.affiliate_marketing_resources
  FOR EACH ROW EXECUTE FUNCTION public.affiliate_marketing_touch_updated_at();

DROP TRIGGER IF EXISTS trg_affiliate_campaigns_updated_at ON public.affiliate_campaigns;
CREATE TRIGGER trg_affiliate_campaigns_updated_at
  BEFORE UPDATE ON public.affiliate_campaigns
  FOR EACH ROW EXECUTE FUNCTION public.affiliate_marketing_touch_updated_at();

-- ----------------------------------------------------------------------------
-- 5. Strict Row Level Security (ZERO Direct Client Writes; Admin SELECT Only)
-- ----------------------------------------------------------------------------
ALTER TABLE public.affiliate_marketing_content ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.affiliate_marketing_content FORCE ROW LEVEL SECURITY;
REVOKE ALL ON public.affiliate_marketing_content FROM public, anon, authenticated;
GRANT SELECT ON public.affiliate_marketing_content TO authenticated;
DROP POLICY IF EXISTS affiliate_marketing_content_select_admin ON public.affiliate_marketing_content;
CREATE POLICY affiliate_marketing_content_select_admin
  ON public.affiliate_marketing_content
  FOR SELECT
  TO authenticated
  USING (public.affiliate_is_admin());

ALTER TABLE public.affiliate_marketing_resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.affiliate_marketing_resources FORCE ROW LEVEL SECURITY;
REVOKE ALL ON public.affiliate_marketing_resources FROM public, anon, authenticated;
GRANT SELECT ON public.affiliate_marketing_resources TO authenticated;
DROP POLICY IF EXISTS affiliate_marketing_resources_select_admin ON public.affiliate_marketing_resources;
CREATE POLICY affiliate_marketing_resources_select_admin
  ON public.affiliate_marketing_resources
  FOR SELECT
  TO authenticated
  USING (public.affiliate_is_admin());

ALTER TABLE public.affiliate_campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.affiliate_campaigns FORCE ROW LEVEL SECURITY;
REVOKE ALL ON public.affiliate_campaigns FROM public, anon, authenticated;
GRANT SELECT ON public.affiliate_campaigns TO authenticated;
DROP POLICY IF EXISTS affiliate_campaigns_select_admin ON public.affiliate_campaigns;
CREATE POLICY affiliate_campaigns_select_admin
  ON public.affiliate_campaigns
  FOR SELECT
  TO authenticated
  USING (public.affiliate_is_admin());

-- ----------------------------------------------------------------------------
-- 6. Idempotent Baseline Seed (Genuine WPCarePoint Services & Existing Assets)
-- ----------------------------------------------------------------------------
INSERT INTO public.affiliate_marketing_content (
  slug, title, category, content_format, body_template, suggested_cta, destination_path, status, sort_order, admin_internal_note
)
VALUES
  (
    'wp-website-design-linkedin',
    'Custom WordPress Website Build — LinkedIn Introduction',
    'website_design',
    'linkedin',
    'Planning a new WordPress website and want clean block architecture with full client ownership? WPCarePoint builds accessible, fast WordPress and custom web platforms without bloated page-builder lock-in. Explore how they scope projects here: {{REFERRAL_URL}}',
    'Explore Website Development',
    '/services/website-development/',
    'published',
    10,
    'Seeded baseline template for P2.69 — factual, no unverified claims.'
  ),
  (
    'wp-redesign-whatsapp',
    'WordPress Redesign & Safe Migration — WhatsApp Note',
    'redesign',
    'whatsapp',
    'If you are thinking about refreshing an older WordPress site, WPCarePoint handles clean redesigns and careful 301 migration planning so existing search visibility stays protected. You can review their approach here: {{REFERRAL_URL}}',
    'Review Redesign Scope',
    '/services/website-development/',
    'published',
    20,
    'Seeded baseline template for P2.69.'
  ),
  (
    'woocommerce-email-intro',
    'WooCommerce Store Engineering — Short Email',
    'woocommerce',
    'email',
    'Hello,\n\nIf you are running or planning a WooCommerce store and need reliable checkout, VAT, Stripe SCA, or performance support, WPCarePoint provides specialist UK eCommerce engineering with staging-first QA.\n\nDetails: {{REFERRAL_URL}}\n\nBest regards,',
    'View WooCommerce Engineering',
    '/services/ecommerce-development/',
    'published',
    30,
    'Seeded baseline template for P2.69.'
  ),
  (
    'speed-optimisation-short-cta',
    'Core Web Vitals & Speed Check — Short CTA',
    'speed_optimisation',
    'short_cta',
    'Slow WordPress pages holding back visitors? See how WPCarePoint diagnoses TTFB, render-blocking scripts, and Core Web Vitals safely: {{REFERRAL_URL}}',
    'Check Speed Optimisation',
    '/wordpress-speed-optimisation/',
    'published',
    40,
    'Seeded baseline template for P2.69.'
  ),
  (
    'seo-ai-search-facebook',
    'Technical SEO & AI Search Clarity — Social Post',
    'seo',
    'facebook',
    'Good SEO starts with clean technical foundations: crawlable structure, clear headings, canonical URLs, and accurate Schema.org markup. WPCarePoint helps WordPress teams tighten technical SEO and AI search readiness without hype. Read more: {{REFERRAL_URL}}',
    'Explore Technical SEO & AI Search',
    '/services/ai-search-optimisation/',
    'published',
    50,
    'Seeded baseline template for P2.69.'
  ),
  (
    'care-maintenance-service-intro',
    'Ongoing WordPress Care & Updates — Service Intro',
    'maintenance',
    'service_intro',
    'WPCarePoint provides staging-first WordPress maintenance, off-site backups, uptime monitoring, and clear monthly reporting so site owners keep updates safe and predictable. Review the care options here: {{REFERRAL_URL}}',
    'Compare Care Plans',
    '/services/website-care-support/',
    'published',
    60,
    'Seeded baseline template for P2.69.'
  ),
  (
    'one-off-bug-fix-whatsapp',
    'One-Off WordPress Bug Fix — WhatsApp Share',
    'bug_fixes',
    'whatsapp',
    'Need a specific WordPress issue resolved without signing up to a long retainer? WPCarePoint offers scoped one-off fixes alongside ongoing support. Take a look here: {{REFERRAL_URL}}',
    'Request a One-Off Fix',
    '/services/website-care-support/#one-off-fixes',
    'published',
    70,
    'Seeded baseline template for P2.69.'
  ),
  (
    'security-support-linkedin',
    'Staging-First Security & Recovery Support — LinkedIn',
    'security_support',
    'linkedin',
    'Reliable WordPress security is built on routine staging updates, verified off-site backups, least-privilege access, and rapid clean recovery when issues happen. Learn how WPCarePoint approaches technical website care: {{REFERRAL_URL}}',
    'Review Security & Care Support',
    '/services/website-care-support/',
    'published',
    80,
    'Seeded baseline template for P2.69.'
  )
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.affiliate_marketing_resources (
  slug, title, description, category, resource_type, availability_status, asset_path, preview_available, admin_internal_note
)
VALUES
  (
    'wpc-brand-mark-svg',
    'WPCarePoint Official Site Mark (SVG)',
    'Official vector site icon used across wpcarepoint.co.uk. Refer to brand guidelines before placing alongside your own commentary.',
    'brand',
    'brand_mark',
    'available',
    '/favicon.svg',
    true,
    'Verified in public/favicon.svg.'
  ),
  (
    'studio-hero-visual',
    'WordPress Engineering Studio Visual',
    'Genuine editorial visual featured on the WPCarePoint homepage for introducing custom WordPress builds and engineering workflows.',
    'website_design',
    'visual_preview',
    'available',
    '/src/assets/images/hero_wp_studio_1795994143557-800.webp',
    true,
    'Verified in src/assets/images and copied by Vite closeBundle.'
  ),
  (
    'woocommerce-checkout-visual',
    'WooCommerce Checkout Architecture Visual',
    'Editorial visual illustrating UK WooCommerce checkout, VAT, and store performance services.',
    'woocommerce',
    'service_card_visual',
    'available',
    '/src/assets/images/ecommerce_checkout_studio_1795994146946-800.webp',
    true,
    'Verified in src/assets/images.'
  ),
  (
    'speed-analytics-visual',
    'Core Web Vitals & Speed Diagnostics Visual',
    'Editorial visual supporting referrals to the WordPress Speed Optimisation service page.',
    'speed_optimisation',
    'service_card_visual',
    'available',
    '/src/assets/images/wp_speed_analytics_1795994146824-800.webp',
    true,
    'Verified in src/assets/images.'
  ),
  (
    'seo-ai-search-visual',
    'Technical SEO & AI Search Structure Visual',
    'Editorial visual illustrating structured data, crawl clarity, and AI search optimisation.',
    'seo',
    'service_card_visual',
    'available',
    '/src/assets/images/seo_ai_search_graph_1796933257258-800.webp',
    true,
    'Verified in src/assets/images.'
  ),
  (
    'security-staging-visual',
    'WordPress Security & Staging Lab Visual',
    'Editorial visual supporting staging-first maintenance, backups, and security care plan introductions.',
    'security_support',
    'service_card_visual',
    'available',
    '/src/assets/images/wp_security_staging_lab_1796933257458-800.webp',
    true,
    'Verified in src/assets/images.'
  )
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.affiliate_campaigns (
  slug, title, description, supported_services, starts_at, ends_at, promotional_copy, resource_ids, destination_paths, status, admin_internal_note
)
VALUES
  (
    'wordpress-care-and-speed-focus',
    'WordPress Care & Speed Optimisation Focus',
    'Highlight staging-first website maintenance and Core Web Vitals performance reviews for business owners looking to keep existing WordPress sites reliable and fast.',
    ARRAY['Website Care & Support', 'WordPress Speed Optimisation', 'One-Off Fixes'],
    now() - interval '1 day',
    NULL,
    'Keep your WordPress site fast, backed up, and updated safely on staging first. Explore WPCarePoint care and speed services here: {{REFERRAL_URL}}',
    ARRAY[]::uuid[],
    ARRAY['/services/website-care-support/', '/wordpress-speed-optimisation/', '/services/website-care-support/#one-off-fixes'],
    'published',
    'Evergreen focus campaign. Does not modify base commission rates or attribution window.'
  ),
  (
    'woocommerce-health-review-draft',
    'WooCommerce Store Readiness Review (Draft)',
    'Internal draft focusing on checkout reliability, Stripe SCA, and HPOS readiness ahead of seasonal peaks. Hold until administrator publishes.',
    ARRAY['eCommerce & WooCommerce Development', 'WordPress Speed Optimisation'],
    NULL,
    NULL,
    'Preparing a WooCommerce store for busier traffic? Review WPCarePoint eCommerce engineering support here: {{REFERRAL_URL}}',
    ARRAY[]::uuid[],
    ARRAY['/services/ecommerce-development/'],
    'draft',
    'Internal draft only — must NOT appear to affiliate partners until published.'
  )
ON CONFLICT (slug) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 7. Helper: strict destination path check inside SQL RPCs
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.affiliate_is_safe_destination_path(p_path text)
RETURNS boolean
LANGUAGE sql
IMMUTABLE
SET search_path = public, pg_temp
AS $$
  SELECT p_path IS NOT NULL
    AND p_path LIKE '/%'
    AND p_path NOT LIKE '//%'
    AND p_path NOT LIKE '%..%'
    AND p_path !~ '^/(69admin|account|login|affiliate|api)(/|$)'
    AND char_length(p_path) <= 255;
$$;

-- ----------------------------------------------------------------------------
-- 8. RPC: affiliate_get_marketing_toolkit (Active Approved Affiliate ONLY)
-- ----------------------------------------------------------------------------
-- NEVER returns drafts, paused/archived campaigns, archived resources, or any
-- admin_internal_note values.
CREATE OR REPLACE FUNCTION public.affiliate_get_marketing_toolkit()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_affiliate_id uuid;
  v_content jsonb;
  v_resources jsonb;
  v_campaigns jsonb;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.' USING ERRCODE = '42501';
  END IF;

  SELECT a.id
  INTO v_affiliate_id
  FROM public.affiliates a
  WHERE a.user_id = v_uid
    AND a.is_active = true
  LIMIT 1;

  IF v_affiliate_id IS NULL THEN
    RAISE EXCEPTION 'An active approved affiliate entitlement is required.' USING ERRCODE = '42501';
  END IF;

  SELECT coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', c.id,
        'slug', c.slug,
        'title', c.title,
        'category', c.category,
        'content_format', c.content_format,
        'body_template', c.body_template,
        'suggested_cta', c.suggested_cta,
        'destination_path', c.destination_path,
        'status', c.status,
        'sort_order', c.sort_order,
        'updated_at', c.updated_at
      ) ORDER BY c.sort_order ASC, c.title ASC
    ),
    '[]'::jsonb
  )
  INTO v_content
  FROM public.affiliate_marketing_content c
  WHERE c.status = 'published';

  SELECT coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', r.id,
        'slug', r.slug,
        'title', r.title,
        'description', r.description,
        'category', r.category,
        'resource_type', r.resource_type,
        'availability_status', r.availability_status,
        'asset_path', CASE WHEN r.availability_status = 'available' THEN r.asset_path ELSE NULL END,
        'preview_available', (r.availability_status = 'available' AND r.preview_available AND r.asset_path IS NOT NULL),
        'updated_at', r.updated_at
      ) ORDER BY r.availability_status ASC, r.title ASC
    ),
    '[]'::jsonb
  )
  INTO v_resources
  FROM public.affiliate_marketing_resources r
  WHERE r.availability_status IN ('available', 'coming_soon');

  SELECT coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', m.id,
        'slug', m.slug,
        'title', m.title,
        'description', m.description,
        'supported_services', to_jsonb(m.supported_services),
        'starts_at', m.starts_at,
        'ends_at', m.ends_at,
        'promotional_copy', m.promotional_copy,
        'resource_ids', to_jsonb(m.resource_ids),
        'destination_paths', to_jsonb(m.destination_paths),
        'status', m.status,
        'updated_at', m.updated_at
      ) ORDER BY coalesce(m.starts_at, m.created_at) DESC, m.title ASC
    ),
    '[]'::jsonb
  )
  INTO v_campaigns
  FROM public.affiliate_campaigns m
  WHERE m.status = 'published'
    AND (m.starts_at IS NULL OR m.starts_at <= now())
    AND (m.ends_at IS NULL OR m.ends_at >= now());

  RETURN jsonb_build_object(
    'content', v_content,
    'resources', v_resources,
    'campaigns', v_campaigns
  );
END;
$$;

REVOKE ALL ON FUNCTION public.affiliate_get_marketing_toolkit() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.affiliate_get_marketing_toolkit() TO authenticated;

-- ----------------------------------------------------------------------------
-- 9. Admin RPC: affiliate_admin_list_marketing_data
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.affiliate_admin_list_marketing_data()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required.' USING ERRCODE = '42501';
  END IF;
  IF NOT public.affiliate_is_admin() THEN
    RAISE EXCEPTION 'Authorised admin privileges required.' USING ERRCODE = '42501';
  END IF;

  RETURN jsonb_build_object(
    'content', coalesce(
      (SELECT jsonb_agg(to_jsonb(c) ORDER BY c.sort_order ASC, c.updated_at DESC)
       FROM public.affiliate_marketing_content c),
      '[]'::jsonb
    ),
    'resources', coalesce(
      (SELECT jsonb_agg(to_jsonb(r) ORDER BY r.updated_at DESC, r.title ASC)
       FROM public.affiliate_marketing_resources r),
      '[]'::jsonb
    ),
    'campaigns', coalesce(
      (SELECT jsonb_agg(to_jsonb(m) ORDER BY m.updated_at DESC, m.title ASC)
       FROM public.affiliate_campaigns m),
      '[]'::jsonb
    )
  );
END;
$$;

REVOKE ALL ON FUNCTION public.affiliate_admin_list_marketing_data() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.affiliate_admin_list_marketing_data() TO authenticated;

-- ----------------------------------------------------------------------------
-- 10. Admin RPC: affiliate_admin_upsert_marketing_content
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.affiliate_admin_upsert_marketing_content(
  p_id uuid DEFAULT NULL,
  p_slug text DEFAULT NULL,
  p_title text DEFAULT NULL,
  p_category text DEFAULT NULL,
  p_content_format text DEFAULT NULL,
  p_body_template text DEFAULT NULL,
  p_suggested_cta text DEFAULT NULL,
  p_destination_path text DEFAULT '/services/',
  p_status text DEFAULT 'draft',
  p_sort_order integer DEFAULT 100,
  p_admin_internal_note text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_admin_uid uuid := auth.uid();
  v_slug text := lower(btrim(coalesce(p_slug, '')));
  v_title text := btrim(coalesce(p_title, ''));
  v_body text := btrim(coalesce(p_body_template, ''));
  v_cta text := btrim(coalesce(p_suggested_cta, ''));
  v_dest text := btrim(coalesce(p_destination_path, '/services/'));
  v_status text := lower(btrim(coalesce(p_status, 'draft')));
  v_note text := nullif(btrim(coalesce(p_admin_internal_note, '')), '');
  v_existing public.affiliate_marketing_content%ROWTYPE;
  v_saved public.affiliate_marketing_content%ROWTYPE;
  v_action text;
BEGIN
  IF v_admin_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.' USING ERRCODE = '42501';
  END IF;
  IF NOT public.affiliate_is_admin() THEN
    RAISE EXCEPTION 'Authorised admin privileges required.' USING ERRCODE = '42501';
  END IF;

  IF v_slug !~ '^[a-z0-9][a-z0-9_-]{2,79}$' THEN
    RAISE EXCEPTION 'Slug must be 3-80 lowercase characters using a-z, 0-9, _, or -.';
  END IF;
  IF char_length(v_title) < 3 OR char_length(v_title) > 140 THEN
    RAISE EXCEPTION 'Title must be between 3 and 140 characters.';
  END IF;
  IF char_length(v_body) < 10 OR char_length(v_body) > 2500 THEN
    RAISE EXCEPTION 'Promotional copy must be between 10 and 2500 characters.';
  END IF;
  IF char_length(v_cta) < 3 OR char_length(v_cta) > 180 THEN
    RAISE EXCEPTION 'Suggested call to action must be between 3 and 180 characters.';
  END IF;
  IF NOT public.affiliate_is_safe_destination_path(v_dest) THEN
    RAISE EXCEPTION 'Destination path must be a valid public WPCarePoint route.';
  END IF;
  IF v_status NOT IN ('draft', 'published', 'archived') THEN
    RAISE EXCEPTION 'Invalid content status.';
  END IF;

  IF p_id IS NOT NULL THEN
    SELECT * INTO v_existing FROM public.affiliate_marketing_content WHERE id = p_id FOR UPDATE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Marketing content record not found.';
    END IF;
    UPDATE public.affiliate_marketing_content
    SET slug = v_slug,
        title = v_title,
        category = p_category,
        content_format = p_content_format,
        body_template = v_body,
        suggested_cta = v_cta,
        destination_path = v_dest,
        status = v_status,
        sort_order = greatest(0, least(10000, coalesce(p_sort_order, 100))),
        admin_internal_note = v_note,
        updated_by = v_admin_uid
    WHERE id = p_id
    RETURNING * INTO v_saved;
    v_action := 'marketing_content_updated';
  ELSE
    INSERT INTO public.affiliate_marketing_content (
      slug, title, category, content_format, body_template, suggested_cta,
      destination_path, status, sort_order, admin_internal_note, updated_by
    )
    VALUES (
      v_slug, v_title, p_category, p_content_format, v_body, v_cta,
      v_dest, v_status, greatest(0, least(10000, coalesce(p_sort_order, 100))), v_note, v_admin_uid
    )
    RETURNING * INTO v_saved;
    v_action := 'marketing_content_created';
  END IF;

  INSERT INTO public.affiliate_admin_audit_logs (
    actor_user_id, action, entity_type, entity_id, summary, before_state, after_state
  )
  VALUES (
    v_admin_uid,
    v_action,
    'marketing_content',
    v_saved.id,
    format('Marketing content %s (%s) set to %s', v_saved.slug, v_saved.category, v_saved.status),
    CASE WHEN p_id IS NOT NULL THEN to_jsonb(v_existing) - 'admin_internal_note' ELSE NULL END,
    to_jsonb(v_saved) - 'admin_internal_note'
  );

  RETURN to_jsonb(v_saved);
END;
$$;

REVOKE ALL ON FUNCTION public.affiliate_admin_upsert_marketing_content(
  uuid, text, text, text, text, text, text, text, text, integer, text
) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.affiliate_admin_upsert_marketing_content(
  uuid, text, text, text, text, text, text, text, text, integer, text
) TO authenticated;

-- ----------------------------------------------------------------------------
-- 11. Admin RPC: affiliate_admin_upsert_marketing_resource
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.affiliate_admin_upsert_marketing_resource(
  p_id uuid DEFAULT NULL,
  p_slug text DEFAULT NULL,
  p_title text DEFAULT NULL,
  p_description text DEFAULT NULL,
  p_category text DEFAULT NULL,
  p_resource_type text DEFAULT 'service_card_visual',
  p_availability_status text DEFAULT 'available',
  p_asset_path text DEFAULT NULL,
  p_preview_available boolean DEFAULT false,
  p_admin_internal_note text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_admin_uid uuid := auth.uid();
  v_slug text := lower(btrim(coalesce(p_slug, '')));
  v_title text := btrim(coalesce(p_title, ''));
  v_desc text := btrim(coalesce(p_description, ''));
  v_avail text := lower(btrim(coalesce(p_availability_status, 'available')));
  v_asset text := nullif(btrim(coalesce(p_asset_path, '')), '');
  v_note text := nullif(btrim(coalesce(p_admin_internal_note, '')), '');
  v_existing public.affiliate_marketing_resources%ROWTYPE;
  v_saved public.affiliate_marketing_resources%ROWTYPE;
  v_action text;
BEGIN
  IF v_admin_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.' USING ERRCODE = '42501';
  END IF;
  IF NOT public.affiliate_is_admin() THEN
    RAISE EXCEPTION 'Authorised admin privileges required.' USING ERRCODE = '42501';
  END IF;

  IF v_slug !~ '^[a-z0-9][a-z0-9_-]{2,79}$' THEN
    RAISE EXCEPTION 'Slug must be 3-80 lowercase characters using a-z, 0-9, _, or -.';
  END IF;
  IF char_length(v_title) < 3 OR char_length(v_title) > 140 THEN
    RAISE EXCEPTION 'Title must be between 3 and 140 characters.';
  END IF;
  IF char_length(v_desc) < 10 OR char_length(v_desc) > 800 THEN
    RAISE EXCEPTION 'Description must be between 10 and 800 characters.';
  END IF;
  IF v_avail NOT IN ('available', 'coming_soon', 'archived') THEN
    RAISE EXCEPTION 'Invalid resource availability status.';
  END IF;
  IF v_asset IS NOT NULL AND NOT (
    v_asset = '/favicon.svg'
    OR (v_asset ~ '^/src/assets/images/[a-z0-9_-]+\.(webp|jpg|svg|png)$' AND v_asset NOT LIKE '%..%')
  ) THEN
    RAISE EXCEPTION 'Asset path must reference a genuine local WPCarePoint asset (/favicon.svg or /src/assets/images/*).';
  END IF;

  IF p_id IS NOT NULL THEN
    SELECT * INTO v_existing FROM public.affiliate_marketing_resources WHERE id = p_id FOR UPDATE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Marketing resource record not found.';
    END IF;
    UPDATE public.affiliate_marketing_resources
    SET slug = v_slug,
        title = v_title,
        description = v_desc,
        category = p_category,
        resource_type = p_resource_type,
        availability_status = v_avail,
        asset_path = v_asset,
        preview_available = coalesce(p_preview_available, false) AND v_asset IS NOT NULL AND v_avail = 'available',
        admin_internal_note = v_note,
        updated_by = v_admin_uid
    WHERE id = p_id
    RETURNING * INTO v_saved;
    v_action := 'marketing_resource_updated';
  ELSE
    INSERT INTO public.affiliate_marketing_resources (
      slug, title, description, category, resource_type, availability_status,
      asset_path, preview_available, admin_internal_note, updated_by
    )
    VALUES (
      v_slug, v_title, v_desc, p_category, p_resource_type, v_avail,
      v_asset, coalesce(p_preview_available, false) AND v_asset IS NOT NULL AND v_avail = 'available',
      v_note, v_admin_uid
    )
    RETURNING * INTO v_saved;
    v_action := 'marketing_resource_created';
  END IF;

  INSERT INTO public.affiliate_admin_audit_logs (
    actor_user_id, action, entity_type, entity_id, summary, before_state, after_state
  )
  VALUES (
    v_admin_uid,
    v_action,
    'marketing_resource',
    v_saved.id,
    format('Marketing resource %s set to %s', v_saved.slug, v_saved.availability_status),
    CASE WHEN p_id IS NOT NULL THEN to_jsonb(v_existing) - 'admin_internal_note' ELSE NULL END,
    to_jsonb(v_saved) - 'admin_internal_note'
  );

  RETURN to_jsonb(v_saved);
END;
$$;

REVOKE ALL ON FUNCTION public.affiliate_admin_upsert_marketing_resource(
  uuid, text, text, text, text, text, text, text, boolean, text
) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.affiliate_admin_upsert_marketing_resource(
  uuid, text, text, text, text, text, text, text, boolean, text
) TO authenticated;

-- ----------------------------------------------------------------------------
-- 12. Admin RPC: affiliate_admin_upsert_campaign
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.affiliate_admin_upsert_campaign(
  p_id uuid DEFAULT NULL,
  p_slug text DEFAULT NULL,
  p_title text DEFAULT NULL,
  p_description text DEFAULT NULL,
  p_supported_services text[] DEFAULT ARRAY[]::text[],
  p_starts_at timestamptz DEFAULT NULL,
  p_ends_at timestamptz DEFAULT NULL,
  p_promotional_copy text DEFAULT NULL,
  p_resource_ids uuid[] DEFAULT ARRAY[]::uuid[],
  p_destination_paths text[] DEFAULT ARRAY['/services/']::text[],
  p_status text DEFAULT 'draft',
  p_admin_internal_note text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_admin_uid uuid := auth.uid();
  v_slug text := lower(btrim(coalesce(p_slug, '')));
  v_title text := btrim(coalesce(p_title, ''));
  v_desc text := btrim(coalesce(p_description, ''));
  v_copy text := btrim(coalesce(p_promotional_copy, ''));
  v_status text := lower(btrim(coalesce(p_status, 'draft')));
  v_note text := nullif(btrim(coalesce(p_admin_internal_note, '')), '');
  v_dest text;
  v_existing public.affiliate_campaigns%ROWTYPE;
  v_saved public.affiliate_campaigns%ROWTYPE;
  v_action text;
BEGIN
  IF v_admin_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.' USING ERRCODE = '42501';
  END IF;
  IF NOT public.affiliate_is_admin() THEN
    RAISE EXCEPTION 'Authorised admin privileges required.' USING ERRCODE = '42501';
  END IF;

  IF v_slug !~ '^[a-z0-9][a-z0-9_-]{2,79}$' THEN
    RAISE EXCEPTION 'Slug must be 3-80 lowercase characters using a-z, 0-9, _, or -.';
  END IF;
  IF char_length(v_title) < 3 OR char_length(v_title) > 140 THEN
    RAISE EXCEPTION 'Title must be between 3 and 140 characters.';
  END IF;
  IF char_length(v_desc) < 10 OR char_length(v_desc) > 1200 THEN
    RAISE EXCEPTION 'Description must be between 10 and 1200 characters.';
  END IF;
  IF char_length(v_copy) < 10 OR char_length(v_copy) > 2500 THEN
    RAISE EXCEPTION 'Promotional copy must be between 10 and 2500 characters.';
  END IF;
  IF v_status NOT IN ('draft', 'published', 'paused', 'archived') THEN
    RAISE EXCEPTION 'Invalid campaign status.';
  END IF;
  IF p_starts_at IS NOT NULL AND p_ends_at IS NOT NULL AND p_ends_at < p_starts_at THEN
    RAISE EXCEPTION 'Campaign end date cannot be earlier than start date.';
  END IF;

  FOREACH v_dest IN ARRAY coalesce(p_destination_paths, ARRAY[]::text[])
  LOOP
    IF NOT public.affiliate_is_safe_destination_path(v_dest) THEN
      RAISE EXCEPTION 'Invalid campaign destination path: %', v_dest;
    END IF;
  END LOOP;

  IF p_id IS NOT NULL THEN
    SELECT * INTO v_existing FROM public.affiliate_campaigns WHERE id = p_id FOR UPDATE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Campaign record not found.';
    END IF;
    UPDATE public.affiliate_campaigns
    SET slug = v_slug,
        title = v_title,
        description = v_desc,
        supported_services = coalesce(p_supported_services, ARRAY[]::text[]),
        starts_at = p_starts_at,
        ends_at = p_ends_at,
        promotional_copy = v_copy,
        resource_ids = coalesce(p_resource_ids, ARRAY[]::uuid[]),
        destination_paths = coalesce(p_destination_paths, ARRAY['/services/']::text[]),
        status = v_status,
        admin_internal_note = v_note,
        updated_by = v_admin_uid
    WHERE id = p_id
    RETURNING * INTO v_saved;
    v_action := 'campaign_updated';
  ELSE
    INSERT INTO public.affiliate_campaigns (
      slug, title, description, supported_services, starts_at, ends_at,
      promotional_copy, resource_ids, destination_paths, status, admin_internal_note, updated_by
    )
    VALUES (
      v_slug, v_title, v_desc, coalesce(p_supported_services, ARRAY[]::text[]), p_starts_at, p_ends_at,
      v_copy, coalesce(p_resource_ids, ARRAY[]::uuid[]),
      coalesce(p_destination_paths, ARRAY['/services/']::text[]), v_status, v_note, v_admin_uid
    )
    RETURNING * INTO v_saved;
    v_action := 'campaign_created';
  END IF;

  INSERT INTO public.affiliate_admin_audit_logs (
    actor_user_id, action, entity_type, entity_id, summary, before_state, after_state
  )
  VALUES (
    v_admin_uid,
    v_action,
    'campaign',
    v_saved.id,
    format('Campaign %s set to %s', v_saved.slug, v_saved.status),
    CASE WHEN p_id IS NOT NULL THEN to_jsonb(v_existing) - 'admin_internal_note' ELSE NULL END,
    to_jsonb(v_saved) - 'admin_internal_note'
  );

  RETURN to_jsonb(v_saved);
END;
$$;

REVOKE ALL ON FUNCTION public.affiliate_admin_upsert_campaign(
  uuid, text, text, text, text[], timestamptz, timestamptz, text, uuid[], text[], text, text
) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.affiliate_admin_upsert_campaign(
  uuid, text, text, text, text[], timestamptz, timestamptz, text, uuid[], text[], text, text
) TO authenticated;

-- ----------------------------------------------------------------------------
-- 13. Admin RPC: affiliate_admin_set_campaign_status
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.affiliate_admin_set_campaign_status(
  p_campaign_id uuid,
  p_status text,
  p_reason text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_admin_uid uuid := auth.uid();
  v_status text := lower(btrim(coalesce(p_status, '')));
  v_reason text := nullif(btrim(coalesce(p_reason, '')), '');
  v_existing public.affiliate_campaigns%ROWTYPE;
  v_saved public.affiliate_campaigns%ROWTYPE;
BEGIN
  IF v_admin_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.' USING ERRCODE = '42501';
  END IF;
  IF NOT public.affiliate_is_admin() THEN
    RAISE EXCEPTION 'Authorised admin privileges required.' USING ERRCODE = '42501';
  END IF;
  IF v_status NOT IN ('draft', 'published', 'paused', 'archived') THEN
    RAISE EXCEPTION 'Invalid campaign status.';
  END IF;

  SELECT * INTO v_existing FROM public.affiliate_campaigns WHERE id = p_campaign_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Campaign record not found.';
  END IF;

  UPDATE public.affiliate_campaigns
  SET status = v_status,
      updated_by = v_admin_uid
  WHERE id = p_campaign_id
  RETURNING * INTO v_saved;

  INSERT INTO public.affiliate_admin_audit_logs (
    actor_user_id, action, entity_type, entity_id, summary, before_state, after_state
  )
  VALUES (
    v_admin_uid,
    'campaign_status_updated',
    'campaign',
    v_saved.id,
    format('Campaign %s status changed from %s to %s%s',
      v_saved.slug,
      v_existing.status,
      v_saved.status,
      CASE WHEN v_reason IS NOT NULL THEN ' — ' || v_reason ELSE '' END
    ),
    jsonb_build_object('status', v_existing.status),
    jsonb_build_object('status', v_saved.status, 'reason', v_reason)
  );

  RETURN to_jsonb(v_saved);
END;
$$;

REVOKE ALL ON FUNCTION public.affiliate_admin_set_campaign_status(uuid, text, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.affiliate_admin_set_campaign_status(uuid, text, text) TO authenticated;

-- ----------------------------------------------------------------------------
-- 14. Backwards-Compatible Extension: affiliate_get_my_conversion_summary
-- ----------------------------------------------------------------------------
-- Keeps EVERY P2.68 return key intact and adds strictly redacted aggregate
-- workflow_breakdown counts (registrations, CareBot enquiries, consultation
-- bookings). ZERO customer PII or internal notes are ever returned.
CREATE OR REPLACE FUNCTION public.affiliate_get_my_conversion_summary(
  p_days integer DEFAULT 30
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_affiliate public.affiliates%ROWTYPE;
  v_cutoff timestamptz;
  v_visits bigint := 0;
  v_total_attributed bigint := 0;
  v_pending bigint := 0;
  v_verified bigint := 0;
  v_eligible bigint := 0;
  v_rejected_cancelled bigint := 0;
  v_bookings bigint := 0;
  v_carebot_leads bigint := 0;
  v_registrations bigint := 0;
  v_recent jsonb := '[]'::jsonb;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.' USING ERRCODE = '42501';
  END IF;

  SELECT *
  INTO v_affiliate
  FROM public.affiliates a
  WHERE a.user_id = v_uid
    AND a.is_active = true
  LIMIT 1;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'An active approved affiliate entitlement is required.' USING ERRCODE = '42501';
  END IF;

  IF p_days IS NOT NULL AND p_days > 0 THEN
    v_cutoff := now() - make_interval(days => least(p_days, 3650));
  ELSE
    v_cutoff := NULL;
  END IF;

  SELECT count(*)
  INTO v_visits
  FROM public.affiliate_clicks cl
  WHERE cl.affiliate_id = v_affiliate.id
    AND (v_cutoff IS NULL OR cl.created_at >= v_cutoff);

  SELECT
    count(*),
    count(*) FILTER (WHERE c.status = 'pending_verification'),
    count(*) FILTER (WHERE c.status = 'verified'),
    count(*) FILTER (WHERE c.status = 'commission_eligible'),
    count(*) FILTER (WHERE c.status IN ('rejected', 'cancelled')),
    count(*) FILTER (WHERE c.workflow_type = 'consultation_booking'),
    count(*) FILTER (WHERE c.workflow_type = 'carebot_lead'),
    count(*) FILTER (WHERE c.workflow_type = 'account_registration')
  INTO
    v_total_attributed,
    v_pending,
    v_verified,
    v_eligible,
    v_rejected_cancelled,
    v_bookings,
    v_carebot_leads,
    v_registrations
  FROM public.affiliate_conversions c
  WHERE c.affiliate_id = v_affiliate.id
    AND (v_cutoff IS NULL OR c.created_at >= v_cutoff);

  SELECT coalesce(
    jsonb_agg(item ORDER BY created_at DESC),
    '[]'::jsonb
  )
  INTO v_recent
  FROM (
    SELECT
      c.created_at,
      jsonb_build_object(
        'id', c.id,
        'workflow_type', c.workflow_type,
        'masked_reference',
          CASE
            WHEN char_length(c.submission_reference) <= 6 THEN '****'
            ELSE left(c.submission_reference, 4) || '••••' || right(c.submission_reference, 2)
          END,
        'status', c.status,
        'has_linked_referral', (c.linked_referral_id IS NOT NULL),
        'created_at', c.created_at
      ) AS item
    FROM public.affiliate_conversions c
    WHERE c.affiliate_id = v_affiliate.id
      AND (v_cutoff IS NULL OR c.created_at >= v_cutoff)
    ORDER BY c.created_at DESC
    LIMIT 25
  ) recent_sub;

  RETURN jsonb_build_object(
    'window_days', CASE WHEN p_days IS NOT NULL AND p_days > 0 THEN least(p_days, 3650) ELSE NULL END,
    'visits', v_visits,
    'attributed_leads', v_total_attributed,
    'pending_conversions', v_pending,
    'verified_conversions', v_verified,
    'commission_eligible', v_eligible,
    'rejected_or_cancelled', v_rejected_cancelled,
    'workflow_breakdown', jsonb_build_object(
      'consultation_booking', v_bookings,
      'carebot_lead', v_carebot_leads,
      'account_registration', v_registrations
    ),
    'recent_activity', v_recent
  );
END;
$$;

REVOKE ALL ON FUNCTION public.affiliate_get_my_conversion_summary(integer) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.affiliate_get_my_conversion_summary(integer) TO authenticated;
