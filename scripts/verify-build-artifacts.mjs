import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');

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
  '/services/cybersecurity-website-protection/',
  '/services/booking-appointment-systems/',
  '/services/ai-chatbot-development/',
  '/services/custom-software-development/',
  '/services/erp-business-management-systems/',
  '/services/mobile-app-development/',
  '/industries/healthcare-solutions/',
  '/white-label-wordpress-support-uk/',
  '/technology-solutions/',
  '/portfolio/',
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

const FORBIDDEN_DIST_PATTERNS = [
  { label: 'Cloud Run dev/staging URL', regex: /asia-east1\.run\.app/i },
  { label: 'Cloudflare Pages preview URL', regex: /\.pages\.dev/i },
  { label: 'Cloudflare Workers preview URL', regex: /\.workers\.dev/i },
  { label: 'Vercel preview URL', regex: /\.vercel\.app/i },
  { label: 'Localhost URL', regex: /localhost:3000|127\.0\.0\.1:3000/i },
  { label: 'Internal PROJECT_STATUS ref', regex: /PROJECT_STATUS\.md/i },
  { label: 'Internal PROMPT_REGISTER ref', regex: /PROMPT_REGISTER\.md/i },
  { label: 'Internal TASK_1_6 ref', regex: /TASK_1_6_/i },
  { label: 'Internal OWNER_DECISION_PACK ref', regex: /OWNER_DECISION_PACK/i },
  { label: 'Internal GSC CSV ref', regex: /gsc_performance_pages_reconstructed_56/i },
  { label: 'Internal evidence paste ref', regex: /Paste_November_23/i },
  { label: 'Analytics script ref', regex: /googletagmanager\.com|gtag\(|posthog|plausible\.io|cloudflareinsights/i },
  { label: 'External Google Fonts ref', regex: /fonts\.googleapis\.com|fonts\.gstatic\.com/i },
  { label: 'Deprecated contact email ref', regex: /contact@wpcarepoint\.co\.uk/i },
];

const errors = [];

function fail(message) {
  errors.push(message);
}

function collectFiles(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectFiles(full, out);
    } else {
      out.push(full);
    }
  }
  return out;
}

