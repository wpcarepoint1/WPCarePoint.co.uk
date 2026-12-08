# Task 2.35 — UK SEO Growth Roadmap: Strategic Audit & Implementation Planning

**Prompt ID:** `WPCP-P2.35-V01`  
**Execution Date:** `2026-12-08`  
**Stage / Release:** Stage 2 — Design & Development (`Release 1`)  
**Previous Registered Tasks:** `WPCP-P2.33-V01` (`Task 2.33` — `PARTIALLY COMPLETE / BLOCKED`) and `WPCP-P2.34-V01` (`Task 2.34` — `COMPLETED LOCALLY; NOT DEPLOYED`)  
**Strategic Reference:** WPCarePoint UK SEO Roadmap (`9 December 2026` audit document)  
**Owner Decisions Preserved:** `Decisions #1–#75` verbatim *(**No `Decision #76` created** — not authorised)*  
**Execution Mode:** **Read-Only Audit & Implementation Planning Only** *(Zero production code, DNS, hosting, GBP, phone, external account, or deployment changes)*  
**Status:** **`COMPLETED (AUDIT & PLAN PRESENTED — AWAITING OWNER APPROVAL BEFORE IMPLEMENTATION)`**

---

## 0. Governance Verification & Incomplete Dependency Notice (`Task 2.33` Reported First)

Per Section 1 governance rules, `/PROJECT_STATUS.md` and `/PROMPT_REGISTER.md` were inspected prior to auditing:

| Check | Verified Record | Status |
|---|---|---|
| **Task 2.33 (`WPCP-P2.33-V01`)** | Registered on `2026-12-07` (`/TASK_2_33_FIREBASE_LIVE_AUTHENTICATION_VERIFICATION.md`). Re-probed read-only on `2026-12-08`. | **`PARTIALLY COMPLETE / BLOCKED`** — Independent live probes against Firebase project `wpcarepoint-1752875887024` still return `HTTP 400 PASSWORD_LOGIN_DISABLED` and omit `wpcarepoint.co.uk` / `www.wpcarepoint.co.uk` from `authorizedDomains`. **Reported first as an unresolved dependency — NOT skipped.** |
| **Task 2.34 (`WPCP-P2.34-V01`)** | Registered on `2026-12-08` (`/TASK_2_34_UK_SEO_CONTENT_PIPELINE_AND_WHITE_LABEL.md`). | **`COMPLETED LOCALLY (NOT DEPLOYED)`** — Already implemented local `20`-route title/meta optimisation, verified Fiverr `sameAs`, zero-dependency Markdown `/blog/` + `/rss.xml`, and `/white-label-wordpress-support-uk/`. Live `https://wpcarepoint.co.uk/` still serves the pre-`P2.34` `16`-route build. |
| **Next Valid Task ID & Version** | Sequential after `WPCP-P2.34-V01` | **`WPCP-P2.35-V01` (`Task 2.35`)** — No task numbering reset or overwrite. |
| **Owner Decisions** | `Decisions #1–#75` | **Preserved verbatim. No `Decision #76` created.** |
| **Other Release 1 Blockers** | `VER-04`–`VER-06` (Legal/GDPR/GA4), `VER-18` (Hostinger/DNS/GitHub), `VER-17` (Email DNS) | `VER-04`–`VER-06` & `VER-18`: **`BLOCKED`**; `VER-17`: **`ON HOLD`** (`Decision #72`); Stage 3: **`NOT READY / NOT AUTHORISED`**. |

---

## 1. Verified UK SEO Audit (Live Production vs Local `dist/` Build — `2026-12-08`)

### 1.1 Live Production (`https://wpcarepoint.co.uk/`) Read-Only Probe

| Live URL | HTTP Status | Response Time | Size | Observed State |
|---|---:|---:|---:|---|
| `/` | `200` | `0.535 s` | `9,599 B` | Title: `WPCarePoint – Web Development, eCommerce & AI Solutions Agency` (`64` chars — missing `"WordPress"` and `"UK"`). |
| `/sitemap.xml` | `200` | `0.393 s` | `3,060 B` | **`16` URLs**, uniform `<lastmod>2026-12-02</lastmod>`. |
| `/robots.txt` | `200` | `0.368 s` | `920 B` | Allows `Googlebot`, `Google-Extended`, `Bingbot`, `OAI-SearchBot`, `GPTBot`, `ChatGPT-User`, `PerplexityBot`, `ClaudeBot`, `Applebot`, `DuckAssistBot`, `Amazonbot` + `Sitemap:` directive. |
| `/blog/` | `404` | `0.385 s` | `0 B` | Not yet deployed to production. |
| `/white-label-wordpress-support-uk/` | `404` | `0.372 s` | `0 B` | Not yet deployed to production. |
| `/rss.xml` | `404` | `0.353 s` | `0 B` | Not yet deployed to production. |
| `/nonexistent-404-probe/` | `404` | `0.354 s` | `0 B` | True HTTP `404` confirmed (no soft-404). |

