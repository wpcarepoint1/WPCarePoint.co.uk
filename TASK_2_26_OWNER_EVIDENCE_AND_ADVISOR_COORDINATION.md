# WPCP-P2.26-V01: Owner Evidence Submission & Legal Advisor Coordination

**Prompt ID:** `WPCP-P2.26-V01`  
**Project:** WPCarePoint.co.uk Rebuild  
**Date:** `2026-12-02`  
**Stage & Task:** Stage 2 — Design & Development (`Task 2.26: Owner Evidence Submission & Legal Advisor Coordination`)  
**Execution Mode:** Strictly **Local, Read-Only Evidence Intake Preparation, Advisor Briefing & Verification Audit**  
**Stage 3 Authorisation Status:** **`NOT READY / NOT AUTHORISED`**

---

## 1. Governance Baseline, Workspace Inspection & Strict Boundaries

### A. Inspected Baseline (`2026-12-02`)
- **Governance & Preparation Documents Read:** `/TASK_2_24_RELEASE_1_OWNER_EVIDENCE_AND_BLOCKER_PREPARATION.md`, `/TASK_2_25_EXTERNAL_EVIDENCE_CLOSURE_EXECUTION.md`, `/PROJECT_STATUS.md` (`Decisions #1–#74`, `VER-01`–`VER-20`), and `/PROMPT_REGISTER.md` (Parts A–C through `WPCP-P2.25-V01`).
- **Single Source of Truth:** Uses the existing **`E-01`–`E-17`** Evidence Matrix (`TASK_2_24` Section 9 & `TASK_2_25` Section 2) and Section 8 Owner vs Advisor Responsibility split without creating duplicate tracking IDs.
- **Actual Workspace & Intake Inspection (`/` & `/evidence/`):**
  - `/` contains `47` files and `6` subdirectories (`NO_GIT_DIR`); `/evidence/` contains solely `/evidence/Paste_November_23__2026_-_7_51PM_72c06835` (historical `305` Indexed Pages snapshot).
  - **Intake Count Received (`2026-12-02`):** **`0` new external owner documents, `0` Hostinger purchase receipts/specs, and `0` qualified UK legal/privacy/tax advisor determinations.**

### B. Strict Boundaries & Non-Modification Lock
- **Decisions Preserved:** `Decisions #1–#74` preserved verbatim; **`Decision #75` was NOT created.**
- **`VER-17` Hold Lock (`Decision #72`):** Business email DNS recovery (`MX`/`SPF`/`DKIM`/`DMARC`) and email troubleshooting remain **`ON HOLD`** (`E-17`). Not reactivated, inspected, or requested.
- **Zero Prohibited Changes:** Zero changes to source code, dependencies, frontend routes, DNS, email, hosting, legal policy drafts (`0/3` legal policies drafted or published), redirects, CI/CD (`/.github/workflows/deploy.yml`), or production.
- **Secret Hygiene:** Zero requests for passwords, private keys, SSH keys, API tokens, UTR/National Insurance numbers, or unnecessary personal data.

---

## 2. Phase 1 — Concise Owner Evidence Submission Checklist (Non-Secret)

> **Instructions for Project Owner:** Reply against the exact IDs below (`E-04` through `E-16`) or place non-secret redacted PDF/text exports into `/evidence/`. **Do NOT share logins, passwords, API tokens, SSH keys, UTR/NI numbers, or email DNS (`VER-17` stays `ON HOLD`).** Items not yet supplied are treated strictly as absent.

