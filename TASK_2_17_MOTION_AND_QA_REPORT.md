# WPCarePoint.co.uk — Task 2.17 Advanced Motion System & QA Report (`WPCP-P2.17-V01`)

**Prompt ID:** `WPCP-P2.17-V01`  
**Date:** `2026-11-29`  
**Stage / Task:** `Stage 2: Design & Development — Task 2.17: Advanced Motion & Animation Enhancement`  
**Motion Reference (Pacing & Inspiration Only):** `https://digital-agency-nexsas-nextjs.netlify.app` *(Layout pacing and interaction feel only — zero copied brand, text, assets, or source code)*  
**Scope:** Local repository & local QA verification only (`Production deployment: NOT AUTHORISED`)  
**Stage 3 Launch Readiness Verdict:** **`NOT READY`**

---

## 1. Executive Summary

Task `2.17` upgraded `WPCarePoint.co.uk` across all **`16` canonical routes and `404`** with an intentional, lightweight CSS + `IntersectionObserver` motion architecture (`0` runtime `motion/react` dependency), creating refined visual rhythm, interactive feedback, and section choreography while preserving `100%` of the Task `2.16` studio layout, `en-GB` copy, brand colour palette (`#003b4f`, `#00749c`, `#00b2d4`, `#f7f9fa`, `#ffffff`), route structure, and Decisions `#1–#65`.

Every animation targets compositor-only properties (`transform`, `opacity`), keeps every route `<h1>` immediately readable at `opacity: 1` (zero LCP trap), progressively enhances scroll reveals only when `html.wpc-motion-ready` is active, and honours `@media (prefers-reduced-motion: reduce)` across both CSS and TypeScript scroll interactions. All HTTP, `112`-pair viewport (`16 × 7`), motion/scroll/CLS/mega-menu/`Back to top`/reduced-motion Playwright assertions, TypeScript checks, build checks, and visual screenshot audits passed cleanly.

---

## 2. Reusable Motion System Architecture (`/src/index.css` & `/src/components/MotionPrimitives.tsx`)

### Motion Design Tokens (`:root` in `/src/index.css`)
- **Durations:** `--wpc-dur-fast: 160ms` (underlines, icon nudges), `--wpc-dur-base: 260ms` (cards, mega-menu, tabs, FAQ, mobile drawer), `--wpc-dur-reveal: 540ms` (scroll reveals, hairline draws), `--wpc-dur-hero: 620ms` (hero stagger & showcase plates), `--wpc-stagger: 65ms` (card grid cadence).
- **Easings:** `--wpc-ease-standard: cubic-bezier(0.22, 1, 0.36, 1)`, `--wpc-ease-out-expo: cubic-bezier(0.16, 1, 0.3, 1)`, `--wpc-ease-spring: cubic-bezier(0.34, 1.35, 0.64, 1)`.
- **Compositor Discipline:** Animations animate only `transform` (`translate3d`, `scale`, `scaleX`, `scaleY`, `scale3d`) and `opacity` (plus CSS `grid-template-rows` for smooth FAQ expansion and hardware-composited shadow/border transitions on hover).

### Core Motion Primitives (`/src/components/MotionPrimitives.tsx`)
- `usePrefersReducedMotion()`: Subscribes to `(prefers-reduced-motion: reduce)` media changes for JS-triggered `window.scrollTo` / `scrollIntoView` calls.
- `useScrolled(threshold = 24)`: Passive `requestAnimationFrame`-throttled scroll listener driving `.wpc-header-rail[data-scrolled="true"|"false"]`.
- `ScrollProgressBar`: GPU-composited top scroll indicator (`scale3d(ratio, 1, 1)`) using `requestAnimationFrame` and automatically skipped under reduced motion.
- `FadeInUpOnScroll`, `Reveal`, `StaggerGrid`, `StaggerItem`: Progressive enhancement gated on `html.wpc-motion-ready`. Synchronously reveals in/above/approaching-viewport blocks (`rect.top <= window.innerHeight + 80`), observes via `IntersectionObserver({ rootMargin: '120px 0px 80px 0px', threshold: 0 })`, reacts immediately to `scroll` & `hashchange` jumps (so direct `/#faq` or fast jumps never stick faded), and clears cleanly via an `1100ms` safety fallback.

