# WPCarePoint.co.uk — Task 2.45: Live Firestore CMS `:runQuery` Fix, `2.0 MB` Build Bloat Cleanup, Sitemap & QA Guards (`WPCP-P2.45-V01`)

**Project:** WPCarePoint.co.uk Rebuild  
**Stage:** Stage 2 — Design & Development (`IN PROGRESS — LOCAL DEVELOPMENT & GOVERNANCE AUTHORISED`)  
**Task ID:** `WPCP-P2.45-V01` (`Task 2.45`)  
**Date:** 2026-12-15  
**Previous Completed Task:** `WPCP-P2.44-V01` (Post-Media UX/Speed/Admin SEO Updates, Dependency & Security Hardening, Firestore Rules Sync & Governance Alignment)  
**Next Valid Task ID:** `WPCP-P2.46-V01`  
**Governance Compliance:** Preserves `Tasks 1.1–2.44` and `Decisions #1–#75` verbatim (**no `Decision #76` created**). Preserves `/contact/` strictly email-only (`0` `<form>`, `contact@wpcarepoint.co.uk`), `"Enquire for Pricing"` pricing posture (`#5`/`#13`), `/content/blog/*.md` untouched, and `VER-17` strictly `ON HOLD` (`#72`). Zero production website deployment, DNS, or Hostinger changes executed. Stage 3 remains `NOT READY / NOT AUTHORISED`.

---

## 1. Live Diagnostic Findings (2026-12-15)

1. **Live GitHub Pages & Hostinger DNS Verification:** Read-only DNS and HTTP probes on `2026-12-15` confirmed `wpcarepoint.co.uk` resolves to GitHub Pages (`185.199.108–111.153`), `www` `CNAME` points to `wpcarepoint1.github.io.`, authoritative nameservers sit at Hostinger (`ns1/ns2.dns-parking.com.`), and live GitHub Pages (`server: GitHub.com`, `Last-Modified: Sun, 13 Dec 2026 11:29:05 GMT`) serves `/googlee26c6675c81dcfd5.html` (`200`), `/wpc-clarity.js` (`200`), and `/book-appointment/` (`200`). No local `.git` repository exists in this workspace, so pushing local `2.44`–`2.45` changes to GitHub `main` requires an owner export/push.
2. **Live Firebase Auth Console Status (`Task 2.33`):** Re-probing `wpcarepoint-1752875887024` via `accounts:signInWithPassword` (synthetic `probe-nonexistent-check@example.invalid` — zero lockout risk) still returned **`HTTP 400 PASSWORD_LOGIN_DISABLED`**, confirming Email/Password login and production `authorizedDomains` (`wpcarepoint.co.uk`, `www.wpcarepoint.co.uk`) remain awaiting owner action in Firebase Console.
3. **Uncovered Bug — Public Firestore REST `GET ?pageSize=` `HTTP 403` Failures:** Live unauthenticated probes against `ai-studio-wpcarepointcoukr-dfa74639-3ede-4259-b1f3-c31df8830d8f` showed `GET /documents/{services,carePlans,faqs,portfolio,seoPages}?pageSize=...` returning **`HTTP 403 PERMISSION_DENIED`**, whereas **`POST /documents:runQuery`** returned **`HTTP 200`** across all `6` public collections (`services`, `carePlans`, `faqs`, `portfolio`, `seoPages`, and `appointmentSlots`) alongside `blogPosts` (`status == 'published'`).
4. **Unused `2.0 MB` Asset Bloat Flagged in `TASK_2_37`:** `/public/assets/aistudio/` still contained `13` unreferenced files (`12` ephemeral PNG screenshots + superseded `googlee26c6675c81dcfd5__1__6806b959.html`, `2.0 MB` total), leaking straight into `dist/assets/aistudio/` on every production build.

---

## 2. Scope & Changes Implemented

