# Task 2.48 — Interactive Core Web Vitals & SEO Audit Tool (`/69admin`)

**Prompt ID:** `WPCP-P2.48-V01`  
**Date:** `2026-12-16`  
**Stage & Task:** Stage 2, Task 2.48 (`COMPLETED LOCALLY — ZERO HOSTING, DNS, GITHUB PUSH, OR `/firestore.rules` CHANGES`)  
**Next Valid Task ID:** `WPCP-P2.49-V01`  
**Governance Lock:** Preserves Tasks `1.1–2.47` and Decisions `#1–#75` verbatim (**no `Decision #76` created**). `VER-17` stays strictly **`ON HOLD`** (`#72`). `/contact/` stays email-only (`0` `<form>`, `wpcarepoint@gmail.com`). Care Plans retain `"Enquire for Pricing"` (`#5`/`#13`). Stage 3 remains **`NOT READY / NOT AUTHORISED`**.

---

## 1. Objective & Architecture Summary

Built an interactive **Core Web Vitals (CWV) & SEO Audit Tool** inside the protected `/69admin` admin dashboard so administrators can test **any public HTTP/HTTPS URL** (or pick any WPCarePoint canonical route from a quick selector) on **Mobile** or **Desktop** and receive **prioritised, actionable engineering & SEO recommendations**.

### Key Architectural Layers
1. **Shared Strict Types (`/src/types/cwvAudit.ts`):** Defines `AuditStrategy` (`mobile` | `desktop`), `RecommendationCategory`, `RecommendationSeverity`, `StructuredRecommendation`, `WebVitalMetric`, `PsiLighthouseSummary`, `HtmlSeoTelemetry`, and `CwvSeoAuditReport`.
2. **Server-Side SSRF-Hardened Audit Engine (`/server/audit/cwvSeoAudit.ts`):**
   - **Admin Authentication & RBAC (`verifyAdminBearerToken`):** Validates `Authorization: Bearer <firebaseIdToken>` via Firebase Identity Toolkit REST (`accounts:lookup`), rejects missing/expired tokens (`401`), rejects disabled/unverified accounts (`403`), and authorizes the primary owner (`wpcarepoint@gmail.com`) or active `'admin'`/`'editor'` entries in Firestore `/adminUsers/{uid}` without requiring a `firebase-admin` service account.
   - **SSRF Prevention & Fetch Guard (`validateAndNormalizeAuditUrl`, `isPrivateOrReservedIp`, `assertPublicDns`):** Enforces `http:`/`https:` schemes only, strips/blocks embedded credentials, restricts ports to standard `80`/`443`, blocks `localhost`, `.local`, `.internal`, `.arpa`, literal IPs, and private/reserved/loopback/link-local/CGNAT/IPv6-mapped CIDRs across every manual redirect hop (`MAX_REDIRECT_HOPS = 4`, `redirect: 'manual'`), with capped `2 MB` body reads (`MAX_HTML_BYTES`) and timeout protection.
   - **Dual-Engine Telemetry:**
     - **Live Server Inspection (`extractHtmlTelemetry`):** Measures server TTFB & payload size, parses `<title>` & `<meta description>` + SERP pixel-width calculations, canonical/robots/`X-Robots-Tag`, `<html lang>`, viewport, `hreflang`, H1–H3 outline, visible word count, DOM node estimate, render-blocking head CSS & parser-blocking `<script src>`, external script hosts & font links, `<img>` dimensions (`width`/`height` CLS risk), `loading="lazy"` on first/hero `<img>` (LCP anti-pattern), legacy image formats vs `.webp`/`.avif`, missing `alt`, link hygiene (`_blank` without `noopener`, empty `href`), OpenGraph & Twitter Cards, JSON-LD `@type`/`@graph` parsing + malformed JSON detection, and HTTP security/compression/cache headers (`HSTS`, `CSP`, `X-Content-Type-Options`, `Referrer-Policy`, `Cache-Control`, `Content-Encoding`).
     - **Optional PageSpeed Insights v5 Enrichment (`fetchPsiReport`):** Queries Google PageSpeed Insights v5 (`strategy=mobile|desktop`, optional server-only `process.env.PSI_API_KEY`) to merge Lighthouse Performance/A11y/Best Practices/SEO scores, Lab/CrUX Field CWV (`LCP`, `INP`, `CLS`, `FCP`, `TBT`, `TTFB`, `Speed Index`), and top Lighthouse opportunity savings, while falling back cleanly to live server HTML/TTFB telemetry if PSI rate-limits (`429`) or times out.
   - **Structured Recommendation Synthesizer (`buildStructuredRecommendationsAndScores`):** Produces severity-ranked (`critical` → `high` → `medium` → `pass`) recommendations containing `measuredValue`, `targetValue`, `estimatedGain`, exact `affectedItems`, and step-by-step `actionSteps`.