---

## 3. Animations Implemented Across Components & All 16 Routes + 404

| Area | Implemented Motion & Micro-Interactions | Files Updated |
|---|---|---|
| **Header & Navigation** | `.wpc-header-rail` entrance slide (`wpc-header-slide`) + passive scroll elevation (`data-scrolled="true"` crisp shadow & translucent backdrop); `.wpc-nav-link` compositor `scaleX` underlines on hover/focus/active route; `.wpc-dropdown-panel[data-open]` smooth scale/fade mega-menu; `.wpc-drawer-panel` & `.wpc-drawer-item` staggered mobile nav reveal (`28ms` per link); circular CTA arrow diagonal nudge (`ArrowUpRight`); reduced-motion-safe fallback contact scroll. | `/src/components/layout/SiteHeader.tsx`, `/src/index.css` |
| **Buttons & Global Controls** | Subtle tactile lift (`-translate-y-0.5`), directional arrow nudge, active press scale (`active:scale-[0.985]`), crisp `:focus-visible` ring styling, and spring icon pop (`.wpc-icon-pop`) on clipboard confirmation. | `/src/components/ui/Button.tsx`, `/src/components/ui/CtaSection.tsx` |
| **Hero Sections (Home & Subpages)** | Instant `opacity: 1` `<h1>` with gentle upward settle (`.wpc-hero-h1`), staggered eyebrow/copy/CTA/standards entrance (`.wpc-hero-stagger` `0ms`–`180ms`+`45ms` steps), showcase media plate entrance (`.wpc-hero-visual`), smooth image zoom on hover, and subtle ambient radial float (`.wpc-float-ambient`). | `/src/components/sections/HeroSection.tsx`, `/src/components/service-detail/ServicePageHero.tsx`, `/src/components/services-hub/ServicesHubView.tsx`, `/src/components/about/AboutPageView.tsx`, `/src/components/contact/ContactPageView.tsx`, `/src/components/site-map/SiteMapPageView.tsx`, `/src/components/ui/NotFoundPageView.tsx` |
| **Interactive Services Workbench & Care Tiers** | Animated vertical `#00b2d4` active-tab accent bar (`scaleY`), tab panel cross-fade/slide switch (`.wpc-panel-enter`), `FadeInUpOnScroll` + `StaggerItem` entrances on Care Plan tiers & Quick Fix wrench hover tilt (`group-hover:-rotate-3`). | `/src/components/sections/ServicesSections.tsx` |
| **Process Rails (`.01`–`.04` / `.01`–`.03`)** | Desktop gradient connecting rail drawing across columns (`.wpc-process-line` `scaleX(0 -> 1)`), staggered dark translucent step cards (`<li className="wpc-stagger-child ...">` preserving semantic `<ol><li>` DOM), numeral accent glow & scale on hover. | `/src/components/sections/TrustAndProcessSections.tsx`, `/src/components/service-detail/ServiceSections.tsx`, `/src/components/services-hub/ServicesHubView.tsx`, `/src/components/about/AboutPageView.tsx`, `/src/components/contact/ContactPageView.tsx` |
| **Trust Ledgers, Fiverr Proof, FAQ & CTA** | Staggered editorial ledger rows with hover numeral nudge; `PortfolioCard` subtle image scale reveal (`.wpc-media-reveal`) + animated circular `ArrowUpRight` Fiverr badge; smooth FAQ height + inner fade transition (`.wpc-accordion-grid` / `.wpc-accordion-inner`) + spring chevron rotation; ambient dark-teal glow drift (`.wpc-cta-ambient`); copy feedback icon pop (`.wpc-icon-pop`) on `CtaSection` and `/contact/`. | `/src/components/sections/TrustAndProcessSections.tsx`, `/src/components/ui/PortfolioCard.tsx`, `/src/components/ui/FaqAccordion.tsx`, `/src/components/ui/SectionHeading.tsx`, `/src/components/ui/CtaSection.tsx` |
| **Footer & Route Transitions** | Animated `.wpc-footer-link` cyan underline draw, staggered 4-column footer reveal, reduced-motion-aware `Back to top` pill button (`ArrowUp` hover nudge), `.wpc-route-enter` smooth SPA subpage view transition, and reduced-motion-safe scroll helpers across `App.tsx` and subpages. | `/src/App.tsx`, `/src/components/layout/SiteFooter.tsx`, `/src/components/service-detail/DedicatedServicePage.tsx` |

