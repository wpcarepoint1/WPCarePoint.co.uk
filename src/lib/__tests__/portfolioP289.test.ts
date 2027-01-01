import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  filterPublishedPortfolioProjects,
  getActivePortfolioServices,
  getActivePortfolioTechnologies,
  getFeaturedHomepageProjects,
  getProjectCompletionChecklist,
  getRelatedProjectsForService,
  type PortfolioCaseStudyDoc,
  type PublicPortfolioCaseStudy,
} from '../portfolioTypes';
import {
  getAdminPortfolioProjectPreview,
  saveAdminPortfolioProject,
  updateFeaturedPortfolioProjects,
} from '../../../server/admin/portfolioStore';
import { PortfolioProjectCard } from '../../components/portfolio/PortfolioProjectCard';
import { PortfolioCaseStudyArticle } from '../../components/portfolio/PortfolioCaseStudyView';

const ROOT = process.cwd();
const WORKSPACE_PATH = path.join(ROOT, 'content', 'portfolio', 'workspace.json');
const PUBLIC_SNAPSHOT_PATH = path.join(ROOT, 'public', 'data', 'portfolio-public.json');
const BACKUP_DIR = path.join(ROOT, 'server', '.cache', 'portfolio-backups');

function makeProject(
  overrides: Partial<PublicPortfolioCaseStudy> & { slug: string; title: string }
): PublicPortfolioCaseStudy {
  return {
    slug: overrides.slug,
    title: overrides.title,
    isAnonymousTitle: overrides.isAnonymousTitle ?? false,
    category: overrides.category ?? 'WordPress',
    relatedServiceRoutes: overrides.relatedServiceRoutes ?? ['/services/website-development/'],
    technologies: overrides.technologies ?? ['WordPress', 'PHP'],
    summary: overrides.summary ?? 'Verified project summary for test fixture.',
    overview: overrides.overview ?? 'Verified project overview for test fixture.',
    clientIndustry: overrides.clientIndustry ?? 'UK Retail',
    background: overrides.background ?? '',
    requirements: overrides.requirements ?? [],
    challenges: overrides.challenges ?? '',
    solution: overrides.solution ?? 'Verified implemented solution.',
    deliveredFunctionality: overrides.deliveredFunctionality ?? [],
    verifiedOutcomes: overrides.verifiedOutcomes ?? [],
    featuredImageUrl: overrides.featuredImageUrl ?? '/api/media/portfolio/test-sample.png',
    featuredImageAlt: overrides.featuredImageAlt ?? 'Sample screenshot',
    gallery: overrides.gallery ?? [],
    externalUrl: overrides.externalUrl ?? '',
    sourceType: overrides.sourceType ?? 'direct_client',
    attributionType: overrides.attributionType ?? 'wpcarepoint_direct',
    seoTitle: overrides.seoTitle ?? '',
    seoDescription: overrides.seoDescription ?? '',
    featuredOnHome: overrides.featuredOnHome ?? false,
    featuredOrder: overrides.featuredOrder,
    relatedProjectSlugs: overrides.relatedProjectSlugs ?? [],
    sortOrder: overrides.sortOrder ?? 10,
    updatedAt: overrides.updatedAt ?? '2026-12-01T10:00:00.000Z',
  };
}

function snapshotFile(filePath: string): Buffer | null {
  return fs.existsSync(filePath) ? fs.readFileSync(filePath) : null;
}

function restoreFile(filePath: string, content: Buffer | null): void {
  if (content === null) {
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
  } else {
    fs.writeFileSync(filePath, content);
  }
}

