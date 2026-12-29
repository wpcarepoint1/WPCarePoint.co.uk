# WPCP-P2.78-V01 — Durable Blog CMS Persistence, Database Integration & Media Storage

**Project:** WPCarePoint.co.uk Rebuild & Reopening  
**Task ID:** `WPCP-P2.78-V01`  
**Date:** 2026-12-28  
**Stage:** Stage 2 ONLY (local implementation and verification only; **NO production deployment, NO live database migration**)  
**Previous Valid Task:** `WPCP-P2.77-V01` (`/TASK_2_77_ADMIN_OVERVIEW_BLOG_CMS.md`)  
**Next Valid Task ID:** `WPCP-P2.79-V01`  
**Governance:** `Tasks 1.1–2.77` and `Decisions #1–#75` preserved verbatim (**no `Decision #76` created**); `VER-17`: **`ON HOLD`**; `Stage 3`: **`NOT READY / NOT AUTHORISED`**.

---

## 1. Executive Summary

`WPCP-P2.78-V01` upgrades the Blog Management CMS introduced in `WPCP-P2.77-V01` from direct local-file persistence (`server/.cache/`) to a pluggable, durable, deployment-compatible persistence architecture with:

1. **Additive forward-only Supabase PostgreSQL migration + transactional SQL verification test** (created locally; **NOT applied to any live database**).
2. **Storage provider abstraction** separating CMS logic from storage backends (`supabase_postgres` durable server-side adapter, explicit `local_dev_cache` development-only adapter, and fail-closed `unconfigured_production` guard returning HTTP `503` so production never silently writes to ephemeral container disk).
3. **Private/draft-only media isolation & orphan blob rollback** with separate media metadata records (`blog_media` / `server/.cache/blog-media-metadata.json`), 2 MB size cap, PNG/JPEG/WebP/AVIF magic-byte validation, SVG rejection, random filenames, authenticated preview endpoint (`GET /api/admin/blog-media/:filename`), and published-only public media gating (`GET /api/media/blog/:filename`).
4. **Safe, idempotent, conflict-detecting local cache migration utility** (`dryRun: true` default, CLI runner `scripts/migrate-blog-cache.mjs`, preserves source files without deletion, reports conflicts without overwriting).
5. **Zero-PII / zero-secret CMS backup export & recovery verification** with canonical SHA-256 checksums, tamper detection, backup manifests, and conflict-safe idempotent restore.
6. **Live Admin UI transparency** in both Overview (`AdminOverviewTab.tsx`) and Blog Management (`AdminGuidesTab.tsx` via `BlogStorageBackupPanel.tsx`) displaying exact durability mode, missing environment variables, migration dry-run preview, and one-click verified backup export.

