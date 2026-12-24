/**
 * WPCarePoint Affiliate Admin Operations — Pure Helpers & Validation
 * Task: WPCP-P2.65-V01
 *
 * Reuses Task 2.63 BigInt currency math, market validation, and commission
 * preview engine. NEVER mutates balances or approves commissions locally.
 */

import {
  DEFAULT_AFFILIATE_SETTINGS,
  calculateAffiliateCommissionPreview,
} from './commissionEngine';
import {
  addAmounts,
  compareAmounts,
  normaliseAmount,
  normaliseRate,
  toMinorUnits,
} from './currency';
import { validateMarketCountry } from './marketValidation';
import type {
  AffiliateAdminDirectoryRow,
  AffiliateAuditLog,
  AffiliateClick,
  AffiliateLedgerEntry,
  AffiliateMarket,
  AffiliatePayoutRequest,
  AffiliatePayoutStatus,
  AffiliateReferral,
  AffiliateReferralStatus,
  AffiliateSettings,
  AffiliateTier,
  CommissionCalculationResult,
  UpdateAffiliateSettingsPatch,
} from './types';

// ----------------------------------------------------------------------------
// Payout State Machine (mirrors PostgreSQL RPC constraints)
// ----------------------------------------------------------------------------
const PAYOUT_ALLOWED_TRANSITIONS: Record<
  AffiliatePayoutStatus,
  ReadonlyArray<'approved' | 'paid' | 'rejected' | 'cancelled'>
> = {
  requested: ['approved', 'rejected', 'cancelled'],
  approved: ['paid', 'rejected', 'cancelled'],
  paid: [],
  rejected: [],
  cancelled: [],
};

export function canTransitionPayout(
  current: AffiliatePayoutStatus,
  next: 'approved' | 'paid' | 'rejected' | 'cancelled',
): boolean {
  return PAYOUT_ALLOWED_TRANSITIONS[current].includes(next);
}

// ----------------------------------------------------------------------------
// Enriched Affiliate Directory Row (for display & filtering only)
// ----------------------------------------------------------------------------
export interface EnrichedAffiliateRow extends AffiliateAdminDirectoryRow {
  clickCount: number;
  referralCount: number;
  markets: AffiliateMarket[];
  countries: string[];
  pendingPayoutBdt: string;
  pendingPayoutUsd: string;
  bdtCalc: CommissionCalculationResult;
  usdCalc: CommissionCalculationResult;
  highestTier: AffiliateTier;
  highestFloorRate: string;
}

const TIER_RANK: Record<AffiliateTier, number> = {
  starter: 0,
  rising: 1,
  pro: 2,
  elite: 3,
};

