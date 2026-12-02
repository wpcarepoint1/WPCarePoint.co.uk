# WPCP-P2.22-V01: Release 1 Accessibility, Frontend Security & Runtime Resilience Audit

---

## 1. Prompt ID, Version & Execution Scope

- **Prompt ID:** `WPCP-P2.22-V01`
- **Project:** WPCarePoint.co.uk Website Rebuild
- **Stage & Task:** Stage 2 — Design & Development | Task 2.22: Release 1 Accessibility, Frontend Security & Runtime Resilience Audit
- **Prompt Version:** `V01`
- **Date:** `2026-12-02`
- **Execution Mode:** Local Repository Audit, Targeted Remediation & Verification Only *(Stage 3 / Production Deployment: `STRICTLY PROHIBITED`)*
- **Exclusions Enforced:** Zero changes to live DNS/nameservers (`ns1/ns2.dns-parking.com`), protected website records (`185.199.108–111.153`, `wpcarepoint1.github.io.`), business email (`VER-17` kept strictly `ON HOLD` with zero email evidence requested), legal pages (`VER-04`–`VER-06` remain unpublished/`BLOCKED`), Hostinger deployment (`VER-18`), `/.github/workflows/deploy.yml`, `/public/.htaccess`, `/wrangler.jsonc`, `/vercel.json`, `/CNAME`, `/public/CNAME`, `/public/assets/aistudio/*`, canonical URLs, or redirects.

---

## 2. Initial Repository Validation & Baseline Documents Reviewed

1. **Governance & Documentation Baseline:**
   - Inspected `/PROJECT_STATUS.md`, `/PROMPT_REGISTER.md`, and `/TASK_2_21_LOCAL_WEBFONT_DEPENDENCY_AND_SEO_PARITY.md` (`Decisions #1–#73` reviewed and preserved verbatim).
2. **Repository Tooling, Package & Git State Confirmed on Disk:**
   - **Package Manifest & Lockfile:** `/package.json` holds **`17` top-level dependencies** (`8` `dependencies`, `9` `devDependencies`) cleanly resolved in `/bun.lock`; `/package-lock.json` is absent. `npm ls --depth=0` exited `0`.
   - **Local Git Directory:** Verified `.git` directory is absent (`NO_GIT_DIR`).
   - **Self-Hosted Fonts (`P2.21` / `Decision #73` Verified):** Confirmed `3` official variable `latin` `.woff2` assets in `/src/assets/fonts/` (`95K`) with zero external Google Fonts references across source and `dist/`.
3. **Runtime & Source Baseline Inspected:**
   - Entry/routing/resilience: `/index.html`, `/src/main.tsx`, `/src/App.tsx`, `/src/routeLoader.ts`, `/src/utils/routeSeo.ts`, `/src/index.css`.
   - Layout & primitives: `/src/components/layout/SiteHeader.tsx`, `/src/components/layout/SiteFooter.tsx`, `/src/components/MotionPrimitives.tsx`, `/src/components/ui/*`.
   - Route views & sections: `/src/components/home/*`, `/src/components/sections/*`, `/src/components/services-hub/ServicesHubView.tsx`, `/src/components/service-detail/*`, `/src/components/about/AboutPageView.tsx`, `/src/components/contact/ContactPageView.tsx`, `/src/components/site-map/SiteMapPageView.tsx`.
   - Build & local QA infrastructure: `/server.ts`, `/vite.config.ts`, `/scripts/verify-build-artifacts.mjs`, `/scripts/qa-local-server.mjs`.

---

## 3. Audit Scope, Multi-Viewport Matrix & Compliance Disclaimer

- **Route Scope (`17` Total URLs):** All **`16` approved canonical Release 1 routes** (`/`, `/services/`, `/about/`, `/contact/`, `/site-map/`, `/wordpress-speed-optimisation/`, `/services/website-development/`, `/services/ecommerce-development/`, `/services/ai-business-automation/`, `/services/website-care-support/`, `/services/ai-search-optimisation/`, `/services/search-engine-optimisation/`, `/services/custom-web-solutions-integrations/`, `/services/ai-powered-website-development/`, `/services/branding-brand-identity/`, `/services/digital-marketing-online-growth/`) plus **`404` error handling** (`/not-found` / `/non-existent-route-p222/`).
- **Responsive Viewport Matrix (`7` Screen Widths):** Desktop (`1440×900`, `1280×800`, `1024×768`), Tablet (`768×1024`), and Mobile (`390×844`, `375×812`, `320×568`).
- **Accessibility Conformance Statement (Decision `#14`):** All accessibility audits and fixes were engineered to align with **WCAG 2.2 AA** technical requirements (`1.4.3` contrast, `2.1.1` keyboard operation, `2.4.1` bypass blocks, `2.4.7` focus visibility, `2.5.8` target size minimum, `4.1.2` name/role/value, reduced motion). No formal third-party WCAG certification is claimed.

