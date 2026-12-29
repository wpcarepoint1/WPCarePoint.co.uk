import type { DedicatedServicePageConfig } from '../servicePageTypes';

export const AI_CHATBOT_DEVELOPMENT_PAGE_DATA: DedicatedServicePageConfig = {
  id: 'ai-chatbot-development',
  routePath: '/services/ai-chatbot-development/',
  canonicalUrl: 'https://wpcarepoint.co.uk/services/ai-chatbot-development/',
  metaTitle: 'AI Chatbot Development UK | WPCarePoint',
  metaDescription:
    'Custom AI website chatbots grounded in your approved content, with lead qualification, CRM sync and human handover for UK businesses.',
  serviceSchemaName: 'AI Chatbot Development',
  breadcrumbLabel: 'AI Chatbot Development',
  hero: {
    eyebrow: 'Business Systems & Automation · Conversational Assistants',
    headline: 'AI chatbot development grounded in your real business knowledge—with human handover built in.',
    description:
      'Website chatbots, enquiry assistants, and knowledge-base helpers that answer approved questions, qualify leads, integrate with your CRM or booking flow, and escalate cleanly to real staff.',
    primaryCtaLabel: 'Scope an AI Chatbot',
    secondaryCtaLabel: 'See Safety Guardrails',
    secondaryCtaTargetId: 'chatbot-problems',
    imageUrl: '/src/assets/images/service_ai_chatbot_1798554633876.jpg',
    imageAlt:
      'Studio widescreen monitor and tablet displaying clean teal conversational assistant interfaces for customer enquiry support',
    imageCaption: 'Knowledge-grounded assistants, clear AI disclosure & human escalation',
    standards: [
      { label: 'Knowledge Control', value: 'Approved Sources Only' },
      { label: 'Lead Handling', value: 'CRM & Booking API Sync' },
      { label: 'Escalation', value: 'Human Handover Always' },
      { label: 'API Safety', value: 'Server-Side Keys Only' },
    ],
  },
  jumpLinks: [
    { label: 'Overview', targetId: 'service-intro' },
    { label: 'Guardrails', targetId: 'chatbot-problems' },
    { label: 'Capabilities', targetId: 'chatbot-capabilities' },
    { label: 'Suitability', targetId: 'chatbot-suitability' },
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
    eyebrow: 'Focused Conversational AI',
    title: 'Useful website assistants without invented answers or frustrating dead-end loops.',
    paragraphs: [
      'Visitors often have quick practical questions—service scope, turnaround expectations, compatibility, or how to book—before they are ready to send a full enquiry. A poorly configured bot frustrates them with generic scripts or unverified guesses.',
      'Unlike broader back-office workflow automation, our AI Chatbot Development focuses specifically on customer-facing website assistants: grounding replies strictly in your approved documentation, disclosing automated responses honestly, qualifying enquiries politely, and handing complex discussions over to your team.',
    ],
    asideEyebrow: 'Responsible Design',
    asideTitle: 'Built to assist people, not block them',
    asidePoints: [
      {
        title: 'Strict Grounding Boundaries',
        detail: 'Chatbots cite approved pages and admit clearly when a topic needs a human.',
      },
      {
        title: 'Transparent Identification',
        detail: 'Visitors always know they are speaking with an automated assistant.',
      },
      {
        title: 'One-Step Escalation',
        detail: 'Direct routes to email or booking remain visible at every stage.',
      },
    ],
  },
  problemsSection: {
    id: 'chatbot-problems',
    eyebrow: 'AI Chatbot Risks Prevented',
    title: 'Avoiding hallucinations, leaked prompts, and irritated visitors.',
    description: 'Trustworthy conversational UX depends as much on what the bot refuses to guess.',
    layout: 'guardrail-cards',
    items: [
      {
        index: '01.',
        problem: 'Invented Pricing, Policies or Service Promises',
        impact: 'Unconstrained language models can fabricate commitments that damage credibility.',
        solution: 'Constrain responses to curated knowledge sources with explicit refusal fallbacks.',
        boundaryNote: 'Curated knowledge base',
      },
      {
        index: '02.',
        problem: 'Dead-End Loops With No Human Exit',
        impact: 'Forcing urgent customers to repeat questions drives them straight to competitors.',
        solution: 'Provide clear human handover triggers to booking links, email, or CRM tickets.',
        boundaryNote: 'People stay reachable',
      },
      {
        index: '03.',
        problem: 'Exposed API Keys or Uncontrolled Costs',
        impact: 'Calling LLM providers from browser code leaks credentials and risks runaway bills.',
        solution: 'Route all requests via server-side proxies with rate limits, quotas, and validation.',
        boundaryNote: 'Server-side boundary',
      },
      {
        index: '04.',
        problem: 'Cluttered Pop-Ups Blocking Mobile Content',
        impact: 'Oversized chat launchers cover calls-to-action and hurt mobile usability.',
        solution: 'Build a restrained, accessible launcher loaded lazily to protect Core Web Vitals.',
        boundaryNote: 'WCAG & speed safe',
      },
    ],
  },
  capabilitiesSection: {
    id: 'chatbot-capabilities',
    eyebrow: 'AI Chatbot Capabilities',
    title: 'Practical conversational tools tailored around your real enquiries.',
    description: 'Scoped cleanly from knowledge ingestion through API integration and testing.',
    items: [
      {
        index: '01.',
        title: 'Knowledge-Base Website Chatbots',
        subtitle: 'Grounded Answers · Service Guidance',
        summary: 'Answer repetitive questions accurately from your verified docs, FAQs, and pages.',
        points: [
          'Structured ingestion of approved pages, FAQs, and policy summaries',
          'Helpful links pointing visitors to the exact relevant page',
          'Simple content update workflow as services change',
        ],
      },
      {
        index: '02.',
        title: 'Lead Qualification & Enquiry Assistants',
        subtitle: 'Intent Triage · Structured Briefs',
        summary: 'Turn vague chat questions into clear, actionable enquiry summaries for your team.',
        points: [
          'Polite follow-up questions tailored to each service track',
          'Validation and spam throttling before submission',
          'Explicit consent notices aligned with UK GDPR principles',
        ],
      },
      {
        index: '03.',
        title: 'CRM, Booking & API Integrations',
        subtitle: 'Webhooks · Calendars · Helpdesks',
        summary: 'Connect chat outcomes straight into your operational tools without copy-pasting.',
        points: [
          'Structured lead records pushed to supported CRM APIs',
          'Direct deep-links into relevant booking slots or services',
          'Optional live lookup against approved public APIs where verified',
        ],
      },
      {
        index: '04.',
        title: 'Human Handover & Guardrail Tuning',
        subtitle: 'Escalation · Testing · Monitoring',
        summary: 'Ensure complex, legal, medical, or sensitive questions reach real staff safely.',
        points: [
          'Escalation triggers for frustrated users or high-value briefs',
          'Test suites covering edge cases, prompt injection, and out-of-scope asks',
          'Ongoing tuning options as real visitor questions emerge',
        ],
      },
    ],
  },
  suitabilitySection: {
    id: 'chatbot-suitability',
    eyebrow: 'Is a Chatbot the Right Tool?',
    title: 'Distinguishing AI chatbots from broader workflow automation.',
    description: 'Sometimes a fast structured form beats a chat bubble—we advise honestly.',
    goodFitTitle: 'An AI website chatbot adds real value when:',
    goodFit: [
      {
        title: 'Visitors Repeatedly Ask Similar Questions',
        detail: 'Teams spend hours replying to the same scope, booking, or compatibility queries.',
      },
      {
        title: 'You Have Clear, Written Source Documentation',
        detail: 'Verified FAQs, service pages, and policies let the assistant stay accurate.',
      },
      {
        title: 'Enquiries Arrive Outside UK Office Hours',
        detail: 'Helpful guidance captures project context cleanly until your team replies.',
      },
    ],
    considerOtherTitle: 'Compare related WPCarePoint services:',
    considerOther: [
      {
        label: 'AI & Business Automation',
        routePath: '/services/ai-business-automation/',
        note: 'Best for back-office workflow pipelines, CRM syncs, and internal document automation.',
      },
      {
        label: 'AI-Powered Website Development',
        routePath: '/services/ai-powered-website-development/',
        note: 'Integrate AI search, content assistants, or smart calculators inside a broader site build.',
      },
      {
        label: 'Booking & Appointment Systems',
        routePath: '/services/booking-appointment-systems/',
        note: 'Give qualified visitors a direct live calendar slot to book immediately.',
      },
    ],
  },
  technicalSection: {
    id: 'chatbot-technical',
    eyebrow: 'Security, Privacy & Performance',
    title: 'Engineered cleanly inside server-side API boundaries.',
    description: 'Designed around UK GDPR minimisation, cost controls, and accessible UI.',
    pillars: [
      {
        id: 'bot-security-limits',
        index: '01.',
        eyebrow: 'API & Cost Protection',
        title: 'Strict rate limits, token budgets, and server-side proxies',
        summary: 'External model credentials never touch client-side JavaScript.',
        bullets: [
          'Server-side proxy endpoints enforcing auth, rate limits, and input caps',
          'Prompt hygiene reducing off-topic or abusive usage',
          'Transparent note on third-party AI model usage costs inside your own account',
        ],
        calloutLabel: 'Zero Exposed Keys',
        calloutText: 'Provider keys stay strictly server-side with usage caps.',
      },
      {
        id: 'bot-a11y-ukgdpr',
        index: '02.',
        eyebrow: 'Accessibility & Data Care',
        title: 'Keyboard-navigable chat drawer with clear privacy notices',
        summary: 'Ensure every visitor can open, use, or dismiss the widget effortlessly.',
        bullets: [
          'Focus trapping, Escape close, and accessible ARIA live announcements',
          'Clear notice discouraging submission of sensitive personal or medical data',
          'Lazy script loading so initial page LCP remains fast',
        ],
        calloutLabel: 'Honest Disclosure',
        calloutText: 'Users always know when replies come from an automated system.',
      },
    ],
  },
  processSection: {
    id: 'chatbot-process',
    eyebrow: 'How Chatbot Projects Run',
    title: 'Four milestone stages from knowledge curation to supervised launch.',
    description: 'Every assistant is stress-tested on real out-of-scope questions before going live.',
    steps: [
      {
        step: '01.',
        title: 'Use-Case & Boundary Scoping',
        summary: 'Agree exact tasks, prohibited topics, handover triggers, and target CRM/booking tools.',
        deliverable: 'Assistant scope & guardrail spec',
      },
      {
        step: '02.',
        title: 'Knowledge Base Preparation',
        summary: 'Curate and clean approved service pages, FAQs, and policy text for reliable grounding.',
        deliverable: 'Structured knowledge set',
      },
      {
        step: '03.',
        title: 'Build, Integration & Red-Team QA',
        summary: 'Implement widget, server proxy, rate limits, CRM hooks, and test tricky prompts on staging.',
        deliverable: 'Tested staging chatbot',
      },
      {
        step: '04.',
        title: 'Launch & Tuning Handover',
        summary: 'Release cleanly with clear monitoring guidance and simple instructions to refresh content.',
        deliverable: 'Live assistant & runbook',
      },
    ],
  },
  whyChooseSection: {
    id: 'why-wpcarepoint-chatbot',
    eyebrow: 'Why Choose WPCarePoint',
    title: 'Restrained, reliable conversational AI—zero hype or black-box lock-in.',
    description: 'Built around clear UX, honest limits, and real software integration.',
    items: [
      {
        index: '01.',
        title: 'Brand-Matched Accessible UI',
        summary: 'Clean custom chat panels respecting your typography, colours, and mobile space.',
        standard: 'WCAG 2.2 AA Focus',
      },
      {
        index: '02.',
        title: 'Strict Grounding & Fallbacks',
        summary: 'Designed to admit uncertainty rather than fabricate confident mistakes.',
        standard: 'Hallucination Controls',
      },
      {
        index: '03.',
        title: 'Direct Full-Stack Integration',
        summary: 'Connect smoothly to WordPress, React sites, booking calendars, and CRMs.',
        standard: 'API Ready',
      },
      {
        index: '04.',
        title: 'Transparent Account Ownership',
        summary: 'API accounts, prompts, and knowledge sources remain fully under your control.',
        standard: 'Zero Lock-In',
      },
    ],
  },
  faqSection: {
    id: 'service-faq',
    eyebrow: 'AI Chatbot Development FAQ',
    title: 'Straight answers on accuracy, privacy, integrations, and costs.',
    description: 'What UK teams ask before deploying a customer-facing website assistant.',
    faqs: [
      {
        id: 'bot-faq-1',
        question: 'How is AI Chatbot Development different from AI & Business Automation?',
        answer:
          'AI Chatbot Development focuses specifically on conversational website assistants—knowledge-base Q&A, lead qualification, and human handover. AI & Business Automation covers broader operational workflows such as CRM syncing, document triage, and back-office API pipelines.',
      },
      {
        id: 'bot-faq-2',
        question: 'How do you stop the chatbot from inventing wrong pricing or policies?',
        answer:
          'We restrict answers to your curated knowledge base, instruct the assistant to say clearly when information is unavailable, avoid exposing unverified pricing rules, and test tricky edge questions before launch.',
      },
      {
        id: 'bot-faq-3',
        question: 'Can a visitor still reach a real person easily?',
        answer:
          'Yes. Every assistant we build includes clear human handover routes—direct email links, consultation booking, or CRM escalation—so urgent or complex requests never hit a dead end.',
      },
      {
        id: 'bot-faq-4',
        question: 'Will a chatbot slow down our WordPress or React website?',
        answer:
          'No, when engineered properly. We load chat UI assets lazily after primary content renders and run all model processing server-side so mobile performance stays brisk.',
      },
      {
        id: 'bot-faq-5',
        question: 'Are ongoing AI usage fees separate from the build?',
        answer:
          'Yes. Third-party AI model API usage is billed directly through your own provider account so you keep full visibility and cost control with configurable rate limits.',
      },
    ],
  },
  relatedSection: {
    eyebrow: 'Connected AI & Web Capabilities',
    title: 'Pair conversational assistants with workflow automation and booking',
    items: [
      {
        eyebrow: 'Broader Automation',
        title: 'AI & Business Automation',
        description:
          'Back-office pipelines, CRM routing, and human-approved operational workflows.',
        ctaLabel: 'Explore business automation',
        targetType: 'route',
        href: '/services/ai-business-automation/',
      },
      {
        eyebrow: 'Scheduling',
        title: 'Booking & Appointment Systems',
        description:
          'Let qualified chat visitors pick a live consultation slot straight from your calendar.',
        ctaLabel: 'Explore booking systems',
        targetType: 'route',
        href: '/services/booking-appointment-systems/',
      },
      {
        eyebrow: 'AI Web Builds',
        title: 'AI-Powered Website Development',
        description:
          'Incorporate smart site search and guided interfaces across a full website build.',
        ctaLabel: 'Explore AI web development',
        targetType: 'route',
        href: '/services/ai-powered-website-development/',
      },
    ],
  },
  ctaSection: {
    eyebrow: 'Plan Your Website Assistant',
    headline: 'Want a grounded AI chatbot that actually helps visitors and respects your brand?',
    description:
      'Share your website URL, common customer questions, and target CRM or booking tool for written feasibility feedback.',
    mailtoSubject: 'AI Chatbot Development Enquiry',
    primaryButtonLabel: 'Scope AI Chatbot',
  },
};
