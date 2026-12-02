# WPCarePoint.co.uk — Email DNS Recovery & Verification Preparation (`WPCP-P2.20.1`)

**Prompt ID:** `WPCP-P2.20.1`  
**Date:** `2026-12-01` *(Read-only DoH / RDAP re-check timestamp: `2026-12-02T07:20:12Z`)*  
**Stage & Task:** `Stage 2: Design & Development — Task 2.20.1: Email DNS Recovery & Verification Preparation`  
**Execution Mode:** **Read-Only DNS/Record Inspection & Documentation Preparation Only** *(Zero DNS, nameserver, hosting, website code, or production changes permitted)*  
**`VER-17` Gate Status:** **`OPEN`** *(Must remain `OPEN` until live email delivery and `Authentication-Results` pass are verified)*  
**Final Verdict:**  
- **`Email DNS Recovery: BLOCKED BY MISSING OWNER EVIDENCE`**  
- **`Stage 3: NOT READY / NOT AUTHORISED.`**

---

## 1. Review of Project Governance Records (`VER-17`, `Decision #69` & `P2.20`)

Reviewed `/PROJECT_STATUS.md` (lines `1–232`), `/PROMPT_REGISTER.md`, and `/TASK_2_20_EVIDENCE_CLOSURE_AND_MIGRATION_PREP.md` (`WPCP-P2.20-V01`):

1. **Email Channel & Provider Scope (`#54`, `#59`, `VER-01`, `VER-02`, `VER-17`):**
   - Release 1 `/contact/` operates strictly **Email-only** via `contact@wpcarepoint.co.uk` (`0` web `<form>`, `0` Resend/Postmark/Turnstile backend).
   - Owner Statement `C-11` identifies **Namecheap Private Email** as the business email provider; `C-12` states `contact@wpcarepoint.co.uk` receives and replies; `C-19` states `MX`/`SPF`/`DKIM`/`DMARC` were configured; `C-17` reports registrar DNS/nameservers at Namecheap; `C-18` reports Cloudflare SSL/TLS is active (while traffic proxy & DNS require verification).
2. **Evidence Gap & Conflict Highlighted in `Decision #69` & `TASK_2_20_EVIDENCE_CLOSURE_AND_MIGRATION_PREP.md`:**
   - Despite `C-17`, `C-18`, and `C-19`, public DoH lookups (`2026-11-28`, `2026-12-02T07:05Z`, and re-verified `2026-12-02T07:20:12Z`) return **`ns1.dns-parking.com.` / `ns2.dns-parking.com.`** (`SOA ... dns.hostinger.com.`) with **empty `MX`**, **empty `TXT` (SPF)**, **`NXDOMAIN` `_dmarc`**, and **`NXDOMAIN` DKIM selectors**, while apex `A` (`185.199.108–111.153`) and `www` `CNAME` (`wpcarepoint1.github.io.`) serve live GitHub Pages.
   - Workspace inspection confirms **zero** exported Namecheap Private Email DNS files, **zero** registrar nameserver screenshots/exports, and **zero** external email delivery header receipts exist in the repository (`/evidence/` holds only GSC indexed data).
   - **`VER-17` remains strictly `OPEN / URGENT BLOCKER`** under `#69` and this preparation report until owner registrar proof, exported Namecheap Private Email records, public propagation, and external Gmail/Outlook delivery + `Authentication-Results` (`SPF`, `DKIM`, `DMARC`) pass evidence are supplied.

---

## 2. Authoritative DNS Provider Verification Status (Registrar Evidence Required)

> **Strict Governance Rule:** Public DoH telemetry shows which nameservers currently answer queries on the public Internet, **not** why the registrar was pointed there or which account is intended to be authoritative. **Do NOT assume Cloudflare or Hostinger is permanently active/intended without owner-provided registrar evidence.**

