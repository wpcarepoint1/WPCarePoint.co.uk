# Task 2.70 — Homepage Conversion Optimisation & Lead Generation Enhancement (`WPCP-P2.70-V01`)

**Task ID:** `WPCP-P2.70-V01`  
**Date:** `2026-12-25`  
**Stage:** Stage 2 — Design & Development *(Local implementation & verification only; `Stage 3` remains `NOT READY / NOT AUTHORISED`)*  
**Status:** **`COMPLETED LOCALLY`** *(Manual desktop/mobile visual verification still required — no automated Chromium binary is installed in this container; live Supabase affiliate decommission remains a separate pending operational item from `P2.69-V02`)*  
**Governance:** `Tasks 1.1–2.69-V02` and `Decisions #1–#75` preserved verbatim. **No `Decision #76` created.** `VER-17` remains strictly **`ON HOLD`** (`#72`).  
**Next Valid Task ID:** **`WPCP-P2.71-V01`**

---

## 1. Objective & Scope Integrity

Improved the visitor-to-enquiry, consultation booking, and CareBot scoping journey across WPCarePoint without altering the site's visual architecture, SEO structure, 31 canonical routes, security boundaries, or customer account model.

Preserved unchanged:
- All **31 canonical public routes**, `sitemap.xml` parity, canonical URLs, and existing SEO metadata.
- Centred modern homepage layout redesigned prior to `P2.70`.
- Email-only `/contact/` page (`Decision #54`) — zero contact form added.
- Password-only Express `/69admin/` authentication.
- Single-role (`customer`) `/login/` and `/account/` portal (`Overview` / `Profile` / `Services`).
- Zero Firebase Auth/Google/Firestore additions; zero live deployment, DNS, email, or hosting changes.
- Zero reintroduction of affiliate functionality, `?ref=` capture, partner links, or commissions.
- Zero fabricated testimonials, ratings, project counts, SLAs, pricing, rankings, traffic claims, or booking confirmations.

---

## 2. Files Created & Modified

### Created
- `/src/lib/marketingAttribution.ts` — Cookie-free, PII-free, first-party first-touch session attribution helper (`sessionStorage` key `wpc_first_touch_v1`), legacy `?ref=` ignore rule, strict source classification & sanitisation, `CONVERSION_EVENTS` allowlist, and exact path-to-booking / path-to-CareBot service mappers.
- `/src/lib/__tests__/conversion.test.ts` — `11` unit assertions covering attribution capture, legacy `?ref=` ignoring, private-route exclusion, sanitisation, service/track mapping integrity, homepage FAQ link safety, and event allowlist.
- `/TASK_2_70_HOMEPAGE_CONVERSION_OPTIMISATION.md` — This completion report.

