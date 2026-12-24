/**
 * WPCarePoint Customer Account Portal — Pure Helpers & Validation
 * Task: WPCP-P2.66-V01
 *
 * Pure Node- and browser-safe utilities for:
 *   - Safe same-origin return URL sanitisation (prevents open redirects & admin crossover)
 *   - Customer profile draft validation
 *   - Affiliate application draft validation (reuses P2.63 marketValidation)
 *   - Genuine WPCarePoint service offerings derived directly from SERVICES_HUB_DATA
 *   - Human-readable status labels
 */

import { SERVICES_HUB_DATA } from '../../data/servicesHubData';
import {
  isValidCountryCode,
  normaliseCountryCode,
  validateMarketCountry,
} from '../affiliate/marketValidation';
import type { AffiliateMarket } from '../affiliate/types';
import type {
  AccountDashboardSection,
  CustomerAffiliateAccessStatus,
  CustomerProfileDraft,
  SubmitAffiliateApplicationInput,
  WpcarepointServiceOffering,
} from './types';

export const ACCOUNT_LOGIN_ROUTE = '/login/';
export const ACCOUNT_DASHBOARD_ROUTE = '/account/';
export const ACCOUNT_AFFILIATE_ROUTE = '/account/affiliate/';
export const ACCOUNT_AFFILIATE_DASHBOARD_ROUTE = '/account/affiliate/dashboard/';
export const ACCOUNT_AFFILIATE_SECTION_ROUTE = '/account/?section=affiliate';

export const ACCOUNT_SECTIONS: ReadonlyArray<AccountDashboardSection> = [
  'overview',
  'profile',
  'services',
  'affiliate',
];

const ALLOWED_RETURN_PREFIXES = ['/account'] as const;

export function parseAccountSection(search: string | null | undefined): AccountDashboardSection {
  if (!search || typeof search !== 'string') return 'overview';
  try {
    const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
    const raw = (params.get('section') ?? '').trim().toLowerCase();
    if ((ACCOUNT_SECTIONS as ReadonlyArray<string>).includes(raw)) {
      return raw as AccountDashboardSection;
    }
  } catch {
    return 'overview';
  }
  return 'overview';
}

export const PROMOTION_CHANNEL_OPTIONS: ReadonlyArray<{ id: string; label: string }> = [
  { id: 'website_blog', label: 'Website or Blog' },
  { id: 'youtube_video', label: 'YouTube or Video Tutorials' },
  { id: 'newsletter_email', label: 'Opt-in Email Newsletter' },
  { id: 'social_linkedin', label: 'LinkedIn / Professional Network' },
  { id: 'social_facebook_x', label: 'Facebook, X, or Communities' },
  { id: 'agency_clients', label: 'Client or Agency Recommendations' },
  { id: 'tutorials_courses', label: 'Courses or Technical Guides' },
  { id: 'direct_network', label: 'Direct Business Network' },
];

export const COMMON_COUNTRY_OPTIONS: ReadonlyArray<{ code: string; name: string }> = [
  { code: 'GB', name: 'United Kingdom (GB)' },
  { code: 'BD', name: 'Bangladesh (BD)' },
  { code: 'US', name: 'United States (US)' },
  { code: 'CA', name: 'Canada (CA)' },
  { code: 'AU', name: 'Australia (AU)' },
  { code: 'NZ', name: 'New Zealand (NZ)' },
  { code: 'IE', name: 'Ireland (IE)' },
  { code: 'DE', name: 'Germany (DE)' },
  { code: 'NL', name: 'Netherlands (NL)' },
  { code: 'FR', name: 'France (FR)' },
  { code: 'SG', name: 'Singapore (SG)' },
  { code: 'MY', name: 'Malaysia (MY)' },
  { code: 'AE', name: 'United Arab Emirates (AE)' },
  { code: 'IN', name: 'India (IN — excluded from USD)' },
  { code: 'PK', name: 'Pakistan (PK — excluded from USD)' },
];

/**
 * Validates and normalises a post-authentication return path.
 * Strictly permits single-leading-slash same-origin paths under `/account`.
 * Rejects protocol-relative URLs (`//...`), backslashes, schemes (`javascript:`,
 * `https:`), control characters, and `/69admin` crossovers.
 */
