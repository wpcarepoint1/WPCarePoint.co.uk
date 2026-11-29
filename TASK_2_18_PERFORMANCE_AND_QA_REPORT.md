# WPCarePoint.co.uk — Task 2.18 Motion Performance Audit & Bundle Optimisation Report (`WPCP-P2.18-V01`)

**Prompt ID:** `WPCP-P2.18-V01`  
**Date:** `2026-11-29`  
**Stage / Task:** `Stage 2: Design & Development — Task 2.18: Motion Performance Audit & Bundle Optimization`  
**Scope:** Local repository & local QA verification only (`Production deployment: NOT AUTHORISED`)  
**Stage 3 Launch Readiness Verdict:** **`NOT READY`**

---

## 1. Executive Summary

Task `2.18` audited the Task `2.17` Vite/React runtime, bundle graph, CSS scanner output, motion observers, scroll handlers, asset loading, and font waterfall, then implemented targeted performance optimisations while **preserving 100% of the approved `P2.17` visual and interactive motion experience** (`0` animations removed on desktop; ambient infinite float/glow animations cleanly gated to desktop `min-width: 768px`, and full `prefers-reduced-motion: reduce` parity retained).

The primary root cause of the `554.35 kB` main bundle (`156.44 kB` gzip) was an environment leak (`SHELL NODE_ENV=development`) causing Vite production builds to bundle **`react-dom-client.development`**, **`react/jsx-dev-runtime` (`jsxDEV`)**, and **`486` `{fileName, lineNumber}` debug transforms**, compounded by static imports of all homepage sections and data inside `/src/App.tsx`, unused `"motion"` in `package.json`, tiny icon micro-chunks (`0.15 kB`–`0.24 kB`), per-element `IntersectionObserver` + window `scroll` listeners, uncached `scrollHeight` layout reads on scroll ticks, static idle `will-change`, and a duplicate Google Fonts `<link rel="preload" as="style">` request.

Resolving these defects reduced initial client JS transferred on `/` by **`42.1%` raw (`-35.5%` gzip)**, on `/services/` by **`47.3%` raw (`-38.9%` gzip)**, on `/services/website-development/` by **`41.0%` raw (`-32.9%` gzip)**, and on `/contact/` by **`47.6%` raw (`-39.1%` gzip)**, reduced `dist/assets/` total from **`1.5M` to `1.2M`**, eliminated Vite's `>500 kB` chunk warning and `/services/` CLS (`0.0155 -> 0`), and cut local Chromium LCP on subpages by **`14.3%–22.5%`**.

---

## 2. Performance Issues Discovered During Audit

1. **CRITICAL — Development React Runtime Leak (`NODE_ENV=development`):** Container environment exported `NODE_ENV=development`, causing plain `vite build` to emit `react-dom-client.development` + `react/jsx-dev-runtime` (`jsxDEV`) with `486` JSX debug `{fileName, lineNumber}` objects across `dist/assets/`, inflating the main entry chunk to `554.35 kB` (`156.44 kB` gzip) and triggering Vite's `>500 kB` warning.
2. **Homepage Code Bundled Globally (`src/App.tsx`):** `HeroSection`, `ServicesSections`, `TrustAndProcessSections`, and `CtaSection` (plus `HOMEPAGE_FAQS` and `WHY_CHOOSE_POINTS`) were statically imported in `/src/App.tsx`, forcing all `15` subpages and `404` to download homepage-only code and copy.
3. **Unused Package & Sub-1 KB Micro-Chunks:** `"motion": "^12.23.24"` remained in `/package.json` (`0` source imports), and Vite's default chunking split individual `lucide-react` icons into `0.15 kB` (`arrow-left`) and `0.24 kB` (`compass`) micro-chunks.
4. **Per-Element Scroll Listeners & Uncached Layout Reads (`MotionPrimitives.tsx`):** Each `FadeInUpOnScroll` created its own `IntersectionObserver`, `scroll`, and `hashchange` listener, while `ScrollProgressBar` read `document.documentElement.scrollHeight - window.innerHeight` inside every `requestAnimationFrame` scroll tick.
5. **Over-Broad Tailwind Scanner, Static `will-change` & Mobile Ambient Glow (`src/index.css`, `CtaSection.tsx`):** Tailwind CSS v4 scanned `.md`/script directories outside `src/`/`index.html`, idle `.wpc-reveal` elements held permanent `will-change: transform, opacity`, and `.wpc-float-ambient` / `.wpc-cta-ambient` ran continuous blur/float keyframes on small mobile viewports (`<768px`).
6. **Duplicate Font Request & Unneeded Sync Secondary Hero Decoding (`index.html`, `HeroSection.tsx`):** `<link rel="preload" as="style">` duplicated `<link rel="stylesheet" media="print" onload="this.media='all'">` against `fonts.googleapis.com`, and secondary Tier-2 hero showcase thumbnails used `decoding="sync"` instead of `decoding="async"`.

