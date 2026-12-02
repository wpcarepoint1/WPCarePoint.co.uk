# WPCarePoint.co.uk — Stage 3 Evidence Closure & Production Migration Preparation (`WPCP-P2.20-V01`)

**Prompt ID:** `WPCP-P2.20-V01`  
**Date:** `2026-12-01` *(DNS re-verification timestamp: `2026-12-02T07:05:46Z`)*  
**Stage & Task:** `Stage 2: Design & Development — Task 2.20: Stage 3 Evidence Closure & Production Migration Preparation`  
**Execution Mode:** **Documentation, Evidence Verification & Local Production Simulation Only** *(Zero UI features added, zero redesign, zero new animations, zero code/canonical/DNS/hosting/redirect/production mutations)*  
**Production Deployment Authorisation:** **`NOT AUTHORISED`**  
**Overall Stage 3 Launch Readiness Verdict:** **`NOT READY` (`NOT AUTHORISED`)**

---

## 1. Reconciled Project Records & Current Evidence Gate Status

### A. Project Record Reconciliation (`P2.16`–`P2.19`, Decisions `#1–#68`)
Inspected and reconciled `/PROJECT_STATUS.md`, `/PROMPT_REGISTER.md`, `/TASK_1_6_READINESS_REVIEW.md`, `/TASK_1_6_PROVISIONAL_RECONCILIATION.md`, `/TASK_2_13_READINESS_AND_WAYBACK_REPORT.md`, `/TASK_2_15_FIVERR_AND_CONVERSION_REPORT.md`, `/TASK_2_16_REDESIGN_AND_QA_REPORT.md`, `/TASK_2_17_MOTION_AND_QA_REPORT.md`, `/TASK_2_18_PERFORMANCE_AND_QA_REPORT.md`, and `/TASK_2_19_COMPONENT_INTEGRATION_AND_QA_REPORT.md`:

- **Local Frontend & Technical Baseline (`EVIDENCE VERIFIED`):**
  - Preserved **`Vite 8 + React 19 + TypeScript + Tailwind CSS v4`** (`Decision #53`) prerendered static build across **`16` canonical trailing-slash public routes** (including `/site-map/` per `#61`) + true `HTTP 404` (`dist/404.html` with `noindex, nofollow` and stripped canonical/`hreflang`/`og:url`).
  - Email-only `/contact/` (`contact@wpcarepoint.co.uk`, `RH1 4HW`, `0` `<form>`, `0` Resend/Postmark/Turnstile/Worker backend) and strict `Analytics OFF` (`0` tracking scripts, `0` `document.cookie`/`localStorage`/`sessionStorage`) preserved (`#44`, `#54`).
  - Commercial proof/pricing discipline preserved (`"Enquire for Pricing"`, `0` `£` figures, `0` unverified SLAs/`24/7`/`2019`/fabricated counts; Official Fiverr profile & portfolio linked cleanly externally per `#64`; `300+` owner-reported count excluded until exported/verified).
  - Studio redesign (`P2.16`), compositor-only CSS + singleton `IntersectionObserver` motion system (`P2.17`), production `NODE_ENV=production` bundle splitting & `CLS = 0` optimisation (`P2.18`), and selective `AuroraTextEffect` + `TextScrollMarquee` + `ScrollReveal` (`P2.19`) complete cleanly (`0` runtime `motion/react` imports, `18` media assets at `1.3M` in `src/assets/images/`, `1.3M` total `dist/assets/`).

### B. Consolidated Evidence Gate Matrix (`VER-01` – `VER-20`)