### 1.2 Local Prerendered Build (`dist/`, `20` Canonical Routes — `WPCP-P2.34-V01`)

All `20` routes were verified directly from `dist/`: **`0` broken internal links**, `1` `<h1>` per page, `100%` self-referencing canonical URLs, `100%` `en-gb` + `x-default` `hreflang`, `1` valid JSON-LD `<script>` block per page, `28` hashed assets in `dist/assets/` (self-hosted variable `WOFF2` fonts, zero external Google Fonts), `20` URLs in `sitemap.xml`, `2` items in `rss.xml`, and preserved `noindex, nofollow` `dist/404.html` (with RSS alternate link stripped).

| Route | HTML KB | Title (`chars`) | Desc (`chars`) | Headings (`H1/H2/H3`) | JSON-LD `@graph` Types |
|---|---:|---|---:|---|---|
| `/` | `9.4` | `WordPress & WooCommerce Development Agency UK` (`45`) | `146` | `1 / 4 / 5` | `WebSite + ProfessionalService` *(incl. Fiverr `sameAs`)* |
| `/services/` | `11.6` | `WordPress, WooCommerce & AI Services UK` (`39`) | `144` | `1 / 4 / 5` | `CollectionPage + BreadcrumbList + FAQPage` |
| `/about/` | `7.6` | `About WPCarePoint — UK WordPress Agency` (`39`) | `149` | `1 / 4 / 0` | `AboutPage + BreadcrumbList` |
| `/contact/` | `7.7` | `Contact WPCarePoint — UK WordPress Enquiries` (`44`) | `142` | `1 / 3 / 4` | `ContactPage + BreadcrumbList + FAQPage` |
| `/site-map/` | `12.7` | `Site Map — WPCarePoint UK Page Directory` (`40`) | `147` | `1 / 5 / 0` | `CollectionPage + BreadcrumbList` |
| `/wordpress-speed-optimisation/` | `14.9` | `WordPress Speed Optimisation UK — CWV` (`37`) | `149` | `1 / 6 / 6` | `Service + BreadcrumbList + FAQPage` |
| `/services/website-development/` | `14.4` | `WordPress Website Development UK` (`32`) | `146` | `1 / 6 / 6` | `Service + BreadcrumbList + FAQPage` |
| `/services/ecommerce-development/` | `14.5` | `WooCommerce Development Agency UK` (`33`) | `146` | `1 / 6 / 6` | `Service + BreadcrumbList + FAQPage` |
| `/services/ai-business-automation/` | `14.1` | `AI Business Process Automation UK` (`33`) | `149` | `1 / 6 / 6` | `Service + BreadcrumbList + FAQPage` |
| `/services/website-care-support/` | `14.4` | `WordPress Maintenance Plans UK` (`30`) | `144` | `1 / 7 / 6` | `Service + BreadcrumbList + FAQPage` |
| `/services/ai-search-optimisation/` | `14.9` | `SEO & AI Search Optimisation UK (AIO & GEO)` (`43`) | `147` | `1 / 6 / 6` | `Service + BreadcrumbList + FAQPage` |
| `/services/search-engine-optimisation/` | `15.4` | `Technical & On-Page SEO Services UK` (`35`) | `144` | `1 / 8 / 5` | `Service + BreadcrumbList + FAQPage` |
| `/services/custom-web-solutions-integrations/` | `14.8` | `Custom WordPress & API Integrations UK` (`38`) | `147` | `1 / 8 / 5` | `Service + BreadcrumbList + FAQPage` |
| `/services/ai-powered-website-development/` | `14.9` | `AI-Powered Website Development UK` (`33`) | `142` | `1 / 8 / 5` | `Service + BreadcrumbList + FAQPage` |
| `/services/branding-brand-identity/` | `14.4` | `Web Branding & Visual Identity UK` (`33`) | `147` | `1 / 8 / 5` | `Service + BreadcrumbList + FAQPage` |
| `/services/digital-marketing-online-growth/` | `14.9` | `Digital Marketing & Conversion Support UK` (`41`) | `140` | `1 / 8 / 5` | `Service + BreadcrumbList + FAQPage` |
| `/white-label-wordpress-support-uk/` *(local)* | `10.2` | `White-Label WordPress Support UK` (`32`) | `146` | `1 / 3 / 5` | `Service + FAQPage + BreadcrumbList` |
| `/blog/` *(local)* | `6.0` | `WordPress & WooCommerce Blog UK` (`31`) | `145` | `1 / 2 / 0` | `Blog + BreadcrumbList` |
| `/blog/wordpress-maintenance-checklist-uk/` *(local)* | `9.3` | `UK WordPress Maintenance Checklist` (`34`) | `141` | `1 / 6 / 0` | `Article + BreadcrumbList` |
| `/blog/woocommerce-core-web-vitals-guide-uk/` *(local)* | `9.9` | `WooCommerce Core Web Vitals Guide UK` (`36`) | `133` | `1 / 7 / 0` | `Article + BreadcrumbList` |

