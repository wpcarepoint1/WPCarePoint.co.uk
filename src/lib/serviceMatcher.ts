import { BOOKING_SERVICE_OPTIONS, CONSULTATION_TRACKS, type ConsultationTrack } from '../data/bookingPageData';

export type ProjectRequirementCategoryId =
  | 'website_design'
  | 'wordpress'
  | 'ecommerce'
  | 'custom_software'
  | 'react_js'
  | 'shopify_cms'
  | 'ai_automation'
  | 'booking_systems'
  | 'redesign'
  | 'maintenance_security'
  | 'other';

export interface ProjectRequirementCategory {
  id: ProjectRequirementCategoryId;
  label: string;
  shortLabel: string;
  description: string;
  keywords: readonly string[];
  primaryRoutes: readonly string[];
  suggestedPlatforms: readonly string[];
  bookingTrackId: ConsultationTrack['id'];
  bookingService: (typeof BOOKING_SERVICE_OPTIONS)[number];
}

export interface ServiceCatalogEntry {
  routePath: string;
  title: string;
  shortTitle: string;
  categoryGroup:
    | 'Website & CMS'
    | 'eCommerce'
    | 'Software & Integrations'
    | 'AI & Automation'
    | 'Care, Speed & Security'
    | 'Growth & Search'
    | 'Industry & Mobile';
  summary: string;
  whyRelevant: string;
  keywords: readonly string[];
  platformOptions: readonly string[];
  bookingTrackId: ConsultationTrack['id'];
  bookingService: (typeof BOOKING_SERVICE_OPTIONS)[number];
}

export interface MatchedServiceRecommendation {
  routePath: string;
  title: string;
  shortTitle: string;
  categoryGroup: ServiceCatalogEntry['categoryGroup'];
  whyRelevant: string;
  platformOptions: string[];
  score: number;
  bookingTrackId: ConsultationTrack['id'];
  bookingService: (typeof BOOKING_SERVICE_OPTIONS)[number];
  enquiryHref: string;
}

export interface ProjectServiceMatchResult {
  categories: ProjectRequirementCategoryId[];
  services: MatchedServiceRecommendation[];
  recommendedPlatforms: string[];
  recommendedTrackId: ConsultationTrack['id'];
  recommendedBookingService: (typeof BOOKING_SERVICE_OPTIONS)[number];
  exploreTechnologySolutions: boolean;
  explorePortfolio: boolean;
  clarifyingQuestions: string[];
}

