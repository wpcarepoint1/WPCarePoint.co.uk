# WPCP-P2.37-V01 — Task 2.37: Production Deployment Readiness Audit

**Date:** 2026-12-08  
**Project:** `WPCarePoint.co.uk` Rebuild  
**Stage:** Stage 2 — Design & Development / Release 1  
**Prompt / Task ID:** `WPCP-P2.37-V01` (`Task 2.37`)  
**Previous Approved Task:** `WPCP-P2.36-V01` (`Task 2.36` — P0 SEO Implementation Preparation and Local Fixes)  
**Audit Mode:** **STRICTLY READ-ONLY** (zero application source, dependency, workflow, DNS, hosting, Firebase, authentication, `/firestore.rules`, email, GBP, or production edits performed)  
**Owner Decisions Preserved:** `Decisions #1–#75` preserved verbatim. **No `Decision #76` created.**  
**Overall Release Verdict:** **`NO-GO FOR FULL STAGE 3 RELEASE — NOT READY / NOT AUTHORISED`** *(Static `P2.36` delta vs live `P2.34` GitHub Pages site is locally verified `PASS`, but production deployment awaits explicit owner approval and closure of open external gates & `Task 2.33`.)*

---

## 1. Executive Summary

This strictly read-only audit independently verified the local `Task 2.36` (`WPCP-P2.36-V01`) production build (`dist/`, `5.8 MB` total across `20` public routes) against live `https://wpcarepoint.co.uk/` and live Firebase project `wpcarepoint-1752875887024` on `2026-12-08`.

**Critical Empirical Findings:**
1. **Live Production Drift Since Task 2.35:** Live `https://wpcarepoint.co.uk/` is **no longer** on the `16`-route `2026-12-02` build observed in Task 2.35. Fresh live HTTP probes (`Last-Modified: Tue, 08 Dec 2026 20:41:32 GMT`, `server: GitHub.com`) confirm live production is now serving the **`P2.34` `20`-route build** (`20/20` routes `HTTP 200`, `20`-URL `/sitemap.xml` with `lastmod: 2026-12-08`, `/rss.xml` `HTTP 200`).
2. **Exact `P2.36` Local-to-Live Delta:** Only `/` (`index.html`, `+855` bytes for prerendered `/blog/` & `/white-label-wordpress-support-uk/` links), `/llms.txt` (`+1,106` bytes), `/llms-full.txt` (`+1,636` bytes), and `14` content-hashed JS/CSS chunks differ between local `dist/` (`P2.36`) and live `https://wpcarepoint.co.uk/` (`P2.34`).
3. **Task 2.33 Firebase Authentication Remains `BLOCKED`:** Fresh read-only live probes against `wpcarepoint-1752875887024` confirm `accounts:signInWithPassword` still returns **`HTTP 400 PASSWORD_LOGIN_DISABLED`** and `authorizedDomains` still omits **`wpcarepoint.co.uk`** and **`www.wpcarepoint.co.uk`**. Unauthenticated Firestore reads on `/leads` properly return **`HTTP 403`**.
4. **Live Security Headers Gap on GitHub Pages (`FAIL` vs Local Policy):** Because `server: GitHub.com` ignores `public/_headers`, `public/.htaccess`, and `vercel.json`, live production currently lacks `Content-Security-Policy`, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, and `Cross-Origin-Opener-Policy` headers (only `Strict-Transport-Security: max-age=31556952` is returned).
5. **Transitive Dependency Advisories:** `bun audit` reports **`2` vulnerabilities (`1 high`, `1 low`)** in `@grpc/grpc-js@1.9.16` (pulled transitively by `firebase > @firebase/firestore-compat > @firebase/firestore > @grpc/grpc-js`).
6. **External Stage 3 Gates (`0/4` Closed):** `VER-04`–`VER-06` (legal/privacy/tax evidence), `VER-18` (Hostinger hPanel plan purchase & conflicting host config cleanup), and `VER-17` (email DNS recovery — `ON HOLD` per `Decision #72`) remain open.