| Gate ID | Gate Name | Status (`2026-12-01`) | Blocking for Stage 3? | Current Basis / Remaining Blocker |
|---|---|---|---|---|
| **`VER-01` / `VER-02` / `VER-03`** | Official Contact (`contact@wpcarepoint.co.uk`, Email-Only) & `RH1 4HW` Contact Address | **UI Ready / Delivery Discrepancy Open** | **Yes** *(via `VER-17` DNS)* | Email-only channel (`#54`) & `RH1 4HW` (`/contact/` only, `#39`) verified in code; mailbox DNS integrity blocked under `VER-17`/`VER-18`. |
| **`VER-04`** | Legal Entity Name, Legal Structure & UK GDPR Data Controller/Processor Role | **`OPEN / BLOCKED`** | **Yes (Hard Blocker)** | Owner stated `Sole Trader` / `WPCarePoint UK` (`C-1`/`C-2`), **but no official documentary proof and Data Controller/Processor role (`C-6`) remain `UNRESOLVED`**. |
| **`VER-05`** | Companies House / Business Registration & UK VAT Registration | **`OPEN / BLOCKED`** | **Yes** *(Blocks `/terms-and-conditions/` & `£` fees)* | Both `"on process"` (`C-3`/`C-4`) with zero documentary proof; clarifies Sole Trader HMRC/UTR vs Ltd incorporation + VAT threshold/certificate. |
| **`VER-06`** | ICO Registration, Lawful Basis, Retention Periods, Fonts/Vendor Logs & Legal Review | **`OPEN / BLOCKED`** | **Yes (Hard Blocker)** | Local zero-tracking (`0` scripts/cookies) verified + external Google Fonts call (`fonts.googleapis.com` / `fonts.gstatic.com`) verified; **ICO (`"unsure"`), exact retention timelines (`"during ongoing work"`), Namecheap/Hostinger server log policies, & qualified legal sign-off remain open**. |
| **`VER-07`–`VER-11`** | Commercial Pricing (`Enquire`), VAT Fee Rule, Honest SLA Scope, Founding Year (`Omit`) | **`GATED SAFELY`** (`#58`) | **No** *(While `Enquire for Pricing` holds)* | Safe Release 1 placeholders (`"Enquire for Pricing"`, zero `24/7`/`<30 min`/`2019` claims) verified on all `16` routes. |
| **`VER-12`** | Client Reviews & Completed Project Counts (`300+` Statement) | **`GATED SAFELY`** (`#64`) | **No** | External official Fiverr links active; Fiverr `HTTP 403` blocked scraping (`P2.15`), so individual reviews/screenshots wait on owner exports. |
| **`VER-13` / `VER-16`** | Native Portfolio (`/wordpress-projects-portfolio`) & Pre-Hack Blog (`86`/`17` Indexed) | **`WAVE 2 DEFERRED`** (`#57`) | **No** | Intentionally excluded from Release 1 (`16` routes); unresolved `/blog/*` paths stay safe reversible `404` until recovered. |
| **`VER-14`** | Leadership Bios & `/leadership/` Disposition | **`GATED`** (`#56`) | **No** *(Edge rule only)* | Agency-level `/about/` active; `/leadership/` mapped to `410` once verified absent & Stage 3 host rules activate. |
| **`VER-15`** | Original GSC Performance `Pages.csv` (`Links = No Data`, `Not Indexed = SKIPPED`) | **`DEFERRED BY OWNER`** (`#36`) | **No** | Reconstructed `56`-row CSV, `305` Indexed (`2026-11-16`), and `766` Wayback baselines preserved verbatim. |
| **`VER-17`** | Email Mode (`Email-Only`) vs `contact@wpcarepoint.co.uk` Delivery Proof | **`OPEN / URGENT DISCREPANCY`** | **Yes (Hard Blocker)** | Form backend out of scope (`#54`); **live DoH re-verified on `2026-12-02T07:05Z` shows ZERO `MX`, `SPF`, `DMARC`, `DKIM` on active `dns-parking.com` zone**. |
| **`VER-18`** | Hostinger hPanel Plan, Deployment, Rollback, DNS/SSL & Edge `301`/`410`/`404` | **`OPEN / BLOCKED`** | **Yes (Hard Blocker)** | Hostinger plan unpurchased/unverified (`#55`), conflicting adapters untouched (`/public/.htaccess`, `/wrangler.jsonc`, `/vercel.json`, `/CNAME`, `deploy.yml` `#62`), NS vs `C-17`/`C-18` unresolved, & rollback untested. |
| **`VER-19` / `VER-20`** | Media Optimisation (`1.3M`, `17` WebP + `1` JPG) & `13/13` Service Capabilities (`#35`) | **`VERIFIED / OWNER-CONFIRMED`** | **No** | Complete across all `16` local routes. |

---

## 2. Read-Only Live DNS & Business Email (`contact@wpcarepoint.co.uk`) Verification

### A. Live DoH Query Results (`2026-12-02T07:05:46Z`, Read-Only)
*(Zero DNS records or nameservers modified; matches prior `2026-11-28` finding.)*

