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
    'A Surrey-based WordPress, WooCommerce, Next.js, and AI agency helping British organisations build fast sites they genuinely own.',
  heroImageUrl: '/src/assets/images/ai_automation_desk_1795994146398.jpg',
  heroImageAlt:
    'Two WPCarePoint UK engineers collaborating over web workflow architecture in our Surrey studio',
  heroImageCaption:
    'Nutfield, Surrey (RH1 4HW) · Supporting Redhill, Gatwick, Crawley, Surrey & UK businesses',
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
      'WPCarePoint started with a straightforward goal: keeping WordPress websites fast, clean, and reliable rather than patching over fragile page builders.',
      'From Nutfield, Surrey (RH1 4HW)—right beside Redhill and minutes from Gatwick and Crawley—we deliver custom WordPress, WooCommerce, Next.js, API automation, and Technical SEO remotely for organisations across Surrey, London, and the wider UK with direct written scoping.',
    ],
    summaryCard: {
      eyebrow: 'Agency Positioning',
      title: 'WordPress Core · Hybrid Digital Capability',
      points: [
        'Custom WordPress block builds, speed tuning & care',
        'WooCommerce retail built around GBP (£), VAT & Stripe SCA',
        'React, Next.js & TypeScript for bespoke applications',
        'Human-supervised AI workflows, APIs & Technical SEO',
      ],
    },
  },
  whatWeDoSection: {
    id: 'what-we-do',
    eyebrow: 'What We Do',
    title: 'Five connected capabilities engineered cleanly together.',
    description:
      'From initial build and online checkout reliability to automation, ongoing care, and search visibility.',
    tracks: CORE_SERVICE_TRACKS,
  },
  approachSection: {
    id: 'our-approach',
    eyebrow: 'Our Approach',
    title: 'Five clear steps on every engagement.',
    description:
      'Understanding operational context before recommending code or tooling.',
    steps: [
      {
        step: '01.',
        title: 'Understand Business Goals',
        summary:
          'Clarify objectives, URL constraints, and editing needs before scoping.',
      },
      {
        step: '02.',
        title: 'Recommend Right Stack',
        summary:
          'WordPress Gutenberg, WooCommerce, or custom Next.js based strictly on fit.',
      },
      {
        step: '03.',
        title: 'Build Maintainably',
        summary:
          'Clean markup, minimal plugins, and documented code built to last.',
      },
      {
        step: '04.',
        title: 'Test on Staging',
        summary:
          'Verify mobile breakpoints, WCAG contrast, payments, and 301s before release.',
      },
      {
        step: '05.',
        title: 'Support Ongoing Growth',
        summary:
          'Run independently or pair with Website Care Plans and speed tuning.',
      },
    ] as AboutApproachStep[],
  },
  valuesSection: {
    id: 'our-values',
    eyebrow: 'Our Values',
    title: 'Six principles guiding every architecture and support choice.',
    description:
      'Engineering discipline for businesses that depend on their website daily.',
    items: [
      {
        index: '01.',
        title: 'Quality over complexity',
        summary: 'Clean architecture over heavy visual gimmicks or stacked plugins.',
        standard: 'Lean Semantic Builds',
      },
      {
        index: '02.',
        title: 'Transparent communication',
        summary: 'Every scope, trade-off, and next step confirmed clearly in writing.',
        standard: 'Direct Written Clarity',
      },
      {
        index: '03.',
        title: 'Responsible technology',
        summary: 'UK GDPR boundaries, WCAG accessibility, and human AI oversight.',
        standard: 'Privacy & Control',
      },
      {
        index: '04.',
        title: 'Full client ownership',
        summary: 'Domains, hosting, and code repositories remain in your company name.',
        standard: 'Zero Vendor Lock-In',
      },
      {
        index: '05.',
        title: 'Long-term maintainability',
        summary: 'Clean structure so any competent engineer or editor can step in safely.',
        standard: 'Clean Technical Handover',
      },
      {
        index: '06.',
        title: 'Evidence-led improvement',
        summary: 'Speed, crawlability, and UI refinements guided by real site diagnostics.',
        standard: 'Measured Iteration',
      },
    ] as AboutValueItem[],
  },
  techSection: {
    id: 'technology-expertise',
    eyebrow: 'Technology & Expertise',
    title: 'Proven platforms chosen for business utility, speed, and longevity.',
    description:
      'Open ecosystems and clean code rather than proprietary agency lock-in.',
    items: [
      {
        index: '01.',
        name: 'WordPress',
        role: 'Core CMS Specialisation',
        summary:
          'Custom Gutenberg block themes and lightweight editorial control for UK teams.',
      },
      {
        index: '02.',
        name: 'WooCommerce',
        role: 'UK Online Retail',
        summary:
          'HPOS order tables, GBP (£) & UK VAT logic, Stripe SCA, and Royal Mail / DPD zones.',
      },
      {
        index: '03.',
        name: 'React',
        role: 'Interactive Interfaces',
        summary:
          'Modular TypeScript UIs for calculators, booking steps, and bespoke frontends.',
      },
      {
        index: '04.',
        name: 'Next.js',
        role: 'Modern Web Architecture',
        summary:
          'Structured routing, static pre-rendering, and clean SEO metadata pipelines.',
      },
      {
        index: '05.',
        name: 'APIs & Integrations',
        role: 'Connected Systems',
        summary:
          'Signed webhooks and REST syncs connecting HubSpot, Xero, Stripe, and back-office tools.',
      },
      {
        index: '06.',
        name: 'Business Automation',
        role: 'Workflow Engineering',
        summary:
          'Lead routing, CRM syncs, and bounded AI workflows under UK GDPR guardrails.',
      },
      {
        index: '07.',
        name: 'Performance & Search Readiness',
        role: 'Speed, SEO & AI Search',
        summary:
          'Core Web Vitals tuning, caching hygiene, crawl structure, Schema.org JSON-LD, and AIO / GEO clarity.',
      },
    ] as AboutTechItem[],
  },
  processSection: {
    id: 'working-process',
    eyebrow: 'Our Working Process',
    title: 'Consistent staging-first delivery across builds and support.',
    description:
      'One clear sequence across every WPCarePoint build, speed review, and care plan.',
    steps: WORKING_PROCESS_STEPS,
  },
  whyWorkWithUsSection: {
    id: 'why-work-with-us',
    eyebrow: 'Why Businesses Work With Us',
    title: 'Dependable technical stewardship without agency friction.',
    description:
      'Direct access to the engineers building and supporting your platform.',
    points: [
      {
        index: '01.',
        title: 'Direct Engineering Correspondence',
        summary:
          'No sales layers or call-centre scripts—scoping at contact@wpcarepoint.co.uk happens directly in writing.',
      },
      {
        index: '02.',
        title: 'Honest Technical Advice',
        summary:
          'We tell you plainly when a targeted Speed Optimisation or Quick Fix beats an unnecessary rebuild.',
      },
      {
        index: '03.',
        title: 'Staging & Safe Migrations',
        summary:
          'Updates, redesigns, and single-hop 301 maps are checked in staging before touching live domains.',
      },
      {
        index: '04.',
        title: 'Zero Fabricated Claims',
        summary:
          'No invented review scores, fake case metrics, or ranking guarantees—trust built on clean delivery.',
      },
    ],
  },
  cta: {
    eyebrow: 'Discuss Your Requirements',
    headline: 'Speak directly with WPCarePoint about your site or store.',
    description: `Start a written scoping conversation via Contact or email ${BRAND_INFO.email}.`,
    mailtoSubject: 'About WPCarePoint — Project & Support Enquiry',
    primaryButtonLabel: 'Go to Contact Page',
  },
};
