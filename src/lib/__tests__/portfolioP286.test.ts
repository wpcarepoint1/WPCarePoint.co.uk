import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  getActivePortfolioCategories,
  getPortfolioPublicationBlockers,
  getRelatedProjectsForService,
  isPortfolioProjectPublic,
  isSafeHttpUrl,
  isSafePortfolioImageUrl,
  PORTFOLIO_PAGE_SEO,
  sanitizePortfolioSlug,
  toPublicPortfolioCaseStudy,
  type PortfolioCaseStudyDoc,
} from '../portfolioTypes.ts';
import {
  deleteAdminPortfolioProject,
  getPublicPortfolioProjectBySlug,
  isPortfolioMediaPubliclyAccessible,
  listAdminPortfolioProjects,
  listPortfolioCandidates,
  listPublicPortfolioProjects,
  PortfolioValidationError,
  saveAdminPortfolioProject,
} from '../../../server/admin/portfolioStore.ts';
import {
  deletePortfolioMediaFile,
  isSafePortfolioMediaFilename,
  PortfolioMediaError,
  readPortfolioMediaFile,
  savePortfolioMediaBase64,
} from '../../../server/admin/portfolioMediaStore.ts';
import { SITE_MAP_PAGE_DATA } from '../../data/siteMapPageData.ts';

const ROOT = process.cwd();
const REPO_WORKSPACE_PATH = path.resolve(ROOT, 'content/portfolio/workspace.json');
const PUBLIC_SNAPSHOT_PATH = path.resolve(ROOT, 'public/data/portfolio-public.json');
const PUBLIC_STATIC_MEDIA_DIR = path.resolve(ROOT, 'public/portfolio-media');
const SNAPSHOTS_DIR = path.resolve(ROOT, 'server/.cache/portfolio-snapshots');

function makeValidDoc(
  overrides: Partial<PortfolioCaseStudyDoc> = {}
): PortfolioCaseStudyDoc {
  return {
    id: 'pf-unit-test-01',
    slug: 'unit-test-verified-build',
    title: 'Unit Test Verified WordPress Build',
    isAnonymousTitle: false,
    category: 'WordPress',
    relatedServiceRoutes: ['/services/website-development/'],
    technologies: ['WordPress', 'TypeScript'],
    summary: 'Verified test case study used strictly inside automated tests.',
    overview: 'Comprehensive overview for automated publication gate verification.',
    clientIndustry: 'Testing & QA',
    background: 'Automated test fixture background.',
    requirements: ['Accessible layout'],
    challenges: 'Strict verification gate checking.',
    solution: 'Clean architecture verified against publication blockers.',
    deliveredFunctionality: ['Custom block theme'],
    verifiedOutcomes: ['Passed all automated checks'],
    featuredImageUrl: '/api/media/portfolio/pf-test-sample-123456.png',
    featuredImageAlt: 'Verified test screenshot',
    gallery: [],
    externalUrl: 'https://example.com',
    sourceType: 'direct_client',
    sourceUrl: 'https://example.com/private-evidence',
    attributionType: 'wpcarepoint_direct',
    evidenceSummary: 'INTERNAL EVIDENCE NOTE — must never leak publicly.',
    missingInformation: 'INTERNAL MISSING LOG — must never leak publicly.',
    evidenceStatus: 'verified',
    permissionStatus: 'approved',
    reviewerNotes: 'INTERNAL REVIEWER NOTE — must never leak publicly.',
    seoTitle: 'Unit Test Case Study | WPCarePoint',
    seoDescription: 'Automated test case study description.',
    status: 'published',
    publicationApproved: true,
    featuredOnHome: false,
    relatedProjectSlugs: [],
    sortOrder: 1,
    createdAt: '2026-12-30T00:00:00.000Z',
    updatedAt: '2026-12-30T00:00:00.000Z',
    updatedBy: 'test-runner',
    ...overrides,
  };
}