---

## 2. Task Sequence Verification

| Field | Verified Record | Status |
|---|---|---|
| Previous registered task (`PROJECT_STATUS.md` line 5 & 58) | `WPCP-P2.36-V01` (`Task 2.36`, `2026-12-08`) | **PASS** |
| Previous registered task (`PROMPT_REGISTER.md` line 6, 118, 173) | `WPCP-P2.36-V01` (`Task 2.36`, `2026-12-08`) | **PASS** |
| Next valid task ID | **`WPCP-P2.37-V01`** (`Task 2.37`, `V01` convention) | **PASS** |
| Historical tasks preserved (`1.1–2.36`) | Preserved verbatim | **PASS** |
| Historical owner decisions preserved (`#1–#75`) | Preserved verbatim; **no `Decision #76` created** | **PASS** |

---

## 3. Task 2.36 Evidence Review

Re-verified recorded outputs from `/TASK_2_36_P0_SEO_IMPLEMENTATION_AND_VALIDATION.md` (run on the exact unmodified `dist/` inspected in this task):

| Task 2.36 Check | Result | Verification Type |
|---|---|---|
| Production build (`compile_applet` / `vite build`) | **PASS** | Verified in Task 2.36; `dist/` mtime `2026-12-08 20:44` intact |
| TypeScript check (`tsc --noEmit`) | **PASS** | Verified in Task 2.36 (`0` errors) |
| Build artifact verification (`scripts/verify-build-artifacts.mjs`) | **PASS** | Verified in Task 2.36 (`20` routes, `404.html` noindex, `20`-URL sitemap) |
| Firestore rules ESLint (`npx eslint firestore.rules`) | **PASS** | Verified in Task 2.36 (`0` issues) |
| JS/TS ESLint rules | **NOT TESTED** | `eslint.config.mjs` intentionally ignores `src/**/*`, `server/**/*`, `scripts/**/*` |
| Local HTTP + Playwright QA (`node scripts/qa-local-server.mjs`) | **PASS** | `20×200`, `6×404`, **`180` route-viewport checks (`20 × 9`)**, mobile drawer, reduced-motion, chunk isolation |
| Live production smoke test after `P2.36` deploy | **NOT TESTED** | `P2.36` has **not** been deployed to production |

*Note: Re-confirming that local automated pass proves static rendering, DOM structure, and Express local dev/QA headers — it does **not** guarantee GitHub Pages HTTP headers, live legacy `301` redirects, or Firebase Console auth state.*

---

## 4. Local (`P2.36`) vs Live Production (`P2.34`) Comparison

**Live Probe Timestamp:** `2026-12-08` (`Last-Modified: Tue, 08 Dec 2026 20:41:32 GMT`, `X-GitHub-Request-Id: 5E6E:1DC698:6378:77CD:6B186E35`)

### 4.1 Core Files & Static Endpoints

