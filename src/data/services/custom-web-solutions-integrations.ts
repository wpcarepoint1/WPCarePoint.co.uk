import type { DedicatedServicePageConfig } from '../servicePageTypes';

export const CUSTOM_WEB_SOLUTIONS_PAGE_DATA: DedicatedServicePageConfig = {
  id: 'custom-web-solutions-integrations',
  routePath: '/services/custom-web-solutions-integrations/',
  canonicalUrl: 'https://wpcarepoint.co.uk/services/custom-web-solutions-integrations/',
  metaTitle: 'Custom Web Solutions & API Integrations | WPCarePoint',
  metaDescription:
    'Bespoke WordPress blocks, React web interfaces and reliable REST or webhook API integrations for UK teams needing clean, maintainable code.',
  serviceSchemaName: 'Custom Web Solutions & Integrations',
  breadcrumbLabel: 'Custom Web Solutions & Integrations',
  hero: {
    eyebrow: 'Supporting Service · Bespoke Functionality & Systems Connectivity',
    headline: 'Custom web solutions & API integrations built around your workflow.',
    description:
      'Replace fragile plugin glue with bespoke WordPress blocks, React web interfaces, and server-side REST or webhook API bridges.',
    primaryCtaLabel: 'Discuss Custom Scope',
    secondaryCtaLabel: 'See Integration Guardrails',
    secondaryCtaTargetId: 'integration-guardrails',
    imageUrl: '/src/assets/images/wp_security_staging_lab_1796933257458.jpg',
    imageAlt:
      'WordPress engineering laptop displaying staging verification, REST API checks, and server-side integration tests',
    imageCaption: 'Tailored WordPress modules & signed REST/webhook bridges',
    standards: [
      { label: 'Integration Pattern', value: 'REST · GraphQL · Webhooks' },
      { label: 'Core Stacks', value: 'WordPress · React · TypeScript' },
      { label: 'Credential Safety', value: 'Server-Boundary Secrets Only' },
      { label: 'Third-Party Scope', value: 'Scoped to Verified APIs' },
    ],
  },
  jumpLinks: [
    { label: 'Overview', targetId: 'service-intro' },
    { label: 'Guardrails', targetId: 'integration-guardrails' },
    { label: 'What We Build', targetId: 'custom-capabilities' },
    { label: 'Suitability', targetId: 'custom-suitability' },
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
    eyebrow: 'Why Custom Engineering Matters',
    title: 'Replacing fragile multi-plugin glue with clean maintainable code.',
    paragraphs: [
      'Stacking unrelated WordPress plugins and brittle no-code zaps triggers update crashes and silent sync drops.',
      'We engineer lean custom modules and server-side API connectors scoped strictly to verified endpoints and sandbox-tested before launch.',
    ],
    asideEyebrow: 'Architectural Honesty',
    asideTitle: 'Dependable systems over unnecessary complexity',
    asidePoints: [
      {
        title: 'Right-Sized Custom Code',
        detail: 'Write bespoke modules only where native WordPress falls short.',
      },
      {
        title: 'Strict Server-Side Boundaries',
        detail: 'API keys, OAuth tokens, and secrets stay strictly server-side.',
      },
      {
        title: 'Audited Before Cut-Over',
        detail: 'Tested against sandbox retries, timeouts, and edge payloads.',
      },
    ],
  },
  problemsSection: {
    id: 'integration-guardrails',
    eyebrow: 'Integration Guardrails & Problems Solved',
    title: 'Preventing silent API failures, leaked credentials, and duplicated data.',
    description: 'Built for resilient error handling and strict UK credential security.',
    layout: 'guardrail-cards',
    items: [
      {
        index: '01.',
        problem: 'Brittle Plugin Stacking & Update Breakage',
        impact: 'Overlapping add-ons trigger PHP fatal errors whenever WordPress updates.',
        solution: 'Replace plugin chains with one clean version-controlled module.',
        boundaryNote: 'Clean source code',
      },
      {
        index: '02.',
        problem: 'Manual Re-Keying Between Website & Back-Office',
        impact: 'Staff copy leads or orders from emails into CRMs manually, risking errors.',
        solution: 'Validate and push structured REST/webhook payloads straight to your CRM.',
        boundaryNote: 'Scoped to target APIs',
      },
      {
        index: '03.',
        problem: 'Silent Webhook Drops & Duplicate Records',
        impact: 'Timeouts drop customer enquiries silently or create duplicate contacts.',
        solution: 'Use schema validation, idempotency keys, retries, and admin error alerts.',
        boundaryNote: 'Zero silent failures',
      },
      {
        index: '04.',
        problem: 'Insecure Browser-Side Keys or Untested Payloads',
        impact: 'Calling private endpoints from browser JavaScript leaks secrets.',
        solution: 'Route via server-side proxies with strict validation and least-privilege tokens.',
        boundaryNote: 'UK GDPR & security baseline',
      },
    ],
  },
  capabilitiesSection: {
    id: 'custom-capabilities',
    eyebrow: 'Custom Capabilities & Integration Scope',
    title: 'Targeted engineering bridging frontend UX and operational systems.',
    description: 'Every module ships cleanly documented and 100% client-owned.',
    items: [
      {
        index: '01.',
        title: 'Tailored Interactive Web Modules & Portals',
        subtitle: 'React · TypeScript · Custom WordPress Blocks',
        summary: 'Custom calculators, directories, resource portals, and multi-step quote builders.',
        points: [
          'Gutenberg blocks locked to brand tokens',
          'Responsive interactive calculators and lookup directories',
          'WCAG 2.2 AA forms, validation, and keyboard navigation',
        ],
      },
      {
        index: '02.',
        title: 'CRM, Booking & Lead Routing Connectors',
        subtitle: 'HubSpot · Webhooks · Structured Payloads',
        summary: 'Validated syncs pushing website enquiries into active CRM or booking pipelines.',
        points: [
          'Field validation prior to upstream API submission',
          'Clean source attribution without third-party tracker bloat',
          'Sandbox-tested against real API limits before launch',
        ],
      },
      {
        index: '03.',
        title: 'Finance, Ordering & Fulfilment Hooks',
        subtitle: 'Stripe · Xero · WooCommerce APIs',
        summary: 'Signed webhooks connecting payments, invoices, and dispatch states cleanly.',
        points: [
          'Verified Stripe signatures and 3D Secure flows',
          'Order and invoice mapping tuned for UK VAT rules',
          'Auditable delivery and failure logs',
        ],
      },
      {
        index: '04.',
        title: 'Legacy Data Cleanup & API Migrations',
        subtitle: 'JSON · CSV · WordPress Custom Post Types',
        summary: 'Sanitise legacy exports and messy spreadsheets into structured site entities.',
        points: [
          'Validation scripts cleaning text, categories, and media',
          'Slug mapping preserving historical URLs and 301s',
          'Zero lock-in to proprietary migration SaaS tools',
        ],
      },
    ],
  },
  suitabilitySection: {
    id: 'custom-suitability',
    eyebrow: 'Is Custom Development Right For You?',
    title: 'Choosing bespoke code versus standard plugins pragmatically.',
    description: 'We recommend the lowest-friction architecture—custom code only where warranted.',
    goodFitTitle: 'Bespoke engineering fits cleanly when:',
    goodFit: [
      {
        title: 'Commercial Workflows Have Specific Rules',
        detail: 'Standard plugins force manual workarounds or stack three heavy add-ons.',
      },
      {
        title: 'Data Reliability & Clean Performance Matter',
        detail: 'Lightweight tested code beats heavy third-party SaaS embeds.',
      },
      {
        title: 'Multiple Systems Share Verified Fields',
        detail: 'Enquiries, bookings, or stock need validated server-side syncing.',
      },
    ],
    considerOtherTitle: 'Adjacent WPCarePoint services to check:',
    considerOther: [
      {
        label: 'Custom Software Development',
        routePath: '/services/custom-software-development/',
        note: 'Choose this for standalone client portals, admin dashboards, or full workflow apps.',
      },
      {
        label: 'Website Design & Development',
        routePath: '/services/website-development/',
        note: 'Choose a full custom WordPress or React/Next.js build for a complete site.',
      },
      {
        label: 'AI & Business Automation',
        routePath: '/services/ai-business-automation/',
        note: 'Best for broader CRM pipelines, enquiry triage, and human-approved ops.',
      },
    ],
  },
  technicalSection: {
    id: 'custom-technical',
    eyebrow: 'Engineering & Security Standards',
    title: 'Defensive implementation from validation schema to handover.',
    description: 'Cleanly typed, security-checked, and owned outright by your organisation.',
    pillars: [
      {
        id: 'api-contract-safety',
        index: '01.',
        eyebrow: 'Server Boundaries & Validation',
        title: 'Predictable data handling with zero leaked keys',
        summary: 'Every external integration validates inputs server-side and isolates credentials.',
        bullets: [
          'Input sanitisation and parameterised DB queries',
          'Environment-based secret keys excluded from git/client',
          'Least-privilege API scopes per external service',
        ],
        calloutLabel: 'Security Baseline',
        calloutText: 'Server-side secrets and strict validation on every route.',
      },
      {
        id: 'client-owned-code',
        index: '02.',
        eyebrow: 'Documentation & Handover',
        title: 'Understandable architecture you can maintain freely',
        summary: 'Zero black-box plugins—every custom connector ships with clear runbooks.',
        bullets: [
          'Typed TypeScript / PHP interfaces documenting schemas and errors',
          'Environment variable and sandbox test guides',
          'Clean handover to internal devs or WPCarePoint Care Plans',
        ],
        calloutLabel: 'Full Ownership',
        calloutText: 'Source code and modules belong 100% to your company.',
      },
    ],
  },
  processSection: {
    id: 'delivery-process',
    eyebrow: 'How Custom Projects Run',
    title: 'Four milestone phases reducing technical ambiguity upfront.',
    description: 'Feasibility verified directly against live API documentation first.',
    steps: [
      {
        step: '01.',
        title: 'Workflow & API Discovery',
        summary: 'Inspect source systems, API docs, auth modes, and business edge cases in writing.',
        deliverable: 'Integration feasibility brief',
      },
      {
        step: '02.',
        title: 'Data Schema & Security Design',
        summary: 'Specify payloads, retry logic, UK GDPR minimisation, and staging test cases.',
        deliverable: 'Written technical blueprint',
      },
      {
        step: '03.',
        title: 'Staging & Sandbox Engineering',
        summary: 'Build custom modules and test edge payloads, retries, and simulated outages.',
        deliverable: 'Tested staging module',
      },
      {
        step: '04.',
        title: 'Controlled Deployment & Docs',
        summary: 'Release with error monitoring and concise configuration runbooks.',
        deliverable: 'Live feature & engineering notes',
      },
    ],
  },
  whyChooseSection: {
    id: 'why-wpcarepoint-custom',
    eyebrow: 'Why Choose WPCarePoint',
    title: 'Practical full-stack capability without enterprise overhead.',
    description: 'Speak directly with the engineers writing, testing, and documenting your code.',
    items: [
      {
        index: '01.',
        title: 'WordPress + Modern TypeScript Fluency',
        summary: 'Combine clean WordPress PHP/hooks with React, Next.js, and Node routes.',
        standard: 'Dual-Stack Capability',
      },
      {
        index: '02.',
        title: 'No Unverified "Plug & Play" Promises',
        summary: 'Confirm real API limits, webhooks, and account tiers before quoting.',
        standard: 'Honest Technical Scoping',
      },
      {
        index: '03.',
        title: 'Clean Performance Respect',
        summary: 'Asynchronous or server-side execution keeps visitor Core Web Vitals fast.',
        standard: 'Core Web Vitals Safe',
      },
      {
        index: '04.',
        title: 'Maintainable Long-Term Ownership',
        summary: 'Clean repos and docs empower your internal developers or our Care team.',
        standard: 'Zero Lock-In',
      },
    ],
  },
  faqSection: {
    id: 'service-faq',
    eyebrow: 'Custom Solutions & Integrations FAQ',
    title: 'Clear answers on scoping custom web tools and APIs.',
    description: 'Feasibility, account tiers, credential safety, and legacy WordPress integration.',
    faqs: [
      {
        id: 'custom-faq-1',
        question: 'Can you integrate any third-party software or CRM with our website?',
        answer:
          'Yes, provided the platform exposes documented APIs or webhooks on your account plan (such as HubSpot, Xero, Stripe, or WooCommerce). We verify exact endpoints and rate limits before quoting.',
      },
      {
        id: 'custom-faq-2',
        question: 'Are third-party integrations included automatically in standard brochure builds?',
        answer:
          'No. Custom API connectors and bespoke modules are scoped individually around required endpoints, field mapping, auth, and error handling.',
      },
      {
        id: 'custom-faq-3',
        question: 'Can custom features be added safely to an existing WordPress site without rebuilding everything?',
        answer:
          'Often yes, if your WordPress core and theme are healthy. We inspect staging first to build an isolated custom plugin/block or flag legacy theme debt honestly.',
      },
      {
        id: 'custom-faq-4',
        question: 'How do you store API keys and sensitive customer records safely?',
        answer:
          'API keys and webhook secrets live exclusively in server-side environment configs, never browser JavaScript. We enforce strict input validation and UK GDPR data minimisation.',
      },
      {
        id: 'custom-faq-5',
        question: 'What details should we email to scope a custom solution?',
        answer:
          'Email a summary of the feature or workflow, the external tools involved, and your URL to wpcarepoint@gmail.com for written feasibility feedback.',
      },
    ],
  },
  relatedSection: {
    eyebrow: 'Connected Capabilities',
    title: 'Explore complementary builds, automation, and storefront services',
    items: [
      {
        eyebrow: 'Automation Track',
        title: 'AI & Business Automation',
        description:
          'Operational workflows, enquiry triage, and human-approved process automation.',
        ctaLabel: 'Explore CRM & workflow automation',
        targetType: 'route',
        href: '/services/ai-business-automation/',
      },
      {
        eyebrow: 'Platform Engineering',
        title: 'Website Design & Development',
        description:
          'Custom WordPress Gutenberg and React/Next.js builds for bespoke web tools.',
        ctaLabel: 'Review WordPress & React web builds',
        targetType: 'route',
        href: '/services/website-development/',
      },
      {
        eyebrow: 'Online Retail',
        title: 'eCommerce & WooCommerce Development',
        description:
          'UK stores with clean stock rules, Stripe 3D Secure checkouts, and delivery APIs.',
        ctaLabel: 'Connect WooCommerce order systems',
        targetType: 'route',
        href: '/services/ecommerce-development/',
      },
    ],
  },
  ctaSection: {
    eyebrow: 'Scope a Custom Web Solution',
    headline: 'Describe the system connection or bespoke web tool your team needs.',
    description:
      'Email your URL, external tools, and workflow summary to wpcarepoint@gmail.com for feasibility review.',
    mailtoSubject: 'Custom Web Solutions & Integrations Enquiry',
    primaryButtonLabel: 'Send Integration Brief',
  },
};