### A. Registrar & Workspace Evidence Inspection
| Evidence Source | Checked On | Observed Result | Authoritative Confirmation Status |
|---|---|---|---|
| **Workspace Repository (`/` & `/evidence/`)** | `2026-12-02T07:20Z` | **Zero** registrar exports, DNS zone dumps, or Namecheap Private Email record exports present. | **Missing** |
| **Nominet RDAP (`https://rdap.nominet.uk/uk/domain/wpcarepoint.co.uk`)** | `2026-12-02T07:20:12Z` | Returned **`HTTP 429`** (rate-limited; registrar & WHOIS NS lock not independently retrievable from environment). | **Unconfirmed (`HTTP 429`)** |
| **Owner Statements (`C-17` / `C-18`) vs Public Telemetry** | `2026-11-27` / `2026-12-02T07:20:12Z` | `C-17` reports Namecheap NS; `C-18` reports Cloudflare SSL/TLS; live DoH queries report `ns1/ns2.dns-parking.com.` (`Hostinger`). | **BLOCKED — Registrar Account Evidence Required** |

### B. Read-Only Live Public DNS Telemetry (`2026-12-02T07:20:12Z`, `dns.google`)
*(Non-destructive read-only lookup only; zero records or nameservers modified.)*

| Query Name | Record Type | DNS Status | Observed Public Answer / Authority | TTL |
|---|---|---|---|---|
| `wpcarepoint.co.uk` | `SOA` | `NOERROR (0)` | `ns1.dns-parking.com. dns.hostinger.com. 2026112601 10000 2400 604800 600` | `3600` |
| `wpcarepoint.co.uk` | `NS` | `NOERROR (0)` | `ns1.dns-parking.com.`, `ns2.dns-parking.com.` | `21600` |
| `wpcarepoint.co.uk` | `A` | `NOERROR (0)` | `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153` | `14400` |
| `wpcarepoint.co.uk` | `AAAA` | `NOERROR (0)` | **Empty** (`Answers: []`, SOA authority only) | — |
| `www.wpcarepoint.co.uk` | `CNAME` | `NOERROR (0)` | `wpcarepoint1.github.io.` | `14400` |
| `wpcarepoint.co.uk` | `MX` | `NOERROR (0)` | **Empty** (`Answers: []`, SOA authority only) | — |
| `wpcarepoint.co.uk` | `TXT` | `NOERROR (0)` | **Empty** (`Answers: []`, SOA authority only) | — |
| `_dmarc.wpcarepoint.co.uk` | `TXT` | `NXDOMAIN (3)` | **Non-existent** (`Answers: []`, SOA authority only) | — |
| `default._domainkey.wpcarepoint.co.uk` | `TXT` | `NXDOMAIN (3)` | **Non-existent** (`Answers: []`) | — |
| `privateemail._domainkey.wpcarepoint.co.uk` | `TXT` | `NXDOMAIN (3)` | **Non-existent** (`Answers: []`) | — |
| `dkim._domainkey.wpcarepoint.co.uk` | `TXT` | `NXDOMAIN (3)` | **Non-existent** (`Answers: []`) | — |
| `mail.wpcarepoint.co.uk` | `A` | `NXDOMAIN (3)` | **Non-existent** (`Answers: []`) | — |
| `autodiscover.wpcarepoint.co.uk` | `CNAME` | `NXDOMAIN (3)` | **Non-existent** (`Answers: []`) | — |

**Conclusion for Instruction 2:** Current authoritative DNS delegation observed publicly is `ns1/ns2.dns-parking.com.`, **but this remains unconfirmed by owner-provided registrar evidence**, and directly conflicts with `C-17` (Namecheap) and `C-18` (Cloudflare). Before *any* record is edited, the owner must supply a non-secret registrar screenshot/export confirming (a) which domain registrar manages `wpcarepoint.co.uk`, (b) what nameservers are set at the registrar, and (c) which DNS provider (`Hostinger DNS`, `Namecheap DNS`, or `Cloudflare`) is intended to stay authoritative.

