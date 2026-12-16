# Task 2.49 — Password-Only Admin Authentication (`/69admin`)

**Prompt ID:** `WPCP-P2.49-V01`  
**Date:** `2026-12-16`  
**Stage & Task:** Stage 2, Task 2.49 (`COMPLETED LOCALLY — ZERO HOSTING, DNS, GITHUB PUSH, OR /firestore.rules CHANGES`)  
**Next Valid Task ID:** `WPCP-P2.50-V01`  
**Governance Lock:** Preserves Tasks `1.1–2.48` and Decisions `#1–#75` verbatim (**no `Decision #76` created**). `VER-17` stays strictly **`ON HOLD`** (`#72`). `/contact/` stays email-only (`0` `<form>`, `wpcarepoint@gmail.com`). Care Plans retain `"Enquire for Pricing"` (`#5`/`#13`). `/firestore.rules` remains untouched on disk. Stage 3 remains **`NOT READY / NOT AUTHORISED`**.

---

## 1. Objective & Architecture Summary

Removed every Gmail, Google Sign-In (`Continue with Google`), Email & Password, email verification, `oobCode` reset link, and `firebase/auth` dependency from `/69admin` (and `#admin`), replacing them with a **password-only authentication system**:

1. **Server-Side Password Authentication (`/server/auth/adminPasswordAuth.ts`):**
   - Supports two clean authentication modes:
     - **Environment Override (`mode: "env"`):** If `process.env.ADMIN_PASSCODE` is configured (e.g., Settings → Secrets), verifies against it via SHA-256 + `crypto.timingSafeEqual`.
      - **First-Run Claimed Password & Ephemeral Container Fallback (`mode: "claimed"` / `"setup-required"`):** Stores salted `crypto.scryptSync` hashes (`0o600` in gitignored `/server/.cache/admin-panel-auth.json`) and supports authenticated updates (`POST /api/admin/auth/change-password`). When `ADMIN_PASSCODE` is unset and no local credential cache exists on ephemeral containers, falls back to the owner-provisioned salted `scrypt` verifier so `/69admin` accepts the password immediately without plaintext credentials in code.
      - **Static Host Fallback (`mode: "static"` via `/src/lib/adminStaticWorkspace.ts`):** If `/69admin` is served from static hosting without Express `/api/admin/*` endpoints, automatically switches to browser-local Static Host Mode verified via salted `PBKDF2-SHA256` (`150,000` iterations, Web Crypto + pure-JS HMAC-SHA256 fallback) rather than blocking on an unavailable-backend notice.
    - Issues short-lived HMAC-SHA256 Bearer session tokens (`8h` TTL) signed by `ADMIN_SESSION_SECRET` (or an ephemeral 32-byte CSPRNG runtime secret), verified with `timingSafeEqual` and immediately revocable on Sign Out or password change.
    - All `/api/admin/auth/*` endpoints sit behind strict IP rate limiting (`createRateLimiter`) and `Cache-Control: no-store`.
2. **Protected Workspace & Audit APIs (`/server/admin/workspaceStore.ts`, `/server/audit/cwvSeoAudit.ts`, `/server.ts`):**
   - Migrated `/69admin` CRUD (`siteSettings`, `services`, `carePlans`, `faqs`, `portfolio`, `seoPages`, `blogPosts`, `leads`, `appointments`, `appointmentSlots`, `bookingSchedule`, `carebotConfig`, `auditLogs`, and `POST /api/admin/cwv-seo-audit`) onto fail-closed Bearer-authenticated `/api/admin/*` endpoints (`401` on missing/invalid/expired tokens), eliminating client-side `firebase/auth` lookups.
   - Public CMS hydration and `/book-appointment/` availability/booking calls cleanly sync via non-PII `/api/cms/public`, `/api/public/booking-availability`, and `/api/public/bookings` with static fallback on static-only hosts.
   - Removed third-party Google/Firebase Identity domains (`accounts.google.com`, `identitytoolkit.googleapis.com`, etc.) from Express CSP headers and set `Cross-Origin-Opener-Policy: same-origin`.
3. **Password-Only `/69admin` UI (`/src/components/admin/AdminDashboard.tsx`, `AdminSystemTabs.tsx`, `AdminOverviewTab.tsx`, `AdminSeoTab.tsx`, `AdminSiteAuditTool.tsx`):**
   - **Zero** Gmail buttons, **zero** `input[type="email"]` fields, **zero** Google OAuth popups, **zero** `firebase/auth` imports, and **zero** RBAC `AdminTeamTab`.
   - Gate `2A` handles initial password setup (`#wpc-setup-password` + `#wpc-setup-confirm-password` with requirement validation & visibility toggle).
   - Gate `2B` renders a clean single password unlock form (`#wpc-admin-password` + visibility toggle + **Unlock Admin Workspace**).
   - Session Bearer token lives strictly in React component state memory (never stored in `localStorage` or `sessionStorage`).
   - Account & System tab includes Active Password Session status, an inline Change Admin Password form (`claimed` mode), `ADMIN_PASSCODE` notice (`env` mode), Static Host Mode info panel (`static` mode), live `/api/admin/auth/session` probe, and PII-free JSON backup download.

