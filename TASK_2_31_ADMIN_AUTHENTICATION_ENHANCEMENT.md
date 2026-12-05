# Task 2.31 — Admin Authentication Enhancement & Secure Password Reset Completion

**Prompt ID:** `WPCP-P2.31-V01`  
**Execution Date:** `2026-12-05`  
**Stage / Release:** Stage 2 — Design & Development (`Release 1`)  
**Previous Approved Task:** `WPCP-P2.30-V01` (`Task 2.30`)  
**Owner Decision Reference:** `Decision #75` *(Preserves `Decisions #1–#74` verbatim; no `Decision #76` created)*  
**Status:** **`PARTIALLY COMPLETE — LOCAL CODE VERIFIED; LIVE EMAIL/PASSWORD & RESET COMPLETION BLOCKED BY FIREBASE CONSOLE PROVIDER CONFIGURATION (`PASSWORD_LOGIN_DISABLED`)`**  
**Deployment Status:** **`NOT PERFORMED`** *(Stage 3 remains `NOT READY / NOT AUTHORISED`)*

---

## 1. Task Overview

Task 2.31 completes the secure administrator authentication experience for the WPCarePoint Admin Dashboard (`/#admin`) under Owner Decision `#75`:

- Implements full client-side **Secure Firebase Password Reset Completion** (`mode=resetPassword&oobCode=...`) using Firebase Web SDK v13 (`verifyPasswordResetCode` and `confirmPasswordReset`).
- Hardens administrator login (`Google Sign-In` + `Email/Password`), input validation, per-action loading states, RBAC resolution timing, safe error mapping, password visibility toggles, accessibility semantics (`role="dialog"`, `role="alert"`, `role="status"`, background `inert`), and logout state cleanup.
- Keeps **public self-registration strictly disabled** (`0` `createUserWithEmailAndPassword` calls, `0` signup controls).
- Preserves existing Firebase configuration (`/firebase-applet-config.json`), Zero-Trust Firestore Security Rules (`/firestore.rules`), all `16` approved canonical public routes, and `HTTP 404` (`noindex, nofollow`) safety untouched.
- Makes **zero** production deployments, DNS edits, hosting changes, or Firebase Console mutations.

---

## 2. Previous Implementation Baseline (Factual Historical Notes)

Between **`2026-12-02`** (`WPCP-P2.30-V01`) and **`2026-12-05`**, the following changes were already implemented in the local workspace prior to Task 2.31 and were not yet registered in `PROJECT_STATUS.md` or `PROMPT_REGISTER.md`. They are recorded here strictly as **pre-existing baseline history**, not as work newly created in Task 2.31:

1. **Firebase Project Provisioning (`/firebase-applet-config.json`):** Provisioned Firebase project `wpcarepoint-1752875887024` with named Firestore database `ai-studio-wpcarepointcoukr-dfa74639-3ede-4259-b1f3-c31df8830d8f`.
2. **Firestore Blueprint & Security Rules (`/firebase-blueprint.json`, `/firestore.rules`, `/eslint.config.mjs`):** Zero-Trust RBAC rules locking writes and private collections (`/leads`, `/adminUsers`, immutable `/auditLogs`) to verified primary owner (`wpcarepoint@gmail.com`, `email_verified == true`) and owner-managed `/adminUsers/{uid}` (`admin` / `editor` roles), previously linted and deployed.
3. **CSP & PageSpeed / Security-Header Baseline:** Updated CSP headers across `/server.ts`, `/public/_headers`, `/public/.htaccess`, and `/vercel.json` to allow Firebase Auth and Firestore endpoints; updated `/scripts/verify-build-artifacts.mjs` to skip only the `Analytics script ref` check on the lazy-only `assets/firebase-vendor-*.js` chunk.
4. **Lazy-Loaded Admin CMS Baseline (`/src/lib/firebase.ts`, `/src/lib/adminTypes.ts`, `/src/lib/adminService.ts`, `/src/context/SiteContentContext.tsx`, `/src/components/admin/*`):** Mounted via `#admin` hash overlay in `/src/App.tsx` with Google Sign-In (`signInWithPopup`), Email/Password login (`signInWithEmailAndPassword`), `Forgot password?` reset request (`sendPasswordResetEmail`), email verification gate (`sendEmailVerification` + `reload()`), and complete removal of public self-registration (`First-time setup? Create your password` / `createUserWithEmailAndPassword`).
5. **Pre-Existing CareBot AI UK Widget & Dependencies:** CareBot UK widget integrated with optional admin visibility toggle; `package.json` contains `@google/genai`, `firebase`, `three`, and ESLint security-rules tooling.

