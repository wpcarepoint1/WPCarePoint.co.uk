# WPCP-P2.53-V01 — AI Conversion Optimisation, Lead Intelligence & Growth Automation

**Project:** WPCarePoint.co.uk Rebuild  
**Stage:** 2 — Design & Development  
**Task ID:** `WPCP-P2.53-V01`  
**Status:** Completed Locally (Verified via Build, Lint & Live API/Workflow Checks)  
**Next Valid Task ID:** `WPCP-P2.54-V01`  
**Date:** 2026-12-19

---

## 1. Architecture & Governance Preservation

Strictly preserved `WPCP-P2.49-V01`, `WPCP-P2.50-V01`, `WPCP-P2.51-V01`, and `WPCP-P2.52-V01`:

- Password-only Express backend authentication (`/server/auth/adminPasswordAuth.ts`).
- Local JSON workspace persistence (`/server/admin/workspaceStore.ts`) and advisor store (`/server/.cache/ai-advisor-store.json`, `0o600`).
- Bearer-protected `/api/admin/*` endpoints (`requireAdminPasswordSession`).
- Existing AI Advisor, Content Strategy module, approval workflow, execution verification, Before/After diffs, rollback, automation, and activity logs.
- **Zero Firebase Authentication, Google login, or Firestore restored.**
- Preserved `Tasks 1.1–2.52` and `Decisions #1–#75` verbatim. **No `Decision #76` created.**
- `VER-17` remains `ON HOLD`; `VER-04`–`VER-06` and `VER-18` remain `BLOCKED`.
- Zero DNS, email, hosting, or production deployment changes; Stage 3 remains `NOT READY / NOT AUTHORISED`.

## 2. Implemented Capabilities

### A. Conversion Intelligence (`/server/advisor/conversionIntelligenceEngine.ts`)
- Audits all **31 canonical public routes** (`14` core routes + `5` supporting service pages + `12` built-in Markdown guides) from local built HTML and Markdown sources.
- Evaluates 8 dimensions with explicit evidence strings and a heuristic disclaimer (not live session conversion rates):
  - CTA visibility, CTA placement, contact accessibility, consultation opportunity, service conversion structure, trust signals, contact form usability (reflecting email-only `/contact/` per Owner Decision `#54` without claiming a backend form exists), and mobile conversion experience.

### B. AI Conversion Recommendations (Human Approval-Gated)
- Generates actionable recommendations across homepage CTA, service pages, consultation booking, contact page clarity, trust signals, blog lead capture, and mobile UX.
- Separates observed evidence from AI/heuristic interpretation.
- Queues recommendations into the existing `AdvisorApprovalProposal` workflow (`kind: 'improvement'`, `category: 'UX'`, `status: 'pending'`). Public pages are never modified automatically.

### C. Lead Intelligence Dashboard (`/src/components/admin/AdminLeadsTab.tsx`)
- Added pipeline KPI strip (`Total`, `New`, `Qualified`, `Proposal`, `Won`, `Due Follow-ups`, `High Priority`).
- Added priority (`high`/`medium`/`low`) and source category filtering, badges, search across landing page & UTM fields, and sorting by priority.
- Upgraded Lead Inspector modal with manual follow-up scheduler, status update controls (`completed`/`missed`/`cancelled`), quick timestamped notes, and chronological lead activity timeline (`activityLog`).
- Expanded formula-safe CSV export with `Priority`, `Source Category`, `Landing Page`, `UTM Source`, `UTM Campaign`, and `Follow-up Status`.
- Updated legacy copy referencing Firestore to reflect local workspace storage.

### D. Lead Source Attribution (Strict Non-Guessing)
- Supports `organic_search`, `direct`, `referral`, `campaign`, `contact_form`, `consultation`, and `unknown`, plus optional `landingPage`, `referrer`, `utmSource`, `utmMedium`, `utmCampaign`, `utmTerm`, and `utmContent`.
- Missing or unconfirmed attribution is kept strictly as **`unknown` (`Unknown (Not Recorded)`)** and never inferred.

### E. Follow-up Management & Privacy
- Added `addServerLeadFollowUp`, `updateServerLeadFollowUp`, and `addServerLeadNote` inside `/server/admin/workspaceStore.ts`.
- Appointment conversion (`markServerAppointmentConverted`) logs `'appointment_converted'` to the lead's activity timeline and sets `consultation` attribution only when no explicit attribution exists.
- Manual follow-up workflow only — **no automatic email or WhatsApp sending.**
- All lead records remain strictly behind `requireAdminPasswordSession` (zero exposure on `/api/cms/public`).

### F. Conversion Analytics & AI Growth Recommendations
- Reports verified stored metrics: enquiry totals, consultation bookings, converted appointments, source breakdown, status & priority distributions, landing pages generating enquiries, and monthly trends.
- Clearly separates actual stored measurements from AI/heuristic opportunities.
- Combines conversion audits, real lead data, Content Strategy gaps, and UK/Surrey research into prioritized growth recommendations.

### G. Admin UI Integration
- Created `/src/components/admin/AdminConversionIntelligenceTab.tsx` with 6 sub-views (`Overview & Audits`, `AI Recommendations`, `Lead Pipeline`, `Source Attribution`, `Follow-ups`, `Analytics & Growth`).
- Wired **Conversion & Leads** (`'conversion'`) sub-tab in `/src/components/admin/AdminAiAdvisorPanel.tsx` and synced handlers in `/src/components/admin/AdminDashboard.tsx`.

## 3. New Bearer-Protected API Endpoints

All guarded by `requireAdminPasswordSession` with `Cache-Control: no-store`:

- `GET /api/admin/advisor/conversion`
- `POST /api/admin/advisor/conversion/queue`
- `POST /api/admin/leads/:id/followups`
- `PATCH /api/admin/leads/:id/followups/:followUpId`
- `POST /api/admin/leads/:id/notes`

## 4. Verification Summary

- **`compile_applet`:** Passed (`Build succeeded - the applet is compiled`).
- **`lint_applet` (`tsc --noEmit`):** Passed with zero errors.
- **Live HTTP/API Verification (`http://127.0.0.1:3000`):**
  - Public routes (`/`, `/services/`, `/blog/`, `/sitemap.xml`, `/rss.xml`) all returned `HTTP 200`.
  - `/api/cms/public` confirmed zero lead exposure.
  - All 5 new endpoints returned `HTTP 401` unauthenticated.
  - `/api/admin/advisor/conversion` confirmed `pagesAudited: 31`, `recommendations: 10`, `growthRecommendations: 5`.
  - Lead without attribution stored strictly as `sourceCategory: 'unknown'`.
  - Lead with explicit UTM/landingPage/priority preserved verbatim.
  - Follow-up scheduling, completion update, and note logging recorded `created`, `followup_scheduled`, `followup_updated`, and `note_added` in `activityLog`.
  - Queueing a conversion recommendation created a `pending` approval proposal without touching public pages.
  - Local cache backups restored after verification.
- **Browser note:** Local Chromium binary (`NO_BROWSER_BIN`) is unavailable in this container for automated Playwright UI screenshots.
