# Task 2.33 — Firebase Live Authentication & Password Recovery Verification

**Prompt ID:** `WPCP-P2.33-V01`  
**Execution Date:** `2026-12-07`  
**Stage / Release:** Stage 2 — Design & Development (`Release 1`)  
**Previous Task:** `WPCP-P2.32-V01` (`Task 2.32` — `PARTIALLY COMPLETE`)  
**Owner Decisions Preserved:** `Decisions #1–#75` verbatim *(**No `Decision #76` created** — not authorised)*  
**Status:** **`PARTIALLY COMPLETE / BLOCKED ON LIVE FIREBASE CONSOLE CONFIGURATION`** *(Owner reported completing Console steps, but independent live read-only probes against `wpcarepoint-1752875887024` still return `PASSWORD_LOGIN_DISABLED` and omit `wpcarepoint.co.uk` / `www.wpcarepoint.co.uk` from `authorizedDomains`; all local build, TypeScript, ESLint, unit, static-security, and HTTP route/header checks `PASS`)*  
**Deployment Status:** **`NOT PERFORMED`** *(Stage 3 remains `NOT READY / NOT AUTHORISED`)*

---

## 1. Task Scope & Verification Method

Task 2.33 independently verifies the live Firebase Authentication configuration and administrator access security boundary for Firebase project **`wpcarepoint-1752875887024`** following the owner's confirmation of Firebase Console updates.

Per governance rules:
- Configuration is **never** assumed correct without independent probe evidence.
- No owner password, reset link, `oobCode`, or token is requested, logged, or stored.
- No incorrect password attempts were sent against `wpcarepoint@gmail.com` (zero account-lockout risk); provider availability was probed with a synthetic nonexistent address (`probe-nonexistent-check@example.invalid`).
- No password reset email (`accounts:sendOobCode`) was triggered.
- No production deployment, Firestore rules edit, or rules deployment was performed.

Controlled status labels used throughout this report: **`PASS`**, **`FAIL`**, **`BLOCKED`**, **`NOT TESTED`**, **`OWNER ACTION REQUIRED`**.

---

## 2. Files Inspected & Modified

### Inspected (Read-Only)
- `/PROJECT_STATUS.md`
- `/PROMPT_REGISTER.md`
- `/TASK_2_32_FIREBASE_AUTHENTICATION_VERIFICATION.md`
- `/firebase-applet-config.json` (`projectId: wpcarepoint-1752875887024`, `appId: 1:589107581303:web:31a5394cb17d628ad89172`, `firestoreDatabaseId: ai-studio-wpcarepointcoukr-dfa74639-3ede-4259-b1f3-c31df8830d8f`)
- `/firestore.rules` (lines 1–347)
- `/src/lib/firebase.ts`
- `/src/lib/adminAuthUtils.ts`
- `/src/lib/adminService.ts`
- `/src/components/admin/AdminDashboard.tsx` (auth state, Gate 0 reset flow, Gate 2B verification, RBAC hooks, `handleSignOut`)

### Modified (Documentation Only — Zero Application Source Changes)
- **`/TASK_2_33_FIREBASE_LIVE_AUTHENTICATION_VERIFICATION.md`** *(created)*
- **`/PROJECT_STATUS.md`** *(updated summary header, appended Task 2.33 row & Section 7 log; preserved Tasks `1.1–2.32` and Decisions `#1–#75` verbatim; no `Decision #76` created)*
- **`/PROMPT_REGISTER.md`** *(synchronised top summary header from `Task 2.30` to `Task 2.33` per Section 1 authorisation; appended `WPCP-P2.33-V01` in Parts B & C; preserved all historical rows verbatim)*

### Preserved Unchanged
- All files under `/src/`, `/firestore.rules`, `/firebase-applet-config.json`, `/server.ts`, `/vite.config.ts`, `/public/sitemap.xml`, `/.github/workflows/deploy.yml`, `/wrangler.jsonc`, `/vercel.json`, `/CNAME`, `/public/.htaccess`.

---

## 3. Independent Live Firebase Configuration Probes (`2026-12-07`)