| ID | Gate | Required Non-Secret Submission | Allowed / Expected Proof | Strict Exclusions (Do NOT Send) |
|---|---|---|---|---|
| **`E-04`** | `VER-04` / `VER-05` | **Business Entity Proof & Statutory Notice Address:** Redacted HMRC Sole Trader trading confirmation (legal full name + `WPCarePoint UK` trading status + start date) **OR** Companies House Certificate of Incorporation (`Ltd`/`LLP` `8`-char number & registered office), clarifying `C-3: "on process"` and confirming whether `RH1 4HW` is the statutory legal notice address. | Redacted HMRC letter/portal summary OR Companies House Cert + signed written address confirmation. | UTR, National Insurance number, personal bank/tax return figures. |
| **`E-05`** | `VER-04` | **Commercial / Statutory Business Disclosure Details:** Confirm exact intended trading name (`WPCarePoint UK` / `[Individual Legal Name] trading as WPCarePoint UK` or `Ltd` name) for advisor wording review on footer and legal notices. | Written confirmation aligned with `E-04` documentary record. | Personal home address if `RH1 4HW` is verified commercial service address. |
| **`E-07`** | `VER-05` / `VER-08` | **UK VAT Registration Status (`C-4: "on process"`):** Official **`GB` 9-digit VAT Registration Certificate** once registered, **OR** written confirmation of current below-threshold / unregistered VAT status. | Redacted HMRC VAT registration letter OR written dated non-VAT status statement. | HMRC Government Gateway credentials. |
| **`E-08`** | `VER-06` | **ICO Data Protection Fee Status (`C-5: "unsure"`):** Official ICO Data Protection Register reference (`ZA`/`ZB` + expiry date) **OR** saved PDF/screenshot of completed official ICO self-assessment exemption result. | ICO registration confirmation OR saved ICO self-assessment output. | Payment card or ICO login credentials. |
| **`E-09`** | `VER-06` | **Operational Retention Windows & Deletion Workflow (`C-8`):** Practical retain-and-purge durations (months/years) and deletion method for: (1) unconverted `contact@wpcarepoint.co.uk` enquiries, (2) closed client project/care archives & backups, and (3) accounting/tax invoices. | Written operational retention table ready for UK legal advisor validation. | Client personal data or raw inbox exports. |
| **`E-10`** | `VER-06` | **Vendor DPA & Server-Log Retention Links / Extracts:** Official public DPA, data-residency, and HTTP/mail log-retention documentation for Namecheap Private Email (`C-11`), GitHub Pages (active today), Hostinger hPanel (once purchased), and Cloudflare (if `E-13` proxied). | Official vendor privacy/DPA/log-retention URLs or non-secret PDF extracts. | Mailbox contents or account security logs. |
| **`E-12`** | `VER-18` | **Hostinger hPanel Purchase & Non-Secret Technical Specs *(If Purchased)*:** *Currently verified **`NOT PURCHASED / UNVERIFIED`** (`C-10`).* Once you purchase the plan yourself, provide: purchase confirmation (plan tier + billing/datacentre region only), server engine (`LiteSpeed` vs `Apache`), document root, `.htaccess` support (`[R=410,L]`, `[R=301,L]`, `ErrorDocument 404 /404.html`, `mod_headers`), deploy transport (`SSH/rsync`, `FTPS`, `hPanel Git`), AutoSSL, backup frequency/restore tool, HTTP log window, and `Remote Mail Exchanger` safeguard. | Plan tier invoice (redacted payment info) + non-secret hPanel capability summary. | hPanel username/password, SSH keys, FTPS password, API tokens, card/billing details. |
| **`E-13`** | `VER-18` / `VER-06` | **Cloudflare Proxy vs `DNS-only` Decision (`C-18`):** Written decision on whether Cloudflare proxy (`Full (Strict)`, `Web Analytics OFF`) will sit in front of Hostinger at Stage 3 or stay unused (`DNS-only` via Hostinger NS). | Written owner architecture confirmation. | Cloudflare API keys, Zone tokens, or account logins. |
| **`E-15`** | `VER-18` | **Verified Origin Backup & Rollback Readiness (`C-20`, `C-21`):** Written confirmation that your full `C-20` Namecheap cPanel backup is downloaded offline, checksummed/verified, and ready alongside agreement on the atomic rollback dry-run target once `E-12` arrives. | Confirmation of offline backup integrity + file archive manifest/checksum (non-secret). | Raw backup archive containing any credentials/DB dumps. |
| **`E-16`** | `VER-18` | **GitHub Repository & Pre-Cutover Hygiene (`C-15`, `C-16`):** Non-secret confirmation that `wpcarepoint1/WPCarePoint.co.uk` `main` branch protection & GitHub Actions Encrypted Secrets (`VER-18`) can be configured externally, plus approval to remove `/public/assets/aistudio/` (`6` unused PNGs) from public `dist/`. | Screenshot/note of branch protection settings (non-secret) + disposal approval. | GitHub PATs, deploy keys, or secret values. |

