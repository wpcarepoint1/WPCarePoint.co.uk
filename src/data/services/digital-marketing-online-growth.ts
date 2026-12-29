import type { DedicatedServicePageConfig } from '../servicePageTypes';

export const DIGITAL_MARKETING_GROWTH_PAGE_DATA: DedicatedServicePageConfig = {
  id: 'digital-marketing-online-growth',
  routePath: '/services/digital-marketing-online-growth/',
  canonicalUrl: 'https://wpcarepoint.co.uk/services/digital-marketing-online-growth/',
  metaTitle: 'Digital Growth & Conversion Support UK | WPCarePoint',
  metaDescription:
    'Align UK service pages, technical SEO and PECR-safe analytics to turn qualified traffic into clearer enquiries and bookings. Discuss your goals.',
  serviceSchemaName: 'Digital Marketing & Online Growth',
  breadcrumbLabel: 'Digital Marketing & Online Growth',
  hero: {
    eyebrow: 'Supporting Service · Digital Growth & Conversion Support (UK)',
    headline: 'Digital growth & conversion support grounded in clear UK websites.',
    description:
      'Align service-page structure, technical SEO, and PECR-safe analytics so qualified UK traffic turns into clearer enquiries and bookings.',
    primaryCtaLabel: 'Discuss Growth Support',
    secondaryCtaLabel: 'Challenges Addressed',
    secondaryCtaTargetId: 'growth-problems',
    imageUrl: '/src/assets/images/ecommerce_checkout_studio_1795994146946.jpg',
    imageAlt:
      'Laptop and tablet displaying a conversion-focused online store interface and clean basket journey',
    imageCaption: 'Structured online growth · Conversion clarity, SEO & PECR hygiene',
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
      'Paying for clicks onto slow, vague pages wastes budget. Visitors convert when propositions read clearly and mobile steps feel effortless.',
      'We align landing pages, Technical SEO, AI Search clarity, and PECR-safe analytics—never promising fake lead multipliers.',
    ],
    asideEyebrow: 'Transparent Growth Ethics',
    asideTitle: 'Practical web growth over marketing noise',
    asidePoints: [
      {
        title: 'Conversion-Ready Pages First',
        detail: 'Answer key buyer questions concisely with friction-free next steps.',
      },
      {
        title: 'Coordinated Across Disciplines',
        detail: 'Technical SEO, UI clarity, and mobile speed pull in unison.',
      },
      {
        title: 'UK GDPR & PECR Respect',
        detail: 'Lightweight consent-aware analytics without third-party script bloat.',
      },
    ],
  },
  problemsSection: {
    id: 'growth-problems',
    eyebrow: 'Growth Bottlenecks We Help Solve',
    title: 'Turning disconnected website efforts into a coherent funnel.',
    description: 'Fixing the common gaps that stop capable UK businesses converting visitors.',
    layout: 'comparison-rows',
    items: [
      {
        index: '01.',
        problem: 'Traffic Arriving on Vague or Slow Pages',
        impact: 'Visitors bounce fast when pages hide key services or lag on UK 4G.',
        solution: 'Tighten above-the-fold propositions, load speed, and mobile scan order.',
        boundaryNote: 'Higher clarity per visit',
      },
      {
        index: '02.',
        problem: 'Disconnected Marketing & Technical SEO Efforts',
        impact: 'Campaign URLs cannibalise main pages or miss canonical and Schema tags.',
        solution: 'Align landing architecture with core SEO & AI Search taxonomy.',
        boundaryNote: 'Aligned with search structure',
      },
      {
        index: '03.',
        problem: 'Confusing or High-Friction Enquiry Paths',
        impact: 'Ready buyers hunt in vain for clear CTAs, scope expectations, or contact routes.',
        solution: 'Add distraction-free CTAs, honest scoping notes, and clear email paths.',
        boundaryNote: 'Frictionless enquiry flows',
      },
      {
        index: '04.',
        problem: 'Bloated Third-Party Tracking & Consent Risks',
        impact: 'Stacked tracking pixels hurt Core Web Vitals and break UK PECR rules.',
        solution: 'Deploy lean, consent-aware analytics aligned with UK GDPR/PECR.',
        boundaryNote: 'Speed & privacy preserved',
      },
    ],
  },
  suitabilitySection: {
    id: 'growth-suitability',
    eyebrow: 'Who This Service Suits Best',
    title: 'Practical growth support for B2B, local service, and eCommerce firms.',
    description: 'Steady technical, search, and conversion tuning instead of reckless ad spend.',
    goodFitTitle: 'Great fit when you want to:',
    goodFit: [
      {
        title: 'Improve Enquiry Conversion From Existing Visits',
        detail: 'Sharpen headlines, service cards, FAQs, and CTAs across key entry URLs.',
      },
      {
        title: 'Launch Focused Campaign or Service Landing Pages',
        detail: 'Ship fast, targeted UK landing pages inside WordPress or React.',
      },
      {
        title: 'Connect Organic Search, Copy & Store UX Cohesively',
        detail: 'Unite SEO, AI search readiness, and conversion UX under one team.',
      },
    ],
    considerOtherTitle: 'Specific specialist tracks inside WPCarePoint:',
    considerOther: [
      {
        label: 'Search Engine Optimisation (SEO)',
        routePath: '/services/search-engine-optimisation/',
        note: 'Deep dive into crawl hygiene, technical indexation, and SXO structure.',
      },
      {
        label: 'SEO & AI Search Optimisation',
        routePath: '/services/ai-search-optimisation/',
        note: 'Make entity facts crisp for ChatGPT, Gemini, Claude, and Google UK.',
      },
      {
        label: 'Website Design & Development',
        routePath: '/services/website-development/',
        note: 'Rebuild an entire legacy site when template debt blocks growth.',
      },
    ],
  },
  capabilitiesSection: {
    id: 'growth-capabilities',
    eyebrow: 'Growth Capabilities & Deliverables',
    title: 'Four aligned tracks turning attention into dependable enquiries.',
    description: 'Practical conversion strategy backed directly by code implementation.',
    items: [
      {
        index: '01.',
        title: 'Conversion-Focused Landing & Service Architecture',
        subtitle: 'Value Propositions · Flow Clarity · Enquiry UX',
        summary: 'Structured service pages answering buyer objections clearly and driving enquiries.',
        points: [
          'Above-the-fold clarity tailored to UK buyers',
          'Concise specs, safeguards, and plain-English FAQs',
          'Clean CTAs raising brief quality at Contact',
        ],
      },
      {
        index: '02.',
        title: 'Search, Content & Visibility Coordination',
        subtitle: 'Topic Planning · Internal Linking · AI Readiness',
        summary: 'Coordinate topic architecture alongside Technical SEO and AIO/GEO entities.',
        points: [
          'Non-overlapping service pages mapped to real intent',
          'Cohesive internal links between hubs and core tracks',
          'Matched titles, headings, and Schema.org JSON-LD',
        ],
      },
      {
        index: '03.',
        title: 'eCommerce Storefront & Basket Flow Refinements',
        subtitle: 'Category UX · Product Clarity · Checkout Hygiene',
        summary: 'Clear mobile product filters, transparent UK shipping/VAT cues, and fast carts.',
        points: [
          'GBP (£) VAT clarity and accessible mobile filter bars',
          'Remove distracting steps inside WooCommerce checkouts',
          'Product & Offer Schema alignment for organic retail',
        ],
      },
      {
        index: '04.',
        title: 'Privacy-Aware Measurement & Iterative Updates',
        subtitle: 'PECR Discipline · Staging Checks · Steady Tuning',
        summary: 'Consent-respecting insights followed by staging-tested page updates.',
        points: [
          'Lightweight analytics respecting UK PECR consent banners',
          'Plain-English conversion reviews focused on real friction',
          'Direct template and copy edits—no useless slide decks',
        ],
      },
    ],
  },
  technicalSection: {
    id: 'growth-technical',
    eyebrow: 'Why Technical Quality Multiplies Growth',
    title: 'Growth support grounded in fast code, structure, and compliance.',
    description: 'Speed, accessibility, and privacy compliance built directly into campaigns.',
    pillars: [
      {
        id: 'growth-speed-synergy',
        index: '01.',
        eyebrow: 'Speed & Mobile Responsiveness',
        title: 'Keeping campaign landing pages fast across UK 4G / 5G mobile connections',
        summary: 'Lightweight custom landing templates avoid heavy builder drag on paid/organic clicks.',
        bullets: [
          'Zero extra landing-page plugins slowing WordPress themes',
          'Mobile-first grids verified down to 320px viewports',
          'WebP imagery and deferred embeds protecting Core Web Vitals',
        ],
        calloutLabel: 'Performance Advantage',
        calloutText: 'Faster landing pages keep UK mobile visitors reading.',
      },
      {
        id: 'growth-compliance-boundaries',
        index: '02.',
        eyebrow: 'UK Regulatory Alignment',
        title: 'Respecting UK GDPR, PECR, and honest advertising standards',
        summary: 'Verifiable claims, proper cookie consent, and accessible UX earn durable buyer trust.',
        bullets: [
          'Honest copy with zero fabricated stats or fake reviews',
          'Clean UK GDPR notices and PECR cookie/analytics boundaries',
          'WCAG 2.2 AA forms and navigation welcoming every visitor',
        ],
        calloutLabel: 'Trusted Reputation',
        calloutText: 'Candid, compliant sites win higher-calibre enquiries.',
      },
    ],
  },
  processSection: {
    id: 'delivery-process',
    eyebrow: 'How Growth Support Runs',
    title: 'Four structured phases turning audits into live improvements.',
    description: 'Reviewed together on staging before publishing to your live UK domain.',
    steps: [
      {
        step: '01.',
        title: 'Website & Funnel Review',
        summary: 'Audit landing clarity, search alignment, mobile speed, and enquiry drop-offs.',
        deliverable: 'Growth & UX audit brief',
      },
      {
        step: '02.',
        title: 'Priority Roadmap & Copy Spec',
        summary: 'Confirm which pages, copy refinements, or landing views run first in writing.',
        deliverable: 'Prioritised improvement roadmap',
      },
      {
        step: '03.',
        title: 'Page Build & Conversion Refinement',
        summary: 'Build copy, layout hierarchy, metadata, and CTA updates cleanly on staging.',
        deliverable: 'Staging pages for review',
      },
      {
        step: '04.',
        title: 'Release & Iterative Follow-Up',
        summary: 'Deploy approved updates with post-launch checks and next-step notes.',
        deliverable: 'Live updates & action notes',
      },
    ],
  },
  whyChooseSection: {
    id: 'why-wpcarepoint-growth',
    eyebrow: 'Why Partner With WPCarePoint',
    title: 'Hands-on execution combining web engineering, search, and clarity.',
    description: 'One UK partner able to sharpen messaging, SEO, and code cleanly together.',
    items: [
      {
        index: '01.',
        title: 'Honest Expectations, Zero Empty Promises',
        summary: 'No fake traffic multipliers or guaranteed leads—only stronger commercial clarity.',
        standard: 'Truthful UK Consulting',
      },
      {
        index: '02.',
        title: 'Strategy Backed By Actual Engineering',
        summary: 'We write the semantic HTML, WordPress blocks, and Schema directly—no dev delays.',
        standard: 'Direct Code Execution',
      },
      {
        index: '03.',
        title: 'Aligned Across SEO, Brand & UX',
        summary: 'Search structure, WCAG visual polish, and en-GB copy work in one direction.',
        standard: 'Unified Digital Foundations',
      },
      {
        index: '04.',
        title: 'Flexible Scoping Without Lock-In',
        summary: 'Book focused landing projects or coordinate ongoing growth with Care Plans.',
        standard: 'Transparent Written Scope',
      },
    ],
  },
  faqSection: {
    id: 'service-faq',
    eyebrow: 'Digital Marketing & Growth FAQ',
    title: 'Clear answers on scope boundaries, metrics, and collaboration.',
    description: 'Honest expectations for website conversion and growth projects.',
    faqs: [
      {
        id: 'growth-faq-1',
        question: 'Can you guarantee a certain number of leads, sales, or ROI percentage?',
        answer:
          'No. Buyer budgets, competition, and pricing sit outside any agency’s control. We guarantee clearer value propositions, stronger technical search eligibility, and cleaner conversion paths.',
      },
      {
        id: 'growth-faq-2',
        question: 'Does WPCarePoint act primarily as a social media or paid-ads management agency?',
        answer:
          'No. We focus on website-anchored growth: conversion landing pages, Technical SEO, AI Search clarity, UX tuning, and PECR-safe analytics supporting any ad or outreach traffic.',
      },
      {
        id: 'growth-faq-3',
        question: 'How does Digital Marketing & Online Growth relate to your SEO & Branding pages?',
        answer:
          'Branding builds visual trust, SEO strengthens technical crawlability and search intent, and Online Growth connects both to persuasive landing flow and enquiry conversion.',
      },
      {
        id: 'growth-faq-4',
        question: 'Do we have to sign a 12-month marketing retainer?',
        answer:
          'No. Every project is scoped transparently in writing—from targeted landing refreshes to phased improvements—with zero long-term lock-in.',
      },
      {
        id: 'growth-faq-5',
        question: 'What is the easiest way to start reviewing our website’s growth potential?',
        answer:
          'Email your website URL, goals, and where visitors currently drop off to wpcarepoint@gmail.com for written feedback.',
      },
    ],
  },
  relatedSection: {
    eyebrow: 'Reinforcing Growth Foundations',
    title: 'Connect landing conversion with search, branding, and ongoing care',
    items: [
      {
        eyebrow: 'Search Foundations',
        title: 'Search Engine Optimisation (SEO)',
        description:
          'Technical crawl hygiene, heading structure, and SXO bringing relevant UK searchers.',
        ctaLabel: 'Fix crawl & technical SEO first',
        targetType: 'route',
        href: '/services/search-engine-optimisation/',
      },
      {
        eyebrow: 'Visual Trust',
        title: 'Branding & Brand Identity',
        description:
          'WCAG-checked colour palettes, crisp typography, and cohesive UI styling.',
        ctaLabel: 'Sharpen visual trust & UI identity',
        targetType: 'route',
        href: '/services/branding-brand-identity/',
      },
      {
        eyebrow: 'Ongoing Dependability',
        title: 'Website Care & Technical Support',
        description:
          'Staging-tested updates, backups, and security hardening protecting campaign pages.',
        ctaLabel: 'Keep key landing pages dependable',
        targetType: 'route',
        href: '/services/website-care-support/',
      },
    ],
  },
  ctaSection: {
    eyebrow: 'Discuss Your Online Growth Priorities',
    headline: 'Improve how visitors find, trust, and enquire through your website.',
    description:
      'Email your website URL and commercial goals to wpcarepoint@gmail.com for written feedback.',
    mailtoSubject: 'Digital Marketing & Online Growth Enquiry',
    primaryButtonLabel: 'Send Growth Enquiry',
  },
};