---

## 3. Requested Non-Secret Owner Exports Needed to Unblock Recovery

> **Security & Privacy Rule:** **NEVER share, paste, or upload passwords, mailbox logins, account PINs, API tokens, 2FA backup codes, or DKIM private keys.** Share **public DNS configuration values and redacted header/screen outputs only**.

To unblock **Task 2.20.1**, the owner must supply the following **two non-secret evidence sets**:

### Set A — Registrar & Active Zone Confirmation (Non-Secret)
1. Screenshot or plain-text export from the **domain registrar control panel** for `wpcarepoint.co.uk` showing the exact **Nameservers** currently saved (`Custom DNS` vs `BasicDNS` vs `Cloudflare`) and whetherregistrar-level `DNSSEC` is `OFF` or `ON`.
2. Read-only screenshot or CSV/bind export of all non-secret records currently saved inside that **active DNS zone panel** (`A`, `CNAME`, `MX`, `TXT`).
3. Owner confirmation of which **single** authoritative DNS provider should hold DNS long-term (e.g., retain current registrar-selected NS vs switch — **no NS change now without plan**).

### Set B — Namecheap Private Email Exact DNS Export (Non-Secret)
Log into the **Namecheap Private Email** dashboard (and/or Namecheap `Domain List -> Manage -> Advanced DNS -> Mail Settings` where Private Email generated your zone records) and export/copy verbatim:
1. **`MX` record(s):** Exact host/name (`@` or `wpcarepoint.co.uk`), exact mail server target(s), exact priority number(s), and TTL.
2. **`SPF` (`TXT`) record:** Exact host/name (`@`) and exact verbatim `v=spf1 ...` value shown in Namecheap Private Email.
3. **`DKIM` (`TXT`) record:** Exact host/selector name (`<exact-selector>._domainkey`) and exact verbatim public key string (`v=DKIM1; k=rsa; p=...` or panel format) — **public key only, never private key**.
4. **`DMARC` (`TXT`) record:** Exact host/name (`_dmarc`) and exact verbatim `v=DMARC1; ...` policy string from your Private Email setup (or explicit owner approval if a policy change is requested later).
5. **Optional Private Email Subdomain Records (Only if listed in your Namecheap Private Email portal):** Any verified `autodiscover` `CNAME` / `SRV` or `mail` record verbatim from the portal.

---

## 4. Comparison: Verified Mail Records vs Current Live DNS Zone

*Because Namecheap Private Email exports have not been provided yet, **no mail record values are assumed, invented, or recommended** below (`Instruction 7`).*

| Mail DNS Function | Host / Name | Verified Namecheap Private Email Value | Live DNS Observed (`2026-12-02T07:20:12Z`) | Discrepancy / Match Status |
|---|---|---|---|---|
| **Inbound Mail Exchanger (`MX`)** | `@` (`wpcarepoint.co.uk`) | `[PENDING OWNER EXPORT FROM NAMECHEAP PRIVATE EMAIL]` | **`NOERROR` — EMPTY (`Answers: []`)** | **MISSING LIVE** — Cannot verify target match until owner export arrives. |
| **Sender Policy Framework (`SPF` `TXT`)** | `@` (`wpcarepoint.co.uk`) | `[PENDING OWNER EXPORT FROM NAMECHEAP PRIVATE EMAIL]` | **`NOERROR` — EMPTY (`Answers: []`)** | **MISSING LIVE** — Unauthorised senders/deliverability unprotected. |
| **DKIM Signing (`DKIM` `TXT`)** | `[PENDING SELECTOR]._domainkey` | `[PENDING OWNER EXPORT FROM NAMECHEAP PRIVATE EMAIL]` | **`NXDOMAIN`** on `default`, `privateemail`, and `dkim` `_domainkey` | **MISSING LIVE** — Exact selector & public key unverified. |
| **DMARC Policy (`DMARC` `TXT`)** | `_dmarc` (`_dmarc.wpcarepoint.co.uk`) | `[PENDING OWNER EXPORT FROM NAMECHEAP PRIVATE EMAIL]` | **`NXDOMAIN` (`Answers: []`)** | **MISSING LIVE** — Policy unverified and absent publicly. |
| **Optional Helper Records (`autodiscover` / `mail`)** | `autodiscover` / `mail` | `[PENDING OWNER EXPORT — ONLY IF USED BY PRIVATE EMAIL]` | **`NXDOMAIN` (`Answers: []`)** | **ABSENT LIVE** — Confirm whether Namecheap Private Email lists them. |