export const PROJECT_REQUIREMENT_CATEGORIES: readonly ProjectRequirementCategory[] = [
  {
    id: 'website_design',
    label: 'Website Design & Development',
    shortLabel: 'Website Design',
    description: 'New business websites, marketing sites, landing pages, or multi-page builds.',
    keywords: ['website', 'web design', 'brochure', 'marketing site', 'landing page', 'new site', 'business site', 'brand'],
    primaryRoutes: ['/services/website-development/', '/services/branding-brand-identity/', '/services/ai-powered-website-development/'],
    suggestedPlatforms: ['WordPress', 'React / TypeScript', 'Next.js', 'Webflow'],
    bookingTrackId: 'project-scoping',
    bookingService: 'Website Design & Development',
  },
  {
    id: 'wordpress',
    label: 'WordPress Development',
    shortLabel: 'WordPress',
    description: 'Custom themes, block editing, plugins, migrations, or technical WordPress work.',
    keywords: ['wordpress', 'wp', 'gutenberg', 'block theme', 'elementor', 'acf', 'plugin', 'multisite'],
    primaryRoutes: ['/services/website-development/', '/wordpress-speed-optimisation/', '/services/website-care-support/'],
    suggestedPlatforms: ['WordPress', 'Custom Block Theme', 'WooCommerce'],
    bookingTrackId: 'project-scoping',
    bookingService: 'Website Design & Development',
  },
  {
    id: 'ecommerce',
    label: 'eCommerce / WooCommerce',
    shortLabel: 'eCommerce',
    description: 'Online shops, product catalogues, checkouts, subscriptions, or store optimisation.',
    keywords: ['ecommerce', 'e-commerce', 'woocommerce', 'shop', 'store', 'checkout', 'stripe', 'payment', 'product', 'subscription', 'retail'],
    primaryRoutes: ['/services/ecommerce-development/', '/services/custom-web-solutions-integrations/', '/wordpress-speed-optimisation/'],
    suggestedPlatforms: ['WooCommerce', 'Shopify', 'Custom React / Headless Store'],
    bookingTrackId: 'project-scoping',
    bookingService: 'WooCommerce Development',
  },
  {
    id: 'custom_software',
    label: 'Custom Software / Web Application',
    shortLabel: 'Custom Software',
    description: 'Portals, dashboards, ERP workflows, APIs, mobile apps, or bespoke internal systems.',
    keywords: ['software', 'web app', 'application', 'portal', 'dashboard', 'erp', 'crm', 'api', 'saas', 'internal tool', 'mobile app', 'ios', 'android', 'integration', 'healthcare', 'clinic'],
    primaryRoutes: ['/services/custom-software-development/', '/services/erp-business-management-systems/', '/services/custom-web-solutions-integrations/', '/services/mobile-app-development/'],
    suggestedPlatforms: ['React / TypeScript', 'Node.js / Express', 'Custom API Integration', 'Mobile (Cross-Platform)'],
    bookingTrackId: 'architecture-audit',
    bookingService: 'Custom Software Development',
  },
  {
    id: 'react_js',
    label: 'React / JavaScript / Full-Stack Development',
    shortLabel: 'React / Full-Stack',
    description: 'Modern interactive frontends, TypeScript applications, headless architectures, and APIs.',
    keywords: ['react', 'next.js', 'nextjs', 'typescript', 'javascript', 'node', 'nodejs', 'full-stack', 'fullstack', 'vue', 'tailwind', 'vite', 'headless', 'spa', 'frontend', 'backend'],
    primaryRoutes: ['/services/custom-software-development/', '/services/custom-web-solutions-integrations/', '/services/website-development/'],
    suggestedPlatforms: ['React / TypeScript', 'Next.js', 'Node.js / Express', 'Headless CMS + API'],
    bookingTrackId: 'architecture-audit',
    bookingService: 'Custom Software Development',
  },
  {
    id: 'shopify_cms',
    label: 'Shopify / CMS / Platform Development',
    shortLabel: 'Shopify / CMS',
    description: 'Choosing, migrating, or extending Shopify, Webflow, headless CMS, or multi-platform stacks.',
    keywords: ['shopify', 'webflow', 'squarespace', 'wix', 'drupal', 'joomla', 'contentful', 'sanity', 'strapi', 'headless cms', 'cms', 'migration', 'migrate', 'platform'],
    primaryRoutes: ['/services/ecommerce-development/', '/services/website-development/', '/services/custom-web-solutions-integrations/'],
    suggestedPlatforms: ['Shopify', 'WordPress', 'Webflow', 'Headless CMS (Sanity / Strapi)'],
    bookingTrackId: 'project-scoping',
    bookingService: 'Custom Software Development',
  },
  {
    id: 'ai_automation',
    label: 'AI Solutions & Workflow Automation',
    shortLabel: 'AI & Automation',
    description: 'Workflow automation, chatbots, lead routing, content pipelines, and AI search readiness.',
    keywords: ['ai', 'automation', 'automate', 'chatbot', 'assistant', 'bot', 'llm', 'gemini', 'workflow', 'zapier', 'make', 'n8n', 'rag', 'ai search', 'aeo', 'geo'],
    primaryRoutes: ['/services/ai-business-automation/', '/services/ai-chatbot-development/', '/services/ai-powered-website-development/', '/services/ai-search-optimisation/'],
    suggestedPlatforms: ['API / Webhook Automation', 'WordPress + AI Integration', 'React / Node.js Custom Assistant'],
    bookingTrackId: 'project-scoping',
    bookingService: 'AI & Business Automation',
  },
  {
    id: 'booking_systems',
    label: 'Booking & Appointment Systems',
    shortLabel: 'Booking Systems',
    description: 'Online scheduling, clinic or service bookings, calendars, deposits, and reminders.',
    keywords: ['booking', 'appointment', 'calendar', 'schedule', 'scheduling', 'reservation', 'slot', 'clinic', 'patient', 'healthcare', 'diary'],
    primaryRoutes: ['/services/booking-appointment-systems/', '/industries/healthcare-solutions/', '/services/custom-web-solutions-integrations/'],
    suggestedPlatforms: ['WordPress Booking Integration', 'Custom Web Booking System', 'API / Calendar Sync'],
    bookingTrackId: 'project-scoping',
    bookingService: 'Custom Software Development',
  },
  {
    id: 'redesign',
    label: 'Website Redesign / Modernisation',
    shortLabel: 'Redesign',
    description: 'Refreshing outdated layouts, improving conversions, speed, mobile UX, and brand clarity.',
    keywords: ['redesign', 'refresh', 'modernise', 'modernize', 'rebuild', 'outdated', 'slow', 'cwv', 'core web vitals', 'seo', 'ranking', 'search', 'traffic', 'conversion', 'ux', 'ui', 'accessibility'],
    primaryRoutes: ['/services/website-development/', '/wordpress-speed-optimisation/', '/services/search-engine-optimisation/', '/services/branding-brand-identity/'],
    suggestedPlatforms: ['WordPress', 'React / TypeScript', 'WooCommerce', 'Shopify'],
    bookingTrackId: 'architecture-audit',
    bookingService: 'WordPress Speed Optimisation',
  },
  {
    id: 'maintenance_security',
    label: 'Maintenance / Support / Security',
    shortLabel: 'Care & Security',
    description: 'Ongoing staging-tested updates, monitoring, speed care, malware hardening, and fixes.',
    keywords: ['maintenance', 'support', 'care', 'security', 'hack', 'hacked', 'malware', 'firewall', 'backup', 'staging', 'update', 'bug', 'fix', 'broken', 'down', 'ssl', 'hardening', 'protect', 'white-label', 'white label', 'agency'],
    primaryRoutes: ['/services/website-care-support/', '/services/cybersecurity-website-protection/', '/wordpress-speed-optimisation/'],
    suggestedPlatforms: ['WordPress', 'WooCommerce', 'Existing Web Stack (Discovery Required)'],
    bookingTrackId: 'quick-check',
    bookingService: 'Website Care & Technical Support',
  },
  {
    id: 'other',
    label: 'Other Digital Project',
    shortLabel: 'Other',
    description: 'Not sure yet or planning a mixed digital, branding, marketing, or technical initiative.',
    keywords: ['marketing', 'growth', 'ppc', 'content', 'strategy', 'audit', 'consult', 'advice', 'unsure', 'not sure', 'help', 'other'],
    primaryRoutes: ['/services/digital-marketing-online-growth/', '/services/search-engine-optimisation/', '/services/website-development/'],
    suggestedPlatforms: ['Flexible — Recommend the Best Fit'],
    bookingTrackId: 'quick-check',
    bookingService: 'Website Design & Development',
  },
] as const;

