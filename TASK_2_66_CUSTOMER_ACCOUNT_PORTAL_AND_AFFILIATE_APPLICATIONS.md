# TASK 2.66 — Customer Account Portal, Google Login & Affiliate Application Approval Workflow (`WPCP-P2.66-V01`)

**Date:** 2026-12-24  
**Stage:** Stage 2 — Design & Development (Local Repository Only)  
**Production Deployment:** NOT AUTHORISED  
**VER-17:** ON HOLD  
**Governance:** `Tasks 1.1–2.65` and `Decisions #1–#75` preserved verbatim. **No `Decision #76` created.** Next valid Task ID: **`WPCP-P2.67-V01`**.

---

## 1. Authority & Admin URL Discrepancy

- Verified in `/PROJECT_STATUS.md` and `/PROMPT_REGISTER.md` that **`WPCP-P2.66-V01`** is the next valid task ID with zero register conflict.
- **Admin URL Discrepancy Note:** The task brief referenced `/l3054h4m` in one section while instructing preservation of `/69admin` in another. Repository inspection confirmed zero references to `l3054h4m` anywhere in the codebase; the actual Express-protected admin URL across `src/lib/adminAuthUtils.ts`, `src/routeLoader.ts`, `server.ts`, `vite.config.ts`, `scripts/verify-build-artifacts.mjs`, `PROJECT_STATUS.md`, and `PROMPT_REGISTER.md` is **`/69admin/`**. `/69admin/` was preserved unchanged and no `/l3054h4m` route or redirect was created.
- Existing Express password-only admin authentication (`/api/admin/auth/*`) was left completely untouched.

---

## 2. Deliverables Implemented

### Database Migration & Rollback-Safe SQL Test
- `/supabase/migrations/20261224000500_customer_accounts_and_affiliate_applications.sql`
  - Widens `public.affiliate_admin_audit_logs.entity_type` check constraint idempotently to include `'customer'` and `'application'`.
  - Creates `public.customer_profiles` (locked `account_type = 'customer'`, `account_status IN ('active', 'suspended')`, protected-field update guard trigger).
  - Creates `public.affiliate_applications` with `public.affiliate_validate_market_country()` check, partial unique indexes (`one_pending_per_user`, `one_approved_per_user`), `terms_accepted = true`, `resubmission_allowed`, and separate `admin_internal_note` vs `applicant_rejection_reason` columns.
  - Enables strict RLS and revokes direct client `INSERT`/`UPDATE`/`DELETE` and applicant `SELECT` on `public.affiliate_applications` (so internal notes and reviewer IDs are never exposed to applicants).
  - **Security Hardening (Self-Provisioning Bypass Closed):** Revokes `EXECUTE` on `public.affiliate_create_profile(text, text)` and `public.affiliate_generate_referral_code(text)` from `PUBLIC, anon, authenticated`. Affiliate accounts are now created exclusively via atomic admin approval.
  - Adds 7 `SECURITY DEFINER` RPCs (`SET search_path = public, pg_temp`):
    - `customer_ensure_profile(text)` — idempotent, always assigns `account_type = 'customer'`, zero affiliate/admin escalation.
    - `customer_update_profile(text, text, text, text)` — editable permitted fields only.
    - `customer_get_my_affiliate_status()` — redacted status (`not_applied`, `pending_review`, `approved`, `rejected`, `suspended`), transparently preserving pre-existing P2.63/P2.64 `public.affiliates` records.
    - `customer_submit_affiliate_application(...)` — enforces terms, market/country rules, channel count, text bounds, duplicate blocking, and resubmission policy.
    - `affiliate_admin_list_applications()` — admin-only queue listing.
    - `affiliate_admin_approve_application(uuid, text)` — row-locked, atomic, idempotent approval creating/activating `public.affiliates` row + referral code + audit entry.
    - `affiliate_admin_reject_application(uuid, text, text, boolean)` — mandatory applicant-visible explanation, optional admin-only note, explicit `resubmission_allowed` toggle, zero privileges granted.
