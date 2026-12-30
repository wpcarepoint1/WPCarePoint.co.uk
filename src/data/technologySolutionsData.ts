import { BRAND_INFO, type FaqEntry } from './homepageData.ts';

export type PortfolioCategoryId =
  | 'websites'
  | 'ecommerce'
  | 'cms-platforms'
  | 'custom-software'
  | 'ai-automation'
  | 'booking-systems'
  | 'security-care'
  | 'industries';

export interface PortfolioServiceItem {
  name: string;
  href: string;
  routePath: string;
  scopeNote: 'Core delivery' | 'Scoped per project';
}

export interface PortfolioServiceCategory {
  id: PortfolioCategoryId;
  code: string;
  shortLabel: string;
  title: string;
  description: string;
  primaryHref: string;
  primaryCtaLabel: string;
  services: PortfolioServiceItem[];
}

export type TechnologyDirectoryGroupId =
  | 'cms-platforms'
  | 'frontend'
  | 'backend'
  | 'full-stack'
  | 'databases'
  | 'integrations';

export interface TechnologyDirectoryItem {
  name: string;
  role: string;
  bestFor: string;
  availability: 'Core delivery' | 'Project-scoped';
  relatedHref: string;
}

export interface TechnologyDirectoryGroup {
  id: TechnologyDirectoryGroupId;
  code: string;
  title: string;
  summary: string;
  items: TechnologyDirectoryItem[];
}

export interface TechnologySelectionFactor {
  index: string;
  title: string;
  detail: string;
}

export interface ServiceTechnologyOption {
  name: string;
  context: string;
}

export interface ServiceTechnologyProfile {
  eyebrow: string;
  title: string;
  description: string;
  options: ServiceTechnologyOption[];
  note?: string;
}

