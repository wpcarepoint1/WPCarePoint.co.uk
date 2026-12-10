# WPCP-P2.40-V01 — Live Content Wiring, Admin CRUD & CSV Export, and Local Auth Verification Hardening

**Prompt ID:** `WPCP-P2.40-V01`  
**Project:** `WPCarePoint.co.uk` Rebuild & Controlled Reopening  
**Stage:** Stage 2 — Design & Development / Release 1 (`LOCAL IMPLEMENTATION & QA VERIFICATION`)  
**Previous Completed Task:** `WPCP-P2.39-V01` (`Task 2.39`: Admin Dashboard Upgrade & `/69admin` Routing)  
**Next Valid Task ID:** `WPCP-P2.41-V01`  
**Date:** `2026-12-09`  
**Governance Status:** Tasks `1.1–2.39` and Decisions `#1–#75` preserved **verbatim**. **No `Decision #76` created.**  
**Firebase Console (`Task 2.33`) Dependency:** Deferred externally — `/firestore.rules`, `/firebase-applet-config.json`, hosting, DNS, and production remain **untouched and undeployed**.  
**Deployment Status:** **NOT DEPLOYED.** (`VER-17` strictly `ON HOLD`; Stage 3 `NOT READY / NOT AUTHORISED`.)

---

## 1. Executive Summary & Governance Verification

`WPCP-P2.40-V01` completes the remaining high-priority local frontend, CareBot, `/69admin` CRUD, accessibility, and Firebase auth/connectivity resilience work identified after `WPCP-P2.39-V01`:

1. **Live `SiteContentContext` Frontend & CareBot Wiring:** Wired dynamic Firestore-backed `services`, `carePlans`, `portfolio`, `brand`, and `carebot` settings cleanly into CareBot, homepage service/care-plan/portfolio grids, hero/footer/CTA phone-free UK contact links, `/contact/`, and `SiteHeader` while preserving lazy-loaded `HomePageView` chunk isolation, `en-GB` fallback integrity, and strict anti-fabrication rules (zero prices `£`, SLAs, phone/WhatsApp claims, testimonials, or `<form>` on `/contact/`).
2. **`/69admin` CRUD, Safety & Accessibility Upgrades:** Upgraded CRUD workflows across Brand, Services, Care Plans, FAQs, Portfolio, Leads CRM, CareBot, and Team tabs with dirty-state/reset controls, array reordering (`ArrowUp`/`ArrowDown`), FAQ category filtering, visibility toggles (`Eye`/`EyeOff`), delete cancel confirmation, RFC 4180 formula-injection-safe Leads CSV export, visible error banners/modal alerts, and full modal keyboard/backdrop/`aria-labelledby`/focus restoration accessibility.
3. **Local Auth & Connectivity Resilience (Zero Console/Rules Changes):** Added Gate 0B email-verification action-link completion (`mode=verifyEmail&oobCode=...`), Gate 3 Firestore connectivity fallback (`checkError`) with `"Retry Permission Check"`, ESLint-clean `SiteContentContext` hook dependencies, strict editor-role active-tab guard, and `Escape` dismissal for legacy `#admin` Gate modals.

### Governance Checks Before & After Implementation
- Verified `/PROJECT_STATUS.md` and `/PROMPT_REGISTER.md`: confirmed `WPCP-P2.39-V01` was the latest completed task and `WPCP-P2.40-V01` is the authorised next sequential ID (`WPCP-P2.41-V01` next).
- Preserved Tasks `1.1–2.39` and Decisions `#1–#75` verbatim; **zero `Decision #76` created**.
- Zero npm dependencies added (`0`). Preserved the zero-dependency Markdown blog pipeline, email-only `/contact/`, `"Enquire for Pricing"`, `VER-17` `ON HOLD` (`Decision #72`), `/firestore.rules` (untouched, `npx eslint firestore.rules` clean), `/firebase-applet-config.json`, `sitemap.xml`, `robots.txt`, `rss.xml`, `llms.txt`, `llms-full.txt`, and `.github/workflows/deploy.yml`.

---

## 2. Modified Files & Scope

### Batch 1 — Live `SiteContentContext` & CareBot Wiring (`12` Files)
| File | Summary of Change |
| :--- | :--- |
| `/src/context/SiteContentContext.tsx` | Derived safe `serviceSlug` slugs cleanly for live `services` entries without mutating baseline routes |
| `/src/components/carebot/CareBotWidget.tsx` | Consumed live `brand` and `carebot` config from `SiteContentContext` (`botName`, welcome message, launcher/chat props) |
| `/src/components/carebot/CareBotLauncher.tsx` | Wired live launcher copy/aria labelling cleanly |
| `/src/components/carebot/CareBotChat.tsx` | Wired live CareBot header identity, greeting, and placeholder props |
| `/src/components/carebot/CareBotQuickQuestions.tsx` | Wired live `quickQuestions` array cleanly with static fallback |
| `/src/components/carebot/CareBotAdminPanel.tsx` | Added `Escape` key handler and `previousFocusRef` focus restoration for dialog accessibility |
| `/src/components/ui/PortfolioCard.tsx` | Connected dynamic portfolio showcase metadata cleanly while keeping verified external `@hdhiren` gateway |
| `/src/components/sections/ServicesSections.tsx` | Wired live `services`, `carePlans`, and `portfolio` from `SiteContentContext` into homepage tracks/plans/portfolio grids cleanly |
| `/src/components/sections/TrustAndProcessSections.tsx` | Wired live `faqs` / showcase context cleanly without altering verified wording |
| `/src/components/ui/CtaSection.tsx` | Wired live `brand` email/CTA consistency safely |
| `/src/components/contact/ContactPageView.tsx` | Consumed live `brand` contact email (`contact@wpcarepoint.co.uk` fallback) cleanly while keeping `/contact/` strictly email-only (zero `<form>`) |
| `/src/components/layout/SiteHeader.tsx` | Consumed live `brand` announcement/CTA settings cleanly with accessible contrast & focus states |

