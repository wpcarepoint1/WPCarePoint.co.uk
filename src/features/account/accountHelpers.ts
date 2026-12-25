/**
 * WPCarePoint Customer Account Portal — Pure Helpers & Validation
 *
 * Pure Node- and browser-safe utilities for:
 *   - Safe same-origin return URL sanitisation (prevents open redirects & admin crossover)
 *   - Customer profile draft validation
 *   - Genuine WPCarePoint service offerings derived directly from SERVICES_HUB_DATA
 */

import { SERVICES_HUB_DATA } from '../../data/servicesHubData';
import type {
  AccountDashboardSection,
  CustomerProfileDraft,
  WpcarepointServiceOffering,
} from './types';

export const ACCOUNT_LOGIN_ROUTE = '/login/';
export const ACCOUNT_DASHBOARD_ROUTE = '/account/';

export const ACCOUNT_SECTIONS: ReadonlyArray<AccountDashboardSection> = [
  'overview',
  'profile',
  'services',
];

const ALLOWED_RETURN_PREFIXES = ['/account'] as const;
const ISO_COUNTRY_CODE_REGEX = /^[A-Z]{2}$/;

export function normaliseCountryCode(raw: string | null | undefined): string {
  return String(raw ?? '').trim().toUpperCase();
}

export function isValidCountryCode(code: string | null | undefined): boolean {
  return ISO_COUNTRY_CODE_REGEX.test(normaliseCountryCode(code));
}

export function parseAccountSection(
  search: string | null | undefined,
): AccountDashboardSection {
  if (!search || typeof search !== 'string') return 'overview';
  try {
    const params = new URLSearchParams(
      search.startsWith('?') ? search.slice(1) : search,
    );
    const raw = (params.get('section') ?? '').trim().toLowerCase();
    if ((ACCOUNT_SECTIONS as ReadonlyArray<string>).includes(raw)) {
      return raw as AccountDashboardSection;
    }
  } catch {
    return 'overview';
  }
  return 'overview';
}

export const COMMON_COUNTRY_OPTIONS: ReadonlyArray<{
  code: string;
  name: string;
}> = [
  { code: 'GB', name: 'United Kingdom (GB)' },
  { code: 'IE', name: 'Ireland (IE)' },
  { code: 'US', name: 'United States (US)' },
  { code: 'CA', name: 'Canada (CA)' },
  { code: 'AU', name: 'Australia (AU)' },
  { code: 'NZ', name: 'New Zealand (NZ)' },
  { code: 'DE', name: 'Germany (DE)' },
  { code: 'NL', name: 'Netherlands (NL)' },
  { code: 'FR', name: 'France (FR)' },
  { code: 'SG', name: 'Singapore (SG)' },
  { code: 'MY', name: 'Malaysia (MY)' },
  { code: 'AE', name: 'United Arab Emirates (AE)' },
  { code: 'BD', name: 'Bangladesh (BD)' },
  { code: 'IN', name: 'India (IN)' },
  { code: 'PK', name: 'Pakistan (PK)' },
];

/**
 * Validates and normalises a post-authentication return path.
 * Strictly permits single-leading-slash same-origin `/account/` paths.
 * Rejects protocol-relative URLs (`//...`), backslashes, schemes (`javascript:`,
 * `https:`), control characters, retired affiliate paths, and `/69admin` crossovers.
 */
export function sanitizeReturnPath(
  raw: string | null | undefined,
  fallback: string = ACCOUNT_DASHBOARD_ROUTE,
): string {
  if (typeof raw !== 'string') return fallback;

  const trimmed = raw.trim();
  if (!trimmed) return fallback;

  if (/[\u0000-\u001f\u007f\\]/.test(trimmed)) return fallback;
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) return fallback;

  const lower = trimmed.toLowerCase();
  if (
    lower.includes('://') ||
    lower.includes('javascript:') ||
    lower.includes('data:')
  ) {
    return fallback;
  }

  const withoutHash = trimmed.split('#', 1)[0] ?? '';
  const qIndex = withoutHash.indexOf('?');
  const pathOnly = qIndex >= 0 ? withoutHash.slice(0, qIndex) : withoutHash;
  const rawQuery = qIndex >= 0 ? withoutHash.slice(qIndex + 1) : '';
  const normalisedPath =
    pathOnly === '/' ? '/' : `${pathOnly.replace(/\/+$/, '')}/`.toLowerCase();

  if (normalisedPath.startsWith('/69admin/')) {
    return fallback;
  }

  const allowed = ALLOWED_RETURN_PREFIXES.some((prefix) => {
    const prefixSlash = `${prefix}/`;
    return normalisedPath === prefixSlash;
  });

  if (!allowed) return fallback;

  const section = parseAccountSection(rawQuery);
  return section === 'overview'
    ? ACCOUNT_DASHBOARD_ROUTE
    : `${ACCOUNT_DASHBOARD_ROUTE}?section=${section}`;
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
    errors.countryCode =
      'Enter a valid 2-letter ISO country code (for example GB or US).';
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

/**
 * Returns genuine WPCarePoint UK public service offerings sourced directly from
 * SERVICES_HUB_DATA. Never invents fake products, prices, or order history.
 */
export function getWpcarepointServiceOfferings(): WpcarepointServiceOffering[] {
  const core: WpcarepointServiceOffering[] =
    SERVICES_HUB_DATA.coreTracksSection.tracks.map((track) => ({
      id: track.id,
      category: track.subtitle,
      title: track.title,
      summary: track.description,
      href: track.routePath ?? `/services/#${track.anchorId}`,
      ctaLabel: 'View service scope',
      group: 'core',
    }));

  const specialist: WpcarepointServiceOffering[] =
    SERVICES_HUB_DATA.supportingExpertiseSection.items
      .filter((item): item is typeof item & { href: string } =>
        Boolean(item.href),
      )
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
