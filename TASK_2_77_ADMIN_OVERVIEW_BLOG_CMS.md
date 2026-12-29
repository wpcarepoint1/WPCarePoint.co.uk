# WPCP-P2.77-V01 — Unified Admin Overview Command Centre & WordPress-Style Blog Management CMS

**Date:** 2026-12-28  
**Task ID:** `WPCP-P2.77-V01`  
**Stage:** Stage 2 ONLY (local implementation; no production deployment)  
**Next Valid Task ID:** `WPCP-P2.78-V01`  
**Governance Note:** `Tasks 1.1–2.76` and `Decisions #1–#75` preserved verbatim. **No `Decision #76` created.** `VER-17` remains `ON HOLD`. `Stage 3` remains `NOT READY / NOT AUTHORISED`.

---

## 1. Summary of Changes

1. **Overview Command Centre (`GET /api/admin/overview` + `/src/components/admin/AdminOverviewTab.tsx`):**
   - Replaced the previous overview layout with an evidence-based, zero-PII Website Report & Operations Command Centre organised across Sections A–G:
     - **A. Website Performance Summary:** Period selector (`today`, `7d`, `30d`, `90d`, `all`), website visits (distinguishing recorded telemetry vs `Unavailable`), deduplicated published blog posts (built-in + CMS), service pages (`12`: hub + 11 service pages), unique enquiries, consultation bookings, CareBot enquiries, and lead-to-customer conversion rate.
     - **B. Leads & Business Activity:** Reuses the existing `growthAnalyticsEngine.ts` payload (`BiTrendChart`, `BiHorizontalBarChart`) directly with zero duplicate calculations and zero PII.
     - **C. SEO & Search Visibility:** Displays real Google Search Console connection status and metrics/top queries *only* when connected (explicit setup notice when unconfigured), canonical/sitemap route counts, SEO overrides/warnings, and discovery file checks (`sitemap.xml`, `rss.xml`, `robots.txt`, `llms.txt`, `llms-full.txt`).
     - **D. Content & Blog Overview:** Published, built-in, custom, draft, archived, and uploaded media counts, recently updated posts, and factual editorial/SEO attention items linking directly to Blog Management.
     - **E. Website Health & Operations:** App version, environment, Express backend, local storage, AI provider, Search Console, discovery assets, and scheduled-publishing status plus missing optional integrations.
     - **F. Quick Actions:** Create Blog Post (opens directly into editor), Manage All Blogs, View Website, View Services, View Enquiries, Consultations, SEO Workspace, Business Intelligence, and System Settings.
     - **G. Recent Activity:** Chronological audit log stream with server-side redaction removing emails, phone numbers, and CRM/booking personal names.

2. **WordPress-Style Blog Management CMS (`server/admin/workspaceStore.ts`, `server/admin/blogCatalog.ts`, `server/admin/blogMediaStore.ts`, `src/components/admin/AdminGuidesTab.tsx`):**
   - Renamed the sidebar entry to **Blog Management** while keeping internal tab id `guides` and AI Advisor draft handoff compatible.
   - Added full REST endpoints behind `requireAdminPasswordSession` + `Cache-Control: no-store`:
     - `GET /api/admin/blog-posts` (filtered, searchable, sortable, paginated list across `all`, `published`, `draft`, `archived`)
     - `GET /api/admin/blog-posts/:id` (single post lookup including drafts for preview/editing)
     - `POST /api/admin/blog-posts` & `PUT /api/admin/blog-posts/:id` (create/update with slug uniqueness `409` and optimistic concurrency `expectedUpdatedAt` `409`)
     - `PATCH /api/admin/blog-posts/:id/status` (publish, unpublish/revert to draft, archive)
     - `DELETE /api/admin/blog-posts/:id` (remove custom post or revert built-in override)
     - `GET /api/admin/blog-media` & `POST /api/admin/blog-media` (dedicated `3mb` JSON limit route for validated PNG/JPEG/WebP/AVIF raster uploads up to 2 MB, magic-byte verified, SVG rejected, confined with `path.sep` traversal checks)
     - `GET /api/media/blog/:filename` (safe public serving with regex filename validation and `X-Content-Type-Options: nosniff`)
   - Upgraded the post editor into a responsive 2-column WordPress-style canvas + inspector sidebar with:
     - Safe Markdown toolbar (`H2`, `H3`, `Bold`, `Italic`, `Bullet List`, `Numbered List`, `Quote`, `Code`, `Link`, `Image`, `Table`), auto reading time, live slug collision detection, excerpt & Quick Answer box
     - Safe React-rendered Preview tab (zero `dangerouslySetInnerHTML`)
     - Featured image selector (built-in `STUDIO_IMAGES` library, validated raster upload, or safe URL) + alt text warning
     - Category, Tags, Author, Publish/Modified dates, SEO Title (`char/60`), Meta Description (`char/155`), Canonical URL override, OG Title/Description, Related Service link, and live SERP snippet preview
     - Debounced draft autosave (existing drafts only — never auto-publishes), `sessionStorage` interrupted-edit recovery banner, HTTP `409` conflict resolution UI, pre-publish validation checklist, Markdown `.md` export, and inline destructive confirmations (no `window.confirm`/`window.alert`)