---

## 5. Proposed DNS Recovery Table (Awaiting Verified Owner Exports)

*This table strictly applies **Instruction 5** and **Instruction 7**: unverified mail record values are **NOT invented or pre-filled**. Existing website records verified via live DoH are explicitly locked for preservation (`Instruction 6`).*

| Record type | Host/name | Exact verified value | Priority *(if applicable)* | Required action | Source of verification |
|---|---|---|---|---|---|
| **`A`** | `@` (`wpcarepoint.co.uk`) | `185.199.108.153` *(TTL `14400`)* | N/A | **`NO CHANGE — PRESERVE`** *(Keep untouched for live website)* | Read-only live DoH (`2026-12-02T07:20:12Z`); must match active registrar DNS panel |
| **`A`** | `@` (`wpcarepoint.co.uk`) | `185.199.109.153` *(TTL `14400`)* | N/A | **`NO CHANGE — PRESERVE`** *(Keep untouched for live website)* | Read-only live DoH (`2026-12-02T07:20:12Z`); must match active registrar DNS panel |
| **`A`** | `@` (`wpcarepoint.co.uk`) | `185.199.110.153` *(TTL `14400`)* | N/A | **`NO CHANGE — PRESERVE`** *(Keep untouched for live website)* | Read-only live DoH (`2026-12-02T07:20:12Z`); must match active registrar DNS panel |
| **`A`** | `@` (`wpcarepoint.co.uk`) | `185.199.111.153` *(TTL `14400`)* | N/A | **`NO CHANGE — PRESERVE`** *(Keep untouched for live website)* | Read-only live DoH (`2026-12-02T07:20:12Z`); must match active registrar DNS panel |
| **`CNAME`** | `www` (`www.wpcarepoint.co.uk`) | `wpcarepoint1.github.io.` *(TTL `14400`)* | N/A | **`NO CHANGE — PRESERVE`** *(Keep untouched for live website)* | Read-only live DoH (`2026-12-02T07:20:12Z`); must match active registrar DNS panel |
| **`MX`** | `@` (`wpcarepoint.co.uk`) | `[PENDING OWNER EXPORT FROM NAMECHEAP PRIVATE EMAIL]` | `[PENDING OWNER EXPORT]` | **`ADD ONLY AFTER OWNER EXPORT + REGISTRAR NS CONFIRMATION`** | **Owner export from Namecheap Private Email portal (Not Yet Supplied)** |
| **`TXT`** *(SPF)* | `@` (`wpcarepoint.co.uk`) | `[PENDING OWNER EXPORT FROM NAMECHEAP PRIVATE EMAIL]` | N/A | **`ADD ONLY AFTER OWNER EXPORT + SINGLE-SPF CHECK`** *(Ensure only 1 `v=spf1` TXT exists on `@`)* | **Owner export from Namecheap Private Email portal (Not Yet Supplied)** |
| **`TXT`** *(DKIM)* | `[PENDING OWNER EXPORT — <selector>._domainkey]` | `[PENDING OWNER EXPORT FROM NAMECHEAP PRIVATE EMAIL]` | N/A | **`ADD ONLY AFTER OWNER EXPORT`** *(Verify exact selector & full un-truncated key)* | **Owner export from Namecheap Private Email portal (Not Yet Supplied)** |
| **`TXT`** *(DMARC)* | `_dmarc` (`_dmarc.wpcarepoint.co.uk`) | `[PENDING OWNER EXPORT FROM NAMECHEAP PRIVATE EMAIL]` | N/A | **`ADD ONLY AFTER OWNER EXPORT`** *(Deploy alongside verified SPF + DKIM)* | **Owner export from Namecheap Private Email portal (Not Yet Supplied)** |
| **`CNAME` / `A`** *(Optional)* | `[IF PROVIDED BY PRIVATE EMAIL: e.g. autodiscover / mail]` | `[PENDING OWNER CONFIRMATION FROM NAMECHEAP PRIVATE EMAIL]` | N/A | **`VERIFY NECESSITY BEFORE ADDING`** *(Skip if not provided in Private Email DNS page)* | **Owner export from Namecheap Private Email portal (Not Yet Supplied)** |

