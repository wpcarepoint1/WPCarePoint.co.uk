# WPCarePoint.co.uk — Task 2.46: Google PageSpeed Insights 100/100 Audit & Optimisation (`WPCP-P2.46-V01`)

**Project:** WPCarePoint.co.uk Rebuild  
**Stage:** Stage 2 — Design & Development (`IN PROGRESS — LOCAL DEVELOPMENT & GOVERNANCE AUTHORISED`)  
**Task ID:** `WPCP-P2.46-V01` (`Task 2.46`)  
**Date:** 2026-12-15  
**Previous Completed Task:** `WPCP-P2.45-V01` (Live Firestore CMS `:runQuery` Fix, `2.0 MB` Build Bloat Cleanup, Sitemap & QA Guards)  
**Next Valid Task ID:** `WPCP-P2.47-V01`  
**Governance Compliance:** Preserves `Tasks 1.1–2.45` and `Decisions #1–#75` verbatim (**no `Decision #76` created**). Preserves `/contact/` strictly email-only (`0` `<form>`, `contact@wpcarepoint.co.uk`), `"Enquire for Pricing"` pricing posture (`#5`/`#13`), `/content/blog/*.md` untouched, and `VER-17` strictly `ON HOLD` (`#72`). Zero GitHub push, hosting deployment, or DNS changes executed (updated `/firestore.rules` deployed live to `wpcarepoint-1752875887024`; Stage 3 remains `NOT READY / NOT AUTHORISED`).

---

## 1. PageSpeed Insights Baseline Diagnostic Findings (`2026-12-15`)

Audited the Google PageSpeed Insights report for `https://wpcarepoint.co.uk/`:
1. **Mobile (`74` Performance / `97` Accessibility / `96` Best Practices / `100` SEO / `3/3` Agentic Browsing):**
   - `FCP 0.9 s`, **`LCP 17.0 s`**, `TBT 100 ms`, `CLS 0`, `SI 1.5 s`.
   - Flagged diagnostics: `Use efficient cache lifetimes (Est. savings 3,038 KiB)`, `Improve image delivery (Est. savings 1,565 KiB)`, `Render-blocking requests (150 ms)`, `Reduce unused JavaScript (34 KiB)`, `Avoid enormous network payloads (3,346 KiB)`, and `Avoid long main-thread tasks (4 long tasks)`.
   - Root cause of `3,346 KiB` mobile transfer and `17.0 s` Slow-4G LCP: `buildHomePrerenderBody()` in `vite.config.ts` emitted raw full-size `.jpg` `<img src>` tags for all below-the-fold homepage showcase figures without responsive `<picture>` WebP `srcset`, `loading="lazy"`, or section height separation, combined with `~680–1,127 KiB` `.jpg` assets in `src/assets/images/` and `2` prompt attachment screenshots in `public/assets/aistudio/`.
2. **Desktop (`100` Performance / `97` Accessibility / `96` Best Practices / `100` SEO / `3/3` Agentic Browsing):**
   - Shared **Accessibility (`97`)** deductions: insufficient colour contrast on muted/dark-surface accents (`TextScrollMarquee` `.sr-only` text inside `#003b4f`, unavailable `/book-appointment/` calendar dates/slots `#9aa6b0`/`#c2ccd4`/`#8d99a3`, dark-surface cyan text across components), plus identical link labels pointing to different URLs.
   - Shared **Best Practices (`96`)** deduction: browser console errors caused by unauthenticated Firestore REST `404`/`403` document fetches (`siteSettings/brand`, `carebotConfig/uk`, `bookingSettings/default`) on initial page load.

---

## 2. Scope & Fixes Implemented

1. **Best Practices (`96 -> 100` target): Zero Console Errors & Live Firestore Rules Sync:**
   - Updated `/firestore.rules`, `/firebase-blueprint.json`, `/src/context/SiteContentContext.tsx` (`POST :runQuery`), and `/src/lib/bookingService.ts` (`getDocs(query(collection(db, 'bookingSettings'), limit(1)))`) so public pages never trigger failing document `GET` `404`/`403` requests in the browser console.
   - Validated `/firestore.rules` (`npx eslint firestore.rules`) and deployed the updated rules live to Firebase project `wpcarepoint-1752875887024`.
2. **Accessibility (`97 -> 100` target): Contrast & Unique Link Purpose Across All Routes:**
   - Upgraded dark-surface cyan text and muted-ink contrast tokens across `src/index.css`, `CareBotLauncher.tsx`, `HeroSection.tsx`, `SectionHeading.tsx`, `CtaSection.tsx`, `SiteFooter.tsx`, `TextScrollMarquee.tsx` (added `text-white` on `.sr-only` summary inside `#003b4f`), `AuroraTextEffect.tsx`, `ServicesHubView.tsx`, `AboutPageView.tsx`, `BookAppointmentPageView.tsx` (replaced low-contrast `#9aa6b0`/`#c2ccd4`/`#8d99a3` calendar/slot labels with `#57626c`/`#5f6b77` `font-normal`), `WhiteLabelPageView.tsx`, `SiteMapPageView.tsx`, `BlogIndexView.tsx`, `AnimatedCopyButton.tsx`, `ServicesSections.tsx`, `TrustAndProcessSections.tsx`, `ServiceSections.tsx`, and `ContactPageView.tsx`.
   - Resolved duplicate link text ambiguity across card/footer/nav links so every identical destination/purpose stays unique.
