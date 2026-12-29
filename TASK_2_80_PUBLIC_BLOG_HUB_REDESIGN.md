# WPCP-P2.80-V01 — Public Blog Hub Redesign, Advanced Navigation, Content Discovery & UX Enhancement

**Project:** WPCarePoint.co.uk Rebuild & Reopening  
**Task ID:** `WPCP-P2.80-V01`  
**Date:** 2026-12-29  
**Stage:** Stage 2 ONLY (local implementation and verification; **NO automatic publication, NO production deployment, NO live database migration**)  
**Previous Valid Task:** `WPCP-P2.79-V01` (`/TASK_2_79_RESEARCH_DRIVEN_BLOG_DRAFTS.md`)  
**Next Valid Task ID:** `WPCP-P2.81-V01`  
**Governance:** `Tasks 1.1–2.79` and `Decisions #1–#75` preserved verbatim (**no `Decision #76` created**); `VER-17`: **`ON HOLD`**; `Stage 3`: **`NOT READY / NOT AUTHORISED`**.

---

## 1. Executive Summary

The public `/blog/` resource centre (`BlogIndexView.tsx`) and individual article reading template (`BlogPostView.tsx`) have been redesigned into a calm, modern, engineering-led UK WordPress and WooCommerce publication using WPCarePoint’s approved colour system (`#00749c`, `#003b4f`, `#00b2d4`, `#f7f9fa`, `#2e2e2e`, `#57626c` secondary text for WCAG AA contrast) with zero new dependencies, zero static pill clutter, zero `dangerouslySetInnerHTML`, and strict draft/private media isolation.

