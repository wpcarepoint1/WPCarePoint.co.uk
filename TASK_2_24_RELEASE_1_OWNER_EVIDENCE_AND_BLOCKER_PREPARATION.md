# WPCP-P2.24-V01: Release 1 Owner Evidence Collection & Stage 3 Blocker Resolution Preparation

**Prompt ID:** `WPCP-P2.24-V01`  
**Project:** WPCarePoint.co.uk Rebuild  
**Date:** `2026-12-02`  
**Stage & Task:** Stage 2 — Design & Development (`Task 2.24: Release 1 Owner Evidence Collection & Stage 3 Blocker Resolution Preparation`)  
**Execution Mode:** Strictly **Local, Read-Only Evidence Collection & Blocker Preparation Only**  
**Stage 3 Authorisation Status:** **`NOT AUTHORISED`**  

---

## 1. Governance Scope, Baseline Inspection & Mandatory Guardrails

### A. Inspected Repository Baseline (`2026-12-02`)
Before compiling this preparation package, the following repository governance documents, evidence files, and deployment configurations were directly inspected:
- **Governance & Audit Baseline:** `/PROJECT_STATUS.md` (lines `1–253`, `Decisions #1–#74`, `VER-01`–`VER-20`), `/PROMPT_REGISTER.md` (Parts A–C through `WPCP-P2.23-V01`), `/TASK_2_23_RELEASE_1_FINAL_EVIDENCE_AND_READINESS_REVIEW.md`, `/OWNER_DECISION_PACK.md`, `/TASK_1_6_READINESS_REVIEW.md`, `/TASK_2_13_READINESS_AND_WAYBACK_REPORT.md`, `/TASK_2_20_EVIDENCE_CLOSURE_AND_MIGRATION_PREP.md`, and `/TASK_2_20_2_EMAIL_DEFERRAL_AND_WEBSITE_CONTINUATION.md`.
- **Evidence Directory:** `/evidence/` (sole stored artifact: `/evidence/Paste_November_23__2026_-_7_51PM_72c06835` — historical `305` Indexed Pages snapshot). Zero new owner legal, tax, ICO, or Hostinger purchase documents exist anywhere in `/` or `/evidence/`.
- **Deployment, Build & Host Configurations:** `/public/.htaccess`, `/public/CNAME`, `/CNAME`, `/wrangler.jsonc`, `/vercel.json`, `/.github/workflows/deploy.yml`, `/vite.config.ts`, `/package.json`, `/public/robots.txt`, `/public/sitemap.xml`, `/scripts/verify-build-artifacts.mjs`, `/public/assets/aistudio/` (`6` PNGs, `511K`), and compiled `/dist/`.

### B. Strict Non-Modification & `VER-17` Hold Boundaries Enforced
- **`VER-17` Status Lock (`Decision #72`):** Business email DNS recovery (`MX`, `SPF`, `DKIM`, `DMARC`), Namecheap Private Email exports, and email troubleshooting for `contact@wpcarepoint.co.uk` remain **strictly `ON HOLD`**. Zero email evidence was requested, inspected, or modified during this task.
- **Protected Website Infrastructure:** Live DNS, nameservers (`ns1/ns2.dns-parking.com`), GitHub Pages `A` (`185.199.108–111.153`) and `www` `CNAME` (`wpcarepoint1.github.io.`), hosting accounts, and CI workflows remain untouched.
- **Zero Code, Dependency, Legal or Redirect Edits:** Zero changes made to `src/`, `package.json`, `bun.lock`, `index.html`, `server.ts`, `vite.config.ts`, `.htaccess`, `CNAME`, `wrangler.jsonc`, `vercel.json`, or `deploy.yml`; zero legal pages published; zero `301`/`410` redirects activated.
- **Decision Integrity:** `Decisions #1–#74` are preserved verbatim; **`Decision #75` was NOT created**. No owner evidence, legal advice, or approvals were invented.

### C. Gate Numbering Cross-Reference Note (`VER-04`, `VER-05`, `VER-06`)
To ensure full fidelity to both the `WPCP-P2.24-V01` prompt instructions and canonical `/PROJECT_STATUS.md` records:
- Canonical project governance (`PROJECT_STATUS.md` Section 3 & `TASK_2_13_READINESS_AND_WAYBACK_REPORT.md` Section 5) maps:
  - **`VER-04`:** Legal Entity Name, Legal Structure (`Sole Trader` vs `Ltd`) & UK GDPR Data Controller/Processor role (`VER-04-A` & `VER-04-B`);
  - **`VER-05`:** Companies House / Business Registration & UK VAT status (`VER-05-A` & `VER-05-B`);
  - **`VER-06`:** ICO Registration/Exemption, Lawful Basis, Exact Retention Schedule, Vendor/Hosting Logs, Font Transfers & Legal Policy Sign-Off (`VER-06-A`–`VER-06-D`).
- Because Objectives 1–3 of `WPCP-P2.24-V01` reference UK GDPR Controller/Processor under `VER-05` and VAT alongside ICO/retention/logs under `VER-06`, all required items are documented completely below with explicit cross-references so neither governance taxonomy is obscured or altered.

---

## 2. Missing Owner-Provided Business Entity Evidence (`VER-04`)

