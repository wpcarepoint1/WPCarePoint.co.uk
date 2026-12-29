# WPCP-P2.76-V01 — Accessibility, Mobile UX & Cross-Device Experience Refinement

**Task ID:** `WPCP-P2.76-V01`  
**Stage:** Stage 2 — Design & Development (**Local Implementation Only**)  
**Date:** 2026-12-28  
**Status:** **Completed Locally** (Real-browser visual, touch, screen-reader, and axe/Lighthouse checks pending — `NO_BROWSER_BIN`)  
**Next Valid Task ID:** `WPCP-P2.77-V01`  

---

## 1. Governance & Scope Preservation

- Confirmed `WPCP-P2.76-V01` as the next valid Task ID following `WPCP-P2.75-V01`.
- Preserved `Tasks 1.1–2.75` and `Decisions #1–#75` verbatim in `/PROJECT_STATUS.md` and `/PROMPT_REGISTER.md`.
- **No `Decision #76` created.**
- Kept `VER-17` strictly **`ON HOLD`**, Release 1 gates `0/4` closed, and Stage 3 strictly **`NOT READY / NOT AUTHORISED`**.
- **Scope:** Local frontend accessibility, keyboard navigation, ARIA semantics, contrast token alignment, mobile touch targets, responsive overflow safety, and accessible loading/error/live-region states across public routes and customer-portal shells.
- **Unchanged:** Approved WPCarePoint teal brand identity, service copy, SEO/schema architecture (`WPCP-P2.74-V01`), modern service page redesign (`WPCP-P2.73-V01`), Core Web Vitals/loading optimisations (`WPCP-P2.75-V01`), email-only `/contact/` (`Decision #54`), password-only `/69admin`, single-role `/account/`, all `31` canonical routes, `/firestore.rules`, `server/`, `vite.config.ts`, `public/`, `content/`, and the master logo asset under `/assets/aistudio/`.
- **Dependencies:** Zero new npm packages added.
- **Deployment:** Zero production deployment, DNS, hosting, email, database, auth, or API contract changes.

---

## 2. Routes & Areas Refined

24 source files modified across the React 19 / Vite 8 / Tailwind CSS v4 frontend:

- **Application Shell & Global Semantics:** `/src/App.tsx`, `/src/components/layout/SiteHeader.tsx`, `/src/components/layout/SiteFooter.tsx`
- **Shared UI Primitives:** `/src/components/ui/ResponsivePicture.tsx`, `/src/components/ui/FaqAccordion.tsx`, `/src/components/ui/NotFoundPageView.tsx`, `/src/components/ui/RouteErrorBoundary.tsx`
- **Service Hub & Dedicated Service Pages:** `/src/components/service-detail/ServiceVisualDiagrams.tsx`, `/src/components/service-detail/ServiceSections.tsx`, `/src/components/service-detail/ServicePageHero.tsx`, `/src/components/services-hub/ServicesHubView.tsx`
- **Homepage & Core Sections:** `/src/components/home/HomePageView.tsx`, `/src/components/sections/ServicesSections.tsx`, `/src/components/sections/TrustAndProcessSections.tsx`
- **Conversion, Info & Editorial Pages:** `/src/components/booking/BookAppointmentPageView.tsx`, `/src/components/contact/ContactPageView.tsx`, `/src/components/about/AboutPageView.tsx`, `/src/components/white-label/WhiteLabelPageView.tsx`, `/src/components/site-map/SiteMapPageView.tsx`, `/src/components/blog/BlogIndexView.tsx`, `/src/components/blog/BlogPostView.tsx`
- **Interactive Assistant & Customer Portal Shell:** `/src/components/carebot/CareBotChat.tsx`, `/src/features/account/components/AccountShell.tsx`, `/src/features/account/components/CustomerDashboardPage.tsx`

---

## 3. Summary of Improvements Implemented

