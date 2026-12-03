# WPCP-P2.25-V01: Release 1 External Evidence Closure Execution

**Prompt ID:** `WPCP-P2.25-V01`  
**Project:** WPCarePoint.co.uk Rebuild  
**Date:** `2026-12-02`  
**Stage & Task:** Stage 2 — Design & Development (`Task 2.25: Release 1 External Evidence Closure Execution`)  
**Execution Mode:** Strictly **Local, Read-Only Evidence Closure Verification & Request Execution**  
**Stage 3 Authorisation Status:** **`NOT READY / NOT AUTHORISED`**

---

## 1. Governance Verification, Workspace Inspection & Strict Boundaries

### A. Verified Baseline Reviewed (`2026-12-02`)
1. **Required Documents Inspected:**
   - `/TASK_2_24_RELEASE_1_OWNER_EVIDENCE_AND_BLOCKER_PREPARATION.md` (reusing **Section 8 Owner vs Advisor Responsibility Matrix** and **Section 9 Evidence Collection Matrix `E-01`–`E-17`** verbatim as the single canonical tracker — no duplicate tracking system created).
   - `/PROJECT_STATUS.md` (`Decisions #1–#74`, `VER-01`–`VER-20`, Risks, and Section 7 log).
   - `/PROMPT_REGISTER.md` (Parts A–C through `WPCP-P2.24-V01`).
2. **Workspace Evidence Check (`/` and `/evidence/`):**
   - Inspected root directory `/` (`46` files, `6` subdirectories; zero `.git` directory; zero newly uploaded HMRC, Companies House, VAT, ICO, UK legal review, sub-processor DPA/log, Cloudflare, backup, or Hostinger hPanel plan documents).
   - Inspected `/evidence/`: contains solely `/evidence/Paste_November_23__2026_-_7_51PM_72c06835` (historical `305` Indexed Pages snapshot).
   - Result: **Zero new external owner documents or qualified UK legal/privacy advisor determinations have been supplied since `WPCP-P2.24-V01`.**

### B. Strict Non-Modification & `VER-17` Hold Confirmation
- **Decision Integrity:** `Decisions #1–#74` are preserved verbatim. **`Decision #75` was NOT created.**
- **`VER-17` Lock (`Decision #72`):** All business email DNS recovery (`MX`, `SPF`, `DKIM`, `DMARC`), Namecheap Private Email DNS exports, and Gmail/Outlook delivery tests remain **strictly `ON HOLD`**. Email DNS was not reactivated, inspected, or requested.
- **Zero Prohibited Changes:** Zero modifications made to `src/`, `package.json`, `bun.lock`, `index.html`, `server.ts`, `vite.config.ts`, `.htaccess`, `CNAME`, `wrangler.jsonc`, `vercel.json`, `deploy.yml`, live DNS, hosting accounts, legal policies (`0/3` legal routes drafted or published), or `301`/`410` redirects.
- **Security & Secret Hygiene:** Zero passwords, private keys, SSH keys, API tokens, or billing credentials requested. No hosting plan was purchased and no DNS settings were altered.

---

## 2. Canonical Matrix Reuse & Status Separation (`E-01`–`E-17`)

Per `WPCP-P2.25-V01`, this execution reuses the exact item IDs (`E-01`–`E-17`) from `/TASK_2_24_RELEASE_1_OWNER_EVIDENCE_AND_BLOCKER_PREPARATION.md` **Section 9** and the exact accountability assignments from **Section 8**, grouped cleanly below by their verified status as of `2026-12-02`:

### A. `VERIFIED` (Preserved Local Technical & Archival Baselines Only — `0` External Legal/Hosting Gates Closed)
- **`E-01` (`Technical / VER-06 code scope`):** Release 1 `16`-route local build, self-hosted local `.woff2` fonts (`0` external Google Fonts requests), `0` `<form>`, `0` tracking cookies/`localStorage`, `0` runtime vulnerabilities (`bun audit`), and WCAG 2.2 AA / resilience QA (`P2.21`–`P2.23`). *Preserved untouched.*
- **`E-02` (`VER-01`–`VER-03` UI/Contact Scope Only):** `contact@wpcarepoint.co.uk` (Email-only) and `RH1 4HW` (`/contact/` only per `Decision #39`) verified in local UI/schema. *(Email DNS `VER-17` remains separately `ON HOLD`.)*
- **`E-03` (`VER-18` / `Decision #63` Historical Content Check):** `2026-02-15` (`20260215043121`) Wayback snapshot parity verified (`Outcome A` `301 -> /services/website-care-support/` cleared strictly for future Stage 3 execution).
- **`E-14` *(Conflict Audit Verified Locally; Fix Blocked)*:** All `6` on-disk deployment adapter conflicts (`/public/.htaccess`, `/CNAME` + `/public/CNAME`, `/wrangler.jsonc`, `/vercel.json`, `/.github/workflows/deploy.yml` vs `/bun.lock`, `/public/assets/aistudio/`) are verified on disk. *Remediation remains **`BLOCKED`** on `E-12` and `E-13`.*
- **`E-16` *(Local Absence Verified; Repo Governance Pending Owner)*:** Local workspace `.git` absence (`NO_GIT_DIR`) verified on disk. *External GitHub repo branch protection & Actions secret readiness remains **`PENDING OWNER`**.*

### B. `MISSING` (Documentary Artifacts Absent From Repository & `/evidence/`)
- **`E-04` (`VER-04`):** HMRC Sole Trader proof OR Companies House Certificate of Incorporation (`C-1`–`C-3` remain unverified owner statements).
- **`E-07` (`VER-05` / `VER-08`):** Official `GB` VAT Registration Certificate OR written below-threshold / non-VAT confirmation (`C-4: "on process"`).
- **`E-08` (`VER-06`):** ICO Data Protection Fee Register Reference (`ZA`/`ZB`) OR saved ICO self-assessment exemption record (`C-5: "unsure"`).
- **`E-09` (`VER-06`):** Numerical retention periods and deletion workflow (`C-8: "during ongoing work"`).
- **`E-10` (`VER-06`):** Official non-secret sub-processor DPA/log retention documentation for Namecheap Private Email (`C-11`), GitHub Pages (current live host), Hostinger hPanel (planned target), and Cloudflare (`C-18` if proxied).
- **`E-12` (`VER-18`):** Target Hostinger hPanel purchase invoice/confirmation and non-secret plan capability export (`C-10: "planned next month"` -> **`NOT PURCHASED / UNVERIFIED`**).
- **`E-13` (`VER-18` / `VER-06`):** Stage 3 Cloudflare proxy / `DNS-only` / SSL / `Web Analytics OFF` configuration decision (`C-18` vs observed `ns1/ns2.dns-parking.com` -> GitHub Pages).
- **`E-15` (`VER-18`):** Verified offline `C-20` Namecheap cPanel backup availability confirmation + dry-run atomic rollback test record (`C-21` no-staging risk acceptance).

### C. `PENDING OWNER` (Direct Actions Required From Project Owner)
- **`E-04` (`VER-04`):** Submit redacted HMRC Sole Trader trading confirmation (hiding UTR/NI/bank secrets) OR Companies House Certificate of Incorporation (`Ltd`/`LLP`), clarify `"on process"` (`C-3`), and confirm statutory legal notice address (`RH1 4HW` vs registered office).
- **`E-05` (`VER-04` — Joint with Advisor):** Confirm commercial/trading name disclosure (`WPCarePoint UK` / `[Legal Name] t/a WPCarePoint UK`) for footer & legal pages.
- **`E-07` (`VER-05`):** Provide `GB` VAT Certificate once issued OR written confirmation of current non-VAT status.
- **`E-08` (`VER-06`):** Complete ICO Data Protection Fee check/self-assessment and provide reference number (`ZA`/`ZB`) or saved exemption outcome.
- **`E-09` (`VER-06` — Operational Input):** Confirm actual operational retention windows needed for unconverted enquiries, closed client projects/backups, and accounting/HMRC records.
- **`E-10` (`VER-06`):** Supply official provider policy/DPA/log-retention links/extracts for active mailbox host (Namecheap Private Email) and target web host (once Hostinger plan is purchased).
- **`E-12` (`VER-18`):** Once the owner independently purchases the Hostinger hPanel plan, provide strictly **non-secret** specs (tier, UK/EU datacentre, `LiteSpeed` vs `Apache`, `.htaccess` `301`/`410`/`ErrorDocument 404`/security header support, SSH/`rsync`/FTPS/`Git` transport, AutoSSL, backup cadence, HTTP log retention, and confirmation that hPanel Email Routing stays `Remote Mail Exchanger`).
- **`E-13` (`VER-18`):** Confirm whether Cloudflare proxy (`Full (Strict)`, `Web Analytics OFF`) will sit in front of Hostinger or remain unused (`DNS-only`).
- **`E-15` (`VER-18`):** Confirm offline `C-20` origin backup integrity before any Stage 3 host switch.
- **`E-16` (`VER-18`):** Confirm GitHub repository `main` branch protection, Actions encrypted-secret readiness, and disposal approval for `/public/assets/aistudio/` (`6` unused PNGs, `511K`).

