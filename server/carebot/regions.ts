import type { RegionCode, RegionalSiteConfig } from './types.ts';

export const REGIONAL_CONFIGS: Record<RegionCode, RegionalSiteConfig> = {
  uk: {
    code: 'uk',
    domain: 'wpcarepoint.co.uk',
    label: 'WPCarePoint UK',
    countryName: 'United Kingdom',
    defaultLanguage: 'en',
    supportedLanguages: ['en'],
    currency: 'GBP (£)',
    contactEmail: 'contact@wpcarepoint.co.uk',
    contactPagePath: '/contact/',
    consultationPagePath: '/contact/',
    consultationUrl: 'https://wpcarepoint.co.uk/contact/',
    address:
      'Robert Denholm House, Bletchingley Road, Nutfield RH1 4HW, United Kingdom',
    verifiedContact: true,
    verifiedOfficeAddress: true,
    verifiedPricingModel: 'enquire',
    bookingNotes:
      'Direct written consultations and project scoping are handled via /contact/ or email at contact@wpcarepoint.co.uk. Every build, Care Plan tier (Essential, Advanced, Elite), and Quick Fix is scoped in writing after reviewing your site.',
  },
};

export function resolveRegionFromInput(
  _rawRegion?: unknown,
  _hostHeader?: string
): RegionCode {
  return 'uk';
}

export function getRegionalConfig(_region: RegionCode): RegionalSiteConfig {
  return REGIONAL_CONFIGS.uk;
}