export function enrichAffiliateDirectoryRows(input: {
  affiliates: ReadonlyArray<AffiliateAdminDirectoryRow>;
  clicks: ReadonlyArray<AffiliateClick>;
  referrals: ReadonlyArray<AffiliateReferral>;
  payouts: ReadonlyArray<AffiliatePayoutRequest>;
  settings: AffiliateSettings | null;
  now?: Date;
}): EnrichedAffiliateRow[] {
  const effectiveSettings = input.settings ?? DEFAULT_AFFILIATE_SETTINGS;

  const clicksByAff = new Map<string, number>();
  for (const click of input.clicks) {
    clicksByAff.set(click.affiliate_id, (clicksByAff.get(click.affiliate_id) ?? 0) + 1);
  }

  const refsByAff = new Map<string, AffiliateReferral[]>();
  for (const ref of input.referrals) {
    const list = refsByAff.get(ref.affiliate_id) ?? [];
    list.push(ref);
    refsByAff.set(ref.affiliate_id, list);
  }

  const pendingBdtByAff = new Map<string, string>();
  const pendingUsdByAff = new Map<string, string>();
  for (const payout of input.payouts) {
    if (payout.status !== 'requested' && payout.status !== 'approved') continue;
    if (payout.currency === 'BDT') {
      pendingBdtByAff.set(
        payout.affiliate_id,
        addAmounts(pendingBdtByAff.get(payout.affiliate_id) ?? '0.00', payout.amount),
      );
    } else {
      pendingUsdByAff.set(
        payout.affiliate_id,
        addAmounts(pendingUsdByAff.get(payout.affiliate_id) ?? '0.00', payout.amount),
      );
    }
  }

  return input.affiliates.map((aff) => {
    const affRefs = refsByAff.get(aff.id) ?? [];
    const markets = Array.from(new Set(affRefs.map((r) => r.market)));
    const countries = Array.from(new Set(affRefs.map((r) => r.country_code))).sort();

    const bdtCalc = calculateAffiliateCommissionPreview({
      settings: effectiveSettings,
      affiliate: aff,
      referrals: affRefs,
      projectAmount: '100.00',
      market: 'BDT',
      now: input.now,
    });
    const usdCalc = calculateAffiliateCommissionPreview({
      settings: effectiveSettings,
      affiliate: aff,
      referrals: affRefs,
      projectAmount: '100.00',
      market: 'USD',
      now: input.now,
    });

    const highestTier =
      TIER_RANK[bdtCalc.effective_tier] >= TIER_RANK[usdCalc.effective_tier]
        ? bdtCalc.effective_tier
        : usdCalc.effective_tier;

    return {
      ...aff,
      clickCount: clicksByAff.get(aff.id) ?? 0,
      referralCount: affRefs.length,
      markets,
      countries,
      pendingPayoutBdt: pendingBdtByAff.get(aff.id) ?? '0.00',
      pendingPayoutUsd: pendingUsdByAff.get(aff.id) ?? '0.00',
      bdtCalc,
      usdCalc,
      highestTier,
      highestFloorRate: bdtCalc.lifetime_floor_rate,
    };
  });
}

// ----------------------------------------------------------------------------
// Admin KPI Summary (exact BigInt math per currency)
// ----------------------------------------------------------------------------
export interface AdminAffiliateKpiSummary {
  totalAffiliates: number;
  activeAffiliates: number;
  suspendedAffiliates: number;
  pendingReferrals: number;
  draftReferrals: number;
  approvedReferrals: number;
  rejectedReferrals: number;
  pendingPayoutRequests: number;
  approvedAwaitingPayment: number;
  availableLiabilityBdt: string;
  availableLiabilityUsd: string;
  totalPaidBdt: string;
  totalPaidUsd: string;
  pendingPayoutAmountBdt: string;
  pendingPayoutAmountUsd: string;
}

export function computeAdminKpiSummary(input: {
  affiliates: ReadonlyArray<AffiliateAdminDirectoryRow>;
  referrals: ReadonlyArray<AffiliateReferral>;
  payouts: ReadonlyArray<AffiliatePayoutRequest>;
}): AdminAffiliateKpiSummary {
  let activeAffiliates = 0;
  let suspendedAffiliates = 0;
  let availableLiabilityBdt = '0.00';
  let availableLiabilityUsd = '0.00';
  let totalPaidBdt = '0.00';
  let totalPaidUsd = '0.00';

  for (const aff of input.affiliates) {
    if (aff.is_active) activeAffiliates += 1;
    else suspendedAffiliates += 1;
    availableLiabilityBdt = addAmounts(availableLiabilityBdt, aff.available_balance_bdt);
    availableLiabilityUsd = addAmounts(availableLiabilityUsd, aff.available_balance_usd);
    totalPaidBdt = addAmounts(totalPaidBdt, aff.total_paid_bdt);
    totalPaidUsd = addAmounts(totalPaidUsd, aff.total_paid_usd);
  }

  let pendingReferrals = 0;
  let draftReferrals = 0;
  let approvedReferrals = 0;
  let rejectedReferrals = 0;
  for (const ref of input.referrals) {
    if (ref.status === 'pending') pendingReferrals += 1;
    else if (ref.status === 'draft') draftReferrals += 1;
    else if (ref.status === 'approved') approvedReferrals += 1;
    else if (ref.status === 'rejected') rejectedReferrals += 1;
  }

  let pendingPayoutRequests = 0;
  let approvedAwaitingPayment = 0;
  let pendingPayoutAmountBdt = '0.00';
  let pendingPayoutAmountUsd = '0.00';
  for (const payout of input.payouts) {
    if (payout.status === 'requested') pendingPayoutRequests += 1;
    if (payout.status === 'approved') approvedAwaitingPayment += 1;
    if (payout.status === 'requested' || payout.status === 'approved') {
      if (payout.currency === 'BDT') {
        pendingPayoutAmountBdt = addAmounts(pendingPayoutAmountBdt, payout.amount);
      } else {
        pendingPayoutAmountUsd = addAmounts(pendingPayoutAmountUsd, payout.amount);
      }
    }
  }

  return {
    totalAffiliates: input.affiliates.length,
    activeAffiliates,
    suspendedAffiliates,
    pendingReferrals,
    draftReferrals,
    approvedReferrals,
    rejectedReferrals,
    pendingPayoutRequests,
    approvedAwaitingPayment,
    availableLiabilityBdt,
    availableLiabilityUsd,
    totalPaidBdt,
    totalPaidUsd,
    pendingPayoutAmountBdt,
    pendingPayoutAmountUsd,
  };
}

