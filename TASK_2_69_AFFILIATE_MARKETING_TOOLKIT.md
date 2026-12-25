# Task 2.69 — Affiliate Partner Marketing Toolkit, Promotional Resources & Growth Centre (`WPCP-P2.69-V01`)

**Date:** 2026-12-25  
**Stage:** Stage 2 — Design & Development (Local Repository Only)  
**Authorisation Status:** Owner Authorised Implementation (`WPCP-P2.69-V01`)  
**Next Valid Task ID:** **`WPCP-P2.70-V01`**  
**Governance:** `Tasks 1.1–2.68` and `Decisions #1–#75` preserved verbatim. **No `Decision #76` created.** `VER-17` strictly `ON HOLD`. Stage 3 remains **`NOT READY / NOT AUTHORISED`**.

---

## 1. Objective & Scope

Extended the existing P2.63–P2.68 Affiliate Programme with an integrated **Affiliate Marketing Centre** located strictly inside the approved affiliate panel of the single unified `/account/` customer dashboard (`AccountAffiliateUnlockedPanel.tsx`), alongside admin management controls inside `/69admin/` (`AdminAffiliateTab.tsx`).

- **Single Role & Account:** Kept `customer` as the sole user role with zero new account types, login flows, or standalone affiliate dashboards.
- **No Fabricated Claims or Assets:** Every referral link destination matches `src/data/siteMapPageData.ts` (excluding `/contact/` per Decision `#54`). Every visual asset preview references genuine project files verified in `public/favicon.svg` and `src/assets/images/*-800.webp`.
- **Financial & Attribution Integrity:** Campaigns never override base commission rates, tier rules, or the 30-day `?ref=CODE` attribution window. Clicks, visits, registrations, CareBot enquiries, and consultation bookings never auto-approve commissions.

---

## 2. Database Migration & Rollback Guidance

- **Migration:** `/supabase/migrations/20261224000800_affiliate_marketing_toolkit.sql`
  - Widens `public.affiliate_admin_audit_logs.entity_type` CHECK to include `'marketing_content'`, `'marketing_resource'`, and `'campaign'` while keeping all 8 prior entity types verbatim.
  - Adds 3 strictly RLS-locked tables (`ENABLE` + `FORCE ROW LEVEL SECURITY`, zero direct client writes, admin `SELECT` via `public.affiliate_is_admin()`):
    - `public.affiliate_marketing_content` (8 idempotently seeded British English templates across all 8 service categories using `{{REFERRAL_URL}}`)
    - `public.affiliate_marketing_resources` (6 idempotently seeded metadata rows referencing verified `/favicon.svg` and `/src/assets/images/*-800.webp` files only)
    - `public.affiliate_campaigns` (1 published evergreen focus campaign + 1 internal draft hidden from affiliates; enforces `ends_at >= starts_at`; zero commission/tier override columns)
  - Adds `SECURITY DEFINER` RPCs (`SET search_path = public, pg_temp`):
    - `affiliate_get_marketing_toolkit()` — active approved affiliates only; excludes drafts, paused/archived items, expired/future campaigns, and all `admin_internal_note` fields.
    - `affiliate_admin_list_marketing_data()`, `affiliate_admin_upsert_marketing_content()`, `affiliate_admin_upsert_marketing_resource()`, `affiliate_admin_upsert_campaign()`, and `affiliate_admin_set_campaign_status()` — strictly gated behind `public.affiliate_is_admin()` with immutable audit logs.
  - Backwards-compatibly extends `affiliate_get_my_conversion_summary(p_days)` with aggregate redacted `workflow_breakdown` (`consultation_booking`, `carebot_lead`, `account_registration`) while preserving every P2.68 field verbatim.
- **SQL Test:** `/supabase/tests/affiliate_marketing_toolkit_test.sql` (rollback-safe `BEGIN ... ROLLBACK;`).
- **Rollback Guidance (if needed prior to live content edits):** Drop the 6 new marketing RPCs, re-apply the P2.68 `affiliate_get_my_conversion_summary(integer)` function body, drop `affiliate_campaigns`, `affiliate_marketing_resources`, and `affiliate_marketing_content` only after verifying backups, and restore the P2.68 `entity_type` constraint only if zero marketing audit rows exist.

---

