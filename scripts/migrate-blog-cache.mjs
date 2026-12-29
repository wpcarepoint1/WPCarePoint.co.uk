#!/usr/bin/env node
/**
 * Safe CLI migration helper for moving P2.77 local cache blog posts and media
 * into the configured durable Blog CMS repository (Supabase PostgreSQL + Storage).
 *
 * Usage:
 *   npx tsx scripts/migrate-blog-cache.mjs --dry-run
 *   npx tsx scripts/migrate-blog-cache.mjs --execute
 *
 * Safety guarantees:
 *   - Defaults to --dry-run (zero writes).
 *   - Requires SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY for --execute into Supabase.
 *   - Idempotent: identical records are skipped cleanly.
 *   - Conflict-safe: differing records are reported and NEVER overwritten.
 *   - Never deletes server/.cache/ source files automatically.
 */
import { getBlogCmsRepository, getBlogMediaBlobStore } from '../server/admin/cmsPersistence/index.ts';
import { migrateLocalBlogCache } from '../server/admin/cmsPersistence/migration.ts';

const args = new Set(process.argv.slice(2));
const execute = args.has('--execute');
const dryRun = !execute;

const repo = getBlogCmsRepository();
const blobStore = getBlogMediaBlobStore();
const status = await repo.getStatus();

console.log('=== WPCarePoint Blog CMS Cache Migration ===');
console.log(`Target mode: ${status.mode} (${status.label})`);
console.log(`Execution mode: ${dryRun ? 'DRY RUN (zero writes)' : 'EXECUTE (writes enabled)'}`);

if (!status.writesAllowed) {
  console.error(`BLOCKED: ${status.blockingReason}`);
  process.exit(1);
}

const summary = await migrateLocalBlogCache({
  targetRepo: repo,
  targetBlobStore: blobStore,
  dryRun,
  actorLabel: 'cli-migration',
});

console.log(JSON.stringify(summary, null, 2));

if (summary.errors.length > 0 || summary.conflicts.length > 0) {
  console.warn(
    `Completed with ${summary.conflicts.length} conflict(s) and ${summary.errors.length} error(s). Source files were preserved.`
  );
  process.exitCode = summary.errors.length > 0 ? 1 : 0;
} else {
  console.log('Migration check completed cleanly. Source files were preserved.');
}
