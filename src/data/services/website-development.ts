import type { DedicatedServicePageConfig } from '../servicePageTypes';

export const WEBSITE_DEVELOPMENT_PAGE_DATA: DedicatedServicePageConfig = {
  id: 'website-development',
  routePath: '/services/website-development/',
  canonicalUrl: 'https://wpcarepoint.co.uk/services/website-development/',
  metaTitle: 'WordPress Website Development UK',
  metaDescription:
    'Bespoke WordPress and React website development for UK businesses. WCAG 2.2 AA accessibility, clean code and full client ownership. Request scope.',
  serviceSchemaName: 'Website Design & Development',
  breadcrumbLabel: 'Website Design & Development',
  hero: {
    eyebrow: '01 · Website Design & Development',
    headline: 'Custom websites engineered for clarity, speed, and full ownership.',
    description:
      'Bespoke WordPress block builds and React or Next.js platforms—built lean without page-builder bloat.',
    primaryCtaLabel: 'Book a Consultation',
    secondaryCtaLabel: 'Explore What We Build',
    secondaryCtaTargetId: 'service-intro',
    imageUrl: '/src/assets/images/wp_architecture_ui_1795994147316.jpg',
    imageAlt:
      'Laptop and smartphone displaying a custom responsive UK agency website engineered in WPCarePoint coastal teal palette',
    imageCaption: 'Tailored UK business web platforms · WordPress & TypeScript architecture',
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
      'Many business sites slow down beneath multipurpose themes, heavy page builders, and conflicting plugins that break on routine updates.',
      'We build lean WordPress Gutenberg themes for teams publishing regularly, and React or Next.js platforms when custom portals or logic are required—tested on staging and owned outright by your company.',
    ],
    asideEyebrow: 'Built for Long-Term Stewardship',
    asideTitle: 'Consistent standards on every build',
    asidePoints: [
      {
        title: 'Clean Semantic HTML & Hierarchy',
        detail:
          'Logical headings and fast-rendering templates built for Google UK and AI search.',
      },
      {
        title: 'Unrestricted Editorial Control',
        detail:
          'Edit pages, copy, and imagery cleanly without developer retainers for routine updates.',
      },
      {
        title: 'Zero Proprietary Lock-In',
        detail:
          'Domains, repositories, themes, and hosting stay registered in your company name.',
      },
    ],
  },
  capabilitiesSection: {
    id: 'website-types',
    eyebrow: 'Types of Websites We Develop',
    title: 'Right-sized architecture matched to your business model and technical needs.',
    description:
      'We avoid one-size-fits-all templates, selecting the cleanest technical stack for your content workflow, integrations, and operational roadmap.',
    items: [
      {
        index: '01.',
        title: 'UK Business & Corporate Websites',
        subtitle: 'Service Firms · B2B · Professional Practices',
        summary:
          'Clear, conversion-focused websites that communicate complex services concisely, establish credibility across British markets, and direct prospects into structured enquiries.',
        points: [
          'Service hierarchy tailored to UK buyer search behaviour',
          'Accessible typography and distraction-free enquiry flows',
          'Structured Schema.org and OpenGraph social metadata',
        ],
      },
      {
        index: '02.',
        title: 'Custom WordPress Block Websites',
        subtitle: 'Native Gutenberg · Lightweight Custom Themes',
        summary:
          'Purpose-built WordPress themes using native block editor components instead of heavy drag-and-drop page builders—keeping administration familiar and pages lean.',
        points: [
          'Reusable branded block patterns locked to design consistency',
          'Minimal, vetted plugin footprint reducing security exposure',
          'Staging-tested theme updates with simple team handover guides',
        ],
      },
      {
        index: '03.',
        title: 'React, Next.js & Custom Web Applications',
        subtitle: 'TypeScript · Frontend Portals · Bespoke UI',
        summary:
          'Modern TypeScript web platforms and frontend applications built when an organisation needs custom interactive tools, client portals, dashboards, or headless content architecture.',
        points: [
          'Component-driven UI libraries engineered for fast interaction',
          'Interactive scoping tools, calculators, and bespoke customer journeys',
          'Clean REST or GraphQL connectivity to backend systems',
        ],
      },
      {
        index: '04.',
        title: 'Website Rebuilds & Legacy .co.uk Recoveries',
        subtitle: 'Migration Governance · 301 Protection',
        summary:
          'Replacing outdated, slow, or compromised websites without discarding historical search value—carefully mapping URLs, cleaning broken assets, and protecting live indexing.',
        points: [
          'Audit of existing Search Console URLs and historical backlink paths',
          'Single-hop server-level 301 redirect rules preventing 404 drops',
          'Controlled DNS cut-over with SSL and post-launch crawl checks',
        ],
      },
    ],
  },
  technicalSection: {
    id: 'technical-depth',
    eyebrow: 'Engineering & Craft Standards',
    title: 'Four technical pillars behind dependable, high-trust UK business websites.',
    description:
      'From WordPress internals and third-party APIs to accessibility and structural redesigns, every layer works as a cohesive system.',
    pillars: [
      {
        id: 'wordpress-expertise',
        index: '01.',
        eyebrow: 'WordPress Design & Development',
        title: 'Custom WordPress engineering without fragile plugin clutter',
        summary:
          'WordPress remains one of the most practical publishing platforms for UK organisations when engineered properly. We avoid bloated commercial multipurpose themes and stack custom PHP/block modules cleanly.',
        bullets: [
          'Custom post types and structured fields built cleanly for your services',
          'Curated, security-reviewed plugin stack rather than unnecessary add-ons',
          'Clean separation between layout presentation, custom logic, and media assets',
          'Editor training documentation so your team manages day-to-day publishing easily',
        ],
        calloutLabel: 'Core WordPress Benefit',
        calloutText: 'Faster editing, cleaner updates, and noticeably lighter frontend payloads.',
      },
      {
        id: 'custom-integrations',
        index: '02.',
        eyebrow: 'Custom Functionality & Integrations',
        title: 'Connecting your website cleanly to CRM, finance, and operations',
        summary:
          'Your website should never sit in isolation as a digital brochure. We build reliable server-side integrations and bespoke modules linking enquiries directly to existing business systems.',
        bullets: [
          'Two-way CRM and pipeline integrations including HubSpot and structured webhooks',
          'Accounting, quoting, and payment system hooks such as Xero and Stripe UK',
          'Scoped AI workflow tools and grounded knowledge search where operationally useful',
          'Signed requests, input validation, and private credential handling on server boundaries',
        ],
        calloutLabel: 'Operational Reliability',
        calloutText: 'Auditable API workflows built with retry safety and clear error alerts.',
      },
      {
        id: 'responsive-accessibility',
        index: '03.',
        eyebrow: 'Responsive Design & Accessibility',
        title: 'Readable across desktop monitors, tablets, and narrow UK mobile viewports',
        summary:
          'Over half of UK commercial research starts on mobile devices. We build responsive layouts tested across real viewport sizes while treating accessibility as a fundamental engineering requirement.',
        bullets: [
          'Layout verification from 1440px wide desktops down to 320px narrow handsets',
          'WCAG 2.2 AA alignment for contrast ratios, focus states, and logical heading order',
          'Keyboard-accessible menus, accordions, and generous mobile tap targets (>= 44px)',
          'Respects user prefers-reduced-motion settings cleanly without hiding content',
        ],
        calloutLabel: 'Design Standard',
        calloutText: 'WCAG 2.2 AA and UK GDPR/PECR discipline embedded directly into UI code.',
      },
      {
        id: 'redesign-improvement',
        index: '04.',
        eyebrow: 'Website Redesign & Continuous Improvement',
        title: 'Upgrading underperforming or outdated websites with zero guesswork',
        summary:
          'Not every business needs to throw away its domain equity to modernise UX. We audit existing page performance, content clarity, mobile usability, and technical SEO before redesigning.',
        bullets: [
          'Technical diagnosis isolating layout friction, script bottlenecks, and dead links',
          'Clearer messaging hierarchy written in crisp, natural British English (en-GB)',
          'Seamless URL slug preservation and tested 301 redirect mappings on launch',
          'Direct follow-on support for WordPress Speed Optimisation or ongoing Care Plans',
        ],
        calloutLabel: 'Transition Safety',
        calloutText: 'Staging previews allow your team to review every page before DNS cut-over.',
      },
    ],
  },
  processSection: {
    id: 'delivery-process',
    eyebrow: 'Our Development Process',
    title: 'Staging-first engineering from discovery through controlled UK release.',
    description:
      'Every milestone is verified in writing and previewed on an isolated staging link before anything changes on your live domain.',
    steps: [
      {
        step: '01.',
        title: 'Discovery & Technical Audit',
        summary:
          'We inspect your commercial goals, existing URLs, UK hosting setup (such as 20i, Krystal, SiteGround UK, or Cloudflare), and integration requirements to confirm the cleanest build stack.',
        deliverable: 'Written technical scope & sitemap',
      },
      {
        step: '02.',
        title: 'UX Structure & Visual Design',
        summary:
          'Key page templates, service hierarchies, responsive grid proportions, and brand typography are refined around user clarity and effortless enquiry paths.',
        deliverable: 'Interactive UI design direction',
      },
      {
        step: '03.',
        title: 'Modular Staging Development',
        summary:
          'We engineer clean WordPress blocks or React / TypeScript components on a private staging server, integrating custom APIs, SEO metadata, and compressed assets cleanly.',
        deliverable: 'Full interactive staging website',
      },
      {
        step: '04.',
        title: 'QA, Launch & Handover',
        summary:
          'Cross-device responsiveness, WCAG contrast, SSL certificates, 301 redirects, and core speed hygiene are tested prior to coordinated DNS cut-over and editor handover.',
        deliverable: 'Live UK website & team documentation',
      },
    ],
  },
  whyChooseSection: {
    id: 'why-wpcarepoint-dev',
    eyebrow: 'Why Businesses Choose WPCarePoint',
    title: 'Senior engineering discipline built for long-term commercial trust.',
    description:
      'We focus on transparent written communication, durable codebases, and honest recommendations without inflated agency layers.',
    items: [
      {
        index: '01.',
        title: 'Platform Independence Without Bias',
        summary:
          'Because we engineer cleanly in both WordPress and React / Next.js, we recommend the right tool for your team rather than forcing every brief into one template.',
        standard: 'WordPress · React · Next.js · TypeScript',
      },
      {
        index: '02.',
        title: 'No Heavy Page-Builder Debt',
        summary:
          'Avoiding nested shortcodes and unnecessary builder wrappers keeps mobile rendering fast, security patching straightforward, and future redesigns painless.',
        standard: 'Clean DOM · Core Web Vitals Focus',
      },
      {
        index: '03.',
        title: 'Complete Code & Account Ownership',
        summary:
          'Domains, Nominet .co.uk records, hosting, repositories, and WordPress assets belong cleanly to your company from launch day onwards.',
        standard: '100% Client Ownership',
      },
      {
        index: '04.',
        title: 'Ongoing Support When Needed',
        summary:
          'After launch, you can run independently or pair your new website with WPCarePoint Website Care, WordPress Speed Optimisation, or SEO & AI Search growth.',
        standard: 'Direct Email Engineering Support',
      },
    ],
  },
  faqSection: {
    id: 'service-faq',
    eyebrow: 'Website Development FAQ',
    title: 'Practical questions from UK business owners planning a new build or redesign.',
    description:
      'Straightforward answers on platform choice, timelines, content ownership, and migration care.',
    faqs: [
      {
        id: 'wd-faq-1',
        question: 'Should we choose WordPress or a custom React / Next.js build?',
        answer:
          'For service websites and company marketing platforms where your team regularly edits copy, case notes, or articles in a familiar dashboard, custom WordPress block architecture is usually ideal. When you require bespoke interactive dashboards, authenticated client portals, or custom software workflows, React, Next.js, and TypeScript provide cleaner structure and speed.',
      },
      {
        id: 'wd-faq-2',
        question: 'Do you use pre-made commercial themes or drag-and-drop page builders?',
        answer:
          'No. Multipurpose themes and heavy page builders add excess CSS, JavaScript, and maintenance fragility. We build clean custom WordPress block layouts and bespoke TypeScript components tailored specifically around your pages.',
      },
      {
        id: 'wd-faq-3',
        question: 'How do you handle pricing and project scoping?',
        answer:
          'Every website build is scoped transparently in writing before work begins, based on page architecture, design complexity, custom integrations, and migration requirements. Email your brief or existing URL to contact@wpcarepoint.co.uk for a clear written proposal.',
      },
      {
        id: 'wd-faq-4',
        question: 'Can you protect our existing Google UK rankings during a website redesign?',
        answer:
          'Yes. Before replacing an existing site, we audit active indexed URLs, preserve matching URL slugs wherever possible, implement clean single-hop 301 redirects for changed routes, and verify XML sitemaps and Schema.org graphs on launch.',
      },
      {
        id: 'wd-faq-5',
        question: 'Will our team be able to update text, photos, and pages ourselves?',
        answer:
          'Yes. We structure editable regions cleanly and provide straightforward handover guidance so non-technical team members can publish routine updates safely without breaking page layouts.',
      },
      {
        id: 'wd-faq-6',
        question: 'What happens after launch if we need updates or ongoing maintenance?',
        answer:
          'Every codebase belongs to you with zero lock-in. You can manage it in-house, request one-off improvements, or transition seamlessly onto a WPCarePoint Website Care Plan for staging-tested updates and encrypted off-site backups.',
      },
    ],
  },
  relatedSection: {
    eyebrow: 'Related Engineering & Support',
    title: 'Explore complementary WPCarePoint services',
    items: [
      {
        eyebrow: 'Online Retail',
        title: 'eCommerce & WooCommerce Development',
        description:
          'GBP (£) pricing, UK VAT tax logic, Stripe UK SCA checkouts, and Royal Mail / DPD delivery configurations engineered for mobile speed.',
        ctaLabel: 'Explore eCommerce Builds',
        targetType: 'route',
        href: '/services/ecommerce-development/',
      },
      {
        eyebrow: 'Performance Engineering',
        title: 'WordPress Speed Optimisation',
        description:
          'Dedicated bottleneck diagnosis, Core Web Vitals tuning, image compression, caching, and database optimisation for existing WordPress websites.',
        ctaLabel: 'Explore Speed Optimisation',
        targetType: 'route',
        href: '/wordpress-speed-optimisation/',
      },
      {
        eyebrow: 'Ongoing Protection',
        title: 'Website Care & Technical Support',
        description:
          'Staging-tested updates, encrypted off-site backups, and standalone WordPress Quick Fix remediation without long-term lock-in.',
        ctaLabel: 'Explore Website Care',
        targetType: 'route',
        href: '/services/website-care-support/',
      },
    ],
  },
  ctaSection: {
    eyebrow: 'Discuss Your Website Project',
    headline: 'Ready to build or modernise your UK website with clean engineering?',
    description:
      'Send your current website URL (if redesigning), key commercial objectives, and required integrations to contact@wpcarepoint.co.uk. We review every brief directly and respond in writing.',
    mailtoSubject: 'Website Design & Development Scope Enquiry',
    primaryButtonLabel: 'Send Project Enquiry',
  },
};
