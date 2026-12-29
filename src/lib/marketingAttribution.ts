import type { LeadAttribution, LeadSourceCategory } from './adminTypes';
import { LEAD_SOURCE_CATEGORIES } from './adminTypes';

export const FIRST_TOUCH_STORAGE_KEY = 'wpc_first_touch_v1';

export const CONVERSION_EVENTS = [
  'hero_primary_cta',
  'service_cta',
  'booking_started',
  'booking_completed',
  'carebot_enquiry_submitted',
] as const;

export type ConversionEventName = (typeof CONVERSION_EVENTS)[number];

const SEARCH_ENGINE_HOSTS = [
  'google.',
  'bing.com',
  'duckduckgo.com',
  'yahoo.',
  'ecosia.org',
  'brave.com',
  'qwant.com',
  'startpage.com',
];

const EXCLUDED_LANDING_PREFIXES = ['/69admin', '/api', '/login', '/account'];

function cleanString(raw: unknown, maxLen: number): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const cleaned = raw
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLen);
  return cleaned || undefined;
}

export function normalizeLandingPath(raw: unknown): string | undefined {
  const cleaned = cleanString(raw, 160);
  if (!cleaned) return undefined;
  const pathOnly = cleaned.split('?')[0].split('#')[0].trim();
  if (!pathOnly.startsWith('/') || pathOnly.startsWith('//')) return undefined;
  const lower = pathOnly.toLowerCase();
  if (EXCLUDED_LANDING_PREFIXES.some((prefix) => lower.startsWith(prefix))) {
    return undefined;
  }
  return pathOnly === '/' ? '/' : pathOnly.endsWith('/') ? pathOnly : `${pathOnly}/`;
}

export function extractReferrerHost(
  rawReferrer: unknown,
  currentHost?: string
): string | undefined {
  const cleaned = cleanString(rawReferrer, 320);
  if (!cleaned) return undefined;
  try {
    const candidate = /^https?:\/\//i.test(cleaned) ? cleaned : `https://${cleaned}`;
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return undefined;
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
    if (!host || host.includes(' ')) return undefined;
    if (currentHost) {
      const normalisedCurrent = currentHost.toLowerCase().replace(/^www\./, '');
      if (host === normalisedCurrent) return undefined;
    }
    return host.slice(0, 120);
  } catch {
    return undefined;
  }
}

export function isSearchEngineHost(host: string): boolean {
  const lower = host.toLowerCase();
  return SEARCH_ENGINE_HOSTS.some((needle) => lower.includes(needle));
}

export function classifySourceCategory(input: {
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  referrerHost?: string;
  explicitCategory?: LeadSourceCategory;
}): LeadSourceCategory {
  if (input.utmSource || input.utmMedium || input.utmCampaign) {
    return 'campaign';
  }
  if (input.referrerHost) {
    return isSearchEngineHost(input.referrerHost) ? 'organic_search' : 'referral';
  }
  if (input.explicitCategory && LEAD_SOURCE_CATEGORIES.includes(input.explicitCategory)) {
    return input.explicitCategory;
  }
  return 'direct';
}

export function sanitizeClientAttribution(raw: unknown): LeadAttribution | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const record = raw as Record<string, unknown>;
  const rawCategory = cleanString(record.sourceCategory, 40) as LeadSourceCategory | undefined;
  const sourceCategory: LeadSourceCategory =
    rawCategory && LEAD_SOURCE_CATEGORIES.includes(rawCategory) ? rawCategory : 'unknown';

  const landingPage = normalizeLandingPath(record.landingPage);
  const referrer = extractReferrerHost(record.referrer);
  const utmSource = cleanString(record.utmSource, 80);
  const utmMedium = cleanString(record.utmMedium, 80);
  const utmCampaign = cleanString(record.utmCampaign, 120);
  const utmTerm = cleanString(record.utmTerm, 120);
  const utmContent = cleanString(record.utmContent, 120);

  return {
    sourceCategory,
    ...(landingPage ? { landingPage } : {}),
    ...(referrer ? { referrer } : {}),
    ...(utmSource ? { utmSource } : {}),
    ...(utmMedium ? { utmMedium } : {}),
    ...(utmCampaign ? { utmCampaign } : {}),
    ...(utmTerm ? { utmTerm } : {}),
    ...(utmContent ? { utmContent } : {}),
  };
}

/**
 * Pure helper to build a privacy-safe, first-party first-touch record from URL parts.
 * Strictly ignores legacy partner query parameters such as `?ref=`.
 */
export function buildFirstTouchFromLocation(input: {
  pathname: string;
  search?: string;
  referrer?: string;
  hostname?: string;
}): LeadAttribution | undefined {
  const landingPage = normalizeLandingPath(input.pathname);
  if (!landingPage) return undefined;

  const params = new URLSearchParams(input.search || '');
  // Explicitly ignore legacy query parameters such as ?ref=
  const utmSource = cleanString(params.get('utm_source'), 80);
  const utmMedium = cleanString(params.get('utm_medium'), 80);
  const utmCampaign = cleanString(params.get('utm_campaign'), 120);
  const utmTerm = cleanString(params.get('utm_term'), 120);
  const utmContent = cleanString(params.get('utm_content'), 120);
  const referrer = extractReferrerHost(input.referrer, input.hostname);

  const sourceCategory = classifySourceCategory({
    utmSource,
    utmMedium,
    utmCampaign,
    referrerHost: referrer,
  });

  return {
    sourceCategory,
    landingPage,
    ...(referrer ? { referrer } : {}),
    ...(utmSource ? { utmSource } : {}),
    ...(utmMedium ? { utmMedium } : {}),
    ...(utmCampaign ? { utmCampaign } : {}),
    ...(utmTerm ? { utmTerm } : {}),
    ...(utmContent ? { utmContent } : {}),
  };
}

