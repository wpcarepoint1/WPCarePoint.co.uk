import { BRAND_INFO } from '../data/homepageData';
import {
  STUDIO_IMAGES,
  buildImageObjectJsonLd,
  getAbsoluteImageUrl,
  type ImageSeoAsset,
} from '../data/imageSeoData';
import type { PageSeoDoc } from '../lib/adminTypes';
import { CORE_PROTECTED_ROUTE_SET } from '../lib/coreProtectedRoutes';

export interface RouteSeoConfig {
  title: string;
  description: string;
  canonicalUrl: string;
  jsonLd: Record<string, unknown>;
  image?: ImageSeoAsset;
}

const seoOverrideByPath = new Map<string, PageSeoDoc>();
let lastPublicRouteSeo: RouteSeoConfig | null = null;

function extractNormalizedPath(canonicalUrl: string): string {
  try {
    const parsed = new URL(canonicalUrl);
    let p = parsed.pathname.toLowerCase();
    if (p !== '/' && !p.endsWith('/')) p = `${p}/`;
    return p;
  } catch {
    return '/';
  }
}

export function registerPageSeoOverrides(docs: PageSeoDoc[]): void {
  seoOverrideByPath.clear();
  for (const doc of docs) {
    let p = doc.routePath.trim().toLowerCase();
    if (p && p !== '/' && !p.endsWith('/')) p = `${p}/`;
    if (p) {
      seoOverrideByPath.set(p, doc);
    }
  }
  if (
    lastPublicRouteSeo &&
    typeof window !== 'undefined' &&
    !window.location.pathname.toLowerCase().startsWith('/69admin') &&
    !window.location.pathname.toLowerCase().startsWith('/affiliate') &&
    !window.location.pathname.toLowerCase().startsWith('/login') &&
    !window.location.pathname.toLowerCase().startsWith('/account')
  ) {
    applyRouteSeo(lastPublicRouteSeo);
  }
}

const HOME_JSON_LD: Record<string, unknown> = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebSite',
      '@id': 'https://wpcarepoint.co.uk/#website',
      name: BRAND_INFO.name,
      url: 'https://wpcarepoint.co.uk/',
      inLanguage: 'en-GB',
      speakable: {
        '@type': 'SpeakableSpecification',
        cssSelector: ['h1', '#main-content header p'],
      },
      primaryImageOfPage: {
        '@id': 'https://wpcarepoint.co.uk/#primaryimage',
      },
      publisher: {
        '@id': 'https://wpcarepoint.co.uk/#organisation',
      },
    },
    {
      '@type': 'ProfessionalService',
      '@id': 'https://wpcarepoint.co.uk/#organisation',
      name: BRAND_INFO.name,
      url: 'https://wpcarepoint.co.uk/',
      email: BRAND_INFO.email,
      image: getAbsoluteImageUrl(STUDIO_IMAGES.heroStudio.imageUrl),
      sameAs: ['https://www.fiverr.com/hdhiren'],
      knowsAbout: [
        'WordPress Development UK',
        'WooCommerce Development & HPOS',
        'Core Web Vitals Optimisation',
        'WordPress Website Care & Security',
        'Technical SEO & Schema.org JSON-LD',
        'AI Search Optimisation (GEO & AEO)',
      ],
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
      description:
        'UK WordPress and WooCommerce development agency. Building, improving and supporting digital businesses across the United Kingdom.',
      areaServed: { '@type': 'Country', name: 'United Kingdom' },
    },
    buildImageObjectJsonLd(STUDIO_IMAGES.heroStudio, 'https://wpcarepoint.co.uk/'),
  ],
};

export const HOME_SEO_CONFIG: RouteSeoConfig = {
  title: 'WordPress & WooCommerce Development Agency UK',
  description:
    'UK WordPress and WooCommerce development agency. Custom builds, speed optimisation, ongoing care plans and AI search readiness. Email us to scope.',
  canonicalUrl: 'https://wpcarepoint.co.uk/',
  image: STUDIO_IMAGES.heroStudio,
  jsonLd: HOME_JSON_LD,
};

function getOrCreateJsonLdScript(): HTMLScriptElement {
  const existingById = document.getElementById('wpc-route-jsonld') as HTMLScriptElement | null;
  if (existingById) {
    return existingById;
  }

  const existingAny = document.querySelector(
    'script[type="application/ld+json"]'
  ) as HTMLScriptElement | null;
  if (existingAny) {
    existingAny.id = 'wpc-route-jsonld';
    return existingAny;
  }

  const created = document.createElement('script');
  created.id = 'wpc-route-jsonld';
  created.type = 'application/ld+json';
  document.head.appendChild(created);
  return created;
}