---

## 4. WCAG 2.2 AA Colour Contrast & Visual Legibility Audit

1. **Baseline Discrepancies Found:**
   - Muted text token `#6c757d` used across body helper copy, breadcrumb labels, eyebrow descriptions, metadata tags, and input placeholders measured **`4.44:1`** on `#f7f9fa` surface (`< 4.5:1` WCAG AA normal-text threshold).
   - Semi-transparent dark-surface foreground/accent values (`text-white/60`, `#00b2d4/55`, `#00749c/45`, `#00749c/75`) across footer links, process badges, and dark hero/band panels fell below `4.5:1` normal / `3.0:1` UI contrast thresholds in Chromium contrast calculations.
2. **Targeted Remediation Applied:**
   - Replaced `#6c757d` globally in `/src/index.css` (`--wpc-text-secondary`, `--text-muted`) and component utility classes with **`#57626c`**, achieving **`5.87:1`** contrast against `#f7f9fa` and **`6.19:1`** against `#ffffff`.
   - Upgraded low-alpha dark-surface utilities (`white/60`, `00b2d4/55`, `00749c/45`, `00749c/75`) across footer, CTA bands, process cards, and overlays to compliant **`white/80`+ / `#00b2d4`** and solid high-contrast surface/text tokens.
   - Confirmed `0` remaining occurrences of `#6c757d`, `white/60`, `00b2d4/55`, `00749c/45`, or `00749c/75` across `src/`.
3. **Post-Fix Verification Note (`/` Scrim Bar):**
   - Rendered DOM contrast inspection across all `16` canonical routes passed normal/large text thresholds, with one expected synthetic false positive on the homepage Tier-2 studio image scrim (`HeroSection.tsx` line `194`: `<p className="text-white">` inside `bg-[#002837]/88 backdrop-blur-md` over `.bg-[#eef3f6]` container). Even at worst-case 12% alpha blend with `#eef3f6`, `rgb(31, 66, 79)` vs `#ffffff` yields **`10.7:1`** actual contrast.

---

## 5. Interactive Target Size (`WCAG 2.5.8`) Audit

1. **Baseline Discrepancies Found (`17/17` Routes Flagged):**
   - Desktop footer links (`SiteFooter.tsx`, including `contact@wpcarepoint.co.uk`) collapsed to `185×20px` via `md:min-h-0`, dropping below the WCAG 2.2 `24×24px` target minimum.
   - Secondary nav/breadcrumb/pill controls used `sm:min-h-0` / `md:min-h-0` overrides that shrunk interactive hit boxes below `24px` height on wider breakpoints.
2. **Targeted Remediation Applied:**
   - Removed `sm:min-h-0` and `md:min-h-0` collapses globally across `/src/`.
   - Updated `FOOTER_LINK_CLASS` and email anchor in `/src/components/layout/SiteFooter.tsx` (`lines 15–16`, `81`) to **`min-h-[44px] md:min-h-[26px] py-1 md:py-0.5`** (`44px` mobile touch target, `26px+` desktop target height, passing `>= 24×24px` everywhere).
   - Preserved `min-h-[44px]` across `SiteHeader` controls, `Button`, `AnimatedCopyButton`, `FaqAccordion`, `ContactPageView`, and mobile drawer/card actions (`0` target-size issues across all `17` tested URLs post-fix).

---

## 6. Keyboard Navigation & Focus Visibility Audit

1. **Focus Order & Bypass Blocks:**
   - Playwright `Tab` check verified `"Skip to main content"` (`<a href="#main-content">`) receives initial focus at top of document on `/`, snapping visibly into view with `#00749c` high-contrast badge styling.
