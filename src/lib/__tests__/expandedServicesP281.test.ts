import assert from 'node:assert/strict';
import test from 'node:test';
import { EXPANDED_SERVICE_PAGE_LIST } from '../../data/expandedServicePagesData.ts';
import {
  AI_AUTOMATION_PAGE_DATA,
  AI_SEARCH_OPTIMISATION_PAGE_DATA,
  ECOMMERCE_DEVELOPMENT_PAGE_DATA,
  WEBSITE_CARE_SUPPORT_PAGE_DATA,
  WEBSITE_DEVELOPMENT_PAGE_DATA,
  WP_SPEED_OPTIMISATION_PAGE_DATA,
} from '../../data/dedicatedServicePagesData.ts';
import { SUPPORTING_SERVICE_PAGES } from '../../data/supportingServicePagesData.ts';
import { NAV_SERVICE_GROUPS } from '../../data/homepageData.ts';
import { BOOKING_SERVICE_OPTIONS } from '../../data/bookingPageData.ts';
import { SITE_MAP_PAGE_DATA } from '../../data/siteMapPageData.ts';
import { isKnownServicePath, loadDedicatedServicePage } from '../../data/servicePageLoader.ts';
import { SERVICES_HUB_CATEGORY_GROUPS } from '../../data/servicesHubData.ts';
import {
  mapPathToBookingContext,
  mapPathToCareBotService,
} from '../marketingAttribution.ts';

const ALL_18_SERVICE_PAGES = [
  WEBSITE_DEVELOPMENT_PAGE_DATA,
  WP_SPEED_OPTIMISATION_PAGE_DATA,
  ECOMMERCE_DEVELOPMENT_PAGE_DATA,
  AI_AUTOMATION_PAGE_DATA,
  WEBSITE_CARE_SUPPORT_PAGE_DATA,
  AI_SEARCH_OPTIMISATION_PAGE_DATA,
  ...Object.values(SUPPORTING_SERVICE_PAGES),
  ...EXPANDED_SERVICE_PAGE_LIST,
];

test('P2.81: all 18 dedicated service and industry pages have unique SEO metadata within limits', () => {
  assert.equal(ALL_18_SERVICE_PAGES.length, 18);

  const ids = new Set<string>();
  const routes = new Set<string>();
  const titles = new Set<string>();
  const descriptions = new Set<string>();

  for (const page of ALL_18_SERVICE_PAGES) {
    assert.ok(!ids.has(page.id), `Duplicate id: ${page.id}`);
    assert.ok(!routes.has(page.routePath), `Duplicate route: ${page.routePath}`);
    assert.ok(!titles.has(page.metaTitle), `Duplicate metaTitle: ${page.metaTitle}`);
    assert.ok(
      !descriptions.has(page.metaDescription),
      `Duplicate metaDescription: ${page.metaDescription}`
    );

    ids.add(page.id);
    routes.add(page.routePath);
    titles.add(page.metaTitle);
    descriptions.add(page.metaDescription);

    assert.ok(
      page.metaTitle.length <= 60,
      `${page.routePath} metaTitle exceeds 60 chars (${page.metaTitle.length}): ${page.metaTitle}`
    );
    assert.ok(
      page.metaDescription.length <= 155,
      `${page.routePath} metaDescription exceeds 155 chars (${page.metaDescription.length})`
    );
    assert.ok(
      page.canonicalUrl === `https://wpcarepoint.co.uk${page.routePath}`,
      `${page.routePath} canonicalUrl mismatch: ${page.canonicalUrl}`
    );
    assert.ok(isKnownServicePath(page.routePath), `${page.routePath} missing from isKnownServicePath`);
  }
});

test('P2.81: all 7 new pages load dynamically via loadDedicatedServicePage and pass honesty checks', async () => {
  assert.equal(EXPANDED_SERVICE_PAGE_LIST.length, 7);

  const forbiddenSnippets = [
    'contact@wpcarepoint.co.uk',
    'nhs approved',
    'nhs certified',
    'cqc certified',
    'sap partner',
    'oracle partner',
    'odoo partner',
    'netsuite partner',
  ];

  for (const expected of EXPANDED_SERVICE_PAGE_LIST) {
    const loaded = await loadDedicatedServicePage(expected.routePath);
    assert.ok(loaded, `Failed to load ${expected.routePath}`);
    assert.equal(loaded.id, expected.id);

    const blob = JSON.stringify(loaded).toLowerCase();
    for (const forbidden of forbiddenSnippets) {
      assert.ok(
        !blob.includes(forbidden),
        `Forbidden claim "${forbidden}" found in ${expected.routePath}`
      );
    }

    const bookingHint = mapPathToBookingContext(expected.routePath);
    assert.ok(
      BOOKING_SERVICE_OPTIONS.includes(bookingHint.service as (typeof BOOKING_SERVICE_OPTIONS)[number]),
      `Booking option missing for ${expected.routePath}: ${bookingHint.service}`
    );
    assert.ok(
      mapPathToCareBotService(expected.routePath).length > 5,
      `CareBot service mapping missing for ${expected.routePath}`
    );
  }
});

test('P2.81: unified 4-category Services Hub, compact mega-menu, and HTML Site Map include every service route with zero orphans', () => {
  assert.equal(NAV_SERVICE_GROUPS.length, 4);
  assert.equal(SERVICES_HUB_CATEGORY_GROUPS.length, 4);

  const hubRoutes = new Set(
    SERVICES_HUB_CATEGORY_GROUPS.flatMap((g) => g.items.map((item) => item.routePath))
  );

  for (const page of ALL_18_SERVICE_PAGES) {
    assert.ok(
      hubRoutes.has(page.routePath),
      `Orphan service route missing from SERVICES_HUB_CATEGORY_GROUPS: ${page.routePath}`
    );
  }

  for (const group of NAV_SERVICE_GROUPS) {
    assert.ok(group.items.length >= 2, `Expected at least 2 links in nav group ${group.id}`);
    for (const item of group.items) {
      assert.ok(
        isKnownServicePath(item.routePath || item.href.split('#')[0]),
        `Invalid service route in NAV_SERVICE_GROUPS: ${item.href}`
      );
    }
  }

  const siteMapEntries = SITE_MAP_PAGE_DATA.categories.flatMap((c) => c.entries);
  assert.equal(siteMapEntries.length, 40);
  const siteMapRoutes = new Set(siteMapEntries.map((e) => e.routePath));
  for (const page of ALL_18_SERVICE_PAGES) {
    assert.ok(
      siteMapRoutes.has(page.routePath),
      `Service route missing from HTML Site Map: ${page.routePath}`
    );
  }
});
