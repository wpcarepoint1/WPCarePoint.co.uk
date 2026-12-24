/**
 * WPCarePoint Affiliate Admin Operations — Authenticated Admin Hook
 * Task: WPCP-P2.65-V01
 *
 * Security model:
 *   - Independent second-layer Supabase Auth check INSIDE the Express-protected
 *     /69admin workspace.
 *   - Verifies server-side privileges via public.affiliate_is_admin() RPC BEFORE
 *     fetching any administrative dataset.
 *   - Denies access by default when unconfigured, unauthenticated, or non-admin.
 *   - Enforces in-flight duplicate-submission ref locks on every mutation.
 *   - Zero client-side balance mutation or mock data.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { accountService } from '../account/accountService';
import type { AffiliateApplicationAdminRow } from '../account/types';
import { AffiliateServiceError, affiliateService } from './affiliateService';
import {
  getAffiliateSupabaseClient,
  getAffiliateSupabaseConfigStatus,
} from './supabaseClient';
import type {
  AdminCreateManualReferralInput,
  AdminPromoteConversionInput,
  AdminRejectPayoutInput,
  AdminSetActiveStatusInput,
  AffiliateAdminDirectoryRow,
  AffiliateAuditLog,
  AffiliateClick,
  AffiliateConfigStatus,
  AffiliateConversionAdminRow,
  AffiliateConversionStatus,
  AffiliateLedgerEntry,
  AffiliatePayoutRequest,
  AffiliateReferral,
  AffiliateSettings,
  SetTierOverrideInput,
  UpdateAffiliateSettingsPatch,
} from './types';

export type AffiliateAdminAuthState =
  | 'unconfigured'
  | 'loading'
  | 'unauthenticated'
  | 'forbidden'
  | 'ready'
  | 'error';

export interface AffiliateAdminWorkspaceData {
  settings: AffiliateSettings | null;
  affiliates: AffiliateAdminDirectoryRow[];
  applications: AffiliateApplicationAdminRow[];
  conversions: AffiliateConversionAdminRow[];
  clicks: AffiliateClick[];
  referrals: AffiliateReferral[];
  payouts: AffiliatePayoutRequest[];
  ledger: AffiliateLedgerEntry[];
  auditLogs: AffiliateAuditLog[];
}

const EMPTY_ADMIN_DATA: AffiliateAdminWorkspaceData = {
  settings: null,
  affiliates: [],
  applications: [],
  conversions: [],
  clicks: [],
  referrals: [],
  payouts: [],
  ledger: [],
  auditLogs: [],
};

export function useAffiliateAdmin() {
  const [configStatus] = useState<AffiliateConfigStatus>(() =>
    getAffiliateSupabaseConfigStatus(),
  );
  const [authState, setAuthState] = useState<AffiliateAdminAuthState>(() =>
    configStatus.configured ? 'loading' : 'unconfigured',
  );
  const [user, setUser] = useState<User | null>(null);
  const [data, setData] = useState<AffiliateAdminWorkspaceData>(EMPTY_ADMIN_DATA);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const loadSeqRef = useRef(0);
  const mutationLockRef = useRef(false);

  const loadWorkspace = useCallback(
    async (isBackgroundRefresh = false) => {
      const seq = ++loadSeqRef.current;
      if (!configStatus.configured) {
        setAuthState('unconfigured');
        return;
      }

      if (isBackgroundRefresh) setRefreshing(true);
      else setAuthState('loading');
      setErrorMessage(null);

      try {
        // Server-side trusted admin verification BEFORE querying any admin data
        const isAdmin = await affiliateService.checkIsAdmin();
        if (seq !== loadSeqRef.current) return;

        if (!isAdmin) {
          setData(EMPTY_ADMIN_DATA);
          setErrorMessage(
            'Access denied. Your signed-in Supabase account is not an authorised Affiliate Administrator.',
          );
          setAuthState('forbidden');
          return;
        }

        const [
          settings,
          affiliates,
          applications,
          conversions,
          clicks,
          referrals,
          payouts,
          ledger,
          auditLogs,
        ] = await Promise.all([
          affiliateService.getSettings(),
          affiliateService.adminListAffiliates(),
          accountService.adminListApplications().catch(() => []),
          affiliateService.adminListConversions().catch(() => []),
          affiliateService.adminGetAllClicks(),
          affiliateService.adminGetAllReferrals(),
          affiliateService.adminGetAllPayoutRequests(),
          affiliateService.adminGetAllLedgerEntries(),
          affiliateService.adminGetAuditLogs(300),
        ]);

        if (seq !== loadSeqRef.current) return;

        setData({
          settings,
          affiliates,
          applications,
          conversions,
          clicks,
          referrals,
          payouts,
          ledger,
          auditLogs,
        });
        setAuthState('ready');
      } catch (err) {
        if (seq !== loadSeqRef.current) return;

        if (err instanceof AffiliateServiceError) {
          if (err.code === 'not_configured') {
            setAuthState('unconfigured');
            return;
          }
          if (err.code === 'unauthenticated') {
            setUser(null);
            setData(EMPTY_ADMIN_DATA);
            setErrorMessage('Your Supabase session expired. Please sign in again.');
            setAuthState('unauthenticated');
            return;
          }
          if (err.code === 'forbidden') {
            setData(EMPTY_ADMIN_DATA);
            setErrorMessage(
              'Access denied. Authorised Affiliate Administrator privileges are required.',
            );
            setAuthState('forbidden');
            return;
          }
          setErrorMessage(err.message);
        } else {
          setErrorMessage(
            'Unable to load the Affiliate Administration workspace right now.',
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
    const client = getAffiliateSupabaseClient();
    if (!client) {
      setAuthState('unconfigured');
      return;
    }

    let mounted = true;
    void client.auth
      .getSession()
      .then(({ data: sessionData, error }) => {
        if (!mounted) return;
        if (error) {
          setErrorMessage(error.message);
          setAuthState('unauthenticated');
          return;
        }
        const nextUser = sessionData.session?.user ?? null;
        setUser(nextUser);
        if (nextUser) {
          void loadWorkspace(false);
        } else {
          setData(EMPTY_ADMIN_DATA);
          setAuthState('unauthenticated');
        }
      })
      .catch(() => {
        if (!mounted) return;
        setErrorMessage('Unable to verify your Supabase session.');
        setAuthState('error');
      });

    const { data: subscription } = client.auth.onAuthStateChange((event, session) => {
      if (!mounted) return;
      const nextUser = session?.user ?? null;
      setUser(nextUser);
      if (!nextUser || event === 'SIGNED_OUT') {
        loadSeqRef.current += 1;
        setData(EMPTY_ADMIN_DATA);
        setAuthState('unauthenticated');
        return;
      }
      if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') {
        void loadWorkspace(event === 'TOKEN_REFRESHED');
      }
    });

    return () => {
      mounted = false;
      subscription.subscription.unsubscribe();
    };
  }, [configStatus.configured, loadWorkspace]);

  const signIn = useCallback(async (email: string, password: string) => {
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
    if (error) throw new Error(error.message);
  }, []);

  const signOut = useCallback(async () => {
    const client = getAffiliateSupabaseClient();
    if (!client) return;
    await client.auth.signOut();
    setUser(null);
    setData(EMPTY_ADMIN_DATA);
    setAuthState('unauthenticated');
  }, []);

  const runAdminMutation = useCallback(
    async <T,>(fn: () => Promise<T>): Promise<T> => {
      if (mutationLockRef.current) {
        throw new AffiliateServiceError(
          'conflict',
          'Another administrative action is currently processing. Please wait.',
        );
      }
      mutationLockRef.current = true;
      try {
        const result = await fn();
        await loadWorkspace(true);
        return result;
      } finally {
        mutationLockRef.current = false;
      }
    },
    [loadWorkspace],
  );

  return {
    configStatus,
    authState,
    user,
    data,
    errorMessage,
    refreshing,
    refresh: () => loadWorkspace(true),
    reload: () => loadWorkspace(false),
    signIn,
    signOut,
    setAffiliateActiveStatus: (input: AdminSetActiveStatusInput) =>
      runAdminMutation(() => affiliateService.adminSetAffiliateActiveStatus(input)),
    setTierOverride: (input: SetTierOverrideInput) =>
      runAdminMutation(() => affiliateService.adminSetTierOverride(input)),
    createManualReferral: (input: AdminCreateManualReferralInput) =>
      runAdminMutation(() => affiliateService.adminCreateManualReferral(input)),
    approveReferral: (input: {
      referralId: string;
      confirmedProjectAmount: string;
      adminNote?: string | null;
    }) => runAdminMutation(() => affiliateService.adminApproveReferral(input)),
    rejectReferral: (input: { referralId: string; reason: string }) =>
      runAdminMutation(() => affiliateService.adminRejectReferral(input)),
    approvePayout: (input: { payoutId: string; adminNote?: string | null }) =>
      runAdminMutation(() => affiliateService.adminApprovePayout(input)),
    completePayout: (input: {
      payoutId: string;
      paymentReference: string;
      adminNote?: string | null;
    }) => runAdminMutation(() => affiliateService.adminCompletePayout(input)),
    rejectPayout: (input: AdminRejectPayoutInput) =>
      runAdminMutation(() => affiliateService.adminRejectPayout(input)),
    updateSettings: (patch: UpdateAffiliateSettingsPatch) =>
      runAdminMutation(() => affiliateService.adminUpdateSettings(patch)),
    approveApplication: (input: {
      applicationId: string;
      adminInternalNote?: string | null;
    }) => runAdminMutation(() => accountService.adminApproveApplication(input)),
    requestResubmission: (input: {
      applicationId: string;
      applicantInstructions: string;
      adminInternalNote?: string | null;
    }) => runAdminMutation(() => accountService.adminRequestResubmission(input)),
    rejectApplication: (input: {
      applicationId: string;
      applicantReason: string;
      adminInternalNote?: string | null;
      allowResubmission: boolean;
    }) => runAdminMutation(() => accountService.adminRejectApplication(input)),
    reviewConversion: (input: {
      conversionId: string;
      nextStatus: AffiliateConversionStatus;
      reason?: string | null;
      adminInternalNote?: string | null;
    }) => runAdminMutation(() => affiliateService.adminReviewConversion(input)),
    promoteConversion: (input: AdminPromoteConversionInput) =>
      runAdminMutation(() => affiliateService.adminPromoteConversionToReferral(input)),
  };
}
