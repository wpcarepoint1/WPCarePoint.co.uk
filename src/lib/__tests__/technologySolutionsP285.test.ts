import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  PORTFOLIO_SERVICE_CATEGORIES,
  PREFERRED_PLATFORM_OPTIONS,
  SERVICE_TECHNOLOGY_PROFILES,
  STACK_FIT_GUIDE,
  TECHNOLOGY_DIRECTORY_GROUPS,
  TECHNOLOGY_SELECTION_FACTORS,
  TECHNOLOGY_SOLUTIONS_PAGE_DATA,
} from '../../data/technologySolutionsData.ts';
import { SITE_MAP_PAGE_DATA } from '../../data/siteMapPageData.ts';
import { isKnownServicePath } from '../../data/servicePageLoader.ts';

const ROOT = process.cwd();

const ALL_18_SERVICE_ROUTES = [
  '/services/website-development/',
  '/services/ecommerce-development/',
  '/services/ai-business-automation/',
  '/services/website-care-support/',
  '/services/ai-search-optimisation/',
  '/wordpress-speed-optimisation/',
  '/services/search-engine-optimisation/',
  '/services/custom-web-solutions-integrations/',
  '/services/ai-powered-website-development/',
  '/services/branding-brand-identity/',
  '/services/digital-marketing-online-growth/',
  '/services/cybersecurity-website-protection/',
  '/services/booking-appointment-systems/',
  '/services/ai-chatbot-development/',
  '/services/custom-software-development/',
  '/services/erp-business-management-systems/',
  '/services/mobile-app-development/',
  '/industries/healthcare-solutions/',
] as const;

const BANNED_COMPARATIVE_PHRASES = [
  /beyond wordpress/i,
  /not only wordpress/i,
  /more than a wordpress/i,
  /not limited to wordpress/i,
];

test('P2.85: 8 service portfolio categories (A–H) map strictly to valid canonical routes', () => {
  assert.equal(PORTFOLIO_SERVICE_CATEGORIES.length, 8);
  assert.deepEqual(
    PORTFOLIO_SERVICE_CATEGORIES.map((c) => c.code),
    ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']
  );

  for (const cat of PORTFOLIO_SERVICE_CATEGORIES) {
    assert.ok(cat.services.length >= 3, `Category ${cat.code} should list at least 3 items`);
    assert.ok(
      isKnownServicePath(cat.primaryHref.split('#')[0]) ||
        cat.primaryHref === '/services/' ||
        cat.primaryHref === '/technology-solutions/',
      `Invalid primaryHref for category ${cat.code}: ${cat.primaryHref}`
    );
    for (const svc of cat.services) {
      assert.ok(
        isKnownServicePath(svc.routePath) || svc.routePath === '/technology-solutions/',
        `Category ${cat.code} item "${svc.name}" references unknown routePath: ${svc.routePath}`
      );
      assert.ok(
        svc.scopeNote === 'Core delivery' || svc.scopeNote === 'Scoped per project',
        `Unexpected scopeNote for "${svc.name}": ${svc.scopeNote}`
      );
    }
  }
});

test('P2.85: 6-group Technology & Platform Directory uses honest availability labels and valid links', () => {
  assert.equal(TECHNOLOGY_DIRECTORY_GROUPS.length, 6);
  assert.deepEqual(
    TECHNOLOGY_DIRECTORY_GROUPS.map((g) => g.id),
    ['cms-platforms', 'frontend', 'backend', 'full-stack', 'databases', 'integrations']
  );

  for (const group of TECHNOLOGY_DIRECTORY_GROUPS) {
    assert.ok(group.items.length >= 3, `Directory group ${group.id} should have at least 3 items`);
    for (const item of group.items) {
      assert.ok(
        item.availability === 'Core delivery' || item.availability === 'Project-scoped',
        `Invalid availability label for "${item.name}": ${item.availability}`
      );
      assert.ok(
        isKnownServicePath(item.relatedHref.split('#')[0]) ||
          item.relatedHref === '/services/' ||
          item.relatedHref === '/technology-solutions/',
        `Invalid relatedHref for "${item.name}": ${item.relatedHref}`
      );
    }
  }

  assert.equal(TECHNOLOGY_SELECTION_FACTORS.length, 9);
  assert.equal(STACK_FIT_GUIDE.length, 4);
  assert.ok(PREFERRED_PLATFORM_OPTIONS.length >= 8);
});

