# WPCP-P2.36-V01 — Task 2.36: P0 SEO Implementation Preparation and Local Fixes

**Date:** 2026-12-08  
**Project:** `WPCarePoint.co.uk` Rebuild  
**Stage:** Stage 2 — Design & Development / Release 1  
**Prompt / Task ID:** `WPCP-P2.36-V01` (`Task 2.36`)  
**Previous Approved Task:** `WPCP-P2.35-V01` (`Task 2.35` — UK SEO Growth Roadmap: Strategic Audit & Implementation Planning)  
**Sequence Verification:** Confirmed — latest registered task in `PROJECT_STATUS.md` and `PROMPT_REGISTER.md` was `WPCP-P2.35-V01`; `WPCP-P2.36-V01` is the exact next valid task ID (`V01`).  
**Owner Decisions Preserved:** `Decisions #1–#75` preserved verbatim. **No `Decision #76` created.**  
**Execution Scope:** Local implementation and validation only. **Zero** production deployment, DNS, hosting, Firebase, authentication, `/firestore.rules`, email, Google Business Profile (GBP), or phone changes performed.  
**Task Status:** **COMPLETED LOCALLY (`PASS` ON ALL LOCAL BUILD, TYPE, ARTIFACT, SEO, HTTP & PLAYWRIGHT QA CHECKS; NOT DEPLOYED; STAGE 3 `NOT READY / NOT AUTHORISED`)**

---

## 1. Objective & Governance Preservation

Implement and validate the approved, safe **P0 local SEO fixes** surfaced in Task 2.35 (`WPCP-P2.35-V01`):

1. Update `/scripts/qa-local-server.mjs` so `/blog/`, its articles, `/white-label-wordpress-support-uk/`, and `/rss.xml` are properly validated instead of rejected.
2. Synchronise `/public/llms.txt` and `/public/llms-full.txt` to reflect all **20** verified public routes plus `/rss.xml`.
3. Add clean, brand-consistent direct internal links to `/blog/` and `/white-label-wordpress-support-uk/` in the top navigation (`SiteHeader` / `homepageData`) and on the homepage (both interactive React view and non-JS prerendered HTML).
4. Audit canonical URLs, `sitemap.xml`, `robots.txt`, `<title>` lengths, `<meta name="description">` lengths, internal links, and Schema.org JSON-LD consistency across all 20 routes.
5. Preserve the existing zero-dependency Markdown publishing pipeline (`/content/blog/*.md`, `/src/lib/markdownParser.ts`) without introducing MDX, a CMS, or new npm dependencies.
6. Preserve existing brand design tokens, responsive layouts, WCAG 2.2 AA accessibility, security controls, and performance budgets.

---

## 2. Files Changed & Exact Modifications

