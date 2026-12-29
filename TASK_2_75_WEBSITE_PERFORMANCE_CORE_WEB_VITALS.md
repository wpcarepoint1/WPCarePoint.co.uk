# Task 2.75 — Website Performance, Core Web Vitals & Frontend Experience Optimisation (`WPCP-P2.75-V01`)

**Project:** WPCarePoint.co.uk Rebuild & Reopening  
**Stage:** Stage 2 ONLY (Local implementation only — no production deployment or infrastructure changes)  
**Task ID:** `WPCP-P2.75-V01` (confirmed next valid ID after `WPCP-P2.74-V01`)  
**Task Type:** Performance Engineering, Rendering Stability & Frontend Optimisation  
**Status:** Completed Locally — Build, Lint, Unit Tests, Preload Alignment & SEO/Schema Parity Passed (Real-Browser / Field CWV Pending)

---

## 1. Scope & Governance Preservation

- **Preserved verbatim:** All visual design, interactive diagrams, compositions, and animations from `WPCP-P2.73-V01`, and all per-page SEO, SXO, AIO, GEO, canonical, schema, and internal-linking work from `WPCP-P2.74-V01`.
- **Unchanged systems & boundaries:** Zero DNS, hosting, email, API, database, auth, or production deployment changes; zero new npm dependencies; master `8192×8192` logo `/public/assets/aistudio/WPCarePoint_logo_aa1597be.png` untouched and excluded from `dist/`; `/contact/` remains email-only (`Decision #54`); password-only `/69admin/`, `/login/`, and `/account/` preserved; zero affiliate code; `VER-17` remains `ON HOLD`; `Stage 3` remains `NOT READY / NOT AUTHORISED`; **no `Decision #76`** added (`Decisions #1–#75` preserved verbatim).
- **Honest measurement notice:** No headless browser binary (`chromium`, `google-chrome`, `firefox`, or `playwright`) is installed in this container (`NO_BROWSER_BIN`). No Lighthouse scores or synthetic LCP/INP/CLS/TBT numbers have been fabricated.

---

## 2. Bottlenecks Identified

1. **Duplicate / non-optimal hero hover prefetching (`src/routeLoader.ts`):** `warmRouteHeroImage()` always prefetched `.webp` assets even on AVIF-capable browsers and did not align responsive widths for the two `diagnostic-frame` service routes.
2. **Over-eager Services shell prefetching (`src/routeLoader.ts`, `src/components/layout/SiteHeader.tsx`):** Hovering Services header/menu triggers downloaded both `ServicesHubView` and `DedicatedServicePage` simultaneously instead of only the target shell.
3. **Desktop hero preload `imagesizes` mismatch (`vite.config.ts`):** Dedicated service routes did not pass the matching `heroSizes` to `renderPrerenderFigure(...)` and `buildWebpPreloadTag(...)`, causing a mismatch for `diagnostic-frame` routes (`website-care-support`, `ai-search-optimisation`) vs standard `50vw` routes.
4. **Heavy Three.js mascot loading on constrained networks & early pointer nudges (`src/components/home/HeroMascot3D.tsx`):** The `mascotRig` chunk (`570.26 KiB` raw / `142.05 KiB` gz) could be triggered early on `saveData`/`2g`/`slow-2g` connections or by an immediate passive `pointermove`.
5. **Eagerly bundled interactive diagrams (`src/components/service-detail/ServiceSections.tsx`):** `ServiceVisualDiagrams` (`18.27 KiB` raw / `6.45 KiB` gz) loaded upfront with every dedicated service page even though it renders below the fold.
6. **Sub-optimal LCP image decoding & redundant compositing (`backdrop-blur-*`, `transition-all`):** Eager hero images used `decoding="async"` instead of `decoding="sync"`, 11 non-sticky/solid cards, captions, and jump navs applied unnecessary `backdrop-blur-sm` / `backdrop-blur-xs`, and interactive controls used broad `transition-all`.

---

## 3. Changes Implemented (16 Files)

