# WPCarePoint.co.uk — Task 2.19 Selective Aurora, Scroll Reveal & Service Marquee Integration Report (`WPCP-P2.19-V01`)

**Prompt ID:** `WPCP-P2.19-V01`  
**Date:** `2026-12-01`  
**Stage / Task:** `Stage 2: Design & Development — Task 2.19: Selective Aurora, Scroll Reveal & Service Marquee Integration`  
**Scope:** Local repository & local QA verification only (`Production deployment: NOT AUTHORISED`)  
**Stage 3 Launch Readiness Verdict:** **`NOT READY`**

---

## 1. Objective & Component Source Verification

Task `2.19` selectively integrated three focused enhancements — **`AuroraTextEffect`**, **`ScrollReveal`**, and **`TextScrollMarquee`** — across the existing WPCarePoint.co.uk studio design system while strictly preserving Task `2.16` layout hierarchy, Task `2.17` compositor-only motion semantics, Task `2.18` bundle isolation, prerendered HTML heading parity, accessibility, and `prefers-reduced-motion` support.

### Repository Audit Before Implementation
- Inspected the codebase (`src/`, `package.json`, Tailwind config) prior to writing code:
  - **`0` pre-existing implementations** of `AuroraTextEffect`, `ScrollReveal`, or `TextScrollMarquee` existed in `/src`.
  - **`0` `motion`, `framer-motion`, or `motion/react` dependencies** remained in `/package.json` (`motion` was removed in `P2.18`).
  - Usage snippets supplied in the prompt referenced third-party Lightswind props (`bg-primarylw`, Framer Motion-style `springConfig`, external wrapper APIs) that do **not** exist in the project's Tailwind tokens or installed dependencies.
- **Architectural Decision (Preserving P2.18 & Prompt Section 4/5/8 Rules):** Rather than introducing heavy Framer Motion / `motion/react` runtimes or unverified third-party packages, all three components were authored as local, dependency-free TypeScript + pure-CSS compositor equivalents integrated cleanly with the existing singleton `IntersectionObserver` registry in `/src/components/MotionPrimitives.tsx`.

---

## 2. Dependencies Changed

- **Added dependencies:** **`0`** (zero runtime or dev packages installed).
- **Removed dependencies:** **`0`** (`motion` was already absent since Task `2.18`).
- **Runtime `motion/react` / `framer-motion` imports:** **`0`**.

---

## 3. Component Source Files & Build Chunk Allocation

| Component | Repository Path | Bundle / Chunk Target | Scope Isolation |
|---|---|---|---|
| `AuroraTextEffect` | `/src/components/home/AuroraTextEffect.tsx` | `HomePageView-*.js` + `/src/index.css` | Loaded **only on `/` (Homepage)** |
| `TextScrollMarquee` | `/src/components/home/TextScrollMarquee.tsx` | `HomePageView-*.js` + `/src/index.css` | Loaded **only on `/` (Homepage)** |
| `ScrollReveal` | `/src/components/ui/ScrollReveal.tsx` | `ui-shared-*.js` (explicitly grouped in `/vite.config.ts`) + `/src/index.css` | Shared only across homepage, service pages, `/services/`, & `/about/` |
| Shared Motion Helpers | `/src/components/MotionPrimitives.tsx` | `index-*.js` | Exported `ensureMotionReadyClass`, `registerRevealTarget`, and added `isWithinActiveHash(el)` |
| Heading Integration | `/src/components/ui/SectionHeading.tsx` | `ui-shared-*.js` | Added `revealMode?: 'fade' \| 'scroll-reveal' \| 'none'` to prevent duplicate nested reveals |
| Hash Navigation Fix | `/src/App.tsx` | `index-*.js` | Immediate instant scroll on initial URL hash navigation (`/#our-process`, `/#faq`) before observer settles |

---

## 4. Exact Component Placement Across Homepage & Subpages

### A. `AuroraTextEffect` (`/src/components/sections/HeroSection.tsx`)
- Applied **exclusively inside the existing Homepage Hero `<h1>`**:
  > `"Websites, WooCommerce & AI engineered for "` `<AuroraTextEffect text="UK businesses." blurAmount="sm" durationSec={10} colors={{ first: '#003b4f', second: '#00749c', third: '#008cb5' }} />`
