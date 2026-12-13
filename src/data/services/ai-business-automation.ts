import type { DedicatedServicePageConfig } from '../servicePageTypes';

export const AI_AUTOMATION_PAGE_DATA: DedicatedServicePageConfig = {
  id: 'ai-business-automation',
  routePath: '/services/ai-business-automation/',
  canonicalUrl: 'https://wpcarepoint.co.uk/services/ai-business-automation/',
  metaTitle: 'AI Business Process Automation UK',
  metaDescription:
    'Practical AI workflows and business automation for UK teams. CRM enquiry routing, API integrations and human-in-the-loop governance. Explore options.',
  serviceSchemaName: 'AI & Business Process Automation',
  breadcrumbLabel: 'AI & Business Automation',
  hero: {
    eyebrow: '03 · AI & Business Process Automation',
    headline: 'Practical workflows connecting your site, CRM, and operations.',
    description:
      'Cut manual copy-pasting using reliable APIs and scoped AI workflows built around UK GDPR limits and human sign-off.',
    primaryCtaLabel: 'Request Automation Consultation',
    secondaryCtaLabel: 'How We Approach Automation',
    secondaryCtaTargetId: 'service-intro',
    imageUrl: '/src/assets/images/ai_automation_desk_1795994146398.jpg',
    imageAlt:
      'WPCarePoint Surrey team reviewing automated CRM workflow architecture and API diagrams on laptops',
    imageCaption: 'Structured API pipelines · Scoped AI assistance with human checkpoints',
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
      'Before introducing any AI model, we automate repeatable data handoffs cleanly via deterministic APIs, webhooks, and validation rules.',
      'Where language AI adds value—such as enquiry triage or draft summaries—outputs stay grounded and gated behind explicit staff approval.',
    ],
    asideEyebrow: 'Responsible Automation Principles',
    asideTitle: 'Why structured governance beats unchecked autonomy',
    asidePoints: [
      {
        title: 'Deterministic Rules First',
        detail:
          'Core syncs run via reliable API code; AI assists selectively with triage and drafting.',
      },
      {
        title: 'Human Approval Gates',
        detail:
          'Customer replies, quotes, and live database changes stay behind staff sign-off.',
      },
      {
        title: 'Clear Failure Logs',
        detail:
          'Every API sync records readable statuses and failure alerts for rapid recovery.',
      },
    ],
  },
  capabilitiesSection: {
    id: 'automation-capabilities',
    eyebrow: 'Automation & Integration Capabilities',
    title: 'Practical workflow improvements delivering measurable daily time savings.',
    description:
      'Every automation is scoped around your existing tools, security requirements, and real operational bottlenecks.',
    items: [
      {
        index: '01.',
        title: 'AI-Powered Business Workflows',
        subtitle: 'Enquiry Triage · Draft Preparation · Grounded Search',
        summary:
          'Targeted AI workflows that read incoming documents, classify service requests, draft structured summaries, and surface verified reference details for your staff.',
        points: [
          'Structured brief categorisation tagging urgency, service line, and missing info',
          'Drafting consistent internal summaries and response outlines for human review',
          'Internal knowledge lookup grounded strictly in verified company documentation',
        ],
      },
      {
        index: '02.',
        title: 'CRM & Lead Management Automation',
        subtitle: 'HubSpot · Structured Webhooks · Follow-Up Hygiene',
        summary:
          'Connecting website touchpoints cleanly into CRM records so prospects are logged accurately without duplicate entries or forgotten tasks.',
        points: [
          'Automated lead creation and field validation into systems such as HubSpot',
          'Deduplication checks preventing messy contact records across channels',
          'Internal notification routing alerting the right specialist cleanly',
        ],
      },
      {
        index: '03.',
        title: 'API & Third-Party System Integrations',
        subtitle: 'REST · GraphQL · Accounting & Store Syncs',
        summary:
          'Bespoke middleware bridging WordPress, WooCommerce, Next.js apps, finance software, and internal back-office systems reliably.',
        points: [
          'Scoped billing or invoice triggers linking stores/portals to tools like Xero',
          'Idempotent webhook receivers eliminating duplicate processing on retries',
          'Server-side secret isolation keeping API tokens invisible to browsers',
        ],
      },
      {
        index: '04.',
        title: 'Repetitive Task & Process Improvement',
        subtitle: 'Reporting · Onboarding Checklists · Content Prep',
        summary:
          'Removing routine manual admin across project onboarding, recurring operational reports, and multi-step checklist handoffs.',
        points: [
          'Automating standard project kick-off folders, tasks, and written templates',
          'Scheduled summary digests pulling metrics cleanly into readable updates',
          'Streamlining messy spreadsheet handoffs into reliable validated workflows',
        ],
      },
    ],
  },
  technicalSection: {
    id: 'automation-governance',
    eyebrow: 'Human Oversight, Privacy & Technical Safeguards',
    title: 'Four essential guardrails embedded into every automation workflow.',
    description:
      'Trustworthy business automation depends on strict boundaries around permissions, personal data, and auditability.',
    pillars: [
      {
        id: 'human-in-the-loop',
        index: '01.',
        eyebrow: 'Human Approval & Responsible AI Use',
        title: 'Clear approval gates keep staff in command of every important outcome',
        summary:
          'Automation should assist team decision-making rather than bypass accountability. We build explicit human-in-the-loop checkpoints wherever actions affect clients, finances, or live websites.',
        bullets: [
          'Draft-and-review workflows instead of unmonitored automated client emails',
          'Staging previews and explicit confirmation prior to production website or DB updates',
          'Transparent source citations so reviewers verify facts before acting on AI summaries',
          'Easy manual override and pause controls if an underlying business rule changes',
        ],
        calloutLabel: 'Operational Control',
        calloutText: 'No important customer, financial, or live publishing decision runs without human sign-off.',
      },
      {
        id: 'privacy-security',
        index: '02.',
        eyebrow: 'Data Privacy & Security Considerations',
        title: 'UK GDPR discipline, data minimisation, and strict credential boundaries',
        summary:
          'Sending raw client databases blindly to external tools creates avoidable compliance risks. We structure workflows around UK GDPR minimisation and least-privilege access.',
        bullets: [
          'Data minimisation: only fields strictly needed for the task leave your primary system',
          'Zero hardcoded API keys and scoped least-privilege permissions per integration',
          'Respecting provider zero-retention/no-training configurations where AI APIs are used',
          'Keeping marketing consent, operational logs, and sensitive records strictly separated',
        ],
        calloutLabel: 'Privacy Alignment',
        calloutText: 'Designed around UK GDPR / PECR principles with documented data flow boundaries.',
      },
      {
        id: 'api-resilience',
        index: '03.',
        eyebrow: 'Reliable Engineering & Error Recovery',
        title: 'Defensive API engineering built for real-world network conditions',
        summary:
          'Third-party APIs rate-limit, time out, or reject malformed payloads. We engineer clean input validation, retries, and readable error alerts from day one.',
        bullets: [
          'Strict payload schema validation before passing inputs to downstream APIs',
          'Controlled backoff retries and dead-letter logs instead of silent dropped tasks',
          'Clear alert routing so technical admins see exactly which step failed and why',
          'Staging/sandbox testing harnesses using synthetic test data prior to launch',
        ],
        calloutLabel: 'Zero Silent Drops',
        calloutText: 'Predictable error paths ensure enquiries or orders are never lost quietly.',
      },
      {
        id: 'process-redesign',
        index: '04.',
        eyebrow: 'Business Process Improvement Before Code',
        title: 'Simplifying steps before automating ensures durable ROI',
        summary:
          'Automating a confusing manual process simply creates confusion faster. We work with your team to tidy ownership, naming rules, and edge cases first.',
        bullets: [
          'Process audit isolating redundant approval loops and duplicate data entry',
          'Clear definition of triggers, exceptions, and owner responsibilities',
          'Documentation showing non-technical staff how the workflow operates',
          'Clean modular architecture allowing future tool swaps without starting over',
        ],
        calloutLabel: 'Long-Term Fit',
        calloutText: 'Clean workflow specs your team can inspect, maintain, and extend safely.',
      },
    ],
  },
  processSection: {
    id: 'delivery-process',
    eyebrow: 'Implementation Process',
    title: 'Four controlled phases from workflow mapping to audited production handover.',
    description:
      'Every integration and automation is scoped cleanly, built in an isolated test environment, and verified with realistic edge cases.',
    steps: [
      {
        step: '01.',
        title: 'Process Mapping & Tool Audit',
        summary:
          'We examine the repetitive task, existing APIs or webhooks, data privacy boundaries, and exact points where human approval is required.',
        deliverable: 'Written workflow & risk specification',
      },
      {
        step: '02.',
        title: 'Architecture & Permission Design',
        summary:
          'Data fields, validation schemas, scoped API credentials, retry safeguards, and reviewer approval steps are mapped cleanly before build.',
        deliverable: 'API blueprint & privacy checklist',
      },
      {
        step: '03.',
        title: 'Staging Build & Synthetic Testing',
        summary:
          'We engineer the connectors and test normal, malformed, timeout, and duplicate inputs safely inside a sandbox environment.',
        deliverable: 'Verified test run & audit log view',
      },
      {
        step: '04.',
        title: 'Controlled Rollout & Team Guide',
        summary:
          'Approved workflows go live with monitoring alerts, clear override switches, and plain-English team documentation.',
        deliverable: 'Active workflow & operations handbook',
      },
    ],
  },
  whyChooseSection: {
    id: 'why-wpcarepoint-automation',
    eyebrow: 'Why Choose WPCarePoint for Automation',
    title: 'Grounded software engineering rather than fragile no-code spaghetti.',
    description:
      'We build workflows your operations team can genuinely rely on, explain, and control.',
    items: [
      {
        index: '01.',
        title: 'Honest Scope Without Exaggeration',
        summary:
          'We distinguish clearly between reliable API automation and bounded AI drafting—never promising magical fully autonomous operations.',
        standard: 'Realistic Technical Fit',
      },
      {
        index: '02.',
        title: 'Web, eCommerce & API Continuity',
        summary:
          'Because we engineer WordPress, WooCommerce, and Next.js sites directly, automation connects cleanly with your frontend codebase.',
        standard: 'End-to-End Integration',
      },
      {
        index: '03.',
        title: 'Security & Privacy by Design',
        summary:
          'Minimal data exposure, encrypted server credentials, and mandatory human approval gates protect your reputation and client trust.',
        standard: 'UK GDPR & Human Control',
      },
      {
        index: '04.',
        title: 'Clear Documentation & Handover',
        summary:
          'You receive clear technical documentation showing triggers, endpoints, and failure steps—never an undocumented black box.',
        standard: 'Full Client Visibility',
      },
    ],
  },
  faqSection: {
    id: 'service-faq',
    eyebrow: 'AI & Automation FAQ',
    title: 'Straightforward questions on practical business automation and safeguards.',
    description:
      'Clarity on human oversight, data privacy, custom APIs, and realistic ROI.',
    faqs: [
      {
        id: 'ai-faq-1',
        question: 'Does WPCarePoint set up completely autonomous AI agents that act without oversight?',
        answer:
          'No. For commercial safety, reputation protection, and data accuracy, we design workflows around bounded automation and human-in-the-loop approval checkpoints. AI can classify requests, summarise data, or prepare drafts, while important customer communications, billing actions, and live website edits remain under human control.',
      },
      {
        id: 'ai-faq-2',
        question: 'Does every business workflow and automation step require AI?',
        answer:
          'Not at all. Many of the highest-value improvements—such as syncing website enquiries cleanly to HubSpot, triggering verified Xero records, or deduplicating spreadsheets—work faster, cheaper, and more reliably using clean API code and validation rules without an LLM involved.',
      },
      {
        id: 'ai-faq-3',
        question: 'How do you protect business and client data privacy when using AI tools?',
        answer:
          'We apply UK GDPR data minimisation principles: filtering out unnecessary personal identifiers before external calls, isolating credentials server-side, selecting enterprise API modes where inputs are not used to train public models, and agreeing clear data boundaries in writing upfront.',
      },
      {
        id: 'ai-faq-4',
        question: 'Which systems can you integrate with our website?',
        answer:
          'We build clean REST, GraphQL, and webhook connections across WordPress, WooCommerce, React / Next.js applications, HubSpot CRM, Xero accounting, Stripe payments, and verified internal business APIs scoped to your exact tools.',
      },
      {
        id: 'ai-faq-5',
        question: 'What happens if a third-party service temporarily goes offline?',
        answer:
          'Every integration is built defensively with schema validation, controlled retries, idempotency protection against duplicate actions, and readable error notifications so your team sees and recovers from interruptions cleanly.',
      },
      {
        id: 'ai-faq-6',
        question: 'How do we scope an automation or API integration project?',
        answer:
          'Email a summary of the manual process, the software tools involved, and what output your team wants to simplify to contact@wpcarepoint.co.uk. We will review feasibility and respond in writing with clear next steps.',
      },
    ],
  },
  relatedSection: {
    eyebrow: 'Connected WPCarePoint Services',
    title: 'Pair workflow automation with custom integrations and scoped AI web features',
    items: [
      {
        eyebrow: 'Systems Connectivity',
        title: 'Custom Web Solutions & Integrations',
        description:
          'Bespoke REST/webhook connectors, WordPress modules, and tailored React functionality engineered cleanly.',
        ctaLabel: 'Explore Custom Solutions',
        targetType: 'route',
        href: '/services/custom-web-solutions-integrations/',
      },
      {
        eyebrow: 'Scoped Web AI',
        title: 'AI-Powered Website Development',
        description:
          'Grounded knowledge search and guided enquiry helpers with strict human guardrails and fallback routes.',
        ctaLabel: 'Explore AI Web Features',
        targetType: 'route',
        href: '/services/ai-powered-website-development/',
      },
      {
        eyebrow: 'Search & AI Visibility',
        title: 'SEO & AI Search Optimisation',
        description:
          'Technical SEO, Schema.org entities, and GEO / AIO structure helping AI tools interpret your brand accurately.',
        ctaLabel: 'Explore SEO & AI Search',
        targetType: 'route',
        href: '/services/ai-search-optimisation/',
      },
    ],
  },
  ctaSection: {
    eyebrow: 'Discuss Your Automation Workflow',
    headline: 'Ready to replace repetitive manual admin with reliable workflows?',
    description:
      'Email the business process you want to streamline and the software tools involved to contact@wpcarepoint.co.uk. We assess technical feasibility and data safeguards directly in writing.',
    mailtoSubject: 'AI & Business Process Automation Consultation',
    primaryButtonLabel: 'Request Automation Consultation',
  },
};