---

## 3. Phase 2 — Separate Qualified UK Legal / Privacy / Tax Advisor Request Brief

> **Non-Advisory Disclaimer:** This brief contains **verified repository facts and open legal questions only**. Neither WPCarePoint AI tooling nor this document provides UK legal, GDPR, PECR, or tax advice. Final wording and determinations require written sign-off from a **qualified UK legal / privacy / tax advisor** before `/privacy-policy/`, `/cookie-policy/`, or `/terms-and-conditions/` may be drafted or built.

### Factual Technical Baseline Provided to Advisor (Verified Locally in `P2.21`–`P2.23`)
- **Public Website (`16` static routes):** `0` `<form>` elements (`/contact/` is email-only to `contact@wpcarepoint.co.uk` with `RH1 4HW` displayed on `/contact/` only), `0` analytics scripts (GA4/PostHog OFF), `0` advertising pixels, `0` client-side cookies or `localStorage`/`sessionStorage` writes, and **self-hosted local `.woff2` fonts** (`0` third-party Google Fonts network requests).
- **Commercial Scope:** Release 1 uses `"Enquire for Pricing"` (`0` published `£` figures; zero `24/7` or `<30m` SLA guarantees). Services advertised cover WordPress builds, WooCommerce eCommerce, WordPress maintenance/care plans (incl. encrypted off-site backups and hacked-site cleanup), custom integrations/AI automation, and SEO/AI search optimisation.
- **Known Unverified Owner Statements (`Decision #59`):** Stated Sole Trader (`WPCarePoint UK`), Business Reg & VAT `"on process"`, ICO `"unsure"`, GDPR role `UNRESOLVED`, retention `"during ongoing work"`.

### Specific Determinations & Sign-Offs Requested From Advisor
1. **`E-05` (`VER-04`) — Statutory Business Disclosure Wording:** Based on the owner's `E-04` documentary proof, provide the exact statutory trading disclosure required under the **UK Companies Act 2006** / Business Names provisions for `/privacy-policy/`, `/terms-and-conditions/`, and site footer notices (plus confirmation of `RH1 4HW` statutory address usage).
2. **`E-06` (`VER-04` / `C-6`) — UK GDPR Controller vs Article 28 Processor & Governance Assessment:**
   - **Data Controller scope:** Confirm the exact legal entity acting as UK GDPR Data Controller for (i) essential host/CDN HTTP access/security logs and (ii) direct B2B prospect enquiries sent to `contact@wpcarepoint.co.uk` and ongoing client billing/account records.
   - **Article 28 Data Processor scope:** Confirm when WPCarePoint acts as a **Data Processor** (e.g., accessing client WordPress databases, user accounts, WooCommerce order/customer tables, backups, and security cleanups), and advise whether a **Data Processing Addendum (`DPA`)** must be incorporated into or linked from `/terms-and-conditions/`.
   - **DPO, International Transfers & UK Representative:** Issue written assessment on whether a **Data Protection Officer (`DPO`)** or **UK/EEA Representative** is required, and specify UK IDTA / Addendum transfer wording for chosen US/EU infrastructure sub-processors (`E-10`).
3. **`E-07` (`VER-05` — Accountant / Tax Advisor) — UK VAT Treatment:** Confirm VAT disclosure requirements on B2B quotes/terms (current pre-registration vs post-`GB` registration rules) before any `£` pricing replaces `"Enquire for Pricing"`.
4. **`E-08` (`VER-06`) — ICO Data Protection Fee Validation:** Review the owner's ICO register status or saved exemption self-assessment outcome against agency B2B operations and client WordPress/WooCommerce access.
5. **`E-09` (`VER-06`) — Retention Schedule & Lawful Basis Sign-Off:** Review the owner's proposed numeric durations (`E-09`) and approve **UK GDPR Art. 5(1)(e) / Art. 6 / Art. 13(2)(a)** lawful bases and statutory HMRC/Limitation Act retention periods for enquiries, client project files, backups, invoices, and server logs.
6. **`E-10` & `E-11` (`VER-06` / `VER-04`–`VER-05`) — PECR, Vendor Logs & Final Policy Sign-Off:** Review vendor HTTP/mail log disclosures (`Namecheap Private Email`, active/target web host, optional `Cloudflare` strictly-necessary security cookies if enabled under `E-13`), verify accurate UK **PECR** cookie/zero-tracker wording for `/cookie-policy/`, and provide written approval on final copy for `/privacy-policy/`, `/cookie-policy/`, and `/terms-and-conditions/` prior to local build (`WPCP-P2.14-V01`).

