# WPCP-P2.65-V01 — Affiliate Admin Management, Referral Approval & Financial Operations

**Project:** WPCarePoint.co.uk Rebuild & Reopening  
**Stage:** Stage 2 — Design & Development (Local Repository Only)  
**Task ID:** `WPCP-P2.65-V01`  
**Status:** `COMPLETED LOCALLY` *(Live Supabase Auth, migration execution, and runtime RLS verification pending owner-configured Supabase project credentials)*  
**Production Deployment:** `NOT AUTHORISED`  
**Governance:** `Tasks 1.1–2.64` and `Decisions #1–#75` preserved verbatim. **No `Decision #76` created.** `VER-17` strictly **`ON HOLD`**. Stage 3 strictly **`NOT READY / NOT AUTHORISED`**. Next valid Task ID: **`WPCP-P2.66-V01`**.

---

## 1. Deliverables & Modified Files

### Database Migrations & SQL Verification
- **`/supabase/migrations/20261224000400_affiliate_admin_operations.sql`** *(new, backwards-compatible)* — Extends Task 2.63 PostgreSQL RPCs with strict admin guards (`public.affiliate_is_admin()`), `SET search_path = public, pg_temp`, row locks, and immutable audit logging.
- **`/supabase/tests/affiliate_admin_operations_test.sql`** *(new)* — Rollback-safe `BEGIN; ... ROLLBACK;` live SQL verification script for admin operations.

### Shared Admin Logic, Types, Service & Hook
- **`/src/features/affiliate/types.ts`** *(updated)* — Added `referral_attribution_seconds` & `change_reason` on `UpdateAffiliateSettingsPatch`, plus `AffiliateAdminDirectoryRow`, `AdminSetActiveStatusInput`, `AdminCreateManualReferralInput`, and `AdminRejectPayoutInput`.
- **`/src/features/affiliate/affiliateService.ts`** *(updated)* — Added `checkIsAdmin()`, `adminListAffiliates()`, `adminGetAllReferrals()`, `adminGetAllPayoutRequests()`, `adminGetAllLedgerEntries()`, `adminGetAllClicks()`, `adminSetAffiliateActiveStatus()`, `adminCreateManualReferral()`, and `adminRejectPayout()`; raised `adminGetAuditLogs` default/cap (`200` / `500`).
- **`/src/features/affiliate/adminHelpers.ts`** *(new)* — Pure `BigInt`-safe helpers reusing Task 2.63/2.64 math & validation (`canTransitionPayout`, `enrichAffiliateDirectoryRows`, `computeAdminKpiSummary`, `filterAdminAffiliates`, `filterAdminReferrals`, `detectDuplicateReferralWarnings`, `filterAdminPayouts`, `buildFinancialActivityRows`, `filterFinancialActivity`, `neutralizeCsvCell`, `buildAdminFinancialCsv`, `validateAffiliateSettingsDraft`, `validateManualReferralDraft`).
- **`/src/features/affiliate/useAffiliateAdmin.ts`** *(new)* — Isolated double-layer admin hook verifying `affiliateService.checkIsAdmin()` **before** loading any admin table/RPC, enforcing in-flight duplicate-submission ref locks (`mutationLockRef`), and exposing clean auth states (`unconfigured`, `loading`, `unauthenticated`, `forbidden`, `ready`, `error`).