test('P2.86: slug sanitisation and URL/image safety reject unsafe schemes and Fiverr hotlinks', () => {
  assert.equal(sanitizePortfolioSlug('  My Custom WooCommerce Site!  '), 'my-custom-woocommerce-site');
  assert.equal(sanitizePortfolioSlug('---React & Next.js Build---'), 'react-next-js-build');

  assert.equal(isSafeHttpUrl('https://wpcarepoint.co.uk/'), true);
  assert.equal(isSafeHttpUrl('http://example.com'), true);
  assert.equal(isSafeHttpUrl(''), true);
  assert.equal(isSafeHttpUrl('javascript:alert(1)'), false);
  assert.equal(isSafeHttpUrl('data:text/html,<script>alert(1)</script>'), false);

  assert.equal(isSafePortfolioImageUrl('/api/media/portfolio/pf-abc123def456.png'), true);
  assert.equal(isSafePortfolioImageUrl('/src/assets/images/hero.jpg'), true);
  assert.equal(isSafePortfolioImageUrl('https://cdn.example.com/project.webp'), true);
  assert.equal(isSafePortfolioImageUrl('/api/media/portfolio/../secret.png'), false);
  assert.equal(isSafePortfolioImageUrl('http://insecure.example.com/img.png'), false);
  assert.equal(isSafePortfolioImageUrl('https://fiverr.com/asset.png'), false);
  assert.equal(isSafePortfolioImageUrl('https://fiverr-res.cloudinary.com.fiverrcdn.com/asset.png'), false);
  assert.equal(isSafePortfolioImageUrl('javascript:alert(1)'), false);
});

test('P2.86: publication gate enforces verified evidence, permission, approval, and safe assets', () => {
  assert.deepEqual(getPortfolioPublicationBlockers(makeValidDoc()), []);
  assert.equal(isPortfolioProjectPublic(makeValidDoc()), true);

  assert.equal(isPortfolioProjectPublic(makeValidDoc({ status: 'draft' })), false);
  assert.equal(isPortfolioProjectPublic(makeValidDoc({ status: 'archived' })), false);
  assert.equal(isPortfolioProjectPublic(makeValidDoc({ evidenceStatus: 'partially_verified' })), false);
  assert.equal(isPortfolioProjectPublic(makeValidDoc({ evidenceStatus: 'awaiting_approval' })), false);
  assert.equal(isPortfolioProjectPublic(makeValidDoc({ evidenceStatus: 'not_publishable' })), false);
  assert.equal(isPortfolioProjectPublic(makeValidDoc({ permissionStatus: 'pending' })), false);
  assert.equal(isPortfolioProjectPublic(makeValidDoc({ permissionStatus: 'declined' })), false);
  assert.equal(isPortfolioProjectPublic(makeValidDoc({ publicationApproved: false })), false);
  assert.equal(isPortfolioProjectPublic(makeValidDoc({ featuredImageUrl: '' })), false);
  assert.equal(
    isPortfolioProjectPublic(makeValidDoc({ permissionStatus: 'anonymous_approved' })),
    true
  );
});

test('P2.86: public projection strips private notes, internal IDs, and private evidence fields', () => {
  const pub = toPublicPortfolioCaseStudy(makeValidDoc());
  const raw = pub as unknown as Record<string, unknown>;
  assert.equal('id' in raw, false);
  assert.equal('reviewerNotes' in raw, false);
  assert.equal('missingInformation' in raw, false);
  assert.equal('evidenceSummary' in raw, false);
  assert.equal('sourceUrl' in raw, false);
  assert.equal('permissionStatus' in raw, false);
  assert.equal(pub.slug, 'unit-test-verified-build');
});

test('P2.86: active-only category filters hide empty categories and service matcher respects limit', () => {
  const p1 = toPublicPortfolioCaseStudy(
    makeValidDoc({
      slug: 'wp-1',
      category: 'WordPress',
      relatedServiceRoutes: ['/services/website-development/'],
      sortOrder: 2,
    })
  );
  const p2 = toPublicPortfolioCaseStudy(
    makeValidDoc({
      slug: 'ec-1',
      category: 'eCommerce',
      relatedServiceRoutes: ['/services/ecommerce-development/', '/services/website-development/'],
      sortOrder: 1,
    })
  );

  assert.deepEqual(getActivePortfolioCategories([]), []);
  assert.deepEqual(getActivePortfolioCategories([p1, p2]), ['WordPress', 'eCommerce']);

  const matched = getRelatedProjectsForService([p1, p2], '/services/website-development/', 1);
  assert.equal(matched.length, 1);
  assert.equal(matched[0].slug, 'ec-1');

  assert.deepEqual(
    getRelatedProjectsForService([p1, p2], '/services/mobile-app-development/'),
    []
  );
});

