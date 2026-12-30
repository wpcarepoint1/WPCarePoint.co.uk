import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it } from 'node:test';
import {
  SERVICES_HUB_CATEGORY_GROUPS,
  findServiceCategoryByPath,
} from '../../data/servicesHubData.ts';

const ROOT = resolve(import.meta.dirname, '../../..');

function readRepoFile(relativePath: string): string {
  return readFileSync(resolve(ROOT, relativePath), 'utf8');
}

describe('WPCP-P2.84-V01 Zero-Flicker Hydration, Skeletons & Service Navigation UX', () => {
  it('maps every dedicated service and industry route to its parent hub category', () => {
    const allCardRoutes = SERVICES_HUB_CATEGORY_GROUPS.flatMap((group) =>
      group.items
        .filter((card) => !card.href.includes('#'))
        .map((card) => ({ groupId: group.id, href: card.routePath }))
    );

    assert.ok(allCardRoutes.length >= 18, `Expected at least 18 dedicated routes, got ${allCardRoutes.length}`);

    for (const entry of allCardRoutes) {
      const matched = findServiceCategoryByPath(entry.href);
      assert.ok(matched, `Expected category match for ${entry.href}`);
      assert.equal(matched.id, entry.groupId, `Expected ${entry.href} to map to ${entry.groupId}, got ${matched.id}`);
    }

    // Trailing-slash and query/hash normalization
    const cyberNoSlash = findServiceCategoryByPath('/services/cybersecurity-website-protection?ref=nav#faq');
    assert.equal(cyberNoSlash?.id, 'security-care');
    assert.equal(findServiceCategoryByPath('/about/'), undefined);
    assert.equal(findServiceCategoryByPath('/'), undefined);
  });

  it('ships lightweight accessible CSS-only NavigationSkeleton and HeroSkeleton components', () => {
    const navSkel = readRepoFile('src/components/ui/NavigationSkeleton.tsx');
    assert.match(navSkel, /BrandLogo/);
    assert.match(navSkel, /size=\{34\}/);
    assert.match(navSkel, /aria-hidden="true"/);
    assert.match(navSkel, /wpc-skeleton/);
    assert.match(navSkel, /h-16/);
    assert.match(navSkel, /max-w-7xl/);

    const heroSkel = readRepoFile('src/components/ui/HeroSkeleton.tsx');
    assert.match(heroSkel, /aria-hidden="true"/);
    assert.match(heroSkel, /wpc-skeleton/);
    assert.match(heroSkel, /aspect-\[16\/10\]/);
    assert.match(heroSkel, /variant\?: 'split' \| 'centered'/);
  });

  it('uses solid opaque mega-menu & mobile drawer surfaces with balanced proportional columns', () => {
    const header = readRepoFile('src/components/layout/SiteHeader.tsx');
    assert.doesNotMatch(header, /bg-white\/98/, 'Mega-menu and mobile drawer must not use translucent bg-white/98');
    assert.match(header, /max-w-\[76rem\]/, 'Desktop mega-menu should use wider 76rem container to avoid cramped wrapping');
    assert.match(header, /grid-cols-\[1\.08fr_1\.18fr_1\.02fr_0\.82fr\]/, 'Desktop mega-menu should use balanced proportional columns');
    assert.match(header, /findServiceCategoryByPath/, 'SiteHeader must resolve active category across all dedicated service routes');
    assert.match(header, /rounded-2xl bg-white text-\[#2e2e2e\]/, 'Desktop mega-menu panel must be solid opaque white');
    assert.match(header, /rounded-2xl bg-white border border-\[#dde6eb\]/, 'Mobile drawer must be solid opaque white');
  });

  it('upgrades service landing pages with category breadcrumbs, CalendarCheck consistency, and zero-flash media skeletons', () => {
    const serviceHero = readRepoFile('src/components/service-detail/ServicePageHero.tsx');
    assert.match(serviceHero, /CalendarCheck/);
    assert.doesNotMatch(serviceHero, /<Calendar\s/);
    assert.match(serviceHero, /findServiceCategoryByPath/);
    assert.match(serviceHero, /\/services\/#cat-\$\{category\.id\}/);
    assert.match(serviceHero, /wpc-media-skeleton/);
    assert.match(serviceHero, /el\.complete && el\.naturalWidth > 0/);

    const serviceSections = readRepoFile('src/components/service-detail/ServiceSections.tsx');
    assert.match(serviceSections, /CalendarCheck/);
    assert.doesNotMatch(serviceSections, /<Calendar\s/);
    assert.match(serviceSections, /bg-gradient-to-l from-white to-transparent/, 'Jump nav should expose mobile scroll fade hint');

    const homeHero = readRepoFile('src/components/sections/HeroSection.tsx');
    assert.match(homeHero, /wpc-media-skeleton/);
    assert.match(homeHero, /el\.complete && el\.naturalWidth > 0/);
  });

  it('aligns prerender shell CSS and HTML with SiteHeader geometry and reduced-motion rules', () => {
    const css = readRepoFile('src/index.css');
    assert.match(css, /\.wpc-skeleton\s*\{/);
    assert.match(css, /\.wpc-media-skeleton\s*\{/);
    assert.match(css, /\.wpc-pre-nav-shimmer\s*\{/);
    assert.match(css, /\.wpc-pre-menu-icon\s*\{/);
    assert.match(css, /\.wpc-pre-footer\s*\{/);
    assert.match(css, /height:\s*4rem;/);
    assert.match(css, /max-width:\s*80rem;/);
    assert.match(css, /@media \(prefers-reduced-motion: reduce\)[\s\S]*\.wpc-skeleton,[\s\S]*\.wpc-media-skeleton,[\s\S]*\.wpc-pre-nav-shimmer,/);

    const viteConfig = readRepoFile('vite.config.ts');
    assert.match(viteConfig, /width="34" height="34"/);
    assert.match(viteConfig, /class="wpc-pre-menu-icon"/);
    assert.match(viteConfig, /class="wpc-pre-nav-shimmer"/);
    assert.match(viteConfig, /renderPrerenderFooter/);
    assert.match(viteConfig, /<a href="\/" class="wpc-pre-nav-link">Home<\/a>/);
    assert.doesNotMatch(viteConfig, /wpc-pre-nav[\s\S]{0,450}\/69admin/);
  });

  it('keeps updated files free of banned strings, deprecated grey hexes, and unsafe HTML sinks', () => {
    const files = [
      'src/components/ui/NavigationSkeleton.tsx',
      'src/components/ui/HeroSkeleton.tsx',
      'src/components/layout/SiteHeader.tsx',
      'src/components/service-detail/ServicePageHero.tsx',
      'src/components/service-detail/ServiceSections.tsx',
      'src/components/sections/HeroSection.tsx',
      'src/index.css',
    ];
    for (const file of files) {
      const content = readRepoFile(file);
      assert.doesNotMatch(content, /dangerouslySetInnerHTML/, `${file} must not use dangerouslySetInnerHTML`);
      assert.doesNotMatch(content, /contact@wpcarepoint\.co\.uk/i, `${file} must not use banned email`);
      assert.doesNotMatch(content, /#6c757d|#5a6570|#5f6b77/i, `${file} must not use low-contrast grey hex`);
    }
  });
});
