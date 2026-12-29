export interface ImageSeoAsset {
  id:
    | 'hero-studio'
    | 'wp-architecture'
    | 'ecommerce-studio'
    | 'ai-automation'
    | 'wp-care-desk'
    | 'wp-speed-analytics'
    | 'uk-booking-desk'
    | 'white-label-studio'
    | 'wp-security-lab'
    | 'seo-ai-search-graph'
    | 'gutenberg-system'
    | 'surrey-office-exterior'
    | 'service-booking-systems'
    | 'service-ai-chatbot'
    | 'service-custom-software'
    | 'service-erp-systems'
    | 'service-mobile-apps'
    | 'service-healthcare-solutions';
  imageUrl: string;
  webpUrl: string;
  width: number;
  height: number;
  title: string;
  alt: string;
  caption: string;
  geoLocation: string;
}

const DEFAULT_GEO_LOCATION = 'Nutfield, Surrey, United Kingdom';
const SITE_ORIGIN = 'https://wpcarepoint.co.uk';

export const STUDIO_IMAGES = {
  heroStudio: {
    id: 'hero-studio',
    imageUrl: '/src/assets/images/hero_wp_studio_1795994143557.jpg',
    webpUrl: '/src/assets/images/hero_wp_studio_1795994143557.webp',
    width: 1376,
    height: 768,
    title: 'WPCarePoint UK WordPress Engineering Studio — Surrey',
    alt: 'WPCarePoint Surrey agency desk displaying responsive WordPress theme code alongside modern UI layout',
    caption:
      'Nutfield, Surrey (RH1 4HW) · Serving Redhill, Gatwick, Crawley & the UK',
    geoLocation: DEFAULT_GEO_LOCATION,
  },
  wpArchitecture: {
    id: 'wp-architecture',
    imageUrl: '/src/assets/images/wp_architecture_ui_1795994147316.jpg',
    webpUrl: '/src/assets/images/wp_architecture_ui_1795994147316.webp',
    width: 1200,
    height: 896,
    title: 'Bespoke WordPress Architecture & Gutenberg Block Theme UK',
    alt: 'Custom WordPress Gutenberg block wireframe and clean semantic architecture preview on studio display',
    caption:
      'Clean Gutenberg block themes and semantic builds engineered for UK editorial control',
    geoLocation: DEFAULT_GEO_LOCATION,
  },
  ecommerceStudio: {
    id: 'ecommerce-studio',
    imageUrl: '/src/assets/images/ecommerce_checkout_studio_1795994146946.jpg',
    webpUrl: '/src/assets/images/ecommerce_checkout_studio_1795994146946.webp',
    width: 1200,
    height: 896,
    title: 'UK WooCommerce Checkout & Retail Store Engineering',
    alt: 'WooCommerce UK storefront checkout interface showing GBP pricing, Stripe SCA readiness, and mobile layout',
    caption:
      'Reliable UK WooCommerce retail built for GBP (£), UK VAT rules, Stripe SCA, and HPOS performance',
    geoLocation: DEFAULT_GEO_LOCATION,
  },
  aiAutomation: {
    id: 'ai-automation',
    imageUrl: '/src/assets/images/ai_automation_desk_1795994146398.jpg',
    webpUrl: '/src/assets/images/ai_automation_desk_1795994146398.webp',
    width: 1376,
    height: 768,
    title: 'UK AI Workflow Automation & CRM API Integration Studio',
    alt: 'Two WPCarePoint UK engineers collaborating over API webhook integration and automated CRM workflow diagrams',
    caption:
      'Human-supervised CRM automation and webhook API bridges designed within UK GDPR boundaries',
    geoLocation: DEFAULT_GEO_LOCATION,
  },
  wpCareDesk: {
    id: 'wp-care-desk',
    imageUrl: '/src/assets/images/wp_care_support_desk_1795994146455.jpg',
    webpUrl: '/src/assets/images/wp_care_support_desk_1795994146455.webp',
    width: 1376,
    height: 768,
    title: 'WPCarePoint UK WordPress Maintenance & Care Support Desk',
    alt: 'WPCarePoint WordPress maintenance workstation verifying staging updates, plugin changelogs, and off-site backups',
    caption:
      'Routine WordPress core, theme, and plugin updates checked on isolated staging before production release',
    geoLocation: DEFAULT_GEO_LOCATION,
  },
  wpSpeedAnalytics: {
    id: 'wp-speed-analytics',
    imageUrl: '/src/assets/images/wp_speed_analytics_1795994146824.jpg',
    webpUrl: '/src/assets/images/wp_speed_analytics_1795994146824.webp',
    width: 1376,
    height: 768,
    title: 'WordPress Core Web Vitals & Speed Optimisation Diagnostics UK',
    alt: 'WordPress performance engineering screen displaying LCP, INP, CLS metrics and asset waterfall diagnostics',
    caption:
      'Diagnostic Core Web Vitals tuning across TTFB, database queries, images, and caching exclusions',
    geoLocation: DEFAULT_GEO_LOCATION,
  },
  ukBookingDesk: {
    id: 'uk-booking-desk',
    imageUrl: '/src/assets/images/uk_wordpress_booking_desk_1796933284829.jpg',
    webpUrl: '/src/assets/images/uk_wordpress_booking_desk_1796933284829.webp',
    width: 1376,
    height: 768,
    title: 'Book a UK WordPress or WooCommerce Consultation Slot',
    alt: 'Minimalist UK engineering consultation desk with interactive weekday booking calendar and project scoping notebooks',
    caption:
      'Reserve a structured 15, 30, or 45 minute UK WordPress, WooCommerce, or technical SEO scoping session',
    geoLocation: DEFAULT_GEO_LOCATION,
  },
  whiteLabelStudio: {
    id: 'white-label-studio',
    imageUrl: '/src/assets/images/white_label_agency_studio_1796933255376.jpg',
    webpUrl: '/src/assets/images/white_label_agency_studio_1796933255376.webp',
    width: 1376,
    height: 768,
    title: 'White-Label WordPress Maintenance & Agency Support Studio UK',
    alt: 'Dual UK agency engineering monitors displaying responsive client wireframes and clean WordPress code under white-label delivery',
    caption:
      'NDA-backed white-label WordPress development, staging updates, and branded reports for UK digital agencies',
    geoLocation: DEFAULT_GEO_LOCATION,
  },
  wpSecurityLab: {
    id: 'wp-security-lab',
    imageUrl: '/src/assets/images/wp_security_staging_lab_1796933257458.jpg',
    webpUrl: '/src/assets/images/wp_security_staging_lab_1796933257458.webp',
    width: 1376,
    height: 768,
    title: 'WordPress Security Hardening & Staging Recovery Lab UK',
    alt: 'WordPress security monitoring laptop displaying backup verification beside clean staging server hardware in Surrey',
    caption:
      'Isolated staging verification, malware hardening, encrypted off-site backups, and tested recovery',
    geoLocation: DEFAULT_GEO_LOCATION,
  },
  seoAiSearchGraph: {
    id: 'seo-ai-search-graph',
    imageUrl: '/src/assets/images/seo_ai_search_graph_1796933257258.jpg',
    webpUrl: '/src/assets/images/seo_ai_search_graph_1796933257258.webp',
    width: 1376,
    height: 768,
    title: 'Technical SEO, Schema.org & AI Search Optimisation Architecture UK',
    alt: 'Minimalist studio monitor showing structured Schema.org entity graph and clean UK search crawl architecture',
    caption:
      'Clean Schema.org JSON-LD entity hierarchy, crawl clarity, and AI search optimisation (AIO & GEO)',
    geoLocation: DEFAULT_GEO_LOCATION,
  },
  gutenbergSystem: {
    id: 'gutenberg-system',
    imageUrl: '/src/assets/images/gutenberg_block_system_1796933257519.jpg',
    webpUrl: '/src/assets/images/gutenberg_block_system_1796933257519.webp',
    width: 1200,
    height: 896,
    title: 'WordPress Gutenberg Design System & WCAG 2.2 AA Web Identity UK',
    alt: 'UI design desk showing teal colour token swatches, typography specimen grid, and WordPress Gutenberg layout system',
    caption:
      'WCAG 2.2 AA compliant colour systems, crisp typography scales, and reusable Gutenberg block patterns',
    geoLocation: DEFAULT_GEO_LOCATION,
  },
  surreyOfficeExterior: {
    id: 'surrey-office-exterior',
    imageUrl: '/src/assets/images/surrey_tech_office_exterior_1796933257046.jpg',
    webpUrl: '/src/assets/images/surrey_tech_office_exterior_1796933257046.webp',
    width: 1200,
    height: 896,
    title: 'WPCarePoint Studio Base — Nutfield, Surrey RH1 4HW',
    alt: 'Restored British red-brick and architectural glass technology studio exterior in Surrey surrounded by morning light',
    caption:
      'Based at Robert Denholm House, Nutfield, Surrey (RH1 4HW)—supporting Redhill, Gatwick, Crawley & the UK',
    geoLocation: DEFAULT_GEO_LOCATION,
  },
  serviceBookingSystems: {
    id: 'service-booking-systems',
    imageUrl: '/src/assets/images/service_booking_systems_1798554632366.jpg',
    webpUrl: '/src/assets/images/service_booking_systems_1798554632366.webp',
    width: 1376,
    height: 768,
    title: 'Online Booking & Appointment Scheduling Systems UK',
    alt: 'Minimalist consultation desk showing a laptop with a clean teal scheduling grid for UK online booking and appointment management',
    caption:
      'Structured booking flows with staff availability, calendar sync, automated reminders, and optional deposit handling',
    geoLocation: DEFAULT_GEO_LOCATION,
  },
  serviceAiChatbot: {
    id: 'service-ai-chatbot',
    imageUrl: '/src/assets/images/service_ai_chatbot_1798554633876.jpg',
    webpUrl: '/src/assets/images/service_ai_chatbot_1798554633876.webp',
    width: 1376,
    height: 768,
    title: 'AI Chatbot Development & Guided Enquiry Assistants UK',
    alt: 'Studio widescreen monitor and tablet displaying clean teal conversational assistant interfaces for customer enquiry support',
    caption:
      'Knowledge-grounded website assistants with lead qualification, transparent AI disclosures, and human handover',
    geoLocation: DEFAULT_GEO_LOCATION,
  },
  serviceCustomSoftware: {
    id: 'service-custom-software',
    imageUrl: '/src/assets/images/service_custom_software_1798554635759.jpg',
    webpUrl: '/src/assets/images/service_custom_software_1798554635759.webp',
    width: 1376,
    height: 768,
    title: 'Custom Business Software, Portals & Dashboards UK',
    alt: 'Software engineering desk in a natural-light UK studio displaying modular web application architecture and structured dashboards',
    caption:
      'Custom portals, admin dashboards, and API-connected business applications built in TypeScript and React',
    geoLocation: DEFAULT_GEO_LOCATION,
  },
  serviceErpSystems: {
    id: 'service-erp-systems',
    imageUrl: '/src/assets/images/service_erp_systems_1798554636380.jpg',
    webpUrl: '/src/assets/images/service_erp_systems_1798554636380.webp',
    width: 1376,
    height: 768,
    title: 'ERP & Business Management Systems Architecture UK',
    alt: 'Ultrawide studio display showing a calm teal unified business operations dashboard with inventory grid and workflow nodes',
    caption:
      'Unified operations workflows connecting inventory, CRM, employee processes, reporting, and finance integrations',
    geoLocation: DEFAULT_GEO_LOCATION,
  },
  serviceMobileApps: {
    id: 'service-mobile-apps',
    imageUrl: '/src/assets/images/service_mobile_apps_1798554636056.jpg',
    webpUrl: '/src/assets/images/service_mobile_apps_1798554636056.webp',
    width: 1376,
    height: 768,
    title: 'Cross-Platform Mobile App Development UK',
    alt: 'Two matte frameless smartphones resting on pale travertine stone displaying calm teal mobile application interface cards',
    caption:
      'Cross-platform mobile apps, customer booking companions, and API-connected account interfaces designed for clarity',
    geoLocation: DEFAULT_GEO_LOCATION,
  },
  serviceHealthcareSolutions: {
    id: 'service-healthcare-solutions',
    imageUrl: '/src/assets/images/service_healthcare_solutions_1798554638303.jpg',
    webpUrl: '/src/assets/images/service_healthcare_solutions_1798554638303.webp',
    width: 1376,
    height: 768,
    title: 'Healthcare Website & Software Solutions UK',
    alt: 'Bright contemporary UK private clinic desk with tablet and monitor showing calm teal patient appointment and care-pathway layouts',
    caption:
      'Accessible clinic websites, practitioner directories, appointment scheduling, and privacy-conscious patient portals',
    geoLocation: DEFAULT_GEO_LOCATION,
  },
} as const satisfies Record<string, ImageSeoAsset>;

