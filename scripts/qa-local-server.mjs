import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = require('/usr/local/share/bun-global/node_modules/playwright');

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

function getFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const addr = srv.address();
      const port = typeof addr === 'object' && addr ? addr.port : 4173;
      srv.close(() => resolve(port));
    });
  });
}

let QA_PORT = Number(process.env.QA_PORT || 0);
let BASE_URL = `http://127.0.0.1:${QA_PORT || 4173}`;
const QA_ADMIN_PASSCODE = 'QaPasscode2026!Check';

const APPROVED_ROUTES = [
  '/',
  '/services/',
  '/about/',
  '/contact/',
  '/book-appointment/',
  '/site-map/',
  '/wordpress-speed-optimisation/',
  '/services/website-development/',
  '/services/ecommerce-development/',
  '/services/ai-business-automation/',
  '/services/website-care-support/',
  '/services/ai-search-optimisation/',
  '/services/search-engine-optimisation/',
  '/services/custom-web-solutions-integrations/',
  '/services/ai-powered-website-development/',
  '/services/branding-brand-identity/',
  '/services/digital-marketing-online-growth/',
  '/white-label-wordpress-support-uk/',
  '/blog/',
  '/blog/wordpress-maintenance-checklist-uk/',
  '/blog/woocommerce-core-web-vitals-guide-uk/',
  '/blog/wordpress-hacked-site-recovery-uk/',
  '/blog/wordpress-301-redirect-migration-guide-uk/',
  '/blog/woocommerce-vs-custom-ecommerce-uk/',
  '/blog/woocommerce-checkout-uk-vat-stripe-sca/',
  '/blog/choose-white-label-wordpress-partner-uk/',
  '/blog/gutenberg-block-themes-vs-page-builders-uk/',
  '/blog/wordpress-speed-audit-ttfb-database-uk/',
  '/blog/wordpress-ai-search-optimisation-llms-txt-uk/',
  '/blog/wordpress-uk-gdpr-pecr-automation-guide/',
  '/blog/wordpress-wcag-22-aa-accessibility-uk/',
];

const UNKNOWN_ROUTES = [
  '/non-existent-route-qa/',
  '/random-typo',
  '/admin',
  '/admin/',
  '/fatpirate-promo-code-review-2026-uk-bonus-payments-mobile-guide/',
  '/rgc/about-us/',
  '/privacy-policy/',
  '/blog/missing-legacy-post/',
];

const VIEWPORTS = [
  { width: 1440, height: 900 },
  { width: 1280, height: 800 },
  { width: 1024, height: 768 },
  { width: 768, height: 1024 },
  { width: 414, height: 896 },
  { width: 390, height: 844 },
  { width: 375, height: 812 },
  { width: 360, height: 800 },
  { width: 320, height: 640 },
];

async function waitForServer(url, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Timed out waiting for server at ${url}`);
}

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

async function runHttpChecks() {
  for (const route of APPROVED_ROUTES) {
    const res = await fetch(`${BASE_URL}${route}`, { redirect: 'manual' });
    assert(res.status === 200, `Expected HTTP 200 on ${route}, got ${res.status}`);
    const html = await res.text();
    assert(
      /<meta[^>]+name="robots"[^>]+content="index,\s*follow/i.test(html),
      `Missing index, follow meta on ${route}`
    );
    assert(
      html.includes(`href="https://wpcarepoint.co.uk${route}"`),
      `Missing canonical URL on ${route}`
    );
  }

  for (const route of UNKNOWN_ROUTES) {
    const res = await fetch(`${BASE_URL}${route}`, {
      redirect: 'manual',
      headers: { Accept: 'text/html' },
    });
    assert(res.status === 404, `Expected HTTP 404 on ${route}, got ${res.status}`);
    const xRobots = res.headers.get('x-robots-tag') || '';
    assert(
      xRobots.toLowerCase().includes('noindex') && xRobots.toLowerCase().includes('nofollow'),
      `Missing X-Robots-Tag: noindex, nofollow on 404 route ${route} (got "${xRobots}")`
    );
    const html = await res.text();
    assert(
      /<meta\s+name="robots"\s+content="noindex,\s*nofollow"\s*\/?>/i.test(html),
      `Missing robots noindex, nofollow meta in 404 HTML for ${route}`
    );
    assert(!/<link\s+rel="canonical"/i.test(html), `Unexpected canonical link in 404 HTML for ${route}`);
    assert(!/<link\s+rel="alternate"/i.test(html), `Unexpected hreflang link in 404 HTML for ${route}`);
    assert(!/<meta\s+property="og:url"/i.test(html), `Unexpected og:url meta in 404 HTML for ${route}`);
    assert(!/<meta\s+property="og:image"/i.test(html), `Unexpected og:image meta in 404 HTML for ${route}`);
    assert(!/<meta\s+name="twitter:image"/i.test(html), `Unexpected twitter:image meta in 404 HTML for ${route}`);
    assert(
      !html.includes('<h1>Building, improving and supporting digital businesses.</h1>'),
      `404 HTML for ${route} leaked homepage H1`
    );
  }

  const sitemapRes = await fetch(`${BASE_URL}/sitemap.xml`);
  assert(sitemapRes.status === 200, `Expected 200 on /sitemap.xml, got ${sitemapRes.status}`);
  const sitemapText = await sitemapRes.text();
  const locCount = (sitemapText.match(/<loc>/g) || []).length;
  assert(
    locCount === APPROVED_ROUTES.length,
    `Expected ${APPROVED_ROUTES.length} <loc> entries in /sitemap.xml, got ${locCount}`
  );
  assert(
    sitemapText.includes('xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"'),
    'Missing Google Image Sitemap xmlns:image namespace in /sitemap.xml'
  );
  const imageLocs = [...sitemapText.matchAll(/<image:loc>(.*?)<\/image:loc>/g)].map((m) => m[1]);
  assert(
    imageLocs.length >= APPROVED_ROUTES.length,
    `Expected at least ${APPROVED_ROUTES.length} <image:loc> tags in /sitemap.xml, got ${imageLocs.length}`
  );
  const uniqueImagePaths = new Set();
  for (const locUrl of imageLocs) {
    const relPath = locUrl.replace(/^https:\/\/wpcarepoint\.co\.uk/, '');
    const baseNoExt = relPath.slice(0, -4);
    uniqueImagePaths.add(relPath);
    uniqueImagePaths.add(`${baseNoExt}.webp`);
    uniqueImagePaths.add(`${baseNoExt}-800.webp`);
    uniqueImagePaths.add(`${baseNoExt}-420.webp`);
  }
  for (const imgPath of uniqueImagePaths) {
    const imgRes = await fetch(`${BASE_URL}${imgPath}`);
    assert(imgRes.status === 200, `Expected HTTP 200 on image asset ${imgPath}, got ${imgRes.status}`);
    const ct = imgRes.headers.get('content-type') || '';
    const expectedCt = imgPath.endsWith('.webp') ? 'image/webp' : 'image/jpeg';
    assert(ct.includes(expectedCt), `Unexpected Content-Type for ${imgPath}: "${ct}"`);
  }

  for (const adminRoute of ['/69admin', '/69admin/']) {
    const res = await fetch(`${BASE_URL}${adminRoute}`, {
      redirect: 'manual',
      headers: { Accept: 'text/html' },
    });
    assert(res.status === 200, `Expected HTTP 200 on ${adminRoute}, got ${res.status}`);
    const xRobots = res.headers.get('x-robots-tag') || '';
    assert(
      xRobots.toLowerCase().includes('noindex') && xRobots.toLowerCase().includes('nofollow'),
      `Missing X-Robots-Tag: noindex, nofollow on ${adminRoute} (got "${xRobots}")`
    );
    const cacheCtrl = res.headers.get('cache-control') || '';
    assert(
      cacheCtrl.toLowerCase().includes('no-store'),
      `Missing Cache-Control: no-store on ${adminRoute} (got "${cacheCtrl}")`
    );
    const html = await res.text();
    assert(
      /<meta\s+name="robots"\s+content="noindex,\s*nofollow"\s*\/?>/i.test(html),
      `Missing noindex, nofollow robots meta on ${adminRoute}`
    );
    assert(!/<link\s+rel="canonical"/i.test(html), `Unexpected canonical link in ${adminRoute} HTML`);
    assert(!/<link\s+rel="alternate"/i.test(html), `Unexpected hreflang link in ${adminRoute} HTML`);
    assert(!/<meta\s+property="og:url"/i.test(html), `Unexpected og:url meta in ${adminRoute} HTML`);
    assert(!/<meta\s+property="og:image"/i.test(html), `Unexpected og:image meta in ${adminRoute} HTML`);
    assert(!/<meta\s+name="twitter:image"/i.test(html), `Unexpected twitter:image meta in ${adminRoute} HTML`);
  }

  for (const staticFile of ['/sitemap.xml', '/robots.txt', '/llms.txt', '/llms-full.txt', '/rss.xml']) {
    const r = await fetch(`${BASE_URL}${staticFile}`);
    assert(r.status === 200, `Expected 200 on ${staticFile}, got ${r.status}`);
    const body = await r.text();
    assert(!/\/69admin/i.test(body), `Public file ${staticFile} leaked /69admin`);
    if (staticFile === '/rss.xml') {
      assert(body.includes('<rss'), 'Expected valid <rss root element in /rss.xml');
      const itemCount = (body.match(/<item>/g) || []).length;
      assert(itemCount >= 12, `Expected at least 12 <item> entries in /rss.xml, got ${itemCount}`);
    }
  }

  // Task 2.22 HTTP Security Header & Server Input/SSRF Boundary Verification
  const homeSecRes = await fetch(`${BASE_URL}/`);
  assert(
    homeSecRes.headers.get('x-powered-by') === null,
    `Expected X-Powered-By header disabled, got ${homeSecRes.headers.get('x-powered-by')}`
  );
  assert(
    homeSecRes.headers.get('x-content-type-options') === 'nosniff',
    `Missing X-Content-Type-Options: nosniff header`
  );
  assert(
    homeSecRes.headers.get('referrer-policy') === 'strict-origin-when-cross-origin',
    `Missing Referrer-Policy: strict-origin-when-cross-origin header`
  );
  assert(
    (homeSecRes.headers.get('permissions-policy') || '').includes('camera=()'),
    `Missing Permissions-Policy header`
  );
  const cspHeader = homeSecRes.headers.get('content-security-policy') || '';
  assert(
    cspHeader.includes("default-src 'self'") && cspHeader.includes("script-src 'self'"),
    `Missing or incomplete production Content-Security-Policy: "${cspHeader}"`
  );
  assert(
    !cspHeader.includes('frame-ancestors') && homeSecRes.headers.get('x-frame-options') === null,
    'Preview iframe embedding must remain unblocked (no X-Frame-Options or frame-ancestors restriction)'
  );

  const malformedUriRes = await fetch(`${BASE_URL}/%c0%af`, { redirect: 'manual' });
  assert(malformedUriRes.status === 400, `Expected HTTP 400 for malformed URI, got ${malformedUriRes.status}`);

  const badJsonRes = await fetch(`${BASE_URL}/api/contact`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{bad-json',
  });
  assert(badJsonRes.status === 400, `Expected HTTP 400 for malformed JSON body, got ${badJsonRes.status}`);
  const badJsonText = await badJsonRes.text();
  assert(!/SyntaxError|at\s+\//i.test(badJsonText), 'Malformed JSON response leaked internal error stack');

  const badUrlContactRes = await fetch(`${BASE_URL}/api/contact`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'QA Audit',
      email: 'qa@example.com',
      websiteUrl: 'javascript:alert(1)',
      message: 'Verification test.',
    }),
  });
  assert(
    badUrlContactRes.status === 400,
    `Expected HTTP 400 for invalid URL scheme in /api/contact, got ${badUrlContactRes.status}`
  );

  const ssrfDiagnoseRes = await fetch(`${BASE_URL}/api/diagnose?domain=127.0.0.1`);
  assert(ssrfDiagnoseRes.status === 400, `Expected SSRF loopback block on /api/diagnose, got ${ssrfDiagnoseRes.status}`);

  const ssrfWaybackRes = await fetch(
    `${BASE_URL}/api/wayback-extract?url=${encodeURIComponent('http://169.254.169.254/latest/meta-data/')}`
  );
  assert(ssrfWaybackRes.status === 400, `Expected SSRF metadata block on /api/wayback-extract, got ${ssrfWaybackRes.status}`);

  const unauthAuditRes = await fetch(`${BASE_URL}/api/admin/cwv-seo-audit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url: 'https://wpcarepoint.co.uk/', strategy: 'mobile' }),
  });
  assert(
    unauthAuditRes.status === 401,
    `Expected HTTP 401 on unauthenticated POST /api/admin/cwv-seo-audit, got ${unauthAuditRes.status}`
  );

  const forgedAuditRes = await fetch(`${BASE_URL}/api/admin/cwv-seo-audit`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Bearer forged-qa-token',
    },
    body: JSON.stringify({ url: 'http://127.0.0.1/', strategy: 'mobile' }),
  });
  assert(
    forgedAuditRes.status === 401,
    `Expected HTTP 401 on invalid bearer token POST /api/admin/cwv-seo-audit, got ${forgedAuditRes.status}`
  );

  const gscLocalRes = await fetch(`${BASE_URL}/googlee26c6675c81dcfd5.html`, { redirect: 'manual' });
  assert(gscLocalRes.status === 404, `Expected HTTP 404 for /googlee26c6675c81dcfd5.html on localhost, got ${gscLocalRes.status}`);

  const gscPreviewRes = await fetch(`${BASE_URL}/googlee26c6675c81dcfd5.html`, {
    redirect: 'manual',
    headers: { 'X-Forwarded-Host': 'ais-dev-preview.run.app' },
  });
  assert(gscPreviewRes.status === 404, `Expected HTTP 404 for /googlee26c6675c81dcfd5.html on preview host, got ${gscPreviewRes.status}`);

  const gscWwwRes = await fetch(`${BASE_URL}/googlee26c6675c81dcfd5.html`, {
    redirect: 'manual',
    headers: { 'X-Forwarded-Host': 'www.wpcarepoint.co.uk' },
  });
  assert(gscWwwRes.status === 404, `Expected HTTP 404 for /googlee26c6675c81dcfd5.html on www host, got ${gscWwwRes.status}`);

  const gscLiveRes = await fetch(`${BASE_URL}/googlee26c6675c81dcfd5.html`, {
    redirect: 'manual',
    headers: { 'X-Forwarded-Host': 'wpcarepoint.co.uk' },
  });
  assert(gscLiveRes.status === 200, `Expected HTTP 200 for /googlee26c6675c81dcfd5.html on wpcarepoint.co.uk, got ${gscLiveRes.status}`);
  const gscLiveBody = (await gscLiveRes.text()).trim();
  assert(
    gscLiveBody === 'google-site-verification: googlee26c6675c81dcfd5.html',
    `Unexpected GSC verification response body: "${gscLiveBody}"`
  );
}

