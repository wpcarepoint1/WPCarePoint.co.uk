import type { DedicatedServicePageConfig } from '../servicePageTypes';

export const AI_POWERED_WEBSITE_DEV_PAGE_DATA: DedicatedServicePageConfig = {
  id: 'ai-powered-website-development',
  routePath: '/services/ai-powered-website-development/',
  canonicalUrl: 'https://wpcarepoint.co.uk/services/ai-powered-website-development/',
  metaTitle: 'AI-Powered Website Development UK',
  metaDescription:
    'Scoped AI website features built for UK businesses: grounded search, guided briefs and editorial tools with UK GDPR boundaries. Enquire today.',
  serviceSchemaName: 'AI-Powered Website Development',
  breadcrumbLabel: 'AI-Powered Website Development',
  hero: {
    eyebrow: 'Supporting Service · Scoped AI Website Features (UK)',
    headline: 'Practical AI website features built with human guardrails.',
    description:
      'Selective AI capabilities—such as grounded site search and structured brief triage—anchored strictly to your approved documentation.',
    primaryCtaLabel: 'Discuss AI Feature Scope',
    secondaryCtaLabel: 'View AI Boundaries',
    secondaryCtaTargetId: 'ai-web-guardrails',
    imageUrl: '/src/assets/images/ai_automation_desk_1795994146398.jpg',
    imageAlt:
      'Two WPCarePoint UK engineers collaborating over grounded AI search prompts and structured workflow diagrams',
    imageCaption: 'Grounded AI website capabilities · UK GDPR discipline & human sign-off',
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
      'Clean UX outperforms gimmicky chat bubbles every time. Where AI genuinely helps—such as searching large product catalogues or organising multi-step project briefs—we bind it strictly to verified source documents.',
      'AI capabilities are individually scoped add-ons, never forced into standard brochure builds.',
    ],
    asideEyebrow: 'Responsible Development Policy',
    asideTitle: 'Clear governance across every AI feature',
    asidePoints: [
      {
        title: 'No Unmonitored Promises',
        detail:
          'Outputs stay grounded in verified copy and never make binding pricing claims.',
      },
      {
        title: 'Not Every Site Needs AI',
        detail:
          'If crisp FAQs or deterministic filters serve visitors faster, we say so upfront.',
      },
      {
        title: 'Protected Server API Calls',
        detail:
          'Keys, rate caps, and prompts stay secured server-side under UK GDPR limits.',
      },
    ],
  },
  suitabilitySection: {
    id: 'ai-web-suitability',
    eyebrow: 'Where AI Website Features Make Sense',
    title: 'Distinguishing high-value interactive guidance from unnecessary novelty.',
    description:
      'Evaluating whether a scoped AI website feature genuinely helps UK visitors reach clear outcomes faster.',
    goodFitTitle: 'Valuable use cases we support:',
    goodFit: [
      {
        title: 'Large Documentation, Policy, or Specification Libraries',
        detail:
          'Websites where customers hunt through extensive PDFs, technical sheets, or support articles and benefit from grounded semantic search with source links.',
      },
      {
        title: 'Complex Multi-Parameter Project Briefs',
        detail:
          'Service firms whose prospects struggle to describe technical needs cleanly—assisted by structured guided brief preparation reviewed before submission.',
      },
      {
        title: 'Editorial Drafting & Content Triage Helpers',
        detail:
          'Internal admin helpers assisting staff with summary generation, tagging, or draft structuring subject to human sign-off prior to publishing.',
      },
    ],
    considerOtherTitle: 'Compare related WPCarePoint services:',
    considerOther: [
      {
        label: 'AI & Business Automation',
        routePath: '/services/ai-business-automation/',
        note: 'Choose this track for back-office CRM workflows, email triage, and operational integrations rather than frontend UX features.',
      },
      {
        label: 'SEO & AI Search Optimisation',
        routePath: '/services/ai-search-optimisation/',
        note: 'Explore how external AI tools (ChatGPT, Gemini, Claude) read and cite your website content accurately.',
      },
      {
        label: 'Custom Web Solutions & Integrations',
        routePath: '/services/custom-web-solutions-integrations/',
        note: 'Best when deterministic calculators, filters, or clean REST API workflows solve the problem faster without an LLM.',
      },
    ],
  },
  problemsSection: {
    id: 'ai-web-guardrails',
    eyebrow: 'Risks & Practical Guardrails',
    title: 'Designing out common AI website pitfalls before writing a line of code.',
    description:
      'Public-facing AI tools carry reputational and compliance risks if engineered carelessly. Every feature addresses four clear controls.',
    layout: 'guardrail-cards',
    items: [
      {
        index: '01.',
        problem: 'Inaccurate Answers & Invented Commitments',
        impact:
          'Unbounded language models may invent nonexistent services, wrong VAT rules, or false lead times that create commercial disputes.',
        solution:
          'Restrict knowledge tools strictly to grounded approved documents with explicit citations and safe fallback prompts to contact@wpcarepoint.co.uk.',
        boundaryNote: 'Grounded retrieval + safe fallback',
      },
      {
        index: '02.',
        problem: 'UK GDPR & Excess Personal Data Leakage',
        impact:
          'Encouraging users to paste confidential files or personal records into unvetted external widgets breaches data minimisation hygiene.',
        solution:
          'Scope inputs cleanly to non-sensitive query criteria, apply PII filtering rules, and configure enterprise API settings excluding model training.',
        boundaryNote: 'UK GDPR data minimisation',
      },
      {
        index: '03.',
        problem: 'Runaway Token Costs & Widget Performance Drag',
        impact:
          'Unthrottled chat widgets slow down mobile First Contentful Paint and leave API billing exposed to automated bot scraping.',
        solution:
          'Load interactive components asynchronously on user intent and enforce strict server-side rate limits and cost caps.',
        boundaryNote: 'Core Web Vitals protected',
      },
      {
        index: '04.',
        problem: 'Autonomous Publishing Without Editorial Sign-Off',
        impact:
          'Allowing automated content generators to push unchecked articles live hurts tone, British spelling accuracy, and search quality.',
        solution:
          'Keep every content or workflow output strictly in draft/review status requiring explicit human approval.',
        boundaryNote: 'Human-in-the-loop required',
      },
    ],
  },
  capabilitiesSection: {
    id: 'ai-web-capabilities',
    eyebrow: 'Practical Capabilities We Engineer',
    title: 'Four bounded AI-supported website capabilities tailored to real briefs.',
    description:
      'Each capability is scoped transparently around approved content sources, API limits, and deterministic fallbacks.',
    items: [
      {
        index: '01.',
        title: 'Grounded Website Knowledge & Product Search',
        subtitle: 'Citation-Linked Retrieval · Approved Content Only',
        summary:
          'Helping visitors query structured FAQs, technical guides, or product attributes and receive concise answers linked directly to source pages.',
        points: [
          'Scoped strictly to verified website markdown, pages, or documentation sets',
          'Direct links back to canonical pages so users read complete context',
          'Honest "not found — email our team" fallback rather than guessing',
        ],
      },
      {
        index: '02.',
        title: 'Structured Enquiry & Brief Assistants',
        subtitle: 'Guided Qualification · Clean Summary Output',
        summary:
          'Helping prospective UK buyers clarify website scope, goals, or support symptoms into a structured written summary ready for review.',
        points: [
          'Conversational or stepped UI guiding vague notes into actionable technical fields',
          'Visitor previews and confirms their summary prior to emailing or submitting',
          'Clear human handling once received—no fake human personas',
        ],
      },
      {
        index: '03.',
        title: 'Internal Team & Editorial Drafting Tools',
        subtitle: 'Role-Scoped Helpers · Human Sign-Off',
        summary:
          'Custom admin utilities helping internal editors summarise long technical notes, check tone consistency, or structure metadata drafts.',
        points: [
          'Strict draft-only workflows enforcing human review before publishing',
          'Tailored British English (en-GB) style rules and terminology checks',
          'Clean separation between internal tooling and public visitor pages',
        ],
      },
      {
        index: '04.',
        title: 'Hybrid WordPress & React / Next.js Integration',
        subtitle: 'Server API Routes · Deterministic Fallbacks',
        summary:
          'Embedding lightweight interactive AI features cleanly inside modern React/Next.js frontends or custom WordPress integrations without slowing initial loads.',
        points: [
          'On-demand loading protecting Core Web Vitals and accessibility',
          'Configurable server-side quotas, timeouts, and clean degraded states',
          'No proprietary lock-in to closed third-party SaaS platforms',
        ],
      },
    ],
  },
  technicalSection: {
    id: 'ai-web-technical',
    eyebrow: 'Engineering & Transparency Standards',
    title: 'Built cleanly on deterministic code, clear disclosure, and controllable APIs.',
    description:
      'When visitors interact with an AI-assisted helper, honesty and fallback reliability come first.',
    pillars: [
      {
        id: 'clear-ai-disclosure',
        index: '01.',
        eyebrow: 'Transparent User Experience',
        title: 'Clear labelling, keyboard accessibility, and instant human routes',
        summary:
          'Visitors should always know when an interactive tool uses automated assistance—and always have an immediate direct route to email contact@wpcarepoint.co.uk.',
        bullets: [
          'Unambiguous interface labelling without pretending to be a live human operator',
          'Full WCAG 2.2 AA keyboard focus, screen-reader landmarks, and clear status cues',
          'Deterministic links to core services and direct email alongside every helper',
        ],
        calloutLabel: 'Visitor Trust',
        calloutText: 'Transparency and human fallback build confidence cleanly.',
      },
      {
        id: 'controllable-model-layer',
        index: '02.',
        eyebrow: 'Modular Architecture',
        title: 'Swappable model endpoints with usage controls and logging',
        summary:
          'API ecosystems evolve rapidly. We isolate model adapters on server endpoints so providers, quotas, and prompts remain easy to update or pause.',
        bullets: [
          'Clean abstraction layer avoiding deep lock-in to one model version',
          'Hard daily/monthly rate limits preventing unexpected API spend spikes',
          'Feature toggle allowing immediate disabling back to standard deterministic UI',
        ],
        calloutLabel: 'Cost & Risk Control',
        calloutText: 'Bounded usage caps and instant fallback keep operational risk low.',
      },
    ],
  },
  processSection: {
    id: 'delivery-process',
    eyebrow: 'Implementation Workflow',
    title: 'Four disciplined stages from feasibility check to supervised release.',
    description:
      'Every AI website feature begins by verifying whether AI is genuinely needed—then validating accuracy safely before launch.',
    steps: [
      {
        step: '01.',
        title: 'Use-Case & Data Audit',
        summary:
          'We assess the visitor problem, source documents available, UK GDPR boundaries, and whether a simpler deterministic UI works better.',
        deliverable: 'Written feasibility & risk note',
      },
      {
        step: '02.',
        title: 'Guardrail & Prompt Architecture',
        summary:
          'Knowledge boundaries, strict fallback rules, rate caps, and human approval steps are specified clearly before building.',
        deliverable: 'Guardrail & API spec',
      },
      {
        step: '03.',
        title: 'Staging Build & Adversarial QA',
        summary:
          'We test valid queries, out-of-scope questions, edge inputs, and API timeouts in staging to confirm polite, safe behaviour.',
        deliverable: 'Adversarial QA sign-off',
      },
      {
        step: '04.',
        title: 'Monitored Launch & Controls',
        summary:
          'Features launch cleanly with documentation showing team editors how to update source content or adjust limits safely.',
        deliverable: 'Live integration & handover guide',
      },
    ],
  },
  whyChooseSection: {
    id: 'why-wpcarepoint-ai-web',
    eyebrow: 'Why Trust WPCarePoint',
    title: 'Measured digital agency realism instead of inflated AI promises.',
    description:
      'We build maintainable websites first—adding focused AI tools only where they measurably improve clarity and service quality.',
    items: [
      {
        index: '01.',
        title: 'Zero Fictional "Autonomous Platform" Claims',
        summary:
          'We never oversell closed proprietary AI platforms as turnkey live products—everything built is concrete, verifiable engineering for your own site.',
        standard: 'Honest Scope Only',
      },
      {
        index: '02.',
        title: 'Human Governance Built In',
        summary:
          'Approval gates, grounded citations, and visible fallback contacts protect brand reputation and client accuracy.',
        standard: 'Human-Approved Outputs',
      },
      {
        index: '03.',
        title: 'Core Web Vitals Safe',
        summary:
          'AI widgets never block initial landing page paint or inflate mobile JavaScript bundles unnecessarily.',
        standard: 'Fast First Paint Preserved',
      },
      {
        index: '04.',
        title: 'Full UK Regulatory Awareness',
        summary:
          'Data minimisation, privacy disclosures, and WCAG 2.2 AA accessibility come built into the specification.',
        standard: 'UK GDPR & WCAG 2.2 AA',
      },
    ],
  },
  faqSection: {
    id: 'service-faq',
    eyebrow: 'AI-Powered Website Development FAQ',
    title: 'Clear questions on practical AI features, costs, and safeguards.',
    description:
      'Direct answers separating sensible engineering from industry hype.',
    faqs: [
      {
        id: 'aiweb-faq-1',
        question: 'Does every website built by WPCarePoint include live AI features automatically?',
        answer:
          'No. Standard business and eCommerce websites should stay lean, predictable, and focused on clarity and speed. AI-assisted features—such as grounded site search or structured enquiry helpers—are individually scoped only when they serve a clear, practical purpose for your visitors or team.',
      },
      {
        id: 'aiweb-faq-2',
        question: 'How do you stop a website AI assistant from making up false answers or prices?',
        answer:
          'We bind retrieval features strictly to curated, approved website content, enforce explicit system rules forbidding speculation outside source material, display direct page citations, and configure immediate fallback prompts to email contact@wpcarepoint.co.uk when a question sits outside verified scope.',
      },
      {
        id: 'aiweb-faq-3',
        question: 'Are ongoing AI API usage fees included in website development?',
        answer:
          'Third-party model API usage is billed directly under your own nominated provider account with clear rate limits configured in code, ensuring complete transparency and zero hidden markup.',
      },
      {
        id: 'aiweb-faq-4',
        question: 'Can you add a scoped AI search or enquiry helper to an existing WordPress site?',
        answer:
          'Yes, in many cases via a clean custom endpoint integrated alongside WordPress without replacing your entire theme—subject to inspecting your current hosting and technical setup first.',
      },
      {
        id: 'aiweb-faq-5',
        question: 'How should we evaluate whether AI fits our upcoming website project?',
        answer:
          'Email your website URL and describe the specific visitor bottleneck or content workflow you hope to improve to contact@wpcarepoint.co.uk. We will give an honest view on whether deterministic UI or a scoped AI tool is the cleaner choice.',
      },
    ],
  },
  relatedSection: {
    eyebrow: 'Connected AI & Web Services',
    title: 'See how AI features fit into broader automation and search clarity',
    items: [
      {
        eyebrow: 'Operational Workflows',
        title: 'AI & Business Automation',
        description:
          'Connect website enquiries, CRM pipelines, and back-office admin safely with human approval checkpoints.',
        ctaLabel: 'Explore Business Automation',
        targetType: 'route',
        href: '/services/ai-business-automation/',
      },
      {
        eyebrow: 'Bespoke Code',
        title: 'Custom Web Solutions & Integrations',
        description:
          'Deterministic REST API bridges, interactive calculators, and tailored WordPress or React modules.',
        ctaLabel: 'Explore Custom Solutions',
        targetType: 'route',
        href: '/services/custom-web-solutions-integrations/',
      },
      {
        eyebrow: 'External Discovery',
        title: 'SEO & AI Search Optimisation',
        description:
          'Help external AI assistants (ChatGPT, Gemini, Claude) and Google understand your services accurately.',
        ctaLabel: 'Explore AI Search Readiness',
        targetType: 'route',
        href: '/services/ai-search-optimisation/',
      },
    ],
  },
  ctaSection: {
    eyebrow: 'Explore a Scoped AI Feature',
    headline: 'Test whether a bounded AI capability genuinely fits your website.',
    description:
      'Send your website URL and the specific user journey or content search challenge to contact@wpcarepoint.co.uk for candid engineering feedback.',
    mailtoSubject: 'AI-Powered Website Development Enquiry',
    primaryButtonLabel: 'Send AI Scope Enquiry',
  },
};