### 1.3 Empirical Gaps Verified in Current Code & Live Site

1. **Live site lags local build (`16` vs `20` routes):** `WPCP-P2.34-V01` improvements are local-only; live `/` still lacks `"WordPress"` & `"UK"` in `<title>` (`64` chars), and `/blog/`, `/white-label-wordpress-support-uk/`, and `/rss.xml` return `404` live.
2. **Local Playwright QA script drift (`scripts/qa-local-server.mjs`):** Line `460` still marks `'/blog/'` inside a `forbidden` assertion array and expects `16` routes instead of `20`, without checking `/rss.xml`.
3. **AI-search index drift (`/public/llms.txt` & `/public/llms-full.txt`):** Neither file yet references `/white-label-wordpress-support-uk/`, `/blog/`, the two published Markdown guides, or `/rss.xml`.
4. **Navigation & crawl-depth gap (`SiteHeader.tsx` & `buildHomePrerenderBody()`):** `/blog/` and `/white-label-wordpress-support-uk/` are currently linked only from `SiteFooter` and `/site-map/`, not from the primary header dropdown/nav or homepage static prerendered `<main>` HTML.
5. **Commercial conversion & trust proof gaps (owner-gated):**
   - Care plans and white-label tiers display `"Enquire for Pricing"` / `"Enquire for Partner Pricing"` (`Decisions #5`, `#13`) — UK buyers comparing maintenance retainers expect transparent GBP (`£`) ranges once owner-approved.
   - No native on-site case studies or verified UK client quotes (`Decisions #6`, `#58` — currently linked via truthful Fiverr gateway `@hdhiren`).
   - Only `1` verified `sameAs` URL (`https://www.fiverr.com/hdhiren`).
   - Email-only contact (`Decision #54`) with `VER-17` email DNS `ON HOLD` (`MX`/`SPF`/`DKIM`/`DMARC` empty on `ns1/ns2.dns-parking.com`).
6. **Legal & Hostinger adapter blockers:** `/privacy-policy/`, `/cookie-policy/`, `/terms-and-conditions/` remain unpublished pending `VER-04`–`VER-06`; GA4 remains OFF; legacy `/public/.htaccess` SPA fallback poses a soft-404 risk on Apache/Hostinger (`VER-18`).
7. **Accessibility & Performance Baseline (Carried from `P2.21`–`P2.22`):** Self-hosted variable `WOFF2` fonts, `#57626c` (`>= 5.87:1`) WCAG 2.2 AA contrast, `>= 44px` mobile tap targets, semantic button/accordion ARIA, `RouteErrorBoundary`, SSRF/CSP hardening in `server.ts`, `6.0–15.4 KB` prerendered HTML. *(Live browser re-check pending `NO_BROWSER_BIN`.)*

---

## 2. Prioritised Implementation Matrix (`P0`–`P3`)

### P0 — Critical (Technical Errors, Test Drift, Indexing & Unresolved Blockers)

