# WPCP-P2.69-V02 — Complete Affiliate Programme Removal & WPCarePoint Core System Restoration

**Project:** WPCarePoint.co.uk Rebuild & Reopening  
**Stage:** Stage 2 — Design & Development (Local Repository Only)  
**Task ID:** `WPCP-P2.69-V02`  
**Supersedes:** `WPCP-P2.69-V01` (Affiliate Partner Marketing Toolkit — marked **SUPERSEDED, NOT COMPLETED**)  
**Date:** 2026-12-25  
**Production Deployment:** NOT AUTHORISED (`Stage 3: NOT READY / NOT AUTHORISED`)  
**Governance:** `Tasks 1.1–2.68` and `Decisions #1–#75` preserved verbatim. **No `Decision #76` created.** `VER-17` remains strictly **`ON HOLD`**.  
**Next Valid Task ID:** **`WPCP-P2.70-V01`**

---

## 1. Strategic Summary

WPCarePoint will no longer operate an affiliate marketing programme; that capability will be developed separately inside the Lead Generation Full OS project.

All active affiliate features, UI panels, routes, API hooks, referral tracking cookies/storage readers, admin tabs, and database client access introduced across `P2.63–P2.68` and `P2.69-V01` have been decommissioned and removed from the active WPCarePoint codebase. WPCarePoint returns cleanly to its core business focus: WordPress website design, development, redesign, WooCommerce, optimisation, maintenance, and technical support.

Historical task reports (`TASK_2_63_*.md` through `TASK_2_69_AFFILIATE_MARKETING_TOOLKIT.md`) and historical SQL migrations (`20261224000100` through `20261224000800`) remain preserved verbatim for auditability.

---

## 2. Complete Removal Summary

### Deleted Modules & Components
- Entire directory removed: `/src/features/affiliate/` (all 15 files, `components/`, and `__tests__/`)
- Deleted from `/src/features/account/components/`:
  - `AccountAffiliateUnlockedPanel.tsx`
  - `AffiliateApplicationPage.tsx`
  - `AffiliateAttributionInsights.tsx`
  - `AffiliateMarketingCentre.tsx`
  - `ApprovedAffiliateDashboardRoute.tsx`

