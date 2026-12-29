# WPCP-P2.79-V01 — 10 Research-Driven SEO Blog Drafts, Competitor Analysis & AI Search Content Optimisation

**Project:** WPCarePoint.co.uk Rebuild & Reopening  
**Task ID:** `WPCP-P2.79-V01`  
**Date:** 2026-12-28  
**Stage:** Stage 2 ONLY (local implementation and content creation; **NO automatic publication, NO production deployment, NO live database migration**)  
**Previous Valid Task:** `WPCP-P2.78-V01` (`/TASK_2_78_DURABLE_BLOG_CMS_PERSISTENCE.md`)  
**Next Valid Task ID:** `WPCP-P2.80-V01`  
**Governance:** `Tasks 1.1–2.78` and `Decisions #1–#75` preserved verbatim (**no `Decision #76` created**); `VER-17`: **`ON HOLD`**; `Stage 3`: **`NOT READY / NOT AUTHORISED`**.

---

## 1. Executive Summary

All **10 original, research-driven, British English blog articles** (~9,900 words combined, zero fluff, zero invented prices/stats/case studies/guarantees) have been authored, paired with **10 validated, private featured images**, complete SEO/OG/canonical/AEO metadata, verified internal links, and authoritative external references, and saved directly into the Blog Management CMS strictly in **`draft` status** (`0` published, `0` archived, `0` scheduled).