1. **Public CMS Hydration Fix (`/src/context/SiteContentContext.tsx`):**
   - Added `runPublicQuery(collectionId, limitCount, whereEquals?)` using `POST ${REST_BASE}:runQuery` (`structuredQuery`), mirroring the working `blogPosts` query.
   - Migrated `services` (`25`), `carePlans` (`12`), `faqs` (`40`), `portfolio` (`20`), and `seoPages` (`60`) inside `refreshSiteContent()` from failing REST `GET ?pageSize=` calls to `runPublicQuery`, restoring live unauthenticated `/69admin` CMS hydration without `HTTP 403` failures while keeping `isLocalQaHost()` guard intact.
2. **`2.0 MB` Unreferenced Build Asset Cleanup (`/public/assets/aistudio/`):**
   - Deleted all `13` unreferenced files inside `/public/assets/aistudio/` (`12` chat `image_*.png` captures + duplicate `googlee26c6675c81dcfd5__1__6806b959.html`) after verifying zero source/config/script references. Preserved `/public/googlee26c6675c81dcfd5.html` and `/evidence/Paste_November_23__2026_-_7_51PM_72c06835` intact, shrinking `dist/` by `2.0 MB` (`dist/` verified `11M`).
3. **Sitemap Freshness Date Alignment (`/vite.config.ts`, `/public/sitemap.xml`):**
   - Updated `defaultLastmod` from `'2026-12-10'` to `'2026-12-15'` in `buildCanonicalSitemapXml()` and rebuilt `dist/sitemap.xml` + `public/sitemap.xml` (`31` canonical URLs).
4. **Automated Build Leak & REST Query Regression Guards (`/scripts/verify-build-artifacts.mjs`):**
   - Added build assertions failing if `dist/assets/aistudio/` exists or if any bundled `dist/assets/*.js` chunk retains `/(services|carePlans|faqs|portfolio|seoPages)?pageSize=`.

---

## 3. Verification & QA Results

Executed against the final codebase and `dist/` build (`2026-12-15`):
1. **`npx eslint firestore.rules`** — **PASSED** (`0` errors/warnings).
2. **`bun audit`** — **PASSED** (`No vulnerabilities found` across `447` packages).
3. **`npm run lint` (`tsc --noEmit`)** — **PASSED** (`0` TypeScript errors) and **`compile_applet`** — **PASSED**.
4. **`npm run build` (`vite build && verify:build`)** — **PASSED** (`31` canonical routes, `dist/404.html` `noindex`, `dist/.htaccess` safe `ErrorDocument 404 /404.html`, `dist/assets/aistudio/` absent, `0` broken `?pageSize=` REST list queries, `31`-URL `sitemap.xml` synced to `2026-12-15`, `dist/` `11M`).
5. **`npm run test:local-qa` (`node scripts/qa-local-server.mjs`)** — **PASSED** (`31×200`, `8×404 + X-Robots-Tag: noindex, nofollow`, `279` route-viewport Playwright checks `31 × 9`, `/book-appointment/`, `/69admin/`, desktop mega-menu, blog filters, `www` GSC `404`, and `0` console/page errors).

---

## 4. Remaining External Owner-Controlled Actions (`Stage 3: NOT READY / NOT AUTHORISED`)

1. **Firebase Console (`wpcarepoint-1752875887024`, `Task 2.33`):** Enable Email/Password in Authentication → Sign-in method (`PASSWORD_LOGIN_DISABLED` confirmed live on `2026-12-15`) and add `wpcarepoint.co.uk` + `www.wpcarepoint.co.uk` under Authentication → Settings → Authorized domains.
2. **GitHub `main` Push:** Export/push the updated workspace files (`2.44`–`2.45`) to GitHub `main` so live GitHub Pages (`wpcarepoint.co.uk`) updates past `2026-12-13`.
3. **Legal/Tax/Privacy & Hostinger Cutover (`VER-04`–`VER-06`, `VER-18`):** Supply owner/advisor documentation (`E-04`–`E-11`) for legal pages, complete Hostinger hPanel purchase/migration verification, and authorise Stage 3 (`VER-17` remains `ON HOLD` per `Decision #72`).
