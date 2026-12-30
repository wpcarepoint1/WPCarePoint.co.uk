# WPCP-P2.84-V01: Zero-Flicker Hydration, Smart Skeleton Loading & Service Page Navigation UX Optimisation

**Project:** WPCarePoint.co.uk Rebuild & Reopening  
**Task ID:** `WPCP-P2.84-V01`  
**Date:** `2026-12-29`  
**Stage:** Stage 2 ONLY (local implementation and verification; **no** production deployment, DNS, email, or infrastructure changes)  
**Previous Completed Task:** `WPCP-P2.83-V01`  
**Next Valid Task ID:** `WPCP-P2.85-V01`  
**Governance Status:** `Tasks 1.1–2.83` and `Decisions #1–#75` preserved verbatim. **No `Decision #76` created.** `VER-17` remains **`ON HOLD`**. Stage 3 remains **`NOT READY / NOT AUTHORISED`**.

---

## 1. Objective & Defects Addressed

This task eliminated initial-load layout shifts and visual instability between the static prerendered HTML shell and the hydrated React application, fixed two live mega-menu visual defects confirmed via the user's screenshot (`/public/assets/aistudio/image_efd0f030.png`), and upgraded navigation usability across all dedicated service landing pages.

### Root Causes Identified
1. **Prerender Header Geometry Mismatch:** The static `.wpc-pre-header` used `max-width: 78rem`, `height: auto`, and wrapped all links across two rows on mobile/tablet, whereas the hydrated `SiteHeader` uses `max-w-7xl` (`80rem`), fixed `h-16` (`4rem`), `34×34` logo, and a single-row `<1024px` mobile/tablet bar.
2. **Mega-Menu Transparency Bleed-Through:** `#desktop-services-menu > div` and `#mobile-navigation-drawer` used translucent `bg-white/98 backdrop-blur-xl`, allowing the dark navy homepage hero headline to bleed visibly behind the open mega-menu panel.
3. **Cramped Equal-Width Mega-Menu Columns:** `max-w-[66rem]` with equal `grid-cols-4` wrapped 6 service labels onto two lines while leaving excess whitespace under `Industries`.
4. **Incomplete Active Category Highlighting & Breadcrumb Context:** Dedicated service routes outside the 15 compact mega-menu items did not highlight their parent category, and service page breadcrumbs skipped the parent Services Hub category.

---

## 2. Files Created & Updated

### Created
- `/src/components/ui/NavigationSkeleton.tsx` — Lightweight CSS-only skeleton matched to `SiteHeader`'s exact `h-16` / `max-w-7xl` floating rail geometry; keeps the real `BrandLogo` (`size={34}`) and brand wordmark visible, marking only decorative shimmer bars `aria-hidden="true"`.
- `/src/components/ui/HeroSkeleton.tsx` — Optional CSS-only hero skeleton (`variant?: 'split' | 'centered'`, `aria-hidden="true"`) reserving `aspect-[16/10]` / `aspect-[16/9] sm:aspect-[21/9]` media space.
- `/src/lib/__tests__/hydrationNavP284.test.ts` — Unit and static verification suite covering category mapping across all dedicated service routes, skeleton accessibility, opaque mega-menu surfaces, service breadcrumb/icon consistency, prerender parity, reduced motion, and hygiene scans.
- `/TASK_2_84_ZERO_FLICKER_HYDRATION_NAVIGATION_UX.md` — This report.

### Updated
- `/src/data/servicesHubData.ts` — Added `findServiceCategoryByPath(rawPath: string)` mapping all 18 dedicated service and industry routes to their parent hub category (`wordpress`, `business-solutions`, `security-care`, `industries`).
- `/src/index.css` — Added `.wpc-skeleton`, `.wpc-media-skeleton`, `.wpc-pre-nav-shimmer`, `.wpc-pre-menu-icon`, `.wpc-pre-footer`, exact `SiteHeader` geometry parity (`max-width: 80rem`, `height: 4rem`, single-row `<1024px` layout), and `prefers-reduced-motion: reduce` overrides (`animation: none !important`).
- `/vite.config.ts` — Updated `renderPrerenderHeader()` to match `SiteHeader` exactly (`Home`, `Services`, `About`, `Blog`, `Contact`, `Book a Consultation`, `34×34` logo, `.wpc-pre-menu-icon`, `.wpc-pre-nav-shimmer`) and added crawlable `renderPrerenderFooter()` to `buildHomePrerenderBody()` (without exposing `/69admin` or hiding SEO links).
- `/src/components/sections/HeroSection.tsx` — Added `heroImgRef` + `heroImgLoaded` check (`complete && naturalWidth > 0`) applying `.wpc-media-skeleton` behind the Tier-2 hero image strictly while an uncached image loads.
- `/src/components/layout/SiteHeader.tsx` — Switched `#desktop-services-menu > div` and `#mobile-navigation-drawer` to **solid `bg-white`** (eliminating bleed-through), refined `.wpc-header-rail` to `bg-white/95`, widened desktop mega-menu to `max-w-[76rem]` with proportional columns `grid-cols-[1.08fr_1.18fr_1.02fr_0.82fr]`, and highlighted active parent categories via `findServiceCategoryByPath(currentPath)` across both desktop mega-menu and mobile accordions.
- `/src/components/service-detail/ServicePageHero.tsx` — Added category-aware breadcrumb segment (`Home / Services / {Category} / {Service}`) linking to `/services/#cat-${category.id}`, swapped `Calendar` → `CalendarCheck` to match `SiteHeader`, and added zero-flash `.wpc-media-skeleton` loading detection in `HeroPicture`.
- `/src/components/service-detail/ServiceSections.tsx` — Swapped `Calendar` → `CalendarCheck` in `ServiceJumpNav` and added a subtle mobile right-edge fade mask hint (`pointer-events-none sm:hidden`) on the horizontally scrollable jump-links strip without adding a second sticky bar.