- **Topic & Keyword Coverage:** Covers all 10 requested subject areas with zero cannibalisation against the 12 built-in `content/blog/*.md` guides or the 11 dedicated service pages.
- **Featured Images:** 6 bespoke `16:9` brand-aligned visuals generated in a single parallel batch (`#003b4f` / `#00749c` / `#00b2d4` / `#f7f9fa`, zero text/logos) + 4 distinct existing WPCarePoint brand images, all uploaded through `uploadBlogMediaAsset()` (magic-byte validated JPEG, 79–713 KB, SHA-256 tracked, stored initially as **`private`**).
- **Admin Draft Media Preview Enhancement:** Added `<AdminMediaImage />` in `/src/components/admin/AdminGuidesTab.tsx` so authenticated admins can preview private draft `/api/media/blog/*` assets via `/api/admin/blog-media/*` while public `GET /api/media/blog/*` remains strictly blocked (`HTTP 404`) until publication.
- **Single-Click Manual Publish Verified:** Existing one-click **Publish** buttons (on both the Blog Management list row and inside the editor) were regression-tested with a controlled temporary test article (cleaned up after verification). Publishing flips post visibility, `/api/cms/public`, `/sitemap.xml`, `/rss.xml`, and media accessibility atomically; reverting to draft hides them again.
- **Honest Storage Status:** Because `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are currently **unset**, all 10 drafts and 10 private media records are stored in **development-only local file storage** (`server/.cache/admin-workspace.json`, `server/.cache/blog-media/`, `server/.cache/blog-media-metadata.json`). **They are NOT yet durably persisted in production PostgreSQL/Storage.** See Section 7 for the controlled migration checklist once Supabase credentials are configured.

---

## 2. All 10 CMS Drafts — Overview & Verification Matrix

| # | Slug / CMS ID | Status | Primary Keyword | Intent | `metaTitle` (chars) | `description` (chars) | Reading Time | Featured Image (Private) | Origin |
|---|---|---|---|---|---:|---:|---|---|---|
| 1 | `wordpress-website-cost-guide-uk` | `draft` | `WordPress website cost UK` | Commercial Investigation | 45 | 150 | 5 min read | `/api/media/blog/blog-my8bl7uu-2966cf6d61e1.jpg` (661,669 B) | Generated `P2.79` |
| 2 | `wordpress-redesign-vs-rebuild-uk` | `draft` | `WordPress redesign vs rebuild` | Commercial Investigation | 52 | 149 | 5 min read | `/api/media/blog/blog-my8bl7vu-64fcacd6cc9b.jpg` (705,962 B) | Generated `P2.79` |
| 3 | `wordpress-inp-optimisation-guide-uk` | `draft` | `WordPress INP optimisation` | Informational | 49 | 142 | 5 min read | `/api/media/blog/blog-my8bl7w9-c99c8e5f97c5.jpg` (568,993 B) | Generated `P2.79` |
| 4 | `wordpress-crawl-budget-index-bloat-uk` | `draft` | `WordPress index bloat crawl budget` | Informational | 53 | 151 | 4 min read | `/api/media/blog/blog-my8bl7ws-ae140eba448f.jpg` (713,553 B) | Generated `P2.79` |
| 5 | `wordpress-security-hardening-guide-uk` | `draft` | `WordPress security hardening UK` | Informational | 45 | 152 | 4 min read | `/api/media/blog/blog-my8bl7wx-722427ce1d14.jpg` (113,400 B) | Existing brand asset |
| 6 | `fix-wordpress-fatal-errors-safely-uk` | `draft` | `fix WordPress critical error safely` | Problem-Solving / Informational | 47 | 154 | 5 min read | `/api/media/blog/blog-my8bl7x9-2bd74909a222.jpg` (638,629 B) | Generated `P2.79` |
| 7 | `woocommerce-hpos-database-scaling-uk` | `draft` | `WooCommerce HPOS database scaling` | Informational | 49 | 132 | 4 min read | `/api/media/blog/blog-my8bl7xd-ac45f26128f0.jpg` (79,461 B) | Existing brand asset |
| 8 | `wordpress-hosting-migration-backup-strategy-uk` | `draft` | `zero downtime WordPress migration UK` | Informational | 51 | 155 | 4 min read | `/api/media/blog/blog-my8bl7xo-c704e8b02ffc.jpg` (408,671 B) | Generated `P2.79` |
| 9 | `wordpress-aeo-structured-data-guide-uk` | `draft` | `WordPress AEO structured data` | Informational | 45 | 150 | 4 min read | `/api/media/blog/blog-my8bl7xu-478736f199f9.jpg` (137,746 B) | Existing brand asset |
| 10 | `wordpress-conversion-rate-optimisation-uk` | `draft` | `WordPress conversion rate optimisation UK` | Commercial Investigation | 48 | 146 | 4 min read | `/api/media/blog/blog-my8bl7xy-d98f923a75b0.jpg` (107,661 B) | Existing brand asset |

**Unavailable Metrics Disclosure:** Keyword search volume, keyword difficulty (KD), and CPC metrics are **unavailable** in this environment and were **NOT estimated, guessed, or fabricated**.

---

## 3. Individual Research Records (Competitors, Gaps, Differentiation & Sources)

### 1. WordPress Website Cost Guide UK: What Actually Drives Scope and Build Price
- **Topic area:** WordPress website design and development
- **Target audience:** UK SME owners, marketing managers, and founders scoping a new WordPress website.
- **Secondary keywords:** `WordPress website cost drivers`, `UK WordPress build scoping`, `WordPress agency vs freelancer UK`, `WordPress ongoing running costs`
- **Competitors reviewed:** `authenticstyle.co.uk`, `media-village.co.uk`, `parrotcreative.co.uk`, `profiletree.com`
- **Content gaps & differentiation:** Competitors lead with wide arbitrary price brackets without explaining how reusable template count, redirect preservation, licence ownership, and WCAG 2.2 AA accessibility shape quotes. Our article avoids inventing WPCarePoint price tiers, separates one-off scope from recurring costs, and provides a 7-question quote checklist.
- **Internal links:** `/services/website-development/`, `/blog/gutenberg-block-themes-vs-page-builders-uk/`, `/blog/wordpress-301-redirect-migration-guide-uk/`, `/blog/wordpress-wcag-22-aa-accessibility-uk/`, `/blog/wordpress-maintenance-checklist-uk/`, `/book-appointment/`, `/contact/`
- **Authoritative sources:** `developer.wordpress.org`, `w3.org/TR/WCAG22/`, `developers.google.com`

### 2. WordPress Redesign vs Refactor vs Rebuild: Choosing the Right Path for Your UK Site
- **Topic area:** WordPress redesign and improvement
- **Secondary keywords:** `WordPress website refactor`, `when to rebuild a WordPress site`, `WordPress redesign SEO risk`, `page builder to Gutenberg rebuild`
- **Competitors reviewed:** `siteground.com`, `webermelon.com`, `webhelpagency.com`, `todordimov.com`
- **Content gaps & differentiation:** Introduces the missing middle ground (**targeted refactor**) alongside redesign and full rebuild, gives a 3-column decision table and 3-part objective audit, and preserves URL equity distinctly from our existing 301 redirect guide.
- **Internal links:** `/services/website-development/`, `/services/branding-brand-identity/`, `/blog/wordpress-301-redirect-migration-guide-uk/`, `/blog/wordpress-speed-audit-ttfb-database-uk/`, `/book-appointment/`, `/contact/`

### 3. WordPress Interaction to Next Paint (INP): Fixing JavaScript, Plugin and Event Lag
- **Topic area:** WordPress speed and performance
- **Secondary keywords:** `Interaction to Next Paint WordPress`, `fix WordPress JavaScript long tasks`, `WordPress Core Web Vitals INP`, `reduce WordPress DOM size`
- **Competitors reviewed:** `web.dev/articles/inp`, `wp-rocket.me`, `perfmatters.io`, `mainwp.com`
- **Content gaps & differentiation:** Vendor-neutral engineering guide separating client-side INP (input delay, processing duration, presentation delay) from server-side TTFB, clearly explaining why caching plugins cannot fix long JS tasks and cautioning about first-tap breakage.
- **Internal links:** `/services/wordpress-speed-optimisation/`, `/blog/wordpress-speed-audit-ttfb-database-uk/`, `/blog/woocommerce-core-web-vitals-guide-uk/`, `/book-appointment/`, `/contact/`

### 4. WordPress Crawl Budget & Index Bloat: Practical Technical SEO Hygiene for UK Sites
- **Topic area:** WordPress technical SEO
- **Secondary keywords:** `fix WordPress index bloat`, `WordPress technical SEO hygiene`, `robots.txt vs noindex WordPress`, `WordPress XML sitemap cleanup`
- **Competitors reviewed:** `developers.google.com/search/docs/crawling-indexing/large-site-managing-crawl-budget`, `conductor.com`, `tbs-marketing.com`
- **Content gaps & differentiation:** Accurately reflects Google Search Central (clarifying small SME sites rarely hit crawl-capacity limits while still suffering index bloat), provides a WordPress URL-pattern table, and explains the `robots.txt` vs `noindex` conflict clearly.
- **Internal links:** `/services/search-engine-optimisation/`, `/blog/wordpress-301-redirect-migration-guide-uk/`, `/blog/wordpress-speed-audit-ttfb-database-uk/`, `/book-appointment/`, `/contact/`

### 5. WordPress Security Hardening Guide for UK Businesses: Least Privilege, Updates & WAF
- **Topic area:** WordPress security and maintenance
- **Secondary keywords:** `WordPress least privilege roles`, `WordPress wp-config hardening`, `WordPress file permissions 755 644`, `WordPress 2FA and WAF protection`
- **Competitors reviewed:** `developer.wordpress.org/advanced-administration/security/hardening/`, `melapress.com`, `ncsc.gov.uk`
- **Content gaps & differentiation:** Prioritises least privilege, deleting inactive code, `DISALLOW_FILE_EDIT`, 2FA, and WAF defence over security-by-obscurity tricks, and complements (without duplicating) hacked-site recovery and maintenance checklist guides.
- **Internal links:** `/services/website-care-support/`, `/blog/wordpress-hacked-site-recovery-uk/`, `/blog/wordpress-maintenance-checklist-uk/`, `/book-appointment/`, `/contact/`

### 6. Fixing Common WordPress Fatal Errors Safely: WSOD, 500 Errors & Plugin Conflicts
- **Topic area:** Website troubleshooting and bug fixing
- **Secondary keywords:** `WordPress white screen of death fix`, `WordPress 500 internal server error`, `WordPress WP_DEBUG_LOG guide`, `WordPress PHP memory limit exhausted`
- **Competitors reviewed:** `developer.wordpress.org/advanced-administration/debug/debug-wordpress/`, `spinupwp.com`, `nexcess.com`, `elementor.com`
- **Content gaps & differentiation:** Emphasises backup-first discipline, keeping `WP_DEBUG_DISPLAY` false, **deleting `debug.log` after diagnosis**, explaining host-level `memory_limit` caps, and explaining why Recovery Mode emails silently fail.
- **Internal links:** `/services/website-care-support/`, `/blog/wordpress-maintenance-checklist-uk/`, `/blog/wordpress-security-hardening-guide-uk/`, `/contact/`

### 7. WooCommerce HPOS & Database Scaling: Preparing Busy UK Stores for Growth
- **Topic area:** WooCommerce development and optimisation
- **Secondary keywords:** `High-Performance Order Storage WooCommerce`, `WooCommerce HPOS migration WP-CLI`, `WooCommerce database tables _wc_orders`, `WooCommerce Action Scheduler bloat`
- **Competitors reviewed:** `developer.woocommerce.com/docs/hpos/`, `developer.woocommerce.com/docs/hpos-cli-tools/`, `rudrastyh.com`
- **Content gaps & differentiation:** Maps all 4 official HPOS tables accurately, flags custom `postmeta` queries and Action Scheduler bloat, includes UK VAT/courier/SCA staging checks, and separates backend DB scaling from front-end Core Web Vitals.
- **Internal links:** `/services/ecommerce-development/`, `/blog/woocommerce-core-web-vitals-guide-uk/`, `/blog/woocommerce-checkout-uk-vat-stripe-sca/`, `/book-appointment/`, `/contact/`

### 8. Zero-Downtime WordPress Hosting Migration & 3-2-1 Backup Strategy for UK Businesses
- **Topic area:** WordPress migration and backup
- **Secondary keywords:** `WordPress 3-2-1 backup strategy`, `DNS TTL WordPress migration`, `hosts file testing WordPress migration`, `protect email DNS during hosting migration`
- **Competitors reviewed:** `developer.wordpress.org/advanced-administration/upgrade/migrating/`, `developer.wordpress.org/advanced-administration/security/backup/`, `stackharbor.com`, `simplewp.com`
- **Content gaps & differentiation:** Explicitly protects `MX`/`SPF`/`DKIM`/`DMARC` email DNS records during web-host switches, emphasises restore-testing backups (not merely creating archives), and pairs with delta sync + 48–72h rollback net.
- **Internal links:** `/services/website-care-support/`, `/blog/wordpress-301-redirect-migration-guide-uk/`, `/book-appointment/`, `/contact/`

### 9. Answer Engine Optimisation (AEO) & Structured Data for WordPress: Earning Clear Citations Without Hype
- **Topic area:** AI search, GEO, AEO and modern search visibility
- **Secondary keywords:** `Answer Engine Optimisation WordPress`, `JSON-LD @graph WordPress schema`, `Google AI Overviews structured data guidelines`, `answer-first content WordPress`
- **Competitors reviewed:** `developers.google.com/search/docs/appearance/ai-features`, `wordpress.org`, `wpengine.com`, `seopress.org`
- **Content gaps & differentiation:** Cites Google's official guidance (no secret "AI schema", visible-text parity required, zero citation guarantees), complements the existing `llms.txt`/GEO guide, and focuses cleanly on connected `@graph` schema and answer-first formatting.
- **Internal links:** `/services/ai-search-optimisation/`, `/services/search-engine-optimisation/`, `/blog/wordpress-ai-search-optimisation-llms-txt-uk/`, `/book-appointment/`, `/contact/`

### 10. WordPress Conversion Rate Optimisation: Diagnosing Funnel Friction on UK Service Websites
- **Topic area:** Website business performance and conversion improvement
- **Secondary keywords:** `WordPress funnel friction audit`, `UK service website CRO`, `WordPress form conversion UX`, `when A/B testing works for SMEs`
- **Competitors reviewed:** `funll.co.uk`, `adigi.co.uk`, `web.dev/articles/vitals`
- **Content gaps & differentiation:** Removes unverified conversion-uplift percentages, integrates WCAG accessibility + INP directly into funnel friction, realistically notes when sequential UX fixes beat underpowered A/B tests for low-traffic UK SMEs, and respects UK GDPR/PECR.
- **Internal links:** `/services/digital-marketing-online-growth/`, `/blog/wordpress-wcag-22-aa-accessibility-uk/`, `/blog/wordpress-inp-optimisation-guide-uk/`, `/book-appointment/`, `/contact/`

Full structured research objects live in `/server/admin/researchDrafts/articlesPart1.ts` and `/server/admin/researchDrafts/articlesPart2.ts`.

---

## 4. GEO, AEO, AIO & LLM Readability Standards Applied

- Every article defines a crisp **Quick Answer (`summaryAnswer`)** rendered near the top of the article and preserved in CMS metadata.
- Every article includes structured H2/H3 hierarchies, a **Markdown comparison/triage table**, plain-English definitions on first use of acronyms (`INP`, `HPOS`, `WSOD`, `AEO`, `CRO`, `TTL`), actionable numbered steps, genuine buyer FAQs, self-contained prose, and official external citations.
- Zero keyword stuffing, zero guarantee language for rankings/citations/AI Overviews, zero unverified metrics.
- Safe Markdown rendering verified (`sanitizeBlogMarkdown()` leaves 100% of body content intact — fixed one inline HTML `<meta ...>` snippet in Draft #4 caught automatically by our sanitizer regression test!).

---

## 5. Files Created / Updated

- **Created:**
  - `/server/admin/researchDrafts/types.ts` — Typed spec for CMS drafts + internal research records.
  - `/server/admin/researchDrafts/articlesPart1.ts` — Complete Drafts 1–5 + research records.
  - `/server/admin/researchDrafts/articlesPart2.ts` — Complete Drafts 6–10 + research records.
  - `/server/admin/researchDrafts/index.ts` — Combined export (`ALL_RESEARCH_DRAFTS`).
  - `/scripts/seed-research-drafts-p279.mjs` — Idempotent draft-only seeder (`--dry-run` supported, never publishes or overwrites existing posts).
  - `/server/admin/__tests__/researchDraftsP279.test.ts` — SEO/link/claim validation, draft privacy, private media SHA-256 checks, and controlled single-click publish regression test.
  - `6` new bespoke `16:9` brand-aligned images in `/src/assets/images/blog_wp_*_1798525*.jpg`.
- **Updated:**
  - `/src/components/admin/AdminGuidesTab.tsx` — Added `<AdminMediaImage />` so authenticated admins preview private draft `/api/media/blog/*` assets via `/api/admin/blog-media/*` while public access stays `404` until published.

---

## 6. Verification Results

| Check | Result |
|---|---|
| `lint_applet` (`tsc --noEmit`) | **PASS** (0 errors) |
| `compile_applet` | **PASS** (`Build succeeded - the applet is compiled`) |
| `npm run build && verify-build-artifacts.mjs` | **PASS** (`1864` modules, `31` routes, sitemap parity, zero leaks) |
| Automated unit & regression tests | **PASS** (`45/45`: `3/3` new P2.79 research-draft & publish tests + `5/5` durable CMS + `6/6` Overview/CMS + `10/10` growth + `10/10` account + `11/11` conversion) |
| Idempotent seeder re-run (`--dry-run`) | **PASS** (`10/10` `skipped_existing`, zero duplicates) |
| Cache migration dry-run (`migrate-blog-cache.mjs --dry-run`) | **PASS** (`postsDiscovered: 10`, `mediaDiscovered: 10`, `conflicts: []`, `errors: []`) |
| Live privacy HTTP probes (`http://127.0.0.1:3000`) | **PASS** (`/api/cms/public` `blogPosts`: `0`; `/sitemap.xml` draft matches: `0`; `/rss.xml` draft matches: `0`; public draft media GET: **`404`**; unauthenticated admin media GET: **`401`**) |
| Workspace & media hygiene check | **PASS** (`server/.cache/admin-workspace.json`: `{ draft: 10 }`; `server/.cache/blog-media/`: `10` blobs; `server/.cache/blog-media-metadata.json`: `10` matching private records after cleaning 3 orphaned temp-test metadata rows) |
| Secret & XSS scan (`src/`) | **PASS** (`CLEAN` — zero `dangerouslySetInnerHTML`, zero `VITE_.*SERVICE_ROLE`) |

---

## 7. Honest Limitations & Next Steps

1. **Storage is development-only (`server/.cache/`):** Because `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are unset, the 10 drafts and 10 private images live on local container disk and will **not** survive ephemeral redeploys or static hosting. Configure Supabase credentials, apply `20261228001000_durable_blog_cms.sql`, create the private `blog-media` bucket, and run `npx tsx scripts/migrate-blog-cache.mjs --dry-run` -> `--execute` to make all 10 drafts durable.
2. **Real-browser visual QA pending:** No headless browser binary (`NO_BROWSER_BIN`) is installed in this container; review the 10 drafts and `<AdminMediaImage />` previews inside `/69admin/` → **Blog Management** before clicking **Publish**.
3. **Manual publication:** Zero drafts were published automatically. When ready, open **Blog Management**, review any draft in Preview mode, and click **Publish** once.
