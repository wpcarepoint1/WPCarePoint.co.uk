# Task 2.64 — Affiliate Partner Dashboard, Market Switcher & Tier-Based User Experience

**Prompt ID:** `WPCP-P2.64-V01`  
**Project:** WPCarePoint.co.uk Rebuild & Reopening  
**Stage:** Stage 2 — Design & Development (Local Only)  
**Date:** 2026-12-24  
**Status:** `COMPLETED LOCALLY` (UI, Route Isolation, Pure Helpers, `31/31` Unit Tests, Build/Lint, Artifact Verification & HTTP Checks Passed; **Live Supabase Auth, DB Migration & 2-Account RLS Runtime Testing Pending Owner-Provided Supabase Credentials**)  
**Next Valid Task ID:** `WPCP-P2.65-V01`  
**Governance Lock:** `Tasks 1.1–2.63` and `Decisions #1–#75` preserved verbatim (**no `Decision #76` created**). `VER-17` strictly `ON HOLD`. Stage 3 strictly `NOT READY / NOT AUTHORISED`.

---

## 1. Authority & Scope Validation

- Verified `WPCP-P2.63-V01` was recorded as `COMPLETED LOCALLY` in `/PROJECT_STATUS.md`, `/PROMPT_REGISTER.md`, and `/TASK_2_63_AFFILIATE_PARTNER_PROGRAMME_DATABASE_AND_COMMISSION_ENGINE.md`.
- Confirmed `WPCP-P2.64-V01` was the exact next valid task ID with zero register conflict.
- Reused the Task `2.63` foundation without duplicating SQL migrations, 8-table schema, 11 transactional RPCs, RLS policies, immutable ledger, TypeScript domain types, `BigInt` currency arithmetic, market/country validation, rolling commission engine, 30-day referral tracking, or typed `affiliateService`.
- Preserved password-only Express authentication, bearer-token protection, local workspace storage, `/69admin/`, public CMS endpoints, DNS, email, hosting, and Firebase files untouched.

---

## 2. Files Created & Modified

### Created
- `/src/features/affiliate/dashboardHelpers.ts` — Pure `BigInt`-safe helpers (`MARKET_STORAGE_KEY`, `readSavedMarketPreference`, `saveMarketPreference`, `PAYOUT_METHOD_OPTIONS`, `COMMON_COUNTRY_OPTIONS`, `TIER_EXPERIENCE_MAP`, `buildAffiliateReferralUrl`, `redactPayoutDestination`, `getEffectiveWithdrawalMinimum`, `computeReservedPayoutTotal`, `computeDashboardMetrics`, `buildRecentActivityFeed`, `filterReferrals`, `filterPayouts`, `paginateItems`, `validateDealSubmissionForm`, `validatePayoutRequestForm`, `formatShortDate`, `clampPercent`).
- `/src/features/affiliate/useAffiliateDashboard.ts` — Isolated Supabase Auth + partner workspace data hook (`unconfigured`, `loading`, `unauthenticated`, `needs_onboarding`, `ready`, `error`), session listener, email/password sign-in/sign-up/sign-out, server-side profile onboarding (`preferredCode: null`), draft-only deal submission (`submitAsPending: false`), payout request RPC call, in-flight ref locks (`submittingDealRef`, `submittingPayoutRef`) preventing duplicate submissions, and graceful session-expiry handling.
- `/src/features/affiliate/components/AffiliateAuthAndOnboarding.tsx` — `AffiliateRulesSummary`, `AffiliateUnconfiguredNotice` (honest setup instructions when `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` are absent), `AffiliateAuthGate`, and `AffiliateOnboardingView`.
- `/src/features/affiliate/components/AffiliateTierAndProgress.tsx` — `AffiliateTierExperienceBanner` (4 distinct themes driven strictly by authoritative server `effective_tier`: Starter 10% slate, Rising 15% emerald/teal, Pro 20% indigo/blue, Elite 25% dark executive w/ gold accents) & `AffiliateMilestoneTrackers` (5 visual progress bars using rolling 30d/60d/90d windows and 50/80 lifetime floors).
- `/src/features/affiliate/components/AffiliateOverviewSection.tsx` — Copyable/shareable `https://wpcarepoint.co.uk/?ref=CODE` referral link bar with activation status, 6 real KPI cards (`Total Referral Clicks`, `Draft Commissions`, `Pending / Under Review`, `Approved Available Balance`, `Total Paid Out`, `Lifetime Approved Referrals`; Pro uses split KPI layout; Elite uses dark executive styling), earnings breakdown, and real market-scoped activity feed.
- `/src/features/affiliate/components/AffiliateDealCalculator.tsx` — Live Draft Commission Calculator & Deal Submission form (`clientName`, `market`, `country` list + custom ISO code toggle, `projectAmount`, optional `proofUrl`/`notes`), exact `BigInt` preview card, explicit `IN`/`PK`/`BD` mismatch warning without silently mutating selected country, inactive guard, duplicate-submission lock, and draft-only confirmation.
- `/src/features/affiliate/components/AffiliateHistoryTables.tsx` — Searchable, filterable, paginated Referral (`all/draft/pending/approved/rejected/paid`, market, date range) & Payout (`all/requested/approved/paid/rejected/cancelled`, market, date range, redacted payout account details) history tables with empty states.
- `/src/features/affiliate/components/AffiliateWithdrawalPanel.tsx` — Live withdrawal minimum read from `affiliate_settings` (BDT `৳1,000` / USD `$50` defaults), available/reserved/unreserved balance display, `bKash` / `Nagad` / `Bank Transfer` / `Payoneer` / `Wise` support, strict disabling of invalid/inactive/below-min/over-balance/missing-detail submissions, and RPC-only submission via `affiliate_create_payout_request`.
- `/src/features/affiliate/components/AffiliateDashboardPage.tsx` — Full-width sidebar + top bar shell with prominent **Bangladesh: BDT (`৳`) / Global: USD (`$`)** market switch, mobile drawer, tier-themed chrome, loading/error/retry states, and section tabs (`overview`, `submit`, `history`, `withdrawals`, `rules`).
- `/src/features/affiliate/__tests__/dashboard.test.ts` — 11 deterministic unit tests covering Phase 2 logic and static security invariants.

