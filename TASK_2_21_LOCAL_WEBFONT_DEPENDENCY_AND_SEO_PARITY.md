# WPCP-P2.21-V01: Local Webfont Self-Hosting, Dependency Hygiene & Pre-Release SEO/Sitemap Parity Verification

---

## 1. Prompt ID and Version

- **Prompt ID:** `WPCP-P2.21-V01`
- **Project:** WPCarePoint.co.uk Website Rebuild
- **Stage & Task:** Stage 2 — Design & Development | Task 2.21: Local Webfont Self-Hosting, Dependency Hygiene & Pre-Release SEO/Sitemap Parity Verification
- **Prompt Version:** `V01`
- **Date:** `2026-12-02`
- **Execution Mode:** Local Repository Development & Verification *(Stage 3 / Production Deployment: `STRICTLY PROHIBITED`)*

---

## 2. Previous Task Reference

- **Previous Task:** `WPCP-P2.20.2 (V02)` — Email Issue Deferral & Website Rebuild Continuation Assessment (`/TASK_2_20_2_EMAIL_DEFERRAL_AND_WEBSITE_CONTINUATION.md`, **`Decision #72`**).
- **Governance Link:** Executed the independent, dependency-free Stage 2 local hardening track identified in `WPCP-P2.20.2 (V02)` Section 6C (`Proposed WPCP-P2.21-V01`) without disturbing `VER-17` (`ON HOLD`), `VER-04`–`VER-06`, `VER-18`, protected DNS records, or production settings.

---

## 3. Documents Reviewed

Inspected directly in this workspace prior to and during execution:
1. `/PROJECT_STATUS.md` (`Decisions #1–#72`, `VER-01`–`VER-20`, Risks `#1–#7`, Section 6–7)
2. `/PROMPT_REGISTER.md` (Part A Governance Standard, Part B Master Prompt Register, Part C Change History)
3. `/TASK_2_20_2_EMAIL_DEFERRAL_AND_WEBSITE_CONTINUATION.md` (`WPCP-P2.20.2 V02` deferral governance & independent continuation track)
4. `/TASK_2_20_EVIDENCE_CLOSURE_AND_MIGRATION_PREP.md` (`P2.20` consolidated `VER-01`–`VER-20` & migration prep audit)
5. `/TASK_2_19_COMPONENT_INTEGRATION_AND_QA_REPORT.md` (and prior `P2.1`–`P2.18` / `TASK_1_6_FINAL_SITEMAP_ARCHITECTURE.md` baseline architecture & SEO documentation)
6. `/package.json` & `/bun.lock` *(noting `/package-lock.json` does not exist in this repository)*
7. `/index.html` & `/src/index.css`
8. `/src/utils/routeSeo.ts`, `/vite.config.ts`, `/server.ts`, `/src/App.tsx`
9. `/public/sitemap.xml` & `/public/robots.txt`
10. `/.github/workflows/deploy.yml`
11. `/scripts/verify-build-artifacts.mjs` & `/scripts/qa-local-server.mjs`

Historical Decisions **`#1–#72`** were reviewed and preserved **verbatim**.

---

## 4. Repository Inspection Results

1. **Lockfile Discrepancy Documented:** Prompt Section 2 & Section 4 reference `package-lock.json`, whereas the actual repository uses **`/bun.lock`** (Bun lockfile, exit-0 managed) and contains **no `/package-lock.json`**. Both `bun remove` / `bun install --frozen-lockfile` and read-only `npm ls --depth=0` were used cleanly without creating conflicting lockfiles.
2. **External Webfont Source Inspected (`/index.html` prior lines `57–70`):** Confirmed active external stylesheet & `preconnect` tags pointing to `https://fonts.googleapis.com` and `https://fonts.gstatic.com` (`4` external network requests per initial page load in pre-change Playwright baseline). No local `.woff2` assets existed in `/src/assets/fonts/` prior to Task `2.21`.
3. **Unused Dependency Confirmed (`/package.json`):** Confirmed `"@google/genai": "^2.4.0"` (`@google/genai@2.32.0` in `/bun.lock`) had zero references across `src/`, `server.ts`, `scripts/`, `vite.config.ts`, `index.html`, or `.github/workflows/deploy.yml`.
4. **Repository Git State & Workflow:** Sandbox workspace has no local `.git` directory (`NO_GIT_DIR`), `/.github/workflows/deploy.yml` runs `npm install && npm run lint && npm run build` + `npm run verify:build` on `push: main` / `workflow_dispatch` (`#62`), and `public/assets/aistudio/` contains `6` untouched AI Studio attachment PNGs (`511K`).
5. **Visual Assets Baseline Discrepancy Clarification:** Historical docs note `1.3M` in `src/assets/images/` from Task `2.7`, whereas current `dist/src/assets/images/` contains the `6` Task `2.16` studio `.jpg`s (`4.5M`). Left completely untouched per scope.