---

## 6. Existing Website Records That MUST Remain Unchanged

During any mail DNS recovery operation (`VER-17`), the following live website records **MUST NOT** be deleted, overwritten, or converted into proxied/redirected records:

1. **Apex Root `@` (`wpcarepoint.co.uk`) `A` Records (`4` GitHub Pages IPs, `TTL 14400`):**
   - `185.199.108.153`
   - `185.199.109.153`
   - `185.199.110.153`
   - `185.199.111.153`
2. **`www` (`www.wpcarepoint.co.uk`) `CNAME` Record (`TTL 14400`):**
   - `wpcarepoint1.github.io.`
3. **Current Nameservers (`NS`) & `SOA` (`ns1.dns-parking.com.`, `ns2.dns-parking.com.`):**
   - **Do NOT alter nameservers** as part of mail DNS preparation. Any future nameserver change (e.g., moving back to Namecheap, keeping Hostinger, or adopting Cloudflare later) must happen **only** after full zone export so neither the live GitHub Pages site (`A`/`CNAME`) nor email (`MX`/`TXT`) drops during transition.
4. **Future Hostinger Routing Guard (`VER-18` reminder):**
   - Whenever Hostinger hPanel DNS/hosting is later configured, verify Hostinger's domain **Email Routing** is set to **Remote Mail Exchanger** (never Local Mail Exchanger) so Hostinger never tries to deliver `@wpcarepoint.co.uk` internally instead of routing to Namecheap Private Email.

---

## 7. Safe Owner Execution & Required Delivery Verification Checklist

*Do NOT execute Step 4 onward until Steps 1–3 are completed and reviewed.*

### Phase 1 — Read-Only Evidence Collection (No Live Changes)
- [ ] **1. Confirm Registrar & Nameservers:** Capture a non-secret screenshot/export of the registrar panel showing active nameservers (`DNS1/DNS2`) and confirm which single provider controls the active zone right now.
- [ ] **2. Export Namecheap Private Email Records (Non-Secret):** Export verbatim `MX` (hosts + priorities), `SPF` (`TXT`), `DKIM` (`<selector>._domainkey` + public key `TXT`), `DMARC` (`_dmarc` `TXT`), and any optional `autodiscover` record directly from the Namecheap Private Email portal.
- [ ] **3. Cross-Check Target Zone Before Editing:** Read the currently active DNS zone (confirmed in Step 1) and confirm it already contains the `4` GitHub Pages `A` records and `www` `CNAME` (`wpcarepoint1.github.io.`) unchanged, plus zero conflicting `v=spf1` or old `MX` entries.