// ----------------------------------------------------------------------------
// Directory / Queue / Audit Filtering
// ----------------------------------------------------------------------------
export interface AdminAffiliateFilters {
  search: string;
  market: 'all' | AffiliateMarket;
  country: string;
  tier: 'all' | AffiliateTier;
  status: 'all' | 'active' | 'inactive';
  fromDate: string;
  toDate: string;
}

export function filterAdminAffiliates(
  rows: ReadonlyArray<EnrichedAffiliateRow>,
  filters: AdminAffiliateFilters,
): EnrichedAffiliateRow[] {
  const query = filters.search.trim().toLowerCase();
  const countryFilter = filters.country.trim().toUpperCase();
  const fromMs = filters.fromDate ? Date.parse(`${filters.fromDate}T00:00:00.000Z`) : null;
  const toMs = filters.toDate ? Date.parse(`${filters.toDate}T23:59:59.999Z`) : null;

  return rows.filter((row) => {
    if (filters.status === 'active' && !row.is_active) return false;
    if (filters.status === 'inactive' && row.is_active) return false;
    if (filters.market !== 'all' && !row.markets.includes(filters.market)) return false;
    if (countryFilter && !row.countries.includes(countryFilter)) return false;
    if (filters.tier !== 'all' && row.highestTier !== filters.tier) return false;

    if (query) {
      const hay = `${row.display_name} ${row.email ?? ''} ${row.referral_code} ${row.id} ${row.user_id}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }

    const createdMs = Date.parse(row.created_at);
    if (fromMs !== null && Number.isFinite(fromMs) && createdMs < fromMs) return false;
    if (toMs !== null && Number.isFinite(toMs) && createdMs > toMs) return false;
    return true;
  });
}

export interface AdminReferralFilters {
  search: string;
  status: 'all' | AffiliateReferralStatus;
  market: 'all' | AffiliateMarket;
  country: string;
  affiliateId: string;
  fromDate: string;
  toDate: string;
}

export function filterAdminReferrals(
  referrals: ReadonlyArray<AffiliateReferral>,
  filters: AdminReferralFilters,
  affiliateLookup: ReadonlyMap<string, AffiliateAdminDirectoryRow>,
): AffiliateReferral[] {
  const query = filters.search.trim().toLowerCase();
  const countryFilter = filters.country.trim().toUpperCase();
  const fromMs = filters.fromDate ? Date.parse(`${filters.fromDate}T00:00:00.000Z`) : null;
  const toMs = filters.toDate ? Date.parse(`${filters.toDate}T23:59:59.999Z`) : null;

  return referrals.filter((ref) => {
    if (filters.status !== 'all' && ref.status !== filters.status) return false;
    if (filters.market !== 'all' && ref.market !== filters.market) return false;
    if (countryFilter && ref.country_code.toUpperCase() !== countryFilter) return false;
    if (filters.affiliateId && ref.affiliate_id !== filters.affiliateId) return false;

    if (query) {
      const aff = affiliateLookup.get(ref.affiliate_id);
      const hay = `${ref.client_name} ${ref.id} ${ref.country_code} ${ref.market} ${ref.notes ?? ''} ${aff?.display_name ?? ''} ${aff?.referral_code ?? ''}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }

    const createdMs = Date.parse(ref.created_at);
    if (fromMs !== null && Number.isFinite(fromMs) && createdMs < fromMs) return false;
    if (toMs !== null && Number.isFinite(toMs) && createdMs > toMs) return false;
    return true;
  });
}

