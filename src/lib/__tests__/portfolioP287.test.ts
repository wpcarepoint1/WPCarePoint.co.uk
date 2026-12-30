import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  didMaterialVerificationChange,
  filterProjectsByAdminView,
  getCandidateAuditCompletion,
  getPortfolioCsvImportTemplate,
  getPortfolioJsonImportTemplate,
  parseCsvRows,
  PORTFOLIO_BACKUP_SCHEMA_VERSION,
  PORTFOLIO_PUBLIC_SNAPSHOT_SCHEMA_VERSION,
  PORTFOLIO_WORKSPACE_SCHEMA_VERSION,
  type PortfolioCaseStudyDoc,
  type PortfolioImportCandidate,
} from '../portfolioTypes.ts';
import {
  applyPortfolioBackupRestore,
  buildPortfolioAssetManifest,
  createPortfolioBackupExport,
  createPublicSanitizedPortfolioExport,
  deleteAdminPortfolioProject,
  deletePortfolioMediaSafely,
  listPortfolioActivityLog,
  listPortfolioCandidates,
  PortfolioValidationError,
  previewOrApplyBulkImport,
  previewPortfolioBackupRestore,
  replaceProjectMediaAsset,
  resolvePortfolioStorageStatus,
  saveAdminPortfolioProject,
  syncPublicPortfolioSnapshotFiles,
} from '../../../server/admin/portfolioStore.ts';
import {
  deletePortfolioMediaFile,
  PUBLIC_STATIC_PORTFOLIO_MEDIA_DIR,
  readPortfolioMediaFile,
  REPO_PORTFOLIO_MEDIA_DIR,
  savePortfolioMediaBase64,
  syncPublicStaticPortfolioMedia,
} from '../../../server/admin/portfolioMediaStore.ts';

const ROOT = process.cwd();
const REPO_WORKSPACE_PATH = path.resolve(ROOT, 'content/portfolio/workspace.json');
const PUBLIC_SNAPSHOT_PATH = path.resolve(ROOT, 'public/data/portfolio-public.json');
const SNAPSHOTS_DIR = path.resolve(ROOT, 'server/.cache/portfolio-snapshots');

function makePngBytes(tag: number): Buffer {
  return Buffer.from([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
    0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
    0x00, 0x00, 0x00, tag & 0xff,
  ]);
}

function withCleanWorkspace(fn: () => void) {
  const hadRepo = fs.existsSync(REPO_WORKSPACE_PATH);
  const origRepo = hadRepo ? fs.readFileSync(REPO_WORKSPACE_PATH, 'utf8') : null;
  const hadPublic = fs.existsSync(PUBLIC_SNAPSHOT_PATH);
  const origPublic = hadPublic ? fs.readFileSync(PUBLIC_SNAPSHOT_PATH, 'utf8') : null;
  const hadStaticDir = fs.existsSync(PUBLIC_STATIC_PORTFOLIO_MEDIA_DIR);
  const prevMedia = fs.existsSync(REPO_PORTFOLIO_MEDIA_DIR)
    ? new Set(fs.readdirSync(REPO_PORTFOLIO_MEDIA_DIR))
    : new Set<string>();
  const prevSnaps = fs.existsSync(SNAPSHOTS_DIR)
    ? new Set(fs.readdirSync(SNAPSHOTS_DIR))
    : new Set<string>();

  try {
    fn();
  } finally {
    if (hadRepo && origRepo !== null) {
      fs.writeFileSync(REPO_WORKSPACE_PATH, origRepo, 'utf8');
    } else if (fs.existsSync(REPO_WORKSPACE_PATH)) {
      fs.unlinkSync(REPO_WORKSPACE_PATH);
    }
    if (hadPublic && origPublic !== null) {
      fs.writeFileSync(PUBLIC_SNAPSHOT_PATH, origPublic, 'utf8');
    } else if (fs.existsSync(PUBLIC_SNAPSHOT_PATH)) {
      fs.unlinkSync(PUBLIC_SNAPSHOT_PATH);
    }
    if (fs.existsSync(REPO_PORTFOLIO_MEDIA_DIR)) {
      for (const f of fs.readdirSync(REPO_PORTFOLIO_MEDIA_DIR)) {
        if (!prevMedia.has(f)) {
          fs.unlinkSync(path.join(REPO_PORTFOLIO_MEDIA_DIR, f));
        }
      }
    }
    if (!hadStaticDir && fs.existsSync(PUBLIC_STATIC_PORTFOLIO_MEDIA_DIR)) {
      fs.rmSync(PUBLIC_STATIC_PORTFOLIO_MEDIA_DIR, { recursive: true, force: true });
    }
    if (fs.existsSync(SNAPSHOTS_DIR)) {
      for (const f of fs.readdirSync(SNAPSHOTS_DIR)) {
        if (!prevSnaps.has(f)) {
          fs.unlinkSync(path.join(SNAPSHOTS_DIR, f));
        }
      }
    }
  }
}