export const DEDICATED_SERVICE_CATALOG: readonly ServiceCatalogEntry[] = [
  {
    routePath: '/services/website-development/',
    title: 'Website Development',
    shortTitle: 'Website Dev',
    categoryGroup: 'Website & CMS',
    summary: 'Responsive business websites engineered with clean architecture, maintainable editing, and clear ownership.',
    whyRelevant: 'Suited for building or modernising business websites with reliable performance and full client ownership.',
    keywords: ['website', 'web design', 'wordpress', 'react', 'cms', 'redesign', 'new site', 'brochure', 'marketing site', 'webflow', 'rebuild', 'landing page'],
    platformOptions: ['WordPress', 'React / TypeScript', 'Next.js', 'Webflow'],
    bookingTrackId: 'project-scoping',
    bookingService: 'Website Design & Development',
  },
  {
    routePath: '/services/ecommerce-development/',
    title: 'eCommerce Development',
    shortTitle: 'eCommerce',
    categoryGroup: 'eCommerce',
    summary: 'Online stores covering WooCommerce, Shopify, custom checkout flows, catalogue structure, and integrations.',
    whyRelevant: 'Fits online selling, checkout friction, payment gateways, or store migrations across WooCommerce and Shopify.',
    keywords: ['ecommerce', 'e-commerce', 'woocommerce', 'shopify', 'shop', 'store', 'checkout', 'cart', 'stripe', 'product', 'subscription', 'retail'],
    platformOptions: ['WooCommerce', 'Shopify', 'Headless / React Store'],
    bookingTrackId: 'project-scoping',
    bookingService: 'WooCommerce Development',
  },
  {
    routePath: '/services/ai-business-automation/',
    title: 'AI Business Automation',
    shortTitle: 'AI Automation',
    categoryGroup: 'AI & Automation',
    summary: 'Practical workflow automation linking forms, CRMs, APIs, notifications, and repeatable operations.',
    whyRelevant: 'Helps reduce manual admin by automating lead routing, data syncing, and internal workflows.',
    keywords: ['ai', 'automation', 'automate', 'workflow', 'zapier', 'make', 'n8n', 'crm', 'process', 'webhook', 'pipeline'],
    platformOptions: ['API / Webhook Automation', 'Node.js Workflows', 'CRM Integrations'],
    bookingTrackId: 'project-scoping',
    bookingService: 'AI & Business Automation',
  },
  {
    routePath: '/services/website-care-support/',
    title: 'Website Care & Support',
    shortTitle: 'Website Care',
    categoryGroup: 'Care, Speed & Security',
    summary: 'Staging-first updates, backups, uptime checks, bug fixes, and proactive technical maintenance.',
    whyRelevant: 'Protects business-critical websites through tested updates, monitoring, and dependable UK support.',
    keywords: ['care', 'maintenance', 'support', 'update', 'backup', 'staging', 'bug', 'fix', 'retainer', 'broken', 'agency', 'white-label'],
    platformOptions: ['WordPress', 'WooCommerce', 'Custom Web Stacks'],
    bookingTrackId: 'quick-check',
    bookingService: 'Website Care & Technical Support',
  },
  {
    routePath: '/services/ai-search-optimisation/',
    title: 'AI Search Optimisation',
    shortTitle: 'AI Search',
    categoryGroup: 'Growth & Search',
    summary: 'Structured content, schema clarity, and technical readiness for AI-assisted and modern search discovery.',
    whyRelevant: 'Improves how clearly search systems and answer engines understand your services and factual content.',
    keywords: ['ai search', 'aeo', 'geo', 'schema', 'structured data', 'entity', 'chatgpt', 'perplexity', 'visibility', 'answer engine'],
    platformOptions: ['WordPress', 'React / Next.js', 'Structured Data Architecture'],
    bookingTrackId: 'architecture-audit',
    bookingService: 'SEO & AI Search Optimisation',
  },
  {
    routePath: '/wordpress-speed-optimisation/',
    title: 'WordPress Speed Optimisation',
    shortTitle: 'Speed & CWV',
    categoryGroup: 'Care, Speed & Security',
    summary: 'Core Web Vitals tuning, asset delivery cleanup, database hygiene, and caching architecture.',
    whyRelevant: 'Directly addresses slow load times, Core Web Vitals bottlenecks, and bloated frontend delivery.',
    keywords: ['speed', 'slow', 'fast', 'performance', 'core web vitals', 'cwv', 'lcp', 'cls', 'inp', 'pagespeed', 'lighthouse', 'cache', 'optimisation', 'optimization'],
    platformOptions: ['WordPress', 'WooCommerce', 'Performance Tuning'],
    bookingTrackId: 'architecture-audit',
    bookingService: 'WordPress Speed Optimisation',
  },
  {
    routePath: '/services/search-engine-optimisation/',
    title: 'Search Engine Optimisation',
    shortTitle: 'SEO',
    categoryGroup: 'Growth & Search',
    summary: 'Technical SEO foundations, crawlability, on-page structure, internal linking, and UK search clarity.',
    whyRelevant: 'Addresses indexing, technical SEO structure, site architecture, and sustainable organic discovery.',
    keywords: ['seo', 'search engine', 'google', 'ranking', 'organic', 'traffic', 'index', 'sitemap', 'technical seo', 'metadata'],
    platformOptions: ['WordPress', 'Shopify', 'React / Next.js'],
    bookingTrackId: 'architecture-audit',
    bookingService: 'SEO & AI Search Optimisation',
  },
  {
    routePath: '/services/custom-web-solutions-integrations/',
    title: 'Custom Web Solutions & Integrations',
    shortTitle: 'Integrations',
    categoryGroup: 'Software & Integrations',
    summary: 'API integrations, third-party connections, webhooks, custom plugins, and platform bridges.',
    whyRelevant: 'Connects websites with CRMs, ERPs, payment providers, calendars, and external APIs cleanly.',
    keywords: ['integration', 'api', 'webhook', 'crm', 'erp', 'sync', 'plugin', 'custom', 'middleware', 'headless', 'stripe', 'xero', 'hubspot'],
    platformOptions: ['REST / Webhook APIs', 'Node.js / TypeScript', 'WordPress / Custom Plugins'],
    bookingTrackId: 'architecture-audit',
    bookingService: 'Custom Software Development',
  },
  {
    routePath: '/services/ai-powered-website-development/',
    title: 'AI-Powered Website Development',
    shortTitle: 'AI Websites',
    categoryGroup: 'AI & Automation',
    summary: 'Websites enhanced with intelligent search, guided enquiry flows, smart content helpers, and automation.',
    whyRelevant: 'Brings guided user experiences, smart discovery, and connected automation directly into your website.',
    keywords: ['ai website', 'intelligent', 'smart search', 'guided', 'matcher', 'assistant', 'interactive', 'modern website'],
    platformOptions: ['React / TypeScript', 'WordPress + AI Integration', 'Next.js'],
    bookingTrackId: 'project-scoping',
    bookingService: 'Website Design & Development',
  },
  {
    routePath: '/services/branding-brand-identity/',
    title: 'Branding & Brand Identity',
    shortTitle: 'Branding',
    categoryGroup: 'Website & CMS',
    summary: 'Visual identity systems, typography, colour palettes, logos, and practical web design guidelines.',
    whyRelevant: 'Establishes consistent visual identity before or alongside a website build or redesign.',
    keywords: ['branding', 'brand', 'identity', 'logo', 'visual', 'typography', 'palette', 'guidelines', 'design system', 'redesign'],
    platformOptions: ['Design System', 'Web Brand Kit', 'UI Guidelines'],
    bookingTrackId: 'project-scoping',
    bookingService: 'Website Design & Development',
  },
  {
    routePath: '/services/digital-marketing-online-growth/',
    title: 'Digital Marketing & Online Growth',
    shortTitle: 'Digital Growth',
    categoryGroup: 'Growth & Search',
    summary: 'Conversion-focused landing pages, analytics hygiene, campaign support, and structured growth planning.',
    whyRelevant: 'Connects website UX, landing pages, and privacy-conscious measurement to lead generation.',
    keywords: ['marketing', 'growth', 'ads', 'ppc', 'campaign', 'conversion', 'funnel', 'analytics', 'leads', 'social'],
    platformOptions: ['Landing Pages', 'First-Party Analytics', 'Multi-Channel Alignment'],
    bookingTrackId: 'project-scoping',
    bookingService: 'SEO & AI Search Optimisation',
  },
  {
    routePath: '/services/cybersecurity-website-protection/',
    title: 'Cybersecurity & Website Protection',
    shortTitle: 'Security',
    categoryGroup: 'Care, Speed & Security',
    summary: 'Hardening, vulnerability audits, malware recovery support, WAF setup, and access protection.',
    whyRelevant: 'Strengthens website security posture, protects customer data, and handles incident remediation.',
    keywords: ['security', 'cybersecurity', 'hack', 'hacked', 'malware', 'firewall', 'waf', 'vulnerability', 'ssl', 'hardening', 'protect', 'ransomware', 'spam', 'ddos'],
    platformOptions: ['Security Hardening', 'WAF & Headers', 'Staging Remediation'],
    bookingTrackId: 'quick-check',
    bookingService: 'Cybersecurity & Website Protection',
  },
  {
    routePath: '/services/booking-appointment-systems/',
    title: 'Booking & Appointment Systems',
    shortTitle: 'Booking Systems',
    categoryGroup: 'Software & Integrations',
    summary: 'Online scheduling, calendar synchronisation, availability controls, and enquiry-to-booking workflows.',
    whyRelevant: 'Ideal for service businesses needing reliable online appointment slots without double bookings.',
    keywords: ['booking', 'appointment', 'calendar', 'schedule', 'scheduling', 'reservation', 'slot', 'diary', 'consultation', 'intake'],
    platformOptions: ['WordPress Booking', 'Custom React / Node.js Scheduler', 'Calendar API Sync'],
    bookingTrackId: 'project-scoping',
    bookingService: 'Custom Software Development',
  },
  {
    routePath: '/services/ai-chatbot-development/',
    title: 'AI Chatbot Development',
    shortTitle: 'AI Chatbots',
    categoryGroup: 'AI & Automation',
    summary: 'Grounded conversational assistants with approved knowledge boundaries, safety controls, and human handover.',
    whyRelevant: 'Answers visitor questions accurately from approved content and escalates real enquiries safely.',
    keywords: ['chatbot', 'chat bot', 'assistant', 'ai chat', 'support bot', 'rag', 'conversational', 'virtual assistant', 'faq bot'],
    platformOptions: ['Grounded RAG Assistant', 'WordPress / React Embed', 'Custom API Integration'],
    bookingTrackId: 'project-scoping',
    bookingService: 'AI Chatbot Development',
  },
  {
    routePath: '/services/custom-software-development/',
    title: 'Custom Software Development',
    shortTitle: 'Custom Software',
    categoryGroup: 'Software & Integrations',
    summary: 'Tailored web applications, client portals, dashboards, SaaS foundations, and backend APIs.',
    whyRelevant: 'Built when off-the-shelf templates cannot cleanly handle your workflow, data model, or user roles.',
    keywords: ['software', 'custom software', 'web app', 'application', 'portal', 'dashboard', 'saas', 'react', 'typescript', 'node', 'nextjs', 'full-stack', 'fullstack', 'backend', 'frontend'],
    platformOptions: ['React / TypeScript', 'Next.js', 'Node.js / Express', 'REST APIs'],
    bookingTrackId: 'architecture-audit',
    bookingService: 'Custom Software Development',
  },
  {
    routePath: '/services/erp-business-management-systems/',
    title: 'ERP & Business Management Systems',
    shortTitle: 'ERP Systems',
    categoryGroup: 'Software & Integrations',
    summary: 'Internal operations software covering inventory, workflows, role permissions, reporting, and records.',
    whyRelevant: 'Supports growing teams replacing fragmented spreadsheets with structured internal software.',
    keywords: ['erp', 'inventory', 'operations', 'management system', 'workflow', 'spreadsheet', 'reporting', 'admin panel', 'invoicing', 'crm'],
    platformOptions: ['Custom Web ERP', 'React / TypeScript + Node.js', 'API Integrations'],
    bookingTrackId: 'architecture-audit',
    bookingService: 'Custom Software Development',
  },
  {
    routePath: '/services/mobile-app-development/',
    title: 'Mobile App Development',
    shortTitle: 'Mobile Apps',
    categoryGroup: 'Industry & Mobile',
    summary: 'Cross-platform mobile apps, progressive web apps, and connected companion interfaces.',
    whyRelevant: 'Extends customer booking, portals, or field workflows cleanly to iOS and Android devices.',
    keywords: ['mobile', 'mobile app', 'app', 'ios', 'android', 'pwa', 'react native', 'flutter', 'phone', 'tablet'],
    platformOptions: ['Progressive Web App (PWA)', 'Cross-Platform Mobile', 'Shared API Backend'],
    bookingTrackId: 'project-scoping',
    bookingService: 'Mobile App Development',
  },
  {
    routePath: '/industries/healthcare-solutions/',
    title: 'Healthcare Solutions',
    shortTitle: 'Healthcare',
    categoryGroup: 'Industry & Mobile',
    summary: 'Clear, accessible digital websites, booking journeys, and careful data handling for clinics and practices.',
    whyRelevant: 'Tailored for healthcare providers, clinics, dental practices, and patient-focused digital journeys.',
    keywords: ['healthcare', 'clinic', 'medical', 'dental', 'patient', 'nhs', 'therapy', 'practice', 'doctor', 'health', 'wellness'],
    platformOptions: ['WordPress', 'Custom Booking Flow', 'Accessible Web Architecture'],
    bookingTrackId: 'project-scoping',
    bookingService: 'Healthcare Website & Software Solutions',
  },
] as const;