Target project from `/firebase-applet-config.json`: **`wpcarepoint-1752875887024`**

| Probe | Type | HTTP Status | Observed Live Result | Status |
|---|---|---|---|---|
| `GET identitytoolkit.../v1/projects` (`authorizedDomains`) | Read-only live probe | `200` | `["wpcarepoint-1752875887024.firebaseapp.com", "wpcarepoint-1752875887024.web.app", "ais-dev-so2vxibbo27wx25abjtfeq-150937400807.asia-east1.run.app", "ais-pre-so2vxibbo27wx25abjtfeq-150937400807.asia-east1.run.app", "ais-mob-so2vxibbo27wx25abjtfeq-150937400807.asia-east1.run.app"]` | **`FAIL`** — `wpcarepoint.co.uk` and `www.wpcarepoint.co.uk` are **absent** from live `authorizedDomains` (also `localhost` absent). |
| `POST identitytoolkit.../v1/accounts:signInWithPassword` (`probe-nonexistent-check@example.invalid`, dummy password) | Safe live probe (synthetic email; zero lockout risk to owner) | `400` | `PASSWORD_LOGIN_DISABLED` | **`FAIL` / `BLOCKED`** — Email/Password sign-in provider is **still disabled** on `wpcarepoint-1752875887024`. |
| `POST identitytoolkit.../v1/accounts:resetPassword` (`INVALID_PROBE_CODE_CHECK_ONLY`) | Safe live probe (no email dispatched) | `400` | `PASSWORD_LOGIN_DISABLED` | **`FAIL` / `BLOCKED`** — Password reset action-code verification is **still disabled** on `wpcarepoint-1752875887024`. |
| `POST identitytoolkit.../v1/accounts:createAuthUri` (`wpcarepoint@gmail.com`) | Read-only live probe | `200` | `registered: null`, `allProviders: null`, `signinMethods: null` | **`PASS` (Privacy) / `OWNER ACTION REQUIRED`** — Firebase Email Enumeration Protection is active; client APIs cannot verify `wpcarepoint@gmail.com` existence or verified flag without Console access. |
| `GET firestore.../documents/leads` (unauthenticated) | Read-only live probe | `403` | Permission denied | **`PASS`** |
| `GET firestore.../documents/adminUsers` (unauthenticated) | Read-only live probe | `403` | Permission denied | **`PASS`** |
| `GET firestore.../documents/auditLogs` (unauthenticated) | Read-only live probe | `403` | Permission denied | **`PASS`** |
| `GET firestore.../documents/siteSettings/brand` (unauthenticated) | Read-only live probe | `404` | Not found (public `get` permitted; document not yet seeded) | **`PASS`** |
| `GET firestore.../documents/carebotConfig/uk` (unauthenticated) | Read-only live probe | `404` | Not found (public `get` permitted; document not yet seeded) | **`PASS`** |

### Discrepancy Note (Owner Confirmation vs Live Probe)
The owner reported completing the four Firebase Console steps, yet live Identity Toolkit responses against **`wpcarepoint-1752875887024`** remain unchanged since `2026-12-05`. Common causes to check in Firebase Console:
1. Changes may have been applied to a **different** Firebase project instead of **`wpcarepoint-1752875887024`** (Web App ID `1:589107581303:web:31a5394cb17d628ad89172`).
2. The **Email/Password** toggle was switched without clicking **Save**, or domain entries were typed without clicking **Add**.
3. If the owner intentionally uses a different Firebase project, `/firebase-applet-config.json` still points to `wpcarepoint-1752875887024` (not modified without explicit re-provisioning).

---

## 4. Authentication Verification Matrix