### A. Asset Preloading & Route Splitting
- **`/src/routeLoader.ts`**: Added cached minimal 1×1 AVIF data-URI decode probe (`detectAvifSupport()` / `getHeroPrefetchExt()`). Updated `warmRouteHeroImage()` to prefetch AVIF first (falling back to WebP only when unsupported) with responsive breakpoint matching (`-420`, `-800`, or full, including `diagnostic-frame` routes `/services/website-care-support/` and `/services/ai-search-optimisation/`). Split `prefetchServiceShell(target: 'detail' | 'hub' = 'detail')`.
- **`/src/components/layout/SiteHeader.tsx`**: Updated all 6 Services hub/dropdown/drawer triggers to call `prefetchServiceShell('hub')`. Replaced `transition-all` on the mobile hamburger button and `Menu`/`X` icons with explicit `transition-[border-color,color,transform]` and `transition-[opacity,transform]`.
- **`/vite.config.ts`**: Computed `heroSizes` matching `ServicePageHero` `heroVariant` (`'(max-width: 1024px) 100vw, 1024px'` for `website-care-support` & `ai-search-optimisation`; `'(max-width: 1024px) 100vw, 50vw'` for the other 9 dedicated service routes) and passed it to both `renderPrerenderFigure(...)` and `buildWebpPreloadTag(...)`.

### B. JavaScript Deferral & Code Splitting
- **`/src/components/home/HeroMascot3D.tsx`**: Added `navigator.connection` guard (`saveData`, `2g`, `slow-2g`) to skip automatic passive WebGL/Three.js (`mascotRig` + `HeroMascotCanvas`) downloads on constrained networks, and deferred passive window `pointermove` binding via `requestIdleCallback` (`timeout: 2200`, fallback `setTimeout` `1600ms`). Direct card hover/touch/Wave/Pause/keydown/pointerdown/scroll remain immediate.
- **`/src/components/service-detail/ServiceSections.tsx`**: Converted `ServiceVisualDiagram` to `React.lazy(...)` + `<Suspense>` with a fixed minimum-height skeleton (`min-h-[380px] sm:min-h-[330px]`) matching the diagram frame to prevent CLS. Removed `backdrop-blur-sm` from non-sticky `ServiceJumpNav` (`bg-white`) and `backdrop-blur-xs` from dark process cards over static CSS grid (`bg-[#064357]`, selected `bg-[#0d4d63]`, hover `hover:bg-[#0b4a60]`). Replaced `transition-all` with explicit compositor-friendly properties across suitability links, arrow badges, capability cards, care view toggles, process cards, and related cards.

### C. LCP Decoding, Compositing & Transition Hygiene
- **`/src/components/service-detail/ServicePageHero.tsx`**: Switched eager LCP `HeroPicture` to `decoding="sync"`; replaced solid caption `bg-white/95 backdrop-blur-sm` with `bg-white`.
- **`/src/components/ui/ResponsivePicture.tsx`**: Switched `decoding={isEager ? 'sync' : 'async'}`; removed redundant `backdrop-blur-sm` from default `captionClassName` (`bg-white`).
- **`/src/components/sections/HeroSection.tsx`**: Switched eager homepage LCP hero image (`hero_wp_studio_1795994143557`) to `decoding="sync"`; replaced `transition-all` on arrow badge spans with `transition-[background-color,border-color,color,transform]`.
- **`/src/components/services-hub/ServicesHubView.tsx`**: Switched eager hero image to `decoding="sync"`; removed `backdrop-blur-sm` on `<figcaption>` and `backdrop-blur-xs` on dark process cards; replaced `transition-all` on filter buttons, icons, arrow badges, process cards, and stage numbers.
- **`/src/components/about/AboutPageView.tsx`**: `decoding="sync"` on eager hero image; removed `backdrop-blur-sm` on caption and `backdrop-blur-xs` + `transition-all` on dark process cards.
- **`/src/components/contact/ContactPageView.tsx`**: `decoding="sync"` on eager hero image; removed `backdrop-blur-sm` on caption and `backdrop-blur-xs` + `transition-all` on dark process cards.
- **`/src/components/sections/TrustAndProcessSections.tsx`**: Removed `backdrop-blur-xs` + `transition-all` on homepage dark process cards.
- **`/src/components/white-label/WhiteLabelPageView.tsx`**: Removed `backdrop-blur-sm` on solid white `captionClassName`.
- **`/src/components/booking/BookAppointmentPageView.tsx`**: Removed `backdrop-blur-sm` on solid white `captionClassName`.
- **`/src/components/site-map/SiteMapPageView.tsx`**: Removed `backdrop-blur-sm` on non-sticky filter `<nav>`.
- **`/src/components/blog/BlogIndexView.tsx`**: Removed `backdrop-blur-sm` on solid white `captionClassName`.

