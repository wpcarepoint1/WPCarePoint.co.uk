# Task 2.32 — Firebase Authentication Verification & Admin Access Hardening

**Prompt ID:** `WPCP-P2.32-V01`  
**Execution Date:** `2026-12-05`  
**Stage / Release:** Stage 2 — Design & Development (`Release 1`)  
**Previous Task:** `WPCP-P2.31-V01` (`Task 2.31` — `PARTIALLY COMPLETE`)  
**Owner Decisions Preserved:** `Decisions #1–#75` verbatim *(**No `Decision #76` created** — not yet approved)*  
**Status:** **`PARTIALLY COMPLETE — LOCAL HARDENING, AUTOMATED TESTS & LIVE READ-ONLY FIREBASE PROBES VERIFIED; LIVE EMAIL/PASSWORD, RESET COMPLETION & PRODUCTION DOMAIN OAUTH BLOCKED BY FIREBASE CONSOLE CONFIGURATION`**  
**Deployment Status:** **`NOT PERFORMED`** *(Stage 3 remains `NOT READY / NOT AUTHORISED`)*

---

## 1. Task Scope

Task 2.32 independently verifies the Firebase Authentication configuration and administrator access boundary established in Task `2.31` (`WPCP-P2.31-V01`), runs available read-only live probes against Firebase project `wpcarepoint-1752875887024`, remediates concrete local security/isolation findings within existing authorisation, and records exact remaining external Firebase Console blockers without repeating Task 2.31 implementation or deploying to production.

---

## 2. Previous Baseline

- **`WPCP-P2.31-V01` (`Decision #75`, `2026-12-05`):** Implemented `/src/lib/adminAuthUtils.ts`, Firebase password reset link detection/scrubbing in `/src/App.tsx`, and Gate 0 Secure Password Reset Completion (`verifyPasswordResetCode` + `confirmPasswordReset`) + RBAC loading guard (`checkingAccess` + `authSeqRef`), safe error mapping, visibility toggles, and ARIA roles in `/src/components/admin/AdminDashboard.tsx`.
- Public self-registration remained disabled (`0` `createUserWithEmailAndPassword` occurrences).
- Live Email/Password login and reset verification remained blocked by `PASSWORD_LOGIN_DISABLED`.

---

## 3. Files Inspected

- `/PROJECT_STATUS.md`
- `/PROMPT_REGISTER.md`
- `/TASK_2_31_ADMIN_AUTHENTICATION_ENHANCEMENT.md`
- `/firebase-applet-config.json`
- `/firestore.rules`
- `/src/lib/adminAuthUtils.ts`
- `/src/lib/firebase.ts`
- `/src/lib/adminService.ts`
- `/src/App.tsx`
- `/src/components/admin/AdminDashboard.tsx`
- `/src/components/layout/SiteHeader.tsx`

---

## 4. Files Modified

### Source Code (Targeted Security & UX Fixes Justified by Audit)
- **`/src/components/admin/AdminDashboard.tsx`:**
  1. Replaced 4-character `oobCode` prefix deduplication key (`oobCode.length + oobCode.slice(0, 4)`) with exact in-memory ref equality (`reset:${initialResetAction.oobCode}`, never logged or rendered, cleared on exit) to eliminate collision risk between distinct reset links.
  2. Extended **Gate 2B (Email Verification Gate)** to require `user.emailVerified` for secondary owner-approved `/adminUsers/{uid}` accounts as well as `PRIMARY_ADMIN_EMAIL` (`Google Sign-In` accounts are always verified; protects future Email/Password logins).
  3. Added `resetHelpLink` in **Gate 0 (`resetStage === 'error'`)** pointing to Firebase Console → Authentication → Sign-in method when `PASSWORD_LOGIN_DISABLED` is returned (justified by live `accounts:resetPassword` probe).
