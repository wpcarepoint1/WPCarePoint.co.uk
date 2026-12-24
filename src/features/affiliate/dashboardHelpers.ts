/**
 * WPCarePoint Affiliate Partner Programme — Dashboard Pure Helpers
 * Task: WPCP-P2.64-V01
 *
 * Reuses existing Task 2.63 BigInt currency math, market validation, and
 * commission preview engine without duplicating business rules or using
 * floating-point monetary arithmetic.
 */

import {
  DEFAULT_AFFILIATE_SETTINGS,
  calculateAffiliateCommissionPreview,
} from './commissionEngine';
import {
  addAmounts,
  compareAmounts,
  formatAffiliateCurrency,
  normaliseAmount,
  subtractAmounts,
  toMinorUnits,
} from './currency';
import {
  EXCLUDED_USD_COUNTRIES,
  normaliseCountryCode,
  validateMarketCountry,
} from './marketValidation';
import { isValidReferralCode, normaliseReferralCode } from './referralTracking';
import type {
  AffiliateClick,
  AffiliateLedgerEntry,
  AffiliateMarket,
  AffiliatePayoutRequest,
  AffiliatePayoutStatus,
  AffiliateProfile,
  AffiliateReferral,
  AffiliateReferralStatus,
  AffiliateSettings,
  AffiliateTier,
  CommissionCalculationResult,
  NumericValue,
} from './types';

export const MARKET_STORAGE_KEY = 'wpc_affiliate_market';
export const AFFILIATE_REFERRAL_BASE_URL = 'https://wpcarepoint.co.uk/';

export type PayoutMethod =
  | 'bKash'
  | 'Nagad'
  | 'Bank Transfer'
  | 'Payoneer'
  | 'Wise';

export interface PayoutMethodOption {
  id: PayoutMethod;
  label: string;
  preferredMarkets: AffiliateMarket[];
  destinationLabel: string;
  destinationPlaceholder: string;
}

export const PAYOUT_METHOD_OPTIONS: ReadonlyArray<PayoutMethodOption> = [
  {
    id: 'bKash',
    label: 'bKash',
    preferredMarkets: ['BDT'],
    destinationLabel: 'bKash Personal / Merchant Number',
    destinationPlaceholder: 'e.g. 017XXXXXXXX',
  },
  {
    id: 'Nagad',
    label: 'Nagad',
    preferredMarkets: ['BDT'],
    destinationLabel: 'Nagad Account Number',
    destinationPlaceholder: 'e.g. 018XXXXXXXX',
  },
  {
    id: 'Bank Transfer',
    label: 'Bank Transfer',
    preferredMarkets: ['BDT', 'USD'],
    destinationLabel: 'Bank Name, Account Name & Number / IBAN',
    destinationPlaceholder: 'e.g. Bank Name — Account Name — XXXX1234',
  },
  {
    id: 'Payoneer',
    label: 'Payoneer',
    preferredMarkets: ['USD'],
    destinationLabel: 'Payoneer Account Email',
    destinationPlaceholder: 'e.g. partner@example.com',
  },
  {
    id: 'Wise',
    label: 'Wise',
    preferredMarkets: ['USD'],
    destinationLabel: 'Wise Email or Account Handle',
    destinationPlaceholder: 'e.g. partner@example.com',
  },
];

export interface CountryOption {
  code: string;
  name: string;
}

export const COMMON_COUNTRY_OPTIONS: ReadonlyArray<CountryOption> = [
  { code: 'BD', name: 'Bangladesh' },
  { code: 'GB', name: 'United Kingdom' },
  { code: 'US', name: 'United States' },
  { code: 'CA', name: 'Canada' },
  { code: 'AU', name: 'Australia' },
  { code: 'NZ', name: 'New Zealand' },
  { code: 'IE', name: 'Ireland' },
  { code: 'DE', name: 'Germany' },
  { code: 'FR', name: 'France' },
  { code: 'NL', name: 'Netherlands' },
  { code: 'ES', name: 'Spain' },
  { code: 'IT', name: 'Italy' },
  { code: 'SE', name: 'Sweden' },
  { code: 'NO', name: 'Norway' },
  { code: 'DK', name: 'Denmark' },
  { code: 'CH', name: 'Switzerland' },
  { code: 'AE', name: 'United Arab Emirates' },
  { code: 'SG', name: 'Singapore' },
  { code: 'MY', name: 'Malaysia' },
  { code: 'JP', name: 'Japan' },
  { code: 'ZA', name: 'South Africa' },
  { code: 'IN', name: 'India (excluded from Global USD)' },
  { code: 'PK', name: 'Pakistan (excluded from Global USD)' },
];