| ID | Item | Current Situation | Proposed Improvement | Business & SEO Value | Dependencies | Complexity | Risks & Verification Method |
|---|---|---|---|---|---|---|---|
| **P0-1** | **Close `Task 2.33` Firebase Live Auth Blocker** | `wpcarepoint-1752875887024` returns `PASSWORD_LOGIN_DISABLED`; `wpcarepoint.co.uk` + `www` missing from `authorizedDomains`. | Owner enables Email/Password & adds both domains in Firebase Console → Save; re-run read-only live probes. | Unblocks admin dashboard access & password recovery before scaling content/leads. | Owner Firebase Console access (`WPCP-P2.33-V01`). | Low | Wrong project ID edited. Verify via safe read-only `identitytoolkit` REST probes. |
| **P0-2** | **Sync `scripts/qa-local-server.mjs` to `20` Routes** | Line `460` forbids `'/blog/'`; checks only `16` routes & skips `/rss.xml`. | Update `APPROVED_ROUTES` to `20`, remove `'/blog/'` from forbidden list, add `/rss.xml` HTTP `200` + XML check. | Restores green end-to-end automated regression gate before any release. | Owner approval for code edit. | Low | Stale tests masking real regressions. Verify via `npm run test:local-qa`. |
| **P0-3** | **Resolve `VER-17` Email DNS (`contact@wpcarepoint.co.uk`)** | Currently **`ON HOLD`** (`Decision #72`); live `MX`/`SPF`/`DKIM`/`DMARC` empty on `ns1/ns2.dns-parking.com`. | When owner lifts hold, restore verified mail DNS records without touching website `A`/`CNAME`. | Prevents lost UK enquiry emails on an email-only site (`Decision #54`). | Owner lifting `#72` + registrar/mail DNS export. | Medium | Dropping live site DNS. Verify via DoH `MX`/`TXT` lookup + live inbox test. |
| **P0-4** | **Hostinger/Edge `.htaccess` Soft-404 & Redirect Alignment (`VER-18`)** | `/public/.htaccess` contains SPA fallback risk; approved `301` (`/wordpress-security-emergency-support/` → `/services/website-care-support/`) not active. | Align `.htaccess` / host adapter before Stage 3 cutover to preserve `dist/404.html` (`HTTP 404`) and activate approved `301`/`410` rules. | Protects crawl budget, preserves legacy link equity, prevents soft-404 indexing penalties. | `VER-18` Hostinger plan purchase & Stage 3 authorisation. | Medium | Redirect loops or soft-404. Verify via `curl -I` HTTP status checks on staging/host. |
| **P0-5** | **Legal Pages (`VER-04`–`VER-06`)** | `/privacy-policy/`, `/cookie-policy/`, `/terms-and-conditions/` unpublished; GA4 OFF. | Publish advisor-reviewed UK GDPR / PECR pages once owner submits `E-04`–`E-11`. | Mandatory UK compliance trust signal; unlocks lawful analytics & form/lead capture. | Owner docs + qualified UK legal/privacy advisor (`E-04`–`E-11`). | Medium | Unlawful placeholder copy. Verify against advisor sign-off & `noindex`-free canonical checks. |

### P1 — High (Homepage Positioning, Pricing, Proof & Content Infrastructure)

| ID | Item | Current Situation | Proposed Improvement | Business & SEO Value | Dependencies | Complexity | Risks & Verification Method |
|---|---|---|---|---|---|---|---|
| **P1-1** | **Deploy Verified `P2.34` Local Build (Once Gates Clear)** | Live `/` still has `64`-char generic title; `/blog/`, `/white-label-wordpress-support-uk/`, `/rss.xml` are `404` live. | Publish the verified `20`-route `dist/` build via authorised release workflow. | Immediately adds `"WordPress"` + `"UK"` keywords to all titles, activates blog/RSS & white-label page. | Owner release authorisation + `P0-2`/`P0-4` gates. | Low | Deploying unapproved gates. Verify live `20×200`, `404`, `sitemap.xml`, `rss.xml` + GSC submission. |
| **P1-2** | **Sync `/public/llms.txt` & `/public/llms-full.txt`** | Still list only the original `16` routes. | Add `/white-label-wordpress-support-uk/`, `/blog/`, published guides, and `/rss.xml` with concise factual summaries. | Improves accuracy of AI search citations (ChatGPT Search, Perplexity, Claude, Gemini). | Owner approval for code edit. | Low | Unverified claims slipping in. Verify parity with `sitemap.xml` (`20` URLs). |
| **P1-3** | **Surface `/blog/` & `/white-label-wordpress-support-uk/` in Navigation** | Linked only in footer & `/site-map/`; missing from `SiteHeader` and homepage prerendered `<main>`. | Add subtle links in `SiteHeader` (Services dropdown + top-level `Blog` or `Guides`) and homepage prerender HTML. | Lowers crawl depth from 2+ clicks to 1 click and distributes internal PageRank from `/`. | Owner UX approval. | Low | Header crowding on tablet/mobile. Verify via responsive viewport checks (`1440px`–`320px`). |
| **P1-4** | **Publish Owner-Approved GBP (`£`) Pricing & SLAs** | Locked behind `"Enquire for Pricing"` (`Decisions #5`, `#13`). | Replace placeholders on `/services/website-care-support/`, `/#website-care`, and `/white-label-wordpress-support-uk/` with owner-approved `£` bands + realistic written response targets. | Strongly increases UK B2B conversion rate and pre-qualifies budget; eligible for commercial snippets & AI comparisons. | Explicit owner decision updating `#5`/`#13`. | Low | Publishing unapproved or unprofitable pricing. Verify `1:1` parity across UI, FAQ & schema. |
| **P1-5** | **Publish Genuine Case Studies & Verified Reviews** | Only external Fiverr link (`@hdhiren`); zero native UK case studies (`Decisions #6`, `#58`). | Add `/case-studies/` (or dedicated proof cards) using `2–3` real, client-approved WordPress/WooCommerce projects with verified before/after metrics (LCP/TTFB/order flow) and named/attributable reviews. | Primary E-E-A-T & conversion differentiator against established UK agencies. | Owner-supplied genuine screenshots, metrics & client permission. | Medium | Fabricated/unpermissioned proof. Verify written client consent & real Lighthouse/CWV exports. |

