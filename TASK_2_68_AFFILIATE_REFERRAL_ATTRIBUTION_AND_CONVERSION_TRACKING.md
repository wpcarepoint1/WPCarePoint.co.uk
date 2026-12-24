# WPCP-P2.68-V01 — Affiliate Referral Attribution, Lead Tracking & Conversion Integration

**Date:** 2026-12-24  
**Stage:** Stage 2 — Design & Development (Local Repository Only)  
**Status:** `COMPLETED LOCALLY` (Live Supabase Migration & Runtime Verification Pending Credentials)  
**Governance:** `Tasks 1.1–2.67` and `Decisions #1–#75` preserved verbatim · **No `Decision #76` created** · `VER-17` strictly **`ON HOLD`** · Stage 3 **`NOT READY / NOT AUTHORISED`**  
**Next Valid Task ID:** `WPCP-P2.69-V01`

---

## 1. Objective & Scope

Connect the existing P2.63–P2.67 WPCarePoint Affiliate Partner Programme to genuine, existing customer acquisition workflows using an auditable, privacy-preserving attribution chain:

```text
Affiliate Link (?ref=CODE)
  -> Visitor Attribution (30-day window, last-touch valid code, zero PII)
  -> Supported Customer Workflow (Consultation Booking / CareBot Lead / New Account Registration)
  -> Idempotent Attributed Record (status: pending_verification)
  -> /69admin/ Conversion Verification Queue (verified / rejected / cancelled / commission_eligible)
  -> Promotion to existing pending public.affiliate_referrals row
  -> Existing P2.63 transactional affiliate_admin_approve_referral() RPC
```

A click, visit, registration, inquiry, or consultation booking request **never** automatically creates an approved commission or credits an affiliate balance.

---

## 2. Supported vs. Unsupported Workflows

### Connected Genuine Workflows
1. **Consultation Booking (`/book-appointment/`)** — `src/lib/bookingService.ts` + `server/admin/workspaceStore.ts`:
   - Attaches strictly validated non-PII `affiliateRefCode` inside `attribution` on `/api/public/bookings`.
   - Reports `workflowType = 'consultation_booking'` keyed by `bookingRef` to `affiliate_record_conversion()` (non-blocking).
2. **CareBot Scoping Enquiry (`/api/carebot/lead`)** — `src/components/carebot/CareBotMessage.tsx` + `server/carebot/routes.ts`:
   - Attaches strictly validated non-PII `affiliateRefCode` on local `CareBotLeadRecord`.
   - Reports `workflowType = 'carebot_lead'` keyed by returned lead `reference` to `affiliate_record_conversion()` (non-blocking).
3. **New Customer Account Registration (`/login/` via Supabase Auth / Google OAuth)** — `src/features/account/useCustomerAccount.ts`:
   - Preserves active referral attribution across email signup or Google OAuth redirect.
   - Reports `workflowType = 'account_registration'` keyed by `user_id` strictly when account `created_at` is within 24 hours (returning existing logins never trigger registration conversions).

### Intentionally Excluded / Unsupported Workflows
- **`/contact/` page:** Strictly **email-only** per **Decision #54** — zero forms or tracking submissions added.
- **WooCommerce / Online Checkout / Payments:** No active e-commerce checkout or order backend exists in this Stage 2 rebuild. No fabricated orders or checkout handlers were created.

---

## 3. Database Migration & Security Architecture

### Created SQL Files
- `/supabase/migrations/20261224000700_affiliate_referral_attribution_and_conversions.sql`
- `/supabase/tests/affiliate_attribution_and_conversions_test.sql` (rollback-safe `BEGIN ... ROLLBACK;` staging test suite)

### Key Database Safeguards
- Widened `public.affiliate_admin_audit_logs.entity_type` CHECK to include `'conversion'`.
- Added `public.affiliate_conversions` using exact `NUMERIC(14,2)` money fields (zero float types), `UNIQUE (idempotency_key)`, `UNIQUE (workflow_type, submission_reference)`, `UNIQUE (linked_referral_id)`, and `market`/`country_code` consistency checks (`BD` <-> `BDT`, non-`BD` <-> `USD`).
- Enabled **`ENABLE ROW LEVEL SECURITY`** + **`FORCE ROW LEVEL SECURITY`** with zero direct client `INSERT`/`UPDATE`/`DELETE` policies (`SELECT` restricted to `affiliate_is_admin()`).
- Added 6 `SECURITY DEFINER` RPCs (`SET search_path = public, pg_temp`):
  1. `affiliate_validate_referral_code(p_referral_code)` — public `{ valid, reason }` check only (zero partner ID or PII leak).
  2. `affiliate_record_conversion(...)` — server-side validation of format, active programme, active approved affiliate, 30-day window (`referral_attribution_seconds`), self-referral blocking (`auth.uid() = affiliate.user_id`), duplicate/burst flagging, and idempotency; always creates `pending_verification`.
  3. `affiliate_admin_list_conversions()` — admin-only queue listing.
  4. `affiliate_admin_review_conversion(...)` — admin-only row-locked status transitions with mandatory reason on reject/cancel and immutable audit logs.
  5. `affiliate_admin_promote_conversion_to_referral(...)` — admin-only promotion exclusively from `commission_eligible` with `linked_referral_id IS NULL` into a **`pending`** row of `public.affiliate_referrals`, leaving final balance credit strictly to `affiliate_admin_approve_referral()`.
  6. `affiliate_get_my_conversion_summary(p_days)` — active approved affiliate only; returns aggregate counts (`visits`, `attributed_leads`, `pending_conversions`, `verified_conversions`, `commission_eligible`, `rejected_or_cancelled`) and redacted activity rows (masked reference only — zero `customer_user_id`, email, name, phone, or `admin_internal_note`).