| Path | Live Status (`wpcarepoint.co.uk`) | Live Size | Local `dist/` Size | Delta / Notes |
|---|---|---|---|---|
| `/sitemap.xml` | `200` | `3,815 B` | `3,815 B` | **IDENTICAL** (`20` `<loc>`, `lastmod: 2026-12-08`) |
| `/robots.txt` | `200` | `924 B` | `924 B` | **IDENTICAL** (`Allow: /`, valid `Sitemap:` URL) |
| `/rss.xml` | `200` | `1,761 B` | `1,761 B` | **IDENTICAL** (`2` `<item>` entries) |
| `/llms.txt` | `200` | `4,531 B` | `5,637 B` | **CHANGED (`+1,106 B`)** — Live still says `all 16` and omits `/blog/*`, `/white-label-wordpress-support-uk/`, `/rss.xml` |
| `/llms-full.txt` | `200` | `7,797 B` | `9,433 B` | **CHANGED (`+1,636 B`)** — Live still says `all 16` and omits the 4 `P2.34` routes + `/rss.xml` |
| `/404.html` (via `/non-existent-audit-2-37/`) | `404` | `3,191 B` | `3,191 B` | **IDENTICAL** HTML (`<meta name="robots" content="noindex, nofollow">`, no canonical/og:url/rss alt); live `X-Robots-Tag` header = `none` |
| `/admin` | `404` | `3,191 B` | N/A (`404`) | **PASS** — Admin route properly unexposed as HTTP `404` |
| `http://wpcarepoint.co.uk/` | `301` | — | N/A | Redirects to `https://wpcarepoint.co.uk/` |
| `https://www.wpcarepoint.co.uk/` | `301` | — | N/A | Redirects to `https://wpcarepoint.co.uk/` |
| `/wordpress-security-emergency-support/` | `404` | — | N/A | Legacy redirect `Outcome A` (`301 → /services/website-care-support/`) not yet active (unsupported on GitHub Pages) |

### 4.2 Complete Changed / Added / Removed Production Assets Inventory

Comparing live HTML-referenced `/assets/*` against local `dist/` HTML-referenced `/assets/*` (plus full `dist/assets/` directory of `28` entries = `2.3 MB` + `dist/assets/aistudio/` = `~2.0 MB` + images/HTML = **`5.8 MB` total `dist/`**):

- **Added public routes vs live:** `0` (`P2.34` routes are already live).
- **Removed public routes vs live:** `0`.
- **Changed non-hashed public files (3):**
  - `dist/index.html` (`9,615 B` → `10,470 B`, `+855 B` — adds prerendered header nav links + `/white-label-wordpress-support-uk/` + `/blog/` guide list + `/rss.xml`).
  - `dist/llms.txt` (`4,531 B` → `5,637 B`, `+1,106 B`).
  - `dist/llms-full.txt` (`7,797 B` → `9,433 B`, `+1,636 B`).
- **Re-hashed JS/CSS entry & route chunks (14 replaced hashes — old live hashes removed on deploy, new local hashes added):**
  - `AboutPageView-CH4EpLlw.js` → `AboutPageView-0-KQpojA.js` (`28K`)
  - `BlogIndexView-o_JDUKPA.js` → `BlogIndexView-Br3hj8tO.js` (`5.6K`)
  - `BlogPostView-pEpNwznr.js` → `BlogPostView-Cvv9ypVl.js` (`6.2K`)
  - `ContactPageView-BKqMymOr.js` → `ContactPageView-WTA8t6pL.js` (`27K`)
  - `DedicatedServicePage-D02PPA5j.js` → `DedicatedServicePage-CVIQ_Z9-.js` (`39K`)
  - `HomePageView-CgwD0k96.js` → `HomePageView-CyA-9_or.js` (`59K`)
  - `ServicesHubView-DzxBxT7k.js` → `ServicesHubView-DiwJjLJ5.js` (`33K`)
  - `SiteMapPageView-B8Fsa2-V.js` → `SiteMapPageView-CDcvITj0.js` (`22K`)
  - `WhiteLabelPageView-ByKJpRam.js` → `WhiteLabelPageView-CWKRcVL8.js` (`13K`)
  - `index-DNSitMtY.js` → `index-Clh1FIel.js` (`89K`)
  - `index-lLZSVsoy.css` → `index-uR1AxTvV.css` (`111K`)
  - `react-vendor-DL3iRvGJ.js` → `react-vendor-lxDhBP7K.js` (`214K`)
  - `ui-icons-OWAuvPax.js` → `ui-icons-CViQB_W8.js` (`16K`)
  - `ui-shared-91PB49zA.js` → `ui-shared-BN2EzWBR.js` (`36K`)