### D. `PENDING ADVISOR` (Qualified UK Legal / Privacy / Tax Advisor Sign-Offs Required)
- **`E-05` (`VER-04`):** Confirm exact UK Companies Act 2006 / Business Names statutory trading disclosure wording for `/privacy-policy/`, `/terms-and-conditions/`, and site footer.
- **`E-06` (`VER-04` / `Decision #59 C-6`):** Issue written UK GDPR **Data Controller vs Art. 28 Data Processor** determination covering (a) public website & direct `contact@wpcarepoint.co.uk` enquiries vs (b) client WordPress maintenance, encrypted backups, malware cleanup, and WooCommerce data, plus client DPA / DPO / UK-EEA transfer assessment.
- **`E-07` *(Tax Advisor if applicable)*:** Confirm UK VAT invoice/pricing disclosure rules before any `£` pricing replaces `"Enquire for Pricing"`.
- **`E-08` (`VER-06`):** Validate owner's ICO registration category or written exemption reasoning for UK B2B WordPress agency operations.
- **`E-09` (`VER-06`):** Approve UK GDPR Art. 5(1)(e) / Art. 13(2)(a) & UK statutory tax retention schedule with exact numeric durations and purge triggers.
- **`E-10` & `E-11` (`VER-04`–`VER-06`):** Review sub-processor/host log disclosures and UK PECR strictly-necessary cookie rules (acknowledging verified local `.woff2` self-hosting and `0` analytics/forms), then issue written sign-off before `/privacy-policy/`, `/cookie-policy/`, and `/terms-and-conditions/` are drafted or built.

### E. `BLOCKED` (Gates & Execution Steps That Cannot Proceed)
- **`E-11` (`VER-04`–`VER-06` Legal Route Build / `WPCP-P2.14-V01` Legal Scope):** **`BLOCKED`** — Blocked on `E-04`–`E-10` + `PENDING ADVISOR` sign-off (`Decision #24` strictly prohibits placeholder legal pages).
- **`E-14` (`VER-18` Adapter, `.htaccess` & CI Remediation):** **`BLOCKED`** — Blocked on `E-12` (Hostinger purchase & non-secret specs) and `E-13` (Cloudflare intent).
- **`E-15` (`VER-18` Atomic Rollback Dry Run):** **`BLOCKED`** — Blocked on `E-12` (purchased Hostinger deployment transport & backup mechanics).
- **Stage 3 Cutover (`VER-04`, `VER-05`, `VER-06`, `VER-18`, plus `VER-17` Hold):** **`BLOCKED` / `NOT READY / NOT AUTHORISED`**.

### F. Separate Hold Lock (`Decision #72`)
- **`E-17` (`VER-17` Business Email DNS — `MX`/`SPF`/`DKIM`/`DMARC`):** **`ON HOLD`** (`Decision #72`). Excluded from active owner evidence collection in `WPCP-P2.25-V01`; must be reactivated separately (`Task 2.20.3`) before Stage 3 production email reliance.

