import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  NAV_ITEMS,
  NAV_SERVICE_GROUPS,
  type NavIconName,
} from '../../data/homepageData.ts';

const ROOT = process.cwd();

test('P2.83: every primary link, category, and mega-menu service uses a unique verified Lucide icon key', () => {
  const navIconsSrc = fs.readFileSync(
    path.join(ROOT, 'src/components/layout/navIcons.ts'),
    'utf8'
  );

  // Extract keys present in NAV_ICON_COMPONENTS
  const registeredKeys = new Set<string>();
  const keyMatches = navIconsSrc.matchAll(/^\s*(?:'([^']+)'|([a-z0-9-]+)):\s*[A-Z][A-Za-z0-9]+,/gm);
  for (const m of keyMatches) {
    registeredKeys.add(m[1] || m[2]);
  }
  assert.equal(registeredKeys.size, 26, `Expected 26 registered nav icons, got ${registeredKeys.size}`);

  const usedIcons = new Set<NavIconName>();
  const addUnique = (label: string, icon?: NavIconName) => {
    assert.ok(icon, `Missing icon on navigation entry: ${label}`);
    assert.ok(registeredKeys.has(icon), `Unregistered icon "${icon}" on: ${label}`);
    assert.ok(!usedIcons.has(icon), `Duplicate icon "${icon}" reused on: ${label}`);
    usedIcons.add(icon);
  };

  for (const item of NAV_ITEMS) {
    addUnique(`Primary:${item.label}`, item.icon);
  }

  // Book a Consultation CTA icon
  addUnique('CTA:Book a Consultation', 'calendar-check');

  for (const group of NAV_SERVICE_GROUPS) {
    addUnique(`Category:${group.title}`, group.icon);
    for (const svc of group.items) {
      addUnique(`Service:${svc.label}`, svc.icon);
    }
  }

  // White-Label Support footer link icon
  addUnique('Footer:White-Label Support', 'handshake');

  assert.equal(usedIcons.size, 26, 'Expected all 26 navigation icons to be uniquely assigned');
});

test('P2.83: primary nav, mega-menu, mobile drawer, CTA, and Services Hub align with icon system & accessibility rules', () => {
  const headerSrc = fs.readFileSync(
    path.join(ROOT, 'src/components/layout/SiteHeader.tsx'),
    'utf8'
  );
  assert.ok(headerSrc.includes('CalendarCheck'), 'Expected CalendarCheck icon on Consultation CTA');
  assert.ok(headerSrc.includes('Handshake'), 'Expected Handshake icon on White-Label link');
  assert.ok(headerSrc.includes('wpc-cat-icon-tile'), 'Expected category icon tile class in SiteHeader');
  assert.ok(headerSrc.includes('wpc-svc-icon-tile'), 'Expected service icon tile class in SiteHeader');
  assert.ok(headerSrc.includes('wpc-nav-icon'), 'Expected primary nav icon transition class in SiteHeader');
  assert.ok(headerSrc.includes('wpc-cta-icon'), 'Expected CTA icon transition class in SiteHeader');
  assert.ok(headerSrc.includes('wpc-cat-heading-rule'), 'Expected teal category heading rule in SiteHeader');
  assert.ok(headerSrc.includes('lg:divide-x'), 'Expected subtle column separators inside desktop mega-menu');
  assert.ok(headerSrc.includes('isGroupActive'), 'Expected active category highlight logic inside SiteHeader');
  assert.ok(headerSrc.includes('aria-hidden="true"'), 'Expected decorative icons hidden from screen readers');
  assert.ok(headerSrc.includes('min-h-[44px]'), 'Expected 44px minimum mobile touch targets');

  const cssSrc = fs.readFileSync(path.join(ROOT, 'src/index.css'), 'utf8');
  for (const cls of [
    '.wpc-nav-link',
    '.wpc-nav-icon',
    '.wpc-cat-icon-tile',
    '.wpc-cat-heading-rule',
    '.wpc-svc-icon-tile',
    '.wpc-cta-icon',
    '.wpc-dropdown-panel',
    '.wpc-cat-accordion',
  ]) {
    assert.ok(cssSrc.includes(cls), `Missing CSS class ${cls} in src/index.css`);
  }

  // Ensure reduced-motion block covers new classes
  const reducedMotionIdx = cssSrc.indexOf('@media (prefers-reduced-motion: reduce)');
  assert.ok(reducedMotionIdx > 0, 'Missing prefers-reduced-motion media query');
  const reducedBlock = cssSrc.slice(reducedMotionIdx);
  for (const cls of [
    '.wpc-cat-accordion',
    '.wpc-nav-icon',
    '.wpc-cat-icon-tile',
    '.wpc-svc-icon-tile',
    '.wpc-cta-icon',
  ]) {
    assert.ok(reducedBlock.includes(cls), `Missing ${cls} inside prefers-reduced-motion block`);
  }

  // Zero banned strings / XSS / low-contrast legacy grey
  for (const rel of [
    'src/components/layout/navIcons.ts',
    'src/components/layout/SiteHeader.tsx',
    'src/components/services-hub/ServicesHubView.tsx',
    'src/data/homepageData.ts',
  ]) {
    const content = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    assert.ok(!content.includes('dangerouslySetInnerHTML'), `XSS sink found in ${rel}`);
    assert.ok(!content.includes('contact@wpcarepoint.co.uk'), `Banned email found in ${rel}`);
    assert.ok(!content.includes('#6c757d'), `Low-contrast grey found in ${rel}`);
  }
});