/**
 * Flags potential duplicate or suspicious submissions across referrals so
 * reviewing admins can investigate before approval.
 */
export function detectDuplicateReferralWarnings(
  referrals: ReadonlyArray<AffiliateReferral>,
): Map<string, string[]> {
  const warnings = new Map<string, string[]>();
  const addWarning = (id: string, msg: string) => {
    const existing = warnings.get(id) ?? [];
    if (!existing.includes(msg)) existing.push(msg);
    warnings.set(id, existing);
  };

  const byClientMarket = new Map<string, AffiliateReferral[]>();
  const byProofUrl = new Map<string, AffiliateReferral[]>();

  for (const ref of referrals) {
    const key = `${ref.client_name.trim().toLowerCase().replace(/\s+/g, ' ')}::${ref.market}`;
    const list = byClientMarket.get(key) ?? [];
    list.push(ref);
    byClientMarket.set(key, list);

    if (ref.proof_url) {
      const proofKey = ref.proof_url.trim().toLowerCase();
      const proofList = byProofUrl.get(proofKey) ?? [];
      proofList.push(ref);
      byProofUrl.set(proofKey, proofList);
    }
  }

  for (const list of byClientMarket.values()) {
    if (list.length > 1) {
      for (const ref of list) {
        addWarning(ref.id, `Duplicate client name in ${ref.market} (${list.length} records)`);
      }
    }
  }

  for (const list of byProofUrl.values()) {
    if (list.length > 1) {
      for (const ref of list) {
        addWarning(ref.id, `Shared proof URL across ${list.length} referrals`);
      }
    }
  }

  return warnings;
}

export interface AdminPayoutFilters {
  search: string;
  status: 'all' | AffiliatePayoutStatus;
  market: 'all' | AffiliateMarket;
  affiliateId: string;
  fromDate: string;
  toDate: string;
}

