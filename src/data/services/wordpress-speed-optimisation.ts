import type { DedicatedServicePageConfig } from '../servicePageTypes';

export const WP_SPEED_OPTIMISATION_PAGE_DATA: DedicatedServicePageConfig = {
  id: 'wordpress-speed-optimisation',
  routePath: '/wordpress-speed-optimisation/',
  canonicalUrl: 'https://wpcarepoint.co.uk/wordpress-speed-optimisation/',
  metaTitle: 'WordPress Speed Optimisation UK — CWV',
  metaDescription:
    'Staging-tested WordPress speed optimisation for UK sites. Improve Core Web Vitals (LCP, INP, CLS), caching, images and database hygiene. Enquire now.',
  serviceSchemaName: 'WordPress Speed Optimisation',
  breadcrumbLabel: 'WordPress Speed Optimisation',
  hero: {
    eyebrow: 'WordPress Performance Engineering · UK',
    headline: 'WordPress speed optimisation driven by real diagnostics.',
    description:
      'We trace genuine slowdowns across your theme, plugins, media, database, and UK hosting—fixing bottlenecks safely on staging.',
    primaryCtaLabel: 'Book a Speed Consultation',
    secondaryCtaLabel: 'Why Speed Matters',
    secondaryCtaTargetId: 'why-speed-matters',
    imageUrl: '/src/assets/images/wp_speed_analytics_1795994146824.jpg',
    imageAlt:
      'Studio monitor displaying Web Performance Dashboard with Core Web Vitals, waterfall charts, and LCP/CLS telemetry',
    imageCaption: 'Staging-tested speed engineering · Safe for business sites & WooCommerce',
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
      'Stacking extra caching plugins rarely fixes slow TTFB, uncropped images, or autoloaded SQL bloat—and often breaks forms or WooCommerce baskets.',
      'We profile what actually delays your pages on UK mobile connections, apply clean fixes on staging, and document every change in plain English.',
    ],
    asideEyebrow: 'Honest Engineering Standards',
    asideTitle: 'Measured progress without artificial score tricks',
    asidePoints: [
      {
        title: 'No Brittle Script-Delay Hacks',
        detail:
          'We never break menus, consent banners, or real UX just to game synthetic lab scores.',
      },
      {
        title: 'Plain-English Diagnostics',
        detail:
          'We pinpoint whether delays stem from oversized media, plugins, or server TTFB.',
      },
      {
        title: 'Realistic Outcomes',
        detail:
          'Verifiable technical speed gains reported transparently without fabricated guarantees.',
      },
    ],
  },
  capabilitiesSection: {
    id: 'common-issues',
    eyebrow: 'Common WordPress Performance Issues',
    title: 'Four frequent culprits that slow down established UK WordPress websites.',
    description:
      'Over months of updates and marketing additions, clean sites accumulate quiet overhead. Here is where performance typically degrades first.',
    items: [
      {
        index: '01.',
        title: 'Unoptimised Images & Oversized Media',
        subtitle: 'Heavy JPEGs/PNGs · Missing Dimensions',
        summary:
          'Multi-megabyte photographs uploaded straight from cameras or stock libraries inflate mobile downloads and cause sudden layout jumps as images finally paint.',
        points: [
          'Large desktop banners served unchanged to 390px mobile screens',
          'Missing explicit width/height attributes causing Layout Shift (CLS)',
          'Legacy JPEG/PNG payloads where WebP or AVIF halves transfer weight',
        ],
      },
      {
        index: '02.',
        title: 'Render-Blocking CSS, Fonts & Script Bloat',
        subtitle: 'Page Builders · Unused Plugin Assets',
        summary:
          'Many WordPress themes and builders load dozens of stylesheets, icon packs, and JavaScript libraries on every single page—even where those widgets are never used.',
        points: [
          'Contact-form, slider, or WooCommerce assets firing globally on brochure pages',
          'Unoptimised external font families blocking initial headline text visibility',
          'Heavy third-party marketing trackers queuing work on the browser main thread',
        ],
      },
      {
        index: '03.',
        title: 'Database Overhead & Autoload Bloat',
        subtitle: 'wp_options · Stale Transients · Revisions',
        summary:
          'Even deleted plugins often leave scheduled tasks and oversized configuration rows inside wp_options, forcing MySQL to load redundant megabytes on every page request.',
        points: [
          'Excessive autoloaded rows stalling PHP execution before HTML renders',
          'Thousands of unpruned post revisions, orphan metadata, and expired transients',
          'WooCommerce action-scheduler queues or unindexed legacy order tables',
        ],
      },
      {
        index: '04.',
        title: 'Missing Caching or Hosting Bottlenecks',
        subtitle: 'High TTFB · Outdated PHP · Conflicting Rules',
        summary:
          'Without aligned server caching, OPcache, modern PHP execution, or CDN edge rules, WordPress rebuilds identical HTML from scratch for every single visitor.',
        points: [
          'Slow Time to First Byte (TTFB) from overloaded shared hosting plans',
          'Legacy PHP versions missing modern memory and performance gains',
          'Misconfigured cache rules breaking logged-in sessions or shopping baskets',
        ],
      },
    ],
  },
  technicalSection: {
    id: 'optimisation-layers',
    eyebrow: 'WordPress Speed Optimisation Services',
    title: 'Targeted optimisation across every technical layer—from Core Web Vitals to server response.',
    description:
      'Each layer is profiled, applied on an isolated staging copy, and regression-tested alongside interactive forms and checkouts.',
    pillars: [
      {
        id: 'cwv-tuning',
        index: '01.',
        eyebrow: 'Core Web Vitals & Performance Discipline',
        title: 'Addressing Largest Contentful Paint (LCP), INP, and CLS cleanly',
        summary:
          'Google evaluates real visitor responsiveness through Core Web Vitals. We fix how pages deliver critical above-the-fold elements without compromising visual stability or accessibility.',
        bullets: [
          'Prioritising above-the-fold hero imagery (fetchpriority="high", zero lazy-load traps)',
          'Reserving explicit media and embed space to minimise Cumulative Layout Shift (CLS)',
          'Trimming heavy DOM nesting and main-thread JavaScript stalling Interaction to Next Paint (INP)',
          'Auditing third-party chat, booking, or embed scripts that degrade mobile responsiveness',
        ],
        calloutLabel: 'Transparency Note',
        calloutText:
          'Real-world field speed depends on user device and network—never trust blanket "guaranteed 100/100" claims.',
      },
      {
        id: 'image-media',
        index: '02.',
        eyebrow: 'Image & Media Optimisation',
        title: 'Faster visual delivery through WebP / AVIF and responsive sizing',
        summary:
          'Images typically represent the largest byte weight on business websites. We standardise asset dimensions and modern encoding formats without visibly degrading photography.',
        bullets: [
          'Batch and automated conversion to WebP (and AVIF where supported cleanly)',
          'Generating accurate WordPress srcset thumbnails for desktop, tablet, and mobile viewports',
          'Ensuring appropriate lazy loading below the fold while keeping hero images immediate',
          'Replacing heavy animated media or oversized vector payloads cleanly',
        ],
        calloutLabel: 'Visual Fidelity',
        calloutText: 'Sharp retina clarity retained alongside smaller UK mobile payloads.',
      },
      {
        id: 'caching-cdn',
        index: '03.',
        eyebrow: 'Caching & Edge Configuration',
        title: 'Clean page caching, asset rules, and Cloudflare alignment',
        summary:
          'Effective caching cuts repeat server work drastically when configured cleanly around WordPress login states, nonce tokens, and WooCommerce baskets.',
        bullets: [
          'Configured full-page HTML caching with safe WooCommerce cart/checkout exclusions',
          'Long-lived browser cache headers for immutable CSS, JavaScript, and font assets',
          'Brotli / Gzip text compression and HTTP/2–HTTP/3 verification via Cloudflare CDN',
          'Eliminating duplicate or conflicting caching plugins fighting over .htaccess rules',
        ],
        calloutLabel: 'Safe Exclusions',
        calloutText: 'Forms, nonces, and basket sessions are tested after every cache adjustment.',
      },
      {
        id: 'database-code-hosting',
        index: '04.',
        eyebrow: 'Database, Code & Hosting Considerations',
        title: 'Trimming internal bloat and advising honestly on UK hosting constraints',
        summary:
          'Software tuning reaches a natural ceiling if server CPU, PHP workers, or database I/O are underspecified. We clean WordPress internals and give clear hosting guidance where warranted.',
        bullets: [
          'Auditing slow plugins, wp_options autoload size, post revisions, and stale cron jobs',
          'Enabling WooCommerce High-Performance Order Storage (HPOS) where appropriate',
          'Reviewing PHP version compatibility (e.g. PHP 8.2 / 8.3+), OPcache, and object cache options',
          'Honest advice across hosts such as 20i, Krystal, SiteGround UK, or Cloudflare without forced upsells',
        ],
        calloutLabel: 'Right-Sized Advice',
        calloutText:
          'If hosting hardware is the real bottleneck, we tell you plainly rather than billing for endless tweaks.',
      },
    ],
  },
  processSection: {
    id: 'speed-process',
    eyebrow: 'Our Optimisation Process',
    title: 'Four controlled steps protecting live uptime and checkout stability.',
    description:
      'No blind live-site edits. Every speed engagement runs from an encrypted backup through isolated staging verification before release.',
    steps: [
      {
        step: '01.',
        title: 'Baseline Audit & Full Backup',
        summary:
          'We benchmark key templates across mobile and desktop, inspect server TTFB, profile slow plugins and SQL queries, and take an encrypted backup before changing anything.',
        deliverable: 'Written bottleneck diagnosis',
      },
      {
        step: '02.',
        title: 'Isolated Staging Optimisation',
        summary:
          'Image compression, script dequeuing, database hygiene, and caching configuration are implemented safely on staging—keeping your live site untouched.',
        deliverable: 'Staging build for verification',
      },
      {
        step: '03.',
        title: 'Functional & Vital Regression QA',
        summary:
          'Navigation menus, responsive layouts, enquiry forms, search, and WooCommerce checkouts are tested alongside Core Web Vitals checks to verify zero broken features.',
        deliverable: 'Before / after technical summary',
      },
      {
        step: '04.',
        title: 'Deployment & Ongoing Hygiene Options',
        summary:
          'Approved changes roll out cleanly to production with documented cache/plugin rules so future editors do not reintroduce heavy media bloat.',
        deliverable: 'Clean live deployment & summary',
      },
    ],
  },
  whyChooseSection: {
    id: 'why-wpcarepoint-speed',
    eyebrow: 'Why Trust WPCarePoint With Speed',
    title: 'Measured engineering rather than automated plugin checklists.',
    description:
      'Every WordPress installation has different themes, plugins, and commercial risks—we tune specifically for reliability and speed together.',
    items: [
      {
        index: '01.',
        title: 'Diagnostics Before Prescriptions',
        summary:
          'We inspect actual waterfalls, SQL queries, and script execution rather than applying identical default presets to every site.',
        standard: 'Evidence-Led Tuning',
      },
      {
        index: '02.',
        title: 'Safe for WooCommerce & Forms',
        summary:
          'Aggressive script minification frequently breaks dynamic baskets or CSRF tokens; we configure strict exceptions and test every form live.',
        standard: 'Checkout & Form Integrity',
      },
      {
        index: '03.',
        title: 'One-Off Available — Zero Lock-In',
        summary:
          'Commission a standalone WordPress Speed Optimisation audit and cleanup whenever needed, with optional transition to ongoing Care Plans.',
        standard: 'One-Off or Care Plan Eligible',
      },
      {
        index: '04.',
        title: 'Connected SEO & Build Expertise',
        summary:
          'Where structural theme rebuilds or technical SEO / Schema improvements make more sense than patching legacy code, we handle both under one roof.',
        standard: 'Speed · Code · Technical SEO',
      },
    ],
  },
  faqSection: {
    id: 'service-faq',
    eyebrow: 'WordPress Speed FAQ',
    title: 'Clear answers for business owners evaluating WordPress speed work.',
    description:
      'Realistic expectations around scores, safety, plugins, hosting, and pricing structure.',
    faqs: [
      {
        id: 'ws-faq-1',
        question: 'Can you guarantee a specific PageSpeed Insights score or Google ranking jump?',
        answer:
          'No honest agency can guarantee an exact PageSpeed score (such as 100/100) or guaranteed Google rankings. Lab scores fluctuate based on required third-party scripts (such as payment tools, maps, or consent banners) and server latency, while search rankings depend on competition and content relevance. What we guarantee is systematic elimination of genuine WordPress, asset, database, and caching bottlenecks verified cleanly.',
      },
      {
        id: 'ws-faq-2',
        question: 'Will speed optimisation break my site layout, contact forms, or WooCommerce checkout?',
        answer:
          'Not when handled carefully. All work is performed after creating a full off-site backup and testing inside an isolated staging copy first. We keep dynamic pages, login sessions, baskets, and checkout routes properly excluded from aggressive page caching and test forms directly before release.',
      },
      {
        id: 'ws-faq-3',
        question: 'Can you just install a caching plugin instead of manual speed work?',
        answer:
          'Caching plugins help deliver pre-built HTML faster, but they cannot fix oversized uncropped hero images, bloated autoloaded database tables, conflicting third-party scripts, slow shared PHP servers, or heavy page-builder DOM structures. We tune both the underlying bottleneck and the caching layer cleanly together.',
      },
      {
        id: 'ws-faq-4',
        question: 'Do we have to sign up for a monthly Care Plan to book WordPress Speed Optimisation?',
        answer:
          'No. WordPress Speed Optimisation can be requested as a standalone one-off engagement by emailing your URL to contact@wpcarepoint.co.uk. If you later want proactive monthly updates, encrypted backups, and recurring speed reviews, any of our Website Care tiers can be added cleanly.',
      },
      {
        id: 'ws-faq-5',
        question: 'What if our hosting server itself is causing slow response times (TTFB)?',
        answer:
          'Our baseline diagnostic separates WordPress theme/plugin overhead from server response timing. If your current UK hosting plan lacks adequate CPU, memory, or modern PHP support, we explain the findings transparently and outline practical hosting options before recommending a move.',
      },
      {
        id: 'ws-faq-6',
        question: 'How do we get a quote or start a WordPress speed review?',
        answer:
          'Email your website URL and main performance symptoms to contact@wpcarepoint.co.uk. We review the site structure and respond directly in writing with clear next steps and transparent scoping.',
      },
    ],
  },
  relatedSection: {
    eyebrow: 'Connected WPCarePoint Services',
    title: 'When speed pairs with structural rebuilds or technical SEO',
    items: [
      {
        eyebrow: 'Online Retail',
        title: 'eCommerce & WooCommerce Development',
        description:
          'GBP (£), UK VAT, WooCommerce HPOS, and Stripe SCA stores built lean alongside clean mobile checkout speed.',
        ctaLabel: 'Explore eCommerce Builds',
        targetType: 'route',
        href: '/services/ecommerce-development/',
      },
      {
        eyebrow: 'Monthly Stewardship',
        title: 'Website Care & Technical Support',
        description:
          'Ongoing staging-tested updates, encrypted off-site backups, and recurring Core Web Vitals oversight tailored around your platform.',
        ctaLabel: 'Explore Website Care',
        targetType: 'route',
        href: '/services/website-care-support/',
      },
      {
        eyebrow: 'Technical Guide',
        title: 'WooCommerce Core Web Vitals Guide UK',
        description:
          'Step-by-step staging checklist for LCP, INP, CLS, and cache exclusions without breaking cart or Stripe SCA.',
        ctaLabel: 'Read Speed Guide',
        targetType: 'route',
        href: '/blog/woocommerce-core-web-vitals-guide-uk/',
      },
    ],
  },
  ctaSection: {
    eyebrow: 'Request a WordPress Speed Review',
    headline: 'Identify what is genuinely slowing down your WordPress site.',
    description:
      'Send your website URL and any noticeable performance or checkout symptoms to contact@wpcarepoint.co.uk. Every audit enquiry is reviewed directly by engineering—no automated bots or pressure sales calls.',
    mailtoSubject: 'WordPress Speed Optimisation Enquiry',
    primaryButtonLabel: 'Send Speed Enquiry',
  },
};