| # | Requirement | Method | Status | Evidence / Notes |
|---|---|---|---|---|
| 1 | Email/Password provider availability | Live probe (`accounts:signInWithPassword`) | **`FAIL` / `BLOCKED`** | Returns `HTTP 400 PASSWORD_LOGIN_DISABLED` on `wpcarepoint-1752875887024`. |
| 2 | Google Sign-In provider availability | Config inspection (`oAuthClientId` present) + live `authorizedDomains` + COOP header | **`NOT TESTED` (Interactive)** | Configured for AI Studio preview hosts (`ais-dev/pre/mob-*`); no live browser popup executed (`NO_BROWSER_BIN`). |
| 3 | Production authorized-domain configuration | Live probe (`GET /v1/projects`) | **`FAIL`** | `wpcarepoint.co.uk` and `www.wpcarepoint.co.uk` are **not** listed in live `authorizedDomains`. |
| 4 | Existing login implementation (`wpcarepoint@gmail.com`) | Code inspection (`AdminDashboard.tsx`) + live login check | **`PASS` (Code) / `BLOCKED` (Live)** | Form validation, loading states, password clearing, visibility toggle, and `signInWithEmailAndPassword` wired correctly. Live login blocked by `PASSWORD_LOGIN_DISABLED` and requires owner's private password (`OWNER ACTION REQUIRED`). |
| 5 | Incorrect password handling | Unit test (`auth/invalid-credential`, `auth/wrong-password`) | **`PASS` (Unit) / `BLOCKED` (Live)** | Maps cleanly to generic non-enumerating message without exposing raw error. Not fired against `wpcarepoint@gmail.com` to avoid account lockout; live endpoint currently returns `PASSWORD_LOGIN_DISABLED`. |
| 6 | Firebase password reset request (`Forgot Password`) | Code inspection (`handlePasswordReset`) | **`PASS` (Code) / `OWNER ACTION REQUIRED` (Live Email)** | Uses `sendPasswordResetEmail` with `continueUrl` fallback (`auth/unauthorized-continue-uri`). No reset email was sent per Section 3 restriction; inbox delivery requires explicit owner test once provider is enabled. |
| 7 | Password reset action-code handling (`mode` + `oobCode`) | Unit tests (`parseAdminResetAction`) + code inspection | **`PASS` (Local) / `BLOCKED` (Live)** | Parses `?mode=resetPassword&oobCode=...` & `#admin?...`, scrubs sensitive query keys immediately via `history.replaceState`, uses exact in-memory ref deduplication (`reset:<oobCode>`), and React 19 StrictMode-safe `resetVerifySeqRef`. Live `verifyPasswordResetCode` blocked by `PASSWORD_LOGIN_DISABLED`. |
| 8 | Invalid, expired & previously used reset-code handling | Unit tests + code inspection + live synthetic probe | **`PASS` (Unit) / `BLOCKED` (Live)** | `auth/expired-action-code` and `auth/invalid-action-code` map cleanly and clear `activeOobCode`. Live invalid-code probe returns `PASSWORD_LOGIN_DISABLED` instead of `INVALID_OOB_CODE`. |
| 9 | Password validation & confirmation matching | Unit tests (`validateNewPassword`) | **`PASS`** | Enforces `8–128` chars, uppercase, lowercase, number, and exact confirmation match. |
| 10 | Error handling & sensitive-data protection | Unit tests (`mapFirebaseAuthError`) + static scan | **`PASS`** | `14` Firebase error codes return safe messages with zero raw `Error.message` or `oobCode` leakage; `0` password writes to `localStorage`/`sessionStorage`; `0` `console.*` `oobCode` logs. |
| 11 | Email verification requirements | Code inspection (`AdminDashboard.tsx` line 1200, `adminService.ts` line 60, `firestore.rules` line 21) | **`PASS` (Primary) / Partial (Secondary — see `SEC-05`)** | Primary owner requires `emailVerified` on both client and Firestore rules. Secondary `/adminUsers/{uid}` checked in Gate 2B UI; see `SEC-05` for rules & prefetch gap. |

---

## 5. Administrator Access & RBAC Verification