if (!fs.existsSync(DIST_DIR)) {
  fail('dist/ directory does not exist. Run vite build first.');
} else {
  const indexHtmlPath = path.join(DIST_DIR, 'index.html');
  const notFoundHtmlPath = path.join(DIST_DIR, '404.html');

  if (!fs.existsSync(indexHtmlPath)) {
    fail('dist/index.html is missing.');
  }
  if (!fs.existsSync(notFoundHtmlPath)) {
    fail('dist/404.html is missing.');
  }

  if (fs.existsSync(indexHtmlPath) && fs.existsSync(notFoundHtmlPath)) {
    const indexHtml = fs.readFileSync(indexHtmlPath, 'utf-8');
    const notFoundHtml = fs.readFileSync(notFoundHtmlPath, 'utf-8');

    if (indexHtml === notFoundHtml) {
      fail('dist/404.html is identical to dist/index.html (SPA soft-404 overwrite detected).');
    }
    if (!/<meta\s+name="robots"\s+content="noindex,\s*nofollow"\s*\/?>/i.test(notFoundHtml)) {
      fail('dist/404.html is missing <meta name="robots" content="noindex, nofollow" />.');
    }
    if (!/<title>Page Not Found \(404\) \| WPCarePoint<\/title>/i.test(notFoundHtml)) {
      fail('dist/404.html has unexpected <title>.');
    }
    if (/<link\s+rel="canonical"/i.test(notFoundHtml)) {
      fail('dist/404.html must NOT contain <link rel="canonical">.');
    }
    if (/<link\s+rel="alternate"/i.test(notFoundHtml)) {
      fail('dist/404.html must NOT contain <link rel="alternate"> hreflang links.');
    }
    if (/<meta\s+property="og:url"/i.test(notFoundHtml)) {
      fail('dist/404.html must NOT contain stale <meta property="og:url">.');
    }
    if (/<meta\s+property="og:image"/i.test(notFoundHtml) || /<meta\s+name="twitter:image"/i.test(notFoundHtml)) {
      fail('dist/404.html must NOT leak <meta property="og:image"> or <meta name="twitter:image">.');
    }
    if (/Building, improving and supporting digital businesses\.<\/h1>/i.test(notFoundHtml)) {
      fail('dist/404.html accidentally contains the homepage hero H1.');
    }
    if (/wpc-clarity\.js/i.test(notFoundHtml)) {
      fail('dist/404.html must NOT load wpc-clarity.js.');
    }

    const gscVerifyPath = path.join(DIST_DIR, 'googlee26c6675c81dcfd5.html');
    if (!fs.existsSync(gscVerifyPath)) {
      fail('dist/googlee26c6675c81dcfd5.html is missing.');
    } else {
      const gscVerifyBody = fs.readFileSync(gscVerifyPath, 'utf-8').trim();
      if (gscVerifyBody !== 'google-site-verification: googlee26c6675c81dcfd5.html') {
        fail(`dist/googlee26c6675c81dcfd5.html has unexpected content: "${gscVerifyBody}"`);
      }
    }

    const clarityLoaderPath = path.join(DIST_DIR, 'wpc-clarity.js');
    if (!fs.existsSync(clarityLoaderPath)) {
      fail('dist/wpc-clarity.js is missing.');
    } else {
      const clarityLoader = fs.readFileSync(clarityLoaderPath, 'utf-8');
      if (!clarityLoader.includes("hostname !== 'wpcarepoint.co.uk'") || !clarityLoader.includes('ufws8k2oq2')) {
        fail('dist/wpc-clarity.js must enforce wpcarepoint.co.uk domain gating and project ID ufws8k2oq2.');
      }
    }

    if (!/<script[^>]+src="\/wpc-clarity\.js"[^>]*><\/script>/i.test(indexHtml)) {
      fail('dist/index.html must reference /wpc-clarity.js inside <head>.');
    }

    const adminHtmlPath = path.join(DIST_DIR, '69admin', 'index.html');
    const legacyAdminHtmlPath = path.join(DIST_DIR, 'admin', 'index.html');
    if (fs.existsSync(legacyAdminHtmlPath)) {
      fail('dist/admin/index.html must NOT exist (/admin must return 404).');
    }
    if (!fs.existsSync(adminHtmlPath)) {
      fail('Missing dedicated admin entry file: dist/69admin/index.html.');
    } else {
      const adminHtml = fs.readFileSync(adminHtmlPath, 'utf-8');
      if (adminHtml === indexHtml) {
        fail('dist/69admin/index.html is identical to dist/index.html.');
      }
      if (/wpc-clarity\.js/i.test(adminHtml)) {
        fail('dist/69admin/index.html must NOT load wpc-clarity.js.');
      }
      if (!/<meta\s+name="robots"\s+content="noindex,\s*nofollow"\s*\/?>/i.test(adminHtml)) {
        fail('dist/69admin/index.html is missing <meta name="robots" content="noindex, nofollow" />.');
      }
      if (!/<title>WPCarePoint Admin \| Restricted Workspace<\/title>/i.test(adminHtml)) {
        fail('dist/69admin/index.html has unexpected <title>.');
      }
      if (/<link\s+rel="canonical"/i.test(adminHtml)) {
        fail('dist/69admin/index.html must NOT contain <link rel="canonical">.');
      }
      if (/<link\s+rel="alternate"/i.test(adminHtml)) {
        fail('dist/69admin/index.html must NOT contain <link rel="alternate"> hreflang links.');
      }
      if (/<meta\s+property="og:url"/i.test(adminHtml)) {
        fail('dist/69admin/index.html must NOT contain <meta property="og:url">.');
      }
      if (/<meta\s+property="og:image"/i.test(adminHtml) || /<meta\s+name="twitter:image"/i.test(adminHtml)) {
        fail('dist/69admin/index.html must NOT leak <meta property="og:image"> or <meta name="twitter:image">.');
      }
      if (/Building, improving and supporting digital businesses\.<\/h1>/i.test(adminHtml)) {
        fail('dist/69admin/index.html accidentally contains the homepage hero H1.');
      }
    }
  }

  const decodeEntities = (s) =>
    s
      .replace(/&amp;/g, '&')
      .replace(/&quot;/g, '"')
      .replace(/&#39;|&apos;/g, "'")
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>');

  // Verify all 31 canonical routes exist with matching canonical, unique title/description, & non-empty #root
  const seenTitles = new Map();
  const seenDescriptions = new Map();
  for (const route of APPROVED_ROUTES) {
    const relHtml =
      route === '/' ? 'index.html' : path.join(route.replace(/^\/|\/$/g, ''), 'index.html');
    const htmlPath = path.join(DIST_DIR, relHtml);
    if (!fs.existsSync(htmlPath)) {
      fail(`Missing prerendered route file: dist/${relHtml}`);
      continue;
    }
    const html = fs.readFileSync(htmlPath, 'utf-8');
    const titleMatch = html.match(/<title>([\s\S]*?)<\/title>/i);
    const titleText = decodeEntities((titleMatch?.[1] || '').trim());
    // /portfolio/ preserves the exact owner-requested SEO title (66 chars)
    const maxTitleLen = route === '/portfolio/' ? 66 : 60;
    if (!titleText) {
      fail(`dist/${relHtml} has empty <title>.`);
    } else if (titleText.length > maxTitleLen) {
      fail(`dist/${relHtml} <title> exceeds ${maxTitleLen} chars (${titleText.length}): "${titleText}"`);
    } else if (seenTitles.has(titleText)) {
      fail(`Duplicate <title> between ${seenTitles.get(titleText)} and ${route}: "${titleText}"`);
    } else {
      seenTitles.set(titleText, route);
    }
    const descMatch = html.match(/<meta\s+name="description"\s+content="([^"]*)"/i);
    const descText = decodeEntities((descMatch?.[1] || '').trim());
    if (!descText) {
      fail(`dist/${relHtml} has empty meta description.`);
    } else if (descText.length > 155) {
      fail(`dist/${relHtml} meta description exceeds 155 chars (${descText.length}): "${descText}"`);
    } else if (seenDescriptions.has(descText)) {
      fail(`Duplicate meta description between ${seenDescriptions.get(descText)} and ${route}`);
    } else {
      seenDescriptions.set(descText, route);
    }
    const expectedCanonical = `https://wpcarepoint.co.uk${route}`;
    if (!html.includes(`href="${expectedCanonical}"`)) {
      fail(`dist/${relHtml} missing canonical ${expectedCanonical}`);
    }
    if (!/<meta[^>]+name="robots"[^>]+content="index,\s*follow/i.test(html)) {
      fail(`dist/${relHtml} missing index, follow robots directive.`);
    }
    if (html.includes('<div id="root"></div>')) {
      fail(`dist/${relHtml} has empty <div id="root"></div>.`);
    }
    const jsonLdMatches = [...html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)];
    if (jsonLdMatches.length !== 1) {
      fail(`dist/${relHtml} expected 1 JSON-LD script block, found ${jsonLdMatches.length}.`);
    } else {
      try {
        const parsedLd = JSON.parse(jsonLdMatches[0][1]);
        const graph = Array.isArray(parsedLd?.['@graph']) ? parsedLd['@graph'] : [];
        const hasImageObject = graph.some((node) => node?.['@type'] === 'ImageObject' && node?.contentUrl && node?.width && node?.height);
        if (!hasImageObject) {
          fail(`dist/${relHtml} JSON-LD @graph is missing a valid ImageObject with contentUrl, width, and height.`);
        }
      } catch {
        fail(`dist/${relHtml} contains malformed JSON-LD script payload.`);
      }
      if (/<\/?script/i.test(jsonLdMatches[0][1])) {
        fail(`dist/${relHtml} JSON-LD contains unescaped <script tag sequence.`);
      }
    }
    if (!/<meta[^>]+property="og:image"[^>]+content="https:\/\/wpcarepoint\.co\.uk\/src\/assets\/images\/[^"]+"/is.test(html)) {
      fail(`dist/${relHtml} is missing route-level <meta property="og:image"> pointing to https://wpcarepoint.co.uk/src/assets/images/.`);
    }
    if (!/<meta[^>]+property="og:image:alt"[^>]+content="[^"]+"/is.test(html)) {
      fail(`dist/${relHtml} is missing <meta property="og:image:alt">.`);
    }
    if (!/<meta[^>]+name="twitter:image"[^>]+content="https:\/\/wpcarepoint\.co\.uk\/src\/assets\/images\/[^"]+"/is.test(html)) {
      fail(`dist/${relHtml} is missing <meta name="twitter:image">.`);
    }
    if (route === '/contact/' && /<form[\s>]/i.test(html)) {
      fail('dist/contact/index.html contains a <form> element (violates Decision #54 email-only mode).');
    }
  }

  // Verify self-hosted local WOFF2 fonts exist cleanly in dist/assets/ without unhashed duplicates
  const distAssetsDir = path.join(DIST_DIR, 'assets');
  const distAssetFiles = fs.existsSync(distAssetsDir) ? fs.readdirSync(distAssetsDir) : [];
  for (const fontPrefix of ['dm-sans-latin', 'plus-jakarta-sans-latin', 'jetbrains-mono-latin']) {
    if (!distAssetFiles.some((f) => f.startsWith(fontPrefix) && f.endsWith('.woff2'))) {
      fail(`dist/assets/ is missing bundled self-hosted font matching ${fontPrefix}-*.woff2`);
    }
  }
  if (fs.existsSync(path.join(DIST_DIR, 'src', 'assets', 'fonts'))) {
    fail('dist/src/assets/fonts should not exist alongside bundled dist/assets/*.woff2 fonts.');
  }
  if (fs.existsSync(path.join(DIST_DIR, 'assets', 'aistudio'))) {
    fail('dist/assets/aistudio/ should not exist in production builds (high-res source & unreferenced prompt attachments excluded; optimised logo variants ship in dist/assets/brand/).');
  }
  const distBrandDir = path.join(DIST_DIR, 'assets', 'brand');
  const expectedBrandAssets = [
    'apple-touch-icon.png',
    'favicon-32x32.png',
    'favicon-64x64.png',
    'wpcarepoint-logo-96.png',
    'wpcarepoint-logo-96.webp',
    'wpcarepoint-logo-192.png',
    'wpcarepoint-logo-192.webp',
    'wpcarepoint-logo-512.png',
  ];
  for (const brandFile of expectedBrandAssets) {
    if (!fs.existsSync(path.join(distBrandDir, brandFile))) {
      fail(`Missing optimised brand asset: dist/assets/brand/${brandFile}`);
    }
  }
  if (fs.existsSync(distBrandDir)) {
    const extraBrandFiles = fs
      .readdirSync(distBrandDir)
      .filter((entry) => !expectedBrandAssets.includes(entry));
    if (extraBrandFiles.length > 0) {
      fail(`dist/assets/brand/ contains unexpected unreferenced file(s): ${extraBrandFiles.join(', ')}`);
    }
  }
  const brokenRestListRe = /\/(?:services|carePlans|faqs|portfolio|seoPages)\?pageSize=/;
  for (const assetFile of distAssetFiles) {
    if (assetFile.endsWith('.js')) {
      const jsBody = fs.readFileSync(path.join(distAssetsDir, assetFile), 'utf-8');
      if (brokenRestListRe.test(jsBody)) {
        fail(`dist/assets/${assetFile} contains broken Firestore REST GET ?pageSize= collection query instead of POST :runQuery.`);
      }
    }
  }

  // Verify sitemap.xml integrity
  const distSitemapPath = path.join(DIST_DIR, 'sitemap.xml');
  const publicSitemapPath = path.join(ROOT_DIR, 'public', 'sitemap.xml');
  if (!fs.existsSync(distSitemapPath)) {
    fail('dist/sitemap.xml is missing.');
  } else {
    const sitemap = fs.readFileSync(distSitemapPath, 'utf-8');
    const locs = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
    if (locs.length !== APPROVED_ROUTES.length) {
      fail(`dist/sitemap.xml expected ${APPROVED_ROUTES.length} URLs, found ${locs.length}.`);
    }
    for (const route of APPROVED_ROUTES) {
      const expected = `https://wpcarepoint.co.uk${route}`;
      if (!locs.includes(expected)) {
        fail(`dist/sitemap.xml missing ${expected}`);
      }
    }
    if (!sitemap.includes('xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"')) {
      fail('dist/sitemap.xml is missing xmlns:image="http://www.google.com/schemas/sitemap-image/1.1" namespace.');
    }
    const imageLocs = [...sitemap.matchAll(/<image:loc>(.*?)<\/image:loc>/g)].map((m) => m[1]);
    if (imageLocs.length < APPROVED_ROUTES.length) {
      fail(`dist/sitemap.xml expected at least ${APPROVED_ROUTES.length} <image:loc> tags, found ${imageLocs.length}.`);
    }
    for (const imgLoc of imageLocs) {
      if (!imgLoc.startsWith('https://wpcarepoint.co.uk/src/assets/images/') || !imgLoc.endsWith('.jpg')) {
        fail(`dist/sitemap.xml contains unexpected <image:loc>: ${imgLoc}`);
        continue;
      }
      const relJpg = imgLoc.replace('https://wpcarepoint.co.uk/', '');
      const baseNoExt = relJpg.slice(0, -4);
      for (const variantRel of [
        relJpg,
        `${baseNoExt}.webp`,
        `${baseNoExt}-800.webp`,
        `${baseNoExt}-420.webp`,
        `${baseNoExt}.avif`,
        `${baseNoExt}-800.avif`,
        `${baseNoExt}-420.avif`,
      ]) {
        if (!fs.existsSync(path.join(DIST_DIR, variantRel))) {
          fail(`dist/sitemap.xml references missing image file dist/${variantRel}`);
        }
      }
    }
    if (fs.existsSync(publicSitemapPath)) {
      const publicSitemap = fs.readFileSync(publicSitemapPath, 'utf-8');
      if (publicSitemap.trim() !== sitemap.trim()) {
        fail('dist/sitemap.xml and public/sitemap.xml are out of sync.');
      }
    }
  }

  // Verify rss.xml integrity
  const distRssPath = path.join(DIST_DIR, 'rss.xml');
  const publicRssPath = path.join(ROOT_DIR, 'public', 'rss.xml');
  if (!fs.existsSync(distRssPath)) {
    fail('dist/rss.xml is missing.');
  } else {
    const rss = fs.readFileSync(distRssPath, 'utf-8');
    if (!rss.startsWith('<?xml') || !rss.includes('<rss ') || !rss.includes('<channel>')) {
      fail('dist/rss.xml is missing required RSS 2.0 root elements.');
    }
    const items = [...rss.matchAll(/<item>[\s\S]*?<\/item>/g)];
    if (items.length < 12) {
      fail(`dist/rss.xml expected at least 12 <item> entries, found ${items.length}.`);
    }
    if (fs.existsSync(publicRssPath)) {
      const publicRss = fs.readFileSync(publicRssPath, 'utf-8');
      if (publicRss.trim() !== rss.trim()) {
        fail('dist/rss.xml and public/rss.xml are out of sync.');
      }
    }
  }

  for (const crawlRel of ['sitemap.xml', 'rss.xml', 'robots.txt', 'llms.txt', 'llms-full.txt', path.join('site-map', 'index.html')]) {
    const crawlPath = path.join(DIST_DIR, crawlRel);
    if (fs.existsSync(crawlPath)) {
      const crawlBody = fs.readFileSync(crawlPath, 'utf-8');
      if (/\/69admin/i.test(crawlBody)) {
        fail(`dist/${crawlRel} must NEVER expose /69admin.`);
      }
    }
  }

  // Verify referenced image assets in dist HTML exist on disk and scan text files for leaks
  const allDistFiles = collectFiles(DIST_DIR);
  const textExtensions = new Set(['.html', '.xml', '.txt', '.js', '.css', '.json']);

  for (const filePath of allDistFiles) {
    const ext = path.extname(filePath).toLowerCase();
    const rel = path.relative(DIST_DIR, filePath);

    if (ext === '.html') {
      const html = fs.readFileSync(filePath, 'utf-8');
      for (const m of html.matchAll(/(?:href|src|content)="((?:https:\/\/wpcarepoint\.co\.uk)?\/src\/assets\/images\/[^"]+)"/g)) {
        const assetRel = m[1].replace(/^https:\/\/wpcarepoint\.co\.uk/, '').replace(/^\//, '');
        if (!fs.existsSync(path.join(DIST_DIR, assetRel))) {
          fail(`dist/${rel} references missing asset ${assetRel}`);
        }
      }
    }

    if (textExtensions.has(ext)) {
      const content = fs.readFileSync(filePath, 'utf-8');
      const isLazyFirebaseVendor = /^assets\/firebase-vendor-[^/]+\.js$/i.test(
        rel.replace(/\\/g, '/')
      );
      for (const rule of FORBIDDEN_DIST_PATTERNS) {
        if (isLazyFirebaseVendor && rule.label === 'Analytics script ref') {
          continue;
        }
        if (rule.regex.test(content)) {
          fail(`dist/${rel} matched forbidden pattern: ${rule.label}`);
        }
      }
    }
  }
}

