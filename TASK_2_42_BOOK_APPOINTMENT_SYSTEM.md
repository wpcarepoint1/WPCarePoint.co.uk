# Task 2.42 (`WPCP-P2.42-V01`) — Book an Appointment Page & Full Booking System

**Project:** `WPCarePoint.co.uk` Rebuild & Controlled Reopening  
**Stage:** Stage 2 — Design & Development  
**Task:** Task `2.42` (`WPCP-P2.42-V01`) — Book an Appointment Page & Full Booking System  
**Date:** 2026-12-10  
**Status:** **COMPLETED LOCALLY (`31` PUBLIC ROUTES + `/book-appointment/` BOOKING FLOW + `/69admin` APPOINTMENTS LEDGER & SLOT BLOCKING + FIRESTORE RULES/BLUEPRINT SYNC + `279`-CHECK PUBLIC QA + `/book-appointment/` & `/69admin` PLAYWRIGHT QA VERIFIED; `0` NEW NPM DEPS; STAGE 3 REMAINS `NOT READY / NOT AUTHORISED`)**  
**Governance Lock:** Preserves Tasks `1.1–2.41` and `Decisions #1–#75` verbatim (**no `Decision #76` created**). `VER-17` remains strictly **`ON HOLD`** (`Decision #72`). `Task 2.33` live Firebase Auth Console sign-in blocker remains externally gated per owner note (`PASSWORD_LOGIN_DISABLED` / production `authorizedDomains`), while `/firestore.rules` booking & admin rules were validated locally via `npx eslint firestore.rules` and synced earlier via `fax.DeployRules`.

---

## 1. Objective & Architecture Scope

Implemented a complete UK consultation scheduling page at `/book-appointment/` (`https://wpcarepoint.co.uk/book-appointment/`) backed by timezone-accurate `Europe/London` (GMT/BST) availability, atomic slot reservation in Cloud Firestore, instant RFC 5545 `.ics` and Google Calendar exports, and an integrated Appointments & Schedule Management workspace inside `/69admin`.

- **Zero Added Dependencies:** Built cleanly on the existing **Vite + React 19 + TypeScript + Tailwind CSS v4 + Firebase SDK** stack (`0` added runtime or dev npm packages).
- **Email-Only `/contact/` Safeguard Preserved (`Decision #54`):** `/contact/` retains strictly **`0` `<form>` elements**; `/contact/` now links cleanly to `/book-appointment/` via a CTA button alongside direct email & brief composition.
- **Content & Regulatory Compliance:** Strictly `en-GB`, zero fabricated pricing (`£`), zero fabricated phone numbers, zero unverified client statistics or SLA claims, and `/69admin/` remains `noindex, nofollow` and completely excluded from public navigation, `sitemap.xml`, `rss.xml`, `robots.txt`, `llms.txt`, `llms-full.txt`, and `/site-map/`.

---

## 2. Implemented Changes

### A. Firestore Schema & Atomic Reservation Rules
- **`/firebase-blueprint.json`:** Registered `BookingSchedule`, `AppointmentSlot`, and `Appointment` entities under `/bookingSettings/{docId}`, `/appointmentSlots/{slotKey}`, and `/appointments/{bookingId}`.
- **`/firestore.rules`:**
  - Added `/book-appointment/` to `isProtectedCoreRoute` so core SEO indexing cannot be accidentally disabled.
  - Configured public schedule reads on `/bookingSettings/schedule` and PII-free slot availability reads on `/appointmentSlots/{slotKey}` with atomic `writeBatch` lock guarantees (`existsAfter`/`getAfter` cross-collection validation ensuring one booking cannot overwrite an occupied UK time slot).
  - Enforced strict admin-only read/update/delete access on `/appointments/{bookingId}` so client contact details remain private while public users can create verified appointments atomically.
- **`/src/lib/adminTypes.ts`:** Added `AppointmentStatus`, `BookingChannel`, `APPOINTMENT_STATUSES`, `APPOINTMENT_STATUS_META`, `BookingScheduleDoc`, `AppointmentSlotDoc`, `AppointmentDoc`, and blueprint field limits (`BLUEPRINT_LIMITS.bookingSchedule`, `BLUEPRINT_LIMITS.appointment`).

### B. Booking Engine & Public `/book-appointment/` Experience
- **`/src/data/bookingPageData.ts`:** Defined `DEFAULT_BOOKING_SCHEDULE` (UK weekdays Mon–Fri, 6 open business-hour slots `09:30`–`16:00`, 30-day rolling horizon), `CONSULTATION_TRACKS` (`15m` Quick WordPress & Care Triage, `30m` Project & WooCommerce Scoping, `45m` Speed, SEO & AI Search Review), `BOOKING_SERVICE_OPTIONS`, `BOOKING_CHANNEL_OPTIONS` (`Google Meet Video Call` and asynchronous `Written Scoping Reply`), and verified page SEO/FAQ metadata (`<title>` 36 chars, description 140 chars).
- **`/src/lib/bookingService.ts`:** Built GMT/BST-aware `Europe/London` date/time slot helpers (`getUkTodayParts`, `getUkMonthCalendarCells`, `isTimeSlotSelectable`), Firestore availability loader (`loadBookingAvailability`), atomic double-booking-safe reservation writer (`createPublicBooking`), RFC 5545 `.ics` file generator (`buildAppointmentIcs`), Google Calendar deep-link generator (`buildGoogleCalendarUrl`), and local session receipt store.
- **`/src/components/booking/BookAppointmentPageView.tsx`:** Built the multi-step responsive booking view with `role="radiogroup"` consultation tracks and meeting formats, accessible month `role="grid"` calendar, weekday slot buttons, validation (`[role="alert"]`), instant confirmation receipt with `.ics` download + Google Calendar link + clipboard summary copy, recent session receipts, 3-step dark workflow band, FAQs, and `WebPage + ReserveAction + BreadcrumbList + FAQPage` JSON-LD.

