import type { DedicatedServicePageConfig } from './servicePageTypes';
import { CYBERSECURITY_WEBSITE_PROTECTION_PAGE_DATA } from './services/cybersecurity-website-protection';
import { BOOKING_APPOINTMENT_SYSTEMS_PAGE_DATA } from './services/booking-appointment-systems';
import { AI_CHATBOT_DEVELOPMENT_PAGE_DATA } from './services/ai-chatbot-development';
import { CUSTOM_SOFTWARE_DEVELOPMENT_PAGE_DATA } from './services/custom-software-development';
import { ERP_BUSINESS_MANAGEMENT_PAGE_DATA } from './services/erp-business-management-systems';
import { MOBILE_APP_DEVELOPMENT_PAGE_DATA } from './services/mobile-app-development';
import { HEALTHCARE_SOLUTIONS_PAGE_DATA } from './services/healthcare-solutions';

export {
  CYBERSECURITY_WEBSITE_PROTECTION_PAGE_DATA,
  BOOKING_APPOINTMENT_SYSTEMS_PAGE_DATA,
  AI_CHATBOT_DEVELOPMENT_PAGE_DATA,
  CUSTOM_SOFTWARE_DEVELOPMENT_PAGE_DATA,
  ERP_BUSINESS_MANAGEMENT_PAGE_DATA,
  MOBILE_APP_DEVELOPMENT_PAGE_DATA,
  HEALTHCARE_SOLUTIONS_PAGE_DATA,
};

export const EXPANDED_SERVICE_PAGES: Record<string, DedicatedServicePageConfig> = {
  '/services/cybersecurity-website-protection/': CYBERSECURITY_WEBSITE_PROTECTION_PAGE_DATA,
  '/services/booking-appointment-systems/': BOOKING_APPOINTMENT_SYSTEMS_PAGE_DATA,
  '/services/ai-chatbot-development/': AI_CHATBOT_DEVELOPMENT_PAGE_DATA,
  '/services/custom-software-development/': CUSTOM_SOFTWARE_DEVELOPMENT_PAGE_DATA,
  '/services/erp-business-management-systems/': ERP_BUSINESS_MANAGEMENT_PAGE_DATA,
  '/services/mobile-app-development/': MOBILE_APP_DEVELOPMENT_PAGE_DATA,
  '/industries/healthcare-solutions/': HEALTHCARE_SOLUTIONS_PAGE_DATA,
};

export const EXPANDED_SERVICE_PAGE_LIST: DedicatedServicePageConfig[] =
  Object.values(EXPANDED_SERVICE_PAGES);