| Control | Result | Evidence |
|---|---|---|
| Primary administrator access (`wpcarepoint@gmail.com`) | **`PASS` (Code & Rules)** | `PRIMARY_ADMIN_EMAIL` matched with `user.emailVerified === true` in `resolveAdminAccess` and `isPrimaryOwner()` in `/firestore.rules` (lines 18–22). |
| Secondary administrator authorization (`/adminUsers/{uid}`) | **`PASS` (UI Gate) / `SEC-05` Open (Rules)** | Owner-created `/adminUsers/{uid}` docs grant `admin` or `editor` only. No self-assignment (`allow create/update: if isAdmin()`). |
| RBAC checks before dashboard rendering | **`PASS`** | `AdminDashboard.tsx` lines 959–969 block dashboard UI while `!authReady || checkingAccess`, with `authSeqRef` preventing stale async resolution flashes. |
| Unauthenticated Firestore access restrictions | **`PASS`** | Live unauthenticated REST reads return `HTTP 403` on `/leads`, `/adminUsers`, and `/auditLogs`. |
| Public registration disabled | **`PASS`** | Static scan confirms `0` occurrences of `createUserWithEmailAndPassword` or `signInAnonymously` in `src/`. |
| No automatic administrator promotion | **`PASS`** | Zero auto-provisioning calls for `/adminUsers/{uid}`; catch-all rule in `/firestore.rules` defaults to `allow read, write: if false`. |
| Logout & authenticated-state cleanup | **`PASS` (Code) / `NOT TESTED` (Browser)** | `handleSignOut` (lines 562–577) clears `authError`, `authHelpLink`, `dataError`, `passwordInput`, `showLoginPassword`, awaits `signOut(auth)`, and resets `snapshot` (`EMPTY_SNAPSHOT`), `access`, and `user`. |
| Protected routes & security headers | **`PASS`** | Local HTML requests to `/admin` and `/admin/` return `HTTP 404` with `X-Robots-Tag: noindex, nofollow`, `Cross-Origin-Opener-Policy: same-origin-allow-popups`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, and CSP. |

---

## 6. `SEC-05` Security Review (Read-Only — Not Modified)

- **Location:** `/firestore.rules` lines `24–38` (`isAdmin()` and `isEditor()`).
- **Exact Observation:** `isPrimaryOwner()` (lines `18–22`) enforces `request.auth.token.email_verified == true`. However, the secondary `/adminUsers/{uid}` fallback in both `isAdmin()` (lines `25–29`) and `isEditor()` (lines `33–37`) checks `isSignedIn()` plus document existence/role **without** checking `request.auth.token.email_verified == true`.
- **Related Client-Side Detail Observed (`AdminDashboard.tsx` line 336):** `useEffect` calls `refreshWorkspace()` whenever `access?.allowed && access.role` is truthy, without additionally checking `user?.emailVerified`. Because `resolveAdminAccess()` returns `{ allowed: true, ... }` for a secondary `/adminUsers/{uid}` account regardless of `emailVerified`, an unverified secondary Email/Password user would be blocked visually by Gate 2B (`line 1200`), yet the client would still attempt to fetch workspace collections into memory while `SEC-05` remains open in `/firestore.rules`.
- **Risk Assessment:** **Low–Medium** (Low today because no secondary unverified Email/Password admin accounts are created and public signup is disabled; becomes **Medium** once Email/Password is enabled if an owner later provisions a secondary `/adminUsers/{uid}` account whose email has not been verified).
- **Recommended Correction (For Future Authorised Rules Deployment — NOT Applied Here):**
  1. In `/firestore.rules`, add a helper `function isVerifiedUser() { return isSignedIn() && request.auth.token.email_verified == true; }` and use `isVerifiedUser()` inside the secondary `/adminUsers/{uid}` branches of `isAdmin()` and `isEditor()`.
  2. In `/src/components/admin/AdminDashboard.tsx`, guard the `refreshWorkspace()` effect with `if (user?.emailVerified && access?.allowed && access.role)`.
  3. Re-run `npx eslint firestore.rules` and deploy rules only after explicit owner authorisation.
- **Note:** As good practice, the full `/firestore.rules` ruleset should be reviewed carefully before broad launch.

---

## 7. Build, TypeScript, ESLint, Unit & HTTP Verification Results