- **Unchanged referenced chunks (4):**
  - `dedicatedServicePagesData-Uhwh598t.js` (`91K`)
  - `supportingServicePagesData-aA_M7gYN.js` (`79K`)
  - `dm-sans-latin-Xz1IZZA0.woff2` (`37K`)
  - `plus-jakarta-sans-latin-eXO_dkmS.woff2` (`27K`)
- **Unchanged lazy/secondary chunks present in `dist/assets/` (9 + 1 font):** `AdminDashboard-UbkRXcNU.js` (`114K`), `CareBotAdminPanel-DW3xKZ7V.js` (`13K`), `CareBotChat-zV78IT95.js` (`18K`), `CareBotMiniCanvas-X8tNKrjT.js` (`3.9K`), `firebase-vendor-HiRwkeKi.js` (`565K`), `HeroMascotCanvas-fsM8Cwe9.js` (`9.6K`), `mascotRig-CM4dm9gV.js` (`571K`), `NotFoundPageView-DpQSO8_5.js` (`4.4K`), `jetbrains-mono-latin-6fWv1k7M.woff2` (`31K`).
- **Note on non-serving/bloat files inside `dist/`:** `dist/assets/aistudio/` contains `13` PNG files (`~2.0 MB`), and `dist/` also ships `.htaccess` (`2,271 B`), `_headers`, and `CNAME` (`wpcarepoint.co.uk`).

---

## 5. Route-by-Route Release Assessment (All 20 Public Routes)

| # | Route | Local Bytes | Live Status / Bytes | Title Len | Meta Len | Canon / OG | JSON-LD Types | Delta vs Live | Status |
|---|---|---:|---|---:|---:|---|---|---|---|
| 1 | `/` | `10,470` | `200` / `9,615` | `45` | `146` | OK | `WebSite,ProfessionalService,FAQPage` | **+855 B** (adds `/blog/` & `/white-label-wordpress-support-uk/` links) | **PASS** |
| 2 | `/services/` | `11,854` | `200` / `11,854` | `39` | `144` | OK | `CollectionPage,BreadcrumbList,FAQPage` | Asset hash refs only | **PASS** |
| 3 | `/about/` | `7,823` | `200` / `7,823` | `39` | `149` | OK | `AboutPage,BreadcrumbList` | Asset hash refs only | **PASS** |
| 4 | `/contact/` | `7,899` | `200` / `7,899` | `44` | `142` | OK | `ContactPage,BreadcrumbList` | Asset hash refs only | **PASS** |
| 5 | `/site-map/` | `13,004` | `200` / `13,004` | `40` | `147` | OK | `CollectionPage,BreadcrumbList` | Asset hash refs only | **PASS** |
| 6 | `/wordpress-speed-optimisation/` | `15,238` | `200` / `15,238` | `37` | `149` | OK | `Service,BreadcrumbList,FAQPage` | Asset hash refs only | **PASS** |
| 7 | `/services/website-development/` | `14,786` | `200` / `14,786` | `32` | `146` | OK | `Service,BreadcrumbList,FAQPage` | Asset hash refs only | **PASS** |
| 8 | `/services/ecommerce-development/` | `14,874` | `200` / `14,874` | `33` | `146` | OK | `Service,BreadcrumbList,FAQPage` | Asset hash refs only | **PASS** |
| 9 | `/services/ai-business-automation/` | `14,388` | `200` / `14,388` | `33` | `149` | OK | `Service,BreadcrumbList,FAQPage` | Asset hash refs only | **PASS** |
| 10 | `/services/website-care-support/` | `14,770` | `200` / `14,770` | `30` | `144` | OK | `Service,BreadcrumbList,FAQPage` | Asset hash refs only | **PASS** |
| 11 | `/services/ai-search-optimisation/` | `15,264` | `200` / `15,264` | `43` | `147` | OK | `Service,BreadcrumbList,FAQPage` | Asset hash refs only | **PASS** |
| 12 | `/services/search-engine-optimisation/` | `15,759` | `200` / `15,759` | `35` | `144` | OK | `Service,BreadcrumbList,FAQPage` | Asset hash refs only | **PASS** |
| 13 | `/services/custom-web-solutions-integrations/` | `15,155` | `200` / `15,155` | `38` | `147` | OK | `Service,BreadcrumbList,FAQPage` | Asset hash refs only | **PASS** |
| 14 | `/services/ai-powered-website-development/` | `15,223` | `200` / `15,223` | `33` | `142` | OK | `Service,BreadcrumbList,FAQPage` | Asset hash refs only | **PASS** |
| 15 | `/services/branding-brand-identity/` | `14,711` | `200` / `14,711` | `33` | `147` | OK | `Service,BreadcrumbList,FAQPage` | Asset hash refs only | **PASS** |
| 16 | `/services/digital-marketing-online-growth/` | `15,252` | `200` / `15,252` | `41` | `140` | OK | `Service,BreadcrumbList,FAQPage` | Asset hash refs only | **PASS** |
| 17 | `/white-label-wordpress-support-uk/` | `10,455` | `200` / `10,455` | `32` | `146` | OK | `Service,FAQPage,BreadcrumbList` | Asset hash refs only | **PASS** |
| 18 | `/blog/` | `6,178` | `200` / `6,178` | `31` | `145` | OK | `Blog,BreadcrumbList` | Asset hash refs only | **PASS** |
| 19 | `/blog/wordpress-maintenance-checklist-uk/` | `9,541` | `200` / `9,541` | `34` | `141` | OK | `Article,BreadcrumbList` | Asset hash refs only | **PASS** |
| 20 | `/blog/woocommerce-core-web-vitals-guide-uk/` | `10,139` | `200` / `10,139` | `36` | `133` | OK | `Article,BreadcrumbList` | Asset hash refs only | **PASS** |