### C. Admin Dashboard `/69admin` Integration
- **`/src/lib/adminService.ts` & `/src/components/admin/AdminAppointmentsTab.tsx`:** Implemented full appointment lifecycle management in `/69admin` (status workflow, search & filter, reschedule, manual slot block/unblock by date/time, working schedule controls, Convert-to-Lead promotion, audit logging, and PII-free booking schedule inclusion inside Safe Workspace JSON Backup).
- **`/src/components/admin/AdminDashboard.tsx` & `/src/components/admin/AdminOverviewTab.tsx`:** Wired the Appointments tab and overview telemetry cards + quick actions.

### D. Routing, Navigation, Prerendering & Crawler Sync (`30 -> 31` Canonical Routes)
- **`/src/routeLoader.ts` & `/src/App.tsx`:** Added dynamic code-split routing for `/book-appointment/` keeping `/contact/` and other routes isolated without chunk leakage.
- **`/src/lib/seoRegistry.ts`:** Registered `book-appointment` in `STATIC_ROUTE_CATALOG` as a core-protected canonical route (`31` total catalog routes).
- **`/src/components/sections/HeroSection.tsx`, `/src/components/contact/ContactPageView.tsx`, `/src/components/layout/SiteFooter.tsx`, `/src/data/siteMapPageData.ts`:** Routed homepage hero `"Book a Consultation"` CTA to `/book-appointment/`, added `"Book an Appointment Slot"` CTA to `/contact/` (preserving `0` `<form>` elements), added footer link, and added `/book-appointment/` (`29.`) to `/site-map/` (`31` canonical public pages).
- **`/server.ts` & `/vite.config.ts`:** Added `/book-appointment/` to `APPROVED_CANONICAL_PATHS`, emitted prerendered `dist/book-appointment/index.html` with modulepreloads and JSON-LD, added homepage prerender header link, and regenerated `31`-URL `dist/sitemap.xml` & `public/sitemap.xml` (`lastmod: 2026-12-10`) plus synced `dist/rss.xml` & `public/rss.xml`.
- **`/public/llms.txt` & `/public/llms-full.txt`:** Documented `/book-appointment/` and updated the active canonical count to `31`.

---

## 3. Verification Results

- **`npx eslint firestore.rules`:** Passed (`0` errors, `0` warnings).
- **`npm run lint` (`tsc --noEmit`):** Passed (`0` TypeScript errors).
- **`npm run build` (`vite build && node scripts/verify-build-artifacts.mjs`):** Passed — verified all `31` canonical prerendered routes, unique `<title>` (`<= 60` chars) & `<meta name="description">` (`<= 155` chars), `31`-URL `sitemap.xml` & `public/sitemap.xml` parity, `12`-item `rss.xml` parity, `0` `<form>` elements on `/contact/`, noindex `dist/404.html` & `dist/69admin/index.html`, and zero `/69admin` or staging leaks.
- **`npm run test:local-qa` (`node scripts/qa-local-server.mjs`):** Passed:
  - `31` canonical routes HTTP `200` + `8` unknown/legacy routes HTTP `404` (`X-Robots-Tag: noindex, nofollow`) + `sitemap.xml`/`rss.xml`/`robots.txt`/`llms.txt` parity.
  - **`279` Playwright route-viewport checks** (`31` routes × `9` viewports `1440px`–`320px`) passing with `0` console/page errors and `0` horizontal overflow.
  - **Interactive `/book-appointment/` Playwright suite:** Verified heading, consultation track `role="radio"` toggle, `"Written Scoping Reply"` format toggle, bookable UK calendar grid weekday selection, available UK time slot selection, empty submission `[role="alert"]` validation, and `0` runtime page errors.
  - **Admin `/69admin` & security suite:** Verified `4`-viewport layout, unauthenticated CRM isolation, `resetPassword` & `verifyEmail` link scrubbing, legacy `#admin` modal fallback, `/contact/` chunk isolation & `0`-form check, and local self-hosted `.woff2` font loading.

---

## 4. Next Valid Task ID

`WPCP-P2.43-V01` *(Stage 3 remains **`NOT READY / NOT AUTHORISED`** pending owner legal/privacy/tax evidence `VER-04`–`VER-06`, Hostinger verification `VER-18`, Firebase Console auth save `Task 2.33`, and `VER-17` `ON HOLD`)*.