export function sanitizeReturnPath(
  raw: string | null | undefined,
  fallback: string = ACCOUNT_DASHBOARD_ROUTE,
): string {
  if (typeof raw !== 'string') return fallback;

  const trimmed = raw.trim();
  if (!trimmed) return fallback;

  // Reject control characters, backslashes, or leading whitespace tricks
  if (/[\u0000-\u001f\u007f\\]/.test(trimmed)) return fallback;

  // Must start with a single '/' and never '//'
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) return fallback;

  // Reject embedded schemes like '/https://...' or 'javascript:'
  const lower = trimmed.toLowerCase();
  if (lower.includes('://') || lower.includes('javascript:') || lower.includes('data:')) {
    return fallback;
  }

  // Extract pathname and query separately so only the canonical `section` param
  // is preserved on `/account/` (blocks arbitrary query/hash tampering).
  const withoutHash = trimmed.split('#', 1)[0] ?? '';
  const qIndex = withoutHash.indexOf('?');
  const pathOnly = qIndex >= 0 ? withoutHash.slice(0, qIndex) : withoutHash;
  const rawQuery = qIndex >= 0 ? withoutHash.slice(qIndex + 1) : '';
  const normalisedPath =
    pathOnly === '/' ? '/' : `${pathOnly.replace(/\/+$/, '')}/`.toLowerCase();

  // Explicitly block admin paths regardless of casing
  if (normalisedPath.startsWith('/69admin/')) {
    return fallback;
  }

  const allowed = ALLOWED_RETURN_PREFIXES.some((prefix) => {
    const prefixSlash = `${prefix}/`;
    return normalisedPath === prefixSlash || normalisedPath.startsWith(prefixSlash);
  });

  if (!allowed) return fallback;

  if (normalisedPath === '/account/') {
    const section = parseAccountSection(rawQuery);
    return section === 'overview'
      ? ACCOUNT_DASHBOARD_ROUTE
      : `${ACCOUNT_DASHBOARD_ROUTE}?section=${section}`;
  }
  if (normalisedPath === '/account/affiliate/') return ACCOUNT_AFFILIATE_ROUTE;
  // Backwards-compatible alias routes directly to the unified dashboard Affiliate section
  if (normalisedPath === '/account/affiliate/dashboard/') {
    return ACCOUNT_AFFILIATE_SECTION_ROUTE;
  }

  return fallback;
}

export function isValidHttpUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return true;
  if (trimmed.length > 500) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export interface ValidationResult<T = void> {
  valid: boolean;
  errors: Record<string, string>;
  value?: T;
}

export function validateCustomerProfileDraft(
  draft: CustomerProfileDraft,
): ValidationResult<{
  fullName: string;
  countryCode: string | null;
  companyName: string | null;
  websiteUrl: string | null;
}> {
  const errors: Record<string, string> = {};
  const fullName = draft.fullName.trim();
  const countryCode = normaliseCountryCode(draft.countryCode);
  const companyName = draft.companyName.trim();
  const websiteUrl = draft.websiteUrl.trim();

  if (fullName.length < 2 || fullName.length > 120) {
    errors.fullName = 'Full name must be between 2 and 120 characters.';
  }

  if (countryCode && !isValidCountryCode(countryCode)) {
    errors.countryCode = 'Enter a valid 2-letter ISO country code (for example GB or BD).';
  }

  if (companyName.length > 160) {
    errors.companyName = 'Company name must be 160 characters or fewer.';
  }

  if (websiteUrl && !isValidHttpUrl(websiteUrl)) {
    errors.websiteUrl = 'Website URL must start with http:// or https://.';
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    errors: {},
    value: {
      fullName,
      countryCode: countryCode || null,
      companyName: companyName || null,
      websiteUrl: websiteUrl || null,
    },
  };
}