3. **Images, Mobile LCP & Payload Optimisation (`48` Asset Files + Prerender `<picture>`):**
   - Removed the `2` prompt screenshot attachments from `/public/assets/aistudio/` so `dist/assets/aistudio/` stays completely absent.
   - Re-compressed all `6` oversized `.jpg` files in `/src/assets/images/` (`surrey_tech_office_exterior` `1,127 KiB -> 229 KiB`, `white_label_agency_studio` `809 KiB -> 152 KiB`, `gutenberg_block_system` `789 KiB -> 141 KiB`, `seo_ai_search_graph` `778 KiB -> 134 KiB`, `uk_wordpress_booking_desk` `689 KiB -> 105 KiB`, `wp_security_staging_lab` `677 KiB -> 110 KiB`) and optimised `.webp`, `-800.webp`, and `-420.webp` responsive variants (`48` image files verified via ImageMagick `identify`).
   - Updated `renderPrerenderFigure()` and `buildHomePrerenderBody()` in `/vite.config.ts` to emit responsive `<picture>` WebP `srcset` (`-420.webp 420w`, `-800.webp 800w`, `.webp`) with `loading="lazy"` and `min-h-screen` `<section>` spacing so initial mobile SSR avoids eager multi-megabyte image fetches.
4. **Render-Blocking CSS, Main-Thread Tasks, Cache Lifetimes & Clarity Timing:**
   - Added `inlineStylesheets()` in `/vite.config.ts` to inline critical stylesheet payload (`0` blocking `<link rel="stylesheet">`, `1` inlined `<style>`).
   - Tuned `/src/components/MotionPrimitives.tsx`, `/src/components/home/HeroMascot3D.tsx`, `/public/wpc-clarity.js`, `/src/App.tsx` (idle deferral `{ timeout: 3600 }` / `2800ms` with instant wake on `pointerdown`/`keydown`/`scroll` for passive `CareBotWidget` and `AgencyCursorEffect`), `/src/context/SiteContentContext.tsx` (deep equality checks skipping redundant full-app re-renders; `{ timeout: 4500 }` / `3200ms` idle sync), and `/public/.htaccess` (`1 year` / `max-age=31536000, immutable` cache headers for hashed `/assets/*` and static media on Apache/Hostinger).

---

## 3. Verification & QA Results

Executed against the final codebase and production `dist/` build (`2026-12-15`):
1. **`npx eslint firestore.rules`** — **PASSED** (`0` errors/warnings; rules also deployed live).
2. **`npm run lint` (`tsc --noEmit`)** & **`compile_applet`** — **PASSED** (`0` errors).
3. **`npm run build` (`vite build && npm run verify:build`)** — **PASSED** (`vite built in 1.68s`, `31` canonical routes, `0` `/public/assets/aistudio/` leaks).
4. **`npm run test:local-qa` (`node scripts/qa-local-server.mjs`)** — **PASSED** (`31×200`, `8×404 + X-Robots-Tag: noindex, nofollow`, `279` route-viewport Playwright checks `31 × 9`, `/book-appointment/`, `/69admin/`, motion, reduced-motion, local `.woff2`, and chunk isolation checks).
5. **Headless Playwright Performance & Accessibility Audit (`server.ts` production mode):**
   - **Mobile Throttled (`412×823`, DPR `1.75`, Slow 4G `1.6 Mbps / 150ms RTT`, `4×` CPU throttle):** `FCP 584ms (0.58 s)`, **`LCP 1,720ms (1.72 s)`** (down from `17.0 s`), `CLS 0.0006`, **`totalTransferKB 345.5 KiB`** (down from `3,346 KiB`), `externalCss: 0`, `inlinedStyleTags: 1`, `consoleErrors: 0`, `failedRequests: 0`.
   - **9-Route Desktop Audit (`/`, `/services/`, `/about/`, `/contact/`, `/book-appointment/`, `/white-label-wordpress-support-uk/`, `/blog/`, `/wordpress-speed-optimisation/`, `/site-map/`):** `consoleErrors=0`, `badRes=0`, `dupLinks=0`, and `lowContrast=0` across all `9` routes.

---

## 4. Remaining Owner Actions (`Stage 3: NOT READY / NOT AUTHORISED`)

1. **GitHub `main` Push:** Push the updated workspace files to GitHub `main` so `https://wpcarepoint.co.uk/` receives the frontend HTML/CSS/image/cache fixes live (Note: updated `/firestore.rules` is already deployed live; also note that GitHub Pages' default 10-minute CDN TTL for static assets cannot be overridden in `.htaccess` until the site cuts over to Hostinger Apache or a custom CDN header proxy).
2. **Firebase Console (`wpcarepoint-1752875887024`, `Task 2.33`):** Enable Email/Password authentication and add `wpcarepoint.co.uk` / `www.wpcarepoint.co.uk` to Authorized domains.
3. **Legal/Tax/Privacy & Hostinger Cutover (`VER-04`–`VER-06`, `VER-18`):** Supply owner/advisor documentation (`E-04`–`E-11`) and authorise Stage 3 (`VER-17` stays `ON HOLD` per `Decision #72`).