### Rollback Guidance (Migration `000700`)
Only before live conversion records exist: drop the six RPCs created in `000700`, drop `public.affiliate_conversions` if empty/backed up, and optionally restore the P2.66 `entity_type` CHECK constraint on `public.affiliate_admin_audit_logs` if no `'conversion'` audit rows exist.

---

## 4. Application Changes

- **Attribution & Service Layer:**
  - `/src/features/affiliate/attributionHelpers.ts` (pure helpers: idempotency keys, window checks, landing-path sanitisation, masked references, filter & review guards)
  - `/src/features/affiliate/attributionTracker.ts` (non-blocking `?ref=CODE` visit capture with hourly dedupe & workflow conversion reporting)
  - `/src/features/affiliate/types.ts`, `/src/features/affiliate/affiliateService.ts`, `/src/features/affiliate/index.ts`
- **Supported Workflows & Non-PII Express Metadata:**
  - `/src/App.tsx`, `/src/lib/bookingService.ts`, `/src/components/carebot/CareBotMessage.tsx`, `/src/features/account/useCustomerAccount.ts`
  - `/src/lib/adminTypes.ts`, `/server/admin/workspaceStore.ts`, `/server/carebot/types.ts`, `/server/carebot/routes.ts`
- **Admin Operations (`/69admin/`):**
  - `/src/features/affiliate/components/admin/AdminAffiliateConversions.tsx`
  - Updated `/src/features/affiliate/useAffiliateAdmin.ts` and `/src/features/affiliate/components/admin/AdminAffiliateTab.tsx`
- **Unified Partner Workspace (`/account/`):**
  - `/src/features/account/components/AffiliateAttributionInsights.tsx` (redacted metrics + date-range switcher + recent activity table)
  - Embedded as the `Attribution` sub-tab inside `/src/features/account/components/AccountAffiliateUnlockedPanel.tsx` (strictly behind server-verified P2.67 approval + active entitlement).
- **Tests:**
  - `/src/features/affiliate/__tests__/attribution.test.ts` (11 new P2.68 unit/security/governance assertions).

---

## 5. Verification Results (Local Container)

- **Automated Test Suites:** **63/63 PASSED**
  - `affiliate.test.ts`: 20 passed, 0 failed
  - `dashboard.test.ts`: 11 passed, 0 failed
  - `admin.test.ts`: 9 passed, 0 failed
  - `account.test.ts`: 12 passed, 0 failed
  - `attribution.test.ts`: 11 passed, 0 failed
- **Compilation & Type-Check:** `compile_applet` succeeded; `lint_applet` (`tsc --noEmit`) passed with 0 errors.
- **Production Build & Artifact Check:** `npm run build && node scripts/verify-build-artifacts.mjs` passed (31 routes, preserved noindex `dist/404.html`, safe `dist/.htaccess`, 31-URL sitemap parity, zero staging/internal leaks).
- **Secret & Route Isolation Scans:**
  - Zero `SERVICE_ROLE_KEY`, `service_role`, or `l3054h4m` in `dist/`.
  - Single `sb_secret_` string in `dist/assets/index-*.js` confirmed to belong solely to `@supabase/supabase-js` client-side secret-key rejection guard (`e.startsWith('sb_secret_')`).
  - Zero private routes (`/account`, `/login`, `/affiliate`, `/69admin`) in `dist/sitemap.xml`.
  - HTTP checks against `http://127.0.0.1:3000`: `/`, `/contact/`, `/69admin/`, `/login/`, `/account/`, `/account/affiliate/`, `/account/affiliate/dashboard/`, `/affiliate/` all returned `HTTP 200`.

### Pending Live Environment Steps (Not Run in Container)
No live Supabase credentials, `psql`, `supabase` CLI, or Docker exist in this container. Once the owner configures staging/production Supabase credentials:
1. Apply migrations `000100` through `000700` in order.
2. Run `/supabase/tests/affiliate_attribution_and_conversions_test.sql` inside staging SQL Editor (rollback-safe).
3. Verify cross-account RLS isolation, self-referral blocking, duplicate submission handling, and Google OAuth redirect continuity with real accounts.
4. Apply exact Supabase project origin to CSP `connect-src` when authorised.
