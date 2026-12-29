export type NavIconName =
  | 'house'
  | 'layers'
  | 'users'
  | 'book-open'
  | 'mail'
  | 'calendar-check'
  | 'globe'
  | 'briefcase'
  | 'shield'
  | 'building-2'
  | 'layout-template'
  | 'refresh-cw'
  | 'shopping-cart'
  | 'sliders-horizontal'
  | 'bot'
  | 'workflow'
  | 'code'
  | 'calendar-days'
  | 'database'
  | 'shield-check'
  | 'wrench'
  | 'gauge'
  | 'life-buoy'
  | 'heart-pulse'
  | 'smartphone'
  | 'handshake';

export interface NavServiceItem {
  label: string;
  description: string;
  href: string;
  routePath?: string;
  serviceSlug?: string;
  icon?: NavIconName;
}

export interface NavServiceGroup {
  id: 'wordpress' | 'business-solutions' | 'security-care' | 'industries';
  title: string;
  tagline: string;
  icon: NavIconName;
  items: NavServiceItem[];
}

export interface CoreServiceTrack {
  id: string;
  index: string;
  title: string;
  subtitle: string;
  description: string;
  deliverables: string[];
  standards: string;
  routePath?: string;
  serviceSlug?: string;
  anchorId: string;
  bestFor?: string;
  problemsSolved?: string;
  ctaLabel?: string;
  bookingTrack?: 'quick-check' | 'project-scoping' | 'architecture-audit';
  bookingService?: string;
}

export interface CarePlanTier {
  id: 'essential' | 'advanced' | 'elite';
  name: string;
  audience: string;
  pricingLabel: string;
  summary: string;
  highlights: string[];
  highlighted?: boolean;
}

export interface WhyChoosePoint {
  index: string;
  title: string;
  description: string;
  standard: string;
}

export interface ProcessStep {
  step: string;
  title: string;
  summary: string;
  deliverable: string;
}

export interface PortfolioShowcaseItem {
  id: string;
  eyebrow: string;
  scope: string;
  title: string;
  summary: string;
  serviceTracks: string[];
  externalLabel: string;
  externalUrl: string;
  imageUrl: string;
  imageAlt: string;
}

export interface FaqEntry {
  id: string;
  question: string;
  answer: string;
  linkLabel?: string;
  linkHref?: string;
}

export const FIVERR_PROOF_LINKS = {
  profileUrl: 'https://www.fiverr.com/hdhiren',
  portfolioUrl: 'https://www.fiverr.com/users/hdhiren/portfolio',
  handle: 'fiverr.com/hdhiren',
} as const;

export const BRAND_INFO = {
  name: 'WPCarePoint',
  positioning: 'UK Digital Engineering · WordPress · eCommerce · AI',
  heroHeadline: 'Websites, WooCommerce & AI engineered for UK businesses.',
  tagline: 'Building, improving and supporting digital businesses.',
  email: 'wpcarepoint@gmail.com',
  address: 'Robert Denholm House, Bletchingley Road, Nutfield RH1 4HW, United Kingdom',
  channelNote: 'Direct written scoping by email—zero sales queues.',
  heroImageUrl: '/src/assets/images/hero_wp_studio_1795994143557.jpg',
  heroImageAlt:
    'WPCarePoint studio laptop displaying a live coastal teal agency web design alongside clean frontend code',
  architectureImageUrl: '/src/assets/images/wp_architecture_ui_1795994147316.jpg',
  architectureImageAlt:
    'Desktop and mobile mockups of a responsive UK business website engineered in WPCarePoint coastal teal palette',
  portfolioImageUrl: '/src/assets/images/ecommerce_checkout_studio_1795994146946.jpg',
  portfolioImageAlt:
    'Laptop and tablet showing a modern WooCommerce storefront catalogue and GBP basket checkout interface',
} as const;

export const NAV_ITEMS: Array<{
  label: string;
  href: string;
  routePath?: string;
  hasDropdown?: boolean;
  icon: NavIconName;
}> = [
  { label: 'Home', href: '/', routePath: '/', icon: 'house' },
  {
    label: 'Services',
    href: '/services/',
    routePath: '/services/',
    hasDropdown: true,
    icon: 'layers',
  },
  { label: 'About', href: '/about/', routePath: '/about/', icon: 'users' },
  { label: 'Blog', href: '/blog/', routePath: '/blog/', icon: 'book-open' },
  { label: 'Contact', href: '/contact/', routePath: '/contact/', icon: 'mail' },
];