Unchanged by design: `/src/components/layout/navIcons.ts` (preserves all 26 unique verified Lucide icons checked by `navigationP283.test.ts`), global SEO registry, sitemap routes (`38` canonical URLs), and blog reading progress bar.

---

## 3. Verification Results

- **`compile_applet` (Vite production build):** PASS.
- **`lint_applet` (`tsc --noEmit`):** PASS (after aligning `hydrationNavP284.test.ts` with `ServiceHubCategoryGroup.items`).
- **`node scripts/verify-build-artifacts.mjs`:** PASS (`38` routes, preserved `noindex` `dist/404.html`, safe `dist/.htaccess`, `38`-URL sitemap parity, zero staging/internal leaks, safe deploy workflow).
- **Emitted HTML Checks (`dist/index.html` & `dist/services/cybersecurity-website-protection/index.html`):**
  - Inlined `<style>` present (`hasInlineStyle: true`), zero external stylesheet links (`hasExtCssLink: false`).
  - Contains `data-wpc-prerender="true"`, `.wpc-skeleton`, `.wpc-pre-header`, and `wpc-pre-nav-shimmer`.
- **Frontend Test Suite (`node --import tsx --test --test-concurrency=1 src/lib/__tests__/*.test.ts`):** **16/16 PASS** (`0` failures), including `hydrationNavP284.test.ts`, `navigationP282.test.ts`, `navigationP283.test.ts`, and `expandedServicesP281.test.ts`.
- **Admin/CMS Test Suite (`node --import tsx --test --test-concurrency=1 server/admin/__tests__/*.test.ts`):** **15/18 PASS**, **3 expected ephemeral-cache failures** (`blogHubP280` test 4 and `researchDraftsP279` tests 17–18) because this container instance's dev-only `server/.cache/` does not currently hold the 10 seeded P2.79 drafts (`found 0`). No CMS code was modified.
- **Security & Hygiene Scan:** `CLEAN_ZERO_BANNED_STRINGS` (zero `dangerouslySetInnerHTML`, zero `contact@wpcarepoint.co.uk`, zero deprecated grey hexes `#6c757d`, `#5a6570`, `#5f6b77`).
- **Live Dev Server Smoke Check (post-`restart_dev_server`):** HTTP `200` on `/`, `/services/`, `/services/cybersecurity-website-protection/`, `/services/booking-appointment-systems/`, `/services/ai-chatbot-development/`, `/industries/healthcare-solutions/`, `/blog/`, `/contact/`; HTTP `404` on `/non-existent-route-p284/`.

---

## 4. Accessibility, Motion & Performance Notes

- All decorative skeleton shapes and shimmer hairlines carry `aria-hidden="true"`.
- Zero artificial delays were added, and zero SEO headings/body text/links are hidden behind skeletons or `display: none`.
- `.wpc-skeleton`, `.wpc-media-skeleton`, and `.wpc-pre-nav-shimmer` are explicitly disabled under `@media (prefers-reduced-motion: reduce)`.
- Service hero and homepage hero images check `el.complete && el.naturalWidth > 0` so cached/preloaded images never flash a shimmer state.
- **Unverified / Pending Real-Browser QA (`NO_BROWSER_BIN`):** No Chromium/Chrome binary is installed in this container (`NO_BROWSER_BIN`). Automated CLS scores, Core Web Vitals, and live screenshot visual QA across mobile/tablet/desktop/ultrawide remain pending real-browser verification once deployed or run locally.

---

## 5. Deployment Notice

These changes are implemented and built locally in `dist/` (Stage 2 only). To remove the initial-load flicker and mega-menu bleed-through on the live `wpcarepoint.co.uk` site, the newly built `dist/` bundle must be deployed through the owner's authorised deployment workflow (Stage 3 remains **`NOT READY / NOT AUTHORISED`** until explicitly approved).