| Check | Command / Tool | Status | Details |
|---|---|---|---|
| Production Build | `compile_applet` (`NODE_ENV=production vite build && npm run verify:build`) | **`PASS`** | Build succeeded; artifact integrity verified. |
| TypeScript Check | `lint_applet` (`tsc --noEmit`) | **`PASS`** | `0` errors. |
| Firestore Rules ESLint | `npx eslint firestore.rules` | **`PASS`** | `0` errors, `0` warnings. |
| Auth Unit Tests | `npx tsx` suite against `/src/lib/adminAuthUtils.ts` | **`PASS`** | `43` assertions passed (`parseAdminResetAction`, prefix-distinct codes, `isAdminHash`, `isValidAdminEmail`, `validateNewPassword`, `14` error codes with zero secret leakage, `helpType`, invalid link messages). |
| Static Security Scan | `grep -rnE` (`createUserWithEmailAndPassword`, `signInAnonymously`, storage password writes, `console.*` `oobCode`) | **`PASS`** | `0` matches across `src/`. |
| Local Route & Header Checks | `fetch` against `http://127.0.0.1:3000` (`Accept: text/html`) | **`PASS`** | `16/16` canonical routes → `200`; `/admin`, `/admin/`, `/nonexistent-auth-probe` → `404` with `X-Robots-Tag: noindex, nofollow`, COOP `same-origin-allow-popups`, `nosniff`, `Referrer-Policy`, and CSP; `/sitemap.xml` → `200` (`16` `<loc>` URLs). |
| Browser E2E Tests (Playwright / Chromium) | `which chromium chromium-browser google-chrome playwright` | **`NOT TESTED`** | `NO_BROWSER_BIN` — no browser binary installed in this container. |

---

## 8. Remaining Owner Actions (`OWNER ACTION REQUIRED`)

1. **Verify Active Firebase Project ID:** Confirm you are editing project **`wpcarepoint-1752875887024`** (not another project):
   - **Enable Email/Password & click Save:** `https://console.firebase.google.com/project/wpcarepoint-1752875887024/authentication/providers`
   - **Add `wpcarepoint.co.uk` and `www.wpcarepoint.co.uk` under Authorized domains:** `https://console.firebase.google.com/project/wpcarepoint-1752875887024/authentication/settings`
   - **Confirm `wpcarepoint@gmail.com` exists & is verified:** `https://console.firebase.google.com/project/wpcarepoint-1752875887024/authentication/users`
2. **Re-run Live Probes:** Once saved on `wpcarepoint-1752875887024`, re-run the safe live probes to confirm `PASSWORD_LOGIN_DISABLED` is gone and both domains appear in `authorizedDomains`.
3. **Interactive Owner Browser Verification (Do NOT share passwords or reset links):**
   - Sign in with `wpcarepoint@gmail.com` via Email/Password (and verify dashboard renders after RBAC check).
   - Test one deliberate incorrect password and confirm the generic safe error appears.
   - Trigger **Forgot Password**, confirm email arrives in `wpcarepoint@gmail.com`, open the reset link, complete Gate 0 password reset, and verify login with the new password.
   - Attempt to re-open the used reset link and confirm invalid/used link error is displayed.
   - Sign in with **Google Sign-In** on the AI Studio preview URL (and on `https://wpcarepoint.co.uk/#admin` after domain is added & deployed).
   - Sign in with a non-authorised test account (if available) to confirm access denial, and verify logout clears admin state.
4. **Optional Separate Authorisation for `SEC-05`:** Authorise updating `/firestore.rules` (and the `refreshWorkspace` `emailVerified` guard) when ready for a dedicated rules deployment.

---

## 9. Deployment Readiness

- **Production Website Deployment:** **NOT PERFORMED**
- **Firestore Security Rules Deployment:** **NOT PERFORMED**
- **Live Authentication & Password Recovery:** **NOT READY / BLOCKED** (live `wpcarepoint-1752875887024` still returns `PASSWORD_LOGIN_DISABLED` and lacks `wpcarepoint.co.uk` / `www.wpcarepoint.co.uk` in `authorizedDomains`; interactive browser tests pending).
- **Stage 3 Status:** **`NOT READY / NOT AUTHORISED`** *(pre-existing `VER-04`–`VER-06` Legal/GDPR, `VER-18` Hostinger hPanel, and `VER-17` `ON HOLD` blockers also remain unchanged).*
