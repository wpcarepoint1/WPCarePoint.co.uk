# WPCP-P2.89-V01: Premium Portfolio Showcase, Interactive Case Studies & Project Discovery Experience

**Status:** COMPLETE (Stage 2 local implementation only — Stage 3 remains `NOT READY / NOT AUTHORISED`; no `Decision #76`; `VER-17` remains `ON HOLD`).
**Date:** 2026-12-31
**Scope Note:** This report records the superseding `WPCP-P2.89-V01` task for the premium portfolio showcase and interactive case study experience. The separate earlier prompt requesting Secure Lead Persistence & Project Deliverables Checkboxes can be scheduled as `WPCP-P2.90-V01` if still required.

## Summary of Changes

### 1. Portfolio Types, Discovery & Readiness Helpers (`src/lib/portfolioTypes.ts`)
- Added `PORTFOLIO_SERVICE_LABEL_BY_ROUTE`, `'featured_updated'` activity action, and optional `featuredOrder` across `PortfolioCaseStudyDoc`, `PublicPortfolioCaseStudy`, and `PORTFOLIO_ALLOWED_PROJECT_KEYS`.
- Added active-only discovery helpers (`getActivePortfolioTechnologies`, `getActivePortfolioServices`, `filterPublishedPortfolioProjects`) supporting category, technology, service, and keyword filtering without exposing empty taxonomy options.
- Added `getFeaturedHomepageProjects` (ordered by `featuredOrder ?? sortOrder`, then `updatedAt`) and `getProjectCompletionChecklist` (13-step case study readiness tracker).
- Updated `getRelatedProjectsForService` to respect featured status and ordering.

### 2. Server-Side Featured Gating & Draft Preview (`server/admin/portfolioStore.ts`, `server.ts`)
- Updated `saveAdminPortfolioProject` to persist `featuredOrder` and automatically clear `featuredOnHome` whenever a project is not `published` (including re-review downgrades).
- Added `getAdminPortfolioProjectPreview(idOrSlug)` returning sanitised public fields (`toPublicPortfolioCaseStudy`) plus status, `isPublic`, publication blockers, and 13-step checklist completion.
- Added `updateFeaturedPortfolioProjects(featuredOrderedIds, actorLabel)` rejecting any draft, unverified, or archived project with HTTP `400`, syncing the public snapshot, and recording `featured_updated` activity.
- Added `401`-gated, `Cache-Control: no-store` endpoints:
  - `GET /api/admin/portfolio-projects/:id/preview`
  - `PUT /api/admin/portfolio-featured`

### 3. Reusable Showcase Components & Upgraded Public Pages
- **`src/components/portfolio/PortfolioProjectCard.tsx`** — 5 responsive variants (`editorial`, `grid`, `featured`, `compact`, `preview`) with zero-broken-image fallbacks, `referrerPolicy="no-referrer"`, unboxed `·` metadata, reduced-motion guards, and safe HTTP(S) external link validation.
- **`src/components/portfolio/PortfolioLightboxModal.tsx`** — keyboard-accessible (`Escape`, `ArrowLeft`, `ArrowRight`), focus-restoring full-screen image lightbox.
- **`src/components/portfolio/PortfolioPageView.tsx`** — split-screen editorial hero, Featured Showcase lead band, active-only discovery filters (category, technology, service, search, reset, `aria-live` count), honest verification-first empty state with 4-card Service Discovery band when zero projects are published, and preserved separate Fiverr `@hdhiren` reference section.
- **`src/components/portfolio/PortfolioCaseStudyView.tsx`** — exported reusable `PortfolioCaseStudyArticle` (shared by public route and admin preview modal with `Authenticated Administrator Preview` banner), 12 flexible narrative sections omitting empty fields cleanly, keyboard lightbox, genuine Before/After toggle only when both exist, compact related projects, contextual `/book-appointment/?mode=enquiry` CTAs, `imageUrlOverride`/`imageAltOverride` SEO metadata, and `CreativeWork` + `BreadcrumbList` JSON-LD.
- **`src/components/portfolio/FeaturedPortfolioBand.tsx`** — live-aware showcase band mounted in:
  - `src/components/home/HomePageView.tsx` (`Selected Projects`)
  - `src/components/services-hub/ServicesHubView.tsx` (`Explore Our Project Experience`)
  - `src/components/technology/TechnologySolutionsPageView.tsx` (`See What We Have Built`)