export interface TierExperienceMeta {
  tier: AffiliateTier;
  label: string;
  rateLabel: string;
  summary: string;
  qualificationRule: string;
  highlights: string[];
  isDarkTheme: boolean;
}

export const TIER_EXPERIENCE_MAP: Record<AffiliateTier, TierExperienceMeta> = {
  starter: {
    tier: 'starter',
    label: 'Starter Partner',
    rateLabel: '10%',
    summary:
      'Entry-level commission tier with full referral tracking and transparent approval history.',
    qualificationRule:
      'Applies automatically to all active partners until a rolling or lifetime milestone is reached.',
    highlights: [
      'Earn 10% commission on approved BDT and USD client projects.',
      'Submit unlimited draft deals with live preview estimates.',
      '30-day attribution cookie and local storage tracking included.',
    ],
    isDarkTheme: false,
  },
  rising: {
    tier: 'rising',
    label: 'Rising Partner',
    rateLabel: '15%',
    summary:
      'Consistent partner tier unlocked by recent approved deal volume or the 50-referral lifetime floor.',
    qualificationRule:
      'Requires 3 BDT or 2 USD approved referrals in a rolling 30-day window — or 50 lifetime approved referrals forever.',
    highlights: [
      '15% commission rate across approved referrals in the qualifying market.',
      'Focus on repeat agency introductions to build toward the 80-referral lifetime floor.',
      'Keep client proof notes clear to speed up admin review cycles.',
    ],
    isDarkTheme: false,
  },
  pro: {
    tier: 'pro',
    label: 'Pro Partner',
    rateLabel: '20%',
    summary:
      'Priority partner tier with split performance overview and high-trust commission economics.',
    qualificationRule:
      'Requires 6 BDT or 5 USD approved referrals in a rolling 60-day window — or 80 lifetime approved referrals forever.',
    highlights: [
      '20% commission rate across approved referrals in the qualifying market.',
      'Priority partner review workflow and clear milestone tracking toward Elite.',
      'Reaching 80 lifetime approved referrals locks 20% permanently.',
    ],
    isDarkTheme: false,
  },
  elite: {
    tier: 'elite',
    label: 'Elite Partner',
    rateLabel: '25%',
    summary:
      'Executive top-tier commission experience reserved for sustained high-volume partner performance.',
    qualificationRule:
      'Governed by rolling 90-day approvals (10 BDT or 8 USD) unless an authorised admin override provides another valid rate.',
    highlights: [
      '25% maximum commission rate on qualifying approved referrals.',
      'Executive partner dashboard view with consolidated rolling retention tracking.',
      'Permanent lifetime floors (15% at 50, 20% at 80) remain protected regardless of rolling volume.',
    ],
    isDarkTheme: true,
  },
};

export interface StorageLikeReaderWriter {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

function getSafeStorage(): StorageLikeReaderWriter | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    // Blocked storage in restricted privacy contexts
  }
  return null;
}

export function readSavedMarketPreference(
  storage: StorageLikeReaderWriter | null = getSafeStorage(),
): AffiliateMarket {
  if (!storage) {
    return 'BDT';
  }
  try {
    const value = storage.getItem(MARKET_STORAGE_KEY)?.trim().toUpperCase();
    return value === 'USD' ? 'USD' : 'BDT';
  } catch {
    return 'BDT';
  }
}

export function saveMarketPreference(
  market: AffiliateMarket,
  storage: StorageLikeReaderWriter | null = getSafeStorage(),
): void {
  if (!storage) {
    return;
  }
  try {
    storage.setItem(MARKET_STORAGE_KEY, market === 'USD' ? 'USD' : 'BDT');
  } catch {
    // Ignore quota or privacy errors
  }
}