export function filterAdminPayouts(
  payouts: ReadonlyArray<AffiliatePayoutRequest>,
  filters: AdminPayoutFilters,
  affiliateLookup: ReadonlyMap<string, AffiliateAdminDirectoryRow>,
): AffiliatePayoutRequest[] {
  const query = filters.search.trim().toLowerCase();
  const fromMs = filters.fromDate ? Date.parse(`${filters.fromDate}T00:00:00.000Z`) : null;
  const toMs = filters.toDate ? Date.parse(`${filters.toDate}T23:59:59.999Z`) : null;

  return payouts.filter((p) => {
    if (filters.status !== 'all' && p.status !== filters.status) return false;
    if (filters.market !== 'all' && p.currency !== filters.market) return false;
    if (filters.affiliateId && p.affiliate_id !== filters.affiliateId) return false;

    if (query) {
      const aff = affiliateLookup.get(p.affiliate_id);
      const hay = `${p.id} ${p.payout_method} ${p.currency} ${p.status} ${p.payment_reference ?? ''} ${aff?.display_name ?? ''} ${aff?.referral_code ?? ''}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }

    const createdMs = Date.parse(p.created_at);
    if (fromMs !== null && Number.isFinite(fromMs) && createdMs < fromMs) return false;
    if (toMs !== null && Number.isFinite(toMs) && createdMs > toMs) return false;
    return true;
  });
}

// ----------------------------------------------------------------------------
// Unified Ledger & Admin Audit Feed Filtering
// ----------------------------------------------------------------------------
export interface FinancialActivityRow {
  id: string;
  recordKind: 'ledger' | 'audit';
  timestamp: string;
  affiliateId: string | null;
  market: AffiliateMarket | null;
  entityType: string;
  entityId: string | null;
  txType: string;
  status: string;
  amount: string | null;
  commissionRate: string | null;
  reference: string | null;
  actorUserId: string | null;
  summary: string;
  beforeState: Record<string, unknown> | null;
  afterState: Record<string, unknown> | null;
}

export function buildFinancialActivityRows(
  ledger: ReadonlyArray<AffiliateLedgerEntry>,
  auditLogs: ReadonlyArray<AffiliateAuditLog>,
): FinancialActivityRow[] {
  const rows: FinancialActivityRow[] = [];

  for (const l of ledger) {
    const rateRaw = l.metadata?.effective_rate;
    const rate =
      typeof rateRaw === 'string' || typeof rateRaw === 'number'
        ? String(rateRaw)
        : null;
    rows.push({
      id: `ledger-${l.id}`,
      recordKind: 'ledger',
      timestamp: l.created_at,
      affiliateId: l.affiliate_id,
      market: l.currency,
      entityType: l.referral_id ? 'referral' : l.payout_request_id ? 'payout' : 'ledger',
      entityId: l.referral_id ?? l.payout_request_id ?? l.id,
      txType: `${l.entry_type}:${l.reason}`,
      status: 'posted',
      amount: normaliseAmount(l.amount),
      commissionRate: rate,
      reference: l.idempotency_key,
      actorUserId: l.created_by,
      summary: l.description,
      beforeState: null,
      afterState: { balance_after: l.balance_after, ...l.metadata },
    });
  }

  for (const a of auditLogs) {
    const marketCandidate =
      (typeof a.after_state?.currency === 'string' ? a.after_state.currency : null) ??
      (typeof a.after_state?.market === 'string' ? a.after_state.market : null) ??
      (typeof a.before_state?.currency === 'string' ? a.before_state.currency : null);
    const market: AffiliateMarket | null =
      marketCandidate === 'BDT' || marketCandidate === 'USD' ? marketCandidate : null;

    const amountCandidate =
      a.after_state?.commission_amount ?? a.after_state?.amount ?? null;
    const rateCandidate = a.after_state?.applied_rate ?? null;
    const statusCandidate =
      typeof a.after_state?.status === 'string' ? a.after_state.status : 'logged';
    const affCandidate =
      a.entity_type === 'affiliate'
        ? a.entity_id
        : typeof a.after_state?.affiliate_id === 'string'
        ? a.after_state.affiliate_id
        : null;
    const refCandidate =
      typeof a.after_state?.payment_reference === 'string'
        ? a.after_state.payment_reference
        : a.entity_id;

    rows.push({
      id: `audit-${a.id}`,
      recordKind: 'audit',
      timestamp: a.created_at,
      affiliateId: affCandidate,
      market,
      entityType: a.entity_type,
      entityId: a.entity_id,
      txType: a.action,
      status: statusCandidate,
      amount:
        typeof amountCandidate === 'string' || typeof amountCandidate === 'number'
          ? normaliseAmount(amountCandidate)
          : null,
      commissionRate:
        typeof rateCandidate === 'string' || typeof rateCandidate === 'number'
          ? String(rateCandidate)
          : null,
      reference: refCandidate,
      actorUserId: a.actor_user_id,
      summary: a.summary,
      beforeState: a.before_state,
      afterState: a.after_state,
    });
  }

  rows.sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp));
  return rows;
}

export interface FinancialActivityFilters {
  search: string;
  recordKind: 'all' | 'ledger' | 'audit';
  market: 'all' | AffiliateMarket;
  affiliateId: string;
  entityType: 'all' | 'settings' | 'affiliate' | 'referral' | 'payout' | 'ledger';
  entityId: string;
  txType: string;
  actorUserId: string;
  status: string;
  fromDate: string;
  toDate: string;
}

export function filterFinancialActivity(
  rows: ReadonlyArray<FinancialActivityRow>,
  filters: FinancialActivityFilters,
): FinancialActivityRow[] {
  const query = filters.search.trim().toLowerCase();
  const entityIdQuery = filters.entityId.trim().toLowerCase();
  const actorQuery = filters.actorUserId.trim().toLowerCase();
  const txQuery = filters.txType.trim().toLowerCase();
  const statusQuery = filters.status.trim().toLowerCase();
  const fromMs = filters.fromDate ? Date.parse(`${filters.fromDate}T00:00:00.000Z`) : null;
  const toMs = filters.toDate ? Date.parse(`${filters.toDate}T23:59:59.999Z`) : null;

  return rows.filter((row) => {
    if (filters.recordKind !== 'all' && row.recordKind !== filters.recordKind) return false;
    if (filters.market !== 'all' && row.market !== filters.market) return false;
    if (filters.affiliateId && row.affiliateId !== filters.affiliateId) return false;
    if (filters.entityType !== 'all' && row.entityType !== filters.entityType) return false;
    if (entityIdQuery && !(row.entityId ?? '').toLowerCase().includes(entityIdQuery)) return false;
    if (actorQuery && !(row.actorUserId ?? '').toLowerCase().includes(actorQuery)) return false;
    if (txQuery && !row.txType.toLowerCase().includes(txQuery)) return false;
    if (statusQuery && !row.status.toLowerCase().includes(statusQuery)) return false;
    if (query) {
      const hay = `${row.summary} ${row.reference ?? ''} ${row.txType} ${row.entityId ?? ''} ${row.actorUserId ?? ''}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }
    const ts = Date.parse(row.timestamp);
    if (fromMs !== null && Number.isFinite(fromMs) && ts < fromMs) return false;
    if (toMs !== null && Number.isFinite(toMs) && ts > toMs) return false;
    return true;
  });
}

