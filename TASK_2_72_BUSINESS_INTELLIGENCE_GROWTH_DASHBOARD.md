# WPCP-P2.72-V01 — Business Intelligence, Conversion Analytics & Growth Dashboard

**Task ID:** `WPCP-P2.72-V01`  
**Stage:** Stage 2 — Design & Development (`LOCAL IMPLEMENTATION ONLY`)  
**Status:** **`COMPLETED LOCALLY`**  
**Date:** 2026-12-26  
**Governance Lock:** Preserves `Tasks 1.1–2.71` and `Decisions #1–#75` verbatim. No `Decision #76` created. `VER-17` remains strictly `ON HOLD`. Stage 3 remains `NOT READY / NOT AUTHORISED`.  
**Next Valid Task ID:** **`WPCP-P2.73-V01`**

---

## 1. Objective & Architecture Reuse

Extended the existing `/69admin/` Business Intelligence workspace (`AdminBusinessIntelligenceTab.tsx` and `server/advisor/businessIntelligenceEngine.ts`) with a genuine, data-driven, privacy-safe **Growth & Conversion Analytics** dashboard rather than creating a duplicate CRM or separate analytics store.

- Reused existing `/69admin/` password-only Express session authentication (`requireAdminPasswordSession`).
- Surfaced **Business Intelligence** as a top-level sidebar tab (`bi`) in `/69admin/` while keeping the nested `AI Advisor → BI` view functional and backed by the same handlers.
- Kept all data strictly grounded in existing stores (CRM leads, consultation appointments, CareBot enquiries, first-party visitor telemetry, and Google Search Console state). Zero fabricated metrics, revenue figures, Search Console clicks, or customer registration counts.
- Zero retired referral-programme tracking or terminology reintroduced.

---

## 2. Files Created & Modified

### Created
- `/server/advisor/growthAnalyticsEngine.ts` — pure, unit-testable, zero-PII aggregation engine (`classifyGrowthChannel`, `normalizeServiceBucket`, `buildGrowthAnalytics`, `serializeGrowthAnalyticsToCsv`).
- `/server/advisor/__tests__/growthAnalytics.test.ts` — 10 assertion groups covering attribution classification, service bucketing, deduplication, status separation, explicit linkage (no fuzzy matching), period comparison gating, invalid date rejection, funnel scoping, insights structure, formula-safe zero-PII CSV export, and retired-term exclusion.
- `/src/components/admin/BiGrowthCharts.tsx` — zero-dependency accessible inline SVG and CSS visualisations strictly using WPCarePoint brand colors (`#003b4f`, `#00749c`, `#00b2d4`, `#f7f9fa`, `#2e2e2e`, `#6c757d`): horizontal bar chart, daily/weekly trend chart with collapsible data table, and conversion funnel.
- `/src/components/admin/AdminGrowthAnalyticsView.tsx` — complete Growth & Conversion Analytics view with date presets, refresh, filtered CSV export, 8 Executive KPI cards, trend chart, acquisition source & service demand charts, paginated UTM campaign table, consultation analytics, CareBot performance, customer conversion & provider status, conversion funnel, evidence-based insights, and data scope/limitations panel.
- `/TASK_2_72_BUSINESS_INTELLIGENCE_GROWTH_DASHBOARD.md` — this completion report.

### Modified
- `/server/carebot/knowledgeSync.ts` — exported non-mutating `getCareBotLeadsForBi()`.
- `/src/types/aiAdvisor.ts` — added `'growth_analytics'` report category, `'today'` period preset, and full `BiGrowthAnalyticsPayload` type suite.
- `/server/advisor/businessIntelligenceEngine.ts` — added `'today'` (`Today (UTC)`) date window support and `'growth_analytics'` report category integration.
- `/server/advisor/aiAdvisorEngine.ts` — exported `getGrowthAnalyticsReport()` and `exportGrowthAnalyticsCsv()`.
- `/server.ts` — registered `GET /api/admin/advisor/bi/growth?period=...&startDate=...&endDate=...&format=json|csv` protected by `requireAdminPasswordSession`, with `Cache-Control: no-store`, `X-Content-Type-Options: nosniff`, strict preset/format validation, and sanitized CSV download filenames.
- `/src/lib/adminService.ts` — added `fetchGrowthAnalytics()` and `downloadGrowthAnalyticsCsv()`.
- `/src/components/admin/AdminBusinessIntelligenceTab.tsx` — added `'growth'` sub-tab (default when growth handlers are supplied), `'today'` period option, `'growth_analytics'` report option, and rendered `<AdminGrowthAnalyticsView />`.
- `/src/components/admin/AdminAiAdvisorPanel.tsx` — accepted and forwarded optional `onFetchGrowthAnalytics` and `onExportGrowthAnalyticsCsv` props.
- `/src/components/admin/AdminDashboard.tsx` — added top-level `bi` (`Business Intelligence`) sidebar navigation item and wired the unified view using the shared advisor snapshot/refresh flow.
- `/PROJECT_STATUS.md` & `/PROMPT_REGISTER.md` — recorded `WPCP-P2.72-V01` completion while preserving all prior history verbatim.

---

## 3. Data Sources, KPI Formulas & Methodology