/**
 * Captures first-party first-touch attribution once per browser session in sessionStorage.
 * Zero cookies, zero PII, never overwrites an existing session attribution record.
 */
export function captureFirstTouchAttribution(): LeadAttribution | undefined {
  if (typeof window === 'undefined') return undefined;
  try {
    const existingRaw = window.sessionStorage.getItem(FIRST_TOUCH_STORAGE_KEY);
    if (existingRaw) {
      const parsed = sanitizeClientAttribution(JSON.parse(existingRaw));
      if (parsed) return parsed;
    }
    const built = buildFirstTouchFromLocation({
      pathname: window.location.pathname || '/',
      search: window.location.search || '',
      referrer: document.referrer || '',
      hostname: window.location.hostname || '',
    });
    if (built) {
      window.sessionStorage.setItem(FIRST_TOUCH_STORAGE_KEY, JSON.stringify(built));
    }
    return built;
  } catch {
    return undefined;
  }
}

export function getFirstTouchAttribution(): LeadAttribution | undefined {
  if (typeof window === 'undefined') return undefined;
  try {
    const raw = window.sessionStorage.getItem(FIRST_TOUCH_STORAGE_KEY);
    if (!raw) return undefined;
    return sanitizeClientAttribution(JSON.parse(raw));
  } catch {
    return undefined;
  }
}

export interface BookingContextHint {
  trackId: 'quick-check' | 'project-scoping' | 'architecture-audit';
  service: string;
}

export function mapPathToBookingContext(path: string): BookingContextHint {
  const lower = (path || '/').toLowerCase();
  if (lower.includes('cybersecurity') || lower.includes('website-protection')) {
    return {
      trackId: 'architecture-audit',
      service: 'Cybersecurity & Website Protection',
    };
  }
  if (lower.includes('healthcare')) {
    return {
      trackId: 'project-scoping',
      service: 'Healthcare Website & Software Solutions',
    };
  }
  if (lower.includes('booking-appointment')) {
    return {
      trackId: 'project-scoping',
      service: 'Booking & Appointment Systems',
    };
  }
  if (lower.includes('ai-chatbot')) {
    return {
      trackId: 'project-scoping',
      service: 'AI Chatbot Development',
    };
  }
  if (lower.includes('custom-software')) {
    return {
      trackId: 'project-scoping',
      service: 'Custom Software Development',
    };
  }
  if (lower.includes('erp-business')) {
    return {
      trackId: 'architecture-audit',
      service: 'ERP & Business Management Systems',
    };
  }
  if (lower.includes('mobile-app')) {
    return {
      trackId: 'project-scoping',
      service: 'Mobile App Development',
    };
  }
  if (lower.includes('woocommerce') || lower.includes('ecommerce')) {
    return {
      trackId: 'project-scoping',
      service: 'WooCommerce Development',
    };
  }
  if (lower.includes('speed')) {
    return {
      trackId: 'architecture-audit',
      service: 'WordPress Speed Optimisation',
    };
  }
  if (lower.includes('seo') || lower.includes('ai-search')) {
    return {
      trackId: 'architecture-audit',
      service: 'SEO & AI Search Optimisation',
    };
  }
  if (lower.includes('automation')) {
    return {
      trackId: 'architecture-audit',
      service: 'AI & Business Automation',
    };
  }
  if (lower.includes('care') || lower.includes('emergency') || lower.includes('quick-fix')) {
    return {
      trackId: 'quick-check',
      service: 'Website Care & Technical Support',
    };
  }
  if (lower.includes('white-label')) {
    return {
      trackId: 'project-scoping',
      service: 'White-Label Agency Support',
    };
  }
  return {
    trackId: 'project-scoping',
    service: 'Website Design & Development',
  };
}

export function mapPathToCareBotService(path: string): string {
  const lower = (path || '/').toLowerCase();
  if (lower.includes('cybersecurity') || lower.includes('website-protection')) {
    return 'Cybersecurity & Website Protection';
  }
  if (lower.includes('healthcare')) {
    return 'Healthcare Website & Software Solutions';
  }
  if (lower.includes('booking-appointment')) {
    return 'Booking & Appointment Systems';
  }
  if (lower.includes('ai-chatbot')) {
    return 'AI Chatbot Development';
  }
  if (lower.includes('custom-software')) {
    return 'Custom Software Development';
  }
  if (lower.includes('erp-business')) {
    return 'ERP & Business Management Systems';
  }
  if (lower.includes('mobile-app')) {
    return 'Mobile App Development';
  }
  if (lower.includes('woocommerce') || lower.includes('ecommerce')) {
    return 'eCommerce / WooCommerce Development';
  }
  if (lower.includes('speed') || lower.includes('emergency') || lower.includes('quick-fix')) {
    return 'WordPress Speed Optimisation / Quick Fix';
  }
  if (lower.includes('seo') || lower.includes('ai-search')) {
    return 'SEO & AI Search Optimisation';
  }
  if (lower.includes('care')) {
    return 'Website Care & Support Plan';
  }
  if (lower.includes('automation')) {
    return 'AI & Business Automation';
  }
  if (lower.includes('white-label')) {
    return 'Custom Web Solutions & Integrations';
  }
  return 'Website Design & Development';
}