/**
 * Generates the canonical copyable referral URL for a validated code.
 */
export function buildAffiliateReferralUrl(referralCode: string): string {
  const clean = normaliseReferralCode(referralCode);
  if (!isValidReferralCode(clean)) {
    return '';
  }
  return `${AFFILIATE_REFERRAL_BASE_URL}?ref=${encodeURIComponent(clean)}`;
}

/**
 * Redacts sensitive payout account strings in ordinary history views.
 */
export function redactPayoutDestination(destination: string): string {
  const clean = String(destination ?? '').trim();
  if (!clean) {
    return '—';
  }

  // Email redaction: keep first char + domain
  if (clean.includes('@') && !clean.includes(' ')) {
    const [local, domain] = clean.split('@');
    if (domain) {
      const visible = local.slice(0, Math.min(2, local.length));
      return `${visible}${'*'.repeat(Math.max(3, local.length - visible.length))}@${domain}`;
    }
  }

  if (clean.length <= 4) {
    return '****';
  }

  const tail = clean.slice(-4);
  const maskedLength = Math.min(8, Math.max(4, clean.length - 4));
  return `${'•'.repeat(maskedLength)}${tail}`;
}

export function getEffectiveWithdrawalMinimum(
  settings: Pick<AffiliateSettings, 'min_withdrawal_bdt' | 'min_withdrawal_usd'> | null,
  market: AffiliateMarket,
): string {
  const source = settings ?? DEFAULT_AFFILIATE_SETTINGS;
  return normaliseAmount(
    market === 'BDT' ? source.min_withdrawal_bdt : source.min_withdrawal_usd,
  );
}

export function computeReservedPayoutTotal(
  payouts: ReadonlyArray<Pick<AffiliatePayoutRequest, 'currency' | 'status' | 'amount'>>,
  market: AffiliateMarket,
): string {
  let sum = '0.00';
  for (const payout of payouts) {
    if (
      payout.currency === market &&
      (payout.status === 'requested' || payout.status === 'approved')
    ) {
      sum = addAmounts(sum, payout.amount);
    }
  }
  return sum;
}

export interface AffiliateDashboardMetrics {
  market: AffiliateMarket;
  totalClicks: number;
  draftCount: number;
  draftCommissionEstimate: string;
  pendingCount: number;
  approvedCountInMarket: number;
  rejectedCountInMarket: number;
  approvedAvailableBalance: string;
  reservedPendingPayouts: string;
  unreservedRequestableBalance: string;
  totalPaidOut: string;
  paidPayoutCountInMarket: number;
  lifetimeApprovedReferrals: number;
  withdrawalMinimum: string;
  eligibleForWithdrawal: boolean;
}

/**
 * Computes exact market-scoped KPI figures strictly from real Supabase rows.
 * Uses BigInt decimal arithmetic — zero floating-point drift.
 */