### P2 — Growth (UK Service Pages, Local SEO, White-Label & AI-Search Content)

| ID | Item | Current Situation | Proposed Improvement | Business & SEO Value | Dependencies | Complexity | Risks & Verification Method |
|---|---|---|---|---|---|---|---|
| **P2-1** | **Targeted High-Intent UK WordPress Sub-Pages** | Core `11` service pages cover broad tracks; no dedicated pages for WooCommerce Speed, Hacked Site Cleanup/Emergency, or WordPress Migration. | Add focused, non-overlapping pages only where distinct UK search intent exists (see Section 3). | Captures high-converting commercial long-tail searches without cannibalising existing routes. | Owner approval of sitemap expansion; strict anti-cannibalisation check. | Medium | Keyword cannibalisation. Verify unique target query, H1, FAQs & internal anchor map per URL. |
| **P2-2** | **Honest Surrey / Nutfield Local SEO Signals** | Uses Nutfield, Surrey `RH1 4HW` address (`PostalAddress` schema) without claiming a staffed walk-in office. | Keep address disclosure 100% factual (no virtual-office misrepresentation); add service-area language (`Surrey, London & United Kingdom — remote-first delivery`) + optional verified UK `020`/regional VoIP number if approved. | Strengthens UK geo-relevance without triggering Google Business Profile suspension or doorway penalties. | Owner decision on UK phone (`Decision #54`) & address disclosure format. | Low | GBP suspension if virtual office is misrepresented as staffed storefront. Verify against Google GBP guidelines. |
| **P2-3** | **Expand Markdown Editorial Calendar (`2` → `12+` UK Guides)** | `2` technical guides live locally (`/content/blog/*.md`). | Publish `2` evidence-based `en-GB` guides per month targeting UK WordPress maintenance, WooCommerce CWV, UK GDPR/PECR cookie hygiene, agency white-label workflows, and PHP/hosting upgrades. | Builds topical authority, fresh `lastmod` signals, RSS subscribers, and AI-search answer citations. | Editorial review by engineering team; zero AI fluff. | Medium | Thin/generic content. Verify unique technical depth, `Article` schema, internal links to money pages. |
| **P2-4** | **Cross-Domain `.co.uk` vs `.com` Deduplication Audit** | Legacy `.com` site referenced in 9 Dec guide (`229 KB` HTML, `37` scripts). | Audit `.com` vs `.co.uk` overlap; maintain unique regional copy and proper `hreflang` (`en-gb` vs `en`/`x-default`) only if both remain live. | Prevents cross-domain duplicate content filtering in UK SERPs. | Owner confirmation of `.com` ownership & long-term role. | Low | Broken reciprocal `hreflang`. Verify bidirectional tags with crawler check. |
| **P2-5** | **AI Search (GEO / AIO / SXO) Structural Enhancements** | `FAQPage`, `Service`, `Article`, `robots.txt` AI crawler access, and `llms.txt` exist. | Add concise `40–60`-word direct-answer summary boxes near top of guides and service pages, plain HTML comparison tables (already done on white-label page), and named author bios (`Person` schema) once owner approves real bios. | Increases extraction rate in Google AI Overviews, ChatGPT Search, and Perplexity citations. | Owner approval of real author profile(s). | Low | Bloating above-the-fold layout. Verify `CLS = 0` and clean mobile scannability. |

### P3 — Authority (Off-Site Citations, Reviews, Partnerships & Backlinks)

