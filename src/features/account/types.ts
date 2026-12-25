/**
 * WPCarePoint Customer Account Portal — Domain Types
 *
 * Single standard account role (`customer`).
 */

export type CustomerAccountType = 'customer';

export type CustomerAccountStatus = 'active' | 'suspended';

export type AccountDashboardSection = 'overview' | 'profile' | 'services';

export interface CustomerProfile {
  user_id: string;
  email: string;
  full_name: string;
  account_type: CustomerAccountType;
  account_status: CustomerAccountStatus;
  country_code: string | null;
  company_name: string | null;
  website_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface CustomerProfileDraft {
  fullName: string;
  countryCode: string;
  companyName: string;
  websiteUrl: string;
}

export interface WpcarepointServiceOffering {
  id: string;
  category: string;
  title: string;
  summary: string;
  href: string;
  ctaLabel: string;
  group: 'core' | 'specialist';
}
