import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { NAV_ITEMS, NAV_SERVICE_GROUPS } from '../../data/homepageData.ts';
import { SERVICES_HUB_CATEGORY_GROUPS, SERVICES_HUB_DATA } from '../../data/servicesHubData.ts';
import { isKnownServicePath } from '../../data/servicePageLoader.ts';
import { SITE_MAP_PAGE_DATA } from '../../data/siteMapPageData.ts';

const ROOT = process.cwd();

test('P2.82: primary navigation is compact (5 top-level links, zero individual services at top level)', () => {
  assert.equal(NAV_ITEMS.length, 5);
  const labels = NAV_ITEMS.map((item) => item.label);
  assert.deepEqual(labels, ['Home', 'Services', 'About', 'Blog', 'Contact']);
});

test('P2.82: mega-menu contains exact 4 categories and 15 concise links pointing to canonical URLs', () => {
  assert.deepEqual(
    NAV_SERVICE_GROUPS.map((g) => g.title),
    ['WordPress', 'Business Solutions', 'Security & Care', 'Industries']
  );

  const expectedLinks: Record<string, string[]> = {
    WordPress: [
      'Website Design & Development',
      'Website Redesign',
      'WooCommerce Development',
      'WordPress Customisation',
    ],
    'Business Solutions': [
      'AI Chatbot Development',
      'Business Automation',
      'Custom Software Development',
      'Booking & Appointment Systems',
      'ERP & Business Management',
    ],
    'Security & Care': [
      'Website Security',
      'WordPress Maintenance',
      'Speed & Performance',
      'Technical Support',
    ],
    Industries: ['Healthcare Solutions', 'Mobile App Solutions'],
  };

  let totalLinks = 0;
  for (const group of NAV_SERVICE_GROUPS) {
    assert.deepEqual(
      group.items.map((item) => item.label),
      expectedLinks[group.title]
    );
    totalLinks += group.items.length;
    for (const item of group.items) {
      const cleanPath = item.href.split('#')[0];
      assert.ok(
        isKnownServicePath(cleanPath),
        `Mega-menu item ${item.label} points to unknown route: ${cleanPath}`
      );
      if (item.href.includes('#')) {
        assert.ok(
          item.href.endsWith('#redesign-improvement') || item.href.endsWith('#one-off-fixes'),
          `Unexpected hash target in mega-menu: ${item.href}`
        );
      }
    }
  }
  assert.equal(totalLinks, 15);
});

test('P2.82: Services Hub exposes all 4 unified categories, White-Label, Quick Fixes & zero orphan routes', () => {
  assert.deepEqual(
    SERVICES_HUB_CATEGORY_GROUPS.map((g) => g.title),
    ['WordPress', 'Business Solutions', 'Security & Care', 'Industries']
  );

  const hubRoutes = new Set(
    SERVICES_HUB_CATEGORY_GROUPS.flatMap((g) => g.items.map((item) => item.routePath))
  );
  assert.ok(hubRoutes.has('/white-label-wordpress-support-uk/'));
  assert.ok(
    SERVICES_HUB_CATEGORY_GROUPS.some((g) =>
      g.items.some((item) => item.href === '/services/website-care-support/#one-off-fixes')
    )
  );
  assert.ok(
    SERVICES_HUB_CATEGORY_GROUPS.some((g) =>
      g.items.some((item) => item.href === '/services/website-development/#redesign-improvement')
    )
  );
  assert.equal(SERVICES_HUB_DATA.canonicalUrl, 'https://wpcarepoint.co.uk/services/');
  assert.equal(
    SITE_MAP_PAGE_DATA.categories.flatMap((c) => c.entries).length,
    38
  );
});

test('P2.82: SiteHeader, BlogPostView reading progress bar, App guard, and CSS overflow safety pass static checks', () => {
  const headerSrc = fs.readFileSync(
    path.join(ROOT, 'src/components/layout/SiteHeader.tsx'),
    'utf8'
  );
  assert.ok(headerSrc.includes('View All Services'));
  assert.ok(headerSrc.includes('Book a Consultation'));
  assert.ok(headerSrc.includes('id="desktop-services-menu"'));
  assert.ok(headerSrc.includes('id="mobile-navigation-drawer"'));
  assert.ok(headerSrc.includes('role="dialog"'));
  assert.ok(headerSrc.includes('aria-modal="true"'));
  assert.ok(headerSrc.includes('openMobileGroupId'));
  assert.ok(headerSrc.includes("document.body.style.overflow = 'hidden'"));
  assert.ok(headerSrc.includes('min-h-[44px]'));
  assert.ok(headerSrc.includes("event.key === 'Escape'"));
  assert.ok(headerSrc.includes('hoverCloseTimerRef'));

  const appSrc = fs.readFileSync(path.join(ROOT, 'src/App.tsx'), 'utf8');
  assert.ok(appSrc.includes("routeState.kind !== 'blog-post' && <ScrollProgressBar />"));

  const blogPostSrc = fs.readFileSync(
    path.join(ROOT, 'src/components/blog/BlogPostView.tsx'),
    'utf8'
  );
  assert.ok(blogPostSrc.includes('role="progressbar"'));
  assert.ok(blogPostSrc.includes('Article reading progress'));

  const cssSrc = fs.readFileSync(path.join(ROOT, 'src/index.css'), 'utf8');
  assert.ok(cssSrc.includes('overflow-x: clip;'));
  assert.ok(cssSrc.includes('.wpc-cat-accordion'));

  const scannedFiles = [
    'src/components/layout/SiteHeader.tsx',
    'src/components/layout/SiteFooter.tsx',
    'src/components/services-hub/ServicesHubView.tsx',
    'src/data/homepageData.ts',
    'src/data/servicesHubData.ts',
  ];
  for (const rel of scannedFiles) {
    const content = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    assert.ok(!content.includes('dangerouslySetInnerHTML'), `XSS sink found in ${rel}`);
    assert.ok(!content.includes('contact@wpcarepoint.co.uk'), `Banned email found in ${rel}`);
    assert.ok(!content.includes('#6c757d'), `Low-contrast grey found in ${rel}`);
    assert.ok(!content.includes('#5a6570'), `Deprecated grey found in ${rel}`);
    assert.ok(!content.includes('#5f6b77'), `Deprecated grey found in ${rel}`);
  }
});
