# WPCarePoint.co.uk — Task 2.43: Visual Media Expansion & Google Image Search SEO (`WPCP-P2.43-V01`)

**Project:** WPCarePoint.co.uk Rebuild  
**Stage:** Stage 2 — Design & Development (`IN PROGRESS — LOCAL DEVELOPMENT & GOVERNANCE AUTHORISED`)  
**Task ID:** `WPCP-P2.43-V01` (`Task 2.43`)  
**Date:** 2026-12-12  
**Previous Completed Task:** `WPCP-P2.42-V01` (Book an Appointment Page & Full Booking System)  
**Next Valid Task ID:** `WPCP-P2.44-V01`  
**Governance Compliance:** Preserves `Tasks 1.1–2.42` and `Decisions #1–#75` verbatim (**no `Decision #76` created**). `0` new npm dependencies added. Production website deploy, DNS, Firebase Console settings, and `VER-17` (`ON HOLD`) remain untouched. Stage 3 remains `NOT READY / NOT AUTHORISED`.

---

## 1. Objective & Scope

Expand WPCarePoint's visual presentation across every public page (`31` canonical UK routes) using authentic bespoke studio imagery and implement complete **Google Image Search SEO** (`<picture>` responsive WebP + JPEG fallback, `<figure>`/`<figcaption>`, OpenGraph & Twitter image metadata, `Schema.org` `ImageObject` JSON-LD, and XML Image Sitemap extensions) without introducing unverified metrics, external image CDNs, inline CSS bloat, or new runtime npm dependencies.

---

## 2. Studio Visual Media Inventory (`12` Assets · `48` Files)

All assets reside locally under `/src/assets/images/` with stripped JPEG originals paired with `.webp`, `-800.webp`, and `-420.webp` responsive derivatives (`48` files total):

| Asset Key | Aspect & Dimensions | Filename Base | Primary Route / Usage |
|---|---|---|---|
| `heroStudio` | `16:9` (`1376×768`) | `hero_wp_studio_1795994143557` | Homepage hero studio showcase, default `og:image`, `/services/ai-business-automation/` secondary |
| `wpArchitecture` | `4:3` (`1200×896`) | `wp_architecture_ui_1795994147316` | Homepage Capabilities plate, Website Development hero, Services secondary panels |
| `ecommerceStudio` | `4:3` (`1200×896`) | `ecommerce_checkout_studio_1795994146946` | Services overview tab (`WooCommerce`), Ecommerce page, WooCommerce blog guides |
| `aiAutomation` | `16:9` (`1376×768`) | `ai_automation_desk_1795994146398` | AI Business Automation & Custom Integrations, UK GDPR/PECR guide |
| `wpCareDesk` | `16:9` (`1376×768`) | `wp_care_support_desk_1795994146455` | Website Care spotlight & service page, Maintenance checklist blog guide |
| `wpSpeedAnalytics` | `16:9` (`1376×768`) | `wp_speed_analytics_1795994146824` | Speed & Core Web Vitals spotlight, `/` Technical Guides card, TTFB audit guide |
| `ukBookingDesk` | `16:9` (`1376×768`) | `uk_wordpress_booking_desk_1796933284829` | `/book-appointment/` hero showcase |
| `whiteLabelStudio` | `16:9` (`1376×768`) | `white_label_agency_studio_1796933255376` | `/white-label-wordpress-support-uk/` hero, `/` Partnerships card, Agency Partner guide |
| `wpSecurityLab` | `16:9` (`1376×768`) | `wp_security_staging_lab_1796933257458` | Homepage Care spotlight, White-Label secondary studio, Hacked Site Recovery guide |
| `seoAiSearchGraph` | `16:9` (`1376×768`) | `seo_ai_search_graph_1796933257258` | SEO & AI Search Spotlight, AI Search / SEO service pages, `301` & `llms.txt` guides |
| `gutenbergSystem` | `4:3` (`1200×896`) | `gutenberg_block_system_1796933257519` | Branding & Website Dev secondary panels, Gutenberg vs Page Builders & WCAG 2.2 AA guides |
| `surreyOfficeExterior` | `4:3` (`1200×896`) | `surrey_tech_office_exterior_1796933257046` | `/about/`, `/contact/`, `/site-map/`, and Homepage Official Proof section (`RH1 4HW`) |

---

## 3. Architecture & Google Image SEO Implementation

### A. Shared Component & Image Metadata Layer
- **`/src/data/imageSeoData.ts`**: Centralised `STUDIO_IMAGES` catalogue with explicit intrinsic `width`/`height`, UK `en-GB` descriptive `alt` (`>= 20` characters), visible `<figcaption>` context, `geoLocation` (`Nutfield, Surrey, United Kingdom`), `getBlogPostImageAsset()`, `getServiceSecondaryVisualAsset()`, and `buildImageObjectJsonLd()` (`@type: ImageObject`, `url`, `contentUrl`, `width`, `height`, `encodingFormat`, `representativeOfPage`, `inLanguage: en-GB`, `contentLocation`, `creator`, `copyrightHolder`).
- **`/src/components/ui/ResponsivePicture.tsx`**: Unified accessible `<figure>` + `<picture>` component emitting WebP `srcSet` (`-420.webp 420w`, `-800.webp 800w`, full `.webp`) + JPEG fallback, explicit `width`/`height` for zero CLS, `loading="eager"` + `fetchPriority="high"` for primary above-the-fold visuals and `loading="lazy"` below fold, optional `InteractiveTiltFrame` and `BorderBeam`, and clean `<figcaption>`.
- **`/src/components/sections/HeroSection.tsx`**: Upgraded primary homepage hero studio image to `loading="eager"` + `fetchPriority="high"` for faster LCP and immediate viewport readiness.