---

## 3. Optimisations Implemented

| Target File | Optimisation Applied |
|---|---|
| `/package.json` & `/vite.config.ts` | Removed unused `"motion"` dependency; enforced `NODE_ENV=production` in `npm run build` and `defineConfig(({command}) => ...)` + `define: {'process.env.NODE_ENV': JSON.stringify('production')}` in `/vite.config.ts` (guaranteeing `0` dev React chunks and `0` `fileName:`/`jsxDEV` refs even under `compile_applet`). Added `manualChunks` (`react-vendor`, `ui-icons`, `ui-shared`) eliminating sub-1 KB micro-chunks, and added per-route `<link rel="modulepreload">` injection across all `16` prerendered HTML files (`dist/404.html` preloads shared base chunks only) to remove dynamic-import waterfalls. |
| `/src/components/home/HomePageView.tsx`, `/src/routeLoader.ts`, `/src/App.tsx` | Extracted homepage sections into `/src/components/home/HomePageView.tsx` and dynamically loaded it in `/src/routeLoader.ts` (`case 'home'`), isolating homepage code/data from all `15` subpages and `404`. |
| `/src/components/MotionPrimitives.tsx` | Replaced `N` observers/listeners in `FadeInUpOnScroll` with **one shared singleton `IntersectionObserver`** and a passive `pendingReveals` scroll/hash registry that auto-detaches once all page elements settle. Cached `cachedMaxScroll` in `ScrollProgressBar` via `ResizeObserver` on `document.documentElement` + `resize` listener, eliminating per-frame `scrollHeight` layout reads. Made `ensureMotionReadyClass()` idempotent. |
| `/src/index.css` & `/src/components/ui/CtaSection.tsx` | Scoped Tailwind v4 scanning (`@import "tailwindcss" source(".");` + `@source "../index.html";`), removed static `will-change` from idle `.wpc-reveal` elements, gated `.wpc-float-ambient` / `.wpc-cta-ambient` animations to `@media (min-width: 768px)`, and added `hidden md:block` to CTA ambient glow in `/src/components/ui/CtaSection.tsx`. |
| `/index.html` & `/src/components/sections/HeroSection.tsx` | Removed redundant Google Fonts `<link rel="preload" as="style">` (keeping non-blocking `media="print" onload="this.media='all'"` + `<noscript>`), and updated secondary Tier-2 hero showcase images to `decoding="async"` while preserving `loading="eager"`, `decoding="sync"`, `fetchPriority="high"`, and HTML `<link rel="preload" as="image">` for the primary hero WebP. |
| `/scripts/qa-local-server.mjs` | Extended Section 4 Playwright QA with route chunk-isolation checks on `/contact/`, sub-1 KB micro-chunk guard (`0` allowed), Google Fonts request ceiling (`<= 1`), on-demand SPA route chunk loading (`/contact/ -> /about/`), and mobile ambient `display: none` verification (`390px`). |

---

## 4. P2.17 Animations Preserved or Adjusted

- **Preserved Full-Fidelity Desktop & Interactive Motion (`0` Visual Regressions):** Scroll-reactive floating `.wpc-header-rail`, `scaleX` nav & footer underlines, Mega-Menu & staggered Mobile Drawer, instant `opacity: 1` `<h1>` with `.wpc-hero-stagger` choreography, interactive `#services-overview` active tab bar + `.wpc-panel-enter`, `.01`–`.04` desktop connecting progress rails (`.wpc-process-line`), `StaggerGrid`/`StaggerItem` card reveals, FAQ grid/chevron transitions, spring clipboard feedback (`.wpc-icon-pop`), `Back to top` smooth/reduced-motion scroll, route transition (`.wpc-route-enter`), and `@media (prefers-reduced-motion: reduce)`.
- **Mobile Discipline Adjustment (`<768px` only):** Subtle continuous ambient background glow/float (`.wpc-float-ambient`, `.wpc-cta-ambient`) now runs exclusively on desktop (`>=768px`) to protect mobile GPU/battery efficiency while keeping all scroll reveals and interactive controls smooth on mobile.