---

## 6. SEO, Navigation, Responsive & Technical Validation

| Dimension | Finding | Status |
|---|---|---|
| Canonical URLs & `og:url` | `20/20` local routes have exact self-referencing HTTPS trailing-slash `<link rel="canonical">` and `og:url`. `dist/404.html` has none. | **PASS** |
| `hreflang="en-GB"` & RSS autodiscovery | Present on `20/20` public routes; stripped cleanly from `dist/404.html`. | **PASS** |
| `<title>` & `<meta name="description">` | `30–45` chars (`≤ 60`) and `133–149` chars (`≤ 155`), British English (`en-GB`), zero truncation risk. | **PASS** |
| Schema.org JSON-LD | `20/20` valid JSON-LD `@graph` blocks (`WebSite: 1`, `ProfessionalService: 1`, `CollectionPage: 2`, `BreadcrumbList: 19`, `FAQPage: 14`, `AboutPage: 1`, `ContactPage: 1`, `Service: 12`, `Blog: 1`, `Article: 2`). | **PASS** |
| Homepage & top nav links | `Blog` in desktop/mobile nav (`isBlogActive` on `/blog/*`), `White-Label Agency Support` in Services dropdown (symmetrical `col-span-2`), two-card homepage strip + prerendered HTML links on `/`. | **PASS** |
| `sitemap.xml` / `robots.txt` / `rss.xml` | `20` URLs in `sitemap.xml` (`lastmod: 2026-12-08`), `robots.txt` `Allow: /` + `Sitemap:`, `rss.xml` valid XML with `2` `<item>` entries. | **PASS** |
| `llms.txt` & `llms-full.txt` | Local `dist/` covers all `20` public URLs + `/rss.xml` (**PASS**); live site still serves stale `16`-URL versions (**FAIL** until `P2.36` deployed). | **PASS (local) / DRIFT (live)** |
| Internal links | `92` prerendered internal links across `20` routes (`0` broken); live DOM checked across `180` viewport pairs (`0` unexpected links). | **PASS** |
| Legacy `301` redirects | `/wordpress-security-emergency-support/` returns `404` on live GitHub Pages (`Outcome A` `301 → /services/website-care-support/` not enforceable on GitHub Pages without Cloudflare/Hostinger). | **BLOCKED (VER-18)** |
| Responsive & accessibility | Verified locally in Task 2.36 across `9` viewports (`1440px`–`320px`, `180` pairs), keyboard/focus/Escape isolation, `>= 44px` tap targets, reduced-motion fallbacks. | **PASS (local)** |

