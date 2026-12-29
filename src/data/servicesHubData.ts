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
  metaTitle: 'WordPress & Web Development Services UK | WPCarePoint',
  metaDescription:
    'Compare 11 UK web services: WordPress builds, WooCommerce stores, speed tuning, Website Care Plans, AI workflows and SEO. Choose the right track.',
  eyebrow: 'Services Hub · WPCarePoint UK',
  headline: 'WordPress, WooCommerce, care & AI services for UK businesses.',
  description:
    'Explore five core disciplines and specialist tracks across WordPress, WooCommerce, React, speed, care plans, SEO, and AI—scoped directly by UK engineers.',
  heroImageUrl: '/src/assets/images/hero_wp_studio_1795994143557.jpg',
  heroImageAlt:
    'WPCarePoint Surrey workspace showing agency web UI design and clean code editor side by side',
  heroImageCaption: 'Five core engineering tracks · 100% client-owned code',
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
      'WPCarePoint brings custom WordPress and React builds, WooCommerce stores, workflow automation, Website Care Plans, Technical SEO, and AI search readiness into one UK engineering team—with 100% client code ownership.',
    ],
  },
  coreTracksSection: {
    id: 'core-services',
    eyebrow: 'Five Core Service Tracks',
    title: 'Select a capability track aligned with your priorities.',
    description: 'Open any track for deliverables, safeguards, and email scoping.',
    tracks: CORE_SERVICE_TRACKS as CoreServiceTrack[],
  },
  supportingExpertiseSection: {
    id: 'supporting-expertise',
    eyebrow: 'Specialist Services',
    title: 'Focused tracks for speed, search visibility, integrations, and growth.',
    description: 'Dedicated UK specifications for performance, SEO, APIs, and UI identity.',
    items: [
      {
        index: '01.',
        category: 'Performance · Dedicated Track',
        title: 'WordPress Speed Optimisation',
        summary: 'Core Web Vitals tuning for TTFB, scripts, WebP media, and SQL autoloads.',
        href: '/wordpress-speed-optimisation/',
        ctaLabel: 'Review WordPress Speed Tuning',
      },
      {
        index: '02.',
        category: 'Organic Search Foundations',
        title: 'Search Engine Optimisation (SEO)',
        summary: 'Crawl hygiene, semantic headings, single-hop 301s, Schema.org, and SXO.',
        href: '/services/search-engine-optimisation/',
        ctaLabel: 'View Technical SEO Scope',
      },
      {
        index: '03.',
        category: 'Bespoke Systems Connectivity',
        title: 'Custom Web Solutions & Integrations',
        summary: 'Custom WordPress blocks, React UI, and signed REST/webhook API bridges.',
        href: '/services/custom-web-solutions-integrations/',
        ctaLabel: 'Inspect API & Custom Builds',
      },
      {
        index: '04.',
        category: 'Scoped Website Intelligence',
        title: 'AI-Powered Website Development',
        summary: 'Grounded AI site search and brief helpers under UK GDPR guardrails.',
        href: '/services/ai-powered-website-development/',
        ctaLabel: 'See On-Site AI Features',
      },
      {
        index: '05.',
        category: 'Digital Visual Systems',
        title: 'Branding & Brand Identity',
        summary: 'WCAG 2.2 AA colour tokens, fluid type scales, and consistent web UI.',
        href: '/services/branding-brand-identity/',
        ctaLabel: 'Explore UI & Brand Systems',
      },
      {
        index: '06.',
        category: 'Conversion Alignment',
        title: 'Digital Marketing & Online Growth',
        summary: 'Conversion landing pages, SEO alignment, and PECR-safe analytics.',
        href: '/services/digital-marketing-online-growth/',
        ctaLabel: 'Review Conversion & Growth',
      },
      {
        index: '07.',
        category: 'Rapid Remediation',
        title: 'WordPress Bug Fixes & Recovery',
        summary: 'Standalone fixes for plugin clashes, fatal PHP errors, SSL, and malware.',
        href: '/services/website-care-support/#one-off-fixes',
        ctaLabel: 'View One-Off Quick Fixes',
      },
    ] as SupportingExpertiseItem[],
  },
  processSection: {
    id: 'how-we-work',
    eyebrow: 'How We Work',
    title: 'Four structured stages from technical audit to ongoing care.',
    description: 'Every change is tested on staging before touching your live domain.',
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
    description: 'Maintainable code, written scopes, and direct engineering support.',
    items: [
      {
        index: '01.',
        title: 'Clear Communication',
        summary: 'Direct email scoping with engineers—clear trade-offs, zero sales layers.',
        standard: 'Written Correspondence',
      },
      {
        index: '02.',
        title: 'Practical Stack Choices',
        summary: 'WordPress blocks for publishing, WooCommerce for retail, Next.js for apps.',
        standard: 'Fit-for-Purpose Builds',
      },
      {
        index: '03.',
        title: 'Clean Maintainable Code',
        summary: 'Semantic HTML, lean CSS, minimal plugins—easy for any dev to maintain.',
        standard: 'Zero Template Bloat',
      },
      {
        index: '04.',
        title: '100% Client Ownership',
        summary: 'Domains, hosting, and code stay strictly in your UK company name.',
        standard: 'Business-Owned Assets',
      },
      {
        index: '05.',
        title: 'Transparent Written Scope',
        summary: 'Deliverables, APIs, and limits agreed in writing before work starts.',
        standard: 'Agreed Milestones',
      },
      {
        index: '06.',
        title: 'Responsible Implementation',
        summary: 'WCAG 2.2 AA accessibility, UK GDPR limits, and human AI sign-off built in.',
        standard: 'UK GDPR · WCAG 2.2 AA',
      },
    ] as ServicesHubPrinciple[],
  },
  faqs: [
    {
      id: 'hub-faq-1',
      question: 'Should we choose WordPress or a custom React / Next.js website?',
      answer:
        'Choose WordPress block themes for frequent page publishing; choose React or Next.js for custom portals, tools, or headless frontends.',
    },
    {
      id: 'hub-faq-2',
      question: 'Can we start with a focused fix or speed audit first?',
      answer:
        'Yes. Book WordPress Speed Optimisation or a one-off Quick Fix first, with zero obligation to take a Care Plan.',
    },
    {
      id: 'hub-faq-3',
      question: 'How do you scope projects cleanly?',
      answer:
        'Email your website URL and priorities to wpcarepoint@gmail.com for a clear written proposal.',
    },
    {
      id: 'hub-faq-4',
      question: 'Can WPCarePoint preserve existing Google UK rankings during a redesign?',
      answer:
        'Yes. While no agency can guarantee rankings, we map active URLs, set single-hop 301 redirects, and verify canonicals and Schema before launch.',
    },
    {
      id: 'hub-faq-5',
      question: 'How do you handle AI automation safely for UK businesses?',
      answer:
        'Deterministic APIs run first, personal data stays minimal under UK GDPR, and human approval gates govern client-facing actions.',
    },
  ] as FaqEntry[],
  cta: {
    eyebrow: 'Ready to Scope Your Project?',
    headline: 'Discuss your website, WooCommerce store, or care scope.',
    description: `Email ${BRAND_INFO.email} with your URL and priorities for a direct written reply.`,
    mailtoSubject: 'WPCarePoint Services Enquiry',
    primaryButtonLabel: 'Visit Contact Page',
  },
};
