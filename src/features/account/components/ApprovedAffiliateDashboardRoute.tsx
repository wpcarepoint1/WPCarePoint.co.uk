/**
 * WPCarePoint Backwards-Compatible Affiliate Route Redirect
 * Task: WPCP-P2.67-V01
 *
 * Replaces the standalone dashboard route at /account/affiliate/dashboard/ (and
 * legacy /affiliate/) so there is strictly ONE unified User Dashboard at /account/.
 *   - Unauthenticated visitors -> /login/?returnTo=/account/?section=affiliate
 *   - Authenticated visitors -> /account/?section=affiliate (shows locked state or
 *     unlocked partner tools inside the single unified dashboard)
 */

import { useEffect } from 'react';
import {
  ACCOUNT_AFFILIATE_SECTION_ROUTE,
  ACCOUNT_LOGIN_ROUTE,
} from '../accountHelpers';
import { useCustomerAccount } from '../useCustomerAccount';
import { AccountShell, AccountUnconfiguredNotice } from './AccountShell';

interface ApprovedAffiliateDashboardRouteProps {
  onNavigate: (path: string) => void;
}

export function ApprovedAffiliateDashboardRoute({
  onNavigate,
}: ApprovedAffiliateDashboardRouteProps) {
  const { configStatus, authState } = useCustomerAccount();

  useEffect(() => {
    if (authState === 'unauthenticated') {
      onNavigate(
        `${ACCOUNT_LOGIN_ROUTE}?returnTo=${encodeURIComponent(ACCOUNT_AFFILIATE_SECTION_ROUTE)}`,
      );
      return;
    }
    if (authState === 'ready' || authState === 'error') {
      onNavigate(ACCOUNT_AFFILIATE_SECTION_ROUTE);
    }
  }, [authState, onNavigate]);

  if (authState === 'unconfigured') {
    return (
      <AccountUnconfiguredNotice
        configStatus={configStatus}
        onNavigate={onNavigate}
      />
    );
  }

  return (
    <AccountShell
      title="Redirecting to Your Account"
      subtitle="Affiliate tools are now integrated inside your unified WPCarePoint User Dashboard."
      activeSection="affiliate"
      onNavigate={onNavigate}
    >
      <div className="max-w-md rounded-2xl border border-[#dde6eb] bg-white p-8 space-y-3">
        <div className="h-4 w-44 rounded bg-[#e6edf1] animate-pulse" />
        <p className="text-xs text-[#57626c]">
          Opening{' '}
          <a
            href={ACCOUNT_AFFILIATE_SECTION_ROUTE}
            onClick={(e) => {
              e.preventDefault();
              onNavigate(ACCOUNT_AFFILIATE_SECTION_ROUTE);
            }}
            className="font-semibold text-[#00749c] hover:underline"
          >
            /account/?section=affiliate
          </a>
          …
        </p>
      </div>
    </AccountShell>
  );
}

export default ApprovedAffiliateDashboardRoute;