### 3.1 Screen Reader Semantics, Landmarks & Live Regions
- **SPA Route-Title Announcer (`App.tsx`):** Added a visually hidden `<div role="status" aria-live="polite" aria-atomic="true" className="sr-only">` that announces updated `document.title` values on client-side navigation (skipping initial mount, `60ms` settle delay).
- **Modal/Drawer Background Inerting (`App.tsx`, `SiteHeader.tsx`):** Applied `inert` and `aria-hidden` to the skip link and announcement banner (`role="region" aria-label="Announcement"`) when the mobile nav drawer or admin overlay is open, and `inert={!mobileServicesOpen}` to `#mobile-services-submenu` so collapsed links are excluded from tab order and screen readers.
- **Skip Links & Main Focus Targets (`App.tsx`, `AccountShell.tsx`):** Added `tabIndex={-1} focus:outline-none` on `<main id="main-content">` and added a matching skip link + focusable `<main>` inside the customer account shell.
- **Header & Footer Landmarks (`SiteHeader.tsx`, `SiteFooter.tsx`):** Removed misleading `aria-haspopup="true"` on the desktop Services disclosure button (retaining `aria-expanded` and `aria-controls`); upgraded footer column headings (`Services`, `Agency & Care`, `Standards`) from `<p>` to semantic `<h2>` inside `<nav aria-labelledby="...">` landmark wrappers.
- **Loading, Error & Status States (`App.tsx`, `RouteErrorBoundary.tsx`, `FaqAccordion.tsx`, `ServicesHubView.tsx`, `BookAppointmentPageView.tsx`, `BlogIndexView.tsx`, `BlogPostView.tsx`, `CareBotChat.tsx`):**
  - Added `role="alert"` on route-load failure fallbacks and `RouteErrorBoundary`.
  - Added `role="status" aria-live="polite"` on all 3 `Suspense` loading fallbacks, FAQ result counts, Services Hub filter counts, booking `availabilityNotice`, and visually hidden blog category result counts.
  - Added `aria-live="polite"` feedback on blog copy-link actions.
  - Configured CareBot chat history with `role="log" aria-live="polite" aria-relevant="additions text"` and auto-focus on `#carebot-message-input` when opened.

### 3.2 Keyboard Navigation & Interactive Controls
- **WAI-ARIA Tab Pattern (`ServiceVisualDiagrams.tsx`, `ServicesSections.tsx`):**
  - Added `useId()`, `useRef`, `id`/`aria-controls`/`aria-labelledby`, roving `tabIndex={isSelected ? 0 : -1}`, `ArrowRight`/`ArrowDown`/`ArrowLeft`/`ArrowUp`/`Home`/`End` navigation with DOM focus transfer, and `tabIndex={0}` on `tabpanel` in `ServiceVisualDiagrams`.
  - Added `tabRefs` focus transfer plus `Home`/`End` key support to the Core Services tablist in `ServicesSections`.
- **Semantic Comparison Row Toggles (`ServiceSections.tsx`):** Converted clickable `comparison-rows` cards inside `ServiceProblemsSection` from non-semantic `<article onClick>` to semantic `<button type="button" aria-pressed={isHighlighted}>` inside `<h3>`; added `aria-current={isActive ? 'location' : undefined}` to `ServiceJumpNav`.
- **Booking Radiogroups & Forms (`BookAppointmentPageView.tsx`):**
  - Added roving `tabIndex` and arrow-key navigation with focus transfer to all 3 `role="radiogroup"` groups (`CONSULTATION_TRACKS`, `BOOKING_CHANNEL_OPTIONS`, and enabled `timeSlotStatuses` while skipping disabled slots).
  - Connected `id="booking-form-error"` via `aria-describedby` on required inputs and added `autoComplete` hints (`name`, `email`, `organization`, `url`).
  - Added descriptive `aria-label` text to `.ics` calendar download buttons.
- **Keyboard-Scrollable Data Tables (`ServiceSections.tsx`, `ServicesSections.tsx`, `WhiteLabelPageView.tsx`, `BlogPostView.tsx`):** Wrapped horizontally scrollable tables with `tabIndex={0}`, `role="region"`, descriptive `aria-label`, and visible inset focus rings so keyboard users can scroll wide tables without losing focus visibility.

### 3.3 Contrast, Colour Hygiene & Compositing
- **Standardised Neutral Caption Token (`Decision #74` preserved):** Replaced remaining `#5a6570` and `#5f6b77` text usages across public components and feature shells with `#57626c` (`6.23:1` contrast ratio on `#ffffff`, well above the WCAG 2.2 AA `4.5:1` threshold). Verified `0` remaining hits for `#6c757d`, `#5a6570`, and `#5f6b77` across public UI files.
- **Dark-Surface & Muted Opacity Refinements:**
  - `ServiceVisualDiagrams.tsx`: raised secondary labels from `text-white/55` & `text-white/65` to `text-white/80`, and `text-white/75` to `text-white/85`.
  - `ServicePageHero.tsx`: raised dark breadcrumb separator from `text-white/40` to `text-white/60`.
  - `SiteHeader.tsx`: raised inactive mobile submenu arrow opacity from `opacity-50` to `opacity-75`.
  - `ServiceSections.tsx`: raised dimmed capability card opacity from `opacity-50` to `opacity-75 hover:opacity-100 focus-within:opacity-100`.
- **Compositor-Friendly Transitions & Blur Hygiene:** Replaced remaining `transition-all` declarations with explicit compositor/colour properties (`SiteHeader`, `SiteFooter`, `FaqAccordion`, `ServiceVisualDiagrams`, `ServicesHubView`, `ServicesSections`, `TrustAndProcessSections`, `BookAppointmentPageView`, `ContactPageView`, `AboutPageView`, `SiteMapPageView`) and removed redundant `backdrop-blur-sm` on `bg-white/95` in `NotFoundPageView` (`-> bg-white`).

