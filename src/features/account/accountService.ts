/**
 * WPCarePoint Customer Account Portal & Affiliate Applications — Supabase Service
 * Task: WPCP-P2.66-V01
 *
 * Uses the existing configured browser Supabase client (anon key only).
 * Never stores, requests, or exposes any service_role key.
 * All role assignments, status transitions, and approvals execute server-side
 * inside SECURITY DEFINER PostgreSQL RPCs.
 */

import type { SupabaseClient } from '@supabase/supabase-js';
import { AffiliateServiceError } from '../affiliate/affiliateService';
import { getAffiliateSupabaseClient } from '../affiliate/supabaseClient';
import {
  ACCOUNT_LOGIN_ROUTE,
  sanitizeReturnPath,
  validateAffiliateApplicationDraft,
  validateCustomerProfileDraft,
} from './accountHelpers';
import type {
  AffiliateApplicationAdminRow,
  ApproveApplicationResult,
  CustomerAffiliateStatus,
  CustomerProfile,
  RejectApplicationResult,
  RequestResubmissionResult,
  SubmitAffiliateApplicationInput,
  SubmitAffiliateApplicationResult,
} from './types';

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function mapAuthOrRpcError(error: { message?: string; code?: string }): AffiliateServiceError {
  const message = String(error.message ?? 'Account operation failed.');
  const lower = message.toLowerCase();

  if (lower.includes('forbidden') || lower.includes('administrator privileges')) {
    return new AffiliateServiceError('forbidden', message, error.code);
  }
  if (lower.includes('authentication required') || error.code === '42501') {
    return new AffiliateServiceError('unauthenticated', message, error.code);
  }
  if (
    lower.includes('already have an affiliate application') ||
    lower.includes('already exists') ||
    error.code === '23505'
  ) {
    return new AffiliateServiceError('conflict', message, error.code);
  }
  if (
    lower.includes('invalid') ||
    lower.includes('must be') ||
    lower.includes('must agree') ||
    lower.includes('select between') ||
    lower.includes('re-application is currently closed')
  ) {
    return new AffiliateServiceError('validation_error', message, error.code);
  }
  return new AffiliateServiceError('rpc_error', message, error.code);
}

function resolveClient(injected?: SupabaseClient | null): SupabaseClient {
  const client = injected ?? getAffiliateSupabaseClient();
  if (!client) {
    throw new AffiliateServiceError(
      'not_configured',
      'Supabase environment variables (VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY) are not configured.',
    );
  }
  return client;
}

function assertCustomerProfileShape(raw: unknown): CustomerProfile {
  if (
    !isPlainObject(raw) ||
    typeof raw.user_id !== 'string' ||
    typeof raw.email !== 'string' ||
    typeof raw.full_name !== 'string' ||
    raw.account_type !== 'customer'
  ) {
    throw new AffiliateServiceError(
      'invalid_response',
      'Received an unexpected customer profile response.',
    );
  }
  return raw as unknown as CustomerProfile;
}

function assertAffiliateStatusShape(raw: unknown): CustomerAffiliateStatus {
  if (
    !isPlainObject(raw) ||
    typeof raw.status !== 'string' ||
    typeof raw.can_apply !== 'boolean' ||
    typeof raw.can_access_dashboard !== 'boolean'
  ) {
    throw new AffiliateServiceError(
      'invalid_response',
      'Received an unexpected affiliate status response.',
    );
  }
  return raw as unknown as CustomerAffiliateStatus;
}

export function buildOAuthRedirectUrl(returnPath?: string | null): string {
  const safePath = sanitizeReturnPath(returnPath);
  if (typeof window === 'undefined') {
    return `${ACCOUNT_LOGIN_ROUTE}?returnTo=${encodeURIComponent(safePath)}`;
  }
  const url = new URL(ACCOUNT_LOGIN_ROUTE, window.location.origin);
  url.searchParams.set('returnTo', safePath);
  return url.toString();
}

