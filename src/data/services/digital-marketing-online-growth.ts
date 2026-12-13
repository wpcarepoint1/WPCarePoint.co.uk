import type { DedicatedServicePageConfig } from '../servicePageTypes';

export const DIGITAL_MARKETING_GROWTH_PAGE_DATA: DedicatedServicePageConfig = {
  id: 'digital-marketing-online-growth',
  routePath: '/services/digital-marketing-online-growth/',
  canonicalUrl: 'https://wpcarepoint.co.uk/services/digital-marketing-online-growth/',
  metaTitle: 'Digital Marketing & Conversion Support UK',
  metaDescription:
    'Conversion-focused UK service pages, SEO coordination and PECR-safe growth support aligned cleanly with web engineering. Discuss your goals.',
  serviceSchemaName: 'Digital Marketing & Online Growth',
  breadcrumbLabel: 'Digital Marketing & Online Growth',
  hero: {
    eyebrow: 'Supporting Service · Digital Growth & Conversion Support (UK)',
    headline: 'Digital growth built on clear websites and honest measurement.',
    description:
      'Align search structure, fast landing pages, and conversion-focused UK copy—without inflated ROI promises.',
    primaryCtaLabel: 'Discuss Growth Support',
    secondaryCtaLabel: 'Challenges Addressed',
    secondaryCtaTargetId: 'growth-problems',
    imageUrl: '/src/assets/images/ecommerce_checkout_studio_1795994146946.jpg',
    imageAlt:
      'Laptop and tablet displaying a conversion-focused online store interface and clean basket journey',
    imageCaption: 'Structured online growth · Conversion clarity, SEO alignment & PECR hygiene',
    standards: [
      { label: 'Core Strength', value: 'Search + Landing Conversion' },
      { label: 'Messaging Tone', value: 'Natural British English (en-GB)' },
      { label: 'Privacy Standard', value: 'UK GDPR & PECR Compliant' },
      { label: 'Honest Metrics', value: 'Zero Fabricated Lead Claims' },
    ],
  },
  jumpLinks: [
    { label: 'Overview', targetId: 'service-intro' },
    { label: 'Problems Fixed', targetId: 'growth-problems' },
    { label: 'Suitability', targetId: 'growth-suitability' },
    { label: 'Capabilities', targetId: 'growth-capabilities' },
    { label: 'Technical Alignment', targetId: 'growth-technical' },
    { label: 'FAQ', targetId: 'service-faq' },
    { label: 'Enquire', targetId: 'contact' },
  ],
  sectionOrder: [
    'intro',
    'problems',
    'suitability',
    'capabilities',
    'technical',
    'process',
    'whyChoose',
  ],
  capabilitiesLayout: 'grid-2x2',
  introSection: {
    id: 'service-intro',
    eyebrow: 'Engineering-Led Growth Philosophy',
    title: 'Fixing website clarity before chasing traffic volume.',
    paragraphs: [
      'Sending visitors to slow, confusing service pages wastes acquisition budget. Traffic converts when propositions are clear and mobile journeys feel effortless.',
      'We align landing architecture, Technical SEO, AI Search readiness, and privacy-respecting analytics without fake lead multipliers.',
    ],
    asideEyebrow: 'Transparent Growth Ethics',
    asideTitle: 'Practical web growth over marketing noise',
    asidePoints: [
      {
        title: 'Conversion-Ready Pages First',
        detail:
          'Every service page answers key buyer questions concisely with clear next steps.',
      },
      {
        title: 'Coordinated Across Disciplines',
        detail:
          'Technical SEO, visual clarity, and mobile speed pull in one direction.',
      },
      {
        title: 'UK GDPR & PECR Respect',
        detail:
          'Lightweight consent-aware measurement without bloated third-party scripts.',
      },
    ],
  },
  problemsSection: {
    id: 'growth-problems',
    eyebrow: 'Growth Bottlenecks We Help Solve',
    title: 'Turning disconnected website efforts into a coherent acquisition pathway.',
    description:
      'Addressing the everyday structural gaps that prevent capable UK businesses from converting online attention into enquiries.',
    layout: 'comparison-rows',
    items: [
      {
        index: '01.',
        problem: 'Traffic Arriving on Vague or Slow Pages',
        impact:
          'Interested buyers bounce within seconds when landing pages fail to state services clearly, look dated, or lag on 4G mobile connections.',
        solution:
          'Rewrite and structure landing sections around immediate commercial clarity, supported by fast load hygiene and clean mobile hierarchy.',
        boundaryNote: 'Higher clarity per visit',
      },
      {
        index: '02.',
        problem: 'Disconnected Marketing & Technical SEO Efforts',
        impact:
          'New campaign URLs cannibalise core service pages, ignore canonicals, or launch with thin copy invisible to Google and AI assistants.',
        solution:
          'Plan landing architecture and content updates cohesively alongside core SEO & AI Search taxonomy.',
        boundaryNote: 'Aligned with search structure',
      },
      {
        index: '03.',
        problem: 'Confusing or High-Friction Enquiry Paths',
        impact:
          'Prospects ready to buy cannot locate clear contact pathways, scoping expectations, or trustworthy email response cues.',
        solution:
          'Design distraction-free CTAs, honest pricing/scoping guidance, and intuitive cross-links directing qualified visitors cleanly to Contact.',
        boundaryNote: 'Frictionless enquiry flows',
      },
      {
        index: '04.',
        problem: 'Bloated Third-Party Tracking & Consent Risks',
        impact:
          'Stacking heavy marketing pixels slows down Core Web Vitals and creates PECR consent non-compliance across UK visitors.',
        solution:
          'Keep measurement lightweight, intentional, and properly aligned with UK privacy consent boundaries.',
        boundaryNote: 'Speed & privacy preserved',
      },
    ],
  },
  suitabilitySection: {
    id: 'growth-suitability',
    eyebrow: 'Who This Service Suits Best',
    title: 'Practical online growth support for B2B, local service, and eCommerce firms.',
    description:
      'Designed for UK teams seeking steady technical, search, and conversion alignment rather than reckless ad spend.',
    goodFitTitle: 'Great fit when you want to:',
    goodFit: [
      {
        title: 'Improve Enquiry Conversion From Existing Website Visits',
        detail:
          'Strengthen headlines, service breakdowns, FAQs, and calls to action so visitors understand why and how to work with you.',
      },
      {
        title: 'Launch Focused Campaign or Service Landing Pages',
        detail:
          'Build fast, dedicated UK service or sector landing pages engineered cleanly inside your existing WordPress or React platform.',
      },
      {
        title: 'Connect Organic Search, Copy & Store UX Cohesively',
        detail:
          'Unite SEO improvements, AI search readiness, and conversion UX under one engineering-literate partner.',
      },
    ],
    considerOtherTitle: 'Specific specialist tracks inside WPCarePoint:',
    considerOther: [
      {
        label: 'Search Engine Optimisation (SEO)',
        routePath: '/services/search-engine-optimisation/',
        note: 'Deep dive into crawlability, technical indexation, SXO, and URL structure.',
      },
      {
        label: 'SEO & AI Search Optimisation',
        routePath: '/services/ai-search-optimisation/',
        note: 'Ensure modern AI tools and generative search surfaces interpret your capabilities accurately.',
      },
      {
        label: 'Website Design & Development',
        routePath: '/services/website-development/',
        note: 'Re-architect an entire legacy site cleanly when structural limitations hold growth back.',
      },
    ],
  },
  capabilitiesSection: {
    id: 'growth-capabilities',
    eyebrow: 'Growth Capabilities & Deliverables',
    title: 'Four aligned areas turning website presence into dependable business momentum.',
    description:
      'Each capability pairs practical marketing strategy with hands-on web implementation.',
    items: [
      {
        index: '01.',
        title: 'Conversion-Focused Landing & Service Architecture',
        subtitle: 'Value Propositions · Flow Clarity · Enquiry UX',
        summary:
          'Designing and writing structured service and campaign pages that answer practical buyer objections cleanly and guide prospects toward contacting your team.',
        points: [
          'Clear above-the-fold positioning tailored to UK decision-makers',
          'Logical section pacing pairing capabilities, safeguards, and plain-English FAQs',
          'Clean Contact CTAs and brief-preparation prompts raising enquiry quality',
        ],
      },
      {
        index: '02.',
        title: 'Search, Content & Visibility Coordination',
        subtitle: 'Topic Planning · Internal Linking · AI Readiness',
        summary:
          'Coordinating practical content architecture and service-page improvements alongside Technical SEO and AIO/GEO best practices.',
        points: [
          'Mapping buyer search questions into clear, non-overlapping website pages',
          'Strengthening internal cross-links across core and supporting services',
          'Cohesive metadata, headings, and Schema alignment per new page',
        ],
      },
      {
        index: '03.',
        title: 'eCommerce Storefront & Basket Flow Refinements',
        subtitle: 'Category UX · Product Clarity · Checkout Hygiene',
        summary:
          'Supporting online retailers by removing mobile product discovery friction, clarifying shipping/VAT cues, and keeping checkouts fast.',
        points: [
          'Clear UK delivery timelines, GBP pricing clarity, and mobile filter usability',
          'Reducing unnecessary form steps or distracting banners inside checkout',
          'Clean Schema.org Product data alignment supporting organic retail discovery',
        ],
      },
      {
        index: '04.',
        title: 'Privacy-Aware Measurement & Iterative Updates',
        subtitle: 'PECR Discipline · Staging Checks · Steady Tuning',
        summary:
          'Reviewing genuine page engagement cleanly without invasive tracking bloat, followed by controlled staging refinements.',
        points: [
          'Consent-respecting measurement setups protecting visitor trust and site speed',
          'Practical quarterly or project-based conversion reviews in plain English',
          'Direct technical execution of agreed page updates rather than slide decks',
        ],
      },
    ],
  },
  technicalSection: {
    id: 'growth-technical',
    eyebrow: 'Why Technical Quality Multiplies Growth',
    title: 'Growth support grounded in fast code, clean structure, and compliance.',
    description:
      'Marketing initiatives perform better when page speed, accessibility, and regulatory compliance never act as afterthoughts.',
    pillars: [
      {
        id: 'growth-speed-synergy',
        index: '01.',
        eyebrow: 'Speed & Mobile Responsiveness',
        title: 'Keeping campaign landing pages fast across UK 4G / 5G mobile connections',
        summary:
          'Heavy third-party landing-page builders and unoptimised scripts quietly kill mobile conversion rates. We build landing experiences directly in clean lightweight templates.',
        bullets: [
          'Zero extra bloated landing-page plugins slowing down primary WordPress themes',
          'Mobile-first layout discipline verified down to 320px handsets',
          'Clean image sizing and deferred non-critical embeds protecting Core Web Vitals',
        ],
        calloutLabel: 'Performance Advantage',
        calloutText: 'Faster landing pages keep paid and organic visitors reading instead of bouncing.',
      },
      {
        id: 'growth-compliance-boundaries',
        index: '02.',
        eyebrow: 'UK Regulatory Alignment',
        title: 'Respecting UK GDPR, PECR, and honest advertising standards',
        summary:
          'Long-term growth relies on building credibility. We align copy claims, consent mechanics, and data collection cleanly with British standards.',
        bullets: [
          'Truthful, verifiable service descriptions with zero fabricated testimonials or stats',
          'Clear UK GDPR notice and PECR cookie/analytics boundary respect',
          'Accessible WCAG 2.2 AA forms and navigation welcoming every prospective customer',
        ],
        calloutLabel: 'Trusted Reputation',
        calloutText: 'Compliant, candid communication attracts higher-calibre business enquiries.',
      },
    ],
  },
  processSection: {
    id: 'delivery-process',
    eyebrow: 'How Growth Support Runs',
    title: 'Four structured phases turning audits into live website improvements.',
    description:
      'Agreed priorities are drafted, built cleanly in staging, and reviewed together before rollout.',
    steps: [
      {
        step: '01.',
        title: 'Website & Funnel Review',
        summary:
          'We evaluate current landing clarity, search alignment, mobile usability, enquiry steps, and technical friction across key URLs.',
        deliverable: 'Written growth & UX findings',
      },
      {
        step: '02.',
        title: 'Priority Roadmap & Copy Spec',
        summary:
          'We agree which pages, structural changes, or new supporting service views deserve immediate focus—with clear written scope.',
        deliverable: 'Prioritised improvement roadmap',
      },
      {
        step: '03.',
        title: 'Page Build & Conversion Refinement',
        summary:
          'Agreed copy, visual hierarchy, SEO metadata, and CTA updates are implemented cleanly inside your staging environment.',
        deliverable: 'Staging pages ready for review',
      },
      {
        step: '04.',
        title: 'Release & Iterative Follow-Up',
        summary:
          'Approved improvements launch cleanly alongside post-release checks and practical guidance for future content or campaign steps.',
        deliverable: 'Live updates & next-step notes',
      },
    ],
  },
  whyChooseSection: {
    id: 'why-wpcarepoint-growth',
    eyebrow: 'Why Partner With WPCarePoint',
    title: 'Hands-on implementation combining web engineering, search, and clarity.',
    description:
      'One straightforward UK partner able to refine strategy, rewrite pages clearly, and implement every technical update cleanly.',
    items: [
      {
        index: '01.',
        title: 'Honest Expectations, Zero Empty Promises',
        summary:
          'We never dangle invented traffic multipliers or guaranteed conversion numbers—we build solid commercial clarity that earns trust.',
        standard: 'Truthful UK Consulting',
      },
      {
        index: '02.',
        title: 'Strategy Backed By Actual Engineering',
        summary:
          'Improvements do not stall waiting on external developers—we write the semantic HTML, WordPress blocks, and Schema ourselves.',
        standard: 'Direct Code Execution',
      },
      {
        index: '03.',
        title: 'Aligned Across SEO, Brand & UX',
        summary:
          'Search structure, accessible visual design, and persuasive British English copy pull in the exact same direction.',
        standard: 'Unified Digital Foundations',
      },
      {
        index: '04.',
        title: 'Flexible Scoping Without Lock-In',
        summary:
          'Engage us for focused landing improvements or coordinate ongoing website growth alongside Care Plans.',
        standard: 'Transparent Written Scope',
      },
    ],
  },
  faqSection: {
    id: 'service-faq',
    eyebrow: 'Digital Marketing & Growth FAQ',
    title: 'Clear answers on scope boundaries, metrics, and practical collaboration.',
    description:
      'Setting honest expectations around website conversion work and growth support.',
    faqs: [
      {
        id: 'growth-faq-1',
        question: 'Can you guarantee a certain number of leads, sales, or ROI percentage?',
        answer:
          'No. Buyer budgets, competitive markets, pricing positioning, and seasonal demand lie outside any agency’s direct control. Any provider guaranteeing exact leads or revenue multipliers is guessing. We commit to sharpening website clarity, technical search eligibility, and conversion pathways cleanly.',
      },
      {
        id: 'growth-faq-2',
        question: 'Does WPCarePoint act primarily as a social media or paid-ads management agency?',
        answer:
          'Our strength is website-anchored online growth: conversion-focused landing page design, Search Engine Optimisation, AI Search readiness, UX improvements, and privacy-respecting tracking alignment. If you run external outreach or ads alongside external specialists, we ensure the landing experience and technical structure convert cleanly.',
      },
      {
        id: 'growth-faq-3',
        question: 'How does Digital Marketing & Online Growth relate to your SEO & Branding pages?',
        answer:
          'Branding ensures your website looks cohesive and trustworthy, SEO strengthens technical crawlability and search intent, and Online Growth connects those foundations to persuasive landing architecture and clear enquiry conversion journeys.',
      },
      {
        id: 'growth-faq-4',
        question: 'Do we have to sign a 12-month marketing retainer?',
        answer:
          'No. We scope projects transparently in writing—whether a targeted overhaul of key service and landing pages or phased incremental improvements matched to your budget.',
      },
      {
        id: 'growth-faq-5',
        question: 'What is the easiest way to start reviewing our website’s growth potential?',
        answer:
          'Email your website URL, primary commercial goals, and where visitors currently seem to drop off to contact@wpcarepoint.co.uk. We review your public site directly and reply in writing.',
      },
    ],
  },
  relatedSection: {
    eyebrow: 'Reinforcing Growth Foundations',
    title: 'Connect landing conversion with search visibility, branding, and web engineering',
    items: [
      {
        eyebrow: 'Search Foundations',
        title: 'Search Engine Optimisation (SEO)',
        description:
          'Technical crawl hygiene, on-page structure, and Search Experience Optimisation (SXO) driving relevant organic visitors.',
        ctaLabel: 'Explore SEO Service',
        targetType: 'route',
        href: '/services/search-engine-optimisation/',
      },
      {
        eyebrow: 'Visual Trust',
        title: 'Branding & Brand Identity',
        description:
          'WCAG-compliant colour palettes, typography hierarchy, and cohesive UI styling raising credibility on landing.',
        ctaLabel: 'Explore Brand Identity',
        targetType: 'route',
        href: '/services/branding-brand-identity/',
      },
      {
        eyebrow: 'AI Visibility',
        title: 'SEO & AI Search Optimisation',
        description:
          'Prepare entity clarity and structured answers so modern AI assistants represent your UK business accurately.',
        ctaLabel: 'Explore AI Search',
        targetType: 'route',
        href: '/services/ai-search-optimisation/',
      },
    ],
  },
  ctaSection: {
    eyebrow: 'Discuss Your Online Growth Priorities',
    headline: 'Improve how visitors find, trust, and enquire through your website.',
    description:
      'Send your website URL and key commercial goals by email to contact@wpcarepoint.co.uk. We review your current conversion flow and respond directly in writing.',
    mailtoSubject: 'Digital Marketing & Online Growth Enquiry',
    primaryButtonLabel: 'Send Growth Enquiry',
  },
};