export const PORTFOLIO_SERVICE_CATEGORIES: readonly PortfolioServiceCategory[] = [
  {
    id: 'websites',
    code: 'A',
    shortLabel: 'Websites',
    title: 'Website Design & Development',
    description:
      'Business websites, corporate builds, redesigns, and ongoing technical support across CMS and modern code stacks.',
    primaryHref: '/services/website-development/',
    primaryCtaLabel: 'Explore Website Development',
    services: [
      { name: 'WordPress Website Development', href: '/services/website-development/', routePath: '/services/website-development/', scopeNote: 'Core delivery' },
      { name: 'React Website Development', href: '/services/website-development/', routePath: '/services/website-development/', scopeNote: 'Core delivery' },
      { name: 'Next.js Development', href: '/services/website-development/', routePath: '/services/website-development/', scopeNote: 'Scoped per project' },
      { name: 'Laravel Website Development', href: '/services/custom-software-development/', routePath: '/services/custom-software-development/', scopeNote: 'Scoped per project' },
      { name: 'Custom PHP Website Development', href: '/services/custom-web-solutions-integrations/', routePath: '/services/custom-web-solutions-integrations/', scopeNote: 'Core delivery' },
      { name: 'MERN Stack Development', href: '/services/custom-software-development/', routePath: '/services/custom-software-development/', scopeNote: 'Scoped per project' },
      { name: 'Custom Business Website Development', href: '/services/website-development/', routePath: '/services/website-development/', scopeNote: 'Core delivery' },
      { name: 'Corporate Website Development', href: '/services/website-development/', routePath: '/services/website-development/', scopeNote: 'Core delivery' },
      { name: 'Website Redesign & Modernisation', href: '/services/website-development/#redesign-improvement', routePath: '/services/website-development/', scopeNote: 'Core delivery' },
      { name: 'Website Maintenance & Technical Support', href: '/services/website-care-support/', routePath: '/services/website-care-support/', scopeNote: 'Core delivery' },
    ],
  },
  {
    id: 'ecommerce',
    code: 'B',
    shortLabel: 'eCommerce',
    title: 'eCommerce Development',
    description:
      'Online stores, UK checkout configuration, marketplace builds, payment gateways, and catalogue workflows.',
    primaryHref: '/services/ecommerce-development/',
    primaryCtaLabel: 'Explore eCommerce Development',
    services: [
      { name: 'WooCommerce Development', href: '/services/ecommerce-development/', routePath: '/services/ecommerce-development/', scopeNote: 'Core delivery' },
      { name: 'Shopify Store Development', href: '/services/ecommerce-development/', routePath: '/services/ecommerce-development/', scopeNote: 'Scoped per project' },
      { name: 'Custom eCommerce Development', href: '/services/ecommerce-development/', routePath: '/services/ecommerce-development/', scopeNote: 'Scoped per project' },
      { name: 'Online Marketplace Development', href: '/services/custom-software-development/', routePath: '/services/custom-software-development/', scopeNote: 'Scoped per project' },
      { name: 'eCommerce Customisation', href: '/services/ecommerce-development/', routePath: '/services/ecommerce-development/', scopeNote: 'Core delivery' },
      { name: 'Payment Gateway Integration', href: '/services/ecommerce-development/', routePath: '/services/ecommerce-development/', scopeNote: 'Core delivery' },
      { name: 'Product Catalogue & Store Management Solutions', href: '/services/ecommerce-development/', routePath: '/services/ecommerce-development/', scopeNote: 'Core delivery' },
    ],
  },
  {
    id: 'cms-platforms',
    code: 'C',
    shortLabel: 'CMS & Platforms',
    title: 'CMS & Website Platforms',
    description:
      'Content-managed websites, hosted platforms, bespoke CMS builds, migrations, and theme or plugin engineering.',
    primaryHref: '/technology-solutions/',
    primaryCtaLabel: 'Explore Technology Solutions',
    services: [
      { name: 'WordPress Development', href: '/services/website-development/', routePath: '/services/website-development/', scopeNote: 'Core delivery' },
      { name: 'Wix Website Development', href: '/technology-solutions/#cms-platforms', routePath: '/technology-solutions/', scopeNote: 'Scoped per project' },
      { name: 'Shopify Platform Development', href: '/services/ecommerce-development/', routePath: '/services/ecommerce-development/', scopeNote: 'Scoped per project' },
      { name: 'Custom CMS Development', href: '/services/custom-software-development/', routePath: '/services/custom-software-development/', scopeNote: 'Scoped per project' },
      { name: 'Headless CMS Development', href: '/services/custom-web-solutions-integrations/', routePath: '/services/custom-web-solutions-integrations/', scopeNote: 'Scoped per project' },
      { name: 'CMS Migration & Platform Migration', href: '/services/website-development/#redesign-improvement', routePath: '/services/website-development/', scopeNote: 'Core delivery' },
      { name: 'Theme, Template & Plugin Customisation', href: '/services/custom-web-solutions-integrations/', routePath: '/services/custom-web-solutions-integrations/', scopeNote: 'Core delivery' },
    ],
  },
  {
    id: 'custom-software',
    code: 'D',
    shortLabel: 'Software & Apps',
    title: 'Custom Software & Web Applications',
    description:
      'Web applications, backend APIs, portals, dashboards, CRM and ERP-related systems built for business operations.',
    primaryHref: '/services/custom-software-development/',
    primaryCtaLabel: 'Explore Custom Software',
    services: [
      { name: 'MERN Stack Applications', href: '/services/custom-software-development/', routePath: '/services/custom-software-development/', scopeNote: 'Scoped per project' },
      { name: 'React Web Applications', href: '/services/custom-software-development/', routePath: '/services/custom-software-development/', scopeNote: 'Core delivery' },
      { name: 'Node.js Development', href: '/services/custom-software-development/', routePath: '/services/custom-software-development/', scopeNote: 'Core delivery' },
      { name: 'Laravel Applications', href: '/services/custom-software-development/', routePath: '/services/custom-software-development/', scopeNote: 'Scoped per project' },
      { name: 'Custom PHP Applications', href: '/services/custom-web-solutions-integrations/', routePath: '/services/custom-web-solutions-integrations/', scopeNote: 'Core delivery' },
      { name: 'SaaS Application Development', href: '/services/custom-software-development/', routePath: '/services/custom-software-development/', scopeNote: 'Scoped per project' },
      { name: 'API Development & Integration', href: '/services/custom-web-solutions-integrations/', routePath: '/services/custom-web-solutions-integrations/', scopeNote: 'Core delivery' },
      { name: 'CRM Development', href: '/services/erp-business-management-systems/', routePath: '/services/erp-business-management-systems/', scopeNote: 'Scoped per project' },
      { name: 'ERP & Business Management Systems', href: '/services/erp-business-management-systems/', routePath: '/services/erp-business-management-systems/', scopeNote: 'Scoped per project' },
      { name: 'Custom Dashboard Development', href: '/services/custom-software-development/', routePath: '/services/custom-software-development/', scopeNote: 'Core delivery' },
      { name: 'Business Process Automation', href: '/services/ai-business-automation/', routePath: '/services/ai-business-automation/', scopeNote: 'Core delivery' },
    ],
  },
  {
    id: 'ai-automation',
    code: 'E',
    shortLabel: 'AI & Automation',
    title: 'AI, Automation & Digital Integration',
    description:
      'Grounded chatbot assistants, workflow automation, third-party APIs, and CRM connections with human oversight.',
    primaryHref: '/services/ai-business-automation/',
    primaryCtaLabel: 'Explore AI & Automation',
    services: [
      { name: 'AI Chatbot Development', href: '/services/ai-chatbot-development/', routePath: '/services/ai-chatbot-development/', scopeNote: 'Core delivery' },
      { name: 'AI-Powered Website Features', href: '/services/ai-powered-website-development/', routePath: '/services/ai-powered-website-development/', scopeNote: 'Core delivery' },
      { name: 'Business Automation', href: '/services/ai-business-automation/', routePath: '/services/ai-business-automation/', scopeNote: 'Core delivery' },
      { name: 'Workflow Automation', href: '/services/ai-business-automation/', routePath: '/services/ai-business-automation/', scopeNote: 'Core delivery' },
      { name: 'Third-Party API Integration', href: '/services/custom-web-solutions-integrations/', routePath: '/services/custom-web-solutions-integrations/', scopeNote: 'Core delivery' },
      { name: 'CRM & Website Integration', href: '/services/ai-business-automation/', routePath: '/services/ai-business-automation/', scopeNote: 'Core delivery' },
      { name: 'Custom AI-Powered Web Solutions', href: '/services/ai-powered-website-development/', routePath: '/services/ai-powered-website-development/', scopeNote: 'Scoped per project' },
    ],
  },
  {
    id: 'booking-systems',
    code: 'F',
    shortLabel: 'Booking & Portals',
    title: 'Booking & Business Systems',
    description:
      'Online scheduling, reservation flows, customer portals, memberships, and operational business applications.',
    primaryHref: '/services/booking-appointment-systems/',
    primaryCtaLabel: 'Explore Booking Systems',
    services: [
      { name: 'Appointment Booking Systems', href: '/services/booking-appointment-systems/', routePath: '/services/booking-appointment-systems/', scopeNote: 'Core delivery' },
      { name: 'Online Reservation Systems', href: '/services/booking-appointment-systems/', routePath: '/services/booking-appointment-systems/', scopeNote: 'Core delivery' },
      { name: 'Healthcare Booking Solutions', href: '/industries/healthcare-solutions/', routePath: '/industries/healthcare-solutions/', scopeNote: 'Scoped per project' },
      { name: 'Customer Portals', href: '/services/custom-software-development/', routePath: '/services/custom-software-development/', scopeNote: 'Scoped per project' },
      { name: 'Membership Platforms', href: '/services/custom-web-solutions-integrations/', routePath: '/services/custom-web-solutions-integrations/', scopeNote: 'Scoped per project' },
      { name: 'Business Management Applications', href: '/services/erp-business-management-systems/', routePath: '/services/erp-business-management-systems/', scopeNote: 'Scoped per project' },
    ],
  },
  {
    id: 'security-care',
    code: 'G',
    shortLabel: 'Security & Care',
    title: 'Security, Maintenance & Performance',
    description:
      'Website hardening, incident recovery, Core Web Vitals speed tuning, managed backups, and rapid technical fixes.',
    primaryHref: '/services/cybersecurity-website-protection/',
    primaryCtaLabel: 'Explore Security & Care',
    services: [
      { name: 'Website Security', href: '/services/cybersecurity-website-protection/', routePath: '/services/cybersecurity-website-protection/', scopeNote: 'Core delivery' },
      { name: 'WordPress Security', href: '/services/cybersecurity-website-protection/', routePath: '/services/cybersecurity-website-protection/', scopeNote: 'Core delivery' },
      { name: 'Website Malware & Hacked Site Recovery', href: '/services/cybersecurity-website-protection/', routePath: '/services/cybersecurity-website-protection/', scopeNote: 'Core delivery' },
      { name: 'Website Maintenance', href: '/services/website-care-support/', routePath: '/services/website-care-support/', scopeNote: 'Core delivery' },
      { name: 'Speed & Performance Optimisation', href: '/wordpress-speed-optimisation/', routePath: '/wordpress-speed-optimisation/', scopeNote: 'Core delivery' },
      { name: 'Website Backup & Migration', href: '/services/website-care-support/', routePath: '/services/website-care-support/', scopeNote: 'Core delivery' },
      { name: 'Technical Support & Quick Fixes', href: '/services/website-care-support/#one-off-fixes', routePath: '/services/website-care-support/', scopeNote: 'Core delivery' },
    ],
  },
  {
    id: 'industries',
    code: 'H',
    shortLabel: 'Industries',
    title: 'Industry-Specific Solutions',
    description:
      'Tailored websites, booking journeys, and web applications aligned to sector requirements across the UK.',
    primaryHref: '/industries/healthcare-solutions/',
    primaryCtaLabel: 'Explore Industry Solutions',
    services: [
      { name: 'Healthcare Website Development', href: '/industries/healthcare-solutions/', routePath: '/industries/healthcare-solutions/', scopeNote: 'Core delivery' },
      { name: 'Healthcare Management Software', href: '/industries/healthcare-solutions/', routePath: '/industries/healthcare-solutions/', scopeNote: 'Scoped per project' },
      { name: 'Professional Service Websites', href: '/services/website-development/', routePath: '/services/website-development/', scopeNote: 'Core delivery' },
      { name: 'Education Website Solutions', href: '/services/website-development/', routePath: '/services/website-development/', scopeNote: 'Scoped per project' },
      { name: 'Business & Corporate Platforms', href: '/services/custom-software-development/', routePath: '/services/custom-software-development/', scopeNote: 'Scoped per project' },
      { name: 'Custom Industry-Specific Web Applications', href: '/services/custom-software-development/', routePath: '/services/custom-software-development/', scopeNote: 'Scoped per project' },
    ],
  },
] as const;