- **All 10 P2.79 research drafts remain strictly `draft` (`0` published).** None were published automatically.
- **Honest Storage Status & Real-World Ephemeral Reset Observation:** Because `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are currently **unset**, Blog CMS storage remains **development-only local file storage** (`server/.cache/`). Notably, during a container restart between `2026-12-28 22:31 PST` and `2026-12-29 06:18 PST`, the ephemeral `server/.cache/` directory was reset to `0` posts/`0` blobs while all repository source files (`server/admin/researchDrafts/*.ts`, `scripts/seed-research-drafts-p279.mjs`, `src/assets/images/blog_wp_*.jpg`) remained intact. The 10 drafts and 10 private images were cleanly re-seeded **strictly as `draft`** via `npx tsx scripts/seed-research-drafts-p279.mjs`, empirically reinforcing that Supabase durable persistence must be configured before production launch.

---

## 2. Implemented Design & Navigation Improvements

### Public Blog Hub (`/blog/` — `src/components/blog/BlogIndexView.tsx`)
1. **Editorial Hero:** Clean breadcrumb (`Home / Blog`), asymmetric 12-column layout with crisp `<h1>`, refined UK agency introduction (removed developer-facing “Published from Markdown” copy), unboxed live summary (`published guides · topics · Updated date`), primary jump CTA (`Browse all guides`), quiet RSS feed link (`/rss.xml`), and optimised `aspect-[16/10]` AVIF/WebP studio visual.
2. **Featured Lead Guide:** Prominent full-width `lg:grid-cols-12` asymmetric lead article card highlighting the newest eligible published article (shown unfiltered on page 1), including category, date, reading time, excerpt, key takeaway peek (`summaryAnswer`), author, and direct `Read guide` link.
3. **Content Discovery Toolbar:**
   - Accessible live search across **title, excerpt, description, summary answer, category, tags, author, and full article body blocks** (headings, paragraphs, lists, blockquotes, tables, image alts).
   - Clear sort control (`Newest first` / `Oldest first`).
   - Responsive category navigation tabs with real `tabular-nums` article counts (`All Guides` + sorted published categories).
   - Dynamic topic `#tag` filter row rendered **only** when published posts carry tags (zero invented or empty rows).
   - Clear active-filter indicators with individual dismiss buttons and a single `Reset filters` / `Back to all guides` action.
   - Shareable URL query parameter sync (`?q=&category=&tag=&sort=&page=`) via `window.history.replaceState` **while keeping `<link rel="canonical" href="https://wpcarepoint.co.uk/blog/" />` locked to clean `/blog/`**.
4. **Article Grid & Accessible Pagination:** Balanced 1/2/3-column responsive grid (`aspect-[16/10]` imagery via shared `BlogCardMedia`, unboxed `Category · Date` metadata, readable `<h3>` title, `line-clamp-3` excerpt, reading time, and `Read guide` link). Accessible `<nav aria-label="Blog pagination">` paginates 6 regular cards per page on the unfiltered view (9 when filtering) with `>= 44px` touch targets.
5. **Two Clean Empty States:** Dedicated zero-results filter state with one-click reset, plus a professional zero-published-articles state that **never** exposes drafts or placeholder posts.
6. **Resource Pillars & Contextual Conversion CTA:** 3 unboxed hairline editorial pillars connecting blog topics directly to WPCarePoint’s canonical service pages, followed by a `<CtaSection />` linking to `/book-appointment/` and `wpcarepoint@gmail.com`.

### Shared Media Component (`src/components/blog/BlogCardMedia.tsx`)
- Renders validated same-origin or `https://` CMS featured images (`isSafeBlogImageUrl`, `referrerPolicy="no-referrer"`, `loading="lazy"` below the fold) with automatic `onError` fallback to WPCarePoint’s optimised AVIF/WebP `ResponsivePicture` studio assets (Zero-Broken-Image Policy).

### Individual Article Experience (`/blog/:slug/` — `src/components/blog/BlogPostView.tsx`)
- Clickable breadcrumb category link (`Home / Blog / Category` -> `/blog/?category=...`).
- Clean metadata row displaying author, **Published** date, **Updated** date (when `dateModified !== datePublished`), reading time, and accessible `Copy link` button (`aria-live="polite"`).
- Featured `aspect-[16/9]` image with descriptive alt text and fallback handling.
- Asymmetric 2-column desktop reading layout (`lg:col-span-8` reading column with comfortable `max-w-[72ch]` prose rhythm + `lg:col-span-4` sticky sidebar).
- Desktop sticky Table of Contents (`useScrollSpy` active section highlighting) + mobile/tablet collapsible `<details>` Table of Contents (`>= 2` H2 headings).
- `Quick Answer` box styled with crisp all-around `#00749c/35` hairline border (no thick left accent border).
- Clickable `#tag` topic links navigating directly to `/blog/?tag=...`.
- Dynamic **Related Published Articles** row (up to 3 unique published articles scored by companion link, shared category, related service, shared tags, and recency — strictly excluding the current post and all drafts).
- Contextual sidebar service CTA + `/book-appointment/` link + end-of-article `<CtaSection />`.

---

## 3. Dynamic Content Integration & Security Hardening

- **Shared Eligibility Helper (`src/lib/blogDiscovery.ts`):** `isPubliclyEligibleBlogPost()` enforces `status === 'published'` **and** rejects any future-dated (`scheduled`) `datePublished` using the `Europe/London` calendar date.
- **Applied Across Every Public Path:**
  - `server/admin/cmsPersistence/localDevRepository.ts` (`getPublishedPosts`)
  - `server/admin/cmsPersistence/supabaseRepository.ts` (`getPublishedPosts`)
  - `server/admin/workspaceStore.ts` (`getPublicCmsPayload`)
  - `src/lib/blogContent.ts` (`registerLiveBlogArticles`)
  - `src/context/SiteContentContext.tsx` (Firestore REST fallback + mapped missing `excerpt`, `tags`, `featuredImageUrl`, `featuredImageAlt`, `canonicalUrl`, `ogTitle`, `ogDescription` fields)
- **Async Repository Route Verification (`server.ts`):** Updated `isPublishedDynamicBlogRoute` / `isApprovedAppRoute` to query `await getBlogCmsRepository().getPublishedPosts()` (with safe synchronous fallback) and made the production catch-all handler `async`, so newly published CMS articles resolve HTTP `200` on direct requests in **both** local dev and future Supabase deployments while drafts stay HTTP `404`.
- **Faster Live Blog Sync (`SiteContentContext.tsx`):** Added `hasRefreshedCms` so direct landings on `/blog/` trigger `/api/cms/public` immediately once instead of waiting 3.2–4.5s for `requestIdleCallback`.
- **Custom Featured Image SEO (`src/utils/routeSeo.ts`):** Added optional `imageUrlOverride` and `imageAltOverride` so published CMS articles with uploaded featured images emit accurate `og:image`, `twitter:image`, and `ImageObject` JSON-LD.
- **No Public Draft Preview:** `/69admin/` authentication, `/api/admin/blog-media/*` protection (`401`), and public `/api/media/blog/*` blocking (`404`) are preserved unchanged.

---

## 4. Files Created & Updated

- **Created:**
  - `/src/lib/blogDiscovery.ts`
  - `/src/components/blog/BlogCardMedia.tsx`
  - `/server/admin/__tests__/blogHubP280.test.ts`
  - `/TASK_2_80_PUBLIC_BLOG_HUB_REDESIGN.md`
- **Updated:**
  - `/src/components/blog/BlogIndexView.tsx`
  - `/src/components/blog/BlogPostView.tsx`
  - `/src/lib/blogContent.ts`
  - `/src/utils/routeSeo.ts`
  - `/src/context/SiteContentContext.tsx`
  - `/src/App.tsx`
  - `/src/routeLoader.ts`
  - `/vite.config.ts`
  - `/server.ts`
  - `/server/admin/workspaceStore.ts`
  - `/server/admin/cmsPersistence/localDevRepository.ts`
  - `/server/admin/cmsPersistence/supabaseRepository.ts`

---

## 5. Verification Results

| Check | Result |
|---|---|
| `lint_applet` (`tsc --noEmit`) | **PASS** (0 errors) |
| `compile_applet` | **PASS** (`Build succeeded - the applet is compiled`) |
| `npm run build && npm run verify:build` | **PASS** (`1866` modules, `31` routes, sitemap/RSS parity, preserved noindex `404.html`, zero leaks; `BlogIndexView` `6.56 kB` gzip, `BlogPostView` `5.18 kB` gzip) |
| Automated unit & regression tests (`--test-concurrency=1`) | **PASS** (`49/49`: `4/4` new P2.80 tests + `3/3` P2.79 + `5/5` durable CMS + `6/6` Overview/CMS + `10/10` growthAnalytics + `10/10` account + `11/11` conversion) |
| Idempotent P2.79 draft re-seed & dry-run | **PASS** (`10` created as `draft`, re-run `--dry-run` `10/10` `skipped_existing`; 1 temp-test orphan metadata row cleaned -> `10` blobs / `10` private records) |
| Live HTTP & privacy probes (`http://127.0.0.1:3000`) | **PASS** (`/blog/`: `200`, built-in guide: `200`, `/services/`: `200`, draft route: `404`, unknown route: `404`, `/api/cms/public` `blogPosts`: `0`, `/sitemap.xml` draft hits: `0`, `/rss.xml` draft hits: `0`, public draft media GET: `404`, unauthenticated admin media GET: `401`) |
| Prerendered `dist/blog/index.html` check | **PASS** (`title`: `WordPress & WooCommerce Blog UK`, `canonical`: `https://wpcarepoint.co.uk/blog/`, updated editorial copy, `/rss.xml` linked) |
| Secret & XSS scan (`src/`) | **PASS** (zero `dangerouslySetInnerHTML`, zero `VITE_` service-role exposure; only plain-text env var reminder in `AdminOverviewTab.tsx:340`) |
| Headless browser visual QA | **PENDING (`NO_BROWSER_BIN`)** — no Chromium/Chrome/Playwright binary installed in container |

---

## 6. Remaining Limitations & Production Dependencies

1. **Development-only storage (`server/.cache/`):** Confirmed empirically to reset on ephemeral container restarts. Configure `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`, apply the durable Blog CMS SQL migration, create the private `blog-media` bucket, and migrate via `scripts/migrate-blog-cache.mjs` before production launch.
2. **Real-browser visual QA pending:** Review `/blog/`, search/category/tag/sort/pagination controls, mobile/tablet responsiveness, and an article page with Table of Contents & Related Guides in a real browser (`NO_BROWSER_BIN` in container).
3. **Manual draft publication:** All 10 P2.79 articles remain unpublished **`draft`** entries inside `/69admin/` → **Blog Management**. Publishing remains an explicit authenticated human action.
