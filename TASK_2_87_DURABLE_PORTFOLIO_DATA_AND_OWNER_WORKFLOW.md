# WPCP-P2.87-V01: Durable Portfolio Data, Media & Owner Publishing Workflow

**Date:** `2026-12-30`  
**Stage:** Stage 2 — Design & Development (Local Implementation & Verification Only)  
**Task ID:** `WPCP-P2.87-V01` (confirmed next valid Task ID after `WPCP-P2.86-V01`)  
**Next Valid Task ID:** `WPCP-P2.88-V01`  
**Stage 3 Verdict:** `NOT READY / NOT AUTHORISED`  
**Governance Lock:** `Tasks 1.1–2.86` & `Decisions #1–#75` preserved verbatim. **No `Decision #76` created.** `VER-17` strictly `ON HOLD`. `/contact/` remains email-only (`Decision #54`). Existing password-only `/69admin/` authentication preserved. Zero Firebase, Firestore, Google Auth, or new paid/external providers introduced.

---

## 1. Confirmed Storage Strategy & Honest Production Disclosure

No external durable production database or object storage provider is configured in this environment (`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and `VITE_SUPABASE_URL` are all unset). GitHub Pages static hosting cannot execute Express writes or persist uploaded files at runtime.

To solve the ephemeral `server/.cache/` durability gap from `WPCP-P2.86-V01` without inventing credentials or silently adding paid providers, `WPCP-P2.87-V01` implements a **Repository-Backed Portfolio Content Store** alongside an explicit 4-state storage detector (`resolvePortfolioStorageStatus()`):

| Mode | Condition | Writable | Durable Locally | Durable in Live Prod | Storage Target |
|---|---|---|---|---|---|
| `durable_connected` | Reserved for future approved hosted DB | — | — | — | Not configured |
| `repository_backed` *(active dev)* | Default in local dev (`NODE_ENV !== 'production'`) | Yes | Yes (once committed to Git) | No (requires Git commit + rebuild/redeploy) | `content/portfolio/workspace.json` & `content/portfolio/media/` |
| `local_dev_cache` | Explicit `PORTFOLIO_STORAGE_MODE=local_cache` | Yes | No (ephemeral) | No | `server/.cache/portfolio-workspace.json` & `server/.cache/portfolio-media/` |
| `unconfigured` *(prod default)* | `NODE_ENV=production` without `ALLOW_REPO_PORTFOLIO_WRITES=true` | No (`HTTP 503` fail-closed) | Read-only snapshot | Read-only snapshot | Reads committed snapshot only |

**Honest status:** Live browser-to-production database editing is **not configured**. The repository-backed workflow is never represented as a live hosted production database.

---

## 2. Repository Files, Public Snapshot & Privacy Separation

- **Private / Versionable Workspace:** `content/portfolio/workspace.json` (`wpcarepoint-portfolio-workspace/v2`). Contains projects, import register candidates, verification evidence summaries, reviewer notes, and activity logs. **Never copied into `public/` or `dist/`.**
- **Private / Staged Media:** `content/portfolio/media/` (with read-only fallback to legacy `server/.cache/portfolio-media/`).
- **Sanitised Public Static Snapshot:** `public/data/portfolio-public.json` (`wpcarepoint-portfolio-public/v1`). Contains strictly published, verified, permission-approved projects projected via `toPublicPortfolioCaseStudy()` (zero private reviewer notes, internal IDs, source URLs, or missing evidence logs).
- **Published-Only Static Media Mirror:** `public/portfolio-media/`. Populated exclusively by `syncPublicStaticPortfolioMedia()` with images referenced by published projects; stale or unpublished assets are automatically removed. Currently absent/empty (`0` published projects).
- **Public Client Fallback:** `src/lib/portfolioClient.ts` queries `/api/portfolio/public` first and falls back cleanly to `/data/portfolio-public.json` on static hosting when no Express API is running.
- **Atomic Writes & Rollback Snapshots:** Workspace updates write via temp-file + rename and save up to `10` timestamped rollback snapshots under `server/.cache/portfolio-snapshots/` before published/destructive edits.

---

## 3. Clean Inventory & Preserved P2.86 Candidates

Zero fabricated projects, screenshots, metrics, reviews, or client permissions were created.

- `content/portfolio/workspace.json`: `wpcarepoint-portfolio-workspace/v2`, **`0` projects**, **`3` preserved `P2.86` candidates**, `1` init activity log entry:
  1. `cand-fiverr-profile-hdhiren` (`awaiting_approval`, `pending`)
  2. `cand-fiverr-portfolio-hdhiren` (`awaiting_approval`, `pending`)
  3. `cand-direct-agency-intake` (`not_publishable`, `pending`)
- `content/portfolio/media/`: empty (`0` files).
- `public/data/portfolio-public.json`: `wpcarepoint-portfolio-public/v1`, **`0` projects**.
- `public/portfolio-media/`: absent (`0` mirrored files).

---

## 4. Key Capabilities Implemented

### 4.1 Schema v2, Audit Trail & Re-Review Safeguards (`src/lib/portfolioTypes.ts`, `server/admin/portfolioStore.ts`)
- Added `PORTFOLIO_SERVICE_OPTIONS` / `ALLOWED_PORTFOLIO_SERVICE_ROUTES`, `PORTFOLIO_ALLOWED_PROJECT_KEYS`, `PortfolioStorageStatus`, `PortfolioActivityEntry`, `PortfolioAssetManifestEntry`, `PortfolioMediaBlobEntry`, and `PortfolioBackupPayload`.
- Extended `PortfolioCaseStudyDoc` (`schemaVersion`, `fullDescription`, `lastMaterialChangeAt`, `activityHistory`) and `PortfolioImportCandidate` (structured audit fields + `getCandidateAuditCompletion()` completion tracker).
- Recorded global and per-project activity history across create, update, publish, unpublish, archive, re-review, delete, backup, restore, bulk import, candidate, media, and static snapshot sync actions.
- **Material-change re-review trigger:** Editing attribution type, permission status, source type, source URL, evidence summary, or verified outcomes on a published project without explicit `confirmReReview: true` automatically reverts it to `draft`, clears `publicationApproved`, logs `rereview_triggered`, and surfaces `reReviewReasons`.

### 4.2 Backup, Integrity Verification & Restore Workflow
- `GET /api/admin/portfolio-backup` (`?includeMedia=true`): Authenticated export with canonical SHA-256 checksum, manifest, activity log, and optional embedded media blobs (15 MB archive cap).
- `GET /api/admin/portfolio-public-export`: Authenticated download of the sanitised public-only snapshot.
- `POST /api/admin/portfolio-backup/preview`: Mandatory dry-run validation checking schema version, record counts, SHA-256 checksum, duplicate IDs/slugs, missing media references, unknown keys, unsafe URLs/Fiverr hotlinks, conflicts, and any published records that would be downgraded to draft.
- `POST /api/admin/portfolio-backup/restore`: Applies validated backups using an **explicit allow-list of project fields** (no raw object spreading, stripping unknown keys), never bypasses the publication gate, verifies per-blob SHA-256 on restore, preserves conflicts unless `allowOverwriteConflicts` is enabled, and logs `backup_restored`.

### 4.3 Bulk JSON & CSV Import Workflow
- `POST /api/admin/portfolio-import`: Accepts JSON or RFC-4180 CSV (max 100 rows/batch, quoted commas/escaped quotes supported). Downloadable templates via `getPortfolioJsonImportTemplate()` and `getPortfolioCsvImportTemplate()`.
- Validates categories, service routes, URL schemes, and Fiverr hotlink restrictions.
- **Never auto-publishes:** All imported or updated records are saved strictly as `draft` with `publicationApproved: false`, reporting `imported`, `updated`, `skipped`, and `rejected` outcomes per row.

### 4.4 Media Library Integrity & Safe Replacement (`server/admin/portfolioMediaStore.ts`, `PortfolioMediaLibraryPanel.tsx`)
- Primary storage in `content/portfolio/media/` with read-only legacy fallback to `server/.cache/portfolio-media/`.
- SVG uploads rejected (`415`), magic-byte format verification (`400`), 2 MB per-image cap (`413`), safe filename regex + `path.resolve`/`path.sep` confinement, and SHA-256 hashing with duplicate detection (`duplicateOfFilename`).
- `buildPortfolioAssetManifest()` reports disk files, MIME/size/SHA-256, duplicate badges, unused counts, referenced slugs, and missing references.
- `DELETE /api/admin/portfolio-media/:filename` returns `HTTP 409` if referenced by any published or draft project; unused files delete cleanly.
- `POST /api/admin/portfolio-media/replace` safely updates featured or gallery image references and re-syncs the static public mirror.
- `POST /api/admin/portfolio-sync-public` explicitly regenerates `public/data/portfolio-public.json` and `public/portfolio-media/`.

### 4.5 Admin Portfolio Management UI (`AdminPortfolioManagerTab.tsx`, `PortfolioBackupImportPanel.tsx`, `PortfolioMediaLibraryPanel.tsx`)
- Honest storage-mode status banner (never misrepresents repository-backed or cache storage as a live external DB).
- 5 workspace tabs: **Projects**, **Import Register**, **Backup & Restore**, **Media Library**, and **Activity**.
- 7 operational filter views (`All Projects`, `Drafts`, `Awaiting Evidence`, `Awaiting Permission`, `Ready for Review`, `Published`, `Archived`) + search, category filter, and pagination (`10`/page).
- Enhanced candidate audit editor with live completion progress bar listing exact missing fields.
- Material-change `Re-confirm approval` checkbox when editing published case studies.

---

## 5. Verification Results

| Check | Result | Notes |
|---|---|---|
| `compile_applet` (`vite build`) | **PASS** | Compiled cleanly with zero errors. |
| `lint_applet` (`tsc --noEmit`) | **PASS** | Zero TypeScript errors. |
| `node scripts/verify-build-artifacts.mjs` | **PASS** | `40` routes, preserved `noindex` `dist/404.html`, safe `dist/.htaccess`, `40`-URL sitemap parity, zero staging/internal leaks, safe deploy workflow. |
| Frontend tests (`src/lib/__tests__/*.test.ts`) | **35/35 PASS** | Includes `portfolioP286.test.ts` (`7/7`, updated for v2 return shape & repo backup/restore) and `portfolioP287.test.ts` (`7/7`). |
| Server/admin tests (`server/admin/__tests__/*.test.ts`) | **15/18 PASS** | Exact 3 pre-existing failures solely because ephemeral `server/.cache/` contains `0` seeded `P2.79` blog drafts. |
| Static XSS & banned-phrase scan | **PASS** | Zero `dangerouslySetInnerHTML`, zero banned comparative WordPress phrases, zero `contact@wpcarepoint.co.uk` leaks across portfolio UI files. |
| `dist/` isolation check | **PASS** | `dist/data/portfolio-public.json` present and clean (`0` projects); no `workspace.json` or `content/` in `dist/`. |
| Live HTTP `200` checks (post-restart) | **7/7 PASS** | `/`, `/portfolio/`, `/api/portfolio/public` (`{"projects":[]}`), `/data/portfolio-public.json` (`v1`, `0` projects), `/services/`, `/technology-solutions/`, `/site-map/`. |
| Live HTTP `404` checks | **3/3 PASS** | `/portfolio/non-existent-slug-p287/`, `/api/portfolio/public/non-existent-slug-p287`, `/api/media/portfolio/non-existent.png`. |
| Live HTTP `401` auth checks | **10/10 PASS** | Unauthenticated GET/POST/DELETE across all `/api/admin/portfolio-*` endpoints return `401`. |
| Clean committed workspace check | **PASS** | `0` projects, `3` `P2.86` candidates, empty media dir, `0`-project public snapshot, absent `public/portfolio-media/`. |
| Real-browser visual QA | **PENDING (`NO_BROWSER_BIN`)** | No Chromium/Chrome binary available in container. |

---

## 6. Owner Actions Required & Remaining Dependencies

1. **Manual portfolio intake:** Review the 3 preserved candidates in `/69admin/` -> **Portfolio** -> **Import Register**, download/upload approved local screenshots, confirm client permission (or anonymous display approval), and record verified evidence before publishing.
2. **Publishing to static hosting (GitHub Pages):** After saving and approving projects locally, commit `content/portfolio/workspace.json`, `content/portfolio/media/`, `public/data/portfolio-public.json`, and `public/portfolio-media/` to Git and rebuild/deploy.
3. **Optional future live production CMS:** If live browser-to-production editing is required without Git commits, separately approve and provision a hosted database + object storage backend in a future task.
4. **Pending environment items:** Real-browser visual QA (`NO_BROWSER_BIN`), pre-existing `P2.79` ephemeral blog draft cache (`3` server tests), and existing Stage 3 governance gates (`VER-04`–`VER-06`, `VER-18`, `VER-17: ON HOLD`).
