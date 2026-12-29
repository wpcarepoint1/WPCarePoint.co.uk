import type { DedicatedServicePageConfig } from '../servicePageTypes';

export const ERP_BUSINESS_MANAGEMENT_PAGE_DATA: DedicatedServicePageConfig = {
  id: 'erp-business-management-systems',
  routePath: '/services/erp-business-management-systems/',
  canonicalUrl: 'https://wpcarepoint.co.uk/services/erp-business-management-systems/',
  metaTitle: 'ERP & Business Management Systems UK | WPCarePoint',
  metaDescription:
    'ERP implementation, customisation and business management systems connecting inventory, CRM, HR workflows and reporting for UK teams.',
  serviceSchemaName: 'ERP & Business Management Systems',
  breadcrumbLabel: 'ERP & Business Management Systems',
  hero: {
    eyebrow: 'Business Systems & Automation · Operations & ERP',
    headline: 'ERP & business management systems connecting inventory, CRM, people, and reporting.',
    description:
      'Replace siloed spreadsheets and disconnected department tools with structured operations software—scoped honestly across configuration, custom modules, and third-party API integrations.',
    primaryCtaLabel: 'Book Systems Review',
    secondaryCtaLabel: 'See Challenges Solved',
    secondaryCtaTargetId: 'erp-problems',
    imageUrl: '/src/assets/images/service_erp_systems_1798554636380.jpg',
    imageAlt:
      'Ultrawide studio display showing a calm teal unified business operations dashboard with inventory grid and workflow nodes',
    imageCaption: 'Unified workflows for inventory, CRM, employee operations & finance sync',
    standards: [
      { label: 'Delivery Scope', value: 'Config · Custom · API Sync' },
      { label: 'Core Modules', value: 'Inventory · CRM · HR · Reports' },
      { label: 'Rollout Style', value: 'Phased & Low-Disruption' },
      { label: 'Platform Policy', value: 'Verified Requirements First' },
    ],
  },
  jumpLinks: [
    { label: 'Overview', targetId: 'service-intro' },
    { label: 'Challenges', targetId: 'erp-problems' },
    { label: 'Capabilities', targetId: 'erp-capabilities' },
    { label: 'Suitability', targetId: 'erp-suitability' },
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
  capabilitiesLayout: 'bento-featured',
  introSection: {
    id: 'service-intro',
    eyebrow: 'Clarity Across Departments',
    title: 'Distinguishing implementation, custom development, and systems integration honestly.',
    paragraphs: [
      'Growing UK businesses frequently run sales in one tool, stock in a spreadsheet, employee leave in email threads, and invoicing in a separate finance package. Every handoff creates reconciliation work and blind spots for leadership.',
      'Before recommending any software path, we separate three distinct workstreams clearly: configuring an approved platform you already licence, developing targeted custom operations modules where no platform fits, and building reliable API bridges between your existing website, storefront, and back-office tools.',
    ],
    asideEyebrow: 'Vendor-Neutral Honesty',
    asideTitle: 'Scoped to real operational fit',
    asidePoints: [
      {
        title: 'Implementation & Customisation',
        detail: 'Tailor permissions, fields, approval flows, and views within platforms you choose.',
      },
      {
        title: 'Custom Operations Modules',
        detail: 'Build bespoke inventory, job-tracking, or reporting tools when off-the-shelf fails.',
      },
      {
        title: 'Third-Party Integration',
        detail: 'Sync orders, stock, customers, and invoices cleanly via documented APIs.',
      },
    ],
  },
  problemsSection: {
    id: 'erp-problems',
    eyebrow: 'Operational Friction Solved',
    title: 'Eliminating duplicate entry, stock mismatches, and stale monthly reports.',
    description: 'Practical unification sequenced in manageable phases rather than risky big-bang swaps.',
    layout: 'guardrail-cards',
    items: [
      {
        index: '01.',
        problem: 'Conflicting Stock, Order & Customer Records',
        impact: 'Web orders sell items already promised elsewhere, triggering refunds and manual fixes.',
        solution: 'Establish one verified source of truth connected via validated API updates.',
        boundaryNote: 'Consistent data model',
      },
      {
        index: '02.',
        problem: 'Manual Re-Keying Between Sales, Ops & Finance',
        impact: 'Admin teams copy customer details and order lines between three systems daily.',
        solution: 'Automate structured data transfer with idempotent hooks and error notifications.',
        boundaryNote: 'Scoped to target APIs',
      },
      {
        index: '03.',
        problem: 'Informal Employee & Approval Workflows',
        impact: 'Purchase requests, leave approvals, and job sign-offs vanish in long email threads.',
        solution: 'Centralise requests, statuses, and role-based approval histories in one workspace.',
        boundaryNote: 'Role-scoped permissions',
      },
      {
        index: '04.',
        problem: 'Delayed Operational Visibility',
        impact: 'Managers wait until month-end spreadsheet merges to spot bottlenecks or low stock.',
        solution: 'Surface focused operational dashboards reflecting live statuses and exceptions.',
        boundaryNote: 'Export-friendly reporting',
      },
    ],
  },
  capabilitiesSection: {
    id: 'erp-capabilities',
    eyebrow: 'ERP & Operations Capabilities',
    title: 'Modular business management tools scaled cleanly for growing organisations.',
    description: 'Start with the highest-friction workflow first and expand cleanly over time.',
    items: [
      {
        index: '01.',
        title: 'Inventory, Order & Supplier Workflows',
        subtitle: 'Stock Rules · Purchases · Fulfilment',
        summary: 'Keep track of stock movements, reorder triggers, supplier orders, and dispatch status.',
        points: [
          'Centralised SKU, warehouse/location, and stock-level records',
          'Purchase request, goods-received, and fulfilment tracking',
          'Optional WooCommerce or storefront stock sync via documented APIs',
        ],
      },
      {
        index: '02.',
        title: 'CRM & Customer Account Pipelines',
        subtitle: 'Enquiries · Quotes · Account History',
        summary: 'Give sales and support teams clear visibility of enquiries, quotes, and active jobs.',
        points: [
          'Structured contact, company, and opportunity stage tracking',
          'Quote/brief checklists and follow-up ownership assignments',
          'Direct capture from website forms, bookings, and enquiry assistants',
        ],
      },
      {
        index: '03.',
        title: 'HR & Internal Employee Processes',
        subtitle: 'Onboarding · Requests · Approvals',
        summary: 'Streamline routine internal admin without exposing sensitive records beyond authorised roles.',
        points: [
          'Structured onboarding checklists and internal request forms',
          'Manager approval queues with clear status logs',
          'Strict least-privilege access separating HR from general staff views',
        ],
      },
      {
        index: '04.',
        title: 'Reporting Dashboards & Finance Integrations',
        subtitle: 'KPI Views · Webhooks · Exports',
        summary: 'Connect operational outputs with approved finance and accounting software reliably.',
        points: [
          'Tailored operational views highlighting exceptions and queues',
          'Validated invoice/order hooks into accounting APIs where supported',
          'Auditable logs confirming which records synced cleanly',
        ],
      },
    ],
  },
  suitabilitySection: {
    id: 'erp-suitability',
    eyebrow: 'Choosing the Right Path',
    title: 'Implementation vs custom software vs focused API connectors.',
    description: 'We do not push oversized enterprise software where a leaner system works better.',
    goodFitTitle: 'ERP & business management scoping fits when:',
    goodFit: [
      {
        title: 'Multiple Teams Touch the Same Order or Record',
        detail: 'Sales, operations, fulfilment, and finance need consistent handoffs.',
      },
      {
        title: 'Spreadsheets Are Creating Costly Errors',
        detail: 'Manual reconciliation steals hours every week or delays customer updates.',
      },
      {
        title: 'You Want Phased, Practical Modernisation',
        detail: 'Prefer realistic milestones over disruptive all-at-once migrations.',
      },
    ],
    considerOtherTitle: 'Compare adjacent WPCarePoint services:',
    considerOther: [
      {
        label: 'Custom Software Development',
        routePath: '/services/custom-software-development/',
        note: 'Best for a focused standalone client portal, internal dashboard, or bespoke web app.',
      },
      {
        label: 'AI & Business Automation',
        routePath: '/services/ai-business-automation/',
        note: 'Connect existing SaaS tools with targeted webhook pipelines and approval flows.',
      },
      {
        label: 'eCommerce & WooCommerce Development',
        routePath: '/services/ecommerce-development/',
        note: 'Build or upgrade the customer-facing online store feeding your operations backend.',
      },
    ],
  },
  technicalSection: {
    id: 'erp-technical',
    eyebrow: 'Governance, Migration & Security',
    title: 'Protecting business continuity across live data and staff adoption.',
    description: 'Careful data mapping and clear permissions prevent operational headaches.',
    pillars: [
      {
        id: 'erp-migration-care',
        index: '01.',
        eyebrow: 'Data Quality First',
        title: 'Sanitised migrations tested in isolated staging environments',
        summary: 'Bad spreadsheet data copied verbatim undermines any new system.',
        bullets: [
          'Deduplication and validation scripts run before staging cut-over',
          'Side-by-side verification checks on sample orders, SKUs, and balances',
          'Clear rollback plans documented prior to switching active workflows',
        ],
        calloutLabel: 'Safe Transition',
        calloutText: 'Parallel validation reduces risk during operational switchover.',
      },
      {
        id: 'erp-access-boundaries',
        index: '02.',
        eyebrow: 'Honest Platform Boundaries',
        title: 'Transparent scoping on third-party software & licensing',
        summary: 'We evaluate exact API access, licensing tiers, and platform limits upfront.',
        bullets: [
          'No unsupported vendor certification claims on proprietary enterprise suites',
          'All software licences and hosting remain strictly in your company name',
          'Granular role permissions restricting finance, HR, and admin actions',
        ],
        calloutLabel: 'Vendor Neutral',
        calloutText: 'Recommendations follow operational fit, not software resale kickbacks.',
      },
    ],
  },
  processSection: {
    id: 'erp-process',
    eyebrow: 'Phased Implementation Approach',
    title: 'Four milestone phases limiting disruption to daily operations.',
    description: 'Map processes before configuring databases or writing integration code.',
    steps: [
      {
        step: '01.',
        title: 'Operational Process Audit',
        summary: 'Document departments, spreadsheets, bottlenecks, permissions, and existing software APIs.',
        deliverable: 'Systems map & gap summary',
      },
      {
        step: '02.',
        title: 'Build vs Configure Roadmap',
        summary: 'Recommend phased rollout separating configuration, custom modules, and integrations.',
        deliverable: 'Phased architecture proposal',
      },
      {
        step: '03.',
        title: 'Staging Build & Data Migration',
        summary: 'Configure modules, build API bridges, migrate sanitised data, and run team UAT tests.',
        deliverable: 'Validated staging workspace',
      },
      {
        step: '04.',
        title: 'Rollout, Training & Runbooks',
        summary: 'Launch in agreed phases with role-based guides and handover support for staff.',
        deliverable: 'Live operations system & docs',
      },
    ],
  },
  whyChooseSection: {
    id: 'why-wpcarepoint-erp',
    eyebrow: 'Why Choose WPCarePoint',
    title: 'Practical systems engineering built around real SME workflows.',
    description: 'Honest advice that avoids bloated rollouts and unnecessary complexity.',
    items: [
      {
        index: '01.',
        title: 'Implementation vs Custom Clarity',
        summary: 'We clearly state what belongs in config, custom code, or API middleware.',
        standard: 'Transparent Scope',
      },
      {
        index: '02.',
        title: 'Connected From Website to Back Office',
        summary: 'Deep experience linking WordPress, WooCommerce, and custom web interfaces cleanly.',
        standard: 'End-to-End Integration',
      },
      {
        index: '03.',
        title: 'Human-Friendly Interfaces',
        summary: 'Clean, accessible dashboards staff actually adopt instead of routing around.',
        standard: 'Calm UX Design',
      },
      {
        index: '04.',
        title: 'No Vendor Lock-In Claims',
        summary: 'Zero hidden licence markups or unverified enterprise partner badges.',
        standard: 'Client Owned Data',
      },
    ],
  },
  faqSection: {
    id: 'service-faq',
    eyebrow: 'ERP & Business Management FAQ',
    title: 'Clear answers on platform selection, phasing, and integrations.',
    description: 'Practical expectations for UK businesses consolidating disconnected systems.',
    faqs: [
      {
        id: 'erp-faq-1',
        question: 'Do you resell or certify specific enterprise ERP platforms?',
        answer:
          'No. We work in a vendor-neutral engineering capacity—evaluating documented APIs, customisation flexibility, and operational fit before scoping configuration, custom modules, or integrations. We never claim unverified partner certifications.',
      },
      {
        id: 'erp-faq-2',
        question: 'Can we start with just inventory and order syncing before adding HR or reporting?',
        answer:
          'Yes—phased delivery is almost always safer. Solving the highest-cost bottleneck first proves reliability, gives staff breathing room to adapt, and keeps rollout risk low.',
      },
      {
        id: 'erp-faq-3',
        question: 'Can an ERP or operations system connect with WooCommerce and our website?',
        answer:
          'Yes, provided the target platform exposes documented REST APIs or webhooks on your plan. We validate order, stock, customer, and invoice payloads thoroughly on staging.',
      },
      {
        id: 'erp-faq-4',
        question: 'How do you handle messy historical spreadsheets during migration?',
        answer:
          'We write repeatable validation and cleanup scripts to catch duplicates, missing categories, and inconsistent formatting before importing records into staging for your sign-off.',
      },
      {
        id: 'erp-faq-5',
        question: 'How do we know whether we need ERP or simpler Custom Software?',
        answer:
          'If you need broad cross-department modules (inventory, CRM, HR, finance sync), ERP scoping fits best. If you need one focused portal or dashboard, Custom Software Development is usually leaner. We advise honestly on your initial call.',
      },
    ],
  },
  relatedSection: {
    eyebrow: 'Connected Business Systems',
    title: 'Link operational software with portals, stores, and automation',
    items: [
      {
        eyebrow: 'Standalone Apps',
        title: 'Custom Software Development',
        description:
          'Focused client portals, internal dashboards, and bespoke workflow applications.',
        ctaLabel: 'Explore custom software',
        targetType: 'route',
        href: '/services/custom-software-development/',
      },
      {
        eyebrow: 'API Pipelines',
        title: 'AI & Business Automation',
        description:
          'Connect CRMs, web forms, and internal tools with validated, human-approved workflows.',
        ctaLabel: 'Explore business automation',
        targetType: 'route',
        href: '/services/ai-business-automation/',
      },
      {
        eyebrow: 'Online Retail',
        title: 'eCommerce & WooCommerce Development',
        description:
          'UK storefronts built to sync cleanly with inventory, orders, and accounting.',
        ctaLabel: 'Explore WooCommerce builds',
        targetType: 'route',
        href: '/services/ecommerce-development/',
      },
    ],
  },
  ctaSection: {
    eyebrow: 'Unify Your Operations',
    headline: 'Tired of stitching spreadsheets, orders, and team updates together manually?',
    description:
      'Email your current tools and key operational bottlenecks to wpcarepoint@gmail.com or book a focused systems scoping call.',
    mailtoSubject: 'ERP & Business Management Systems Enquiry',
    primaryButtonLabel: 'Book Systems Review',
  },
};