export const TECHNOLOGY_DIRECTORY_GROUPS: readonly TechnologyDirectoryGroup[] = [
  {
    id: 'cms-platforms',
    code: '01',
    title: 'CMS & Platforms',
    summary:
      'Managed content systems, eCommerce storefronts, and hosted website builders matched to editorial and commercial needs.',
    items: [
      {
        name: 'WordPress',
        role: 'Content Management System',
        bestFor: 'Business websites, editorial publishing, and custom block themes.',
        availability: 'Core delivery',
        relatedHref: '/services/website-development/',
      },
      {
        name: 'WooCommerce',
        role: 'WordPress eCommerce',
        bestFor: 'UK retail catalogues, GBP/VAT rules, and flexible checkout logic.',
        availability: 'Core delivery',
        relatedHref: '/services/ecommerce-development/',
      },
      {
        name: 'Shopify',
        role: 'Hosted eCommerce Platform',
        bestFor: 'Hosted online stores, theme setup, apps, and direct retail operations.',
        availability: 'Project-scoped',
        relatedHref: '/services/ecommerce-development/',
      },
      {
        name: 'Wix',
        role: 'Hosted Website Builder',
        bestFor: 'Straightforward brochure sites, redesigns, and content updates.',
        availability: 'Project-scoped',
        relatedHref: '/services/website-development/',
      },
      {
        name: 'Custom CMS',
        role: 'Tailored Content Platform',
        bestFor: 'Structured publishing workflows linked directly to internal data.',
        availability: 'Project-scoped',
        relatedHref: '/services/custom-software-development/',
      },
      {
        name: 'Headless CMS',
        role: 'API-First Content Layer',
        bestFor: 'Decoupled content powering web apps, portals, and multiple frontends.',
        availability: 'Project-scoped',
        relatedHref: '/services/custom-web-solutions-integrations/',
      },
    ],
  },
  {
    id: 'frontend',
    code: '02',
    title: 'Frontend Development',
    summary:
      'Accessible, responsive user interfaces built for clarity, keyboard usability, and fast rendering across devices.',
    items: [
      {
        name: 'React',
        role: 'UI Component Library',
        bestFor: 'Interactive web interfaces, client portals, and modular dashboards.',
        availability: 'Core delivery',
        relatedHref: '/services/custom-software-development/',
      },
      {
        name: 'Next.js',
        role: 'React Web Framework',
        bestFor: 'Server-rendered marketing sites, structured SEO routes, and web apps.',
        availability: 'Project-scoped',
        relatedHref: '/services/website-development/',
      },
      {
        name: 'Vue.js',
        role: 'Progressive Frontend Framework',
        bestFor: 'Maintainable interactive views and existing Vue application support.',
        availability: 'Project-scoped',
        relatedHref: '/services/custom-web-solutions-integrations/',
      },
      {
        name: 'JavaScript & TypeScript',
        role: 'Web Application Languages',
        bestFor: 'Reliable client logic, typed API contracts, and interactive flows.',
        availability: 'Core delivery',
        relatedHref: '/services/custom-software-development/',
      },
      {
        name: 'HTML5',
        role: 'Semantic Markup',
        bestFor: 'Accessible document structure, landmarks, and search clarity.',
        availability: 'Core delivery',
        relatedHref: '/services/website-development/',
      },
      {
        name: 'CSS3 & Tailwind CSS',
        role: 'Styling & Design Systems',
        bestFor: 'Responsive layouts, consistent spacing tokens, and fluid typography.',
        availability: 'Core delivery',
        relatedHref: '/services/branding-brand-identity/',
      },
    ],
  },
  {
    id: 'backend',
    code: '03',
    title: 'Backend Development',
    summary:
      'Server-side application logic, authentication, data validation, webhooks, and scheduled operational jobs.',
    items: [
      {
        name: 'Node.js',
        role: 'JavaScript Runtime',
        bestFor: 'API services, real-time endpoints, automation workers, and web apps.',
        availability: 'Core delivery',
        relatedHref: '/services/custom-software-development/',
      },
      {
        name: 'Express.js',
        role: 'Node.js Web Framework',
        bestFor: 'REST APIs, middleware routing, and server-side proxy endpoints.',
        availability: 'Core delivery',
        relatedHref: '/services/custom-web-solutions-integrations/',
      },
      {
        name: 'Laravel',
        role: 'PHP Application Framework',
        bestFor: 'Structured business portals, SaaS foundations, and custom backends.',
        availability: 'Project-scoped',
        relatedHref: '/services/custom-software-development/',
      },
      {
        name: 'PHP',
        role: 'Server-Side Language',
        bestFor: 'Custom WordPress engineering, PHP websites, and legacy maintenance.',
        availability: 'Core delivery',
        relatedHref: '/services/custom-web-solutions-integrations/',
      },
    ],
  },
  {
    id: 'full-stack',
    code: '04',
    title: 'Full-Stack Development',
    summary:
      'End-to-end architecture pairing responsive frontends with dependable backend APIs, databases, and deployment workflows.',
    items: [
      {
        name: 'MERN Stack',
        role: 'MongoDB · Express · React · Node.js',
        bestFor: 'Full-stack JavaScript applications, portals, and workflow dashboards.',
        availability: 'Project-scoped',
        relatedHref: '/services/custom-software-development/',
      },
      {
        name: 'React & Node.js Applications',
        role: 'Unified TypeScript Architecture',
        bestFor: 'Custom web applications with shared types and clean API boundaries.',
        availability: 'Core delivery',
        relatedHref: '/services/custom-software-development/',
      },
      {
        name: 'Laravel-Based Applications',
        role: 'PHP Full-Stack Architecture',
        bestFor: 'Internal operations software, admin tools, and relational web systems.',
        availability: 'Project-scoped',
        relatedHref: '/services/erp-business-management-systems/',
      },
      {
        name: 'WordPress & Custom Frontend',
        role: 'CMS + Interactive UI',
        bestFor: 'Editorial sites enhanced with custom booking, search, or app views.',
        availability: 'Core delivery',
        relatedHref: '/services/website-development/',
      },
    ],
  },
  {
    id: 'databases',
    code: '05',
    title: 'Databases',
    summary:
      'Structured relational and document storage chosen around reporting requirements, integrity rules, and scale.',
    items: [
      {
        name: 'MySQL',
        role: 'Relational SQL Database',
        bestFor: 'WordPress, WooCommerce, Laravel apps, and structured reporting.',
        availability: 'Core delivery',
        relatedHref: '/services/ecommerce-development/',
      },
      {
        name: 'MongoDB',
        role: 'Document Database',
        bestFor: 'Flexible JSON-style records in MERN and Node.js applications.',
        availability: 'Project-scoped',
        relatedHref: '/services/custom-software-development/',
      },
      {
        name: 'Relational & Cloud SQL',
        role: 'Structured Data Storage',
        bestFor: 'Multi-table business systems, permissions, and audit trails.',
        availability: 'Project-scoped',
        relatedHref: '/services/erp-business-management-systems/',
      },
    ],
  },
  {
    id: 'integrations',
    code: '06',
    title: 'Integrations',
    summary:
      'Reliable connections linking websites, online stores, finance systems, CRM records, and AI capabilities.',
    items: [
      {
        name: 'REST APIs & Webhooks',
        role: 'System-to-System Data Exchange',
        bestFor: 'Synchronising orders, bookings, inventory, and form submissions.',
        availability: 'Core delivery',
        relatedHref: '/services/custom-web-solutions-integrations/',
      },
      {
        name: 'Payment Gateways',
        role: 'Checkout & Billing Connections',
        bestFor: 'Stripe SCA, online deposits, subscriptions, and invoice triggers.',
        availability: 'Core delivery',
        relatedHref: '/services/ecommerce-development/',
      },
      {
        name: 'CRM Integrations',
        role: 'Enquiry & Pipeline Sync',
        bestFor: 'Routing website leads, tags, and status updates cleanly to sales teams.',
        availability: 'Core delivery',
        relatedHref: '/services/ai-business-automation/',
      },
      {
        name: 'Automation Platforms',
        role: 'Workflow Orchestration',
        bestFor: 'Connecting emails, calendars, spreadsheets, and internal alerts.',
        availability: 'Core delivery',
        relatedHref: '/services/ai-business-automation/',
      },
      {
        name: 'AI Service APIs',
        role: 'Grounded Assistants & Triage',
        bestFor: 'Knowledge-backed chatbots, drafting aids, and human-reviewed flows.',
        availability: 'Core delivery',
        relatedHref: '/services/ai-chatbot-development/',
      },
    ],
  },
] as const;

