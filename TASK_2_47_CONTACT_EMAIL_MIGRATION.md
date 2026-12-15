# WPCarePoint.co.uk — Task 2.47: Public Contact Email Migration (`contact@wpcarepoint.co.uk` -> `wpcarepoint@gmail.com`) (`WPCP-P2.47-V01`)

**Project:** WPCarePoint.co.uk Rebuild  
**Stage:** Stage 2 — Design & Development (`IN PROGRESS — LOCAL DEVELOPMENT & GOVERNANCE AUTHORISED`)  
**Task ID:** `WPCP-P2.47-V01` (`Task 2.47`)  
**Date:** 2026-12-15  
**Previous Completed Task:** `WPCP-P2.46-V01` (Google PageSpeed Insights 100/100 Audit & Optimisation)  
**Next Valid Task ID:** `WPCP-P2.48-V01`  
**Governance Compliance:** Preserves historical records `Tasks 1.1–2.46` and `Decisions #1–#75` verbatim (**no `Decision #76` created**). Executes explicit owner instruction overriding the public contact address from `contact@wpcarepoint.co.uk` to `wpcarepoint@gmail.com` across all live codebase, blog, CareBot, schema, metadata, and `llms*.txt` surfaces while preserving `/contact/` strictly email-only (`0` `<form>`) and `"Enquire for Pricing"` (`#5`/`#13`). Zero GitHub push, hosting deployment, or DNS changes executed (Stage 3 remains `NOT READY / NOT AUTHORISED`).

---

## 1. Scope & Changes Implemented

1. **Global Codebase, Data, SEO & Metadata Migration (`42` files updated, `142` replacements):**
   - Updated `BRAND_INFO.email`, `/contact/`, `/about/`, `/services/`, `/site-map/`, `/book-appointment/`, homepage, all `11` service data modules (`src/data/services/*.ts`), CareBot UI (`CareBotChat.tsx`, `CareBotMessage.tsx`), `CtaSection.tsx`, `BlogIndexView.tsx`, `BlogPostView.tsx`, `DedicatedServicePage.tsx`, `src/lib/seoRegistry.ts`, `src/components/admin/AdminLeadsTab.tsx` (`Direct Email (wpcarepoint@gmail.com)`), `src/main.tsx` bootstrap error fallback, `/index.html`, and `/vite.config.ts` JSON-LD / prerendered HTML from `contact@wpcarepoint.co.uk` to `wpcarepoint@gmail.com`.
   - Updated all `6` blog guides in `/content/blog/*.md` referencing the enquiry email, plus `/public/llms.txt` and `/public/llms-full.txt`.
2. **CareBot AI Backend & Knowledge Cache Sync (`/server/carebot/`):**
   - Updated `server/carebot/regions.ts`, `server/carebot/routes.ts`, `server/carebot/geminiClient.ts`, `server/carebot/ragService.ts`, and `server/carebot/.cache/knowledge-index.json` (`60` cached references) to `wpcarepoint@gmail.com`.
3. **Live Firestore Check & Build Regression Guard (`/scripts/verify-build-artifacts.mjs`):**
   - Verified read-only via Firestore `POST :runQuery` across all `9` collections in `ai-studio-wpcarepointcoukr-dfa74639-3ede-4259-b1f3-c31df8830d8f` that zero live CMS records stored `contact@wpcarepoint.co.uk`.
   - Added a `FORBIDDEN_DIST_PATTERNS` rule in `/scripts/verify-build-artifacts.mjs` so `contact@wpcarepoint.co.uk` can never leak into future `dist/` builds.

---

## 2. Verification & QA Results

Executed against the rebuilt codebase (`2026-12-15`):
1. **Zero Remaining Legacy Email Matches:** Confirmed `0` remaining `contact@wpcarepoint.co.uk` matches across `src/`, `server/`, `content/`, `public/`, `index.html`, `vite.config.ts`, `server.ts`, `firestore.rules`, `firebase-blueprint.json`, `package.json`, `.github/`, and `metadata.json`.
2. **`npm run lint` (`tsc --noEmit`) & `compile_applet`** — **PASSED** (`0` errors).
3. **`npm run build` (`vite build && npm run verify:build`)** — **PASSED** (`31` routes, zero `contact@wpcarepoint.co.uk` occurrences anywhere in `dist/`).
4. **`npm run test:local-qa` (`node scripts/qa-local-server.mjs`)** — **PASSED** (`31×200`, `8×404 + X-Robots-Tag: noindex, nofollow`, `279` Playwright route-viewport checks `31 × 9`, `/book-appointment/`, `/69admin/`, and motion/chunk isolation checks).
