import type { DedicatedServicePageConfig } from '../servicePageTypes';

export const WP_SPEED_OPTIMISATION_PAGE_DATA: DedicatedServicePageConfig = {
  id: 'wordpress-speed-optimisation',
  routePath: '/wordpress-speed-optimisation/',
  canonicalUrl: 'https://wpcarepoint.co.uk/wordpress-speed-optimisation/',
  metaTitle: 'WordPress Speed Optimisation & CWV UK | WPCarePoint',
  metaDescription:
    'Diagnostic WordPress speed optimisation for UK sites. Improve Core Web Vitals (LCP, INP, CLS), caching, media and database queries safely on staging.',
  serviceSchemaName: 'WordPress Speed Optimisation',
  breadcrumbLabel: 'WordPress Speed Optimisation',
  hero: {
    eyebrow: 'WordPress Performance Engineering · UK',
    headline: 'WordPress speed optimisation driven by real Core Web Vitals diagnostics.',
    description:
      'Trace real LCP, INP, CLS, and TTFB bottlenecks across themes, plugins, media, and MySQL—fixed safely on staging.',
    primaryCtaLabel: 'Book a Speed Consultation',
    secondaryCtaLabel: 'Why Speed Matters',
    secondaryCtaTargetId: 'why-speed-matters',
    imageUrl: '/src/assets/images/wp_speed_analytics_1795994146824.jpg',
    imageAlt:
      'Studio monitor displaying Web Performance Dashboard with Core Web Vitals, waterfall charts, and LCP/CLS telemetry',
    imageCaption: 'Staging-tested Core Web Vitals · Safe for WooCommerce',
    standards: [
      { label: 'Core Web Vitals', value: 'LCP · INP · CLS Focus' },
      { label: 'Engineering Safety', value: 'Backup & Staging First' },
      { label: 'Transparent Scoping', value: 'Evidence Before Changes' },
      { label: 'Flexible Option', value: 'One-Off Audit or Care Plan' },
    ],
  },
  jumpLinks: [
    { label: 'Why Speed Matters', targetId: 'why-speed-matters' },
    { label: 'Common Bottlenecks', targetId: 'common-issues' },
    { label: 'What We Optimise', targetId: 'optimisation-layers' },
    { label: 'Process', targetId: 'speed-process' },
    { label: 'FAQ', targetId: 'service-faq' },
    { label: 'Enquire', targetId: 'contact' },
  ],
  introSection: {
    id: 'why-speed-matters',
    eyebrow: 'Why WordPress Website Speed Matters',
    title: 'Fast loading keeps mobile visitors engaged and protects conversions.',
    paragraphs: [
      'Stacking caching plugins cannot fix slow TTFB, uncropped imagery, or wp_options autoload bloat—and often breaks checkouts.',
      'We profile bottlenecks on UK mobile connections, apply clean staging fixes, and report verified speed gains in plain English.',
    ],
    asideEyebrow: 'Honest Engineering Standards',
    asideTitle: 'Measured progress without artificial score tricks',
    asidePoints: [
      {
        title: 'No Brittle Script-Delay Hacks',
        detail: 'Never break menus or consent banners just to game synthetic scores.',
      },
      {
        title: 'Plain-English Diagnostics',
        detail: 'Separate media, plugin, database, and server TTFB bottlenecks.',
      },
      {
        title: 'Realistic Outcomes',
        detail: 'Verifiable Core Web Vitals progress without fake 100/100 claims.',
      },
    ],
  },
  capabilitiesSection: {
    id: 'common-issues',
    eyebrow: 'Common WordPress Performance Issues',
    title: 'Four frequent culprits slowing down established UK WordPress sites.',
    description: 'Where page speed typically degrades across themes, assets, databases, and servers.',
    items: [
      {
        index: '01.',
        title: 'Unoptimised Images & Oversized Media',
        subtitle: 'Heavy JPEGs/PNGs · Missing Dimensions',
        summary:
          'Raw camera photos inflate UK mobile downloads and trigger layout jumps (CLS) on paint.',
        points: [
          'Oversized desktop banners served unchanged to 390px screens',
          'Missing width/height attributes causing Layout Shift (CLS)',
          'Legacy JPEG/PNG files where WebP/AVIF halves weight',
        ],
      },
      {
        index: '02.',
        title: 'Render-Blocking CSS, Fonts & Script Bloat',
        subtitle: 'Page Builders · Unused Plugin Assets',
        summary:
          'Themes and builders firing unused stylesheets, icon fonts, and trackers across every URL.',
        points: [
          'Form, slider, and cart scripts loading on simple pages',
          'Unoptimised web fonts blocking initial text paint',
          'Heavy third-party trackers stalling browser main threads',
        ],
      },
      {
        index: '03.',
        title: 'Database Overhead & Autoload Bloat',
        subtitle: 'wp_options · Stale Transients · Revisions',
        summary:
          'Leftover wp_options rows and expired transients force MySQL to load megabytes per request.',
        points: [
          'Bloated autoloaded options stalling PHP HTML generation',
          'Unpruned post revisions, orphan meta, and dead transients',
          'Unindexed legacy WooCommerce order and scheduler tables',
        ],
      },
      {
        index: '04.',
        title: 'Missing Caching or Hosting Bottlenecks',
        subtitle: 'High TTFB · Outdated PHP · Conflicting Rules',
        summary:
          'Missing page cache, OPcache, or outdated PHP forces WordPress to rebuild HTML on every hit.',
        points: [
          'High TTFB on overloaded shared UK hosting tiers',
          'Legacy PHP versions missing modern speed gains',
          'Misconfigured cache breaking logged-in users or baskets',
        ],
      },
    ],
  },
  technicalSection: {
    id: 'optimisation-layers',
    eyebrow: 'WordPress Speed Optimisation Services',
    title: 'Targeted tuning across Core Web Vitals, media, caching, and database.',
    description: 'Profiled, implemented on staging, and tested alongside forms and WooCommerce.',
    pillars: [
      {
        id: 'cwv-tuning',
        index: '01.',
        eyebrow: 'Core Web Vitals & Performance Discipline',
        title: 'Addressing Largest Contentful Paint (LCP), INP, and CLS cleanly',
        summary:
          'Optimise real above-the-fold delivery and input responsiveness without breaking accessibility.',
        bullets: [
          'Hero fetchpriority="high" without lazy-load delay traps',
          'Explicit media aspect boxes preventing CLS jumps',
          'Trimming heavy DOM nesting and main-thread JS for INP',
          'Auditing chat, booking, and map script impact',
        ],
        calloutLabel: 'Transparency Note',
        calloutText: 'Real field speed varies by device—never trust "100/100" guarantees.',
      },
      {
        id: 'image-media',
        index: '02.',
        eyebrow: 'Image & Media Optimisation',
        title: 'Faster visual delivery through WebP / AVIF and responsive sizing',
        summary:
          'Halve visual byte weight via modern encoding and responsive srcset dimensions.',
        bullets: [
          'WebP (and AVIF) conversion with crisp retina sharpness',
          'Accurate WordPress srcset sizing per viewport',
          'Below-the-fold lazy loading with eager hero priority',
          'Replacing heavy animated GIFs and oversized SVGs',
        ],
        calloutLabel: 'Visual Fidelity',
        calloutText: 'Crisp imagery retained with smaller UK mobile downloads.',
      },
      {
        id: 'caching-cdn',
        index: '03.',
        eyebrow: 'Caching & Edge Configuration',
        title: 'Clean page caching, asset rules, and Cloudflare alignment',
        summary:
          'Page caching cut server load sharply while protecting nonces, forms, and live carts.',
        bullets: [
          'Full-page cache with strict WooCommerce cart exclusions',
          'Long-lived browser cache headers for CSS, JS, and fonts',
          'Brotli/Gzip compression and HTTP/2–3 via Cloudflare',
          'Removing conflicting caching plugins fighting .htaccess',
        ],
        calloutLabel: 'Safe Exclusions',
        calloutText: 'Forms, nonces, and baskets tested after every change.',
      },
      {
        id: 'database-code-hosting',
        index: '04.',
        eyebrow: 'Database, Code & Hosting Considerations',
        title: 'Trimming internal bloat and advising honestly on UK hosting constraints',
        summary:
          'Clean SQL autoloads and give candid advice when shared hosting CPU limits cap performance.',
        bullets: [
          'Pruning wp_options autoloads, revisions, and stale cron jobs',
          'Enabling WooCommerce HPOS where appropriate',
          'Checking PHP 8.2/8.3+, OPcache, and Redis object cache',
          'Honest advice across 20i, Krystal, SiteGround UK, or Cloudflare',
        ],
        calloutLabel: 'Right-Sized Advice',
        calloutText: 'If hosting caps speed, we tell you plainly upfront.',
      },
    ],
  },
  processSection: {
    id: 'speed-process',
    eyebrow: 'Our Optimisation Process',
    title: 'Four controlled steps protecting uptime and checkout stability.',
    description: 'Encrypted backup first, staging implementation second, regression QA before launch.',
    steps: [
      {
        step: '01.',
        title: 'Baseline Audit & Full Backup',
        summary: 'Benchmark mobile/desktop waterfalls, TTFB, and SQL queries, then secure a backup.',
        deliverable: 'Bottleneck diagnosis brief',
      },
      {
        step: '02.',
        title: 'Isolated Staging Optimisation',
        summary: 'Apply WebP compression, asset dequeuing, DB cleanup, and cache rules on staging.',
        deliverable: 'Verified staging build',
      },
      {
        step: '03.',
        title: 'Functional & Vital Regression QA',
        summary: 'Test menus, forms, and WooCommerce checkouts alongside Core Web Vitals metrics.',
        deliverable: 'Before / after comparison',
      },
      {
        step: '04.',
        title: 'Deployment & Ongoing Hygiene Options',
        summary: 'Deploy safely to live with editor media guidelines preventing future asset bloat.',
        deliverable: 'Live rollout & summary notes',
      },
    ],
  },
  whyChooseSection: {
    id: 'why-wpcarepoint-speed',
    eyebrow: 'Why Trust WPCarePoint With Speed',
    title: 'Measured engineering rather than automated plugin checklists.',
    description: 'Tuned around your actual theme, plugins, forms, and revenue risk.',
    items: [
      {
        index: '01.',
        title: 'Diagnostics Before Prescriptions',
        summary: 'Inspect real waterfalls, SQL queries, and script execution—never blind presets.',
        standard: 'Evidence-Led Tuning',
      },
      {
        index: '02.',
        title: 'Safe for WooCommerce & Forms',
        summary: 'Strict exclusions and live QA protect dynamic carts, nonces, and payments.',
        standard: 'Checkout & Form Integrity',
      },
      {
        index: '03.',
        title: 'One-Off Available — Zero Lock-In',
        summary: 'Book a standalone speed cleanup anytime, or add ongoing Care Plans later.',
        standard: 'One-Off or Care Plan',
      },
      {
        index: '04.',
        title: 'Connected SEO & Build Expertise',
        summary: 'Where theme rebuilds or technical SEO beat patching legacy debt, we handle both.',
        standard: 'Speed · Code · SEO',
      },
    ],
  },
  faqSection: {
    id: 'service-faq',
    eyebrow: 'WordPress Speed FAQ',
    title: 'Clear answers for UK businesses evaluating speed optimisation.',
    description: 'Direct facts on PageSpeed scores, staging safety, plugins, hosting, and pricing.',
    faqs: [
      {
        id: 'ws-faq-1',
        question: 'Can you guarantee a specific PageSpeed Insights score or Google ranking jump?',
        answer:
          'No honest agency guarantees exact PageSpeed scores (like 100/100) or Google rankings. Scores vary with third-party embeds and network latency; we guarantee verified removal of real bottlenecks.',
      },
      {
        id: 'ws-faq-2',
        question: 'Will speed optimisation break my site layout, contact forms, or WooCommerce checkout?',
        answer:
          'No. All tuning runs after an off-site backup inside isolated staging, with dynamic sessions, baskets, and checkouts excluded from page caching and tested before release.',
      },
      {
        id: 'ws-faq-3',
        question: 'Can you just install a caching plugin instead of manual speed work?',
        answer:
          'Caching plugins cannot fix oversized hero images, bloated wp_options database tables, slow shared PHP, or heavy page builders. We fix both the underlying bottlenecks and caching together.',
      },
      {
        id: 'ws-faq-4',
        question: 'Do we have to sign up for a monthly Care Plan to book WordPress Speed Optimisation?',
        answer:
          'No. Email your URL to wpcarepoint@gmail.com for a standalone one-off speed engagement, with optional Care Plans available later if wanted.',
      },
      {
        id: 'ws-faq-5',
        question: 'What if our hosting server itself is causing slow response times (TTFB)?',
        answer:
          'Our audit isolates WordPress code overhead from server TTFB. If shared hosting CPU or PHP limits hold speed back, we explain options transparently before suggesting any move.',
      },
      {
        id: 'ws-faq-6',
        question: 'How do we get a quote or start a WordPress speed review?',
        answer:
          'Email your website URL and performance symptoms to wpcarepoint@gmail.com. We inspect your setup and reply in writing with transparent scope.',
      },
    ],
  },
  relatedSection: {
    eyebrow: 'Connected Services & Diagnostics Guide',
    title: 'Pair speed tuning with care plans, technical SEO, and TTFB analysis',
    items: [
      {
        eyebrow: 'Monthly Stewardship',
        title: 'Website Care & Technical Support',
        description:
          'Staging-tested updates, off-site backups, and recurring Core Web Vitals checks.',
        ctaLabel: 'See staging-tested WordPress care',
        targetType: 'route',
        href: '/services/website-care-support/',
      },
      {
        eyebrow: 'Crawl & Structure',
        title: 'Search Engine Optimisation (SEO)',
        description:
          'Strengthen crawl hygiene, canonicals, and clean site structure alongside faster pages.',
        ctaLabel: 'Strengthen crawl & technical SEO',
        targetType: 'route',
        href: '/services/search-engine-optimisation/',
      },
      {
        eyebrow: 'UK Technical Guide',
        title: 'WordPress Speed Audit: TTFB & Database UK',
        description:
          'Diagnose wp_options autoload bloat, PHP overhead, and slow UK hosting response times.',
        ctaLabel: 'Read the TTFB & database speed guide',
        targetType: 'route',
        href: '/blog/wordpress-speed-audit-ttfb-database-uk/',
      },
    ],
  },
  ctaSection: {
    eyebrow: 'Request a WordPress Speed Review',
    headline: 'Identify what is genuinely slowing down your WordPress site.',
    description:
      'Email your website URL and symptoms to wpcarepoint@gmail.com for direct engineering review.',
    mailtoSubject: 'WordPress Speed Optimisation Enquiry',
    primaryButtonLabel: 'Send Speed Enquiry',
  },
};