---

## 2. Files Added or Updated

| File | Purpose |
|---|---|
| `/.gitignore`, `/.env.example` | Ignore `/server/.cache/` runtime secrets/workspace JSON; document optional `ADMIN_PASSCODE=` |
| `/server/auth/adminPasswordAuth.ts` | Scrypt salted password storage (+ seeded salted scrypt fallback verifier), timing-safe comparison, HMAC Bearer session issuance & revocation |
| `/server/admin/workspaceStore.ts` | Fail-closed `/api/admin/*` workspace JSON persistence (`0o600`), `CORE_PROTECTED_ROUTE_SET` direct import, and non-PII public feeds |
| `/src/data/bookingPageData.ts` | Explicit `./homepageData.ts` import so Node 22 native TypeScript `node server.ts` boots cleanly |
| `/server/audit/cwvSeoAudit.ts` | Switched bearer validation from Firebase Identity Toolkit to `verifyAdminSessionToken` |
| `/server.ts` | Mounted password-auth, admin workspace, and public CMS/booking routes; tightened CSP/COOP |
| `/src/lib/adminStaticWorkspace.ts` | Salted `PBKDF2-SHA256` verifier + browser-local workspace CRUD fallback for static-only hosting |
| `/src/lib/firebase.ts`, `/src/lib/adminAuthUtils.ts`, `/src/lib/adminService.ts` | Stripped `firebase/auth` and `googleProvider`; added password-auth client, Bearer `/api/admin/*` CRUD wrappers, and seamless `static` host fallback |
| `/src/context/SiteContentContext.tsx`, `/src/lib/bookingService.ts`, `/src/App.tsx` | Added public CMS/booking sync and removed legacy `?mode=resetPassword&oobCode=...` gate triggers |
| `/src/components/admin/AdminDashboard.tsx`, `AdminSystemTabs.tsx`, `AdminOverviewTab.tsx`, `AdminSeoTab.tsx`, `AdminSiteAuditTool.tsx` | Password-only setup/login/change UI, in-memory token management, static host mode indicator, zero Gmail/Google/Email inputs |
| `/scripts/qa-local-server.mjs` | Updated Section 6 QA tests using child-env `ADMIN_PASSCODE` for fail-closed `401`, wrong-password `[role="alert"]`, password unlock, Sign Out, legacy param scrub, and `#admin` dialog checks; ensured homepage hero/portfolio mount wait |
| `/PROJECT_STATUS.md`, `/PROMPT_REGISTER.md`, `/TASK_2_49_PASSWORD_ONLY_ADMIN_AUTH.md` | Governance & status sync (`WPCP-P2.49-V01`) |

---

## 3. Verification Evidence (`2026-12-16`)

- **`grep -rnIE 'firebase/auth|googleProvider|PRIMARY_ADMIN_EMAIL|Continue with Google|AdminTeamTab|signInWithPopup|partialRuleSyncWarning|adminUsers' src/ server/ scripts/ vite.config.ts`:** `0` matches.
- **Plaintext credential check:** Zero plaintext admin passwords stored in `src/`, `server/`, `scripts/`, `dist/`, or Markdown docs (salted `scrypt` / `PBKDF2-SHA256` hashes only).
- **`npx eslint firestore.rules`:** PASS (`exit 0`, rules untouched).
- **`npm run lint` (`npx tsc --noEmit`):** PASS (`exit 0`, `0` errors).
- **`npm run build` (`vite build` + `node scripts/verify-build-artifacts.mjs`):** PASS (`31` canonical routes, safe `dist/.htaccess`, preserved noindex `dist/404.html`, `31`-URL `sitemap.xml`, zero leaks).
- **`npm run test:local-qa` (`node scripts/qa-local-server.mjs`):** PASS (`31×200`, `8×404`, `279` public route-viewport checks, HTTP `401` on unauthenticated `/api/admin/workspace` & `/api/admin/cwv-seo-audit`, HTTP `200` on `/api/admin/auth/status`, `0` email inputs & `0` Google/Gmail buttons on `/69admin`, wrong-password alert, valid password unlock, Sign Out -> SEO restore, `?mode=resetPassword` URL scrub, and `#admin` dialog compatibility).
- **Dual-runtime Playwright login checks:** PASS on both `NODE_ENV=production node server.ts` and static `vite preview` (`/69admin/` renders `Admin Sign In`, rejects wrong password, unlocks full workspace with owner password, zero `"Admin Backend Required"`, zero `pageErrors`).
