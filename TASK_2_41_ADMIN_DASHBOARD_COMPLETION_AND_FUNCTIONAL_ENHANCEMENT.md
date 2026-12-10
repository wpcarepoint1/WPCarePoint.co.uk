# WPCP-P2.41-V01 — Admin Dashboard Completion & Functional Enhancement

**Prompt ID:** `WPCP-P2.41-V01` *(Admin Dashboard Completion — Track 2, following the 10-post blog expansion logged under `WPCP-P2.41-V01` on `2026-12-09`)*  
**Project:** `WPCarePoint.co.uk` Rebuild & Controlled Reopening  
**Stage:** Stage 2 — Design & Development / Release 1 (`LOCAL IMPLEMENTATION & QA VERIFICATION`)  
**Previous Completed Work:** `WPCP-P2.40-V01` & `WPCP-P2.41-V01` (`Ten UK Technical Blog Posts & 30-Route SEO/RSS Expansion`)  
**Next Valid Task ID:** `WPCP-P2.42-V01`  
**Date:** `2026-12-10`  
**Governance Status:** Tasks `1.1–2.41 (Ten UK Blog Posts)` and Decisions `#1–#75` preserved **verbatim**. **No `Decision #76` created.**  
**Firebase Console (`Task 2.33`) & Production Deployment:** Firebase Console settings (`PASSWORD_LOGIN_DISABLED`, production `authorizedDomains`) and remote `firestore.rules` deployment remain **unmodified and undeployed** locally (`VER-17` strictly `ON HOLD`; Stage 3 `NOT READY / NOT AUTHORISED`).

---

## 1. Executive Summary & Governance Verification

`WPCP-P2.41-V01 (Admin Dashboard Completion & Functional Enhancement)` completes the functional, editorial, CRM, SEO, and operational capabilities of the `/69admin` dashboard without replacing the architecture or adding external npm dependencies:

1. **Dashboard Overview & Live Workspace Telemetry (`/src/components/admin/AdminOverviewTab.tsx`, `/src/components/admin/AdminDashboard.tsx`):**
   - Added live website, content, blog & guide (`12` bundled `.md` guides + dynamic published/draft CMS guides), SEO route health (`30` canonical routes + warnings), and Lead CRM follow-up due/overdue metrics.
   - Added Firestore live vs partial rule-sync connection indicators, recent admin activity audit feed, loading state indicators, and functional quick actions (`Leads CRM`, `SEO & Metadata`, `Blog & Guides`, `Brand Settings`, `System & Backup`).
2. **Full Blog & Guide Manager + Live Public Publishing (`/src/components/admin/AdminGuidesTab.tsx`, `/src/lib/blogContent.ts`, `/src/components/blog/BlogIndexView.tsx`, `/src/context/SiteContentContext.tsx`):**
   - Replaced the read-only guide panel in `AdminContentTabs.tsx` with a dedicated `AdminGuidesTab.tsx` module supporting creation, editing, draft/published switching, category management, live Markdown preview (`summaryAnswer`, sections, companion links, reading time, UK slug verification), slug collision protection against the `12` bundled `.md` guides, `.md` download/clipboard copy, and Firestore persistence under `/blogPosts/{postId}`.
   - Merged published CMS blog guides cleanly with the `12` bundled Markdown guides in `blogContent.ts` & `BlogIndexView.tsx` while preserving static `/content/blog/*.md`, `30`-URL `sitemap.xml`, and `12`-item `rss.xml` parity untouched.
3. **Centralised SEO & Metadata Management (`/src/components/admin/AdminSeoTab.tsx`, `/src/lib/seoRegistry.ts`, `/src/utils/routeSeo.ts`):**
   - Added the `SEO & Metadata` workspace covering all `30` canonical routes (plus dynamic published CMS blog guides) with title/description length counters (`<= 60` / `<= 155`), cross-route duplicate title/description detection, live SERP snippet preview, JSON-LD schema visibility, OG metadata overrides, strict core-route `noindex` protection (`CORE_PROTECTED_ROUTE_SET`), and live client reflection via `registerPageSeoOverrides()` in `routeSeo.ts` backed by `/seoPages/{pageId}`.