2. **Interactive Keyboard Widgets Verified:**
   - **`SiteHeader` Mega-Menu & Mobile Drawer:** `Toggle Services menu` toggles `data-open`, dismisses on **`Escape`**, and programmatically restores focus to `servicesTrigger` (`aria-controls="desktop-services-menu"`).
   - **`ServicesSections` Tablist (`/`):** Roving `tabIndex` (`0` / `-1`) with `ArrowLeft`, `ArrowRight`, `Home`, and `End` keyboard navigation verified alongside click activation.
   - **`FaqAccordion`:** `ArrowDown`, `ArrowUp`, `Home`, and `End` keyboard traversal between question triggers, live search filtering (`role="status"` / `aria-live="polite"` count updates), and `Expand All` / `Collapse All` `aria-pressed` state toggling.
   - **Focus Rings:** Confirmed explicit `focus-visible:outline-none focus-visible:ring-2` styling on links, buttons, inputs, and interactive cards across light (`#00749c`) and dark (`#00b2d4`) surfaces.

---

## 7. Semantic HTML, Landmarks & WAI-ARIA Verification

1. **Non-Interactive `tabIndex` Removal (`15` Routes Fixed):**
   - Baseline audit detected `<li tabindex="0">` on interactive step cards across `/`, `/services/`, `/about/`, and `/contact/`. Refactored process step items (`TrustAndProcessSections.tsx`, `ServicesHubView.tsx`, `AboutPageView.tsx`, `ContactPageView.tsx`, `ServiceSections.tsx`) so `<ol>` contains clean `<li>` wrappers with full-card **`<button type="button" aria-pressed={isSelected}>`** triggers (`0` non-interactive `tabIndex` elements remaining).
2. **`FaqAccordion` Region & Sanitized ID (`FaqAccordion.tsx`):**
   - React `useId()` generated `«...»` tokens that broke `document.querySelector('#...')` selectors and left expanded panels lacking semantic region association. Fixed with `wpc-faq-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}` (`line 10`) and **`role="region" aria-labelledby={triggerId}`** (`lines 200–204`).
3. **Dangling `aria-controls` Remediation (`17` Routes Fixed):**
   - Baseline deep ARIA scan flagged `brokenAriaControls` when closed panels were unmounted from DOM (`SiteHeader.tsx` mobile toggle referencing `mobile-navigation-drawer`, and inactive tabs in `ServicesSections.tsx` referencing unmounted `panel-*`).
   - Updated `/src/components/layout/SiteHeader.tsx` (`line 415`: `aria-controls={mobileOpen ? 'mobile-navigation-drawer' : undefined}`) and `/src/components/sections/ServicesSections.tsx` (`line 89`: `aria-controls={isSelected ? \`panel-\${track.id}\` : undefined}`), reducing **`brokenAriaControls` to `0`** across all `17` tested URLs.
4. **Structural Landmarks & Element Semantics (`17/17` URLs Verified):**
   - `1` visible `<h1>` per route (`0` skipped heading levels), `1` `<main>`, `1` `<header>`, `1` `<footer>`, `0` buttons missing `type`, `0` duplicate IDs, `0` unnamed controls, `0` unhidden decorative `<svg>`s, and `100%` external `_blank` links using `rel="noopener noreferrer"`.

---

## 8. Image Accessibility, Alt Text & Layout Stability

- Audited rendered `<img>` assets across all `17` URLs:
  - **British English (`en-GB`) `alt` text:** `100%` present and descriptive.
  - **Explicit Intrinsic Dimensions:** `100%` of images declare matching `width` and `height` attributes (`naturalWidth > 0`, distortion delta `<= 0.35`).
  - **Loading Strategy & Error Fallback:** Critical hero image uses `loading="eager" decoding="sync" fetchPriority="high"`; below-the-fold cards use lazy decoding with graceful inline vector/caption `onError` fallbacks (`HeroSection`, `ServicePageHero`, `AboutPageView`, `ContactPageView`, `ServicesHubView`).
  - **`CLS` Stability:** Verified `CLS < 0.05` across tested views cleanly with zero post-fix image failures.

---

## 9. Reduced Motion (`prefers-reduced-motion`) & Safe Browser Guards

- Verified headless Chromium with `{ reducedMotion: 'reduce' }`:
  - `.wpc-float-ambient`, `.wpc-aurora-text`, and `.wpc-text-marquee-track` compute `animationName: none`.
  - `.wpc-text-marquee-clone` hides (`display: none`) and primary items wrap cleanly.
  - All `.wpc-reveal` and `.wpc-scroll-reveal` blocks render immediately at `opacity: 1`.