export const TECHNOLOGY_SELECTION_FACTORS: readonly TechnologySelectionFactor[] = [
  {
    index: '01.',
    title: 'Project requirements & content workflow',
    detail:
      'Editorial publishing, online retail, customer portals, and custom calculations each fit different architectures.',
  },
  {
    index: '02.',
    title: 'Budget & development scope',
    detail:
      'Choosing a ready platform or focused custom module keeps initial build costs proportionate to actual goals.',
  },
  {
    index: '03.',
    title: 'Existing website or infrastructure',
    detail:
      'Extending or modernising an existing WordPress, Shopify, Wix, Laravel, or React setup avoids unnecessary rebuilds.',
  },
  {
    index: '04.',
    title: 'Expected traffic & scalability',
    detail:
      'Hosting, caching, and database choices account for realistic enquiry volumes, store orders, and growth stages.',
  },
  {
    index: '05.',
    title: 'Integration requirements',
    detail:
      'API access, CRM connections, payment gateways, and accounting tools influence whether a hosted or custom backend fits best.',
  },
  {
    index: '06.',
    title: 'Security & ongoing maintenance',
    detail:
      'Update discipline, backup routines, access controls, and hosting boundaries are weighed upfront alongside build effort.',
  },
  {
    index: '07.',
    title: 'Future development flexibility',
    detail:
      'Clean code structure and open documentation make it practical to add features or hand over internally later.',
  },
  {
    index: '08.',
    title: 'Preferred platform or technology',
    detail:
      'If your team already uses WordPress, Shopify, Wix, React, or Laravel, we evaluate how to support that preference cleanly.',
  },
  {
    index: '09.',
    title: 'Long-term ownership & operating costs',
    detail:
      'Subscription fees, hosting tiers, plugin licences, and support effort are laid out transparently before scoping starts.',
  },
] as const;

