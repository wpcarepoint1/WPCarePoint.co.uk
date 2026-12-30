import {
  BRAND_INFO,
  CORE_SERVICE_TRACKS,
  WORKING_PROCESS_STEPS,
  type CoreServiceTrack,
  type FaqEntry,
  type ProcessStep,
} from './homepageData';

export interface SupportingExpertiseItem {
  index: string;
  title: string;
  category: string;
  summary: string;
  href?: string;
  ctaLabel?: string;
}

export interface ServicesHubPrinciple {
  index: string;
  title: string;
  summary: string;
  standard: string;
}

export type ServiceHubCategoryId =
  | 'wordpress'
  | 'business-solutions'
  | 'security-care'
  | 'industries';

export interface ServiceHubCategoryCard {
  id: string;
  title: string;
  summary: string;
  href: string;
  routePath: string;
  ctaLabel: string;
  badge?: string;
}

export interface ServiceHubCategoryGroup {
  id: ServiceHubCategoryId;
  index: string;
  title: string;
  subtitle: string;
  description: string;
  items: ServiceHubCategoryCard[];
}

export function findServiceCategoryByPath(
  rawPath: string
): ServiceHubCategoryGroup | undefined {
  const clean = rawPath.split('#')[0].split('?')[0].replace(/\/+$/, '') + '/';
  const normalized = clean === '//' ? '/' : clean.toLowerCase();
  return SERVICES_HUB_CATEGORY_GROUPS.find((group) =>
    group.items.some((item) => item.routePath.toLowerCase() === normalized)
  );
}