| File | Exact Changes Made |
|---|---|
| `/scripts/qa-local-server.mjs` | Added the 4 `P2.34` public routes (`/white-label-wordpress-support-uk/`, `/blog/`, `/blog/wordpress-maintenance-checklist-uk/`, `/blog/woocommerce-core-web-vitals-guide-uk/`) to `APPROVED_ROUTES` (`16` → `20`). Kept `/blog/missing-legacy-post/` inside `UNKNOWN_ROUTES` to verify nonexistent blog slugs still return `HTTP 404` + `X-Robots-Tag: noindex, nofollow`. Added `/rss.xml` to the static file HTTP `200` check with `<rss` root element and `>= 2` `<item>` assertions. Added `approvedStaticLinks` (`['/rss.xml', '/sitemap.xml', '/robots.txt', '/llms.txt', '/llms-full.txt']`) in the Playwright internal link auditor after live QA caught the valid `/rss.xml` link on `/blog/`. Removed `'/blog/'` from the `/site-map/` forbidden links array (retained the 3 gated legal routes: `/privacy-policy/`, `/cookie-policy/`, `/terms-and-conditions/`). Updated `16`-route comments and summary logs to `20` routes (`180` viewport pairs). |
| `/public/llms.txt` | Updated total active public page count from `16` to `20`. Added `/blog/` under **Primary Pages**, added **Agency Partnerships** section with `/white-label-wordpress-support-uk/` (`Enquire for Partner Pricing`), added **Blog & UK Technical Guides** section with both published Markdown guides and `/rss.xml`, and added `RSS Feed: https://wpcarepoint.co.uk/rss.xml` under **Contact & Regional Scope**. Zero fabricated metrics, prices, or reviews. |
| `/public/llms-full.txt` | Added `RSS Feed: https://wpcarepoint.co.uk/rss.xml` in the metadata header. Updated active URL count from `16` to `20` and added `/blog/` under **Core Pages**. Added dedicated **Agency Partnerships** section (`/white-label-wordpress-support-uk/`, NDA/no-poach, `Enquire for Partner Pricing`) and **Blog & UK Technical Guides** section covering `/blog/`, `/blog/wordpress-maintenance-checklist-uk/`, `/blog/woocommerce-core-web-vitals-guide-uk/`, and `/rss.xml`. |
| `/src/data/homepageData.ts` | Added `{ label: 'Blog', href: '/blog/', routePath: '/blog/' }` to `NAV_ITEMS` (placed between `About` and `FAQ`). Added `{ label: 'White-Label Agency Support', description: 'Confidential WordPress builds, care & WooCommerce for UK agencies.', href: '/white-label-wordpress-support-uk/', routePath: '/white-label-wordpress-support-uk/' }` to `NAV_SERVICE_DROPDOWN`. |
| `/src/components/layout/SiteHeader.tsx` | Added `isSameRoute(currentPath, '/white-label-wordpress-support-uk/')` to `isServiceSectionActive`. Added `isBlogActive = isSameRoute(currentPath, '/blog/') || currentPath.startsWith('/blog/')` and wired it into both desktop top nav and mobile drawer active states (`aria-current="page"`, `data-active`). Styled the trailing odd item in the 2-column desktop Services mega-menu with `col-span-2` and a subtle top border (`border-[#e9eff2]`) to keep the dropdown grid balanced. |
| `/src/components/home/HomePageView.tsx` | Added a two-card **Partnerships & Technical Guides** discovery strip above `<CtaSection>` using existing WPCarePoint design tokens (`#f7f9fa`, `#dde6eb`, `#003b4f`, `#00749c`, `min-h-[44px]` link targets, `focus-visible` rings) linking directly to `/white-label-wordpress-support-uk/`, `/blog/`, `/blog/wordpress-maintenance-checklist-uk/`, and `/blog/woocommerce-core-web-vitals-guide-uk/`. Zero fabricated claims or pricing. |
| `/vite.config.ts` | Updated `buildHomePrerenderBody()` so non-JS crawlers on `/` see direct 1-click links in `<header>` (`/services/`, `/about/`, `/blog/`, `/contact/`, `/site-map/`), `/white-label-wordpress-support-uk/` under **Core Services**, and a **UK Technical Guides & Blog** list linking to `/blog/`, `/rss.xml`, `/blog/wordpress-maintenance-checklist-uk/`, and `/blog/woocommerce-core-web-vitals-guide-uk/`. |

**Unchanged / Preserved:**
- Zero-dependency Markdown pipeline (`/content/blog/*.md`, `/src/lib/markdownParser.ts`, `/src/lib/blogContent.ts`) preserved untouched.
- `/package.json` dependencies unchanged (0 packages added or removed).
- `/firestore.rules`, `/firebase-applet-config.json`, `/src/components/admin/AdminDashboard.tsx`, `/src/lib/adminAuthUtils.ts`, `/public/robots.txt`, and `/server.ts` untouched.

---

## 3. Before-and-After Audit Findings

