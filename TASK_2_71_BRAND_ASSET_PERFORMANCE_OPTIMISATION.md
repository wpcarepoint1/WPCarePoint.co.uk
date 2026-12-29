# WPCP-P2.71-V01 — Brand Asset Optimisation & Website Performance Enhancement

**Project:** WPCarePoint.co.uk Rebuild & Reopening  
**Stage:** Stage 2 ONLY (Stage 3 remains `NOT READY / NOT AUTHORISED`)  
**Task ID:** `WPCP-P2.71-V01`  
**Status:** `COMPLETED LOCALLY` (manual visual/Lighthouse browser checks and live hosting/Supabase actions pending)  
**Date:** 2026-12-25  
**Next Valid Task ID:** `WPCP-P2.72-V01`  
**Governance:** `Tasks 1.1–2.70-V02` and `Decisions #1–#75` preserved verbatim (**no `Decision #76` created**; `VER-17` strictly `ON HOLD`).

---

## 1. Objective & Scope

Optimised WPCarePoint's newly integrated brand logo and studio image delivery pipeline, aligned preload/favicon/JSON-LD metadata, excluded the raw `8192×8192` logo attachment from production builds, and tightened static asset MIME/cache headers—without altering existing page design, copy, routes, customer/admin workflows, security policy, or brand palette (`#00749c`, `#003b4f`, `#00b2d4`, `#f7f9fa`, `#2e2e2e`, `#57626c`).

---

## 2. Original Source Logo Preservation

- **Preserved untouched on disk:** `/public/assets/aistudio/WPCarePoint_logo_aa1597be.png`
  - Dimensions: `8192×8192` RGBA PNG (`67.1M` pixels ≈ `268 MB` decoded RAM)
  - File size: `1,509,976 B` (`1.44 MiB`)
  - Trimmed artwork bounding box: `6248×5576+972+1308`, recentered cleanly onto a `6800×6800` square canvas before Lanczos downscaling.
- **Zero active runtime references:** Confirmed `0` references to `WPCarePoint_logo_aa1597be` across `src/`, `server.ts`, `index.html`, `vite.config.ts`, `public/`, and all `31` prerendered HTML files in `dist/`.
- **Production build exclusion:** Restored `fs.rmSync(distAiStudioAttachments, ...)` in `vite.config.ts` and strict absence assertion in `scripts/verify-build-artifacts.mjs` so `dist/assets/aistudio/` is never deployed (`dist/assets/aistudio` does not exist).

---

## 3. Optimised Brand Assets (`/public/assets/brand/`)

Generated 8 actively referenced production brand assets (total **`213,461 B` / ~`208 KB`**, a **`-85.9%`** total directory footprint vs the single `1,509,976 B` source PNG; unreferenced `wpcarepoint-logo-512.webp` was removed):

| File | Dimensions | Format / Mode | Exact Bytes | Role |
| :--- | :--- | :--- | ---: | :--- |
| `wpcarepoint-logo-96.webp` | `96×96` | WebP (`srgba`) | `5,448` | Header/footer/UI `<picture>` `1x` primary (`-99.64%` vs source) |
| `wpcarepoint-logo-96.png` | `96×96` | PNG (`srgba`) | `12,268` | Header/footer/UI `1x` fallback & bootstrap fallback |
| `wpcarepoint-logo-192.webp` | `192×192` | WebP (`srgba`) | `11,802` | Header/footer/UI `<picture>` `2x` HiDPI primary (`-99.22%` vs source) |
| `wpcarepoint-logo-192.png` | `192×192` | PNG (`srgba`) | `29,296` | Header/footer/UI `2x` HiDPI fallback |
| `wpcarepoint-logo-512.png` | `512×512` | PNG (`srgba`) | `122,811` | `Organization.logo` structured data (JSON-LD) |
| `favicon-32x32.png` | `32×32` | PNG (`srgba`) | `2,461` | Browser favicon (`32×32`) |
| `favicon-64x64.png` | `64×64` | PNG (`srgba`) | `6,934` | High-DPI browser favicon (`64×64`) |
| `apple-touch-icon.png` | `180×180` | PNG (`srgb`, solid `#ffffff` bg) | `22,441` | iOS Home Screen / Safari Touch Icon (`180×180`) |
| **Total (8 files)** | — | — | **`213,461`** | Every file verified present and referenced |

**Logo visual check:** Inspected `wpcarepoint-logo-96.png`, `wpcarepoint-logo-192.png`, `favicon-64x64.png`, and `apple-touch-icon.png` directly—crisp edges, accurate geometry, proper padding, zero clipping.