---

## 3. Files Inspected

- `/PROJECT_STATUS.md`
- `/PROMPT_REGISTER.md`
- `/TASK_2_30_EXTERNAL_EVIDENCE_VERIFICATION_AND_RELEASE_GATE_REVIEW.md`
- `/package.json`
- `/firebase-applet-config.json`
- `/firestore.rules`
- `/src/lib/firebase.ts`
- `/src/lib/adminService.ts`
- `/src/routeLoader.ts`
- `/src/App.tsx`
- `/src/components/admin/AdminDashboard.tsx`
- `/scripts/verify-build-artifacts.mjs` *(via grep + execution)*
- `/scripts/qa-local-server.mjs` *(via grep)*
- `/server.ts` *(via grep)*

---

## 4. Files Modified

### Source Code
- **Created:** `/src/lib/adminAuthUtils.ts` — pure, zero-Firebase-SDK helper module for action-link parsing, URL parameter scrubbing, email/password validation, and safe Firebase Auth error mapping.
- **Modified:** `/src/App.tsx` — detects Firebase password reset action links (`?mode=resetPassword&oobCode=...` and `#admin?mode=resetPassword&oobCode=...`), opens lazy-loaded `AdminDashboard` with `initialResetAction`, scrubs query params on close, and applies `inert` + `aria-hidden` to `<main>` and `<SiteFooter>` wrapper while the Admin overlay is open.
- **Modified:** `/src/components/admin/AdminDashboard.tsx` — implements **Gate 0** (Secure Password Reset Completion via `verifyPasswordResetCode` + `confirmPasswordReset`), hardens **Gate 1** (`checkingAccess` + sequence guard to prevent premature Gate 3 flashes), hardens **Gate 2** (per-action loading states, email validation, password visibility toggle, `sendPasswordResetEmail` `continueUrl` fallback, safe error mapper, ARIA alert/status roles), updates **Gate 3** copy, and hardens `handleSignOut`.

### Documentation
- **Created:** `/TASK_2_31_ADMIN_AUTHENTICATION_ENHANCEMENT.md`
- **Modified:** `/PROJECT_STATUS.md` *(appended Task 2.31 + `Decision #75`; preserved Tasks `1.1–2.30` and `Decisions #1–#74` verbatim)*
- **Modified:** `/PROMPT_REGISTER.md` *(appended `WPCP-P2.31-V01` in Part B & Part C; preserved all previous entries verbatim)*

### Unchanged (Preserved Intact)
- `/firebase-applet-config.json` — untouched.
- `/firestore.rules` — untouched (not weakened, not redeployed).
- `/public/sitemap.xml`, `/vite.config.ts`, `/server.ts`, `/.github/workflows/deploy.yml`, host adapters — untouched.

---

## 5. Actual Implementation Details

1. **Action Link Parsing & Validation (`/src/lib/adminAuthUtils.ts`):**
   - `parseAdminResetAction(search, hash)` safely reads `mode` and `oobCode` from `window.location.search` or `#admin?...` without importing the Firebase SDK into initial public route bundles.
   - Ignores unrelated query params unless `oobCode` is present or `mode` matches a known Firebase Auth action mode.
   - Confirms `mode === 'resetPassword'`; rejects unsupported modes (`unsupported-mode`), missing codes (`missing-code`), and malformed codes failing `/^[A-Za-z0-9\-_+=.]{10,512}$/` (`malformed-code`).
2. **Immediate URL Scrubbing (`scrubAuthActionParamsFromUrl`):**
   - Removes `mode`, `oobCode`, `apiKey`, `continueUrl`, and `lang` from the browser URL bar via `window.history.replaceState` immediately on capture so reset codes do not persist in browser history, address bar, or screenshots.