- `/supabase/tests/customer_and_affiliate_applications_test.sql` — rollback-safe (`BEGIN; ... ROLLBACK;`) verification covering revoked bypass RPCs, blocked writes, idempotent customer creation, duplicate blocking, non-admin approval denial, and atomic admin approval.

### Customer Account Portal Module (`/src/features/account/`)
- `types.ts` — shared TypeScript types matching migration `000500`.
- `accountHelpers.ts` — `sanitizeReturnPath()` (strict `/account/*` allowlist blocking open redirects, backslashes, schemes, and `/69admin`), `validateCustomerProfileDraft()`, `validateAffiliateApplicationDraft()` (reusing P2.63 `validateMarketCountry`), `getWpcarepointServiceOfferings()` (sourced strictly from `SERVICES_HUB_DATA` with zero invented products or prices), and status/channel formatters.
- `accountService.ts` — typed Supabase client wrapper for Google OAuth (`signInWithOAuth`), email/password login & registration, password reset, logout, customer RPCs, and admin application review RPCs (anon key only; zero `service_role` keys).
- `useCustomerAccount.ts` — manages Supabase Auth session restore, idempotent `customer_ensure_profile()`, redacted affiliate status, published settings fetch, and duplicate-mutation locks.
- `components/AccountShell.tsx`, `CustomerAuthPage.tsx` (`/login/`), `CustomerDashboardPage.tsx` (`/account/`), `AffiliateApplicationPage.tsx` (`/account/affiliate/`), `ApprovedAffiliateDashboardRoute.tsx` (`/account/affiliate/dashboard/`), and `index.ts`.

### Guarded Dashboard Reuse & Admin Approval Workflow
- Updated `/src/features/affiliate/components/AffiliateDashboardPage.tsx` with `approvedOnly?: boolean` and `onNavigateAccount?: () => void` so `/account/affiliate/dashboard/` never renders `AffiliateOnboardingView` (self-creation).
- Updated `/src/features/affiliate/types.ts` (`'customer' | 'application'` audit entity types).
- Updated `/src/features/affiliate/useAffiliateAdmin.ts` to fetch applications strictly after `affiliate_is_admin()` passes and expose `approveApplication` / `rejectApplication`.
- Created `/src/features/affiliate/components/admin/AdminAffiliateApplications.tsx` (status filters, detail inspector, `role="alertdialog"` confirmation dialogs for approve/reject/suspend/reactivate, separate applicant-visible reason vs admin-only note, `allowResubmission` toggle).
- Updated `/src/features/affiliate/components/admin/AdminAffiliateTab.tsx` with **Applications** sub-tab and live pending count badge.

### Private Route Isolation (`noindex, nofollow`, Zero Public Leakage)
- Wired `/login/`, `/account/`, `/account/affiliate/`, and `/account/affiliate/dashboard/` across `src/routeLoader.ts`, `src/utils/routeSeo.ts`, `src/App.tsx` (including safe query-string preservation on `navigateToPath` for `?returnTo=...`), `server.ts` (dev + prod `X-Robots-Tag: noindex, nofollow`, prod `Cache-Control: no-store`), `vite.config.ts` (stripped prerender HTML files omitting canonical/hreflang/`og:url`/image meta/`wpc-clarity.js`), `src/lib/visitorTelemetry.ts`, and `public/wpc-clarity.js`.
- Verified zero references in `sitemap.xml`, `rss.xml`, `llms.txt`, `llms-full.txt`, or `/api/cms/public`.

---

## 3. Required Live Activation Configuration (Not Executed in Local Container)

1. **Environment Variables:** Configure `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (publishable/anon key only — never a `service_role` key).
2. **Database Migrations:** Apply migrations through `20261224000500_customer_accounts_and_affiliate_applications.sql` on your Supabase PostgreSQL instance, then run `supabase/tests/customer_and_affiliate_applications_test.sql`.
3. **Google OAuth Provider (Supabase Dashboard):**
   - Enable **Authentication → Providers → Google** with your Google Cloud OAuth 2.0 Web Client ID & Secret (stored solely in Supabase, never in this repo).
   - Add authorised redirect URI in Google Cloud Console: `https://<your-project-ref>.supabase.co/auth/v1/callback`.
   - Add allowed Site URL & Redirect URLs in **Supabase Authentication → URL Configuration**:
     - `http://localhost:3000/login/` (local development)
     - `https://wpcarepoint.co.uk/login/` (production, once authorised)