### Affiliate Admin UI & `/69admin` Integration
- **`/src/features/affiliate/components/admin/AdminAffiliateAuthGates.tsx`** *(new)* — Honest unconfigured notice (zero fake data; documents exact CSP `connect-src` requirement without weakening CSP), Supabase email/password login gate, and non-admin forbidden screen.
- **`/src/features/affiliate/components/admin/AdminAffiliateDirectory.tsx`** *(new)* — Search/filter/paginated partner directory (name, email, code, ID, market, country, tier, active/suspended, date range), detail drawer with rolling 30/60/90 metrics & history, `role="alertdialog"` suspend/activate confirmation modal, and floor-protected tier/rate override editor.
- **`/src/features/affiliate/components/admin/AdminAffiliateReferrals.tsx`** *(new)* — Referral review & approval queue with duplicate/shared-proof-URL warnings, editable final confirmed project amount (mandatory reason enforced when amount differs from declared value), read-only commission preview labelled *"Authoritative calculation runs in DB transaction on approval"*, rejection modal, and manual referral creation (`draft` or `pending` only).
- **`/src/features/affiliate/components/admin/AdminAffiliatePayouts.tsx`** *(new)* — Withdrawal queue with redacted destination strings (least-privilege Reveal toggle in detail modal only), strict state machine enforcement, Approve (no debit), Mark Paid (mandatory payment/transaction reference + confirmation), and Reject/Cancel (mandatory reason + zero debit).
- **`/src/features/affiliate/components/admin/AdminAffiliateSettings.tsx`** *(new)* — Separate BDT/USD thresholds, Starter/Rising/Pro/Elite rates (10/15/20/25%), rolling windows (30/60/90 days), permanent lifetime floors (50→15%, 80→20%), minimum withdrawals (BDT 1,000 / USD 50), attribution duration, locked structural country exclusions panel (`BDT=BD`, `USD` excludes `BD/IN/PK`), strict validation, mandatory change reason, and confirmation modal.
- **`/src/features/affiliate/components/admin/AdminAffiliateAudit.tsx`** *(new)* — Unified immutable ledger + admin audit log viewer with multi-field filters, expandable `before_state`/`after_state` JSON diffs, and formula-injection-neutralized CSV export excluding payout PII.
- **`/src/features/affiliate/components/admin/AdminAffiliateTab.tsx`** *(new)* — Lazy-loaded workspace shell with KPI strip (exact `BigInt` sums isolated by currency), sub-navigation, Refresh/Sign Out controls, and inline toast/error banners.
- **`/src/components/admin/AdminDashboard.tsx`** *(surgical edit)* — Added lazy-loaded `'affiliates'` tab (`Handshake` icon under `Workspace`) inside `Suspense` without altering Express authentication or unrelated modules.

### Tests & Documentation
- **`/src/features/affiliate/__tests__/admin.test.ts`** *(new)* — 9 comprehensive unit and static security tests.
- **`/TASK_2_65_AFFILIATE_ADMIN_MANAGEMENT_AND_FINANCIAL_OPERATIONS.md`** *(new)* — This completion report.
- **`/PROJECT_STATUS.md`** & **`/PROMPT_REGISTER.md`** *(updated)* — Preserved `Tasks 1.1–2.64` and `Decisions #1–#75` verbatim.

---

## 2. Authentication & Authorisation Model

The Affiliate Administration workspace enforces **two independent security layers**:

1. **Layer 1 — Existing Express `/69admin` Session (Unchanged):** Protects the entire `/69admin` shell using the existing password-only Express authentication and local workspace store. Zero changes were made to Express auth, cookie handling, or unrelated admin tabs.
2. **Layer 2 — Independent Supabase Auth + Server-Side Privilege Check:** Inside the lazy-loaded `AdminAffiliateTab`, administrators sign in via Supabase Auth. Before querying any directory, referral, payout, ledger, or audit endpoint, `useAffiliateAdmin.ts` invokes `public.affiliate_is_admin()`. Standard affiliate accounts receive an immediate `forbidden` state with a Sign Out control and zero administrative data fetched.

No `service_role` key is ever bundled, requested, or referenced in browser code. When `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` are absent, the UI displays an honest setup notice with zero mock data or placeholder login success.

---

## 3. Database Migrations & RPCs Reused / Added

### Reused from Task 2.63 (`000100`–`000300`)
- All 8 tables (`affiliate_settings`, `affiliate_admins`, `affiliates`, `affiliate_clicks`, `affiliate_referrals`, `affiliate_payout_requests`, `affiliate_balance_ledger`, `affiliate_admin_audit_logs`).
- Strict RLS policies (`FORCE ROW LEVEL SECURITY` on immutable ledger and audit logs; direct payout `INSERT` revoked).
- Existing RPCs: `affiliate_is_admin()`, `affiliate_admin_reject_referral(...)`, `affiliate_admin_approve_payout(...)`, `affiliate_admin_complete_payout(...)`, `affiliate_admin_set_tier_override(...)`.