3. **Secure Password Reset Completion (`Gate 0` in `AdminDashboard.tsx`):**
   - Uses `verifyPasswordResetCode(auth, oobCode)` with a React 19 `StrictMode`-safe sequence ref (`resetVerifySeqRef`) and deduplication ref (`lastHandledResetKeyRef`) so the code is verified cleanly once per link.
   - Displays target email address when verified, plus **New Password** and **Confirm New Password** inputs with accessible show/hide toggles (`aria-label`, `aria-pressed`).
   - Enforces live client-side password rules (`validateNewPassword`): minimum `8` characters (max `128`), uppercase (`A–Z`), lowercase (`a–z`), number (`0–9`), and exact confirmation match before submission.
   - Submits via `confirmPasswordReset(auth, oobCode, newPassword)`, immediately clears `activeOobCode` and password fields from React state, displays a clear success screen, and offers a safe return to **Admin Sign In** (signing out any stale session so the admin signs in fresh with the new password).
   - Handles invalid, expired, already-used, disabled-user, malformed, and `PASSWORD_LOGIN_DISABLED` states with safe human-readable messages and recovery CTAs (**Request a New Reset Link** / **Back to Admin Sign In**).
4. **Password Reset Request (`handlePasswordReset`):**
   - Validates email format first (`isValidAdminEmail`).
   - Attempts `sendPasswordResetEmail(auth, cleanEmail, { url: `${window.location.origin}/#admin` })` and transparently falls back to `sendPasswordResetEmail(auth, cleanEmail)` if the current domain returns `auth/unauthorized-continue-uri` or `auth/invalid-continue-uri`.
5. **Admin Route Architecture Note:**
   - The Admin Dashboard mounts as a lazy-loaded overlay at **`/#admin`** (and opens automatically on **`/?mode=resetPassword&oobCode=...`** or **`/#admin?mode=resetPassword&oobCode=...`**). Direct requests to `/admin` return **`HTTP 404`** (`X-Robots-Tag: noindex, nofollow`) to preserve the `16` canonical Release 1 public routes and prevent search engine indexing of an unapproved path.

---

## 6. Security Improvements

- **Zero Raw Firebase Error Leakage:** Replaced fallback `err.message` rendering with `mapFirebaseAuthError()`, mapping all standard Firebase Auth codes to safe user-facing messages that never expose `oobCode`, tokens, stack traces, or raw internal strings.
- **Zero Reset Code / Password Persistence or Logging:** `oobCode` and passwords are kept strictly in ephemeral React state, never written to `localStorage`/`sessionStorage`, never logged to `console`, and cleared immediately on completion, exit, or sign-out.
- **RBAC Race-Condition / Flash Elimination:** Added `checkingAccess` state and `authSeqRef` sequence tracking in `onAuthStateChanged` so the dashboard waits for `resolveAdminAccess(nextUser)` before rendering Gate 3 or workspace tabs, preventing stale async updates.
- **Independent Server-Side Enforcement Preserved:** `/firestore.rules` remains completely intact (`email_verified == true` for `wpcarepoint@gmail.com`, explicit `/adminUsers/{uid}` role checks, immutable `/auditLogs`, private `/leads`, default deny catch-all) and passes `npx eslint firestore.rules` with zero errors.
- **Public Registration Confirmed Disabled:** Static scan confirms `0` occurrences of `createUserWithEmailAndPassword` in `/src`.
- **Keyboard & Focus Isolation:** Added `role="dialog" aria-modal="true"` on auth gates, `role="alert"` / `role="status" aria-live="polite"` on error/notice banners, and `inert` / `aria-hidden` on background `<main>` and `<SiteFooter>` wrappers while the Admin overlay is open.

---

## 7. Authentication Testing Results