export const SERVICES_HUB_CATEGORY_GROUPS: ServiceHubCategoryGroup[] = [
  {
    id: 'wordpress',
    index: '01.',
    title: 'WordPress',
    subtitle: 'Design, Redesign, WooCommerce & Brand',
    description:
      'Custom WordPress block themes, React/Next.js builds, WooCommerce stores, bespoke customisation, and growth-focused web UI.',
    items: [
      {
        id: 'website-development',
        title: 'Website Design & Development',
        summary: 'Custom WordPress block themes, React, and Next.js websites built for fast mobile load and WCAG 2.2 AA clarity.',
        href: '/services/website-development/',
        routePath: '/services/website-development/',
        ctaLabel: 'Explore Web Development',
        badge: 'Core',
      },
      {
        id: 'website-redesign',
        title: 'Website Redesign',
        summary: 'Structured visual and UX refreshes for ageing sites with single-hop 301 redirect protection and staging QA.',
        href: '/services/website-development/#redesign-improvement',
        routePath: '/services/website-development/',
        ctaLabel: 'Plan a Redesign',
      },
      {
        id: 'ecommerce-development',
        title: 'WooCommerce Development',
        summary: 'High-performance UK online stores with HPOS order storage, GBP/VAT rules, courier zones, and Stripe SCA.',
        href: '/services/ecommerce-development/',
        routePath: '/services/ecommerce-development/',
        ctaLabel: 'Explore WooCommerce',
        badge: 'Core',
      },
      {
        id: 'custom-web-solutions-integrations',
        title: 'WordPress Customisation & Integrations',
        summary: 'Bespoke Gutenberg blocks, theme engineering, custom post workflows, and signed REST/webhook API bridges.',
        href: '/services/custom-web-solutions-integrations/',
        routePath: '/services/custom-web-solutions-integrations/',
        ctaLabel: 'Explore Customisation',
      },
      {
        id: 'branding-brand-identity',
        title: 'Branding & Brand Identity',
        summary: 'Accessible WCAG 2.2 AA colour systems, fluid type scales, and consistent digital UI token libraries.',
        href: '/services/branding-brand-identity/',
        routePath: '/services/branding-brand-identity/',
        ctaLabel: 'Explore Brand Identity',
      },
      {
        id: 'digital-marketing-online-growth',
        title: 'Digital Marketing & Online Growth',
        summary: 'Conversion landing pages, technical SEO alignment, and privacy-safe PECR analytics foundations.',
        href: '/services/digital-marketing-online-growth/',
        routePath: '/services/digital-marketing-online-growth/',
        ctaLabel: 'Explore Growth Pages',
      },
    ],
  },
  {
    id: 'business-solutions',
    index: '02.',
    title: 'Business Solutions',
    subtitle: 'AI, Automation, Software, Booking & ERP',
    description:
      'Custom software portals, vendor-neutral ERP scoping, scheduling systems, grounded AI chatbots, and GDPR-safe workflow automation.',
    items: [
      {
        id: 'ai-chatbot-development',
        title: 'AI Chatbot Development',
        summary: 'Knowledge-grounded website assistants, lead qualification, CRM capture, disclosure notices, and human handover.',
        href: '/services/ai-chatbot-development/',
        routePath: '/services/ai-chatbot-development/',
        ctaLabel: 'Explore AI Chatbots',
        badge: 'New',
      },
      {
        id: 'ai-business-automation',
        title: 'Business Automation',
        summary: 'Deterministic CRM pipelines, Stripe/Xero webhooks, and AI summaries with mandatory human sign-off.',
        href: '/services/ai-business-automation/',
        routePath: '/services/ai-business-automation/',
        ctaLabel: 'Explore Automation',
        badge: 'Core',
      },
      {
        id: 'custom-software-development',
        title: 'Custom Software Development',
        summary: 'Standalone client portals, staff admin dashboards, and workflow web apps built in React, Next.js, and TypeScript.',
        href: '/services/custom-software-development/',
        routePath: '/services/custom-software-development/',
        ctaLabel: 'Explore Custom Software',
        badge: 'New',
      },
      {
        id: 'booking-appointment-systems',
        title: 'Booking & Appointment Systems',
        summary: 'Multi-staff scheduling, Google/Outlook calendar sync, automated reminders, GMT/BST handling, and Stripe deposits.',
        href: '/services/booking-appointment-systems/',
        routePath: '/services/booking-appointment-systems/',
        ctaLabel: 'Explore Booking Systems',
        badge: 'New',
      },
      {
        id: 'erp-business-management-systems',
        title: 'ERP & Business Management',
        summary: 'Vendor-neutral scoping for inventory, CRM, HR workflows, reporting dashboards, and third-party API sync.',
        href: '/services/erp-business-management-systems/',
        routePath: '/services/erp-business-management-systems/',
        ctaLabel: 'Explore ERP Systems',
        badge: 'New',
      },
      {
        id: 'ai-powered-website-development',
        title: 'AI-Powered Website Development',
        summary: 'On-site grounded search, interactive scoping helpers, and structured content workflows under UK GDPR guardrails.',
        href: '/services/ai-powered-website-development/',
        routePath: '/services/ai-powered-website-development/',
        ctaLabel: 'Explore AI Websites',
      },
    ],
  },
  {
    id: 'security-care',
    index: '03.',
    title: 'Security & Care',
    subtitle: 'Protection, Maintenance, Speed & SEO',
    description:
      'Proactive website hardening, staging-tested WordPress maintenance, Core Web Vitals speed tuning, technical SEO, and one-off repairs.',
    items: [
      {
        id: 'cybersecurity-website-protection',
        title: 'Website Security',
        summary: 'Security audits, WordPress hardening, malware cleanup, firewall configuration, monitoring, and tested recovery.',
        href: '/services/cybersecurity-website-protection/',
        routePath: '/services/cybersecurity-website-protection/',
        ctaLabel: 'Explore Website Security',
        badge: 'New',
      },
      {
        id: 'website-care-support',
        title: 'WordPress Maintenance',
        summary: 'Ongoing Care Plans with staging-tested updates, encrypted off-site backups, uptime checks, and direct UK support.',
        href: '/services/website-care-support/',
        routePath: '/services/website-care-support/',
        ctaLabel: 'Explore Care Plans',
        badge: 'Core',
      },
      {
        id: 'wordpress-speed-optimisation',
        title: 'Speed & Performance',
        summary: 'Core Web Vitals tuning across TTFB, render-blocking scripts, responsive AVIF/WebP images, and SQL autoloads.',
        href: '/wordpress-speed-optimisation/',
        routePath: '/wordpress-speed-optimisation/',
        ctaLabel: 'Explore Speed Tuning',
      },
      {
        id: 'one-off-fixes',
        title: 'Technical Support & Quick Fixes',
        summary: 'Standalone repairs for plugin clashes, fatal PHP errors, broken updates, SSL issues, and urgent incidents.',
        href: '/services/website-care-support/#one-off-fixes',
        routePath: '/services/website-care-support/',
        ctaLabel: 'View Quick Fixes',
      },
      {
        id: 'search-engine-optimisation',
        title: 'Technical SEO',
        summary: 'Crawl hygiene, semantic heading structure, single-hop 301 redirect maps, internal links, and SXO clarity.',
        href: '/services/search-engine-optimisation/',
        routePath: '/services/search-engine-optimisation/',
        ctaLabel: 'Explore Technical SEO',
      },
      {
        id: 'ai-search-optimisation',
        title: 'SEO & AI Search Optimisation',
        summary: 'Validated Schema.org JSON-LD, entity clarity, AIO/GEO structure, and honest organic visibility without gimmicks.',
        href: '/services/ai-search-optimisation/',
        routePath: '/services/ai-search-optimisation/',
        ctaLabel: 'Explore AI Search SEO',
        badge: 'Core',
      },
    ],
  },
  {
    id: 'industries',
    index: '04.',
    title: 'Industries',
    subtitle: 'Healthcare, Mobile Apps & Agency Partners',
    description:
      'Tailored web and software solutions for UK clinics, cross-platform mobile companions, and confidential white-label agency delivery.',
    items: [
      {
        id: 'healthcare-solutions',
        title: 'Healthcare Solutions',
        summary: 'Accessible clinic websites, practitioner directories, appointment flows, and privacy-conscious patient portals.',
        href: '/industries/healthcare-solutions/',
        routePath: '/industries/healthcare-solutions/',
        ctaLabel: 'Explore Healthcare',
        badge: 'New',
      },
      {
        id: 'mobile-app-development',
        title: 'Mobile App Solutions',
        summary: 'Cross-platform mobile apps, installable PWAs, booking companions, and API-connected customer account interfaces.',
        href: '/services/mobile-app-development/',
        routePath: '/services/mobile-app-development/',
        ctaLabel: 'Explore Mobile Apps',
        badge: 'New',
      },
      {
        id: 'white-label-wordpress-support-uk',
        title: 'White-Label Agency Support',
        summary: 'Confidential NDA WordPress builds, WooCommerce care, and technical maintenance strictly for UK digital agencies.',
        href: '/white-label-wordpress-support-uk/',
        routePath: '/white-label-wordpress-support-uk/',
        ctaLabel: 'Explore Partner Support',
      },
    ],
  },
];