### Added / Hardened in Migration `20261224000400_affiliate_admin_operations.sql`
1. `affiliate_admin_list_affiliates()` — Admin-only directory join returning safe `auth.users.email` (zero password hashes, tokens, or secrets).
2. `affiliate_admin_set_active_status(p_affiliate_id, p_is_active, p_reason)` — Row-locked activation/suspension with mandatory reason and immutable audit entry.
3. `affiliate_admin_create_manual_referral(...)` — Strictly forces initial status `draft` or `pending` (never auto-approves), validates market/country rules, and logs audit reason.
4. `affiliate_admin_reject_payout(p_payout_id, p_reason, p_target_status)` — Transitions `requested | approved -> rejected | cancelled` with zero wallet debit and mandatory audit reason.
5. Enhanced `affiliate_admin_approve_referral(...)` — Requires `p_admin_note` (≥3 chars) whenever `confirmed_project_amount <> project_amount`; records `declared_project_amount` and `amount_edited` in the immutable audit log.
6. Enhanced `affiliate_admin_update_settings(p_patch)` — Backwards-compatible 1-arg signature adding `referral_attribution_seconds` and optional audited `change_reason`.

---

## 4. Referral & Payout State Transitions

- **Referrals:** `draft` / `pending` → `approved` (transactional DB commission calculation, lifetime floor check, locked rate snapshot, atomic immutable ledger credit, audit log) **OR** `rejected` (mandatory reason, zero credit). Manual admin-created referrals start strictly as `draft` or `pending`. Finalised (`approved` / `rejected`) referrals are read-only.
- **Payouts:** Strict state machine enforced in both UI (`canTransitionPayout`) and PostgreSQL RPCs:
  - `requested` → `approved` (zero wallet debit), `rejected`, or `cancelled` (mandatory reason, zero debit).
  - `approved` → `paid` (mandatory payment/transaction reference, atomic wallet debit + immutable ledger entry), `rejected`, or `cancelled` (mandatory reason, zero debit).
  - `paid`, `rejected`, and `cancelled` are **terminal** states.

---

## 5. Financial Integrity & Audit Protections

- **Exact Decimal / `BigInt` Arithmetic:** All KPI summaries, currency totals, validation, and preview calculations strictly use Task 2.63 `BigInt` minor-unit math (`0` floating-point math; BDT and USD never mixed).
- **Authoritative Server Calculation:** React never computes or writes final wallet balances, commissions, or ledger entries.
- **Immutable History:** Approved commissions, locked tier/rate snapshots, ledger entries, and paid payouts cannot be rewritten by subsequent settings updates or tier overrides.
- **Redacted Payout PII:** Payout destinations are masked in directory and payout queue tables (`redactPayoutDestination`), optionally revealed only inside an individual payout processing modal for operational review, and permanently excluded from CSV exports.
- **Spreadsheet Formula Injection Protection:** `neutralizeCsvCell()` prefixes cells starting with `=`, `+`, `-`, `@`, `\t`, or `\r` with `'`, escapes quotes/newlines, and exports only filtered rows.
- **Duplicate/Suspicious Signal Flags:** `detectDuplicateReferralWarnings()` surfaces matching client names within a market and shared proof URLs during admin review.
- **XSS/Dialog Safety:** Safe React bindings only; zero `dangerouslySetInnerHTML`, zero `window.alert`/`confirm`/`open`, and `http(s)`-only proof links.

---

## 6. Programme Settings & Market Isolation Rules

- Separate BDT and USD rolling qualification thresholds (`30` / `60` / `90` days) and minimum withdrawals (`BDT 1,000.00`, `USD 50.00`).
- Configurable rates (`10%`, `15%`, `20%`, `25%`), rolling windows, lifetime floors (`50 → 15%`, `80 → 20%`), attribution duration (`86,400–7,776,000` seconds), and active toggle.
- **Locked Structural Exclusions (Read-Only in UI, DB-Enforced):**
  - `BDT` market accepts **`BD` only**.
  - `USD` market strictly excludes **`BD`, `IN`, and `PK`**.
- Every settings update requires a mandatory reason (≥3 chars), passes strict validation, shows an explicit confirmation warning that changes apply only to future approvals/withdrawals, and logs before/after state to `affiliate_admin_audit_logs`.

