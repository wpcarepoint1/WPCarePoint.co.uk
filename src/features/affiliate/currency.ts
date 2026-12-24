/**
 * WPCarePoint Affiliate Partner Programme — Exact Currency Math & Formatting
 * Task: WPCP-P2.63-V01
 *
 * Uses BigInt scaled integer arithmetic for ALL monetary and rate calculations
 * to prevent IEEE-754 floating-point drift and match PostgreSQL NUMERIC(14,2)
 * / NUMERIC(5,4) half-away-from-zero rounding (`round(numeric, 2)`).
 */

import type { AffiliateMarket, NumericValue } from './types';

const MONEY_SCALE = 2; // 10^2 minor units (paisa / cents)
const RATE_SCALE = 4; // 10^4 basis-hundredths (0.1500 = 1500)
const MONEY_FACTOR = 10n ** BigInt(MONEY_SCALE);
const RATE_FACTOR = 10n ** BigInt(RATE_SCALE);

/**
 * Parses a decimal string or number into a scaled BigInt with half-away-from-zero rounding.
 */
function parseScaledDecimal(value: NumericValue, scale: number): bigint {
  const raw = typeof value === 'number'
    ? (Number.isFinite(value) ? value.toString() : '')
    : String(value ?? '').trim();

  if (!raw) {
    throw new Error('Numeric value is required.');
  }

  // Handle scientific notation if passed as a JS number (e.g. 1e-7)
  let decimalStr = raw;
  if (/[eE]/.test(raw)) {
    const asNum = Number(raw);
    if (!Number.isFinite(asNum)) {
      throw new Error(`Invalid numeric value "${raw}".`);
    }
    decimalStr = asNum.toFixed(Math.max(scale + 4, 8));
  }

  const match = /^([+-]?)(\d+)(?:\.(\d+))?$/.exec(decimalStr);
  if (!match) {
    throw new Error(`Invalid decimal format "${raw}".`);
  }

  const negative = match[1] === '-';
  const intPart = match[2];
  const fracPart = match[3] ?? '';

  const paddedFrac = fracPart.padEnd(scale + 1, '0');
  const keptFrac = paddedFrac.slice(0, scale);
  const roundDigit = Number(paddedFrac[scale]);

  let scaled = BigInt(intPart + keptFrac);
  if (roundDigit >= 5) {
    scaled += 1n;
  }

  return negative && scaled !== 0n ? -scaled : scaled;
}

/**
 * Formats a scaled BigInt back into a fixed-decimal string (e.g. 123450n -> "1234.50").
 */
function formatScaledDecimal(scaled: bigint, scale: number): string {
  const negative = scaled < 0n;
  const abs = negative ? -scaled : scaled;
  const digits = abs.toString().padStart(scale + 1, '0');
  const splitIdx = digits.length - scale;
  const intPart = digits.slice(0, splitIdx);
  const fracPart = scale > 0 ? `.${digits.slice(splitIdx)}` : '';
  return `${negative ? '-' : ''}${intPart}${fracPart}`;
}

/**
 * Converts a money amount (e.g. "123.45" or 123.45) to integer minor units (12345n).
 */
export function toMinorUnits(amount: NumericValue): bigint {
  return parseScaledDecimal(amount, MONEY_SCALE);
}

/**
 * Converts integer minor units (12345n) back to a fixed 2-decimal string ("123.45").
 */
export function fromMinorUnits(minorUnits: bigint): string {
  return formatScaledDecimal(minorUnits, MONEY_SCALE);
}

/**
 * Converts a decimal commission rate (e.g. "0.15" or 0.25) to scaled 4-decimal integer (1500n).
 */
export function rateToScaled(rate: NumericValue): bigint {
  return parseScaledDecimal(rate, RATE_SCALE);
}

/**
 * Formats a scaled 4-decimal rate integer (1500n) to a 4-decimal string ("0.1500").
 */
export function formatRateScaled(scaledRate: bigint): string {
  return formatScaledDecimal(scaledRate, RATE_SCALE);
}

