/**
 * WPCarePoint Customer Account Portal — Supabase Service
 *
 * Uses the configured browser Supabase client (anon key only).
 * Never stores, requests, or exposes any service_role key.
 * Profile provisioning and updates execute server-side inside
 * SECURITY DEFINER PostgreSQL RPCs.
 */

import type { SupabaseClient } from '@supabase/supabase-js';
import {
  ACCOUNT_LOGIN_ROUTE,
  sanitizeReturnPath,
  validateCustomerProfileDraft,
} from './accountHelpers';
import { getSupabaseClient } from './supabaseClient';
import type { CustomerProfile } from './types';

export type AccountServiceErrorCode =
  | 'not_configured'
  | 'unauthenticated'
  | 'forbidden'
  | 'conflict'
  | 'validation_error'
  | 'invalid_response'
  | 'rpc_error';

export class AccountServiceError extends Error {
  readonly code: AccountServiceErrorCode;
  readonly dbCode?: string;

  constructor(code: AccountServiceErrorCode, message: string, dbCode?: string) {
    super(message);
    this.name = 'AccountServiceError';
    this.code = code;
    this.dbCode = dbCode;
  }
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function mapAuthOrRpcError(error: {
  message?: string;
  code?: string;
}): AccountServiceError {
  const message = String(error.message ?? 'Account operation failed.');
  const lower = message.toLowerCase();

  if (lower.includes('forbidden') || lower.includes('administrator privileges')) {
    return new AccountServiceError('forbidden', message, error.code);
  }
  if (lower.includes('authentication required') || error.code === '42501') {
    return new AccountServiceError('unauthenticated', message, error.code);
  }
  if (lower.includes('already exists') || error.code === '23505') {
    return new AccountServiceError('conflict', message, error.code);
  }
  if (lower.includes('invalid') || lower.includes('must be')) {
    return new AccountServiceError('validation_error', message, error.code);
  }
  return new AccountServiceError('rpc_error', message, error.code);
}

function resolveClient(injected?: SupabaseClient | null): SupabaseClient {
  const client = injected ?? getSupabaseClient();
  if (!client) {
    throw new AccountServiceError(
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
    throw new AccountServiceError(
      'invalid_response',
      'Received an unexpected customer profile response.',
    );
  }
  return raw as unknown as CustomerProfile;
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
        throw new AccountServiceError(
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
        throw new AccountServiceError(
          'validation_error',
          'Full name must be between 2 and 120 characters.',
        );
      }
      if (!email || !email.includes('@')) {
        throw new AccountServiceError(
          'validation_error',
          'Enter a valid email address.',
        );
      }
      if (input.password.length < 8) {
        throw new AccountServiceError(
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
        throw new AccountServiceError(
          'validation_error',
          'Enter a valid email address to receive a password reset link.',
        );
      }
      const { error } = await getClient().auth.resetPasswordForEmail(
        cleanEmail,
        {
          redirectTo: buildOAuthRedirectUrl('/account/'),
        },
      );
      if (error) {
        throw mapAuthOrRpcError(error);
      }
    },

    async signOut(): Promise<void> {
      const client = injectedClient ?? getSupabaseClient();
      if (!client) return;
      const { error } = await client.auth.signOut();
      if (error) {
        throw mapAuthOrRpcError(error);
      }
    },

    async ensureCustomerProfile(
      fullName?: string | null,
    ): Promise<CustomerProfile> {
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
        const firstErr =
          Object.values(check.errors)[0] ?? 'Invalid profile details.';
        throw new AccountServiceError('validation_error', firstErr);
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
  };
}

export const accountService = createAccountService();