test('P2.87: storage mode resolution is honest and fails closed in production', () => {
  const devStatus = resolvePortfolioStorageStatus({ NODE_ENV: 'development' });
  assert.equal(devStatus.mode, 'repository_backed');
  assert.equal(devStatus.writable, true);
  assert.equal(devStatus.durableInProduction, false);

  const cacheStatus = resolvePortfolioStorageStatus({
    NODE_ENV: 'development',
    PORTFOLIO_STORAGE_MODE: 'local_cache',
  });
  assert.equal(cacheStatus.mode, 'local_dev_cache');
  assert.equal(cacheStatus.durable, false);

  const prodLocked = resolvePortfolioStorageStatus({ NODE_ENV: 'production' });
  assert.equal(prodLocked.mode, 'unconfigured');
  assert.equal(prodLocked.writable, false);
  assert.equal(prodLocked.durableInProduction, false);

  const prevNodeEnv = process.env.NODE_ENV;
  const prevAllow = process.env.ALLOW_REPO_PORTFOLIO_WRITES;
  process.env.NODE_ENV = 'production';
  delete process.env.ALLOW_REPO_PORTFOLIO_WRITES;
  try {
    assert.throws(
      () => saveAdminPortfolioProject(null, { title: 'Blocked Prod Write' }),
      (err: unknown) => err instanceof PortfolioValidationError && err.statusCode === 503
    );
  } finally {
    if (prevNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = prevNodeEnv;
    if (prevAllow === undefined) delete process.env.ALLOW_REPO_PORTFOLIO_WRITES;
    else process.env.ALLOW_REPO_PORTFOLIO_WRITES = prevAllow;
  }
});

test('P2.87: committed repository workspace preserves exact 3 P2.86 candidates and clean public snapshot', () => {
  const rawWs = JSON.parse(fs.readFileSync(REPO_WORKSPACE_PATH, 'utf8'));
  assert.equal(rawWs.schemaVersion, PORTFOLIO_WORKSPACE_SCHEMA_VERSION);
  assert.equal(rawWs.projects.length, 0);
  assert.equal(rawWs.candidates.length, 3);
  const ids = rawWs.candidates.map((c: PortfolioImportCandidate) => c.id);
  assert.deepEqual(ids, [
    'cand-fiverr-profile-hdhiren',
    'cand-fiverr-portfolio-hdhiren',
    'cand-direct-agency-intake',
  ]);

  const pubSnap = JSON.parse(fs.readFileSync(PUBLIC_SNAPSHOT_PATH, 'utf8'));
  assert.equal(pubSnap.schemaVersion, PORTFOLIO_PUBLIC_SNAPSHOT_SCHEMA_VERSION);
  assert.deepEqual(pubSnap.projects, []);

  const candidates = listPortfolioCandidates();
  assert.equal(candidates.length, 3);
  for (const c of candidates) {
    const progress = getCandidateAuditCompletion(c);
    assert.ok(progress.percent < 100);
    assert.ok(progress.missing.includes('Client permission confirmed/anonymous'));
  }
});

test('P2.87: activity log, operational filter views, and material-change re-review trigger', () => {
  withCleanWorkspace(() => {
    const media = savePortfolioMediaBase64({
      dataUrlOrBase64: `data:image/png;base64,${makePngBytes(11).toString('base64')}`,
    });

    const { project: created } = saveAdminPortfolioProject(
      null,
      {
        title: 'Verified Re-Review Fixture',
        slug: 'verified-rereview-p287',
        category: 'WordPress',
        relatedServiceRoutes: ['/services/website-development/'],
        summary: 'Short factual summary.',
        overview: 'Detailed factual overview.',
        solution: 'Technical solution delivered.',
        featuredImageUrl: media.url,
        featuredImageAlt: 'Fixture screenshot',
        sourceType: 'direct_client',
        attributionType: 'wpcarepoint_direct',
        evidenceSummary: 'Original signed email record.',
        evidenceStatus: 'verified',
        permissionStatus: 'approved',
        publicationApproved: true,
        status: 'published',
      },
      'owner-qa'
    );

    assert.equal(created.status, 'published');
    assert.ok(created.activityHistory && created.activityHistory.length >= 1);
    assert.equal(filterProjectsByAdminView([created], 'published').length, 1);

    const reasons = didMaterialVerificationChange(created, {
      attributionType: 'founder_led_freelance',
    });
    assert.deepEqual(reasons, ['attribution type']);

    // Editing attribution without confirmReReview automatically reverts to draft
    const reverted = saveAdminPortfolioProject(created.id, {
      ...created,
      attributionType: 'founder_led_freelance',
    });
    assert.equal(reverted.reReviewTriggered, true);
    assert.equal(reverted.project.status, 'draft');
    assert.equal(reverted.project.publicationApproved, false);
    assert.equal(filterProjectsByAdminView([reverted.project], 'draft').length, 1);

    const logs = listPortfolioActivityLog();
    assert.ok(logs.some((l) => l.action === 'rereview_triggered'));

    assert.equal(deleteAdminPortfolioProject(created.id, 'owner-qa'), true);
  });
});

test('P2.87: backup export integrity, tamper rejection, unknown fields, gate downgrade, and public privacy', () => {
  withCleanWorkspace(() => {
    const media = savePortfolioMediaBase64({
      dataUrlOrBase64: `data:image/png;base64,${makePngBytes(22).toString('base64')}`,
    });

    const { project: pub } = saveAdminPortfolioProject(null, {
      title: 'Backup Test Verified Build',
      slug: 'backup-test-verified-p287',
      category: 'eCommerce',
      relatedServiceRoutes: ['/services/ecommerce-development/'],
      summary: 'Summary for backup test.',
      overview: 'Overview for backup test.',
      solution: 'Solution for backup test.',
      featuredImageUrl: media.url,
      featuredImageAlt: 'Backup screenshot',
      sourceUrl: 'https://private.example.invalid/evidence',
      evidenceSummary: 'PRIVATE EVIDENCE NOTE',
      missingInformation: 'PRIVATE MISSING NOTE',
      reviewerNotes: 'PRIVATE REVIEWER NOTE',
      evidenceStatus: 'verified',
      permissionStatus: 'approved',
      publicationApproved: true,
      status: 'published',
    });

    const { payload, skippedMedia } = createPortfolioBackupExport({
      includeMediaBlobs: true,
      actorLabel: 'qa',
    });
    assert.equal(payload.schemaVersion, PORTFOLIO_BACKUP_SCHEMA_VERSION);
    assert.equal(skippedMedia.length, 0);
    assert.equal(payload.mediaBlobs?.length, 1);

    // Public sanitized export strips private notes and IDs
    const pubExport = createPublicSanitizedPortfolioExport();
    assert.equal(pubExport.projects.length, 1);
    const pubRaw = pubExport.projects[0] as unknown as Record<string, unknown>;
    assert.equal('reviewerNotes' in pubRaw, false);
    assert.equal('evidenceSummary' in pubRaw, false);
    assert.equal('sourceUrl' in pubRaw, false);
    assert.equal('id' in pubRaw, false);

    // Tampered checksum must fail preview
    const tampered = structuredClone(payload);
    tampered.projects[0].title = 'Tampered Title';
    const tamperedPreview = previewPortfolioBackupRestore(tampered);
    assert.equal(tamperedPreview.valid, false);
    assert.equal(tamperedPreview.checksumVerified, false);

    // Delete project and media to verify full restore with embedded blobs + unknown field warning
    assert.equal(deleteAdminPortfolioProject(pub.id), true);
    assert.equal(deletePortfolioMediaSafely(media.filename).deleted, true);
    assert.equal(readPortfolioMediaFile(media.filename), null);

    // Valid backup with extra unknown key + unverified project marked published must warn and downgrade
    const unverifiedDoc: PortfolioCaseStudyDoc & Record<string, unknown> = {
      ...pub,
      id: 'pf-unverified-restore',
      slug: 'unverified-restore-p287',
      evidenceStatus: 'awaiting_approval',
      permissionStatus: 'pending',
      publicationApproved: false,
      status: 'published',
      unexpectedCustomKey: 'ignore-me',
    };
    const restoreCandidate = structuredClone(payload);
    restoreCandidate.projects.push(unverifiedDoc);
    restoreCandidate.integrity.projectCount = restoreCandidate.projects.length;
    const canonical = JSON.stringify({
      projects: [...restoreCandidate.projects].sort((a, b) => a.id.localeCompare(b.id)),
      candidates: [...restoreCandidate.candidates].sort((a, b) => a.id.localeCompare(b.id)),
      assetManifest: [...restoreCandidate.assetManifest].sort((a, b) =>
        a.filename.localeCompare(b.filename)
      ),
    });
    restoreCandidate.integrity.sha256 = crypto
      .createHash('sha256')
      .update(canonical)
      .digest('hex');

    const preview = previewPortfolioBackupRestore(restoreCandidate);
    assert.equal(preview.valid, true);
    assert.equal(preview.checksumVerified, true);
    assert.equal(preview.unknownFields.length, 1);
    assert.deepEqual(preview.unknownFields[0].fields, ['unexpectedCustomKey']);
    assert.deepEqual(
      preview.wouldDowngradePublished.map((d) => d.slug),
      ['unverified-restore-p287']
    );

    const applied = applyPortfolioBackupRestore({
      rawPayload: restoreCandidate,
      dryRun: false,
      restoreMediaBlobs: true,
      actorLabel: 'qa-restore',
    });
    assert.equal(applied.projectsRestored, 2);
    assert.equal(applied.mediaRestored, 1);
    assert.deepEqual(applied.downgradedToDraft, ['unverified-restore-p287']);
    assert.ok(readPortfolioMediaFile(media.filename));
    // Verify unknown key was stripped from persisted workspace
    const storedWs = JSON.parse(fs.readFileSync(REPO_WORKSPACE_PATH, 'utf8'));
    const restoredUnv = storedWs.projects.find(
      (p: Record<string, unknown>) => p.slug === 'unverified-restore-p287'
    );
    assert.equal('unexpectedCustomKey' in restoredUnv, false);
    assert.equal(restoredUnv.status, 'draft');
  });
});

test('P2.87: bulk JSON and CSV import validate schemas, block hotlinks, and never auto-publish', () => {
  withCleanWorkspace(() => {
    // Template JSON & CSV must parse cleanly and import as draft
    const jsonTemplate = getPortfolioJsonImportTemplate();
    const jsonPreview = previewOrApplyBulkImport({
      format: 'json',
      content: jsonTemplate,
      dryRun: true,
    });
    assert.equal(jsonPreview.imported, 1);
    assert.equal(jsonPreview.rejected, 0);

    const csvTemplate = getPortfolioCsvImportTemplate();
    const parsedCsv = parseCsvRows(csvTemplate);
    assert.equal(parsedCsv.length, 1);
    assert.equal(parsedCsv[0].category, 'WordPress');

    // RFC-4180 quoted commas + mixed valid/invalid/Fiverr-hotlink rows
    const mixedJson = JSON.stringify([
      {
        title: 'Valid Draft Candidate',
        slug: 'valid-draft-p287',
        category: 'Custom Development',
        relatedServiceRoutes: ['/services/custom-software-development/'],
        evidenceStatus: 'verified',
        permissionStatus: 'approved',
        publicationApproved: true,
        status: 'published', // Must STILL import as draft!
      },
      {
        title: 'Bad Category & Fiverr Hotlink',
        slug: 'bad-row-p287',
        category: 'MadeUpCategory',
        relatedServiceRoutes: ['/services/does-not-exist/'],
        featuredImageUrl: 'https://fiverr.com/example.png',
      },
    ]);
    const res = previewOrApplyBulkImport({
      format: 'json',
      content: mixedJson,
      dryRun: false,
      actorLabel: 'qa-import',
    });
    assert.equal(res.imported, 1);
    assert.equal(res.rejected, 1);

    const storedWs = JSON.parse(fs.readFileSync(REPO_WORKSPACE_PATH, 'utf8'));
    const importedDoc = storedWs.projects.find(
      (p: PortfolioCaseStudyDoc) => p.slug === 'valid-draft-p287'
    );
    assert.ok(importedDoc);
    assert.equal(importedDoc.status, 'draft');
    assert.equal(importedDoc.publicationApproved, false);

    // Re-running without updateExisting skips duplicate
    const dup = previewOrApplyBulkImport({
      format: 'json',
      content: mixedJson,
      dryRun: true,
    });
    assert.equal(dup.skipped, 1);
    assert.equal(dup.rejected, 1);
  });
});

test('P2.87: media library detects duplicates, missing refs, blocks deleting referenced assets, and mirrors only published media', () => {
  withCleanWorkspace(() => {
    const png1 = `data:image/png;base64,${makePngBytes(33).toString('base64')}`;
    const m1 = savePortfolioMediaBase64({ dataUrlOrBase64: png1 });
    const m2 = savePortfolioMediaBase64({ dataUrlOrBase64: png1 });
    const mUnused = savePortfolioMediaBase64({
      dataUrlOrBase64: `data:image/png;base64,${makePngBytes(44).toString('base64')}`,
    });

    assert.equal(m2.duplicateOfFilename, m1.filename);

    const { project: draft } = saveAdminPortfolioProject(null, {
      title: 'Draft Referencing m2',
      slug: 'draft-ref-m2-p287',
      category: 'WordPress',
      featuredImageUrl: m2.url,
      featuredImageAlt: 'Draft img',
      status: 'draft',
    });

    const { project: pub } = saveAdminPortfolioProject(null, {
      title: 'Published Referencing m1',
      slug: 'pub-ref-m1-p287',
      category: 'WordPress',
      summary: 'Published summary.',
      overview: 'Published overview.',
      solution: 'Published solution.',
      featuredImageUrl: m1.url,
      featuredImageAlt: 'Published img',
      evidenceStatus: 'verified',
      permissionStatus: 'approved',
      publicationApproved: true,
      status: 'published',
    });

    const manifest = buildPortfolioAssetManifest();
    assert.equal(manifest.duplicateCount, 1);
    assert.equal(manifest.unusedCount, 1);

    // Public static mirror must contain ONLY m1 (published), NOT m2 (draft) or mUnused
    const syncRes = syncPublicPortfolioSnapshotFiles();
    assert.equal(syncRes.projectCount, 1);
    assert.equal(fs.existsSync(path.join(PUBLIC_STATIC_PORTFOLIO_MEDIA_DIR, m1.filename)), true);
    assert.equal(fs.existsSync(path.join(PUBLIC_STATIC_PORTFOLIO_MEDIA_DIR, m2.filename)), false);
    assert.equal(fs.existsSync(path.join(PUBLIC_STATIC_PORTFOLIO_MEDIA_DIR, mUnused.filename)), false);

    // Deletion blocked (409) for both published and draft referenced files
    assert.throws(
      () => deletePortfolioMediaSafely(m1.filename),
      (err: unknown) => err instanceof PortfolioValidationError && err.statusCode === 409
    );
    assert.throws(
      () => deletePortfolioMediaSafely(m2.filename),
      (err: unknown) => err instanceof PortfolioValidationError && err.statusCode === 409
    );

    // Unused asset can be safely deleted
    assert.equal(deletePortfolioMediaSafely(mUnused.filename).deleted, true);

    // Safe replacement updates project and removes stale published asset on sync
    const mReplacement = savePortfolioMediaBase64({
      dataUrlOrBase64: `data:image/png;base64,${makePngBytes(55).toString('base64')}`,
    });
    replaceProjectMediaAsset({
      projectId: pub.id,
      target: 'featured',
      newUrl: mReplacement.url,
      alt: 'Updated screenshot',
    });
    assert.equal(fs.existsSync(path.join(PUBLIC_STATIC_PORTFOLIO_MEDIA_DIR, mReplacement.filename)), true);
    assert.equal(fs.existsSync(path.join(PUBLIC_STATIC_PORTFOLIO_MEDIA_DIR, m1.filename)), false);

    // Deleting referenced media file from disk directly surfaces in missingReferences
    deletePortfolioMediaFile(m2.filename);
    const missingCheck = buildPortfolioAssetManifest();
    assert.ok(missingCheck.missingReferences.some((r) => r.filename === m2.filename));

    // Restoring media with mismatched expected SHA-256 fails
    assert.throws(
      () =>
        savePortfolioMediaBase64({
          dataUrlOrBase64: png1,
          expectedSha256: '0'.repeat(64),
        }),
      /checksum mismatch/i
    );

    // Clearing static mirror removes everything cleanly
    syncPublicStaticPortfolioMedia([]);
    assert.deepEqual(fs.readdirSync(PUBLIC_STATIC_PORTFOLIO_MEDIA_DIR), []);

    assert.equal(deleteAdminPortfolioProject(draft.id), true);
    assert.equal(deleteAdminPortfolioProject(pub.id), true);
  });
});

test('P2.87: new admin portfolio components contain zero XSS sinks or banned positioning phrases', () => {
  const banned = [
    'dangerouslysetinnerhtml',
    'beyond wordpress',
    'not only wordpress',
    'more than a wordpress agency',
    'not limited to wordpress',
    'contact@wpcarepoint.co.uk',
  ];
  const files = [
    'src/components/admin/AdminPortfolioManagerTab.tsx',
    'src/components/admin/PortfolioBackupImportPanel.tsx',
    'src/components/admin/PortfolioMediaLibraryPanel.tsx',
  ];
  for (const rel of files) {
    const text = fs.readFileSync(path.join(ROOT, rel), 'utf8').toLowerCase();
    for (const token of banned) {
      assert.ok(!text.includes(token), `Found disallowed "${token}" in ${rel}`);
    }
  }
});