**UI integration updates:**
- `/src/components/ui/BrandLogo.tsx`: `<picture>` serving `wpcarepoint-logo-96.webp 1x, wpcarepoint-logo-192.webp 2x` with transparent PNG `srcSet` fallback; `BRAND_LOGO_ABSOLUTE_URL = 'https://wpcarepoint.co.uk/assets/brand/wpcarepoint-logo-512.png'`.
- `/index.html`: Updated `<link rel="icon">` (`32×32`, `64×64`), `<link rel="apple-touch-icon" sizes="180x180">`, and JSON-LD `"logo"` URL.
- `/src/main.tsx`: Bootstrap fallback updated to `wpcarepoint-logo-96.png` + `srcSet` `96.png 1x, 192.png 2x`.
- `/vite.config.ts`: Updated 4 JSON-LD `"logo"` entries to `wpcarepoint-logo-512.png` (`16 / 31` prerendered pages carry `Organization.logo`, all pointing to `wpcarepoint-logo-512.png`).

---

## 4. Responsive AVIF Studio Image Pipeline (`/src/assets/images/`)

Generated 36 AVIF variants (`-420.avif`, `-800.avif`, `.avif`) across all 12 studio images using ImageMagick (`q=46`, `-define heic:speed=6`, `-strip`), keeping all existing WebP and JPEG fallbacks intact (`84` total image files, **`4,034,290 B`**).

### Aggregate Savings (All 12 Studio Images)

| Tier | JPEG Fallback | WebP (Previous Primary) | AVIF (New Primary) | AVIF vs WebP | AVIF vs JPEG |
| :--- | ---: | ---: | ---: | ---: | ---: |
| Full-size | `1,484,344 B` | `981,922 B` | **`542,296 B`** | **`-44.8%`** | **`-63.5%`** |
| `800w` | — | `463,272 B` | **`274,366 B`** | **`-40.8%`** | — |
| `420w` | — | `177,492 B` | **`110,598 B`** | **`-37.7%`** | — |

### Homepage Hero Image (`hero_wp_studio_1795994143557`)

| Width Tier | JPEG | WebP | AVIF | AVIF vs WebP |
| :--- | ---: | ---: | ---: | ---: |
| Full (`1376w`) | `92,884 B` | `70,394 B` | **`31,999 B`** | **`-54.5%`** |
| `800w` | — | `32,398 B` | **`16,354 B`** | **`-49.5%`** |
| `420w` | — | `13,192 B` | **`8,007 B`** | **`-39.3%`** |

**Image quality note:** Visual inspection of decoded `hero_wp_studio_1795994143557.avif` and `surrey_tech_office_exterior` AVIFs confirmed crisp detail and zero visible banding/artifacts. (ImageMagick 6 `compare -metric PSNR` reported `11.9 dB` due to a known IM6 linear/sRGB/bit-depth quirk on AVIF; `SSIM` is unsupported in IM6.)

**Components & build pipeline updated:**
- `/src/utils/responsiveImage.ts`: Added `buildAvifSrcSet(imageUrl, fullWidth)` alongside `buildWebpSrcSet`.
- Added `<source type="image/avif" ... />` ahead of `<source type="image/webp" ... />` across all 7 `<picture>` components: `ResponsivePicture.tsx`, `PortfolioCard.tsx`, `HeroSection.tsx`, `AboutPageView.tsx`, `ServicePageHero.tsx`, `ServicesHubView.tsx`, and `ContactPageView.tsx`.
- `/vite.config.ts`: Added AVIF `<source>` in `renderPrerenderFigure`, switched `buildWebpPreloadTag` to preload AVIF `imagesrcset`, changed homepage prerender `heroStudio` loading to `'eager'`, and injected the homepage hero AVIF preload tag with `fetchpriority="high"`.

---

## 5. Fonts, Caching, Headers & Build Observations

- **Fonts (already optimal, verified):** Self-hosted variable `latin` WOFF2 in `/src/assets/fonts/` (`dm-sans-latin.woff2` `37 KB` preloaded, `plus-jakarta-sans-latin.woff2` `27 KB` preloaded, `jetbrains-mono-latin.woff2` `31 KB` not preloaded) with `font-display: swap` and metric-override fallback `@font-face` rules. Zero external Google Fonts requests.
- **Hero 3D Mascot (`HeroMascot3D.tsx`):** Verified lazy-loaded on user interaction inside a fixed-height container (prevents CLS) and respects `prefers-reduced-motion`.
- **MIME & Cache Headers:**
  - `/server.ts`: Added explicit `MIME_BY_EXT` entries (`.png`, `.jpg`, `.jpeg`, `.webp`, `.avif`, `.ico`, `.woff2`) and `Cache-Control: public, max-age=2592000` for `/assets/brand/`.
  - `/public/_headers` (verified in `dist/_headers`): Added `/assets/brand/*` `Cache-Control: public, max-age=2592000` rule above `/assets/*` immutable rule.