export const ALL_STUDIO_IMAGES: readonly ImageSeoAsset[] = Object.values(STUDIO_IMAGES);

export function getAbsoluteImageUrl(imageUrl: string): string {
  if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://')) {
    return imageUrl;
  }
  return `${SITE_ORIGIN}${imageUrl.startsWith('/') ? '' : '/'}${imageUrl}`;
}

export function getImageAssetByUrl(imageUrl: string): ImageSeoAsset {
  const cleanUrl = imageUrl.replace(/^https:\/\/wpcarepoint\.co\.uk/i, '');
  return (
    ALL_STUDIO_IMAGES.find((asset) => asset.imageUrl === cleanUrl) ??
    STUDIO_IMAGES.heroStudio
  );
}

const BLOG_SLUG_IMAGE_MAP: Record<string, ImageSeoAsset> = {
  'wordpress-maintenance-checklist-uk': STUDIO_IMAGES.wpCareDesk,
  'woocommerce-core-web-vitals-guide-uk': STUDIO_IMAGES.ecommerceStudio,
  'wordpress-hacked-site-recovery-uk': STUDIO_IMAGES.wpSecurityLab,
  'wordpress-301-redirect-migration-guide-uk': STUDIO_IMAGES.seoAiSearchGraph,
  'woocommerce-vs-custom-ecommerce-uk': STUDIO_IMAGES.ecommerceStudio,
  'woocommerce-checkout-uk-vat-stripe-sca': STUDIO_IMAGES.ecommerceStudio,
  'choose-white-label-wordpress-partner-uk': STUDIO_IMAGES.whiteLabelStudio,
  'gutenberg-block-themes-vs-page-builders-uk': STUDIO_IMAGES.gutenbergSystem,
  'wordpress-speed-audit-ttfb-database-uk': STUDIO_IMAGES.wpSpeedAnalytics,
  'wordpress-ai-search-optimisation-llms-txt-uk': STUDIO_IMAGES.seoAiSearchGraph,
  'wordpress-uk-gdpr-pecr-automation-guide': STUDIO_IMAGES.aiAutomation,
  'wordpress-wcag-22-aa-accessibility-uk': STUDIO_IMAGES.gutenbergSystem,
};