/**
 * Exact addition of two decimal amounts, returned as a fixed 2-decimal string.
 */
export function addAmounts(a: NumericValue, b: NumericValue): string {
  return fromMinorUnits(toMinorUnits(a) + toMinorUnits(b));
}

/**
 * Exact subtraction (a - b) of two decimal amounts, returned as a fixed 2-decimal string.
 */
export function subtractAmounts(a: NumericValue, b: NumericValue): string {
  return fromMinorUnits(toMinorUnits(a) - toMinorUnits(b));
}

/**
 * Compares two decimal amounts: returns -1 if a < b, 0 if equal, 1 if a > b.
 */
export function compareAmounts(a: NumericValue, b: NumericValue): -1 | 0 | 1 {
  const ma = toMinorUnits(a);
  const mb = toMinorUnits(b);
  if (ma < mb) return -1;
  if (ma > mb) return 1;
  return 0;
}

/**
 * Normalises a money amount to a fixed 2-decimal string using half-away-from-zero rounding.
 */
export function normaliseAmount(amount: NumericValue): string {
  return fromMinorUnits(toMinorUnits(amount));
}

/**
 * Normalises a commission rate to a fixed 4-decimal string (e.g. 0.15 -> "0.1500").
 */
export function normaliseRate(rate: NumericValue): string {
  return formatRateScaled(rateToScaled(rate));
}

/**
 * Exact multiplication of a money amount by a decimal commission rate, rounded
 * half-away-from-zero to 2 decimal places — matches PostgreSQL `round(amount * rate, 2)`.
 */
export function multiplyAmountByRate(amount: NumericValue, rate: NumericValue): string {
  const amountMinor = toMinorUnits(amount);
  const scaledRate = rateToScaled(rate);
  const negative = (amountMinor < 0n) !== (scaledRate < 0n);

  const absProduct = (amountMinor < 0n ? -amountMinor : amountMinor) *
    (scaledRate < 0n ? -scaledRate : scaledRate);

  // Divide by RATE_FACTOR (10^4) with exact half-away-from-zero rounding
  const quotient = absProduct / RATE_FACTOR;
  const remainder = absProduct % RATE_FACTOR;
  const rounded = remainder * 2n >= RATE_FACTOR ? quotient + 1n : quotient;

  return fromMinorUnits(negative && rounded !== 0n ? -rounded : rounded);
}

/**
 * Throws if an amount is not strictly greater than zero.
 */
export function assertPositiveAmount(amount: NumericValue, label = 'Amount'): string {
  const minor = toMinorUnits(amount);
  if (minor <= 0n) {
    throw new Error(`${label} must be greater than zero.`);
  }
  return fromMinorUnits(minor);
}

/**
 * Formats a commission rate (e.g. "0.1500") as a human-readable percentage ("15%").
 */
export function formatRatePercent(rate: NumericValue): string {
  const scaled = rateToScaled(rate);
  const whole = scaled / 100n;
  const frac = scaled % 100n;
  const absFrac = frac < 0n ? -frac : frac;
  if (absFrac === 0n) {
    return `${whole.toString()}%`;
  }
  const fracStr = absFrac.toString().padStart(2, '0').replace(/0+$/, '');
  return `${whole.toString()}.${fracStr}%`;
}

/**
 * Formats a BDT or USD monetary value for display without altering precision.
 */
export function formatAffiliateCurrency(
  amount: NumericValue,
  currency: AffiliateMarket,
): string {
  const minor = toMinorUnits(amount);
  const negative = minor < 0n;
  const abs = negative ? -minor : minor;
  const whole = abs / MONEY_FACTOR;
  const cents = (abs % MONEY_FACTOR).toString().padStart(MONEY_SCALE, '0');
  const groupedWhole = whole.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const sign = negative ? '-' : '';

  if (currency === 'BDT') {
    return `${sign}৳${groupedWhole}.${cents}`;
  }
  return `${sign}$${groupedWhole}.${cents}`;
}
