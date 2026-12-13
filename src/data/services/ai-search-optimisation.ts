import type { DedicatedServicePageConfig } from '../servicePageTypes';

export const AI_SEARCH_OPTIMISATION_PAGE_DATA: DedicatedServicePageConfig = {
  id: 'ai-search-optimisation',
  routePath: '/services/ai-search-optimisation/',
  canonicalUrl: 'https://wpcarepoint.co.uk/services/ai-search-optimisation/',
  metaTitle: 'SEO & AI Search Optimisation UK (AIO & GEO)',
  metaDescription:
    'Technical SEO, Schema.org structured data, AIO and GEO for UK websites. Clear entity signals for Google UK and AI search engines. Request an audit.',
  serviceSchemaName: 'SEO & AI Search Optimisation',
  breadcrumbLabel: 'SEO & AI Search Optimisation',
  hero: {
    eyebrow: '05 · SEO & AI Search Optimisation',
    headline: 'Search clarity built for Google UK crawlers and AI assistants.',
    description:
      'Technical SEO, validated Schema.org data, Search Experience (SXO), and AIO / GEO clarity—with zero fabricated ranking guarantees.',
    primaryCtaLabel: 'Request Search Audit Scope',
    secondaryCtaLabel: 'SEO, AIO, GEO & SXO Explained',
    secondaryCtaTargetId: 'service-intro',
    imageUrl: '/src/assets/images/seo_ai_search_graph_1796933257258.jpg',
    imageAlt:
      'Minimalist studio monitor showing structured Schema.org entity graph and clean UK search crawl architecture',
    imageCaption:
      'Clean Schema.org JSON-LD entity hierarchy, crawl clarity, and AI search optimisation (AIO & GEO)',
    standards: [
      { label: 'Core Foundations', value: 'Technical SEO & Crawlability' },
      { label: 'Modern Discovery', value: 'AIO · GEO · Schema.org' },
      { label: 'User Alignment', value: 'SXO & Search Intent Clarity' },
      { label: 'Ethics Policy', value: 'Zero Ranking Guarantees' },
    ],
  },
  jumpLinks: [
    { label: 'Modern Search', targetId: 'service-intro' },
    { label: 'Core Disciplines', targetId: 'search-disciplines' },
    { label: 'AIO, GEO & Performance', targetId: 'aio-geo-pillars' },
    { label: 'Process', targetId: 'delivery-process' },
    { label: 'FAQ', targetId: 'service-faq' },
    { label: 'Enquire', targetId: 'contact' },
  ],
  introSection: {
    id: 'service-intro',
    eyebrow: 'Introduction to Modern Search Visibility',
    title: 'Clear architecture helps both classic search engines and AI systems read your business.',
    paragraphs: [
      'Search crawlers and AI tools (ChatGPT, Gemini, Perplexity, Claude) rely on accessible HTML, verified Schema entities, clean internal linking, and unambiguous canonicals.',
      'We focus strictly on what engineering controls: crawl hygiene, Schema.org JSON-LD, concise British English copy, fast Core Web Vitals, and single-hop 301 governance.',
    ],
    asideEyebrow: 'Terminology Explained Plainly',
    asideTitle: 'How Technical SEO, SXO, AIO, and GEO work together',
    asidePoints: [
      {
        title: 'Technical & On-Page SEO',
        detail:
          'Clean crawling, rendering, canonicals, and indexation without 404 loops or duplicate tags.',
      },
      {
        title: 'SXO (Search Experience)',
        detail:
          'Matching page clarity, speed, and enquiry flows to real searcher intent.',
      },
      {
        title: 'AIO & GEO (AI Search)',
        detail:
          'Unambiguous brand, service, and FAQ entities formatted clearly via Schema.org.',
      },
    ],
  },
  capabilitiesSection: {
    id: 'search-disciplines',
    eyebrow: 'Core SEO & Structured Data Foundations',
    title: 'Four technical search disciplines establishing clean authority across Google UK.',
    description:
      'Strong AI visibility is impossible on top of broken indexing or thin duplicate templates—we secure core search foundations first.',
    items: [
      {
        index: '01.',
        title: 'Technical SEO & Crawl Governance',
        subtitle: 'Architecture · Canonicals · 301 & 410 Hygiene',
        summary:
          'Diagnosing and fixing crawl waste, redirect chains, broken canonical tags, conflicting hreflang signals, and leftover spam URLs hurting site trust.',
        points: [
          'Single-hop 301 redirect rules protecting historical equity during rebuilds',
          'Clean XML sitemaps containing solely canonical, indexable HTTP 200 URLs',
          'Proper HTTP 410 removal strategy for permanently retired or compromised URLs',
        ],
      },
      {
        index: '02.',
        title: 'On-Page SEO & Content Structure',
        subtitle: 'Semantic HTML · Heading Hierarchy · UK Copy',
        summary:
          'Structuring page titles, meta descriptions, single H1 anchors, logical H2/H3 sections, and descriptive internal anchor text without awkward keyword stuffing.',
        points: [
          'Clear topic alignment per page preventing service URLs competing against each other',
          'Readable British English (en-GB) service prose answering real buyer questions',
          'Clean internal linking connecting overview hubs to dedicated service pages',
        ],
      },
      {
        index: '03.',
        title: 'Website Indexing & Crawlability',
        subtitle: 'Rendering · Robots · Search Console Evidence',
        summary:
          'Ensuring critical commercial copy is present in initial server/prerendered HTML rather than locked inside client-side scripts crawlers delay or miss.',
        points: [
          'Inspection of Search Console indexing anomalies, soft-404s, and canonical drift',
          'Verification of robots.txt directives and meta-robots tag accuracy',
          'Clean pagination and archive rules preventing low-value tag bloat',
        ],
      },
      {
        index: '04.',
        title: 'Structured Data & Schema.org',
        subtitle: 'JSON-LD Graphs · Strict Visible Parity',
        summary:
          'Implementing validated JSON-LD graphs (Organization, LocalBusiness / ProfessionalService, Service, BreadcrumbList, FAQPage) matching visible page content 1:1.',
        points: [
          'Accurate UK business location, contact channel, and service-area entities',
          'FAQPage JSON-LD synced directly to genuine, non-promotional visible FAQs',
          'Zero spammy or misleading fake review/rating markup violating Google policies',
        ],
      },
    ],
  },
  technicalSection: {
    id: 'aio-geo-pillars',
    eyebrow: 'SXO, AIO, GEO, Content Intent & Core Web Vitals',
    title: 'Bridging human reading quality, structured AI comprehension, and fast mobile delivery.',
    description:
      'Every technical and editorial refinement supports discoverability without compromising credibility or page speed.',
    pillars: [
      {
        id: 'sxo-intent',
        index: '01.',
        eyebrow: 'Search Experience Optimisation (SXO) & Intent',
        title: 'Turning search impressions into clear, confident enquiries',
        summary:
          'Ranking means very little if a visitor lands on a vague wall of filler copy or hits slow mobile friction. SXO aligns page structure directly with buyer intent.',
        bullets: [
          'Immediate above-the-fold clarity confirming service scope and UK location focus',
          'Scannable subsections, bullet specifications, and transparent process steps',
          'Distraction-free navigation and credible email enquiry pathways',
          'Tailoring copy depth to search intent—technical answers over repetitive filler',
        ],
        calloutLabel: 'Human First',
        calloutText: 'Pages written for actual UK decision-makers perform better over the long run.',
      },
      {
        id: 'aio-structure',
        index: '02.',
        eyebrow: 'AI Optimisation (AIO)',
        title: 'Helping AI crawlers extract unambiguous facts about your business',
        summary:
          'Modern AI search tools parse entities, capabilities, geographic coverage, and explicit boundaries. Ambiguous marketing fluff leads models to skip or misrepresent services.',
        bullets: [
          'Concise plain-language factual statements mapping services, regions, and constraints',
          'Clean HTML semantics (article, section, dl/dt/dd, nav) aiding automated extraction',
          'Consistent naming of company details (WPCarePoint, Nutfield RH1 4HW, contact@wpcarepoint.co.uk)',
          'Reviewing AI crawler access and clean non-spam site architecture',
        ],
        calloutLabel: 'Factual Precision',
        calloutText: 'Clear documentation ensures assistants summarise your verified capabilities accurately.',
      },
      {
        id: 'geo-readiness',
        index: '03.',
        eyebrow: 'Generative Engine Optimisation (GEO)',
        title: 'Structuring authoritative answers for generative search summaries',
        summary:
          'GEO focuses on making complex service explanations self-contained, balanced, and trustworthy so synthesis engines find coherent substance rather than vague slogans.',
        bullets: [
          'Dedicated Q&A sections addressing nuance, edge cases, and honest trade-offs',
          'Clear comparisons (e.g. WordPress vs React/Next.js or WooCommerce vs bespoke builds)',
          'Consistent cross-page entity reinforcement between homepage and dedicated services',
          'Zero fabricated statistics—only grounded facts and defensible engineering reasoning',
        ],
        calloutLabel: 'Realistic Standard',
        calloutText:
          'We never promise guaranteed AI citations or featured placements—we build authentic technical eligibility.',
      },
      {
        id: 'cwv-performance',
        index: '04.',
        eyebrow: 'Performance & Core Web Vitals',
        title: 'Supporting search crawl efficiency and user experience through speed',
        summary:
          'Google uses Core Web Vitals (LCP, INP, CLS) as real page-experience signals, while bloated pages slow down crawl budgets on larger websites.',
        bullets: [
          'Evaluating Largest Contentful Paint, layout stability, and mobile responsiveness',
          'Eliminating render-blocking theme assets and oversized uncompressed imagery',
          'Clean server caching and CDN headers reducing Time to First Byte across UK nodes',
          'Direct integration with dedicated WordPress Speed Optimisation where needed',
        ],
        calloutLabel: 'Connected Engineering',
        calloutText: 'Technical SEO and WordPress Speed improvements reinforce one another cleanly.',
      },
    ],
  },
  processSection: {
    id: 'delivery-process',
    eyebrow: 'SEO & AI Search Improvement Process',
    title: 'Four methodical stages rooted in Search Console evidence rather than automated PDF scores.',
    description:
      'Every change is prioritised around technical impact, indexing safety, and realistic commercial value.',
    steps: [
      {
        step: '01.',
        title: 'Technical, Indexing & Content Audit',
        summary:
          'We inspect crawl behaviour, existing Search Console coverage, canonical consistency, Schema.org markup, page speed, and service overlap.',
        deliverable: 'Written technical SEO & AIO/GEO audit',
      },
      {
        step: '02.',
        title: 'URL Mapping & Structure Refinement',
        summary:
          'Target page architecture, heading hierarchy, internal link pathways, and single-hop 301/410 migration plans are documented safely before edits.',
        deliverable: 'Prioritised implementation roadmap',
      },
      {
        step: '03.',
        title: 'On-Page, Schema & Speed Implementation',
        summary:
          'Clean metadata, structured JSON-LD graphs, British English copy refinements, and Core Web Vitals improvements are tested cleanly on staging.',
        deliverable: 'Staging verification & schema checks',
      },
      {
        step: '04.',
        title: 'Controlled Release & Indexing Review',
        summary:
          'Live XML sitemaps, canonical headers, and post-launch crawl behaviour are checked cleanly to confirm clean search engine discovery.',
        deliverable: 'Verified live release & baseline notes',
      },
    ],
  },
  whyChooseSection: {
    id: 'why-wpcarepoint-seo',
    eyebrow: 'Why Choose WPCarePoint for Search',
    title: 'Engineers fixing real structural problems rather than sending automated audit PDFs.',
    description:
      'Because we understand themes, servers, routing, and Schema code directly, fixes actually get implemented cleanly.',
    items: [
      {
        index: '01.',
        title: 'Honesty Over Empty Ranking Promises',
        summary:
          'We explain openly why no trustworthy consultancy guarantees #1 Google spots, traffic surges, or guaranteed AI assistant citations.',
        standard: 'Transparent Ethics',
      },
      {
        index: '02.',
        title: 'Built Directly Into Code & Markup',
        summary:
          'Instead of dropping a heavy plugin with generic settings, we engineer clean semantic HTML, JSON-LD, and edge redirects properly.',
        standard: 'Developer-Grade SEO',
      },
      {
        index: '03.',
        title: 'Migration & Recovery Experience',
        summary:
          'Careful .co.uk redirect governance and spam-URL cleanup protect hard-earned domain authority during site rebuilds or post-incident recoveries.',
        standard: '301 / 410 Governance',
      },
      {
        index: '04.',
        title: 'Unified Speed, Content & SXO',
        summary:
          'Technical crawlability, Core Web Vitals performance, and human conversion clarity work together seamlessly under one team.',
        standard: 'SEO · SXO · AIO · GEO',
      },
    ],
  },
  faqSection: {
    id: 'service-faq',
    eyebrow: 'SEO & AI Search FAQ',
    title: 'Plain-English answers on SEO, AIO, GEO, SXO, and realistic outcomes.',
    description:
      'Clear expectations before commissioning search optimisation work.',
    faqs: [
      {
        id: 'seo-faq-1',
        question: 'Can you guarantee top Google rankings, AI citations, or exact traffic growth?',
        answer:
          'No. Google algorithms, SERP layouts, and AI model outputs (ChatGPT, Gemini, Claude) are outside any agency’s control, and market competition shifts continuously. Anyone promising guaranteed rankings or guaranteed AI citations is misleading you. We commit to sound technical architecture, verified Schema markup, clean crawlability, and clear content aligned with user intent.',
      },
      {
        id: 'seo-faq-2',
        question: 'What is the difference between Technical SEO, AIO, GEO, and SXO?',
        answer:
          'Technical SEO ensures search engines can crawl, render, and index pages cleanly without errors. SXO (Search Experience Optimisation) improves how helpful and intuitive the page feels once a user clicks through. AIO (AI Optimisation) and GEO (Generative Engine Optimisation) extend strong SEO foundations by making entity facts, service boundaries, Schema.org data, and balanced Q&As straightforward for AI systems to parse accurately.',
      },
      {
        id: 'seo-faq-3',
        question: 'Why did WPCarePoint combine GEO and AIO onto one service page?',
        answer:
          'In practice, optimising factual service structure, entity Schema, and clear Q&A content serves both AI search discovery (AIO) and generative answer synthesis (GEO) together. Keeping one unified AI Search Optimisation page alongside broader Technical SEO eliminates duplicate keyword cannibalisation and keeps navigation concise.',
      },
      {
        id: 'seo-faq-4',
        question: 'Can you clean up old hacked URLs or protect rankings during a WordPress rebuild?',
        answer:
          'Yes. We map historical Search Console and backlink URLs carefully, implementing single-hop 301 redirects solely where genuine relevant pages exist and returning clean HTTP 410 Gone statuses for confirmed legacy spam paths rather than blindly redirecting everything to the homepage.',
      },
      {
        id: 'seo-faq-5',
        question: 'How does WordPress speed affect SEO and AI search visibility?',
        answer:
          'Fast, clean pages support Core Web Vitals page-experience signals, lower mobile bounce rates (strengthening SXO), and make HTML crawling more efficient for both search spiders and AI fetchers.',
      },
      {
        id: 'seo-faq-6',
        question: 'How do we request a Technical SEO or AI Search review?',
        answer:
          'Email your website URL, target UK services or markets, and any known indexing or migration concerns to contact@wpcarepoint.co.uk. We review your setup directly and respond in writing with clear next steps.',
      },
    ],
  },
  relatedSection: {
    eyebrow: 'Connected Visibility & Speed Services',
    title: 'Reinforce AI search readiness with technical SEO, speed, and growth alignment',
    items: [
      {
        eyebrow: 'Foundational Search',
        title: 'Search Engine Optimisation (SEO)',
        description:
          'Dedicated technical crawl governance, on-page structure, SXO clarity, and single-hop 301 redirect hygiene.',
        ctaLabel: 'Explore SEO Service',
        targetType: 'route',
        href: '/services/search-engine-optimisation/',
      },
      {
        eyebrow: 'Core Web Vitals',
        title: 'WordPress Speed Optimisation',
        description:
          'Eliminate render-blocking bloat, oversized imagery, and server TTFB bottlenecks supporting search performance.',
        ctaLabel: 'Explore Speed Optimisation',
        targetType: 'route',
        href: '/wordpress-speed-optimisation/',
      },
      {
        eyebrow: 'Online Conversion',
        title: 'Digital Marketing & Online Growth',
        description:
          'Align organic search visibility with conversion-focused service landing pages and clear user enquiry paths.',
        ctaLabel: 'Explore Online Growth',
        targetType: 'route',
        href: '/services/digital-marketing-online-growth/',
      },
    ],
  },
  ctaSection: {
    eyebrow: 'Request Search & AI Visibility Review',
    headline: 'Ensure search engines and AI systems read your business accurately.',
    description:
      'Send your website URL, core commercial priorities, and any migration or indexing questions to contact@wpcarepoint.co.uk for direct written feedback.',
    mailtoSubject: 'SEO & AI Search Optimisation Enquiry',
    primaryButtonLabel: 'Send Search Enquiry',
  },
};