3. **Express API Endpoint (`/server.ts`):** Mounted `POST /api/admin/cwv-seo-audit` before CareBot routes with `createRateLimiter` (`20` requests per `5` minutes keyed by verified UID + IP), `Cache-Control: no-store`, Bearer auth verification, and safe error handling.
4. **Interactive Admin Dashboard UI (`/src/components/admin/AdminSiteAuditTool.tsx`, `AdminSeoTab.tsx`, `AdminOverviewTab.tsx`, `AdminDashboard.tsx`):**
   - URL input, WPCarePoint canonical quick-pick selector, `Mobile`/`Desktop` toggle, `Run Audit` action, and `localStorage` recent-run comparison switcher (`wpc_admin_cwv_seo_audits_v1`, max 8 saved runs + Clear History).
   - 4 KPI scorecards (Performance, CWV Readiness, SEO Health Score, A11y/Best Practices or Actionable count), Core Web Vitals strip, and 1-click **`Edit Route SEO Override`** shortcut for canonical WPCarePoint routes.
   - 3 workspace inspector tabs: **Recommendations** (search, severity & category filters, expandable remediation steps, plus **Copy Plan (MD)**, **CSV**, and **JSON** exports), **SERP Preview & On-Page SEO** (Google Desktop/Mobile SERP preview, pixel-width bars, H1–H3 outline, canonical/JSON-LD/OG status, link hygiene), and **Assets, Scripts & Security Headers** (HTTP headers matrix, blocking resource counters, image delivery/CLS table).
   - Zero-pill visual discipline and strict React text rendering (zero `dangerouslySetInnerHTML`).

---

## 2. Files Added or Updated

| File | Purpose |
|---|---|
| `/src/types/cwvAudit.ts` | Shared strict TypeScript contracts for CWV & SEO audit requests, metrics, telemetry, and recommendations |
| `/server/audit/cwvSeoAudit.ts` | SSRF-hardened URL validator, Firebase Bearer token + RBAC verifier, live HTML/HTTP extractor, PSI v5 enricher, and recommendation engine |
| `/server.ts` | Mounted authenticated, rate-limited `POST /api/admin/cwv-seo-audit` endpoint |
| `/.env.example` | Documented optional server-side `PSI_API_KEY=` configuration |
| `/src/components/admin/AdminSiteAuditTool.tsx` | Full interactive CWV & SEO Audit workbench inside `/69admin` |
| `/src/components/admin/AdminSeoTab.tsx` | Integrated `'cwvAudit'` tab into SEO Manager alongside Route SEO Overrides and Service SERP Audit |
| `/src/components/admin/AdminOverviewTab.tsx` | Added `CWV & SEO Audit` quick-action entry |
| `/src/components/admin/AdminDashboard.tsx` | Added `CWV & SEO Audit` sidebar navigation tab synced cleanly to `seoViewRequest` |
| `/scripts/qa-local-server.mjs` | Added `401` checks confirming unauthenticated and invalid-bearer rejections on `POST /api/admin/cwv-seo-audit` |
| `/PROJECT_STATUS.md`, `/PROMPT_REGISTER.md`, `/TASK_2_48_CWV_AND_SEO_AUDIT_TOOL.md` | Governance & status sync (`WPCP-P2.48-V01`) |

---

## 3. Verification Evidence (`2026-12-16`)

- **`npm run lint` (`npx tsc --noEmit`):** PASS (`exit 0`, 0 errors).
- **Direct Server Audit Engine Unit Test (`./node_modules/.bin/tsx`):** PASS (`AUDIT_ENGINE_UNIT_OK { totalRecs: 14, seo: 42, perf: 54 }`) covering `validateAndNormalizeAuditUrl` SSRF/port/scheme/IP blocking, `isPrivateOrReservedIp` IPv4/IPv6 CIDR detection, `extractHtmlTelemetry`, and `buildStructuredRecommendationsAndScores`.
- **`npm run build` (`vite build` + `node scripts/verify-build-artifacts.mjs`):** PASS (`31` canonical routes built cleanly, `verify:build` passed).
- **`npm run test:local-qa`:** PASS (`31×200`, `8×404`, `POST /api/admin/cwv-seo-audit` unauthenticated + invalid Bearer `401` assertions, `279` Playwright viewport checks, `/book-appointment/`, and `/69admin` interactive checks).