export function computeDashboardMetrics(input: {
  profile: AffiliateProfile | null;
  settings: AffiliateSettings | null;
  clicks: ReadonlyArray<AffiliateClick>;
  referrals: ReadonlyArray<AffiliateReferral>;
  payouts: ReadonlyArray<AffiliatePayoutRequest>;
  market: AffiliateMarket;
  now?: Date;
}): AffiliateDashboardMetrics {
  const { profile, settings, clicks, referrals, payouts, market } = input;
  const withdrawalMinimum = getEffectiveWithdrawalMinimum(settings, market);

  let draftCount = 0;
  let draftCommissionEstimate = '0.00';
  let pendingCount = 0;
  let approvedCountInMarket = 0;
  let rejectedCountInMarket = 0;

  for (const referral of referrals) {
    if (referral.market !== market) {
      continue;
    }
    if (referral.status === 'draft') {
      draftCount += 1;
      if (profile && toMinorUnits(referral.project_amount) > 0n) {
        const preview = calculateAffiliateCommissionPreview({
          settings: settings ?? DEFAULT_AFFILIATE_SETTINGS,
          affiliate: profile,
          referrals,
          projectAmount: referral.project_amount,
          market,
          now: input.now,
        });
        draftCommissionEstimate = addAmounts(
          draftCommissionEstimate,
          preview.commission_amount,
        );
      }
    } else if (referral.status === 'pending') {
      pendingCount += 1;
    } else if (referral.status === 'approved') {
      approvedCountInMarket += 1;
    } else if (referral.status === 'rejected') {
      rejectedCountInMarket += 1;
    }
  }

  const approvedAvailableBalance = normaliseAmount(
    profile
      ? market === 'BDT'
        ? profile.available_balance_bdt
        : profile.available_balance_usd
      : '0.00',
  );

  const reservedPendingPayouts = computeReservedPayoutTotal(payouts, market);
  const rawUnreserved = subtractAmounts(approvedAvailableBalance, reservedPendingPayouts);
  const unreservedRequestableBalance =
    toMinorUnits(rawUnreserved) < 0n ? '0.00' : rawUnreserved;

  const totalPaidOut = normaliseAmount(
    profile
      ? market === 'BDT'
        ? profile.total_paid_bdt
        : profile.total_paid_usd
      : '0.00',
  );

  const paidPayoutCountInMarket = payouts.filter(
    (p) => p.currency === market && p.status === 'paid',
  ).length;

  const eligibleForWithdrawal =
    Boolean(profile?.is_active) &&
    compareAmounts(unreservedRequestableBalance, withdrawalMinimum) >= 0;

  return {
    market,
    totalClicks: clicks.length,
    draftCount,
    draftCommissionEstimate,
    pendingCount,
    approvedCountInMarket,
    rejectedCountInMarket,
    approvedAvailableBalance,
    reservedPendingPayouts,
    unreservedRequestableBalance,
    totalPaidOut,
    paidPayoutCountInMarket,
    lifetimeApprovedReferrals: profile?.lifetime_approved_referrals ?? 0,
    withdrawalMinimum,
    eligibleForWithdrawal,
  };
}

export interface ActivityFeedItem {
  id: string;
  kind: 'click' | 'referral' | 'payout' | 'ledger';
  title: string;
  subtitle: string;
  amountLabel: string | null;
  statusLabel: string;
  timestamp: string;
}

export function buildRecentActivityFeed(input: {
  clicks: ReadonlyArray<AffiliateClick>;
  referrals: ReadonlyArray<AffiliateReferral>;
  payouts: ReadonlyArray<AffiliatePayoutRequest>;
  ledger: ReadonlyArray<AffiliateLedgerEntry>;
  market: AffiliateMarket;
  limit?: number;
}): ActivityFeedItem[] {
  const items: ActivityFeedItem[] = [];

  for (const r of input.referrals) {
    if (r.market !== input.market) continue;
    items.push({
      id: `ref-${r.id}`,
      kind: 'referral',
      title: r.client_name,
      subtitle: `${r.country_code} · ${r.market} referral`,
      amountLabel: formatAffiliateCurrency(
        r.calculated_commission ?? r.confirmed_project_amount ?? r.project_amount,
        r.market,
      ),
      statusLabel:
        r.status === 'draft'
          ? 'Draft (not earned)'
          : r.status === 'pending'
          ? 'Under review'
          : r.status === 'approved'
          ? 'Approved'
          : 'Rejected',
      timestamp: r.approved_at ?? r.rejected_at ?? r.created_at,
    });
  }

  for (const p of input.payouts) {
    if (p.currency !== input.market) continue;
    items.push({
      id: `pay-${p.id}`,
      kind: 'payout',
      title: `${p.payout_method} withdrawal`,
      subtitle: p.payment_reference
        ? `Ref ${p.payment_reference}`
        : redactPayoutDestination(p.payout_destination),
      amountLabel: formatAffiliateCurrency(p.amount, p.currency),
      statusLabel:
        p.status === 'requested'
          ? 'Requested'
          : p.status === 'approved'
          ? 'Approved (awaiting payment)'
          : p.status === 'paid'
          ? 'Paid'
          : p.status === 'rejected'
          ? 'Rejected'
          : 'Cancelled',
      timestamp: p.paid_at ?? p.approved_at ?? p.created_at,
    });
  }

  for (const l of input.ledger) {
    if (l.currency !== input.market) continue;
    items.push({
      id: `led-${l.id}`,
      kind: 'ledger',
      title: l.description,
      subtitle: `${l.entry_type === 'credit' ? 'Credit' : 'Debit'} · Ledger entry`,
      amountLabel: `${l.entry_type === 'credit' ? '+' : '-'}${formatAffiliateCurrency(
        l.amount,
        l.currency,
      )}`,
      statusLabel: `Balance ${formatAffiliateCurrency(l.balance_after, l.currency)}`,
      timestamp: l.created_at,
    });
  }

  for (const c of input.clicks.slice(0, 10)) {
    items.push({
      id: `clk-${c.id}`,
      kind: 'click',
      title: `Referral visit to ${c.landing_path}`,
      subtitle: `Code ${c.referral_code}`,
      amountLabel: null,
      statusLabel: 'Click logged',
      timestamp: c.created_at,
    });
  }

  items.sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp));
  return items.slice(0, input.limit ?? 8);
}

