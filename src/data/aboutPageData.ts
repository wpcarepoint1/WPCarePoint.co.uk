import {
  BRAND_INFO,
  CORE_SERVICE_TRACKS,
  WORKING_PROCESS_STEPS,
} from './homepageData';

export interface AboutApproachStep {
  step: string;
  title: string;
  summary: string;
}

export interface AboutValueItem {
  index: string;
  title: string;
  summary: string;
  standard: string;
}

export interface AboutTechItem {
  index: string;
  name: string;
  role: string;
  summary: string;
}

export const ABOUT_PAGE_DATA = {
  routePath: '/about/',
  canonicalUrl: 'https://wpcarepoint.co.uk/about/',
  metaTitle: 'About WPCarePoint — UK WordPress Agency',
  metaDescription:
    'Meet WPCarePoint, a UK WordPress, WooCommerce and AI web engineering agency based in Nutfield, Surrey. Open code, staging discipline, full ownership.',
  eyebrow: 'About WPCarePoint · Surrey, United Kingdom',
  headline: 'Practical UK web engineering rooted in clarity and client ownership.',
  description:
    'A Surrey WordPress, WooCommerce, Next.js, and AI agency helping UK businesses run fast websites they own.',
  heroImageUrl: '/src/assets/images/ai_automation_desk_1795994146398.jpg',
  heroImageAlt:
    'Two WPCarePoint UK engineers collaborating over web workflow architecture in our Surrey studio',
  heroImageCaption:
    'Nutfield, Surrey (RH1 4HW) · Serving Redhill, Gatwick, Crawley, Surrey & UK',
  standards: [
    { label: 'Core Practice', value: 'WordPress & Digital Engineering' },
    { label: 'UK Studio Base', value: 'Nutfield, Surrey RH1 4HW' },
    { label: 'Delivery Model', value: 'Staging-First & Direct Email' },
    { label: 'Client Guarantee', value: '100% Ownership of Code & Domains' },
  ],
  storySection: {
    id: 'our-story',
    eyebrow: 'Our Story & Purpose',
    title: 'Focused digital craft built for day-to-day operational reliability.',
    paragraphs: [
      'WPCarePoint focuses on keeping UK WordPress sites fast, clean, and dependable rather than patching over fragile page builders.',
      'From Nutfield, Surrey (RH1 4HW)—beside Redhill, Gatwick, and Crawley—we deliver WordPress, WooCommerce, Next.js, API automation, and Technical SEO across Surrey, London, and the UK via direct email scoping.',
    ],
    summaryCard: {
      eyebrow: 'Agency Positioning',
      title: 'WordPress Core · Hybrid Digital Capability',
      points: [
        'Custom WordPress block builds, speed tuning & care',
        'WooCommerce retail built for GBP (£), VAT & Stripe SCA',
        'React, Next.js & TypeScript for bespoke apps',
        'Human-supervised AI workflows, APIs & Technical SEO',
      ],
    },
  },
  whatWeDoSection: {
    id: 'what-we-do',
    eyebrow: 'What We Do',
    title: 'Five connected capabilities engineered cleanly together.',
    description: 'From custom builds and GBP checkouts to automation, care, and search.',
    tracks: CORE_SERVICE_TRACKS,
  },
  approachSection: {
    id: 'our-approach',
    eyebrow: 'Our Approach',
    title: 'Five clear steps on every engagement.',
    description: 'Operational clarity before writing code.',
    steps: [
      {
        step: '01.',
        title: 'Understand Business Goals',
        summary: 'Clarify objectives, URL scope, and editing workflows upfront.',
      },
      {
        step: '02.',
        title: 'Recommend Right Stack',
        summary: 'WordPress Gutenberg, WooCommerce, or Next.js chosen strictly by fit.',
      },
      {
        step: '03.',
        title: 'Build Maintainably',
        summary: 'Clean markup, minimal vetted plugins, and documented code.',
      },
      {
        step: '04.',
        title: 'Test on Staging',
        summary: 'Verify mobile breakpoints, WCAG contrast, payments, and 301s first.',
      },
      {
        step: '05.',
        title: 'Support Ongoing Growth',
        summary: 'Run independently or add Website Care and speed tuning.',
      },
    ] as AboutApproachStep[],
  },
  valuesSection: {
    id: 'our-values',
    eyebrow: 'Our Values',
    title: 'Six principles guiding every architecture and support choice.',
    description: 'Engineering discipline for businesses relying on their site daily.',
    items: [
      {
        index: '01.',
        title: 'Quality over complexity',
        summary: 'Lean architecture over visual gimmicks or stacked plugins.',
        standard: 'Lean Semantic Builds',
      },
      {
        index: '02.',
        title: 'Transparent communication',
        summary: 'Scopes, trade-offs, and steps confirmed clearly in writing.',
        standard: 'Direct Written Clarity',
      },
      {
        index: '03.',
        title: 'Responsible technology',
        summary: 'UK GDPR limits, WCAG 2.2 AA contrast, and human AI sign-off.',
        standard: 'Privacy & Control',
      },
      {
        index: '04.',
        title: 'Full client ownership',
        summary: 'Domains, hosting, and code belong cleanly to your company.',
        standard: 'Zero Vendor Lock-In',
      },
      {
        index: '05.',
        title: 'Long-term maintainability',
        summary: 'Clean code any competent developer or editor can pick up.',
        standard: 'Clean Technical Handover',
      },
      {
        index: '06.',
        title: 'Evidence-led improvement',
        summary: 'Speed, crawlability, and UI edits driven by real diagnostics.',
        standard: 'Measured Iteration',
      },
    ] as AboutValueItem[],
  },
  techSection: {
    id: 'technology-expertise',
    eyebrow: 'Technology & Expertise',
    title: 'Proven platforms chosen for utility, speed, and longevity.',
    description: 'Open ecosystems and clean code—zero agency lock-in.',
    items: [
      {
        index: '01.',
        name: 'WordPress',
        role: 'Core CMS Specialisation',
        summary: 'Custom Gutenberg block themes with lean, intuitive editing.',
      },
      {
        index: '02.',
        name: 'WooCommerce',
        role: 'UK Online Retail',
        summary: 'HPOS orders, GBP (£) & UK VAT rules, Stripe SCA, Royal Mail / DPD.',
      },
      {
        index: '03.',
        name: 'React',
        role: 'Interactive Interfaces',
        summary: 'TypeScript UIs for calculators, bookings, and custom portals.',
      },
      {
        index: '04.',
        name: 'Next.js',
        role: 'Modern Web Architecture',
        summary: 'Fast static routing, SSR, and structured SEO metadata.',
      },
      {
        index: '05.',
        name: 'APIs & Integrations',
        role: 'Connected Systems',
        summary: 'Signed webhooks and REST syncs for HubSpot, Xero, and Stripe.',
      },
      {
        index: '06.',
        name: 'Business Automation',
        role: 'Workflow Engineering',
        summary: 'CRM routing and bounded AI flows under UK GDPR guardrails.',
      },
      {
        index: '07.',
        name: 'Performance & Search Readiness',
        role: 'Speed, SEO & AI Search',
        summary: 'Core Web Vitals tuning, crawl hygiene, Schema.org JSON-LD, AIO/GEO.',
      },
    ] as AboutTechItem[],
  },
  processSection: {
    id: 'working-process',
    eyebrow: 'Our Working Process',
    title: 'Consistent staging-first delivery across builds and support.',
    description: 'One sequence across every build, speed audit, and care plan.',
    steps: WORKING_PROCESS_STEPS,
  },
  whyWorkWithUsSection: {
    id: 'why-work-with-us',
    eyebrow: 'Why Businesses Work With Us',
    title: 'Dependable technical stewardship without agency friction.',
    description: 'Direct access to the engineers building and maintaining your platform.',
    points: [
      {
        index: '01.',
        title: 'Direct Engineering Correspondence',
        summary: 'Written scoping at contact@wpcarepoint.co.uk—no sales scripts.',
      },
      {
        index: '02.',
        title: 'Honest Technical Advice',
        summary: 'When Speed Optimisation or a Quick Fix beats a full rebuild, we say so.',
      },
      {
        index: '03.',
        title: 'Staging & Safe Migrations',
        summary: 'Updates, redesigns, and single-hop 301s verified on staging first.',
      },
      {
        index: '04.',
        title: 'Zero Fabricated Claims',
        summary: 'No fake star widgets, invented case counts, or ranking guarantees.',
      },
    ],
  },
  cta: {
    eyebrow: 'Discuss Your Requirements',
    headline: 'Speak directly with WPCarePoint about your site or store.',
    description: `Email ${BRAND_INFO.email} or open Contact for a written scope.`,
    mailtoSubject: 'About WPCarePoint — Project & Support Enquiry',
    primaryButtonLabel: 'Go to Contact Page',
  },
};