### Modified
- `/src/types/aiAdvisor.ts` — Added optional `totalConversions` and `conversionEvents` aggregates to `TelemetrySnapshot`.
- `/server/advisor/telemetryStore.ts` — Added backward-compatible `conversions` / `totalConversions` tracking and strict allowlisted `type === 'conversion'` handling.
- `/src/lib/visitorTelemetry.ts` — Exported `reportConversionEvent(path, event)` (skips `/69admin`, `/login`, `/account`).
- `/server/carebot/types.ts` — Added optional `CareBotLeadAttribution` to `CareBotLeadRequest` and `CareBotLeadRecord`.
- `/server/carebot/routes.ts` — Added strict server-side sanitisation for optional first-party attribution metadata on `POST /api/carebot/lead`.
- `/src/App.tsx` — Invoked `captureFirstTouchAttribution()` once on public route load (skips `/69admin`, `/login`, `/account`).
- `/src/lib/bookingService.ts` — Attached `getFirstTouchAttribution()` to `POST /api/public/bookings` JSON payload (server-side `workspaceStore.ts` already sanitised and preserved `body.attribution` through lead conversion).
- `/src/components/booking/BookAppointmentPageView.tsx` — Added safe `?track=` and `?service=` URL query pre-selection, synchronous `submittingRef` duplicate-submission guard, `booking_started` tracking (once on track/date/submit interaction), and `booking_completed` tracking strictly after confirmed booking response.
- `/src/components/carebot/CareBotChat.tsx` — Passed `currentPath` prop into `CareBotMessage`.
- `/src/components/carebot/CareBotMessage.tsx` — Added page-aware `leadService` pre-selection, synchronous `leadSubmittingRef` duplicate-submission guard, first-touch attribution payload attachment, and `carebot_enquiry_submitted` tracking strictly after verified `data.reference`.
- `/src/data/homepageData.ts` — Added factual `bestFor`, `problemsSolved`, `ctaLabel`, `bookingTrack`, and `bookingService` fields to all 5 `CORE_SERVICE_TRACKS`; added optional safe relative `linkLabel`/`linkHref` links to `HOMEPAGE_FAQS`.
- `/src/components/sections/HeroSection.tsx` — Added concise expectation-setting micro-copy beneath the primary CTA (`Free scoping · UK weekday slots · Written plan before work starts`) and `hero_primary_cta` event reporting.
- `/src/components/sections/ServicesSections.tsx` — Rendered `Best for` & `Solves` lines and contextual CTA labels inside `#services-overview`, replaced `#contact` jumps with deep-linked `/book-appointment/?track=...&service=...` links across `#services-overview`, `#quick-fix` (`Book 15-Min Triage`), and `#seo-ai-search` (`Book SEO & AI Review` / `Book Speed Review`), and wired `service_cta` events.
- `/src/components/sections/TrustAndProcessSections.tsx` — Added centred proof-to-action CTAs below `#why-wpcarepoint`, added `Book a Scoping Slot` (`/book-appointment/?track=project-scoping`) to the `@hdhiren` proof card alongside email fallback, and passed `onNavigatePath` to `FaqAccordion`.
- `/src/components/ui/FaqAccordion.tsx` — Rendered optional contextual internal link inside expanded FAQ answers while preserving the clean centred accordion layout.
- `/src/components/admin/AdminAppointmentsTab.tsx` — Added factual **Booking Conversion Summary** panel (`total`, `convertedCount`, traffic source counts keeping unrecorded strictly as `Unknown (Not Recorded)`, top service interests), attribution display inside the Inspect modal, and formula-safe attribution columns (`Lead Source`, `Landing Page`, `Referrer Host`, `UTM Source`, `UTM Medium`, `UTM Campaign`) in CSV export.
- `/src/components/admin/AdminAiAdvisorPanel.tsx` — Added **Measured Conversion Events** row displaying real zero-cookie server counts with an explicit empty state when zero events are recorded.
- `/PROJECT_STATUS.md` & `/PROMPT_REGISTER.md` — Registered `WPCP-P2.70-V01` without altering prior history or `Decisions #1–#75`.

---

## 3. Homepage Conversion & User Journey Enhancements

1. **Hero Clarity & Expectation Setting (`HeroSection.tsx`)** — Visitors immediately see what happens next after clicking **Book a Consultation** (`Free scoping · UK weekday slots · Written plan before work starts`), while preserving the direct `wpcarepoint@gmail.com` email option.
2. **Service Selection → Direct Booking (`ServicesSections.tsx`, `homepageData.ts`)** — Each of the 5 service tracks now shows concise **Best for** and **Solves** guidance, contextual CTA copy, and a direct booking link pre-selecting the matching track and service on `/book-appointment/`.
3. **One-Off Quick Fix / Triage Pathway (`#quick-fix`)** — Clarifies that standalone fixes require no monthly contract and explains the written-scope-first next step, pairing **Book 15-Min Triage** with **Email Quick Fix Details** and emergency triage details.
4. **Speed, Technical SEO & AI Search (`#seo-ai-search`)** — Deep-links directly to `/book-appointment/?track=architecture-audit&service=...` for both SEO/AI Search and WordPress Speed reviews with honest, zero-guarantee scoping language.
5. **Proof-to-Action & Contextual FAQs (`TrustAndProcessSections.tsx`, `FaqAccordion.tsx`)** — Connects the `#why-wpcarepoint` trust block and verified Fiverr `@hdhiren` proof card directly to `/book-appointment/` while keeping email fallback clear. Expanded FAQ answers link naturally to matching service and booking pages.

---

## 4. Consultation Booking & CareBot Lead Flow Improvements

- **Query-Param Pre-Selection:** `/book-appointment/?track=...&service=...` safely matches against `CONSULTATION_TRACKS` and `BOOKING_SERVICE_OPTIONS`, reducing friction when clicking from any homepage service track or FAQ link.
- **Duplicate Submission Guards:** Both `BookAppointmentPageView.tsx` (`submittingRef`) and `CareBotMessage.tsx` (`leadSubmittingRef`) enforce synchronous ref-level locks against rapid double-clicks.
- **Page-Aware CareBot Enquiries:** `CareBotMessage` receives `currentPath` and pre-selects the matching option from `CAREBOT_SERVICE_OPTIONS` automatically.
- **Strict Success-Only Conversion Signals:** `booking_completed` and `carebot_enquiry_submitted` only fire after verified server confirmation (`booking` payload or `data.reference`).

