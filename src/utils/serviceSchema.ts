import { BRAND_INFO } from '../data/homepageData';
import {
  buildImageObjectJsonLd,
  getAbsoluteImageUrl,
  STUDIO_IMAGES,
  type ImageSeoAsset,
} from '../data/imageSeoData';
import type { DedicatedServicePageConfig } from '../data/servicePageTypes';

const SITE_ORIGIN = 'https://wpcarepoint.co.uk';
const BRAND_LOGO_URL = `${SITE_ORIGIN}/assets/brand/wpcarepoint-logo-512.png`;
export const ORG_ENTITY_ID = `${SITE_ORIGIN}/#organisation`;
export const WEBSITE_ENTITY_ID = `${SITE_ORIGIN}/#website`;

const SERVICE_TYPE_BY_ID: Record<DedicatedServicePageConfig['id'], string> = {
  'website-development': 'WordPress and React Website Development',
  'wordpress-speed-optimisation': 'WordPress Performance and Core Web Vitals Optimisation',
  'ecommerce-development': 'WooCommerce and eCommerce Website Development',
  'ai-business-automation': 'AI and Business Process Workflow Automation',
  'website-care-support': 'WordPress Maintenance, Security and Support',
  'ai-search-optimisation': 'AI Search Optimisation (AIO and GEO)',
  'search-engine-optimisation': 'Technical and On-Page Search Engine Optimisation',
  'custom-web-solutions-integrations': 'Custom Web Applications and API Integrations',
  'ai-powered-website-development': 'AI-Enhanced Website Feature Development',
  'branding-brand-identity': 'Digital Branding and Web UI Identity Systems',
  'digital-marketing-online-growth': 'Conversion-Focused Web Growth and Analytics',
  'cybersecurity-website-protection': 'Website Cybersecurity, WordPress Hardening and Malware Recovery',
  'booking-appointment-systems': 'Online Booking and Appointment Scheduling Systems',
  'ai-chatbot-development': 'AI Website Chatbot and Conversational Enquiry Development',
  'custom-software-development': 'Custom Web Applications, Portals and Business Software',
  'erp-business-management-systems': 'ERP Implementation, Customisation and Business Management Systems',
  'mobile-app-development': 'Cross-Platform Mobile Application Development',
  'healthcare-solutions': 'Healthcare Clinic Websites, Booking and Patient Portal Solutions',
};

export function buildSharedOrganisationNode(): Record<string, unknown> {
  return {
    '@type': 'ProfessionalService',
    '@id': ORG_ENTITY_ID,
    name: BRAND_INFO.name,
    url: `${SITE_ORIGIN}/`,
    email: BRAND_INFO.email,
    image: getAbsoluteImageUrl(STUDIO_IMAGES.heroStudio.imageUrl),
    logo: BRAND_LOGO_URL,
    sameAs: ['https://www.fiverr.com/hdhiren'],
    address: {
      '@type': 'PostalAddress',
      streetAddress: 'Robert Denholm House, Bletchingley Road',
      addressLocality: 'Nutfield',
      addressRegion: 'Surrey',
      postalCode: 'RH1 4HW',
      addressCountry: 'GB',
    },
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'enquiries',
      email: BRAND_INFO.email,
      areaServed: 'GB',
      availableLanguage: 'en-GB',
    },
    areaServed: { '@type': 'Country', name: 'United Kingdom' },
  };
}

export function buildSharedWebsiteNode(): Record<string, unknown> {
  return {
    '@type': 'WebSite',
    '@id': WEBSITE_ENTITY_ID,
    name: BRAND_INFO.name,
    url: `${SITE_ORIGIN}/`,
    inLanguage: 'en-GB',
    publisher: { '@id': ORG_ENTITY_ID },
  };
}