- **`/src/components/layout/SiteHeader.tsx`:** Added optional `inert?: boolean` prop applied directly to `<header>` (`inert` + `aria-hidden`) without wrapping the sticky element.
- **`/src/App.tsx`:** Passed `inert={adminOpen}` to `<SiteHeader>` so keyboard `Tab` focus cannot escape behind the fixed `AdminDashboard` modal dialog into site navigation links.

### Documentation
- **`/TASK_2_32_FIREBASE_AUTHENTICATION_VERIFICATION.md`** *(created)*
- **`/PROJECT_STATUS.md`** *(appended Task 2.32; preserved Tasks `1.1–2.31` and `Decisions #1–#75` verbatim; no `Decision #76` created)*
- **`/PROMPT_REGISTER.md`** *(appended `WPCP-P2.32-V01` in Parts B & C; preserved all previous rows verbatim)*

### Unchanged (Preserved Intact)
- `/firestore.rules` *(not modified, not redeployed)*
- `/firebase-applet-config.json` *(untouched)*
- `/server.ts`, `/vite.config.ts`, `/public/sitemap.xml`, `/.github/workflows/deploy.yml`, host adapters *(untouched)*

---

## 5. Authentication Test & Live Probe Results

*(Strictly distinguishing **Automated Tests**, **Code Inspection**, **Live Read-Only Firebase Probes**, and **Not Tested / Blocked**.)*

### A. Live Read-Only Firebase Probes (`2026-12-05`, Project `wpcarepoint-1752875887024`)

| Endpoint / Probe | Type | HTTP Status | Observed Response | Verification Verdict |
|---|---|---|---|---|
| `POST identitytoolkit.../v1/accounts:signInWithPassword` (`wpcarepoint@gmail.com`, dummy password) | Live Probe | `400` | `PASSWORD_LOGIN_DISABLED` | **BLOCKED** — Email/Password provider is still disabled in Firebase Console. |
| `POST identitytoolkit.../v1/accounts:resetPassword` (invalid `oobCode`) | Live Probe | `400` | `PASSWORD_LOGIN_DISABLED` | **BLOCKED** — Password reset code verification is disabled until Email/Password provider is enabled. |
| `GET identitytoolkit.../v1/projects` (`authorizedDomains`) | Live Probe | `200` | `["wpcarepoint-1752875887024.firebaseapp.com", "wpcarepoint-1752875887024.web.app", "ais-dev-so2vxibbo27wx25abjtfeq-150937400807.asia-east1.run.app", "ais-pre-so2vxibbo27wx25abjtfeq-150937400807.asia-east1.run.app", "ais-mob-so2vxibbo27wx25abjtfeq-150937400807.asia-east1.run.app"]` | **VERIFIED GAP** — AI Studio preview domains are authorised, but **`wpcarepoint.co.uk`**, **`www.wpcarepoint.co.uk`**, and **`localhost`** are **NOT** currently listed. |
| `POST identitytoolkit.../v1/accounts:createAuthUri` (`wpcarepoint@gmail.com`) | Live Probe | `200` | `registered: null`, `allProviders: null`, `signinMethods: null` | **VERIFIED** — Firebase Email Enumeration Protection is active; client APIs cannot verify whether `wpcarepoint@gmail.com` exists in Users without Console access. |
| `GET firestore.../documents/leads` (unauthenticated) | Live Probe | `403` | Permission denied | **VERIFIED** — Server-side rules block unauthenticated reads. |
| `GET firestore.../documents/adminUsers` (unauthenticated) | Live Probe | `403` | Permission denied | **VERIFIED** — Server-side rules block unauthenticated reads. |
| `GET firestore.../documents/auditLogs` (unauthenticated) | Live Probe | `403` | Permission denied | **VERIFIED** — Server-side rules block unauthenticated reads. |
| `GET firestore.../documents/siteSettings/brand` (unauthenticated) | Live Probe | `404` | Not found (public `get` allowed; doc not yet seeded) | **VERIFIED** — Matches blueprint rules. |

### B. Feature-Level Verification Matrix