---

## 5. Webfont Audit Findings

1. **Google Fonts Stylesheet Imports:** `/index.html` previously imported `DM Sans` (`ital,opsz,wght@0,9..40,400..700;1,9..40,400..700`), `JetBrains Mono` (`400;500`), and `Plus Jakarta Sans` (`500;600;700`) via `https://fonts.googleapis.com/css2?...` plus `<link rel="preconnect">` to `https://fonts.googleapis.com` and `https://fonts.gstatic.com` and a `<noscript>` duplicate `<link>`.
2. **External Requests Before Change:** Playwright baseline on `/` and `/contact/` measured **`4` external requests per page load** (`1` CSS from `fonts.googleapis.com` + `3` WOFF2 binary transfers from `fonts.gstatic.com`).
3. **Unicode Character & Subset Coverage Audit:** Full glyph scan across `src/**/*.{ts,tsx}` and `dist/**/*.html` confirmed strictly `en-GB` ASCII plus only `8` non-ASCII typography characters (`£ U+00A3`, `© U+00A9`, `· U+00B7`, `– U+2013`, `— U+2014`, `’ U+2019`, `• U+2022`, `→ U+2192`). All `100%` of characters sit within the standard Google Fonts `latin` `unicode-range` (`U+0000-00FF, U+0131, U+0152-0153, ..., U+2000-206F, ...`), making unused `latin-ext`, `cyrillic`, or `vietnamese` subsets unnecessary.
4. **CSS & Font Family Audit:** `/src/index.css` already maintained metric-tuned system fallback faces (`"DM Sans Fallback"`, `"Jakarta Sans Fallback"`, `"Mono Fallback"`) mapped cleanly via `--font-sans`, `--font-display`, and `--font-mono` `@theme` tokens across all `16` Release 1 routes.
5. **Bundle Emission Check:** Inspected `/vite.config.ts` `closeBundle()` (`fs.cpSync(src/assets, dist/src/assets)`) and identified that copying all of `src/assets` would have emitted duplicate unhashed `.woff2` copies under `dist/src/assets/fonts/` alongside Vite-hashed `/assets/*.woff2` assets unless scoped specifically to `src/assets/images`.

---

## 6. Webfont Implementation Details

1. **Official `latin` Variable WOFF2 Assets Downloaded (`/src/assets/fonts/`):**
   Retrieved the exact official variable `latin` `WOFF2` files declared by `/index.html`'s Google Fonts stylesheet (`0` font substitutions; `0` third-party `@fontsource*` npm packages added; verified `Web Open Font Format (Version 2)` binary headers):
   - `/src/assets/fonts/dm-sans-latin.woff2` (`36,932` bytes / `37K`) -> emitted as `/assets/dm-sans-latin-Xz1IZZA0.woff2` (`36.93 kB`)
   - `/src/assets/fonts/plus-jakarta-sans-latin.woff2` (`27,348` bytes / `27K`) -> emitted as `/assets/plus-jakarta-sans-latin-eXO_dkmS.woff2` (`27.34 kB`)
   - `/src/assets/fonts/jetbrains-mono-latin.woff2` (`31,432` bytes / `31K`) -> emitted as `/assets/jetbrains-mono-latin-6fWv1k7M.woff2` (`31.43 kB`)
   - **Total source font assets:** **`95,712` bytes (`95K`)** across `3` files.