### Batch 2 — Admin Dashboard CRUD, Safe CSV Export & Modal Accessibility (`4` Files)
| File | Summary of Change |
| :--- | :--- |
| `/src/components/admin/AdminBrandTab.tsx` | Corrected Firestore badge (`Firestore · siteSettings/brand`), added dirty-state tracking badge (`"Unsaved changes"`), and added `"Reset Changes"` action |
| `/src/components/admin/AdminContentTabs.tsx` | Added `ActionErrorBanner` and modal `formError` alerts + `try/catch` across Services, CarePlans, Faqs, and Portfolio; added `ArrowUp`/`ArrowDown` reorder buttons (hidden when search/category filters active); added `Eye`/`EyeOff` visibility toggles and delete `Cancel` confirmations; added FAQ category filter buttons; upgraded `EditorModal` with `aria-labelledby`, backdrop click close, initial close-button focus, and `previousFocusRef` restoration |
| `/src/components/admin/AdminLeadsTab.tsx` | Added RFC 4180 formula-injection-safe `Export CSV` (`escapeCsvCell`), `actionError` banner + `try/catch` handling in `handleSubmit`/`handleQuickStatusChange`/`handleDeleteLead`, backdrop click dismiss, and modal focus restoration |
| `/src/components/admin/AdminSystemTabs.tsx` | Added inline error alerts + `try/catch` error handling in `AdminCareBotTab` (`handleSubmit`) and `AdminTeamTab` (`handleAdd`, `handleRevoke`) |

### Batch 3 — Local Auth Action Links, Gate 3 Resilience & QA Coverage (`4` Files)
| File | Summary of Change |
| :--- | :--- |
| `/src/lib/adminAuthUtils.ts` | Added `{ kind: 'verifyEmail'; oobCode: string }` to `ParsedResetAction`, `'verifyEmail'` branch in `parseAdminResetAction`, `'verify-apply'` context in `mapFirebaseAuthError`, and neutral `getInvalidResetLinkMessage` |
| `/src/lib/adminService.ts` | Extended `ResolvedAdminAccess` with `checkError?: 'firestore-unavailable' | 'permission-check-failed'` on Firestore `getDoc` errors inside `resolveAdminAccess` |
| `/src/components/admin/AdminDashboard.tsx` | Added Gate 0B email verification action-link completion (`applyActionCode`, `verifyActionStage` `'idle' | 'applying' | 'success' | 'error'`), Gate 3 `checkError` offline notice + `"Retry Permission Check"` button (`handleRetryAccessCheck`), cleanly destructured `useSiteContent()` setters (removing `eslint-disable-line`), strict editor-role `activeTab` guard, and `Escape` handler for legacy `#admin` Gate modals |
| `/scripts/qa-local-server.mjs` | Added `/69admin/?mode=verifyEmail&oobCode=qa-invalid-code-123` Playwright check asserting `oobCode` URL parameter scrubbing and `#wpc-admin-verify-action-heading` rendering |

---

## 3. Verification Results (Honest Status Separation)

| Check | Outcome | Scope / Notes |
| :--- | :--- | :--- |
| TypeScript (`npm run lint` / `tsc --noEmit`) | **PASS** | Zero errors across all `20` modified files |
| Production Build (`compile_applet` / `vite build && npm run verify:build`) | **PASS** | `20` public routes + `dist/404.html` + `dist/69admin/index.html` (`noindex, nofollow`, zero canonical/sitemap exposure); `20`-URL sitemap & RSS parity clean |
| Firestore Rules Lint (`npx eslint firestore.rules`) | **PASS** | Zero lint errors/warnings; `/firestore.rules` untouched |
| Local Server & Playwright QA (`node scripts/qa-local-server.mjs`) | **PASS** | `20` public routes HTTP `200`; `8` unknown routes HTTP `404` + `X-Robots-Tag: noindex, nofollow`; `180` (`20 × 9`) public checks; `/69admin` 4-viewport responsive QA, `?mode=resetPassword`, `?mode=verifyEmail` (`oobCode` scrubbed + `#wpc-admin-verify-action-heading`), legacy `#admin` modal, and zero unauthenticated CRM DOM leak |
| Live Firebase Auth Sign-In / Password Reset (`Task 2.33`) | **DEFERRED EXTERNALLY** | Live email/password auth enablement & `wpcarepoint.co.uk` / `www.wpcarepoint.co.uk` allowlist remain dependent on Firebase Console (`Task 2.33`); zero Console changes performed |

---

## 4. Next Steps & Governance Handover

- **Next Valid Task ID:** **`WPCP-P2.41-V01`**.
- **Deployment:** **NOT DEPLOYED.** Local verification only; Stage 3 production cutover remains **`NOT READY / NOT AUTHORISED`** (`VER-04`–`VER-06` `BLOCKED`, `VER-17` strictly `ON HOLD`, `VER-18` `OPEN`, plus external `Task 2.33` Firebase Console completion).