| Test | Status | Evidence / Notes |
|---|---|---|
| Admin login page (`/#admin`) | **Partially Verified** | Component compiles cleanly in lazy chunk; local HTTP `200` on `/` confirmed. Headless browser (`playwright`) is not installed in this container (`PLAYWRIGHT_MISSING`). |
| Google Sign-In | **Partially Verified** | `signInWithPopup` + safe error mapping (`popup-closed`, `popup-blocked`, `unauthorized-domain`) verified via code review & `tsc --noEmit`. Live OAuth popup requires interactive owner browser login on an authorized domain. |
| Email/Password login | **Blocked by Firebase Console configuration** | Live read-only probe against `identitytoolkit.googleapis.com/v1/accounts:signInWithPassword` returned **`HTTP 400 PASSWORD_LOGIN_DISABLED`**. UI error mapping for this state is unit-verified. |
| Forgot Password | **Blocked by Firebase Console configuration** | `sendPasswordResetEmail` + `continueUrl` fallback verified in TypeScript/build. Actual email delivery requires Email/Password enabled in Firebase Console AND an existing user record for `wpcarepoint@gmail.com`. |
| Valid reset link (`?mode=resetPassword&oobCode=...`) | **Blocked by Firebase Console configuration** | Link parsing (`parseAdminResetAction` for query + `#admin?...` hash) is **Verified** via automated unit test. Live `accounts:resetPassword` probe returned **`HTTP 400 PASSWORD_LOGIN_DISABLED`**, blocking end-to-end live reset until provider is enabled. |
| Invalid reset code | **Partially Verified** | Missing/malformed/unsupported-mode parsing & `auth/invalid-action-code` safe error mapping (zero `oobCode` leak) **Verified** via unit test. Live Firebase verification currently returns `PASSWORD_LOGIN_DISABLED` prior to code lookup. |
| Expired reset code | **Partially Verified** | `auth/expired-action-code` safe error mapping **Verified** via unit test. Live expired-token response blocked by `PASSWORD_LOGIN_DISABLED`. |
| Password mismatch | **Verified** | `validateNewPassword('ValidPass1', 'Mismatch1').canSubmit === false` and strength rules (`8+` chars, upper, lower, number) **Verified** via `tsx` unit checks; form blocks submission on mismatch. |
| Successful password reset | **Blocked by Firebase Console configuration** | `confirmPasswordReset` handler, memory clearing, and success transition verified via TypeScript & code inspection; live execution blocked until Email/Password is enabled and a real reset email link is issued. |
| Public registration disabled | **Verified** | Static grep across `src/` confirms `0` matches for `createUserWithEmailAndPassword`; zero signup UI controls exist. |
| Unauthenticated `/admin` access | **Verified** | Live `curl` to `http://127.0.0.1:3000/admin` returned **`HTTP 404`**. Unauthenticated `/#admin` stops at Gate 2 (`!user`) before any workspace query runs; Firestore rules deny all private reads/writes when unauthenticated. |
| Unauthorised account access | **Partially Verified** | Gate 3 blocks `!access?.allowed` and `/firestore.rules` passes `eslint` with zero-trust RBAC (`isPrimaryOwner()` / `/adminUsers/{uid}`). Live interactive sign-in with a secondary non-admin account was not run in this container. |
| Logout | **Partially Verified** | `handleSignOut` invokes `signOut(auth)` and clears `user`, `access`, `snapshot`, `passwordInput`, `dataError`, and `authError`; verified via code inspection & TypeScript. Interactive browser logout not run (`PLAYWRIGHT_MISSING`). |
| Mobile layout | **Not tested** | Responsive Tailwind styling (`p-4`, `max-w-md`, `min-h-[44px]`/`46px`, `overflow-y-auto`, `grid-cols-2` compact checklist) preserved per WPCarePoint tokens; live headless viewport capture skipped because `playwright` is not installed in this container. |

---

## 8. Build and TypeScript Results

| Check | Command / Tool | Result |
|---|---|---|
| TypeScript Typecheck | `tsc --noEmit` (`lint_applet`) | **PASS** (`0` errors) |
| Production Build | `NODE_ENV=production vite build && npm run verify:build` (`compile_applet`) | **PASS** |
| Build Artifact Integrity | `npm run verify:build` | **PASS** (`16` routes, preserved noindex `dist/404.html`, `16`-URL sitemap parity, zero staging/internal leaks, safe deploy workflow) |
| Auth Helper Unit Tests | `npx tsx -e "..."` (`src/lib/adminAuthUtils.ts`) | **PASS** (all assertions passed: parsing, email validation, password policy, mismatch, zero secret leakage) |
| Static Security Scan | `grep -rnE 'createUserWithEmailAndPassword\|localStorage.*password\|sessionStorage.*password' src` | **PASS** (`0` matches) |
| Firestore Rules ESLint | `npx eslint firestore.rules` | **PASS** (`0` errors, `0` warnings) |
| Local Server HTTP Probe | `curl` `/` & `/admin` on `127.0.0.1:3000` | **PASS** (`/` → `200`, `/admin` → `404`) |