async function runPlaywrightChecks() {
  const browser = await chromium.launch({
    executablePath:
      '/ms-playwright/chromium_headless_shell-1247/chrome-headless-shell-linux64/chrome-headless-shell',
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });

  try {
    // 1. Matrix check: 30 routes x 9 viewports (270 pairs)
    for (const vp of VIEWPORTS) {
      const context = await browser.newContext({ viewport: vp });
      const page = await context.newPage();

      const consoleErrors = [];
      const pageErrors = [];
      const failedRequests = [];

      page.on('console', (msg) => {
        if (msg.type() === 'error') {
          consoleErrors.push(msg.text());
        }
      });
      page.on('pageerror', (err) => pageErrors.push(err.message));
      page.on('response', (res) => {
        if (res.status() >= 400 && res.url().startsWith(BASE_URL)) {
          failedRequests.push(`${res.status()} ${res.url()}`);
        }
      });

      for (const route of APPROVED_ROUTES) {
        await page.goto(`${BASE_URL}${route}`, { waitUntil: 'load' });
        await page.waitForSelector('#main-content h1');
        await page.waitForSelector('#main-content img');
        const audit = await page.evaluate(() => {
          const overflow = document.documentElement.scrollWidth > window.innerWidth + 1;
          const mainImgs = [...document.querySelectorAll('#main-content img')];
          const brokenImages = [...document.querySelectorAll('img')]
            .filter((img) => img.complete && img.naturalWidth === 0)
            .map((img) => img.getAttribute('src'));
          const missingDimOrAltImgs = mainImgs
            .filter((img) => {
              const w = Number(img.getAttribute('width') || '0');
              const h = Number(img.getAttribute('height') || '0');
              const alt = (img.getAttribute('alt') || '').trim();
              return w <= 0 || h <= 0 || alt.length < 20;
            })
            .map((img) => img.getAttribute('src'));
          const h1Text = document.querySelector('h1')?.textContent?.trim() || '';
          const canonical = document.querySelector('link[rel="canonical"]')?.getAttribute('href') || '';
          const robots = document.querySelector('meta[name="robots"]')?.getAttribute('content') || '';
          const ogImage = document.querySelector('meta[property="og:image"]')?.getAttribute('content') || '';
          const ogImageAlt = document.querySelector('meta[property="og:image:alt"]')?.getAttribute('content') || '';
          const twitterImage = document.querySelector('meta[name="twitter:image"]')?.getAttribute('content') || '';
          const jsonLdNodes = [...document.querySelectorAll('script[type="application/ld+json"]')];
          let hasImageObject = false;
          try {
            const parsed = JSON.parse(jsonLdNodes[0]?.textContent || '{}');
            const graph = Array.isArray(parsed['@graph']) ? parsed['@graph'] : [];
            hasImageObject = graph.some((n) => n?.['@type'] === 'ImageObject' && Boolean(n?.contentUrl));
          } catch {
            hasImageObject = false;
          }
          const internalLinks = [...document.querySelectorAll('a[href^="/"]')]
            .map((a) => a.getAttribute('href') || '')
            .filter((href) => !href.startsWith('//'));
          return {
            overflow,
            mainImgCount: mainImgs.length,
            brokenImages,
            missingDimOrAltImgs,
            h1Text,
            canonical,
            robots,
            ogImage,
            ogImageAlt,
            twitterImage,
            hasImageObject,
            jsonLdCount: jsonLdNodes.length,
            internalLinks,
          };
        });

        assert(!audit.overflow, `Horizontal overflow at ${route} (${vp.width}px)`);
        assert(audit.mainImgCount >= 1, `Expected >= 1 rendered image inside #main-content at ${route} (${vp.width}px)`);
        assert(
          audit.brokenImages.length === 0,
          `Broken images at ${route} (${vp.width}px): ${audit.brokenImages.join(', ')}`
        );
        assert(
          audit.missingDimOrAltImgs.length === 0,
          `Images missing intrinsic dimensions or descriptive alt (>=20 chars) at ${route} (${vp.width}px): ${audit.missingDimOrAltImgs.join(', ')}`
        );
        assert(audit.h1Text.length > 0, `Missing H1 at ${route} (${vp.width}px)`);
        assert(
          audit.canonical === `https://wpcarepoint.co.uk${route}`,
          `Canonical mismatch at ${route} (${vp.width}px): ${audit.canonical}`
        );
        assert(
          audit.robots.includes('index') && audit.robots.includes('follow'),
          `Robots mismatch at ${route} (${vp.width}px): ${audit.robots}`
        );
        assert(
          audit.ogImage.startsWith('https://wpcarepoint.co.uk/src/assets/images/') &&
            audit.twitterImage === audit.ogImage &&
            audit.ogImageAlt.length >= 20,
          `Missing or invalid og:image/twitter:image meta at ${route} (${vp.width}px): ogImage=${audit.ogImage}`
        );
        assert(audit.jsonLdCount === 1 && audit.hasImageObject, `Expected 1 JSON-LD tag with ImageObject at ${route}, got count=${audit.jsonLdCount}, hasImageObject=${audit.hasImageObject}`);

        const bodyCheck = await page.evaluate(() => {
          const text = document.body?.innerText || '';
          const unverifiedClaims = /\b300\+\b|\b5\.0\/5\b|\b4\.9\/5\b|\b2019\b/i.test(text);
          const unloadedVisibleImgs = [...document.querySelectorAll('img')]
            .filter((img) => {
              const rect = img.getBoundingClientRect();
              return rect.top < window.innerHeight && (!img.complete || img.naturalWidth === 0);
            })
            .map((img) => img.getAttribute('src'));
          return { unverifiedClaims, unloadedVisibleImgs };
        });
        assert(
          !bodyCheck.unverifiedClaims,
          `Unverified or disallowed numeric/date claim detected at ${route} (${vp.width}px)`
        );
        assert(
          bodyCheck.unloadedVisibleImgs.length === 0,
          `Unloaded above-the-fold image at ${route} (${vp.width}px): ${bodyCheck.unloadedVisibleImgs.join(', ')}`
        );

        const approvedSet = new Set(APPROVED_ROUTES);
        const approvedStaticLinks = new Set([
          '/rss.xml',
          '/sitemap.xml',
          '/robots.txt',
          '/llms.txt',
          '/llms-full.txt',
        ]);
        for (const href of audit.internalLinks) {
          const clean = href.split('#')[0].split('?')[0] || '/';
          if (approvedStaticLinks.has(clean)) continue;
          const normalized = clean === '/' ? '/' : clean.endsWith('/') ? clean : `${clean}/`;
          assert(
            approvedSet.has(normalized),
            `Unexpected internal link "${href}" on ${route} (${vp.width}px)`
          );
        }
      }

      assert(
        consoleErrors.length === 0,
        `Console errors at ${vp.width}px: ${consoleErrors.join(' | ')}`
      );
      assert(
        pageErrors.length === 0,
        `Page errors at ${vp.width}px: ${pageErrors.join(' | ')}`
      );
      assert(
        failedRequests.length === 0,
        `Failed network requests at ${vp.width}px: ${failedRequests.join(' | ')}`
      );
      await context.close();
    }

    // 2. 404 Page, Round-Trip SPA Canonical Restoration & Interactive Navigation Checks
    const interactiveCtx = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      reducedMotion: 'reduce',
    });
    const page = await interactiveCtx.newPage();

    // Verify official Fiverr proof links on /, /about/, and /services/ with safe rel attributes
    for (const proofRoute of ['/', '/about/', '/services/']) {
      await page.goto(`${BASE_URL}${proofRoute}`, { waitUntil: 'load' });
      const proofLinks = await page.evaluate(() => {
        const anchors = [...document.querySelectorAll('a[href*="fiverr.com"]')];
        return anchors.map((a) => ({
          href: a.getAttribute('href') || '',
          target: a.getAttribute('target') || '',
          rel: a.getAttribute('rel') || '',
        }));
      });
      const hasProfile = proofLinks.some((l) => l.href === 'https://www.fiverr.com/hdhiren');
      const hasPortfolio = proofLinks.some(
        (l) => l.href === 'https://www.fiverr.com/users/hdhiren/portfolio'
      );
      assert(hasProfile, `Missing official Fiverr profile link on ${proofRoute}`);
      assert(hasPortfolio, `Missing official Fiverr portfolio link on ${proofRoute}`);
      for (const l of proofLinks) {
        assert(
          l.target === '_blank' && l.rel.includes('noopener') && l.rel.includes('noreferrer'),
          `Unsafe Fiverr link attributes on ${proofRoute}: ${JSON.stringify(l)}`
        );
      }
    }

    // Measure CLS and keyboard Tab traversal on /
    await page.addInitScript(() => {
      window.__wpcCls = 0;
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (!entry.hadRecentInput) {
            window.__wpcCls += entry.value;
          }
        }
      }).observe({ type: 'layout-shift', buffered: true });
    });
    await page.goto(`${BASE_URL}/`, { waitUntil: 'load' });
    await page.waitForSelector('#main-content h1');
    await page.waitForTimeout(300);
    const clsScore = await page.evaluate(() => window.__wpcCls || 0);
    assert(clsScore < 0.05, `Elevated layout shift detected on /: CLS=${clsScore}`);

    await page.keyboard.press('Tab');
    const firstFocused = await page.evaluate(() => ({
      tag: document.activeElement?.tagName || '',
      href: document.activeElement?.getAttribute('href') || '',
    }));
    assert(
      firstFocused.tag === 'A' && firstFocused.href === '#main-content',
      `Expected first keyboard Tab to focus Skip to main content link, got ${JSON.stringify(firstFocused)}`
    );

    const notFoundResp = await page.goto(`${BASE_URL}/non-existent-route-qa/`, {
      waitUntil: 'load',
    });
    assert(notFoundResp?.status() === 404, `Expected 404 status in browser, got ${notFoundResp?.status()}`);
    await page.waitForSelector('#main-content h1');
    const notFoundAudit = await page.evaluate(() => ({
      h1: document.querySelector('h1')?.textContent?.trim() || '',
      robots: document.querySelector('meta[name="robots"]')?.getAttribute('content') || '',
      canonical: document.querySelector('link[rel="canonical"]'),
      hreflang: document.querySelectorAll('link[rel="alternate"][hreflang]').length,
      ogUrl: document.querySelector('meta[property="og:url"]'),
      ogImage: document.querySelector('meta[property="og:image"]'),
    }));
    assert(
      notFoundAudit.h1 === 'The page you requested could not be found.',
      `Unexpected 404 H1: ${notFoundAudit.h1}`
    );
    assert(notFoundAudit.robots === 'noindex, nofollow', `Unexpected 404 robots: ${notFoundAudit.robots}`);
    assert(notFoundAudit.canonical === null, '404 DOM must not contain link[rel="canonical"]');
    assert(notFoundAudit.hreflang === 0, '404 DOM must not contain hreflang links');
    assert(notFoundAudit.ogUrl === null, '404 DOM must not contain og:url meta');
    assert(notFoundAudit.ogImage === null, '404 DOM must not contain og:image meta');

    // Click Return to Homepage from 404 and confirm canonical + index, follow are cleanly restored
    await page.getByRole('button', { name: /Return to Homepage/i }).click();
    await page.waitForFunction(
      () => document.querySelector('link[rel="canonical"]')?.getAttribute('href') === 'https://wpcarepoint.co.uk/'
    );
    const homeRobots = await page.evaluate(() =>
      document.querySelector('meta[name="robots"]')?.getAttribute('content')
    );
    assert(homeRobots?.includes('index, follow'), `Expected restored index, follow on home, got ${homeRobots}`);

    // Navigate via Services Hub and test FAQ accordion ARIA controls + region + Contact page email-only lock
    await page.goto(`${BASE_URL}/services/`, { waitUntil: 'load' });
    await page.waitForSelector('#main-content button[aria-expanded]');
    const faqButton = page.locator('#main-content button[aria-expanded]').first();
    const faqControlsId = await faqButton.getAttribute('aria-controls');
    const faqButtonId = await faqButton.getAttribute('id');
    assert(Boolean(faqControlsId && faqButtonId), 'FAQ accordion trigger missing id or aria-controls');
    const controlledRegion = page.locator(`#${faqControlsId}`);
    assert(
      (await controlledRegion.getAttribute('role')) === 'region' &&
        (await controlledRegion.getAttribute('aria-labelledby')) === faqButtonId,
      'FAQ controlled panel missing role="region" or matching aria-labelledby'
    );
    const initialExpanded = await faqButton.getAttribute('aria-expanded');
    await faqButton.click();
    const nextExpanded = await faqButton.getAttribute('aria-expanded');
    assert(initialExpanded !== nextExpanded, 'FAQ accordion failed to toggle aria-expanded');

    // Verify process stages use semantic <button aria-pressed> rather than non-interactive <li tabindex>
    for (const processRoute of ['/', '/services/', '/about/', '/contact/']) {
      await page.goto(`${BASE_URL}${processRoute}`, { waitUntil: 'load' });
      await page.waitForSelector('ol li button[aria-pressed]');
      const processCheck = await page.evaluate(() => ({
        liTabindex: document.querySelectorAll('li[tabindex]').length,
        pressedButtons: document.querySelectorAll('ol li button[aria-pressed]').length,
      }));
      assert(processCheck.liTabindex === 0, `Found non-semantic li[tabindex] on ${processRoute}`);
      assert(processCheck.pressedButtons >= 3, `Expected semantic process stage buttons on ${processRoute}, found ${processCheck.pressedButtons}`);
    }

    await page.goto(`${BASE_URL}/contact/`, { waitUntil: 'load' });
    await page.waitForSelector('#main-content h1');
    const formCount = await page.locator('form').count();
    assert(formCount === 0, `Expected 0 <form> elements on /contact/, found ${formCount}`);

    // Verify /site-map/ represents all 31 approved routes cleanly and excludes gated legal links
    await page.goto(`${BASE_URL}/site-map/`, { waitUntil: 'load' });
    await page.waitForSelector('#main-content a[href="/"]');
    const siteMapHrefs = await page.evaluate(() =>
      [...document.querySelectorAll('#main-content a[href^="/"]')]
        .map((a) => a.getAttribute('href') || '')
        .map((href) => {
          const clean = href.split('#')[0].split('?')[0] || '/';
          return clean === '/' ? '/' : clean.endsWith('/') ? clean : `${clean}/`;
        })
    );
    const siteMapHrefSet = new Set(siteMapHrefs);
    for (const approvedRoute of APPROVED_ROUTES) {
      assert(
        siteMapHrefSet.has(approvedRoute),
        `/site-map/ is missing required canonical link to ${approvedRoute}`
      );
    }
    for (const forbidden of ['/privacy-policy/', '/cookie-policy/', '/terms-and-conditions/']) {
      assert(
        !siteMapHrefSet.has(forbidden),
        `/site-map/ must NOT link to excluded route ${forbidden}`
      );
    }

    // 3. Task 2.17 Motion, Mid-Scroll Visibility, Header Scroll, Mega-Menu, Back-to-Top, CLS & Reduced-Motion Checks
    const motionCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const motionPage = await motionCtx.newPage();

    await motionPage.addInitScript(() => {
      window.__wpcCls = 0;
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (!entry.hadRecentInput) {
            window.__wpcCls += entry.value;
          }
        }
      }).observe({ type: 'layout-shift', buffered: true });
    });

    for (const clsRoute of ['/', '/services/', '/about/', '/contact/']) {
      await motionPage.goto(`${BASE_URL}${clsRoute}`, { waitUntil: 'load' });
      await motionPage.waitForSelector('#main-content h1');
      // H1 must be immediately visible without opacity trap
      const h1Opacity = await motionPage.evaluate(() => {
        const h1 = document.querySelector('#main-content h1');
        return h1 ? parseFloat(getComputedStyle(h1).opacity) : 0;
      });
      assert(h1Opacity >= 0.99, `H1 opacity not immediately 1 on ${clsRoute}: ${h1Opacity}`);

      // Verify ScrollReveal never nests inside .wpc-reveal or another ScrollReveal
      const nestedReveals = await motionPage.evaluate(() =>
        document.querySelectorAll(
          '.wpc-reveal .wpc-scroll-reveal, .wpc-scroll-reveal .wpc-reveal, .wpc-scroll-reveal .wpc-scroll-reveal'
        ).length
      );
      assert(nestedReveals === 0, `Detected nested reveal wrappers on ${clsRoute}: ${nestedReveals}`);

      await motionPage.waitForLoadState('networkidle');
      await motionPage.evaluate(() => window.scrollTo({ top: 1800, behavior: 'instant' }));
      await motionPage.waitForTimeout(1000);
      const hiddenVisibleBlocks = await motionPage.evaluate(() => {
        const blocks = [...document.querySelectorAll('.wpc-reveal, .wpc-scroll-reveal, .wpc-stagger-child')];
        return blocks
          .filter((el) => {
            const rect = el.getBoundingClientRect();
            return rect.top <= window.innerHeight && parseFloat(getComputedStyle(el).opacity) < 0.99;
          })
          .map((el) => el.className);
      });
      assert(
        hiddenVisibleBlocks.length === 0,
        `Scroll reveal stuck below opacity 1 on ${clsRoute}: ${hiddenVisibleBlocks.join(', ')}`
      );

      const routeCls = await motionPage.evaluate(() => window.__wpcCls || 0);
      assert(routeCls < 0.05, `Elevated CLS (${routeCls}) on ${clsRoute} with motion enabled`);
    }

    // Header scroll elevation + AuroraTextEffect + TextScrollMarquee verification + mega-menu Escape + Back to top
    await motionPage.goto(`${BASE_URL}/`, { waitUntil: 'load' });
    const homeComponentAudit = await motionPage.evaluate(() => {
      const h1 = document.querySelector('#main-content h1');
      const auroraText = document.querySelector('.wpc-aurora-text');
      const marqueeBands = document.querySelectorAll('.wpc-text-marquee-band');
      const servicesEl = document.querySelector('#services-overview');
      const marqueeEl = marqueeBands[0];
      const processEl = document.querySelector('#our-process');
      const marqueeTrack = document.querySelector('.wpc-text-marquee-track');
      const auroraStyle = auroraText ? getComputedStyle(auroraText) : null;
      return {
        h1Text: h1?.textContent?.replace(/\s+/g, ' ').trim() || '',
        auroraText: auroraText?.textContent?.trim() || '',
        auroraVisible: auroraText
          ? auroraText.getBoundingClientRect().width > 0 && parseFloat(auroraStyle?.opacity || '0') >= 0.99
          : false,
        auroraBlur: auroraStyle?.filter || 'none',
        marqueeCount: marqueeBands.length,
        marqueeTabIndex: marqueeTrack?.getAttribute('tabindex') || '',
        servicesTop: servicesEl?.getBoundingClientRect().top ?? 0,
        marqueeTop: marqueeEl?.getBoundingClientRect().top ?? 0,
        processTop: processEl?.getBoundingClientRect().top ?? 0,
        marqueeText: document.querySelector('.wpc-text-marquee-primary')?.textContent || '',
      };
    });
    assert(
      homeComponentAudit.h1Text === 'Websites, WooCommerce & AI engineered for UK businesses.',
      `Unexpected Hero H1 intact string: "${homeComponentAudit.h1Text}"`
    );
    assert(homeComponentAudit.auroraText === 'UK businesses.', `Unexpected Aurora text: "${homeComponentAudit.auroraText}"`);
    assert(homeComponentAudit.auroraVisible, 'AuroraTextEffect is not visible at opacity 1');
    assert(homeComponentAudit.auroraBlur === 'none', `Aurora text should stay crisp (filter: none), got ${homeComponentAudit.auroraBlur}`);
    assert(homeComponentAudit.marqueeCount === 1, `Expected single homepage marquee, got ${homeComponentAudit.marqueeCount}`);
    assert(homeComponentAudit.marqueeTabIndex === '0', `Marquee track must be keyboard focusable`);
    assert(
      homeComponentAudit.marqueeTop > homeComponentAudit.servicesTop &&
        homeComponentAudit.marqueeTop < homeComponentAudit.processTop,
      `Expected TextScrollMarquee between Services and Process (${homeComponentAudit.servicesTop} < ${homeComponentAudit.marqueeTop} < ${homeComponentAudit.processTop})`
    );
    for (const label of ['WordPress Design', 'WooCommerce', 'Website Redesign', 'Website Care', 'SEO & Performance']) {
      assert(homeComponentAudit.marqueeText.includes(label), `Marquee missing "${label}"`);
    }

    const initialScrolled = await motionPage.locator('.wpc-header-rail').getAttribute('data-scrolled');
    assert(initialScrolled === 'false', `Expected data-scrolled="false" at y=0, got ${initialScrolled}`);
    await motionPage.evaluate(() => window.scrollTo({ top: 240, behavior: 'instant' }));
    await motionPage.waitForTimeout(150);
    const afterScrolled = await motionPage.locator('.wpc-header-rail').getAttribute('data-scrolled');
    assert(afterScrolled === 'true', `Expected data-scrolled="true" after scroll, got ${afterScrolled}`);

    const servicesTrigger = motionPage.getByRole('button', { name: /Toggle Services menu/i });
    const servicesControls = await servicesTrigger.getAttribute('aria-controls');
    assert(servicesControls === 'desktop-services-menu', `Expected aria-controls="desktop-services-menu", got ${servicesControls}`);
    await servicesTrigger.click();
    const dropdownOpen = await motionPage.locator('#desktop-services-menu').getAttribute('data-open');
    assert(dropdownOpen === 'true', `Expected mega-menu data-open="true" after click`);
    await motionPage.keyboard.press('Escape');
    const dropdownClosed = await motionPage.locator('#desktop-services-menu').getAttribute('data-open');
    assert(dropdownClosed === 'false', `Expected mega-menu data-open="false" after Escape`);
    const focusedAfterEsc = await motionPage.evaluate(() => document.activeElement?.getAttribute('aria-controls'));
    assert(focusedAfterEsc === 'desktop-services-menu', 'Escape from mega-menu did not restore focus to trigger');

    // Scroll to footer and click Back to top
    await motionPage.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }));
    await motionPage.waitForTimeout(200);
    await motionPage.getByRole('button', { name: /Back to top/i }).click();
    await motionPage.waitForFunction(() => window.scrollY < 40, undefined, { timeout: 3000 });

    // Direct load at lower hashes (#our-process and #faq) must reveal ScrollReveal + .wpc-reveal
    await motionPage.goto(`${BASE_URL}/#our-process`, { waitUntil: 'load' });
    await motionPage.waitForFunction(
      () => {
        const sr = document.querySelector('#our-process .wpc-scroll-reveal');
        return Boolean(sr && parseFloat(getComputedStyle(sr).opacity) >= 0.99);
      },
      undefined,
      { timeout: 3000 }
    );

    await motionPage.goto(`${BASE_URL}/services/website-development/`, { waitUntil: 'load' });
    await motionPage.waitForLoadState('networkidle');
    await motionPage.evaluate(() => window.scrollTo({ top: 1400, behavior: 'instant' }));
    await motionPage.waitForFunction(
      () =>
        [...document.querySelectorAll('.wpc-scroll-reveal')].every((el) => {
          const rect = el.getBoundingClientRect();
          return rect.top > window.innerHeight || parseFloat(getComputedStyle(el).opacity) >= 0.99;
        }),
      undefined,
      { timeout: 3000 }
    );

    await motionPage.goto(`${BASE_URL}/#faq`, { waitUntil: 'load' });
    await motionPage.waitForFunction(
      () => {
        const faqReveal = document.querySelector('#faq .wpc-reveal');
        return !faqReveal || parseFloat(getComputedStyle(faqReveal).opacity) >= 0.99;
      },
      undefined,
      { timeout: 3000 }
    );
    await motionCtx.close();

    // Reduced-motion verification: Aurora, ScrollReveal, TextScrollMarquee & ambient loops
    const reducedCtx = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      reducedMotion: 'reduce',
    });
    const reducedPage = await reducedCtx.newPage();
    await reducedPage.goto(`${BASE_URL}/`, { waitUntil: 'load' });
    const reducedCheck = await reducedPage.evaluate(() => {
      const floatEl = document.querySelector('.wpc-float-ambient');
      const floatAnim = floatEl ? getComputedStyle(floatEl).animationName : 'none';
      const auroraEl = document.querySelector('.wpc-aurora-text');
      const auroraAnim = auroraEl ? getComputedStyle(auroraEl).animationName : 'none';
      const auroraColor = auroraEl ? getComputedStyle(auroraEl).color : '';
      const marqueeEl = document.querySelector('.wpc-text-marquee-track');
      const marqueeAnim = marqueeEl ? getComputedStyle(marqueeEl).animationName : 'none';
      const marqueeCloneEl = document.querySelector('.wpc-text-marquee-clone');
      const marqueeCloneDisplay = marqueeCloneEl ? getComputedStyle(marqueeCloneEl).display : 'none';
      const revealsOpaque = [...document.querySelectorAll('.wpc-reveal, .wpc-scroll-reveal')].every(
        (el) => parseFloat(getComputedStyle(el).opacity) >= 0.99
      );
      return {
        floatAnim,
        auroraAnim,
        auroraColor,
        marqueeAnim,
        marqueeCloneDisplay,
        revealsOpaque,
      };
    });
    assert(
      reducedCheck.floatAnim === 'none',
      `Expected wpc-float-ambient animationName=none under reduced-motion, got ${reducedCheck.floatAnim}`
    );
    assert(
      reducedCheck.auroraAnim === 'none',
      `Expected wpc-aurora-text animationName=none under reduced-motion, got ${reducedCheck.auroraAnim}`
    );
    assert(
      reducedCheck.marqueeAnim === 'none' && reducedCheck.marqueeCloneDisplay === 'none',
      `Expected TextScrollMarquee stopped and clone hidden under reduced-motion, got ${JSON.stringify(reducedCheck)}`
    );
    assert(reducedCheck.revealsOpaque, 'Expected all .wpc-reveal and .wpc-scroll-reveal elements at opacity 1 under reduced-motion');
    await reducedCtx.close();

    // Reduced-motion verification for mobile drawer & Services submenu (375x812)
    const reducedMobileCtx = await browser.newContext({
      viewport: { width: 375, height: 812 },
      reducedMotion: 'reduce',
    });
    const reducedMobilePage = await reducedMobileCtx.newPage();
    await reducedMobilePage.goto(`${BASE_URL}/`, { waitUntil: 'load' });
    await reducedMobilePage.getByRole('button', { name: /Open navigation menu/i }).click();
    await reducedMobilePage.locator('#mobile-navigation-drawer').waitFor({ state: 'visible' });
    const mobileSubBtnReduced = reducedMobilePage.locator('button[aria-controls="mobile-services-submenu"]');
    await mobileSubBtnReduced.click();
    await reducedMobilePage.locator('#mobile-services-submenu a[href="/services/"]').waitFor({ state: 'visible' });
    const reducedDrawerMotion = await reducedMobilePage.evaluate(() => {
      const drawer = document.querySelector('#mobile-navigation-drawer');
      const item = document.querySelector('.wpc-drawer-item');
      const submenu = document.querySelector('#mobile-services-submenu');
      const submenuInner = document.querySelector('.wpc-mobile-submenu-inner');
      const isZeroDur = (dur) => {
        if (!dur || dur === '0s') return true;
        const ms = dur.endsWith('ms') ? parseFloat(dur) : parseFloat(dur) * 1000;
        return ms <= 1;
      };
      return {
        drawerAnim: drawer ? getComputedStyle(drawer).animationName : 'missing',
        itemAnim: item ? getComputedStyle(item).animationName : 'missing',
        submenuZeroTransition: submenu ? isZeroDur(getComputedStyle(submenu).transitionDuration) : false,
        submenuInnerZeroTransition: submenuInner
          ? isZeroDur(getComputedStyle(submenuInner).transitionDuration)
          : false,
      };
    });
    assert(
      reducedDrawerMotion.drawerAnim === 'none' &&
        reducedDrawerMotion.itemAnim === 'none' &&
        reducedDrawerMotion.submenuZeroTransition &&
        reducedDrawerMotion.submenuInnerZeroTransition,
      `Expected mobile drawer & submenu animations/transitions disabled under reduced-motion, got ${JSON.stringify(reducedDrawerMotion)}`
    );
    await reducedMobileCtx.close();

    // Mobile navigation, collapsible Services submenu, focus management, backdrop close, 320x640 fit & route nav
    const mobileCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const mobilePage = await mobileCtx.newPage();
    await mobilePage.goto(`${BASE_URL}/`, { waitUntil: 'load' });
    const mobileAmbient = await mobilePage.evaluate(() => {
      const floatEl = document.querySelector('.wpc-float-ambient');
      const ctaEl = document.querySelector('.wpc-cta-ambient');
      const marqueeTrack = document.querySelector('.wpc-text-marquee-track');
      return {
        floatDisplay: floatEl ? getComputedStyle(floatEl).display : 'none',
        ctaDisplay: ctaEl ? getComputedStyle(ctaEl).display : 'none',
        marqueeAnim: marqueeTrack ? getComputedStyle(marqueeTrack).animationName : 'none',
      };
    });
    assert(
      mobileAmbient.floatDisplay === 'none' &&
        mobileAmbient.ctaDisplay === 'none' &&
        mobileAmbient.marqueeAnim === 'none',
      `Expected ambient loops & continuous marquee disabled on mobile 390px, got ${JSON.stringify(mobileAmbient)}`
    );

    const mainTopBeforeOpen = await mobilePage.evaluate(
      () => document.querySelector('#main-content')?.getBoundingClientRect().top ?? 0
    );
    const mobileTrigger = mobilePage.locator('button[aria-controls="mobile-navigation-drawer"]');
    assert(
      (await mobileTrigger.getAttribute('aria-expanded')) === 'false',
      'Expected mobile menu trigger aria-expanded="false" initially'
    );
    await mobileTrigger.click();
    assert(
      (await mobileTrigger.getAttribute('aria-expanded')) === 'true',
      'Expected mobile menu trigger aria-expanded="true" after open'
    );
    await mobilePage.locator('nav[aria-label="Mobile Navigation"] a[href="/"]').waitFor({ state: 'visible' });
    await mobilePage.getByRole('link', { name: /About/i }).first().waitFor({ state: 'visible' });

    // Confirm overlay drawer causes zero main-content shift and isolates background via inert + aria-hidden
    const openStateAudit = await mobilePage.evaluate(() => {
      const main = document.querySelector('#main-content');
      const footerWrap = main?.nextElementSibling;
      const activeHref = document.activeElement?.getAttribute('href') || '';
      const activeInsideDrawer = Boolean(
        document.querySelector('#mobile-navigation-drawer')?.contains(document.activeElement)
      );
      return {
        mainTopAfter: main?.getBoundingClientRect().top ?? 0,
        mainInert: Boolean(main?.hasAttribute('inert')),
        mainHidden: main?.getAttribute('aria-hidden') === 'true',
        footerInert: Boolean(footerWrap?.hasAttribute('inert')),
        footerHidden: footerWrap?.getAttribute('aria-hidden') === 'true',
        activeHref,
        activeInsideDrawer,
      };
    });
    assert(
      Math.abs(openStateAudit.mainTopAfter - mainTopBeforeOpen) < 1,
      `Opening mobile drawer shifted #main-content vertically: before=${mainTopBeforeOpen}, after=${openStateAudit.mainTopAfter}`
    );
    assert(
      openStateAudit.mainInert &&
        openStateAudit.mainHidden &&
        openStateAudit.footerInert &&
        openStateAudit.footerHidden,
      `Expected background main & footer isolated with inert/aria-hidden while drawer open: ${JSON.stringify(openStateAudit)}`
    );
    assert(
      openStateAudit.activeInsideDrawer && openStateAudit.activeHref === '/',
      `Expected focus to move predictably into mobile drawer on open, got ${JSON.stringify(openStateAudit)}`
    );

    // Collapsible Services submenu test: collapsed by default, expands & collapses cleanly
    const mobileServicesBtn = mobilePage.locator('button[aria-controls="mobile-services-submenu"]');
    assert(
      (await mobileServicesBtn.getAttribute('aria-expanded')) === 'false',
      'Expected mobile Services submenu collapsed initially'
    );
    assert(
      !(await mobilePage.locator('#mobile-services-submenu a[href="/services/ecommerce-development/"]').isVisible()),
      'Closed mobile Services submenu link must not be visible'
    );
    await mobileServicesBtn.click();
    assert(
      (await mobileServicesBtn.getAttribute('aria-expanded')) === 'true',
      'Expected mobile Services submenu aria-expanded="true" after click'
    );
    await mobilePage
      .locator('#mobile-services-submenu a[href="/services/ecommerce-development/"]')
      .waitFor({ state: 'visible' });
    await mobileServicesBtn.click();
    assert(
      (await mobileServicesBtn.getAttribute('aria-expanded')) === 'false',
      'Expected mobile Services submenu aria-expanded="false" after second click'
    );
    await mobilePage
      .locator('#mobile-services-submenu a[href="/services/ecommerce-development/"]')
      .waitFor({ state: 'hidden', timeout: 1500 });

    // Tab containment check while drawer open
    for (let i = 0; i < 12; i += 1) {
      await mobilePage.keyboard.press('Tab');
      const stillInHeader = await mobilePage.evaluate(() =>
        Boolean(document.querySelector('header .wpc-header-rail')?.contains(document.activeElement))
      );
      assert(stillInHeader, `Keyboard Tab escaped mobile menu header at step ${i + 1}`);
    }

    // Escape closes mobile drawer and restores focus to mobile trigger
    await mobilePage.keyboard.press('Escape');
    assert(
      (await mobileTrigger.getAttribute('aria-expanded')) === 'false',
      'Expected Escape to close mobile menu drawer'
    );
    const mobileFocusAfterEsc = await mobilePage.evaluate(() => ({
      controls: document.activeElement?.getAttribute('aria-controls') || '',
      mainInert: Boolean(document.querySelector('#main-content')?.hasAttribute('inert')),
    }));
    assert(
      mobileFocusAfterEsc.controls === 'mobile-navigation-drawer' && !mobileFocusAfterEsc.mainInert,
      `Escape from mobile menu did not restore focus or clear background inert: ${JSON.stringify(mobileFocusAfterEsc)}`
    );

    // Toggle button close + backdrop/outside click close
    await mobileTrigger.click();
    await mobilePage.locator('#mobile-navigation-drawer').waitFor({ state: 'visible' });
    await mobileTrigger.click();
    assert(
      (await mobileTrigger.getAttribute('aria-expanded')) === 'false',
      'Expected clicking mobile toggle button again to close drawer'
    );

    await mobileTrigger.click();
    await mobilePage.locator('[data-testid="mobile-nav-backdrop"]').waitFor({ state: 'visible' });
    await mobilePage.mouse.click(12, 760);
    assert(
      (await mobileTrigger.getAttribute('aria-expanded')) === 'false',
      'Expected outside backdrop click to close mobile drawer'
    );

    // Navigation from expanded mobile Services submenu -> service page + active highlight verification
    await mobileTrigger.click();
    await mobileServicesBtn.click();
    await mobilePage
      .locator('#mobile-services-submenu a[href="/services/ecommerce-development/"]')
      .click();
    await mobilePage.waitForURL('**/services/ecommerce-development/');
    assert(
      (await mobileTrigger.getAttribute('aria-expanded')) === 'false',
      'Expected mobile drawer to close after navigating via submenu link'
    );
    await mobileTrigger.click();
    assert(
      (await mobileServicesBtn.getAttribute('data-active')) === 'true',
      'Expected Services button active highlight on /services/ecommerce-development/'
    );
    await mobileServicesBtn.click();
    assert(
      (await mobilePage
        .locator('#mobile-services-submenu a[href="/services/ecommerce-development/"]')
        .getAttribute('aria-current')) === 'page',
      'Expected active submenu link aria-current="page" on /services/ecommerce-development/'
    );
    await mobilePage.locator('nav[aria-label="Mobile Navigation"] a[href="/about/"]').click();
    await mobilePage.waitForURL('**/about/');
    assert(
      (await mobileTrigger.getAttribute('aria-expanded')) === 'false',
      'Expected mobile drawer to close after navigating to /about/'
    );
    await mobileCtx.close();

    // Narrow & short mobile drawer containment check (320x640 & 320x420) + resize breakpoint auto-close (1280px)
    const narrowCtx = await browser.newContext({ viewport: { width: 320, height: 640 } });
    const narrowPage = await narrowCtx.newPage();
    await narrowPage.goto(`${BASE_URL}/`, { waitUntil: 'load' });
    const narrowTrigger = narrowPage.locator('button[aria-controls="mobile-navigation-drawer"]');
    await narrowTrigger.click();
    await narrowPage.locator('button[aria-controls="mobile-services-submenu"]').click();
    await narrowPage
      .locator('#mobile-services-submenu a[href="/services/ai-search-optimisation/"]')
      .waitFor({ state: 'visible' });
    await narrowPage.waitForTimeout(320);
    const narrowDrawerMetrics = await narrowPage.evaluate(() => {
      const drawer = document.querySelector('#mobile-navigation-drawer');
      const rect = drawer?.getBoundingClientRect();
      return {
        docOverflow: document.documentElement.scrollWidth > window.innerWidth + 1,
        drawerBottom: rect?.bottom ?? 9999,
        scrollHeight: drawer?.scrollHeight ?? 0,
        clientHeight: drawer?.clientHeight ?? 0,
      };
    });
    assert(
      !narrowDrawerMetrics.docOverflow &&
        narrowDrawerMetrics.drawerBottom <= 640 &&
        narrowDrawerMetrics.scrollHeight >= narrowDrawerMetrics.clientHeight,
      `Mobile drawer overflowed on 320x640: ${JSON.stringify(narrowDrawerMetrics)}`
    );

    // Explicitly verify scroll containment on short landscape/compact screens (320x420)
    await narrowPage.setViewportSize({ width: 320, height: 420 });
    await narrowPage.waitForTimeout(100);
    const shortScreenMetrics = await narrowPage.evaluate(() => {
      const drawer = document.querySelector('#mobile-navigation-drawer');
      const rect = drawer?.getBoundingClientRect();
      return {
        docOverflow: document.documentElement.scrollWidth > window.innerWidth + 1,
        drawerBottom: rect?.bottom ?? 9999,
        scrollHeight: drawer?.scrollHeight ?? 0,
        clientHeight: drawer?.clientHeight ?? 0,
      };
    });
    assert(
      !shortScreenMetrics.docOverflow &&
        shortScreenMetrics.drawerBottom <= 420 &&
        shortScreenMetrics.scrollHeight > shortScreenMetrics.clientHeight,
      `Mobile drawer failed scroll containment on 320x420: ${JSON.stringify(shortScreenMetrics)}`
    );
    const mobileGetInTouch = narrowPage.locator('#mobile-navigation-drawer a[href="/contact/"]');
    await mobileGetInTouch.scrollIntoViewIfNeeded();
    assert(
      await mobileGetInTouch.isVisible(),
      'Expected bottom Get in Touch CTA reachable inside scrollable mobile drawer on short screen'
    );

    await narrowPage.setViewportSize({ width: 1280, height: 800 });
    await narrowPage.waitForTimeout(150);
    const desktopResizeAudit = await narrowPage.evaluate(() => ({
      expanded: document.querySelector('button[aria-controls="mobile-navigation-drawer"]')?.getAttribute('aria-expanded'),
      mainInert: Boolean(document.querySelector('#main-content')?.hasAttribute('inert')),
      desktopNavVisible:
        getComputedStyle(document.querySelector('nav[aria-label="Primary Navigation"]')).display !== 'none',
    }));
    assert(
      desktopResizeAudit.expanded === 'false' &&
        !desktopResizeAudit.mainInert &&
        desktopResizeAudit.desktopNavVisible,
      `Expected mobile drawer auto-close & desktop nav active on resize >=1024px: ${JSON.stringify(desktopResizeAudit)}`
    );
    await narrowCtx.close();

    // 4. Task 2.18/2.19 Route Chunk Isolation, Zero Micro-Chunks & Font Request Checks
    const perfCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const perfPage = await perfCtx.newPage();
    await perfPage.goto(`${BASE_URL}/contact/`, { waitUntil: 'load' });
    await perfPage.locator('nav[aria-label="Primary Navigation"] a[href="/"]').waitFor({ state: 'visible' });
    const contactChunks = await perfPage.evaluate(() =>
      performance
        .getEntriesByType('resource')
        .map((r) => ({ name: r.name.replace(location.origin, ''), size: r.decodedBodySize }))
        .filter((r) => r.name.endsWith('.js'))
    );
    assert(
      contactChunks.some((c) => c.name.includes('ContactPageView')),
      `Expected ContactPageView chunk on /contact/, got ${JSON.stringify(contactChunks)}`
    );
    for (const forbiddenChunk of ['HomePageView', 'AuroraTextEffect', 'TextScrollMarquee', 'ServicesHubView', 'AboutPageView', 'dedicatedServicePagesData', 'supportingServicePagesData']) {
      assert(
        !contactChunks.some((c) => c.name.includes(forbiddenChunk)),
        `Direct /contact/ load unexpectedly fetched ${forbiddenChunk}`
      );
    }
    const contactMarqueeCount = await perfPage.locator('.wpc-text-marquee-band').count();
    assert(contactMarqueeCount === 0, `Unexpected marquee rendered on /contact/`);
    const microChunks = contactChunks.filter((c) => c.size > 0 && c.size < 1000);
    assert(
      microChunks.length === 0,
      `Detected sub-1KB micro-chunk waterfall on /contact/: ${JSON.stringify(microChunks)}`
    );

    const fontAudit = await perfPage.evaluate(async () => {
      await document.fonts.ready;
      const resources = performance.getEntriesByType('resource');
      const externalFontReqs = resources
        .filter((r) => r.name.includes('fonts.googleapis.com') || r.name.includes('fonts.gstatic.com'))
        .map((r) => r.name);
      const localWoff2Reqs = resources
        .filter((r) => r.name.startsWith(location.origin) && r.name.endsWith('.woff2'))
        .map((r) => r.name.replace(location.origin, ''));
      const loadedFamilies = [...document.fonts]
        .filter((f) => f.status === 'loaded')
        .map((f) => f.family.replace(/^"|"$/g, ''));
      return {
        externalFontReqs,
        localWoff2Reqs,
        loadedFamilies: [...new Set(loadedFamilies)],
      };
    });
    assert(
      fontAudit.externalFontReqs.length === 0,
      `Expected 0 external Google Fonts requests, got: ${JSON.stringify(fontAudit.externalFontReqs)}`
    );
    assert(
      fontAudit.localWoff2Reqs.length >= 2 &&
        new Set(fontAudit.localWoff2Reqs).size === fontAudit.localWoff2Reqs.length,
      `Expected clean unique local WOFF2 font requests without duplicates, got: ${JSON.stringify(fontAudit.localWoff2Reqs)}`
    );
    for (const expectedFamily of ['DM Sans', 'Plus Jakarta Sans', 'JetBrains Mono']) {
      assert(
        fontAudit.loadedFamilies.includes(expectedFamily),
        `Expected local font family "${expectedFamily}" loaded, got: ${JSON.stringify(fontAudit.loadedFamilies)}`
      );
    }

    // Confirm on-demand route chunk loads when navigating client-side from /contact/ -> /about/ -> / (Home nav link)
    await perfPage.locator('header a[href="/about/"]').first().click();
    await perfPage.waitForURL('**/about/');
    await perfPage.waitForTimeout(250);
    const afterNavChunks = await perfPage.evaluate(() =>
      performance
        .getEntriesByType('resource')
        .map((r) => r.name.replace(location.origin, ''))
        .filter((n) => n.endsWith('.js'))
    );
    assert(
      afterNavChunks.some((n) => n.includes('AboutPageView')),
      `Expected AboutPageView chunk to load on navigation to /about/`
    );
    await perfPage.locator('nav[aria-label="Primary Navigation"] a[href="/"]').click();
    await perfPage.waitForURL(`${BASE_URL}/`);
    await perfPage.waitForSelector('#main-content h1');
    const nonLiveClarityAudit = await perfPage.evaluate(() => ({
      hasClarityGlobal: typeof window.clarity !== 'undefined',
      clarityScripts: [...document.querySelectorAll('script[src*="clarity.ms"]')].length,
      clarityResourceReqs: performance
        .getEntriesByType('resource')
        .filter((r) => r.name.includes('clarity.ms')).length,
    }));
    assert(
      !nonLiveClarityAudit.hasClarityGlobal &&
        nonLiveClarityAudit.clarityScripts === 0 &&
        nonLiveClarityAudit.clarityResourceReqs === 0,
      `Microsoft Clarity must NEVER initialize on non-wpcarepoint.co.uk hosts: ${JSON.stringify(nonLiveClarityAudit)}`
    );
    await perfCtx.close();

    // 5. Task 2.22 SPA Route-Chunk Failure Resilience Check
    const resilienceCtx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const resiliencePage = await resilienceCtx.newPage();
    await resiliencePage.goto(`${BASE_URL}/`, { waitUntil: 'load' });
    await resiliencePage.route('**/assets/ServicesHubView-*.js', (route) => route.abort('failed'));
    await resiliencePage.locator('header a[href="/services/"]').first().click();
    await resiliencePage.waitForSelector('#wpc-route-load-error-heading', { timeout: 5000 });
    const fallbackState = await resiliencePage.evaluate(() => ({
      heading: document.querySelector('#wpc-route-load-error-heading')?.textContent?.trim() || '',
      hasRetry: Boolean(Array.from(document.querySelectorAll('button')).find((b) => /Retry Loading Page/i.test(b.textContent || ''))),
      hasHome: Boolean(Array.from(document.querySelectorAll('a,button')).find((el) => /Return to Homepage/i.test(el.textContent || ''))),
    }));
    assert(
      fallbackState.heading === 'Unable to load /services/ right now.' && fallbackState.hasRetry && fallbackState.hasHome,
      `Route chunk failure recovery UI incomplete: ${JSON.stringify(fallbackState)}`
    );
    await resilienceCtx.close();

    // 6. Task 2.49 Dedicated /69admin Route, Password-Only Auth Gate, Fail-Closed API & Legacy #admin Compatibility Checks
    // Verify fail-closed server auth on protected admin endpoints before opening browser
    const unauthWorkspaceRes = await fetch(`${BASE_URL}/api/admin/workspace`);
    assert(
      unauthWorkspaceRes.status === 401,
      `Expected HTTP 401 on GET /api/admin/workspace without Bearer token, got ${unauthWorkspaceRes.status}`
    );
    const unauthAuditRes = await fetch(`${BASE_URL}/api/admin/cwv-seo-audit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: 'https://wpcarepoint.co.uk/', strategy: 'mobile' }),
    });
    assert(
      unauthAuditRes.status === 401,
      `Expected HTTP 401 on POST /api/admin/cwv-seo-audit without Bearer token, got ${unauthAuditRes.status}`
    );
    const authStatusRes = await fetch(`${BASE_URL}/api/admin/auth/status`);
    assert(
      authStatusRes.status === 200,
      `Expected HTTP 200 on GET /api/admin/auth/status, got ${authStatusRes.status}`
    );
    const authStatusJson = await authStatusRes.json();
    assert(
      authStatusJson.mode === 'env' && authStatusJson.configured === true,
      `Unexpected /api/admin/auth/status payload: ${JSON.stringify(authStatusJson)}`
    );

    for (const vp of [
      { width: 1440, height: 900 },
      { width: 768, height: 1024 },
      { width: 390, height: 844 },
      { width: 320, height: 640 },
    ]) {
      const adminCtx = await browser.newContext({ viewport: vp });
      const adminPage = await adminCtx.newPage();
      const adminConsoleErrors = [];
      const adminPageErrors = [];
      const adminFailedReqs = [];

      adminPage.on('console', (msg) => {
        if (msg.type() === 'error') {
          adminConsoleErrors.push(msg.text());
        }
      });
      adminPage.on('pageerror', (err) => adminPageErrors.push(err.message));
      adminPage.on('response', (res) => {
        if (res.status() >= 400 && res.url().startsWith(BASE_URL)) {
          adminFailedReqs.push(`${res.status()} ${res.url()}`);
        }
      });

      for (const adminRoute of ['/69admin', '/69admin/']) {
        await adminPage.goto(`${BASE_URL}${adminRoute}`, { waitUntil: 'load' });
        await adminPage.waitForSelector('#wpc-admin-signin-heading', { timeout: 8000 });
        const adminDom = await adminPage.evaluate(() => ({
          pathname: window.location.pathname,
          heading: document.querySelector('#wpc-admin-signin-heading')?.textContent?.trim() || '',
          overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
          robots: document.querySelector('meta[name="robots"]')?.getAttribute('content') || '',
          canonical: document.querySelector('link[rel="canonical"]'),
          hreflang: document.querySelectorAll('link[rel="alternate"][hreflang]').length,
          ogUrl: document.querySelector('meta[property="og:url"]'),
          ogImage: document.querySelector('meta[property="og:image"]'),
          hasPublicNav: document.querySelector('nav[aria-label="Primary Navigation"]') !== null,
          hasPublicFooter: document.querySelector('footer') !== null,
          hasProtectedWorkspaceAside: document.querySelector('aside') !== null,
          emailInputCount: document.querySelectorAll('input[type="email"]').length,
          googleButtonCount: Array.from(document.querySelectorAll('button')).filter((b) =>
            /Google|Gmail/i.test(b.textContent || '')
          ).length,
          passwordInputCount: document.querySelectorAll('#wpc-admin-password').length,
          bodyText: document.body?.innerText || '',
        }));
        assert(
          adminDom.heading === 'Admin Sign In',
          `Expected "Admin Sign In" heading at ${adminRoute} (${vp.width}px), got "${adminDom.heading}"`
        );
        assert(
          adminDom.emailInputCount === 0 && adminDom.googleButtonCount === 0 && adminDom.passwordInputCount === 1,
          `Expected strictly password-only login form (no email/Google buttons) on ${adminRoute}, got ${JSON.stringify(adminDom)}`
        );
        assert(!adminDom.overflow, `Horizontal overflow on ${adminRoute} (${vp.width}px)`);
        assert(adminDom.robots === 'noindex, nofollow', `Expected noindex, nofollow on ${adminRoute}, got "${adminDom.robots}"`);
        assert(adminDom.canonical === null, `Unexpected canonical link on ${adminRoute}`);
        assert(adminDom.hreflang === 0, `Unexpected hreflang links on ${adminRoute}`);
        assert(adminDom.ogUrl === null, `Unexpected og:url meta on ${adminRoute}`);
        assert(adminDom.ogImage === null, `Unexpected og:image meta on ${adminRoute}`);
        assert(!adminDom.hasPublicNav && !adminDom.hasPublicFooter, `Public header/footer must not render on ${adminRoute}`);
        assert(!adminDom.hasProtectedWorkspaceAside, `Protected admin sidebar rendered while unauthenticated on ${adminRoute}`);
        assert(!adminDom.bodyText.includes('Enquiries & Leads'), `Protected CRM labels leaked while unauthenticated on ${adminRoute}`);
      }

      assert(adminConsoleErrors.length === 0, `Console errors on /69admin (${vp.width}px): ${adminConsoleErrors.join(' | ')}`);
      assert(adminPageErrors.length === 0, `Page errors on /69admin (${vp.width}px): ${adminPageErrors.join(' | ')}`);
      assert(adminFailedReqs.length === 0, `Failed local requests on /69admin (${vp.width}px): ${adminFailedReqs.join(' | ')}`);
      await adminCtx.close();
    }

    // Wrong password rejection, real password unlock, sign out, reload persistence, query scrub & #admin modal check
    const adminFlowCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const adminFlowPage = await adminFlowCtx.newPage();
    await adminFlowPage.goto(`${BASE_URL}/69admin/`, { waitUntil: 'load' });
    await adminFlowPage.waitForSelector('#wpc-admin-signin-heading', { timeout: 8000 });
    await adminFlowPage.reload({ waitUntil: 'load' });
    await adminFlowPage.waitForSelector('#wpc-admin-signin-heading', { timeout: 8000 });
    assert(
      new URL(adminFlowPage.url()).pathname === '/69admin/',
      `Reload on /69admin/ changed URL unexpectedly to ${adminFlowPage.url()}`
    );

    // Reject wrong password
    await adminFlowPage.locator('#wpc-admin-password').fill('WrongPasscode123');
    await adminFlowPage.getByRole('button', { name: /Unlock Admin Workspace/i }).click();
    await adminFlowPage.waitForSelector('[role="alert"]', { timeout: 5000 });
    assert(
      await adminFlowPage.locator('#wpc-admin-password').isVisible(),
      'Expected password input to remain locked after wrong password'
    );

    // Unlock cleanly with valid QA password
    await adminFlowPage.locator('#wpc-admin-password').fill(QA_ADMIN_PASSCODE);
    await adminFlowPage.getByRole('button', { name: /Unlock Admin Workspace/i }).click();
    await adminFlowPage.waitForSelector('aside[aria-label="Admin navigation"]', { timeout: 8000 });
    const unlockedHasEmailOrTeam = await adminFlowPage.evaluate(() =>
      document.body.innerText.includes('Team & RBAC')
    );
    assert(
      !unlockedHasEmailOrTeam,
      'Team & RBAC tab should be removed in password-only admin workspace'
    );

    // Sign out cleanly back to password prompt
    await adminFlowPage.getByRole('button', { name: /Sign Out/i }).first().click();
    await adminFlowPage.waitForSelector('#wpc-admin-signin-heading', { timeout: 8000 });

    await adminFlowPage.getByRole('button', { name: /Return to Website/i }).first().click();
    await adminFlowPage.waitForURL(`${BASE_URL}/`);
    await adminFlowPage.waitForFunction(
      () =>
        document.querySelector('link[rel="canonical"]')?.getAttribute('href') === 'https://wpcarepoint.co.uk/' &&
        Boolean(document.querySelector('meta[name="robots"]')?.getAttribute('content')?.includes('index, follow'))
    );

    // Legacy action link params at /69admin/ scrub cleanly from URL
    await adminFlowPage.goto(`${BASE_URL}/69admin/?mode=resetPassword&oobCode=qa-invalid-code-123`, {
      waitUntil: 'load',
    });
    await adminFlowPage.waitForSelector('#wpc-admin-signin-heading', { timeout: 8000 });
    await adminFlowPage.waitForFunction(
      () => !window.location.search.includes('oobCode') && window.location.pathname === '/69admin/'
    );

    // Legacy #admin modal compatibility on homepage
    await adminFlowPage.goto(`${BASE_URL}/#admin`, { waitUntil: 'load' });
    await adminFlowPage.waitForSelector('[role="dialog"] #wpc-admin-signin-heading', { timeout: 8000 });
    await adminFlowCtx.close();

    // 7. Task 2.42 /book-appointment/ Interactive Booking UI, Track/Format/Calendar/Slot Controls & Validation Checks
    const bookingCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const bookingPage = await bookingCtx.newPage();
    const bookingErrors = [];
    bookingPage.on('pageerror', (err) => bookingErrors.push(err.message));

    await bookingPage.goto(`${BASE_URL}/book-appointment/`, { waitUntil: 'load' });
    await bookingPage.waitForSelector('#main-content h1');
    const bookingH1 = await bookingPage.locator('#main-content h1').textContent();
    assert(
      bookingH1?.trim() === 'Book a WordPress, WooCommerce or AI scoping slot.',
      `Unexpected /book-appointment/ H1: "${bookingH1}"`
    );

    const quickTrackBtn = bookingPage
      .locator('[role="radiogroup"][aria-label="Consultation type"] button[role="radio"]')
      .filter({ hasText: 'Quick WordPress & Care Triage' });
    await quickTrackBtn.click();
    assert(
      (await quickTrackBtn.getAttribute('aria-checked')) === 'true',
      'Expected Quick WordPress & Care Triage radio to select cleanly'
    );

    const writtenChannelBtn = bookingPage
      .locator('[role="radiogroup"][aria-label="Meeting format"] button[role="radio"]')
      .filter({ hasText: 'Written Scoping Reply' });
    await writtenChannelBtn.click();
    assert(
      (await writtenChannelBtn.getAttribute('aria-checked')) === 'true',
      'Expected Written Scoping Reply format radio to select cleanly'
    );

    const openDayButtons = bookingPage.locator('[role="grid"] button[aria-pressed]:not([disabled])');
    const openDayCount = await openDayButtons.count();
    assert(openDayCount >= 1, `Expected at least 1 selectable UK weekday in calendar grid, got ${openDayCount}`);
    await openDayButtons.first().click();

    const openTimeSlots = bookingPage.locator(
      '[role="radiogroup"][aria-label="Available UK start times"] button[role="radio"]:not([disabled])'
    );
    const openSlotCount = await openTimeSlots.count();
    assert(openSlotCount >= 1, `Expected at least 1 open UK start time slot, got ${openSlotCount}`);
    await openTimeSlots.first().click();
    assert(
      (await openTimeSlots.first().getAttribute('aria-checked')) === 'true',
      'Expected open UK start time slot radio to select cleanly'
    );

    await bookingPage.locator('#main-content form button[type="submit"]').click();
    await bookingPage.waitForSelector('#main-content form [role="alert"]', { timeout: 5000 });
    const validationMsg = await bookingPage.locator('#main-content form [role="alert"]').textContent();
    assert(
      Boolean(validationMsg && validationMsg.trim().length > 10),
      'Expected accessible validation alert on empty booking submission'
    );
    assert(
      bookingErrors.length === 0,
      `Unexpected page errors on /book-appointment/: ${bookingErrors.join(' | ')}`
    );
    await bookingCtx.close();

    // 8. Blog & Site-Wide Link Clickability Verification (thumbnails, ToC anchors, static /llms.txt, companion & service links)
    const linksCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const linksPage = await linksCtx.newPage();

    await linksPage.goto(`${BASE_URL}/blog/`, { waitUntil: 'load' });
    await linksPage.waitForSelector('#main-content article');

    const blogCardCheck = await linksPage.evaluate(() => {
      const cards = [...document.querySelectorAll('#main-content article')];
      const thumbLinks = cards.filter((c) => Boolean(c.querySelector('a > figure'))).length;
      const titleLinks = cards.filter((c) => Boolean(c.querySelector('h2 a[href^="/blog/"]'))).length;
      const readLinks = cards.filter((c) =>
        [...c.querySelectorAll('a[href^="/blog/"]')].some((a) =>
          (a.textContent || '').includes('Read guide')
        )
      ).length;
      return { totalCards: cards.length, thumbLinks, titleLinks, readLinks };
    });
    assert(
      blogCardCheck.totalCards >= 12 &&
        blogCardCheck.thumbLinks === blogCardCheck.totalCards &&
        blogCardCheck.titleLinks === blogCardCheck.totalCards &&
        blogCardCheck.readLinks === blogCardCheck.totalCards,
      `Expected all blog cards to have clickable thumbnail, title, and Read guide links, got ${JSON.stringify(blogCardCheck)}`
    );

    // Verify category filter buttons narrow the visible guide cards and restore cleanly
    const filterButtons = linksPage.locator(
      '[role="group"][aria-label="Filter guides by category"] button[aria-pressed]'
    );
    const filterCount = await filterButtons.count();
    assert(filterCount >= 2, `Expected at least 2 blog category filter buttons, got ${filterCount}`);
    assert(
      (await filterButtons.first().getAttribute('aria-pressed')) === 'true',
      'Expected All Guides filter active initially'
    );
    await filterButtons.nth(1).click();
    assert(
      (await filterButtons.nth(1).getAttribute('aria-pressed')) === 'true',
      'Expected clicked blog category button aria-pressed="true"'
    );
    const filteredCardCount = await linksPage.locator('#main-content article').count();
    assert(
      filteredCardCount >= 1 && filteredCardCount < blogCardCheck.totalCards,
      `Expected category filter to show between 1 and ${blogCardCheck.totalCards - 1} guides, got ${filteredCardCount}`
    );
    await filterButtons.first().click();
    const restoredCardCount = await linksPage.locator('#main-content article').count();
    assert(
      restoredCardCount === blogCardCheck.totalCards,
      `Expected All Guides filter to restore ${blogCardCheck.totalCards} cards, got ${restoredCardCount}`
    );

    // Click the first blog card thumbnail directly to verify SPA navigation
    const firstThumbHref = await linksPage.locator('#main-content article a:has(figure)').first().getAttribute('href');
    await linksPage.locator('#main-content article a:has(figure)').first().click();
    await linksPage.waitForFunction(
      (expected) => expected && window.location.pathname === expected && Boolean(document.querySelector('#main-content h1')),
      firstThumbHref
    );

    // Verify ToC anchor click + static /llms.txt navigation inside AI search blog post
    await linksPage.goto(`${BASE_URL}/blog/wordpress-ai-search-optimisation-llms-txt-uk/`, {
      waitUntil: 'load',
    });
    await linksPage.waitForSelector('#main-content aside[aria-label="Article contents"] a');
    const tocAnchor = linksPage.locator('#main-content aside[aria-label="Article contents"] a').first();
    const tocHref = await tocAnchor.getAttribute('href');
    await tocAnchor.click();
    await linksPage.waitForFunction((h) => window.location.hash === h, tocHref);

    const llmsResponsePromise = linksPage.waitForResponse(
      (res) => res.url().endsWith('/llms.txt') && res.status() === 200
    );
    await linksPage.locator('#main-content article a[href="/llms.txt"]').first().click();
    const llmsResponse = await llmsResponsePromise;
    assert(llmsResponse.status() === 200, `Expected HTTP 200 when clicking /llms.txt inside blog post`);

    // Verify homepage discovery cards have clickable images, PortfolioCards have clickable images, and desktop Services mega-menu routes cleanly
    await linksPage.goto(`${BASE_URL}/`, { waitUntil: 'load' });
    await linksPage.waitForSelector('#main-content a[href="/white-label-wordpress-support-uk/"] > figure');
    await linksPage.waitForSelector('#portfolio-preview article a[target="_blank"] img');
    const homeImageLinks = await linksPage.evaluate(() => ({
      whiteLabelThumb: Boolean(document.querySelector('#main-content a[href="/white-label-wordpress-support-uk/"] > figure')),
      blogThumb: Boolean(document.querySelector('#main-content a[href="/blog/"] > figure')),
      portfolioThumb: Boolean(document.querySelector('#portfolio-preview article a[target="_blank"] img')),
    }));
    assert(
      homeImageLinks.whiteLabelThumb && homeImageLinks.blogThumb && homeImageLinks.portfolioThumb,
      `Expected clickable discovery and portfolio card visuals on /, got ${JSON.stringify(homeImageLinks)}`
    );

    const desktopServicesBtn = linksPage.getByRole('button', { name: /Toggle Services menu/i });
    await desktopServicesBtn.click();
    assert(
      (await linksPage.locator('#desktop-services-menu').getAttribute('data-open')) === 'true',
      'Expected desktop Services mega-menu to open cleanly'
    );
    const dropdownLinkCount = await linksPage.locator('#desktop-services-menu a[href]').count();
    assert(
      dropdownLinkCount === 8,
      `Expected 8 clickable service links in desktop Services menu, got ${dropdownLinkCount}`
    );
    await linksPage.locator('#desktop-services-menu a[href="/wordpress-speed-optimisation/"]').click();
    await linksPage.waitForURL('**/wordpress-speed-optimisation/');
    await linksPage.waitForFunction(
      () =>
        document.querySelector('link[rel="canonical"]')?.getAttribute('href') ===
          'https://wpcarepoint.co.uk/wordpress-speed-optimisation/' &&
        Boolean(document.querySelector('#main-content h1')?.textContent?.trim())
    );

    await linksCtx.close();

    await interactiveCtx.close();
  } finally {
    await browser.close();
  }
}