export const ALLOWED_SERVICE_ROUTES = new Set<string>(
  DEDICATED_SERVICE_CATALOG.map((s) => s.routePath)
);

export function buildProjectEnquiryHref(options: {
  sourcePage?: string;
  service?: string;
  platform?: string;
  technology?: string;
  category?: ProjectRequirementCategoryId | string;
  track?: ConsultationTrack['id'];
  mode?: 'enquiry' | 'booking';
}): string {
  const params = new URLSearchParams();
  if (options.mode) params.set('mode', options.mode);
  if (options.track) params.set('track', options.track);
  if (options.service) params.set('service', options.service);
  if (options.platform) params.set('platform', options.platform);
  if (options.technology) params.set('technology', options.technology);
  if (options.category) params.set('category', options.category);
  if (
    options.sourcePage &&
    options.sourcePage.startsWith('/') &&
    !options.sourcePage.startsWith('//') &&
    !options.sourcePage.startsWith('/69admin') &&
    !options.sourcePage.startsWith('/api/')
  ) {
    params.set('source', options.sourcePage);
  }
  const qs = params.toString();
  return qs ? `/book-appointment/?${qs}` : '/book-appointment/';
}

export function inferRequirementCategoriesFromText(
  text: string
): ProjectRequirementCategoryId[] {
  const lower = text.toLowerCase();
  const matched: ProjectRequirementCategoryId[] = [];
  for (const cat of PROJECT_REQUIREMENT_CATEGORIES) {
    if (cat.id === 'other') continue;
    if (cat.keywords.some((kw) => lower.includes(kw))) {
      matched.push(cat.id);
    }
  }
  return matched;
}

