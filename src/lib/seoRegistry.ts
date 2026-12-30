import { BLOG_INDEX_SEO, BLOG_POSTS } from './blogContent';
import {
  CORE_PROTECTED_ROUTES,
  CORE_PROTECTED_ROUTE_SET,
} from './coreProtectedRoutes';
import { BOOKING_PAGE_DATA } from '../data/bookingPageData';
import { TECHNOLOGY_SOLUTIONS_PAGE_DATA } from '../data/technologySolutionsData';
import { PORTFOLIO_PAGE_SEO } from './portfolioTypes';
import type { PageSeoDoc } from './adminTypes';

export type RouteCategory =
  | 'Main'
  | 'Core Service'
  | 'Supporting Service'
  | 'Expanded Service'
  | 'Industry Solution'
  | 'Partner & Guides';

export interface CanonicalRouteSeoEntry {
  docId: string;
  routePath: string;
  canonicalUrl: string;
  pageLabel: string;
  category: RouteCategory;
  schemaType: string;
  defaultTitle: string;
  defaultDescription: string;
  coreProtected: boolean;
}

export const SEO_TITLE_RECOMMENDED_MAX = 60;
export const SEO_DESCRIPTION_RECOMMENDED_MAX = 155;

export function routePathToSeoDocId(routePath: string): string {
  const clean = routePath.trim().toLowerCase().replace(/^\/+|\/+$/g, '');
  if (!clean) return 'home';
  return clean.replace(/[^a-z0-9]+/g, '-').slice(0, 100);
}