---

## 7. Security Assessment & Task 2.33 Authentication Dependency

### 7.1 Separate Report — Task 2.33 (`WPCP-P2.33-V01`) Firebase Authentication Dependency

Fresh **read-only** live probes executed on `2026-12-08` against Firebase project **`wpcarepoint-1752875887024`** (zero settings modified, zero reset emails sent, synthetic non-owner email used):

| Firebase Live Probe | Result | Status |
|---|---|---|
| `GET /v1/projects` (`authorizedDomains`) | Returns `["wpcarepoint-1752875887024.firebaseapp.com", "wpcarepoint-1752875887024.web.app", "ais-dev-...", "ais-pre-...", "ais-mob-..."]`. **`wpcarepoint.co.uk` and `www.wpcarepoint.co.uk` are STILL MISSING.** | **BLOCKED** |
| `POST /v1/accounts:signInWithPassword` (`probe-nonexistent-check@example.invalid`) | **`HTTP 400 PASSWORD_LOGIN_DISABLED`** — Email/Password sign-in provider is **STILL DISABLED**. | **BLOCKED** |
| `GET /documents/leads` (unauthenticated Firestore REST) | **`HTTP 403`** — Properly denied by deployed Firestore security rules. | **PASS** |
| Live password reset link / owner inbox round-trip | Cannot execute while `PASSWORD_LOGIN_DISABLED` is active. | **NOT TESTED (BLOCKED)** |

**Conclusion:** Task 2.33 remains **`BLOCKED`**. Admin Email/Password login and production-domain Firebase OAuth will **not** function on `https://wpcarepoint.co.uk/` until the owner enables & saves Email/Password and adds both `wpcarepoint.co.uk` and `www.wpcarepoint.co.uk` under Authorized domains in Firebase project `wpcarepoint-1752875887024`.

### 7.2 HTTP Security Headers & Host Controls

| Header | Local Express (`server.ts`) | Live GitHub Pages (`wpcarepoint.co.uk`) | Status |
|---|---|---|---|
| `Strict-Transport-Security` | Configured in `_headers`/`.htaccess`/`vercel.json` | `max-age=31556952` (no `includeSubDomains; preload`) | **PASS (partial)** |
| `Content-Security-Policy` | Present (`PASS`) | **`null` (absent)** | **FAIL (host limitation)** |
| `X-Frame-Options` | Managed for iframe locally / `DENY` in `_headers` | **`null` (absent)** | **FAIL (host limitation)** |
| `X-Content-Type-Options` | `nosniff` (`PASS`) | **`null` (absent)** | **FAIL (host limitation)** |
| `Referrer-Policy` | `strict-origin-when-cross-origin` (`PASS`) | **`null` (absent)** | **FAIL (host limitation)** |
| `Permissions-Policy` | Present (`PASS`) | **`null` (absent)** | **FAIL (host limitation)** |
| `Cross-Origin-Opener-Policy` | Present (`PASS`) | **`null` (absent)** | **FAIL (host limitation)** |
| `X-Robots-Tag` on `404` | `noindex, nofollow` (`PASS`) | **`null` (absent)** *(HTML meta `noindex, nofollow` present)* | **WARN (host limitation)** |

*Root cause:* `server: GitHub.com` ignores `_headers`, `.htaccess`, and `vercel.json`. Full HTTP security headers require placing Cloudflare in front of the origin or completing the planned Hostinger hPanel migration (`VER-18`).

### 7.3 Dependency Security Audit (`bun audit`)