**Honest Infrastructure Status:** Because `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are currently **unset** in this environment, the live workspace runs cleanly in `local_dev_cache` development mode (`server/.cache/`), while `NODE_ENV=production` **fails closed (`HTTP 503`)**. Durable production persistence is ready at the code, schema, test, and migration level, but is **NOT active live** until the owner completes the controlled setup steps in Section 8.

---

## 2. Existing Infrastructure Assessment

| Layer | Inspected State | Decision |
|---|---|---|
| **Runtime Environment Variables** | `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_ANON_KEY`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `DATABASE_URL`, `ADMIN_PASSCODE`, `GOOGLE_APPLICATION_CREDENTIALS`, `WP_SITE_URL`, `FIREBASE_PROJECT_ID` are **all unset**. Only `NODE_ENV` and `PORT` are set. | Never invent or hardcode credentials. Add server-only placeholders to `/.env.example`. |
| **Supabase PostgreSQL (`@supabase/supabase-js`)** | Existing forward-only migrations (`20261224000100`–`20261225000900`) and `@supabase/supabase-js` already exist in the repository for the customer account portal. | **Selected durable target** for Blog CMS persistence via additive server-side migration `20261228001000_durable_blog_cms.sql` (`persistSession: false`, service-role key kept strictly server-side). |
| **Firebase Firestore** | `firebase-applet-config.json` & `firestore.rules` exist for Firebase Auth (`wpcarepoint@gmail.com`) client SDK. | **Not used** for `/69admin/` Blog CMS because the Express admin panel uses password-only sessions (no Firebase Auth/Google login migration and no Admin SDK IAM keys configured). Existing Firebase files left untouched. |
| **Current `server/.cache/` Contents** | `server/.cache/admin-workspace.json` contains `0` custom `blogPosts`, `15` `auditLogs`, `0` `leads`, `0` `appointments`, `0` `seoPages`. `server/.cache/blog-media/` does not exist yet. | Preserved intact; migration dry-run confirmed `0` posts / `0` media discovered and `sourceDeleted: false`. |

---

## 3. Database Schema & SQL Verification (Not Applied Live)

### Migration File
`/supabase/migrations/20261228001000_durable_blog_cms.sql`

Creates **7 additive tables** (all with UUID PKs via `gen_random_uuid()`, `ENABLE` + `FORCE ROW LEVEL SECURITY`, `REVOKE ALL` from `PUBLIC, anon, authenticated`, and zero client write grants):
- `public.blog_categories`
- `public.blog_tags`
- `public.blog_media` (metadata separated from blob bytes; tracks `storage_key`, `mime_type`, `byte_size`, `sha256`, `visibility`, `alt_text`, `legacy_filename`)
- `public.blog_posts` (`legacy_id` unique index, case-insensitive `ux_blog_posts_slug`, `status IN ('draft', 'published', 'archived')`, `chk_blog_posts_publishable`, `featured_image_media_id uuid REFERENCES public.blog_media(id) ON DELETE SET NULL`, full SEO metadata, optimistic concurrency `updated_at` / `revision`, publication/modification/archive timestamps)
- `public.blog_post_tags` (join table)
- `public.blog_cms_audit_logs` (non-PII admin activity)
- `public.blog_cms_backups` (backup manifest records with SHA-256 checksum)

Read-only `anon`/`authenticated` RLS policies expose **only** `status = 'published'` rows where appropriate; drafts, archives, media metadata, audit logs, and backup manifests remain server-only. The migration header also documents the manual private Supabase Storage bucket setup (`blog-media`, 2 MB cap, PNG/JPEG/WebP/AVIF only, SVG disallowed).

### Transactional SQL Verification Test
`/supabase/tests/durable_blog_cms_test.sql`

Always runs inside a transaction ending in `ROLLBACK`; validates table existence, `FORCE RLS`, duplicate slug `unique_violation`, invalid status `check_violation`, incomplete publish `check_violation`, and `anon` draft/write/audit-log isolation. **Status:** Statically verified in `durableBlogCms.test.ts`; **not executed against a live PostgreSQL instance** because no database credentials are configured.

---

## 4. Storage Abstraction & Architecture

| Module | Purpose |
|---|---|
| `/server/admin/cmsPersistence/errors.ts` | Typed errors (`BlogPersistenceError`, `BlogPersistenceUnavailableError` HTTP `503`, `BlogConflictError` HTTP `409`, `BlogValidationError`). |
| `/server/admin/cmsPersistence/types.ts` | Provider-agnostic interfaces (`BlogCmsRepository`, `BlogMediaBlobStore`, `BlogCmsStorageStatus`, `BlogMediaRecord`, `BlogCmsBackupManifest`, `BlogCmsBackupPayload`). |
| `/server/admin/cmsPersistence/config.ts` | `resolveBlogCmsEnvConfig()` selects `supabase_postgres` when both `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are set, `local_dev_cache` only in development (or explicit `ALLOW_EPHEMERAL_CMS_STORAGE=true`), and `unconfigured_production` otherwise. |
| `/server/admin/cmsPersistence/supabaseRepository.ts` | Server-side PostgreSQL + private Supabase Storage adapter (`persistSession: false`), mapping `23505` slug collisions and `expectedUpdatedAt` mismatches to HTTP `409`, syncing categories/tags, persisting `blog_media`, and logging non-PII audit events. |
| `/server/admin/cmsPersistence/localDevRepository.ts` | Explicit development-only local file adapter wrapping `workspaceStore.ts`, separating metadata into `server/.cache/blog-media-metadata.json` and backup manifests into `server/.cache/blog-backups/manifests.json`, computing SHA-256 checksums, reconciling legacy media, and enforcing `isMediaPubliclyAccessible()` draft-only isolation. |
| `/server/admin/cmsPersistence/unconfiguredRepository.ts` | Fail-closed production guard blocking writes, uploads, and backups with HTTP `503` (`production_storage_unconfigured`) when durable storage is unset in production. |
| `/server/admin/cmsPersistence/mediaValidation.ts` | Shared 2 MB limit, PNG/JPEG/WebP/AVIF magic-byte validation, SVG rejection, safe random filename check, base64 check, SHA-256 helper, and `normalizeSlug`. |
| `/server/admin/cmsPersistence/mediaService.ts` | `uploadBlogMediaAsset()` validates bytes, stores blob, records metadata as `private`, and automatically deletes the orphan blob if metadata persistence fails. |
| `/server/admin/cmsPersistence/migration.ts` | `migrateLocalBlogCache()` (`dryRun: true` default) preserves IDs/slugs/SEO/tags/timestamps/media, skips idempotent matches, reports conflicts without overwriting, and never deletes source files. |
| `/server/admin/cmsPersistence/backup.ts` | `createBlogCmsBackup()`, `verifyBlogCmsBackupPayload()`, and `restoreBlogCmsBackup()` (zero credentials, zero PII/CRM/leads, canonical SHA-256 checksum verification, tamper rejection, conflict-safe idempotent restore). |
| `/server/admin/cmsPersistence/index.ts` | Factory (`getBlogCmsRepository`, `getBlogMediaBlobStore`, `getBlogCmsStorageStatus`, and test override hooks). |
| `/scripts/migrate-blog-cache.mjs` | CLI runner supporting `--dry-run` (default) and `--execute`. |