| ID | Item | Current Situation | Proposed Improvement | Business & SEO Value | Dependencies | Complexity | Risks & Verification Method |
|---|---|---|---|---|---|---|---|
| **P3-1** | **Expand Verified `sameAs` Entity Graph** | Only `https://www.fiverr.com/hdhiren` in homepage `ProfessionalService.sameAs`. | Create/verify official LinkedIn Company, GitHub Org, Clutch, and (if eligible) GBP URLs, then add exact live URLs to `sameAs`. | Solidifies Knowledge Graph entity confidence across Google & LLMs. | Owner creation of real external profiles. | Low | Dead/unverified URLs in schema. Verify `HTTP 200` + consistent NAP across all profiles. |
| **P3-2** | **Google Business Profile (Service-Area Business)** | Not yet verified/optimised. | Register as a **Service-Area Business** (hiding street address if `RH1 4HW` is a virtual/registered office without dedicated signage/staffing) serving Surrey & UK. | Unlocks Maps/Local Pack eligibility without policy violation. | Owner GBP verification video/postcard & compliance check. | Medium | Instant suspension for virtual office listed as storefront. Follow Google SAB guidelines strictly. |
| **P3-3** | **Clutch, DesignRush & UK B2B Directories** | No verified UK directory citations logged. | Build consistent NAP profiles on Clutch, GoodFirms, Bark/Yell (if appropriate), FreeIndex UK, and Chamber/regional tech listings. | High-authority branded citations + referral demand for UK WordPress agencies. | Owner manual account setup & verified reviews. | Low | Spammy low-quality directories. Stick to vetted UK/agency directories only. |
| **P3-4** | **Review Acquisition Workflow** | Reviews live on Fiverr (`@hdhiren`). | Implement a simple post-project email follow-up asking verified clients for honest reviews on Google / Clutch / Trustpilot (no incentives, no gating). | Builds recurring velocity of fresh third-party UK social proof. | Completed client projects + active GBP/Clutch profile. | Low | Policy violation from incentivised/fake reviews. Track genuine review count monthly. |
| **P3-5** | **UK Agency White-Label Outreach** | `/white-label-wordpress-support-uk/` ready locally with NDA checklist & sample report CTA. | Prepare a clean downloadable/emailable sample white-label monthly report PDF and reach out to small UK design, branding, and SEO studios needing WordPress backup. | High LTV recurring partnerships (`3–25+` sites per partner) + natural editorial backlinks. | Owner-approved sample report PDF + GBP partner rate card. | Medium | Cold-spam complaints (PECR B2B rules). Keep outreach targeted, relevant & respectful. |

---

## 3. Recommended Page Architecture (Overlap-Free UK Sitemap)

| Tier | Route | Current Status | Primary UK Search Intent |
|---|---|---|---|
| **Core** | `/` | Live (`P2.34` title local) | WordPress & WooCommerce development agency UK |
| **Core** | `/services/` | Live (`P2.34` meta local) | Full UK WordPress, WooCommerce & AI service hub |
| **Core** | `/about/` | Live (`P2.34` meta local) | Agency credibility, UK entity, engineering standards |
| **Core** | `/contact/` | Live (`P2.34` meta local) | Direct email scoping (`contact@wpcarepoint.co.uk`) |
| **Core** | `/site-map/` | Live (`20`-URL list local) | HTML directory of all canonical public routes |
| **Primary Services (6)** | `/services/website-development/`, `/services/ecommerce-development/`, `/services/website-care-support/`, `/wordpress-speed-optimisation/`, `/services/ai-business-automation/`, `/services/ai-search-optimisation/` | Live (`P2.34` titles/metas local) | Core commercial WordPress/WooCommerce/Care/Speed/AI tracks |
| **Supporting Services (5)** | `/services/search-engine-optimisation/`, `/services/custom-web-solutions-integrations/`, `/services/ai-powered-website-development/`, `/services/branding-brand-identity/`, `/services/digital-marketing-online-growth/` | Live (`P2.34` titles/metas local) | Secondary digital capabilities (`Decision #2`) |
| **Agency Partner (1)** | `/white-label-wordpress-support-uk/` | **Built locally (`P2.34`)** | White-label WordPress support for UK agencies |
| **Content Hub (3+)** | `/blog/` + `/blog/<slug>/` (`2` posts) + `/rss.xml` | **Built locally (`P2.34`)** | Informational/commercial-investigation UK WordPress guides |
| **Legal (3 — Gated)** | `/privacy-policy/`, `/cookie-policy/`, `/terms-and-conditions/` | **Blocked (`VER-04`–`VER-06`)** | UK GDPR & PECR compliance |
| **Planned Phase 2 (Gated)** | `/case-studies/` (only with real owner-approved projects); optional `/services/woocommerce-maintenance-uk/` or `/services/wordpress-security-recovery-uk/` if distinct demand warrants | **Proposed (Not Built)** | Proof & high-urgency commercial long-tail |
| **Explicitly Excluded** | Thin city doorway pages (`/wordpress-agency-manchester/`, `/leeds/`, etc.) | **Rejected** | Violates Section 5 anti-doorway rule |

---

## 4. Proposed Content Publishing Architecture (MDX / Content Collections Evaluation)