3. **Public Blog & Dynamic SEO Feed Integration (`src/lib/markdownParser.ts`, `src/lib/blogContent.ts`, `src/components/blog/BlogIndexView.tsx`, `src/components/blog/BlogPostView.tsx`, `server/admin/feedBuilder.ts`, `server.ts`, `vite.config.ts`, `src/utils/routeSeo.ts`):**
   - Preserved all 12 built-in `content/blog/*.md` guides and existing URLs.
   - Added safe `image` Markdown blocks, inline `*italic*`, `tags`, `excerpt`, `featuredImageUrl`/`featuredImageAlt`, `canonicalUrl` override, and `ogTitle`/`ogDescription` support across SPA views, `Article` JSON-LD, and Vite prerendering.
   - Added dynamic `GET /sitemap.xml` and `GET /rss.xml` Express routes merging only `status === 'published'` custom CMS posts and strictly excluding drafts and archived posts.

---

## 2. Persistence & Scheduling Disclosure (Honest Architecture Notes)

- **Authentication:** Preserved existing password-only Bearer session authentication (`server/auth/adminPasswordAuth.ts`). No Google login or Firebase Auth was added for `/69admin/`.
- **Persistence:** Admin workspace records and uploaded blog media persist to local server files under `server/.cache/` (`admin-workspace.json` and `blog-media/`) using atomic writes (`0o600`). This persists across requests on the running Node.js/Express server, **not** on static hosts (GitHub Pages) and **not** safely across ephemeral container redeploys unless backed by a persistent database or mounted volume.
- **Scheduled Publishing:** Not enabled in Stage 2 because no persistent background job scheduler exists. Both the Overview Health table and Blog Management CMS state this explicitly.

---

## 3. Security Verification

- Server-side password-session checks protect all `/api/admin/overview`, `/api/admin/blog-posts*`, and `/api/admin/blog-media` routes (`Cache-Control: no-store`).
- Markdown sanitization (`sanitizeBlogMarkdown`) strips executable HTML tags (`<script>`, `<iframe>`, `<svg>`, `<object>`, `<embed>`, etc.), inline `on*=` attributes, and `javascript:`/`vbscript:`/`data:` URIs. Zero `dangerouslySetInnerHTML` used in preview or public blog rendering.
- `isSafeBlogImageUrl` and `isSafeCanonicalUrl` restrict URLs to single-leading-slash relative paths or valid `https://` URLs.
- Image uploads enforce a 2 MB limit, allow only PNG/JPEG/WebP/AVIF, verify file magic bytes, reject SVG uploads, generate random filenames, and validate `path.sep` confinement.
- Overview Command Centre API and activity feed redact personal identifiers (emails, phone numbers, client names on CRM/booking events).
- Draft and archived posts are excluded from `GET /api/cms/public`, dynamic `/sitemap.xml`, and `/rss.xml`.

---

## 4. Verification Results

- `node --test --experimental-strip-types server/advisor/__tests__/growthAnalytics.test.ts server/admin/__tests__/overviewBlogCms.test.ts`: **PASS** (`7/7` test entries including all `10/10` growth analytics assertion groups and `6/6` new Overview/CMS/security/XSS/media/feed tests)
- `npx tsx --test src/features/account/__tests__/account.test.ts src/lib/__tests__/conversion.test.ts`: **PASS** (`10/10` account + `11/11` conversion tests; `37/37` total across all suites)
- `npm run lint` (`tsc --noEmit`): **PASS** (`0` errors)
- `compile_applet` & `npm run build && verify-build-artifacts.mjs`: **PASS** (`31` routes, preserved noindex `dist/404.html`, safe `dist/.htaccess`, `31`-URL sitemap parity, zero staging/internal leaks)
- `dangerouslySetInnerHTML` scan across `AdminGuidesTab.tsx`, `AdminOverviewTab.tsx`, `BlogPostView.tsx`, and `BlogIndexView.tsx`: **0 hits**
- Visual QA: **No headless browser binary (`NO_BROWSER_BIN`)** in this container; visual layout/responsive verification in a real browser remains recommended before any future deployment.
