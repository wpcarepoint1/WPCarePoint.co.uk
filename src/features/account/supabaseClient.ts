/**
 * WPCarePoint Customer Account Portal — Lazy Supabase Client Factory
 *
 * Security boundary:
 *   - Reads ONLY public browser environment variables:
 *       VITE_SUPABASE_URL
 *       VITE_SUPABASE_ANON_KEY
 *   - NEVER references, imports, or accepts a service_role key.
 *   - NEVER throws at module import time when Supabase is unconfigured so the
 *     existing password-only Express admin & public CMS continue unaffected.
 */

import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export interface SupabaseConfigStatus {
  configured: boolean;
  hasUrl: boolean;
  hasAnonKey: boolean;
  missingVars: string[];
}

let cachedClient: SupabaseClient | null = null;
let cachedSignature = '';

function readPublicEnv(): { url: string; anonKey: string } {
  const env =
    typeof import.meta !== 'undefined' &&
    (import.meta as unknown as { env?: Record<string, unknown> }).env
      ? (import.meta as unknown as { env: Record<string, unknown> }).env
      : {};

  const url =
    typeof env.VITE_SUPABASE_URL === 'string'
      ? env.VITE_SUPABASE_URL.trim()
      : '';
  const anonKey =
    typeof env.VITE_SUPABASE_ANON_KEY === 'string'
      ? env.VITE_SUPABASE_ANON_KEY.trim()
      : '';

  return { url, anonKey };
}

/**
 * Reports whether the public Supabase credentials required by the customer
 * account portal are present. Safe to call in both browser and Node.
 */
export function getSupabaseConfigStatus(): SupabaseConfigStatus {
  const { url, anonKey } = readPublicEnv();
  const hasUrl = url.length > 0 && /^https?:\/\//i.test(url);
  const hasAnonKey = anonKey.length > 0;
  const missingVars: string[] = [];

  if (!hasUrl) {
    missingVars.push('VITE_SUPABASE_URL');
  }
  if (!hasAnonKey) {
    missingVars.push('VITE_SUPABASE_ANON_KEY');
  }

  return {
    configured: hasUrl && hasAnonKey,
    hasUrl,
    hasAnonKey,
    missingVars,
  };
}

/**
 * Returns a memoised Supabase client for customer account authentication,
 * or `null` when `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` are absent.
 */
export function getSupabaseClient(): SupabaseClient | null {
  const { url, anonKey } = readPublicEnv();
  const status = getSupabaseConfigStatus();
  if (!status.configured) {
    return null;
  }

  const signature = `${url}|${anonKey.slice(0, 12)}`;
  if (cachedClient && cachedSignature === signature) {
    return cachedClient;
  }

  cachedClient = createClient(url, anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
    },
  });
  cachedSignature = signature;

  return cachedClient;
}

/**
 * Clears the cached client instance (useful for testing or environment resets).
 */
export function resetSupabaseClientCache(): void {
  cachedClient = null;
  cachedSignature = '';
}
