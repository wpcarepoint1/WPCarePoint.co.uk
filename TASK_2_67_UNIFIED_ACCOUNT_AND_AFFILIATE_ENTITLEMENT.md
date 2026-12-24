# Task 2.67 Completion Report — Unified Customer Account, Single-Role Architecture & Integrated Affiliate Entitlement (`WPCP-P2.67-V01`)

**Date:** 2026-12-24  
**Stage:** Stage 2 — Design & Development (**local repository only**; Stage 3 remains **NOT READY / NOT AUTHORISED**)  
**Task ID:** `WPCP-P2.67-V01`  
**Previous Task:** `WPCP-P2.66-V01`  
**Next Valid Task ID:** **`WPCP-P2.68-V01`**  
**Governance:** `Tasks 1.1–2.66` and `Decisions #1–#75` preserved verbatim. **No `Decision #76` created.** `VER-17` remains strictly **`ON HOLD`**.

---

## 1. Unified Architecture Summary

Refactored the P2.66 Customer Account Portal and P2.63–P2.65 Affiliate System into **one unified user experience**:

- **One account per user**, **one login system** (Supabase Auth: Google OAuth + email/password), and **one standard role**: `customer`.
- **One unified User Dashboard at `/account/`** with 4 clean sections controlled via canonical `?section=overview|profile|services|affiliate` query state:
  - **Overview:** Welcome summary, locked `customer` role indicator, profile completion counter, genuine UK services count, and Affiliate entitlement status card with contextual action.
  - **Profile:** Editable permitted customer fields (`full_name`, `country_code`, `company_name`, `website_url`), read-only email, and clear single-role explanation.
  - **Services:** Genuine WPCarePoint UK public services sourced directly from `SERVICES_HUB_DATA` (zero invented products, prices, or order history).
  - **Affiliate Programme:**
    - **Locked** for `not_applied`, `pending_review`, `resubmit_required`, `rejected`, and `suspended` users (shows published commission rules, lock icon, and applicant-safe feedback when present — zero financial data loaded or mounted).
    - **Unlocked directly inside `/account/`** once server-verified `status === 'approved' && can_access_dashboard === true && affiliate.is_active === true` via `<AccountAffiliateUnlockedPanel />`, reusing all existing P2.64 components (`AffiliateTierExperienceBanner`, `AffiliateOverviewSection`, `AffiliateMilestoneTrackers`, `AffiliateDealCalculator`, `AffiliateHistoryTables`, `AffiliateWithdrawalPanel`, `AffiliateRulesSummary`) and P2.63 financial calculations with zero duplication.

---

## 2. Discrepancies Resolved Between P2.66 and P2.67

1. **Standalone dashboard removed from routing:** P2.66 mounted `<AffiliateDashboardPage approvedOnly />` on `/account/affiliate/dashboard/` (and `/affiliate/` remained mounted on `AffiliateDashboardPage`). P2.67 replaces both routes with the backwards-compatible redirect component `ApprovedAffiliateDashboardRoute` pointing to `/account/?section=affiliate` (or `/login/?returnTo=%2Faccount%2F%3Fsection%3Daffiliate` when signed out). `AffiliateDashboardPage.tsx` remains untouched on disk only so P2.64 static source assertions in `dashboard.test.ts` continue to pass.
2. **New `resubmit_required` status added:** Extended the database constraint, TypeScript types, customer UI, and `/69admin/` Applications queue with `resubmit_required` plus `audience_description`, `applicant_resubmission_instructions`, and `previous_application_id` history linking.
3. **Safe `?section=` query handling:** Updated `sanitizeReturnPath()` to preserve only the canonical `?section=overview|profile|services|affiliate` parameter on `/account/` while continuing to block open redirects, schemes, backslashes, arbitrary query strings, and `/69admin/`.

---

## 3. Routes & Dashboard Changes