- **Artifact Verification (`/scripts/verify-build-artifacts.mjs`):** Restored strict `dist/assets/aistudio/` absence check, added exact 8-file existence check for `dist/assets/brand/`, and added `.avif`, `-800.avif`, `-420.avif` checks for all studio images referenced in `sitemap.xml`.
- **Production `dist/` Footprint:**
  - Total `dist/`: **`13,326,995 B`** (`186` files)
  - `dist/assets/`: **`3,771,593 B`** (`56` files)
  - `dist/assets/brand/`: **`213,461 B`** (`8` files)
  - `dist/src/assets/images/`: **`4,034,290 B`** (`84` files)
  - `dist/assets/aistudio/`: **excluded (absent)**
  - Top JS/CSS/font bundles: `AdminDashboard` (`989 KB`, admin route only), `mascotRig` (`571 KB`, interaction-lazy), `firebase-vendor` (`482 KB`), `AccountShell` (`229 KB`, account route only), `react-vendor` (`214 KB`), `index.css` (`139 KB`), `ui-shared` (`80 KB`), `HomePageView` (`70 KB`), `blogContent` (`63 KB`), `index.js` (`59 KB`).

---

## 6. Verification Results

| Check | Result | Details |
| :--- | :--- | :--- |
| TypeScript & Compile | **PASS** | `compile_applet` succeeded; `lint_applet` (`tsc --noEmit`) `0` errors |
| Unit Tests | **PASS** | `conversion.test.ts` (`11/11`); `account.test.ts` (`10/10`) |
| Production Build & Artifact Gate | **PASS** | `npm run build && node scripts/verify-build-artifacts.mjs` — `31` routes, preserved noindex `dist/404.html`, safe `dist/.htaccess`, `31`-URL sitemap parity |
| Sitemap Parity | **PASS** | `public/sitemap.xml == dist/sitemap.xml` (`31` URLs) |
| Canonical URLs in `dist/` | **PASS** | `31 / 31` exact matches |
| Live Asset MIME Types (post-restart) | **PASS** | All `8` `/assets/brand/*` files return `200` with `image/webp` or `image/png` & exact byte sizes; hero `.avif`/`.webp` return `200` with `image/avif`/`image/webp` |
| Live Route Checks | **PASS** | `34 / 34` HTTP `200` (`31` canonical + `/69admin/`, `/login/`, `/account/`); `/affiliate/`, `/account/affiliate/`, `/nonexistent-test-404/` return `404` |
| Source Logo Reference Hygiene | **PASS** | `0` references to `WPCarePoint_logo_aa1597be` in active code, `public/`, or `dist/` HTML |
| Secret Scan | **PASS** | `0` private keys, tokens, or secrets (`service_role` appears only in defensive doc comments; `1` expected scoped public Firebase client browser key in `ui-shared-*.js`) |
| Lighthouse / Headless Browser CWV | **NOT RUN (`NO_BROWSER_BIN`)** | No Chromium/Chrome/Lighthouse binary available in container; no scores fabricated |

### Note on Dev Server Restart
Before restarting the dev server, newly generated `/public/assets/brand/*` URLs fell through to Vite's `text/html` SPA fallback. Restarting via `restart_dev_server` resolved this immediately—all 8 brand files now serve their exact binary MIME types and byte lengths.

---

## 7. Pending Manual & Production Actions

1. **Manual Desktop / Tablet / Mobile QA & Lighthouse Audit (`NO_BROWSER_BIN`):** Run real Chromium/Lighthouse audits on desktop and mobile for LCP, INP, CLS, logo sharpness at `1x`/`2x` (especially header & footer white tile on `#003b4f`), AVIF fallback behaviour in older browsers, and favicon/Apple Touch Icon rendering.
2. **Production Cache Header Verification:** After deploying `dist/` behind the target host (`_headers` / `.htaccess` / Express `server.ts`), verify `Cache-Control: public, max-age=2592000` is returned on `/assets/brand/*` and `Content-Type: image/avif` on `.avif` files.
3. **Existing Pending Items (Unchanged):** Live execution of `/supabase/migrations/20261225000900_decommission_affiliate_programme.sql` remains pending Supabase credentials; `VER-17` remains `ON HOLD`; Stage 3 remains `NOT READY / NOT AUTHORISED`.