---

## 4. Phase 3 — Evidence Verification Log & Acceptance Rubric (`E-01`–`E-17`)

### A. Strict Verification Protocol Applied to Every Submission
No item transitions to **`VERIFIED`** unless all four checks pass and are logged below:
1. **Source Recorded:** Exact filename, issuer (e.g., HMRC, Companies House, ICO, named UK solicitor/tax advisor, Hostinger receipt, vendor policy URL), and redaction verification (zero secrets stored).
2. **Date Recorded:** Issue date and workspace verification date (`YYYY-MM-DD`).
3. **Requirement Match:** Documentary fact matches the exact entity, registration, legal determination, or non-secret capability scope in `TASK_2_24` Sections 8–9 (unverified assertions remain excluded).
4. **Gate Status Rule:** Only genuinely substantiated items become **`VERIFIED`**; unsubstantiated, incomplete, or absent items retain **`MISSING`**, **`PENDING OWNER`**, **`PENDING ADVISOR`**, or **`BLOCKED`** (`E-17` stays **`ON HOLD`**).

### B. Current Verification Audit (`2026-12-02`) — Reusing `E-01`–`E-17`

| ID | Gate | Submission Received (`2026-12-02`) | Verified Source & Date | Requirement Check Result | Verified Status (`2026-12-02`) |
|---|---|---|---|---|---|
| **`E-01`** | Technical / `VER-06` code | Local codebase & `dist/` artifacts (pre-existing) | `TASK_2_21`–`2_23` + `verify:build` / `test:local-qa` / `bun audit` (`2026-12-02`) | Genuine technical proof (`0` forms, `0` cookies, `0` external font requests, `0` vulns) | **`VERIFIED`** |
| **`E-02`** | `VER-01`–`VER-03` UI | UI `/contact/` route & schema (pre-existing) | `Decision #39`, `#54`, `src/data/contactPageData.ts` (`2026-12-02`) | Email-only & `RH1 4HW` verified in UI (`VER-17` mail DNS stays separately `ON HOLD`) | **`VERIFIED`** *(UI only)* |
| **`E-03`** | `VER-18` / `#63` | `2026-02-15` Wayback HTML check (pre-existing) | `TASK_2_13` (`20260215043121`, `2026-11-28`) | Genuine parity for future Stage 3 single-hop `301` only | **`VERIFIED`** *(Stage 3 gated)* |
| **`E-04`** | `VER-04` / `VER-05` | **None received** (`/` & `/evidence/` checked) | *None* (`C-1`–`C-3` unverified statements `2026-11-27`) | Fails: no HMRC Sole Trader or Companies House cert present | **`MISSING`** / **`PENDING OWNER`** |
| **`E-05`** | `VER-04` | **None received** | *None* | Fails: no statutory disclosure wording approved | **`PENDING OWNER`** & **`PENDING ADVISOR`** |
| **`E-06`** | `VER-04` (`C-6`) | **None received** | *None* (`C-6: UNRESOLVED`, `2026-11-27`) | Fails: no qualified UK privacy advisor Controller/Processor determination | **`PENDING ADVISOR`** (**`BLOCKED`**) |
| **`E-07`** | `VER-05` / `VER-08` | **None received** | *None* (`C-4: "on process"`, `2026-11-27`) | Fails: no `GB` VAT cert or written non-VAT statement | **`MISSING`** / **`PENDING OWNER`** |
| **`E-08`** | `VER-06` | **None received** | *None* (`C-5: "unsure"`, `2026-11-27`) | Fails: no ICO register ref or validated exemption output | **`MISSING`** / **`PENDING OWNER`** / **`PENDING ADVISOR`** |
| **`E-09`** | `VER-06` | **None received** | *None* (`C-8: "during ongoing work"`, `2026-11-27`) | Fails: no numeric retention durations or legal review | **`MISSING`** / **`PENDING OWNER`** / **`PENDING ADVISOR`** |
| **`E-10`** | `VER-06` | **None received** | *None* | Fails: external vendor DPA & log retention docs absent | **`MISSING`** / **`PENDING OWNER`** (+ **`PENDING ADVISOR`**) |
| **`E-11`** | `VER-04`–`VER-06` | **None received** (`0/3` legal pages exist) | *None* (`#24` legal gate active) | Fails: depends on `E-04`–`E-10` + written UK advisor sign-off | **`BLOCKED`** (**`PENDING ADVISOR`**) |
| **`E-12`** | `VER-18` | **None received** (`NOT PURCHASED`) | *None* (`C-10` planned next month) | Fails: Hostinger hPanel plan unpurchased/unverified | **`MISSING`** / **`PENDING OWNER`** (**`BLOCKED`**) |
| **`E-13`** | `VER-18` / `VER-06` | **None received** | *None* | Fails: Stage 3 Cloudflare proxy vs `DNS-only` decision unconfirmed | **`MISSING`** / **`PENDING OWNER`** |
| **`E-14`** | `VER-18` | `6` repo adapter files inspected (pre-existing) | `/public/.htaccess`, `CNAME`, `wrangler.jsonc`, `vercel.json`, `deploy.yml`, `aistudio/` (`2026-12-02`) | Conflict audit **`VERIFIED`**; remediation **`BLOCKED`** pending `E-12` & `E-13` | **`VERIFIED`** *(Audit)* / **`BLOCKED`** *(Fix)* |
| **`E-15`** | `VER-18` | **None received** | *None* (`C-20`/`C-21` statement only) | Fails: backup integrity unverified & atomic rollback untested | **`MISSING`** / **`BLOCKED`** |
| **`E-16`** | `VER-18` | Local `.git` absence verified (`NO_GIT_DIR`); repo protection none | Root `list_dir` (`2026-12-02`) | Local absence **`VERIFIED`**; external GitHub readiness **`PENDING OWNER`** | **`VERIFIED`** *(Local Check)* / **`PENDING OWNER`** |
| **`E-17`** | `VER-17` | Intentionally excluded (`Decision #72`) | `TASK_2_20_2_EMAIL_DEFERRAL_AND_WEBSITE_CONTINUATION.md` (`2026-12-02`) | Locked `ON HOLD` — not requested or reactivated | **`ON HOLD`** (`Decision #72`) |

