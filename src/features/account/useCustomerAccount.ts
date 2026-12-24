/**
 * WPCarePoint Customer Account Portal — Authenticated Account Hook
 * Task: WPCP-P2.66-V01
 *
 * Manages Supabase Auth sessions (Google OAuth + email/password),
 * idempotently provisions normal customer_profiles rows via RPC,
 * loads redacted affiliate status, and guards against duplicate mutations.
 * Never grants affiliate or admin privileges client-side.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { AffiliateServiceError, affiliateService } from '../affiliate/affiliateService';
import { reportWorkflowConversion } from '../affiliate/attributionTracker';
import {
  getAffiliateSupabaseClient,
  getAffiliateSupabaseConfigStatus,
} from '../affiliate/supabaseClient';
import type { AffiliateConfigStatus, AffiliateSettings } from '../affiliate/types';
import { accountService } from './accountService';
import type {
  CustomerAffiliateStatus,
  CustomerProfile,
  SubmitAffiliateApplicationInput,
} from './types';

export type CustomerAccountAuthState =
  | 'unconfigured'
  | 'loading'
  | 'unauthenticated'
  | 'ready'
  | 'error';

export function useCustomerAccount() {
  const [configStatus] = useState<AffiliateConfigStatus>(() =>
    getAffiliateSupabaseConfigStatus(),
  );
  const [authState, setAuthState] = useState<CustomerAccountAuthState>(() =>
    configStatus.configured ? 'loading' : 'unconfigured',
  );
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<CustomerProfile | null>(null);
  const [affiliateStatus, setAffiliateStatus] =
    useState<CustomerAffiliateStatus | null>(null);
  const [settings, setSettings] = useState<AffiliateSettings | null>(null);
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
        const [ensuredProfile, status, publishedSettings] = await Promise.all([
          accountService.ensureCustomerProfile(),
          accountService.getMyAffiliateStatus(),
          affiliateService.getSettings().catch(() => null),
        ]);

        if (seq !== loadSeqRef.current) return;

        setProfile(ensuredProfile);
        setAffiliateStatus(status);
        setSettings(publishedSettings);
        setAuthState('ready');

        // Record registration attribution ONLY for newly created accounts (within 24h)
        // Server RPC still enforces idempotency, self-referral blocking & 30d window.
        const createdMs = Date.parse(ensuredProfile.created_at);
        if (Number.isFinite(createdMs) && Date.now() - createdMs <= 24 * 60 * 60 * 1000) {
          void reportWorkflowConversion({
            workflowType: 'account_registration',
            submissionReference: ensuredProfile.user_id,
            landingPath: '/login/',
          });
        }
      } catch (err) {
        if (seq !== loadSeqRef.current) return;

        if (err instanceof AffiliateServiceError) {
          if (err.code === 'not_configured') {
            setAuthState('unconfigured');
            return;
          }
          if (err.code === 'unauthenticated') {
            setUser(null);
            setProfile(null);
            setAffiliateStatus(null);
            setErrorMessage('Your session expired. Please sign in again.');
            setAuthState('unauthenticated');
            return;
          }
          setErrorMessage(err.message);
        } else {
          setErrorMessage('Unable to load your account right now. Please try again.');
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

    const client = getAffiliateSupabaseClient();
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
          setAffiliateStatus(null);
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
        setAffiliateStatus(null);
        setAuthState('unauthenticated');
        return;
      }
      if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') {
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
        throw new AffiliateServiceError(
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
    affiliateStatus,
    settings,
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
    sendPasswordReset: (email: string) => accountService.sendPasswordReset(email),
    signOut: async () => {
      await accountService.signOut();
      setUser(null);
      setProfile(null);
      setAffiliateStatus(null);
      setAuthState('unauthenticated');
    },
    updateProfile: (input: {
      fullName: string;
      countryCode: string;
      companyName: string;
      websiteUrl: string;
    }) => runMutation(() => accountService.updateCustomerProfile(input)),
    submitApplication: (input: SubmitAffiliateApplicationInput) =>
      runMutation(() => accountService.submitAffiliateApplication(input)),
  };
}