export const STACK_FIT_GUIDE = [
  {
    category: 'CMS & Content Websites',
    examples: 'WordPress · Wix · Headless CMS',
    suits: 'Marketing websites, service companies, blogs, and teams that update pages regularly without code changes.',
    href: '/services/website-development/',
    ctaLabel: 'Website Development',
  },
  {
    category: 'Online Stores & Retail',
    examples: 'WooCommerce · Shopify · Custom eCommerce',
    suits: 'Product catalogues, UK VAT and shipping workflows, checkout customisation, and subscription or trade ordering.',
    href: '/services/ecommerce-development/',
    ctaLabel: 'eCommerce Development',
  },
  {
    category: 'Interactive Web & Full-Stack Apps',
    examples: 'React · Next.js · Node.js · MERN Stack · Laravel',
    suits: 'Custom client portals, booking engines, internal dashboards, SaaS products, and API-driven business workflows.',
    href: '/services/custom-software-development/',
    ctaLabel: 'Custom Software',
  },
  {
    category: 'Systems, APIs & Automation',
    examples: 'PHP · Node.js · MySQL · MongoDB · REST APIs',
    suits: 'Linking CRM tools, payment providers, ERP-related workflows, AI assistants, and existing business software.',
    href: '/services/custom-web-solutions-integrations/',
    ctaLabel: 'Custom Integrations',
  },
] as const;