2. **Local `@font-face` Rules (`/src/index.css`, lines `4–29`):**
   Added `@font-face` declarations for `"DM Sans"` (`font-weight: 400 700`), `"Plus Jakarta Sans"` (`font-weight: 500 700`), and `"JetBrains Mono"` (`font-weight: 400 500`) with `font-style: normal`, `font-display: swap`, `url("./assets/fonts/*.woff2") format("woff2")`, and exact Google Fonts `latin` `unicode-range` immediately above the preserved `"DM Sans Fallback"`, `"Jakarta Sans Fallback"`, and `"Mono Fallback"` definitions.
3. **External Requests Removed (`/index.html`):**
   Removed all `fonts.googleapis.com` and `fonts.gstatic.com` `preconnect`, stylesheet, and `<noscript>` tags from `/index.html`.
4. **Duplicate Emission Prevention (`/vite.config.ts`, lines `960–964`):**
   Narrowed `closeBundle()` copying from `src/assets` -> `src/assets/images`, guaranteeing each `.woff2` file appears once in `dist/assets/` with content hashes and `dist/src/assets/fonts/` is absent.
5. **Variable Weight Axis Preservation Check (`font-synthesis-weight: none;`):**
   Playwright Chromium (`1280×800`, after `document.fonts.ready`) verified genuine OpenType variable weight rendering on `"WordPress Maintenance Services RH1 4HW"` (`32px`):
   - `DM Sans`: `400 -> 634px`, `500 -> 646px`, `600 -> 660px`, `700 -> 674px`
   - `Plus Jakarta Sans`: `500 -> 657px`, `600 -> 664px`, `700 -> 668px`
   - `JetBrains Mono`: `400 -> 722px`, `500 -> 722px` (expected fixed monospace advance; loaded as `'JetBrains Mono(400 500)'` in `document.fonts`).

---

## 7. Dependency Investigation and Decision

- **Target Dependency:** `@google/genai` (previously `"@google/genai": "^2.4.0"` in `/package.json`, resolved `@google/genai@2.32.0` in `/bun.lock`).
- **Investigation Findings:**
  - Repository-wide search across `src/`, `server.ts`, `scripts/`, `vite.config.ts`, `index.html`, and `.github/workflows/deploy.yml` confirmed **zero imports, API calls, or build dependencies** on `@google/genai`. (Only historical markdown status notes mentioned the package as unused.)
  - Inspected `/package.json`, `/bun.lock` (noting `/package-lock.json` is not used in this repo), `server.ts`, and Vite/Express build configuration; verified no server or client functionality requires Gemini AI SDKs.
- **Decision & Action Taken:** **Safely Removed.** Executed `bun remove @google/genai` (reducing `/package.json` from `18` to `17` direct + dev packages: `8` `dependencies`, `9` `devDependencies`), verified lockfile consistency via `bun install --frozen-lockfile` (`Checked 137 installs across 250 packages (no changes)`, exit `0`), and verified Node dependency tree resolution via read-only `npm ls --depth=0` (`exit 0`, zero missing or conflicting peers). Post-removal grep returned `0` `@google/genai` references across code, config, manifest, and lockfile.

---

## 8. SEO Metadata Audit Results

Inspected all **`16` prerendered static HTML outputs** in `dist/` and runtime `src/utils/routeSeo.ts`:
- **SEO `<title>`:** `16/16` present, non-empty, and **unique** (`0` duplicates).
- **Meta `<meta name="description">`:** `16/16` present (`140–201` chars), descriptive, and **unique** (`0` duplicates).
- **Canonical URLs (`<link rel="canonical">`):** `16/16` exact self-referencing `https://wpcarepoint.co.uk/...` trailing-slash URLs (`0` missing or mismatched).
- **Hreflang & OG Parity:** `16/16` matching `en-gb`/`en-GB` `hreflang`, `x-default` (`/`), `og:url`, `og:title`, `og:description`, and `twitter:*` cards.
- **Robots Meta Directives:** `16/16` `index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1` (`0` unintended `noindex` tags).
- **`<h1>` Heading Count:** `16/16` strictly single visible `<h1>` per route.
- **Structured Data (`<script id="wpc-route-jsonld" type="application/ld+json">`):** `16/16` strictly single valid JSON-LD graph block per route (`WebSite`/`ProfessionalService`, `CollectionPage`, `AboutPage`, `ContactPage`, `Service`, `BreadcrumbList`, `FAQPage`).
- **Build Guard Hardening (`/scripts/verify-build-artifacts.mjs`):** Added permanent assertions failing builds on duplicate `<title>`, duplicate `<meta name="description">`, any `fonts.googleapis.com` / `fonts.gstatic.com` string in `dist/`, missing `dist/assets/*-latin-*.woff2`, or duplicate `dist/src/assets/fonts/`.

