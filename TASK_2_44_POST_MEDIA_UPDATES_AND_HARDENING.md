# WPCarePoint.co.uk — Task 2.44: Post-Media UX/Speed/Admin SEO Updates, Dependency & Security Hardening, Firestore Rules Sync & Governance Alignment (`WPCP-P2.44-V01`)

**Project:** WPCarePoint.co.uk Rebuild  
**Stage:** Stage 2 — Design & Development (`IN PROGRESS — LOCAL DEVELOPMENT & GOVERNANCE AUTHORISED`)  
**Task ID:** `WPCP-P2.44-V01` (`Task 2.44`)  
**Date:** 2026-12-14  
**Previous Completed Task:** `WPCP-P2.43-V01` (Visual Media Expansion & Google Image Search SEO)  
**Next Valid Task ID:** `WPCP-P2.45-V01`  
**Governance Compliance:** Preserves `Tasks 1.1–2.43` and `Decisions #1–#75` verbatim (**no `Decision #76` created**). Preserves `/contact/` strictly email-only (`0` `<form>`, `contact@wpcarepoint.co.uk`), `"Enquire for Pricing"` pricing posture (`#5`/`#13`), `/content/blog/*.md` untouched, and `VER-17` strictly `ON HOLD` (`#72`). Zero production website deployment, DNS, or Hostinger changes executed. Stage 3 remains `NOT READY / NOT AUTHORISED`.

---

## 1. Scope & Summary

This milestone consolidates and verifies all post-`2.43` Stage 2 enhancements alongside comprehensive local dependency, security, Firestore rules, routing, QA, and governance hardening:

### A. Post-`2.43` Product, Performance, Admin & Domain-Gated Integrations (Verified on Disk)
1. **Header Animation & Spotlight Interaction (`/src/components/layout/SiteHeader.tsx`, `/src/index.css`)**: Added pointer-tracked floating rail cursor spotlight (`--header-spot-x` / `--header-spot-y` throttled via `requestAnimationFrame`), smooth nav underline transitions, desktop Services mega-menu reveal, and full `prefers-reduced-motion: reduce` / fine-pointer guards.
2. **Service Route Prefetching & Instant Navigation (`/src/routeLoader.ts`, `/src/components/layout/SiteHeader.tsx`)**: Added `prefetchServiceShell()` and `prefetchRoute()` (with Save-Data / `2g` connection awareness, de-duplicated in-flight route promises, resolved bundle caching, and responsive WebP hero pre-warming across all service routes) to eliminate perceived lag when switching service pages from the header menu or dropdown.
3. **Clickable Links & Editorial UX Verification (`/src/components/blog/BlogIndexView.tsx`, `/src/components/blog/BlogPostView.tsx`, `/src/components/ui/PortfolioCard.tsx`, `/src/components/home/HomePageView.tsx`)**: Confirmed clickable thumbnails, titles, `Read guide` CTAs, interactive category filter buttons (`All Guides` default), Table of Contents anchors, `/llms.txt` static resource links, companion article links, Fiverr gateway links, and service/booking CTAs across `31` routes.
4. **Admin Service Metadata Analyzer (`/src/lib/serviceMetadataAudit.ts`, `/src/components/admin/ServiceMetadataAnalyzer.tsx`, `/src/components/admin/AdminSeoTab.tsx`)**: Built an integrated metadata audit suite inside `/69admin` auditing all `13` service/hub/partner routes across `8` checks (`title-length`, desktop `580px` title pixel width, cross-route duplicate/near-duplicate collision, UK topic keyword coverage, `desc-length`, `920px`/`680px` desktop/mobile pixel width, uniqueness, and CTA alignment), live SERP desktop/mobile preview, inline override saving, and RFC 4180 formula-safe CSV export.
5. **Domain-Gated Google Search Console & Microsoft Clarity (`wpcarepoint.co.uk` Only)**:
   - Added `/public/googlee26c6675c81dcfd5.html` (`google-site-verification: googlee26c6675c81dcfd5.html`), gated exclusively to `wpcarepoint.co.uk` in `/server.ts` (`x-forwarded-host`/`host` check returning `HTTP 404` on `localhost`, `www.wpcarepoint.co.uk`, and preview hosts) and `/public/.htaccess` (`RewriteCond %{HTTP_HOST} !^wpcarepoint\.co\.uk$ [NC]`).
   - Added `/public/wpc-clarity.js` (`ufws8k2oq2`) referenced via `<script async src="/wpc-clarity.js">` inside `/index.html`, enforcing `hostname !== 'wpcarepoint.co.uk'` early exit, `/69admin` path exclusion, and build stripping on `dist/404.html` and `dist/69admin/index.html`.
