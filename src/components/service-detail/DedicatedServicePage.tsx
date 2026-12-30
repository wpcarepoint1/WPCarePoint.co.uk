import { useEffect } from 'react';
import type {
  DedicatedServicePageConfig,
  DedicatedServiceSectionKey,
} from '../../data/servicePageTypes';
import {
  getImageAssetByUrl,
  getServiceSecondaryVisualAsset,
} from '../../data/imageSeoData';
import { applyRouteSeo } from '../../utils/routeSeo';
import { buildDedicatedServiceJsonLd } from '../../utils/serviceSchema';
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
import { ServiceTechnologyOptionsSection } from './ServiceTechnologyOptionsSection';
import { ServiceRelatedProjectsSection } from './ServiceRelatedProjectsSection';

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
      jsonLd: buildDedicatedServiceJsonLd(page, heroAsset, secondaryAsset),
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

      <ServiceJumpNav
        links={page.jumpLinks}
        routePath={page.routePath}
        onJumpToSection={jumpToSection}
        onNavigatePath={onNavigatePath}
      />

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
                serviceId={page.id}
                surface={surface}
              />
            );
          default:
            return null;
        }
      })}

      <ServiceTechnologyOptionsSection
        routePath={page.routePath}
        onNavigatePath={onNavigatePath}
        surface={activeLightKeys.length % 2 === 0 ? 'white' : 'slate'}
      />

      <ServiceProcessAndTrustSection
        process={page.processSection}
        whyChoose={page.whyChooseSection}
        secondaryImage={secondaryAsset}
      />

      <ServiceRelatedProjectsSection
        routePath={page.routePath}
        serviceLabel={page.breadcrumbLabel}
        onNavigatePath={onNavigatePath}
        surface="slate"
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