| DNS Query | Status | Observed Live Result | Interpretation & Conflict |
|---|---|---|---|
| `wpcarepoint.co.uk` **`NS`** | `NOERROR (0)` | `ns1.dns-parking.com.`, `ns2.dns-parking.com.` *(TTL `21600`; SOA `ns1.dns-parking.com. dns.hostinger.com. 2026112601`)* | **Contradicts `C-17` (Namecheap NS) & `C-18` (Cloudflare zone).** Authoritative DNS sits at **Hostinger DNS**, not Namecheap and not Cloudflare. |
| `wpcarepoint.co.uk` **`A`** | `NOERROR (0)` | `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153` *(TTL `14400`)* | Points directly to **GitHub Pages** IPv4 anycast IPs (**zero Cloudflare proxy**). |
| `wpcarepoint.co.uk` **`AAAA`** | `NOERROR (0)` | **Empty** (`Answers: []`) | IPv6 not configured on GitHub Pages apex. |
| `www.wpcarepoint.co.uk` **`CNAME`** | `NOERROR (0)` | `wpcarepoint1.github.io.` *(TTL `14400`)* | Resolves `www` directly to GitHub Pages. |
| `wpcarepoint.co.uk` **`MX`** | `NOERROR (0)` | **Empty** (`Answers: []`, SOA authority only) | **CRITICAL:** No inbound mail exchanger (`MX`) is published by the active `dns-parking.com` zone! |
| `wpcarepoint.co.uk` **`TXT`** | `NOERROR (0)` | **Empty** (`Answers: []`, SOA authority only) | **CRITICAL:** No `v=spf1` sender policy record exists on root apex. |
| `_dmarc.wpcarepoint.co.uk` **`TXT`** | `NXDOMAIN (3)` | **Empty / Non-Existent** | No DMARC authentication policy exists. |
| `default._domainkey.wpcarepoint.co.uk` **`TXT`**<br>`privateemail._domainkey.wpcarepoint.co.uk` **`TXT`** | `NXDOMAIN (3)` | **Empty / Non-Existent** | No detectable DKIM public key selector on those standard names (exact custom selector name must be exported from Namecheap Private Email panel). |
| `mail.wpcarepoint.co.uk` **`A`**<br>`autodiscover.wpcarepoint.co.uk` **`CNAME`** | `NXDOMAIN (3)` | **Empty / Non-Existent** | No webmail/autodiscover subdomains configured on the active DNS zone. |

### B. Root Cause Summary & Risk Assessment
- Owner Statement `C-11` identifies **Namecheap Private Email** as the provider and `C-12` states `contact@wpcarepoint.co.uk` works, while `C-19` states `MX`/`SPF`/`DKIM`/`DMARC` were configured.
- Because the domain registrar was pointed to Hostinger's `ns1/ns2.dns-parking.com` (`SOA 2026112601`), Namecheap's internal DNS records (`BasicDNS` / `Private Email` auto-records) are **no longer authoritative**, leaving the public Internet with **zero `MX`, `SPF`, or `DMARC` records** for `@wpcarepoint.co.uk`.
- External mail senders (clients emailing `contact@wpcarepoint.co.uk` from Gmail, Outlook, Microsoft 365, etc.) cannot route mail cleanly without an authoritative `MX` record, and replies sent *from* Private Email risk spam-folder rejection or bounce without matching `SPF`/`DKIM`/`DMARC`.
- **Gate Status:** **`OPEN / URGENT BLOCKER`** (`VER-17` & `VER-18-C`).

### C. Exact Owner Verification Steps (Read-Only Check First — No Credentials Shared)
1. **Confirm Registrar Nameservers:** Log into the domain registrar (Namecheap or Hostinger domain panel) and inspect read-only which nameservers are active (`ns1/ns2.dns-parking.com` vs Namecheap `dns1.registrar-servers.com` vs Cloudflare) and whether DNS control is intentionally meant to live at Hostinger or Cloudflare.
2. **Export Existing Mail Settings (No Passwords):** Log into **Namecheap Private Email** admin/DNS portal (and Namecheap `Advanced DNS` history if records still exist there) and copy/screenshot the exact non-secret DNS targets required:
   - `MX` hostnames & priorities (typically Namecheap Private Email `mx1.privateemail.com` prio `10` & `mx2.privateemail.com` prio `10` — **verify exact account values from Namecheap portal rather than assuming**)
   - `SPF` `TXT` record string (`v=spf1 ...`)
   - `DKIM` selector name (`..._domainkey`) & public key `TXT` value
   - `_dmarc` `TXT` policy (`v=DMARC1; ...`)
3. **Inspect Active Hostinger DNS Zone (`hPanel -> Domains -> DNS / Nameservers`):** Confirm read-only whether any `MX`/`TXT` records exist in Hostinger or if the zone only contains GitHub Pages `A`/`CNAME` entries.
4. **Restore Mail DNS (Owner Action Only After Verification) & End-to-End Test:**
   - Once the owner/host verifies which DNS provider remains authoritative (`Hostinger DNS` now, or `Cloudflare` later), add the exact verified `MX`/`SPF`/`DKIM`/`DMARC` records on that authoritative zone only.
   - Wait for TTL expiry (`>= 600s`–`14400s`), re-verify publicly with `dig MX wpcarepoint.co.uk` / `dig TXT wpcarepoint.co.uk` / `dig TXT _dmarc.wpcarepoint.co.uk` / `dig TXT <selector>._domainkey.wpcarepoint.co.uk`, and run a live round-trip mail test from an external Gmail/Outlook account to `contact@wpcarepoint.co.uk` and back, checking `Authentication-Results` headers (`spf=pass`, `dkim=pass`, `dmarc=pass`).

