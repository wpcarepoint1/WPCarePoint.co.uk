import {
  BRAND_INFO,
  CORE_SERVICE_TRACKS,
  WORKING_PROCESS_STEPS,
  type CoreServiceTrack,
  type FaqEntry,
  type ProcessStep,
} from './homepageData';

export interface SupportingExpertiseItem {
  index: string;
  title: string;
  category: string;
  summary: string;
  href?: string;
  ctaLabel?: string;
}

export interface ServicesHubPrinciple {
  index: string;
  title: string;
  summary: string;
  standard: string;
}

export const SERVICES_HUB_DATA = {
  routePath: '/services/',
  canonicalUrl: 'https://wpcarepoint.co.uk/services/',
  metaTitle: 'Services | WPCarePoint UK Web Development, eCommerce & AI Agency',
  metaDescription:
    'Explore WPCarePoint UK services: Website Design & Development, WooCommerce eCommerce, AI & Business Automation, Website Care, WordPress Speed Optimisation, and SEO & AI Search.',
  eyebrow: 'Services Hub · WPCarePoint UK',
  headline: 'Web engineering, WooCommerce, automation & care—under one roof.',
  description:
    'Five integrated disciplines engineered in WordPress, WooCommerce, React & Next.js—built for UK teams.',
  heroImageUrl: '/src/assets/images/hero_wp_studio_1795994143557.jpg',
  heroImageAlt:
    'WPCarePoint Surrey workspace showing agency web UI design and clean code editor side by side',
  heroImageCaption:
    'Five core engineering tracks · Built for UK maintainability and ownership',
  standards: [
    { label: 'Core Specialisation', value: 'WordPress & WooCommerce' },
    { label: 'Modern Stack', value: 'React, Next.js & TypeScript' },
    { label: 'Commercial Focus', value: '100% Client-Owned Assets' },
    { label: 'Enquiry Channel', value: 'Direct Email Scoping' },
  ],
  overview: {
    id: 'service-overview',
    eyebrow: 'Unified Technical Delivery',
    title: 'Clear architecture from initial build through ongoing care and search.',
    paragraphs: [
      'WPCarePoint unifies design, online retail, automation, ongoing care, and technical SEO in one UK engineering workflow—keeping your code fast and cleanly under your ownership.',
    ],
  },
  coreTracksSection: {
    id: 'core-services',
    eyebrow: 'Five Core Service Tracks',
    title: 'Select a capability track aligned with your priorities.',
    description:
      'Open any track for full deliverables, safeguards, and direct email scoping.',
    tracks: CORE_SERVICE_TRACKS as CoreServiceTrack[],
  },
  supportingExpertiseSection: {
    id: 'supporting-expertise',
    eyebrow: 'Specialist Services',
    title: 'Focused tracks for speed, search visibility, integrations, and growth.',
    description:
      'Explore dedicated specialist pages addressing speed, technical SEO, custom integrations, and visual identity.',
    items: [
      {
        index: '01.',
        category: 'Performance · Dedicated Track',
        title: 'WordPress Speed Optimisation',
        summary:
          'Diagnostic fixes for slow TTFB, render-blocking scripts, heavy media, and database bloat—without score tricks.',
        href: '/wordpress-speed-optimisation/',
        ctaLabel: 'Explore WordPress Speed Optimisation',
      },
      {
        index: '02.',
        category: 'Organic Search Foundations',
        title: 'Search Engine Optimisation (SEO)',
        summary:
          'Crawl governance, clean headings, single-hop 301 hygiene, Schema.org JSON-LD, and SXO clarity.',
        href: '/services/search-engine-optimisation/',
        ctaLabel: 'Explore SEO Service',
      },
      {
        index: '03.',
        category: 'Bespoke Systems Connectivity',
        title: 'Custom Web Solutions & Integrations',
        summary:
          'Tailored website modules, React interfaces, and server-side REST/webhook API connections.',
        href: '/services/custom-web-solutions-integrations/',
        ctaLabel: 'Explore Custom Solutions',
      },
      {
        index: '04.',
        category: 'Scoped Website Intelligence',
        title: 'AI-Powered Website Development',
        summary:
          'Bounded AI site search and guided enquiry helpers engineered with human guardrails.',
        href: '/services/ai-powered-website-development/',
        ctaLabel: 'Explore AI Web Development',
      },
      {
        index: '05.',
        category: 'Digital Visual Systems',
        title: 'Branding & Brand Identity',
        summary:
          'Accessible WCAG 2.2 AA colour tokens, crisp typography scales, and cohesive web UI.',
        href: '/services/branding-brand-identity/',
        ctaLabel: 'Explore Brand Identity',
      },
      {
        index: '06.',
        category: 'Conversion Alignment',
        title: 'Digital Marketing & Online Growth',
        summary:
          'Conversion-focused landing pages, search alignment, and PECR-safe analytics.',
        href: '/services/digital-marketing-online-growth/',
        ctaLabel: 'Explore Online Growth',
      },
      {
        index: '07.',
        category: 'Rapid Remediation',
        title: 'WordPress Bug Fixes & Recovery',
        summary:
          'Troubleshooting plugin conflicts, fatal PHP errors, broken layouts, and SSL or checkout faults.',
        href: '/services/website-care-support/#one-off-fixes',
        ctaLabel: 'View Quick Fix Pathway',
      },
    ] as SupportingExpertiseItem[],
  },
  processSection: {
    id: 'how-we-work',
    eyebrow: 'How We Work',
    title: 'Four structured stages from technical audit to ongoing care.',
    description:
      'Every milestone runs through staging verification before touching your live domain.',
    steps: [
      {
        step: '01.',
        title: 'Discovery',
        summary: WORKING_PROCESS_STEPS[0].summary,
        deliverable: WORKING_PROCESS_STEPS[0].deliverable,
      },
      {
        step: '02.',
        title: 'Planning and Staging',
        summary: WORKING_PROCESS_STEPS[1].summary,
        deliverable: WORKING_PROCESS_STEPS[1].deliverable,
      },
      {
        step: '03.',
        title: 'Development and QA',
        summary: WORKING_PROCESS_STEPS[2].summary,
        deliverable: WORKING_PROCESS_STEPS[2].deliverable,
      },
      {
        step: '04.',
        title: 'Launch and Care',
        summary: WORKING_PROCESS_STEPS[3].summary,
        deliverable: WORKING_PROCESS_STEPS[3].deliverable,
      },
    ] as ProcessStep[],
  },
  principlesSection: {
    id: 'why-wpcarepoint',
    eyebrow: 'Why Choose WPCarePoint',
    title: 'Straightforward UK engineering grounded in ownership and clarity.',
    description:
      'Maintainable codebases, clear written proposals, and direct senior engineering correspondence.',
    items: [
      {
        index: '01.',
        title: 'Clear Communication',
        summary:
          'Direct email correspondence with engineering—receiving clear written scopes and trade-offs with zero sales layers.',
        standard: 'Written Correspondence',
      },
      {
        index: '02.',
        title: 'Practical Stack Choices',
        summary:
          'WordPress Gutenberg for editorial control, WooCommerce for UK retail, and React/Next.js for custom apps.',
        standard: 'Fit-for-Purpose Builds',
      },
      {
        index: '03.',
        title: 'Clean Maintainable Code',
        summary:
          'Semantic HTML, lean CSS, minimal plugins, and clear structure any competent engineer can maintain.',
        standard: 'Zero Template Bloat',
      },
      {
        index: '04.',
        title: '100% Client Ownership',
        summary:
          'Your domain, hosting account, and code repositories remain registered strictly in your business name.',
        standard: 'Business-Owned Assets',
      },
      {
        index: '05.',
        title: 'Transparent Written Scope',
        summary:
          'Deliverables, integrations, and boundaries are confirmed in writing before work begins.',
        standard: 'Agreed Milestones',
      },
      {
        index: '06.',
        title: 'Responsible Implementation',
        summary:
          'WCAG 2.2 AA accessibility, UK GDPR boundaries, and human sign-off for AI workflows come built in.',
        standard: 'UK GDPR · WCAG 2.2 AA',
      },
    ] as ServicesHubPrinciple[],
  },
  faqs: [
    {
      id: 'hub-faq-1',
      question: 'Should we choose WordPress or a custom React / Next.js website?',
      answer:
        'Custom WordPress block themes fit teams publishing regular pages; React and Next.js fit custom applications, portals, or specialised frontend tooling.',
    },
    {
      id: 'hub-faq-2',
      question: 'Can we start with a focused fix or speed audit first?',
      answer:
        'Yes. Many clients start with WordPress Speed Optimisation or a one-off Quick Fix before planning a rebuild or Care Plan.',
    },
    {
      id: 'hub-faq-3',
      question: 'How do you scope projects cleanly?',
      answer:
        'Email your website URL and priorities to contact@wpcarepoint.co.uk. We inspect your setup and send a clear written proposal.',
    },
    {
      id: 'hub-faq-4',
      question: 'Can WPCarePoint preserve existing Google UK rankings during a redesign?',
      answer:
        'Whilst rankings cannot be guaranteed, we map historical URLs, set single-hop 301 redirects, and verify canonicals and Schema before launch.',
    },
    {
      id: 'hub-faq-5',
      question: 'How do you handle AI automation safely for UK businesses?',
      answer:
        'We build deterministic rules first, apply UK GDPR data minimisation, and keep human approval gates before customer-facing actions run.',
    },
  ] as FaqEntry[],
  cta: {
    eyebrow: 'Ready to Scope Your Project?',
    headline: 'Discuss your website, WooCommerce store, or care scope.',
    description: `Email ${BRAND_INFO.email} with your website URL and priorities for a clear written response.`,
    mailtoSubject: 'WPCarePoint Services Enquiry',
    primaryButtonLabel: 'Visit Contact Page',
  },
};