### D. Intentionally Retained Well-Optimised Systems
- `ScrollReveal` (compositor-only, zero blur repaint), `BorderBeam` (static mask gradient, no `@property` loop), `SpotlightCard` & `InteractiveTiltFrame` (direct CSS vars, zero React re-renders), `ScrollProgressBar` (`ResizeObserver` + `scale3d`), `useScrollSpy` (`requestAnimationFrame`), `/public/wpc-clarity.js` (`1.75 KiB`, host-gated + idle-deferred), and `inlineStylesheets()` in `vite.config.ts` (eliminates render-blocking CSS RTT on first load).
- Avoided adding `content-visibility: auto` to prevent sticky positioning, scroll-spy, and anchor-scroll instability.

---

## 4. Exact Before-vs-After Bundle Measurements

Measured on identical Node `zlib` script against `dist/assets/` (binary KiB; Vite decimal kB noted where relevant):

| Asset / Chunk | Before (Raw / Gzip) | After (Raw / Gzip) | Delta / Notes |
| --- | --- | --- | --- |
| `DedicatedServicePage` | `72.26 KiB` / `16.48 KiB` *(73.99 / 16.90 kB)* | `55.57 KiB` / `11.45 KiB` *(56.89 / 11.74 kB)* | **`-16.69 KiB` raw (`-23.1%`), `-5.03 KiB` gz (`-30.5%`)** |
| `ServiceVisualDiagrams` *(new lazy chunk)* | Bundled upfront (`0`) | `18.27 KiB` / `6.45 KiB` *(18.70 / 6.62 kB)* | Deferred until diagram section renders |
| `ServicesHubView` | `28.97 KiB` / `7.07 KiB` | `29.22 KiB` / `7.10 KiB` | Explicit transition class strings (`+0.03 KiB` gz) |
| `HomePageView` | `69.79 KiB` / `14.10 KiB` | `70.27 KiB` / `14.30 KiB` | Network & idle deferral guards in `HeroMascot3D` |
| `index-*.js` | `58.29 KiB` / `14.51 KiB` | `58.39 KiB` / `14.54 KiB` | AVIF probe & split `prefetchServiceShell` |
| `ui-shared` | `79.16 KiB` / `23.08 KiB` | `80.16 KiB` / `23.59 KiB` | Minor shared chunking shift (`+0.51 KiB` gz) |
| `ui-icons` | `26.40 KiB` / `8.59 KiB` | `26.40 KiB` / `8.59 KiB` | Unchanged |
| `react-vendor` | `213.11 KiB` / `65.84 KiB` | `213.11 KiB` / `65.84 KiB` | Unchanged |
| `index-*.css` | `145.09 KiB` / `23.59 KiB` | `147.66 KiB` / `23.78 KiB` | `+0.19 KiB` gz (explicit transitions & solid hex colors) |
| `mascotRig` | `570.26 KiB` / `142.05 KiB` *(583.95 / 146.55 kB)* | `570.26 KiB` / `142.05 KiB` | Now gated against `saveData`/`2g`/`slow-2g` & early passive hover |

*Note on CSS `backdrop-filter` count:* The compiled stylesheet still emits `12` utility/drawer/admin rules (`SiteHeader` mobile drawer & modal overlays), while **11** redundant runtime `backdrop-blur-sm` / `backdrop-blur-xs` usages on public cards, captions, and non-sticky nav bars were removed from the DOM.