---

## 3. Legal & GDPR Evidence Closure Matrix (`VER-04` – `VER-06`)

*Governance Constraint (`#6`, `#24`, `#44`, `#54`, `#58`): Zero placeholder legal pages (`/privacy-policy/`, `/cookie-policy/`, `/terms-and-conditions/`) exist in `src/` or `dist/`. Gate remains **`OPEN / BLOCKED`** until official documentary evidence and qualified UK legal advisor sign-off are supplied.*

| Gate ID | Required Legal / Compliance Area | What Exists Today | Exact Missing Evidence Blocking Publication | Verification Needed to Close |
|---|---|---|---|---|
| **`VER-04`** | **Legal Entity & Statutory UK Business Disclosure** | Brand `WPCarePoint`, address `RH1 4HW` (`/contact/` only per `#39`), owner statements `Sole Trader` & `WPCarePoint UK` (`C-1`/`C-2`). | 1. Exact legal trading wording under Business Names rules (`[Full Legal Name] trading as WPCarePoint UK` vs incorporated name).<br>2. Documentary proof matching HMRC or Companies House. | Written legal/accountant confirmation + non-secret trading/registration proof. |
| **`VER-04`** | **UK GDPR Data Controller vs Processor Capacity** | `C-6`: **`UNRESOLVED`**. Email-only channel (`contact@wpcarepoint.co.uk`, `0` web forms). | Legal classification separating: **(a)** Website & enquiry email Data Controller vs **(b)** Client WordPress care/hosting Processor role under UK GDPR Art. 28 (DPA scope). | Qualified UK privacy advisor written role determination. |
| **`VER-05`** | **Registration & UK VAT Status** | `C-3`/`C-4`: Both **`"on process"`**. Active site cleanly uses `"Enquire for Pricing"` (`0` `£` values). | 1. Resolve Companies House ambiguity (Sole Traders do not have a Companies House number; supply HMRC/UTR trading confirmation OR `Ltd` Certificate of Incorporation + reg office).<br>2. Official VAT `GB` number OR non-VAT threshold confirmation. | Documentary HMRC / Companies House / VAT registration confirmation (`+ VER-08` pricing rule if publishing fees later). |
| **`VER-06`** | **ICO Registration / Exemption Status** | `C-5`: **`"unsure"`**. | Official ICO register reference (`ZA`/`ZB`/`C...`) **or** saved ICO Data Protection Fee self-assessment exemption record. | Owner self-assessment output + advisor verification. |
| **`VER-06`** | **Processing Purposes & Numerical Retention Schedule** | Code scan confirms **`0` forms, `0` analytics, `0` first-party cookies/`localStorage`**. `C-8` states *"during ongoing work"* (no numbers). | Approved UK GDPR Art. 13 table with **exact numeric timelines & purge triggers** for: unconverted enquiry emails, client correspondence/contracts, UK tax records, and host/CDN HTTP access logs. | Owner + legal advisor signed retention schedule. |
| **`VER-06`** | **Sub-Processors, Google Fonts External Request & Host Logs** | Code scan verified external CSS/font requests to `fonts.googleapis.com` & `fonts.gstatic.com`. Email host = `Namecheap Private Email` (`C-11`); active static host = GitHub Pages / planned Hostinger. | 1. Decide in Stage 2 (`P2.21`/pre-launch): **Self-host WOFF2 fonts** in `dist/` **OR** retain Google Fonts CDN & disclose IP/UA transfer + UK-US transfer mechanism.<br>2. Collect official log-retention & DPA summaries for Namecheap Private Email, Hostinger hPanel (once chosen), & Cloudflare (if proxied). | Font hosting decision + vendor log/DPA confirmation. |
| **`VER-06`** | **PECR Cookies & Qualified Legal Sign-Off** | `0` client analytics/marketing scripts (`#44`, `#54`). | Audit edge/host essential security cookies (Hostinger LiteSpeed vs Cloudflare `__cf_bm` if enabled) + formal UK legal review of `/privacy-policy/`, `/cookie-policy/`, & `/terms-and-conditions/`. | Written legal advisor approval before any Stage 2 legal route build. |

---

## 4. Hostinger hPanel Migration & Technical Preparation Checklist (`VER-18`)

*Boundary: Zero hosting purchase, DNS change, workflow retargeting, or `.htaccess`/adapter modification is performed now. All conflicting adapters remain logged in workspace awaiting Hostinger plan verification.*