test('P2.85: All 18 dedicated service routes have distinct, non-identical technology profiles', () => {
  const seenSignatures = new Map<string, string>();

  for (const routePath of ALL_18_SERVICE_ROUTES) {
    const profile = SERVICE_TECHNOLOGY_PROFILES[routePath];
    assert.ok(profile, `Missing SERVICE_TECHNOLOGY_PROFILES entry for ${routePath}`);
    assert.ok(
      profile.options.length >= 3,
      `Expected at least 3 technology options on ${routePath}`
    );

    const signature = `${profile.title}::${profile.options.map((o) => o.name).join('|')}`;
    const existing = seenSignatures.get(signature);
    assert.equal(
      existing,
      undefined,
      `Duplicate technology profile between ${existing} and ${routePath}`
    );
    seenSignatures.set(signature, routePath);
  }
});

test('P2.85: /technology-solutions/ SEO metadata, canonical route & HTML Site Map count (40)', () => {
  assert.equal(TECHNOLOGY_SOLUTIONS_PAGE_DATA.routePath, '/technology-solutions/');
  assert.equal(
    TECHNOLOGY_SOLUTIONS_PAGE_DATA.canonicalUrl,
    'https://wpcarepoint.co.uk/technology-solutions/'
  );
  assert.equal(
    TECHNOLOGY_SOLUTIONS_PAGE_DATA.metaTitle,
    'Web Development Technologies & Solutions | WPCarePoint'
  );
  assert.ok(
    TECHNOLOGY_SOLUTIONS_PAGE_DATA.metaTitle.length <= 60,
    `Title exceeds 60 chars: ${TECHNOLOGY_SOLUTIONS_PAGE_DATA.metaTitle.length}`
  );
  assert.ok(
    TECHNOLOGY_SOLUTIONS_PAGE_DATA.metaDescription.length <= 155,
    `Description exceeds 155 chars: ${TECHNOLOGY_SOLUTIONS_PAGE_DATA.metaDescription.length}`
  );
  assert.equal(
    TECHNOLOGY_SOLUTIONS_PAGE_DATA.headline,
    'Website, Software & Application Development Solutions'
  );

  const siteMapEntries = SITE_MAP_PAGE_DATA.categories.flatMap((c) => c.entries);
  assert.equal(siteMapEntries.length, 40);
  assert.ok(siteMapEntries.some((e) => e.routePath === '/technology-solutions/'));
  siteMapEntries.forEach((entry, idx) => {
    assert.equal(entry.index, `${String(idx + 1).padStart(2, '0')}.`);
  });
});

test('P2.85: Zero banned comparative phrases, zero XSS sinks, zero forbidden email/grey hexes', () => {
  const filesToScan = [
    'src/data/technologySolutionsData.ts',
    'src/components/service-detail/ServiceTechnologyOptionsSection.tsx',
    'src/components/technology/TechnologySolutionsPageView.tsx',
    'src/components/services-hub/ServicesHubView.tsx',
    'src/components/service-detail/DedicatedServicePage.tsx',
    'src/components/layout/SiteHeader.tsx',
    'src/components/layout/SiteFooter.tsx',
    'src/components/booking/BookAppointmentPageView.tsx',
    'src/data/siteMapPageData.ts',
    'src/lib/seoRegistry.ts',
    'src/lib/serviceMetadataAudit.ts',
    'vite.config.ts',
  ];

  for (const relPath of filesToScan) {
    const content = fs.readFileSync(path.join(ROOT, relPath), 'utf8');
    for (const pattern of BANNED_COMPARATIVE_PHRASES) {
      assert.ok(
        !pattern.test(content),
        `Banned comparative phrase matching ${pattern} found in ${relPath}`
      );
    }
    assert.ok(
      !content.includes('dangerouslySetInnerHTML'),
      `dangerouslySetInnerHTML found in ${relPath}`
    );
    assert.ok(
      !content.includes('contact@wpcarepoint.co.uk'),
      `Forbidden email contact@wpcarepoint.co.uk found in ${relPath}`
    );
    assert.ok(
      !/(#6c757d|#5a6570|#5f6b77)/i.test(content),
      `Forbidden grey hex found in ${relPath}`
    );
  }
});