### 3.4 Mobile UX, Touch Targets & Overflow Safety
- **44px Mobile Hit-Target Floor:** Enlarged undersized interactive controls on mobile across `ServiceJumpNav`, `ServicePageHero` breadcrumbs/secondary links, `ServiceCapabilitiesSection` filters (`min-h-[40px] min-w-[44px]` + mobile `aria-label`), `ServiceVisualDiagrams` Brand Token preview tabs (`min-h-[34px] -> min-h-[40px]`), `FaqAccordion` & `ServicesHubView` clear-search buttons (`h-8 w-8 -> h-9 w-9`), `ServicesHubView` filters/search/reset/Book Scoping links, `TrustAndProcessSections` email link, `BookAppointmentPageView` `.ics` download buttons, `ContactPageView` brief pills & domain input, `WhiteLabelPageView` & `BlogPostView` breadcrumbs, `BlogIndexView` links, `AccountShell` header buttons, and `CustomerDashboardPage` tabs.
- **Preventing Narrow-Viewport Text Clipping (`ServicesHubView.tsx`):** Removed `whitespace-nowrap` from `Explore {track.title}` and `item.ctaLabel` links, using `leading-snug` and `shrink-0` on icon badges so long labels wrap cleanly on small phones.
- **Mobile Drawer Viewport Fit (`SiteHeader.tsx`):** Adjusted mobile drawer max-height from `calc(100dvh-6rem)` to `calc(100dvh-6.5rem)` to prevent bottom clipping under dynamic browser chrome.

---

## 4. Verification Results

All automated checks passed locally on the final code:

| Check | Command / Scope | Result |
| --- | --- | --- |
| Compilation | `compile_applet` | **PASS** — Build succeeded |
| TypeScript check | `lint_applet` (`tsc --noEmit`) | **PASS** — Zero errors |
| Unit tests | `growthAnalytics.test.ts`, `conversion.test.ts`, `account.test.ts` | **PASS** — `31/31` (`10/10` + `11/11` + `10/10`) |
| Production build | `npm run build` | **PASS** — built in `2.44s` (`dist/index.html` `7.64 kB` / `2.01 kB` gzip; `index-CmQzoaF7.js` `60.86 kB` / `15.13 kB` gzip; `DedicatedServicePage-BTtAtvGX.js` `57.50 kB` / `11.85 kB` gzip; lazy `ServiceVisualDiagrams-qdVIyMZw.js` `19.36 kB` / `6.90 kB` gzip; lazy `mascotRig-CM4dm9gV.js` `583.95 kB` / `146.55 kB` gzip) |
| Build artifact verification | `node scripts/verify-build-artifacts.mjs` | **PASS** — `31` routes, preserved `noindex` `dist/404.html`, safe `dist/.htaccess`, `31`-URL sitemap parity, zero staging/internal leaks, safe deploy workflow |
| Prerender SEO/Schema/Preload audit | Node audit across `dist/` | **PASS** — `12/12` service SEO/canonical/schema parity; `6/6` hero preload `imagesizes` parity; `dist/assets/aistudio` exists: `false` |
| Contrast / ARIA / Brand residue scan | Public UI scan | **PASS** — `0` hits for `#6c757d`, `#5a6570`, `#5f6b77`, `aria-haspopup="true"`, and `purple-`/`violet-`/`fuchsia-`/`pink-` |

---

## 5. Honest Testing Limitations & Outstanding QA

- **No headless browser binary (`NO_BROWSER_BIN`):** No Chromium, Chrome, Firefox, or Playwright binary is installed in this environment. Consequently:
  - **No automated axe-core or Lighthouse accessibility scores** were run or fabricated.
  - **No real-device / viewport screenshots** (320px, 375px, 768px, 1280px, 1440px) were captured locally.
  - **No live assistive-technology testing** (NVDA, VoiceOver, TalkBack, keyboard-only visual focus walkthrough, `prefers-reduced-motion` OS verification) could be executed inside the container.
- **Recommended Manual / CI Follow-Up:** Review the rendered pages in desktop and mobile preview (plus real phones/tablets), verify tab focus order and screen-reader announcements on Service Diagrams, Core Services tabs, Booking radiogroups, mobile navigation drawer, and CareBot chat, and run Lighthouse/axe in a browser-enabled CI or local environment.
- **Unchanged Stage 3 Blockers:** Release 1 gates remain `0/4` closed (`VER-04`–`VER-06`, `VER-18`), `VER-17` remains `ON HOLD`, and Stage 3 remains **`NOT READY / NOT AUTHORISED`**.