### Current Conflicting Repository Files (Do NOT Deploy As-Is to Hostinger)
1. **`/public/.htaccess` (`9` lines):** Rewrites every missing file/directory path to `/index.html` with `HTTP 200` (**Soft-`404` hazard** that disables `dist/404.html` and interferes with `301`/`410` rules if uploaded raw to Hostinger Apache/LiteSpeed!).
2. **`/wrangler.jsonc` (`line 9`):** Sets `"not_found_handling": "single-page-application"` (Cloudflare Soft-`404` hazard if Cloudflare Pages Assets ever runs without Worker/`404-page`).
3. **`/vercel.json`:** Legacy `/services/:slug* -> /index.html` Vercel rewrite (unused for Hostinger).
4. **`/CNAME` & `/public/CNAME`:** Contains `wpcarepoint.co.uk` strictly for GitHub Pages custom-domain binding.
5. **`/.github/workflows/deploy.yml`:** Triggers on `push: [main]` + `workflow_dispatch:` (`Decision #62`) deploying `./dist` to **`github-pages` (`actions/deploy-pages@v4`)**, **not** Hostinger hPanel.

### 10-Point Hostinger hPanel Pre-Migration Verification & Preparation Checklist

| # | Migration Area | Required Hostinger Verification & Action Before Cutover | Status |
|---:|---|---|---|
| **1** | **Hosting Plan Verification** | Confirm exact purchased Hostinger hPanel tier (Web / Business / Cloud / VPS), UK/EU datacentre region, LiteSpeed/Apache engine version, document root (`public_html`), included SSL/CDN options, & official HTTP access/error log retention duration (`VER-06`). Never assume SSH, Git, or Node support before purchase. | **`OPEN / UNPURCHASED`** |
| **2** | **Deployment Method** | Identify exact non-secret transport supported on the purchased plan (`SSH + rsync`, `FTPS`, `Hostinger hPanel Git`, or `Hostinger API/CLI`). Retarget `/.github/workflows/deploy.yml` to enforce `npm ci && npm run lint && npm run build` (`vite build && npm run verify:build`) as hard aborts before deploying `dist/`, storing credentials strictly in GitHub Actions Encrypted Secrets (**never** in repo/chat). | **`BLOCKED`** |
| **3** | **Backup & Restore Verification** | Before touching DNS or origin files: take a **complete downloadable backup** of current live Namecheap cPanel site + email settings (`C-20`) AND verify Hostinger's automatic/manual backup restore tool works cleanly in a dry-run test. Retain Namecheap origin untouched for `7–14` days post-cutover. | **`OPEN / UNTESTED`** |
| **4** | **Rollback Procedure** | Because the owner accepted not maintaining a separate staging server (`C-21`), document & dry-test an **atomic rollback** before Stage 3 cutover: either atomic release-directory symlink/swap (`releases/<timestamp>` -> `public_html`) on Hostinger OR instant verified restore of the last known-good `dist/` tarball + previous `.htaccess` (and keeping GitHub Pages DNS fallback details documented in case DNS switchback is needed). Failed CI builds must never touch production. | **`OPEN / UNTESTED`** |
| **5** | **HTTPS & Canonical Domain** | Ensure valid Hostinger AutoSSL/Let's Encrypt (or Cloudflare `Full (Strict)` if proxied behind Cloudflare) covers both `wpcarepoint.co.uk` and `www.wpcarepoint.co.uk`. Enforce **single-hop** canonical `https://wpcarepoint.co.uk/<route>/` across `http://`, `www.`, and non-trailing-slash variants (`#29`). | **`OPEN`** |
| **6** | **Redirect Implementation (`301` / `410`)** | Replace `/public/.htaccess` SPA catch-all rewrite with verified Hostinger LiteSpeed/Apache `mod_rewrite` rules (or Cloudflare Worker/Bulk Redirects if Cloudflare proxy is active in front of Hostinger). Verify **exact syntax compatibility** on LiteSpeed (`[R=301,L]`, `[R=410,L]`, order of rules) so `410` spam fires *before* trailing-slash normalisation (`0` redirect chains). | **`OPEN`** |
| **7** | **Static Assets & Prerendered Routes** | Confirm static upload of `dist/` places: root `index.html`, all `15` nested `<route>/index.html` directories (`DirectoryIndex index.html` enabled without forcing `/index.html` into canonical URLs), `/assets/*` hashed bundles + `18` WebP/JPG files (`1.3M`), cleanly removing `/public/CNAME` and stale `/public/.htaccess` SPA catch-all. Set strong cache headers for immutable `/assets/*` and short/revalidated headers for `.html`. | **`LOCAL DIST READY / HOST UNVERIFIED`** |
| **8** | **True `404` Behaviour** | Configure `ErrorDocument 404 /404.html` (ensuring Apache/LiteSpeed serves `dist/404.html` with **`HTTP 404 Not Found`** and **`Header set X-Robots-Tag "noindex, nofollow"`**, **NOT** `HTTP 200` `index.html` and **NOT** redirecting 404s to `/`). Verify `dist/404.html` preserves `<meta name="robots" content="noindex, nofollow">` and lacks canonical/hreflang/`og:url`. | **`LOCAL 404 READY / HOST UNVERIFIED`** |
| **9** | **`sitemap.xml` & `robots.txt`** | Verify live `https://wpcarepoint.co.uk/sitemap.xml` serves `HTTP 200` (`application/xml`, exact `16` `<loc>` URLs), `/robots.txt` serves `HTTP 200` (`text/plain`, pointing to `https://wpcarepoint.co.uk/sitemap.xml`), and `/llms.txt` + `/llms-full.txt` match the `16` public routes. Resubmit `sitemap.xml` in Google Search Console only after cutover HTTP checks pass. | **`LOCAL FILES READY`** |
| **10** | **Email Continuity (`contact@`)** | **Zero-downtime email priority:** Confirm & restore verified Namecheap Private Email **`MX`, `SPF`, `DKIM`, `DMARC`** records on the authoritative DNS zone *before* changing website `A`/`CNAME` records to Hostinger, ensure Hostinger hPanel Email Routing for `wpcarepoint.co.uk` is set to **Remote Mail Exchanger** (never intercepting `@wpcarepoint.co.uk` locally on Hostinger unless mailbox migration is explicitly planned!), and re-verify live mail receipt immediately after DNS cutover. | **`URGENT BLOCKER`** |