---

## 4. Accessibility & `prefers-reduced-motion` Safeguards

1. **Zero Invisible `<h1>` / Instant LCP:** `.wpc-hero-h1` animates only `translate3d` (`10px -> 0`) while staying at `opacity: 1` from frame 0.
2. **Progressive Scroll Reveal (`html.wpc-motion-ready`):** Base CSS defaults `.wpc-reveal` and `.wpc-stagger-child` to `opacity: 1; transform: none;`. Scroll offset rules apply only after hydration enables `.wpc-motion-ready`, preventing SSR/static/no-JS pages from ever rendering invisible sections.
3. **Reduced-Motion Compliance:** `@media (prefers-reduced-motion: reduce)` sets `scroll-behavior: auto`, disables all keyframes/transitions (`animation: none !important; transition: none !important;`), forces `.wpc-reveal`, `.wpc-stagger-child`, `.wpc-rule-draw`, `.wpc-process-line`, `.wpc-media-reveal`, and `.wpc-float-ambient`/`.wpc-cta-ambient` to `opacity: 1; transform: none;`, while keeping functional `.wpc-dropdown-panel` visibility toggling intact. TypeScript navigation and scroll handlers check `(prefers-reduced-motion: reduce)` before calling `smooth` scrolling.

---

## 5. Build & Performance Comparison (`Task 2.16` vs `Task 2.17`)

| Build Artifact | Task `2.16` Baseline | Task `2.17` Production Build | Delta |
|---|---|---|---|
| `dist/index.html` | `5.19 kB` (`gzip: 1.48 kB`) | `5.19 kB` (`gzip: 1.48 kB`) | `0.00 kB` |
| `dist/assets/index-*.css` | `50.48 kB` (`gzip: 9.34 kB`) | `67.03 kB` (`gzip: 11.73 kB`) | `+16.55 kB` (`+2.39 kB gzip`) |
| `dist/assets/index-*.js` | `542.38 kB` (`gzip: 154.30 kB`) | `554.35 kB` (`gzip: 156.44 kB`) | `+11.97 kB` (`+2.14 kB gzip`) |
| `dist/assets/DedicatedServicePage-*.js` | `46.85 kB` (`gzip: 7.74 kB`) | `49.88 kB` (`gzip: 8.39 kB`) | `+3.03 kB` (`+0.65 kB gzip`) |
| `dist/assets/ServicesHubView-*.js` | `34.39 kB` (`gzip: 9.02 kB`) | `37.51 kB` (`gzip: 9.60 kB`) | `+3.12 kB` (`+0.58 kB gzip`) |
| `dist/assets/AboutPageView-*.js` | `34.03 kB` (`gzip: 8.43 kB`) | `37.11 kB` (`gzip: 9.06 kB`) | `+3.08 kB` (`+0.63 kB gzip`) |
| `dist/assets/ContactPageView-*.js` | `31.58 kB` (`gzip: 7.81 kB`) | `33.47 kB` (`gzip: 8.31 kB`) | `+1.89 kB` (`+0.50 kB gzip`) |
| `dist/assets/SiteMapPageView-*.js` | `22.18 kB` (`gzip: 6.14 kB`) | `23.43 kB` (`gzip: 6.46 kB`) | `+1.25 kB` (`+0.32 kB gzip`) |
| `dist/assets/NotFoundPageView-*.js` | `5.03 kB` (`gzip: 1.45 kB`) | `6.24 kB` (`gzip: 1.60 kB`) | `+1.21 kB` (`+0.15 kB gzip`) |
| `dist/assets/` Directory Total | `1.5M` | `1.5M` | `0.0M` |

