# WPCP-P2.55-V01 — WordPress Care & Maintenance Operations Centre, Website Health Monitoring & Service Delivery Management

**Project:** WPCarePoint.co.uk Rebuild & Reopening  
**Stage:** Stage 2 — Design & Development ONLY  
**Task ID:** `WPCP-P2.55-V01`  
**Status:** `COMPLETED LOCALLY` (Not deployed to production; Stage 3 remains `NOT READY / NOT AUTHORISED`)  
**Date:** `2026-12-19`  
**Next Valid Task ID:** `WPCP-P2.56-V01`

---

## 1. Sequence Verification & Governance

- Confirmed `WPCP-P2.55-V01` was the exact next valid registered task ID in `/PROJECT_STATUS.md`, `/PROMPT_REGISTER.md`, and `/TASK_2_54_UNIFIED_BUSINESS_INTELLIGENCE_EXECUTIVE_REPORTING_AND_PERFORMANCE_INSIGHTS.md`.
- Preserved `Tasks 1.1–2.54` and `Decisions #1–#75` verbatim.
- No `Decision #76` was created.
- `VER-17` remains strictly **`ON HOLD`**; `VER-04`–`VER-06` and `VER-18` remain **`BLOCKED`**.
- Zero DNS, MX, SPF, DKIM, DMARC, email, hosting, GitHub `main` push, or production deployment changes were made.
- Preserved `WPCP-P2.49`–`P2.54` password-only Express backend authentication and local JSON storage (zero Firebase Auth, Google login, Firestore, or alternative database added).

## 2. Summary of Delivered Capabilities (`/69admin` → `Care & Maintenance`)

All 8 operational sections are implemented inside the new dedicated responsive **`Care & Maintenance`** tab in `/69admin`:

1. **Operations Overview:** 12 live KPIs derived solely from stored records, statuses (`Healthy`, `Needs Attention`, `Maintenance Due`, `Critical`, `Monitoring Unavailable`, `Not Yet Checked`), filters by status, client, and priority, plus explicit monitoring, backup, and security honesty notices.
2. **Client & Website Registry:** Client and website CRUD with explicit client-website linking, email & strict public-URL validation, duplicate normalised URL detection (`HTTP 409`), search, archive/restore preserving full history, and audit log tracking.
3. **Website Health Monitoring:** Safe read-only HTTP/HTTPS availability, status code, response latency, redirect-chain (max 3 hops), basic HTML accessibility/WordPress fatal-error marker check, and TLS/SSL certificate validity & expiry inspection via `node:tls`. Unavailable checks are honestly classified and never reported as proof a website is offline.
4. **Maintenance Plan & Scheduler:** Configurable internal plan labels (explicitly not pricing commitments), default checklists, Daily/Weekly/Monthly/Custom/One-time/Manual schedules, automatic overdue detection, reschedule with rationale, and human-confirmed completion (zero auto-updates to client WordPress sites).
5. **Security & Backup Records:** Backup records enforce honest separation between `manual_record`, `provider_reported`, and `independently_verified` (blocking `"Verified"` unless `independently_verified` is supplied). Sensitive secrets, bearer tokens, private keys, and query-string credentials are automatically redacted. Security findings include severity levels (`Informational`–`Critical`) and the explicit notice that `"No recorded security issues"` does NOT mean `"Verified Secure"`.
6. **Incidents & Issue Management:** Incident types, statuses (`New` → `Investigating` → `Waiting` → `In Progress` → `Resolved` → `Closed`), severity/priority, duplicate warning without auto-merging, status history, internal/public timeline notes, and optional maintenance task linkage.
7. **Service Delivery Reports:** Website & Client scope, strict `internal` vs `client` audience separation (excluding internal notes, backup storage refs, secrets, and tokens from client-facing reports), 12 structured sections, period presets (`7d`/`30d`/`90d`/`all`/`custom`), print-friendly PDF view (`window.print()`), and formula-safe UTF-8 BOM CSV export.
8. **Maintenance Automation & AI Integration:** Overlap-protected internal reminder check detecting overdue tasks, unresolved incidents, stale health checks (>7 days / unchecked), expiring SSL certificates (≤21 days), missing independent backup verifications, and open security findings with duplicate-key prevention (zero auto-emails or WhatsApp). AI Maintenance Intelligence separates Verified Evidence from AI Interpretation and queues recommendations strictly as `pending` inside the existing AI Advisor approval workflow.

