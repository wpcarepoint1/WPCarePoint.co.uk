import type { DedicatedServicePageConfig } from '../servicePageTypes';

export const CUSTOM_SOFTWARE_DEVELOPMENT_PAGE_DATA: DedicatedServicePageConfig = {
  id: 'custom-software-development',
  routePath: '/services/custom-software-development/',
  canonicalUrl: 'https://wpcarepoint.co.uk/services/custom-software-development/',
  metaTitle: 'Custom Software Development UK | WPCarePoint',
  metaDescription:
    'Custom web applications, client portals, admin dashboards and workflow software engineered in React and TypeScript for UK teams.',
  serviceSchemaName: 'Custom Software Development',
  breadcrumbLabel: 'Custom Software Development',
  hero: {
    eyebrow: 'Business Systems & Automation · Full Web Applications',
    headline: 'Custom software development for portals, dashboards, and internal business apps.',
    description:
      'When spreadsheets, email chains, and disconnected SaaS tools slow operations down, we build clean, maintainable web applications in React, Next.js, and TypeScript—owned outright by your team.',
    primaryCtaLabel: 'Discuss Software Scope',
    secondaryCtaLabel: 'See Challenges Solved',
    secondaryCtaTargetId: 'software-problems',
    imageUrl: '/src/assets/images/service_custom_software_1798554635759.jpg',
    imageAlt:
      'Software engineering desk in a natural-light UK studio displaying modular web application architecture and structured dashboards',
    imageCaption: 'Client portals, staff dashboards & workflow apps built in TypeScript',
    standards: [
      { label: 'Frontend Stack', value: 'React · Next.js · TypeScript' },
      { label: 'Access Control', value: 'Role-Based Auth & Audits' },
      { label: 'Data & APIs', value: 'Structured REST & SQL/NoSQL' },
      { label: 'Ownership', value: '100% Client Source Repo' },
    ],
  },
  jumpLinks: [
    { label: 'Overview', targetId: 'service-intro' },
    { label: 'Problems', targetId: 'software-problems' },
    { label: 'Capabilities', targetId: 'software-capabilities' },
    { label: 'Suitability', targetId: 'software-suitability' },
    { label: 'FAQ', targetId: 'service-faq' },
    { label: 'Enquire', targetId: 'contact' },
  ],
  sectionOrder: [
    'intro',
    'problems',
    'capabilities',
    'suitability',
    'technical',
    'process',
    'whyChoose',
  ],
  capabilitiesLayout: 'grid-2x2',
  introSection: {
    id: 'service-intro',
    eyebrow: 'Standalone Applications vs Site Add-Ons',
    title: 'Software built around how your business actually operates.',
    paragraphs: [
      'Growing teams often outgrow fragile spreadsheets and multi-tab email approvals long before they need a giant enterprise suite. Custom business software bridges that gap cleanly—giving staff and clients one calm, role-based workspace.',
      'To keep our services crystal clear: use Custom Web Solutions & Integrations when adding bespoke WordPress blocks or REST connectors to an existing website. Choose Custom Software Development when you need a dedicated web application—such as a client portal, staff dashboard, quoting platform, or workflow tool.',
    ],
    asideEyebrow: 'Engineering Discipline',
    asideTitle: 'Maintainable code over fragile shortcuts',
    asidePoints: [
      {
        title: 'Right-Sized Architecture',
        detail: 'Built in mainstream TypeScript stacks so internal or future developers can work cleanly.',
      },
      {
        title: 'Role-Based Security',
        detail: 'Every route validates permissions server-side before returning or editing records.',
      },
      {
        title: 'Documented Handover',
        detail: 'Includes schema notes, environment guidance, and clean repository history.',
      },
    ],
  },
  problemsSection: {
    id: 'software-problems',
    eyebrow: 'Operational Friction Solved',
    title: 'Replacing fragile spreadsheets and scattered portals with one reliable system.',
    description: 'Clear status tracking, cleaner data quality, and fewer repetitive admin errors.',
    layout: 'comparison-rows',
    items: [
      {
        index: '01.',
        problem: 'Critical Workflows Trapped in Shared Spreadsheets',
        impact: 'Version conflicts, overwritten formulas, and zero audit history slow decisions.',
        solution: 'Model records in a structured database with clear roles, validation, and status trails.',
        boundaryNote: 'Reliable single source',
      },
      {
        index: '02.',
        problem: 'Clunky Email-Based Client Status Updates',
        impact: 'Staff lose hours emailing documents, chasing approvals, and resending progress notes.',
        solution: 'Give customers a calm self-service portal with controlled document and status views.',
        boundaryNote: 'Role-scoped access',
      },
      {
        index: '03.',
        problem: 'Disconnected Dashboards Requiring Manual Exports',
        impact: 'Leaders stitch CSV files together weekly just to inspect basic operational totals.',
        solution: 'Build API-connected dashboards showing live, validated operational views.',
        boundaryNote: 'Scoped to verified APIs',
      },
      {
        index: '04.',
        problem: 'Rigid Off-the-Shelf Licensing & Workarounds',
        impact: 'Paying per-seat for bloated tools that still lack your core approval logic.',
        solution: 'Deliver a lean application matched tightly to the features your team actually uses.',
        boundaryNote: 'No proprietary lock-in',
      },
    ],
  },
  capabilitiesSection: {
    id: 'software-capabilities',
    eyebrow: 'Custom Software Capabilities',
    title: 'Full-stack business applications designed for clarity and longevity.',
    description: 'From focused MVP workflows through multi-role operational dashboards.',
    items: [
      {
        index: '01.',
        title: 'Client & Staff Web Portals',
        subtitle: 'Auth · Permissions · Documents',
        summary: 'Secure, brand-matched portals where customers or staff track requests, files, and updates.',
        points: [
          'Individual sign-in with strict role-based data boundaries',
          'Clean request submission, approval, and status timelines',
          'Accessible responsive layouts across desktop, tablet, and phone',
        ],
      },
      {
        index: '02.',
        title: 'Admin Dashboards & Reporting Tools',
        subtitle: 'Filters · Workflows · Exports',
        summary: 'Structured operational interfaces turning fragmented data into clear daily decisions.',
        points: [
          'Fast searchable tables, filtering, and status queues',
          'Practical CSV/report exports and printable views where needed',
          'Zero noisy decorative charts—only useful operational signals',
        ],
      },
      {
        index: '03.',
        title: 'API-Connected Workflow Applications',
        subtitle: 'REST · Webhooks · Server Logic',
        summary: 'Internal apps bridging payments, CRMs, scheduling tools, and specialist services.',
        points: [
          'Server-side secret management and strict payload validation',
          'Idempotent webhook handling with clear failure alerts',
          'Modular integration layers easy to extend over time',
        ],
      },
      {
        index: '04.',
        title: 'Modern React, Next.js & TypeScript Builds',
        subtitle: 'Maintainable · Tested · Owned',
        summary: 'Clean, strictly typed codebases built for performance, accessibility, and handover.',
        points: [
          'Component-driven UI following WCAG 2.2 AA standards',
          'Smoke tests and staging QA across core user workflows',
          'Full Git repository and technical runbook handover',
        ],
      },
    ],
  },
  suitabilitySection: {
    id: 'software-suitability',
    eyebrow: 'Scoping Honesty',
    title: 'Choosing between full custom software, ERP, or WordPress modules.',
    description: 'Pick the smallest dependable architecture that solves the real business problem.',
    goodFitTitle: 'Custom software development fits cleanly when:',
    goodFit: [
      {
        title: 'Your Workflow Is a Core Competitive Process',
        detail: 'Off-the-shelf SaaS forces clumsy workarounds across multiple staff roles.',
      },
      {
        title: 'Multiple User Roles Share Live Records',
        detail: 'Clients, managers, and admins each need tailored views and strict permissions.',
      },
      {
        title: 'You Want Long-Term Code Ownership',
        detail: 'Prefer a clean TypeScript codebase over rising per-seat subscription sprawl.',
      },
    ],
    considerOtherTitle: 'Compare adjacent WPCarePoint pages:',
    considerOther: [
      {
        label: 'Custom Web Solutions & Integrations',
        routePath: '/services/custom-web-solutions-integrations/',
        note: 'Choose this for bespoke WordPress blocks, calculators, or REST connectors on an existing site.',
      },
      {
        label: 'ERP & Business Management Systems',
        routePath: '/services/erp-business-management-systems/',
        note: 'Best when unifying inventory, CRM, HR workflows, and finance reporting across departments.',
      },
      {
        label: 'Mobile App Development',
        routePath: '/services/mobile-app-development/',
        note: 'Explore cross-platform mobile apps connected to your portal or backend APIs.',
      },
    ],
  },
  technicalSection: {
    id: 'software-technical',
    eyebrow: 'Architecture & Security Standards',
    title: 'Built defensively from database schema to user interface.',
    description: 'No client-side shortcuts, hardcoded secrets, or unvalidated writes.',
    pillars: [
      {
        id: 'sw-auth-validation',
        index: '01.',
        eyebrow: 'Security by Design',
        title: 'Server-enforced authorisation and parameterised data access',
        summary: 'Every mutation validates identity, role permissions, and payload shape server-side.',
        bullets: [
          'Input validation and parameterised database queries throughout',
          'Secrets and API credentials kept strictly in server environment variables',
          'Safe framework rendering avoiding raw untrusted HTML injection',
        ],
        calloutLabel: 'Security Baseline',
        calloutText: 'Role checks enforced on the server, never just hidden in UI.',
      },
      {
        id: 'sw-phased-delivery',
        index: '02.',
        eyebrow: 'Maintainability',
        title: 'Typed codebases delivered in testable milestones',
        summary: 'Scope core workflows first so teams validate real usage early.',
        bullets: [
          'Clean TypeScript interfaces shared across forms, APIs, and storage',
          'Staged previews letting stakeholders test real flows before launch',
          'Written deployment, backup, and environment configuration docs',
        ],
        calloutLabel: 'Full Ownership',
        calloutText: 'Repository, schema, and docs remain 100% in your business name.',
      },
    ],
  },
  processSection: {
    id: 'software-process',
    eyebrow: 'How Custom Software Projects Run',
    title: 'Four structured phases keeping scope, risk, and usability clear.',
    description: 'Start with a focused Phase 1 release rather than an open-ended specification.',
    steps: [
      {
        step: '01.',
        title: 'Workflow & Requirements Discovery',
        summary: 'Map user roles, data objects, approvals, external APIs, and must-have Phase 1 scope.',
        deliverable: 'Functional & technical brief',
      },
      {
        step: '02.',
        title: 'UX Flows & Data Architecture',
        summary: 'Define database schema, permission matrix, API contracts, and clean screen layouts.',
        deliverable: 'Architecture & wireframe pack',
      },
      {
        step: '03.',
        title: 'Iterative Build & Staging QA',
        summary: 'Develop in milestone builds with regular staging reviews and security checks.',
        deliverable: 'Working staging application',
      },
      {
        step: '04.',
        title: 'Deployment, Docs & Handover',
        summary: 'Roll out carefully with runbooks, onboarding notes, and optional ongoing maintenance.',
        deliverable: 'Production app & documentation',
      },
    ],
  },
  whyChooseSection: {
    id: 'why-wpcarepoint-software',
    eyebrow: 'Why Choose WPCarePoint',
    title: 'Senior web-engineering discipline scaled cleanly for UK SMEs.',
    description: 'Talk directly with engineers designing the schema, APIs, and interface.',
    items: [
      {
        index: '01.',
        title: 'Clarity Over Buzzwords',
        summary: 'Written specifications explain what is built, what is excluded, and why.',
        standard: 'Transparent Scoping',
      },
      {
        index: '02.',
        title: 'Strong UX + Engineering Together',
        summary: 'Internal apps feel calm, fast, and accessible—not cluttered admin dumps.',
        standard: 'WCAG 2.2 AA Focus',
      },
      {
        index: '03.',
        title: 'Modern Mainstream Stack',
        summary: 'React, Next.js, TypeScript, and clean REST APIs avoid niche vendor lock-in.',
        standard: 'Long-Term Maintainability',
      },
      {
        index: '04.',
        title: 'Built Alongside Existing Web Sites',
        summary: 'Integrate seamlessly with WordPress, WooCommerce, booking engines, and CRMs.',
        standard: 'Connected Ecosystem',
      },
    ],
  },
  faqSection: {
    id: 'service-faq',
    eyebrow: 'Custom Software Development FAQ',
    title: 'Clear answers on scoping, ownership, hosting, and WordPress overlap.',
    description: 'What business leaders ask before commissioning a custom web application.',
    faqs: [
      {
        id: 'sw-faq-1',
        question: 'How is this different from Custom Web Solutions & Integrations?',
        answer:
          'Custom Web Solutions & Integrations focuses on bespoke WordPress blocks, interactive site widgets, and API connectors added to an existing website. Custom Software Development covers standalone business applications such as client portals, admin dashboards, and multi-role workflow software.',
      },
      {
        id: 'sw-faq-2',
        question: 'What technologies do you use for custom business software?',
        answer:
          'We primarily build web applications using React, Next.js, TypeScript, and structured REST APIs backed by appropriate relational or cloud databases depending on your hosting and governance needs.',
      },
      {
        id: 'sw-faq-3',
        question: 'Who owns the source code and data once the app launches?',
        answer:
          'You do. Upon final handover, the source repository, database schema, hosting setup, and documentation remain cleanly in your organisation’s name.',
      },
      {
        id: 'sw-faq-4',
        question: 'Can we start with a smaller Phase 1 MVP before building everything?',
        answer:
          'Yes—and we recommend it. Launching the highest-value core workflow first reduces cost risk, gathers real staff feedback early, and guides later enhancements sensibly.',
      },
      {
        id: 'sw-faq-5',
        question: 'Do you provide ongoing support and maintenance after launch?',
        answer:
          'Yes. After launch we can hand over cleanly to your internal developers or arrange ongoing updates, bug fixes, and incremental feature work.',
      },
    ],
  },
  relatedSection: {
    eyebrow: 'Adjacent Digital Systems',
    title: 'Explore related integrations, ERP systems, and mobile apps',
    items: [
      {
        eyebrow: 'WordPress & API Bridges',
        title: 'Custom Web Solutions & Integrations',
        description:
          'Bespoke WordPress blocks, calculators, and REST connectors for your existing website.',
        ctaLabel: 'Explore web integrations',
        targetType: 'route',
        href: '/services/custom-web-solutions-integrations/',
      },
      {
        eyebrow: 'Unified Operations',
        title: 'ERP & Business Management Systems',
        description:
          'Connect inventory, CRM, employee processes, and finance reporting cleanly.',
        ctaLabel: 'Explore ERP systems',
        targetType: 'route',
        href: '/services/erp-business-management-systems/',
      },
      {
        eyebrow: 'Mobile Access',
        title: 'Mobile App Development',
        description:
          'Extend customer portals and booking workflows into cross-platform mobile apps.',
        ctaLabel: 'Explore mobile apps',
        targetType: 'route',
        href: '/services/mobile-app-development/',
      },
    ],
  },
  ctaSection: {
    eyebrow: 'Plan Your Custom Application',
    headline: 'Ready to replace fragile spreadsheets or disconnected admin tools?',
    description:
      'Email a summary of your workflow, user roles, and external systems to wpcarepoint@gmail.com or book a scoping call.',
    mailtoSubject: 'Custom Software Development Enquiry',
    primaryButtonLabel: 'Discuss Software Scope',
  },
};