The site runs a lean **Vite + React 19 + TypeScript + Tailwind v4** static prerender pipeline (`6–15 KB` HTML per route, zero runtime CMS overhead, zero database reads for public pages).

| Option | How It Works | Pros | Cons | Verdict |
|---|---|---|---|---|
| **Option A: Existing Zero-Dep Markdown Content Collection** *(already implemented locally in `P2.34`)* | `/content/blog/*.md` with YAML frontmatter → pure-TS `markdownParser.ts` + `import.meta.glob` → React views (`BlogIndexView`, `BlogPostView`) + Vite `closeBundle` static HTML + `Article`/`Blog` JSON-LD + `rss.xml` + per-URL `lastmod` in `sitemap.xml`. | Zero new dependencies, zero `dangerouslySetInnerHTML`, instant build (`~3s`), Git-versioned PR workflow, `~9 KB` prerendered HTML, full schema/RSS/sitemap automation already passing `verify:build`. | Supports headings, paragraphs, bullet lists, inline **bold** and `code` only (no interactive JSX widgets, tables, or callout boxes yet). | **RECOMMENDED NOW (Phase 1)** — Extend parser slightly when needed (Markdown tables, ordered lists, blockquotes, links, callouts). |
| **Option B: MDX Content Collections (`@mdx-js/rollup`)** | `/content/blog/*.mdx` compiled at build time into React components with typed frontmatter schema validation (e.g. `zod`). | Enables interactive calculators, comparison tables, code copy buttons, and embedded CTAs directly inside articles while staying static & Git-managed. | Adds build plugins & requires static SSR (`react-dom/server` `renderToStaticMarkup`) for prerendered HTML body parity. | **RECOMMENDED UPGRADE (Phase 2)** — Only when editorial volume reaches `10+` posts or interactive calculators/widgets are required. |
| **Option C: Astro / Next.js Migration** | Full framework rewrite to native Content Collections / App Router. | Built-in MDX collections & island architecture. | Violates `Decision #53` (Vite Release 1 lock), high rework cost with minimal SEO gain over already-prerendered `9 KB` HTML. | **Not recommended for Release 1.** |
| **Option D: WordPress / Paid Headless CMS** | External DB + admin server or SaaS subscription. | Familiar WYSIWYG editor for non-technical writers. | Security/maintenance overhead, hosting/SaaS cost, slower builds, explicitly disallowed without approval. | **Rejected.** |

**Recommended Incremental Schema for `/content/blog/*.md`:** Keep current fields (`title`, `metaTitle`, `slug`, `description`, `category`, `datePublished`, `dateModified`, `readingTime`, `author`, `relatedServicePath`, `relatedServiceLabel`) and optionally add `summaryAnswer` (40–60 words for AIO/GEO), `tags`, and `draft: true` filtering before scaling past 5 posts.

---

## 5. UK Local SEO Action Plan (Strict Accuracy & Anti-Doorway Compliance)

1. **Truthful Address Positioning (`RH1 4HW`):** Display `Robert Denholm House, Bletchingley Road, Nutfield, Surrey, RH1 4HW, United Kingdom` strictly as the official UK business/correspondence address. **Never** claim it is a staffed walk-in retail storefront if it is a serviced/virtual office.
2. **Service-Area Business (SAB) Model:** Frame local visibility around remote-first UK service delivery covering **Surrey, London, and the wider United Kingdom** — aligned with how buyers actually engage WordPress engineering agencies.
3. **NAP Consistency:** Lock one exact format for **Name** (`WPCarePoint`), **Address** (`RH1 4HW`), **Email** (`contact@wpcarepoint.co.uk`), and (if later approved) **UK Phone** (`020` / `01737` VoIP) across website footer, JSON-LD, GBP, Clutch, LinkedIn, and UK directories.
4. **Google Business Profile (Owner Action):** Set primary category `Website designer` (or `Software company` / `Internet marketing service` as appropriate), secondary categories matching real services, accurate business hours, real service descriptions (no keyword stuffing), and Service-Area coverage.
5. **No Doorway City Pages:** Do not generate templated city-swap pages. Create a regional page **only** if supported by genuine local case studies, partners, or verified regional operations.

---

## 6. 90-Day Implementation Roadmap