// ----------------------------------------------------------------------------
// Spreadsheet Formula-Injection-Safe CSV Export (excludes payout PII/secrets)
// ----------------------------------------------------------------------------
export function neutralizeCsvCell(value: unknown): string {
  const raw = value === null || value === undefined ? '' : String(value);
  const cleaned = raw.replace(/\r?\n/g, ' ');
  const neutralized = /^[=+\-@\t\r]/.test(cleaned) ? `'${cleaned}` : cleaned;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

export function buildAdminFinancialCsv(
  rows: ReadonlyArray<FinancialActivityRow>,
): string {
  const header = [
    'Record Kind',
    'Timestamp (UTC)',
    'Affiliate ID',
    'Market',
    'Entity Type',
    'Entity ID',
    'Transaction Type',
    'Status',
    'Amount',
    'Commission Rate',
    'Reference',
    'Admin Actor ID',
    'Summary',
  ];

  const lines = [header.map(neutralizeCsvCell).join(',')];
  for (const r of rows) {
    lines.push(
      [
        r.recordKind,
        r.timestamp,
        r.affiliateId ?? '',
        r.market ?? '',
        r.entityType,
        r.entityId ?? '',
        r.txType,
        r.status,
        r.amount ?? '',
        r.commissionRate ?? '',
        r.reference ?? '',
        r.actorUserId ?? '',
        r.summary,
      ]
        .map(neutralizeCsvCell)
        .join(','),
    );
  }
  return lines.join('\r\n');
}

// ----------------------------------------------------------------------------
// Settings Validation (mirrors PostgreSQL CHECK constraints)
// ----------------------------------------------------------------------------
export interface SettingsValidationResult {
  valid: boolean;
  errors: Record<string, string>;
  patch: UpdateAffiliateSettingsPatch | null;
}

export function validateAffiliateSettingsDraft(
  draft: UpdateAffiliateSettingsPatch & { change_reason?: string },
): SettingsValidationResult {
  const errors: Record<string, string> = {};

  const checkRate = (key: keyof UpdateAffiliateSettingsPatch, label: string): string | null => {
    const raw = draft[key];
    if (raw === undefined || raw === null || raw === '') {
      errors[key] = `${label} is required.`;
      return null;
    }
    try {
      const normalised = normaliseRate(raw as string | number);
      const numeric = Number(normalised);
      if (!Number.isFinite(numeric) || numeric <= 0 || numeric > 1) {
        errors[key] = `${label} must be greater than 0 and at most 1 (e.g. 0.15 for 15%).`;
        return null;
      }
      return normalised;
    } catch {
      errors[key] = `${label} must be a valid decimal fraction (e.g. 0.1000).`;
      return null;
    }
  };

  const checkPositiveInt = (
    key: keyof UpdateAffiliateSettingsPatch,
    label: string,
    min = 1,
    max = 100000,
  ): number | null => {
    const raw = Number(draft[key]);
    if (!Number.isInteger(raw) || raw < min || raw > max) {
      errors[key] = `${label} must be a whole number between ${min} and ${max}.`;
      return null;
    }
    return raw;
  };

  const checkMoney = (
    key: keyof UpdateAffiliateSettingsPatch,
    label: string,
  ): string | null => {
    const raw = draft[key];
    if (raw === undefined || raw === null || raw === '') {
      errors[key] = `${label} is required.`;
      return null;
    }
    try {
      if (toMinorUnits(raw as string | number) <= 0n) {
        errors[key] = `${label} must be greater than zero.`;
        return null;
      }
      return normaliseAmount(raw as string | number);
    } catch {
      errors[key] = `${label} must be a valid positive amount.`;
      return null;
    }
  };

  const rateStarter = checkRate('rate_starter', 'Starter rate');
  const rateRising = checkRate('rate_rising', 'Rising rate');
  const ratePro = checkRate('rate_pro', 'Pro rate');
  const rateElite = checkRate('rate_elite', 'Elite rate');

  if (rateStarter && rateRising && compareAmounts(rateStarter, rateRising) > 0) {
    errors.rate_rising = 'Rising rate must be at least the Starter rate.';
  }
  if (rateRising && ratePro && compareAmounts(rateRising, ratePro) > 0) {
    errors.rate_pro = 'Pro rate must be at least the Rising rate.';
  }
  if (ratePro && rateElite && compareAmounts(ratePro, rateElite) > 0) {
    errors.rate_elite = 'Elite rate must be at least the Pro rate.';
  }

  const winRising = checkPositiveInt('rolling_window_rising_days', 'Rising window (days)', 1, 365);
  const winPro = checkPositiveInt('rolling_window_pro_days', 'Pro window (days)', 1, 365);
  const winElite = checkPositiveInt('rolling_window_elite_days', 'Elite window (days)', 1, 365);

  if (winRising !== null && winPro !== null && winRising > winPro) {
    errors.rolling_window_pro_days = 'Pro window must be >= Rising window.';
  }
  if (winPro !== null && winElite !== null && winPro > winElite) {
    errors.rolling_window_elite_days = 'Elite window must be >= Pro window.';
  }

  const tRisingBdt = checkPositiveInt('threshold_rising_bdt_30d', 'BDT Rising threshold', 1, 5000);
  const tProBdt = checkPositiveInt('threshold_pro_bdt_60d', 'BDT Pro threshold', 1, 5000);
  const tEliteBdt = checkPositiveInt('threshold_elite_bdt_90d', 'BDT Elite threshold', 1, 5000);

  const tRisingUsd = checkPositiveInt('threshold_rising_usd_30d', 'USD Rising threshold', 1, 5000);
  const tProUsd = checkPositiveInt('threshold_pro_usd_60d', 'USD Pro threshold', 1, 5000);
  const tEliteUsd = checkPositiveInt('threshold_elite_usd_90d', 'USD Elite threshold', 1, 5000);

  const floor1Count = checkPositiveInt('lifetime_floor_tier1_referrals', 'Floor 1 referrals', 1, 10000);
  const floor2Count = checkPositiveInt('lifetime_floor_tier2_referrals', 'Floor 2 referrals', 1, 10000);
  const floor1Rate = checkRate('lifetime_floor_tier1_rate', 'Floor 1 rate');
  const floor2Rate = checkRate('lifetime_floor_tier2_rate', 'Floor 2 rate');

  if (floor1Count !== null && floor2Count !== null && floor2Count <= floor1Count) {
    errors.lifetime_floor_tier2_referrals = 'Floor 2 referral count must exceed Floor 1.';
  }
  if (floor1Rate && rateStarter && compareAmounts(floor1Rate, rateStarter) < 0) {
    errors.lifetime_floor_tier1_rate = 'Floor 1 rate must be at least the Starter rate.';
  }
  if (floor1Rate && floor2Rate && compareAmounts(floor2Rate, floor1Rate) < 0) {
    errors.lifetime_floor_tier2_rate = 'Floor 2 rate must be >= Floor 1 rate.';
  }

  const minBdt = checkMoney('min_withdrawal_bdt', 'BDT minimum withdrawal');
  const minUsd = checkMoney('min_withdrawal_usd', 'USD minimum withdrawal');
  const attributionSec = checkPositiveInt(
    'referral_attribution_seconds',
    'Referral attribution duration (seconds)',
    86400,
    7776000,
  );

  const reason = (draft.change_reason ?? '').trim();
  if (reason.length < 3) {
    errors.change_reason = 'Enter a short reason for this settings update (min 3 characters).';
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors, patch: null };
  }

  return {
    valid: true,
    errors: {},
    patch: {
      programme_active: Boolean(draft.programme_active),
      min_withdrawal_bdt: minBdt!,
      min_withdrawal_usd: minUsd!,
      rate_starter: rateStarter!,
      rate_rising: rateRising!,
      rate_pro: ratePro!,
      rate_elite: rateElite!,
      rolling_window_rising_days: winRising!,
      rolling_window_pro_days: winPro!,
      rolling_window_elite_days: winElite!,
      threshold_rising_bdt_30d: tRisingBdt!,
      threshold_pro_bdt_60d: tProBdt!,
      threshold_elite_bdt_90d: tEliteBdt!,
      threshold_rising_usd_30d: tRisingUsd!,
      threshold_pro_usd_60d: tProUsd!,
      threshold_elite_usd_90d: tEliteUsd!,
      lifetime_floor_tier1_referrals: floor1Count!,
      lifetime_floor_tier1_rate: floor1Rate!,
      lifetime_floor_tier2_referrals: floor2Count!,
      lifetime_floor_tier2_rate: floor2Rate!,
      referral_attribution_seconds: attributionSec!,
      change_reason: reason,
    },
  };
}