export type ReferralHistoryFilterStatus =
  | 'all'
  | AffiliateReferralStatus
  | 'paid';

export interface ReferralFilterState {
  market: 'all' | AffiliateMarket;
  status: ReferralHistoryFilterStatus;
  search: string;
  fromDate: string;
  toDate: string;
}

export function filterReferrals(
  referrals: ReadonlyArray<AffiliateReferral>,
  filters: ReferralFilterState,
  payouts: ReadonlyArray<AffiliatePayoutRequest> = [],
): AffiliateReferral[] {
  const query = filters.search.trim().toLowerCase();
  const fromMs = filters.fromDate ? Date.parse(`${filters.fromDate}T00:00:00.000Z`) : null;
  const toMs = filters.toDate ? Date.parse(`${filters.toDate}T23:59:59.999Z`) : null;

  // Determine markets that have completed paid payouts (ledger settles balances at account level per currency)
  const paidMarkets = new Set<AffiliateMarket>(
    payouts.filter((p) => p.status === 'paid').map((p) => p.currency),
  );

  return referrals.filter((ref) => {
    if (filters.market !== 'all' && ref.market !== filters.market) {
      return false;
    }
    if (filters.status === 'paid') {
      if (ref.status !== 'approved' || !paidMarkets.has(ref.market)) {
        return false;
      }
    } else if (filters.status !== 'all' && ref.status !== filters.status) {
      return false;
    }
    if (query) {
      const hay = `${ref.client_name} ${ref.country_code} ${ref.market} ${ref.status} ${ref.notes ?? ''}`.toLowerCase();
      if (!hay.includes(query)) {
        return false;
      }
    }
    const createdMs = Date.parse(ref.created_at);
    if (fromMs !== null && Number.isFinite(fromMs) && createdMs < fromMs) {
      return false;
    }
    if (toMs !== null && Number.isFinite(toMs) && createdMs > toMs) {
      return false;
    }
    return true;
  });
}

export interface PayoutFilterState {
  market: 'all' | AffiliateMarket;
  status: 'all' | AffiliatePayoutStatus;
  search: string;
  fromDate: string;
  toDate: string;
}

export function filterPayouts(
  payouts: ReadonlyArray<AffiliatePayoutRequest>,
  filters: PayoutFilterState,
): AffiliatePayoutRequest[] {
  const query = filters.search.trim().toLowerCase();
  const fromMs = filters.fromDate ? Date.parse(`${filters.fromDate}T00:00:00.000Z`) : null;
  const toMs = filters.toDate ? Date.parse(`${filters.toDate}T23:59:59.999Z`) : null;

  return payouts.filter((payout) => {
    if (filters.market !== 'all' && payout.currency !== filters.market) {
      return false;
    }
    if (filters.status !== 'all' && payout.status !== filters.status) {
      return false;
    }
    if (query) {
      const hay = `${payout.payout_method} ${payout.currency} ${payout.status} ${payout.payment_reference ?? ''}`.toLowerCase();
      if (!hay.includes(query)) {
        return false;
      }
    }
    const createdMs = Date.parse(payout.created_at);
    if (fromMs !== null && Number.isFinite(fromMs) && createdMs < fromMs) {
      return false;
    }
    if (toMs !== null && Number.isFinite(toMs) && createdMs > toMs) {
      return false;
    }
    return true;
  });
}