### Days 1–30 — Foundation, Blockers & Release Hygiene
- **Week 1 (Owner):** Resolve `WPCP-P2.33-V01` on Firebase project `wpcarepoint-1752875887024` (Email/Password + `wpcarepoint.co.uk` / `www`). Confirm status of `VER-04`–`VER-06` legal docs and `VER-17` email DNS hold.
- **Week 2 (Local Code — Once Approved):** Sync `scripts/qa-local-server.mjs` (`20` routes + `/rss.xml`), update `/public/llms.txt` & `/public/llms-full.txt`, add subtle `/blog/` & `/white-label-wordpress-support-uk/` links to `SiteHeader` and homepage prerender HTML.
- **Week 3–4 (Owner + Release):** Confirm `VER-18` hosting/adapter alignment (`.htaccess` 404 safety + approved `/wordpress-security-emergency-support/` `301`), publish approved legal pages, deploy the verified `20`-route build, and submit updated `sitemap.xml` + `rss.xml` in Google Search Console & Bing Webmaster Tools.

### Days 31–60 — Commercial Conversion, Proof & Content Velocity
- **Week 5–6:** Publish owner-approved GBP (`£`) pricing bands & written response targets (`Care Plans` + `White-Label` partner tiers). Prepare sample white-label monthly report layout (PDF/email pack).
- **Week 7:** Publish `2` genuine, client-approved case studies with real before/after technical metrics (no placeholders).
- **Week 8:** Publish `2` new Markdown guides in `/content/blog/` (e.g., *WordPress Security Hardening & Recovery Checklist for UK SMEs*, *How to Choose a UK WordPress Maintenance Retainer Without Lock-In*), adding markdown table/link support to `markdownParser.ts`.

### Days 61–90 — Authority, Local Signals & AI Search Growth
- **Week 9:** Complete GBP (Service-Area Business), LinkedIn Company, GitHub Org, and Clutch profile; append exact verified `HTTP 200` URLs to homepage `sameAs` JSON-LD.
- **Week 10:** Launch honest post-project review request workflow (Google / Clutch) and targeted B2B outreach to small UK design/SEO agencies for white-label partnerships.
- **Week 11:** Audit `.com` vs `.co.uk` duplication & `hreflang` consistency; publish `2` more technical UK guides (total `6+` guides).
- **Week 12:** Review 90-day GSC impressions/CTR/clicks by query and page (plus GA4 if legally cleared), refine low-CTR titles/metas, and evaluate whether Phase 2 MDX (`@mdx-js/rollup`) or a dedicated WooCommerce/Emergency service page is justified by real query data.

---

## 7. Dependencies Requiring Explicit Owner Approval

| # | Decision / Input Needed | Current Blocker / Rule |
|---|---|---|
| 1 | **Firebase Console Save (`wpcarepoint-1752875887024`)** | `WPCP-P2.33-V01` (`PASSWORD_LOGIN_DISABLED` + missing prod `authorizedDomains`). |
| 2 | **Approve Local SEO Polish Task (`P0-2`, `P1-2`, `P1-3`)** | Sync `qa-local-server.mjs`, `llms*.txt`, `SiteHeader`, and homepage prerender links. |
| 3 | **Publish `£` Pricing & Written SLAs (`P1-4`)** | Requires explicit update to locked `Decisions #5` & `#13`. |
| 4 | **UK Business Phone Number (`020` / regional VoIP)** | Requires explicit update to locked `Decision #54` (currently email-only). |
| 5 | **Real Case Studies, Metrics & Named Reviews (`P1-5`)** | Required before removing external-only proof (`Decisions #6`, `#58`). |
| 6 | **Verified Social / Directory `sameAs` URLs (`P3-1`)** | Owner must supply live, confirmed URLs (LinkedIn, GitHub, Clutch, GBP). |
| 7 | **External Release Gates (`VER-04`–`VER-06`, `VER-18`, `VER-17`)** | Legal/GDPR docs + Hostinger verification + optional lifting of `VER-17` email DNS hold (`Decision #72`). |
| 8 | **Real Status of `RH1 4HW` Office & `.com` Domain** | Needed for compliant GBP SAB setup and `.com`/`.co.uk` deduplication. |
| 9 | **Authorisation for Stage 3 Deployment** | Required before pushing any changes live to `https://wpcarepoint.co.uk/`. |

---

## 8. Execution Boundary Confirmation

- **Production code modified:** **None (`0` files under `/src/`, `/server.ts`, `/vite.config.ts`, `/public/`, `/scripts/`, `/firestore.rules`).**
- **DNS / Hosting / GBP / Phone / External Accounts / Deployment:** **None performed.**
- **Documentation created / updated:**
  1. `/TASK_2_35_UK_SEO_GROWTH_ROADMAP_AUDIT_AND_PLAN.md` *(created)*
  2. `/PROJECT_STATUS.md` *(updated summary header, Section 1 row, and bottom log; Tasks `1.1–2.34` and Decisions `#1–#75` preserved verbatim; no `Decision #76`)*
  3. `/PROMPT_REGISTER.md` *(updated summary header, Part B, and Part C; all historical rows preserved verbatim; no `Decision #76`)*