- Audited all `window.matchMedia` calls across `src/` (`App.tsx`, `MotionPrimitives.tsx`, `AuroraTextEffect.tsx`, `TextScrollMarquee.tsx`, `ServicesHubView.tsx`, `AboutPageView.tsx`, `ContactPageView.tsx`, `DedicatedServicePage.tsx`): confirmed `window.matchMedia?.(...)` defensive optional chaining prevents crashes in older/restricted browser contexts.

---

## 10. Frontend & Express Security Hardening Audit

1. **HTTP Security Headers & Server Hardening (`/server.ts`):**
   - Disabled framework fingerprinting (`app.disable('x-powered-by')`).
   - Added protective response headers:
     - `X-Content-Type-Options: nosniff`
     - `Referrer-Policy: strict-origin-when-cross-origin`
     - `Permissions-Policy: camera=(), microphone=(), geolocation=()`
     - `Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self' mailto:`
   - Enforced `64kb` JSON request size limit and clean `HTTP 400` JSON/text responses for malformed URIs or invalid JSON request bodies (`0` stack traces leaked).
2. **SSRF & Redirect Protection (`/api/diagnose` & `/api/wayback-extract`):**
   - Enforced `normalizeDomain()` strict hostname validation and `assertPublicHostname()` DNS resolution checks blocking IP literals, loopback (`127.0.0.0/8`, `::1`), RFC1918 (`10/8`, `172.16/12`, `192.168/16`), link-local/cloud metadata (`169.254.0.0/16`), IPv6 ULA/link-local (`fc/fd/fe80`), and IPv4-mapped IPv6 addresses (`::ffff:*`).
   - Enforced manual redirect handling (`max 3` hops) validating each redirect target hostname before fetching.
   - Live HTTP verification returned **`HTTP 400`** against SSRF probes (`127.0.0.1`, `169.254.169.254` on `/api/diagnose`, `web.archive.org` spoof/off-origin tests on `/api/wayback-extract`).
3. **Contact Payload Validation (`/api/contact` in `server.ts`):**
   - Standardised `websiteUrl = body.websiteUrl ?? body.website` and verified `http:` / `https:` URL scheme enforcement (live `javascript:alert(1)` probe returned **`HTTP 400`**).
4. **JSON-LD Script-Injection Escaping & Static Surface Safety:**
   - Added `serializeSafeJsonLd()` escaping `<`, `>`, `&`, `\u2028`, and `\u2029` (`\u003c`, `\u003e`, `\u0026`, etc.) across both runtime `/src/utils/routeSeo.ts` (`lines 108–115`) and static Vite build generation `/vite.config.ts` (`lines 41–48`).
   - Confirmed `0` occurrences of `dangerouslySetInnerHTML`, `innerHTML`, `<form>` tags, cookies, `localStorage` tracking, or analytics scripts across `src/` and `dist/`.

---

## 11. Dependency & Supply-Chain Audit

- **`bun audit` Result (`bun audit v1.4.4`):** **`No vulnerabilities found (checked 221 packages) [226.00ms]`** (`exit 0`).
- **Dependency Consistency:** `npm ls --depth=0` exited `0` confirming exact alignment between `/package.json` (`17` dependencies) and `/bun.lock`, with `0` extra packages added during Task `2.22`.

---

## 12. Error Handling & Runtime Resilience

1. **Component-Tree Fault Isolation (`/src/components/ui/RouteErrorBoundary.tsx`):**
   - Created a dedicated React error boundary wrapping route views in `App.tsx` and the root tree in `main.tsx`, resetting automatically on navigation (`resetKey`) and presenting accessible recovery buttons (`Reload Page`, `Return to Homepage`, `mailto:contact@wpcarepoint.co.uk`) without exposing stack traces.
2. **Bootstrap Script Fallback (`/src/main.tsx`):**
   - Wrapped initial `resolveRouteBundle()` bootstrap inside `try/catch`; if initial JS bundle resolution fails, `renderBootstrapFallback()` builds a safe vanilla DOM recovery card (`textContent` / `createElement`, zero `innerHTML`) with Reload, Home, and Support email actions.