// Verify deployment workflow preserves dist/404.html and enforces build/lint gates
const deployWorkflowPath = path.join(ROOT_DIR, '.github', 'workflows', 'deploy.yml');
if (fs.existsSync(deployWorkflowPath)) {
  const workflow = fs.readFileSync(deployWorkflowPath, 'utf-8');
  if (/cp\s+dist\/index\.html\s+dist\/404\.html/i.test(workflow)) {
    fail('.github/workflows/deploy.yml still contains "cp dist/index.html dist/404.html" overwrite.');
  }
  if (!/npm run verify:build/.test(workflow) || !/npm run lint/.test(workflow)) {
    fail('.github/workflows/deploy.yml must run npm run lint and npm run verify:build before deploying.');
  }
}

// Verify dist/.htaccess exists, serves /404.html cleanly without SPA soft-404 catch-all, and gates GSC verification file
const distHtaccessPath = path.join(DIST_DIR, '.htaccess');
if (!fs.existsSync(distHtaccessPath)) {
  fail('dist/.htaccess is missing.');
} else {
  const htaccess = fs.readFileSync(distHtaccessPath, 'utf-8');
  if (!/ErrorDocument\s+404\s+\/404\.html/i.test(htaccess)) {
    fail('dist/.htaccess is missing "ErrorDocument 404 /404.html".');
  }
  if (/RewriteRule\s+\.\s+\/index\.html/i.test(htaccess)) {
    fail('dist/.htaccess must NOT contain catch-all "RewriteRule . /index.html" soft-404 rewrite.');
  }
  if (
    !/RewriteCond\s+%\{HTTP_HOST\}\s+!\^wpcarepoint\\\.co\\\.uk\$\s+\[NC\]/i.test(htaccess) ||
    !/RewriteRule\s+\^googlee26c6675c81dcfd5\\\.html\$\s+-\s+\[R=404,L\]/i.test(htaccess)
  ) {
    fail('dist/.htaccess must retain strict wpcarepoint.co.uk host gating for googlee26c6675c81dcfd5.html.');
  }
}

if (errors.length > 0) {
  console.error('❌ Build artifact verification FAILED:');
  for (const err of errors) {
    console.error(`  - ${err}`);
  }
  process.exit(1);
}

console.log(
  `✅ Build artifact verification PASSED: ${APPROVED_ROUTES.length} routes, preserved noindex dist/404.html, safe dist/.htaccess, ${APPROVED_ROUTES.length}-URL sitemap parity, zero staging/internal leaks, and safe deploy workflow.`
);