---

## 9. Firebase Console Dependencies (Manual Owner Action Required)

To make **Email/Password Login**, **Forgot Password emails**, and **Password Reset Completion** operational on project **`wpcarepoint-1752875887024`**, the owner must manually complete the following in Firebase Console:

1. **Enable Email/Password Provider (Required — clears `PASSWORD_LOGIN_DISABLED`):**
   - Open **Firebase Console → Authentication → Sign-in method** (`https://console.firebase.google.com/project/wpcarepoint-1752875887024/authentication/providers`).
   - Select **Email/Password**, toggle **Enable** ON (leave Passwordless email link OFF unless separately desired), and click **Save**.
2. **Verify Primary Administrator Account Exists:**
   - Open **Firebase Console → Authentication → Users**.
   - Confirm **`wpcarepoint@gmail.com`** exists with a verified email (`email_verified: true`). If only created via Email/Password, set an initial password or trigger **Forgot password?** after step 1.
3. **Verify Authorized Domains (Required for Google Sign-In & `continueUrl`):**
   - Open **Firebase Console → Authentication → Settings → Authorized domains** (`https://console.firebase.google.com/project/wpcarepoint-1752875887024/authentication/settings`).
   - Ensure `wpcarepoint.co.uk` (and any preview domain where Google Sign-In is tested) is listed.
4. **Optional — Custom Password Reset Action URL:**
   - By default, Firebase password reset emails use Firebase's hosted handler (`https://wpcarepoint-1752875887024.firebaseapp.com/__/auth/action`).
   - To route reset links directly into WPCarePoint's custom in-app Gate 0 form, set the **Password reset** template Action URL in **Firebase Console → Authentication → Templates** to `https://wpcarepoint.co.uk/?#admin` *(or `https://wpcarepoint.co.uk/` — App.tsx detects `?mode=resetPassword&oobCode=...` automatically)*.

---

## 10. Remaining Issues

1. **Firebase Console Blocker (`PASSWORD_LOGIN_DISABLED`):** Confirmed via live probe on `2026-12-05` for both `accounts:signInWithPassword` and `accounts:resetPassword`. Cannot be bypassed in frontend code.
2. **End-to-End Interactive Auth & Mobile Visual Testing:** `playwright` is not installed in the container, and live OAuth / password reset confirmation require manual owner testing after enabling Email/Password in Firebase Console.
3. **Unrelated Stage 3 Release Blockers (Preserved Unchanged):** `VER-04`–`VER-06` (Legal/GDPR evidence), `VER-18` (Hostinger hPanel plan purchase & adapter alignment), and `VER-17` (`ON HOLD` per Decision `#72`) remain open from prior tasks.

---

## 11. Deployment Status

- **Production Website Deployment:** **NOT PERFORMED**
- **Firestore Security Rules Deployment:** **NOT PERFORMED** (rules unchanged)
- **DNS / Hosting / Workflow Changes:** **NOT PERFORMED**
- **Stage 3 Status:** **`NOT READY / NOT AUTHORISED`**

---

## 12. Final Task Completion Assessment

- **Code & Local Verification:** Complete and verified (`tsc --noEmit`, `vite build`, `verify:build`, `adminAuthUtils` unit tests, static security scan, and `eslint firestore.rules` all **PASS**).
- **Overall Task Verdict:** **`PARTIALLY COMPLETE`** — all authorised local development, security hardening, and documentation updates are finished, while live end-to-end verification of Email/Password login and Password Reset Completion remains blocked pending manual owner activation of the **Email/Password** provider in Firebase Console (`PASSWORD_LOGIN_DISABLED`).
