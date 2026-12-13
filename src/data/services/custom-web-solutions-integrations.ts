import type { DedicatedServicePageConfig } from '../servicePageTypes';

export const CUSTOM_WEB_SOLUTIONS_PAGE_DATA: DedicatedServicePageConfig = {
  id: 'custom-web-solutions-integrations',
  routePath: '/services/custom-web-solutions-integrations/',
  canonicalUrl: 'https://wpcarepoint.co.uk/services/custom-web-solutions-integrations/',
  metaTitle: 'Custom WordPress & API Integrations UK',
  metaDescription:
    'Bespoke WordPress modules, React interfaces and server-side REST or webhook integrations for UK organisations with full ownership. Scope a project.',
  serviceSchemaName: 'Custom Web Solutions & Integrations',
  breadcrumbLabel: 'Custom Web Solutions & Integrations',
  hero: {
    eyebrow: 'Supporting Service · Bespoke Functionality & Systems Connectivity',
    headline: 'Custom web solutions and APIs built around how your team works.',
    description:
      'Replace fragile plugin stacks with clean tailored WordPress modules, signed REST/webhook connectors, and React interfaces.',
    primaryCtaLabel: 'Discuss Custom Scope',
    secondaryCtaLabel: 'See Integration Guardrails',
    secondaryCtaTargetId: 'integration-guardrails',
    imageUrl: '/src/assets/images/wp_security_staging_lab_1796933257458.jpg',
    imageAlt:
      'WordPress engineering laptop displaying staging verification, REST API checks, and server-side integration tests',
    imageCaption: 'Tailored web functionality & signed API connectivity · Server-side safety',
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
      'Stacking unrelated WordPress plugins and brittle no-code zaps creates security risks and silent data failures.',
      'We build targeted custom modules and server-side API connectors scoped explicitly to verified third-party APIs and tested cleanly in sandbox.',
    ],
    asideEyebrow: 'Architectural Honesty',
    asideTitle: 'Dependable systems over unnecessary complexity',
    asidePoints: [
      {
        title: 'Right-Sized Custom Code',
        detail:
          'Custom components only where native WordPress or vetted tools fall short.',
      },
      {
        title: 'Strict Server-Side Boundaries',
        detail:
          'API keys, OAuth tokens, and webhook secrets remain strictly server-side.',
      },
      {
        title: 'Audited Before Cut-Over',
        detail:
          'Tested against sandbox accounts for timeouts, retries, and edge payloads.',
      },
    ],
  },
  problemsSection: {
    id: 'integration-guardrails',
    eyebrow: 'Integration Guardrails & Problems Solved',
    title: 'Preventing silent API failures, leaked credentials, and duplicated data.',
    description:
      'Custom web functionality only delivers value when it handles errors gracefully and protects private operational data.',
    layout: 'guardrail-cards',
    items: [
      {
        index: '01.',
        problem: 'Brittle Plugin Stacking & Update Breakage',
        impact:
          'Relying on five overlapping add-ons to approximate one business rule causes PHP fatal errors whenever themes or core update.',
        solution:
          'Replace overlapping add-ons with a concise, version-controlled custom module scoped strictly to the exact workflow needed.',
        boundaryNote: 'Clean maintainable source code',
      },
      {
        index: '02.',
        problem: 'Manual Re-Keying Between Website & Back-Office',
        impact:
          'Staff copy enquiry details, bookings, or order references manually from emails into CRMs and spreadsheets, risking omissions and delays.',
        solution:
          'Engineer validated webhook or REST integrations forwarding structured enquiry data cleanly into your nominated target system.',
        boundaryNote: 'Scoped to target API docs',
      },
      {
        index: '03.',
        problem: 'Silent Webhook Drops & Duplicate Records',
        impact:
          'Network blips or rate limits drop customer submissions quietly without alerts, or create duplicate contacts and double actions.',
        solution:
          'Implement schema validation, idempotency checks, controlled retry handling, and clear admin failure notifications.',
        boundaryNote: 'Zero silent failures',
      },
      {
        index: '04.',
        problem: 'Insecure Browser-Side Keys or Untested Payloads',
        impact:
          'Calling private business endpoints directly from frontend JavaScript exposes credentials and invites abusive requests.',
        solution:
          'Enforce server-side proxy endpoints, strict input validation, and least-privilege API token scopes.',
        boundaryNote: 'UK GDPR & security baseline',
      },
    ],
  },
  capabilitiesSection: {
    id: 'custom-capabilities',
    eyebrow: 'Custom Capabilities & Integration Scope',
    title: 'Targeted engineering bridging frontend UX and practical operational systems.',
    description:
      'Every bespoke module or API bridge is documented clearly so your team owns and understands how it operates.',
    items: [
      {
        index: '01.',
        title: 'Tailored Interactive Web Modules & Portals',
        subtitle: 'React · TypeScript · Custom WordPress Blocks',
        summary:
          'Building interactive service calculators, structured client resource areas, multi-step scoping tools, and bespoke frontend features tailored directly to your UK customer journey.',
        points: [
          'Bespoke Gutenberg editorial blocks locked cleanly to your design tokens',
          'Responsive interactive calculators, lookup directories, and quote builders',
          'Accessible WCAG 2.2 AA forms, validation states, and keyboard navigation',
        ],
      },
      {
        index: '02.',
        title: 'CRM, Booking & Lead Routing Connectors',
        subtitle: 'HubSpot · Webhooks · Structured Payloads',
        summary:
          'Connecting website forms cleanly to CRM pipelines or scheduling systems using verified API scopes agreed in writing.',
        points: [
          'Mapped form fields validated cleanly prior to upstream API submission',
          'Clean source attribution without invasive third-party tracker bloat',
          'Tested against sandbox credentials before touching live CRM pipelines',
        ],
      },
      {
        index: '03.',
        title: 'Finance, Ordering & Fulfilment Hooks',
        subtitle: 'Stripe · Xero · WooCommerce APIs',
        summary:
          'Scoped event webhooks linking payment confirmations, invoice generation, or shipping status updates where supported by your active accounts.',
        points: [
          'Verified Stripe webhook signatures and Strong Customer Authentication flows',
          'Clean accounting/order metadata mapping tailored to UK VAT workflows',
          'Auditable logs confirming payload delivery and error states',
        ],
      },
      {
        index: '04.',
        title: 'Legacy Data Cleanup & API Migrations',
        subtitle: 'JSON · CSV · WordPress Custom Post Types',
        summary:
          'Transforming fragmented legacy records, custom databases, or messy spreadsheets into clean structured website entities during rebuilds.',
        points: [
          'Validation scripts sanitising imported text, categories, and media URLs',
          'Clean mapping preserving historical slugs and SEO redirects',
          'Zero reliance on locked proprietary migration SaaS subscriptions',
        ],
      },
    ],
  },
  suitabilitySection: {
    id: 'custom-suitability',
    eyebrow: 'Is Custom Development Right For You?',
    title: 'Pragmatic guidance on choosing bespoke code versus standard plugins.',
    description:
      'Good engineering knows when NOT to write custom code. We help you select the lowest-friction option.',
    goodFitTitle: 'Bespoke engineering fits cleanly when:',
    goodFit: [
      {
        title: 'Commercial Workflows Have Specific Rules',
        detail:
          'Off-the-shelf plugins force clumsy manual compromises or require three heavy extensions for one core feature.',
      },
      {
        title: 'Data Reliability & Clean Performance Matter',
        detail:
          'You want lightweight, tested code instead of dragging down Core Web Vitals with bloated universal SaaS embeds.',
      },
      {
        title: 'Multiple Systems Must Share Verified Fields',
        detail:
          'Enquiries, customer references, or product updates need predictable server-side validation across tools.',
      },
    ],
    considerOtherTitle: 'Adjacent WPCarePoint services to check:',
    considerOther: [
      {
        label: 'Website Design & Development',
        routePath: '/services/website-development/',
        note: 'Full custom WordPress block or React/Next.js build if the whole platform is being created or replaced.',
      },
      {
        label: 'AI & Business Automation',
        routePath: '/services/ai-business-automation/',
        note: 'Explore broader workflow automation, enquiry triage, and human-approved operational pipelines.',
      },
      {
        label: 'AI-Powered Website Development',
        routePath: '/services/ai-powered-website-development/',
        note: 'Scoped AI-assisted website search, drafting, or guided qualification helpers integrated safely.',
      },
    ],
  },
  technicalSection: {
    id: 'custom-technical',
    eyebrow: 'Engineering & Security Standards',
    title: 'Defensive implementation from validation schema to handover docs.',
    description:
      'Every bespoke module ships cleanly commented, security-checked, and owned outright by your organisation.',
    pillars: [
      {
        id: 'api-contract-safety',
        index: '01.',
        eyebrow: 'Server Boundaries & Validation',
        title: 'Predictable data handling with zero leaked keys',
        summary:
          'Every external call passes through an explicit server-side handler validating shapes, enforcing permissions, and protecting client credentials.',
        bullets: [
          'Input sanitisation and parameterised database/API handling preventing injection flaws',
          'Environment-based secret management with zero credentials stored in source code',
          'Least-privilege API scopes limiting integration access strictly to required actions',
        ],
        calloutLabel: 'Security Baseline',
        calloutText: 'Server-side secret isolation and explicit payload validation on every route.',
      },
      {
        id: 'client-owned-code',
        index: '02.',
        eyebrow: 'Documentation & Handover',
        title: 'Understandable architecture you can maintain freely',
        summary:
          'We never create undocumented black-box plugins designed to lock you into one agency. Every integration includes readable architecture notes.',
        bullets: [
          'Clear TypeScript / PHP interfaces documenting endpoints, fields, and failure states',
          'Written configuration notes covering environment variables and sandbox testing steps',
          'Compatible with ongoing WPCarePoint Website Care or your internal engineering team',
        ],
        calloutLabel: 'Full Ownership',
        calloutText: 'Source repositories and bespoke modules belong cleanly to your company.',
      },
    ],
  },
  processSection: {
    id: 'delivery-process',
    eyebrow: 'How Custom Projects Run',
    title: 'Four milestone phases reducing technical ambiguity upfront.',
    description:
      'Integration requirements are checked against live API documentation before committing build scope.',
    steps: [
      {
        step: '01.',
        title: 'Workflow & API Discovery',
        summary:
          'We review existing systems, target API documentation, authentication requirements, and exact business edge cases in writing.',
        deliverable: 'Integration feasibility brief',
      },
      {
        step: '02.',
        title: 'Data Schema & Security Design',
        summary:
          'Field mappings, retry safeguards, UK GDPR minimisation rules, and staging test criteria are confirmed cleanly before coding.',
        deliverable: 'Written technical blueprint',
      },
      {
        step: '03.',
        title: 'Staging & Sandbox Engineering',
        summary:
          'Custom modules and API handlers are built cleanly and exercised against test payloads, edge inputs, and simulated failures.',
        deliverable: 'Tested staging module',
      },
      {
        step: '04.',
        title: 'Controlled Deployment & Docs',
        summary:
          'Changes deploy with monitoring checks and clear documentation detailing configuration, credentials, and operational steps.',
        deliverable: 'Live feature & engineering notes',
      },
    ],
  },
  whyChooseSection: {
    id: 'why-wpcarepoint-custom',
    eyebrow: 'Why Choose WPCarePoint',
    title: 'Practical full-stack capability without unnecessary enterprise overhead.',
    description:
      'Direct communication with the people writing, testing, and documenting your custom integration code.',
    items: [
      {
        index: '01.',
        title: 'WordPress + Modern TypeScript Fluency',
        summary:
          'We bridge classic WordPress hooks/PHP cleanly with React, Next.js, and Node server routes depending on what fits best.',
        standard: 'Dual-Stack Capability',
      },
      {
        index: '02.',
        title: 'No Unverified "Plug & Play" Promises',
        summary:
          'We confirm real API limits, rate restrictions, and account tiers upfront so there are zero mid-project surprises.',
        standard: 'Honest Technical Scoping',
      },
      {
        index: '03.',
        title: 'Clean Performance Respect',
        summary:
          'Custom modules execute asynchronously or server-side so core visitor page speed stays unaffected.',
        standard: 'Core Web Vitals Safe',
      },
      {
        index: '04.',
        title: 'Maintainable Long-Term Ownership',
        summary:
          'Clean repositories and concise documentation empower either your own developers or WPCarePoint Care Plans.',
        standard: 'Zero Lock-In',
      },
    ],
  },
  faqSection: {
    id: 'service-faq',
    eyebrow: 'Custom Solutions & Integrations FAQ',
    title: 'Clear answers on scoping custom web functionality and API links.',
    description:
      'Addressing feasibility, third-party subscriptions, security, and ongoing care.',
    faqs: [
      {
        id: 'custom-faq-1',
        question: 'Can you integrate any third-party software or CRM with our website?',
        answer:
          'We can connect websites to any platform that provides documented, accessible APIs or webhooks compatible with your account plan (such as HubSpot, Xero, Stripe, WooCommerce, or booking providers). Before quoting, we verify the actual API endpoints and limits available on your tier so nothing is assumed.',
      },
      {
        id: 'custom-faq-2',
        question: 'Are third-party integrations included automatically in standard brochure builds?',
        answer:
          'No. Custom API connectors and bespoke features are scoped explicitly per brief based on required endpoints, data mapping, authentication, and error handling—rather than claimed as generic out-of-the-box add-ons.',
      },
      {
        id: 'custom-faq-3',
        question: 'Can custom features be added safely to an existing WordPress site without rebuilding everything?',
        answer:
          'Often yes, provided the existing theme and WordPress installation are healthy. We inspect your codebase on staging first and either build an isolated custom plugin/block module or advise honestly if underlying template debt makes partial refactoring safer.',
      },
      {
        id: 'custom-faq-4',
        question: 'How do you store API keys and sensitive customer records safely?',
        answer:
          'Private API keys and webhook secrets are isolated strictly in server-side environment configurations, never shipped into client browser JavaScript. We apply input validation, UK GDPR data minimisation, and least-privilege access tokens across every route.',
      },
      {
        id: 'custom-faq-5',
        question: 'What details should we email to scope a custom solution?',
        answer:
          'Send a plain-language overview of the manual task or feature you want, links to the external software tools involved, and your website URL to contact@wpcarepoint.co.uk. We evaluate technical feasibility and reply clearly in writing.',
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
          'Structured operational workflows, enquiry classification, and human-approved process automation.',
        ctaLabel: 'Explore Business Automation',
        targetType: 'route',
        href: '/services/ai-business-automation/',
      },
      {
        eyebrow: 'Platform Engineering',
        title: 'Website Design & Development',
        description:
          'Custom WordPress Gutenberg and React / Next.js builds providing a clean foundation for bespoke tools.',
        ctaLabel: 'Explore Web Development',
        targetType: 'route',
        href: '/services/website-development/',
      },
      {
        eyebrow: 'Online Retail',
        title: 'eCommerce & WooCommerce Development',
        description:
          'UK stores with clean stock rules, Stripe 3D Secure checkouts, and reliable delivery integrations.',
        ctaLabel: 'Explore eCommerce Builds',
        targetType: 'route',
        href: '/services/ecommerce-development/',
      },
    ],
  },
  ctaSection: {
    eyebrow: 'Scope a Custom Web Solution',
    headline: 'Describe the system connection or bespoke web tool your team needs.',
    description:
      'Email your website URL, target software tools, and desired operational flow to contact@wpcarepoint.co.uk. Every integration request is reviewed for real API feasibility in writing.',
    mailtoSubject: 'Custom Web Solutions & Integrations Enquiry',
    primaryButtonLabel: 'Send Integration Brief',
  },
};