export function buildDedicatedServiceJsonLd(
  page: DedicatedServicePageConfig,
  heroAsset: ImageSeoAsset,
  secondaryAsset: ImageSeoAsset
): Record<string, unknown> {
  const pageUrl = page.canonicalUrl;
  const webpageId = `${pageUrl}#webpage`;
  const serviceId = `${pageUrl}#service`;
  const breadcrumbId = `${pageUrl}#breadcrumb`;
  const primaryImageId = `${pageUrl}#primaryimage`;

  return {
    '@context': 'https://schema.org',
    '@graph': [
      buildSharedWebsiteNode(),
      buildSharedOrganisationNode(),
      {
        '@type': 'WebPage',
        '@id': webpageId,
        url: pageUrl,
        name: page.metaTitle,
        description: page.metaDescription,
        inLanguage: 'en-GB',
        isPartOf: { '@id': WEBSITE_ENTITY_ID },
        about: { '@id': serviceId },
        primaryImageOfPage: { '@id': primaryImageId },
        breadcrumb: { '@id': breadcrumbId },
      },
      {
        '@type': 'Service',
        '@id': serviceId,
        name: page.serviceSchemaName,
        serviceType: SERVICE_TYPE_BY_ID[page.id] || page.serviceSchemaName,
        url: pageUrl,
        description: page.metaDescription,
        inLanguage: 'en-GB',
        image: { '@id': primaryImageId },
        mainEntityOfPage: { '@id': webpageId },
        areaServed: { '@type': 'Country', name: 'United Kingdom' },
        audience: {
          '@type': 'BusinessAudience',
          name: 'UK businesses and digital teams',
        },
        provider: { '@id': ORG_ENTITY_ID },
        hasOfferCatalog: {
          '@type': 'OfferCatalog',
          name: `${page.breadcrumbLabel} Capabilities`,
          itemListElement: page.capabilitiesSection.items.map((item) => ({
            '@type': 'Offer',
            itemOffered: {
              '@type': 'Service',
              name: item.title,
              description: item.summary,
            },
          })),
        },
      },
      buildImageObjectJsonLd(heroAsset, pageUrl, {
        idSuffix: 'primaryimage',
        representativeOfPage: true,
        customAlt: page.hero.imageAlt || heroAsset.alt,
        customCaption: page.hero.imageCaption || heroAsset.caption,
      }),
      buildImageObjectJsonLd(secondaryAsset, pageUrl, {
        idSuffix: 'secondaryimage',
        representativeOfPage: false,
      }),
      {
        '@type': 'BreadcrumbList',
        '@id': breadcrumbId,
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Home',
            item: `${SITE_ORIGIN}/`,
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'Services',
            item: `${SITE_ORIGIN}/services/`,
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: page.breadcrumbLabel,
            item: pageUrl,
          },
        ],
      },
      {
        '@type': 'FAQPage',
        mainEntity: page.faqSection.faqs.map((faq) => ({
          '@type': 'Question',
          name: faq.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: faq.answer,
          },
        })),
      },
    ],
  };
}

export function buildServicesHubJsonLd(input: {
  metaTitle: string;
  metaDescription: string;
  canonicalUrl: string;
  heroAsset: ImageSeoAsset;
  heroImageAlt: string;
  heroImageCaption: string;
  listItems: Array<{ name: string; url: string }>;
  faqs: Array<{ question: string; answer: string }>;
}): Record<string, unknown> {
  const breadcrumbId = `${input.canonicalUrl}#breadcrumb`;
  const primaryImageId = `${input.canonicalUrl}#primaryimage`;

  return {
    '@context': 'https://schema.org',
    '@graph': [
      buildSharedWebsiteNode(),
      buildSharedOrganisationNode(),
      {
        '@type': 'CollectionPage',
        '@id': `${input.canonicalUrl}#webpage`,
        name: input.metaTitle,
        url: input.canonicalUrl,
        description: input.metaDescription,
        inLanguage: 'en-GB',
        primaryImageOfPage: { '@id': primaryImageId },
        isPartOf: { '@id': WEBSITE_ENTITY_ID },
        about: { '@id': ORG_ENTITY_ID },
        breadcrumb: { '@id': breadcrumbId },
        mainEntity: {
          '@type': 'ItemList',
          numberOfItems: input.listItems.length,
          itemListElement: input.listItems.map((entry, idx) => ({
            '@type': 'ListItem',
            position: idx + 1,
            name: entry.name,
            url: entry.url,
          })),
        },
      },
      buildImageObjectJsonLd(input.heroAsset, input.canonicalUrl, {
        idSuffix: 'primaryimage',
        representativeOfPage: true,
        customAlt: input.heroImageAlt || input.heroAsset.alt,
        customCaption: input.heroImageCaption || input.heroAsset.caption,
      }),
      {
        '@type': 'BreadcrumbList',
        '@id': breadcrumbId,
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Home',
            item: `${SITE_ORIGIN}/`,
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'Services',
            item: input.canonicalUrl,
          },
        ],
      },
      {
        '@type': 'FAQPage',
        mainEntity: input.faqs.map((faq) => ({
          '@type': 'Question',
          name: faq.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: faq.answer,
          },
        })),
      },
    ],
  };
}