export interface PaginationResult<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
}

export function paginateItems<T>(
  items: ReadonlyArray<T>,
  page: number,
  pageSize = 8,
): PaginationResult<T> {
  const safeSize = Math.max(1, Math.floor(pageSize));
  const totalItems = items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / safeSize));
  const safePage = Math.max(1, Math.min(totalPages, Math.floor(page)));
  const start = (safePage - 1) * safeSize;
  return {
    items: items.slice(start, start + safeSize),
    page: safePage,
    pageSize: safeSize,
    totalItems,
    totalPages,
  };
}

export interface DealSubmissionValidationResult {
  valid: boolean;
  countryWarning: string | null;
  errors: Record<string, string>;
  normalisedAmount: string | null;
  preview: CommissionCalculationResult | null;
}

export function validateDealSubmissionForm(input: {
  clientName: string;
  countryCode: string;
  market: AffiliateMarket;
  projectAmount: string;
  proofUrl?: string;
  isAffiliateActive: boolean;
  profile: AffiliateProfile | null;
  settings: AffiliateSettings | null;
  referrals: ReadonlyArray<AffiliateReferral>;
  now?: Date;
}): DealSubmissionValidationResult {
  const errors: Record<string, string> = {};
  let countryWarning: string | null = null;

  if (!input.isAffiliateActive) {
    errors.profile =
      'Your affiliate account is currently inactive. New referral submissions are disabled.';
  }

  const cleanName = input.clientName.trim();
  if (cleanName.length < 2) {
    errors.clientName = 'Enter a client or project name (minimum 2 characters).';
  }

  const cleanCountry = normaliseCountryCode(input.countryCode);
  if (input.market === 'USD' && (cleanCountry === 'IN' || cleanCountry === 'PK')) {
    countryWarning =
      `${cleanCountry === 'IN' ? 'India (IN)' : 'Pakistan (PK)'} is excluded from the Global USD affiliate market. Your selected country has not been changed — choose an eligible country before submitting.`;
    errors.countryCode = countryWarning;
  } else if (input.market === 'USD' && cleanCountry === 'BD') {
    countryWarning =
      'Bangladesh (BD) clients belong to the Bangladesh (BDT) market. Switch the market to BDT or select an eligible Global USD country.';
    errors.countryCode = countryWarning;
  } else {
    const check = validateMarketCountry(input.market, cleanCountry);
    if (!check.valid) {
      errors.countryCode = check.error ?? 'Select a valid country for the chosen market.';
      if (EXCLUDED_USD_COUNTRIES.has(cleanCountry) && input.market === 'USD') {
        countryWarning = errors.countryCode;
      }
    }
  }

  let normalisedAmount: string | null = null;
  let preview: CommissionCalculationResult | null = null;
  if (!input.projectAmount.trim()) {
    errors.projectAmount = 'Enter a project amount greater than zero.';
  } else {
    try {
      const minor = toMinorUnits(input.projectAmount);
      if (minor <= 0n) {
        errors.projectAmount = 'Project amount must be greater than zero.';
      } else {
        normalisedAmount = normaliseAmount(input.projectAmount);
        if (input.profile) {
          preview = calculateAffiliateCommissionPreview({
            settings: input.settings ?? DEFAULT_AFFILIATE_SETTINGS,
            affiliate: input.profile,
            referrals: input.referrals,
            projectAmount: normalisedAmount,
            market: input.market,
            now: input.now,
          });
        }
      }
    } catch {
      errors.projectAmount = 'Enter a valid numeric amount (e.g. 25000 or 1200.50).';
    }
  }

  const cleanProof = (input.proofUrl ?? '').trim();
  if (cleanProof && !/^https?:\/\/\S+$/i.test(cleanProof)) {
    errors.proofUrl = 'Proof URL must start with http:// or https://.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    countryWarning,
    errors,
    normalisedAmount,
    preview,
  };
}