---

## 5. Legacy Redirect & URL Inventory Review (Unactivated — Stage 3 Gated)

*Rules enforced (`#9`, `#25`, `#27`, `#28`, `#29`, `#34`, `#40`, `#56`, `#57`, `#63`): Single-hop only; zero redirect chains or loops; zero bulk redirects to `/`; zero unverified spam pattern guessing; all rules unactivated locally and live.*

### A. Single-Hop `301` Legacy Service & Utility Mappings (`12` Approved / Confirmed Candidates)

| # | Legacy Source Path *(With & Without `/`)* | Approved / Candidate Status | Canonical Target URL *(Single Hop)* | Destination Relevance Check (`16` Built Routes) | Chain & Loop Check |
|---:|---|---|---|---|---|
| 1 | `/wordpress-maintenance-support` | **`301` (`#56`)** | `https://wpcarepoint.co.uk/services/website-care-support/` | **Exact match:** Ongoing care tiers (`Essential`/`Advanced`/`Elite`), updates, backups & Quick Fix (`#16` amended). | Direct 1-hop; target is canonical `200` (`0` loop). |
| 2 | `/wordpress-security-emergency-support` | **`301` (`Outcome A`, `#63`)** | `https://wpcarepoint.co.uk/services/website-care-support/` | **Exact match verified (`20260215043121`):** Malware/hack recovery (`wc-faq-5`), `#care-emergency`, `#one-off-fixes`. | Direct 1-hop; matches `75` Imp URL cleanly. |
| 3 | `/wordpress-hacked-site-repair` | **`301` (Provisional parity)** | `https://wpcarepoint.co.uk/services/website-care-support/` | **Exact match:** Covered under `Capability 02` & `#care-emergency` / `wc-faq-5`. | Direct 1-hop; distinct source/target. |
| 4 | `/wordpress-design-development` | **`301` (`#56`)** | `https://wpcarepoint.co.uk/services/website-development/` | **Exact match:** Leads with WordPress Gutenberg & custom web engineering. | Direct 1-hop (`0` loop). |
| 5 | `/woocommerce-development` | **`301` (`#56`)** | `https://wpcarepoint.co.uk/services/ecommerce-development/` | **Exact match:** Dedicated WooCommerce HPOS, UK VAT & Stripe/shipping section. | Direct 1-hop (`0` loop). |
| 6 | `/wordpress-seo-speed-optimization` *(US spelling)* | **`301` (`#40`)** | `https://wpcarepoint.co.uk/wordpress-speed-optimisation/` | **Owner-approved match (`#40`):** Preserves WP Core Web Vitals & speed intent. | Combine non-slash + `http`/`www` -> target in **1 hop**. |
| 7 | `/wordpress-speed-optimization` *(US variant)* | **`301` (Canonical spell parity)** | `https://wpcarepoint.co.uk/wordpress-speed-optimisation/` | **Exact match:** US spelling -> `en-GB` canonical speed page. | Direct 1-hop (`0` loop). |
| 8 | `/services/generative-engine-optimisation` | **`301` (`#34` Option B)** | `https://wpcarepoint.co.uk/services/ai-search-optimisation/` | **Exact match:** GEO + AIO unified per Decision `#34`. | Direct 1-hop; retired `2026-11-21` slug. |
| 9 | `/services/ecommerce-website-development` | **`301` (`2026-11-21` sitemap slug)** | `https://wpcarepoint.co.uk/services/ecommerce-development/` | **Exact match:** Shorter Stage 2 canonical slug. | Direct 1-hop; closes Edge parity gap. |
| 10 | `/services/ai-automation-business-process-automation` | **`301` (`2026-11-21` sitemap slug)** | `https://wpcarepoint.co.uk/services/ai-business-automation/` | **Exact match:** Shorter Stage 2 canonical slug. | Direct 1-hop; closes Edge parity gap. |
| 11 | `/wordpress-services` | **`301` (Indexed legacy hub)** | `https://wpcarepoint.co.uk/services/` | **Exact match:** Legacy agency services index -> new 5-pillar `/services/` Hub. | Direct 1-hop (`0` loop). |
| 12 | `/contact-us` & `/book-a-consultation` | **`301` (`#54` email-only contact)** | `https://wpcarepoint.co.uk/contact/` | **Match:** Both lead to UK enquiry options (`contact@wpcarepoint.co.uk`, `RH1 4HW`, consultation brief). | Direct 1-hop; note `/about-us` -> `/about/` (`301`) completes legacy parity. |