### B. Full Public Route Coverage (`31/31` Routes)
- **Homepage (`/`)**: Hero 3-plate architectural showcase (`heroStudio`, `wpArchitecture`, `ecommerceStudio`), interactive service discipline previews (`ServicesSections.tsx`), Security/Care & Speed/SEO spotlight plates (`wpSecurityLab`, `seoAiSearchGraph`), Surrey office visual in Proof section (`TrustAndProcessSections.tsx`), and Partnerships/Guides cards (`whiteLabelStudio`, `wpSpeedAnalytics`).
- **Core & Supporting Service Pages (`11` Routes)** & **`/services/` Hub**: Primary hero visuals plus contextual secondary process visuals mapped via `getServiceSecondaryVisualAsset()`.
- **`/book-appointment/`**: Dedicated hero consultation visual (`ukBookingDesk`).
- **`/white-label-wordpress-support-uk/`**: Dual agency workstation hero (`whiteLabelStudio`) + NDA staging lab visual (`wpSecurityLab`).
- **`/about/`, `/contact/`, `/site-map/`**: Studio architecture & Surrey base photography (`surreyOfficeExterior` and `wpCareDesk` without introducing any `<form>` on `/contact/`).
- **`/blog/` & All `12` `/blog/*/` Guides**: Category/slug-matched editorial visuals on index cards (`BlogIndexView.tsx`) and article headers (`BlogPostView.tsx`), synced with SSR prerendering.

### C. Meta Tags, JSON-LD, Prerender HTML & Google Image Sitemap
- **`/index.html` & `/src/utils/routeSeo.ts`**: Emits and dynamically synchronises `og:image`, `og:image:secure_url`, `og:image:type`, `og:image:width`, `og:image:height`, `og:image:alt`, `twitter:image`, and `twitter:image:alt` alongside `ImageObject` inside the single `#wpc-route-jsonld` `@graph`.
- **`applyNotFoundSeo` & `applyAdminSeo`**: Explicitly strips all `og:image*` and `twitter:image*` tags (`stripImageMetaTags()`) on `404` and `/69admin/` routes so non-indexed utility pages never leak social image tags.
- **`/vite.config.ts`**: Injects per-route image meta tags, WebP preload hints, `ImageObject` JSON-LD, and prerender `<figure><img ...><figcaption>...</figcaption></figure>` blocks across all `31` public routes; strips image meta on `dist/404.html` and `dist/69admin/index.html`; generates `dist/sitemap.xml` and `public/sitemap.xml` with `xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"` and `<image:image>` nodes (`<image:loc>`, `<image:title>`, `<image:caption>`, `<image:geo_location>Nutfield, Surrey, United Kingdom</image:geo_location>`); groups `ResponsivePicture`, `imageSeoData`, `responsiveImage`, and `routeSeo` into `ui-shared` (`0` micro-chunks).

---

## 4. Verification & Local QA Results

Executed against the current workspace build and `dist/` static production server:
1. **`npx eslint firestore.rules`** — **PASSED** (`0` warnings/errors).
2. **`npm run lint` (`tsc --noEmit`)** — **PASSED** (`0` TypeScript errors).
3. **`npm run build` (`NODE_ENV=production vite build && npm run verify:build`)** — **PASSED**:
   - `31` prerendered canonical HTML routes verified (`index, follow`, unique decoded titles `<= 60` chars and descriptions `<= 155` chars, `og:image` + `twitter:image` + `ImageObject` JSON-LD on every public route, and `0` image meta leaks on `dist/404.html` and `dist/69admin/index.html`).
   - `dist/sitemap.xml` & `public/sitemap.xml` parity (`31` URLs, `xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"`, all `.jpg`, `.webp`, `-800.webp`, and `-420.webp` variants verified on disk).
   - `dist/rss.xml` & `public/rss.xml` parity (`12` guides), `0` external font requests, `0` `/69admin` leaks.
4. **`npm run test:local-qa` (`node scripts/qa-local-server.mjs`)** — **PASSED**:
   - HTTP checks: `31` canonical routes (`HTTP 200`), `8` unknown routes (`HTTP 404` + `X-Robots-Tag: noindex, nofollow` + zero `og:image`/`twitter:image`), `200` (`image/jpeg` / `image/webp`) across every sitemap `<image:loc>` and `-800`/`-420` WebP variant, `/69admin` & `/69admin/` (`HTTP 200`, `noindex, nofollow`, `no-store`, stripped image meta), and security headers / SSRF boundary checks.
   - Playwright browser QA: **`279` route-viewport checks (`31 routes × 9 viewports` `1440px`–`320px`)** confirming `>= 1` rendered image inside `#main-content` after route chunk hydration (`waitForSelector('#main-content img')`), `0` broken images (`naturalWidth > 0`), valid `width`/`height`, descriptive `alt` (`>= 20` chars), `og:image`/`twitter:image`/`ImageObject` JSON-LD parity, `0` horizontal overflow, `/contact/` `0` `<form>` lock, `/book-appointment/` interactive slot/calendar booking flow, `/69admin/` responsive shell/drawer & auth gates, `0` console/page errors, `/contact/` chunk isolation, and reduced-motion compliance.
