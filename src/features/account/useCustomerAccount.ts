/**
 * WPCarePoint Customer Account Portal — Authenticated Account Hook
 *
 * Manages Supabase Auth sessions (Google OAuth + email/password) and
 * idempotently provisions normal customer_profiles rows via RPC.
 * Never grants elevated privileges client-side.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { AccountServiceError, accountService } from './accountService';
import {
  getSupabaseClient,
  getSupabaseConfigStatus,
  type SupabaseConfigStatus,
} from './supabaseClient';
import type { CustomerProfile } from './types';

export type CustomerAccountAuthState =
  | 'unconfigured'
  | 'loading'
  | 'unauthenticated'
  | 'ready'
  | 'error';

export function useCustomerAccount() {
  const [configStatus] = useState<SupabaseConfigStatus>(() =>
    getSupabaseConfigStatus(),
  );
  const [authState, setAuthState] = useState<CustomerAccountAuthState>(() =>
    configStatus.configured ? 'loading' : 'unconfigured',
  );
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<CustomerProfile | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const loadSeqRef = useRef(0);
  const mutationLockRef = useRef(false);

  const loadAccountData = useCallback(
    async (isBackground = false) => {
      const seq = ++loadSeqRef.current;
      if (!configStatus.configured) {
        setAuthState('unconfigured');
        return;
      }

      if (isBackground) setRefreshing(true);
      else setAuthState('loading');
      setErrorMessage(null);

      try {
        const ensuredProfile = await accountService.ensureCustomerProfile();
        if (seq !== loadSeqRef.current) return;

        setProfile(ensuredProfile);
        setAuthState('ready');
      } catch (err) {
        if (seq !== loadSeqRef.current) return;

        if (err instanceof AccountServiceError) {
          if (err.code === 'not_configured') {
            setAuthState('unconfigured');
            return;
          }
          if (err.code === 'unauthenticated') {
            setUser(null);
            setProfile(null);
            setErrorMessage('Your session expired. Please sign in again.');
            setAuthState('unauthenticated');
            return;
          }
          setErrorMessage(err.message);
        } else {
          setErrorMessage(
            'Unable to load your account right now. Please try again.',
          );
        }
        setAuthState('error');
      } finally {
        if (seq === loadSeqRef.current) setRefreshing(false);
      }
    },
    [configStatus.configured],
  );

  useEffect(() => {
    if (!configStatus.configured) {
      setAuthState('unconfigured');
      return;
    }

    const client = getSupabaseClient();
    if (!client) {
      setAuthState('unconfigured');
      return;
    }

    let mounted = true;
    void client.auth
      .getSession()
      .then(({ data, error }) => {
        if (!mounted) return;
        if (error) {
          setErrorMessage(error.message);
          setAuthState('unauthenticated');
          return;
        }
        const nextUser = data.session?.user ?? null;
        setUser(nextUser);
        if (nextUser) {
          void loadAccountData(false);
        } else {
          setProfile(null);
          setAuthState('unauthenticated');
        }
      })
      .catch(() => {
        if (!mounted) return;
        setErrorMessage('Unable to verify your sign-in session.');
        setAuthState('error');
      });

    const { data: sub } = client.auth.onAuthStateChange((event, session) => {
      if (!mounted) return;
      const nextUser = session?.user ?? null;
      setUser(nextUser);
      if (!nextUser || event === 'SIGNED_OUT') {
        loadSeqRef.current += 1;
        setProfile(null);
        setAuthState('unauthenticated');
        return;
      }
      if (
        event === 'SIGNED_IN' ||
        event === 'TOKEN_REFRESHED' ||
        event === 'USER_UPDATED'
      ) {
        void loadAccountData(event === 'TOKEN_REFRESHED');
      }
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, [configStatus.configured, loadAccountData]);

  const runMutation = useCallback(
    async <T,>(fn: () => Promise<T>): Promise<T> => {
      if (mutationLockRef.current) {
        throw new AccountServiceError(
          'conflict',
          'Another update is currently processing. Please wait a moment.',
        );
      }
      mutationLockRef.current = true;
      try {
        const result = await fn();
        await loadAccountData(true);
        return result;
      } finally {
        mutationLockRef.current = false;
      }
    },
    [loadAccountData],
  );

  return {
    configStatus,
    authState,
    user,
    profile,
    errorMessage,
    refreshing,
    refresh: () => loadAccountData(true),
    reload: () => loadAccountData(false),
    signInWithGoogle: (returnPath?: string | null) =>
      accountService.signInWithGoogle(returnPath),
    signInWithEmail: (email: string, password: string) =>
      accountService.signInWithEmail(email, password),
    registerWithEmail: (input: {
      fullName: string;
      email: string;
      password: string;
      returnPath?: string | null;
    }) => accountService.registerWithEmail(input),
    sendPasswordReset: (email: string) =>
      accountService.sendPasswordReset(email),
    signOut: async () => {
      await accountService.signOut();
      setUser(null);
      setProfile(null);
      setAuthState('unauthenticated');
    },
    updateProfile: (input: {
      fullName: string;
      countryCode: string;
      companyName: string;
      websiteUrl: string;
    }) => runMutation(() => accountService.updateCustomerProfile(input)),
  };
}