| Capability | Verification Method | Status | Notes |
|---|---|---|---|
| Email/Password login | Live probe + unit test | **Blocked by Firebase Console** | `HTTP 400 PASSWORD_LOGIN_DISABLED`. Error mapping to safe owner message + Console link verified via unit test. |
| Google Sign-In (AI Studio preview domain) | Live `authorizedDomains` probe + code inspection + HTTP COOP header check | **Partially Verified** | Preview hosts (`ais-dev-*`, `ais-pre-*`, `ais-mob-*`) are in `authorizedDomains`, and `server.ts` emits `Cross-Origin-Opener-Policy: same-origin-allow-popups` + CSP `frame-src https://*.firebaseapp.com https://accounts.google.com`. Interactive OAuth popup requires manual owner browser login (`NO_BROWSER_BIN`). |
| Google Sign-In (`wpcarepoint.co.uk`) | Live `authorizedDomains` probe | **Blocked by Firebase Console** | `wpcarepoint.co.uk` and `www.wpcarepoint.co.uk` are missing from `authorizedDomains`; will return `auth/unauthorized-domain` until added. |
| Forgot Password email request | Code inspection + unit test | **Blocked by Firebase Console** | `sendPasswordResetEmail` with `continueUrl` fallback compiled & verified. Delivery requires Email/Password enabled and verified user account in Firebase Console. |
| Password reset link parsing (`mode` + `oobCode`) | Automated unit test | **Verified** | Handles `?mode=resetPassword&oobCode=...`, `#admin?mode=resetPassword&oobCode=...`, missing/blank/short/overlong/script-injected codes, and unsupported modes (`verifyEmail`, `recoverEmail`, missing `mode`). |
| Password policy & mismatch validation | Automated unit test | **Verified** | Enforces `8–128` chars, uppercase, lowercase, number, and exact confirmation match. |
| Live reset code verification & completion (`verifyPasswordResetCode` / `confirmPasswordReset`) | Live probe + code inspection | **Blocked by Firebase Console** | Blocked by `PASSWORD_LOGIN_DISABLED`. Interactive 9-step reset flow cannot run until provider is enabled and a real reset email is delivered. |
| Invalid / expired / already-used reset error messages | Automated unit test | **Verified locally / Blocked live** | `auth/expired-action-code` and `auth/invalid-action-code` map to safe messages without leaking raw errors or `oobCode`. Live lookup blocked by `PASSWORD_LOGIN_DISABLED`. |
| Session persistence | Code inspection | **Partially Verified** | Firebase Web SDK v13 `getAuth(app)` defaults to `browserLocalPersistence` (managed auth tokens, zero passwords in `localStorage`/`sessionStorage`). Interactive reload test not run (`NO_BROWSER_BIN`). |
| Logout state cleanup | Code inspection | **Partially Verified** | `handleSignOut` awaits `signOut(auth)` and clears `user`, `access`, `snapshot`, `passwordInput`, `dataError`, and `authError`. Interactive test not run (`NO_BROWSER_BIN`). |
| Interactive browser / mobile layout QA | Environment check | **Not Tested** | Neither `playwright`, `chromium`, nor `google-chrome` is installed in this container (`NO_BROWSER_BIN`). |

---

## 6. Security Review (Findings & Resolutions)

