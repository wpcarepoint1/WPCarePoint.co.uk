import type { DedicatedServicePageConfig } from '../servicePageTypes';

export const SEARCH_ENGINE_OPTIMISATION_PAGE_DATA: DedicatedServicePageConfig = {
  id: 'search-engine-optimisation',
  routePath: '/services/search-engine-optimisation/',
  canonicalUrl: 'https://wpcarepoint.co.uk/services/search-engine-optimisation/',
  metaTitle: 'Technical & On-Page SEO Services UK | WPCarePoint',
  metaDescription:
    'Technical SEO for UK websites: crawl hygiene, canonicals, safe 301 migrations, site architecture and Schema.org markup without ranking gimmicks.',
  serviceSchemaName: 'Search Engine Optimisation (SEO)',
  breadcrumbLabel: 'Search Engine Optimisation',
  hero: {
    eyebrow: 'Supporting Service · Technical & On-Page SEO (UK)',
    headline: 'Technical & on-page SEO rooted in clean WordPress site structure.',
    description:
      'Crawl hygiene, canonicals, safe 301 migrations, semantic headings, and Schema.org markup—built honestly with zero ranking gimmicks.',
    primaryCtaLabel: 'Request SEO Review',
    secondaryCtaLabel: 'Who This Suits',
    secondaryCtaTargetId: 'seo-suitability',
    imageUrl: '/src/assets/images/seo_ai_search_graph_1796933257258.jpg',
    imageAlt:
      'Minimalist studio monitor showing structured Schema.org entity graph and clean UK search crawl architecture',
    imageCaption: 'Technical SEO, SXO & semantic HTML · Search Console led',
    standards: [
      { label: 'Core Focus', value: 'Technical · On-Page · SXO' },
      { label: 'Markup Discipline', value: 'Validated Schema.org JSON-LD' },
      { label: 'Migration Safety', value: '301 & 410 URL Governance' },
      { label: 'Ethical Standard', value: 'Zero Fake Ranking Promises' },
    ],
  },
  jumpLinks: [
    { label: 'Overview', targetId: 'service-intro' },
    { label: 'Suitability', targetId: 'seo-suitability' },
    { label: 'Capabilities', targetId: 'seo-capabilities' },
    { label: 'Problems Fixed', targetId: 'seo-problems' },
    { label: 'Technical Depth', targetId: 'seo-technical' },
    { label: 'FAQ', targetId: 'service-faq' },
    { label: 'Enquire', targetId: 'contact' },
  ],
  sectionOrder: [
    'intro',
    'suitability',
    'capabilities',
    'problems',
    'technical',
    'process',
    'whyChoose',
  ],
  capabilitiesLayout: 'grid-2x2',
  introSection: {
    id: 'service-intro',
    eyebrow: 'Search Engineering Perspective',
    title: 'Replacing superficial plugin scores with solid site structure.',
    paragraphs: [
      'Green SEO plugin lights cannot fix duplicate archives, broken canonicals, or slow mobile templates.',
      'We repair crawl paths in code, structure British English (en-GB) service pages, and deploy validated Schema.org JSON-LD without fabricated ranking promises.',
    ],
    asideEyebrow: 'Realistic Scope Boundaries',
    asideTitle: 'What SEO engineering delivers',
    asidePoints: [
      {
        title: 'Evidence Before Adjustments',
        detail: 'Priorities come from live templates and Search Console data.',
      },
      {
        title: 'Honest Commercial Language',
        detail: 'Remove verifiable crawl blocks without claiming #1 spots.',
      },
      {
        title: 'Connected to AI Search (AIO / GEO)',
        detail: 'Clean SEO hygiene builds the base for AI discovery.',
      },
    ],
  },
  suitabilitySection: {
    id: 'seo-suitability',
    eyebrow: 'Who This Service Is Suitable For',
    title: 'Right-sized Search Engine Optimisation for UK organisations.',
    description: 'Matching technical SEO, AI search readiness, or speed tuning to your primary bottleneck.',
    goodFitTitle: 'Ideal for businesses needing:',
    goodFit: [
      {
        title: 'Established Sites Losing Visibility',
        detail: 'Unindexed service pages, duplicate URLs, or messy redirects after redesigns.',
      },
      {
        title: 'Websites Preparing for a Redesign or Domain Change',
        detail: 'Mapped single-hop 301 redirects and canonical hygiene before launch.',
      },
      {
        title: 'B2B, Trade & Retail Teams Clarifying Hierarchy',
        detail: 'Consolidate thin, competing pages into clear UK buyer intent tracks.',
      },
      {
        title: 'Engineering Fixes Over Monthly Fluff',
        detail: 'HTML, Schema.org, sitemap, and Core Web Vitals fixes written directly in code.',
      },
    ],
    considerOtherTitle: 'When a companion service fits better:',
    considerOther: [
      {
        label: 'SEO & AI Search Optimisation (AIO / GEO)',
        routePath: '/services/ai-search-optimisation/',
        note: 'Focus on entity clarity and generative answers for ChatGPT, Gemini, and Claude.',
      },
      {
        label: 'WordPress Speed Optimisation',
        routePath: '/wordpress-speed-optimisation/',
        note: 'Start here when slow Core Web Vitals (LCP, INP, CLS) or TTFB hurt UX.',
      },
      {
        label: 'Digital Marketing & Online Growth',
        routePath: '/services/digital-marketing-online-growth/',
        note: 'Align search visibility with conversion-focused landing pages and CTAs.',
      },
    ],
  },
  capabilitiesSection: {
    id: 'seo-capabilities',
    eyebrow: 'Core SEO Capabilities & Deliverables',
    title: 'Four structured layers strengthening crawling, relevance, and conversions.',
    description: 'Clean indexation, unambiguous page scope, and clear enquiry routes.',
    items: [
      {
        index: '01.',
        title: 'Technical SEO & Crawl Governance',
        subtitle: 'Indexation · Canonicals · Sitemaps · Status Codes',
        summary: 'Repair server, template, and metadata signals governing how Google UK indexes URLs.',
        points: [
          'XML sitemap, robots.txt, and meta-robots hygiene',
          'Canonical fixes for parameter URLs and tag archive bloat',
          'Single-hop 301 redirects and HTTP 410 Gone cleanup',
        ],
      },
      {
        index: '02.',
        title: 'On-Page Architecture & Heading Discipline',
        subtitle: 'HTML Semantics · Meta Titles · Topic Grouping',
        summary: 'Align titles, single H1s, H2/H3 outlines, and copy with real UK buyer queries.',
        points: [
          'Single H1 and logical H2/H3 outline on every template',
          'Unique titles and meta descriptions within pixel limits',
          'Merge overlapping pages to stop keyword cannibalisation',
        ],
      },
      {
        index: '03.',
        title: 'Content & Search Experience Optimisation (SXO)',
        subtitle: 'Search Intent · Readability · Enquiry Flow',
        summary: 'Pair concise copy, clear FAQs, and internal links so organic clicks turn into leads.',
        points: [
          'Direct en-GB answers without repetitive keyword stuffing',
          'Clear hub-to-service and contact internal linking',
          'Remove mobile layout friction on key entry pages',
        ],
      },
      {
        index: '04.',
        title: 'Schema.org JSON-LD & AI Visibility Alignment',
        subtitle: 'Structured Entities · Visible Parity · AIO Ready',
        summary: 'Deploy validated JSON-LD matching rendered UK business facts and FAQs 1:1.',
        points: [
          'Organisation, Service, BreadcrumbList, and FAQPage graphs',
          'Strict 1:1 parity with visible page content',
          'Zero deceptive review markup violating Google spam rules',
        ],
      },
    ],
  },
  problemsSection: {
    id: 'seo-problems',
    eyebrow: 'Common SEO Problems We Address',
    title: 'Fixing structural faults that hold organic visibility back.',
    description: 'Concrete technical defects and how we resolve them cleanly.',
    layout: 'comparison-rows',
    items: [
      {
        index: '01.',
        problem: 'Index Bloat & Duplicate Archive URLs',
        impact: 'Author archives, attachment pages, and parameters waste Googlebot crawl budget.',
        solution: 'Enforce canonicals, prune thin sitemaps, and apply accurate noindex tags.',
        boundaryNote: 'Verified in Search Console',
      },
      {
        index: '02.',
        problem: 'Broken Redirects & Unmapped Site Rebuilds',
        impact: 'Unmapped URL changes drop established UK backlinks onto 404 errors.',
        solution: 'Map single-hop 301s to closest targets and serve 410 Gone for obsolete spam.',
        boundaryNote: 'Protects domain equity',
      },
      {
        index: '03.',
        problem: 'Service Overlap & Unclear Page Intent',
        impact: 'Competing thin pages confuse Google UK and lower buyer click confidence.',
        solution: 'Assign one clear commercial scope per URL with structured cross-links.',
        boundaryNote: 'Aligned to capabilities',
      },
      {
        index: '04.',
        problem: 'Slow Mobile Rendering & Layout Instability',
        impact: 'Heavy builder CSS and uncropped images degrade Core Web Vitals and bounce users.',
        solution: 'Trim render-blocking assets and pair responsive images with SXO fixes.',
        boundaryNote: 'Pairs with Speed service',
      },
    ],
  },
  technicalSection: {
    id: 'seo-technical',
    eyebrow: 'How Technical SEO Integrates With Engineering',
    title: 'Built directly into themes, templates, and deployment pipelines.',
    description: 'Code-level execution across semantic HTML, speed headers, and UK entity signals.',
    pillars: [
      {
        id: 'crawl-render-clarity',
        index: '01.',
        eyebrow: 'Crawlability & Clean Code',
        title: 'Fast HTML delivery that crawlers parse effortlessly',
        summary: 'Static or server-rendered semantic HTML beats bloated client-only DOM wrappers.',
        bullets: [
          'Semantic landmarks and native anchor links everywhere',
          'Full copy and JSON-LD shipped in initial static HTML',
          'Consistent en-GB hreflang and HTTPS/host canonicals',
        ],
        calloutLabel: 'Structural Hygiene',
        calloutText: 'Full content visible in the initial HTML payload.',
      },
      {
        id: 'uk-local-entity',
        index: '02.',
        eyebrow: 'UK Geographic & Service Signals',
        title: 'Clear UK positioning without spammy doorway pages',
        summary: 'Reinforce real British address and service coverage instead of cloned town spam.',
        bullets: [
          'Verified base in Nutfield, Surrey serving all UK nations',
          'Consistent en-GB spelling, GBP (£), and UK GDPR context',
          'Clear descriptions built for how British buyers evaluate teams',
        ],
        calloutLabel: 'Quality Over Volume',
        calloutText: 'Authentic UK entities beat automated city-swap pages.',
      },
    ],
  },
  processSection: {
    id: 'delivery-process',
    eyebrow: 'Our SEO Working Approach',
    title: 'Four methodical steps prioritised around practical impact.',
    description: 'Honest diagnostics first, staging verification second, clean documentation on handover.',
    steps: [
      {
        step: '01.',
        title: 'Technical & Content Audit',
        summary: 'Inspect Search Console indexing, speed metrics, template markup, and page intent.',
        deliverable: 'Prioritised audit brief',
      },
      {
        step: '02.',
        title: 'Structure & URL Planning',
        summary: 'Confirm URL hierarchy, metadata rewrites, Schema graphs, and 301 maps in writing.',
        deliverable: 'Agreed URL & metadata plan',
      },
      {
        step: '03.',
        title: 'Staging Implementation',
        summary: 'Apply semantic HTML, copy edits, JSON-LD, and speed fixes safely on staging.',
        deliverable: 'Staging QA & markup checks',
      },
      {
        step: '04.',
        title: 'Live Rollout & Index Check',
        summary: 'Verify live XML sitemaps, canonicals, and HTTP status codes at release.',
        deliverable: 'Live verification summary',
      },
    ],
  },
  whyChooseSection: {
    id: 'why-wpcarepoint-seo',
    eyebrow: 'Why Work With WPCarePoint',
    title: 'Real engineering implementation paired with transparent search ethics.',
    description: 'Direct access to engineers fluent in WordPress internals, speed, and search.',
    items: [
      {
        index: '01.',
        title: 'Fixes Implemented, Not Just Listed',
        summary: 'We write the clean templates, Schema.org, and redirects—not just a 60-page PDF.',
        standard: 'End-to-End Execution',
      },
      {
        index: '02.',
        title: 'Transparent Reporting Without Hype',
        summary: 'Clear focus on crawl health, index coverage, and conversion clarity without vanity metrics.',
        standard: 'Honest UK Practice',
      },
      {
        index: '03.',
        title: 'Built-In Speed & Accessibility Care',
        summary: 'Every SEO update respects Core Web Vitals and WCAG 2.2 AA readability.',
        standard: 'Performance Safe',
      },
      {
        index: '04.',
        title: 'Seamless AI Search Integration',
        summary: 'Clean SEO foundations feed directly into entity clarity for ChatGPT and Gemini.',
        standard: 'SEO + AIO / GEO Ready',
      },
    ],
  },
  faqSection: {
    id: 'service-faq',
    eyebrow: 'Search Engine Optimisation FAQ',
    title: 'Straightforward questions about our UK SEO approach.',
    description: 'Honest expectations on guarantees, SEO plugins, AI search, and audits.',
    faqs: [
      {
        id: 'seo-svc-faq-1',
        question: 'Can you guarantee first-page Google rankings or exact organic traffic targets?',
        answer:
          'No. Google algorithms and market competition sit outside any agency’s control. We guarantee clean technical execution, crawl hygiene, Schema.org accuracy, and buyer-focused UK pages.',
      },
      {
        id: 'seo-svc-faq-2',
        question: 'How does this Search Engine Optimisation page differ from SEO & AI Search Optimisation?',
        answer:
          'This page covers technical crawlability, on-page structure, and SXO conversion clarity. Our AI Search track deepens entity markup, AIO, and GEO for generative search tools.',
      },
      {
        id: 'seo-svc-faq-3',
        question: 'Do we need a separate plugin like Yoast or Rank Math, or is that enough on its own?',
        answer:
          'Yoast or Rank Math help manage titles and sitemaps, but plugins alone cannot fix slow themes, duplicate URLs, broken headings, or thin copy. We address both code and settings.',
      },
      {
        id: 'seo-svc-faq-4',
        question: 'Do you offer one-off technical SEO audits and cleanups without monthly contracts?',
        answer:
          'Yes. Many UK clients commission a standalone technical audit and migration cleanup first, with zero mandatory monthly tie-in.',
      },
      {
        id: 'seo-svc-faq-5',
        question: 'How do we request an SEO assessment for our existing website?',
        answer:
          'Email your website URL, core services, and Search Console concerns to wpcarepoint@gmail.com for direct written feedback.',
      },
    ],
  },
  relatedSection: {
    eyebrow: 'Related Services & Migration Guide',
    title: 'Connect technical SEO with AI search, conversion pages, and 301 safety',
    items: [
      {
        eyebrow: 'AI Visibility Track',
        title: 'AI Search Optimisation (AIO & GEO)',
        description:
          'Entity clarity and generative answer formatting for ChatGPT, Gemini, and Claude.',
        ctaLabel: 'Prepare for AI search (AIO & GEO)',
        targetType: 'route',
        href: '/services/ai-search-optimisation/',
      },
      {
        eyebrow: 'Broader Growth',
        title: 'Digital Marketing & Online Growth',
        description:
          'Align organic search visibility with conversion-focused UK landing pages.',
        ctaLabel: 'Align SEO with conversion pages',
        targetType: 'route',
        href: '/services/digital-marketing-online-growth/',
      },
      {
        eyebrow: 'UK Technical Guide',
        title: 'WordPress 301 Redirect Migration Guide UK',
        description:
          'Checklist for single-hop redirects, canonical alignment, and post-launch crawl checks.',
        ctaLabel: 'Read the 301 migration checklist',
        targetType: 'route',
        href: '/blog/wordpress-301-redirect-migration-guide-uk/',
      },
    ],
  },
  ctaSection: {
    eyebrow: 'Request a Practical SEO Review',
    headline: 'Identify and resolve the structural bottlenecks holding back search clarity.',
    description:
      'Email your URL, services, and indexing or migration notes to wpcarepoint@gmail.com for honest review.',
    mailtoSubject: 'Search Engine Optimisation (SEO) Enquiry',
    primaryButtonLabel: 'Send SEO Enquiry',
  },
};