| Check | Before (`P2.35` Baseline) | After (`P2.36` Local Build) | Status |
|---|---|---|---|
| `qa-local-server.mjs` `APPROVED_ROUTES` | `16` routes; line `460` forbade `'/blog/'` | `20` routes; `'/blog/'` allowed; 3 gated legal routes remain forbidden | **PASS** |
| `qa-local-server.mjs` `/rss.xml` check | Not checked; `/rss.xml` link on `/blog/` caused Playwright assertion failure | Checked (`HTTP 200`, `<rss`, `2` `<item>` entries); allowed in `approvedStaticLinks` | **PASS** |
| `/public/llms.txt` & `/dist/llms.txt` | Listed `16` pages; omitted `/blog/*`, `/white-label-wordpress-support-uk/`, `/rss.xml` | Lists all `20` verified public URLs + `/rss.xml` (`0` missing) | **PASS** |
| `/public/llms-full.txt` & `/dist/llms-full.txt` | Listed `16` URLs; omitted `/blog/*`, `/white-label-wordpress-support-uk/`, `/rss.xml` | Lists all `20` verified public URLs + `/rss.xml` (`0` missing) | **PASS** |
| Top navigation (`SiteHeader`) | No `/blog/` link; no `/white-label-wordpress-support-uk/` dropdown entry | `Blog` in desktop/mobile nav (active on `/blog/*`); `White-Label Agency Support` in Services mega-menu & mobile submenu | **PASS** |
| Homepage interactive & prerendered links | Footer-only discovery for `/blog/` and `/white-label-wordpress-support-uk/` | Direct 1-click links in interactive `HomePageView` & prerendered `dist/index.html` (`10,470` bytes) | **PASS** |
| `sitemap.xml` parity | `20` `<loc>` URLs | `20` `<loc>` URLs (`0` missing, `0` extra) | **PASS** |
| Canonical URLs | `20/20` self-referencing HTTPS trailing-slash | `20/20` exact match (`0` mismatches) | **PASS** |
| `<title>` length (`≤ 60` chars) | `30–45` chars (`0` over 60) | `30–45` chars (`0` over 60) | **PASS** |
| `<meta name="description">` (`≤ 155` chars) | `133–149` chars (`0` over 155) | `133–149` chars (`0` over 155) | **PASS** |
| Schema.org JSON-LD blocks | `20` valid blocks | `20` valid blocks (`0` invalid, `0` missing): `WebSite: 1`, `ProfessionalService: 1`, `CollectionPage: 2`, `BreadcrumbList: 19`, `FAQPage: 14`, `AboutPage: 1`, `ContactPage: 1`, `Service: 12`, `Blog: 1`, `Article: 2` | **PASS** |
| Prerendered internal links (`dist/`) | `0` broken links | `92` internal links across `20` HTML files (`0` broken) | **PASS** |
| `robots.txt` | `56` lines, `Allow: /` for Google/Bing/AI crawlers, `Sitemap: https://wpcarepoint.co.uk/sitemap.xml` | Verified unchanged (`Allow: /`, valid `Sitemap:` line) | **PASS** |

---

## 4. Validation Commands & Actual Results