---

## 9. Sitemap Parity Results

- **Approved Route Count vs Sitemap `<loc>` Count:** `16/16` exact match (`100%` trailing-slash canonical `https://wpcarepoint.co.uk/...` URLs).
- **Discrepancy Fixed:** Both `/vite.config.ts` (`buildCanonicalSitemapXml()` line `849`) and `/public/sitemap.xml` previously held `<lastmod>2026-11-27</lastmod>`. Updated both identically to `<lastmod>2026-12-02</lastmod>`.
- **Parity Verification (`public/sitemap.xml` vs `dist/sitemap.xml`):** Byte-for-byte identical (`publicSitemap === distSitemap` = `true`), valid XML (`urlset` `0.9`), zero duplicate entries, zero staging/development URLs, zero `404` or unpublished Legal (`/privacy-policy/`, `/cookie-policy/`, `/terms-and-conditions/`) / Wave 2 (`/wordpress-projects-portfolio`, `/blog/*`) URLs.
- **Related Discovery Files:** `/public/robots.txt` declares `Sitemap: https://wpcarepoint.co.uk/sitemap.xml` with `Allow: /` cleanly without modification.

---

## 10. Route-by-Route Verification Summary (`16` Release 1 Routes + `404`)

| # | Route | HTTP / File | Unique `<title>` & `<meta description>` | Canonical, `hreflang` & `og:url` | `robots` & `H1` | JSON-LD Types | External Fonts / `.woff2` Check |
|---|---|---|---|---|---|---|---|
| `1` | `/` | `200` / `dist/index.html` | `66` ch / `175` ch (Unique) | `https://wpcarepoint.co.uk/` | `index, follow...` / `1` | `WebSite`, `ProfessionalService` | `0` ext / `3` local `.woff2` `200` |
| `2` | `/services/` | `200` / `dist/services/index.html` | `69` ch / `188` ch (Unique) | `https://wpcarepoint.co.uk/services/` | `index, follow...` / `1` | `CollectionPage`, `BreadcrumbList`, `FAQPage` | `0` ext / local `.woff2` `200` |
| `3` | `/about/` | `200` / `dist/about/index.html` | `65` ch / `180` ch (Unique) | `https://wpcarepoint.co.uk/about/` | `index, follow...` / `1` | `AboutPage`, `BreadcrumbList` | `0` ext / local `.woff2` `200` |
| `4` | `/contact/` | `200` / `dist/contact/index.html` | `66` ch / `140` ch (Unique) | `https://wpcarepoint.co.uk/contact/` | `index, follow...` / `1` | `ContactPage`, `BreadcrumbList`, `FAQPage` | `0` ext / local `.woff2` `200` |
| `5` | `/site-map/` | `200` / `dist/site-map/index.html` | `66` ch / `161` ch (Unique) | `https://wpcarepoint.co.uk/site-map/` | `index, follow...` / `1` | `CollectionPage`, `BreadcrumbList` | `0` ext / local `.woff2` `200` |
| `6` | `/wordpress-speed-optimisation/` | `200` / prerendered | `81` ch / `180` ch (Unique) | Exact match | `index, follow...` / `1` | `Service`, `BreadcrumbList`, `FAQPage` | `0` ext / local `.woff2` `200` |
| `7` | `/services/website-development/` | `200` / prerendered | `85` ch / `180` ch (Unique) | Exact match | `index, follow...` / `1` | `Service`, `BreadcrumbList`, `FAQPage` | `0` ext / local `.woff2` `200` |
| `8` | `/services/ecommerce-development/` | `200` / prerendered | `83` ch / `181` ch (Unique) | Exact match | `index, follow...` / `1` | `Service`, `BreadcrumbList`, `FAQPage` | `0` ext / local `.woff2` `200` |
| `9` | `/services/ai-business-automation/` | `200` / prerendered | `91` ch / `185` ch (Unique) | Exact match | `index, follow...` / `1` | `Service`, `BreadcrumbList`, `FAQPage` | `0` ext / local `.woff2` `200` |
| `10` | `/services/website-care-support/` | `200` / prerendered | `89` ch / `181` ch (Unique) | Exact match | `index, follow...` / `1` | `Service`, `BreadcrumbList`, `FAQPage` | `0` ext / local `.woff2` `200` |
| `11` | `/services/ai-search-optimisation/` | `200` / prerendered | `80` ch / `173` ch (Unique) | Exact match | `index, follow...` / `1` | `Service`, `BreadcrumbList`, `FAQPage` | `0` ext / local `.woff2` `200` |
| `12` | `/services/search-engine-optimisation/` | `200` / prerendered | `79` ch / `201` ch (Unique) | Exact match | `index, follow...` / `1` | `Service`, `BreadcrumbList`, `FAQPage` | `0` ext / local `.woff2` `200` |
| `13` | `/services/custom-web-solutions-integrations/` | `200` / prerendered | `79` ch / `179` ch (Unique) | Exact match | `index, follow...` / `1` | `Service`, `BreadcrumbList`, `FAQPage` | `0` ext / local `.woff2` `200` |
| `14` | `/services/ai-powered-website-development/` | `200` / prerendered | `78` ch / `185` ch (Unique) | Exact match | `index, follow...` / `1` | `Service`, `BreadcrumbList`, `FAQPage` | `0` ext / local `.woff2` `200` |
| `15` | `/services/branding-brand-identity/` | `200` / prerendered | `78` ch / `179` ch (Unique) | Exact match | `index, follow...` / `1` | `Service`, `BreadcrumbList`, `FAQPage` | `0` ext / local `.woff2` `200` |
| `16` | `/services/digital-marketing-online-growth/` | `200` / prerendered | `88` ch / `184` ch (Unique) | Exact match | `index, follow...` / `1` | `Service`, `BreadcrumbList`, `FAQPage` | `0` ext / local `.woff2` `200` |
| `404` | `/non-existent-route-qa/` *(+ 5 unknown)* | `404` / `dist/404.html` | `Page Not Found (404) \| WPCarePoint` | Stripped (`0` canonical / `hreflang` / `og:url`) | `noindex, nofollow` + `X-Robots-Tag` | WebPage 404 | `0` ext / `3` local `.woff2` `200` |

