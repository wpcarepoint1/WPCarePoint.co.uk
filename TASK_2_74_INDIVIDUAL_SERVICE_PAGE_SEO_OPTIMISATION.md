# WPCP-P2.74-V01 — Individual Service Page SEO, SXO, AIO & GEO Optimisation

**Project:** WPCarePoint.co.uk Rebuild & Reopening  
**Stage:** Stage 2 ONLY (`LOCAL IMPLEMENTATION`)  
**Task ID:** `WPCP-P2.74-V01`  
**Date:** 2026-12-27  
**Status:** **`COMPLETED LOCALLY`** *(All 12 service routes optimised, verified via TypeScript, build, artifact checks, 31/31 unit tests, 12/12 prerendered SEO/schema/link checks, and clean secret/brand scans. `NO_BROWSER_BIN` in container; live Search Console / keyword-volume tools not configured.)*  
**Next Valid Task ID:** `WPCP-P2.75-V01`  
**Governance:** `Tasks 1.1–2.73` and `Decisions #1–#75` preserved verbatim · **No `Decision #76` created** · `VER-17` remains **`ON HOLD`** · Stage 3 remains **`NOT READY / NOT AUTHORISED`**.

---

## 1. Objective & Scope Guardrails

Individually optimise the **Services Hub (`/services/`)** and all **11 dedicated service pages** for traditional Google organic search, **SXO** (Search Experience Optimisation), **AIO** (AI Optimisation), **GEO** (Generative Engine Optimisation), and natural-language/conversational UK queries—while preserving 100% of the `WPCP-P2.73-V01` visual redesign, interactive diagrams, hero compositions, canonical URLs, and 31-URL sitemap.

**Strict exclusions honoured:**
- Local implementation only; zero changes to auth, `/69admin/`, APIs, databases, DNS, hosting, email, or deployment.
- `/contact/` preserved email-only (`Decision #54`); zero affiliate references; zero new npm dependencies.
- Zero guaranteed rankings, traffic, indexing, or AI citations; zero fake ratings, reviews, awards, or prices.

---

## 2. Individual Keyword & Search-Intent Mapping

> **Data transparency note:** Live Google Search Console and third-party keyword-volume tools are **not configured** in this workspace. Keyword themes and search-intent splits below are grounded solely in verified site architecture, UK buyer language (`en-GB`), and anti-cannibalisation analysis. **Zero search volumes, difficulty scores, or ranking positions have been invented.**

| # | Canonical Route | Primary Topic / Intent Focus | Anti-Cannibalisation Boundary |
|---|---|---|---|
| 1 | `/services/` | WordPress & web development services UK (commercial directory / comparison) | Routes visitors to the right specialist track; never competes on single-service depth. |
| 2 | `/services/website-development/` | WordPress & React website development UK (custom builds, block themes, ownership) | Owns full custom website builds & rebuilds (WordPress Gutenberg, React/Next.js). |
| 3 | `/wordpress-speed-optimisation/` | WordPress speed optimisation & Core Web Vitals UK (LCP, INP, CLS, TTFB, DB) | Owns diagnostic performance tuning and staging speed audits. |
| 4 | `/services/ecommerce-development/` | WooCommerce & eCommerce development UK (GBP, UK VAT, Stripe SCA, HPOS) | Owns UK online store architecture, retail checkouts, and trade commerce. |
| 5 | `/services/ai-business-automation/` | AI & business workflow automation UK (CRM, billing, webhooks, human approval) | Owns **back-office / operational** automation & enquiry routing. |
| 6 | `/services/website-care-support/` | WordPress maintenance & care plans UK (updates, backups, security, Quick Fixes) | Owns ongoing site stewardship, hardening, and standalone WordPress repairs. |
| 7 | `/services/ai-search-optimisation/` | AI search optimisation (AIO & GEO) UK (entity schema, AI answer assistants) | Owns **AI search / AIO / GEO**, entity trust, and conversational answer clarity. |
| 8 | `/services/search-engine-optimisation/` | Technical & on-page SEO services UK (crawl hygiene, canonicals, 301 migrations) | Owns **traditional technical & on-page SEO**, crawlability, and safe migrations. |
| 9 | `/services/custom-web-solutions-integrations/` | Custom web solutions & API integrations (bespoke blocks, REST/webhooks) | Owns bespoke software modules, React interfaces, and API bridges. |
| 10 | `/services/ai-powered-website-development/` | AI-powered website features & builds UK (grounded search, brief helpers) | Owns **on-site AI features** inside websites with human guardrails & disclosure. |
| 11 | `/services/branding-brand-identity/` | Web branding & UI design systems UK (WCAG 2.2 AA palettes, type, tokens) | Owns digital visual identity, accessible colour systems, and Gutenberg UI tokens. |
| 12 | `/services/digital-marketing-online-growth/` | Digital growth & conversion support UK (service pages, PECR-safe analytics) | Owns conversion alignment, landing-page clarity, and privacy-safe measurement. |