### Extracted Shared Client
- Created `/src/features/account/supabaseClient.ts` — neutral browser Supabase client factory reading only `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (never `service_role`), lazily initialised so unconfigured previews stay unaffected.

### Cleaned Core App, Server, Routing, SEO & Workflows
- `/src/App.tsx` — removed `captureAndTrackReferralVisit`, `applyAffiliateSeo`, `closeAffiliate`, `AffiliateApplicationPage`, `ApprovedAffiliateDashboardRoute`, and all affiliate route states. Added one-time defensive cleanup removing retired keys (`wpc_affiliate_ref`, `wpc_affiliate_market`, `wpc_affiliate_recent_links`) and expiring cookie `wpc_ref`.
- `/src/routeLoader.ts` — removed `affiliate`, `account-affiliate`, and `account-affiliate-dashboard` route kinds, prefetch guards, and resolvers (retired paths now resolve to `404`).
- `/src/utils/routeSeo.ts` — removed `applyAffiliateSeo()` and `/affiliate` pathname check.
- `/server.ts` — removed `AFFILIATE_ROUTE_PATH`, `isAffiliateEntryRoute`, and `/account/affiliate/*` entries from `ACCOUNT_ROUTE_FILE_MAP` so retired paths return true `HTTP 404` (`noindex, nofollow`).
- `/vite.config.ts` — removed `buildAffiliatePrerenderHtml()`, `/affiliate/` dist prerender stub, and `/account/affiliate/*` prerender entries; updated `/login/` and `/account/` prerender copy.
- `/public/wpc-clarity.js` & `/src/lib/visitorTelemetry.ts` — removed retired `/affiliate` guards while preserving `/69admin`, `/login`, and `/account` private exclusions.
- `/src/lib/bookingService.ts` — removed `getActiveReferralCodeForSubmission`, `reportWorkflowConversion`, and `affiliateRefCode` attribution payload while preserving consultation bookings intact.
- `/src/components/carebot/CareBotMessage.tsx` — removed `getActiveReferralCodeForSubmission`, `reportWorkflowConversion`, and `affiliateRefCode` payload while preserving CareBot lead enquiries intact.
- `/server/carebot/types.ts` & `/server/carebot/routes.ts` — removed `affiliateRefCode` parsing and storage while preserving CareBot lead logging.
- `/src/lib/adminTypes.ts` & `/server/admin/workspaceStore.ts` — removed `affiliateRefCode` while preserving standard marketing/channel/UTM source attribution.
- `/src/components/admin/AdminDashboard.tsx` — removed `affiliates` tab, `AdminAffiliateTab` lazy import, `Handshake` icon, and unused `Suspense` import. All other admin tabs and Express password-only authentication remain untouched.

### Refactored Customer Account Portal (`/login/` & `/account/`)
- Rewrote `/src/features/account/{types,accountHelpers,accountService,useCustomerAccount,index}.ts` and `/src/features/account/components/{AccountShell,CustomerAuthPage,CustomerDashboardPage}.tsx`.
- Single standard role (`customer`) with clean `Overview`, `Profile`, and `Services` sections.
- Replaced `AffiliateServiceError` with neutral `AccountServiceError`.
- Retains Google OAuth, email/password sign-in/signup/recovery, safe `sanitizeReturnPath` (now rejecting `/account/affiliate/*`, `/affiliate/`, `?section=affiliate`, `/69admin/`, and open redirects), customer profile editing, and genuine `SERVICES_HUB_DATA` offerings.
- Updated `/src/features/account/__tests__/account.test.ts` with 10 focused verification tests.

### Unchanged Non-Affiliate Subsystems
- General marketing/channel source attribution inside `AdminLeadsTab.tsx`, `AdminBusinessIntelligenceTab.tsx`, `AdminConversionIntelligenceTab.tsx`, `server/advisor/*.ts`, and `src/data/services/custom-web-solutions-integrations.ts` was verified as non-affiliate and intentionally preserved.
- `/contact/` remains email-only (`Decision #54`).
- `/69admin/` remains password-only Express auth with local JSON workspace persistence.
- Zero Firebase Auth/Firestore restoration, zero CSP edits, zero DNS/MX/SPF/DKIM/DMARC/hosting/email changes.

---

## 3. Forward-Only Database Decommission Migration

Because live Supabase database credentials and `psql`/`supabase`/`docker` tools are not available in this environment, **no destructive `DROP TABLE` statements were executed or written**. Historical migrations `20261224000100`–`20261224000800` were left untouched.

### New Files
- `/supabase/migrations/20261225000900_decommission_affiliate_programme.sql`
  - Decouples `public.customer_profiles` completely from legacy affiliate functions and GUCs:
    - Creates standalone `public.customer_set_updated_at()` and re-points `trg_customer_profiles_updated_at`.
    - Updates `public.customer_guard_profile_update()` to check `app.customer_trusted_rpc` (removing `affiliate_is_admin()`).
    - Re-defines `public.customer_ensure_profile(text)` and `public.customer_update_profile(...)` cleanly with `app.customer_trusted_rpc` and `GRANT EXECUTE ... TO authenticated`.
    - Replaces `customer_profiles_select_own_or_admin` with self-only `customer_profiles_select_own`.
  - Safely locks down all 13 affiliate-exclusive tables (`affiliate_settings`, `affiliate_admins`, `affiliates`, `affiliate_clicks`, `affiliate_referrals`, `affiliate_payout_requests`, `affiliate_balance_ledger`, `affiliate_admin_audit_logs`, `affiliate_applications`, `affiliate_conversions`, `affiliate_marketing_content`, `affiliate_marketing_resources`, `affiliate_campaigns`):
    - `ENABLE ROW LEVEL SECURITY` + `FORCE ROW LEVEL SECURITY`
    - `REVOKE ALL ... FROM PUBLIC, anon, authenticated`
    - Drops all RLS policies
    - Marks each table with a `DECOMMISSIONED (WPCP-P2.69-V02)` comment while preserving rows read-only for owner review/export
  - Dynamically revokes `EXECUTE` from `PUBLIC, anon, authenticated` on all `public.affiliate_*` functions plus `customer_get_my_affiliate_status` and `customer_submit_affiliate_application`.
- `/supabase/tests/affiliate_decommission_test.sql`
  - Rollback-safe (`BEGIN ... ROLLBACK`) verification test asserting zero remaining affiliate table grants, zero remaining affiliate RLS policies, zero executable affiliate RPCs for `anon`/`authenticated`, preserved `customer_profiles` access and RPCs for `authenticated`, and zero destructive drops.

---

## 4. Verification Results

| Check | Result |
|---|---|
| `npx tsx src/features/account/__tests__/account.test.ts` | **PASS** (`10 passed, 0 failed`) — covers sections, `sanitizeReturnPath` rejections, profile validation, genuine services, lazy unconfigured client, `AccountServiceError` + customer-only RPCs, deleted files, zero active affiliate references across `src/`/`server/`/`public/`/`server.ts`/`vite.config.ts`, `000900` SQL structure/balance/non-destructive guarantees, and Decision `#54` `/contact/`. |
| `compile_applet` | **PASS** |
| `lint_applet` (`tsc --noEmit`) | **PASS** (0 errors) |
| `npm run build && node scripts/verify-build-artifacts.mjs` | **PASS** (31 canonical routes, preserved noindex `dist/404.html`, safe `dist/.htaccess`, 31-URL sitemap parity, zero staging/internal leaks) |
| `dist/` private secret scan (`service_role`, `SUPABASE_SERVICE_ROLE`, `sk-`) | **CLEAN** |
| `dist/` affiliate bundle & directory check | **CLEAN** (no `dist/affiliate`, `dist/account/affiliate`, or `dist/account/affiliate/dashboard`) |
| `dist/sitemap.xml` exclusion check | **CLEAN** (no `affiliate`, `69admin`, `login`, or `account`) |
| Private HTML meta robots check | **PASS** (`noindex, nofollow` on `dist/69admin`, `dist/login`, `dist/account`, `dist/404.html`) |
| Live HTTP route checks (`127.0.0.1:3000`) | **PASS**: `/`, `/contact/`, `/book-appointment/` → `200`; `/69admin/`, `/login/`, `/account/` → `200` with `X-Robots-Tag: noindex, nofollow`; `/affiliate/`, `/account/affiliate/`, `/account/affiliate/dashboard/` → **`404`**. |

*(Note: During initial verification, `account.test.ts` and `lint_applet` caught two residual references — `isAffiliateEntryRoute` in `server.ts` and the fallback `reportWorkflowConversion` call in `src/lib/bookingService.ts`. Both were removed and all checks re-passed cleanly.)*

---

## 5. Pending Live Supabase Actions (Not Executed Here)

Because no live Supabase credentials, `psql`, `supabase` CLI, or Docker exist in this container:
1. Back up the live Supabase PostgreSQL database (`pg_dump`) before making any live schema change.
2. Apply `/supabase/migrations/20261225000900_decommission_affiliate_programme.sql` against staging/live Supabase to decouple `customer_profiles` and lock down all 13 affiliate tables and RPCs.
3. Run `/supabase/tests/affiliate_decommission_test.sql` (`ROLLBACK`-safe) to confirm zero `anon`/`authenticated` affiliate access and working `customer_ensure_profile` / `customer_update_profile`.
4. Confirm Google OAuth login and profile editing work on `/login/` and `/account/` against the live Supabase project.
5. Only after owner archive export and explicit written sign-off should any future migration physically drop retired affiliate tables.
