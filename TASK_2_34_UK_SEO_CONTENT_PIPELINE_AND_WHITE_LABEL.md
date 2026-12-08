# Task 2.34 — UK SEO Title/Meta Optimisation, Markdown Blog/RSS Pipeline & White-Label Partner Page

**Prompt ID:** `WPCP-P2.34-V01`  
**Execution Date:** `2026-12-08`  
**Stage / Release:** Stage 2 — Design & Development (`Release 1`)  
**Previous Task:** `WPCP-P2.33-V01` (`Task 2.33` — `PARTIALLY COMPLETE / BLOCKED ON LIVE FIREBASE CONSOLE CONFIGURATION`)  
**Owner Decisions Preserved:** `Decisions #1–#75` verbatim *(**No `Decision #76` created** — not authorised)*  
**Status:** **`COMPLETED LOCALLY (20 CANONICAL ROUTES + RSS FEED VERIFIED; STAGE 3 NOT READY / NOT AUTHORISED)`**  
**Deployment Status:** **`NOT PERFORMED`** *(Local build verified only; `/firestore.rules` untouched; GA4/analytics remain OFF)*

---

## 1. Objective & Governance Scope

Following the owner's UK SEO audit guide and `"do all"` directive (`2026-12-08`), Task 2.34 implements all **code-safe, verifiable** on-page SEO, content-pipeline, and agency-partner improvements while strictly respecting locked `Decisions #1–#75` and anti-fabrication rules:

- **Zero fabricated data:** No invented UK `020` VoIP phone number (`Decision #54` email-only), unapproved `£` prices/SLAs (`Decision #5`/`#13`), fake client case studies, reviews, or city doorway pages (`Decision #6`/`#58`), or unverified social `sameAs` URLs.
- **Zero tracking scripts:** GA4 / analytics remain strictly OFF pending `VER-04`–`VER-06` legal closure (`Decision #54`).
- **Zero Firebase rules or production changes:** `/firestore.rules` and live Firebase project `wpcarepoint-1752875887024` remain untouched (note: safe live re-probe on `2026-12-08` confirmed `PASSWORD_LOGIN_DISABLED` and missing `wpcarepoint.co.uk` / `www.wpcarepoint.co.uk` in `authorizedDomains` remain unchanged from Task `2.33`).
- **Zero new npm dependencies:** Pure TypeScript Markdown frontmatter/block/inline parser shared between React browser views and Vite static prerendering, using safe React tokens (zero `dangerouslySetInnerHTML`).

---

## 2. Summary of Implemented Changes

### A. Keyword-First `en-GB` Title (≤ 60 chars) & Meta Description (≤ 155 chars) Optimisation
- Optimised all `16` existing routes across `/index.html`, `/src/utils/routeSeo.ts`, `/src/data/dedicatedServicePagesData.ts`, `/src/data/supportingServicePagesData.ts`, `/src/data/servicesHubData.ts`, `/src/data/aboutPageData.ts`, `/src/data/contactPageData.ts`, and `/src/data/siteMapPageData.ts`.
- Homepage `<title>` updated to include primary UK commercial keywords (`WordPress & WooCommerce Development Agency UK`, `45` chars; meta description `146` chars).
- Added verified `sameAs: ["https://www.fiverr.com/hdhiren"]` (`Decision #64`) to homepage `ProfessionalService` JSON-LD (`/index.html` and `/src/utils/routeSeo.ts`).
- Added RSS autodiscovery `<link rel="alternate" type="application/rss+xml" ... />` in `/index.html` (and ensured `buildNotFoundPrerenderHtml` in `/vite.config.ts` strips all `<link rel="alternate" ... />` tags from `dist/404.html`).

### B. Zero-Dependency Markdown Blog & RSS 2.0 Pipeline (`/blog/`, `/blog/<slug>/`, `/rss.xml`)
- Added `/content/blog/wordpress-maintenance-checklist-uk.md` (`datePublished: 2026-12-08`, `metaTitle: UK WordPress Maintenance Checklist`).
- Added `/content/blog/woocommerce-core-web-vitals-guide-uk.md` (`datePublished: 2026-12-08`, `metaTitle: WooCommerce Core Web Vitals Guide UK`).
- Created `/src/lib/markdownParser.ts` (shared pure-TS frontmatter, block, inline tokeniser, and UK date formatter).
- Created `/src/lib/blogContent.ts` (`import.meta.glob` loader, `BLOG_POSTS`, `BLOG_INDEX_SEO`, `getBlogPostByPath`, `isKnownBlogPostPath`).
- Created `/src/components/blog/BlogIndexView.tsx` (`/blog/` UI + `Blog` & `BreadcrumbList` JSON-LD) and `/src/components/blog/BlogPostView.tsx` (`/blog/<slug>/` UI with table of contents, safe inline React token rendering, and `Article` & `BreadcrumbList` JSON-LD).
- Emitted RSS 2.0 feed at `/dist/rss.xml` synced identically with `/public/rss.xml`.