export function validateManualReferralDraft(input: {
  affiliateId: string;
  clientName: string;
  countryCode: string;
  market: AffiliateMarket;
  projectAmount: string;
  proofUrl: string;
  reason: string;
}): { valid: boolean; errors: Record<string, string> } {
  const errors: Record<string, string> = {};
  if (!input.affiliateId.trim()) errors.affiliateId = 'Select an existing affiliate.';
  if (input.clientName.trim().length < 2) errors.clientName = 'Client name must be at least 2 characters.';
  const marketCheck = validateMarketCountry(input.market, input.countryCode);
  if (!marketCheck.valid) {
    errors.countryCode = marketCheck.error ?? 'Invalid market/country combination.';
  }
  try {
    if (!input.projectAmount.trim() || toMinorUnits(input.projectAmount) <= 0n) {
      errors.projectAmount = 'Enter a project amount greater than zero.';
    }
  } catch {
    errors.projectAmount = 'Enter a valid numeric project amount.';
  }
  if (input.proofUrl.trim() && !/^https?:\/\/\S+$/i.test(input.proofUrl.trim())) {
    errors.proofUrl = 'Proof URL must start with http:// or https://.';
  }
  if (input.reason.trim().length < 3) {
    errors.reason = 'Provide a clear reason for manual entry (min 3 characters).';
  }
  return { valid: Object.keys(errors).length === 0, errors };
}