6. **SEO / GEO / AEO / LLM / E-E-A-T Copy Conciseness**: Tightened repetitive copy across pages and structured components while preserving verifiable `en-GB` service deliverables, `RH1 4HW` UK service-area details, FAQPage parity, and anti-fabrication boundaries.

### B. Security, Dependency, Firestore Rules, Soft-404 & QA Hardening (Completed in `2.44`)
1. **Dependency Vulnerability Remediation (`/package.json`, `/bun.lock`)**:
   - Upgraded `firebase` `^13.4.0` -> `^13.5.0`, resolving the `2` transitive `@grpc/grpc-js@1.9.16` advisories (`GHSA-m9gg-hp2v-232j` High and `GHSA-f596-whhp-79r4` Low).
   - Retained `@google/genai` (`^3.9.0`) required by `/server/carebot/geminiClient.ts` (`ragService.ts`, `knowledgeSync.ts`, `routes.ts`), keeping TypeScript strict compilation and server-side CareBot API integration clean.
   - `bun audit v1.4.5` passed with **`0 vulnerabilities` across `447` packages**.
2. **Firestore Security Rules Hardening (`SEC-05`) & Live Rules Deployment (`/firestore.rules`)**:
   - Updated `isAdmin()` and `isEditor()` in `/firestore.rules` to enforce `request.auth.token.email_verified == true` for secondary `/adminUsers/{uid}` role lookups (**closing `SEC-05`** while keeping `/adminUsers/{uid}` self-`get` intact for Gate 2B).
   - Validated `/firestore.rules` cleanly via `npx eslint firestore.rules` (`0` errors/warnings).
   - Deployed `/firestore.rules` to Firebase project `wpcarepoint-1752875887024` via `DeployRules`, synchronising `seoPages`, `blogPosts`, `bookingSettings`, `appointmentSlots`, `appointments`, and `SEC-05` live (clearing remote rule-sync lag for `/69admin`).
3. **Bounded Admin Firestore Queries (`/src/lib/adminService.ts`)**:
   - Added explicit `limit(...)` bounds to all admin collection queries inside `loadAdminWorkspace()` (`services`: `50`, `carePlans`: `30`, `faqs`: `100`, `portfolio`: `50`, `seoPages`: `200`, `blogPosts`: `200`, `adminUsers`: `100`), matching `/src/lib/bookingService.ts` (`limit(250)`) and avoiding unbounded reads.
4. **Apache Soft-404 Remediation (`/public/.htaccess`)**:
   - Replaced the catch-all SPA rewrite (`RewriteRule . /index.html [L]`) in `/public/.htaccess` with `ErrorDocument 404 /404.html`, eliminating the Hostinger/Apache soft-`404` hazard identified in Tasks `2.23`/`2.37` while preserving static prerendered directory resolution and strict `wpcarepoint.co.uk` Host gating for `googlee26c6675c81dcfd5.html`, CSP (allowing `clarity.ms` & `c.bing.com` for live domain-gated Clarity), compression, cache lifetimes, and security headers.
5. **Expanded Build & Browser QA Gates (`/scripts/verify-build-artifacts.mjs`, `/scripts/qa-local-server.mjs`)**:
   - Extended `verify-build-artifacts.mjs` to assert `dist/.htaccess` exists, sets `ErrorDocument 404 /404.html`, omits any `RewriteRule . /index.html` catch-all fallback, and enforces strict `wpcarepoint.co.uk` gating for `googlee26c6675c81dcfd5.html`.
   - Extended `qa-local-server.mjs` with explicit `www.wpcarepoint.co.uk -> HTTP 404` GSC verification boundary testing, blog category filter interaction & reset assertions (`/blog/`), and desktop Services mega-menu click-to-navigate verification (`/wordpress-speed-optimisation/`).