4. **CSP `connect-src` Update (Deferred Until Authorised Activation):**
   - Existing CSP in `server.ts` was left **strictly unchanged**.
   - Before live browser calls to Supabase Auth/RPCs can succeed in production, add your exact Supabase project origin (`https://<your-project-ref>.supabase.co`) to `connect-src` in `server.ts`.

---

## 4. Verification Summary

- **Unit & Static Security Tests:**
  - `src/features/affiliate/__tests__/affiliate.test.ts`: **20/20 passed**
  - `src/features/affiliate/__tests__/dashboard.test.ts`: **11/11 passed**
  - `src/features/affiliate/__tests__/admin.test.ts`: **9/9 passed**
  - `src/features/account/__tests__/account.test.ts`: **9/9 passed**
  - Total: **49/49 passed**.
- **Compilation & Type Check:** `compile_applet` succeeded; `lint_applet` (`tsc --noEmit`) passed with 0 errors.
- **Production Build & Artifact Verification:** `npm run build` + `node scripts/verify-build-artifacts.mjs` passed (31 public routes preserved, `dist/404.html` intact, sitemap parity clean).
- **Private HTML, Public Index & Secret Scan:** All 4 generated `dist/` HTML files confirmed `noindex, nofollow` with zero canonical/hreflang/`og:url`/`wpc-clarity.js`; `sitemap.xml`, `rss.xml`, `llms.txt`, and `llms-full.txt` clean; `dist/` clean of `SERVICE_ROLE_KEY`, `SUPABASE_SERVICE_ROLE`, and `l3054h4m` (caught and removed one unused blocklist literal from `accountHelpers.ts` during verification, then rebuilt & re-scanned).
- **SQL Static Audit:** Both `20261224000500_customer_accounts_and_affiliate_applications.sql` (`18` `$$` delimiters) and `customer_and_affiliate_applications_test.sql` (`2` `$$` delimiters) balanced with zero floating-point currency columns and `SET search_path = public, pg_temp` pinned on all `SECURITY DEFINER` routines.
- **Local HTTP Isolation Checks:** `/`, `/69admin/`, `/affiliate/`, `/login/`, `/account/`, `/account/affiliate/`, `/account/affiliate/dashboard/`, and `/api/cms/public` all returned `HTTP/1.1 200 OK`; all 6 private routes returned `X-Robots-Tag: noindex, nofollow`; CSP unchanged.
- **Honest Limitations:** Live Supabase credentials, `psql`, `supabase` CLI, and Docker are not present in this local container, so live Google OAuth sign-in, live migration execution, and live multi-account PostgreSQL RLS runtime testing must be performed against the owner's configured Supabase project.

---

## 5. Rollback Guide for Migration `000500`

If rollback of `20261224000500_customer_accounts_and_affiliate_applications.sql` is ever required on a staging/dev database:
1. Drop the new RPCs (`affiliate_admin_reject_application`, `affiliate_admin_approve_application`, `affiliate_admin_list_applications`, `customer_submit_affiliate_application`, `customer_get_my_affiliate_status`, `customer_update_profile`, `customer_ensure_profile`, `customer_guard_profile_update`).
2. Drop `public.affiliate_applications` and `public.customer_profiles` (only if empty or backed up first).
3. Restore `EXECUTE` on `public.affiliate_create_profile(text, text)` only if reverting intentionally to P2.63 self-onboarding (not recommended in production).
4. Note that existing `public.affiliates`, `affiliate_referrals`, `affiliate_payout_requests`, `affiliate_balance_ledger`, and `affiliate_settings` rows are never modified or deleted by this migration.
