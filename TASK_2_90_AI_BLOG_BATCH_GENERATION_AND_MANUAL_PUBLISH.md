# WPCP-P2.90-V01: AI-Powered Blog Batch Generation, 20-Article Draft Queue & Manual Publishing Approval

**Status:** COMPLETE (Stage 2 local only — Stage 3 remains `NOT READY / NOT AUTHORISED`)  
**Task ID:** `WPCP-P2.90-V01` (confirmed next valid ID after `WPCP-P2.89-V01` in `PROMPT_REGISTER.md`)  
**Governance:** `Decisions #1–#75` preserved verbatim. **No `Decision #76` created.** `VER-17: ON HOLD`. `/contact/` email-only (`Decision #54`).

---

## 1. Summary of Deliverables

1. **Server-Side Gemini Batch Generator (`/server/admin/aiBlogGenerator.ts`)**
   - Uses `@google/genai` server-side only via `ai.interactions.create` (`model: 'gemini-helium'`, `store: false`, `response_format` structured JSON schema, `User-Agent: aistudio-build`). Never imported in client code; never exposes `GEMINI_API_KEY`; no API key input UI.
   - Analyses all **12 built-in published guides** (`/content/blog/*.md`) plus all existing CMS records before proposing topics or generating drafts (`buildContentInventory`).
   - Proposes up to **20 distinct UK-focused blog topics** (`proposeTwentyBlogTopics`) with deduplication, search intent, target keywords, canonical internal service links (from the 18 service routes + core routes), and published companion blog links.
   - Generates individual drafts (`generateSingleBlogDraft`) with transient error retries (exponential backoff), idempotency cache, British English style instructions, strict brand/integrity guardrails (zero fabricated stats, client stories, prices, ranking guarantees, banned comparative WordPress phrases, or `contact@wpcarepoint.co.uk`), `sanitizeBlogMarkdown`, `estimateReadingTime`, similarity/cannibalisation warnings (`evaluateBlogSimilarity`), and human-review `verificationFlags`.
   - Enforces **strict draft-only persistence** (`buildDraftSavePayload` always forces `status: 'draft'` and `isBuiltInOverride: false`).
   - Includes **Manual JSON Import fallback** (`parseAndValidateManualBlogJsonImport`) that validates schemas, rejects unsafe HTML/URLs, forces `status: 'draft'`, and reports rejected entries honestly.
   - Includes **server-side publish readiness validator** (`validatePublishReadiness`) blocking missing/short content, duplicate/colliding slugs, missing metadata, banned comparative phrases, or forbidden emails.

2. **Authenticated Admin-Only Endpoints (`/server.ts` & `/src/lib/adminService.ts`)**
   - `GET /api/admin/blog-ai/status` — honest Gemini config status, Blog CMS storage mode, and inventory summary.
   - `POST /api/admin/blog-ai/plan` — rate-limited 20-topic deduplicated content plan (returns `503` if `GEMINI_API_KEY` is missing).
   - `POST /api/admin/blog-ai/generate-one` — rate-limited single draft generation (never writes `status: 'published'`).
   - `POST /api/admin/blog-ai/save-drafts` — batch save strictly as `status: 'draft'` with audit logging and partial-failure preservation.
   - `POST /api/admin/blog-ai/import-json` — validated manual JSON import fallback strictly as `status: 'draft'`.
   - `GET /api/admin/blog-posts/:id/publish-check` — server-side validation checklist for an individual article.
   - `POST /api/admin/blog-posts/:id/make-publish` — dedicated explicit owner publishing action requiring `{ confirmPublish: true }`, full validation, optimistic conflict checking (`expectedUpdatedAt`), single-article promotion only, and `manual_publish_approved` audit log entry.
   - All routes enforce `requireAdminPasswordSession(req, res)` and `Cache-Control: no-store`.

3. **Admin AI Draft Queue & Dedicated `"Make Publish"` UI**
   - Added `/src/components/admin/AdminBlogAiGeneratorPanel.tsx` and wired a mode toggle (`All Articles` | `AI Draft Generator (20-Article Queue)`) in `/src/components/admin/AdminGuidesTab.tsx`, synced into `/src/components/admin/AdminDashboard.tsx` via `onArticlesMutated`.
   - Features honest Gemini readiness & storage-mode banners, editable 20-topic plan, sequential batch generator with `Stop Batch` / `Retry Failed` / live counts / progress bar, Manual JSON Import collapsible panel, search/category filter/sort, duplicate & verification warning tags, copyable image prompt brief, safe React JSX Preview & Edit modal (zero `dangerouslySetInnerHTML`), `Regenerate Article` with revision notes, `Save Draft`, `Save All Successful Drafts`, and inline delete/clear confirmations.
   - Added dedicated **`Make Publish`** button on every draft row and inside the editor toolbar, opening an explicit confirmation modal displaying server validation checks before publishing **only that single article**.

4. **Current Blog Inventory (Preserved & Verified)**
   - **Built-in published articles:** `12` (untouched).
   - **CMS drafts stored locally:** `20` (`10` `P2.79` research drafts + `10` expanded multi-stack UK drafts, all `status: 'draft'`).
   - **CMS published:** `0` (`publicCmsLeaked: 0`).

---

## 2. Verification Results

- `compile_applet`: **PASS** (`Build succeeded - the applet is compiled`).
- `lint_applet`: **PASS** (`tsc --noEmit` exit code `0`).
- `node scripts/verify-build-artifacts.mjs`: **PASS** (40 routes, preserved noindex `dist/404.html`, safe `dist/.htaccess`, 40-URL sitemap parity).
- `node --import tsx --test --test-concurrency=1 server/admin/__tests__/aiBlogGeneratorP290.test.ts`: **9/9 PASS**.
- Prior existing test suites (unchanged & verified in session): `server/admin/__tests__/` **18/18 PASS** (**27/27 total server tests**), `src/lib/__tests__/*.test.ts` **42/42 PASS**.
- Live HTTP checks against `http://127.0.0.1:3000`:
  - All 7 new admin endpoints return `401` when unauthenticated (`PASS`).
  - `GET /blog/`, `GET /sitemap.xml`, `GET /rss.xml` return `200` (`PASS`).
  - `draft_in_sitemap: false`, `draft_in_rss: false`.

---

## 3. Honest Limitations & Pending Items

- **Persistence Mode:** `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are not configured in this environment, so Blog CMS operates in `local_dev_cache` (`server/.cache/`), which is **not durable across static redeploys**. Back up drafts before deploying.
- **Browser QA:** `NO_BROWSER_BIN` — no Chromium/Chrome binary is installed in the container, so real-browser visual QA remains pending.
- **Publishing:** Zero AI-generated or seeded drafts have been published. Every draft requires individual owner review and confirmation via **Make Publish**.
