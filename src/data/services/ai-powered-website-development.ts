import type { DedicatedServicePageConfig } from '../servicePageTypes';

export const AI_POWERED_WEBSITE_DEV_PAGE_DATA: DedicatedServicePageConfig = {
  id: 'ai-powered-website-development',
  routePath: '/services/ai-powered-website-development/',
  canonicalUrl: 'https://wpcarepoint.co.uk/services/ai-powered-website-development/',
  metaTitle: 'AI-Powered Website Features & Builds UK | WPCarePoint',
  metaDescription:
    'Add practical AI features to UK websites: grounded site search, guided enquiry briefs and editorial tools with disclosure and human guardrails.',
  serviceSchemaName: 'AI-Powered Website Development',
  breadcrumbLabel: 'AI-Powered Website Development',
  hero: {
    eyebrow: 'Supporting Service · Scoped AI Website Features (UK)',
    headline: 'AI-powered website features built with human oversight and guardrails.',
    description:
      'Add grounded site search, guided enquiry briefs, and editorial tools bound strictly to approved UK content with clear disclosure.',
    primaryCtaLabel: 'Discuss AI Feature Scope',
    secondaryCtaLabel: 'View AI Boundaries',
    secondaryCtaTargetId: 'ai-web-guardrails',
    imageUrl: '/src/assets/images/ai_automation_desk_1795994146398.jpg',
    imageAlt:
      'Two WPCarePoint UK engineers collaborating over grounded AI search prompts and structured workflow diagrams',
    imageCaption: 'Grounded AI web features · UK GDPR & human sign-off',
    standards: [
      { label: 'Core Principle', value: 'Grounded in Approved Copy' },
      { label: 'Governance Rule', value: 'Human Approval Gates' },
      { label: 'Data Hygiene', value: 'UK GDPR Minimisation' },
      { label: 'Scope Honesty', value: 'Bespoke — Never Default Bloat' },
    ],
  },
  jumpLinks: [
    { label: 'Overview', targetId: 'service-intro' },
    { label: 'Suitability', targetId: 'ai-web-suitability' },
    { label: 'Guardrails', targetId: 'ai-web-guardrails' },
    { label: 'Use Cases', targetId: 'ai-web-capabilities' },
    { label: 'FAQ', targetId: 'service-faq' },
    { label: 'Enquire', targetId: 'contact' },
  ],
  sectionOrder: [
    'intro',
    'suitability',
    'problems',
    'capabilities',
    'technical',
    'process',
    'whyChoose',
  ],
  capabilitiesLayout: 'grid-2x2',
  introSection: {
    id: 'service-intro',
    eyebrow: 'Sensible AI on Modern Websites',
    title: 'Useful assistance without hallucinations or loss of control.',
    paragraphs: [
      'Clean UX beats generic chat bubbles. Where AI genuinely helps—searching large catalogues or structuring multi-step briefs—we bind responses strictly to verified documents.',
      'AI modules are individually scoped add-ons, never forced into lean brochure builds.',
    ],
    asideEyebrow: 'Responsible Development Policy',
    asideTitle: 'Clear governance across every AI feature',
    asidePoints: [
      {
        title: 'No Unmonitored Promises',
        detail: 'Answers stay grounded in approved docs—zero invented pricing.',
      },
      {
        title: 'Not Every Site Needs AI',
        detail: 'Where crisp FAQs or deterministic filters work faster, we say so.',
      },
      {
        title: 'Protected Server API Calls',
        detail: 'Keys, rate limits, and prompts stay secured under UK GDPR rules.',
      },
    ],
  },
  suitabilitySection: {
    id: 'ai-web-suitability',
    eyebrow: 'Where AI Website Features Make Sense',
    title: 'Separating useful interactive guidance from novelty.',
    description: 'Adding scoped AI only where it measurably helps UK buyers or editors.',
    goodFitTitle: 'Valuable use cases we support:',
    goodFit: [
      {
        title: 'Large Documentation or Specification Libraries',
        detail: 'Grounded semantic search with direct page citations across dense docs.',
      },
      {
        title: 'Complex Multi-Parameter Project Briefs',
        detail: 'Guided scope prep turning vague notes into structured written enquiries.',
      },
      {
        title: 'Editorial Drafting & Content Triage Helpers',
        detail: 'Internal admin helpers summarising or tagging drafts before human review.',
      },
    ],
    considerOtherTitle: 'Compare related WPCarePoint services:',
    considerOther: [
      {
        label: 'AI & Business Automation',
        routePath: '/services/ai-business-automation/',
        note: 'Best for back-office CRM workflows, email triage, and operational syncs.',
      },
      {
        label: 'SEO & AI Search Optimisation',
        routePath: '/services/ai-search-optimisation/',
        note: 'How external AI tools (ChatGPT, Gemini, Claude) read and cite your website.',
      },
      {
        label: 'Custom Web Solutions & Integrations',
        routePath: '/services/custom-web-solutions-integrations/',
        note: 'Use deterministic calculators, filters, or REST APIs when no LLM is needed.',
      },
    ],
  },
  problemsSection: {
    id: 'ai-web-guardrails',
    eyebrow: 'Risks & Practical Guardrails',
    title: 'Designing out common AI website pitfalls upfront.',
    description: 'Four mandatory controls built into every client-facing AI tool.',
    layout: 'guardrail-cards',
    items: [
      {
        index: '01.',
        problem: 'Inaccurate Answers & Invented Commitments',
        impact: 'Unbounded models invent false services, wrong VAT rules, or fake timelines.',
        solution: 'Bind retrieval to approved pages with citations and fallback to wpcarepoint@gmail.com.',
        boundaryNote: 'Grounded retrieval + fallback',
      },
      {
        index: '02.',
        problem: 'UK GDPR & Excess Personal Data Leakage',
        impact: 'Pasting private records into unvetted widgets violates data minimisation.',
        solution: 'Filter personal data inputs and enforce zero-training enterprise API settings.',
        boundaryNote: 'UK GDPR minimisation',
      },
      {
        index: '03.',
        problem: 'Runaway Token Costs & Widget Performance Drag',
        impact: 'Heavy chat scripts slow mobile FCP and expose APIs to bot scraping.',
        solution: 'Lazy-load widgets on user intent behind strict server rate and spend caps.',
        boundaryNote: 'Core Web Vitals protected',
      },
      {
        index: '04.',
        problem: 'Autonomous Publishing Without Editorial Sign-Off',
        impact: 'Auto-published AI text hurts tone, en-GB spelling, and search trust.',
        solution: 'Lock every generated output in draft mode pending human approval.',
        boundaryNote: 'Human-in-the-loop required',
      },
    ],
  },
  capabilitiesSection: {
    id: 'ai-web-capabilities',
    eyebrow: 'Practical Capabilities We Engineer',
    title: 'Four bounded AI-supported website capabilities.',
    description: 'Scoped explicitly around approved sources, API quotas, and clean fallbacks.',
    items: [
      {
        index: '01.',
        title: 'Grounded Website Knowledge & Product Search',
        subtitle: 'Citation-Linked Retrieval · Approved Content Only',
        summary: 'Search FAQs, technical guides, or catalogues with direct links to source URLs.',
        points: [
          'Restricted strictly to verified pages or markdown docs',
          'Clickable citations to canonical source pages',
          'Honest "not found — email our team" fallback',
        ],
      },
      {
        index: '02.',
        title: 'Structured Enquiry & Brief Assistants',
        subtitle: 'Guided Qualification · Clean Summary Output',
        summary: 'Turn vague prospect notes into clear written project briefs reviewed before sending.',
        points: [
          'Stepped prompts capturing goals, URL, and key scope',
          'Visitor edits and confirms summary before submission',
          'Direct human email handling—zero fake bot personas',
        ],
      },
      {
        index: '03.',
        title: 'Internal Team & Editorial Drafting Tools',
        subtitle: 'Role-Scoped Helpers · Human Sign-Off',
        summary: 'Admin helpers summarising notes or drafting metadata under British English rules.',
        points: [
          'Draft-only workflow enforcing staff sign-off before publish',
          'en-GB spelling and terminology enforcement',
          'Strictly separated from public customer pages',
        ],
      },
      {
        index: '04.',
        title: 'Hybrid WordPress & React / Next.js Integration',
        subtitle: 'Server API Routes · Deterministic Fallbacks',
        summary: 'Embed lightweight server-backed AI tools cleanly into WordPress or React.',
        points: [
          'On-demand loading protecting Core Web Vitals',
          'Server-side rate quotas, timeouts, and clean fallbacks',
          'Zero proprietary SaaS widget lock-in',
        ],
      },
    ],
  },
  technicalSection: {
    id: 'ai-web-technical',
    eyebrow: 'Engineering & Transparency Standards',
    title: 'Built cleanly on deterministic code, clear disclosure, and controllable APIs.',
    description: 'Honest visitor disclosure and predictable operational cost caps.',
    pillars: [
      {
        id: 'clear-ai-disclosure',
        index: '01.',
        eyebrow: 'Transparent User Experience',
        title: 'Clear labelling, keyboard accessibility, and instant human routes',
        summary: 'Automated helpers are clearly labelled alongside direct email routes.',
        bullets: [
          'Clear AI disclosure—never pretending to be live staff',
          'WCAG 2.2 AA keyboard focus and screen-reader roles',
          'Direct links to core services and wpcarepoint@gmail.com',
        ],
        calloutLabel: 'Visitor Trust',
        calloutText: 'Clear disclosure and instant human email fallback.',
      },
      {
        id: 'controllable-model-layer',
        index: '02.',
        eyebrow: 'Modular Architecture',
        title: 'Swappable model endpoints with usage controls and logging',
        summary: 'Server-side adapters keep providers, prompts, and daily spend caps under control.',
        bullets: [
          'Clean model abstraction preventing vendor lock-in',
          'Hard daily and monthly rate/spend limits',
          'Instant feature switch falling back to static UI',
        ],
        calloutLabel: 'Cost & Risk Control',
        calloutText: 'Bounded usage caps keep token costs predictable.',
      },
    ],
  },
  processSection: {
    id: 'delivery-process',
    eyebrow: 'Implementation Workflow',
    title: 'Four disciplined stages from feasibility check to supervised release.',
    description: 'Validate whether AI fits first, then stress-test guardrails on staging.',
    steps: [
      {
        step: '01.',
        title: 'Use-Case & Data Audit',
        summary: 'Assess visitor need, approved docs, UK GDPR limits, or simpler non-AI alternatives.',
        deliverable: 'Feasibility & risk brief',
      },
      {
        step: '02.',
        title: 'Guardrail & Prompt Architecture',
        summary: 'Define grounding rules, fallback prompts, rate caps, and staff approval steps.',
        deliverable: 'Guardrail & API spec',
      },
      {
        step: '03.',
        title: 'Staging Build & Adversarial QA',
        summary: 'Test valid queries, out-of-scope questions, edge prompts, and API timeouts.',
        deliverable: 'Adversarial QA sign-off',
      },
      {
        step: '04.',
        title: 'Monitored Launch & Controls',
        summary: 'Deploy with usage logs and clear docs on updating approved knowledge sources.',
        deliverable: 'Live module & handover guide',
      },
    ],
  },
  whyChooseSection: {
    id: 'why-wpcarepoint-ai-web',
    eyebrow: 'Why Trust WPCarePoint',
    title: 'Measured digital agency realism instead of inflated AI promises.',
    description: 'Maintainable websites first—adding AI only where it improves clarity.',
    items: [
      {
        index: '01.',
        title: 'Zero Fictional "Autonomous Platform" Claims',
        summary: 'Only concrete, verifiable engineering built cleanly for your own site.',
        standard: 'Honest Scope Only',
      },
      {
        index: '02.',
        title: 'Human Governance Built In',
        summary: 'Draft approvals, grounded citations, and visible email fallback.',
        standard: 'Human-Approved Outputs',
      },
      {
        index: '03.',
        title: 'Core Web Vitals Safe',
        summary: 'Interactive widgets load on demand without slowing mobile paint.',
        standard: 'Fast First Paint Preserved',
      },
      {
        index: '04.',
        title: 'Full UK Regulatory Awareness',
        summary: 'UK GDPR minimisation, disclosure, and WCAG 2.2 AA built in.',
        standard: 'UK GDPR & WCAG 2.2 AA',
      },
    ],
  },
  faqSection: {
    id: 'service-faq',
    eyebrow: 'AI-Powered Website Development FAQ',
    title: 'Clear questions on practical AI features, costs, and safeguards.',
    description: 'Direct facts separating grounded engineering from AI hype.',
    faqs: [
      {
        id: 'aiweb-faq-1',
        question: 'Does every website built by WPCarePoint include live AI features automatically?',
        answer:
          'No. Standard business and WooCommerce websites stay lean and predictable. Scoped AI tools—such as grounded search or guided briefs—are added only where genuinely useful.',
      },
      {
        id: 'aiweb-faq-2',
        question: 'How do you stop a website AI assistant from making up false answers or prices?',
        answer:
          'We bind retrieval to approved pages, enforce strict rules against speculation, cite source URLs, and fall back to emailing wpcarepoint@gmail.com when outside scope.',
      },
      {
        id: 'aiweb-faq-3',
        question: 'Are ongoing AI API usage fees included in website development?',
        answer:
          'No. Model API usage runs under your own nominated provider account with hard code-level rate limits for complete cost transparency.',
      },
      {
        id: 'aiweb-faq-4',
        question: 'Can you add a scoped AI search or enquiry helper to an existing WordPress site?',
        answer:
          'Yes, typically via a clean server endpoint integrated alongside WordPress without rebuilding your whole theme, after checking hosting compatibility.',
      },
      {
        id: 'aiweb-faq-5',
        question: 'How should we evaluate whether AI fits our upcoming website project?',
        answer:
          'Email your URL and the user bottleneck you want solved to wpcarepoint@gmail.com for an honest comparison between deterministic UI and scoped AI.',
      },
    ],
  },
  relatedSection: {
    eyebrow: 'Connected AI & Web Services',
    title: 'See how AI features connect with automation and search clarity',
    items: [
      {
        eyebrow: 'Operational Workflows',
        title: 'AI & Business Automation',
        description:
          'Sync enquiries, CRM pipelines, and admin workflows safely with human checkpoints.',
        ctaLabel: 'Automate back-office workflows',
        targetType: 'route',
        href: '/services/ai-business-automation/',
      },
      {
        eyebrow: 'Bespoke Code',
        title: 'Custom Web Solutions & Integrations',
        description:
          'Deterministic REST APIs, interactive calculators, and custom WordPress or React modules.',
        ctaLabel: 'Scope custom API integrations',
        targetType: 'route',
        href: '/services/custom-web-solutions-integrations/',
      },
      {
        eyebrow: 'External Discovery',
        title: 'AI Search Optimisation (AIO & GEO)',
        description:
          'Help external AI tools (ChatGPT, Gemini, Claude) and Google understand your site.',
        ctaLabel: 'Structure content for AI search',
        targetType: 'route',
        href: '/services/ai-search-optimisation/',
      },
    ],
  },
  ctaSection: {
    eyebrow: 'Explore a Scoped AI Feature',
    headline: 'Test whether a bounded AI capability genuinely fits your website.',
    description:
      'Email your URL and target user journey to wpcarepoint@gmail.com for candid engineering feedback.',
    mailtoSubject: 'AI-Powered Website Development Enquiry',
    primaryButtonLabel: 'Send AI Scope Enquiry',
  },
};
