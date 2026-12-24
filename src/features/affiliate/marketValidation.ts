/**
 * WPCarePoint Affiliate Partner Programme — Market & Country Validation
 * Task: WPCP-P2.63-V01
 *
 * Rules mirrored from PostgreSQL `public.affiliate_validate_market_country`:
 *   - BDT market -> Bangladesh ('BD') ONLY
 *   - USD market -> valid ISO 3166-1 alpha-2 code EXCEPT 'BD', 'IN', 'PK'
 */

import type { AffiliateMarket } from './types';

export const EXCLUDED_USD_COUNTRIES: ReadonlySet<string> = new Set(['BD', 'IN', 'PK']);

const ALPHA2_REGEX = /^[A-Z]{2}$/;

/**
 * Normalises a raw country code string (trims whitespace, uppercases).
 */
export function normaliseCountryCode(code: string): string {
  return String(code ?? '').trim().toUpperCase();
}

/**
 * Checks whether a value is a recognised ISO 3166-1 alpha-2 region code.
 * Uses strict two-letter ASCII validation plus Intl.DisplayNames verification
 * when supported by the runtime environment (rejecting placeholders like 'ZZ' or 'XX').
 */
export function isValidCountryCode(code: string): boolean {
  const normalised = normaliseCountryCode(code);
  if (!ALPHA2_REGEX.test(normalised)) {
    return false;
  }

  // Explicitly reject user-assigned / reserved placeholder codes
  if (
    normalised === 'XX' ||
    normalised === 'XZ' ||
    normalised === 'ZZ' ||
    normalised === 'AA' ||
    normalised === 'QO' ||
    normalised === 'EU' ||
    normalised === 'UN'
  ) {
    return false;
  }

  if (typeof Intl !== 'undefined' && typeof Intl.DisplayNames === 'function') {
    try {
      const displayNames = new Intl.DisplayNames(['en'], { type: 'region', fallback: 'none' });
      const resolved = displayNames.of(normalised);
      if (resolved === undefined) {
        return false;
      }
      return true;
    } catch {
      // Fallback to format check when ICU region data is unavailable
    }
  }

  return true;
}

export interface MarketCountryValidationResult {
  valid: boolean;
  market: AffiliateMarket | null;
  countryCode: string;
  error?: string;
}

/**
 * Validates that a market ('BDT' | 'USD') and country code combination satisfies
 * WPCarePoint Affiliate Partner Programme territory rules.
 */
export function validateMarketCountry(
  market: string,
  countryCode: string,
): MarketCountryValidationResult {
  const normalisedMarket = String(market ?? '').trim().toUpperCase();
  const normalisedCountry = normaliseCountryCode(countryCode);

  if (normalisedMarket !== 'BDT' && normalisedMarket !== 'USD') {
    return {
      valid: false,
      market: null,
      countryCode: normalisedCountry,
      error: `Invalid market "${normalisedMarket}". Allowed markets are BDT and USD.`,
    };
  }

  if (!isValidCountryCode(normalisedCountry)) {
    return {
      valid: false,
      market: normalisedMarket,
      countryCode: normalisedCountry,
      error: `Invalid ISO 3166-1 alpha-2 country code "${normalisedCountry}".`,
    };
  }

  if (normalisedMarket === 'BDT') {
    if (normalisedCountry !== 'BD') {
      return {
        valid: false,
        market: 'BDT',
        countryCode: normalisedCountry,
        error: 'BDT market referrals are restricted to Bangladesh (BD) only.',
      };
    }
    return { valid: true, market: 'BDT', countryCode: normalisedCountry };
  }

  if (EXCLUDED_USD_COUNTRIES.has(normalisedCountry)) {
    return {
      valid: false,
      market: 'USD',
      countryCode: normalisedCountry,
      error: `Country "${normalisedCountry}" is excluded from the USD affiliate market (BD, IN, and PK are not eligible for USD commissions).`,
    };
  }

  return { valid: true, market: 'USD', countryCode: normalisedCountry };
}

/**
 * Infers the eligible affiliate market for a given country code.
 * Returns null if the country is invalid or excluded from both markets (e.g. IN, PK).
 */
export function inferMarketForCountry(countryCode: string): AffiliateMarket | null {
  const normalised = normaliseCountryCode(countryCode);
  if (!isValidCountryCode(normalised)) {
    return null;
  }
  if (normalised === 'BD') {
    return 'BDT';
  }
  if (EXCLUDED_USD_COUNTRIES.has(normalised)) {
    return null;
  }
  return 'USD';
}