4. **Leads CRM Follow-Up Tracking & Formula-Safe CSV Export (`/src/components/admin/AdminLeadsTab.tsx`):**
   - Added `followUpDate`, `nextAction`, and `source` tracking across Firestore, Inspect modal, edit form, `Follow-up Due` filter pill, overdue/due-today badges, sorting (`Newest Updated`, `Follow-up Due`, `Pipeline Priority`, `Client Name`), inline status changes preserving follow-up fields, and RFC 4180 formula-safe CSV export.
   - Preserved strict RBAC (`admin` role required for `/leads` and CSV export).
5. **Security Rules, Schema Blueprint & Safe Workspace Diagnostics (`/firebase-blueprint.json`, `/firestore.rules`, `/src/components/admin/AdminSystemTabs.tsx`, `/src/lib/adminService.ts`):**
   - Extended `/firebase-blueprint.json` and `/firestore.rules` with `ClientLead` follow-up fields plus strict schema/type validation for `/seoPages/{pageId}` and `/blogPosts/{postId}` (`isProtectedCoreRoute`, `isValidPageSeo`, `isValidBlogArticle`), verified clean with `npx eslint firestore.rules`.
   - Updated `AdminService` with graceful partial rule-sync detection/banner when remote `firestore.rules` have not yet deployed the new `/seoPages` or `/blogPosts` collections.
   - Updated `AdminAccountSystemTab` in `AdminSystemTabs.tsx` to automatically probe Firestore connectivity on mount (`useEffect`), report `/69admin` `noindex, nofollow` & sitemap/RSS isolation status, and export a **Safe Workspace JSON Backup** (`buildWorkspaceBackupPayload`) excluding client `leads` PII, `adminUsers`, and credentials.

### Governance Checks
- Preserved Tasks `1.1–2.41 (Ten UK Technical Blog Posts)` and Decisions `#1–#75` **verbatim**; **zero `Decision #76` created**.
- Zero new npm packages installed (`0`).
- Preserved email-only `/contact/`, `"Enquire for Pricing"`, `VER-17` `ON HOLD`, `VER-04`–`VER-06` unpublished legal gate, zero Firebase Console modifications, and zero production/hosting/DNS deployments.

---

## 2. Modified & Created Files