describe('WPCP-P2.89-V01: Portfolio Discovery, Case Studies & Publishing Workflow', () => {
  it('computes active-only technologies and services and filters accurately', () => {
    const projects: PublicPortfolioCaseStudy[] = [
      makeProject({
        slug: 'proj-alpha',
        title: 'Alpha Storefront',
        category: 'eCommerce',
        technologies: ['WordPress', 'WooCommerce', 'PHP'],
        relatedServiceRoutes: ['/services/ecommerce-development/'],
        clientIndustry: 'UK Apparel',
      }),
      makeProject({
        slug: 'proj-beta',
        title: 'Beta Booking Portal',
        category: 'Custom Development',
        technologies: ['React', 'TypeScript'],
        relatedServiceRoutes: ['/services/booking-appointment-systems/'],
        clientIndustry: 'Healthcare',
      }),
    ];

    const techs = getActivePortfolioTechnologies(projects);
    assert.ok(techs.some((t) => t.name === 'WooCommerce'));
    assert.ok(techs.some((t) => t.name === 'React'));
    assert.ok(!techs.some((t) => t.name === 'Magento'));

    const services = getActivePortfolioServices(projects);
    assert.equal(services.length, 2);
    assert.ok(services.some((s) => s.route === '/services/ecommerce-development/'));

    assert.equal(
      filterPublishedPortfolioProjects(projects, { category: 'eCommerce' }).length,
      1
    );
    assert.equal(
      filterPublishedPortfolioProjects(projects, { technology: 'react' }).length,
      1
    );
    assert.equal(
      filterPublishedPortfolioProjects(projects, {
        serviceRoute: '/services/booking-appointment-systems/',
      }).length,
      1
    );
    assert.equal(
      filterPublishedPortfolioProjects(projects, { query: 'apparel' }).length,
      1
    );
    assert.equal(
      filterPublishedPortfolioProjects(projects, { query: 'nonexistent-xyz-token' }).length,
      0
    );
  });

  it('sorts featured homepage projects by featuredOrder then sortOrder and honours limit', () => {
    const projects: PublicPortfolioCaseStudy[] = [
      makeProject({ slug: 'not-featured', title: 'Hidden', featuredOnHome: false, sortOrder: 1 }),
      makeProject({ slug: 'feat-second', title: 'Second', featuredOnHome: true, featuredOrder: 2, sortOrder: 1 }),
      makeProject({ slug: 'feat-first', title: 'First', featuredOnHome: true, featuredOrder: 1, sortOrder: 9 }),
      makeProject({ slug: 'feat-third', title: 'Third', featuredOnHome: true, sortOrder: 3 }),
      makeProject({ slug: 'feat-fourth', title: 'Fourth', featuredOnHome: true, sortOrder: 4 }),
    ];

    const featured = getFeaturedHomepageProjects(projects, 3);
    assert.deepEqual(
      featured.map((p) => p.slug),
      ['feat-first', 'feat-second', 'feat-third']
    );

    const related = getRelatedProjectsForService(projects, '/services/website-development/', 3);
    assert.equal(related[0].slug, 'feat-first');
  });

  it('calculates the 13-step case study completion checklist accurately', () => {
    const empty = getProjectCompletionChecklist({});
    assert.equal(empty.total, 13);
    assert.equal(empty.completed, 0);
    assert.equal(empty.percent, 0);

    const completeDraft: Partial<PortfolioCaseStudyDoc> = {
      title: 'Verified UK Site Rebuild',
      slug: 'verified-uk-site-rebuild',
      summary: 'A concise factual summary.',
      overview: 'Detailed factual overview.',
      challenges: 'Legacy layout bottlenecks.',
      solution: 'Clean responsive rebuild.',
      attributionType: 'wpcarepoint_direct',
      sourceType: 'direct_client',
      category: 'WordPress',
      relatedServiceRoutes: ['/services/website-development/'],
      technologies: ['WordPress', 'PHP'],
      featuredImageUrl: '/api/media/portfolio/example.png',
      featuredImageAlt: 'Desktop screenshot of rebuilt site',
      gallery: [
        {
          url: '/api/media/portfolio/example-2.png',
          alt: 'Mobile view screenshot',
          kind: 'standard',
        },
      ],
      seoTitle: 'Verified UK Site Rebuild | WPCarePoint',
      seoDescription: 'Factual case study description for search engines.',
      evidenceStatus: 'verified',
      permissionStatus: 'approved',
      publicationApproved: true,
    };

    const full = getProjectCompletionChecklist(completeDraft);
    assert.equal(full.total, 13);
    assert.equal(full.completed, 13);
    assert.equal(full.percent, 100);
  });

  it('enforces server-side featured gating, clears featuredOnHome on draft downgrade, and strips private preview fields', () => {
    const prevWorkspace = snapshotFile(WORKSPACE_PATH);
    const prevPublic = snapshotFile(PUBLIC_SNAPSHOT_PATH);
    const prevBackups = fs.existsSync(BACKUP_DIR) ? new Set(fs.readdirSync(BACKUP_DIR)) : new Set<string>();

    try {
      // Save a draft project
      const draftRes = saveAdminPortfolioProject(
        null,
        {
          title: 'Temporary P289 Draft Case Study',
          slug: 'temp-p289-draft-case-study',
          category: 'WordPress',
          summary: 'Draft summary.',
          overview: 'Draft overview.',
          solution: 'Draft solution.',
          featuredImageUrl: '/api/media/portfolio/temp-draft.png',
          featuredImageAlt: 'Draft screenshot',
          evidenceStatus: 'awaiting_approval',
          permissionStatus: 'pending',
          publicationApproved: false,
          featuredOnHome: true, // Should be forced false while draft!
          status: 'draft',
          reviewerNotes: 'SECRET_OWNER_NOTE_XYZ',
          evidenceSummary: 'SECRET_EVIDENCE_XYZ',
          sourceUrl: 'https://example.com/private-source',
          missingInformation: 'SECRET_MISSING_XYZ',
        },
        'p289-test'
      );
      assert.equal(draftRes.project.featuredOnHome, false, 'Draft cannot stay featured on homepage');

      // Featuring a draft must throw 400
      assert.throws(
        () => updateFeaturedPortfolioProjects([draftRes.project.id], 'p289-test'),
        (err: unknown) => err instanceof Error && /not public/i.test(err.message)
      );

      // Authenticated preview strips all private fields and returns completion + blockers
      const preview = getAdminPortfolioProjectPreview(draftRes.project.id);
      assert.ok(preview);
      assert.equal(preview.isPublic, false);
      assert.ok(preview.blockers.length > 0);
      assert.equal(preview.completion.total, 13);
      const serialized = JSON.stringify(preview.project);
      assert.ok(!serialized.includes('SECRET_OWNER_NOTE_XYZ'));
      assert.ok(!serialized.includes('SECRET_EVIDENCE_XYZ'));
      assert.ok(!serialized.includes('SECRET_MISSING_XYZ'));
      assert.ok(!serialized.includes('private-source'));
      assert.equal((preview.project as unknown as Record<string, unknown>).id, undefined);

      // Save a fully verified, published project
      const pubRes = saveAdminPortfolioProject(
        null,
        {
          title: 'Temporary P289 Published Study',
          slug: 'temp-p289-published-study',
          category: 'eCommerce',
          relatedServiceRoutes: ['/services/ecommerce-development/'],
          technologies: ['WooCommerce', 'PHP'],
          summary: 'Published summary.',
          overview: 'Published overview.',
          solution: 'Published solution.',
          featuredImageUrl: '/api/media/portfolio/temp-pub.png',
          featuredImageAlt: 'Published screenshot',
          evidenceStatus: 'verified',
          permissionStatus: 'approved',
          publicationApproved: true,
          status: 'published',
        },
        'p289-test'
      );

      const featuredRes = updateFeaturedPortfolioProjects([pubRes.project.id], 'p289-test');
      assert.equal(featuredRes.featuredCount, 1);
      const refreshedPub = featuredRes.projects.find((p) => p.id === pubRes.project.id);
      assert.equal(refreshedPub?.featuredOnHome, true);
      assert.equal(refreshedPub?.featuredOrder, 1);

      // Downgrading to draft automatically clears featuredOnHome
      const downgradedRes = saveAdminPortfolioProject(
        pubRes.project.id,
        {
          ...refreshedPub,
          status: 'draft',
        },
        'p289-test'
      );
      assert.equal(downgradedRes.project.featuredOnHome, false);
    } finally {
      restoreFile(WORKSPACE_PATH, prevWorkspace);
      restoreFile(PUBLIC_SNAPSHOT_PATH, prevPublic);
      if (fs.existsSync(BACKUP_DIR)) {
        for (const name of fs.readdirSync(BACKUP_DIR)) {
          if (!prevBackups.has(name)) {
            fs.unlinkSync(path.join(BACKUP_DIR, name));
          }
        }
      }
    }
  });

  it('SSR-renders all 5 PortfolioProjectCard variants and minimal/full PortfolioCaseStudyArticle cleanly', () => {
    const minimal = makeProject({
      slug: 'ssr-minimal',
      title: 'Minimal Verified Case Study',
      externalUrl: 'javascript:alert(1)', // Must NOT render as a live link
      background: '',
      requirements: [],
      challenges: '',
      deliveredFunctionality: [],
      verifiedOutcomes: [],
      gallery: [],
    });

    for (const variant of ['editorial', 'grid', 'featured', 'compact', 'preview'] as const) {
      const html = renderToStaticMarkup(
        React.createElement(PortfolioProjectCard, { project: minimal, variant })
      );
      assert.ok(html.includes('Minimal Verified Case Study'), `variant=${variant}`);
      assert.ok(!html.includes('javascript:alert(1)'), `unsafe URL leaked in variant=${variant}`);
    }

    const minimalHtml = renderToStaticMarkup(
      React.createElement(PortfolioCaseStudyArticle, {
        project: minimal,
        isDraftPreview: true,
      })
    );
    assert.ok(minimalHtml.includes('Minimal Verified Case Study'));
    assert.ok(minimalHtml.includes('Authenticated Administrator Preview'), 'Shows preview banner when isDraftPreview=true');
    assert.ok(!minimalHtml.includes('Verified project outcomes'), 'Omits empty outcomes section');
    assert.ok(!minimalHtml.includes('Before &amp; After'), 'Omits comparison when images missing');

    const full = makeProject({
      slug: 'ssr-full',
      title: 'Full Verified Case Study',
      background: 'Client background text.',
      requirements: ['Mobile checkout', 'Accessible nav'],
      challenges: 'Legacy database bottleneck.',
      solution: 'Structured rebuild.',
      deliveredFunctionality: ['Custom filters'],
      verifiedOutcomes: ['Documented launch sign-off'],
      externalUrl: 'https://example.org/verified',
      gallery: [
        { url: '/api/media/portfolio/slide-1.png', alt: 'Gallery slide 1', kind: 'standard' },
        { url: '/api/media/portfolio/before.png', alt: 'Before view', kind: 'before' },
        { url: '/api/media/portfolio/after.png', alt: 'After view', kind: 'after' },
      ],
    });
    const fullHtml = renderToStaticMarkup(
      React.createElement(PortfolioCaseStudyArticle, {
        project: full,
        relatedProjects: [minimal],
      })
    );
    assert.ok(fullHtml.includes('Verified project outcomes'));
    assert.ok(fullHtml.includes('Documented launch sign-off'));
    assert.ok(fullHtml.includes('Before &amp; After') || fullHtml.includes('After'));
    assert.ok(fullHtml.includes('Related projects'));
    assert.ok(fullHtml.includes('https://example.org/verified'));
  });

  it('preserves clean repo state (0 published, 3 P2.86 candidates) and bans prohibited patterns', () => {
    const ws = JSON.parse(fs.readFileSync(WORKSPACE_PATH, 'utf8')) as {
      projects: unknown[];
      candidates: Array<{ id: string }>;
    };
    const pub = JSON.parse(fs.readFileSync(PUBLIC_SNAPSHOT_PATH, 'utf8')) as {
      projects: unknown[];
    };
    assert.equal(ws.projects.length, 0);
    assert.deepEqual(
      ws.candidates.map((c) => c.id).sort(),
      ['cand-direct-agency-intake', 'cand-fiverr-portfolio-hdhiren', 'cand-fiverr-profile-hdhiren']
    );
    assert.equal(pub.projects.length, 0);

    const filesToScan = [
      'src/components/portfolio/PortfolioProjectCard.tsx',
      'src/components/portfolio/PortfolioLightboxModal.tsx',
      'src/components/portfolio/FeaturedPortfolioBand.tsx',
      'src/components/portfolio/PortfolioPageView.tsx',
      'src/components/portfolio/PortfolioCaseStudyView.tsx',
      'src/components/service-detail/ServiceRelatedProjectsSection.tsx',
      'src/components/admin/AdminPortfolioManagerTab.tsx',
    ];
    const banned = [
      'beyond wordpress',
      'not only wordpress',
      'more than a wordpress agency',
      'not limited to wordpress',
      'aggregaterating',
      'dangerouslysetinnerhtml',
      'contact@wpcarepoint.co.uk',
    ];
    for (const rel of filesToScan) {
      const lower = fs.readFileSync(path.join(ROOT, rel), 'utf8').toLowerCase();
      for (const phrase of banned) {
        assert.ok(!lower.includes(phrase), `Banned phrase "${phrase}" found in ${rel}`);
      }
    }
  });
});