async function main() {
  if (!QA_PORT) {
    QA_PORT = await getFreePort();
  }
  BASE_URL = `http://127.0.0.1:${QA_PORT}`;

  const tsxBin = path.join(ROOT_DIR, 'node_modules', '.bin', 'tsx');
  const serverProc = spawn(tsxBin, ['server.ts'], {
    cwd: ROOT_DIR,
    detached: true,
    env: {
      ...process.env,
      NODE_ENV: 'production',
      PORT: String(QA_PORT),
      ADMIN_PASSCODE: QA_ADMIN_PASSCODE,
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  let serverLogs = '';
  serverProc.stdout.on('data', (d) => {
    serverLogs += d.toString();
  });
  serverProc.stderr.on('data', (d) => {
    serverLogs += d.toString();
  });

  try {
    await waitForServer(`${BASE_URL}/`);
    await runHttpChecks();
    console.log(
      `✅ HTTP response checks PASSED: ${APPROVED_ROUTES.length} routes (200), ${UNKNOWN_ROUTES.length} unknown routes (404 + X-Robots-Tag: noindex, nofollow), sitemap/robots/llms/rss.`
    );
    await runPlaywrightChecks();
    console.log(
      `✅ Playwright QA PASSED: ${APPROVED_ROUTES.length * VIEWPORTS.length} route-viewport checks (${APPROVED_ROUTES.length} × ${VIEWPORTS.length}), 404 DOM/round-trip, FAQ, Contact email-only, /site-map/ ${APPROVED_ROUTES.length}-route index, mobile drawer + Services submenu + Escape focus/inert isolation + 320px/short scroll containment, Task 2.17 motion/reduced-motion, Task 2.18 chunk isolation/mobile-ambient/font checks.`
    );
  } catch (err) {
    console.error('❌ Local QA FAILED:', err instanceof Error ? err.message : err);
    if (serverLogs.trim()) {
      console.error('Server logs:\n', serverLogs);
    }
    process.exitCode = 1;
  } finally {
    if (serverProc.pid) {
      try {
        process.kill(-serverProc.pid, 'SIGTERM');
      } catch {
        serverProc.kill('SIGTERM');
      }
    }
  }
}

main();