*Total compressed overhead for the complete cross-site motion system is only `+2.39 kB` gzip CSS and `+2.14 kB` gzip main JS, with **zero** runtime `motion/react` dependency.*

---

## 6. QA, Playwright & Visual Verification Results (`PASSED`)

- **`npm run lint` (`tsc --noEmit`):** Exit code `0`.
- **`npm run build` (`vite build && npm run verify:build`):** `1,690` modules transformed cleanly in `918ms`; `verify:build` passed (`16` canonical routes, noindex `dist/404.html`, `16`-URL `sitemap.xml`, zero staging/internal leaks).
- **`npm run test:local-qa` (`/scripts/qa-local-server.mjs`):**
  - `✅` **HTTP Response Checks:** `16/16` routes returned `HTTP 200`; `6/6` unknown URLs returned `HTTP 404` + `X-Robots-Tag: noindex, nofollow`; `/sitemap.xml` (`16` URLs), `/robots.txt`, `/llms.txt`, and `/llms-full.txt` passed.
  - `✅` **Playwright `112`-Pair Matrix:** All `16` routes across `1440×900`, `1280×800`, `1024×768`, `768×1024`, `390×844`, `375×812`, and `320×640` (`0` overflow, `0` console/page/network errors, `0` broken images, `0` unverified numeric/date claims).
  - `✅` **Task `2.17` Extended Motion & Interactive Checks:** Immediate `H1` visibility (`opacity >= 0.99`), mid-scroll reveal settlement across `/`, `/services/`, `/about/`, `/contact/` (caught & fixed initial `-24px` bottom `rootMargin` gap by switching to `+80px` reveal threshold + passive `scroll` jump listener), `CLS < 0.05` across all `4` routes with motion active, header `data-scrolled` state toggle, Services mega-menu click & `Escape` dismissal, footer `Back to top` action, direct `/#faq` load reveal, and `prefers-reduced-motion: reduce` (`animationName: none` & `.wpc-reveal` `opacity: 1`).
  - `✅` **Visual Rendered Audit (`8` Captures at `1440×900` & `390×844`):** Verified desktop hero, interactive services workbench, dark `.01`–`.04` process rail + cards, CTA + footer + `Back to top`, `/services/`, `/contact/`, and mobile `390px` hero + staggered drawer. Temporary screenshot folder deleted cleanly afterward.

---

## 7. Stage 3 Readiness Verdict: **`NOT READY`**

Local UI, motion enhancement, and QA verification are complete, **but production deployment remains strictly `NOT READY` / `NOT AUTHORISED`** until active governance and infrastructure gates close:
1. Urgent live mail DNS audit (`MX` / `TXT` returning empty on `ns1/ns2.dns-parking.com` vs `contact@wpcarepoint.co.uk` — `VER-17` / `VER-18`).
2. `VER-04`–`VER-06` Legal/GDPR documentary evidence & advisor sign-off (Data Controller role, numerical retention periods, ICO/VAT/registration completion, Google Fonts decision, legal review).
3. Hostinger hPanel plan purchase & technical verification (`VER-18`), rollback test, legacy `301`/`410` activation (including cleared Outcome A `/wordpress-security-emergency-support/` -> `/services/website-care-support/`), and formal Stage 3 approval.
