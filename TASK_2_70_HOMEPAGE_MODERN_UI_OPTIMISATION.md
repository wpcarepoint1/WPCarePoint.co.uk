# WPCP-P2.70-V02 — Homepage Content Reduction, Modern UI & Motion Design Optimisation

**Project:** WPCarePoint.co.uk Rebuild & Reopening  
**Stage:** Stage 2 — Design & Development (`LOCAL ONLY`)  
**Registered Task ID:** `WPCP-P2.70-V02` *(Submitted Header: `WPCP-P2.70-V01` — Collision Resolved per `PROMPT_REGISTER.md` Non-Overwrite Rule)*  
**Status:** `COMPLETED LOCALLY` *(Manual Desktop/Tablet/Mobile Visual QA & Live Supabase `P2.69-V02` Decommission Pending)*  
**Date:** 2026-12-25  
**Next Valid Task ID:** `WPCP-P2.71-V01`  
**Governance Note:** Preserves `Tasks 1.1–2.70-V01`, `/TASK_2_70_HOMEPAGE_CONVERSION_OPTIMISATION.md`, and `Decisions #1–#75` verbatim. No `Decision #76` created. `VER-17` remains strictly `ON HOLD`. Stage 3 remains `NOT READY / NOT AUTHORISED`.

---

## 1. Governance & Header Collision Resolution

The submitted prompt carried `Task ID: WPCP-P2.70-V01`, which was already registered and completed locally for **Homepage Conversion Optimisation & Lead Generation Enhancement** (`/TASK_2_70_HOMEPAGE_CONVERSION_OPTIMISATION.md`). Per `PROMPT_REGISTER.md` non-overwrite and versioning rules (following the precedent of `WPCP-P1.6-V07` resolving a submitted `V06` collision), the existing `WPCP-P2.70-V01` record and report are preserved untouched, and this optimisation pass is registered as **`WPCP-P2.70-V02`**.

All `WPCP-P2.70-V01` conversion, first-party attribution, deep-linked booking pre-selection, CareBot page-aware enquiry, duplicate-submit protection, and `/69admin/` conversion reporting implementations remain intact.

---

## 2. Sections Updated & Content Reduced

1. **Hero (`/src/components/sections/HeroSection.tsx` & `/src/data/homepageData.ts`)**
   - Tightened vertical spacing (`pt-8 pb-12 sm:pt-10 sm:pb-16 lg:pt-12 lg:pb-20`), subtitle (`"Lean builds, Core Web Vitals speed, and staging-first care—with 100% client ownership."`), and micro-copy (`"Free scoping · UK weekday slots · Zero lock-in"`).
   - Shortened `HERO_COMMITMENTS` labels/values for faster scanning.
   - Removed the redundant Tier 3 `HERO_CAPABILITIES` bottom strip that duplicated claims already shown in the hero headline, subtitle, and commitments strip.
   - Tightened the right-hand Fiverr studio card title and caption; preserved `hero_primary_cta` event tracking, email-only direct enquiries, `HeroMascot3D`, and studio plates.

2. **Five Core Disciplines (`/src/components/sections/ServicesSections.tsx` `#services-overview` & `homepageData.ts`)**
   - Shortened section heading/description and condensed every `CORE_SERVICE_TRACKS` entry (`description`, `bestFor`, `problemsSolved`, and all 4 `deliverables`) into concise, scan-ready agency copy.
   - Trimmed segmented tab height (`min-h-[60px]`) and balanced split showcase panel spacing (`p-6 sm:p-8 lg:p-9 gap-6`) while keeping keyboard arrow support, progress hairline, `"Explore ..."` CTAs, and deep-linked `"Book a scoping slot →"` (`service_cta`) tracking.

3. **Website Care Plans (`/src/components/sections/ServicesSections.tsx` `#website-care` & `homepageData.ts`)**
   - Shortened section intro, `CARE_PLAN_TIERS` summaries, and all highlight bullets while keeping `"Enquire for Pricing"` and all 3 tiers (`Essential Care`, `Advanced Care`, `Elite Care`) plus the card/matrix view switcher.
   - Tightened card padding (`p-5 sm:p-7`) and vertical rhythm.

4. **One-Off Repairs & Quick-Fix (`/src/components/sections/ServicesSections.tsx` `#quick-fix`)**
   - Shortened heading (`"Need a standalone WordPress fix?"`) and intro to one crisp sentence.
   - Upgraded the 4 problem categories into compact icon-accented highlight tiles (`AlertTriangle`, `ShieldCheck`, `Layers`, `Check`) to improve scannability and balance card whitespace.
   - Preserved `Book 15-Min Triage` (`service_cta`), email Quick Fix details, and `/services/website-care-support/#care-emergency` deep link.

5. **Speed, Technical SEO & AI Search (`/src/components/sections/ServicesSections.tsx` `#seo-ai-search`)**
   - Tightened section heading/intro and card padding (`p-6 sm:p-7`).
   - Added distinct icon-tile header badges (`Search` on dark teal vs `Zap` on primary teal) to visually separate the two complementary tracks.
   - Condensed `WordPress Speed Optimisation` copy while keeping honest zero-ranking-guarantee framing and direct `architecture-audit` booking links (`service_cta`).

6. **Why Choose WPCarePoint (`/src/components/sections/TrustAndProcessSections.tsx` `#why-wpcarepoint` & `homepageData.ts`)**
   - Shortened all 4 `WHY_CHOOSE_POINTS` titles, standards, and descriptions.
   - Added Lucide icon badges (`KeyRound`, `Code2`, `ShieldCheck`, `Mail`) paired with editorial indices (`01.`–`04.`) inside the 2×2 grid and tightened card padding (`p-5 sm:p-6`).