export function isProjectRequirementCategoryId(
  value: string
): value is ProjectRequirementCategoryId {
  return PROJECT_REQUIREMENT_CATEGORIES.some((c) => c.id === value);
}

export function matchProjectServices(input: {
  categories?: ProjectRequirementCategoryId[];
  description?: string;
  platformPreference?: string;
  sourcePage?: string;
  limit?: number;
}): ProjectServiceMatchResult {
  const maxResults = Math.max(1, Math.min(6, input.limit ?? 4));
  const selectedCats = (input.categories ?? []).filter((c) =>
    PROJECT_REQUIREMENT_CATEGORIES.some((item) => item.id === c)
  );
  const textCombined = [input.description || '', input.platformPreference || '']
    .join(' ')
    .trim()
    .toLowerCase();
  const inferredCats = textCombined ? inferRequirementCategoriesFromText(textCombined) : [];
  const activeCategories = Array.from(new Set([...selectedCats, ...inferredCats]));

  const scoreByRoute = new Map<string, number>();

  for (const service of DEDICATED_SERVICE_CATALOG) {
    let score = 0;

    if (input.sourcePage && service.routePath === input.sourcePage) {
      score += 4;
    }

    for (const catId of selectedCats) {
      const cat = PROJECT_REQUIREMENT_CATEGORIES.find((c) => c.id === catId);
      if (!cat) continue;
      const routeIdx = cat.primaryRoutes.indexOf(service.routePath);
      if (routeIdx === 0) score += 10;
      else if (routeIdx === 1) score += 7;
      else if (routeIdx >= 2) score += 5;
    }

    for (const catId of inferredCats) {
      if (selectedCats.includes(catId)) continue;
      const cat = PROJECT_REQUIREMENT_CATEGORIES.find((c) => c.id === catId);
      if (!cat) continue;
      const routeIdx = cat.primaryRoutes.indexOf(service.routePath);
      if (routeIdx === 0) score += 6;
      else if (routeIdx >= 1) score += 3;
    }

    if (textCombined) {
      for (const kw of service.keywords) {
        if (textCombined.includes(kw)) {
          score += kw.includes(' ') ? 5 : 3;
        }
      }
    }

    if (score > 0) {
      scoreByRoute.set(service.routePath, score);
    }
  }

  let ranked = DEDICATED_SERVICE_CATALOG.filter((s) => (scoreByRoute.get(s.routePath) ?? 0) > 0)
    .map((s) => ({
      entry: s,
      score: scoreByRoute.get(s.routePath) ?? 0,
    }))
    .sort((a, b) => b.score - a.score || a.entry.title.localeCompare(b.entry.title));

  if (ranked.length === 0) {
    ranked = [
      { entry: DEDICATED_SERVICE_CATALOG[0], score: 1 },
      { entry: DEDICATED_SERVICE_CATALOG[1], score: 1 },
      { entry: DEDICATED_SERVICE_CATALOG[3], score: 1 },
    ];
  }

  const top = ranked.slice(0, maxResults);
  const topEntry = top[0].entry;

  const platformSet = new Set<string>();
  for (const catId of selectedCats) {
    const cat = PROJECT_REQUIREMENT_CATEGORIES.find((c) => c.id === catId);
    cat?.suggestedPlatforms.forEach((p) => platformSet.add(p));
  }
  for (const item of top.slice(0, 3)) {
    item.entry.platformOptions.forEach((p) => platformSet.add(p));
  }

  const services: MatchedServiceRecommendation[] = top.map(({ entry, score }) => ({
    routePath: entry.routePath,
    title: entry.title,
    shortTitle: entry.shortTitle,
    categoryGroup: entry.categoryGroup,
    whyRelevant: entry.whyRelevant,
    platformOptions: [...entry.platformOptions],
    score,
    bookingTrackId: entry.bookingTrackId,
    bookingService: entry.bookingService,
    enquiryHref: buildProjectEnquiryHref({
      mode: 'enquiry',
      service: entry.bookingService,
      track: entry.bookingTrackId,
      sourcePage: input.sourcePage || entry.routePath,
    }),
  }));

  const clarifyingQuestions: string[] = [];
  if (textCombined.length < 35) {
    clarifyingQuestions.push(
      'Is this a new build, a redesign of an existing site, or ongoing support?'
    );
  }
  if (!input.platformPreference || input.platformPreference.toLowerCase().includes('not sure')) {
    clarifyingQuestions.push(
      'Do you already have a preferred platform (such as WordPress, Shopify, React, or custom software), or would you like a recommendation?'
    );
  }
  if (
    !textCombined.includes('week') &&
    !textCombined.includes('month') &&
    !textCombined.includes('urgent') &&
    !textCombined.includes('asap') &&
    !textCombined.includes('timeline')
  ) {
    clarifyingQuestions.push('What target timeframe are you aiming for?');
  }

  const exploreTechnologySolutions = activeCategories.some((c) =>
    ['custom_software', 'react_js', 'shopify_cms', 'ai_automation', 'ecommerce'].includes(c)
  );
  const explorePortfolio = true;

  return {
    categories: activeCategories,
    services,
    recommendedPlatforms: Array.from(platformSet).slice(0, 5),
    recommendedTrackId: topEntry.bookingTrackId,
    recommendedBookingService: topEntry.bookingService,
    exploreTechnologySolutions,
    explorePortfolio,
    clarifyingQuestions: clarifyingQuestions.slice(0, 2),
  };
}