test('P2.86: media store blocks SVG, spoofed magic bytes, and path traversal filenames', () => {
  assert.equal(isSafePortfolioMediaFilename('../etc/passwd'), false);
  assert.equal(isSafePortfolioMediaFilename('pf-valid-123456.svg'), false);
  assert.equal(isSafePortfolioMediaFilename('pf-valid-123456.png'), true);
  assert.equal(readPortfolioMediaFile('../portfolio-workspace.json'), null);

  assert.throws(
    () =>
      savePortfolioMediaBase64({
        dataUrlOrBase64: 'data:image/svg+xml;base64,' + Buffer.from('<svg></svg>').toString('base64'),
      }),
    (err: unknown) => err instanceof PortfolioMediaError && err.statusCode === 415
  );

  // PNG mime with plain text bytes must be rejected
  assert.throws(
    () =>
      savePortfolioMediaBase64({
        dataUrlOrBase64: 'data:image/png;base64,' + Buffer.from('not-really-a-png-file').toString('base64'),
      }),
    (err: unknown) => err instanceof PortfolioMediaError && err.statusCode === 400
  );

  // Valid minimal PNG header succeeds and cleans up immediately
  const validPngBytes = Buffer.from([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
    0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
  ]);
  const stored = savePortfolioMediaBase64({
    dataUrlOrBase64: `data:image/png;base64,${validPngBytes.toString('base64')}`,
  });
  try {
    assert.ok(isSafePortfolioMediaFilename(stored.filename));
    const readBack = readPortfolioMediaFile(stored.filename);
    assert.ok(readBack);
    assert.equal(readBack.mimeType, 'image/png');
    assert.equal(isPortfolioMediaPubliclyAccessible(stored.filename), false);
  } finally {
    deletePortfolioMediaFile(stored.filename);
  }
});