---

## 7. Verification & Test Evidence

| Check | Result |
|---|---|
| `affiliate.test.ts` (P2.63 foundation) | **20 / 20 PASS** |
| `dashboard.test.ts` (P2.64 partner dashboard) | **11 / 11 PASS** |
| `admin.test.ts` (P2.65 admin ops + static security) | **9 / 9 PASS** |
| SQL static check (`20261224000400` & test SQL) | **PASS** (12 balanced `$$`, 7 `SET search_path = public, pg_temp`, 0 float types, `BEGIN; ... ROLLBACK;` confirmed) |
| `compile_applet` | **PASS** (`Build succeeded`) |
| `lint_applet` (`tsc --noEmit`) | **PASS** (`0` errors) |
| `npm run build` + `verify-build-artifacts.mjs` | **PASS** (31 routes, preserved noindex `dist/404.html`, safe `dist/.htaccess`, 31-URL sitemap parity, zero staging/internal leaks; `AdminAffiliateTab` cleanly code-split at `21.81 kB` gzip) |
| `dist/` secret & mock data scan | **CLEAN** (zero `SERVICE_ROLE_KEY`, zero mock partner/referral records; single `sb_secret_` literal is inside `@supabase/supabase-js`'s own key-prefix format helper) |
| HTTP checks (`127.0.0.1:3000`) | `/` `200`, `/69admin/` `200`, `/affiliate/` `200`, `/api/cms/public` `200` (zero affiliate keys leaked); server CSP header unchanged (no speculative `*.supabase.co` wildcard) |

---

## 8. Live Supabase Blockers & Exact Activation Steps (Honest Disclosure)

Live Supabase Auth sign-in, PostgreSQL migration execution, and end-to-end 2-account RLS runtime tests **were NOT executed in this container** because no `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` credentials, `psql`, `supabase` CLI, or Docker daemon are present.

When authorised in a future step:
1. Apply migrations `20261224000100` through `20261224000400` in order to the target Supabase PostgreSQL project.
2. Execute `/supabase/tests/affiliate_foundation_test.sql` and `/supabase/tests/affiliate_admin_operations_test.sql` (both wrapped in `BEGIN; ... ROLLBACK;`).
3. Insert authorised admin Supabase Auth UUID(s) into `public.affiliate_admins`.
4. Supply `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (never the service-role key).
5. **CSP Update (Separate Authorised Change):** Add only the exact project origin `https://<your-project-ref>.supabase.co` (never a wildcard) to the `connect-src` directive in `/server.ts` and hosting headers. CSP was intentionally left untouched in Stage 2.

---

## 9. Rollback Instructions

### Application Rollback
1. Revert the surgical `'affiliates'` lines in `/src/components/admin/AdminDashboard.tsx`.
2. Remove `/src/features/affiliate/components/admin/`, `/src/features/affiliate/adminHelpers.ts`, `/src/features/affiliate/useAffiliateAdmin.ts`, and `/src/features/affiliate/__tests__/admin.test.ts`.
3. Revert the P2.65 additions in `/src/features/affiliate/types.ts` and `/src/features/affiliate/affiliateService.ts`.
4. Run `npm run lint && npm run build && node scripts/verify-build-artifacts.mjs`.

### Database Migration `20261224000400` Rollback (if ever applied to a live DB)
```sql
DROP FUNCTION IF EXISTS public.affiliate_admin_reject_payout(uuid, text, text);
DROP FUNCTION IF EXISTS public.affiliate_admin_create_manual_referral(uuid, text, text, text, numeric, text, text, text, text, text);
DROP FUNCTION IF EXISTS public.affiliate_admin_set_active_status(uuid, boolean, text);
DROP FUNCTION IF EXISTS public.affiliate_admin_list_affiliates();
-- Re-apply original affiliate_admin_approve_referral and affiliate_admin_update_settings
-- definitions from supabase/migrations/20261224000200_affiliate_commission_and_rpcs.sql.
```
No tables are dropped or altered by `20261224000400`, so rolling back restores Task 2.63/2.64 behavior without any data loss.