- **`bun audit`:** **FAIL (`2` transitive vulnerabilities: `1 high`, `1 low`)**
  - `@grpc/grpc-js@1.9.16` (`firebase > @firebase/firestore-compat > @firebase/firestore > @grpc/grpc-js`):
    - **High:** `GHSA-m9gg-hp2v-232j` (`getAuthContext` unauthorized certificate handling, fixed in `>= 1.13.6`).
    - **Low:** `GHSA-f596-whhp-79r4` (error messages in status messages, fixed in `>= 1.13.6`).
  - *Context (verified vs assumed):* `@grpc/grpc-js` is a Node.js gRPC transport dependency pulled by the Firebase package tree (not executed directly in the static browser bundle), but should still be updated in a separate authorised maintenance task rather than ignored.
- **Firestore Rules ESLint:** `npx eslint firestore.rules` — **PASS** (`0` findings).
- **Public Registration & Secrets:** Zero `createUserWithEmailAndPassword` calls; `/admin` returns `HTTP 404` on live site.

---

## 8. Deployment Workflow & Host Config Review

Inspected `/.github/workflows/deploy.yml` and all multi-host config files:

| File | Verified Behaviour / Risk | Status |
|---|---|---|
| `/.github/workflows/deploy.yml` | Triggers on `push` to `main` (`Decision #62`) + `workflow_dispatch`. Node `22`. Runs `npm install && npm run lint && npm run build`, then `npm run verify:build` + `touch dist/.nojekyll`, deploys `./dist` via `actions/deploy-pages@v4`. **Observations:** (1) Uses `npm install` instead of `npm ci` (less deterministic lockfile resolution); (2) runs `verify:build` twice (already chained inside `npm run build`); (3) does **not** run `npm run test:local-qa` in CI; (4) `push` to `main` deploys immediately without an approval environment gate. | **WARN** |
| `/public/.htaccess` → `dist/.htaccess` | Lines 1–8 contain Apache `RewriteRule . /index.html [L]` — **CRITICAL SOFT-404 HAZARD** if deployed unchanged to Hostinger hPanel (returns HTTP `200` `index.html` for unknown URLs instead of HTTP `404` `404.html`). Harmlessly ignored by GitHub Pages. | **FAIL for Hostinger / Ignored on GH Pages** |
| `/wrangler.jsonc` | Contains `"not_found_handling": "single-page-application"` — same soft-404 risk if used on Cloudflare Workers Assets without adjustment. | **WARN (unused on GH Pages)** |
| `/vercel.json` | Rewrites `/services/:slug*` → `/index.html` (soft-404 risk for unknown `/services/*` slugs on Vercel). Ignored by GitHub Pages. | **WARN (unused on GH Pages)** |
| `/public/_headers` → `dist/_headers` | Cloudflare Pages header syntax; ignored by GitHub Pages. | **INFO (ignored on GH Pages)** |
| `/CNAME` & `/public/CNAME` → `dist/CNAME` | Contains `wpcarepoint.co.uk` (`17 B` root without trailing newline vs `18 B` in `public/CNAME`). | **PASS (minor newline diff)** |
| `/dist/assets/aistudio/` | `13` PNG files (`~2.0 MB` of `5.8 MB` total `dist/`). Unused bloat copied from `public/assets/aistudio/`. | **WARN** |

---

## 9. Rollback Readiness

| Rollback Requirement | Current Verified State | Status |
|---|---|---|
| Local Git history in workspace | **No `.git` directory** in `/app/applet` (`ls: cannot access '.git'`). Cannot run local `git revert` or tag releases from this container. | **BLOCKED (local)** |
| Remote GitHub Pages rollback | Assumes `main` history & prior GitHub Actions `github-pages` workflow runs are retained in the owner's remote repository *(assumption — remote repo not accessible from this container)*. | **NOT TESTED** |
| Safe rollback procedure (when deploying via GitHub) | 1. Record current live commit SHA & timestamp (`Tue, 08 Dec 2026 20:41:32 GMT`) before pushing. 2. Run `git revert <commit>` on `main` (or re-run the last known-good `Deploy WPCarePoint to GitHub Pages` workflow in GitHub Actions). 3. Wait ~1–2 min for CDN propagation (`Cache-Control: max-age=600` = up to 10 min edge cache) and verify `/`, `/blog/`, `/llms.txt`, and `404`. | **DOCUMENTED** |