test('P2.86: server portfolioStore enforces publication gate, draft privacy, and cleans up test records', () => {
  const hadRepoWorkspace = fs.existsSync(REPO_WORKSPACE_PATH);
  const originalRepoWorkspace = hadRepoWorkspace
    ? fs.readFileSync(REPO_WORKSPACE_PATH, 'utf8')
    : null;
  const hadPublicSnapshot = fs.existsSync(PUBLIC_SNAPSHOT_PATH);
  const originalPublicSnapshot = hadPublicSnapshot
    ? fs.readFileSync(PUBLIC_SNAPSHOT_PATH, 'utf8')
    : null;
  const hadPublicMediaDir = fs.existsSync(PUBLIC_STATIC_MEDIA_DIR);
  const existingSnapshots = fs.existsSync(SNAPSHOTS_DIR)
    ? new Set(fs.readdirSync(SNAPSHOTS_DIR))
    : new Set<string>();

  try {
    // Seeded candidates reflect honest manual audit workflow with zero fake published projects
    const candidates = listPortfolioCandidates();
    assert.ok(candidates.length >= 3);
    assert.ok(candidates.every((c) => c.verificationStatus !== 'verified'));

    // Draft saved with pending permission cannot leak publicly
    const { project: draft } = saveAdminPortfolioProject(null, {
      title: 'Temp Draft Test Project',
      slug: 'temp-draft-test-p286',
      category: 'WordPress',
      status: 'draft',
      evidenceStatus: 'awaiting_approval',
      permissionStatus: 'pending',
    });
    assert.equal(getPublicPortfolioProjectBySlug(draft.slug), null);
    assert.ok(listAdminPortfolioProjects().some((p) => p.id === draft.id));

    // Attempting to publish unverified draft returns 400 validation error
    assert.throws(
      () =>
        saveAdminPortfolioProject(draft.id, {
          ...draft,
          status: 'published',
        }),
      (err: unknown) => err instanceof PortfolioValidationError && err.statusCode === 400
    );

    // Verified + approved + local image project becomes publicly visible
    const mediaFile = 'pf-temp-pub-p286-1234.png';
    const { project: published } = saveAdminPortfolioProject(draft.id, {
      ...draft,
      summary: 'Summary for temp verified test.',
      overview: 'Overview for temp verified test.',
      solution: 'Solution for temp verified test.',
      featuredImageUrl: `/api/media/portfolio/${mediaFile}`,
      featuredImageAlt: 'Temp verified screenshot',
      evidenceStatus: 'verified',
      permissionStatus: 'approved',
      publicationApproved: true,
      status: 'published',
    });

    const foundPublic = getPublicPortfolioProjectBySlug(published.slug);
    assert.ok(foundPublic);
    assert.equal(isPortfolioMediaPubliclyAccessible(mediaFile), true);
    assert.ok(listPublicPortfolioProjects().some((p) => p.slug === published.slug));

    assert.equal(deleteAdminPortfolioProject(published.id), true);
    assert.equal(getPublicPortfolioProjectBySlug(published.slug), null);
    assert.equal(isPortfolioMediaPubliclyAccessible(mediaFile), false);
  } finally {
    if (hadRepoWorkspace && originalRepoWorkspace !== null) {
      fs.writeFileSync(REPO_WORKSPACE_PATH, originalRepoWorkspace, 'utf8');
    } else if (fs.existsSync(REPO_WORKSPACE_PATH)) {
      fs.unlinkSync(REPO_WORKSPACE_PATH);
    }
    if (hadPublicSnapshot && originalPublicSnapshot !== null) {
      fs.writeFileSync(PUBLIC_SNAPSHOT_PATH, originalPublicSnapshot, 'utf8');
    } else if (fs.existsSync(PUBLIC_SNAPSHOT_PATH)) {
      fs.unlinkSync(PUBLIC_SNAPSHOT_PATH);
    }
    if (!hadPublicMediaDir && fs.existsSync(PUBLIC_STATIC_MEDIA_DIR)) {
      fs.rmSync(PUBLIC_STATIC_MEDIA_DIR, { recursive: true, force: true });
    }
    if (fs.existsSync(SNAPSHOTS_DIR)) {
      for (const f of fs.readdirSync(SNAPSHOTS_DIR)) {
        if (!existingSnapshots.has(f)) {
          fs.unlinkSync(path.join(SNAPSHOTS_DIR, f));
        }
      }
    }
  }
});

test('P2.86: HTML Site Map has 40 sequential entries including /portfolio/ and zero XSS/banned phrases in new files', () => {
  const entries = SITE_MAP_PAGE_DATA.categories.flatMap((c) => c.entries);
  assert.equal(entries.length, 40);
  assert.ok(entries.some((e) => e.routePath === '/portfolio/'));
  entries.forEach((entry, idx) => {
    const expected = `${String(idx + 1).padStart(2, '0')}.`;
    assert.equal(entry.index, expected, `Site map index mismatch at ${entry.routePath}`);
  });

  assert.equal(
    PORTFOLIO_PAGE_SEO.metaTitle,
    'Website Development Portfolio & Project Case Studies | WPCarePoint'
  );
  assert.ok(
    PORTFOLIO_PAGE_SEO.metaDescription.length <= 155,
    `metaDescription too long (${PORTFOLIO_PAGE_SEO.metaDescription.length})`
  );

  const bannedPhrases = [
    'beyond wordpress',
    'not only wordpress',
    'more than a wordpress agency',
    'not limited to wordpress',
    'aggregaterating',
    'dangerouslysetinnerhtml',
    'contact@wpcarepoint.co.uk',
  ];

  const scannedFiles = [
    'src/lib/portfolioTypes.ts',
    'src/lib/portfolioClient.ts',
    'src/components/portfolio/PortfolioPageView.tsx',
    'src/components/portfolio/PortfolioCaseStudyView.tsx',
    'src/components/service-detail/ServiceRelatedProjectsSection.tsx',
    'src/components/admin/AdminPortfolioManagerTab.tsx',
  ];

  for (const rel of scannedFiles) {
    const content = fs.readFileSync(path.join(ROOT, rel), 'utf8').toLowerCase();
    for (const phrase of bannedPhrases) {
      assert.ok(!content.includes(phrase), `Disallowed string "${phrase}" found in ${rel}`);
    }
  }
});