export function getBlogPostImageAsset(slug: string, category?: string): ImageSeoAsset {
  if (BLOG_SLUG_IMAGE_MAP[slug]) {
    return BLOG_SLUG_IMAGE_MAP[slug];
  }
  const cat = (category || '').toLowerCase();
  if (cat.includes('woocommerce') || cat.includes('ecommerce')) {
    return STUDIO_IMAGES.ecommerceStudio;
  }
  if (cat.includes('speed') || cat.includes('performance')) {
    return STUDIO_IMAGES.wpSpeedAnalytics;
  }
  if (cat.includes('security') || cat.includes('maintenance') || cat.includes('care')) {
    return STUDIO_IMAGES.wpSecurityLab;
  }
  if (cat.includes('seo') || cat.includes('ai search')) {
    return STUDIO_IMAGES.seoAiSearchGraph;
  }
  if (cat.includes('automation') || cat.includes('gdpr')) {
    return STUDIO_IMAGES.aiAutomation;
  }
  if (cat.includes('white-label') || cat.includes('agency')) {
    return STUDIO_IMAGES.whiteLabelStudio;
  }
  if (cat.includes('accessibility') || cat.includes('design') || cat.includes('gutenberg')) {
    return STUDIO_IMAGES.gutenbergSystem;
  }
  return STUDIO_IMAGES.heroStudio;
}