---

## 11. Internal Link and 404 Verification

1. **Hydrated Link Crawl Across All `16` Routes (`1440×900`):**
   - Audited **`877` rendered `<a>` elements** across header mega-menu, mobile drawer, breadcrumbs, service/hub/about cards, inline CTAs, and 4-group footer (`/site-map/` included).
   - **Broken or Unapproved Internal Routes:** **`0`**.
   - **Unresolved Same-Page / Cross-Route `#hash` Targets:** **`0`** (`#services-overview`, `#care-plans`, `#care-emergency`, `#one-off-fixes`, `#our-process`, `#faq`, `#contact` all resolve).
   - **Unexpected External Links:** **`0`** — only `mailto:contact@wpcarepoint.co.uk` and official Fiverr links (`https://www.fiverr.com/hdhiren`, `https://www.fiverr.com/users/hdhiren/portfolio` on host `www.fiverr.com` with `target="_blank" rel="noopener noreferrer"`).
   - **Telemetry Output:** `LINK_AUDIT: {"routesChecked": 16, "totalLinksChecked": 877, "issueCount": 0, "issues": [], "extHosts": ["www.fiverr.com"]}`.
2. **`dist/404.html` & Local Express `404` Behaviour:**
   - Verified static `dist/404.html` renders `<meta name="robots" content="noindex, nofollow" />` with **no** `<link rel="canonical">`, **no** `hreflang`, **no** `og:url`, and **zero** Google Fonts links.
   - Verified all `6` tested unknown/spam/blocked routes return **HTTP `404`** with header **`X-Robots-Tag: noindex, nofollow`**.
   - Verified Playwright `/non-existent-route-qa/` loads local `.woff2` fonts (`0` external Google calls), displays `NotFoundPageView`, and restores clean `index, follow` + canonical URL upon SPA navigation back to `/`.