export const SERVICES_HUB_DATA = {
  routePath: '/services/',
  canonicalUrl: 'https://wpcarepoint.co.uk/services/',
  metaTitle: 'WordPress, Software & Digital Services UK | WPCarePoint',
  metaDescription:
    'Explore 18 UK services across websites, WooCommerce, ERP, custom software, booking, AI chatbots, security, mobile apps and healthcare solutions.',
  eyebrow: 'Services Hub · WPCarePoint UK',
  headline: 'WordPress, software, security & digital business solutions.',
  description:
    'Organised into four clear categories—WordPress, Business Solutions, Security & Care, and Industries—so you can discover the right service and scope directly with UK engineers.',
  heroImageUrl: '/src/assets/images/hero_wp_studio_1795994143557.jpg',
  heroImageAlt:
    'WPCarePoint Surrey workspace showing agency web UI design and clean code editor side by side',
  heroImageCaption: 'Four clear categories · 18 dedicated UK service & industry pages',
  standards: [
    { label: 'WordPress', value: 'Sites · Redesign · WooCommerce' },
    { label: 'Business Solutions', value: 'AI · Software · Booking · ERP' },
    { label: 'Security & Care', value: 'Protection · Speed · Support' },
    { label: 'Industries', value: 'Healthcare · Mobile · Partners' },
  ],
  overview: {
    id: 'service-overview',
    eyebrow: 'Unified Technical Delivery',
    title: 'Clear architecture from initial build through ongoing care and search.',
    paragraphs: [
      'WPCarePoint brings custom WordPress and React builds, WooCommerce stores, business systems, Website Care Plans, Technical SEO, and industry solutions into one UK engineering team—with 100% client code ownership.',
    ],
  },
  coreTracksSection: {
    id: 'core-services',
    eyebrow: 'Four Service Categories',
    title: 'Browse all WPCarePoint services by category.',
    description: 'Filter by category, search deliverables, or jump directly to any dedicated UK specification page.',
    tracks: CORE_SERVICE_TRACKS as CoreServiceTrack[],
  },
  supportingExpertiseSection: {
    id: 'supporting-expertise',
    eyebrow: 'Full Service Directory',
    title: 'Every dedicated UK service, care track, and specialist capability.',
    description: 'All 18 dedicated service and industry pages remain published with canonical URLs and honest scope boundaries.',
    items: [
      {
        index: '01.',
        category: 'Security & Care',
        title: 'Cybersecurity & Website Protection',
        summary: 'Security audits, WordPress hardening, malware cleanup, firewall setup, and recovery planning.',
        href: '/services/cybersecurity-website-protection/',
        ctaLabel: 'Explore Website Security',
      },
      {
        index: '02.',
        category: 'Business Solutions',
        title: 'Booking & Appointment Systems',
        summary: 'Multi-staff scheduling, calendar sync, automated reminders, and optional deposit workflows.',
        href: '/services/booking-appointment-systems/',
        ctaLabel: 'Scope Booking Systems',
      },
      {
        index: '03.',
        category: 'Business Solutions',
        title: 'AI Chatbot Development',
        summary: 'Knowledge-grounded website chatbots, lead qualification, CRM sync, and human handover.',
        href: '/services/ai-chatbot-development/',
        ctaLabel: 'Explore AI Chatbots',
      },
      {
        index: '04.',
        category: 'Business Solutions',
        title: 'Custom Software Development',
        summary: 'Standalone client portals, admin dashboards, and workflow apps in React and TypeScript.',
        href: '/services/custom-software-development/',
        ctaLabel: 'Review Custom Software',
      },
      {
        index: '05.',
        category: 'Business Solutions',
        title: 'ERP & Business Management Systems',
        summary: 'Inventory, CRM, HR workflows, reporting dashboards, and API-connected finance sync.',
        href: '/services/erp-business-management-systems/',
        ctaLabel: 'Explore ERP Systems',
      },
      {
        index: '06.',
        category: 'Industries',
        title: 'Mobile App Development',
        summary: 'Cross-platform mobile apps, booking companions, and API-connected customer interfaces.',
        href: '/services/mobile-app-development/',
        ctaLabel: 'Explore Mobile Apps',
      },
      {
        index: '07.',
        category: 'Industries',
        title: 'Healthcare Website & Software Solutions',
        summary: 'Accessible clinic websites, practitioner directories, booking, and privacy-conscious portals.',
        href: '/industries/healthcare-solutions/',
        ctaLabel: 'Explore Healthcare Solutions',
      },
      {
        index: '08.',
        category: 'Security & Care · Performance',
        title: 'WordPress Speed Optimisation',
        summary: 'Core Web Vitals tuning for TTFB, scripts, WebP media, and SQL autoloads.',
        href: '/wordpress-speed-optimisation/',
        ctaLabel: 'Review WordPress Speed Tuning',
      },
      {
        index: '09.',
        category: 'Security & Care · SEO',
        title: 'Search Engine Optimisation (SEO)',
        summary: 'Crawl hygiene, semantic headings, single-hop 301s, Schema.org, and SXO.',
        href: '/services/search-engine-optimisation/',
        ctaLabel: 'View Technical SEO Scope',
      },
      {
        index: '10.',
        category: 'WordPress · Customisation',
        title: 'Custom Web Solutions & Integrations',
        summary: 'Custom WordPress blocks, React UI, and signed REST/webhook API bridges.',
        href: '/services/custom-web-solutions-integrations/',
        ctaLabel: 'Inspect API & Custom Builds',
      },
      {
        index: '11.',
        category: 'Business Solutions · AI',
        title: 'AI-Powered Website Development',
        summary: 'Grounded AI site search and brief helpers under UK GDPR guardrails.',
        href: '/services/ai-powered-website-development/',
        ctaLabel: 'See On-Site AI Features',
      },
      {
        index: '12.',
        category: 'WordPress · Brand Systems',
        title: 'Branding & Brand Identity',
        summary: 'WCAG 2.2 AA colour tokens, fluid type scales, and consistent web UI.',
        href: '/services/branding-brand-identity/',
        ctaLabel: 'Explore UI & Brand Systems',
      },
      {
        index: '13.',
        category: 'WordPress · Growth',
        title: 'Digital Marketing & Online Growth',
        summary: 'Conversion landing pages, SEO alignment, and PECR-safe analytics.',
        href: '/services/digital-marketing-online-growth/',
        ctaLabel: 'Review Conversion & Growth',
      },
      {
        index: '14.',
        category: 'Security & Care · Rapid Repair',
        title: 'WordPress Bug Fixes & Recovery',
        summary: 'Standalone fixes for plugin clashes, fatal PHP errors, SSL, and malware.',
        href: '/services/website-care-support/#one-off-fixes',
        ctaLabel: 'View One-Off Quick Fixes',
      },
    ] as SupportingExpertiseItem[],
  },
  processSection: {
    id: 'how-we-work',
    eyebrow: 'How We Work',
    title: 'Four structured stages from technical audit to ongoing care.',
    description: 'Every change is tested on staging before touching your live domain.',
    steps: [
      {
        step: '01.',
        title: 'Discovery',
        summary: WORKING_PROCESS_STEPS[0].summary,
        deliverable: WORKING_PROCESS_STEPS[0].deliverable,
      },
      {
        step: '02.',
        title: 'Planning and Staging',
        summary: WORKING_PROCESS_STEPS[1].summary,
        deliverable: WORKING_PROCESS_STEPS[1].deliverable,
      },
      {
        step: '03.',
        title: 'Development and QA',
        summary: WORKING_PROCESS_STEPS[2].summary,
        deliverable: WORKING_PROCESS_STEPS[2].deliverable,
      },
      {
        step: '04.',
        title: 'Launch and Care',
        summary: WORKING_PROCESS_STEPS[3].summary,
        deliverable: WORKING_PROCESS_STEPS[3].deliverable,
      },
    ] as ProcessStep[],
  },
  principlesSection: {
    id: 'why-wpcarepoint',
    eyebrow: 'Why Choose WPCarePoint',
    title: 'Straightforward UK engineering grounded in ownership and clarity.',
    description: 'Maintainable code, written scopes, and direct engineering support.',
    items: [
      {
        index: '01.',
        title: 'Clear Communication',
        summary: 'Direct email scoping with engineers—clear trade-offs, zero sales layers.',
        standard: 'Written Correspondence',
      },
      {
        index: '02.',
        title: 'Practical Stack Choices',
        summary: 'WordPress blocks for publishing, WooCommerce for retail, Next.js for apps.',
        standard: 'Fit-for-Purpose Builds',
      },
      {
        index: '03.',
        title: 'Clean Maintainable Code',
        summary: 'Semantic HTML, lean CSS, minimal plugins—easy for any dev to maintain.',
        standard: 'Zero Template Bloat',
      },
      {
        index: '04.',
        title: '100% Client Ownership',
        summary: 'Domains, hosting, and code stay strictly in your UK company name.',
        standard: 'Business-Owned Assets',
      },
      {
        index: '05.',
        title: 'Transparent Written Scope',
        summary: 'Deliverables, APIs, and limits agreed in writing before work starts.',
        standard: 'Agreed Milestones',
      },
      {
        index: '06.',
        title: 'Responsible Implementation',
        summary: 'WCAG 2.2 AA accessibility, UK GDPR limits, and human AI sign-off built in.',
        standard: 'UK GDPR · WCAG 2.2 AA',
      },
    ] as ServicesHubPrinciple[],
  },
  faqs: [
    {
      id: 'hub-faq-1',
      question: 'Should we choose WordPress or a custom React / Next.js website?',
      answer:
        'Choose WordPress block themes for frequent page publishing; choose React or Next.js for custom portals, tools, or headless frontends.',
    },
    {
      id: 'hub-faq-2',
      question: 'Can we start with a focused fix or speed audit first?',
      answer:
        'Yes. Book WordPress Speed Optimisation or a one-off Quick Fix first, with zero obligation to take a Care Plan.',
    },
    {
      id: 'hub-faq-3',
      question: 'How do you scope projects cleanly?',
      answer:
        'Email your website URL and priorities to wpcarepoint@gmail.com for a clear written proposal.',
    },
    {
      id: 'hub-faq-4',
      question: 'Can WPCarePoint preserve existing Google UK rankings during a redesign?',
      answer:
        'Yes. While no agency can guarantee rankings, we map active URLs, set single-hop 301 redirects, and verify canonicals and Schema before launch.',
    },
    {
      id: 'hub-faq-5',
      question: 'How do you handle AI automation safely for UK businesses?',
      answer:
        'Deterministic APIs run first, personal data stays minimal under UK GDPR, and human approval gates govern client-facing actions.',
    },
  ] as FaqEntry[],
  cta: {
    eyebrow: 'Ready to Scope Your Project?',
    headline: 'Discuss your website, WooCommerce store, or care scope.',
    description: `Email ${BRAND_INFO.email} with your URL and priorities for a direct written reply.`,
    mailtoSubject: 'WPCarePoint Services Enquiry',
    primaryButtonLabel: 'Visit Contact Page',
  },
};