### Updated Server & Frontend Files
- `/.env.example`: Added server-only placeholders (`SUPABASE_URL=`, `SUPABASE_SERVICE_ROLE_KEY=`, `SUPABASE_BLOG_MEDIA_BUCKET=blog-media`, `ALLOW_EPHEMERAL_CMS_STORAGE=`).
- `/server/admin/workspaceStore.ts`: Exported `resetWorkspaceCacheForTests()`.
- `/server/admin/overviewService.ts`: Extended `persistence` shape, accepted optional `cmsStorageStatus` & `cmsStats`, updated `local-storage` health check and `recentActivity` audit merge.
- `/server.ts`: Routed `/api/cms/public`, `/api/admin/workspace`, `/api/admin/overview`, `/api/admin/blog-posts*`, `/api/admin/blog-media*` (added authenticated `GET /api/admin/blog-media/:filename` preview and restricted public `GET /api/media/blog/:filename` via `isMediaPubliclyAccessible()`), `/sitemap.xml`, and `/rss.xml` through `getBlogCmsRepository()` / `getBlogMediaBlobStore()`. Added authenticated `no-store` endpoints:
  - `GET /api/admin/blog-storage/status`
  - `GET /api/admin/blog-backups`
  - `POST /api/admin/blog-backups`
  - `POST /api/admin/blog-backups/restore` (`express.json({ limit: '5mb' })`)
  - `POST /api/admin/blog-migration/preview`
  - Fixed `handleBlogWriteError` parameter type (`ExpressResponse` alias instead of global DOM `Response`).
- `/src/lib/adminService.ts`: Added `BlogStorageStatusResponse`, `BlogBackupManifestItem`, `BlogMigrationPreviewResponse`, and client fetch helpers (`fetchBlogStorageStatus`, `fetchBlogBackups`, `createBlogBackup`, `previewBlogCacheMigration`).
- `/src/components/admin/BlogStorageBackupPanel.tsx`: New Admin UI panel showing durability badge (`Durable` / `Dev-Only / Ephemeral` / `Writes Locked`), missing env var names, `Migration Dry Run` preview, conflict reporting, and `Export Verified Backup` JSON download.
- `/src/components/admin/AdminGuidesTab.tsx`: Mounted `<BlogStorageBackupPanel />` replacing the static `server/.cache/` notice.
- `/src/components/admin/AdminOverviewTab.tsx`: Updated persistence banner to reflect `supabase_postgres`, `local_dev_cache`, or `unconfigured_production`.

---

## 5. Security Controls

- **Server-only credentials:** `SUPABASE_SERVICE_ROLE_KEY` is referenced only in server-side persistence code (`server/admin/cmsPersistence/`) and plain-text admin help copy naming the variable to configure. Zero secret values and zero `VITE_.*SERVICE_ROLE` variables exist anywhere in `src/` or `dist/`.
- **Strict RLS:** All 7 CMS tables enable `FORCE ROW LEVEL SECURITY` with `REVOKE ALL` from `PUBLIC, anon, authenticated` and zero client write privileges.
- **Fail-closed production guard:** When `NODE_ENV=production` without `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` (and without explicit `ALLOW_EPHEMERAL_CMS_STORAGE=true`), writes/uploads/backups return HTTP `503` instead of silently losing content on ephemeral disk.
- **Admin auth & caching:** All new `/api/admin/blog-*` routes require a valid password-only Express session and return `Cache-Control: no-store`.
- **Media hardening:** 2 MB cap, PNG/JPEG/WebP/AVIF magic-byte checks, SVG rejection, random filenames, `X-Content-Type-Options: nosniff`, private/draft-only media isolation on public `GET /api/media/blog/:filename`, and automatic orphan blob rollback on metadata failure.
- **Zero-PII backups:** Backup exports include only CMS posts, categories, tags, and media metadata—never leads, appointments, customer records, passcodes, or tokens—and validate canonical SHA-256 checksums before restore.
- **No raw HTML injection:** Zero `dangerouslySetInnerHTML` matches anywhere in `src/`.

---

## 6. Verification Results