- Full `<h1>` string (`"Websites, WooCommerce & AI engineered for UK businesses."`) stays intact in semantic DOM and static `dist/index.html` prerender parity (`0` SVG/canvas text replacement, `opacity: 1` on initial paint, `filter: none` on text glyphs).

### B. `TextScrollMarquee` (`/src/components/home/HomePageView.tsx`)
- Added **one horizontal service discipline marquee band** cleanly between `<ServicesSections />` (`#services-overview`) and `<TrustAndProcessSections />` (`#why-wpcarepoint` / `#our-process`):
  - **Visible / Semantic Items:** `WordPress Design • WooCommerce • Website Redesign • Website Care • SEO & Performance`
  - **Accessible Fallback:** Semantic single-pass primary `<ul>` (`aria-hidden="true"` on seamless dual-track clone `.wpc-text-marquee-clone`), `.sr-only` static summary (`staticSummary`), `tabIndex={0}`, and hover/focus pause.
  - **Hero Ribbon De-Duplication:** Converted the secondary Tier-3 hero discipline bar in `HeroSection.tsx` into a calm static inline `<ul>` so only one scrolling marquee exists on `/`.
  - **Small Viewport Discipline (`<768px`):** Automatically renders as a clean multi-line wrapped static list (`flex-wrap: wrap`, trailing separator dot hidden via `.wpc-text-marquee-last-dot`) with continuous animation disabled to preserve readability and battery efficiency.

### C. `ScrollReveal` (Selective Placement — No Nesting / No Over-Application)
| Route / File | Selective Sections Wrapped | Safeguards Applied |
|---|---|---|
| `/` (`/src/components/sections/ServicesSections.tsx`) | `#services-overview` section heading | `revealMode="scroll-reveal"` on `SectionHeading` |
| `/` (`/src/components/sections/TrustAndProcessSections.tsx`) | `#why-wpcarepoint` sticky intro column; `#our-process` centered dark section heading | Inner `SectionHeading` set to `revealMode="none"` on `#why-wpcarepoint` to avoid nested `.wpc-reveal`/`.wpc-scroll-reveal`; interactive process cards keep staggered choreography |
| `11` Service Detail Pages (`/src/components/service-detail/ServiceSections.tsx`) | Dedicated service intro block (`ServiceIntroSection`); Capabilities heading (`revealMode="scroll-reveal"`); Working Process dark heading (`revealMode="scroll-reveal"`); Why Choose WPCarePoint sticky intro column (`revealMode="none"` inside wrapper) | Restrained `baseOpacity: 0.22–0.24`, `baseRotation: 1deg`, `blurStrength: 2px`; `0` nested reveals |
| `/services/` (`/src/components/services-hub/ServicesHubView.tsx`) | Services Overview heading & prose columns (`enableBlur={false}` on prose); Core Service Categories heading (`revealMode="scroll-reveal"`); How We Work heading (`revealMode="scroll-reveal"`) | Long-form prose keeps `enableBlur={false}` for immediate reading clarity |
| `/about/` (`/src/components/about/AboutPageView.tsx`) | Our Story heading & editorial intro block | Complementary right-hand card uses non-nested `<Reveal variant="right">` |
| `/contact/`, `/site-map/`, `404` | Excluded intentionally | Direct utility & directory routes render immediately without scroll-reveal wrappers |

---

## 5. Brand Palette, Typography & Readability Calibration

- **`AuroraTextEffect` Brand Palette:** Replaced sample rainbow classes (`bg-cyan-400`, `bg-yellow-400`, `bg-green-400`) with WPCarePoint's deep-ocean teal scale (`#003b4f`, `#00749c`, `#008cb5`) and a subtle `#00b2d4`/`#00749c` backdrop aura (`.wpc-aurora-glow`, `opacity: 0.14–0.24`, `blur-[8px]`), preserving WCAG AA contrast (`>= 3.88:1` to `12.41:1` across large display `<h1>` sizing `clamp(2.35rem, 4.4vw, 3.8rem)` with zero glyph edge blur).
- **`TextScrollMarquee` Styling:** Dark architectural `#003b4f` canvas with crisp `#ffffff` `Plus Jakarta Sans` (`font-display`) labels, `#00b2d4` separating dots, and subtle `JetBrains Mono` (`CORE SPECIALISMS` / `Hover or focus to pause`) chrome.
- **`ScrollReveal` Restraint:** Clamped `opacity` floor (`0.15–0.85`, defaults `0.22–0.28`), micro-tilt (`<= 2.5deg`, defaults `0.8–1.2deg`), light optional blur (`<= 3px`, `0px` on multi-paragraph prose), visible `opacity: 1` when JS fails to add `.wpc-motion-ready`, immediate visibility on direct route/hash load (`isWithinActiveHash`), and `1100ms` safety settle timer.

