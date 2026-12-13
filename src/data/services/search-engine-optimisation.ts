import type { DedicatedServicePageConfig } from '../servicePageTypes';

export const SEARCH_ENGINE_OPTIMISATION_PAGE_DATA: DedicatedServicePageConfig = {
  id: 'search-engine-optimisation',
  routePath: '/services/search-engine-optimisation/',
  canonicalUrl: 'https://wpcarepoint.co.uk/services/search-engine-optimisation/',
  metaTitle: 'Technical & On-Page SEO Services UK',
  metaDescription:
    'Honest technical SEO for UK businesses. Crawl hygiene, semantic structure, Schema.org markup and safe 301 migrations without hype. Get in touch.',
  serviceSchemaName: 'Search Engine Optimisation (SEO)',
  breadcrumbLabel: 'Search Engine Optimisation',
  hero: {
    eyebrow: 'Supporting Service · Search Engine Optimisation (UK)',
    headline: 'Search Engine Optimisation rooted in clean technical foundations.',
    description:
      'Crawlable URLs, logical headings, fast mobile delivery, and honest page copy built for UK buyers—with zero fake ranking promises.',
    primaryCtaLabel: 'Request SEO Review',
    secondaryCtaLabel: 'Who This Suits',
    secondaryCtaTargetId: 'seo-suitability',
    imageUrl: '/src/assets/images/seo_ai_search_graph_1796933257258.jpg',
    imageAlt:
      'Minimalist studio monitor showing structured Schema.org entity graph and clean UK search crawl architecture',
    imageCaption:
      'Technical SEO, SXO & semantic HTML discipline · UK Search Console led',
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
      'Green SEO plugin lights mean little when templates output duplicate archives, broken canonicals, or slow mobile payloads.',
      'We fix crawl paths in code, structure clean British English (en-GB) service pages, and implement Schema.org JSON-LD without fabricated ranking promises.',
    ],
    asideEyebrow: 'Realistic Scope Boundaries',
    asideTitle: 'What SEO engineering delivers',
    asidePoints: [
      {
        title: 'Evidence Before Adjustments',
        detail:
          'Priorities come from live template structure and Search Console diagnostics.',
      },
      {
        title: 'Honest Commercial Language',
        detail:
          'We eliminate verifiable technical obstacles without promising #1 spots.',
      },
      {
        title: 'Connected to AI Search (AIO / GEO)',
        detail:
          'Clean SEO structure forms the essential base for modern AI discovery.',
      },
    ],
  },
  suitabilitySection: {
    id: 'seo-suitability',
    eyebrow: 'Who This Service Is Suitable For',
    title: 'Right-sized Search Engine Optimisation for UK organisations investing in durable foundations.',
    description:
      'Understanding whether technical SEO, AI search visibility, or speed engineering solves your immediate bottleneck first.',
    goodFitTitle: 'Ideal for businesses needing:',
    goodFit: [
      {
        title: 'Established WordPress & Business Sites Losing Visibility',
        detail:
          'Sites experiencing declining impressions, unindexed service pages, duplicate URLs, or messy historical redirects after earlier agency handovers.',
      },
      {
        title: 'Websites Preparing for a Redesign or Domain Change',
        detail:
          'Organisations planning new page URLs that require mapped single-hop 301 redirects and canonical hygiene before going live.',
      },
      {
        title: 'B2B, Trade & Retail Teams Clarifying Service Hierarchy',
        detail:
          'Businesses whose core capabilities are buried across thin, overlapping pages or vague brochure copy that fails UK buyer intent.',
      },
      {
        title: 'Teams Seeking Engineering-Level Fixes Over Monthly Fluff',
        detail:
          'Owners who want structural HTML, Schema, sitemap, and Core Web Vitals issues fixed directly in code rather than receiving repetitive checklists.',
      },
    ],
    considerOtherTitle: 'When a companion service fits better:',
    considerOther: [
      {
        label: 'SEO & AI Search Optimisation (AIO / GEO)',
        routePath: '/services/ai-search-optimisation/',
        note: 'Choose this track when your primary goal is entity clarity and generative answer discoverability across ChatGPT, Gemini, and Claude.',
      },
      {
        label: 'WordPress Speed Optimisation',
        routePath: '/wordpress-speed-optimisation/',
        note: 'Start here if slow Core Web Vitals (LCP, INP, CLS) or server response latency are clearly hurting user engagement.',
      },
      {
        label: 'Digital Marketing & Online Growth',
        routePath: '/services/digital-marketing-online-growth/',
        note: 'Explore this track when you want landing architecture, search visibility, and enquiry conversion steps aligned together.',
      },
    ],
  },
  capabilitiesSection: {
    id: 'seo-capabilities',
    eyebrow: 'Core SEO Capabilities & Deliverables',
    title: 'Four structured layers strengthening how search engines crawl, understand, and rank pages.',
    description:
      'Every deliverable targets clean indexation, unambiguous relevance, and confident user progression toward an enquiry.',
    items: [
      {
        index: '01.',
        title: 'Technical SEO & Crawl Governance',
        subtitle: 'Indexation · Canonicals · Sitemaps · Status Codes',
        summary:
          'Diagnosing and repairing the underlying server, template, and metadata signals that determine which pages Google indexes cleanly.',
        points: [
          'Reviewing XML sitemaps, robots.txt directives, and meta-robots indexing rules',
          'Resolving duplicate parameter URLs, tag archive bloat, and conflicting canonicals',
          'Checking single-hop 301 redirect chains and clean 410 Gone responses for dead paths',
        ],
      },
      {
        index: '02.',
        title: 'On-Page Architecture & Heading Discipline',
        subtitle: 'HTML Semantics · Meta Titles · Topic Grouping',
        summary:
          'Structuring individual pages so headings, body explanations, and title metadata match how real UK searchers look for specific services.',
        points: [
          'Strict single-H1 and clean H2/H3 outline across landing, service, and category templates',
          'Distinct non-duplicated meta titles and compelling descriptive summaries',
          'Consolidating overlapping or competing service URLs causing internal cannibalisation',
        ],
      },
      {
        index: '03.',
        title: 'Content & Search Experience Optimisation (SXO)',
        subtitle: 'Search Intent · Readability · Enquiry Flow',
        summary:
          'Aligning written explanations, scannable checklists, FAQs, and internal navigation so clicks convert cleanly into informed enquiries.',
        points: [
          'Structuring UK buyer questions cleanly without repetitive keyword stuffing',
          'Tightening internal link pathways between Services Hub, core tracks, and Contact',
          'Removing mobile UX friction and confusing navigation traps on key entry pages',
        ],
      },
      {
        index: '04.',
        title: 'Schema.org JSON-LD & AI Visibility Alignment',
        subtitle: 'Structured Entities · Visible Parity · AIO Ready',
        summary:
          'Implementing validated JSON-LD markup reflecting genuine business identity, services, breadcrumbs, and visible page facts.',
        points: [
          'Organisation, Service, BreadcrumbList, and visible FAQPage Schema graphs',
          '1:1 factual parity between structured data properties and rendered UK business details',
          'Clean handover readiness into our SEO & AI Search Optimisation track',
        ],
      },
    ],
  },
  problemsSection: {
    id: 'seo-problems',
    eyebrow: 'Common SEO Problems We Address',
    title: 'Diagnosing why well-built websites still underperform in organic search.',
    description:
      'Practical problem-to-solution breakdown showing how structural technical faults restrict organic visibility—and how we resolve them safely.',
    layout: 'comparison-rows',
    items: [
      {
        index: '01.',
        problem: 'Index Bloat & Duplicate Archive URLs',
        impact:
          'WordPress author archives, media attachment pages, and query parameters dilute crawl focus away from commercial service pages.',
        solution:
          'Tighten canonical URLs, prune thin archives from XML sitemaps, and apply accurate noindex directives cleanly.',
        boundaryNote: 'Verified safely in Search Console',
      },
      {
        index: '02.',
        problem: 'Broken Redirects & Unmapped Site Rebuilds',
        impact:
          'Changing URL structures without matching 301 maps leaves established UK backlinks hitting 404 errors or lazy homepage catch-alls.',
        solution:
          'Map legacy URLs carefully to closest relevant replacements via direct single-hop 301 rules—or return clean 410 Gone statuses for genuine obsolete spam.',
        boundaryNote: 'Preserves domain equity safely',
      },
      {
        index: '03.',
        problem: 'Service Overlap & Unclear Page Intent',
        impact:
          'Multiple thin pages chasing similar terms confuse Google UK on which URL should rank, lowering click clarity for prospects.',
        solution:
          'Establish distinct commercial scope per page with clear internal cross-links guiding buyers naturally.',
        boundaryNote: 'Aligned to actual capabilities',
      },
      {
        index: '04.',
        problem: 'Slow Mobile Rendering & Layout Instability',
        impact:
          'Heavy page-builder CSS and uncropped photography degrade Core Web Vitals, pushing visitors back to search results within seconds.',
        solution:
          'Trim render-blocking assets and coordinate responsive media delivery alongside SXO layout fixes.',
        boundaryNote: 'Pairs with Speed Optimisation',
      },
    ],
  },
  technicalSection: {
    id: 'seo-technical',
    eyebrow: 'How Technical SEO Integrates With Engineering',
    title: 'Built directly into themes, templates, and deployment pipelines.',
    description:
      'Rather than bolting patches on top of broken code, technical SEO sits alongside theme engineering, hosting headers, and content hierarchy.',
    pillars: [
      {
        id: 'crawl-render-clarity',
        index: '01.',
        eyebrow: 'Crawlability & Clean Code',
        title: 'Fast HTML delivery that crawlers parse effortlessly',
        summary:
          'Search engines and modern crawlers favour clean semantic HTML over bloated client-only wrappers or deeply nested builder DOM trees.',
        bullets: [
          'Accessible navigation, semantic landmarks, and proper link elements instead of click-handler divs',
          'Static or server-rendered HTML parity ensuring primary copy and Schema load immediately',
          'Consistent hreflang ("en-gb") and canonical host normalisation (HTTPS / non-www or www consistency)',
        ],
        calloutLabel: 'Structural Hygiene',
        calloutText: 'Crawlers see crisp heading levels and complete copy in the initial HTML payload.',
      },
      {
        id: 'uk-local-entity',
        index: '02.',
        eyebrow: 'UK Geographic & Service Signals',
        title: 'Clear UK positioning without spammy doorway pages',
        summary:
          'We avoid churning out thin cloned city pages. Instead, we reinforce genuine British address, terminology, and commercial context cleanly.',
        bullets: [
          'Accurate UK location metadata (Nutfield, Surrey · serving England, Scotland, Wales & Northern Ireland)',
          'Consistent spelling and currency conventions (en-GB, GBP £, UK GDPR)',
          'Genuine service descriptions structured around how British buyers assess partners',
        ],
        calloutLabel: 'Quality Over Volume',
        calloutText: 'Durable authority beats thin automated location-swap pages.',
      },
    ],
  },
  processSection: {
    id: 'delivery-process',
    eyebrow: 'Our SEO Working Approach',
    title: 'Four methodical steps prioritised around practical impact.',
    description:
      'Every SEO engagement starts with honest diagnostics, runs safely through staging verification, and leaves clean documentation for your team.',
    steps: [
      {
        step: '01.',
        title: 'Technical & Content Audit',
        summary:
          'We review Search Console data, URL indexation, page speed behaviour, template markup, and service page intent across your domain.',
        deliverable: 'Prioritised technical audit brief',
      },
      {
        step: '02.',
        title: 'Structure & URL Planning',
        summary:
          'We agree target page structure, metadata rewrites, Schema graph updates, and redirect rules in writing before editing live templates.',
        deliverable: 'Agreed URL & metadata plan',
      },
      {
        step: '03.',
        title: 'Staging Implementation',
        summary:
          'On-page copy refinements, semantic HTML fixes, structured data, and speed adjustments are implemented and verified safely on staging.',
        deliverable: 'Staging QA & markup validation',
      },
      {
        step: '04.',
        title: 'Live Rollout & Index Check',
        summary:
          'Live sitemaps, canonical headers, and response codes are checked immediately on deployment alongside practical handover notes.',
        deliverable: 'Live verification summary',
      },
    ],
  },
  whyChooseSection: {
    id: 'why-wpcarepoint-seo',
    eyebrow: 'Why Work With WPCarePoint',
    title: 'Real engineering implementation paired with transparent search ethics.',
    description:
      'You get direct access to technical people who understand code, speed, WordPress internals, and modern search behaviour together.',
    items: [
      {
        index: '01.',
        title: 'Fixes Implemented, Not Just Listed',
        summary:
          'Instead of leaving you with an intimidating 60-page audit spreadsheet, we actually write the clean template, Schema, and redirect fixes.',
        standard: 'End-to-End Execution',
      },
      {
        index: '02.',
        title: 'Transparent Reporting Without Hype',
        summary:
          'Clear discussion of crawl hygiene, indexing coverage, and conversion clarity without fabricated guarantees or vanity charts.',
        standard: 'Honest UK Practice',
      },
      {
        index: '03.',
        title: 'Built-In Speed & Accessibility Care',
        summary:
          'SEO edits always respect Core Web Vitals speed and WCAG 2.2 AA readability—never bloating pages with heavy tracking bloat.',
        standard: 'Performance Safe',
      },
      {
        index: '04.',
        title: 'Seamless AI Search Integration',
        summary:
          'Your SEO foundations feed naturally into structured entity clarity for ChatGPT, Gemini, and modern search synthesis tools.',
        standard: 'SEO + AIO / GEO Ready',
      },
    ],
  },
  faqSection: {
    id: 'service-faq',
    eyebrow: 'Search Engine Optimisation FAQ',
    title: 'Straightforward questions about our UK SEO approach.',
    description:
      'Honest expectations on timelines, guarantees, WordPress SEO plugins, and how this connects to AI Search.',
    faqs: [
      {
        id: 'seo-svc-faq-1',
        question: 'Can you guarantee first-page Google rankings or exact organic traffic targets?',
        answer:
          'No. Google rankings depend on external algorithm updates, competitor activity, backlink history, and market demand that no agency controls. We guarantee thorough technical execution, clean crawl hygiene, accurate structured data, and clear service pages aligned with genuine UK search intent.',
      },
      {
        id: 'seo-svc-faq-2',
        question: 'How does this Search Engine Optimisation page differ from SEO & AI Search Optimisation?',
        answer:
          'Search Engine Optimisation focuses comprehensively on traditional technical SEO, crawl governance, on-page heading and content structure, and SXO enquiry clarity. SEO & AI Search Optimisation goes deeper on consolidated entity structure, AIO, and Generative Engine Optimisation (GEO) for AI assistants. Both tracks reinforce each other cleanly.',
      },
      {
        id: 'seo-svc-faq-3',
        question: 'Do we need a separate plugin like Yoast or Rank Math, or is that enough on its own?',
        answer:
          'WordPress SEO plugins help editors edit titles, descriptions, and sitemaps easily, which can be very useful. However, plugins alone cannot repair slow themes, thin page copy, broken heading hierarchies, duplicate URL generation, or poor server response times. We fix both the underlying code and plugin configuration cleanly.',
      },
      {
        id: 'seo-svc-faq-4',
        question: 'Do you offer one-off technical SEO audits and cleanups without monthly contracts?',
        answer:
          'Yes. Many clients commission a standalone technical SEO audit and remediation project—especially around migrations, redesigns, or recovering from historical errors—and then decide independently whether ongoing support makes sense.',
      },
      {
        id: 'seo-svc-faq-5',
        question: 'How do we request an SEO assessment for our existing website?',
        answer:
          'Email your domain URL, core commercial services, and any known Search Console or migration concerns to contact@wpcarepoint.co.uk. We review your public pages and respond directly in writing.',
      },
    ],
  },
  relatedSection: {
    eyebrow: 'Related Services & Next Steps',
    title: 'Connect search visibility with AI discovery, speed, and growth alignment',
    items: [
      {
        eyebrow: 'AI Visibility Track',
        title: 'SEO & AI Search Optimisation',
        description:
          'Consolidated AIO & GEO optimisation ensuring ChatGPT, Gemini, and modern search engines interpret your UK services accurately.',
        ctaLabel: 'Explore AI Search Readiness',
        targetType: 'route',
        href: '/services/ai-search-optimisation/',
      },
      {
        eyebrow: 'Core Web Vitals',
        title: 'WordPress Speed Optimisation',
        description:
          'Diagnose and resolve slow TTFB, render-blocking scripts, and image weight supporting Google page-experience signals.',
        ctaLabel: 'Explore Speed Optimisation',
        targetType: 'route',
        href: '/wordpress-speed-optimisation/',
      },
      {
        eyebrow: 'Broader Growth',
        title: 'Digital Marketing & Online Growth',
        description:
          'Align organic search visibility with conversion-focused landing pages and clear user enquiry pathways.',
        ctaLabel: 'Explore Online Growth',
        targetType: 'route',
        href: '/services/digital-marketing-online-growth/',
      },
    ],
  },
  ctaSection: {
    eyebrow: 'Request a Practical SEO Review',
    headline: 'Identify and resolve the structural bottlenecks holding back search clarity.',
    description:
      'Send your domain URL, core commercial services, and any migration or indexing concerns to contact@wpcarepoint.co.uk. We respond directly in writing with honest observations.',
    mailtoSubject: 'Search Engine Optimisation (SEO) Enquiry',
    primaryButtonLabel: 'Send SEO Enquiry',
  },
};