export const NAV_SERVICE_DROPDOWN: NavServiceItem[] = [
  {
    label: 'Website Design & Development',
    description: 'Custom WordPress blocks, React & Next.js builds.',
    href: '/services/website-development/',
    routePath: '/services/website-development/',
    serviceSlug: 'website-development',
  },
  {
    label: 'WordPress Speed Optimisation',
    description: 'Core Web Vitals tuning, caching & SQL hygiene.',
    href: '/wordpress-speed-optimisation/',
    routePath: '/wordpress-speed-optimisation/',
  },
  {
    label: 'eCommerce Development',
    description: 'WooCommerce HPOS, GBP/VAT & Stripe SCA.',
    href: '/services/ecommerce-development/',
    routePath: '/services/ecommerce-development/',
    serviceSlug: 'ecommerce-development',
  },
  {
    label: 'AI & Business Automation',
    description: 'UK GDPR CRM workflows, APIs & human review.',
    href: '/services/ai-business-automation/',
    routePath: '/services/ai-business-automation/',
    serviceSlug: 'ai-business-automation',
  },
  {
    label: 'Website Care & Technical Support',
    description: 'Staging updates, off-site backups & Quick Fixes.',
    href: '/services/website-care-support/',
    routePath: '/services/website-care-support/',
    serviceSlug: 'website-care-support',
  },
  {
    label: 'SEO & AI Search Optimisation',
    description: 'Technical SEO, Schema.org & AIO / GEO clarity.',
    href: '/services/ai-search-optimisation/',
    routePath: '/services/ai-search-optimisation/',
    serviceSlug: 'ai-search-optimisation',
  },
  {
    label: 'White-Label Agency Support',
    description: 'Confidential WordPress builds, care & WooCommerce for UK agencies.',
    href: '/white-label-wordpress-support-uk/',
    routePath: '/white-label-wordpress-support-uk/',
  },
];

