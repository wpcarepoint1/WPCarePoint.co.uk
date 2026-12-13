import type { DedicatedServicePageConfig } from './servicePageTypes';
import { AI_POWERED_WEBSITE_DEV_PAGE_DATA } from './services/ai-powered-website-development';
import { BRANDING_IDENTITY_PAGE_DATA } from './services/branding-brand-identity';
import { CUSTOM_WEB_SOLUTIONS_PAGE_DATA } from './services/custom-web-solutions-integrations';
import { DIGITAL_MARKETING_GROWTH_PAGE_DATA } from './services/digital-marketing-online-growth';
import { SEARCH_ENGINE_OPTIMISATION_PAGE_DATA } from './services/search-engine-optimisation';

export {
  AI_POWERED_WEBSITE_DEV_PAGE_DATA,
  BRANDING_IDENTITY_PAGE_DATA,
  CUSTOM_WEB_SOLUTIONS_PAGE_DATA,
  DIGITAL_MARKETING_GROWTH_PAGE_DATA,
  SEARCH_ENGINE_OPTIMISATION_PAGE_DATA,
};

export const SUPPORTING_SERVICE_PAGES: DedicatedServicePageConfig[] = [
  SEARCH_ENGINE_OPTIMISATION_PAGE_DATA,
  CUSTOM_WEB_SOLUTIONS_PAGE_DATA,
  AI_POWERED_WEBSITE_DEV_PAGE_DATA,
  BRANDING_IDENTITY_PAGE_DATA,
  DIGITAL_MARKETING_GROWTH_PAGE_DATA,
];