---

## 5. Privacy-Safe First-Party Attribution & Telemetry

- **Zero Cookies & Zero PII:** First-touch attribution is stored once per session in `sessionStorage` (`wpc_first_touch_v1`) and never overwrites an existing session record.
- **Strict Hygiene:** Referrers are reduced to host-only (`google.co.uk`, `linkedin.com`); same-host referrers are dropped; landing pages strip query/hash and exclude `/69admin`, `/api`, `/login`, and `/account`; legacy `?ref=` query params are explicitly ignored; invalid source categories become `unknown` (never invented).
- **Allowlisted Conversion Events (`/api/telemetry/beacon`):**
  - `hero_primary_cta`
  - `service_cta`
  - `booking_started`
  - `booking_completed`
  - `carebot_enquiry_submitted`

---

## 6. Admin Conversion Visibility

- **Appointments Tab (`AdminAppointmentsTab.tsx`):**
  - **Booking Conversion Summary** built purely from live recorded bookings (total booked, converted to leads, source breakdown with `Unknown (Not Recorded)` fallback, top service interests).
  - **Inspect Modal:** Shows recorded source category, landing page, referrer host, and campaign tags when present.
  - **CSV Export:** Formula-safe (`escapeCsvCell`) attribution columns appended cleanly.
- **AI Advisor Telemetry (`AdminAiAdvisorPanel.tsx`):**
  - Shows **Measured Conversion Events** totals directly from `server/.cache/visitor-telemetry.json` with `"No conversion events recorded yet."` when empty.

---

## 7. Verification Results (Exact Local Results)

| Check | Result |
|---|---|
| `npx tsx src/lib/__tests__/conversion.test.ts` | **PASS — `11 passed, 0 failed`** |
| `npx tsx src/features/account/__tests__/account.test.ts` | **PASS — `10 passed, 0 failed`** *(caught neutral-comment cleanup in `App.tsx`, `marketingAttribution.ts`, and `conversion.test.ts`, fixed & re-verified)* |
| `compile_applet` | **PASS — Build succeeded** |
| `lint_applet` (`tsc --noEmit`) | **PASS — 0 errors** |
| `npm run build && node scripts/verify-build-artifacts.mjs` | **PASS — `31` routes, preserved noindex `dist/404.html`, safe `dist/.htaccess`, `31`-URL sitemap parity, zero staging/internal leaks** (`marketingAttribution` code-split: `4.37 kB` / `1.72 kB` gzip) |
| Live HTTP check (public + private routes) | **PASS — `200` on `/`, `/services/`, all service routes, `/book-appointment/`, `/contact/`, `/about/`, `/blog/`, `/69admin/`, `/login/`, `/account/`** |
| Retired route check | **PASS — `404` on `/affiliate/`, `/account/affiliate/`, `/account/affiliate/dashboard/`** |
| `dist/assets/` secret & active-partner scan | **PASS — Zero private secrets or active partner code** *(only intentional `removeItem` cleanup calls in `App.tsx`, historical migration filename label in `AccountShell`, and pre-existing scoped public Firebase browser key)* |
| Automated Chromium visual screenshot QA | **NOT RUN (`NO_BROWSER_BIN`) — Manual desktop & mobile visual verification required** |

---

## 8. Known Limitations & Pending Operational Items

1. **Manual Visual Verification Pending:** No Playwright Chromium binary is installed in this container; desktop (`1440px`), tablet (`768px`), and mobile (`390px`/`320px`) visual inspection of the updated hero micro-copy, service panel `Best for` / `Solves` strip, FAQ contextual links, and booking pre-selection should be verified manually in a browser.
2. **Live Supabase Affiliate Decommission Pending (`P2.69-V02`):** Migration `/supabase/migrations/20261225000900_decommission_affiliate_programme.sql` and verification test `/supabase/tests/affiliate_decommission_test.sql` have **not** been executed against live Supabase in this environment. Do not treat the live database decommission as completed.
3. **CareBot Leads Admin Ledger:** CareBot enquiries log to `/server/carebot/` with optional sanitized attribution; this task did not build a new CRM or separate CareBot lead inbox.
4. **Stage 3 Release Blockers Unchanged:** `VER-04`–`VER-06`, `VER-18`, and `VER-17` (`ON HOLD`) remain open.