---

## 6. Reduced-Motion Behaviour (`@media (prefers-reduced-motion: reduce)`)

All three components obey `/src/index.css`'s `@media (prefers-reduced-motion: reduce)` rule block as well as runtime `matchMedia('(prefers-reduced-motion: reduce)')` detection:
- **`AuroraTextEffect`:** `.wpc-aurora-text` gradient shift and `.wpc-aurora-glow` breathing stop (`animation: none !important`), switching `.wpc-aurora-text` to crisp static `#00749c` text fill.
- **`ScrollReveal`:** Sets `visible = true` synchronously in `useEffect` and CSS forces `opacity: 1 !important`, `transform: none !important`, `filter: none !important`, `transition: none !important`.
- **`TextScrollMarquee`:** `.wpc-text-marquee-track` stops (`animation: none !important`), `.wpc-text-marquee-clone` & `.wpc-text-marquee-last-dot` hide (`display: none !important`), edge gradient masks clear, and items wrap statically within `max-w-7xl` so all 5 capabilities stay readable without horizontal motion.

---

## 7. Bundle Size & Lab Performance Comparison (`Task 2.18` Baseline vs `Task 2.19`)

*(Verified against Vite production build `NODE_ENV=production vite build` & local Chromium lab Playwright telemetry on `dist/` + `tsx server.ts`.)*

### Production Build Artifacts (Vite SI `kB`)
| Build Asset | `Task 2.18` Baseline | `Task 2.19` Result | Delta |
|---|---|---|---|
| `dist/index.html` | `5.17 kB` (`gzip: 1.53 kB`) | `5.17 kB` (`gzip: 1.53 kB`) | **`0.00 kB`** |
| `dist/assets/index-*.js` (Entry Shell) | `32.79 kB` (`gzip: 8.31 kB`) | `33.87 kB` (`gzip: 8.58 kB`) | `+1.08 kB` raw (`+0.27 kB` gz — includes `isWithinActiveHash` + initial-URL instant hash jump + shared shell helpers) |
| `dist/assets/react-vendor-*.js` | `218.25 kB` (`gzip: 68.14 kB`) | `218.25 kB` (`gzip: 68.14 kB`) | **`0.00 kB`** |
| `dist/assets/ui-icons-*.js` | `6.04 kB` (`gzip: 2.54 kB`) | `6.71 kB` (`gzip: 2.75 kB`) | `+0.67 kB` raw (`+0.21 kB` gz) |
| `dist/assets/ui-shared-*.js` *(incl. `ScrollReveal`)* | `26.60 kB` (`gzip: 9.02 kB`) | `35.53 kB` (`gzip: 10.98 kB`) | `+8.93 kB` raw (`+1.96 kB` gz, shared UI enhancements) |
| `dist/assets/HomePageView-*.js` *(incl. `AuroraTextEffect` + `TextScrollMarquee`)* | `37.29 kB` (`gzip: 7.69 kB`) | `45.08 kB` (`gzip: 9.76 kB`) | `+7.79 kB` raw (`+2.07 kB` gz — **isolated strictly to `/` homepage**) |
| `dist/assets/index-*.css` | `66.65 kB` (`gzip: 11.64 kB`) | `89.15 kB` (`gzip: 14.96 kB`) | `+22.50 kB` raw (`+3.32 kB` gz CSS-only animation & styling rules; `0` JS motion runtime) |
| `dist/assets/ContactPageView-*.js` | `24.26 kB` (`gzip: 7.31 kB`) | `27.32 kB` (`gzip: 7.85 kB`) | Zero Aurora / Zero Marquee loaded |
| `dist/assets/` Directory Total | `1.2M` | `1.3M` | `+0.1M` total |

