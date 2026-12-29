import type { DedicatedServicePageConfig } from './servicePageTypes';

export function normalizeAppPath(pathname: string): string {
  const cleaned = pathname.trim().toLowerCase();
  if (cleaned === '' || cleaned === '/') return '/';
  return cleaned.endsWith('/') ? cleaned : `${cleaned}/`;
}

export async function loadDedicatedServicePage(
  pathname: string
): Promise<DedicatedServicePageConfig | undefined> {
  const norm = normalizeAppPath(pathname);

  switch (norm) {
    case '/services/website-development/': {
      const mod = await import('./services/website-development');
      return mod.WEBSITE_DEVELOPMENT_PAGE_DATA;
    }
    case '/wordpress-speed-optimisation/': {
      const mod = await import('./services/wordpress-speed-optimisation');
      return mod.WP_SPEED_OPTIMISATION_PAGE_DATA;
    }
    case '/services/ecommerce-development/': {
      const mod = await import('./services/ecommerce-development');
      return mod.ECOMMERCE_DEVELOPMENT_PAGE_DATA;
    }
    case '/services/ai-business-automation/': {
      const mod = await import('./services/ai-business-automation');
      return mod.AI_AUTOMATION_PAGE_DATA;
    }
    case '/services/website-care-support/': {
      const mod = await import('./services/website-care-support');
      return mod.WEBSITE_CARE_SUPPORT_PAGE_DATA;
    }
    case '/services/ai-search-optimisation/': {
      const mod = await import('./services/ai-search-optimisation');
      return mod.AI_SEARCH_OPTIMISATION_PAGE_DATA;
    }
    case '/services/search-engine-optimisation/': {
      const mod = await import('./services/search-engine-optimisation');
      return mod.SEARCH_ENGINE_OPTIMISATION_PAGE_DATA;
    }
    case '/services/custom-web-solutions-integrations/': {
      const mod = await import('./services/custom-web-solutions-integrations');
      return mod.CUSTOM_WEB_SOLUTIONS_PAGE_DATA;
    }
    case '/services/ai-powered-website-development/': {
      const mod = await import('./services/ai-powered-website-development');
      return mod.AI_POWERED_WEBSITE_DEV_PAGE_DATA;
    }
    case '/services/branding-brand-identity/': {
      const mod = await import('./services/branding-brand-identity');
      return mod.BRANDING_IDENTITY_PAGE_DATA;
    }
    case '/services/digital-marketing-online-growth/': {
      const mod = await import('./services/digital-marketing-online-growth');
      return mod.DIGITAL_MARKETING_GROWTH_PAGE_DATA;
    }
    case '/services/cybersecurity-website-protection/': {
      const mod = await import('./services/cybersecurity-website-protection');
      return mod.CYBERSECURITY_WEBSITE_PROTECTION_PAGE_DATA;
    }
    case '/services/booking-appointment-systems/': {
      const mod = await import('./services/booking-appointment-systems');
      return mod.BOOKING_APPOINTMENT_SYSTEMS_PAGE_DATA;
    }
    case '/services/ai-chatbot-development/': {
      const mod = await import('./services/ai-chatbot-development');
      return mod.AI_CHATBOT_DEVELOPMENT_PAGE_DATA;
    }
    case '/services/custom-software-development/': {
      const mod = await import('./services/custom-software-development');
      return mod.CUSTOM_SOFTWARE_DEVELOPMENT_PAGE_DATA;
    }
    case '/services/erp-business-management-systems/': {
      const mod = await import('./services/erp-business-management-systems');
      return mod.ERP_BUSINESS_MANAGEMENT_PAGE_DATA;
    }
    case '/services/mobile-app-development/': {
      const mod = await import('./services/mobile-app-development');
      return mod.MOBILE_APP_DEVELOPMENT_PAGE_DATA;
    }
    case '/industries/healthcare-solutions/': {
      const mod = await import('./services/healthcare-solutions');
      return mod.HEALTHCARE_SOLUTIONS_PAGE_DATA;
    }
    default:
      return undefined;
  }
}

export function isKnownServicePath(pathname: string): boolean {
  const norm = normalizeAppPath(pathname);
  return (
    norm === '/services/website-development/' ||
    norm === '/wordpress-speed-optimisation/' ||
    norm === '/services/ecommerce-development/' ||
    norm === '/services/ai-business-automation/' ||
    norm === '/services/website-care-support/' ||
    norm === '/services/ai-search-optimisation/' ||
    norm === '/services/search-engine-optimisation/' ||
    norm === '/services/custom-web-solutions-integrations/' ||
    norm === '/services/ai-powered-website-development/' ||
    norm === '/services/branding-brand-identity/' ||
    norm === '/services/digital-marketing-online-growth/' ||
    norm === '/services/cybersecurity-website-protection/' ||
    norm === '/services/booking-appointment-systems/' ||
    norm === '/services/ai-chatbot-development/' ||
    norm === '/services/custom-software-development/' ||
    norm === '/services/erp-business-management-systems/' ||
    norm === '/services/mobile-app-development/' ||
    norm === '/industries/healthcare-solutions/'
  );
}
