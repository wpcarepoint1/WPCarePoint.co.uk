# Task 2.63 (`WPCP-P2.63-V01`): Affiliate Partner Programme — Secure Supabase Foundation & Commission Engine

**Date:** 2026-12-24  
**Stage:** Stage 2 — Design & Development ONLY (`Stage 3 remains NOT READY / NOT AUTHORISED`)  
**Task ID:** `WPCP-P2.63-V01`  
**Previous Completed Task:** `WPCP-P2.62-V01` (`/TASK_2_62_COMPLETE_AI_ADVISOR_DASHBOARD_UI_INTEGRATION_AND_OPERATIONS_CONTROL_CENTRE.md`)  
**Next Valid Task ID:** `WPCP-P2.64-V01`  
**Governance:** `Tasks 1.1–2.62` and `Decisions #1–#75` preserved verbatim. **No `Decision #76` created.** `VER-17` strictly `ON HOLD`.

---

## 1. Authority & Supabase Environment Validation

- **Task ID Conflict Check:** **PASSED** — Both `PROJECT_STATUS.md` and `PROMPT_REGISTER.md` listed `NEXT VALID TASK ID: WPCP-P2.63-V01`. No prior prompt or implementation was registered under `WPCP-P2.63-V01`.
- **Supabase Configuration Check:** Inspecting `/`, `package.json`, `.env.example`, and runtime binaries confirmed:
  - `@supabase/supabase-js` was not previously installed (installed in this task).
  - No live `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `SUPABASE_*` secrets, `supabase/` directory, `psql`, `postgres`, `supabase` CLI, or `docker` binary exist in this container.
  - Existing password-only Express backend authentication, bearer-token protection, local workspace storage, and public CMS endpoints were preserved completely untouched. No replacement Supabase project was created.
  - `.env.example` received blank placeholders only (`VITE_SUPABASE_URL=` and `VITE_SUPABASE_ANON_KEY=`), explicitly prohibiting `service_role` in browser/client code.

---

## 2. Deliverables Created

### A. Supabase PostgreSQL Migrations & Verification Script

1. **`/supabase/migrations/20261224000100_affiliate_foundation.sql`**
   - Created all 7 core tables plus the protected admin allowlist table:
     - `public.affiliate_admins` (server-managed admin allowlist)
     - `public.affiliate_settings` (idempotently seeded singleton configuration: BDT min `1000.00`, USD min `50.00`, rates `10%/15%/20%/25%`, windows `30/60/90` days, BDT thresholds `3/6/10`, USD thresholds `2/5/8`, lifetime floors `50 -> 15%` and `80 -> 20%`, attribution `2592000` seconds)
     - `public.affiliates`
     - `public.affiliate_clicks` (privacy-conscious: SHA-256 `user_agent_hash`, no raw IP or PII)
     - `public.affiliate_referrals`
     - `public.affiliate_payout_requests`
     - `public.affiliate_balance_ledger` (append-only / immutable with unique `idempotency_key`, `referral_id`, `payout_request_id`)
     - `public.affiliate_admin_audit_logs` (append-only / immutable)
   - Enforced exact `NUMERIC(14,2)` money and `NUMERIC(5,4)` commission rate columns (zero floating-point columns).
   - Added `public.affiliate_validate_market_country(market, country_code)` (`BDT` = `BD` only; `USD` = valid ISO 3166-1 alpha-2 excluding `BD`, `IN`, `PK`), `public.affiliate_is_admin()` (checks `affiliate_admins` allowlist or trusted `app_metadata`, never `user_metadata`), `updated_at` triggers, immutability triggers, and non-admin referral update guard trigger.

2. **`/supabase/migrations/20261224000200_affiliate_commission_and_rpcs.sql`**
   - Authoritative commission engine: `public.affiliate_calculate_commission(affiliate_id, project_amount, market, at)` using dynamic rolling `30/60/90`-day windows relative to `now()` (no calendar-month resets), approved-only counting, separate BDT/USD thresholds, permanent lifetime floors, unexpired admin overrides, `GREATEST(rolling, floor, override)`, and structured `next_milestone` output.
   - 11 transactional `SECURITY DEFINER` RPCs (all with `SET search_path = public, pg_temp`, strict `REVOKE ALL`, and minimal `GRANT EXECUTE`):
     - `affiliate_generate_referral_code`
     - `affiliate_create_profile`
     - `affiliate_record_click` (server-side code lookup only; `anon, authenticated` granted intentionally)
     - `affiliate_preview_commission`
     - `affiliate_submit_referral`
     - `affiliate_admin_approve_referral` (locks referral + affiliate, atomic credit, unique ledger idempotency key)
     - `affiliate_admin_reject_referral`
     - `affiliate_create_payout_request` (checks minimum & reserves pending/approved requests; no debit yet)
     - `affiliate_admin_approve_payout` (no debit yet)
     - `affiliate_admin_complete_payout` (locks payout + affiliate, verifies approved + balance, atomic debit, increments paid totals)
     - `affiliate_admin_update_settings`
     - `affiliate_admin_set_tier_override` (rejects override below earned lifetime floor)

3. **`/supabase/migrations/20261224000300_affiliate_rls_policies.sql`**
   - Enabled RLS on all 8 tables (`FORCE ROW LEVEL SECURITY` on `affiliate_admins`, `affiliate_balance_ledger`, `affiliate_admin_audit_logs`).
   - Owner-only read policies on affiliate/click/referral/payout/ledger tables; admin-only read on audit logs; zero direct client access to `affiliate_admins`.
   - Referral inserts/updates restricted to `draft`/`pending` without financial/approval columns; payout creation **hardened** by dropping direct `INSERT` policy and revoking `INSERT` so all payout requests pass strictly through `affiliate_create_payout_request` RPC (preventing bypass of minimum-withdrawal or unreserved-balance checks).
   - Zero direct client write policies on settings, affiliates, clicks, ledger, audit logs, payout requests, or admins.

4. **`/supabase/tests/affiliate_foundation_test.sql`**
   - Rollback-safe (`BEGIN; ... ROLLBACK;`) SQL verification script covering profile uniqueness, market/country checks, non-admin RPC rejection, admin approval + exactly-once credit, duplicate approval rejection, payout minimum & non-debit until paid completion, ledger immutability, and lifetime floor override protection.

### B. Isolated TypeScript Module (`/src/features/affiliate/`)

- `types.ts` — Shared row, status, commission, RPC, and input interfaces mirroring the SQL schema.
- `marketValidation.ts` — ISO 3166-1 alpha-2 format + `Intl.DisplayNames` validation, `EXCLUDED_USD_COUNTRIES` (`BD`, `IN`, `PK`), `validateMarketCountry`, and `inferMarketForCountry`.
- `currency.ts` — Exact `BigInt` scaled decimal/minor-unit math (half-away-from-zero rounding matching PostgreSQL `round(numeric, 2)`) and BDT/USD display formatting.
- `commissionEngine.ts` — `DEFAULT_AFFILIATE_SETTINGS` and `calculateAffiliateCommissionPreview` matching `public.affiliate_calculate_commission` rule-for-rule (every local output explicitly marked `is_preview_only: true`).
- `referralTracking.ts` — `?ref=CODE` extraction/normalisation, regex validation, 30-day `localStorage` + cookie (`Max-Age=2592000; SameSite=Lax; Path=/`, `; Secure` on HTTPS), expiry & malformed cleanup on every read, invalid-code non-overwrite protection, `attachReferralToPayload`, and SHA-256 `hashUserAgent`.
- `supabaseClient.ts` — Safe lazy client factory reading only `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (returns `null` when unconfigured; never throws at import time; zero `service_role` references).
- `affiliateService.ts` — `AffiliateServiceError`, strict runtime RPC response shape validators, and typed wrappers for all RPCs and RLS-scoped queries.
- `index.ts` — Clean barrel export.
- `__tests__/affiliate.test.ts` — Deterministic unit test suite (`node:assert/strict`).

