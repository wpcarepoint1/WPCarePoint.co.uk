# Task 2.41 (`WPCP-P2.41-V01`) — Ten Relevant UK Technical Blog Posts & 30-Route SEO/RSS Integration

**Date:** 2026-12-09  
**Task ID:** `WPCP-P2.41-V01` (following completed `WPCP-P2.40-V01`)  
**Next Valid Task ID:** `WPCP-P2.42-V01`  
**Governance Lock:** Preserves Tasks `1.1–2.40` and Decisions `#1–#75` verbatim. **No `Decision #76` created.** Zero `/firestore.rules`, `/firebase-applet-config.json`, Firebase Console (`Task 2.33`), `/robots.txt`, `.github/workflows/deploy.yml`, DNS, or live production changes. `VER-17` stays `ON HOLD` (`#72`). Stage 3 remains **`NOT READY / NOT AUTHORISED`**.

---

## 1. Objective & Architecture Preserved

Expanded WPCarePoint's zero-dependency Markdown publishing pipeline (`/content/blog/*.md`, `/src/lib/markdownParser.ts`, `/src/lib/blogContent.ts`) from **2** to **12** published British English (`en-GB`) WordPress, WooCommerce, Technical SEO, Security, Accessibility, and AI Automation guides, raising total verified canonical public routes from **20** to **30** across static prerender HTML, `sitemap.xml`, `rss.xml`, `/site-map/`, `llms.txt`, `llms-full.txt`, Express routing (`server.ts`), and automated verification scripts.

- **Zero new npm dependencies** added (`package.json` & `bun.lock` untouched).
- **Anti-fabrication enforced:** zero `£` pricing, zero fake SLAs (`24/7`, `30-minute SLA`), zero `300+` / `4.9/5` / `5.0/5` / `2019` claims, zero `<form>` on `/contact/`, zero analytics scripts.
- **Unique metadata enforced:** all `30` public `<title>` tags are unique and `<= 60` characters; all `30` `<meta name="description">` strings are unique and `<= 155` characters.

---

## 2. Ten Newly Published UK Engineering Blog Posts (`2` -> `12` Guides)

1. `/content/blog/wordpress-hacked-site-recovery-uk.md` (`/blog/wordpress-hacked-site-recovery-uk/`) — *Website Security* — `"WordPress Hacked Site Recovery Guide UK"`
2. `/content/blog/wordpress-301-redirect-migration-guide-uk.md` (`/blog/wordpress-301-redirect-migration-guide-uk/`) — *Technical SEO* — `"WordPress 301 Redirect Migration Guide"`
3. `/content/blog/woocommerce-vs-custom-ecommerce-uk.md` (`/blog/woocommerce-vs-custom-ecommerce-uk/`) — *eCommerce Engineering* — `"WooCommerce vs Custom eCommerce UK"`
4. `/content/blog/woocommerce-checkout-uk-vat-stripe-sca.md` (`/blog/woocommerce-checkout-uk-vat-stripe-sca/`) — *eCommerce Engineering* — `"UK WooCommerce VAT & Stripe SCA Guide"`
5. `/content/blog/choose-white-label-wordpress-partner-uk.md` (`/blog/choose-white-label-wordpress-partner-uk/`) — *Agency Partnerships* — `"Choosing a White-Label WordPress Partner"`
6. `/content/blog/gutenberg-block-themes-vs-page-builders-uk.md` (`/blog/gutenberg-block-themes-vs-page-builders-uk/`) — *WordPress Engineering* — `"WordPress Block Themes vs Page Builders"`
7. `/content/blog/wordpress-speed-audit-ttfb-database-uk.md` (`/blog/wordpress-speed-audit-ttfb-database-uk/`) — *Speed & Performance* — `"WordPress TTFB & Database Speed Audit UK"`
8. `/content/blog/wordpress-ai-search-optimisation-llms-txt-uk.md` (`/blog/wordpress-ai-search-optimisation-llms-txt-uk/`) — *AI Search & SEO* — `"WordPress AI Search & llms.txt Guide UK"`
9. `/content/blog/wordpress-uk-gdpr-pecr-automation-guide.md` (`/blog/wordpress-uk-gdpr-pecr-automation-guide/`) — *AI & Automation* — `"WordPress UK GDPR & PECR Automation Guide"`
10. `/content/blog/wordpress-wcag-22-aa-accessibility-uk.md` (`/blog/wordpress-wcag-22-aa-accessibility-uk/`) — *Accessibility & UX* — `"WordPress WCAG 2.2 AA Accessibility UK"`

---

## 3. Application, Crawl & QA Updates

- **`/src/components/blog/BlogIndexView.tsx`:** Added accessible category filter buttons (`role="group"`, `aria-pressed`, `min-h-[44px]`, defaulting to `All Guides` so all `12` guides render initially in static/DOM output).
- **`/src/data/siteMapPageData.ts`:** Updated HTML directory from `20` to `30` canonical routes (`01.`–`30.`), indexing all `12` blog posts inside `#sitemap-guides`.
- **`/server.ts`:** Expanded `APPROVED_CANONICAL_PATHS` with all `10` new `/blog/<slug>/` routes so SSR/static serving returns `HTTP 200` with `index, follow`.
- **`/public/llms.txt` & `/public/llms-full.txt`:** Updated directory count (`30`) and listed all `12` guides in `## Blog & UK Technical Guides`.
- **`public/sitemap.xml` & `public/rss.xml`:** Auto-synchronised by `vite.config.ts` build (`30` canonical URLs and `12` RSS 2.0 `<item>` entries).
- **`/scripts/verify-build-artifacts.mjs` & `/scripts/qa-local-server.mjs`:** Updated `APPROVED_ROUTES` (`30`), RSS threshold (`>= 12`), and Playwright matrix (`30 × 9 = 270` route-viewport pairs).

---

## 4. Verification Results

- `npm run lint` (`tsc --noEmit`): **PASS**
- `npm run build` (`vite build && npm run verify:build`): **PASS** (`30` routes, preserved noindex `dist/404.html` & `dist/69admin/index.html`, `30`-URL `sitemap.xml` parity, `12`-item `rss.xml` parity, `0` leaks)
- `npx eslint firestore.rules`: **PASS**
- `npm run test:local-qa`: **PASS** (`30 × 200 OK`, `8 × 404` w/ `X-Robots-Tag: noindex, nofollow`, `270` Playwright checks `30 × 9`, `/site-map/` `30`-route coverage, `/rss.xml` `12+` items, interactive/motion/reduced-motion/security header checks)