---

## 5. Build Bundle Comparison (`Task 2.17` vs `Task 2.18`, Vite SI `kB`)

| Build Artifact | Task `2.17` Baseline | Task `2.18` Optimised | Delta |
|---|---|---|---|
| `dist/assets/index-*.js` (Entry / Shell) | `554.35 kB` (`gzip: 156.44 kB`) | `32.79 kB` (`gzip: 8.31 kB`) | **Split into route-isolated shell + shared chunks (no `>500 kB` chunk)** |
| `dist/assets/react-vendor-*.js` | *(embedded in `index-*.js` dev React)* | `218.25 kB` (`gzip: 68.14 kB`) | Clean production React 19 cache chunk |
| `dist/assets/ui-icons-*.js` | *(scattered `0.15–0.24 kB` micro-chunks)* | `6.04 kB` (`gzip: 2.54 kB`) | **`0` sub-1 KB micro-chunks** |
| `dist/assets/ui-shared-*.js` | *(embedded across main + pages)* | `26.60 kB` (`gzip: 9.02 kB`) | Shared `SectionHeading`, `FaqAccordion`, `CtaSection` |
| `dist/assets/HomePageView-*.js` | *(eager inside `554.35 kB` main JS)* | `37.29 kB` (`gzip: 7.69 kB`) | Loaded **only** on `/` (removed from `15` subpages & `404`) |
| `dist/assets/index-*.css` | `67.03 kB` (`gzip: 11.73 kB`) | `66.65 kB` (`gzip: 11.64 kB`) | `-0.38 kB` (`-0.09 kB` gzip) |
| `dist/assets/DedicatedServicePage-*.js` | `49.88 kB` (`gzip: 8.39 kB`) | `33.00 kB` (`gzip: 6.54 kB`) | **`-33.8%` raw (`-22.1%` gzip)** |
| `dist/assets/ServicesHubView-*.js` | `37.51 kB` (`gzip: 9.60 kB`) | `28.42 kB` (`gzip: 8.36 kB`) | **`-24.2%` raw (`-12.9%` gzip)** |
| `dist/assets/AboutPageView-*.js` | `37.11 kB` (`gzip: 9.06 kB`) | `28.37 kB` (`gzip: 8.20 kB`) | **`-23.6%` raw (`-9.5%` gzip)** |
| `dist/assets/ContactPageView-*.js` | `33.47 kB` (`gzip: 8.31 kB`) | `24.26 kB` (`gzip: 7.31 kB`) | **`-27.5%` raw (`-12.0%` gzip)** |
| `dist/assets/SiteMapPageView-*.js` | `23.43 kB` (`gzip: 6.46 kB`) | `18.69 kB` (`gzip: 5.84 kB`) | **`-20.2%` raw (`-9.6%` gzip)** |
| `dist/assets/NotFoundPageView-*.js` | `6.24 kB` (`gzip: 1.60 kB`) | `4.20 kB` (`gzip: 1.29 kB`) | **`-32.7%` raw (`-19.4%` gzip)** |
| `dist/assets/dedicatedServicePagesData-*.js` | — | `96.97 kB` (`gzip: 31.33 kB`) | Loaded only on the `6` dedicated services |
| `dist/assets/supportingServicePagesData-*.js` | — | `85.60 kB` (`gzip: 27.95 kB`) | Loaded only on the `5` supporting services |
| `dist/assets/` Directory Total | `1.5M` | `1.2M` | **`-0.3M` (`-20%` total assets dir)** |

---

## 6. Local Chromium Lab Benchmark Comparison (`1440×900`, `dist/` + `tsx server.ts`)

*Note: Timings below are controlled **local Chromium lab observations** measured against the compiled local preview server, NOT field real-user CrUX Core Web Vitals.*