---

## 12. Performance Findings

Audited across all `16` canonical routes plus `/non-existent-route-qa/` (`17` URLs total) in headless Playwright Chromium (`1440×900` & `1280×800`) and Vite build analyzer:
1. **External Google Fonts Requests:** **`0`** across all `17` tested URLs (`ANY_EXTERNAL_GOOGLE_FONTS: false`).
2. **Local Font Loading & Duplicate Check:** All `3` local `.woff2` assets load with **`HTTP 200`**, zero failed transfers, zero duplicate `.woff2` requests per page (`ALL_WOFF2_200_AND_UNIQUE: true`), and `document.fonts` reports `DM Sans(400 700)`, `Plus Jakarta Sans(500 700)`, and `JetBrains Mono(400 500)` loaded (`ALL_COMPUTED_FONTS_OK: true`).
3. **Cumulative Layout Shift (`CLS`):** `/` **`0.009084`**, `/services/` **`0`**, `/about/` **`0.003057`**, `/contact/` **`0`** (`<< 0.1` Core Web Vitals threshold).
4. **Chunk Isolation & Bundle Integrity:** Zero JS bundle bloat (`0` added runtime JS bytes); direct `/contact/` excludes `HomePageView`, `AuroraTextEffect`, `TextScrollMarquee`, `ServicesHubView`, `AboutPageView`, `dedicatedServicePagesData`, and `supportingServicePagesData`, with `0` sub-`1 kB` micro-chunks.
5. **Runtime Errors:** `0` console errors, `0` uncaught page errors, `0` failed HTTP asset requests.

---

## 13. Files Created

- `/src/assets/fonts/dm-sans-latin.woff2` (`36,932` B)
- `/src/assets/fonts/plus-jakarta-sans-latin.woff2` (`27,348` B)
- `/src/assets/fonts/jetbrains-mono-latin.woff2` (`31,432` B)
- `/TASK_2_21_LOCAL_WEBFONT_DEPENDENCY_AND_SEO_PARITY.md` *(this report)*

---

## 14. Files Modified

- `/index.html` — removed external `fonts.googleapis.com` & `fonts.gstatic.com` links (`preconnect`, stylesheet, `<noscript>`).
- `/src/index.css` — added self-hosted `@font-face` (`font-display: swap`, variable weights, `latin` `unicode-range`) directly above system metric fallbacks.
- `/vite.config.ts` — updated `sitemap.xml` `lastmod` to `2026-12-02` and scoped `closeBundle` asset copy to `src/assets/images` (preventing duplicate unhashed `dist/src/assets/fonts/`).
- `/public/sitemap.xml` — updated all `16` `<lastmod>` entries to `2026-12-02`.
- `/package.json` — removed unused `"@google/genai": "^2.4.0"` (`18 -> 17` total packages).
- `/bun.lock` — pruned `@google/genai@2.32.0` via `bun remove @google/genai` & verified via `bun install --frozen-lockfile`.
- `/scripts/verify-build-artifacts.mjs` — added zero-Google-Fonts, unique `<title>`, unique `<meta name="description">`, bundled `.woff2`, and zero-duplicate-font build guards.
- `/scripts/qa-local-server.mjs` — upgraded font telemetry check to enforce `0` external Google Fonts calls, unique origin `.woff2` `HTTP 200` requests, and loaded `document.fonts` families.
- `/PROJECT_STATUS.md` — recorded Task `2.21` row, `Decision #73` (preserving `#1–#72` verbatim), `VER-06` font update, Risk `#7`, Section 6, and Section 7 log.
- `/PROMPT_REGISTER.md` — registered `WPCP-P2.21-V01` in header, Part B Master Register, and Part C Change History.

---

## 15. Files Removed

- **`0` repository source files removed.**
- **`@google/genai` package removed** from `/package.json`, `/bun.lock`, and installed `/node_modules/@google/genai` tree (`bun remove @google/genai`).

---

## 16. Build and Testing Results