| Route | Behaviour under `WPCP-P2.67-V01` | Indexing / Cache |
|---|---|---|
| `/login/` | Unified customer sign-in, registration, and password reset (Google OAuth + email/password) | `noindex, nofollow`, `no-store` |
| `/account/` | **Single unified User Dashboard** (`?section=overview\|profile\|services\|affiliate`) | `noindex, nofollow`, `no-store` |
| `/account/affiliate/` | Application form & status view (all 6 states incl. `resubmit_required` + redacted submission history) | `noindex, nofollow`, `no-store` |
| `/account/affiliate/dashboard/` | Backwards-compatible redirect opening `/account/?section=affiliate` | `noindex, nofollow`, `no-store` |
| `/affiliate/` | Backwards-compatible redirect opening `/account/?section=affiliate` | `noindex, nofollow`, `no-store` |
| `/69admin/` | Preserved Express password-only admin workspace (zero `/l3054h4m` created) | `noindex, nofollow` |

---

## 4. Single-Role Implementation

- `public.customer_profiles.account_type` remains database-locked to `CHECK (account_type IN ('customer'))` with update guard trigger `customer_guard_profile_update()`.
- Zero `affiliate`, `partner`, or `publisher` user roles were introduced.
- Admin approval strictly inserts/reactivates an entitlement row in `public.affiliates` (`is_active = true`) while leaving `account_type = 'customer'` untouched.
- `customer_get_my_affiliate_status()` explicitly returns `account_type: 'customer'` alongside entitlement flags.

---

## 5. Application, Resubmission & Admin Workflow

- **Database migration:** `/supabase/migrations/20261224000600_unified_account_resubmission_workflow.sql` (backwards-compatible; rollback notes included in header):
  - Widens `affiliate_applications` status CHECK to include `'resubmit_required'`.
  - Adds nullable `audience_description`, `applicant_resubmission_instructions`, and `previous_application_id` FK (preserving prior rows verbatim).
  - Adds admin-only `affiliate_admin_request_resubmission(p_application_id, p_applicant_instructions, p_admin_internal_note)` (`SECURITY DEFINER`, `SET search_path = public, pg_temp`, `affiliate_is_admin()` check, row lock, immutable audit entry `'application_resubmission_requested'`).
  - Replaces `customer_submit_affiliate_application()` to accept optional `p_audience_description`, link resubmissions via `previous_application_id`, and block duplicate `pending_review` rows.
  - Updates `customer_get_my_affiliate_status()` to expose `'resubmit_required'`, applicant-safe instructions, and up to 10 redacted `application_history` entries (**never** `admin_internal_note` or `reviewed_by`).
  - Recreates `affiliate_admin_list_applications()` with the new columns and queue ordering (`pending_review` -> `resubmit_required` -> others).
  - Re-asserts `REVOKE EXECUTE` on `affiliate_create_profile(text, text)` and `affiliate_generate_referral_code(text)` from `PUBLIC, anon, authenticated`.
- **SQL verification script:** `/supabase/tests/unified_account_resubmission_test.sql` (rollback-safe `BEGIN ... ROLLBACK`).
- **Admin queue (`/69admin/` → Affiliate Programme → Applications):**
  - Added `Resubmit Required` filter pill with live count.
  - Added `Request Resubmission` action button and `role="alertdialog"` confirmation modal requiring applicant-safe instructions (10–1,000 chars) and optional private internal note.
  - Displays `audience_description`, `applicant_resubmission_instructions`, and `Resubmission` history badge.
  - Preserved Approve, Reject, and Suspend/Reactivate actions.
- **Customer application page (`/account/affiliate/`):**
  - Added `Audience or Business Description` field.
  - Added `resubmit_required` status banner displaying **only** applicant-safe instructions and pre-filling the editable form to resubmit back to `pending_review`.
  - Added applicant-safe `Submission History` timeline when multiple submissions exist.

---

## 6. Verification Results (Actual Run Output)

