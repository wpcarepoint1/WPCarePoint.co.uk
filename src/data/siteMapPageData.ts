import { BRAND_INFO } from './homepageData';

export interface SiteMapEntry {
  index: string;
  title: string;
  routePath: string;
  canonicalUrl: string;
  summary: string;
  badgeLabel: string;
  isCurrentPage?: boolean;
}

export interface SiteMapCategory {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  entries: SiteMapEntry[];
}

export const SITE_MAP_PAGE_DATA = {
  routePath: '/site-map/',
  canonicalUrl: 'https://wpcarepoint.co.uk/site-map/',
  metaTitle: 'Site Map — WPCarePoint UK Page Directory',
  metaDescription:
    'HTML directory of all active WPCarePoint UK pages: WordPress services, white-label partner support, technical blog guides and direct email contact.',
  eyebrow: 'Website Directory · WPCarePoint UK',
  headline: 'Site Map & Page Directory',
  description:
    'A clear overview of all 31 active public pages on WPCarePoint—helping UK visitors, partner agencies, and search crawlers locate agency pages, core services, specialist guides, and direct email scoping.',
  standards: [
    { label: 'Active Directory', value: '31 Canonical Public Pages' },
    { label: 'URL Convention', value: 'Clean Trailing-Slash Routes' },
    { label: 'Crawler Endpoints', value: '/sitemap.xml · /rss.xml · /llms.txt' },
    { label: 'Enquiry Channel', value: BRAND_INFO.email },
  ],
  jumpLinks: [
    { label: 'Main Pages', targetId: 'sitemap-main' },
    { label: 'Core Services', targetId: 'sitemap-core' },
    { label: 'Supporting Services', targetId: 'sitemap-supporting' },
    { label: 'Agency & Guides', targetId: 'sitemap-guides' },
    { label: 'Contact & Directory', targetId: 'sitemap-contact' },
  ],
  categories: [
    {
      id: 'sitemap-main',
      eyebrow: '01 · Primary Navigation',
      title: 'Main Pages',
      description:
        'Top-level agency overview, unified services directory, and background on our engineering craft in Nutfield, Surrey.',
      entries: [
        {
          index: '01.',
          title: 'WPCarePoint Home',
          routePath: '/',
          canonicalUrl: 'https://wpcarepoint.co.uk/',
          badgeLabel: 'Homepage',
          summary:
            'Agency overview covering our five core service tracks, Website Care tiers, WordPress Quick Fix pathway, working process, and FAQ.',
        },
        {
          index: '02.',
          title: 'All Services Hub',
          routePath: '/services/',
          canonicalUrl: 'https://wpcarepoint.co.uk/services/',
          badgeLabel: 'Services Directory',
          summary:
            'Central directory detailing how WPCarePoint combines WordPress engineering, WooCommerce, automation, care plans, speed, and search readiness.',
        },
        {
          index: '03.',
          title: 'About WPCarePoint',
          routePath: '/about/',
          canonicalUrl: 'https://wpcarepoint.co.uk/about/',
          badgeLabel: 'Agency Profile',
          summary:
            'Our UK engineering background, six core operating values, open technology stack, staging discipline, and client-ownership commitment.',
        },
      ],
    },
    {
      id: 'sitemap-core',
      eyebrow: '02 · Primary Capabilities',
      title: 'Core Services',
      description:
        'Dedicated service specifications across website engineering, UK WooCommerce retail, AI workflow automation, technical care, search visibility, and performance tuning.',
      entries: [
        {
          index: '04.',
          title: 'Website Design & Development',
          routePath: '/services/website-development/',
          canonicalUrl: 'https://wpcarepoint.co.uk/services/website-development/',
          badgeLabel: 'Core Track 01',
          summary:
            'Custom WordPress block architecture (Gutenberg) alongside React, Next.js, and TypeScript builds engineered for speed and full client ownership.',
        },
        {
          index: '05.',
          title: 'eCommerce & WooCommerce Development',
          routePath: '/services/ecommerce-development/',
          canonicalUrl: 'https://wpcarepoint.co.uk/services/ecommerce-development/',
          badgeLabel: 'Core Track 02',
          summary:
            'UK online retail stores configured for WooCommerce High-Performance Order Storage (HPOS), GBP (£), UK VAT, Stripe SCA, and courier shipping.',
        },
        {
          index: '06.',
          title: 'AI & Business Automation',
          routePath: '/services/ai-business-automation/',
          canonicalUrl: 'https://wpcarepoint.co.uk/services/ai-business-automation/',
          badgeLabel: 'Core Track 03',
          summary:
            'Practical enquiry routing, CRM synchronisation, and scoped API automation operating inside UK GDPR boundaries and human approval checkpoints.',
        },
        {
          index: '07.',
          title: 'Website Care & Technical Support',
          routePath: '/services/website-care-support/',
          canonicalUrl: 'https://wpcarepoint.co.uk/services/website-care-support/',
          badgeLabel: 'Core Track 04',
          summary:
            'Essential, Advanced, and Elite Care Plans (Enquire for Pricing), encrypted off-site backups, security hardening, and standalone WordPress Quick Fixes.',
        },
        {
          index: '08.',
          title: 'SEO & AI Search Optimisation',
          routePath: '/services/ai-search-optimisation/',
          canonicalUrl: 'https://wpcarepoint.co.uk/services/ai-search-optimisation/',
          badgeLabel: 'Core Track 05',
          summary:
            'Technical search foundations, Schema.org JSON-LD entity clarity, and consolidated AIO / GEO visibility for Google UK and modern AI assistants.',
        },
        {
          index: '09.',
          title: 'WordPress Speed Optimisation',
          routePath: '/wordpress-speed-optimisation/',
          canonicalUrl: 'https://wpcarepoint.co.uk/wordpress-speed-optimisation/',
          badgeLabel: 'Specialist Performance',
          summary:
            'Diagnostic Core Web Vitals tuning resolving slow TTFB, render-blocking scripts, heavy image payloads, autoload database bloat, and UK hosting issues.',
        },
      ],
    },
    {
      id: 'sitemap-supporting',
      eyebrow: '03 · Specialist Disciplines',
      title: 'Supporting Service Pages',
      description:
        'Focused technical, visual, integration, and search pages supporting specific operational or growth requirements.',
      entries: [
        {
          index: '10.',
          title: 'Search Engine Optimisation (SEO)',
          routePath: '/services/search-engine-optimisation/',
          canonicalUrl: 'https://wpcarepoint.co.uk/services/search-engine-optimisation/',
          badgeLabel: 'Technical & SXO',
          summary:
            'Crawl governance, semantic HTML heading discipline, canonical hygiene, single-hop 301 migration safety, and Search Experience Optimisation.',
        },
        {
          index: '11.',
          title: 'Custom Web Solutions & Integrations',
          routePath: '/services/custom-web-solutions-integrations/',
          canonicalUrl: 'https://wpcarepoint.co.uk/services/custom-web-solutions-integrations/',
          badgeLabel: 'Bespoke Modules & APIs',
          summary:
            'Tailored WordPress blocks, interactive React modules, and validated server-side REST API or webhook connections to back-office systems.',
        },
        {
          index: '12.',
          title: 'AI-Powered Website Development',
          routePath: '/services/ai-powered-website-development/',
          canonicalUrl: 'https://wpcarepoint.co.uk/services/ai-powered-website-development/',
          badgeLabel: 'Scoped Site Intelligence',
          summary:
            'Bounded AI capabilities such as grounded content search and guided brief helpers built strictly around approved business documentation.',
        },
        {
          index: '13.',
          title: 'Branding & Brand Identity',
          routePath: '/services/branding-brand-identity/',
          canonicalUrl: 'https://wpcarepoint.co.uk/services/branding-brand-identity/',
          badgeLabel: 'Web Visual Systems',
          summary:
            'WCAG 2.2 AA colour systems, structured web typography scales, UI design tokens, and cohesive presentation tailored for British buyers.',
        },
        {
          index: '14.',
          title: 'Digital Marketing & Online Growth',
          routePath: '/services/digital-marketing-online-growth/',
          canonicalUrl: 'https://wpcarepoint.co.uk/services/digital-marketing-online-growth/',
          badgeLabel: 'Conversion Alignment',
          summary:
            'Conversion-focused landing architecture, organic visibility alignment, and PECR-respecting measurement without fabricated lead guarantees.',
        },
      ],
    },
    {
      id: 'sitemap-guides',
      eyebrow: '04 · Agency Partnerships & Technical Guides',
      title: 'White-Label Support & UK Blog',
      description:
        'Dedicated partner support for UK digital agencies plus practical Markdown-published WordPress and WooCommerce technical guides.',
      entries: [
        {
          index: '15.',
          title: 'White-Label WordPress Support UK',
          routePath: '/white-label-wordpress-support-uk/',
          canonicalUrl: 'https://wpcarepoint.co.uk/white-label-wordpress-support-uk/',
          badgeLabel: 'Agency Partner Channel',
          summary:
            'Confidential NDA-backed WordPress maintenance, staging-first updates, restore testing, and branded reporting for UK digital and design agencies.',
        },
        {
          index: '16.',
          title: 'WordPress & WooCommerce Blog',
          routePath: '/blog/',
          canonicalUrl: 'https://wpcarepoint.co.uk/blog/',
          badgeLabel: 'Guides Index · RSS',
          summary:
            'Practical British English technical articles covering WordPress maintenance, staging workflows, security hardening, and Core Web Vitals.',
        },
        {
          index: '17.',
          title: 'UK WordPress Maintenance Checklist',
          routePath: '/blog/wordpress-maintenance-checklist-uk/',
          canonicalUrl: 'https://wpcarepoint.co.uk/blog/wordpress-maintenance-checklist-uk/',
          badgeLabel: 'Technical Guide',
          summary:
            'Step-by-step staging-first update workflow, off-site backup verification, uptime monitoring, and UK business-hour scheduling checklist.',
        },
        {
          index: '18.',
          title: 'WooCommerce Core Web Vitals Guide UK',
          routePath: '/blog/woocommerce-core-web-vitals-guide-uk/',
          canonicalUrl: 'https://wpcarepoint.co.uk/blog/woocommerce-core-web-vitals-guide-uk/',
          badgeLabel: 'Performance Guide',
          summary:
            'How to improve LCP, INP, and CLS on UK WooCommerce stores safely without breaking cart fragments, GBP checkout, or Stripe SCA.',
        },
        {
          index: '19.',
          title: 'WordPress Hacked Site Recovery & Google Re-Indexing Guide UK',
          routePath: '/blog/wordpress-hacked-site-recovery-uk/',
          canonicalUrl: 'https://wpcarepoint.co.uk/blog/wordpress-hacked-site-recovery-uk/',
          badgeLabel: 'Website Security',
          summary:
            'Step-by-step WordPress malware cleanup, credential rotation, HTTP 410 Gone spam removal, and Google Search Console re-indexing.',
        },
        {
          index: '20.',
          title: 'WordPress Redesign & Domain Migration: 301 Redirect Guide UK',
          routePath: '/blog/wordpress-301-redirect-migration-guide-uk/',
          canonicalUrl: 'https://wpcarepoint.co.uk/blog/wordpress-301-redirect-migration-guide-uk/',
          badgeLabel: 'Technical SEO',
          summary:
            'Protect organic UK rankings during website redesigns or domain moves using single-hop 301 maps and canonical verification.',
        },
        {
          index: '21.',
          title: 'WooCommerce vs Custom eCommerce for UK Retail Businesses',
          routePath: '/blog/woocommerce-vs-custom-ecommerce-uk/',
          canonicalUrl: 'https://wpcarepoint.co.uk/blog/woocommerce-vs-custom-ecommerce-uk/',
          badgeLabel: 'eCommerce Engineering',
          summary:
            'Objective comparison between WooCommerce HPOS and custom eCommerce builds across GBP VAT, Stripe SCA, ERP sync, and platform ownership.',
        },
        {
          index: '22.',
          title: 'UK WooCommerce Checkout Architecture: VAT, Stripe SCA & Couriers',
          routePath: '/blog/woocommerce-checkout-uk-vat-stripe-sca/',
          canonicalUrl: 'https://wpcarepoint.co.uk/blog/woocommerce-checkout-uk-vat-stripe-sca/',
          badgeLabel: 'eCommerce Engineering',
          summary:
            'Engineering reliable UK WooCommerce checkouts covering UK VAT formatting, Stripe 3D Secure cache exclusions, Apple Pay, and courier zones.',
        },
        {
          index: '23.',
          title: 'How UK Digital Agencies Choose a White-Label WordPress Partner',
          routePath: '/blog/choose-white-label-wordpress-partner-uk/',
          canonicalUrl: 'https://wpcarepoint.co.uk/blog/choose-white-label-wordpress-partner-uk/',
          badgeLabel: 'Agency Partnerships',
          summary:
            'What UK agencies should verify before selecting a white-label WordPress partner: mutual NDA, staging QA, client ownership, and unbranded reports.',
        },
        {
          index: '24.',
          title: 'Gutenberg Block Themes vs Visual Page Builders for UK Websites',
          routePath: '/blog/gutenberg-block-themes-vs-page-builders-uk/',
          canonicalUrl: 'https://wpcarepoint.co.uk/blog/gutenberg-block-themes-vs-page-builders-uk/',
          badgeLabel: 'WordPress Engineering',
          summary:
            'Compare native WordPress block architecture against drag-and-drop page builders for DOM speed, brand governance, and accessibility.',
        },
        {
          index: '25.',
          title: 'WordPress Speed Audit: Fixing Slow TTFB, Autoload Bloat & UK Hosting',
          routePath: '/blog/wordpress-speed-audit-ttfb-database-uk/',
          canonicalUrl: 'https://wpcarepoint.co.uk/blog/wordpress-speed-audit-ttfb-database-uk/',
          badgeLabel: 'Speed & Performance',
          summary:
            'Diagnose slow WordPress Time to First Byte, bloated wp_options autoload rows, uncached external HTTP requests, and UK hosting issues.',
        },
        {
          index: '26.',
          title: 'AI Search Optimisation for WordPress: Schema, GEO & llms.txt UK Guide',
          routePath: '/blog/wordpress-ai-search-optimisation-llms-txt-uk/',
          canonicalUrl: 'https://wpcarepoint.co.uk/blog/wordpress-ai-search-optimisation-llms-txt-uk/',
          badgeLabel: 'AI Search & SEO',
          summary:
            'Align WordPress Schema.org JSON-LD graphs, answer-first copy, and /llms.txt cleanly for Google UK, ChatGPT, Gemini, and Claude.',
        },
        {
          index: '27.',
          title: 'Connecting WordPress to CRM & AI Workflows Under UK GDPR & PECR',
          routePath: '/blog/wordpress-uk-gdpr-pecr-automation-guide/',
          canonicalUrl: 'https://wpcarepoint.co.uk/blog/wordpress-uk-gdpr-pecr-automation-guide/',
          badgeLabel: 'AI & Automation',
          summary:
            'Implement reliable WordPress enquiry routing, server-side CRM webhooks, and human-approved AI triage within UK GDPR and PECR limits.',
        },
        {
          index: '28.',
          title: 'WCAG 2.2 Level AA Accessibility Checklist for UK WordPress Websites',
          routePath: '/blog/wordpress-wcag-22-aa-accessibility-uk/',
          canonicalUrl: 'https://wpcarepoint.co.uk/blog/wordpress-wcag-22-aa-accessibility-uk/',
          badgeLabel: 'Accessibility & UX',
          summary:
            'Practical checklist for WCAG 2.2 Level AA colour contrast, visible keyboard focus, semantic ARIA controls, and mobile tap targets.',
        },
      ],
    },
    {
      id: 'sitemap-contact',
      eyebrow: '05 · Correspondence & Navigation',
      title: 'Contact & Site Directory',
      description:
        'Direct written scoping details and this HTML directory listing every active canonical route on wpcarepoint.co.uk.',
      entries: [
        {
          index: '29.',
          title: 'Book an Appointment',
          routePath: '/book-appointment/',
          canonicalUrl: 'https://wpcarepoint.co.uk/book-appointment/',
          badgeLabel: 'Online Slot Booking',
          summary:
            'Choose a 15, 30, or 45-minute UK engineering consultation slot in Europe/London time for Google Meet or a structured written scoping reply.',
        },
        {
          index: '30.',
          title: 'Contact WPCarePoint',
          routePath: '/contact/',
          canonicalUrl: 'https://wpcarepoint.co.uk/contact/',
          badgeLabel: 'Direct Email Scoping',
          summary:
            'Reach our UK engineering team directly at contact@wpcarepoint.co.uk with structured brief guidance across builds, fixes, and care plans.',
        },
        {
          index: '31.',
          title: 'Site Map',
          routePath: '/site-map/',
          canonicalUrl: 'https://wpcarepoint.co.uk/site-map/',
          badgeLabel: 'Current Page',
          isCurrentPage: true,
          summary:
            'Human-readable HTML index representing all 31 active public routes across WPCarePoint, kept strictly aligned with our canonical XML sitemap.',
        },
      ],
    },
  ] as SiteMapCategory[],
  scopeNote: {
    eyebrow: 'Directory Governance',
    title: 'Why only verified active pages appear in this directory',
    description:
      'Every URL listed above resolves cleanly with structured metadata and British English (en-GB) technical documentation. Unfinished policy drafts, archived articles, or unverified legacy paths remain intentionally excluded until separately reviewed and published.',
  },
  cta: {
    eyebrow: 'Need Help Finding the Right Service?',
    headline: 'Write directly with your website URL and priorities for clear guidance.',
    description: `If you are unsure whether a project needs Website Development, Speed Optimisation, a Care Plan, or a focused Quick Fix, email ${BRAND_INFO.email} directly for candid written feedback.`,
    mailtoSubject: 'WPCarePoint Enquiry (via Site Map)',
    primaryButtonLabel: 'Visit Contact Page',
  },
};