const STATIC_ROUTE_CATALOG: CanonicalRouteSeoEntry[] = [
  {
    docId: 'home',
    routePath: '/',
    canonicalUrl: 'https://wpcarepoint.co.uk/',
    pageLabel: 'WPCarePoint Homepage',
    category: 'Main',
    schemaType: 'WebSite + ProfessionalService',
    defaultTitle: 'WordPress & WooCommerce Development Agency UK',
    defaultDescription:
      'UK WordPress and WooCommerce development agency. Custom builds, speed optimisation, ongoing care plans and AI search readiness. Email us to scope.',
    coreProtected: true,
  },
  {
    docId: 'services',
    routePath: '/services/',
    canonicalUrl: 'https://wpcarepoint.co.uk/services/',
    pageLabel: 'All Services Hub',
    category: 'Main',
    schemaType: 'CollectionPage + Service',
    defaultTitle: 'WordPress, WooCommerce & AI Services UK',
    defaultDescription:
      'Explore 11 UK web services: WordPress development, WooCommerce stores, speed tuning, Website Care Plans, AI automation and SEO. View full scope.',
    coreProtected: true,
  },
  {
    docId: 'about',
    routePath: '/about/',
    canonicalUrl: 'https://wpcarepoint.co.uk/about/',
    pageLabel: 'About WPCarePoint',
    category: 'Main',
    schemaType: 'AboutPage + Organization',
    defaultTitle: 'About WPCarePoint — UK WordPress Agency',
    defaultDescription:
      'Meet WPCarePoint, a UK WordPress, WooCommerce and AI web engineering agency based in Nutfield, Surrey. Open code, staging discipline, full ownership.',
    coreProtected: true,
  },
  {
    docId: 'contact',
    routePath: '/contact/',
    canonicalUrl: 'https://wpcarepoint.co.uk/contact/',
    pageLabel: 'Contact WPCarePoint',
    category: 'Main',
    schemaType: 'ContactPage + Organization',
    defaultTitle: 'Contact WPCarePoint — UK WordPress Enquiries',
    defaultDescription:
      'Start a UK WordPress, WooCommerce or care plan enquiry at wpcarepoint@gmail.com. Direct written scoping from Surrey RH1 4HW. Get in touch.',
    coreProtected: true,
  },
  {
    docId: 'book-appointment',
    routePath: BOOKING_PAGE_DATA.routePath,
    canonicalUrl: BOOKING_PAGE_DATA.canonicalUrl,
    pageLabel: 'Book an Appointment',
    category: 'Main',
    schemaType: 'WebPage + ReserveAction + FAQPage',
    defaultTitle: BOOKING_PAGE_DATA.metaTitle,
    defaultDescription: BOOKING_PAGE_DATA.metaDescription,
    coreProtected: true,
  },
  {
    docId: 'site-map',
    routePath: '/site-map/',
    canonicalUrl: 'https://wpcarepoint.co.uk/site-map/',
    pageLabel: 'HTML Site Map',
    category: 'Main',
    schemaType: 'CollectionPage + ItemList',
    defaultTitle: 'Site Map — WPCarePoint UK Page Directory',
    defaultDescription:
      'HTML directory of all active WPCarePoint UK pages: WordPress services, white-label partner support, technical blog guides and direct email contact.',
    coreProtected: true,
  },
  {
    docId: 'services-website-development',
    routePath: '/services/website-development/',
    canonicalUrl: 'https://wpcarepoint.co.uk/services/website-development/',
    pageLabel: 'Website Design & Development',
    category: 'Core Service',
    schemaType: 'Service + FAQPage',
    defaultTitle: 'WordPress Website Development UK',
    defaultDescription:
      'Bespoke WordPress and React website development for UK businesses. WCAG 2.2 AA accessibility, clean code and full client ownership. Request scope.',
    coreProtected: true,
  },
  {
    docId: 'services-ecommerce-development',
    routePath: '/services/ecommerce-development/',
    canonicalUrl: 'https://wpcarepoint.co.uk/services/ecommerce-development/',
    pageLabel: 'eCommerce & WooCommerce Development',
    category: 'Core Service',
    schemaType: 'Service + FAQPage',
    defaultTitle: 'WooCommerce Development Agency UK',
    defaultDescription:
      'Dependable WooCommerce and custom eCommerce stores for UK retail. GBP pricing, UK VAT logic, Stripe SCA checkout and HPOS speed. Start your brief.',
    coreProtected: true,
  },
  {
    docId: 'services-ai-business-automation',
    routePath: '/services/ai-business-automation/',
    canonicalUrl: 'https://wpcarepoint.co.uk/services/ai-business-automation/',
    pageLabel: 'AI & Business Automation',
    category: 'Core Service',
    schemaType: 'Service + FAQPage',
    defaultTitle: 'AI Business Process Automation UK',
    defaultDescription:
      'Practical AI workflows and business automation for UK teams. CRM enquiry routing, API integrations and human-in-the-loop governance. Explore options.',
    coreProtected: true,
  },
  {
    docId: 'services-website-care-support',
    routePath: '/services/website-care-support/',
    canonicalUrl: 'https://wpcarepoint.co.uk/services/website-care-support/',
    pageLabel: 'Website Care & Technical Support',
    category: 'Core Service',
    schemaType: 'Service + FAQPage',
    defaultTitle: 'WordPress Maintenance Plans UK',
    defaultDescription:
      'UK WordPress maintenance plans: staging-tested updates, daily off-site backups, security hardening and one-off Quick Fixes. Enquire for pricing.',
    coreProtected: true,
  },
  {
    docId: 'services-ai-search-optimisation',
    routePath: '/services/ai-search-optimisation/',
    canonicalUrl: 'https://wpcarepoint.co.uk/services/ai-search-optimisation/',
    pageLabel: 'SEO & AI Search Optimisation',
    category: 'Core Service',
    schemaType: 'Service + FAQPage',
    defaultTitle: 'SEO & AI Search Optimisation UK (AIO & GEO)',
    defaultDescription:
      'Technical SEO, Schema.org structured data, AIO and GEO for UK websites. Clear entity signals for Google UK and AI search engines. Request an audit.',
    coreProtected: true,
  },
  {
    docId: 'wordpress-speed-optimisation',
    routePath: '/wordpress-speed-optimisation/',
    canonicalUrl: 'https://wpcarepoint.co.uk/wordpress-speed-optimisation/',
    pageLabel: 'WordPress Speed Optimisation',
    category: 'Core Service',
    schemaType: 'Service + FAQPage',
    defaultTitle: 'WordPress Speed Optimisation UK — CWV',
    defaultDescription:
      'Staging-tested WordPress speed optimisation for UK sites. Improve Core Web Vitals (LCP, INP, CLS), caching, images and database hygiene. Enquire now.',
    coreProtected: true,
  },
  {
    docId: 'services-search-engine-optimisation',
    routePath: '/services/search-engine-optimisation/',
    canonicalUrl: 'https://wpcarepoint.co.uk/services/search-engine-optimisation/',
    pageLabel: 'Search Engine Optimisation (SEO)',
    category: 'Supporting Service',
    schemaType: 'Service + FAQPage',
    defaultTitle: 'Technical & On-Page SEO Services UK',
    defaultDescription:
      'Honest technical SEO for UK businesses. Crawl hygiene, semantic structure, Schema.org markup and safe 301 migrations without hype. Get in touch.',
    coreProtected: false,
  },
  {
    docId: 'services-custom-web-solutions-integrations',
    routePath: '/services/custom-web-solutions-integrations/',
    canonicalUrl:
      'https://wpcarepoint.co.uk/services/custom-web-solutions-integrations/',
    pageLabel: 'Custom Web Solutions & Integrations',
    category: 'Supporting Service',
    schemaType: 'Service + FAQPage',
    defaultTitle: 'Custom WordPress & API Integrations UK',
    defaultDescription:
      'Bespoke WordPress modules, React interfaces and server-side REST or webhook integrations for UK organisations with full ownership. Scope a project.',
    coreProtected: false,
  },
  {
    docId: 'services-ai-powered-website-development',
    routePath: '/services/ai-powered-website-development/',
    canonicalUrl:
      'https://wpcarepoint.co.uk/services/ai-powered-website-development/',
    pageLabel: 'AI-Powered Website Development',
    category: 'Supporting Service',
    schemaType: 'Service + FAQPage',
    defaultTitle: 'AI-Powered Website Development UK',
    defaultDescription:
      'Scoped AI website features built for UK businesses: grounded search, guided briefs and editorial tools with UK GDPR boundaries. Enquire today.',
    coreProtected: false,
  },
  {
    docId: 'services-branding-brand-identity',
    routePath: '/services/branding-brand-identity/',
    canonicalUrl: 'https://wpcarepoint.co.uk/services/branding-brand-identity/',
    pageLabel: 'Branding & Brand Identity',
    category: 'Supporting Service',
    schemaType: 'Service + FAQPage',
    defaultTitle: 'Web Branding & Visual Identity UK',
    defaultDescription:
      'Coherent web branding and visual identity systems for UK companies. WCAG 2.2 AA colour palettes, typography scales and UI tokens. See our approach.',
    coreProtected: false,
  },
  {
    docId: 'services-digital-marketing-online-growth',
    routePath: '/services/digital-marketing-online-growth/',
    canonicalUrl:
      'https://wpcarepoint.co.uk/services/digital-marketing-online-growth/',
    pageLabel: 'Digital Marketing & Online Growth',
    category: 'Supporting Service',
    schemaType: 'Service + FAQPage',
    defaultTitle: 'Digital Marketing & Conversion Support UK',
    defaultDescription:
      'Conversion-focused UK service pages, SEO coordination and PECR-safe growth support aligned cleanly with web engineering. Discuss your goals.',
    coreProtected: false,
  },
  {
    docId: 'services-cybersecurity-website-protection',
    routePath: '/services/cybersecurity-website-protection/',
    canonicalUrl:
      'https://wpcarepoint.co.uk/services/cybersecurity-website-protection/',
    pageLabel: 'Cybersecurity & Website Protection',
    category: 'Expanded Service',
    schemaType: 'Service + FAQPage',
    defaultTitle: 'Cybersecurity & Website Protection UK | WPCarePoint',
    defaultDescription:
      'WordPress hardening, security audits, malware cleanup, firewall setup and recovery planning to protect UK business websites safely.',
    coreProtected: false,
  },
  {
    docId: 'services-booking-appointment-systems',
    routePath: '/services/booking-appointment-systems/',
    canonicalUrl:
      'https://wpcarepoint.co.uk/services/booking-appointment-systems/',
    pageLabel: 'Booking & Appointment Systems',
    category: 'Expanded Service',
    schemaType: 'Service + FAQPage',
    defaultTitle: 'Booking & Appointment Systems UK | WPCarePoint',
    defaultDescription:
      'Online booking and appointment scheduling systems with staff availability, calendar sync, reminders and optional deposits for UK teams.',
    coreProtected: false,
  },
  {
    docId: 'services-ai-chatbot-development',
    routePath: '/services/ai-chatbot-development/',
    canonicalUrl:
      'https://wpcarepoint.co.uk/services/ai-chatbot-development/',
    pageLabel: 'AI Chatbot Development',
    category: 'Expanded Service',
    schemaType: 'Service + FAQPage',
    defaultTitle: 'AI Chatbot Development UK | WPCarePoint',
    defaultDescription:
      'Custom AI website chatbots grounded in your approved content, with lead qualification, CRM sync and human handover for UK businesses.',
    coreProtected: false,
  },
  {
    docId: 'services-custom-software-development',
    routePath: '/services/custom-software-development/',
    canonicalUrl:
      'https://wpcarepoint.co.uk/services/custom-software-development/',
    pageLabel: 'Custom Software Development',
    category: 'Expanded Service',
    schemaType: 'Service + FAQPage',
    defaultTitle: 'Custom Software Development UK | WPCarePoint',
    defaultDescription:
      'Custom web applications, client portals, admin dashboards and workflow software engineered in React and TypeScript for UK teams.',
    coreProtected: false,
  },
  {
    docId: 'services-erp-business-management-systems',
    routePath: '/services/erp-business-management-systems/',
    canonicalUrl:
      'https://wpcarepoint.co.uk/services/erp-business-management-systems/',
    pageLabel: 'ERP & Business Management Systems',
    category: 'Expanded Service',
    schemaType: 'Service + FAQPage',
    defaultTitle: 'ERP & Business Management Systems UK | WPCarePoint',
    defaultDescription:
      'ERP implementation, customisation and business management systems connecting inventory, CRM, HR workflows and reporting for UK teams.',
    coreProtected: false,
  },
  {
    docId: 'services-mobile-app-development',
    routePath: '/services/mobile-app-development/',
    canonicalUrl:
      'https://wpcarepoint.co.uk/services/mobile-app-development/',
    pageLabel: 'Mobile App Development',
    category: 'Expanded Service',
    schemaType: 'Service + FAQPage',
    defaultTitle: 'Mobile App Development UK | WPCarePoint',
    defaultDescription:
      'Cross-platform mobile apps, booking companions and API-connected customer interfaces built for clarity and ongoing care in the UK.',
    coreProtected: false,
  },
  {
    docId: 'industries-healthcare-solutions',
    routePath: '/industries/healthcare-solutions/',
    canonicalUrl:
      'https://wpcarepoint.co.uk/industries/healthcare-solutions/',
    pageLabel: 'Healthcare Website & Software Solutions',
    category: 'Industry Solution',
    schemaType: 'Service + FAQPage',
    defaultTitle: 'Healthcare Website & Software Solutions | WPCarePoint',
    defaultDescription:
      'Accessible clinic websites, practitioner directories, online booking and privacy-conscious patient portals for UK healthcare providers.',
    coreProtected: false,
  },
  {
    docId: 'white-label-wordpress-support-uk',
    routePath: '/white-label-wordpress-support-uk/',
    canonicalUrl: 'https://wpcarepoint.co.uk/white-label-wordpress-support-uk/',
    pageLabel: 'White-Label WordPress Support UK',
    category: 'Partner & Guides',
    schemaType: 'Service + FAQPage',
    defaultTitle: 'White-Label WordPress Support UK',
    defaultDescription:
      'NDA-backed white-label WordPress maintenance for UK agencies: staging-first updates, off-site backups, restore tests and branded reports. Enquire.',
    coreProtected: true,
  },
  {
    docId: 'technology-solutions',
    routePath: TECHNOLOGY_SOLUTIONS_PAGE_DATA.routePath,
    canonicalUrl: TECHNOLOGY_SOLUTIONS_PAGE_DATA.canonicalUrl,
    pageLabel: 'Technology & Development Solutions',
    category: 'Partner & Guides',
    schemaType: 'CollectionPage + ItemList + FAQPage',
    defaultTitle: TECHNOLOGY_SOLUTIONS_PAGE_DATA.metaTitle,
    defaultDescription: TECHNOLOGY_SOLUTIONS_PAGE_DATA.metaDescription,
    coreProtected: false,
  },
  {
    docId: 'portfolio',
    routePath: PORTFOLIO_PAGE_SEO.routePath,
    canonicalUrl: PORTFOLIO_PAGE_SEO.canonicalUrl,
    pageLabel: 'Portfolio & Case Studies',
    category: 'Partner & Guides',
    schemaType: 'CollectionPage + BreadcrumbList',
    defaultTitle: PORTFOLIO_PAGE_SEO.metaTitle,
    defaultDescription: PORTFOLIO_PAGE_SEO.metaDescription,
    coreProtected: false,
  },
  {
    docId: 'blog',
    routePath: BLOG_INDEX_SEO.routePath,
    canonicalUrl: BLOG_INDEX_SEO.canonicalUrl,
    pageLabel: 'UK Blog Index',
    category: 'Partner & Guides',
    schemaType: 'Blog + BreadcrumbList',
    defaultTitle: BLOG_INDEX_SEO.metaTitle,
    defaultDescription: BLOG_INDEX_SEO.metaDescription,
    coreProtected: true,
  },
];