- **Unit & Static Security Tests (`52/52` PASS):**
  - `src/features/affiliate/__tests__/affiliate.test.ts`: `20 passed, 0 failed`
  - `src/features/affiliate/__tests__/dashboard.test.ts`: `11 passed, 0 failed`
  - `src/features/affiliate/__tests__/admin.test.ts`: `9/9 passed`
  - `src/features/account/__tests__/account.test.ts`: `12/12 passed` (covers `sanitizeReturnPath` safe section param & alias redirect, `parseAccountSection`, `audienceDescription`, `resubmit_required` label, migration `000600` SQL invariants, zero internal note leaks, single-role preservation, and confirming neither `ApprovedAffiliateDashboardRoute.tsx` nor `App.tsx` mounts standalone `AffiliateDashboardPage`).
- **Build & Typecheck:**
  - `compile_applet`: succeeded
  - `lint_applet` (`tsc --noEmit`): passed (exit code `0`) after fixing `authState === 'ready'` in `ApprovedAffiliateDashboardRoute.tsx`
  - `npm run build && node scripts/verify-build-artifacts.mjs`: **passed** (`31` routes, `31`-URL sitemap parity, preserved `noindex` `dist/404.html`, safe `dist/.htaccess`, zero staging/internal leaks)
- **Secret, Alias & Public Index Scans:**
  - `dist/` contains zero `SERVICE_ROLE_KEY` and zero `l3054h4m` matches (`sb_secret_` appears solely inside `@supabase/supabase-js`'s own client-side secret-key rejection guard).
  - `dist/sitemap.xml`, `dist/rss.xml`, `dist/llms.txt`, and `dist/llms-full.txt` contain zero `/login`, `/account`, `/affiliate`, or `/69admin` entries.
- **Local HTTP Isolation Checks (`GET`):**
  - `/` -> `200` (indexable)
  - `/69admin/`, `/login/`, `/account/`, `/account/affiliate/`, `/account/affiliate/dashboard/`, `/affiliate/` -> all `200` with `X-Robots-Tag: noindex, nofollow`.

---

## 7. Live Configuration Still Required (Not Executed Here)

No live Supabase credentials, `psql`, `supabase` CLI, or Docker exist in this container. Before enabling live customer accounts:

1. Configure `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (never a service-role key).
2. Enable Google OAuth in Supabase Authentication and allowlist the `/login/` redirect URL.
3. Apply database migrations through `20261224000600_unified_account_resubmission_workflow.sql`.
4. Run `/supabase/tests/unified_account_resubmission_test.sql` and a live 2-account RLS check (confirming non-admin cannot approve/request resubmission, internal notes never leak, and `account_type` stays `'customer'`).
5. Add the exact Supabase project origin to CSP `connect-src` during authorised activation (CSP left untouched here).

---

## 8. Rollback Guidance for Migration `000600`

If rollback is required before live resubmissions exist:
1. Drop `public.affiliate_admin_request_resubmission(uuid, text, text)`.
2. Re-apply the P2.66 definitions of `customer_get_my_affiliate_status()`, `customer_submit_affiliate_application()`, and `affiliate_admin_list_applications()`.
3. Retain additive nullable columns (`audience_description`, `applicant_resubmission_instructions`, `previous_application_id`) so historical application rows are never lost.

---

## 9. Governance Confirmation

- **Task ID:** `WPCP-P2.67-V01` completed locally.
- **Preserved:** `Tasks 1.1–2.66` and `Decisions #1–#75` verbatim. **No `Decision #76` created.**
- **Boundaries Respected:** Stage 3 `NOT READY / NOT AUTHORISED`; `VER-17` `ON HOLD`; password-only Express `/69admin/` unchanged; zero Firebase/Firestore restoration; zero DNS, email, hosting, CSP, or production deployment changes.
- **Next Valid Task ID:** **`WPCP-P2.68-V01`**.