export const NAV_SERVICE_GROUPS: NavServiceGroup[] = [
  {
    id: 'wordpress',
    title: 'WordPress',
    tagline: 'Builds, redesigns & WooCommerce',
    icon: 'globe',
    items: [
      {
        label: 'Website Design & Development',
        description: 'Custom WordPress, React & Next.js sites.',
        href: '/services/website-development/',
        routePath: '/services/website-development/',
        serviceSlug: 'website-development',
        icon: 'layout-template',
      },
      {
        label: 'Website Redesign',
        description: 'Modern UI refreshes with 301 safety.',
        href: '/services/website-development/#redesign-improvement',
        routePath: '/services/website-development/',
        serviceSlug: 'website-development',
        icon: 'refresh-cw',
      },
      {
        label: 'WooCommerce Development',
        description: 'Fast UK stores, VAT & Stripe SCA.',
        href: '/services/ecommerce-development/',
        routePath: '/services/ecommerce-development/',
        serviceSlug: 'ecommerce-development',
        icon: 'shopping-cart',
      },
      {
        label: 'WordPress Customisation',
        description: 'Custom blocks, themes & API bridges.',
        href: '/services/custom-web-solutions-integrations/',
        routePath: '/services/custom-web-solutions-integrations/',
        serviceSlug: 'custom-web-solutions-integrations',
        icon: 'sliders-horizontal',
      },
    ],
  },
  {
    id: 'business-solutions',
    title: 'Business Solutions',
    tagline: 'Software, booking & AI systems',
    icon: 'briefcase',
    items: [
      {
        label: 'AI Chatbot Development',
        description: 'Grounded Q&A & human handover.',
        href: '/services/ai-chatbot-development/',
        routePath: '/services/ai-chatbot-development/',
        serviceSlug: 'ai-chatbot-development',
        icon: 'bot',
      },
      {
        label: 'Business Automation',
        description: 'CRM syncs & API workflows.',
        href: '/services/ai-business-automation/',
        routePath: '/services/ai-business-automation/',
        serviceSlug: 'ai-business-automation',
        icon: 'workflow',
      },
      {
        label: 'Custom Software Development',
        description: 'Client portals & admin dashboards.',
        href: '/services/custom-software-development/',
        routePath: '/services/custom-software-development/',
        serviceSlug: 'custom-software-development',
        icon: 'code',
      },
      {
        label: 'Booking & Appointment Systems',
        description: 'Scheduling, sync & reminders.',
        href: '/services/booking-appointment-systems/',
        routePath: '/services/booking-appointment-systems/',
        serviceSlug: 'booking-appointment-systems',
        icon: 'calendar-days',
      },
      {
        label: 'ERP & Business Management',
        description: 'Inventory, CRM, HR & reporting.',
        href: '/services/erp-business-management-systems/',
        routePath: '/services/erp-business-management-systems/',
        serviceSlug: 'erp-business-management-systems',
        icon: 'database',
      },
    ],
  },
  {
    id: 'security-care',
    title: 'Security & Care',
    tagline: 'Protection, speed & support',
    icon: 'shield',
    items: [
      {
        label: 'Website Security',
        description: 'Hardening, audits & malware recovery.',
        href: '/services/cybersecurity-website-protection/',
        routePath: '/services/cybersecurity-website-protection/',
        serviceSlug: 'cybersecurity-website-protection',
        icon: 'shield-check',
      },
      {
        label: 'WordPress Maintenance',
        description: 'Staging updates & off-site backups.',
        href: '/services/website-care-support/',
        routePath: '/services/website-care-support/',
        serviceSlug: 'website-care-support',
        icon: 'wrench',
      },
      {
        label: 'Speed & Performance',
        description: 'Core Web Vitals & SQL tuning.',
        href: '/wordpress-speed-optimisation/',
        routePath: '/wordpress-speed-optimisation/',
        icon: 'gauge',
      },
      {
        label: 'Technical Support',
        description: 'One-off fixes & error repairs.',
        href: '/services/website-care-support/#one-off-fixes',
        routePath: '/services/website-care-support/',
        serviceSlug: 'website-care-support',
        icon: 'life-buoy',
      },
    ],
  },
  {
    id: 'industries',
    title: 'Industries',
    tagline: 'Sector focus & mobile apps',
    icon: 'building-2',
    items: [
      {
        label: 'Healthcare Solutions',
        description: 'Clinic sites, booking & portals.',
        href: '/industries/healthcare-solutions/',
        routePath: '/industries/healthcare-solutions/',
        serviceSlug: 'healthcare-solutions',
        icon: 'heart-pulse',
      },
      {
        label: 'Mobile App Solutions',
        description: 'Cross-platform customer & booking apps.',
        href: '/services/mobile-app-development/',
        routePath: '/services/mobile-app-development/',
        serviceSlug: 'mobile-app-development',
        icon: 'smartphone',
      },
    ],
  },
];

export const HERO_COMMITMENTS = [
  { label: 'Specialism', value: 'WordPress · WooCommerce · Next.js' },
  { label: 'Performance', value: 'Core Web Vitals · WCAG 2.2 AA' },
  { label: 'Ownership', value: '100% Client-Owned Code' },
  { label: 'Scoping', value: 'Written Reply by Email' },
];