---

## 3. Concise Outstanding-Evidence Request List (Actionable & Non-Secret)

> **Security & Hold Reminder:** Please **DO NOT** send passwords, hPanel/cPanel logins, FTP/SSH passwords, private SSH keys, Hostinger/Cloudflare API tokens, UTR/National Insurance numbers, or email DNS (`MX`/`SPF`/`DKIM`/`DMARC`) records while `VER-17` remains **`ON HOLD`**.

### Action Group 1 — Owner Direct Submissions (`PENDING OWNER`)
1. **Business Identity (`VER-04` / `E-04`, `E-05`):** Provide redacted proof of Sole Trader status (legal full name + `WPCarePoint UK` trading start confirmation with UTR/NI/bank details hidden) **OR** the Companies House Certificate of Incorporation (`Company #`, registered office, and jurisdiction), plus confirm whether `RH1 4HW` is also the statutory notice address.
2. **VAT Status (`VER-05` / `E-07`):** Provide the `GB` VAT registration certificate once `"on process"` completes, **OR** written confirmation that WPCarePoint remains below threshold / unregistered at Release 1.
3. **ICO Fee Check (`VER-06` / `E-08`):** Run the official ICO registration fee self-assessment and supply either the active `ZA`/`ZB` registration reference + expiry date or the saved exemption outcome.
4. **Operational Retention Windows (`VER-06` / `E-09`):** Specify your actual intended keep-and-delete periods (in months/years) for (a) unconverted `contact@wpcarepoint.co.uk` enquiries, (b) closed client project/support files & backups, and (c) invoices/tax records.
5. **Sub-Processor Policy Links (`VER-06` / `E-10`):** Confirm official non-secret DPA / server-log retention policy pages for Namecheap Private Email and (once purchased) Hostinger hPanel.
6. **Hostinger hPanel Non-Secret Specs (`VER-18` / `E-12`):** Once you purchase the Hostinger hPanel plan yourself, confirm (without any login credentials): exact plan tier, UK/EU datacentre, web server (`LiteSpeed` vs `Apache`), `.htaccess` support (`[R=410,L]`, `[R=301,L]`, `ErrorDocument 404 /404.html`, `mod_headers`), available deploy transport (`SSH/rsync`, `FTPS`, or `hPanel Git`), AutoSSL, backup frequency/restore mechanism, HTTP log retention window, and `Remote Mail Exchanger` email routing confirmation.
7. **Cloudflare, Backup & Repo Hygiene (`VER-18` / `E-13`, `E-15`, `E-16`):** Confirm (a) Stage 3 Cloudflare mode (`DNS-only` vs Cloudflare proxy `Full (Strict)` + `Web Analytics OFF`), (b) verified offline availability of your `C-20` Namecheap cPanel backup, (c) GitHub repo branch protection & Actions secret readiness, and (d) approval to move `/public/assets/aistudio/` (`6` unused PNGs) into `/evidence/` before cutover.

### Action Group 2 — Qualified UK Legal / Privacy / Tax Advisor Actions (`PENDING ADVISOR`)
1. **Statutory Entity Wording (`VER-04` / `E-05`):** Confirm exact UK Business Names / Companies Act 2006 legal disclosure text for `/privacy-policy/`, `/terms-and-conditions/`, and footer notices.
2. **UK GDPR Role Determination (`VER-04` / `E-06`, `C-6`):** Issue written legal classification separating WPCarePoint's **Data Controller** duties (website logs, `contact@wpcarepoint.co.uk` enquiries, own billing) from **Art. 28 Data Processor** obligations (client WordPress care, backups, malware cleanup, WooCommerce stores), including whether a client DPA is required and confirming DPO / international transfer wording.
3. **ICO & Retention Validation (`VER-06` / `E-08`, `E-09`):** Validate the owner's ICO outcome and approve exact numeric retention periods (UK GDPR Art. 5 / Art. 13 + HMRC statutory alignment).
4. **PECR / Log & Final Legal Policy Sign-Off (`VER-06` / `E-10`, `E-11`):** Review provider log/sub-processor wording alongside verified `0` tracking cookies / self-hosted `.woff2` fonts (`E-01`), and provide written approval before `/privacy-policy/`, `/cookie-policy/`, and `/terms-and-conditions/` are drafted or built locally.