---

## 5. Final Verdict

- **Task Completion (`WPCP-P2.26-V01`):** **`COMPLETE`** *(Phase 1 Owner Checklist, Phase 2 Separate Legal Advisor Brief, and Phase 3 Evidence Verification Audit delivered cleanly within strict non-modification and secret-hygiene boundaries.)*
- **Actual Evidence Received Since `WPCP-P2.25-V01`:** **`0` new owner documents and `0` new advisor determinations.**
- **Verified Summary:**
  - **`VERIFIED` (Carried Local/Archival Only):** `E-01`, `E-02` (UI only), `E-03`, plus conflict audit (`E-14`) and local `.git` check (`E-16`).
  - **`MISSING` / `PENDING OWNER` / `PENDING ADVISOR` / `BLOCKED`:** `E-04`–`E-16` external documentary, legal, and Hostinger purchase proofs remain unclosed (**`0 / 4` external gates closed:** `VER-04`, `VER-05`, `VER-06`, and `VER-18` all remain **`BLOCKED`**).
  - **`ON HOLD`:** `VER-17` (`E-17`) remains strictly **`ON HOLD`** under `Decision #72`.
- **Stage 3 Authorisation Status:** **`NOT READY / NOT AUTHORISED`** *(External evidence intake must land and pass Phase 3 verification before `WPCP-P2.14-V01` or any Stage 3 preparation can proceed.)*
