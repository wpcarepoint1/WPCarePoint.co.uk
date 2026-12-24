/**
 * WPCarePoint Affiliate Partner Programme — Authenticated Data Hook
 * Task: WPCP-P2.64-V01
 *
 * Strictly reuses Task 2.63 Supabase client & affiliateService RPC wrappers.
 * Never mutates balances locally, never uses service_role credentials, and
 * never fabricates success responses when Supabase is unconfigured or offline.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { AffiliateServiceError, affiliateService } from './affiliateService';
import {
  getAffiliateSupabaseClient,
  getAffiliateSupabaseConfigStatus,
} from './supabaseClient';
import type {
  AffiliateClick,
  AffiliateConfigStatus,
  AffiliateLedgerEntry,
  AffiliateMarket,
  AffiliatePayoutRequest,
  AffiliateProfile,
  AffiliateReferral,
  AffiliateSettings,
  CommissionCalculationResult,
  CreatePayoutRequestInput,
  SubmitReferralInput,
} from './types';

export type AffiliateAuthViewState =
  | 'unconfigured'
  | 'loading'
  | 'unauthenticated'
  | 'needs_onboarding'
  | 'ready'
  | 'error';

export interface AffiliateDashboardData {
  settings: AffiliateSettings | null;
  profile: AffiliateProfile | null;
  clicks: AffiliateClick[];
  referrals: AffiliateReferral[];
  payouts: AffiliatePayoutRequest[];
  ledger: AffiliateLedgerEntry[];
  commissionByMarket: Record<AffiliateMarket, CommissionCalculationResult | null>;
}

const EMPTY_DATA: AffiliateDashboardData = {
  settings: null,
  profile: null,
  clicks: [],
  referrals: [],
  payouts: [],
  ledger: [],
  commissionByMarket: { BDT: null, USD: null },
};

export function useAffiliateDashboard() {
  const [configStatus] = useState<AffiliateConfigStatus>(() =>
    getAffiliateSupabaseConfigStatus(),
  );
  const [viewState, setViewState] = useState<AffiliateAuthViewState>(() =>
    configStatus.configured ? 'loading' : 'unconfigured',
  );
  const [user, setUser] = useState<User | null>(null);
  const [data, setData] = useState<AffiliateDashboardData>(EMPTY_DATA);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const loadSeqRef = useRef(0);
  const submittingDealRef = useRef(false);
  const submittingPayoutRef = useRef(false);

  const loadPartnerWorkspace = useCallback(async (isBackgroundRefresh = false) => {
    const seq = ++loadSeqRef.current;
    if (!configStatus.configured) {
      setViewState('unconfigured');
      return;
    }

    if (isBackgroundRefresh) {
      setRefreshing(true);
    } else {
      setViewState('loading');
    }
    setErrorMessage(null);

    try {
      const [settings, profile] = await Promise.all([
        affiliateService.getSettings(),
        affiliateService.getMyProfile(),
      ]);

      if (seq !== loadSeqRef.current) return;

      if (!profile) {
        setData({
          ...EMPTY_DATA,
          settings,
        });
        setViewState('needs_onboarding');
        return;
      }

      const [clicks, referrals, payouts, ledger, bdtCalc, usdCalc] =
        await Promise.all([
          affiliateService.getMyClicks(),
          affiliateService.getMyReferrals(),
          affiliateService.getMyPayoutRequests(),
          affiliateService.getMyLedger(),
          affiliateService
            .previewCommission({ projectAmount: '100.00', market: 'BDT' })
            .catch(() => null),
          affiliateService
            .previewCommission({ projectAmount: '100.00', market: 'USD' })
            .catch(() => null),
        ]);

      if (seq !== loadSeqRef.current) return;

      setData({
        settings,
        profile,
        clicks,
        referrals,
        payouts,
        ledger,
        commissionByMarket: {
          BDT: bdtCalc,
          USD: usdCalc,
        },
      });
      setViewState('ready');
    } catch (err) {
      if (seq !== loadSeqRef.current) return;

      if (err instanceof AffiliateServiceError) {
        if (err.code === 'not_configured') {
          setViewState('unconfigured');
          return;
        }
        if (err.code === 'unauthenticated') {
          setUser(null);
          setData(EMPTY_DATA);
          setErrorMessage('Your session has expired. Please sign in again.');
          setViewState('unauthenticated');
          return;
        }
        setErrorMessage(err.message);
      } else {
        setErrorMessage(
          'Unable to load affiliate programme data right now. Please try again.',
        );
      }
      setViewState('error');
    } finally {
      if (seq === loadSeqRef.current) {
        setRefreshing(false);
      }
    }
  }, [configStatus.configured]);

  useEffect(() => {
    if (!configStatus.configured) {
      setViewState('unconfigured');
      return;
    }
    const client = getAffiliateSupabaseClient();
    if (!client) {
      setViewState('unconfigured');
      return;
    }

    let mounted = true;

    void client.auth
      .getSession()
      .then(({ data: sessionData, error }) => {
        if (!mounted) return;
        if (error) {
          setErrorMessage(error.message);
          setViewState('unauthenticated');
          return;
        }
        const nextUser = sessionData.session?.user ?? null;
        setUser(nextUser);
        if (nextUser) {
          void loadPartnerWorkspace(false);
        } else {
          setData(EMPTY_DATA);
          setViewState('unauthenticated');
        }
      })
      .catch(() => {
        if (!mounted) return;
        setErrorMessage('Unable to verify your Supabase session. Please retry.');
        setViewState('error');
      });

    const { data: subscription } = client.auth.onAuthStateChange((event, session) => {
      if (!mounted) return;
      const nextUser = session?.user ?? null;
      setUser(nextUser);

      if (!nextUser || event === 'SIGNED_OUT') {
        loadSeqRef.current += 1;
        setData(EMPTY_DATA);
        setViewState('unauthenticated');
        return;
      }

      if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') {
        void loadPartnerWorkspace(event === 'TOKEN_REFRESHED');
      }
    });

    return () => {
      mounted = false;
      subscription.subscription.unsubscribe();
    };
  }, [configStatus.configured, loadPartnerWorkspace]);

  const signInWithPassword = useCallback(async (email: string, password: string) => {
    const client = getAffiliateSupabaseClient();
    if (!client) {
      throw new AffiliateServiceError(
        'not_configured',
        'Supabase environment variables are not configured.',
      );
    }
    setErrorMessage(null);
    const { error } = await client.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) {
      throw new Error(error.message);
    }
  }, []);

  const signUpWithPassword = useCallback(
    async (email: string, password: string) => {
      const client = getAffiliateSupabaseClient();
      if (!client) {
        throw new AffiliateServiceError(
          'not_configured',
          'Supabase environment variables are not configured.',
        );
      }
      setErrorMessage(null);
      const { data: signUpData, error } = await client.auth.signUp({
        email: email.trim(),
        password,
      });
      if (error) {
        throw new Error(error.message);
      }
      return {
        needsEmailConfirmation: !signUpData.session,
      };
    },
    [],
  );

  const signOut = useCallback(async () => {
    const client = getAffiliateSupabaseClient();
    if (!client) return;
    await client.auth.signOut();
    setUser(null);
    setData(EMPTY_DATA);
    setViewState('unauthenticated');
  }, []);

  const createProfile = useCallback(
    async (displayName: string) => {
      const created = await affiliateService.createProfile({
        displayName,
        // Referral code is ALWAYS generated server-side
        preferredCode: null,
      });
      await loadPartnerWorkspace(false);
      return created;
    },
    [loadPartnerWorkspace],
  );

  const submitDraftReferral = useCallback(
    async (input: SubmitReferralInput) => {
      if (submittingDealRef.current) {
        throw new AffiliateServiceError(
          'conflict',
          'A referral submission is already in progress.',
        );
      }
      submittingDealRef.current = true;
      try {
        // Never allow client-supplied affiliate_id or non-draft status escalation
        const created = await affiliateService.submitReferral({
          ...input,
          submitAsPending: false,
          source: 'partner_dashboard',
        });
        await loadPartnerWorkspace(true);
        return created;
      } finally {
        submittingDealRef.current = false;
      }
    },
    [loadPartnerWorkspace],
  );

  const requestPayout = useCallback(
    async (input: CreatePayoutRequestInput) => {
      if (submittingPayoutRef.current) {
        throw new AffiliateServiceError(
          'conflict',
          'A withdrawal request is already in progress.',
        );
      }
      submittingPayoutRef.current = true;
      try {
        const created = await affiliateService.createPayoutRequest(input);
        await loadPartnerWorkspace(true);
        return created;
      } finally {
        submittingPayoutRef.current = false;
      }
    },
    [loadPartnerWorkspace],
  );

  return {
    configStatus,
    viewState,
    user,
    data,
    errorMessage,
    refreshing,
    refresh: () => loadPartnerWorkspace(true),
    reload: () => loadPartnerWorkspace(false),
    signInWithPassword,
    signUpWithPassword,
    signOut,
    createProfile,
    submitDraftReferral,
    requestPayout,
  };
}