### Phase 2 — Controlled Owner Application (Single Authoritative Zone Only)
- [ ] **4. Preserve Web Records Explicitly:** Verify none of the `4` `@` `A` records (`185.199.108–111.153`) or `www` `CNAME` (`wpcarepoint1.github.io.`) are touched during entry.
- [ ] **5. Enter Verified Mail Records:** Add **only** the verified Namecheap Private Email `MX`, `SPF`, `DKIM`, and `DMARC` records onto the **active authoritative zone** (noting many DNS panels automatically append `.wpcarepoint.co.uk`, so avoid accidental double-domain entries like `_dmarc.wpcarepoint.co.uk.wpcarepoint.co.uk` or `<selector>._domainkey.wpcarepoint.co.uk.wpcarepoint.co.uk`).
- [ ] **6. Check Hostinger Email Routing (If active zone sits on Hostinger):** Confirm Email Routing is set to **Remote Mail Exchanger** so outbound/local server processes respect the public `MX` records.
- [ ] **7. Wait for TTL Propagation:** Allow existing negative-cache / SOA minimum TTL (`>= 600s`–`3600s`) to clear before testing.

### Phase 3 — Mandatory Public DNS & Live Authentication Verification *(Required to Close `VER-17`)*
- [ ] **8. Verify Public `MX` Lookup:** Run public `MX` lookup (`dig +short MX wpcarepoint.co.uk` or public DNS lookup) and confirm the exact verified Namecheap Private Email `MX` hostnames and priorities are returned publicly.
- [ ] **9. Verify Public `SPF`, `DKIM`, and `DMARC` Visibility:**
  - `TXT` on `wpcarepoint.co.uk` shows **exactly one** valid `v=spf1 ...` record matching Namecheap Private Email.
  - `TXT` on `<verified-selector>._domainkey.wpcarepoint.co.uk` returns the complete verified `v=DKIM1...` public key.
  - `TXT` on `_dmarc.wpcarepoint.co.uk` returns the verified `v=DMARC1...` policy.
- [ ] **10. Verify Preserved Website Records:** Confirm `A` (`185.199.108–111.153`), `www` `CNAME` (`wpcarepoint1.github.io.`), and `https://wpcarepoint.co.uk/` still return `HTTP 200` normally.
- [ ] **11. External Gmail Send-and-Reply Test:** Send a test email from an external **`@gmail.com`** account to **`contact@wpcarepoint.co.uk`**, verify arrival in Namecheap Private Email Webmail/IMAP, reply back to the Gmail address, and confirm receipt in Inbox (not Spam).
- [ ] **12. External Outlook Send-and-Reply Test:** Send a test email from an external **Outlook (`@outlook.com` / Microsoft 365)** account to **`contact@wpcarepoint.co.uk`**, verify arrival, reply back to the Outlook address, and confirm receipt in Inbox (not Junk).
- [ ] **13. Inspect `Authentication-Results` Email Headers:** Open **"Show original" (Gmail)** and **"View message details" (Outlook)** on the replies received *from* `contact@wpcarepoint.co.uk` and verify all three mechanisms report pass:
  - `spf=pass`
  - `dkim=pass`
  - `dmarc=pass`
- [ ] **14. Supply Redacted Non-Secret Verification Evidence:** Provide the public DNS check outputs and redacted `Authentication-Results` header snippets (stripping any personal/internal tokens if present) to close **`VER-17`**. Until this evidence is verified, **`VER-17` MUST remain `OPEN`**.

---

## 8. Final Verdict & Mutation Confirmation

- **Email DNS Recovery:** **`BLOCKED BY MISSING OWNER EVIDENCE`** *(Missing: (1) owner-provided registrar evidence confirming the intended authoritative DNS provider amid conflicting `C-17` Namecheap / `C-18` Cloudflare statements vs live `dns-parking.com` delegation and Nominet RDAP `HTTP 429`; and (2) exact non-secret `MX`, `SPF`, `DKIM`, and `DMARC` records exported from Namecheap Private Email.)*
- **`VER-17` Gate Status:** **`OPEN`**
- **Stage 3 Status:** **`Stage 3: NOT READY / NOT AUTHORISED.`**
- **No-Change Confirmation:** Zero DNS records, nameservers, hosting settings, application source files, workflow files, redirects, or production deployments were modified during Task `2.20.1`.
