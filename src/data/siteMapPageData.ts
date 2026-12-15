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
    'HTML index of all 31 active WPCarePoint pages—main routes, core services, specialist guides, and email contact.',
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
      description: 'Agency overview, services hub, and Surrey engineering profile.',
      entries: [
        {
          index: '01.',
          title: 'WPCarePoint Home',
          routePath: '/',
          canonicalUrl: 'https://wpcarepoint.co.uk/',
          badgeLabel: 'Homepage',
          summary: 'Core service tracks, Care tiers, Quick Fix, working process, and FAQ.',
        },
        {
          index: '02.',
          title: 'All Services Hub',
          routePath: '/services/',
          canonicalUrl: 'https://wpcarepoint.co.uk/services/',
          badgeLabel: 'Services Directory',
          summary: 'Directory of all 11 WordPress, WooCommerce, automation, care, and SEO services.',
        },
        {
          index: '03.',
          title: 'About WPCarePoint',
          routePath: '/about/',
          canonicalUrl: 'https://wpcarepoint.co.uk/about/',
          badgeLabel: 'Agency Profile',
          summary: 'Surrey engineering team, values, open stack, and 100% client ownership.',
        },
      ],
    },
    {
      id: 'sitemap-core',
      eyebrow: '02 · Primary Capabilities',
      title: 'Core Services',
      description: 'Web engineering, UK WooCommerce, automation, care plans, AI search, and speed.',
      entries: [
        {
          index: '04.',
          title: 'Website Design & Development',
          routePath: '/services/website-development/',
          canonicalUrl: 'https://wpcarepoint.co.uk/services/website-development/',
          badgeLabel: 'Core Track 01',
          summary: 'Custom WordPress block themes plus React, Next.js, and TypeScript builds.',
        },
        {
          index: '05.',
          title: 'eCommerce & WooCommerce Development',
          routePath: '/services/ecommerce-development/',
          canonicalUrl: 'https://wpcarepoint.co.uk/services/ecommerce-development/',
          badgeLabel: 'Core Track 02',
          summary: 'WooCommerce HPOS stores for GBP (£), UK VAT, Stripe SCA, and couriers.',
        },
        {
          index: '06.',
          title: 'AI & Business Automation',
          routePath: '/services/ai-business-automation/',
          canonicalUrl: 'https://wpcarepoint.co.uk/services/ai-business-automation/',
          badgeLabel: 'Core Track 03',
          summary: 'CRM syncs, REST APIs, and scoped AI built under UK GDPR and human sign-off.',
        },
        {
          index: '07.',
          title: 'Website Care & Technical Support',
          routePath: '/services/website-care-support/',
          canonicalUrl: 'https://wpcarepoint.co.uk/services/website-care-support/',
          badgeLabel: 'Core Track 04',
          summary: 'Essential, Advanced & Elite Care Plans, off-site backups, and Quick Fixes.',
        },
        {
          index: '08.',
          title: 'SEO & AI Search Optimisation',
          routePath: '/services/ai-search-optimisation/',
          canonicalUrl: 'https://wpcarepoint.co.uk/services/ai-search-optimisation/',
          badgeLabel: 'Core Track 05',
          summary: 'Technical SEO, Schema.org JSON-LD, and AIO / GEO clarity for search and AI.',
        },
        {
          index: '09.',
          title: 'WordPress Speed Optimisation',
          routePath: '/wordpress-speed-optimisation/',
          canonicalUrl: 'https://wpcarepoint.co.uk/wordpress-speed-optimisation/',
          badgeLabel: 'Specialist Performance',
          summary: 'Core Web Vitals tuning for TTFB, render-blocking scripts, media, and SQL.',
        },
      ],
    },
    {
      id: 'sitemap-supporting',
      eyebrow: '03 · Specialist Disciplines',
      title: 'Supporting Service Pages',
      description: 'Specialist SEO, custom APIs, scoped web AI, visual identity, and conversion.',
      entries: [
        {
          index: '10.',
          title: 'Search Engine Optimisation (SEO)',
          routePath: '/services/search-engine-optimisation/',
          canonicalUrl: 'https://wpcarepoint.co.uk/services/search-engine-optimisation/',
          badgeLabel: 'Technical & SXO',
          summary: 'Crawl hygiene, semantic headings, canonicals, single-hop 301s, and SXO.',
        },
        {
          index: '11.',
          title: 'Custom Web Solutions & Integrations',
          routePath: '/services/custom-web-solutions-integrations/',
          canonicalUrl: 'https://wpcarepoint.co.uk/services/custom-web-solutions-integrations/',
          badgeLabel: 'Bespoke Modules & APIs',
          summary: 'Custom WordPress blocks, React UI, and server-side REST/webhook bridges.',
        },
        {
          index: '12.',
          title: 'AI-Powered Website Development',
          routePath: '/services/ai-powered-website-development/',
          canonicalUrl: 'https://wpcarepoint.co.uk/services/ai-powered-website-development/',
          badgeLabel: 'Scoped Site Intelligence',
          summary: 'Grounded site search and guided brief helpers bound to approved docs.',
        },
        {
          index: '13.',
          title: 'Branding & Brand Identity',
          routePath: '/services/branding-brand-identity/',
          canonicalUrl: 'https://wpcarepoint.co.uk/services/branding-brand-identity/',
          badgeLabel: 'Web Visual Systems',
          summary: 'WCAG 2.2 AA palettes, web typography scales, and reusable UI design tokens.',
        },
        {
          index: '14.',
          title: 'Digital Marketing & Online Growth',
          routePath: '/services/digital-marketing-online-growth/',
          canonicalUrl: 'https://wpcarepoint.co.uk/services/digital-marketing-online-growth/',
          badgeLabel: 'Conversion Alignment',
          summary: 'Conversion landing pages, SEO alignment, and PECR-safe analytics.',
        },
      ],
    },
    {
      id: 'sitemap-guides',
      eyebrow: '04 · Agency Partnerships & Technical Guides',
      title: 'White-Label Support & UK Blog',
      description: 'Agency partner channel plus 12 Markdown WordPress and WooCommerce guides.',
      entries: [
        {
          index: '15.',
          title: 'White-Label WordPress Support UK',
          routePath: '/white-label-wordpress-support-uk/',
          canonicalUrl: 'https://wpcarepoint.co.uk/white-label-wordpress-support-uk/',
          badgeLabel: 'Agency Partner Channel',
          summary: 'NDA-backed WordPress care, staging QA, restore tests, and branded reports.',
        },
        {
          index: '16.',
          title: 'WordPress & WooCommerce Blog',
          routePath: '/blog/',
          canonicalUrl: 'https://wpcarepoint.co.uk/blog/',
          badgeLabel: 'Guides Index · RSS',
          summary: '12 technical en-GB articles covering maintenance, speed, security, and SEO.',
        },
        {
          index: '17.',
          title: 'UK WordPress Maintenance Checklist',
          routePath: '/blog/wordpress-maintenance-checklist-uk/',
          canonicalUrl: 'https://wpcarepoint.co.uk/blog/wordpress-maintenance-checklist-uk/',
          badgeLabel: 'Technical Guide',
          summary: 'Staging-first updates, off-site backups, uptime checks, and security.',
        },
        {
          index: '18.',
          title: 'WooCommerce Core Web Vitals Guide UK',
          routePath: '/blog/woocommerce-core-web-vitals-guide-uk/',
          canonicalUrl: 'https://wpcarepoint.co.uk/blog/woocommerce-core-web-vitals-guide-uk/',
          badgeLabel: 'Performance Guide',
          summary: 'Improve LCP, INP, and CLS safely without breaking carts or Stripe SCA.',
        },
        {
          index: '19.',
          title: 'WordPress Hacked Site Recovery & Google Re-Indexing Guide UK',
          routePath: '/blog/wordpress-hacked-site-recovery-uk/',
          canonicalUrl: 'https://wpcarepoint.co.uk/blog/wordpress-hacked-site-recovery-uk/',
          badgeLabel: 'Website Security',
          summary: 'Malware cleanup, password rotation, HTTP 410 spam removal, and re-indexing.',
        },
        {
          index: '20.',
          title: 'WordPress Redesign & Domain Migration: 301 Redirect Guide UK',
          routePath: '/blog/wordpress-301-redirect-migration-guide-uk/',
          canonicalUrl: 'https://wpcarepoint.co.uk/blog/wordpress-301-redirect-migration-guide-uk/',
          badgeLabel: 'Technical SEO',
          summary: 'Protect Google UK rankings using single-hop 301 maps and canonical checks.',
        },
        {
          index: '21.',
          title: 'WooCommerce vs Custom eCommerce for UK Retail Businesses',
          routePath: '/blog/woocommerce-vs-custom-ecommerce-uk/',
          canonicalUrl: 'https://wpcarepoint.co.uk/blog/woocommerce-vs-custom-ecommerce-uk/',
          badgeLabel: 'eCommerce Engineering',
          summary: 'Compare WooCommerce HPOS and custom stores across VAT, Stripe SCA, and ERP.',
        },
        {
          index: '22.',
          title: 'UK WooCommerce Checkout Architecture: VAT, Stripe SCA & Couriers',
          routePath: '/blog/woocommerce-checkout-uk-vat-stripe-sca/',
          canonicalUrl: 'https://wpcarepoint.co.uk/blog/woocommerce-checkout-uk-vat-stripe-sca/',
          badgeLabel: 'eCommerce Engineering',
          summary: 'UK VAT formatting, Stripe 3D Secure cache exclusions, Apple Pay, and couriers.',
        },
        {
          index: '23.',
          title: 'How UK Digital Agencies Choose a White-Label WordPress Partner',
          routePath: '/blog/choose-white-label-wordpress-partner-uk/',
          canonicalUrl: 'https://wpcarepoint.co.uk/blog/choose-white-label-wordpress-partner-uk/',
          badgeLabel: 'Agency Partnerships',
          summary: 'Vetting mutual NDAs, staging QA, code ownership, and unbranded reports.',
        },
        {
          index: '24.',
          title: 'Gutenberg Block Themes vs Visual Page Builders for UK Websites',
          routePath: '/blog/gutenberg-block-themes-vs-page-builders-uk/',
          canonicalUrl: 'https://wpcarepoint.co.uk/blog/gutenberg-block-themes-vs-page-builders-uk/',
          badgeLabel: 'WordPress Engineering',
          summary: 'Compare native Gutenberg blocks against visual builders for speed and WCAG.',
        },
        {
          index: '25.',
          title: 'WordPress Speed Audit: Fixing Slow TTFB, Autoload Bloat & UK Hosting',
          routePath: '/blog/wordpress-speed-audit-ttfb-database-uk/',
          canonicalUrl: 'https://wpcarepoint.co.uk/blog/wordpress-speed-audit-ttfb-database-uk/',
          badgeLabel: 'Speed & Performance',
          summary: 'Diagnose slow TTFB, wp_options autoload bloat, external calls, and UK hosts.',
        },
        {
          index: '26.',
          title: 'AI Search Optimisation for WordPress: Schema, GEO & llms.txt UK Guide',
          routePath: '/blog/wordpress-ai-search-optimisation-llms-txt-uk/',
          canonicalUrl: 'https://wpcarepoint.co.uk/blog/wordpress-ai-search-optimisation-llms-txt-uk/',
          badgeLabel: 'AI Search & SEO',
          summary: 'Align Schema.org JSON-LD, answer-first copy, and /llms.txt for AI tools.',
        },
        {
          index: '27.',
          title: 'Connecting WordPress to CRM & AI Workflows Under UK GDPR & PECR',
          routePath: '/blog/wordpress-uk-gdpr-pecr-automation-guide/',
          canonicalUrl: 'https://wpcarepoint.co.uk/blog/wordpress-uk-gdpr-pecr-automation-guide/',
          badgeLabel: 'AI & Automation',
          summary: 'Server-side CRM webhooks and human-approved AI triage under UK GDPR/PECR.',
        },
        {
          index: '28.',
          title: 'WCAG 2.2 Level AA Accessibility Checklist for UK WordPress Websites',
          routePath: '/blog/wordpress-wcag-22-aa-accessibility-uk/',
          canonicalUrl: 'https://wpcarepoint.co.uk/blog/wordpress-wcag-22-aa-accessibility-uk/',
          badgeLabel: 'Accessibility & UX',
          summary: 'Check colour contrast, keyboard focus rings, ARIA labels, and 44px targets.',
        },
      ],
    },
    {
      id: 'sitemap-contact',
      eyebrow: '05 · Correspondence & Navigation',
      title: 'Contact & Site Directory',
      description: 'Online consultation booking, email scoping, and this 31-page HTML directory.',
      entries: [
        {
          index: '29.',
          title: 'Book an Appointment',
          routePath: '/book-appointment/',
          canonicalUrl: 'https://wpcarepoint.co.uk/book-appointment/',
          badgeLabel: 'Online Slot Booking',
          summary: 'Reserve a 15, 30, or 45-min UK Meet or written consultation slot.',
        },
        {
          index: '30.',
          title: 'Contact WPCarePoint',
          routePath: '/contact/',
          canonicalUrl: 'https://wpcarepoint.co.uk/contact/',
          badgeLabel: 'Direct Email Scoping',
          summary: 'Email contact@wpcarepoint.co.uk directly with guided brief templates.',
        },
        {
          index: '31.',
          title: 'Site Map',
          routePath: '/site-map/',
          canonicalUrl: 'https://wpcarepoint.co.uk/site-map/',
          badgeLabel: 'Current Page',
          isCurrentPage: true,
          summary: 'HTML directory of all 31 active routes synced to /sitemap.xml.',
        },
      ],
    },
  ] as SiteMapCategory[],
  scopeNote: {
    eyebrow: 'Directory Governance',
    title: 'Why only verified active pages appear in this directory',
    description:
      'Every listed route serves complete British English (en-GB) technical documentation; drafts and unverified paths stay excluded.',
  },
  cta: {
    eyebrow: 'Need Help Finding the Right Service?',
    headline: 'Write directly with your website URL and priorities for clear guidance.',
    description: `Unsure which service fits best? Email ${BRAND_INFO.email} directly for candid written feedback.`,
    mailtoSubject: 'WPCarePoint Enquiry (via Site Map)',
    primaryButtonLabel: 'Visit Contact Page',
  },
};