---

## 3. Before & After Metadata and H1 Comparison (All 12 Routes)

All 12 routes now ship **unique, topic-first, UK-grounded, brand-signed `<title>` tags (`49–54` chars)**, **unique `<meta name="description">` tags (`139–150` chars)**, **exact `og:title === title` parity**, and **unique `<h1>` headings**. Exact canonical URLs are unchanged.

| Route | Title Before (chars) | Title After (chars) | Desc After (chars) | H1 After |
|---|---|---|---|---|
| `/services/` | `WordPress, WooCommerce & AI Services UK` (39) | `WordPress & Web Development Services UK \| WPCarePoint` (53) | `145` | `WordPress, WooCommerce, care & AI services for UK businesses.` |
| `/services/website-development/` | `WordPress Website Development UK` (32) | `WordPress & React Website Development UK \| WPCarePoint` (54) | `149` | `WordPress & React websites engineered for speed and full ownership.` |
| `/wordpress-speed-optimisation/` | `WordPress Speed Optimisation UK — CWV` (37) | `WordPress Speed Optimisation & CWV UK \| WPCarePoint` (51) | `149` | `WordPress speed optimisation driven by real Core Web Vitals diagnostics.` |
| `/services/ecommerce-development/` | `WooCommerce Development Agency UK` (33) | `WooCommerce & eCommerce Development UK \| WPCarePoint` (52) | `148` | `WooCommerce & UK online stores built for fast checkout and VAT clarity.` |
| `/services/ai-business-automation/` | `AI Business Process Automation UK` (33) | `AI & Business Workflow Automation UK \| WPCarePoint` (50) | `147` | `AI & business automation linking your website, CRM, and operations.` |
| `/services/website-care-support/` | `WordPress Maintenance Plans UK` (30) | `WordPress Maintenance & Care Plans UK \| WPCarePoint` (51) | `150` | `WordPress maintenance & care plans keeping UK sites secure and updated.` |
| `/services/ai-search-optimisation/` | `SEO & AI Search Optimisation UK (AIO & GEO)` (43) | `AI Search Optimisation (AIO & GEO) UK \| WPCarePoint` (51) | `142` | `AI search optimisation (AIO & GEO) built for clarity and entity trust.` |
| `/services/search-engine-optimisation/` | `Technical & On-Page SEO Services UK` (35) | `Technical & On-Page SEO Services UK \| WPCarePoint` (49) | `144` | `Technical & on-page SEO rooted in clean WordPress site structure.` |
| `/services/custom-web-solutions-integrations/` | `Custom WordPress & API Integrations UK` (38) | `Custom Web Solutions & API Integrations \| WPCarePoint` (53) | `139` | `Custom web solutions & API integrations built around your workflow.` |
| `/services/ai-powered-website-development/` | `AI-Powered Website Development UK` (33) | `AI-Powered Website Features & Builds UK \| WPCarePoint` (53) | `143` | `AI-powered website features built with human oversight and guardrails.` |
| `/services/branding-brand-identity/` | `Web Branding & Visual Identity UK` (33) | `Web Branding & UI Design Systems UK \| WPCarePoint` (49) | `148` | `Web branding & visual identity systems built for accessible UI.` |
| `/services/digital-marketing-online-growth/` | `Digital Marketing & Conversion Support UK` (41) | `Digital Growth & Conversion Support UK \| WPCarePoint` (52) | `144` | `Digital growth & conversion support grounded in clear UK websites.` |

---

## 4. Content & Cannibalisation Improvements