| ID | Severity | Area | Finding | Resolution Status |
|---|---|---|---|---|
| `SEC-01` | **Low** | `AdminDashboard.tsx` | `lastHandledResetKeyRef` used a 4-char `oobCode` prefix (`length + slice(0, 4)`), creating a collision risk if two distinct Firebase reset codes shared the same length and prefix in one session. | **FIXED** — Updated to exact in-memory ref comparison (`reset:${initialResetAction.oobCode}`, never logged/rendered, cleared on exit). |
| `SEC-02` | **Low–Medium** | `AdminDashboard.tsx` (Gate 2B) | Email verification gate (`!user.emailVerified`) previously checked only `PRIMARY_ADMIN_EMAIL`, not secondary owner-approved `/adminUsers/{uid}` accounts signing in via Email/Password. | **FIXED (Client)** — Gate 2B now blocks unverified sessions for both `PRIMARY_ADMIN_EMAIL` and `access?.allowed` accounts. |
| `SEC-03` | **Low** | `App.tsx` + `SiteHeader.tsx` | While `AdminDashboard` (`role="dialog" aria-modal="true"`) was open, `<main>`, `<SiteFooter>`, and `<CareBotWidget>` had `inert`, but `<SiteHeader>` did not, allowing keyboard `Tab` focus behind the modal overlay. | **FIXED** — Added optional `inert` prop directly on `<header>` inside `SiteHeader.tsx` and passed `inert={adminOpen}` from `App.tsx`. |
| `SEC-04` | **Low** | `AdminDashboard.tsx` (Gate 0) | When `verifyPasswordResetCode` failed with `PASSWORD_LOGIN_DISABLED`, Gate 0 displayed the safe text message without the clickable Firebase Console Sign-in method helper link. | **FIXED** — Added `resetHelpLink` rendered when `mapped.helpType === 'providers'`. |
| `SEC-05` | **Low–Medium** | `/firestore.rules` (lines 24–38) | `isPrimaryOwner()` enforces `request.auth.token.email_verified == true`, whereas the secondary `/adminUsers/{uid}` fallback in `isAdmin()` / `isEditor()` checks `isSignedIn()` + doc role without requiring `request.auth.token.email_verified == true`. | **DOCUMENTED (OPEN — Rules Deploy Prohibited)** — Left `/firestore.rules` untouched per Section 9 boundaries; recommend adding `request.auth.token.email_verified == true` to secondary `/adminUsers/{uid}` rules on the next authorised rules deployment. |
| `SEC-06` | **Info** | `CareBotWidget.tsx` | Separate legacy `#carebot-admin` passcode panel exists independently of Firebase Auth (`src/components/carebot/CareBotAdminPanel.tsx`). | **NOTED (Out of Scope)** — Preserved untouched per strict scope; review separately if consolidating admin entry points. |

### Confirmed Passing Controls
- **Public Registration:** Confirmed disabled (`0` `createUserWithEmailAndPassword` and `0` `signInAnonymously` calls in `src/`).
- **Secrets / Logging:** `0` password writes to `localStorage`/`sessionStorage`; `0` `console.*` logging of `oobCode` or auth tokens; `0` service-account credentials in frontend code.
- **Direct URL Access:** `GET /admin` with `Accept: text/html` returns `HTTP/1.1 404 Not Found` with `X-Robots-Tag: noindex, nofollow`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, and strict CSP.
- **Server-Side Firestore Enforcement:** Confirmed live `HTTP 403` on unauthenticated reads of `/leads`, `/adminUsers`, and `/auditLogs`; `/firestore.rules` passes ESLint cleanly.

---

## 7. Build, TypeScript & Automated Test Results

| Check | Command / Tool | Result |
|---|---|---|
| TypeScript Check | `tsc --noEmit` (`lint_applet`) | **PASS** (`0` errors) |
| Production Build | `NODE_ENV=production vite build && npm run verify:build` (`compile_applet`) | **PASS** |
| Build Artifact Integrity | `npm run verify:build` | **PASS** (`16` routes, preserved noindex `dist/404.html`, `16`-URL sitemap parity, zero staging/internal leaks, safe deploy workflow) |
| Auth Helper Unit Tests | `npx tsx -e "..."` (`src/lib/adminAuthUtils.ts`) | **PASS** (`34` assertions: parsing, prefix-distinct codes, `isAdminHash`, email validation, password rules & mismatch, 14 error codes + zero secret leakage) |
| Firestore Rules ESLint | `npx eslint firestore.rules` | **PASS** (`0` errors, `0` warnings) |
| Static Security Scan | `grep -rnE 'createUserWithEmailAndPassword\|signInAnonymously\|localStorage.*password\|sessionStorage.*password\|console\.(log\|info\|warn\|error).*oobCode' src` | **PASS** (`0` matches) |
| Local Server Route & Sitemap Check | `fetch` / `curl` on `http://127.0.0.1:3000` | **PASS** (`16/16` canonical routes → `200`; `/admin`, `/admin/`, `/nonexistent-auth-probe` → `404`; HTML requests to `/admin` include `X-Robots-Tag: noindex, nofollow`; `/sitemap.xml` → `200` with `16` `<loc>` URLs) |
| Browser-Based E2E (Playwright) | Binary check (`which chromium google-chrome playwright`) | **NOT AVAILABLE** (`NO_BROWSER_BIN` in container) |