7. **Working Process (`/src/components/sections/TrustAndProcessSections.tsx` `#our-process` & `homepageData.ts`)**
   - Condensed `WORKING_PROCESS_STEPS` titles, summaries, and deliverable labels.
   - Trimmed interactive dark-teal card heights (`min-h-[195px] sm:min-h-[220px]`) so the `.01`–`.04` rail scans cleanly without excessive scroll height.

8. **Portfolio & Fiverr Reviews (`/src/components/sections/TrustAndProcessSections.tsx` `#portfolio-preview` & `homepageData.ts`)**
   - Shortened `FIVERR_PORTFOLIO_SHOWCASE` heading, summary, and 4 track bullets.
   - Streamlined the right-hand `@hdhiren` reviews card to 3 concise single-line proof items, reducing vertical bloat while preserving verified Fiverr links, `Book a Scoping Slot` (`service_cta`), and direct email contact.

9. **FAQ (`/src/components/sections/TrustAndProcessSections.tsx` `#faq` & `homepageData.ts`)**
   - Tightened all 5 `HOMEPAGE_FAQS` answers to single crisp sentences while keeping every contextual relative link intact.

10. **Partnerships & Technical Guides (`/src/components/home/HomePageView.tsx`)**
    - Shortened section heading and both card descriptions; added `wpc-studio-card` hover polish and compact horizontal guide links while keeping `"Enquire for Partner Pricing"` and Markdown/RSS links.

11. **Bottom CTA (`/src/components/ui/CtaSection.tsx`)**
    - Tightened default headline/description copy and vertical padding (`py-16 lg:py-20`) while keeping email-only direct contact (`wpcarepoint@gmail.com`), copy button, and Nutfield `RH1 4HW` address.

---

## 3. Motion & Interaction Refinements (`/src/index.css`)

No new animation libraries or runtime dependencies were added. Building on the existing singleton `IntersectionObserver` (`MotionPrimitives.tsx`) and compositor-only CSS transforms:
- Added subtle tactile button press scale feedback (`.wpc-btn-shine:active { transform: scale(0.985); }`).
- Added lightweight icon-badge hover glide (`.wpc-icon-tile`, compositor-only `translate3d` + `scale` on `.group:hover`).
- Added `.wpc-icon-tile` to the `@media (prefers-reduced-motion: reduce)` disable list alongside all existing motion classes.

---

## 4. Accessibility, Contrast & Performance Notes

- **WCAG 2.2 AA Contrast Preserved:** Retained `#57626c` (`>= 5.87:1` on light surfaces) instead of reverting to `#6c757d` (`4.44:1`), keeping Task `2.22` AA compliance intact alongside `#003b4f`, `#00749c`, `#00b2d4`, `#f7f9fa`, and `#2e2e2e`.
- **Keyboard & Focus:** Preserved arrow-key tab navigation in `#services-overview`, `aria-pressed` states on process stages and care view toggles, and visible `focus-visible` rings.
- **Zero Regression in SEO & Routes:** All `31` canonical public routes, sitemap parity, JSON-LD, email-only `/contact/` (`Decision #54`), password-only Express `/69admin/`, and clean single-role `/login/` + `/account/` portal remain unchanged.
- **Bundle Check:** `dist/assets/HomePageView-*.js` built cleanly at `70.96 kB` (`14.36 kB` gzip) and CSS at `141.37 kB` (`23.50 kB` gzip) with zero new packages.

---

## 5. Verification Results

- `npx tsx src/lib/__tests__/conversion.test.ts`: **11 passed, 0 failed**
- `npx tsx src/features/account/__tests__/account.test.ts`: **10 passed, 0 failed** (including zero active legacy partner references)
- `compile_applet`: **PASS**
- `lint_applet` (`tsc --noEmit`): **PASS**
- `npm run build && node scripts/verify-build-artifacts.mjs`: **PASS** (`31 routes`, preserved noindex `dist/404.html`, safe `dist/.htaccess`, `31`-URL sitemap parity, zero staging/internal leaks, safe deploy workflow)
- Live HTTP Route Checks (`http://127.0.0.1:3000`):
  - `200`: `/`, `/services/`, `/wordpress-speed-optimisation/`, `/services/website-care-support/`, `/white-label-wordpress-support-uk/`, `/blog/`, `/contact/`, `/book-appointment/`, `/69admin/`, `/login/`, `/account/`
  - `404`: `/affiliate/`, `/account/affiliate/`, `/account/affiliate/dashboard/`
- `dist/assets/` Secret & Legacy Scan: Completed (no private server secrets or unexpected active references; only pre-existing scoped public Firebase browser key, intentional `removeItem` cleanup in `App.tsx`, and historical migration filename label in `AccountShell`).

---

## 6. Pending Items / Honest Limits

- **Manual Browser Visual QA Required:** No Playwright Chromium binary is available in this container (`NO_BROWSER_BIN`), so visual checks across desktop (`1440px`/`1280px`), tablet (`768px`), and mobile (`390px`/`375px`/`320px`) must be reviewed manually in a browser.
- **Live Supabase Decommission Pending:** Execution of `/supabase/migrations/20261225000900_decommission_affiliate_programme.sql` and `/supabase/tests/affiliate_decommission_test.sql` from `WPCP-P2.69-V02` remains pending owner Supabase credentials.
- **Stage 3 Status:** Remains strictly `NOT READY / NOT AUTHORISED` (`VER-04`–`VER-06`, `VER-18` open; `VER-17` `ON HOLD`).