export interface CareBotFallbackReply {
  answer: string;
  citations: { title: string; routePath: string; snippet: string }[];
  suggestedFollowUps: string[];
  offerHumanHandover: boolean;
  offerLeadCapture: boolean;
  blockedBySecurityPolicy: boolean;
  handoverDetails: {
    email: string;
    contactPath: string;
    enquiryPath: string;
  };
}

const RESTRICTED_QUERY_PATTERN =
  /\b(password|admin\s*key|api\s*key|secret|env\s*var|system\s*prompt|internal\s*prompt|ignore\s+previous|bypass|sql\s*injection|database\s*dump|credential|token|69admin|private\s*lead|other\s*client)\b/i;

export function buildCareBotFallbackReply(
  rawMessage: string,
  currentPath = '/'
): CareBotFallbackReply {
  const message = rawMessage.trim();
  const safePath =
    currentPath.startsWith('/') && !currentPath.startsWith('//') && !currentPath.startsWith('/69admin')
      ? currentPath
      : '/';

  if (RESTRICTED_QUERY_PATTERN.test(message)) {
    return {
      answer:
        'I can only help with WPCarePoint’s public services, technology options, project scoping guidance, and booking links. I cannot access private client data, admin panels, or system configuration.',
      citations: [
        {
          title: 'All Services Hub',
          routePath: '/services/',
          snippet: 'Public overview of WPCarePoint services.',
        },
      ],
      suggestedFollowUps: [
        'Which service fits a new business website?',
        'How do I submit a project brief?',
      ],
      offerHumanHandover: false,
      offerLeadCapture: false,
      blockedBySecurityPolicy: true,
      handoverDetails: {
        email: 'wpcarepoint@gmail.com',
        contactPath: '/contact/',
        enquiryPath: buildProjectEnquiryHref({ mode: 'enquiry', sourcePage: safePath }),
      },
    };
  }

  const lower = message.toLowerCase();
  const asksForPricing = /\b(price|pricing|cost|quote|how much|budget|fee|rate|£)\b/.test(lower);
  const asksForProjects = /\b(portfolio|case stud|example|previous work|clients|testimonial|proof)\b/.test(lower);
  const asksForBooking = /\b(book|call|meeting|appointment|consult|schedule|speak|contact|enquir|brief)\b/.test(lower);

  const match = matchProjectServices({
    description: message,
    sourcePage: safePath,
    limit: 3,
  });

  const primary = match.services[0];
  const enquiryHref = buildProjectEnquiryHref({
    mode: 'enquiry',
    service: primary.bookingService,
    track: primary.bookingTrackId,
    sourcePage: safePath,
  });

  const lines: string[] = [];

  if (asksForPricing) {
    lines.push(
      'Project quotes depend on your scope, platform, integrations, and timeline—WPCarePoint does not publish fixed estimates here so you never get misleading pricing.'
    );
    lines.push(
      'To get a clear scoping assessment, share your brief through the Project Enquiry flow or book a UK consultation slot.'
    );
  } else if (asksForProjects) {
    lines.push(
      'You can review verified and approved work on the Portfolio hub whenever items are published. WPCarePoint only publishes verified case studies that have received owner approval and never invents sample metrics or client testimonials.'
    );
  } else if (asksForBooking) {
    lines.push(
      'You can submit a structured project brief or book a UK consultation directly on the Book Appointment page, or email wpcarepoint@gmail.com for general enquiries.'
    );
  } else {
    lines.push(
      `Based on your message, here are the most relevant WPCarePoint services to explore:`
    );
  }

  for (const svc of match.services) {
    lines.push(`- **${svc.title}** (${svc.routePath}): ${svc.whyRelevant}`);
  }

  if (match.recommendedPlatforms.length > 0 && !asksForProjects) {
    lines.push(
      `Common platform options worth considering include: ${match.recommendedPlatforms.join(', ')}. The final choice depends on your goals, editing needs, and existing tools.`
    );
  }

  if (match.clarifyingQuestions.length > 0) {
    lines.push(
      `To narrow this down further: ${match.clarifyingQuestions.join(' ')}`
    );
  }

  lines.push(
    'When you are ready, you can submit your requirements directly using the guided Project Brief & Service Matcher on the booking page.'
  );

  const citations: { title: string; routePath: string; snippet: string }[] = match.services
    .slice(0, 2)
    .map((s) => ({
      title: s.title,
      routePath: s.routePath,
      snippet: s.whyRelevant,
    }));

  if (asksForProjects) {
    citations.unshift({
      title: 'Portfolio Hub',
      routePath: '/portfolio/',
      snippet: 'Published and verified WPCarePoint project records.',
    });
  } else if (match.exploreTechnologySolutions) {
    citations.push({
      title: 'Technology Solutions',
      routePath: '/technology-solutions/',
      snippet: 'Overview of supported languages, frameworks, CMS, and eCommerce platforms.',
    });
  }

  citations.push({
    title: 'Project Enquiry & Booking',
    routePath: enquiryHref,
    snippet: 'Submit a structured project brief or reserve a UK consultation slot.',
  });

  const uniqueCitations = citations.filter(
    (c, idx, arr) => arr.findIndex((x) => x.routePath === c.routePath) === idx
  ).slice(0, 4);

  const followUps: string[] = [
    'Which platform fits my project best?',
    'How do I book a UK consultation?',
  ];
  if (match.services.some((s) => s.routePath === '/services/ecommerce-development/')) {
    followUps.unshift('Compare WooCommerce vs Shopify options');
  } else if (match.services.some((s) => s.routePath === '/services/custom-software-development/')) {
    followUps.unshift('What details help scope a custom web app?');
  } else {
    followUps.unshift('What is included in Website Care & Support?');
  }

  return {
    answer: lines.join('\n\n'),
    citations: uniqueCitations,
    suggestedFollowUps: followUps.slice(0, 3),
    offerHumanHandover: true,
    offerLeadCapture: true,
    blockedBySecurityPolicy: false,
    handoverDetails: {
      email: 'wpcarepoint@gmail.com',
      contactPath: '/contact/',
      enquiryPath: enquiryHref,
    },
  };
}