3. **Dynamic Route-Chunk Failure Recovery (`/src/App.tsx`):**
   - Added `routeError` state (`lines 32, 66–72, 189–259`) catching failed dynamic `import()` route transitions cleanly and rendering `"Unable to load <route> right now."` with retry (`commitRouteNavigation`), home navigation, and direct email recovery.
   - Verified end-to-end in Playwright (`qa-local-server.mjs` `lines 768–784`): aborting `**/assets/ServicesHubView-*.js` reliably rendered `#wpc-route-load-error-heading` (`"Unable to load /services/ right now."`) with functional `Retry Loading Page` and `Return to Homepage` buttons.
4. **Clipboard API Degradation (`AnimatedCopyButton.tsx` & `ContactPageView.tsx`):**
   - Verified via mocked rejected `navigator.clipboard.writeText`: triggers `execCommand('copy')` and DOM selection fallback, announcing status via `aria-live="polite"`.

---

## 13. Responsive & Multi-Viewport Regression (`112`+ Checks)

- Verified all `16` canonical routes across `7` screen widths (`1440×900`, `1280×800`, `1024×768`, `768×1024`, `390×844`, `375×812`, `320×568` — **`112` canonical checks** + **`7` `404` route sweeps**):
  - **`0` horizontal overflow failures** (`scrollWidth <= clientWidth` on `119/119` checks).
  - Mobile ambient glows and continuous marquee animation remain gated off cleanly below `768px`.

---

## 14. Issue Register & Before/After Audit Comparisons

| Issue ID | Category | Finding (Baseline) | Remediation Applied | Post-Fix Status |
|---|---|---|---|---|
| `WPCP-P222-01` | Contrast (`AA`) | `#6c757d` body/meta text measured `4.44:1` on `#f7f9fa`; low-alpha white/cyan tokens on `#003b4f` | Upgraded `#6c757d` -> `#57626c` (`>= 5.87:1`) and hardened dark-surface text tokens across `index.css` & UI views | **FIXED** (`0` `#6c757d`/`white/60` in `src/`) |
| `WPCP-P222-02` | Target Size (`2.5.8`) | `SiteFooter` links (`contact@wpcarepoint.co.uk`) collapsed to `185×20px` via `md:min-h-0` (`17/17` routes) | Replaced `md:min-h-0` / `sm:min-h-0` with `min-h-[44px] md:min-h-[26px] py-1 md:py-0.5` | **FIXED** (`0` target-size routes) |
| `WPCP-P222-03` | Semantic HTML | Interactive process stage cards used `<li tabindex="0">` on `/`, `/services/`, `/about/`, `/contact/` | Refactored process cards to semantic `<button type="button" aria-pressed>` inside `<ol><li>` | **FIXED** (`0` `li[tabindex]` across `17` URLs) |
| `WPCP-P222-04` | WAI-ARIA (`FAQ`) | React `useId()` colons/quotes broke `#id` selectors; panels lacked `role="region"` / `aria-labelledby` | Sanitized `wpc-faq-${useId()}` + bound `role="region"` & `aria-labelledby` (`FaqAccordion.tsx`) | **FIXED** (`qa-local-server.mjs` verified) |
| `WPCP-P222-05` | WAI-ARIA (`Controls`) | Collapsed mobile menu trigger & inactive service tabs referenced unmounted panel IDs (`brokenAriaControls`) | Bound `aria-controls` conditionally only when panel/drawer is mounted (`SiteHeader.tsx`, `ServicesSections.tsx`) | **FIXED** (`0` broken `aria-controls`) |
| `WPCP-P222-06` | Runtime Resilience | No React `ErrorBoundary`, bootstrap fallback, or route chunk failure UI on dynamic transitions | Added `RouteErrorBoundary.tsx`, `main.tsx` fallback DOM builder, and `App.tsx` `routeError` retry state | **FIXED** (Playwright route-abort passed) |
| `WPCP-P222-07` | Server Headers & Errors | Missing security headers, `x-powered-by` exposed, generic URI/JSON parse error handling | Disabled `x-powered-by`; added `nosniff`, `Referrer-Policy`, `Permissions-Policy`, `CSP`, `64kb` limit & `400` JSON handlers | **FIXED** (live HTTP checks passed) |
| `WPCP-P222-08` | SSRF & Input Checks | `/api/diagnose` & `/api/wayback-extract` lacked private-IP DNS/redirect guards; `/api/contact` missed `website` scheme alias check | Added `assertPublicHostname()` CIDR/IPv6 checks + redirect host validation + `websiteUrl ?? website` scheme guard | **FIXED** (all malicious probes -> `HTTP 400`) |
| `WPCP-P222-09` | JSON-LD Escaping | `JSON.stringify` inside `<script type="application/ld+json">` lacked `<`, `>`, `&`, separator escaping | Added `serializeSafeJsonLd()` in `routeSeo.ts` and `vite.config.ts` | **FIXED** (`verify:build` verified `16` routes) |

