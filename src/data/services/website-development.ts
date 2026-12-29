import type { DedicatedServicePageConfig } from '../servicePageTypes';

export const WEBSITE_DEVELOPMENT_PAGE_DATA: DedicatedServicePageConfig = {
  id: 'website-development',
  routePath: '/services/website-development/',
  canonicalUrl: 'https://wpcarepoint.co.uk/services/website-development/',
  metaTitle: 'WordPress & React Website Development UK | WPCarePoint',
  metaDescription:
    'Custom WordPress block themes and React websites for UK businesses. Accessible WCAG 2.2 AA builds, clean code and full ownership. Scope your project.',
  serviceSchemaName: 'Website Design & Development',
  breadcrumbLabel: 'Website Design & Development',
  hero: {
    eyebrow: '01 · Website Design & Development',
    headline: 'WordPress & React websites engineered for speed and full ownership.',
    description:
      'Custom Gutenberg block themes and React or Next.js platforms built for UK organisations—accessible, maintainable, and free of page-builder bloat.',
    primaryCtaLabel: 'Book a Consultation',
    secondaryCtaLabel: 'Explore What We Build',
    secondaryCtaTargetId: 'service-intro',
    imageUrl: '/src/assets/images/wp_architecture_ui_1795994147316.jpg',
    imageAlt:
      'Laptop and smartphone displaying a custom responsive UK agency website engineered in WPCarePoint coastal teal palette',
    imageCaption: 'Tailored UK web platforms · WordPress & TypeScript',
    standards: [
      { label: 'Core Platforms', value: 'WordPress · React · Next.js' },
      { label: 'Design Standard', value: 'WCAG 2.2 AA & Mobile-First' },
      { label: 'Compliance Ready', value: 'UK GDPR & PECR Alignment' },
      { label: 'Asset Ownership', value: '100% Client-Owned Code' },
    ],
  },
  jumpLinks: [
    { label: 'Overview', targetId: 'service-intro' },
    { label: 'Website Types', targetId: 'website-types' },
    { label: 'WordPress & Technical', targetId: 'technical-depth' },
    { label: 'Process', targetId: 'delivery-process' },
    { label: 'FAQ', targetId: 'service-faq' },
    { label: 'Enquire', targetId: 'contact' },
  ],
  introSection: {
    id: 'service-intro',
    eyebrow: 'Approach to Modern Web Builds',
    title: 'Web platforms shaped around how UK teams actually publish and grow.',
    paragraphs: [
      'Multipurpose themes and heavy page builders bloat Core Web Vitals and break on routine updates.',
      'We build native WordPress Gutenberg themes for regular publishers and React/Next.js platforms for custom portals—tested on staging and 100% client-owned.',
    ],
    asideEyebrow: 'Built for Long-Term Stewardship',
    asideTitle: 'Consistent standards on every build',
    asidePoints: [
      {
        title: 'Clean Semantic HTML & Hierarchy',
        detail: 'Logical headings and fast templates built for Google UK and AI search.',
      },
      {
        title: 'Unrestricted Editorial Control',
        detail: 'Update pages and media directly without developer retainers.',
      },
      {
        title: 'Zero Proprietary Lock-In',
        detail: 'Domains, repositories, and hosting stay in your UK company name.',
      },
    ],
  },
  capabilitiesSection: {
    id: 'website-types',
    eyebrow: 'Types of Websites We Develop',
    title: 'Right-sized architecture matched to your business model.',
    description: 'Clean technical stacks selected for your content workflow and integrations.',
    items: [
      {
        index: '01.',
        title: 'UK Business & Corporate Websites',
        subtitle: 'Service Firms · B2B · Professional Practices',
        summary:
          'Fast, accessible websites turning complex B2B propositions into clear UK enquiries.',
        points: [
          'Service hierarchy aligned to UK buyer intent',
          'Accessible typography and distraction-free enquiry flows',
          'Schema.org JSON-LD and OpenGraph social metadata',
        ],
      },
      {
        index: '02.',
        title: 'Custom WordPress Block Websites',
        subtitle: 'Native Gutenberg · Lightweight Themes',
        summary:
          'Purpose-built Gutenberg block themes without sluggish drag-and-drop page-builder overhead.',
        points: [
          'Branded block patterns locked to design consistency',
          'Vetted, minimal plugin stack reducing attack surface',
          'Staging-tested updates with plain-English editor guides',
        ],
      },
      {
        index: '03.',
        title: 'React, Next.js & Custom Web Applications',
        subtitle: 'TypeScript · Portals · Bespoke UI',
        summary:
          'TypeScript frontends built for interactive calculators, client portals, and headless CMS workflows.',
        points: [
          'Component UI engineered for sub-second INP interaction',
          'Interactive scoping tools and custom user journeys',
          'Authenticated REST or GraphQL backend integration',
        ],
      },
      {
        index: '04.',
        title: 'Website Rebuilds & Legacy .co.uk Recoveries',
        subtitle: 'Migration Governance · 301 Protection',
        summary:
          'Modernise slow or outdated sites while safeguarding existing Google UK indexing and backlinks.',
        points: [
          'Search Console URL audit and backlink path mapping',
          'Single-hop server 301 redirects preventing 404 drops',
          'Controlled DNS cut-over with SSL and crawl checks',
        ],
      },
    ],
  },
  technicalSection: {
    id: 'technical-depth',
    eyebrow: 'Engineering & Craft Standards',
    title: 'Four technical pillars behind dependable UK business websites.',
    description: 'WordPress internals, integrations, accessibility, and migrations built as one system.',
    pillars: [
      {
        id: 'wordpress-expertise',
        index: '01.',
        eyebrow: 'WordPress Design & Development',
        title: 'Custom WordPress engineering without fragile plugin clutter',
        summary:
          'We replace bloated commercial themes with clean custom PHP and native Gutenberg block modules.',
        bullets: [
          'Custom post types and structured fields for UK services',
          'Security-reviewed, minimal plugin stack',
          'Clear separation of layout, logic, and media assets',
          'Editor handover guides for non-technical teams',
        ],
        calloutLabel: 'Core WordPress Benefit',
        calloutText: 'Faster editing, safer updates, lighter payloads.',
      },
      {
        id: 'custom-integrations',
        index: '02.',
        eyebrow: 'Custom Functionality & Integrations',
        title: 'Connecting your website cleanly to CRM, finance, and operations',
        summary:
          'Server-side integrations sync website enquiries directly into your active business tools.',
        bullets: [
          'Two-way CRM syncs including HubSpot and webhooks',
          'UK finance and payment hooks such as Xero and Stripe',
          'Scoped AI tools grounded in verified documentation',
          'Server-side token isolation and strict payload validation',
        ],
        calloutLabel: 'Operational Reliability',
        calloutText: 'Auditable APIs with retry safety and error alerts.',
      },
      {
        id: 'responsive-accessibility',
        index: '03.',
        eyebrow: 'Responsive Design & Accessibility',
        title: 'Readable across desktops, tablets, and narrow UK smartphones',
        summary:
          'Responsive layouts verified from 1440px monitors to 320px handsets under WCAG 2.2 AA rules.',
        bullets: [
          'Tested across 320px to 1440px viewports',
          'WCAG 2.2 AA colour contrast and logical heading order',
          'Keyboard-accessible navigation and 44px touch targets',
          'Honours user prefers-reduced-motion settings',
        ],
        calloutLabel: 'Design Standard',
        calloutText: 'WCAG 2.2 AA and UK GDPR/PECR built into UI code.',
      },
      {
        id: 'redesign-improvement',
        index: '04.',
        eyebrow: 'Website Redesign & Continuous Improvement',
        title: 'Upgrading underperforming websites without risking domain equity',
        summary:
          'We audit live speed, mobile UX, and indexing before redesigning—preserving ranking URLs.',
        bullets: [
          'Diagnosis isolating script bloat and broken links',
          'Concise British English (en-GB) buyer messaging',
          'Slug preservation and single-hop 301 redirect rules',
          'Optional WordPress Speed or Care Plan handover',
        ],
        calloutLabel: 'Transition Safety',
        calloutText: 'Review every page on staging before DNS cut-over.',
      },
    ],
  },
  processSection: {
    id: 'delivery-process',
    eyebrow: 'Our Development Process',
    title: 'Staging-first engineering from discovery through UK release.',
    description: 'Verified on an isolated staging link before anything changes on your live domain.',
    steps: [
      {
        step: '01.',
        title: 'Discovery & Technical Audit',
        summary:
          'Inspect commercial goals, URLs, UK hosting (20i, Krystal, SiteGround UK, Cloudflare), and API scope.',
        deliverable: 'Written scope & sitemap',
      },
      {
        step: '02.',
        title: 'UX Structure & Visual Design',
        summary:
          'Refine page hierarchy, responsive grids, and accessible typography around clear enquiry paths.',
        deliverable: 'UI direction & wireframes',
      },
      {
        step: '03.',
        title: 'Modular Staging Development',
        summary:
          'Build WordPress blocks or React/TypeScript views on staging with Schema.org JSON-LD and WebP media.',
        deliverable: 'Interactive staging site',
      },
      {
        step: '04.',
        title: 'QA, Launch & Handover',
        summary:
          'Verify WCAG contrast, SSL, 301 redirects, and Core Web Vitals prior to DNS cut-over and training.',
        deliverable: 'Live UK site & editor guide',
      },
    ],
  },
  whyChooseSection: {
    id: 'why-wpcarepoint-dev',
    eyebrow: 'Why Businesses Choose WPCarePoint',
    title: 'Senior engineering discipline built for long-term commercial trust.',
    description: 'Direct communication, durable codebases, and honest scope without agency layers.',
    items: [
      {
        index: '01.',
        title: 'Platform Independence Without Bias',
        summary:
          'We build cleanly in WordPress and React/Next.js—matching the stack strictly to your workflow.',
        standard: 'WordPress · React · Next.js',
      },
      {
        index: '02.',
        title: 'No Heavy Page-Builder Debt',
        summary:
          'Zero nested shortcodes or builder wrappers—keeping mobile rendering fast and patching simple.',
        standard: 'Clean DOM · Core Web Vitals',
      },
      {
        index: '03.',
        title: 'Complete Code & Account Ownership',
        summary:
          'Domains, Nominet .co.uk records, hosting, and code belong cleanly to your company.',
        standard: '100% Client Ownership',
      },
      {
        index: '04.',
        title: 'Ongoing Support When Needed',
        summary:
          'Run independently after launch or pair with WPCarePoint Website Care, Speed, or SEO.',
        standard: 'Direct Engineering Support',
      },
    ],
  },
  faqSection: {
    id: 'service-faq',
    eyebrow: 'Website Development FAQ',
    title: 'Practical answers for UK businesses planning a build or redesign.',
    description: 'Direct facts on platforms, scoping, SEO migrations, and ownership.',
    faqs: [
      {
        id: 'wd-faq-1',
        question: 'Should we choose WordPress or a custom React / Next.js build?',
        answer:
          'Choose custom WordPress Gutenberg blocks if your team edits pages and articles regularly. Choose React or Next.js for custom portals, interactive tools, or headless workflows.',
      },
      {
        id: 'wd-faq-2',
        question: 'Do you use pre-made commercial themes or drag-and-drop page builders?',
        answer:
          'No. Multipurpose themes and visual builders bloat CSS and slow mobile loads. We build lean custom WordPress block themes and bespoke TypeScript components.',
      },
      {
        id: 'wd-faq-3',
        question: 'How do you handle pricing and project scoping?',
        answer:
          'Every build is scoped in writing before work starts, based on page templates, integrations, and migration needs. Email wpcarepoint@gmail.com for a clear written proposal.',
      },
      {
        id: 'wd-faq-4',
        question: 'Can you protect our existing Google UK rankings during a website redesign?',
        answer:
          'Yes. We audit active URLs, retain matching slugs, implement single-hop 301 redirects for changed routes, and verify XML sitemaps and Schema.org at launch.',
      },
      {
        id: 'wd-faq-5',
        question: 'Will our team be able to update text, photos, and pages ourselves?',
        answer:
          'Yes. Editable block areas are structured cleanly with handover documentation so your team updates pages safely without breaking layouts.',
      },
      {
        id: 'wd-faq-6',
        question: 'What happens after launch if we need updates or ongoing maintenance?',
        answer:
          'You own 100% of the codebase with zero lock-in. Manage updates in-house, book one-off improvements, or join a WPCarePoint Care Plan.',
      },
    ],
  },
  relatedSection: {
    eyebrow: 'Related Engineering & Technical Guides',
    title: 'Explore complementary builds, brand systems, and UK guidance',
    items: [
      {
        eyebrow: 'Online Retail',
        title: 'eCommerce & WooCommerce Development',
        description:
          'GBP (£) pricing, UK VAT logic, Stripe SCA checkouts, and HPOS performance tuning.',
        ctaLabel: 'Explore WooCommerce store builds',
        targetType: 'route',
        href: '/services/ecommerce-development/',
      },
      {
        eyebrow: 'Digital Visual Systems',
        title: 'Branding & Brand Identity',
        description:
          'WCAG 2.2 AA colour palettes, readable type scales, and reusable Gutenberg UI tokens.',
        ctaLabel: 'View web branding & UI systems',
        targetType: 'route',
        href: '/services/branding-brand-identity/',
      },
      {
        eyebrow: 'UK Technical Guide',
        title: 'Gutenberg Block Themes vs Page Builders UK',
        description:
          'Compare Core Web Vitals, DOM weight, and long-term upgrade stability before rebuilding.',
        ctaLabel: 'Compare block themes vs page builders',
        targetType: 'route',
        href: '/blog/gutenberg-block-themes-vs-page-builders-uk/',
      },
    ],
  },
  ctaSection: {
    eyebrow: 'Discuss Your Website Project',
    headline: 'Ready to build or modernise your UK website with clean engineering?',
    description:
      'Email your current URL, objectives, and integration needs to wpcarepoint@gmail.com for a written scope.',
    mailtoSubject: 'Website Design & Development Scope Enquiry',
    primaryButtonLabel: 'Send Project Enquiry',
  },
};