| Check Required (Section 11) | Command / Method Executed | Observed Result |
|---|---|---|
| 1. `npm run build` | `npm run build` (`NODE_ENV=production vite build && npm run verify:build`) + `compile_applet` | **PASSED:** Vite `v8.4.1` built `1698` modules in `809ms`; `verify:build` passed `16` routes, noindex `dist/404.html`, `16`-URL sitemap parity, zero leaks, and deploy workflow safety checks. |
| 2. `npx tsc --noEmit` | `npx tsc --noEmit`, `npm run lint`, and `lint_applet` | **PASSED:** Exit `0` (`0` TypeScript errors). |
| 3. Dependency consistency checks | `bun remove @google/genai`, `bun install --frozen-lockfile`, `npm ls --depth=0`, `@google/genai` grep | **PASSED:** `Checked 137 installs across 250 packages (no changes)`, `npm ls --depth=0` exit `0` (`17` deps), `0` code/manifest/lockfile refs. *(Note: `/bun.lock` used; `/package-lock.json` absent.)* |
| 4. Font asset reference verification | Inspected `src/assets/fonts/*`, `src/index.css`, `dist/assets/*.woff2`, `dist/src/assets/` | **PASSED:** Exact `3` variable `latin` `.woff2` files (`95K`), unique hashed `/assets/*-latin-*.woff2` emission, zero unhashed duplicates in `dist/src/assets/fonts/`. |
| 5. External Google Fonts request verification | Grep across `dist/` & `17`-URL + `qa-local-server.mjs` Chromium resource telemetry | **PASSED:** `0` `fonts.googleapis.com` / `fonts.gstatic.com` strings in `dist/` and **`0` external requests (`ANY_EXTERNAL_GOOGLE_FONTS: false`)** across all `16` routes + `404`. |
| 6–10. Route inventory, XML, parity, canonical & metadata checks | `dist/` HTML parser + `verify:build` + `sitemap.xml` byte compare | **PASSED:** `16/16` unique titles & descriptions, exact canonicals/`hreflang`/`og:url`/`robots`/`H1`/JSON-LD, `public/sitemap.xml === dist/sitemap.xml` (`16` `<loc>` URLs, `lastmod: 2026-12-02`). |
| 11. Internal link verification | Playwright hydrated DOM crawl (`16` routes) | **PASSED:** `877` `<a>` links checked, **`0` broken routes or missing `#hash` anchors**, verified `www.fiverr.com` & `mailto:` links only. |
| 12. Local `404` verification | Express local server + `dist/404.html` + Playwright `/non-existent-route-qa/` | **PASSED:** `6/6` unknown paths returned `HTTP 404` + `X-Robots-Tag: noindex, nofollow`, zero canonical/`hreflang`/`og:url`, local `.woff2` active, SPA round-trip intact. |
| 13. Existing automated tests + CLS/weights | `npm run test:local-qa` + custom Playwright CLS & weight-axis test | **PASSED:** `16` `200` + `6` `404`, **`112` route-viewport checks (`16 × 7`)**, motion/reduced-motion/chunk-isolation/mobile-ambient/font assertions, `CLS <= 0.0091`, monotonic `DM Sans`/`Plus Jakarta Sans` weight widths. |

*(Skipped checks: `0` — all applicable checks in Section 11 ran against actual disk, CLI, build, and headless browser targets.)*

---

## 17. Before-and-After Comparisons