| Summary Metric | Baseline (`P2.21` Entry) | Post-`WPCP-P2.22-V01` |
|---|---|---|
| **Routes Failing Target-Size Floor (`< 24×24px`)** | `17 / 17` routes | **`0 / 17` routes** |
| **Routes With Non-Interactive `<li tabindex>`** | `15 / 17` routes | **`0 / 17` routes** |
| **Broken `aria-controls` References** | Header mobile toggle + inactive `/` tabs (`17` routes) | **`0 / 17` routes** |
| **`#6c757d` / Low-Contrast Alpha Utilities (`src/`)** | Active (`4.44:1` on `#f7f9fa`) | **`0` occurrences (`>= 5.87:1` `#57626c`)** |
| **Express Security Headers & SSRF Private-IP Blocking** | Unhardened defaults | **`CSP`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`, `HTTP 400` SSRF/scheme blocks** |
| **Runtime Route Chunk Failure Recovery UI** | None (unhandled promise reject) | **`RouteErrorBoundary` + `App.tsx` retry UI + `main.tsx` bootstrap fallback** |
| **Dependency Vulnerabilities (`bun audit`)** | `—` | **`0` vulnerabilities (`221` packages)** |
| **Responsive Overflow Across `112`+ Viewport Checks** | `0` overflows | **`0` overflows** |

---

## 15. Files Created and Modified

- **Created:**
  - `/src/components/ui/RouteErrorBoundary.tsx`
  - `/TASK_2_22_ACCESSIBILITY_SECURITY_AND_RESILIENCE_AUDIT.md` *(this audit report)*
- **Modified (Local App, Server, QA & Governance Only):**
  - `/server.ts` — security headers, `x-powered-by` disabled, `64kb` body limit, malformed JSON/URI `400` handlers, DNS/CIDR/IPv6/redirect SSRF hardening, `/api/contact` `websiteUrl ?? website` scheme guard.
  - `/src/utils/routeSeo.ts` & `/vite.config.ts` — `serializeSafeJsonLd()` Unicode escaping for runtime and prerendered JSON-LD.
  - `/src/main.tsx` & `/src/App.tsx` — bootstrap failure fallback DOM card, `RouteErrorBoundary` wrapping, `routeError` dynamic route-chunk recovery UI, guarded `matchMedia?.`.
  - `/src/index.css` — WCAG AA `#57626c` secondary text token replacement & contrast/focus refinements.
  - `/src/components/layout/SiteHeader.tsx` & `/src/components/layout/SiteFooter.tsx` — conditional `aria-controls` on mobile toggle, `>= 26px`/`44px` target sizing without `md:min-h-0` collapse, dark-surface contrast upgrades.
  - `/src/components/sections/ServicesSections.tsx` & `/src/components/sections/TrustAndProcessSections.tsx` — conditional tab `aria-controls`, semantic `<button aria-pressed>` process triggers, contrast updates.
  - `/src/components/ui/FaqAccordion.tsx`, `/src/components/ui/AnimatedCopyButton.tsx`, `/src/components/ui/Button.tsx`, `/src/components/ui/PortfolioCard.tsx`, `/src/components/ui/SectionHeading.tsx`, `/src/components/ui/ServiceCard.tsx`, `/src/components/ui/ScrollReveal.tsx`, `/src/components/ui/InteractiveTiltFrame.tsx` — sanitized FAQ ID + `role="region"`, target floor & contrast fixes, reduced-motion / optional `matchMedia` polish.
  - `/src/components/services-hub/ServicesHubView.tsx`, `/src/components/service-detail/ServiceSections.tsx`, `/src/components/service-detail/DedicatedServicePage.tsx`, `/src/components/service-detail/ServicePageHero.tsx`, `/src/components/about/AboutPageView.tsx`, `/src/components/contact/ContactPageView.tsx`, `/src/components/sections/HeroSection.tsx`, `/src/components/home/TextScrollMarquee.tsx` — semantic process triggers, `#57626c` / dark-surface contrast upgrades, `matchMedia?.` guards.
  - `/scripts/verify-build-artifacts.mjs` & `/scripts/qa-local-server.mjs` — malformed JSON-LD escape check, scoped `#main-content button[aria-expanded]` FAQ check, semantic process button assertions, and route-chunk network abort resilience test.
  - `/PROJECT_STATUS.md` & `/PROMPT_REGISTER.md` — recorded Task `2.22` & **`Decision #74`**.