## 3. Business Intelligence Integration

- Added optional PII-free `careOperations` aggregate metrics to `/server/advisor/businessIntelligenceEngine.ts`, `/server/advisor/aiAdvisorEngine.ts`, `/src/types/aiAdvisor.ts`, and `/src/components/admin/AdminBusinessIntelligenceTab.tsx`.
- Aggregated Care counts surface inside the BI Overview card and Executive/Operational BI reports with **zero client names, emails, or internal notes**.

## 4. Files Created & Modified

### Created
- `/src/types/careOperations.ts`
- `/server/care/careOperationsStore.ts`
- `/server/care/websiteHealthMonitor.ts`
- `/src/lib/careOperationsService.ts`
- `/src/components/admin/AdminCareOperationsTab.tsx`
- `/TASK_2_55_WORDPRESS_CARE_MAINTENANCE_OPERATIONS_CENTRE.md`

### Modified
- `/src/types/aiAdvisor.ts`
- `/server/advisor/businessIntelligenceEngine.ts`
- `/server/advisor/aiAdvisorEngine.ts`
- `/server.ts`
- `/src/components/admin/AdminBusinessIntelligenceTab.tsx`
- `/src/components/admin/AdminDashboard.tsx`
- `/PROJECT_STATUS.md`
- `/PROMPT_REGISTER.md`

## 5. Verification Results

- **Build & Type Check:** `compile_applet` (`vite build && bun run verify:build`) succeeded; `lint_applet` (`tsc --noEmit`) exited `0`.
- **Live Security & Workflow Suite (`http://127.0.0.1:3000`, caches backed up and restored):**
  - `11/11` unauthenticated & `11/11` invalid-token requests returned `HTTP 401` across `/api/admin/care/*`.
  - Invalid email returned `HTTP 400`; secret strings (`password=...`, `Bearer ...`) were redacted cleanly.
  - All `7` unsafe URLs (`127.0.0.1`, `localhost`, `169.254.169.254`, `user:pass@`, `:8443`, `10.0.0.5`, `[::1]`) rejected with `HTTP 400` at registration time (reusing `validateAndNormalizeAuditUrl`).
  - Duplicate normalised URL returned `HTTP 409`.
  - Safe read-only health check executed on a registered domain; per-site rate limit returned `HTTP 429` on the 4th request within a minute; unknown site ID returned `HTTP 404`.
  - Overdue task detection verified; manual backup claiming `"Verified"` rejected with `HTTP 400`.
  - Duplicate incident triggered warning without auto-merging; timeline notes persisted.
  - Internal automation check created reminders on run 1 and skipped duplicates on run 2 (`newRemindersCreated: 0`).
  - Inverted custom report dates returned `HTTP 400`; 12-section client-facing report excluded all internal notes; CSV export started with raw UTF-8 BOM (`EF BB BF`) and neutralized formula-injection cells (`"'=CMD|..."`).
  - AI recommendation queueing created a strictly `pending` proposal in AI Advisor.
  - BI endpoint and Executive report included aggregated Care counts with zero client PII.
  - Public `/api/cms/public` and routes (`/`, `/services/`, `/blog/`, `/sitemap.xml`, `/rss.xml`) all returned `HTTP 200` with zero leaked care data; existing `/api/admin/advisor/conversion` and `/strategy` returned `HTTP 200`.
  - Website archive preserved full historical records.
- **Note on Browser QA:** Local headless Chromium (`NO_BROWSER_BIN`) is unavailable in this environment; all API, security, build, and type checks passed cleanly.