export function getServiceSecondaryVisualAsset(routePath: string): ImageSeoAsset {
  switch (routePath) {
    case '/services/website-development/':
      return STUDIO_IMAGES.gutenbergSystem;
    case '/wordpress-speed-optimisation/':
      return STUDIO_IMAGES.wpSecurityLab;
    case '/services/ecommerce-development/':
      return STUDIO_IMAGES.wpArchitecture;
    case '/services/ai-business-automation/':
      return STUDIO_IMAGES.heroStudio;
    case '/services/website-care-support/':
      return STUDIO_IMAGES.wpSecurityLab;
    case '/services/ai-search-optimisation/':
      return STUDIO_IMAGES.wpSpeedAnalytics;
    case '/services/search-engine-optimisation/':
      return STUDIO_IMAGES.wpCareDesk;
    case '/services/custom-web-solutions-integrations/':
      return STUDIO_IMAGES.aiAutomation;
    case '/services/ai-powered-website-development/':
      return STUDIO_IMAGES.seoAiSearchGraph;
    case '/services/branding-brand-identity/':
      return STUDIO_IMAGES.wpArchitecture;
    case '/services/digital-marketing-online-growth/':
      return STUDIO_IMAGES.seoAiSearchGraph;
    case '/services/cybersecurity-website-protection/':
      return STUDIO_IMAGES.wpCareDesk;
    case '/services/booking-appointment-systems/':
      return STUDIO_IMAGES.ukBookingDesk;
    case '/services/ai-chatbot-development/':
      return STUDIO_IMAGES.aiAutomation;
    case '/services/custom-software-development/':
      return STUDIO_IMAGES.wpArchitecture;
    case '/services/erp-business-management-systems/':
      return STUDIO_IMAGES.serviceCustomSoftware;
    case '/services/mobile-app-development/':
      return STUDIO_IMAGES.serviceBookingSystems;
    case '/industries/healthcare-solutions/':
      return STUDIO_IMAGES.serviceBookingSystems;
    default:
      return STUDIO_IMAGES.heroStudio;
  }
}

