import type { DedicatedServicePageConfig } from '../servicePageTypes';

export const AI_AUTOMATION_PAGE_DATA: DedicatedServicePageConfig = {
  id: 'ai-business-automation',
  routePath: '/services/ai-business-automation/',
  canonicalUrl: 'https://wpcarepoint.co.uk/services/ai-business-automation/',
  metaTitle: 'AI & Business Workflow Automation UK | WPCarePoint',
  metaDescription:
    'Practical business automation for UK teams. Connect website enquiries to CRM, billing and webhook workflows with UK GDPR limits and staff sign-off.',
  serviceSchemaName: 'AI & Business Process Automation',
  breadcrumbLabel: 'AI & Business Automation',
  hero: {
    eyebrow: '03 · AI & Business Process Automation',
    headline: 'AI & business automation linking your website, CRM, and operations.',
    description:
      'Automate back-office enquiry routing, billing syncs, and webhooks with deterministic APIs, UK GDPR boundaries, and mandatory staff sign-off.',
    primaryCtaLabel: 'Request Automation Consultation',
    secondaryCtaLabel: 'How We Approach Automation',
    secondaryCtaTargetId: 'service-intro',
    imageUrl: '/src/assets/images/ai_automation_desk_1795994146398.jpg',
    imageAlt:
      'WPCarePoint Surrey team reviewing automated CRM workflow architecture and API diagrams on laptops',
    imageCaption: 'Deterministic APIs · Human-approved AI workflows',
    standards: [
      { label: 'Core Focus', value: 'APIs · CRM · Task Automation' },
      { label: 'Governance Model', value: 'Human Approval Checkpoints' },
      { label: 'Data Boundaries', value: 'UK GDPR Data Minimisation' },
      { label: 'Deployment Style', value: 'Auditable & Reversible Flows' },
    ],
  },
  jumpLinks: [
    { label: 'Practical Approach', targetId: 'service-intro' },
    { label: 'Workflow Scope', targetId: 'automation-capabilities' },
    { label: 'Governance & Privacy', targetId: 'automation-governance' },
    { label: 'Process', targetId: 'delivery-process' },
    { label: 'FAQ', targetId: 'service-faq' },
    { label: 'Enquire', targetId: 'contact' },
  ],
  introSection: {
    id: 'service-intro',
    eyebrow: 'Introduction to Practical Business Automation',
    title: 'Useful automation begins with clear workflows—not AI hype.',
    paragraphs: [
      'Deterministic APIs, webhooks, and validation handle repeatable data syncs faster and cheaper than an LLM.',
      'Where AI helps—such as enquiry triage or draft summaries—outputs stay grounded and require human approval before client or live action.',
    ],
    asideEyebrow: 'Responsible Automation Principles',
    asideTitle: 'Why structured governance beats unchecked autonomy',
    asidePoints: [
      {
        title: 'Deterministic Rules First',
        detail: 'Core syncs run via reliable API code; AI assists triage and drafting.',
      },
      {
        title: 'Human Approval Gates',
        detail: 'Client replies, quotes, and DB writes wait for staff sign-off.',
      },
      {
        title: 'Clear Failure Logs',
        detail: 'Every sync records readable statuses and alerts for fast recovery.',
      },
    ],
  },
  capabilitiesSection: {
    id: 'automation-capabilities',
    eyebrow: 'Automation & Integration Capabilities',
    title: 'Practical workflow improvements delivering daily time savings.',
    description: 'Scoped around your existing tools, security rules, and real bottlenecks.',
    items: [
      {
        index: '01.',
        title: 'AI-Powered Business Workflows',
        subtitle: 'Enquiry Triage · Draft Prep · Grounded Search',
        summary:
          'Scoped AI tools that classify service requests, draft summaries, and search approved company docs.',
        points: [
          'Brief triage tagging service line, urgency, and missing fields',
          'Draft internal summaries and replies for staff review',
          'Grounded internal lookup limited strictly to verified docs',
        ],
      },
      {
        index: '02.',
        title: 'CRM & Lead Management Automation',
        subtitle: 'HubSpot · Webhooks · Follow-Up Hygiene',
        summary:
          'Sync website enquiries cleanly into CRM pipelines without duplicate contacts or lost leads.',
        points: [
          'Validated lead creation into CRMs such as HubSpot',
          'Deduplication checks across enquiry channels',
          'Direct specialist routing alerts on new submissions',
        ],
      },
      {
        index: '03.',
        title: 'API & Third-Party System Integrations',
        subtitle: 'REST · GraphQL · Finance & Store Syncs',
        summary:
          'Reliable middleware linking WordPress, WooCommerce, Next.js apps, finance tools, and back-office APIs.',
        points: [
          'Scoped invoice triggers linking stores to tools like Xero',
          'Idempotent webhooks preventing duplicate retry actions',
          'Server-side token storage isolated from browsers',
        ],
      },
      {
        index: '04.',
        title: 'Repetitive Task & Process Improvement',
        subtitle: 'Reporting · Checklists · Data Prep',
        summary:
          'Remove manual copy-pasting across onboarding tasks, digests, and messy spreadsheet handoffs.',
        points: [
          'Automated project kick-off folders and checklist templates',
          'Scheduled metric digests formatted for team review',
          'Validated workflows replacing error-prone manual sheets',
        ],
      },
    ],
  },
  technicalSection: {
    id: 'automation-governance',
    eyebrow: 'Human Oversight, Privacy & Technical Safeguards',
    title: 'Four essential guardrails embedded into every automation workflow.',
    description: 'Clear permission limits, UK GDPR data discipline, and full auditability.',
    pillars: [
      {
        id: 'human-in-the-loop',
        index: '01.',
        eyebrow: 'Human Approval & Responsible AI Use',
        title: 'Clear approval gates keep staff in command of every outcome',
        summary:
          'Human-in-the-loop checkpoints gate every client message, billing event, or live site update.',
        bullets: [
          'Draft-and-review steps instead of auto-sent client emails',
          'Staging previews before production DB or site changes',
          'Source citations so staff verify AI summaries quickly',
          'Instant manual pause and override switches',
        ],
        calloutLabel: 'Operational Control',
        calloutText: 'No key customer or financial action runs without sign-off.',
      },
      {
        id: 'privacy-security',
        index: '02.',
        eyebrow: 'Data Privacy & Security Considerations',
        title: 'UK GDPR discipline, data minimisation, and strict credential boundaries',
        summary:
          'Workflows filter out excess personal data and enforce least-privilege API scopes.',
        bullets: [
          'UK GDPR minimisation sending only strictly required fields',
          'Zero hardcoded keys and scoped token permissions',
          'Zero-training / no-retention enterprise AI API modes',
          'Clean separation of consent, logs, and client records',
        ],
        calloutLabel: 'Privacy Alignment',
        calloutText: 'Built around UK GDPR / PECR data boundaries.',
      },
      {
        id: 'api-resilience',
        index: '03.',
        eyebrow: 'Reliable Engineering & Error Recovery',
        title: 'Defensive API engineering built for real-world network conditions',
        summary:
          'Schema checks, controlled retries, and error alerts prevent silent data loss during outages.',
        bullets: [
          'Strict input schema validation before downstream calls',
          'Backoff retries and dead-letter logs for failed jobs',
          'Clear admin alerts pinpointing exact failing steps',
          'Sandbox testing with synthetic data before launch',
        ],
        calloutLabel: 'Zero Silent Drops',
        calloutText: 'Enquiries and orders never vanish quietly.',
      },
      {
        id: 'process-redesign',
        index: '04.',
        eyebrow: 'Business Process Improvement Before Code',
        title: 'Simplifying steps before automating ensures durable ROI',
        summary:
          'We tidy triggers, naming rules, and ownership before writing automation code.',
        bullets: [
          'Process audit cutting redundant steps and double entry',
          'Explicit trigger, exception, and owner definitions',
          'Plain-English runbooks for non-technical staff',
          'Modular connectors easy to swap as tools evolve',
        ],
        calloutLabel: 'Long-Term Fit',
        calloutText: 'Transparent specs your team can inspect and control.',
      },
    ],
  },
  processSection: {
    id: 'delivery-process',
    eyebrow: 'Implementation Process',
    title: 'Four phases from workflow mapping to audited handover.',
    description: 'Scoped cleanly, built in sandbox, and tested against realistic edge cases.',
    steps: [
      {
        step: '01.',
        title: 'Process Mapping & Tool Audit',
        summary: 'Review the manual task, target APIs, privacy limits, and required human approvals.',
        deliverable: 'Workflow & risk spec',
      },
      {
        step: '02.',
        title: 'Architecture & Permission Design',
        summary: 'Define schemas, scoped tokens, retry rules, and reviewer sign-off steps.',
        deliverable: 'API blueprint & privacy check',
      },
      {
        step: '03.',
        title: 'Staging Build & Synthetic Testing',
        summary: 'Build connectors and test valid, malformed, timeout, and duplicate inputs in sandbox.',
        deliverable: 'Verified sandbox audit log',
      },
      {
        step: '04.',
        title: 'Controlled Rollout & Team Guide',
        summary: 'Launch with monitoring alerts, override toggles, and plain-English runbooks.',
        deliverable: 'Live flow & team handbook',
      },
    ],
  },
  whyChooseSection: {
    id: 'why-wpcarepoint-automation',
    eyebrow: 'Why Choose WPCarePoint for Automation',
    title: 'Grounded software engineering instead of fragile no-code spaghetti.',
    description: 'Workflows your team can trust, inspect, and turn off cleanly.',
    items: [
      {
        index: '01.',
        title: 'Honest Scope Without Exaggeration',
        summary: 'Clear split between reliable APIs and bounded AI—never fake full autonomy.',
        standard: 'Realistic Technical Fit',
      },
      {
        index: '02.',
        title: 'Web, eCommerce & API Continuity',
        summary: 'Direct WordPress, WooCommerce, and Next.js integration under one codebase.',
        standard: 'End-to-End Integration',
      },
      {
        index: '03.',
        title: 'Security & Privacy by Design',
        summary: 'Minimal data sharing, server secrets, and mandatory human approval gates.',
        standard: 'UK GDPR & Human Control',
      },
      {
        index: '04.',
        title: 'Clear Documentation & Handover',
        summary: 'Full visibility of triggers, endpoints, and error paths—zero black boxes.',
        standard: 'Full Client Visibility',
      },
    ],
  },
  faqSection: {
    id: 'service-faq',
    eyebrow: 'AI & Automation FAQ',
    title: 'Direct answers on practical automation and safety controls.',
    description: 'Clarity on human oversight, UK GDPR, APIs, and realistic outcomes.',
    faqs: [
      {
        id: 'ai-faq-1',
        question: 'Does WPCarePoint set up completely autonomous AI agents that act without oversight?',
        answer:
          'No. We use bounded automation and human approval gates. AI can triage requests or prepare drafts, while client replies, billing, and live site edits require staff sign-off.',
      },
      {
        id: 'ai-faq-2',
        question: 'Does every business workflow and automation step require AI?',
        answer:
          'No. High-value tasks like syncing leads to HubSpot, triggering Xero invoices, or deduplicating records run faster and more reliably via deterministic API code without an LLM.',
      },
      {
        id: 'ai-faq-3',
        question: 'How do you protect business and client data privacy when using AI tools?',
        answer:
          'We apply UK GDPR data minimisation, strip unneeded identifiers, store API keys server-side, and configure enterprise API modes that never train public models on your data.',
      },
      {
        id: 'ai-faq-4',
        question: 'Which systems can you integrate with our website?',
        answer:
          'We integrate WordPress, WooCommerce, React/Next.js apps, HubSpot, Xero, Stripe, and any platform offering documented REST, GraphQL, or webhook APIs.',
      },
      {
        id: 'ai-faq-5',
        question: 'What happens if a third-party service temporarily goes offline?',
        answer:
          'Every bridge includes schema validation, backoff retries, idempotency keys against duplicates, and clear failure alerts so nothing drops silently.',
      },
      {
        id: 'ai-faq-6',
        question: 'How do we scope an automation or API integration project?',
        answer:
          'Email the manual task, tools involved, and desired output to wpcarepoint@gmail.com. We confirm API feasibility and reply in writing.',
      },
    ],
  },
  relatedSection: {
    eyebrow: 'Connected Services & Compliance Guide',
    title: 'Pair workflow automation with custom APIs and UK GDPR guidance',
    items: [
      {
        eyebrow: 'Systems Connectivity',
        title: 'Custom Web Solutions & Integrations',
        description:
          'Bespoke REST/webhook connectors, WordPress modules, and custom React UI.',
        ctaLabel: 'Inspect bespoke API & webhook builds',
        targetType: 'route',
        href: '/services/custom-web-solutions-integrations/',
      },
      {
        eyebrow: 'On-Site Web AI',
        title: 'AI-Powered Website Development',
        description:
          'Grounded knowledge search and guided enquiry helpers with strict fallback rules.',
        ctaLabel: 'See on-site AI website features',
        targetType: 'route',
        href: '/services/ai-powered-website-development/',
      },
      {
        eyebrow: 'UK Compliance Guide',
        title: 'WordPress UK GDPR & PECR Automation Guide',
        description:
          'Data minimisation, webhook privacy boundaries, and consent-aware lead routing.',
        ctaLabel: 'Read UK GDPR automation guidance',
        targetType: 'route',
        href: '/blog/wordpress-uk-gdpr-pecr-automation-guide/',
      },
    ],
  },
  ctaSection: {
    eyebrow: 'Discuss Your Automation Workflow',
    headline: 'Ready to replace repetitive manual admin with reliable workflows?',
    description:
      'Email the process and software tools you want to connect to wpcarepoint@gmail.com for written feasibility.',
    mailtoSubject: 'AI & Business Process Automation Consultation',
    primaryButtonLabel: 'Request Automation Consultation',
  },
};
