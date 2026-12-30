# WPCP-P2.88-V01: Intelligent Project Enquiry, Service Matching & Lead Conversion Experience

**Task ID:** `WPCP-P2.88-V01`  
**Stage:** Stage 2 Only (Local implementation and verification — Stage 3 remains `NOT READY / NOT AUTHORISED`)  
**Governance:** `Tasks 1.1–2.87` and `Decisions #1–#75` preserved verbatim. **No `Decision #76` created.** `VER-17` strictly `ON HOLD`. `/contact/` remains email-only (`Decision #54`). No Firebase, Firestore, Google Auth, DNS, MX/SPF/DKIM/DMARC, or production deployment changes introduced.

## Summary of Implementation

### 1. Shared Smart Service Matcher & Deterministic CareBot Fallback
- Created `/src/lib/serviceMatcher.ts` (pure TypeScript shared across frontend and Express backend):
  - Defines **11 project requirement categories**: Website Design & Development, WordPress Development, eCommerce / WooCommerce, Custom Software / Web Application, React / JavaScript / Full-Stack Development, Shopify / CMS / Platform Development, AI Solutions & Workflow Automation, Booking & Appointment Systems, Website Redesign / Modernisation, Maintenance / Support / Security, and Other Digital Project.
  - Maps selected categories and free-text requirements strictly to the **18 real canonical dedicated service routes** (plus `/technology-solutions/` and `/portfolio/`), valid `BOOKING_SERVICE_OPTIONS`, factual "why relevant" summaries, suitable platform options, and `buildProjectEnquiryHref()` with path validation.
  - Provides `buildCareBotFallbackReply()` so CareBot responds helpfully in standby mode with grounded service recommendations, clarifying questions, zero fabricated pricing/projects/testimonials/SLAs, strict refusal of restricted queries, and direct escalation to `/book-appointment/?mode=enquiry&...`.

### 2. Dual-Mode Guided Project Enquiry Flow (Preserving 40 Canonical Routes)
- Created `/src/components/booking/ProjectEnquiryPanel.tsx` and integrated it directly inside `/src/components/booking/BookAppointmentPageView.tsx` as a dual-mode switcher (`Start Project Brief & Service Matcher` ↔ `Book a UK Consultation Slot`):
  - **Step 1:** Choose 1+ project requirements + free-text goals with live Smart Service Matcher cards.
  - **Step 2:** Optional context (primary service, preferred platform/technology, existing website URL, required functionality, timeframe, indicative budget, additional notes).
  - **Step 3:** Contact details (name, email, optional business/region), hidden honeypot spam trap, plain-English privacy usage note, and explicit consent checkbox.
  - On server confirmation (`201 ok: true`), displays reference (`WPC-ENQ-...`), honest notification status note (never falsely claiming an email was sent), matched services, and a **Continue to UK Consultation Booking** handoff carrying context and `linkedEnquiryRef` directly into the calendar so no duplicate leads are created.
- Canonical URL remains strictly `https://wpcarepoint.co.uk/book-appointment/`. **40 canonical routes and 40-URL sitemap parity preserved.**

### 3. Contextual CTAs Across Service, Technology & CareBot Journeys
- Updated `ServicePageHero.tsx`, `ServiceSections.tsx`, `ServiceTechnologyOptionsSection.tsx`, and `TechnologySolutionsPageView.tsx` to pass originating `source`, `service`, `track`, and `technology` context into `/book-appointment/?mode=enquiry&...` across all 18 service pages and Technology Solutions.
- Updated `CareBotMessage.tsx` to forward `sourcePage` with CareBot leads and route the handover button directly to the Project Brief flow (preserving direct email access to `wpcarepoint@gmail.com`).

### 4. Backend Lead Intake, Dedupe, Booking Linkage & Admin Upgrade
- Extended `/src/lib/adminTypes.ts`:
  - Added backward-compatible `LeadStatus` values: `in_review`, `awaiting_response`, `consultation_requested`, `converted`, `closed` (preserving `new`, `qualified`, `proposal`, `won`, `archived`).
  - Added `project_enquiry` and `carebot` to `LEAD_SOURCE_CATEGORIES`.
  - Added optional structured enquiry fields on `ClientLeadDoc` (`enquiryRef`, `enquiryChannel`, `region`, `projectCategories`, `platformPreference`, `existingWebsiteUrl`, `objectives`, `requiredFunctionality`, `timeframe`, `additionalInfo`, `sourcePage`, `recommendedServices`, `linkedBookingRef`, `notificationStatus`, `enquiryConsentAt`) and `EnquiryNotificationConfigStatus`.