### A. Verified Local Baseline vs Unverified Owner Statements
| Fact Category | Verified Repository State (`2026-12-02`) | Unverified Owner Statement (`Decision #59`, `2026-11-27`) | Missing Evidence Required |
|---|---|---|---|
| **Brand / Trading Name** | `/contact/` & Schema display brand `WPCarePoint` (`VER-03` allows brand + `RH1 4HW` on `/contact/` only) | `C-2`: Legal business name stated as **`WPCarePoint UK`** | Documentary proof establishing exact legal trading wording required on `/privacy-policy/`, `/terms-and-conditions/`, and site footer disclosures. |
| **Legal Structure** | No legal structure verified anywhere in repo | `C-1`: Business structure stated as **`Sole Trader`** | Written documentary confirmation matching tax/company records (`[Individual Full Legal Name] trading as WPCarePoint UK` under Companies Act 2006 / Business Names rules, OR certificate of incorporation if `Ltd`). |
| **Business Registration Status** | No registration or HMRC reference in repo | `C-3`: Business registration & Companies House described as **`"on process"`** | Clarify whether HMRC Sole Trader registration is pending or a Private Limited Company (`Ltd`) incorporation is actually in flight *(note: Companies House numbers apply to `Ltd`/`LLP`, not Sole Traders)*. |
| **Registered / Trading Address Scope** | `Robert Denholm House, Bletchingley Road, Nutfield RH1 4HW, United Kingdom` approved **solely** for `/contact/` (`Decision #39`) | `RH1 4HW` is owner-confirmed as correspondence address | Confirm whether `RH1 4HW` is also the statutory trading/registered service address for legal notices (`/privacy-policy/` & `/terms-and-conditions/`), or if a separate registered office applies upon incorporation. |

### B. Exact Non-Secret Documents Needed From Owner (`VER-04`)
1. **If remaining a UK Sole Trader:** Redacted non-secret confirmation of HMRC Sole Trader trading registration (showing legal individual full name + trading name `WPCarePoint UK` and active trading start date — **hide UTR/bank/NI secrets**), plus confirmation of exact UK Business Names disclosure wording (`[Owner Legal Name] t/a WPCarePoint UK`).
2. **If incorporating as a UK Private Limited Company (`Ltd`):** Official **Companies House Certificate of Incorporation** + `8`-character Company Number + official Registered Office address + country of registration (`England & Wales` / `Scotland` / `NI`).

---

## 3. Outstanding UK GDPR Controller / Processor Determinations *(Prompt Obj. 2 `VER-05` Ref / Canonical `VER-04-B`)*

Per `Decision #59` (`C-6`), the owner previously left Data Controller / Processor capacity **`UNRESOLVED`**, and governance explicitly locks that **operational control or site security maintenance does not automatically establish a legal UK GDPR role**.

### Required Legal Role Determinations Before Legal Pages Can Be Drafted
1. **Capacity A — Public Website & Direct B2B Enquiries (`Data Controller` Role):**
   - Verified code state: Release 1 has **`0` `<form>` tags**, **`0` analytics scripts**, **`0` cookies/`localStorage`**, and **`0` external Google Fonts requests** (`P2.21`–`P2.22`).
   - Required determination: Qualified UK privacy/legal advisor must confirm the exact legal entity acting as **UK GDPR Data Controller** for:
     - Essential HTTP access/security logs generated by the live host/CDN (`GitHub Pages` currently -> `Hostinger` / `Cloudflare` planned);
     - Direct B2B enquiry emails initiated by prospects to `contact@wpcarepoint.co.uk` (`VER-01`).