## 3. Application Changes

- **Helpers & Service Layer:**
  - `/src/features/affiliate/marketingHelpers.ts` — allowlisted canonical destinations, route/asset path validators, hash-safe `?ref=CODE` builder, plain-text `{{REFERRAL_URL}}` substitution, campaign date/status filter, PII-free local recent link history, informational milestones, and plain-English onboarding/compliance guide.
  - `/src/features/affiliate/types.ts` — added P2.69 marketing types, `AffiliateConversionWorkflowBreakdown`, and widened `AffiliateAuditEntityType`.
  - `/src/features/affiliate/affiliateService.ts` — added typed RPC wrappers for partner toolkit fetch and admin CRUD/status actions.
  - `/src/features/affiliate/index.ts` — exported `marketingHelpers`.
- **Unified `/account/` Affiliate Marketing Centre:**
  - `/src/features/account/components/AffiliateMarketingCentre.tsx` — 7 integrated sections (`Overview`, `Referral Links`, `Promotional Content`, `Resources`, `Campaigns`, `Learning & Rules`, `Milestones`) reusing P2.64 tier/milestone components.
  - `/src/features/account/components/AffiliateAttributionInsights.tsx` — renders redacted `workflow_breakdown` counts alongside existing P2.68 cards.
  - `/src/features/account/components/AccountAffiliateUnlockedPanel.tsx` — added `Marketing Centre` sub-tab strictly behind P2.67 server-verified `approved` + `is_active` entitlement.
- **`/69admin/` Marketing Controls:**
  - `/src/features/affiliate/components/admin/AdminAffiliateMarketing.tsx` — create, edit, publish/draft/pause/archive promotional content, verified resource metadata, and campaigns.
  - `/src/features/affiliate/useAffiliateAdmin.ts` and `/src/features/affiliate/components/admin/AdminAffiliateTab.tsx` — wired `Marketing` tab under existing Express auth + Supabase `affiliate_is_admin()` gate.
- **Automated Tests:**
  - `/src/features/affiliate/__tests__/marketing.test.ts` (`15` tests covering route allowlist, `/contact/` exclusion, invalid/external/admin URL rejection, hash+query formatting, template safety, recent links cap, real asset existence on disk, asset path safety, draft/archived filtering, campaign date/status eligibility, campaign validation, milestone calculation, learning guide compliance, SQL migration integrity, and UI security boundaries).

---

## 4. Verification Results

- **Unit & Security Tests:** `78/78` passed (`20` foundation + `11` dashboard + `9` admin + `12` account + `11` attribution + `15` marketing).
- **Compilation & Type Check:** `compile_applet` and `lint_applet` (`tsc --noEmit`) passed with zero errors.
- **Production Build & Artifact Check:** `npm run build && node scripts/verify-build-artifacts.mjs` passed (`31` canonical routes, preserved noindex `dist/404.html`, safe `dist/.htaccess`, 31-URL sitemap parity, zero staging/internal leaks).
- **Secret & Isolation Scans:** Zero leaked secret keys in `dist/assets/` (single `sb_secret_` match verified inside `@supabase/supabase-js` key-prefix guard). Zero `/69admin`, `/account`, `/login`, or `/affiliate` entries in `dist/sitemap.xml`.
- **HTTP Checks:** Preview server returned `HTTP 200` on `/`, `/contact/`, `/69admin/`, `/login/`, `/account/`, `/account/affiliate/`, `/account/affiliate/dashboard/`, and `/affiliate/`.
- **Live Database Verification:** Not executed locally because no live Supabase credentials, `psql`, `supabase` CLI, or Docker exist in this container.

---

## 5. Pending Owner / Live Environment Steps

1. Configure `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in the target environment and apply migrations `000100`–`000800` in order against staging/production Supabase PostgreSQL.
2. Execute `/supabase/tests/affiliate_marketing_toolkit_test.sql` (plus prior SQL tests) inside staging Supabase SQL Editor to verify live RLS, draft hiding, internal note isolation, and `workflow_breakdown`.
3. Update CSP `connect-src` with the exact Supabase project origin once credentials are authorised.
4. Keep Stage 3 gates (`VER-04`–`VER-06`, `VER-18`, and `VER-17` `ON HOLD`) active prior to any production cutover.