- **`src/components/service-detail/ServiceRelatedProjectsSection.tsx`** — reuses `PortfolioProjectCard variant="compact"` for matching published projects or renders a clean contextual enquiry CTA bar across all 18 service pages when zero matches exist.

### 4. Owner Publishing Workflow (`/69admin/` Portfolio Workspace)
- Updated `src/components/admin/AdminPortfolioManagerTab.tsx` with:
  - New **Featured Showcase** sub-tab restricted strictly to verified, published projects with Move Up/Down ordering, Save Featured Order, and live homepage card preview.
  - 13-step Case Study Readiness progress bar and checklist inside the project editor.
  - Gallery image management controls (thumbnail preview, Move Up/Down ordering, `standard`/`before`/`after` type selector, editable alt text and caption, remove).
  - Live `SEO Title` (`0/65`) and `SEO Description` (`0/155`) character counters.
  - **Preview Public Layout** button on saved project rows (via authenticated preview API) and inside the editor form, opening a full-screen modal rendering `PortfolioCaseStudyArticle`.

## Verification Results
- `compile_applet` (production Vite build): **PASS**
- `lint_applet` (`tsc --noEmit`): **PASS** (0 errors)
- `node scripts/verify-build-artifacts.mjs`: **PASS** (40 canonical routes, 40-URL sitemap parity, `noindex` `dist/404.html`, safe `dist/.htaccess`)
- `node --import tsx --test --test-concurrency=1 src/lib/__tests__/*.test.ts`: **42/42 PASS** (including new `portfolioP289.test.ts` covering discovery filters, featured ordering, 13-step checklist, server-side featured gating, draft preview stripping, SSR rendering across all 5 card variants & minimal/full case study views, banned-phrase scan, and clean repo state check)
- `node --import tsx --test --test-concurrency=1 server/admin/__tests__/*.test.ts`: **15/18 PASS** (3 pre-existing failures solely due to empty ephemeral `server/.cache/` P2.79 blog drafts)
- Live HTTP checks after `restart_dev_server`:
  - `200`: `/`, `/portfolio/`, `/services/`, `/technology-solutions/`, `/api/portfolio/public`, `/data/portfolio-public.json`
  - `404`: `/portfolio/non-existent-p289/`, `/api/portfolio/public/non-existent-p289`, `/api/media/portfolio/non-existent.png`
  - `401`: `GET /api/admin/portfolio-projects/any-id/preview`, `PUT /api/admin/portfolio-featured`
- Real-browser visual QA: **PENDING (`NO_BROWSER_BIN` — no Chromium/Chrome binary installed in container)**

## Governance & Data Integrity Check
- Published portfolio projects: **`0`** (`public/data/portfolio-public.json` has `projects: []`)
- Preserved `P2.86` owner-audit candidates: **`3`** (`cand-direct-agency-intake`, `cand-fiverr-portfolio-hdhiren`, `cand-fiverr-profile-hdhiren`)
- Fabricated projects, clients, screenshots, testimonials, metrics, or `AggregateRating` schema: **NONE**
- Banned comparative WordPress phrases, `dangerouslySetInnerHTML`, `contact@wpcarepoint.co.uk`: **NONE**
- `/contact/` remains email-only (`Decision #54`); Stage 3 remains `NOT READY / NOT AUTHORISED`; no `Decision #76`; `VER-17` remains `ON HOLD`.