export function validateAffiliateApplicationDraft(input: {
  applicantName: string;
  countryCode: string;
  preferredMarket: AffiliateMarket | '';
  websiteUrl: string;
  promotionChannels: string[];
  audienceDescription?: string;
  relevantExperience: string;
  applicationReason: string;
  termsAccepted: boolean;
}): ValidationResult<SubmitAffiliateApplicationInput> {
  const errors: Record<string, string> = {};

  const applicantName = input.applicantName.trim();
  const countryCode = normaliseCountryCode(input.countryCode);
  const preferredMarket = String(input.preferredMarket ?? '').trim().toUpperCase();
  const websiteUrl = input.websiteUrl.trim();
  const audienceDescription = String(input.audienceDescription ?? '').trim();
  const relevantExperience = input.relevantExperience.trim();
  const applicationReason = input.applicationReason.trim();
  const channels = Array.from(
    new Set(input.promotionChannels.map((c) => c.trim()).filter(Boolean)),
  );

  if (applicantName.length < 2 || applicantName.length > 120) {
    errors.applicantName = 'Full name must be between 2 and 120 characters.';
  }

  const marketCheck = validateMarketCountry(preferredMarket, countryCode);
  if (!marketCheck.valid || !marketCheck.market) {
    errors.marketCountry =
      marketCheck.error ??
      'Select a valid market and country combination (BDT for BD only; USD excludes BD, IN, PK).';
  }

  if (websiteUrl && !isValidHttpUrl(websiteUrl)) {
    errors.websiteUrl = 'Website or profile URL must start with http:// or https://.';
  }

  if (channels.length < 1 || channels.length > 10) {
    errors.promotionChannels = 'Select at least one promotion channel (up to 10).';
  }

  if (
    audienceDescription.length > 0 &&
    (audienceDescription.length < 10 || audienceDescription.length > 2000)
  ) {
    errors.audienceDescription =
      'Describe your audience or business in 10 to 2,000 characters.';
  }

  if (relevantExperience.length < 10 || relevantExperience.length > 2000) {
    errors.relevantExperience =
      'Describe your relevant experience in 10 to 2,000 characters.';
  }

  if (applicationReason.length < 10 || applicationReason.length > 2000) {
    errors.applicationReason =
      'Explain why you want to join in 10 to 2,000 characters.';
  }

  if (input.termsAccepted !== true) {
    errors.termsAccepted =
      'You must confirm agreement with the WPCarePoint Affiliate Programme terms.';
  }

  if (Object.keys(errors).length > 0 || !marketCheck.market) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    errors: {},
    value: {
      applicantName,
      countryCode: marketCheck.countryCode,
      preferredMarket: marketCheck.market,
      websiteUrl: websiteUrl || null,
      promotionChannels: channels,
      audienceDescription: audienceDescription || null,
      relevantExperience,
      applicationReason,
      termsAccepted: true,
    },
  };
}

/**
 * Returns genuine WPCarePoint UK public service offerings sourced directly from
 * SERVICES_HUB_DATA. Never invents fake products, prices, or order history.
 */
export function getWpcarepointServiceOfferings(): WpcarepointServiceOffering[] {
  const core: WpcarepointServiceOffering[] = SERVICES_HUB_DATA.coreTracksSection.tracks.map(
    (track) => ({
      id: track.id,
      category: track.subtitle,
      title: track.title,
      summary: track.description,
      href: track.routePath ?? `/services/#${track.anchorId}`,
      ctaLabel: 'View service scope',
      group: 'core',
    }),
  );

  const specialist: WpcarepointServiceOffering[] =
    SERVICES_HUB_DATA.supportingExpertiseSection.items
      .filter((item): item is typeof item & { href: string } => Boolean(item.href))
      .map((item) => ({
        id: `specialist-${item.index.replace(/\D/g, '') || item.title.toLowerCase().replace(/\s+/g, '-')}`,
        category: item.category,
        title: item.title,
        summary: item.summary,
        href: item.href,
        ctaLabel: item.ctaLabel ?? 'View service',
        group: 'specialist',
      }));

  return [...core, ...specialist];
}

export function formatApplicationStatusLabel(
  status: CustomerAffiliateAccessStatus,
): { label: string; tone: 'neutral' | 'amber' | 'green' | 'red' } {
  switch (status) {
    case 'approved':
      return { label: 'Approved Partner', tone: 'green' };
    case 'pending_review':
      return { label: 'Application Under Review', tone: 'amber' };
    case 'resubmit_required':
      return { label: 'Resubmission Required', tone: 'amber' };
    case 'rejected':
      return { label: 'Application Not Approved', tone: 'red' };
    case 'suspended':
      return { label: 'Partner Access Suspended', tone: 'red' };
    case 'not_applied':
    default:
      return { label: 'Not Applied', tone: 'neutral' };
  }
}

export function formatChannelLabel(channelId: string): string {
  return (
    PROMOTION_CHANNEL_OPTIONS.find((opt) => opt.id === channelId)?.label ?? channelId
  );
}