---

## 8. Firebase Console Dependencies (Manual Owner Checklist)

Project: **`wpcarepoint-1752875887024`** *(none modified by this task — requires owner Console access)*:

1. **Email/Password Provider Status — `DISABLED` (`PASSWORD_LOGIN_DISABLED`):**
   - Go to **Firebase Console → Authentication → Sign-in method** (`https://console.firebase.google.com/project/wpcarepoint-1752875887024/authentication/providers`).
   - Click **Email/Password** → toggle **Enable** ON → click **Save**.
2. **Administrator Account Verification Status — `UNVERIFIABLE VIA CLIENT API` (Email Enumeration Protection active):**
   - Go to **Firebase Console → Authentication → Users** (`https://console.firebase.google.com/project/wpcarepoint-1752875887024/authentication/users`).
   - Confirm **`wpcarepoint@gmail.com`** exists and shows a verified email.
3. **Authorised Domain Status — `PARTIALLY CONFIGURED`:**
   - Go to **Firebase Console → Authentication → Settings → Authorized domains** (`https://console.firebase.google.com/project/wpcarepoint-1752875887024/authentication/settings`).
   - Currently configured: `firebaseapp.com`, `web.app`, and `ais-dev/pre/mob-...asia-east1.run.app`.
   - **Action required:** Click **Add domain** and add **`wpcarepoint.co.uk`** (and **`www.wpcarepoint.co.uk`** if used; optionally `localhost` for local non-preview testing).
4. **Password Reset Action URL Status — `DEFAULT FIREBASE HOSTED HANDLER` (not verified via client API):**
   - Optional: In **Firebase Console → Authentication → Templates → Password reset → Customise action URL**, set `https://wpcarepoint.co.uk/` so reset email links open directly inside the in-app WPCarePoint Gate 0 reset form.
5. **OAuth Configuration:**
   - `oAuthClientId` is configured in `/firebase-applet-config.json` (`1:589107581303:...`). After adding `wpcarepoint.co.uk` to Authorized domains, confirm Google Sign-In completes cleanly in a real browser.

---

## 9. Outstanding Blockers

1. **Firebase Console `PASSWORD_LOGIN_DISABLED`:** Blocks live Email/Password sign-in, password reset email verification, and password reset completion.
2. **Missing `wpcarepoint.co.uk` in Firebase `authorizedDomains`:** Blocks Google Sign-In on the production domain (AI Studio preview domain is already authorised).
3. **No Headless Browser in Container (`NO_BROWSER_BIN`):** Interactive popup/logout/mobile visual checks require owner manual testing or a Playwright-enabled environment.
4. **Future Rules Hardening (`SEC-05`):** Adding `email_verified == true` to secondary `/adminUsers/{uid}` checks in `/firestore.rules` awaits explicit rules deployment authorisation.
5. **Pre-Existing Stage 3 Blockers (Unchanged):** `VER-04`–`VER-06` (Legal/GDPR), `VER-18` (Hostinger hPanel plan & adapter alignment), and `VER-17` (`ON HOLD` per Decision `#72`).

---

## 10. Deployment Status

- **Production Website Deployment:** **NOT PERFORMED**
- **Firestore Security Rules Deployment:** **NOT PERFORMED**
- **DNS / Hosting / Firebase Production Configuration Changes:** **NOT PERFORMED**
- **Stage 3 Status:** **`NOT READY / NOT AUTHORISED`**