---

## 4. Gate-by-Gate Closure Status & Execution Verdict

| Gate ID | Gate Description | Current Execution Status (`2026-12-02`) | Exact Blocker / Responsible Party | Next Step to Unblock |
|---|---|---|---|---|
| **`VER-04`** | Legal Entity, Statutory Wording & UK GDPR Controller/Processor Role (`E-04`, `E-05`, `E-06`) | **`BLOCKED`** (`0` documentary entity proof; `C-6` unresolved) | **`PENDING OWNER`** (`E-04`, `E-05`) & **`PENDING ADVISOR`** (`E-05`, `E-06`) | Owner supplies HMRC/Companies House proof + advisor issues statutory wording & Controller/Processor determination. |
| **`VER-05`** | Companies House / Business Reg Outcome & UK VAT Status (`E-04`, `E-07`) | **`BLOCKED`** (`"on process"` unverified; `0` certs supplied) | **`PENDING OWNER`** (+ Tax Advisor if VAT threshold applies) | Owner supplies completed registration outcome & `GB` VAT certificate (or written non-VAT confirmation). |
| **`VER-06`** | ICO Fee Status, Retention Schedule, Vendor Logs & Legal Sign-Off (`E-01`, `E-08`–`E-11`) | **`BLOCKED`** *(Local `.woff2` / `0` trackers **`VERIFIED`** in `E-01`; external ICO/retention/logs/sign-off **`MISSING`**)* | **`PENDING OWNER`** (`E-08`–`E-10`) & **`PENDING ADVISOR`** (`E-08`–`E-11`) | Complete ICO check, advisor-approved numeric retention schedule, provider log/DPA extraction, & legal policy review. |
| **`VER-18`** | Hostinger hPanel Purchase, `6` Adapter Conflicts, `.htaccess`/CI Alignment & Rollback (`E-03`, `E-12`–`E-16`) | **`OPEN — BLOCKED`** *(Wayback `E-03` & conflict inventory `E-14` **`VERIFIED`**; Hostinger plan **`NOT PURCHASED`**; rollback **`MISSING`**)* | **`PENDING OWNER`** (`E-12`, `E-13`, `E-15`, `E-16`) | Owner purchases Hostinger plan & exports non-secret specs + confirms Cloudflare/backup/repo readiness -> unlocks local `WPCP-P2.14-V01` remediation & rollback testing. |
| **`VER-17`** | Business Email DNS (`MX`/`SPF`/`DKIM`/`DMARC`) & Delivery Auth (`E-17`) | **`ON HOLD`** (`Decision #72` — intentionally locked; **not reactivated**) | Owner deferral (`Decision #72`) | Keep strictly `ON HOLD` now; reactivate separately via `Task 2.20.3` prior to Stage 3 production email reliance. |

### Final Verdict
- **Task Completion (`WPCP-P2.25-V01`):** **`COMPLETE`** *(Workspace verified, canonical `TASK_2_24` Sections 8 & 9 reused without duplication, zero evidence fabricated, zero prohibited edits made, and `VER-17` kept strictly `ON HOLD`.)*
- **External Evidence Gates (`VER-04`, `VER-05`, `VER-06`, `VER-18`):** **`0 / 4 CLOSED` (`INCOMPLETE` — `BLOCKED`)**
- **Next Authorised Action:** Off-repo execution of **Action Group 1 (`Owner`)** and **Action Group 2 (`Qualified UK Legal/Privacy/Tax Advisor`)** above. Once returned and verified, authorise **`WPCP-P2.14-V01`** (local-only legal pages + `VER-18` `.htaccess`/adapter remediation + atomic rollback testing), followed later by `Task 2.20.3` (`VER-17` reactivation) before Stage 3 sign-off.
- **Stage 3 Authorisation Status:** **`NOT READY / NOT AUTHORISED`**