export const TECHNOLOGY_SOLUTIONS_PAGE_DATA = {
  routePath: '/technology-solutions/',
  canonicalUrl: 'https://wpcarepoint.co.uk/technology-solutions/',
  metaTitle: 'Web Development Technologies & Solutions | WPCarePoint',
  metaDescription:
    'Explore WordPress, React, Next.js, MERN, Laravel, PHP, Shopify, Wix, WooCommerce and custom web software solutions for UK businesses. Discuss your project.',
  eyebrow: 'Technologies & Development Solutions · UK',
  headline: 'Website, Software & Application Development Solutions',
  description:
    'A clear directory of the CMS platforms, frontend and backend frameworks, eCommerce systems, databases, and integrations available across WPCarePoint services.',
  heroImageUrl: '/src/assets/images/wp_architecture_ui_1795994147316.jpg',
  heroImageAlt:
    'Desktop and mobile mockups of a modern responsive website architecture built in the WPCarePoint teal palette',
  heroImageCaption: 'CMS platforms · eCommerce · Full-stack web applications · Business integrations',
  standards: [
    { label: 'CMS & Platforms', value: 'WordPress · Shopify · Wix' },
    { label: 'Frontend & Full-Stack', value: 'React · Next.js · MERN' },
    { label: 'Backend & Data', value: 'Node.js · Laravel · PHP · SQL' },
    { label: 'Commercial Focus', value: 'Scoped to Actual Capability' },
  ],
  ctaHeadline: 'Discuss Your Website or Software Project',
  ctaDescription:
    'Share what you want to build, your preferred platform or framework, and any integration needs for candid written feedback.',
  faqs: [
    {
      id: 'tech-faq-1',
      question: 'Can we request a project using our preferred technology or platform?',
      answer:
        'Yes. Tell us your preferred stack—such as WordPress, WooCommerce, Shopify, Wix, React, Next.js, MERN, Laravel, or custom PHP—during scoping. We confirm fit and delivery scope honestly before work begins.',
    },
    {
      id: 'tech-faq-2',
      question: 'How do you choose between a CMS, hosted platform, and custom application?',
      answer:
        'We assess content workflows, eCommerce rules, integrations, budget, existing infrastructure, maintenance, and long-term ownership costs rather than defaulting to one stack for every brief.',
    },
    {
      id: 'tech-faq-3',
      question: 'Do you support existing websites and software built by another team?',
      answer:
        'Yes. We routinely audit, maintain, improve, and integrate existing WordPress, WooCommerce, React, Node.js, PHP, and hosted sites after reviewing code quality and hosting access.',
    },
    {
      id: 'tech-faq-4',
      question: 'How are project-scoped technologies handled before you commit?',
      answer:
        'Where a brief involves a specialised framework, migration, or external platform, we confirm delivery capability, timeline, licensing, and ongoing maintenance upfront in a written scope.',
    },
  ] as FaqEntry[],
} as const;

export const PREFERRED_PLATFORM_OPTIONS = [
  'Not sure yet — advise me',
  'WordPress',
  'WooCommerce',
  'Shopify',
  'Wix',
  'React / Next.js',
  'MERN Stack (MongoDB, Express, React, Node.js)',
  'Node.js / Express API',
  'Laravel / PHP',
  'Custom CMS / Headless CMS',
  'Other platform or existing stack',
] as const;

/**
 * Tailored, service-specific technology & platform options keyed by routePath.
 * Deliberately distinct per route — never repeats one generic stack list everywhere.
 */
