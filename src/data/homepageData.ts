export interface NavServiceItem {
  label: string;
  description: string;
  href: string;
  routePath?: string;
  serviceSlug?: string;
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
  email: 'contact@wpcarepoint.co.uk',
  address: 'Robert Denholm House, Bletchingley Road, Nutfield RH1 4HW, United Kingdom',
  channelNote: 'Direct written scoping by email—no call centres or sales layers.',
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
}> = [
  { label: 'Home', href: '/', routePath: '/' },
  { label: 'Services', href: '/services/', routePath: '/services/', hasDropdown: true },
  { label: 'Care Plans', href: '#website-care' },
  { label: 'Process', href: '#our-process' },
  { label: 'About', href: '/about/', routePath: '/about/' },
  { label: 'Blog', href: '/blog/', routePath: '/blog/' },
  { label: 'FAQ', href: '#faq' },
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

export const HERO_COMMITMENTS = [
  { label: 'Core Specialism', value: 'WordPress · WooCommerce · Next.js' },
  { label: 'Speed & Standards', value: 'Core Web Vitals · WCAG 2.2 AA' },
  { label: 'Asset Ownership', value: '100% Client-Owned Code' },
  { label: 'Consultations', value: 'Direct Email Scoping' },
];

export const CORE_SERVICE_TRACKS: CoreServiceTrack[] = [
  {
    id: 'website-development',
    index: '01.',
    title: 'Website Design & Development',
    subtitle: 'WordPress · React · Next.js',
    description:
      'Custom WordPress block themes and React or Next.js platforms built lean without page-builder bloat.',
    deliverables: [
      'Lean custom WordPress block themes',
      'React, Next.js & TypeScript web portals',
      'WCAG 2.2 AA responsive mobile layouts',
      'Single-hop 301 redirect governance',
    ],
    standards: 'WordPress Blocks · Next.js · TypeScript',
    routePath: '/services/website-development/',
    serviceSlug: 'website-development',
    anchorId: 'website-development',
  },
  {
    id: 'ecommerce-development',
    index: '02.',
    title: 'eCommerce Development',
    subtitle: 'WooCommerce HPOS · Stripe UK SCA',
    description:
      'UK online stores built for fast mobile checkouts, VAT accuracy, and Royal Mail or DPD shipping.',
    deliverables: [
      'WooCommerce HPOS & custom retail storefronts',
      'GBP (£), UK VAT & Royal Mail / DPD zones',
      'Stripe UK, Apple Pay & 3D Secure (SCA)',
      'Structured Product & Offer Schema.org data',
    ],
    standards: 'WooCommerce HPOS · GBP/VAT · Stripe SCA',
    routePath: '/services/ecommerce-development/',
    serviceSlug: 'ecommerce-development',
    anchorId: 'ecommerce-development',
  },
  {
    id: 'ai-automation',
    index: '03.',
    title: 'AI & Business Automation',
    subtitle: 'APIs · CRM Workflows · Human Oversight',
    description:
      'API pipelines linking your site, CRM, and finance tools under UK GDPR limits and staff sign-off.',
    deliverables: [
      'Validated lead routing into HubSpot CRM',
      'REST & webhook syncs for Xero and Stripe',
      'Grounded AI brief summaries for staff review',
      'Server-side secret isolation & error alerts',
    ],
    standards: 'API Pipelines · UK GDPR · Human Review',
    routePath: '/services/ai-business-automation/',
    serviceSlug: 'ai-business-automation',
    anchorId: 'ai-automation',
  },
  {
    id: 'website-care',
    index: '04.',
    title: 'Website Care & Technical Support',
    subtitle: 'Staging Updates · Backups · Quick Fix',
    description:
      'Staging-tested WordPress updates, encrypted off-site backups, Care Plans, and standalone Quick Fixes.',
    deliverables: [
      'Core, theme & plugin updates tested on staging',
      'Independent encrypted off-site backups',
      'Uptime monitoring & Malware Triage',
      'One-off Quick Fixes without a contract',
    ],
    standards: 'Staging First · Off-Site Backups · No Lock-In',
    routePath: '/services/website-care-support/',
    serviceSlug: 'website-care-support',
    anchorId: 'website-care',
  },
  {
    id: 'seo-ai-search',
    index: '05.',
    title: 'SEO & AI Search Optimisation',
    subtitle: 'Technical SEO · Speed · GEO & AIO',
    description:
      'Crawl hygiene, Core Web Vitals tuning, and Schema.org clarity for Google UK and AI search tools.',
    deliverables: [
      'Crawl audits, canonicals & 301 redirect hygiene',
      'WordPress Speed Optimisation (LCP, INP, CLS)',
      'Validated JSON-LD & plain-English AIO / GEO',
      'Honest scoping with zero ranking guarantees',
    ],
    standards: 'Technical SEO · Core Web Vitals · AIO/GEO',
    routePath: '/services/ai-search-optimisation/',
    serviceSlug: 'ai-search-optimisation',
    anchorId: 'seo-ai-search',
  },
];

export const CARE_PLAN_TIERS: CarePlanTier[] = [
  {
    id: 'essential',
    name: 'Essential Care',
    audience: 'Brochure sites & small UK firms',
    pricingLabel: 'Enquire for Pricing',
    summary: 'Core security hygiene, off-site backups, and staging-tested updates.',
    highlights: [
      'Encrypted off-site backups & restores',
      'Staging-tested core & plugin updates',
      'Uptime & access security monitoring',
      'Direct email engineering support',
    ],
  },
  {
    id: 'advanced',
    name: 'Advanced Care',
    audience: 'Growing service & lead-gen sites',
    pricingLabel: 'Enquire for Pricing',
    highlighted: true,
    summary: 'Proactive speed reviews, priority remediation, and monthly engineering time.',
    highlights: [
      'Higher-frequency backups & staging QA',
      'WordPress speed & Core Web Vitals checks',
      'Priority malware & incident remediation',
      'Monthly hours for UI or content changes',
    ],
  },
  {
    id: 'elite',
    name: 'Elite Care',
    audience: 'WooCommerce & critical platforms',
    pricingLabel: 'Enquire for Pricing',
    summary: 'Frequent database snapshots and checkout testing for revenue-critical stores.',
    highlights: [
      'High-frequency order database snapshots',
      'Checkout, gateway & basket staging checks',
      'Structured monthly engineering allocation',
      'Written scope tailored to operations',
    ],
  },
];

export const WHY_CHOOSE_POINTS: WhyChoosePoint[] = [
  {
    index: '01.',
    title: '100% Client Code & Domain Ownership',
    description: 'Domains, hosting, and repositories stay in your business name with zero lock-in.',
    standard: 'Full Asset Ownership',
  },
  {
    index: '02.',
    title: 'Clean Code Over Page Builders',
    description: 'Lightweight WordPress blocks and TypeScript engineered for mobile speed.',
    standard: 'Fast UK Mobile Load',
  },
  {
    index: '03.',
    title: 'UK Standards, Accessibility & Privacy',
    description: 'Built around British English (en-GB), WCAG 2.2 AA, and UK GDPR discipline.',
    standard: 'WCAG 2.2 AA · UK GDPR',
  },
  {
    index: '04.',
    title: 'Direct Senior Email Consultations',
    description: 'Clear written scopes and staging previews directly with engineers—no sales layers.',
    standard: 'Written Scope · Zero Fluff',
  },
];

export const WORKING_PROCESS_STEPS: ProcessStep[] = [
  {
    step: '01.',
    title: 'Discovery & Audit',
    summary: 'Review goals, existing URLs, hosting, and integrations before writing code.',
    deliverable: 'Written technical scope',
  },
  {
    step: '02.',
    title: 'Staging Architecture',
    summary: 'Build pages, WooCommerce flows, or APIs on an isolated staging link for review.',
    deliverable: 'Interactive staging preview',
  },
  {
    step: '03.',
    title: 'QA & Safe Launch',
    summary: 'Verify mobile breakpoints, WCAG contrast, SSL, and 301s before DNS cut-over.',
    deliverable: 'Verified live release',
  },
  {
    step: '04.',
    title: 'Care & Growth',
    summary: 'Run independently or pair with Website Care, Speed Tuning, and Technical SEO.',
    deliverable: 'Ongoing support option',
  },
];

export const FIVERR_PORTFOLIO_SHOWCASE: PortfolioShowcaseItem = {
  id: 'fiverr-official-portfolio',
  eyebrow: 'Official Portfolio · @hdhiren on Fiverr',
  scope: 'WordPress · WooCommerce · Speed & Care',
  title: 'Inspect delivered WordPress & WooCommerce work on Fiverr.',
  summary:
    'Explore verified website builds, store redesigns, speed tuning, and troubleshooting examples on our official Fiverr portfolio.',
  serviceTracks: [
    'Custom WordPress business builds',
    'Responsive UX & site redesigns',
    'WooCommerce store fixes & setup',
    'Speed tuning & troubleshooting',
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
      'Yes. We build custom WordPress block themes for teams editing content regularly, and React, Next.js, and TypeScript platforms for custom portals and web apps.',
  },
  {
    id: 'faq-care-pricing',
    question: 'Why do Website Care Plans show "Enquire for Pricing"?',
    answer:
      'Backup frequency and staging time vary between a five-page brochure site and an active WooCommerce store. Email scoping ensures you only pay for what your site needs.',
  },
  {
    id: 'faq-quick-fix',
    question: 'Can we book a one-off WordPress fix without a monthly Care Plan?',
    answer:
      'Yes. Our WordPress Quick Fix covers plugin conflicts, fatal PHP errors, layout regressions, and security triage without any ongoing contract.',
  },
  {
    id: 'faq-speed-seo',
    question: 'How do WordPress Speed and SEO & AI Search work together?',
    answer:
      'We combine Core Web Vitals tuning with clean crawl architecture, single-hop 301s, Schema.org JSON-LD, and plain-English AIO / GEO clarity.',
  },
  {
    id: 'faq-contact',
    question: 'How do we start a consultation with WPCarePoint?',
    answer:
      'Email contact@wpcarepoint.co.uk with your website URL, objectives, or issue. Every brief is reviewed directly in writing.',
  },
];