### Media, Brand & Font Inventory (Verified in `dist/`)
- **Self-hosted Latin variable fonts (`3` WOFF2, `93.47 KiB` total):** `dm-sans-latin` (`36.07 KiB`), `jetbrains-mono-latin` (`30.70 KiB`), `plus-jakarta-sans-latin` (`26.71 KiB`); `2` primary fonts (`DM Sans`, `Plus Jakarta Sans`) preloaded in `<head>`.
- **Photography (`src/assets/images/`):** `12` unique JPG bases — all `12` actively referenced (`refs=2..12`, `0` unused), `7` variants each (`84` files copied to `dist/src/assets/images/`). By format across `dist/`: `.avif` `36` files (`905.53 KiB`), `.webp` `38` files (`1,601.50 KiB`), `.jpg` `12` files (`1,449.55 KiB`), `.png` `6` files (`191.61 KiB`).
- **Brand icons (`dist/assets/brand/`):** `apple-touch-icon.png` (`21.9 kB`), `favicon-32x32.png` (`2.4 kB`), `favicon-64x64.png` (`6.8 kB`), `wpcarepoint-logo-96/192/512.png` and `96/192.webp` (`5.3–119.9 kB`). `dist/assets/aistudio/` confirmed absent (`false`).
- **Future optimisation candidate:** `surrey_tech_office_exterior_1796933257046` is the heaviest image set (`752.1 KiB` across 7 variants: `138.10 KiB` AVIF / `183.88 KiB` WebP / `229.31 KiB` JPG) and should be considered for re-compression when image processing tooling (`sharp` / CLI encoders) is available.

---

## 5. Verification Results

| Check | Result |
| --- | --- |
| `compile_applet` | **PASS** — `Build succeeded - the applet is compiled` |
| `lint_applet` (`tsc --noEmit`) | **PASS** — `Linting completed successfully` (`0` errors) |
| `npm run build && node scripts/verify-build-artifacts.mjs` | **PASS** — `1863 modules transformed`, built in `3.00s`, `31 routes`, preserved noindex `dist/404.html`, safe `dist/.htaccess`, `31-URL sitemap parity`, zero staging/internal leaks |
| Unit Tests (`growthAnalytics`, `conversion`, `account`) | **PASS** — **`31/31`** (`10/10` + `11/11` + `10/10`) |
| Preload `imagesizes` Alignment (Node check over `dist/`) | **PASS** — **`6/6`** checked routes match 1:1 (`/` `58vw`, `website-development` `50vw`, `website-care-support` `1024px`, `ai-search-optimisation` `1024px`, `wordpress-speed-optimisation` `50vw`, `services/` `50vw`) |
| Prerendered SEO & Schema Parity (`/services/` + 11 dedicated) | **PASS** — **`12/12`** (`0` failed: canonical, `og:title === title`, valid JSON-LD, unique titles, descriptions, and H1s) |
| Asset Hygiene & Secret/Brand Scan | **PASS** — `dist/assets/aistudio` absent (`false`), `0` scan hits |
| Automated Headless Browser / Lighthouse / Field CWV | **Pending (`NO_BROWSER_BIN`)** — No browser binary in container |

---

## 6. Pending Verification & Recommendations

1. **Real-browser & Field CWV Measurement:** Run Lighthouse (mobile & desktop) and inspect real-user LCP, INP, CLS, FCP, and TBT in preview / staging (Chrome DevTools Performance panel, PageSpeed Insights / Search Console CrUX after launch) once deployed to a browser-accessible environment.
2. **Visual Smoke Check:** Confirm lazy-loaded `ServiceVisualDiagrams` skeleton-to-diagram transition causes no visible jump, and verify solid dark process cards and crisp non-blurred captions across desktop and mobile viewports.
3. **Optional Future Asset Pass:** Re-compress `surrey_tech_office_exterior_1796933257046` when image encoding tooling is available.
4. **Next Valid Task ID:** `WPCP-P2.76-V01`.