*(Plus canonical normalisation: `http://` -> `https://`, `www.wpcarepoint.co.uk` -> `wpcarepoint.co.uk`, and non-trailing-slash `<route>` -> `/<route>/` executed in one single combined rule for all `16` routes; note `/site-map/` is an active **`HTTP 200`** route per `#61` and must NOT be redirected.)*

### B. `410 Gone`, `Hold / Review`, and `DO NOT REDIRECT` Groups

| URL / Group | Decision | Reason & Required Rule Ordering |
|---|---|---|
| **`/leadership/`** | **`410 Gone`** (`#56`) | No verified team bios exist (`VER-14` / `/about/` stays agency-level); exact rule only. |
| **Confirmed Casino & Injected Spam (`258`+ indexed incl. `9` root-level `/fatpirate-*`, `/pinco-*`, `/pin-up-*`, `/olimp-*`, `/ronycasino-*` + `#20`, `#31`, `#36`, `#45` + `622` post-hack `/blog/*` WB paths)** | **`410 Gone`** (`#28`, `#57`) | **CRITICAL ORDERING:** Evaluate `410` spam & `/page/3\|4\|6/` rules **BEFORE** trailing-slash `301` normalisation (otherwise `/fatpirate-...` -> `/fatpirate-.../` -> `410` creates an unnecessary 2-hop chain!). Because `9` spam paths sit at root `/`, a `/blog/*`-only pattern is insufficient. Do **NOT** invent speculative spam slugs beyond verified lists. |
| **Pagination (`/blog/category/wordpress/page/3/`, `/page/4/`, `/page/6/`)** | **`410 Gone`** | Deep archive pagination from compromised WP install. |
| **Pre-Hack Blog Posts (`86` WB / `17` Indexed / `28` CSV), `19` Categories, `24` Tags, `/blogs/`, `6` Uncertain `305` URLs** | **`HTTP 404` Hold (`DO NOT 410 / DO NOT BULK 301`)** (`#25`, `#28`, `#57`) | Assigned to **Wave 2** (`VER-16`); keep reversible `HTTP 404` until individual audit/recovery is complete so recoverable URLs (`17` indexed posts) are never permanently de-indexed via `410`. |
| **`/rgc/*` Medical / Doctor URLs (`16` rows in reconstructed CSV; `0` in `305` Indexed & `0` in `766` WB)** | **`NO DECISION` (`404`, `DO NOT REDIRECT`)** | Likely dataset cross-contamination (`#31`); zero topic relevance to WPCarePoint; do not add `301` or `410` without verified `Pages.csv` ownership proof. |

---

## 6. Local Production Migration Simulation Results (`2026-12-01`)

> **CRITICAL DISCLAIMER:** All checks below were executed strictly locally against the compiled `/dist` bundle (via both Express `npm run test:local-qa` and a zero-fallback static HTTP file server simulating static hosting of `dist/`). **Local tests do NOT verify live Hostinger LiteSpeed/Apache server configuration, live `.htaccess`, live DNS/email delivery, or live Cloudflare/origin production responses.**

### A. Build, Artifact & Express QA Suite
- **`npm run build` (`NODE_ENV=production vite build && npm run verify:build`):**
  - Compiled `1,698` modules in `916ms`; `0` `>500 kB` chunk warnings (`dist/assets/react-vendor-*.js` `218.25 kB` / `68.14 kB` gzip; `dist/assets/HomePageView-*.js` `45.08 kB` / `9.76 kB` gzip; `dist/assets/index-*.css` `89.15 kB` / `14.96 kB` gzip).
  - `verify:build` passed (`16` routes, preserved `noindex` `dist/404.html`, `16`-URL `sitemap.xml` parity, zero staging/internal leaks).