---

## 3. Verification Results

| Check | Result | Notes |
|---|---|---|
| `npx tsx src/features/affiliate/__tests__/affiliate.test.ts` | **PASS** | `20 passed, 0 failed` (exact `BigInt` math, rounding, market/country exclusions, cross-month rolling 30/60/90 windows & drop-offs, approved-only counting, 49/50 & 79/80 lifetime floors, override boost/expiry/non-downgrade, 30-day tracking, cookie flags, expiry cleanup, invalid-code non-overwrite, SHA-256 UA hash, unconfigured client error, RPC response shape validators). |
| Static SQL & TS Security/Syntax Audit | **PASS** | Audited `4` SQL files and `9` TS files (`0` issues): balanced `$$` dollar quotes & parens, zero float types, every `SECURITY DEFINER` function sets `search_path = public, pg_temp`, RLS enabled on all `8` tables, no direct payout `INSERT` policy, zero `service_role` or hardcoded JWTs in executable TS. |
| `compile_applet` (Vite production build) | **PASS** | Build succeeded. |
| `lint_applet` (`tsc --noEmit`) | **PASS** | Zero TypeScript errors. |

---

## 4. Honest Limitations & Pending Live Supabase Verification

Because no Supabase project URL, anon key, service-role credentials, `psql`, `postgres`, `supabase` CLI, or `docker` runtime exist in this container:

- **Live PostgreSQL migration execution** (`20261224000100` → `20261224000200` → `20261224000300`) has **not** been run against a live database.
- **Two-account runtime RLS & transactional concurrency tests** (`supabase/tests/affiliate_foundation_test.sql`) must be executed in the owner's configured staging/local Supabase project once `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are supplied.
- **Phase 2 UI/Dashboard** is intentionally deferred; no decorative mockups or changes to existing `/69admin/`, Express auth, local workspace storage, or public CMS routes were made in this phase.
