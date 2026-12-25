import { useEffect } from 'react';
import type {
  DedicatedServicePageConfig,
  DedicatedServiceSectionKey,
} from '../../data/servicePageTypes';
import {
  buildImageObjectJsonLd,
  getImageAssetByUrl,
  getServiceSecondaryVisualAsset,
} from '../../data/imageSeoData';
import { applyRouteSeo } from '../../utils/routeSeo';
import { BRAND_LOGO_ABSOLUTE_URL } from '../ui/BrandLogo';
import { CtaSection } from '../ui/CtaSection';
import { ServicePageHero } from './ServicePageHero';
import {
  type SectionSurface,
  ServiceCapabilitiesSection,
  ServiceCarePlansOverviewSection,
  ServiceFaqAndRelatedSection,
  ServiceIntroSection,
  ServiceJumpNav,
  ServiceProblemsSection,
  ServiceProcessAndTrustSection,
  ServiceSuitabilitySection,
  ServiceTechnicalGridSection,
} from './ServiceSections';

interface DedicatedServicePageProps {
  page: DedicatedServicePageConfig;
  onNavigateHome: (hash?: string) => void;
  onNavigatePath: (path: string) => void;
}

const DEFAULT_SECTION_ORDER: DedicatedServiceSectionKey[] = [
  'intro',
  'suitability',
  'problems',
  'capabilities',
  'carePlans',
  'technical',
  'process',
  'whyChoose',
];

export function DedicatedServicePage({
  page,
  onNavigateHome,
  onNavigatePath,
}: DedicatedServicePageProps) {
  const heroAsset = getImageAssetByUrl(page.hero.imageUrl);
  const secondaryAsset = getServiceSecondaryVisualAsset(page.routePath);

  // Sync page metadata, canonical links, and verified Service/Breadcrumb/FAQ/ImageObject JSON-LD
  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
    const activeHash = window.location.hash.replace(/^#/, '');
    if (activeHash) {
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => {
          document
            .getElementById(activeHash)
            ?.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth' });
        });
      });
    } else if (window.scrollY > 0) {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }

    applyRouteSeo({
      title: page.metaTitle,
      description: page.metaDescription,
      canonicalUrl: page.canonicalUrl,
      image: heroAsset,
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'Service',
            name: page.serviceSchemaName,
            url: page.canonicalUrl,
            description: page.metaDescription,
            image: {
              '@id': `${page.canonicalUrl}#primaryimage`,
            },
            areaServed: { '@type': 'Country', name: 'United Kingdom' },
            provider: {
              '@type': 'Organization',
              name: 'WPCarePoint',
              url: 'https://wpcarepoint.co.uk/',
              logo: BRAND_LOGO_ABSOLUTE_URL,
              email: 'wpcarepoint@gmail.com',
            },
          },
          buildImageObjectJsonLd(heroAsset, page.canonicalUrl, {
            customAlt: page.hero.imageAlt,
            customCaption: page.hero.imageCaption,
          }),
          buildImageObjectJsonLd(secondaryAsset, page.canonicalUrl, {
            idSuffix: 'secondaryimage',
            representativeOfPage: false,
          }),
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              {
                '@type': 'ListItem',
                position: 1,
                name: 'Home',
                item: 'https://wpcarepoint.co.uk/',
              },
              {
                '@type': 'ListItem',
                position: 2,
                name: 'Services',
                item: 'https://wpcarepoint.co.uk/services/',
              },
              {
                '@type': 'ListItem',
                position: 3,
                name: page.breadcrumbLabel,
                item: page.canonicalUrl,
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
      },
    });
  }, [page, heroAsset, secondaryAsset]);

  const jumpToSection = (targetId: string) => {
    const cleanId = targetId.replace(/^#/, '');
    const prefersReduced =
      typeof window !== 'undefined' &&
      Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
    document
      .getElementById(cleanId)
      ?.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth' });
  };

  const order = page.sectionOrder || DEFAULT_SECTION_ORDER;
  const preProcessKeys = order.filter(
    (k): k is Exclude<DedicatedServiceSectionKey, 'process' | 'whyChoose'> =>
      k !== 'process' && k !== 'whyChoose'
  );

  // Alternate white / slate surfaces across visible light bands before the dark Process section
  const activeLightKeys = preProcessKeys.filter((k) => {
    if (k === 'suitability') return Boolean(page.suitabilitySection);
    if (k === 'problems') return Boolean(page.problemsSection);
    if (k === 'carePlans') return Boolean(page.carePlansSection);
    return true;
  });

  const surfaceByKey: Partial<Record<DedicatedServiceSectionKey, SectionSurface>> = {};
  activeLightKeys.forEach((key, idx) => {
    surfaceByKey[key] = idx % 2 === 0 ? 'white' : 'slate';
  });

  return (
    <article>
      <ServicePageHero
        page={page}
        onNavigateHome={onNavigateHome}
        onNavigatePath={onNavigatePath}
        onJumpToSection={jumpToSection}
      />

      <ServiceJumpNav links={page.jumpLinks} onJumpToSection={jumpToSection} />

      {activeLightKeys.map((key) => {
        const surface = surfaceByKey[key] || 'white';
        switch (key) {
          case 'intro':
            return (
              <ServiceIntroSection
                key="intro"
                intro={page.introSection}
                surface={surface}
              />
            );
          case 'suitability':
            return page.suitabilitySection ? (
              <ServiceSuitabilitySection
                key="suitability"
                suitability={page.suitabilitySection}
                onNavigatePath={onNavigatePath}
                surface={surface}
              />
            ) : null;
          case 'problems':
            return page.problemsSection ? (
              <ServiceProblemsSection
                key="problems"
                problems={page.problemsSection}
                surface={surface}
              />
            ) : null;
          case 'capabilities':
            return (
              <ServiceCapabilitiesSection
                key="capabilities"
                capabilities={page.capabilitiesSection}
                layout={page.capabilitiesLayout}
                surface={surface}
              />
            );
          case 'carePlans':
            return page.carePlansSection ? (
              <ServiceCarePlansOverviewSection
                key="carePlans"
                carePlans={page.carePlansSection}
                surface={surface}
              />
            ) : null;
          case 'technical':
            return (
              <ServiceTechnicalGridSection
                key="technical"
                technical={page.technicalSection}
                surface={surface}
              />
            );
          default:
            return null;
        }
      })}

      <ServiceProcessAndTrustSection
        process={page.processSection}
        whyChoose={page.whyChooseSection}
        secondaryImage={secondaryAsset}
      />

      <ServiceFaqAndRelatedSection
        faqSection={page.faqSection}
        relatedSection={page.relatedSection}
        onNavigatePath={onNavigatePath}
        onNavigateHome={onNavigateHome}
      />

      <CtaSection
        id="contact"
        eyebrow={page.ctaSection.eyebrow}
        headline={page.ctaSection.headline}
        description={page.ctaSection.description}
        mailtoSubject={page.ctaSection.mailtoSubject}
        primaryButtonLabel={page.ctaSection.primaryButtonLabel}
        contactRouteHref="/contact/"
        contactRouteLabel="Visit Contact Page"
        onNavigatePath={onNavigatePath}
      />
    </article>
  );
}