export const CORE_SERVICE_TRACKS: CoreServiceTrack[] = [
  {
    id: 'website-development',
    index: '01.',
    title: 'Website Design & Development',
    subtitle: 'WordPress · React · Next.js',
    description:
      'Custom block themes and React/Next.js builds with zero page-builder bloat.',
    deliverables: [
      'Custom WordPress block themes',
      'React, Next.js & TypeScript apps',
      'WCAG 2.2 AA mobile layouts',
      'Single-hop 301 redirects',
    ],
    standards: 'WordPress Blocks · Next.js · TypeScript',
    routePath: '/services/website-development/',
    serviceSlug: 'website-development',
    anchorId: 'website-development',
    bestFor: 'UK firms replacing dated sites.',
    problemsSolved: 'Slow builders and fragile plugins.',
    ctaLabel: 'Explore Web Development',
    bookingTrack: 'project-scoping',
    bookingService: 'Website Design & Development',
  },
  {
    id: 'ecommerce-development',
    index: '02.',
    title: 'eCommerce Development',
    subtitle: 'WooCommerce HPOS · Stripe UK SCA',
    description:
      'Fast UK stores built for mobile checkout, UK VAT, and Royal Mail or DPD.',
    deliverables: [
      'WooCommerce HPOS storefronts',
      'GBP, UK VAT & courier zones',
      'Stripe UK, Apple Pay & SCA',
      'Product & Offer Schema.org',
    ],
    standards: 'WooCommerce HPOS · GBP/VAT · Stripe SCA',
    routePath: '/services/ecommerce-development/',
    serviceSlug: 'ecommerce-development',
    anchorId: 'ecommerce-development',
    bestFor: 'UK WooCommerce retailers.',
    problemsSolved: 'Slow baskets and VAT errors.',
    ctaLabel: 'Explore eCommerce',
    bookingTrack: 'project-scoping',
    bookingService: 'WooCommerce Development',
  },
  {
    id: 'ai-automation',
    index: '03.',
    title: 'AI & Business Automation',
    subtitle: 'APIs · CRM Workflows · Human Oversight',
    description:
      'GDPR-safe API pipelines connecting your site, CRM, and billing with staff review.',
    deliverables: [
      'HubSpot CRM lead routing',
      'Xero & Stripe webhook syncs',
      'AI summaries for staff review',
      'Isolated keys & error alerts',
    ],
    standards: 'API Pipelines · UK GDPR · Human Review',
    routePath: '/services/ai-business-automation/',
    serviceSlug: 'ai-business-automation',
    anchorId: 'ai-automation',
    bestFor: 'Teams automating leads and quotes.',
    problemsSolved: 'Manual handoffs and tool silos.',
    ctaLabel: 'Explore AI Automation',
    bookingTrack: 'architecture-audit',
    bookingService: 'AI & Business Automation',
  },
  {
    id: 'website-care',
    index: '04.',
    title: 'Website Care & Technical Support',
    subtitle: 'Staging Updates · Backups · Quick Fix',
    description:
      'Staging-tested updates, off-site backups, monthly care, and one-off repairs.',
    deliverables: [
      'Staging-tested core updates',
      'Encrypted off-site backups',
      'Uptime & malware monitoring',
      'One-off fixes, no contract',
    ],
    standards: 'Staging First · Off-Site Backups · No Lock-In',
    routePath: '/services/website-care-support/',
    serviceSlug: 'website-care-support',
    anchorId: 'website-care',
    bestFor: 'Owners needing stable uptime.',
    problemsSolved: 'Broken updates and weak backups.',
    ctaLabel: 'Explore Care & Support',
    bookingTrack: 'quick-check',
    bookingService: 'Website Care & Technical Support',
  },
  {
    id: 'seo-ai-search',
    index: '05.',
    title: 'SEO & AI Search Optimisation',
    subtitle: 'Technical SEO · Speed · GEO & AIO',
    description:
      'Crawl hygiene, Core Web Vitals tuning, and Schema.org clarity without gimmicks.',
    deliverables: [
      'Crawl, canonical & 301 audits',
      'Core Web Vitals speed tuning',
      'Validated JSON-LD & AIO/GEO',
      'Zero ranking guarantees',
    ],
    standards: 'Technical SEO · Core Web Vitals · AIO/GEO',
    routePath: '/services/ai-search-optimisation/',
    serviceSlug: 'ai-search-optimisation',
    anchorId: 'seo-ai-search',
    bestFor: 'Sites targeting CWV and clarity.',
    problemsSolved: 'Slow pages and crawl gaps.',
    ctaLabel: 'Explore SEO & AI Search',
    bookingTrack: 'architecture-audit',
    bookingService: 'SEO & AI Search Optimisation',
  },
];

export const CARE_PLAN_TIERS: CarePlanTier[] = [
  {
    id: 'essential',
    name: 'Essential Care',
    audience: 'Small UK business sites',
    pricingLabel: 'Enquire for Pricing',
    summary: 'Backups, hardening, and staging-tested updates.',
    highlights: [
      'Encrypted off-site backups',
      'Staging-tested core updates',
      'Uptime & security checks',
      'Direct email support',
    ],
  },
  {
    id: 'advanced',
    name: 'Advanced Care',
    audience: 'Growing lead-gen sites',
    pricingLabel: 'Enquire for Pricing',
    highlighted: true,
    summary: 'Speed checks, priority triage, and monthly dev time.',
    highlights: [
      'Frequent backups & staging QA',
      'Core Web Vitals monitoring',
      'Priority malware remediation',
      'Monthly UI & content hours',
    ],
  },
  {
    id: 'elite',
    name: 'Elite Care',
    audience: 'WooCommerce & live platforms',
    pricingLabel: 'Enquire for Pricing',
    summary: 'Order DB snapshots and routine checkout testing.',
    highlights: [
      'Frequent order DB snapshots',
      'Basket & gateway staging QA',
      'Monthly engineering hours',
      'Tailored written scope',
    ],
  },
];