export { CORE_PROTECTED_ROUTES, CORE_PROTECTED_ROUTE_SET };

export function getCanonicalRouteCatalog(): CanonicalRouteSeoEntry[] {
  const blogEntries: CanonicalRouteSeoEntry[] = BLOG_POSTS.map((post) => ({
    docId: routePathToSeoDocId(post.routePath),
    routePath: post.routePath,
    canonicalUrl: post.canonicalUrl,
    pageLabel: post.title,
    category: 'Partner & Guides',
    schemaType: 'Article + BreadcrumbList',
    defaultTitle: post.metaTitle,
    defaultDescription: post.description,
    coreProtected: false,
  }));
  return [...STATIC_ROUTE_CATALOG, ...blogEntries];
}

export interface SeoHealthIssue {
  routePath: string;
  pageLabel: string;
  severity: 'error' | 'warning';
  message: string;
}

export function evaluateSeoCatalogHealth(
  overrides: PageSeoDoc[],
  customEntries: CanonicalRouteSeoEntry[] = []
): {
  entries: Array<{
    base: CanonicalRouteSeoEntry;
    override: PageSeoDoc | null;
    effectiveTitle: string;
    effectiveDescription: string;
    effectiveOgTitle: string;
    effectiveOgDescription: string;
    robotsIndex: boolean;
    warnings: string[];
  }>;
  issues: SeoHealthIssue[];
  duplicateTitles: number;
  duplicateDescriptions: number;
  warningCount: number;
} {
  const baseCatalog = [...getCanonicalRouteCatalog(), ...customEntries];
  const overrideByPath = new Map<string, PageSeoDoc>();
  overrides.forEach((doc) => {
    overrideByPath.set(doc.routePath, doc);
  });

  const titleCounts = new Map<string, number>();
  const descCounts = new Map<string, number>();

  const draftEntries = baseCatalog.map((base) => {
    const ov = overrideByPath.get(base.routePath) ?? null;
    const effectiveTitle = (ov?.metaTitle || base.defaultTitle).trim();
    const effectiveDescription = (ov?.metaDescription || base.defaultDescription).trim();
    const effectiveOgTitle = (ov?.ogTitle || effectiveTitle).trim();
    const effectiveOgDescription = (ov?.ogDescription || effectiveDescription).trim();
    const robotsIndex = base.coreProtected ? true : ov ? ov.robotsIndex : true;

    const normTitle = effectiveTitle.toLowerCase();
    const normDesc = effectiveDescription.toLowerCase();
    titleCounts.set(normTitle, (titleCounts.get(normTitle) ?? 0) + 1);
    descCounts.set(normDesc, (descCounts.get(normDesc) ?? 0) + 1);

    return {
      base,
      override: ov,
      effectiveTitle,
      effectiveDescription,
      effectiveOgTitle,
      effectiveOgDescription,
      robotsIndex,
    };
  });

  const issues: SeoHealthIssue[] = [];
  let duplicateTitles = 0;
  let duplicateDescriptions = 0;
  let warningCount = 0;

  const entries = draftEntries.map((item) => {
    const warnings: string[] = [];
    if (item.effectiveTitle.length < 20) {
      warnings.push('Meta title is under 20 characters.');
    } else if (item.effectiveTitle.length > SEO_TITLE_RECOMMENDED_MAX) {
      warnings.push(
        `Meta title is ${item.effectiveTitle.length} chars (recommended ≤ ${SEO_TITLE_RECOMMENDED_MAX}).`
      );
    }

    if (item.effectiveDescription.length < 70) {
      warnings.push('Meta description is under 70 characters.');
    } else if (item.effectiveDescription.length > SEO_DESCRIPTION_RECOMMENDED_MAX) {
      warnings.push(
        `Meta description is ${item.effectiveDescription.length} chars (recommended ≤ ${SEO_DESCRIPTION_RECOMMENDED_MAX}).`
      );
    }

    if ((titleCounts.get(item.effectiveTitle.toLowerCase()) ?? 0) > 1) {
      duplicateTitles += 1;
      warnings.push('Duplicate meta title shared with another route.');
    }
    if ((descCounts.get(item.effectiveDescription.toLowerCase()) ?? 0) > 1) {
      duplicateDescriptions += 1;
      warnings.push('Duplicate meta description shared with another route.');
    }
    if (!item.robotsIndex) {
      warnings.push('Route set to noindex (excluded from search indexing).');
    }

    if (warnings.length > 0) {
      warningCount += 1;
      warnings.forEach((msg) => {
        issues.push({
          routePath: item.base.routePath,
          pageLabel: item.base.pageLabel,
          severity: msg.includes('Duplicate') ? 'error' : 'warning',
          message: msg,
        });
      });
    }

    return { ...item, warnings };
  });

  return {
    entries,
    issues,
    duplicateTitles,
    duplicateDescriptions,
    warningCount,
  };
}