---

## 16. Build, QA & Automated Verification Results

| Check | Command / Tool | Observed Result |
|---|---|---|
| **TypeScript Check** | `npx tsc --noEmit` & `npm run lint` + `lint_applet` | **PASSED:** Exit `0` (`0` errors). |
| **Production Build & Artifact Verification** | `npm run build` (`vite v8.4.1` + `verify:build`) + `compile_applet` | **PASSED:** `1699` modules built in `892ms`; `dist/` = `6.0M` (`dist/assets/` = `1.4M`, `dist/index.html` = `4.48 kB`, `index.css` = `90.55 kB` / `15.31 kB` gzip, `react-vendor` = `218.25 kB` / `68.14 kB` gzip, `HomePageView` = `45.31 kB`); `verify:build` passed `16` routes, `dist/404.html`, `16`-URL sitemap parity, and JSON-LD validity. |
| **Local Express & Playwright Regression QA** | `npm run test:local-qa` (`scripts/qa-local-server.mjs`) | **PASSED:** `16` routes `HTTP 200`, `6` unknown routes `HTTP 404` + `X-Robots-Tag: noindex, nofollow`, `112` viewport sweeps (`16 × 7`), `404` round-trip, FAQ ARIA/region, semantic process buttons, `0` `<form>` on `/contact/`, `/site-map/` `16`-link index, Aurora/Marquee/ScrollReveal/reduced-motion/CLS, chunk isolation, `.woff2` font loading, and SPA route-chunk failure recovery (`Unable to load /services/ right now.`). |
| **Interactive Controls Check** | Headless Playwright interactive test | **PASSED:** Verified `ContactPageView` brief composer + clipboard blocked fallback (`aria-live` announcement), homepage tabs conditional `aria-controls` swapping (`panel-website-development` <-> `panel-ecommerce-development`), and `/services/` FAQ live filter search. |
| **Security & Dependency Checks** | `bun audit` + `npm ls --depth=0` + HTTP security probes | **PASSED:** `bun audit v1.4.4`: `0` vulnerabilities (`221` packages); `npm ls`: `0` errors (`17` deps); security headers verified; SSRF/malformed JSON/bad-scheme probes returned **`HTTP 400`**. |

*(Temporary Playwright audit scripts and `/tmp/audit_*.json` artifacts were deleted after verification; `0` temporary files remain.)*

---

## 17. Remaining Blockers, Decisions Affected & Non-Production Confirmation

- **Decisions Preserved & Added:** Decisions **`#1–#73`** remain preserved **verbatim** in `/PROJECT_STATUS.md`; **`Decision #74`** records the verified `WPCP-P2.22-V01` accessibility, security, and runtime resilience fixes.
- **Unchanged Release 1 Blockers:**
  1. **`VER-17` Email DNS & Delivery (`ON HOLD`):** Kept strictly **`ON HOLD`** (`Decision #72`; zero email evidence requested or touched).
  2. **`VER-04`–`VER-06` Legal & GDPR (`BLOCKED`):** Unresolved Data Controller/Processor role, numerical retention schedules, ICO status, Sole Trader/VAT proof, vendor logs, and legal review continue to block `/privacy-policy/`, `/cookie-policy/`, and `/terms-and-conditions/`.
  3. **`VER-18` Hostinger hPanel, Workflow & Adapter Cutover (`OPEN — STAGE 3 BLOCKED`):** Pending Hostinger plan purchase/specs, deployment workflow alignment, adapter cleanup, atomic rollback test, and legacy redirect activation.
- **Production Modification Confirmation:** Confirmed **zero modifications** were made to production servers, GitHub Pages, DNS/nameservers (`185.199.108–111.153`, `wpcarepoint1.github.io.`), business email config, hosting files, workflow files, or redirects. **Stage 3 Production Launch remains `NOT READY / NOT AUTHORISED`.**