### C. Dedicated White-Label UK Agency Partner Page (`/white-label-wordpress-support-uk/`)
- Created `/src/data/whiteLabelPageData.ts` (`6` agency pillars, `3–9` / `10–24` / `25+` site volume ladder with `"Enquire for Partner Pricing"` per locked `Decisions #5` & `#13`, NDA & no-poach checklist, `5` agency FAQs).
- Created `/src/components/white-label/WhiteLabelPageView.tsx` (plain semantic HTML `<table>`, `FaqAccordion`, `CtaSection`, and `Service` + `FAQPage` + `BreadcrumbList` JSON-LD).

### D. Routing, Navigation, Static Prerendering & Sitemap Parity (`16` → `20` Canonical Routes)
- Updated `/src/routeLoader.ts` and `/src/App.tsx` with dynamic route bundles for `'white-label'`, `'blog-index'`, and `'blog-post'`.
- Updated `/src/components/layout/SiteFooter.tsx` with subtle footer links to `/white-label-wordpress-support-uk/` and `/blog/`.
- Updated `/src/data/siteMapPageData.ts` to list all `20` canonical public routes (`+sitemap-guides` category).
- Updated `/server.ts` `APPROVED_CANONICAL_PATHS` (`20` routes).
- Updated `/vite.config.ts` to prerender `dist/white-label-wordpress-support-uk/index.html`, `dist/blog/index.html`, `dist/blog/<slug>/index.html`, `dist/rss.xml` (synced to `public/rss.xml`), and `dist/sitemap.xml` (synced to `public/sitemap.xml`) with **per-URL `lastmod`** values (`2026-12-08` for updated core/service routes and exact `post.dateModified` for blog posts).
- Expanded `/scripts/verify-build-artifacts.mjs` to validate all `20` canonical routes, decoded `<title>` ≤ `60` chars, decoded `<meta name="description">` ≤ `155` chars, unique titles/descriptions, single valid JSON-LD block per route, preserved noindex `dist/404.html`, `20`-URL `sitemap.xml` parity, and RSS 2.0 `rss.xml` parity.

---

## 3. Verification Results (`2026-12-08`)

| Check | Command / Tool | Result |
|---|---|---|
| Production build & static prerendering | `compile_applet` (`vite build`) | **`PASS`** |
| TypeScript static type check | `lint_applet` (`tsc --noEmit`) | **`PASS`** (`0` errors) |
| Build artifact, title/meta length, sitemap & RSS parity | `node scripts/verify-build-artifacts.mjs` | **`PASS`** (`20` routes, all `<title>` ≤ 60 chars, all `<meta name="description">` ≤ 155 chars, preserved noindex `dist/404.html`, `20`-URL `sitemap.xml` parity, `rss.xml` parity, `0` leaks) |
| Live Firebase Auth re-probe (carried from Task `2.33`) | Safe read-only REST check (`wpcarepoint-1752875887024`) | **`BLOCKED`** (`PASSWORD_LOGIN_DISABLED`; `wpcarepoint.co.uk` & `www.wpcarepoint.co.uk` still absent from `authorizedDomains`) |
| Production deployment / Firestore rules deploy | — | **`NOT PERFORMED`** |

---

## 4. Remaining Owner Real-World Inputs & External Blockers (Not Fabricated)

1. **UK Business Phone Number (`020` VoIP):** Not added (`Decision #54` keeps email-only `contact@wpcarepoint.co.uk` until owner approves a verified number).
2. **Published `£` Care Plan & White-Label Pricing / SLAs:** Requires owner approval before replacing `"Enquire for Pricing"` / `"Enquire for Partner Pricing"` (`Decisions #5` & `#13`).
3. **Real Case Studies, Screenshots & Named Reviews:** Requires genuine client-approved evidence (`Decisions #6` & `#58`).
4. **Additional `sameAs` Social/Directory URLs:** Only verified `https://www.fiverr.com/hdhiren` added (`Decision #64`); LinkedIn/GitHub/X/Clutch/GBP links pending real live URLs.
5. **Off-Site Profiles & Authority:** Google Business Profile, Clutch, DesignRush, UK directories, and outreach cannot be executed from code.
6. **Legal / Hosting / Email / Firebase Gates:** `VER-04`–`VER-06` (Legal/GDPR/GA4), `VER-18` (Hostinger), `VER-17` (`ON HOLD` per `#72`), and Firebase Console save on `wpcarepoint-1752875887024` (Email/Password + production `authorizedDomains`).
