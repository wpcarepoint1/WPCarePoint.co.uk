import type { DedicatedServicePageConfig } from '../servicePageTypes';

export const AI_SEARCH_OPTIMISATION_PAGE_DATA: DedicatedServicePageConfig = {
  id: 'ai-search-optimisation',
  routePath: '/services/ai-search-optimisation/',
  canonicalUrl: 'https://wpcarepoint.co.uk/services/ai-search-optimisation/',
  metaTitle: 'AI Search Optimisation (AIO & GEO) UK | WPCarePoint',
  metaDescription:
    'Prepare your UK website for AI search engines and answer assistants. Clear entity schema, structured summaries and conversational FAQ clarity.',
  serviceSchemaName: 'AI Search Optimisation (AIO & GEO)',
  breadcrumbLabel: 'AI Search Optimisation (AIO & GEO)',
  hero: {
    eyebrow: '05 · AI Search Optimisation (AIO & GEO)',
    headline: 'AI search optimisation (AIO & GEO) built for clarity and entity trust.',
    description:
      'Structure entity Schema.org graphs, factual summaries, and conversational FAQs so AI answer assistants parse your UK business accurately—with zero fake guarantees.',
    primaryCtaLabel: 'Request Search Audit Scope',
    secondaryCtaLabel: 'SEO, AIO, GEO & SXO Explained',
    secondaryCtaTargetId: 'service-intro',
    imageUrl: '/src/assets/images/seo_ai_search_graph_1796933257258.jpg',
    imageAlt:
      'Minimalist studio monitor showing structured Schema.org entity graph and clean UK search crawl architecture',
    imageCaption: 'Schema.org JSON-LD entities · Google UK & AI search readiness',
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
      'Google UK and AI assistants (ChatGPT, Gemini, Perplexity, Claude) rely on accessible HTML, verified Schema.org entities, and clean canonical URLs.',
      'We engineer crawl hygiene, JSON-LD entity graphs, concise British English (en-GB) answers, fast Core Web Vitals, and single-hop 301 governance.',
    ],
    asideEyebrow: 'Terminology Explained Plainly',
    asideTitle: 'How Technical SEO, SXO, AIO, and GEO work together',
    asidePoints: [
      {
        title: 'Technical & On-Page SEO',
        detail: 'Clean crawling, rendering, canonicals, and indexation without 404 loops.',
      },
      {
        title: 'SXO (Search Experience)',
        detail: 'Fast, scannable pages matching real UK buyer intent.',
      },
      {
        title: 'AIO & GEO (AI Search)',
        detail: 'Unambiguous brand, service, and FAQ entities formatted via Schema.org.',
      },
    ],
  },
  capabilitiesSection: {
    id: 'search-disciplines',
    eyebrow: 'Core SEO & Structured Data Foundations',
    title: 'Four technical search disciplines supporting authority across Google UK.',
    description: 'Solid indexing, semantic structure, and Schema markup before AI layers.',
    items: [
      {
        index: '01.',
        title: 'Technical SEO & Crawl Governance',
        subtitle: 'Architecture · Canonicals · 301 & 410 Hygiene',
        summary:
          'Fix crawl waste, redirect chains, broken canonicals, and legacy spam URLs hurting trust.',
        points: [
          'Single-hop 301 redirects preserving historical equity',
          'Clean XML sitemaps limited to indexable HTTP 200 URLs',
          'HTTP 410 Gone handling for permanently retired spam paths',
        ],
      },
      {
        index: '02.',
        title: 'On-Page SEO & Content Structure',
        subtitle: 'Semantic HTML · Heading Hierarchy · UK Copy',
        summary:
          'Structure metadata, single H1s, H2/H3 outlines, and concise UK copy without keyword stuffing.',
        points: [
          'Distinct commercial scope eliminating service cannibalisation',
          'Natural British English (en-GB) answering buyer questions',
          'Clean internal links between hubs and service tracks',
        ],
      },
      {
        index: '03.',
        title: 'Website Indexing & Crawlability',
        subtitle: 'Rendering · Robots · Search Console Evidence',
        summary:
          'Ensure key copy ships in initial static/prerendered HTML rather than delayed client scripts.',
        points: [
          'Search Console soft-404 and canonical drift inspection',
          'Verified robots.txt and meta-robots indexing rules',
          'Clean pagination and archive pruning',
        ],
      },
      {
        index: '04.',
        title: 'Structured Data & Schema.org',
        subtitle: 'JSON-LD Graphs · Strict Visible Parity',
        summary:
          'Deploy validated JSON-LD (ProfessionalService, Service, BreadcrumbList, FAQPage) matching visible text 1:1.',
        points: [
          'Accurate UK address, contact channel, and service-area graph',
          'FAQPage JSON-LD synced directly to visible non-promotional Q&As',
          'Zero spammy or fake rating markup violating Google policy',
        ],
      },
    ],
  },
  technicalSection: {
    id: 'aio-geo-pillars',
    eyebrow: 'SXO, AIO, GEO, Content Intent & Core Web Vitals',
    title: 'Bridging human reading quality, AI comprehension, and mobile speed.',
    description: 'Every refinement raises discoverability without sacrificing speed or honesty.',
    pillars: [
      {
        id: 'sxo-intent',
        index: '01.',
        eyebrow: 'Search Experience Optimisation (SXO) & Intent',
        title: 'Turning search impressions into clear, confident enquiries',
        summary:
          'SXO pairs fast mobile loading with clear above-the-fold scope so visitors never bounce on filler walls.',
        bullets: [
          'Immediate clarity on service scope and UK coverage',
          'Scannable subsections, bullet specs, and clear process steps',
          'Distraction-free navigation and email enquiry paths',
          'Concise technical answers over repetitive filler prose',
        ],
        calloutLabel: 'Human First',
        calloutText: 'Pages built for UK decision-makers convert better long term.',
      },
      {
        id: 'aio-structure',
        index: '02.',
        eyebrow: 'AI Optimisation (AIO)',
        title: 'Helping AI crawlers extract unambiguous facts about your business',
        summary:
          'Clear entities, boundaries, and semantic HTML prevent AI models from skipping or misstating services.',
        bullets: [
          'Concise factual statements on services, regions, and constraints',
          'Semantic HTML landmarks (article, section, dl, nav)',
          'Consistent NAP data (WPCarePoint, Nutfield RH1 4HW, wpcarepoint@gmail.com)',
          'Clean llms.txt and non-spam crawler architecture',
        ],
        calloutLabel: 'Factual Precision',
        calloutText: 'Clear entities help AI assistants summarise services accurately.',
      },
      {
        id: 'geo-readiness',
        index: '03.',
        eyebrow: 'Generative Engine Optimisation (GEO)',
        title: 'Structuring authoritative answers for generative search summaries',
        summary:
          'Self-contained Q&As, direct comparisons, and UK specifics give synthesis engines verified substance.',
        bullets: [
          'Answer-first FAQs covering nuance, scope limits, and edge cases',
          'Clear stack comparisons (WordPress vs React, WooCommerce vs bespoke)',
          'Consistent entity reinforcement across homepage and services',
          'Zero invented statistics—only verifiable engineering reasoning',
        ],
        calloutLabel: 'Realistic Standard',
        calloutText: 'We build technical eligibility—never guaranteed AI citations.',
      },
      {
        id: 'cwv-performance',
        index: '04.',
        eyebrow: 'Performance & Core Web Vitals',
        title: 'Supporting search crawl efficiency and UX through speed',
        summary:
          'Core Web Vitals (LCP, INP, CLS) aid Google page-experience signals and efficient crawling.',
        bullets: [
          'Tuning LCP, layout stability (CLS), and INP responsiveness',
          'Removing render-blocking CSS/JS and oversized images',
          'Clean UK caching and CDN headers lowering TTFB',
          'Direct alignment with WordPress Speed Optimisation',
        ],
        calloutLabel: 'Connected Engineering',
        calloutText: 'Technical SEO and WordPress Speed reinforce one another.',
      },
    ],
  },
  processSection: {
    id: 'delivery-process',
    eyebrow: 'SEO & AI Search Improvement Process',
    title: 'Four methodical stages rooted in Search Console evidence.',
    description: 'Prioritised by technical impact, indexing safety, and commercial clarity.',
    steps: [
      {
        step: '01.',
        title: 'Technical, Indexing & Content Audit',
        summary: 'Review crawl logs, Search Console coverage, canonicals, Schema.org, speed, and overlap.',
        deliverable: 'Technical SEO & AIO/GEO audit',
      },
      {
        step: '02.',
        title: 'URL Mapping & Structure Refinement',
        summary: 'Document target URLs, heading outlines, internal links, and single-hop 301/410 plans.',
        deliverable: 'Prioritised URL roadmap',
      },
      {
        step: '03.',
        title: 'On-Page, Schema & Speed Implementation',
        summary: 'Deploy metadata, JSON-LD graphs, concise UK copy, and Core Web Vitals fixes on staging.',
        deliverable: 'Staging QA & schema checks',
      },
      {
        step: '04.',
        title: 'Controlled Release & Indexing Review',
        summary: 'Verify live XML sitemaps, canonical headers, and post-launch crawl behaviour.',
        deliverable: 'Verified live release notes',
      },
    ],
  },
  whyChooseSection: {
    id: 'why-wpcarepoint-seo',
    eyebrow: 'Why Choose WPCarePoint for Search',
    title: 'Engineers fixing real code problems rather than sending audit PDFs.',
    description: 'Direct template, server, routing, and Schema.org fixes built cleanly in code.',
    items: [
      {
        index: '01.',
        title: 'Honesty Over Empty Ranking Promises',
        summary: 'No trustworthy agency guarantees #1 Google spots, traffic surges, or AI citations.',
        standard: 'Transparent Ethics',
      },
      {
        index: '02.',
        title: 'Built Directly Into Code & Markup',
        summary: 'Clean semantic HTML, JSON-LD graphs, and server redirects instead of plugin bloat.',
        standard: 'Developer-Grade SEO',
      },
      {
        index: '03.',
        title: 'Migration & Recovery Experience',
        summary: '.co.uk 301 redirect governance and spam-URL 410 cleanup protect domain authority.',
        standard: '301 / 410 Governance',
      },
      {
        index: '04.',
        title: 'Unified Speed, Content & SXO',
        summary: 'Crawlability, Core Web Vitals, and buyer clarity aligned under one engineering team.',
        standard: 'SEO · SXO · AIO · GEO',
      },
    ],
  },
  faqSection: {
    id: 'service-faq',
    eyebrow: 'SEO & AI Search FAQ',
    title: 'Plain-English answers on SEO, AIO, GEO, SXO, and realistic outcomes.',
    description: 'Clear expectations before commissioning search optimisation work.',
    faqs: [
      {
        id: 'seo-faq-1',
        question: 'Can you guarantee top Google rankings, AI citations, or exact traffic growth?',
        answer:
          'No. Google algorithms and AI models (ChatGPT, Gemini, Claude) sit outside any agency’s control. We guarantee clean technical SEO, verified Schema.org, crawlability, and intent-aligned copy.',
      },
      {
        id: 'seo-faq-2',
        question: 'What is the difference between Technical SEO, AIO, GEO, and SXO?',
        answer:
          'Technical SEO secures crawling and indexing. SXO improves post-click speed and UX. AIO and GEO structure clear entities, Schema.org data, and concise Q&As so AI engines parse your brand accurately.',
      },
      {
        id: 'seo-faq-3',
        question: 'Why did WPCarePoint combine GEO and AIO onto one service page?',
        answer:
          'Structured entities, Schema.org JSON-LD, and concise Q&As power both AI search discovery (AIO) and generative answer synthesis (GEO), avoiding keyword cannibalisation across duplicate pages.',
      },
      {
        id: 'seo-faq-4',
        question: 'Can you clean up old hacked URLs or protect rankings during a WordPress rebuild?',
        answer:
          'Yes. We audit Search Console URLs, apply single-hop 301 redirects solely to relevant matching pages, and return HTTP 410 Gone for confirmed legacy spam paths.',
      },
      {
        id: 'seo-faq-5',
        question: 'How does WordPress speed affect SEO and AI search visibility?',
        answer:
          'Fast pages strengthen Core Web Vitals signals, reduce mobile bounces (SXO), and let search bots and AI fetchers index clean HTML quickly.',
      },
      {
        id: 'seo-faq-6',
        question: 'How do we request a Technical SEO or AI Search review?',
        answer:
          'Email your website URL, UK target services, and any indexing or migration questions to wpcarepoint@gmail.com for written feedback.',
      },
    ],
  },
  relatedSection: {
    eyebrow: 'Connected Search & AI Engineering Guides',
    title: 'Reinforce AI search readiness with technical SEO and llms.txt clarity',
    items: [
      {
        eyebrow: 'Foundational Search',
        title: 'Search Engine Optimisation (SEO)',
        description:
          'Crawl governance, canonicals, heading hierarchy, and single-hop 301 redirect hygiene.',
        ctaLabel: 'Review technical SEO foundations',
        targetType: 'route',
        href: '/services/search-engine-optimisation/',
      },
      {
        eyebrow: 'On-Site Web AI',
        title: 'AI-Powered Website Development',
        description:
          'Add grounded site search and guided enquiry briefs anchored in approved content.',
        ctaLabel: 'Add grounded AI site features',
        targetType: 'route',
        href: '/services/ai-powered-website-development/',
      },
      {
        eyebrow: 'UK Technical Guide',
        title: 'WordPress AI Search Optimisation & llms.txt UK',
        description:
          'Practical implementation guide for Schema.org entities, llms.txt, and AIO/GEO clarity.',
        ctaLabel: 'Read AI search & llms.txt guide',
        targetType: 'route',
        href: '/blog/wordpress-ai-search-optimisation-llms-txt-uk/',
      },
    ],
  },
  ctaSection: {
    eyebrow: 'Request Search & AI Visibility Review',
    headline: 'Ensure search engines and AI systems read your business accurately.',
    description:
      'Email your URL, commercial goals, and indexing concerns to wpcarepoint@gmail.com for candid written feedback.',
    mailtoSubject: 'SEO & AI Search Optimisation Enquiry',
    primaryButtonLabel: 'Send Search Enquiry',
  },
};