- Extended `/server/admin/workspaceStore.ts`:
  - Preserved all structured enquiry fields on admin edits inside `saveServerClientLead()`.
  - Added `submitPublicProjectEnquiry()` with required validation, email validation, `http/https` URL validation, honeypot rejection, rolling 15-minute duplicate-fingerprint guard (`409`), automatic service matching, privacy-safe first-touch attribution, and honest notification config recording (`not_configured` while `VER-17` is on hold).
  - Updated `createPublicServerBooking()` to link `linkedEnquiryRef` onto the existing enquiry record (`linkedBookingRef`, status advanced to `consultation_requested`) without creating duplicate leads.
  - Added `resolveEnquiryNotificationConfig()`, `getAdminEnquiryNotificationStatus()`, and `listServerLeadsForExport()`.
- Updated `/server.ts`:
  - `POST /api/public/project-enquiries` (rate-limited, `Cache-Control: no-store`, structured `400`/`409`/`429`/`500` responses without leaking internal details).
  - `GET /api/admin/leads/notification-status` (401-gated, `no-store`).
  - `GET /api/admin/leads/export?format=csv|json` (401-gated, `no-store`, formula-safe CSV escaping).
- Updated `/server/carebot/ragService.ts` and `/server/carebot/routes.ts`:
  - Fixed system prompt to reference `/book-appointment/`, `/services/`, `/technology-solutions/`, `/portfolio/`, and email-only `/contact/` (banning fabricated claims and comparative negative WordPress phrasing).
  - Standby/error fallback returns `200` with deterministic grounded service matching from `buildCareBotFallbackReply()`.
  - `POST /api/carebot/lead` now persists full enquiry details into `workspaceStore.ts` via `submitPublicProjectEnquiry(..., 'carebot')` while preserving `recordCareBotLead()` telemetry.
- Updated `/src/lib/adminService.ts`, `/src/components/admin/AdminLeadsTab.tsx`, and `/src/components/admin/AdminDashboard.tsx`:
  - Honest notification status banner (`VER-17: ON HOLD`), server-backed **Export CSV** and **JSON** buttons, extended search across brief fields/references, and full structured brief details inside the lead inspector modal.

## Security & Privacy Safeguards Verified
- Server-side validation on required fields, email format, `http/https` URLs, explicit consent, and honeypot anti-spam trap.
- Rate limiting and rolling 15-minute duplicate-submission prevention (`409`) on public enquiry intake.
- Strict `401` bearer-session gating and `Cache-Control: no-store` on admin lead export and notification-status endpoints.
- Formula-injection escaping (`=`, `+`, `-`, `@`, tab, CR) on CSV exports; zero raw HTML injection (`dangerouslySetInnerHTML`); zero `contact@wpcarepoint.co.uk` leaks; zero internal error traces returned to visitors.
- First-touch attribution stays privacy-safe (no cookies, no `?ref=` tracking, internal/admin routes excluded).

## Verification Results
- `compile_applet` (`npm run build`): **PASS**
- `lint_applet` (`tsc --noEmit`): **PASS**
- `node scripts/verify-build-artifacts.mjs`: **PASS** (`40` routes, preserved `noindex` `dist/404.html`, safe `dist/.htaccess`, `40`-URL sitemap parity, zero staging/internal leaks)
- `node --import tsx --test --test-concurrency=1 src/lib/__tests__/*.test.ts`: **36/36 PASS** (`projectEnquiryP288.test.ts` **7/7 PASS**)
- `node --import tsx --test --test-concurrency=1 server/admin/__tests__/*.test.ts`: **15/18 PASS** (exact 3 pre-existing failures solely because ephemeral `server/.cache/` holds `0` seeded P2.79 blog drafts; zero regressions)
- Live HTTP smoke checks (post-restart on port 3000):
  - `200`: `/`, `/book-appointment/`, `/contact/`, `/services/`, `/technology-solutions/`, `/portfolio/`, `/api/carebot/status`, `POST /api/carebot/chat` (standby service-matching reply)
  - `400`: `POST /api/public/project-enquiries` (invalid/missing consent)
  - `401`: `GET /api/admin/leads/notification-status`, `GET /api/admin/leads/export`, `POST /api/admin/leads`
  - `404`: `/does-not-exist-p288/`
- Real-browser visual QA: **Blocked in container (`NO_BROWSER_BIN`)**.

## Honest Limitations & Next Steps
- **Outbound email notifications:** Not configured in this environment (`VER-17` remains `ON HOLD`). Enquiries are stored inside the workspace and clearly flagged in `/69admin/` and on confirmation receipts so no visitor is falsely told an email was sent.
- **Persistence:** Enquiries and bookings currently use local server cache (`server/.cache/admin-workspace.json`) in Stage 2 development. Configure durable database storage before production launch.
- **Browser QA:** Manual visual check across desktop/mobile recommended once previewed in a real browser.
- **Next valid Task ID:** `WPCP-P2.89-V01`.