| File | Summary of Change |
| :--- | :--- |
| `/firebase-blueprint.json` | Added `followUpDate`, `nextAction`, `source` to `ClientLead`; added `PageSeo` (`/seoPages/{pageId}`) and `BlogArticle` (`/blogPosts/{postId}`) schema entities |
| `/firestore.rules` | Added `isProtectedCoreRoute()`, `isValidPageSeo()`, `isValidBlogArticle()`, updated `isValidClientLead()` field allowlist, and added `/seoPages/{pageId}` & `/blogPosts/{postId}` rules (`eslint` clean; not remotely deployed) |
| `/src/lib/seoRegistry.ts` | Added `30`-route baseline SEO catalog, `CORE_PROTECTED_ROUTE_SET`, and `evaluateSeoCatalogHealth()` (`entries`, `issues`, `duplicateTitles`, `duplicateDescriptions`, `warningCount`) |
| `/src/lib/adminTypes.ts` | Added `ClientLeadDoc` follow-up fields, `PageSeoDoc`, `BlogArticleDoc`, `BLUEPRINT_LIMITS`, and `serializeBlogArticleMarkdown()` |
| `/src/lib/blogContent.ts` | Added live published CMS guide override merging (`getMergedBlogPosts()`, `getBlogPostByPath()`, `isKnownBlogPostPath()`, `BUILTIN_BLOG_SLUGS`, `getBuiltInBlogRawBody()`) |
| `/src/utils/routeSeo.ts` | Integrated `registerPageSeoOverrides()` into `applyRouteSeo()` with core-route `noindex` protection |
| `/src/lib/adminService.ts` | Extended `AdminWorkspaceSnapshot` (`seoPages`, `blogPosts`, `partialRuleSyncWarning`), added graceful collection-level fallback if remote rules are un-synced, `savePageSeo`/`deletePageSeo`, `saveBlogArticle`/`deleteBlogArticle`, and `buildWorkspaceBackupPayload()` |
| `/src/context/SiteContentContext.tsx` | Wired public REST overrides for `seoPages` and published `blogPosts` (skipped cleanly on `isLocalQaHost()`) alongside existing brand/content overrides |
| `/src/components/blog/BlogIndexView.tsx` | Switched guide listing to merged bundled + live published guides while preserving accessible category filters |
| `/src/components/admin/AdminSeoTab.tsx` | Built `SEO & Metadata` tab (`698` lines) with `30`-route catalog editor, length counters, duplicate checks, SERP preview, JSON-LD readout, and core-route `noindex` lock |
| `/src/components/admin/AdminGuidesTab.tsx` | Built full `Blog & Guides` workspace (`1,199` lines) supporting bundled read-only previews + custom CMS article CRUD, live Markdown preview, slug validation, and `.md` export |
| `/src/components/admin/AdminLeadsTab.tsx` | Added lead follow-up fields, `Follow-up Due` filter/sort, overdue/today badges, updated Inspect/Edit modal, and formula-safe CSV follow-up columns |
| `/src/components/admin/AdminOverviewTab.tsx` | Added live Blog/Guides count, SEO route health summary, Lead follow-ups due metric, Firestore/rule-sync status badge, loading feedback, and quick navigation actions |
| `/src/components/admin/AdminSystemTabs.tsx` | Auto-triggered Firestore probe on mount, added `/69admin` security/isolation diagnostics, and added non-PII Safe Workspace JSON Backup download |
| `/src/components/admin/AdminContentTabs.tsx` | Removed the legacy read-only `AdminGuidesTab` and unused imports after extraction to `AdminGuidesTab.tsx` |
| `/src/components/admin/AdminDashboard.tsx` | Wired `'seo'` and `'guides'` tabs, SEO warning badge, live SEO/Blog context sync on refresh/save/delete, partial rule-sync notice banner, loading skeleton, and snapshot backup prop |

---

## 3. Verification Results (Honest Status Separation)

| Check | Outcome | Scope / Notes |
| :--- | :--- | :--- |
| TypeScript (`npm run lint` / `tsc --noEmit`) | **PASS** | `0` errors across all source, schema, and admin modules |
| Production Build (`npm run build` / `vite build && npm run verify:build`) | **PASS** | `30` canonical public routes + `dist/404.html` + `dist/69admin/index.html`; `30`-URL `sitemap.xml` & `12`-item `rss.xml` parity clean |
| Firestore Rules Lint (`npx eslint firestore.rules`) | **PASS** | `0` ESLint errors or warnings (rules updated locally only; not remotely deployed) |
| Local QA Server & Playwright Suite (`npm run test:local-qa`) | **PASS** | `30×200`, `8×404` (`X-Robots-Tag: noindex, nofollow`), `270` public viewport checks (`30 × 9`), `/69admin` & `/69admin/` 4-viewport checks, `mode=resetPassword` & `mode=verifyEmail` `oobCode` scrubbing, `#admin` modal check, `0` unauthenticated CRM leaks |
| Live Firebase Auth Sign-In & Remote Rules Sync (`Task 2.33` / Console) | **UNMODIFIED / EXTERNAL** | Firebase Console settings & remote `firestore.rules` remain untouched; partial rule-sync fallback handled gracefully in UI |

---

## 4. Next Steps & Governance Handover

- **Next Valid Task ID:** **`WPCP-P2.42-V01`**.
- **Deployment:** **NOT DEPLOYED.** Local verification complete; Stage 3 production release remains **`NOT READY / NOT AUTHORISED`** pending `VER-04`–`VER-06` (`BLOCKED`), `VER-18` (`OPEN`), `VER-17` (`ON HOLD`), and external Firebase Console / remote `firestore.rules` sync when authorised.