| Metric | Before (`P2.20` Baseline) | After (`WPCP-P2.21-V01`) | Net Delta |
|---|---|---|---|
| **External Google Fonts Requests / Page Load** | `4` requests (`1` CSS + `3` `.woff2` on `fonts.googleapis.com` / `fonts.gstatic.com`) | **`0` requests (`ANY_EXTERNAL_GOOGLE_FONTS: false`)** | **`-4` external CDN calls (`-100%`)** |
| **Local `.woff2` Source Assets** | `0` files (`0 B`) | `3` variable `latin` `.woff2` files (`95,712` B / `95K`) | `+3` local assets (`0` npm packages added) |
| **Compiled `dist/assets/*.woff2`** | `0` files | `3` unique hashed files (`95.70 kB`; `0` unhashed copies) | Self-contained font serving |
| **Production CSS (`dist/assets/index-*.css`)** | `88K` raw | `90.08 kB` (`15.22 kB` gzip) | `+2.08 kB` raw (inline `@font-face`) |
| **Total `dist/` Size (`du -sh`)** | `5.9M` (`dist/assets/`: `743K`) | `6.0M` (`dist/assets/`: `838K`) | `+~95 kB` fonts (`0 B` JS increase) |
| **`package.json` Package Count** | `18` (`incl. @google/genai ^2.4.0`) | `17` (`@google/genai` removed) | `-1` unused dependency (`bun.lock` pruned) |
| **Sitemap `<lastmod>` (`16` URLs)** | `2026-11-27` | `2026-12-02` (`public` === `dist`) | Parity & current date restored |
| **Build & QA Guard Strictness** | `fontLinksCount <= 1`; no duplicate-title/desc guard | Zero-Google-Fonts in `dist/` & Chromium, unique title/desc, unique `200` `.woff2` + `document.fonts` | Tightened pre-release safety |

---

## 18. Remaining Blockers

1. **`VER-17` Business Email DNS & Delivery (`ON HOLD`):** Kept strictly **`ON HOLD`** (`NOT` resolved or closed per `Decision #72`; zero email evidence requested or investigated).
2. **`VER-04`, `VER-05`, `VER-06` Legal & GDPR Evidence (`BLOCKED`):** Pending Data Controller/Processor legal role resolution, exact numerical retention schedules, ICO clarity, Sole Trader / business / VAT (`"on process"`) documentary proof, vendor log specs (website external Google Fonts dependency now resolved locally), and legal review before creating/publishing `/privacy-policy/`, `/cookie-policy/`, or `/terms-and-conditions/`.
3. **`VER-18` Hostinger hPanel, Workflow & Adapter Cutover (`OPEN — STAGE 3 BLOCKED`):** Pending Hostinger plan purchase/specs, deployment workflow alignment (`deploy.yml`), retiring conflicting `/public/.htaccess`, `/wrangler.jsonc`, `/vercel.json`, `/CNAME`, `/public/CNAME`, rollback testing, and Stage 3 legacy `301`/`410` verification.
4. **Stage 3 Production Launch Verdict:** **`NOT READY / NOT AUTHORISED`**.

---

## 19. Decisions Affected

- **Decisions `#1–#72`:** Preserved **verbatim** in `/PROJECT_STATUS.md` (`Decision #72` keeping `VER-17 ON HOLD` and zero email evidence requests honoured in full).
- **Decision `#73` Recorded (`WPCP-P2.21-V01`):** Authorises and records local variable `latin` `WOFF2` self-hosting (`0` external Google Fonts calls), unused `@google/genai` removal (`/package.json` + `/bun.lock`), `2026-12-02` `16`-route sitemap & static SEO parity verification, and strengthened build/QA guards, while maintaining **`VER-17 ON HOLD`**, open `VER-04`–`VER-06` / `VER-18` gates, `"Enquire for Pricing"`, email-only `/contact/`, zero `<form>`, zero analytics, and strict Stage 3 non-deployment.

---

## 20. Production Modification Confirmation

Confirmed **zero modifications** were made to:
- Live production server or GitHub Pages live deployment (`Stage 3: NOT AUTHORISED`).
- Domain DNS records, nameservers (`ns1/ns2.dns-parking.com`), or protected records (`A`: `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`; `www` `CNAME`: `wpcarepoint1.github.io.`).
- Business email configuration (`contact@wpcarepoint.co.uk`), `MX`/`SPF`/`DKIM`/`DMARC`, or `VER-17` status (`ON HOLD`).
- Hosting configuration, `/.github/workflows/deploy.yml`, `/public/.htaccess`, `/wrangler.jsonc`, `/vercel.json`, `/CNAME`, `/public/CNAME`, `/public/robots.txt`, `/public/llms*.txt`, or `/public/assets/aistudio/*`.
- Canonical URLs, URL structure (`16` approved routes), production redirects (`0` `301`/`410` rules added), `/contact/` email-only mode, `"Enquire for Pricing"`, or historical `Decisions #1–#72`.