---

## 10. Outstanding Dependencies & Owner Approvals

| ID / Gate | Description | Owner / Party | Status |
|---|---|---|---|
| **Task 2.33 (`WPCP-P2.33-V01`)** | Save Email/Password enablement + add `wpcarepoint.co.uk` & `www.wpcarepoint.co.uk` to `authorizedDomains` on Firebase project `wpcarepoint-1752875887024`, then re-verify live login & password reset. | Owner (Firebase Console) | **BLOCKED** |
| **Owner Deploy Approval** | Explicit written authorisation to deploy the `P2.36` local delta (or full Release 1). | Owner | **PENDING** |
| **`VER-04`–`VER-06`** | UK legal entity proof, Controller/Processor determination, VAT/ICO/retention/PECR evidence, and approved legal policy pages. | Owner + Qualified UK Legal/Privacy/Tax Advisor | **BLOCKED** (`0/3` closed) |
| **`VER-18`** | Hostinger hPanel plan purchase (`NOT PURCHASED`), deployment config reconciliation (fixing `.htaccess` soft-404), HTTP security headers enablement, and legacy `301` redirect activation (`/wordpress-security-emergency-support/`). | Owner | **BLOCKED** |
| **`VER-17`** | Email DNS recovery (`MX`/`SPF`/`DKIM`/`DMARC` for `contact@wpcarepoint.co.uk`). | Owner | **`ON HOLD`** (`Decision #72`) |
| **Dependency Maintenance** | Resolve `2` transitive `@grpc/grpc-js` advisories (`GHSA-m9gg-hp2v-232j`, `GHSA-f596-whhp-79r4`) via authorised package upgrade. | Owner approval + Dev | **OPEN** |
| **Commercial / SEO Approvals** | Optional published `£` pricing, SLAs, UK phone (`020`/VoIP), written client case studies/reviews, verified `sameAs` social profiles (`Decisions #5`, `#6`, `#13`, `#54`, `#58`). | Owner | **PENDING** |

---

## 11. Final Release Recommendation

### Verdict: **`NO-GO` for Full Stage 3 Production Release (`NOT READY / NOT AUTHORISED`)**

- **Full Stage 3 / Release 1 Go-Live:** **HOLD.** Do **not** cut over hosting or declare Stage 3 complete while `VER-04`–`VER-06`, `VER-18`, `Task 2.33` Firebase live auth, missing live HTTP security headers, and `.htaccess` soft-404 rules remain unresolved.
- **Scoped Interim `P2.36` Static Update (Optional Owner Choice):** Because live `https://wpcarepoint.co.uk/` is *already* serving the `P2.34` `20`-route build on GitHub Pages, the **`P2.36` delta** (`index.html` nav/homepage links + `llms.txt` + `llms-full.txt` + re-hashed JS/CSS chunks) is **technically safe and verified locally (`PASS` on 180 Playwright checks)** — *provided* the owner accepts that:
  1. Admin Email/Password login remains non-functional on `wpcarepoint.co.uk` until Task 2.33 is saved in Firebase Console.
  2. GitHub Pages continues serving without custom CSP/XFO/XCTO/Referrer-Policy headers until Cloudflare or Hostinger is configured.
  3. Rollback must be executed via the remote GitHub repository (no `.git` inside this workspace).

**Action Taken:** Stopped after read-only audit. **No deployment performed.** Awaiting explicit owner instruction before any release or modification.