### Existing Data Sources
| Source | Local Store | Scope / Limits |
|---|---|---|
| CRM Leads | Express advisor/workspace store | Date-filtered by `createdAt`; PII stripped before response/export |
| Consultation Bookings | Express booking store | Date-filtered by `createdAt`; statuses: `confirmed`, `rescheduled`, `completed`, `cancelled` (no separate unconfirmed requested state) |
| CareBot Enquiries | `server/carebot/.cache/knowledge-index.json` | Date-filtered by `receivedAt`; retains up to **40** most recent records |
| Visitor Telemetry | `server/.cache/visitor-telemetry.json` | Cumulative lifetime counters only (`totalViews`, `totalCtaClicks`, `totalConversions`) — no daily buckets |
| Google Search Console | Advisor GSC state | Shown as `not_configured` until connected with credentials |
| Supabase Customer Profiles | Not configured server-side | Reported truthfully as `null` / `Unavailable` |
| Billing / Verified Revenue | Not connected | Reported truthfully as `null` / `Unavailable` |

### Core Formulas & Safeguards
- **Unique Enquiries (Deduplicated):** `CRM leads + CareBot enquiries + non-cancelled consultation bookings NOT linked to a CRM lead via convertedLeadId`. Converted consultations are counted once.
- **Acquisition Classification:** Missing/empty attribution always maps to `Unknown / Not Recorded` (never Organic Search). Paid Campaigns, Social Media, and Email Campaigns classify strictly from explicit UTM parameters.
- **Customer Conversion Linkage:** Uses explicit `convertedLeadId` or explicit CRM `source`/`utmSource === 'carebot'` only — zero fuzzy matching by email or name.
- **Period Comparisons:** Supported for `Today`, `Last 7 Days`, `Last 30 Days`, `Last 90 Days`, and `Custom Range`. Comparisons show deltas **only** when the previous equivalent period contains real records; `All Records` disables comparison.
- **Insights Methodology:** Deterministic rule-based insights strictly separating **Observed Fact**, **Interpretation**, and **Recommended Action** — zero LLM calls required.

---

## 4. Database Changes

**None.** Zero Supabase or SQL schema migrations created or executed. Migration `20261225000900_decommission_affiliate_programme.sql` remains pending separate live execution with owner Supabase credentials.

---

## 5. Security & Privacy Verification

- **Authentication:** `GET /api/admin/advisor/bi/growth` (both JSON and CSV formats) verified returning **`HTTP 401`** without a valid `/69admin/` password session, with `Cache-Control: no-store`.
- **Input Validation:** Strict allowlist validation on `period` (`today`, `7d`, `30d`, `90d`, `all`, `custom`), `format` (`json`, `csv`), and custom date ranges (rejects invalid/inverted ranges).
- **Zero-PII Responses & Exports:** Unit tests verify names, emails, company names, URLs, and notes are absent from both JSON payloads and CSV exports.
- **CSV Safety:** Formula-leading characters (`=`, `+`, `-`, `@`, etc.) neutralized via `escapeCsvCell`; download filenames sanitized against header injection; `X-Content-Type-Options: nosniff` applied.
- **Safe Rendering & Secret Hygiene:** Pure React JSX and inline SVG rendering (no raw HTML injection); targeted secret scan reported **`0` matches** across all new/modified BI files.

---

## 6. Verification Results

| Check | Result |
|---|---|
| `npx tsx server/advisor/__tests__/growthAnalytics.test.ts` | **PASS** (10/10 assertion groups) |
| `npx tsx src/lib/__tests__/conversion.test.ts` | **PASS** (11/11) |
| `npx tsx src/features/account/__tests__/account.test.ts` | **PASS** (10/10, zero retired programme references) |
| `compile_applet` | **PASS** |
| `lint_applet` (`tsc --noEmit`) | **PASS** (0 errors) |
| `npm run build && node scripts/verify-build-artifacts.mjs` | **PASS** (31 routes, `dist/404.html`, `dist/.htaccess`, 31-URL sitemap parity) |
| Live auth gate (`GET /api/admin/advisor/bi/growth?period=30d` & `format=csv`) | **PASS** (`401`, `Cache-Control: no-store`) |
| Live route checks (31 canonical + `/69admin/`, `/login/`, `/account/`) | **PASS** (`34/34` HTTP `200`) |
| Live negative routes (`/affiliate/`, `/account/affiliate/`, `/nonexistent-test-404/`) | **PASS** (`3/3` HTTP `404`) |
| Sitemap parity (`public/sitemap.xml == dist/sitemap.xml`) | **PASS** (`31` URLs) |
| Secret scan on BI files | **PASS** (`0` hits) |

---

## 7. Known Limitations & Outstanding Items

- **External Providers Not Connected:** Google Search Console, server-side Supabase customer profile counts, and billing/revenue tracking remain unconfigured and display honestly as `Unavailable` / `Not configured`.
- **Telemetry Granularity:** Visitor telemetry tracks cumulative lifetime counts only (no daily historical buckets), clearly flagged in the Conversion Funnel scope labels.
- **CareBot Retention Cap:** CareBot stores up to 40 recent enquiries locally.
- **Live Browser QA Pending:** Automated headless browser visual verification remains unavailable in this environment (`NO_BROWSER_BIN`). Manual visual inspection of `/69admin/` Business Intelligence tabs on desktop and mobile is recommended.
- **Pending Live Database Migration:** Supabase `20261225000900_decommission_affiliate_programme.sql` remains pending separate execution.
- **Stage 3 Blockers Unchanged:** `VER-04`–`VER-06` (legal/GDPR/ICO), `VER-18` (Hostinger/DNS/deployment), and `VER-17` (`ON HOLD`).