- **Services Hub (`/services/`):** Expanded hero description and overview paragraph to clearly summarise all 11 services; diversified all 7 supporting expertise anchor texts (`Review WordPress Speed Tuning`, `View Technical SEO Scope`, `Inspect API & Custom Builds`, `See On-Site AI Features`, `Explore UI & Brand Systems`, `Review Conversion & Growth`, `View One-Off Quick Fixes`).
- **SEO vs AI Search split:**
  - `/services/ai-search-optimisation/` updated `serviceSchemaName` and `breadcrumbLabel` to **`AI Search Optimisation (AIO & GEO)`**, sharpened `hero.eyebrow`, `hero.headline`, and `hero.description` around entity graphs, factual summaries, and conversational FAQs, and cross-links to `/services/search-engine-optimisation/` for classic crawl/301 hygiene.
  - `/services/search-engine-optimisation/` owns **`Technical & On-Page SEO`**, crawl hygiene, canonicals, safe 301 migrations, and WordPress structure, linking onward to `/services/ai-search-optimisation/` for AIO/GEO.
- **Automation vs On-Site AI split:**
  - `/services/ai-business-automation/` focuses on back-office CRM, billing, and webhook workflows under UK GDPR limits and staff sign-off.
  - `/services/ai-powered-website-development/` focuses on on-site AI features (grounded search, guided enquiry briefs, editorial tools) with disclosure and human guardrails.

---

## 5. Internal Linking Matrix & Orphan Elimination

Every dedicated service page now receives **2–3 inbound peer links** in prerendered HTML (excluding the `/services/` Hub), **zero broken internal links** exist against the 31-URL sitemap (+ `/book-appointment/`), repetitive generic anchors (`Explore Speed Optimisation`, `Explore Website Care`, `Explore eCommerce Builds`, `Explore Online Growth`) were replaced with natural topic-specific anchors, and **8 distinct verified UK `/blog/*` guides** are linked directly inside relevant service clusters:

| Target Service Route | Inbound Peer Sources (excl. `/services/` Hub) | Count |
|---|---|---|
| `/services/website-development/` | `custom-web-solutions-integrations`, `branding-brand-identity`, `digital-marketing-online-growth` | **3** |
| `/wordpress-speed-optimisation/` | `ecommerce-development`, `website-care-support`, `search-engine-optimisation` | **3** |
| `/services/ecommerce-development/` | `website-development`, `custom-web-solutions-integrations`, `branding-brand-identity` | **3** |
| `/services/ai-business-automation/` | `custom-web-solutions-integrations`, `ai-powered-website-development` | **2** |
| `/services/website-care-support/` | `wordpress-speed-optimisation`, `digital-marketing-online-growth` | **2** |
| `/services/ai-search-optimisation/` | `search-engine-optimisation`, `ai-powered-website-development`, `digital-marketing-online-growth` | **3** |
| `/services/search-engine-optimisation/` | `wordpress-speed-optimisation`, `ai-search-optimisation`, `digital-marketing-online-growth` | **3** |
| `/services/custom-web-solutions-integrations/` | `ai-business-automation`, `ai-powered-website-development` | **2** |
| `/services/ai-powered-website-development/` | `ai-business-automation`, `ai-search-optimisation`, `custom-web-solutions-integrations` | **3** |
| `/services/branding-brand-identity/` | `website-development`, `ecommerce-development`, `digital-marketing-online-growth` | **3** |
| `/services/digital-marketing-online-growth/` | `search-engine-optimisation`, `branding-brand-identity` | **2** |

**Verified `/blog/*` technical guides linked from service clusters (8 distinct slugs):**
- `/blog/gutenberg-block-themes-vs-page-builders-uk/` ← `website-development`
- `/blog/wordpress-speed-audit-ttfb-database-uk/` ← `wordpress-speed-optimisation`
- `/blog/woocommerce-checkout-uk-vat-stripe-sca/` ← `ecommerce-development`
- `/blog/wordpress-uk-gdpr-pecr-automation-guide/` ← `ai-business-automation`
- `/blog/wordpress-maintenance-checklist-uk/` ← `website-care-support`
- `/blog/wordpress-ai-search-optimisation-llms-txt-uk/` ← `ai-search-optimisation`
- `/blog/wordpress-301-redirect-migration-guide-uk/` ← `search-engine-optimisation`
- `/blog/wordpress-wcag-22-aa-accessibility-uk/` ← `branding-brand-identity`

---

## 6. Unified Schema.org JSON-LD & Technical SEO Fixes

- **Created `/src/utils/serviceSchema.ts`** (pure TypeScript with zero `.tsx` imports for safe Node/Vite prerender use):
  - Exports `ORG_ENTITY_ID` (`https://wpcarepoint.co.uk/#organisation`), `WEBSITE_ENTITY_ID` (`https://wpcarepoint.co.uk/#website`), `buildSharedOrganisationNode()` (`@type: 'ProfessionalService'` with logo `wpcarepoint-logo-512.png`, address, `contactPoint`, `sameAs`, `areaServed`), `buildSharedWebsiteNode()`, `buildDedicatedServiceJsonLd()` (`8` graph nodes incl. `Service` with `serviceType`, `audience`, and price-free `OfferCatalog`), and `buildServicesHubJsonLd()` (`6` graph nodes incl. `CollectionPage` + `ItemList` with `numberOfItems`).
  - Eliminated the prior mismatch where dedicated service pages emitted inline `@type: 'Organization'` lacking `@id`, logo, or address.