export const WHY_CHOOSE_POINTS: WhyChoosePoint[] = [
  {
    index: '01.',
    title: '100% Client Ownership',
    description: 'Domains, hosting, and code stay strictly in your name.',
    standard: 'Zero Lock-In',
  },
  {
    index: '02.',
    title: 'Clean, Lean Code',
    description: 'Custom blocks and TypeScript built for fast mobile load.',
    standard: 'No Bloat',
  },
  {
    index: '03.',
    title: 'UK Standards Built In',
    description: 'British English, WCAG 2.2 AA, and UK GDPR by default.',
    standard: 'AA · UK GDPR',
  },
  {
    index: '04.',
    title: 'Direct Senior Scoping',
    description: 'Written plans and staging links straight from engineers.',
    standard: 'Email First',
  },
];

export const WORKING_PROCESS_STEPS: ProcessStep[] = [
  {
    step: '01.',
    title: 'Discovery & Audit',
    summary: 'Audit goals, URLs, hosting, and stack before writing code.',
    deliverable: 'Written scope',
  },
  {
    step: '02.',
    title: 'Staging Build',
    summary: 'Build pages, stores, or APIs on an isolated staging link.',
    deliverable: 'Staging preview',
  },
  {
    step: '03.',
    title: 'QA & Launch',
    summary: 'Check mobile layout, contrast, SSL, and 301s pre-launch.',
    deliverable: 'Verified release',
  },
  {
    step: '04.',
    title: 'Care & Growth',
    summary: 'Run solo or add Care Plans, speed tuning, and SEO.',
    deliverable: 'Optional care',
  },
];

export const FIVERR_PORTFOLIO_SHOWCASE: PortfolioShowcaseItem = {
  id: 'fiverr-official-portfolio',
  eyebrow: 'Official Portfolio · @hdhiren on Fiverr',
  scope: 'WordPress · WooCommerce · Speed & Care',
  title: 'Delivered WordPress & WooCommerce work.',
  summary:
    'Browse real builds, redesigns, speed tuning, and fixes directly on Fiverr.',
  serviceTracks: [
    'Custom WordPress builds',
    'Responsive redesigns',
    'WooCommerce fixes & setup',
    'Speed troubleshooting',
  ],
  externalLabel: 'View Official Fiverr Portfolio',
  externalUrl: FIVERR_PROOF_LINKS.portfolioUrl,
  imageUrl: BRAND_INFO.portfolioImageUrl,
  imageAlt: BRAND_INFO.portfolioImageAlt,
};

export const HOMEPAGE_FAQS: FaqEntry[] = [
  {
    id: 'faq-platforms',
    question: 'Do you build with both WordPress and React / Next.js?',
    answer:
      'Yes—custom WordPress block themes for content teams and React/Next.js builds for bespoke web apps.',
    linkLabel: 'View Web Development service',
    linkHref: '/services/website-development/',
  },
  {
    id: 'faq-care-pricing',
    question: 'Why do Website Care Plans show "Enquire for Pricing"?',
    answer:
      'Backup frequency and staging QA differ sharply by site size, so written scoping matches cost strictly to need.',
    linkLabel: 'Compare Website Care Plans',
    linkHref: '/services/website-care-support/',
  },
  {
    id: 'faq-quick-fix',
    question: 'Can we book a one-off WordPress fix without a monthly Care Plan?',
    answer:
      'Yes—Quick Fixes resolve plugin conflicts, PHP errors, and security incidents with no ongoing tie-in.',
    linkLabel: 'Book a 15-minute triage slot',
    linkHref: '/book-appointment/?track=quick-check&service=Website+Care+%26+Technical+Support',
  },
  {
    id: 'faq-speed-seo',
    question: 'How do WordPress Speed and SEO & AI Search work together?',
    answer:
      'Core Web Vitals tuning pairs directly with clean crawl structure, single-hop 301s, and validated Schema.org.',
    linkLabel: 'Explore WordPress Speed Optimisation',
    linkHref: '/wordpress-speed-optimisation/',
  },
  {
    id: 'faq-contact',
    question: 'How do we start a consultation with WPCarePoint?',
    answer:
      'Email wpcarepoint@gmail.com with your URL or book a free UK scoping slot online—zero obligation.',
    linkLabel: 'Book an appointment online',
    linkHref: '/book-appointment/',
  },
];