export function buildImageObjectJsonLd(
  asset: ImageSeoAsset,
  pageUrl: string,
  options?: {
    idSuffix?: string;
    representativeOfPage?: boolean;
    customAlt?: string;
    customCaption?: string;
  }
): Record<string, unknown> {
  const absoluteUrl = getAbsoluteImageUrl(asset.imageUrl);
  const idSuffix = options?.idSuffix || 'primaryimage';
  return {
    '@type': 'ImageObject',
    '@id': `${pageUrl}#${idSuffix}`,
    url: absoluteUrl,
    contentUrl: absoluteUrl,
    name: asset.title,
    caption: options?.customCaption || asset.caption,
    description: options?.customAlt || asset.alt,
    width: asset.width,
    height: asset.height,
    encodingFormat: 'image/jpeg',
    representativeOfPage: options?.representativeOfPage ?? true,
    inLanguage: 'en-GB',
    contentLocation: {
      '@type': 'Place',
      name: asset.geoLocation,
    },
    creator: {
      '@type': 'Organization',
      name: 'WPCarePoint',
      url: 'https://wpcarepoint.co.uk/',
    },
    copyrightHolder: {
      '@type': 'Organization',
      name: 'WPCarePoint',
      url: 'https://wpcarepoint.co.uk/',
    },
  };
}