export function createAccountService(injectedClient?: SupabaseClient | null) {
  const getClient = () => resolveClient(injectedClient);

  return {
    // ------------------------------------------------------------------
    // Supabase Auth (Customers — Google OAuth + Email/Password)
    // ------------------------------------------------------------------
    async signInWithGoogle(returnPath?: string | null): Promise<void> {
      const redirectTo = buildOAuthRedirectUrl(returnPath);
      const { error } = await getClient().auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo,
          queryParams: {
            prompt: 'select_account',
          },
        },
      });
      if (error) {
        throw mapAuthOrRpcError(error);
      }
    },

    async signInWithEmail(email: string, password: string): Promise<void> {
      const cleanEmail = email.trim().toLowerCase();
      if (!cleanEmail || !password) {
        throw new AffiliateServiceError(
          'validation_error',
          'Email address and password are required.',
        );
      }
      const { error } = await getClient().auth.signInWithPassword({
        email: cleanEmail,
        password,
      });
      if (error) {
        throw mapAuthOrRpcError(error);
      }
    },

    async registerWithEmail(input: {
      fullName: string;
      email: string;
      password: string;
      returnPath?: string | null;
    }): Promise<{ needsEmailConfirmation: boolean }> {
      const fullName = input.fullName.trim();
      const email = input.email.trim().toLowerCase();

      if (fullName.length < 2 || fullName.length > 120) {
        throw new AffiliateServiceError(
          'validation_error',
          'Full name must be between 2 and 120 characters.',
        );
      }
      if (!email || !email.includes('@')) {
        throw new AffiliateServiceError(
          'validation_error',
          'Enter a valid email address.',
        );
      }
      if (input.password.length < 8) {
        throw new AffiliateServiceError(
          'validation_error',
          'Password must be at least 8 characters long.',
        );
      }

      const { data, error } = await getClient().auth.signUp({
        email,
        password: input.password,
        options: {
          emailRedirectTo: buildOAuthRedirectUrl(input.returnPath),
          data: {
            full_name: fullName,
          },
        },
      });

      if (error) {
        throw mapAuthOrRpcError(error);
      }

      return { needsEmailConfirmation: !data.session };
    },

    async sendPasswordReset(email: string): Promise<void> {
      const cleanEmail = email.trim().toLowerCase();
      if (!cleanEmail || !cleanEmail.includes('@')) {
        throw new AffiliateServiceError(
          'validation_error',
          'Enter a valid email address to receive a password reset link.',
        );
      }
      const { error } = await getClient().auth.resetPasswordForEmail(cleanEmail, {
        redirectTo: buildOAuthRedirectUrl('/account/'),
      });
      if (error) {
        throw mapAuthOrRpcError(error);
      }
    },

    async signOut(): Promise<void> {
      const client = injectedClient ?? getAffiliateSupabaseClient();
      if (!client) return;
      const { error } = await client.auth.signOut();
      if (error) {
        throw mapAuthOrRpcError(error);
      }
    },

    // ------------------------------------------------------------------
    // Customer Profile & Affiliate Application RPCs
    // ------------------------------------------------------------------
    async ensureCustomerProfile(fullName?: string | null): Promise<CustomerProfile> {
      const { data, error } = await getClient().rpc('customer_ensure_profile', {
        p_full_name: fullName?.trim() || null,
      });
      if (error) {
        throw mapAuthOrRpcError(error);
      }
      return assertCustomerProfileShape(data);
    },

    async updateCustomerProfile(input: {
      fullName: string;
      countryCode: string;
      companyName: string;
      websiteUrl: string;
    }): Promise<CustomerProfile> {
      const check = validateCustomerProfileDraft(input);
      if (!check.valid || !check.value) {
        const firstErr = Object.values(check.errors)[0] ?? 'Invalid profile details.';
        throw new AffiliateServiceError('validation_error', firstErr);
      }

      const { data, error } = await getClient().rpc('customer_update_profile', {
        p_full_name: check.value.fullName,
        p_country_code: check.value.countryCode,
        p_company_name: check.value.companyName,
        p_website_url: check.value.websiteUrl,
      });
      if (error) {
        throw mapAuthOrRpcError(error);
      }
      return assertCustomerProfileShape(data);
    },

    async getMyAffiliateStatus(): Promise<CustomerAffiliateStatus> {
      const { data, error } = await getClient().rpc('customer_get_my_affiliate_status');
      if (error) {
        throw mapAuthOrRpcError(error);
      }
      return assertAffiliateStatusShape(data);
    },

    async submitAffiliateApplication(
      input: SubmitAffiliateApplicationInput,
    ): Promise<SubmitAffiliateApplicationResult> {
      const check = validateAffiliateApplicationDraft({
        applicantName: input.applicantName,
        countryCode: input.countryCode,
        preferredMarket: input.preferredMarket,
        websiteUrl: input.websiteUrl ?? '',
        promotionChannels: input.promotionChannels,
        audienceDescription: input.audienceDescription ?? '',
        relevantExperience: input.relevantExperience,
        applicationReason: input.applicationReason,
        termsAccepted: input.termsAccepted,
      });
      if (!check.valid || !check.value) {
        const firstErr =
          Object.values(check.errors)[0] ?? 'Please complete all required application fields.';
        throw new AffiliateServiceError('validation_error', firstErr);
      }

      const { data, error } = await getClient().rpc('customer_submit_affiliate_application', {
        p_applicant_name: check.value.applicantName,
        p_country_code: check.value.countryCode,
        p_preferred_market: check.value.preferredMarket,
        p_promotion_channels: check.value.promotionChannels,
        p_relevant_experience: check.value.relevantExperience,
        p_application_reason: check.value.applicationReason,
        p_terms_accepted: true,
        p_website_url: check.value.websiteUrl ?? null,
        p_audience_description: check.value.audienceDescription ?? null,
      });
      if (error) {
        throw mapAuthOrRpcError(error);
      }
      if (!isPlainObject(data) || typeof data.id !== 'string' || data.status !== 'pending_review') {
        throw new AffiliateServiceError(
          'invalid_response',
          'Received an unexpected affiliate application submission response.',
        );
      }
      return data as unknown as SubmitAffiliateApplicationResult;
    },

    // ------------------------------------------------------------------
    // Authorised Admin Application Review RPCs (/69admin only)
    // ------------------------------------------------------------------
    async adminListApplications(): Promise<AffiliateApplicationAdminRow[]> {
      const { data, error } = await getClient().rpc('affiliate_admin_list_applications');
      if (error) {
        throw mapAuthOrRpcError(error);
      }
      if (!Array.isArray(data)) {
        throw new AffiliateServiceError(
          'invalid_response',
          'Received an unexpected affiliate applications response.',
        );
      }
      return data as AffiliateApplicationAdminRow[];
    },

    async adminApproveApplication(input: {
      applicationId: string;
      adminInternalNote?: string | null;
    }): Promise<ApproveApplicationResult> {
      const id = input.applicationId.trim();
      if (!id) {
        throw new AffiliateServiceError('validation_error', 'Application ID is required.');
      }
      const { data, error } = await getClient().rpc('affiliate_admin_approve_application', {
        p_application_id: id,
        p_admin_internal_note: input.adminInternalNote?.trim() || null,
      });
      if (error) {
        throw mapAuthOrRpcError(error);
      }
      if (
        !isPlainObject(data) ||
        typeof data.application_id !== 'string' ||
        data.status !== 'approved' ||
        typeof data.referral_code !== 'string'
      ) {
        throw new AffiliateServiceError(
          'invalid_response',
          'Received an unexpected application approval response.',
        );
      }
      return data as unknown as ApproveApplicationResult;
    },

    async adminRequestResubmission(input: {
      applicationId: string;
      applicantInstructions: string;
      adminInternalNote?: string | null;
    }): Promise<RequestResubmissionResult> {
      const id = input.applicationId.trim();
      const instructions = input.applicantInstructions.trim();
      if (!id) {
        throw new AffiliateServiceError('validation_error', 'Application ID is required.');
      }
      if (instructions.length < 10 || instructions.length > 1000) {
        throw new AffiliateServiceError(
          'validation_error',
          'Provide applicant-safe resubmission instructions (10 to 1,000 characters).',
        );
      }
      const { data, error } = await getClient().rpc('affiliate_admin_request_resubmission', {
        p_application_id: id,
        p_applicant_instructions: instructions,
        p_admin_internal_note: input.adminInternalNote?.trim() || null,
      });
      if (error) {
        throw mapAuthOrRpcError(error);
      }
      if (
        !isPlainObject(data) ||
        typeof data.application_id !== 'string' ||
        data.status !== 'resubmit_required'
      ) {
        throw new AffiliateServiceError(
          'invalid_response',
          'Received an unexpected resubmission request response.',
        );
      }
      return data as unknown as RequestResubmissionResult;
    },

    async adminRejectApplication(input: {
      applicationId: string;
      applicantReason: string;
      adminInternalNote?: string | null;
      allowResubmission: boolean;
    }): Promise<RejectApplicationResult> {
      const id = input.applicationId.trim();
      const reason = input.applicantReason.trim();
      if (!id) {
        throw new AffiliateServiceError('validation_error', 'Application ID is required.');
      }
      if (reason.length < 3 || reason.length > 1000) {
        throw new AffiliateServiceError(
          'validation_error',
          'Provide an applicant-visible rejection explanation (3 to 1,000 characters).',
        );
      }
      const { data, error } = await getClient().rpc('affiliate_admin_reject_application', {
        p_application_id: id,
        p_applicant_reason: reason,
        p_admin_internal_note: input.adminInternalNote?.trim() || null,
        p_allow_resubmission: Boolean(input.allowResubmission),
      });
      if (error) {
        throw mapAuthOrRpcError(error);
      }
      if (
        !isPlainObject(data) ||
        typeof data.application_id !== 'string' ||
        data.status !== 'rejected'
      ) {
        throw new AffiliateServiceError(
          'invalid_response',
          'Received an unexpected application rejection response.',
        );
      }
      return data as unknown as RejectApplicationResult;
    },
  };
}

export const accountService = createAccountService();