const DEFAULT_ROBOTS =
  'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';

function setLinkHref(selector: string, rel: string, href: string, hreflang?: string): void {
  let el = document.querySelector(selector) as HTMLLinkElement | null;
  if (!el) {
    el = document.createElement('link');
    el.rel = rel;
    if (hreflang) {
      el.hreflang = hreflang;
    }
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

function setMetaProperty(property: string, content: string): void {
  let el = document.querySelector(`meta[property="${property}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute('property', property);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function setMetaName(name: string, content: string): void {
  let el = document.querySelector(`meta[name="${name}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute('name', name);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function stripImageMetaTags(): void {
  const selectors = [
    'meta[property="og:image"]',
    'meta[property="og:image:secure_url"]',
    'meta[property="og:image:type"]',
    'meta[property="og:image:width"]',
    'meta[property="og:image:height"]',
    'meta[property="og:image:alt"]',
    'meta[name="twitter:image"]',
    'meta[name="twitter:image:alt"]',
  ];
  selectors.forEach((sel) => document.querySelector(sel)?.remove());
}

function serializeSafeJsonLd(payload: unknown): string {
  return JSON.stringify(payload)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

export function applyRouteSeo(config: RouteSeoConfig): void {
  lastPublicRouteSeo = config;

  const normPath = extractNormalizedPath(config.canonicalUrl);
  const override = seoOverrideByPath.get(normPath);

  const effectiveTitle = override?.metaTitle?.trim() || config.title;
  const effectiveDescription = override?.metaDescription?.trim() || config.description;
  const effectiveOgTitle = override?.ogTitle?.trim() || effectiveTitle;
  const effectiveOgDescription = override?.ogDescription?.trim() || effectiveDescription;
  const isProtectedCore = CORE_PROTECTED_ROUTE_SET.has(normPath);
  const effectiveRobots =
    !isProtectedCore && override && override.robotsIndex === false
      ? 'noindex, follow'
      : DEFAULT_ROBOTS;
  const effectiveImage = config.image ?? STUDIO_IMAGES.heroStudio;
  const effectiveImageUrl = getAbsoluteImageUrl(effectiveImage.imageUrl);

  document.title = effectiveTitle;

  document.querySelector('meta[name="robots"]')?.setAttribute('content', effectiveRobots);
  document.querySelector('meta[name="description"]')?.setAttribute('content', effectiveDescription);
  setLinkHref('link[rel="canonical"]', 'canonical', config.canonicalUrl);
  setLinkHref('link[rel="alternate"][hreflang="en-gb"]', 'alternate', config.canonicalUrl, 'en-gb');
  setLinkHref('link[rel="alternate"][hreflang="x-default"]', 'alternate', config.canonicalUrl, 'x-default');

  setMetaProperty('og:title', effectiveOgTitle);
  setMetaProperty('og:description', effectiveOgDescription);
  setMetaProperty('og:url', config.canonicalUrl);
  setMetaProperty('og:image', effectiveImageUrl);
  setMetaProperty('og:image:secure_url', effectiveImageUrl);
  setMetaProperty('og:image:type', 'image/jpeg');
  setMetaProperty('og:image:width', String(effectiveImage.width));
  setMetaProperty('og:image:height', String(effectiveImage.height));
  setMetaProperty('og:image:alt', effectiveImage.alt);

  setMetaName('twitter:title', effectiveOgTitle);
  setMetaName('twitter:description', effectiveOgDescription);
  setMetaName('twitter:image', effectiveImageUrl);
  setMetaName('twitter:image:alt', effectiveImage.alt);

  // Remove any stray secondary JSON-LD scripts to guarantee strictly one block per page
  const routeScript = getOrCreateJsonLdScript();
  document
    .querySelectorAll('script[type="application/ld+json"]')
    .forEach((node) => {
      if (node !== routeScript) {
        node.remove();
      }
    });

  routeScript.textContent = serializeSafeJsonLd(config.jsonLd);
}

export function applyHomeSeo(): void {
  applyRouteSeo(HOME_SEO_CONFIG);
}

export function applyNotFoundSeo(_requestedPath: string): void {
  lastPublicRouteSeo = null;
  const title = 'Page Not Found (404) | WPCarePoint';
  const description =
    'The requested page could not be found on WPCarePoint. Explore our UK web development, WooCommerce, Website Care, and SEO services.';

  document.title = title;
  document.querySelector('meta[name="robots"]')?.setAttribute('content', 'noindex, nofollow');
  document.querySelector('meta[name="description"]')?.setAttribute('content', description);
  document.querySelector('link[rel="canonical"]')?.remove();
  document.querySelectorAll('link[rel="alternate"][hreflang]').forEach((node) => node.remove());
  document.querySelector('meta[property="og:url"]')?.remove();
  stripImageMetaTags();

  setMetaProperty('og:title', title);
  setMetaProperty('og:description', description);

  setMetaName('twitter:title', title);
  setMetaName('twitter:description', description);

  const routeScript = getOrCreateJsonLdScript();
  document
    .querySelectorAll('script[type="application/ld+json"]')
    .forEach((node) => {
      if (node !== routeScript) {
        node.remove();
      }
    });
  routeScript.textContent = serializeSafeJsonLd({
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: title,
    description,
  });
}

export function applyAdminSeo(): void {
  lastPublicRouteSeo = null;
  const title = 'WPCarePoint Admin | Restricted Workspace';
  const description =
    'Restricted internal administration workspace for WPCarePoint UK. Authentication required.';

  document.title = title;
  document.querySelector('meta[name="robots"]')?.setAttribute('content', 'noindex, nofollow');
  document.querySelector('meta[name="description"]')?.setAttribute('content', description);
  document.querySelector('link[rel="canonical"]')?.remove();
  document.querySelectorAll('link[rel="alternate"][hreflang]').forEach((node) => node.remove());
  document.querySelector('meta[property="og:url"]')?.remove();
  stripImageMetaTags();

  setMetaProperty('og:title', title);
  setMetaProperty('og:description', description);

  setMetaName('twitter:title', title);
  setMetaName('twitter:description', description);

  const routeScript = getOrCreateJsonLdScript();
  document
    .querySelectorAll('script[type="application/ld+json"]')
    .forEach((node) => {
      if (node !== routeScript) {
        node.remove();
      }
    });
  routeScript.textContent = serializeSafeJsonLd({
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: title,
    description,
  });
}

export function applyAffiliateSeo(): void {
  lastPublicRouteSeo = null;
  const title = 'Affiliate Partner Portal | WPCarePoint';
  const description =
    'Private WPCarePoint Affiliate Partner dashboard. Authenticated partner sign-in required.';

  document.title = title;
  document.querySelector('meta[name="robots"]')?.setAttribute('content', 'noindex, nofollow');
  document.querySelector('meta[name="description"]')?.setAttribute('content', description);
  document.querySelector('link[rel="canonical"]')?.remove();
  document.querySelectorAll('link[rel="alternate"][hreflang]').forEach((node) => node.remove());
  document.querySelector('meta[property="og:url"]')?.remove();
  stripImageMetaTags();

  setMetaProperty('og:title', title);
  setMetaProperty('og:description', description);

  setMetaName('twitter:title', title);
  setMetaName('twitter:description', description);

  const routeScript = getOrCreateJsonLdScript();
  document
    .querySelectorAll('script[type="application/ld+json"]')
    .forEach((node) => {
      if (node !== routeScript) {
        node.remove();
      }
    });
  routeScript.textContent = serializeSafeJsonLd({
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: title,
    description,
  });
}

export function applyAccountSeo(
  title = 'Customer Account Portal | WPCarePoint',
  description = 'Private WPCarePoint customer account portal. Authenticated sign-in required.'
): void {
  lastPublicRouteSeo = null;

  document.title = title;
  document.querySelector('meta[name="robots"]')?.setAttribute('content', 'noindex, nofollow');
  document.querySelector('meta[name="description"]')?.setAttribute('content', description);
  document.querySelector('link[rel="canonical"]')?.remove();
  document.querySelectorAll('link[rel="alternate"][hreflang]').forEach((node) => node.remove());
  document.querySelector('meta[property="og:url"]')?.remove();
  stripImageMetaTags();

  setMetaProperty('og:title', title);
  setMetaProperty('og:description', description);

  setMetaName('twitter:title', title);
  setMetaName('twitter:description', description);

  const routeScript = getOrCreateJsonLdScript();
  document
    .querySelectorAll('script[type="application/ld+json"]')
    .forEach((node) => {
      if (node !== routeScript) {
        node.remove();
      }
    });
  routeScript.textContent = serializeSafeJsonLd({
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: title,
    description,
  });
}