| Check | Command / Probe | Result |
|---|---|---|
| TypeScript check | `lint_applet` (`tsc --noEmit`) | **PASS** (0 errors; fixed `ExpressResponse` alias in `server.ts` and `BlogArticleDoc` fixture fields / `BlogCmsRepository` typing in `durableBlogCms.test.ts`) |
| Build (bundler) | `compile_applet` | **PASS** (`Build succeeded - the applet is compiled`) |
| Full production build & artifact verification | `npm run build && node scripts/verify-build-artifacts.mjs` | **PASS** (`1864` modules, `2.03s`, `31` routes, preserved noindex `dist/404.html`, safe `dist/.htaccess`, `31`-URL sitemap parity, zero staging/internal leaks) |
| Durable CMS + Overview/CMS unit tests | `node --test --experimental-strip-types server/admin/__tests__/durableBlogCms.test.ts server/admin/__tests__/overviewBlogCms.test.ts` | **PASS** (`11/11`: 5/5 durable CMS + 6/6 existing Overview/CMS tests) |
| Growth analytics unit tests | `node --test --experimental-strip-types server/advisor/__tests__/growthAnalytics.test.ts` | **PASS** (`10/10` assertion groups) |
| Account & conversion unit tests | `npx tsx --test src/features/account/__tests__/account.test.ts src/lib/__tests__/conversion.test.ts` | **PASS** (`10/10` account + `11/11` conversion) |
| Total automated tests | Combined suite above | **PASS** (`42/42` test cases / assertion groups: `11` admin/CMS + `10` growth + `10` account + `11` conversion) |
| Cache migration dry-run CLI | `npx tsx scripts/migrate-blog-cache.mjs --dry-run` | **PASS** (`0` posts discovered, `0` media discovered, `0` conflicts, `0` errors, `sourceDeleted: false`) |
| Live Express route checks (post-`restart_dev_server`) | `curl` against `http://127.0.0.1:3000` | **PASS** (`GET /api/admin/blog-storage/status` -> `401` + `Cache-Control: no-store`; `GET /api/admin/blog-backups` -> `401` + `Cache-Control: no-store`; `GET /api/admin/blog-media/test.png` -> `401` + `Cache-Control: no-store`; `POST /api/admin/blog-migration/preview` -> `401`) |
| Secret & XSS scan | Recursive scan across `src/` & `dist/` | **PASS** (zero secret values, zero `VITE_.*SERVICE_ROLE`, zero `dangerouslySetInnerHTML` in `src/`; the single `SUPABASE_SERVICE_ROLE_KEY` string in `AdminOverviewTab.tsx:340` is plain help copy naming the required server env var; `dangerouslySetInnerHTML` in `dist/assets/react-vendor-*.js` is React's own runtime property name) |

---

## 7. Remaining Limitations & Honest Notes

1. **Live database NOT yet provisioned/connected:** `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are unset. The SQL migration (`20261228001000_durable_blog_cms.sql`) and SQL test (`durable_blog_cms_test.sql`) have **not** been executed against a live PostgreSQL instance yet.
2. **Real-browser visual QA pending:** No headless browser binary (`NO_BROWSER_BIN`) is installed in this container; desktop/mobile screenshot QA of `BlogStorageBackupPanel.tsx` and updated `AdminOverviewTab.tsx` remains for owner preview.
3. **Scheduled publishing remains disabled:** No persistent background job scheduler exists in this Stage 2 local runtime.
4. **Stage 3 remains `NOT READY / NOT AUTHORISED`:** `VER-04`–`VER-06`, `VER-18`, and `VER-17` (`ON HOLD`) remain untouched.

---

## 8. Controlled Live Setup Checklist (For Owner — Future Authorised Step)

1. Provision or select the target Supabase PostgreSQL project and confirm backups are enabled.
2. Apply `/supabase/migrations/20261228001000_durable_blog_cms.sql` and run `/supabase/tests/durable_blog_cms_test.sql` (confirming clean `ROLLBACK`).
3. Create the **private** Supabase Storage bucket `blog-media` (2 MB limit; allowed MIME types: `image/png`, `image/jpeg`, `image/webp`, `image/avif`; **disallow SVG**).
4. Set server-only runtime environment variables (never `VITE_*`):
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `SUPABASE_BLOG_MEDIA_BUCKET=blog-media`
5. Run `npx tsx scripts/migrate-blog-cache.mjs --dry-run`, inspect any reported conflicts, then run `--execute` once verified (source files in `server/.cache/` are preserved).
6. Verify `GET /api/admin/blog-storage/status` reports `mode: "supabase_postgres"` and `durableAcrossRedeploys: true` before allowing production CMS writes.
7. Export an initial verified backup from **Blog Management → Storage & Backups** and store it offline.