export const SERVICE_TECHNOLOGY_PROFILES: Record<string, ServiceTechnologyProfile> = {
  '/services/website-development/': {
    eyebrow: 'Platforms & Development Options',
    title: 'Websites built on the CMS or framework that fits your content and team.',
    description:
      'Every build is scoped around how your team edits pages, manages performance, and plans to grow.',
    options: [
      { name: 'WordPress', context: 'Custom block themes, lean templates, and straightforward editorial editing for business websites.' },
      { name: 'React & Next.js', context: 'Component-driven marketing sites, interactive calculators, and structured web frontends.' },
      { name: 'Laravel & Custom PHP', context: 'Tailored websites requiring bespoke data models, member areas, or internal workflows.' },
      { name: 'Wix & Hosted CMS', context: 'Clean setups, redesigns, and migrations for organisations preferring hosted site management.' },
    ],
    note: 'Have an existing platform? We review whether improving, migrating, or rebuilding makes the most commercial sense.',
  },
  '/services/ecommerce-development/': {
    eyebrow: 'eCommerce Platforms & Integrations',
    title: 'Storefront options matched to UK retail, catalogue size, and checkout rules.',
    description:
      'Whether you need flexible WordPress commerce, a hosted store, or bespoke checkout logic, the platform follows your operations.',
    options: [
      { name: 'WooCommerce', context: 'Full ownership, UK VAT and shipping zones, HPOS database performance, and custom plugins.' },
      { name: 'Shopify', context: 'Hosted store builds, theme tailoring, app setup, and streamlined day-to-day order management.' },
      { name: 'Custom eCommerce', context: 'Bespoke catalogues, trade pricing portals, and React/Node.js or Laravel checkout workflows.' },
      { name: 'Payment & ERP APIs', context: 'Stripe SCA checkout, subscription billing, CRM sync, and accounting or stock connections.' },
    ],
  },
  '/services/custom-software-development/': {
    eyebrow: 'Application Stacks',
    title: 'Full-stack technologies chosen for maintainable portals, SaaS, and business tools.',
    description:
      'Application architecture is scoped around user roles, data structure, integrations, and long-term supportability.',
    options: [
      { name: 'MERN Stack', context: 'MongoDB, Express.js, React, and Node.js for flexible full-stack JavaScript applications.' },
      { name: 'React & Node.js / TypeScript', context: 'Interactive dashboards, client portals, and strongly typed REST API backends.' },
      { name: 'Laravel & MySQL', context: 'Structured PHP applications with clean permissions, relational reporting, and admin panels.' },
      { name: 'Headless & Custom APIs', context: 'Connecting new software cleanly with existing websites, mobile views, or third-party platforms.' },
    ],
  },
  '/services/custom-web-solutions-integrations/': {
    eyebrow: 'Backend & Integration Technologies',
    title: 'Targeted engineering linking your website, CMS, and operational systems.',
    description:
      'We build server-side connectors and bespoke modules without disrupting working parts of your stack.',
    options: [
      { name: 'Custom PHP & WordPress Hooks', context: 'Bespoke plugins, custom post types, admin tools, and safe theme extensions.' },
      { name: 'Node.js & Express.js APIs', context: 'Authenticated proxy routes, webhook listeners, and scheduled sync endpoints.' },
      { name: 'REST APIs & Webhooks', context: 'Two-way data flows connecting CRM, booking, payment, and inventory services.' },
      { name: 'Vue.js & React Widgets', context: 'Embedded calculators, interactive directories, and frontends integrated into existing sites.' },
    ],
  },
  '/services/booking-appointment-systems/': {
    eyebrow: 'Scheduling Architectures',
    title: 'Booking flows delivered through CMS integrations or dedicated applications.',
    description:
      'The right setup depends on staff schedules, deposit rules, calendar syncing, and customer self-service needs.',
    options: [
      { name: 'WordPress Booking Integrations', context: 'Embedded multi-staff calendars, confirmation emails, and WooCommerce deposit checkout.' },
      { name: 'Custom Web Booking Apps', context: 'React and Node.js or Laravel scheduling systems for complex resource or room rules.' },
      { name: 'Calendar & Payment APIs', context: 'Google/Outlook calendar sync, .ics invites, and Stripe SCA deposit or cancellation handling.' },
    ],
  },
  '/services/erp-business-management-systems/': {
    eyebrow: 'System & Data Technologies',
    title: 'Operational applications and integrations built around real workflows.',
    description:
      'Internal business tools require dependable relational storage, clear audit trails, and role-based permissions.',
    options: [
      { name: 'Laravel & MySQL', context: 'Structured order, job, stock, and invoice management modules with clear role access.' },
      { name: 'React & Node.js Dashboards', context: 'Fast internal interfaces for tracking tasks, pipelines, approvals, and KPIs.' },
      { name: 'MongoDB & Flexible Schemas', context: 'Document-backed workflow records where project attributes vary across teams.' },
      { name: 'CRM & Accounting APIs', context: 'Connecting internal apps to existing CRM, invoicing, and reporting tools rather than replacing them.' },
    ],
  },
  '/services/ai-chatbot-development/': {
    eyebrow: 'Chatbot & Integration Stack',
    title: 'Website assistants grounded in your approved content and business workflows.',
    description:
      'Chatbots are deployed cleanly across CMS sites or custom web apps with clear human handover paths.',
    options: [
      { name: 'AI Model APIs (Server-Side)', context: 'Private backend API routing with prompt boundaries and zero exposed browser keys.' },
      { name: 'WordPress, Shopify & Web Embeds', context: 'Lightweight script integration matching your site typography and accessibility focus.' },
      { name: 'CRM & Ticketing Webhooks', context: 'Structured lead capture and escalation transcripts sent directly to email or CRM teams.' },
    ],
  },
  '/services/ai-business-automation/': {
    eyebrow: 'Automation & Connectivity',
    title: 'Practical workflows connecting forms, CRM records, and internal operations.',
    description:
      'Every automated flow keeps UK GDPR boundaries and human review steps clear.',
    options: [
      { name: 'REST APIs & Webhooks', context: 'Server-side triggers connecting website enquiries to operational tools immediately.' },
      { name: 'Node.js Workers & Scripts', context: 'Custom routing, validation, summarisation, and scheduled data synchronisation.' },
      { name: 'CRM, Email & Calendar Tools', context: 'Structured enquiry tagging, notifications, and follow-up handovers with audit logs.' },
    ],
  },
  '/services/ai-powered-website-development/': {
    eyebrow: 'Frontend & AI Architecture',
    title: 'Interactive AI-assisted features embedded cleanly into modern websites.',
    description:
      'Features enhance clarity and user discovery without slowing down core pages.',
    options: [
      { name: 'React & Next.js Interfaces', context: 'Responsive guided brief builders, smart search views, and interactive helpers.' },
      { name: 'WordPress & Headless CMS', context: 'Structured editorial content feeding grounded search and knowledge summaries.' },
      { name: 'Server-Side API Proxies', context: 'Rate-limited backend routes safeguarding credentials and data privacy.' },
    ],
  },
  '/services/cybersecurity-website-protection/': {
    eyebrow: 'Security Coverage Across Stacks',
    title: 'Protection, hardening, and recovery matched to your site architecture.',
    description:
      'Security controls address both CMS installations and custom server applications.',
    options: [
      { name: 'WordPress & WooCommerce Hardening', context: 'Role permissions, plugin auditing, login protection, and staging-tested updates.' },
      { name: 'PHP & Node.js Backend Review', context: 'Input validation, header hygiene, dependency checks, and secret handling.' },
      { name: 'WAF, SSL & Backups', context: 'Firewall configuration, HTTPS enforcement, monitoring, and clean off-site recovery.' },
    ],
  },
  '/services/website-care-support/': {
    eyebrow: 'Platforms Supported Under Care',
    title: 'Ongoing maintenance and technical support tailored to how your site runs.',
    description:
      'Updates and troubleshooting are tested safely before touching live visitor traffic.',
    options: [
      { name: 'WordPress & WooCommerce', context: 'Staging-first core, theme, and plugin updates, backups, and checkout monitoring.' },
      { name: 'Custom PHP & React Builds', context: 'Dependency maintenance, uptime checks, bug fixes, and hosting coordination.' },
      { name: 'Shopify & Wix Support', context: 'Targeted template adjustments, content changes, and practical platform guidance.' },
    ],
  },
  '/wordpress-speed-optimisation/': {
    eyebrow: 'Performance Engineering Stack',
    title: 'Measured speed optimisation targeting Core Web Vitals and real mobile load.',
    description:
      'Tuning works from hosting and database queries through CSS, JavaScript, and responsive media.',
    options: [
      { name: 'MySQL & Database Hygiene', context: 'Cleaning autoloaded options, indexing WooCommerce tables, and reducing slow queries.' },
      { name: 'HTML5, CSS3 & JS Delivery', context: 'Trimming blocking assets, reducing script overhead, and preventing layout shifts.' },
      { name: 'Caching, CDN & Modern Images', context: 'Page/object caching, AVIF/WebP responsive sizing, and font self-hosting.' },
    ],
  },
  '/services/search-engine-optimisation/': {
    eyebrow: 'SEO Across Web Platforms',
    title: 'Technical and on-page SEO aligned with CMS and JavaScript frameworks.',
    description:
      'Crawlability, semantic markup, and clean redirects are implemented directly in code.',
    options: [
      { name: 'WordPress & WooCommerce SEO', context: 'Archive hygiene, product schema, XML sitemaps, and clean permalink structures.' },
      { name: 'React & Next.js Prerendering', context: 'Ensuring server-rendered or prerendered HTML, canonical tags, and fast hydration.' },
      { name: 'Shopify & Wix Technical Hygiene', context: 'Metadata audits, heading hierarchy, internal links, and 301 redirect maps.' },
    ],
  },
  '/services/ai-search-optimisation/': {
    eyebrow: 'AI Search Readiness Stack',
    title: 'Structured content and machine-readable signals across modern web platforms.',
    description:
      'Schema, clean HTML semantics, and factual hierarchy help both search engines and AI systems interpret pages accurately.',
    options: [
      { name: 'Schema.org JSON-LD', context: 'Verified Service, FAQPage, BreadcrumbList, Organization, and Article graphs.' },
      { name: 'Semantic HTML5 & Prerendering', context: 'Consistent H1–H3 structure and complete readable HTML at initial load.' },
      { name: 'Crawl & Feed Files', context: 'Aligned sitemap.xml, robots.txt, RSS feeds, and plain-text documentation endpoints.' },
    ],
  },
  '/services/mobile-app-development/': {
    eyebrow: 'Mobile & Cross-Platform Options',
    title: 'Web-first mobile experiences and cross-platform builds scoped to need.',
    description:
      'We evaluate whether a responsive web app, PWA, or cross-platform build fits budget and maintenance best.',
    options: [
      { name: 'Progressive Web Apps (React)', context: 'Installable, fast mobile experiences built from a single responsive web codebase.' },
      { name: 'Shared Node.js / REST APIs', context: 'Unified backend endpoints serving websites, customer portals, and mobile views.' },
      { name: 'Cross-Platform Evaluation', context: 'Scoping native or cross-platform requirements transparently before development begins.' },
    ],
  },
  '/services/branding-brand-identity/': {
    eyebrow: 'Design System Implementation',
    title: 'Visual identities delivered as reusable tokens across web and app stacks.',
    description:
      'Colour palettes, typography, and component rules transfer cleanly into production code.',
    options: [
      { name: 'CSS3 & Tailwind Tokens', context: 'WCAG 2.2 AA colour contrast scales, spacing grids, and responsive type variables.' },
      { name: 'WordPress Block Systems', context: 'theme.json styling presets and reusable patterns matching brand guidelines.' },
      { name: 'React Component Libraries', context: 'Consistent buttons, cards, forms, and navigation patterns across web applications.' },
    ],
  },
  '/services/digital-marketing-online-growth/': {
    eyebrow: 'Conversion & Growth Stack',
    title: 'Landing pages, tracking hygiene, and enquiry flows aligned to your platform.',
    description:
      'Changes integrate cleanly without bloating page speed or breaking consent rules.',
    options: [
      { name: 'WordPress, Shopify & Wix Landing Pages', context: 'Structured campaign pages with clear hierarchy and fast mobile rendering.' },
      { name: 'Booking & Email Flows', context: 'Connecting enquiry journeys cleanly to scheduling tools and CRM pipelines.' },
      { name: 'UK GDPR & PECR-Safe Analytics', context: 'Honest measurement setup respecting visitor privacy and consent boundaries.' },
    ],
  },
  '/industries/healthcare-solutions/': {
    eyebrow: 'Healthcare Web Technologies',
    title: 'Accessible clinic websites and booking workflows scoped with data care.',
    description:
      'Technology choices focus on clarity for patients, appointment ease, and strict privacy boundaries.',
    options: [
      { name: 'Accessible WordPress & React Sites', context: 'Clear treatment guides, WCAG 2.2 AA readability, and mobile-first navigation.' },
      { name: 'Booking & Reminder Integrations', context: 'Connecting clinic scheduling tools, availability calendars, and enquiry routing.' },
      { name: 'Custom Portals & API Integration', context: 'Scoped web applications keeping clinical records within approved specialist systems.' },
    ],
  },
};