---

## 2. Verification & Local QA Results

Executed against the final codebase and `dist/` production build:
1. **`npx eslint firestore.rules`** — **PASSED** (`0` warnings/errors).
2. **Firebase Security Rules Deployment (`fax.DeployRules`)** — **SUCCEEDED (`{}`)** on `wpcarepoint-1752875887024`.
3. **`bun audit`** (`v1.4.5`) — **PASSED** (`No vulnerabilities found` across `447` checked packages).
4. **`npm run lint` (`tsc --noEmit`)** — **PASSED** (`0` TypeScript errors).
5. **`npm run build` (`NODE_ENV=production vite build && npm run verify:build`)** — **PASSED**:
   - `31` canonical prerendered routes, preserved `noindex` `dist/404.html`, verified `dist/.htaccess` (`ErrorDocument 404 /404.html`, zero catch-all SPA fallback, `googlee26c6675c81dcfd5.html` host guard), `dist/69admin/index.html` (`noindex`, stripped `wpc-clarity.js`/image meta), `31`-URL `sitemap.xml` parity (`xmlns:image`), `12`-item `rss.xml` parity, `0` external Google Font requests, and `0` staging/internal leaks.
6. **`npm run test:local-qa` (`node scripts/qa-local-server.mjs`)** — **PASSED**:
   - HTTP checks: `31` routes (`HTTP 200` + `index, follow` + canonical), `8` unknown routes (`HTTP 404` + `X-Robots-Tag: noindex, nofollow`), `wpcarepoint.co.uk`-only GSC verification (`200` on `wpcarepoint.co.uk`, `404` on `localhost`, `www.wpcarepoint.co.uk`, and preview hosts), `/69admin` (`200` + `no-store` + `noindex`), sitemap image variants, and security/SSRF boundaries.
   - Playwright browser checks: **`279` route-viewport checks (`31 × 9` `1440px`–`320px`)**, `0` Clarity initialization on localhost, blog card/thumbnail links & category filtering (`All Guides` -> category -> restore), ToC anchor & `/llms.txt` clicks, desktop Services mega-menu `8`-link navigation, `/book-appointment/` interactive slot booking, `/69admin/` responsive shell & auth gates, `/contact/` `0` `<form>`, `0` broken images, and `0` console/page errors.

---

## 3. Remaining External Owner-Controlled Blockers (`Stage 3: NOT READY / NOT AUTHORISED`)

All remaining actions require direct external owner credentials, legal sign-off, or hosting actions outside local development:
1. **Firebase Console Auth & Authorised Domains (`Task 2.33`)**: Enable Email/Password sign-in in Firebase Console (`Authentication → Sign-in method`) for project `wpcarepoint-1752875887024`, add `wpcarepoint.co.uk` and `www.wpcarepoint.co.uk` to `Authentication → Settings → Authorized domains`, and confirm live admin login at `/69admin/`.
2. **UK Legal, Tax & Privacy Evidence (`VER-04`, `VER-05`, `VER-06`)**: Supply entity/Companies House/HMRC documentation, VAT status, ICO registration & retention schedules, host log specs, and written Qualified UK Legal/Privacy/Tax Advisor determinations (`E-04`–`E-11`) before publishing `/privacy-policy/`, `/cookie-policy/`, or `/terms-and-conditions/`.
3. **Hostinger hPanel Plan, Rollback & Stage 3 Cutover (`VER-18`)**: Purchase and verify target Hostinger hPanel capabilities/deployment credentials, configure legacy single-hop `301`/`410` rules (including `/wordpress-security-emergency-support/` `301 -> /services/website-care-support/` per `#63`), and authorise Stage 3 cutover.
4. **Email DNS Recovery (`VER-17`)**: Strictly **`ON HOLD`** per `Decision #72` until reactivated by owner.