export interface PayoutValidationResult {
  valid: boolean;
  minimum: string;
  availableBalance: string;
  reservedBalance: string;
  requestableBalance: string;
  normalisedAmount: string | null;
  reason: string | null;
  fieldErrors: Record<string, string>;
}

export function validatePayoutRequestForm(input: {
  market: AffiliateMarket | '' | null;
  amount: string;
  payoutMethod: string;
  payoutDestination: string;
  profile: AffiliateProfile | null;
  settings: AffiliateSettings | null;
  payouts: ReadonlyArray<AffiliatePayoutRequest>;
}): PayoutValidationResult {
  const fieldErrors: Record<string, string> = {};

  if (input.market !== 'BDT' && input.market !== 'USD') {
    return {
      valid: false,
      minimum: '0.00',
      availableBalance: '0.00',
      reservedBalance: '0.00',
      requestableBalance: '0.00',
      normalisedAmount: null,
      reason: 'Select a valid market (BDT or USD).',
      fieldErrors: { market: 'Select a valid market.' },
    };
  }

  const minimum = getEffectiveWithdrawalMinimum(input.settings, input.market);
  const availableBalance = normaliseAmount(
    input.profile
      ? input.market === 'BDT'
        ? input.profile.available_balance_bdt
        : input.profile.available_balance_usd
      : '0.00',
  );
  const reservedBalance = computeReservedPayoutTotal(input.payouts, input.market);
  const rawRequestable = subtractAmounts(availableBalance, reservedBalance);
  const requestableBalance =
    toMinorUnits(rawRequestable) < 0n ? '0.00' : rawRequestable;

  let reason: string | null = null;

  if (!input.profile?.is_active) {
    reason = 'Your affiliate profile is inactive and cannot request withdrawals.';
  } else if (compareAmounts(requestableBalance, minimum) < 0) {
    reason = `Your unreserved ${input.market} balance (${formatAffiliateCurrency(
      requestableBalance,
      input.market,
    )}) is below the minimum withdrawal threshold of ${formatAffiliateCurrency(
      minimum,
      input.market,
    )}.`;
  }

  let normalisedAmount: string | null = null;
  if (!input.amount.trim()) {
    fieldErrors.amount = 'Enter a withdrawal amount.';
  } else {
    try {
      const minor = toMinorUnits(input.amount);
      if (minor <= 0n) {
        fieldErrors.amount = 'Withdrawal amount must be greater than zero.';
      } else {
        normalisedAmount = normaliseAmount(input.amount);
        if (compareAmounts(normalisedAmount, minimum) < 0) {
          fieldErrors.amount = `Minimum withdrawal for ${input.market} is ${formatAffiliateCurrency(
            minimum,
            input.market,
          )}.`;
        } else if (compareAmounts(normalisedAmount, requestableBalance) > 0) {
          fieldErrors.amount = `Amount exceeds your unreserved ${input.market} balance (${formatAffiliateCurrency(
            requestableBalance,
            input.market,
          )}).`;
        }
      }
    } catch {
      fieldErrors.amount = 'Enter a valid numeric withdrawal amount.';
    }
  }

  const method = input.payoutMethod.trim();
  if (method.length < 2) {
    fieldErrors.payoutMethod = 'Select a payout method.';
  }

  const destination = input.payoutDestination.trim();
  if (destination.length < 3) {
    fieldErrors.payoutDestination = 'Enter valid payout account details.';
  }

  const firstFieldError = Object.values(fieldErrors)[0] ?? null;

  return {
    valid: !reason && Object.keys(fieldErrors).length === 0,
    minimum,
    availableBalance,
    reservedBalance,
    requestableBalance,
    normalisedAmount,
    reason: reason ?? firstFieldError,
    fieldErrors,
  };
}

export function formatShortDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  const parsed = Date.parse(iso);
  if (!Number.isFinite(parsed)) return '—';
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(parsed));
}

export function clampPercent(current: number, target: number): number {
  if (!Number.isFinite(current) || !Number.isFinite(target) || target <= 0) {
    return 0;
  }
  return Math.max(0, Math.min(100, Math.round((current / target) * 100)));
}