- **`npm run test:local-qa` (`scripts/qa-local-server.mjs`):**
  - `16/16` canonical routes -> **`HTTP 200`**
  - `6/6` unknown paths -> **`HTTP 404`** + **`X-Robots-Tag: noindex, nofollow`**
  - `/sitemap.xml`, `/robots.txt`, `/llms.txt`, `/llms-full.txt` -> verified valid
  - **`112/112` Playwright route-viewport checks (`16` routes × `7` viewports `1440px`–`320px`)** + `404` DOM/round-trip, FAQ accordion, Contact email-only, `/site-map/`, `P2.17` motion/reduced-motion, and `P2.18` chunk isolation/mobile-ambient/font checks passed.

### B. Strict Static `dist/` Migration Simulation (`http` Static Server, Zero Express Fallback)

| Simulation Check | Observed Result |
|---|---|
| **All `16` Canonical Routes (`dist/<route>/index.html`)** | **`16 / 16` (`100%`) returned `HTTP 200`** |
| **Canonical `<link rel="canonical">` Parity** | **`16 / 16` (`100%`) matched `https://wpcarepoint.co.uk<route>`** |
| **Internal `<a href="/...">` Resolution (`16` routes)** | **`693 / 693` valid (`0` broken internal links)** |
| **Media & Hero Image Loading (`dist/` static assets)** | **`18 / 18` rendered images loaded (`complete === true`, `naturalWidth > 0`, `0` broken images)** |
| **`contact@wpcarepoint.co.uk` `mailto:` Presence** | **`16 / 16` routes (`100%`) expose `mailto:contact@wpcarepoint.co.uk`** |
| **Official Fiverr Portfolio & Reviews Gateway (`/`)** | **`PASS`** (`https://www.fiverr.com/hdhiren` & `/users/hdhiren/portfolio` present with `target="_blank"` & `rel="noopener..."`) |
| **Unknown Path `404` Behaviour (`/wordpress-security-emergency-support/`)** | **`HTTP 404` + `X-Robots-Tag: noindex, nofollow` + `<meta name="robots" content="noindex, nofollow">`** *(via simulated static `404.html`; Hostinger `.htaccess` must replicate this and overwrite `public/.htaccess` Soft-`404`!)* |
| **Static `/sitemap.xml` & `/robots.txt`** | **`16` `<loc>` URLs in `sitemap.xml`; `robots.txt` includes `Sitemap: https://wpcarepoint.co.uk/sitemap.xml`** |
| **Reduced-Motion Behaviour (`reducedMotion: 'reduce'`)** | **`.wpc-aurora-text` `animationName: "none"`, `.wpc-text-marquee-track` `animationName: "none"`** |

---

## 7. Prioritised Owner Action List (Required Before `WPCP-P2.21` Migration Planning)

1. **URGENT (`VER-17` / `VER-18`):** Inspect registrar DNS, **Namecheap Private Email** DNS records, and the active **Hostinger `ns1/ns2.dns-parking.com` zone** read-only. Restore verified `MX`, `SPF`, `DKIM`, and `DMARC` records onto the authoritative zone and test external send/receive on `contact@wpcarepoint.co.uk` (`spf=pass`, `dkim=pass`, `dmarc=pass`). Confirm whether DNS will remain on Hostinger or move to Cloudflare.
2. **Legal & GDPR Evidence (`VER-04`–`VER-06`):** Supply official Sole Trader / Ltd registration + VAT outcome (`"on process"`), UK privacy advisor confirmation of Data Controller/Processor capacity, ICO registration number or formal exemption, exact numerical retention schedule, Google Fonts self-host vs CDN disclosure decision, and legal review sign-off for `/privacy-policy/`, `/cookie-policy/`, & `/terms-and-conditions/`.
3. **Hostinger Purchase & Verification (`VER-18`):** Once the Hostinger hPanel plan is purchased, share **non-secret** plan specs (plan tier, supported deploy method SSH/FTPS/Git, LiteSpeed/Apache `.htaccess` `301`/`410`/`ErrorDocument 404` confirmation, backup/restore tool, and server HTTP log retention period).
4. **Redirect & Backup Sign-Off:** Confirm the Stage 3 `301` list (Section 5A), `410` list (`/leadership/` + verified casino/spam paths), and pre-cutover Namecheap full backup availability (`C-20`) so a future **`WPCP-P2.21`** task can prepare exact Hostinger/CI configs and rollback drills ahead of formal Stage 3 authorisation.

---

**Final Stage 3 Readiness Declaration:** **`NOT READY` / `NOT AUTHORISED` for production deployment.**