| Route | Metric | `P2.17` Baseline | `P2.18` Optimised | Delta |
|---|---|---|---|---|
| **`/` (Home)** | Initial JS (`KiB` / reqs) | `541.37 KiB` (`1` req) | `313.47 KiB` (`5` preloaded chunks) | **`-42.1%` raw** (`~156.44 -> ~100.85 kB` gzip) |
| | LCP / CLS | `564 ms` / `0` | `544 ms` / `0` | `-3.5%` LCP / `0` CLS |
| **`/services/`** | Initial JS (`KiB`) | `578.00 KiB` | `304.80 KiB` | **`-47.3%` raw** (`~166.04 -> ~101.52 kB` gzip) |
| | DCL / LCP / CLS | `219 ms` / `552 ms` / `0.0155` | `127 ms` / `428 ms` / **`0`** | **`-22.5%` LCP**, **CLS `0`** |
| **`/services/website-development/`** | Initial JS (`KiB`) | `685.17 KiB` | `403.97 KiB` | **`-41.0%` raw (`-32.9%` gzip)** |
| | DCL / LCP / CLS | `215 ms` / `540 ms` / `0` | `174 ms` / `428 ms` / `0` | **`-20.7%` LCP**, `0` CLS |
| **`/contact/`** | Initial JS (`KiB`) | `574.20 KiB` | `300.74 KiB` | **`-47.6%` raw (`-39.1%` gzip)** |
| | DCL / LCP / CLS | `202 ms` / `504 ms` / `0` | `172 ms` / `432 ms` / `0` | **`-14.3%` LCP**, `0` CLS |

- External Google Fonts stylesheet request confirmed reduced cleanly to **`1`** non-blocking fetch (`0` duplicate preload); `0` console errors/warnings across all runs.

---

## 7. Automated QA, Build & Visual Verification Results (`PASSED`)

- **`npm run lint` (`tsc --noEmit`):** Exit code `0`.
- **`npm run build` (`NODE_ENV=production vite build && npm run verify:build`):** `1,691` modules transformed in `753ms`; `0` Vite `>500 kB` chunk warnings; `0` `fileName:`/`jsxDEV` dev-React signatures; `verify:build` passed cleanly (`16` canonical routes, noindex `dist/404.html`, `16`-URL `sitemap.xml`).
- **`npm run test:local-qa` (`/scripts/qa-local-server.mjs`):**
  - `✅` `16/16` canonical routes `HTTP 200`; `6/6` unknown paths `HTTP 404` + `X-Robots-Tag: noindex, nofollow`.
  - `✅` All `112` route-viewport pairs (`16 × 7` from `1440×900` down to `320×640`) passed with `0` overflow, `0` console/page/network errors, `0` broken images.
  - `✅` Task `2.17` motion/scroll/CLS/mega-menu/`Back to top`/reduced-motion checks passed + Task `2.18` chunk-isolation (`/contact/` loads zero `HomePageView`/`ServicesHubView`/`AboutPageView`/service-data chunks), `0` micro-chunks, `<= 1` Google Fonts fetch, SPA on-demand `AboutPageView` chunk load, and `390px` mobile ambient hiding passed.
- **Visual Screenshot Audit:** Inspected rendered `home-desktop.png`, `home-mobile.png`, and `services-desktop.png` captures (`0` layout shifts or cropped elements; temporary screenshot artifacts deleted cleanly).

---

## 8. Remaining Minor Performance Observations

1. **External Google Fonts (`fonts.googleapis.com` / `fonts.gstatic.com`):** Remains an external CDN dependency (logged in `#58` / `VER-06`) — self-hosting `WOFF2` subsets later would remove external font DNS/TLS latency and simplify GDPR documentation.
2. **Grouped Service Data Modules (`dedicatedServicePagesData` `96.97 kB`, `supportingServicePagesData` `85.60 kB`):** Cleanly split between the `6` core vs `5` supporting services and absent on `/`, `/services/`, `/about/`, `/contact/`, `/site-map/`, and `404`; further per-slug data splitting can wait unless analytics/budgets warrant it.
3. **Vite 8 `vite.config.ts` Native CJS `__dirname` Note:** Non-runtime build warning only (does not enter browser bundle).

---

## 9. Stage 3 Launch Readiness Verdict: **`NOT READY`**

Optimisations are **local repository and QA verified only**. Stage 3 deployment remains **`NOT READY` / `NOT AUTHORISED`** pending:
1. Urgent live mail DNS audit (`MX` / `TXT` returning empty on `ns1/ns2.dns-parking.com` vs `contact@wpcarepoint.co.uk` — `VER-17` / `VER-18`).
2. `VER-04`–`VER-06` Legal/GDPR documentary evidence & advisor sign-off (Data Controller role, numerical retention periods, ICO/VAT/registration completion, Google Fonts decision, legal review).
3. Hostinger hPanel plan purchase & verification (`VER-18`), rollback test, legacy `301`/`410` activation (including cleared Outcome A `/wordpress-security-emergency-support/` -> `/services/website-care-support/`), and formal Stage 3 approval.