| Check | Command / Tool | Result | Notes |
|---|---|---|---|
| Production build | `compile_applet` (`NODE_ENV=production vite build && npm run verify:build`) | **PASS** | Compiled cleanly; `dist/index.html` = `10,470` bytes. |
| TypeScript check | `lint_applet` (`tsc --noEmit`) | **PASS** | `0` type errors. |
| Build artifact verification | `node scripts/verify-build-artifacts.mjs` | **PASS** | `20` routes, preserved noindex `dist/404.html`, `20`-URL sitemap parity, zero staging/internal leaks, safe deploy workflow. |
| ESLint (Firestore rules) | `npx eslint firestore.rules` | **PASS** | Exit code `0`. Note: `eslint.config.mjs` scopes ESLint strictly to `@firebase/eslint-plugin-security-rules` and ignores `src/**/*`, `server/**/*`, `scripts/**/*`; JS/TS ESLint rules are **NOT CONFIGURED** (`NOT TESTED`). |
| SEO / canonical / JSON-LD / link audit | Node.js audit over all `20` `dist/` routes + `sitemap.xml`, `robots.txt`, `llms*.txt`, `rss.xml` | **PASS** | `20/20` canonicals exact, `30–45` char titles, `133–149` char metas, `20/20` valid JSON-LD graphs, `92` prerendered internal links (`0` broken), `0` routes missing from `sitemap.xml` / `llms.txt` / `llms-full.txt`, `2` RSS items. |
| Local QA server & Playwright suite (run 1) | `npm run test:local-qa` | **FAIL (FIXED)** | HTTP checks passed (`20×200`, `6×404`), then Playwright flagged `Unexpected internal link "/rss.xml" on /blog/ (1440px)`. Fixed by adding `approvedStaticLinks` in `scripts/qa-local-server.mjs`. |
| Local QA server & Playwright suite (run 2) | `node scripts/qa-local-server.mjs` | **PASS** | HTTP checks: `20` routes (`200`), `6` unknown routes (`404` + `X-Robots-Tag: noindex, nofollow`), `sitemap`/`robots`/`llms`/`rss`. Playwright Chromium: **`180` route-viewport checks (`20 × 9`)**, 404 DOM/round-trip, FAQ, Contact email-only, `/site-map/` `20`-route index, mobile drawer + Services submenu + Escape focus/inert isolation + `320px`/short scroll containment, Task 2.17 motion/reduced-motion, Task 2.18 chunk isolation/mobile-ambient/font checks. |
| Live production site changes | Not executed (prohibited by task scope) | **NOT TESTED** | Live `https://wpcarepoint.co.uk/` was not modified or deployed. |
| Live Firebase Auth / password reset | Not executed (out of scope; `Task 2.33` dependency) | **BLOCKED** | Remains blocked in Firebase project `wpcarepoint-1752875887024` (`PASSWORD_LOGIN_DISABLED` + missing `wpcarepoint.co.uk` / `www.wpcarepoint.co.uk` in `authorizedDomains`). |

---

## 5. Remaining Issues & External Blockers

1. **Task 2.33 (`WPCP-P2.33-V01`) Firebase Live Auth Blocker (`BLOCKED`):** Firebase project `wpcarepoint-1752875887024` still requires saving Email/Password enablement and adding `wpcarepoint.co.uk` + `www.wpcarepoint.co.uk` to Authorized domains in Firebase Console. (Unchanged by `P2.36`.)
2. **Live Site Still Pre-`P2.34` (`NOT DEPLOYED`):** As confirmed in `Task 2.35`, live `https://wpcarepoint.co.uk/` still serves the earlier `16`-route build (`HTTP 404` on `/blog/`, `/white-label-wordpress-support-uk/`, `/rss.xml`).
3. **JS/TS ESLint Rules (`NOT CONFIGURED`):** Repository `eslint.config.mjs` only checks Firestore security rules; TypeScript validation is handled via `tsc --noEmit`.
4. **Stage 3 External Release Gates (`0/4` Closed):** `VER-04`–`VER-06` (UK legal/entity/GDPR determinations), `VER-18` (Hostinger hPanel plan purchase/config alignment), and `VER-17` (email DNS recovery — strictly `ON HOLD` per `Decision #72`).
5. **Owner Approvals Still Required Before Further SEO/Launch Actions:**
   - Explicit authorisation before deploying the verified `20`-route local build (`P2.34` + `P2.36`) to production.
   - Any optional published `£` pricing, SLA terms, UK phone number (`020`/VoIP), written client case studies/reviews, or additional verified `sameAs` social URLs (`Decisions #5`, `#6`, `#13`, `#54`, `#58`).
   - Off-site Google Business Profile (GBP) verification and third-party directory submissions (Clutch, Bark, DesignRush).

---

## 6. Production Deployment Readiness

- **Local `20`-Route Build Quality:** Ready for owner preview (all local automated build, type, SEO, HTTP, and 180-viewport Playwright checks **PASSED**).
- **Stage 3 / Production Deployment Status:** **`NOT READY / NOT AUTHORISED`** — stopped after local implementation and validation pending explicit owner approval and resolution of external Stage 3 & `Task 2.33` gates.