2. **Capacity B — Client Website Care, Migrations, Backups & Support (`Controller` vs `Art. 28 Processor` Role):**
   - WPCarePoint offers WordPress maintenance, encrypted off-site backups, malware/hack cleanup, WooCommerce builds, and automation consulting (`/services/website-care-support/`, `/services/ecommerce-development/`, `/services/ai-business-automation/`).
   - Required determination: Qualified UK legal advisor must define:
     - When WPCarePoint acts as **Data Controller** (e.g., own B2B client billing/account administration and support tickets);
     - When WPCarePoint acts as **Data Processor** (e.g., accessing client WordPress databases, backups, or WooCommerce customer data on a client's behalf under **UK GDPR Art. 28**), and whether a client **Data Processing Addendum (`DPA`)** must accompany `/terms-and-conditions/`.
3. **Privacy Governance Roles & UK/EEA Transfers:**
   - Written confirmation on whether any **DPO** appointment is required (unlikely for small agency, but must be advisor-assessed, not assumed) or **UK/EEA Representative**, plus UK international data transfer mechanism assessment for third-party email/hosting/CDN sub-processors.
   - Dedicated privacy contact wording (`contact@wpcarepoint.co.uk` + postal address) for data subject rights requests (`Art. 15–22` UK GDPR).

---

## 4. Missing ICO, VAT, Retention Schedule & Hosting Log Evidence (`VER-06` & Canonical `VER-05`)

### A. Missing Statutory Registration & Tax Evidence (`VER-05` VAT / `VER-06` ICO)
| Item | Canonical ID | Prompt Obj. 3 Scope | Owner Statement (`C-4` / `C-5`) | Exact Missing Evidence |
|---|---|---|---|---|
| **Companies House / Business Reg Outcome** | `VER-05-A` | `VER-04` / `VER-05` | `"on process"` (`C-3`) | Completion proof (`Companies House #` if `Ltd`, or written confirmation that Sole Trader status remains non-incorporated). |
| **UK VAT Registration Status & Number** | `VER-05-B` *(also `VER-08`)* | Listed in Obj. 3 (`VER-06` / `VER-05`) | `"on process"` (`C-4`) | Official **HMRC VAT Registration Certificate (`GB` 9-digit number)** if registered, **OR** written tax advisor/owner confirmation of below-threshold / pending non-VAT status. *(Release 1 currently remains safe with `"Enquire for Pricing"` and `0` `£` figures.)* |
| **ICO Data Protection Fee Status** | `VER-06-A` | `VER-06` | `"unsure"` (`C-5`) | Completed **ICO Data Protection Fee Self-Assessment** outcome: either active **ICO Register Reference (`ZA`/`ZB`/`C...`)** + expiry date, **OR** saved written statutory exemption record reviewed by UK legal advisor. |

### B. Missing Data Retention Schedule (`VER-06-B`)
- **Verified Local Fact:** Website collects `0` form submissions and `0` client-side tracking cookies/storage (`P2.22` verified).
- **Owner Statement (`C-8`):** Client names, email addresses, and messages retained *"during ongoing work"* — **zero numerical retention periods or deletion workflows exist**.
- **Exact Missing Schedule (Requires Owner Operational Input + Legal Advisor Approval under UK GDPR Art. 13(2)(a)):**
  1. **Unconverted Direct Enquiry Emails (`contact@wpcarepoint.co.uk`):** Exact numeric months/years retained after last reply before purge/deletion.
  2. **Closed Client Project & Care Correspondence / Technical Briefs:** Exact numeric years post-contract termination (and backup archive expiry).
  3. **Invoices, Contracts & Accounting Records:** Exact UK statutory tax retention window (e.g., HMRC requirements) confirmed by accountant/advisor.
  4. **Server / CDN / Security Logs:** Exact host/CDN provider raw IP/access log retention window (cannot be invented).
  5. **Purge & Review Cadence:** Documented deletion method and periodic review frequency inside Namecheap Private Email / archive backups.

### C. Missing Hosting, Email & CDN Sub-Processor Log Evidence (`VER-06-C` + `VER-06-D`)
- **Fonts Check (`VERIFIED CLEAN`):** `WPCP-P2.21-V01` self-hosted local variable `latin` `.woff2` fonts (`DM Sans`, `Plus Jakarta Sans`, `JetBrains Mono`) and removed all `fonts.googleapis.com` / `fonts.gstatic.com` transfers (`0` external font requests verified in Chromium QA). This previously open `VER-06` font-IP disclosure item is now resolved locally; `/privacy-policy/` must state accurately that fonts are self-hosted with **zero** third-party font CDN requests.
- **Missing Provider Log & DPA Evidence Still Required:**
  1. **Namecheap Private Email (`C-11` — current enquiry mailbox host):** Official Namecheap Private Email data processing terms (`DPA`), datacentre residency / international transfer mechanism, and mailbox access/audit log retention policy. *(Request documentation/policy links only — zero email DNS or account tests while `VER-17` stays `ON HOLD`.)*
  2. **Current Live Website Host (`GitHub Pages` — observed active via `deploy.yml` & DNS `A` records, vs `Namecheap cPanel` stated origin `C-9`):** Official GitHub Pages visitor IP/HTTP log retention statement for `/privacy-policy/` accuracy if GitHub Pages remains live at launch or prior to Hostinger cutover.
  3. **Future Hosting Provider (`Hostinger hPanel` — `C-10`, unpurchased):** Official Hostinger **HTTP access/error log retention duration**, security/DDoS cookie usage (if any under LiteSpeed/Hostinger CDN), datacentre region (UK/EU), and Hostinger DPA terms.
  4. **Cloudflare (`C-18` — if proxied in front of Hostinger):** Clarify whether Cloudflare proxy stays unused (`DNS-only` / inactive today) OR will be enabled for Stage 3 — if enabled, record exact strictly necessary security cookies (e.g., `__cf_bm`/`cf_clearance`, **NOT** marketing), Cloudflare CDN HTTP log retention, and confirm `Web Analytics` remains **OFF** (`#44`/`#54`).
  5. **Legal Advisor Sign-Off (`VER-06-D`):** Formal written approval from a qualified UK legal/privacy advisor on final `/privacy-policy/`, `/cookie-policy/` (UK PECR), and `/terms-and-conditions/` drafts before any `WPCP-P2.14-V01` local build can begin.

---

## 5. Target Hostinger hPanel Purchase Verification & Non-Secret Inspection Scope (`VER-18`)

### A. Purchase Verification Finding (`2026-12-02`)
- **Verification Result:** **NOT PURCHASED / UNVERIFIED.**
- **Basis Inspected:** Across `/PROJECT_STATUS.md` (`C-10`, `VER-18`), `/TASK_2_13_READINESS_AND_WAYBACK_REPORT.md`, `/TASK_2_20_EVIDENCE_CLOSURE_AND_MIGRATION_PREP.md`, `/TASK_2_23_RELEASE_1_FINAL_EVIDENCE_AND_READINESS_REVIEW.md`, `/OWNER_DECISION_PACK.md`, and `/evidence/`, **zero Hostinger purchase receipts, plan specifications, or hPanel exports exist**. Owner statement `C-10` (`2026-11-27`) explicitly notes Hostinger hPanel is *"planned purchase next month"*.
- **Strict Anti-Assumption Constraint (`Decision #55`):** Do **NOT** assume SSH, `rsync`, `hPanel Git`, Node.js runtime support, `LiteSpeed` vs `Apache` `.htaccess` directive parity (`[R=410,L]`, `ErrorDocument 404`, `Header set X-Robots-Tag`), or automated backup retention before the exact plan is purchased and verified. Do **NOT** purchase or configure any hosting plan under `WPCP-P2.24-V01`.

### B. Exact Non-Secret Hostinger Capabilities to Collect Once Purchased
> **STRICT SECURITY BOUNDARY:** **NEVER** ask for, share, or store hPanel passwords, FTPS/SSH passwords, private SSH keys, Hostinger API tokens, Cloudflare API keys, or billing credentials in chat, git, or documentation. Inspect only non-secret feature screens and public Hostinger plan documentation:

1. **Plan & Origin Engine:** Exact purchased Hostinger plan tier (`Single`/`Premium`/`Business`/`Cloud`/`VPS`), UK/EU datacentre region, web server engine (`LiteSpeed` vs `Apache`), and exact document root (`public_html` vs custom path).
2. **`.htaccess` & HTTP Header Support:** Confirmation that custom `.htaccess` supports:
   - Single-hop `RewriteRule ... [R=301,L]` and **`[R=410,L]`** (needed for legacy `301`s + `258`+ confirmed casino spam `410`s evaluated *before* trailing-slash rules);
   - `ErrorDocument 404 /404.html` returning real **`HTTP 404`** (not `200`) with `dist/404.html`;
   - `Header set X-Robots-Tag "noindex, nofollow"` on `404` responses and security headers (`CSP`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`) via `mod_headers` *(mandatory because `server.ts` Express does NOT run on static Hostinger hosting)*.
3. **Deployment Transport Available:** Non-secret check of which deployment transport is supported on the exact purchased tier (`SSH + rsync`, `hPanel Git deployment`, `FTPS`, or `Hostinger API/CLI`) and whether atomic release directories/symlinks work.
4. **SSL/TLS & Proxy Choice:** Hostinger AutoSSL/Let's Encrypt coverage for apex + `www`, plus explicit owner confirmation of whether **Cloudflare proxy** (`Full (Strict)`) will front Hostinger (`VER-18`) or whether Hostinger handles edge HTTPS/redirects directly.
5. **Backups & Log Retention (`VER-06` + `VER-18`):** Backup frequency (daily vs weekly), one-click restore mechanics for rollback testing, and exact Hostinger HTTP access/error log retention window.
6. **Email Routing Safeguard *(Non-DNS Check Only)*:** Note that when Hostinger domain hosting is eventually configured at Stage 3, hPanel **Email Routing** must remain strictly set to **Remote Mail Exchanger** (never overriding `@wpcarepoint.co.uk` mail locally onto Hostinger while `VER-17` / Namecheap Private Email remains external). *(Do not inspect or touch email DNS during `VER-17 ON HOLD`.)*

---

## 6. Deployment Configuration Conflicts Inventory (`VER-18`)

Direct file-by-file inspection on `2026-12-02` confirms **`6` active repository/build configuration conflicts** blocking safe production deployment to Hostinger hPanel:

| # | Exact File Path & Lines / Size | Current Observed Configuration on Disk | Exact Production Conflict / Hazard | Required Target State (Stage 2 Alignment / Stage 3) |
|---|---|---|---|---|
| **1** | `/public/.htaccess` (`lines 1–9`, `214 B`) -> copied verbatim to `/dist/.htaccess` | `<IfModule mod_rewrite.c> ... RewriteCond %{REQUEST_FILENAME} !-f ... RewriteCond %{REQUEST_FILENAME} !-d ... RewriteRule . /index.html [L]` | **CRITICAL SOFT-`404` HAZARD:** Vite copies `/public/.htaccess` straight into `/dist/.htaccess`. If uploaded to Hostinger Apache/LiteSpeed, **every unknown/spam URL returns `dist/index.html` with `HTTP 200 OK`**, completely bypassing `dist/404.html`, `noindex`, `410` rules, and `301` redirects. | Replace with verified Hostinger LiteSpeed/Apache `.htaccess` enforcing security headers, cache headers, pre-slash `HTTP 410` spam/pagination/`/leadership/`, single-hop canonical + legacy `301`s (`1 hop`), `ErrorDocument 404 /404.html` + `X-Robots-Tag: noindex, nofollow`, and zero SPA fallback catch-all. |
| **2** | `/CNAME` (`17 B`) & `/public/CNAME` (`18 B`) -> copied verbatim to `/dist/CNAME` | Contains `wpcarepoint.co.uk` | GitHub Pages custom-domain binding file. Unnecessary on Hostinger `public_html` and leaks GitHub Pages target metadata into compiled `dist/`. | Retire `/CNAME` & `/public/CNAME` when cutting CI/CD away from GitHub Pages (`VER-18` / `WPCP-P2.14-V01`). |
| **3** | `/wrangler.jsonc` (`lines 1–12`, `216 B`) | `"assets": { "directory": "./dist", "not_found_handling": "single-page-application" }` | **CLOUDFLARE SOFT-`404` HAZARD:** Returns `HTTP 200` `index.html` on missing paths if ever served via Cloudflare Workers/Pages Assets; moreover static Cloudflare Pages `_redirects` cannot emit `HTTP 410`. | Retire `/wrangler.jsonc` if Hostinger serves origin directly (`DNS-only`), OR switch to `"not_found_handling": "404-page"` + Cloudflare Worker edge router if Cloudflare proxy + Worker is selected alongside Hostinger. |
| **4** | `/vercel.json` (`lines 1–11`, `171 B`) | `"buildCommand": "npm run build"`, `"outputDirectory": "dist"`, `"rewrites": [{ "source": "/services/:slug*", "destination": "/index.html" }]` | Dead legacy Vercel adapter config; rewrites `/services/*` subpaths back to homepage SPA shell and does not reflect `Hostinger hPanel` target. | Remove `/vercel.json` during `VER-18` adapter cleanup once Hostinger cutover path is confirmed. |
| **5** | `/.github/workflows/deploy.yml` (`lines 1–54`) & `/bun.lock` (`no package-lock.json`) | Triggers **`on: push: branches: [main]`** (`#62` override of `#60`), runs **`npm install`** (ignoring `/bun.lock` deterministic lockfile), runs `lint`+`build`+`verify:build`, and deploys to **`github-pages` (`actions/deploy-pages@v4`)**. | **3-Way CI Conflict:** (a) Deploys to **GitHub Pages**, not **Hostinger hPanel**; (b) `on: push: main` auto-deploys without atomic Hostinger rollback protection (`#60` vs `#62` reconciliation needed before switching host target); (c) `npm install` runs without `/package-lock.json` despite `/bun.lock` being active lockfile. Plus local sandbox has **`NO_GIT_DIR`** (no `.git`). | Retarget workflow cleanly to verified Hostinger deploy transport using GitHub Actions Encrypted Secrets, enforce `bun install --frozen-lockfile` (or committed lockfile) + `lint` + `build` + `verify:build` + rollback-safe upload, and reconcile trigger rules (`#60` vs `#62`). |
| **6** | `/public/assets/aistudio/` (`6` PNGs, `511K`) -> copied verbatim to `/dist/assets/aistudio/` | Vite copies all `/public/*` files into `/dist/` | Reference attachment PNGs (`511K`) ship publicly inside `dist/assets/aistudio/` even though no active route references them (`/evidence/` holds GSC snapshot separately). | Confirm owner disposal decision (move to `/evidence/` or exclude from `/public/`) during `WPCP-P2.14-V01` pre-cutover hygiene so unused assets do not publish to production. |

---

## 7. Local-Only Remediation & Rollback Testing Plan (`VER-18`)

> **Execution Gate:** Zero steps in this plan run under `WPCP-P2.24-V01`. All steps below execute **locally only** inside an authorised follow-up task (such as `WPCP-P2.14-V01`) *after* the owner supplies purchased Hostinger non-secret plan capabilities (`Section 5B`). Production cutover stays prohibited until explicit Stage 3 sign-off.

### Phase 1: Local Host Artifact & `.htaccess` Remediation (Pre-Cutover Local Build)
1. **Verify Plan Capabilities Before Writing Rules:** Confirm Hostinger engine (`LiteSpeed` vs `Apache`), `mod_rewrite`/`mod_headers` support for `[R=410,L]`, `[R=301,L]`, `ErrorDocument 404 /404.html`, and chosen deploy transport (`SSH + rsync`, `FTPS`, or `Git`).
2. **Replace `/public/.htaccess` Catch-All Locally (Draft Order of Operations):**
   - Step 1: Canonical host/protocol normalisation (`http://` / `www.` -> single-hop `https://wpcarepoint.co.uk/...` combined cleanly without chained intermediate hops).
   - Step 2: **Pre-Slash `HTTP 410 Gone` Block (`[R=410,L]`):** Evaluate verified casino/gambling spam slugs (`258`+ indexed incl. `9` root-level `/fatpirate-*`, `/pinco-*`, `/pin-up-*`, `/olimp-*`, `/ronycasino-*` + `622` post-hack `/blog/*` + `/page/3|4|6/`) and `/leadership/` **BEFORE** trailing-slash `301` normalisation so spam returns direct `HTTP 410` in `0` redirect hops. *(Zero speculative wildcard/guessing beyond verified lists.)*
   - Step 3: **Single-Hop Legacy `301` Map (`[R=301,L]`):** Implement the `12` approved/verified legacy service & utility `301` pairs from `TASK_2_20` Section 5A (matching both with and without trailing slash directly to final `https://wpcarepoint.co.uk/<target>/` canonicals — including Outcome A `/wordpress-security-emergency-support/` -> `/services/website-care-support/`).
   - Step 4: **Trailing-Slash Normalisation (`301`):** Redirect non-slash versions of valid canonical routes directly to `/<route>/`.
   - Step 5: **True `404` & No Soft-`404` Fallback:** Remove `RewriteRule . /index.html [L]` permanently; set `ErrorDocument 404 /404.html` and attach `Header set X-Robots-Tag "noindex, nofollow"` specifically to `404` responses (`<Files "404.html">` / status condition). Keep reversible `HTTP 404` for `/rgc/*` (`16` CSV rows) and Wave 2 `/blog/*` (`17` indexed / `86` WB posts).
   - Step 6: **Production HTTP Security & Cache Headers:** Mirror local security guarantees (`X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, `CSP` matching self-hosted `.woff2` & JSON-LD rules) + long-cache `/assets/*` & revalidated `.html` without affecting `/sitemap.xml`, `/robots.txt`, or `/llms*.txt`.
3. **Retire Conflicting Host Adapters & Unused Public Assets:**
   - Remove `/vercel.json`, `/CNAME`, `/public/CNAME`, and `/wrangler.jsonc` (unless Cloudflare proxy + Worker remains explicitly retained in front of Hostinger — in which case change `"not_found_handling"` from `"single-page-application"` to `"404-page"` and ship verified Worker allowlist + `410`/`301` logic instead).
   - Move `/public/assets/aistudio/` into `/evidence/` (if owner confirms non-public).
4. **Update Build & Verification Guards:**
   - Extend `/scripts/verify-build-artifacts.mjs` so `npm run verify:build` fails if `dist/.htaccess` contains `RewriteRule . /index.html`, if `dist/CNAME` or `dist/assets/aistudio/` exist unnecessarily, or if `ErrorDocument 404 /404.html` is missing.
   - Align CI lockfile execution (`bun install --frozen-lockfile` or explicit Node/Bun step matching `/bun.lock`) and stage dry-run `deploy.yml` changes targeting Hostinger using Encrypted Secrets only (keeping Stage 3 production switch gated until sign-off).

### Phase 2: Local Verification Matrix (Before Any External Upload)
1. **Build & Regression Gate:** Run `npx tsc --noEmit`, `npm run build` (`NODE_ENV=production vite build && npm run verify:build`), and `npm run test:local-qa` (`16 × 200`, `404` `noindex`, `112` viewports, `.woff2` check, route-abort recovery).
2. **Local `.htaccess` / Apache Container Verification (Optional Local Docker/Apache Test):** Mount compiled `dist/` into a clean local Apache/LiteSpeed container or rewrite tester and verify via `curl -sI`:
   - All `16` canonical trailing-slash routes -> `HTTP 200 OK` + expected `CSP` / `nosniff` / `Referrer-Policy`;
   - All `16` non-slash variants & `http://`/`www.` variants -> single-hop `HTTP 301` (`Location: https://wpcarepoint.co.uk/<route>/`);
   - All `12` legacy `301` pairs (both slash and non-slash) -> single-hop `HTTP 301`;
   - Root casino spam & `/leadership/` -> direct `HTTP 410 Gone` (`0` intermediate hops);
   - Unresolved `/blog/*` & `/rgc/*` & unknown paths -> `HTTP 404` + `X-Robots-Tag: noindex, nofollow` + `<meta name="robots" content="noindex, nofollow">` (never `200` `index.html`);
   - `/sitemap.xml`, `/robots.txt`, `/llms.txt` -> `HTTP 200` untouched.

### Phase 3: Atomic Rollback Testing Plan (Mandatory Due to `C-21` No-Staging Acceptance)
Because the owner opted not to delay launch for a separate staging server (`C-21`), rollback must be proven **before** Stage 3 cutover:
1. **Baseline Dual-Origin Safety Window:** Preserve the existing **Namecheap cPanel backup (`C-20`)** downloaded offline AND keep **GitHub Pages DNS fallback values** (`A`: `185.199.108–111.153`, `www`: `wpcarepoint1.github.io.`) documented alongside lowered DNS TTL (`600s`) for `7–14` days around cutover.
2. **Atomic Release Strategy on Hostinger (Transport-Dependent Dry Run):**
   - *If SSH/rsync supported on purchased plan:* Upload each verified CI build to `~/releases/<commit-sha>/`, validate file count & `.htaccess` presence, atomically swap `public_html` symlink (or directory rename), and test reverting `public_html` symlink back to `~/releases/<previous-sha>/` (`target RTO < 2 minutes`).
   - *If FTPS / hPanel Git / File Manager only:* Tag last known-good `dist-known-good.tar.gz` artifact in GitHub Actions / local archive, test restoring a simulated broken release via Hostinger hPanel backup restore or archive extraction dry run, and verify `curl -sI` restores `16 × 200` + `404` + `410` cleanly.
3. **Hard CI Abort Rule (`Decision #60`):** Any failure in `tsc --noEmit`, `vite build`, `verify:build`, or bundle integrity must **fail the GitHub Actions job prior to file transfer** so broken artifacts never overwrite production.

---

## 8. Evidence Responsibility Assignment (Owner vs Qualified UK Legal Advisor)

| Evidence / Determination Item | Gate ID | Must Come Directly From Owner | Requires Qualified UK Legal / Tax / Privacy Advisor Confirmation |
|---|---|---|---|
| **Actual Legal Name & Trading Form (`Sole Trader` vs `Ltd`)** | `VER-04` | **Yes** — Owner supplies HMRC trading docs or Companies House Incorporation Certificate + decision on statutory address (`RH1 4HW`). | **Yes (Joint)** — UK legal advisor confirms exact statutory wording under Companies Act 2006 / Business Names rules. |
| **Companies House Registration Resolution (`C-3: "on process"`)** | `VER-05` | **Yes** — Owner confirms whether incorporating `Ltd` or remaining Sole Trader and supplies completed reg proof. | **Recommended (Accountant/Solicitor)** — Confirm N/A status if Sole Trader vs mandatory disclosure if `Ltd`/`LLP`. |
| **UK VAT Registration Status (`C-4: "on process"`) & Pricing Rule** | `VER-05` / `VER-08` | **Yes** — Owner supplies `GB` VAT Certificate or threshold confirmation. | **Yes (Accountant/Tax Advisor)** — Confirm VAT treatment before any future `£` pricing replaces `"Enquire for Pricing"`. |
| **UK GDPR Data Controller / Processor Capacity (`C-6: Unresolved`)** | `VER-04` / `Obj. 2` | **Operational facts only** — Owner confirms how client WP sites, backups, and emails are actually handled. | **Mandatory (Advisor Lead)** — Only a qualified UK privacy/legal advisor can formally determine Controller vs Art. 28 Processor legal roles and DPA obligations. |
| **ICO Fee Registration / Exemption Outcome (`C-5: "unsure"`)** | `VER-06` | **Yes** — Owner checks ICO register / runs official ICO self-assessment and supplies `ZA`/`ZB` ref or saved exemption result. | **Yes** — Advisor validates exemption reasoning vs agency B2B operations. |
| **Exact Numerical Retention Schedule (`C-8: "during ongoing work"`)** | `VER-06` | **Yes (Operational Need)** — Owner proposes practical durations for unconverted enquiries & client archives. | **Mandatory (Advisor Sign-Off)** — Advisor verifies UK GDPR Art. 5/Art. 13 storage limitation, lawful basis, and UK tax limitation alignment. |
| **Provider Server Logs, Sub-Processors & Cookie Audit (`PECR`)** | `VER-06` | **Yes** — Owner confirms final chosen providers (Namecheap Private Email, Hostinger plan, Cloudflare proxy Y/N) & policy/DPA extracts. | **Mandatory (Advisor Sign-Off)** — Advisor checks UK/EEA transfers & PECR strictly necessary cookie wording (incorporating verified `0` trackers & self-hosted `.woff2` fonts). |
| **Final `/privacy-policy/`, `/cookie-policy/` & `/terms-and-conditions/` Copy** | `VER-04`–`VER-06` | **Yes** — Owner reviews commercial terms (proposals, scope, cancellation, payment). | **Mandatory (Advisor Lead)** — Written legal sign-off on B2B liability caps, governing law (`England & Wales`), and UK GDPR/PECR disclosures. |
| **Hostinger hPanel Plan Purchase & Non-Secret Specs** | `VER-18` | **Yes** — Owner purchases plan and supplies non-secret hPanel tier, capabilities, datacentre, `.htaccess`/deploy options & Cloudflare zone choice. | **No** *(Technical infrastructure evidence + `VER-06` log retention handoff only)*. |
| **Repo Write Access, Rollback Verification & Stage 3 Redirect Sign-Off** | `VER-18` | **Yes** — Owner confirms GitHub repo permissions/branch protection, `C-20` backup availability, `/public/assets/aistudio/` removal, & `301`/`410` list approval. | **No** *(Technical & governance sign-off only)*. |

---

## 9. Evidence Collection Matrix (Strict Readiness Status Taxonomy)

*Allowed Matrix Statuses Applied Strictly: **`VERIFIED`** | **`MISSING`** | **`PENDING OWNER`** | **`PENDING ADVISOR`** | **`BLOCKED`**.* *(Note: `VER-17` Email DNS remains separately **`ON HOLD`** under `Decision #72` and is intentionally excluded from active email-evidence requests.)*

| ID | Evidence Item | Gate | Current Observed Fact / Source | Matrix Status | Required Action & Accountability |
|---|---|---|---|---|---|
| **E-01** | **Release 1 `16`-Route Build, Local `.woff2` Fonts, `0` Trackers, `0` Vulnerabilities (`P2.21`–`P2.23`)** | Technical / `VER-06` code scope | Independently passed `tsc`, `verify:build`, `test:local-qa` (`112` viewports), `bun audit` (`0`/`221`), `0` forms, `0` cookies, `0` Google Font calls | **`VERIFIED`** | Preserve locally unchanged (`0` action needed now). |
| **E-02** | **Approved Contact Email & Address on `/contact/`** | `VER-01`–`VER-03` | `contact@wpcarepoint.co.uk` (Email-only) & `RH1 4HW` (`/contact/` only per `#39`, `#54`) verified in UI/schema | **`VERIFIED`** *(UI only; `VER-17` `ON HOLD`)* | Keep phone/WhatsApp unpublished; keep `VER-17` `ON HOLD` until reactivated. |
| **E-03** | **Legacy Security URL Content Parity (`2026-02-15` Wayback Snapshot)** | `VER-18` / `#63` | `20260215043121` inspected in `TASK_2_13`; Outcome A (`301 -> /services/website-care-support/`) cleared for Stage 3 | **`VERIFIED`** *(Execution Stage 3 gated)* | Apply single-hop `301` only during verified Stage 3 cutover. |
| **E-04** | **Sole Trader vs Ltd Documentary Proof & Legal Trading Name (`C-1`–`C-3`)** | `VER-04` / `VER-05` | Only unverified statements (`Sole Trader`, `WPCarePoint UK`, `"on process"`) exist; zero HMRC/Companies House records in repo | **`PENDING OWNER`** *(Docs **`MISSING`** -> Blocks `VER-04`)* | Owner submits redacted HMRC trading proof or Companies House Incorporation Certificate + `"on process"` clarification. |
| **E-05** | **Exact Statutory Business Disclosure Wording & Address Use (`VER-04`)** | `VER-04` | `RH1 4HW` approved for `/contact/` only; statutory footer/terms entity wording unconfirmed | **`PENDING ADVISOR`** *(+ **`PENDING OWNER`**)* | Owner + UK legal advisor confirm statutory Companies Act / Business Names wording for legal notices & footer. |
| **E-06** | **UK GDPR Data Controller vs Art. 28 Processor Role (`C-6`)** | `VER-04` *(Obj. 2 `VER-05` ref)* | Marked `UNRESOLVED` in `C-6`; zero legal determination exists | **`PENDING ADVISOR`** *(Hard **`BLOCKED`** Gate)* | UK privacy advisor issues written Controller vs Processor determination (+ DPA need for Care plans). |
| **E-07** | **UK VAT Registration Certificate or Threshold Status (`C-4`)** | `VER-05` *(Obj. 3 `VER-06` ref)* | Stated `"on process"`; zero documentary proof in repo (`"Enquire for Pricing"` active) | **`PENDING OWNER`** *(+ Tax Advisor if needed)* | Owner supplies `GB` VAT certificate once issued or written non-VAT confirmation; blocks `/terms-and-conditions/` & `£` fees. |
| **E-08** | **ICO Data Protection Fee Reference / Saved Exemption (`C-5`)** | `VER-06` | Owner stated `"unsure"`; zero ICO reference or assessment stored | **`PENDING OWNER`** *(Reviewed by **`PENDING ADVISOR`**)* | Owner completes ICO self-assessment and supplies `ZA`/`ZB` reference or saved exemption for advisor confirmation. |
| **E-09** | **Numerical Data Retention Schedule & Purge Rules (`C-8`)** | `VER-06` | Only informal *"during ongoing work"* recorded; zero numeric durations | **`PENDING OWNER`** & **`PENDING ADVISOR`** | Owner specifies enquiry/client file retention windows; advisor approves UK GDPR Art. 13 & tax compliance schedule. |
| **E-10** | **Namecheap Private Email & Current Host (`GitHub Pages`/`Namecheap`) Log/DPA Specs** | `VER-06` | Code self-hosting of fonts verified (`E-01`), but external provider HTTP/mail log retention & DPA summaries are missing | **`MISSING`** / **`PENDING OWNER`** | Owner collects official non-secret provider policy/log retention docs for advisor inclusion in `/privacy-policy/`. |
| **E-11** | **UK Legal Review & Sign-Off of `/privacy-policy/`, `/cookie-policy/`, `/terms-and-conditions/`** | `VER-04`–`VER-06` | `0/3` legal routes exist in `src/` or `dist/`; legal pages prohibited by `#24` until evidence closes | **`BLOCKED`** *(Pending `E-04`–`E-10` + **`PENDING ADVISOR`**)* | Draft policies after `E-04`–`E-10` close; obtain written qualified UK legal sign-off before building in `WPCP-P2.14-V01`. |
| **E-12** | **Target Hostinger hPanel Purchase & Non-Secret Plan Capabilities (`C-10`)** | `VER-18` | Purchase not completed (`"planned next month"`); zero invoice or hPanel feature sheet in repo | **`MISSING`** / **`PENDING OWNER`** (**`BLOCKED`**) | Owner purchases plan and exports non-secret tier, datacentre, `.htaccess` `301`/`410`/`404`, deploy transport, backup & log specs. |
| **E-13** | **Cloudflare Proxy / SSL / `Web Analytics OFF` Confirmation (`C-18`)** | `VER-18` / `VER-06` | Prior `P2.20` DoH showed `ns1/ns2.dns-parking.com` -> GitHub Pages (`0` Cloudflare proxy), contradicting `C-18` | **`MISSING`** / **`PENDING OWNER`** | Owner confirms non-email Cloudflare intent for Stage 3 (`DNS-only` vs Cloudflare proxy + Worker + `Web Analytics OFF`). |
| **E-14** | **Deployment Adapter Conflicts (`.htaccess`, `CNAME`, `wrangler.jsonc`, `vercel.json`, `deploy.yml`, `aistudio/`)** | `VER-18` | Directly inspected & catalogued on disk (`Section 6`); `dist/.htaccess` catch-all verified active Soft-`404` hazard | **`VERIFIED` *(Conflict Audited)*** / **`BLOCKED`** *(Fix gated on `E-12`)* | Remediate locally only inside `WPCP-P2.14-V01` once `E-12` (Hostinger specs) & `E-13` are supplied. |
| **E-15** | **Atomic Rollback Dry Run & Verified Origin Backup (`C-20`, `C-21`)** | `VER-18` | Only unverified statement `C-20` ("backup available") + `C-21` no-staging risk acceptance exist; zero tested rollback | **`MISSING`** / **`BLOCKED`** *(Needs `E-12`)* | Verify offline `C-20` backup and dry-run Hostinger atomic release rollback before enabling push-to-Hostinger CI. |
| **E-16** | **Local Workspace `.git` Absence & GitHub Branch/Secret Readiness (`C-15`, `C-16`)** | `VER-18` | Verified `NO_GIT_DIR` locally (`ls -la .git` absent); external repo `wpcarepoint1/WPCarePoint.co.uk` cannot be audited locally | **`VERIFIED` *(Absent Locally)*** / **`PENDING OWNER`** | Owner confirms branch protection & GitHub Actions encrypted-secret readiness externally prior to CI retargeting. |
| **E-17** | **Business Email DNS (`MX`/`SPF`/`DKIM`/`DMARC`) for `contact@wpcarepoint.co.uk`** | `VER-17` | Intentionally **`ON HOLD`** per owner (`Decision #72`); not requested or inspected under `WPCP-P2.24-V01` | **`BLOCKED` *(On Hold per `#72`)* ** | Reactivate separately later under `Task 2.20.3` before Stage 3 production mail reliance. |

---

## 10. Recommended Next Authorised Milestone

### Why Neither `WPCP-P2.14-V01` Nor Stage 3 Can Run Next Without New Inputs
- **Stage 3 Production Cutover (`NOT READY / NOT AUTHORISED`):** Blocked by missing legal disclosures (`VER-04`–`VER-06`), unpurchased Hostinger plan & untested rollback (`VER-18`), compiled `dist/.htaccess` Soft-`404` catch-all, and deferred email DNS (`VER-17 ON HOLD`).
- **`WPCP-P2.14-V01` (Conditional Stage 2 Local Implementation):** Cannot start code edits yet because it requires verified `VER-04`–`VER-06` legal copy/facts to build legal routes without placeholders AND purchased `VER-18` Hostinger plan specs to rewrite `/public/.htaccess`, CI workflow, and adapter files without guessing.

### Recommended Next Step Sequence (Strictly Evidence-Led)
1. **Immediate Owner + Advisor Evidence Collection Pack (Off-Repo Action — No Code Changes):**
   - Collect Owner Direct Inputs (`E-04`, `E-07` VAT, `E-08` ICO self-assessment, `E-10` vendor log docs, `E-12` Hostinger purchase + non-secret capabilities, `E-13` Cloudflare intent, `E-15` verified backup confirmation, `E-16` GitHub confirmation + `/public/assets/aistudio/` removal approval).
   - Obtain Qualified UK Legal / Tax / Privacy Advisor Determinations (`E-05`, `E-06` Controller/Processor role, `E-09` numeric retention schedule, `E-11` written sign-off on `/privacy-policy/`, `/cookie-policy/`, `/terms-and-conditions/`).
   - *(Keep **`VER-17` strictly `ON HOLD`** per `Decision #72` — request zero email DNS exports until separately reactivated.)*
2. **Next Authorised Repository Milestone Once Above Evidence Arrives: `WPCP-P2.14-V01` (Local Development & Verification Only):**
   - Implement advisor-approved legal routes (`/privacy-policy/`, `/cookie-policy/`, `/terms-and-conditions/`) and update `sitemap.xml`, `/site-map/`, `verify-build-artifacts.mjs`, and `qa-local-server.mjs` (plus optional Section 4 summary alignment in `PROJECT_STATUS.md`).
   - Execute `Section 7` local-only `VER-18` remediation (replace `/public/.htaccess` SPA catch-all with verified LiteSpeed/Apache `301`/`410`/`404`/security-header rules, retire `/vercel.json`, `/CNAME`, `/public/CNAME`, align `/wrangler.jsonc` or retire, move `/public/assets/aistudio/`, and stage Hostinger CI + atomic rollback testing locally).
3. **Subsequent Pre-Launch Track (Before Stage 3 Authorisation):**
   - Reactivate **`Task 2.20.3` (`VER-17`)** when owner ends deferral to restore & verify `MX`/`SPF`/`DKIM`/`DMARC` + end-to-end mail delivery on `contact@wpcarepoint.co.uk`, run the atomic rollback test, and issue explicit owner **Stage 3 Authorisation**.

---

## 11. Final Verdict & Confirmation

- **Task Completion (`WPCP-P2.24-V01`):** **`COMPLETE`** *(All 9 evidence collection, conflict documentation, responsibility mapping, and local-only `VER-18` remediation/rollback preparation objectives fulfilled cleanly with zero prohibited edits.)*
- **Evidence Completeness (`VER-04`, `VER-05`, `VER-06`, `VER-18`):** **`INCOMPLETE` (`0 / 4` External Gates Closed)** — Required owner legal/tax/ICO/Hostinger purchase documents and qualified UK legal advisor Controller/Processor, retention, and policy approvals are **missing (`MISSING` / `PENDING OWNER` / `PENDING ADVISOR`)**; local frontend build & security/accessibility evidence (`P2.21`–`P2.23`) remains **`VERIFIED`**.
- **Outstanding Blockers:**
  1. `VER-04` / `VER-05` / `VER-06` (`BLOCKED`): Legal entity proof, VAT/registration completion, UK GDPR Controller/Processor determination, ICO reference/exemption, numerical retention schedule, provider log/DPA specs, and UK legal advisor sign-off.
  2. `VER-18` (`OPEN — BLOCKED`): Target Hostinger hPanel plan unpurchased/unverified (`NOT PURCHASED`), `6` deployment config conflicts (`dist/.htaccess` Soft-`404`, `CNAME`, `wrangler.jsonc`, `vercel.json`, `deploy.yml` -> `github-pages` + `npm install` vs `bun.lock`, `aistudio/`), absent `.git` locally, and untested atomic rollback.
  3. `VER-17` (`ON HOLD` per `Decision #72`): Deferred and unresolved — must remain flagged and excluded from active requests until reactivated before Stage 3 production mail reliance.
- **Stage 3 Authorisation Status:** **`NOT AUTHORISED`** *(Stage 3 Readiness: **`NOT READY`**; zero code, dependency, DNS, hosting, legal, redirect, or production changes occurred.)*