### Initial Transfer & Lab CLS Verification (`1440×900`, `dist/` + `tsx server.ts`)
| Route | Initial JS Transferred (`P2.18` -> `P2.19`) | JS Chunks | Clean Load CLS (`P2.18` -> `P2.19`) | Homepage-Only Code Excluded? |
|---|---|---|---|---|
| `/` (Home) | `313.47 KiB` -> `331.50 KiB` (`+18.03 KiB` raw) | `5` preloaded | `0 -> 0` | Includes `HomePageView` (`Aurora` + `Marquee`) |
| `/services/` | `304.80 KiB` -> `319.64 KiB` | `5` preloaded | `0 -> 0` | **Yes** (`0` Home/Aurora/Marquee chunks) |
| `/services/website-development/` | `403.97 KiB` -> `417.10 KiB` | `6` preloaded | `0 -> 0` | **Yes** (`0` Home/Aurora/Marquee chunks) |
| `/contact/` | `300.74 KiB` -> `314.16 KiB` | `5` preloaded | `0 -> 0` | **Yes** (`0` Home/Aurora/Marquee + `0` `.wpc-text-marquee-band` DOM) |

---

## 8. Verification Results (`PASSED`)

1. **TypeScript (`npm run lint` -> `tsc --noEmit`):** Exit code `0` (`0` type errors).
2. **Production Build & Artifact Integrity (`npm run build`):** `1,698` modules compiled in `1.06s`; `0` `>500 kB` chunk warnings; `verify:build` passed (`16` canonical routes, noindex `dist/404.html`, `16`-URL `sitemap.xml` parity, zero staging/internal leaks).
3. **Extended Local Playwright QA (`npm run test:local-qa`):**
   - `16/16` canonical routes returned `HTTP 200`; `6/6` unknown paths returned `HTTP 404` + `X-Robots-Tag: noindex, nofollow`.
   - `112/112` route-viewport checks (`16` routes × `7` widths: `1440px`, `1280px`, `1024px`, `768px`, `390px`, `375px`, `320px`) passed with `0` console errors, `0` page errors, `0` failed requests, `0` horizontal overflow, and `0` broken images.
   - Verified `AuroraTextEffect` (`"UK businesses."`) intact inside Hero `<h1>`, `opacity: 1`, `filter: none`.
   - Verified single `TextScrollMarquee` cleanly positioned between `#services-overview` and `#our-process`, keyboard focusable (`tabIndex="0"`), all `5` service labels present, seamless dual-track clone on desktop, and static wrapped fallback on `390px` mobile (trailing dot hidden, `maxItemRight: 355.45px <= 390px`, zero clipping verified via rendered desktop + mobile screenshots).
   - Verified `ScrollReveal` reveals immediately on direct `/#our-process` and `/#faq` hash loads, settles cleanly on `/services/website-development/` scroll, and has zero nested `.wpc-reveal` / `.wpc-scroll-reveal` wrappers.
   - Verified `@media (prefers-reduced-motion: reduce)`: Aurora animation & glow stop (`#00749c` static fill), marquee animation & clone stop cleanly, and all reveal containers render immediately at `opacity: 1`.
   - Verified chunk isolation on `/contact/` (`0` `HomePageView`, `AuroraTextEffect`, or `TextScrollMarquee` fetches; `0` sub-1 KB micro-chunks; `<= 1` Google Fonts fetch).

---

## 9. Remaining Issues & Governance Scope

- **Non-Blocking Build Notice:** Existing Vite 8 `configLoader: 'native'` notices on extensionless internal `./src/data/*` imports and `__dirname` in `vite.config.ts` (pre-existing, non-runtime).
- **Pre-Stage 3 External Blockers Unchanged:** Live mail DNS discrepancy (`MX`/`TXT` returning empty on `ns1/ns2.dns-parking.com` vs `contact@wpcarepoint.co.uk`), `VER-04`–`VER-06` Legal/GDPR evidence & advisor sign-off, Hostinger hPanel plan purchase/verification (`VER-18`), and rollback validation remain open and untouched.
- Zero production deploys, DNS changes, analytics/tracking scripts, canonical URL edits, contact forms, or legal gate modifications occurred.

---

## 10. Stage 3 Launch Readiness Verdict: **`NOT READY`**

Local Task `2.19` implementation and automated + visual verification are complete and passing, **but Stage 3 production launch remains `NOT READY` / `NOT AUTHORISED`** until urgent live mail DNS checks (`VER-17`/`VER-18`), legal/GDPR documentary sign-offs (`VER-04`–`VER-06`), and Hostinger hPanel purchase, server verification, and rollback checks close under explicit owner Stage 3 approval.