### Modified (Isolated `/affiliate/` Route Wiring Only)
- `/src/features/affiliate/index.ts` — Exported pure `./dashboardHelpers` (React components intentionally kept out of the barrel so Node test imports remain decoupled).
- `/src/routeLoader.ts` — Added `kind: 'affiliate'`, skipped prefetch for `/affiliate/`, and resolved `/affiliate/` independently.
- `/src/utils/routeSeo.ts` — Skipped `registerPageSeoOverrides` on `/affiliate` paths and added `applyAffiliateSeo()` (`noindex, nofollow`, strips canonical/hreflang/og:url/image tags).
- `/src/App.tsx` — Lazy-loaded `AffiliateDashboardPage`, suppressed `useVisitorTelemetry` and blog-post auto-sync on `/affiliate/`, applied `applyAffiliateSeo()`, and rendered the dedicated `/affiliate/` route shell mirroring `/69admin/`.
- `/server.ts` — Added `AFFILIATE_ROUTE_PATH = '/affiliate/'`, `isAffiliateEntryRoute()`, dev middleware `X-Robots-Tag: noindex, nofollow` + `Cache-Control: no-store`, and production `dist/affiliate/index.html` serving with `noindex, nofollow` + `no-store`.
- `/vite.config.ts` — Added `buildAffiliatePrerenderHtml()` and emitted dedicated `dist/affiliate/index.html` without canonical, hreflang, `og:url`, or `/wpc-clarity.js`.

---

## 3. Verification Results

| Check | Result |
|---|---|
| `npx tsx src/features/affiliate/__tests__/affiliate.test.ts` | **PASS** — `20 passed, 0 failed` |
| `npx tsx src/features/affiliate/__tests__/dashboard.test.ts` | **PASS** — `11 passed, 0 failed` |
| `compile_applet` (Vite production build) | **PASS** |
| `lint_applet` (`tsc --noEmit`) | **PASS** |
| `node scripts/verify-build-artifacts.mjs` | **PASS** — `31` routes, preserved `noindex` `dist/404.html`, `31`-URL sitemap parity, zero staging/internal leaks |
| `dist/affiliate/index.html` inspection | **PASS** — exists, `noindex, nofollow` = `true`, `canonical` = `false`, `hreflang` = `false`, `og:url` = `false`, `wpc-clarity` = `false` |
| SEO / CMS isolation (`sitemap.xml`, `rss.xml`, `llms.txt`, `llms-full.txt`, `/api/cms/public`) | **PASS** — zero `/affiliate` mentions or leakage |
| Live local dev HTTP checks (`restart_dev_server` + `curl`) | **PASS** — `/affiliate/` returns `200` + `X-Robots-Tag: noindex, nofollow`; `/` returns `200`; `/69admin/` returns `200` + `X-Robots-Tag: noindex, nofollow` *(Note: Vite dev middleware sets `Cache-Control: no-cache`; production `server.ts` serves `Cache-Control: no-store`.)* |

---

## 4. Design & Behavioural Notes

- **Referral `paid` status filter:** In `20261224000100_affiliate_foundation.sql`, `affiliate_referrals.status` is `draft | pending | approved | rejected` because payout settlement is tracked at the account currency balance level in `affiliate_payout_requests`. `filterReferrals(..., status: 'paid', payouts)` conservatively shows `approved` referrals belonging to markets that have completed `paid` payouts.
- **No fabricated metrics or mock auth:** Without `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY`, `/affiliate/` renders `AffiliateUnconfiguredNotice` with exact activation steps instead of mocking login or showing sample earnings.
- **Security invariants verified statically:** Zero `SERVICE_ROLE_KEY` / `import.meta.env.*SERVICE_ROLE` references in browser code, zero direct client-side balance mutation, `preferredCode: null` (server-side code generation), `submitAsPending: false` (draft-only deal submission), and in-flight ref locks on both referral and payout submissions.

---

## 5. Honest Remaining Limitations & Required Activation Steps

1. **No live Supabase credentials in this environment:** `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are not configured in the container, and `psql` / `supabase` CLI / `docker` are not installed. Live Supabase Auth sign-in/sign-up, onboarding, real PostgreSQL RPC calls, and 2-account RLS isolation testing could **not** be executed here.
2. **CSP `connect-src` note for live Supabase activation:** In `server.ts`, the current dev/server CSP `connect-src` does not yet include `https://*.supabase.co`. When connecting a live Supabase project, add your Supabase project origin (and `wss://<project>.supabase.co` if realtime is enabled) to `connect-src` in `server.ts`.
3. **Activation steps for the owner:**
   1. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (public anon key only; never `service_role`) to `.env`.
   2. Apply `/supabase/migrations/20261224000100_affiliate_foundation.sql`, `20261224000200_affiliate_commission_and_rpcs.sql`, and `20261224000300_affiliate_rls_policies.sql` in order on your Supabase PostgreSQL instance.
   3. Allow your Supabase project URL in Express CSP `connect-src` if serving `/affiliate/` through `server.ts`.
   4. Run `/supabase/tests/affiliate_foundation_test.sql` and test `/affiliate/` with two separate authenticated partner accounts to verify live RLS isolation, draft submission, tier switching, and payout RPC handling.
