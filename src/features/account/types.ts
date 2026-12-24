/**
 * WPCarePoint Unified Customer Account & Affiliate Entitlement — Types
 * Task: WPCP-P2.67-V01 (Stage 2 Local Repository Only)
 *
 * Mirrors public.customer_profiles, public.affiliate_applications, and RPC
 * payloads defined in supabase/migrations/20261224000500_*.sql and 000600_*.sql.
 */

import type { AffiliateMarket } from '../affiliate/types';

export type CustomerAccountType = 'customer';

export type CustomerAccountStatus = 'active' | 'suspended';

export type AccountDashboardSection = 'overview' | 'profile' | 'services' | 'affiliate';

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

export type AffiliateApplicationDbStatus =
  | 'pending_review'
  | 'resubmit_required'
  | 'approved'
  | 'rejected'
  | 'withdrawn';

export type CustomerAffiliateAccessStatus =
  | 'not_applied'
  | 'pending_review'
  | 'resubmit_required'
  | 'approved'
  | 'rejected'
  | 'suspended';

/**
 * Applicant-safe subset returned by customer_get_my_affiliate_status().
 * Never contains admin_internal_note or reviewer UUID.
 */
export interface AffiliateApplicationPublic {
  id: string;
  applicant_name: string;
  applicant_email: string;
  country_code: string;
  preferred_market: AffiliateMarket;
  website_url: string | null;
  promotion_channels: string[];
  audience_description?: string | null;
  relevant_experience: string;
  application_reason: string;
  terms_accepted: boolean;
  terms_accepted_at: string;
  status: AffiliateApplicationDbStatus;
  reviewed_at: string | null;
  applicant_resubmission_instructions?: string | null;
  applicant_rejection_reason: string | null;
  resubmission_allowed: boolean;
  previous_application_id?: string | null;
  created_at: string;
  updated_at: string;
}

export interface AffiliateApplicationHistoryItem {
  id: string;
  status: AffiliateApplicationDbStatus;
  preferred_market: AffiliateMarket;
  country_code: string;
  created_at: string;
  reviewed_at: string | null;
  applicant_resubmission_instructions: string | null;
  applicant_rejection_reason: string | null;
  previous_application_id: string | null;
}

export interface ApprovedAffiliateSummary {
  id: string;
  referral_code: string;
  display_name: string;
  is_active: boolean;
}

export interface CustomerAffiliateStatus {
  account_type?: CustomerAccountType;
  status: CustomerAffiliateAccessStatus;
  can_apply: boolean;
  can_access_dashboard: boolean;
  application: AffiliateApplicationPublic | null;
  application_history?: AffiliateApplicationHistoryItem[];
  affiliate: ApprovedAffiliateSummary | null;
}

export interface SubmitAffiliateApplicationInput {
  applicantName: string;
  countryCode: string;
  preferredMarket: AffiliateMarket;
  websiteUrl?: string | null;
  promotionChannels: string[];
  audienceDescription?: string | null;
  relevantExperience: string;
  applicationReason: string;
  termsAccepted: boolean;
}

export interface SubmitAffiliateApplicationResult {
  id: string;
  status: 'pending_review';
  preferred_market: AffiliateMarket;
  country_code: string;
  previous_application_id?: string | null;
  created_at: string;
}

/**
 * Admin-only application row returned by affiliate_admin_list_applications().
 */
export interface AffiliateApplicationAdminRow {
  id: string;
  user_id: string;
  applicant_name: string;
  applicant_email: string;
  country_code: string;
  preferred_market: AffiliateMarket;
  website_url: string | null;
  promotion_channels: string[];
  audience_description?: string | null;
  relevant_experience: string;
  application_reason: string;
  terms_accepted: boolean;
  terms_accepted_at: string;
  status: AffiliateApplicationDbStatus;
  affiliate_id: string | null;
  affiliate_referral_code: string | null;
  affiliate_is_active: boolean | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  admin_internal_note: string | null;
  applicant_resubmission_instructions?: string | null;
  applicant_rejection_reason: string | null;
  resubmission_allowed: boolean;
  previous_application_id?: string | null;
  customer_account_status: CustomerAccountStatus | null;
  customer_company_name: string | null;
  created_at: string;
  updated_at: string;
}

export interface ApproveApplicationResult {
  application_id: string;
  status: 'approved';
  affiliate_id: string;
  referral_code: string;
  reviewed_at: string;
}

export interface RequestResubmissionResult {
  application_id: string;
  status: 'resubmit_required';
  resubmission_allowed: boolean;
  reviewed_at: string;
}

export interface RejectApplicationResult {
  application_id: string;
  status: 'rejected';
  resubmission_allowed: boolean;
  reviewed_at: string;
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