- **Updated `/src/components/service-detail/DedicatedServicePage.tsx` and `/src/components/services-hub/ServicesHubView.tsx`** to consume the shared schema builder directly.
- **Updated `/vite.config.ts`**:
  - Replaced inline JSON-LD blocks inside both `buildDedicatedServicePrerenderHtml()` and `buildServicesHubPrerenderHtml()` with the exact same pure-TS builders for **100% SSR/SPA schema parity**.
  - Added `suitabilitySection.considerOther` links, `relatedSection.items` links, and `/services/`, `/book-appointment/`, `/contact/` links inside `buildDedicatedServicePrerenderHtml()` so raw crawlers without JavaScript receive the full internal link graph.

---

## 7. Files Created & Modified

**Created:**
- `/src/utils/serviceSchema.ts`
- `/TASK_2_74_INDIVIDUAL_SERVICE_PAGE_SEO_OPTIMISATION.md`

**Modified:**
- `/src/components/service-detail/DedicatedServicePage.tsx`
- `/src/components/services-hub/ServicesHubView.tsx`
- `/vite.config.ts`
- `/src/data/servicesHubData.ts`
- `/src/data/services/website-development.ts`
- `/src/data/services/wordpress-speed-optimisation.ts`
- `/src/data/services/ecommerce-development.ts`
- `/src/data/services/ai-business-automation.ts`
- `/src/data/services/website-care-support.ts`
- `/src/data/services/ai-search-optimisation.ts`
- `/src/data/services/search-engine-optimisation.ts`
- `/src/data/services/custom-web-solutions-integrations.ts`
- `/src/data/services/ai-powered-website-development.ts`
- `/src/data/services/branding-brand-identity.ts`
- `/src/data/services/digital-marketing-online-growth.ts`
- `/PROJECT_STATUS.md`
- `/PROMPT_REGISTER.md`

---

## 8. Verification Results

| Check | Result |
|---|---|
| `compile_applet` | **PASS** — `Build succeeded - the applet is compiled` |
| `lint_applet` (`tsc --noEmit`) | **PASS** — `0` TypeScript errors |
| Unit tests (`growthAnalytics`, `conversion`, `account`) | **PASS** — `31/31` (`10/10` + `11/11` + `10/10`) |
| `npm run build && node scripts/verify-build-artifacts.mjs` | **PASS** — `31` routes, preserved noindex `dist/404.html`, safe `dist/.htaccess`, `31`-URL sitemap parity, zero staging/internal leaks |
| Prerendered service SEO/Schema/Link check (`12` routes) | **PASS** — `12/12` unique `<title>` (`49–54` chars), unique `<meta name="description">` (`139–150` chars), unique `<h1>`, `og:title === title`, preserved canonicals, valid JSON-LD (`graph(6)` hub / `graph(8)` dedicated, zero prices in `OfferCatalog`), `0` broken internal links, `2–3` inbound peer links per service page, `8` distinct `/blog/*` guides linked |
| `dist/assets/aistudio/` exclusion check | **PASS** — `false` (absent) |
| Secret / brand / fake-rating / affiliate scan (`16` touched files) | **PASS** — `0` hits |

---

## 9. Unavailable Integrations & Remaining Limitations

- **Live Search Console & Keyword-Volume Tools:** Not configured in this workspace; keyword mapping uses verified site structure and search-intent analysis only (zero fabricated metrics). Real query performance, impressions, and CTR should be reviewed once Search Console is connected post-launch.
- **Automated Headless Browser Screenshot QA:** Unavailable in this container (`NO_BROWSER_BIN`). Please visually spot-check the updated H1 lengths across desktop and mobile in preview (all `WPCP-P2.73-V01` layouts, hero compositions, and interactive diagrams are structurally untouched).
- **Stage 3 Blockers:** Unchanged (`VER-04`–`VER-06`, `VER-18` open; `VER-17` strictly `ON HOLD`; live Supabase `000900` affiliate decommission pending credentials; Stage 3 remains `NOT READY / NOT AUTHORISED`).
