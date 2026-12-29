import type { CarePlanTier, FaqEntry } from './homepageData';

export interface ServiceHeroSpec {
  label: string;
  value: string;
}

export interface ServiceCapabilityCard {
  index: string;
  title: string;
  subtitle: string;
  summary: string;
  points: string[];
}

export interface TechnicalPillarBlock {
  id: string;
  index: string;
  eyebrow: string;
  title: string;
  summary: string;
  bullets: string[];
  calloutLabel?: string;
  calloutText?: string;
}

export interface ProcessStageItem {
  step: string;
  title: string;
  summary: string;
  deliverable: string;
}

export interface AdvantageItem {
  index: string;
  title: string;
  summary: string;
  standard: string;
}

export interface RelatedLinkItem {
  eyebrow: string;
  title: string;
  description: string;
  ctaLabel: string;
  targetType: 'route' | 'homeAnchor';
  href: string;
}

export interface DedicatedServiceCareOverview {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  plans: CarePlanTier[];
  quickFixEyebrow: string;
  quickFixTitle: string;
  quickFixDescription: string;
  quickFixButtonLabel: string;
  quickFixSubject: string;
}

export interface ServiceSuitabilitySectionConfig {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  goodFitTitle: string;
  goodFit: Array<{ title: string; detail: string }>;
  considerOtherTitle: string;
  considerOther: Array<{ label: string; routePath: string; note: string }>;
}

export interface ServiceProblemsSectionConfig {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  layout: 'comparison-rows' | 'challenge-grid' | 'guardrail-cards';
  items: Array<{
    index: string;
    problem: string;
    impact: string;
    solution: string;
    boundaryNote?: string;
  }>;
}

export type DedicatedServiceSectionKey =
  | 'intro'
  | 'suitability'
  | 'problems'
  | 'capabilities'
  | 'carePlans'
  | 'technical'
  | 'process'
  | 'whyChoose';

export interface DedicatedServicePageConfig {
  id:
    | 'website-development'
    | 'wordpress-speed-optimisation'
    | 'ecommerce-development'
    | 'ai-business-automation'
    | 'website-care-support'
    | 'ai-search-optimisation'
    | 'search-engine-optimisation'
    | 'custom-web-solutions-integrations'
    | 'ai-powered-website-development'
    | 'branding-brand-identity'
    | 'digital-marketing-online-growth'
    | 'cybersecurity-website-protection'
    | 'booking-appointment-systems'
    | 'ai-chatbot-development'
    | 'custom-software-development'
    | 'erp-business-management-systems'
    | 'mobile-app-development'
    | 'healthcare-solutions';
  routePath: string;
  canonicalUrl: string;
  metaTitle: string;
  metaDescription: string;
  serviceSchemaName: string;
  breadcrumbLabel: string;
  hero: {
    eyebrow: string;
    headline: string;
    description: string;
    primaryCtaLabel: string;
    secondaryCtaLabel: string;
    secondaryCtaTargetId: string;
    imageUrl: string;
    imageAlt: string;
    imageCaption: string;
    standards: ServiceHeroSpec[];
  };
  jumpLinks: Array<{ label: string; targetId: string }>;
  sectionOrder?: DedicatedServiceSectionKey[];
  capabilitiesLayout?: 'grid-2x2' | 'bento-featured';
  introSection: {
    id: string;
    eyebrow: string;
    title: string;
    paragraphs: string[];
    asideEyebrow: string;
    asideTitle: string;
    asidePoints: Array<{ title: string; detail: string }>;
  };
  suitabilitySection?: ServiceSuitabilitySectionConfig;
  problemsSection?: ServiceProblemsSectionConfig;
  capabilitiesSection: {
    id: string;
    eyebrow: string;
    title: string;
    description: string;
    items: ServiceCapabilityCard[];
  };
  carePlansSection?: DedicatedServiceCareOverview;
  technicalSection: {
    id: string;
    eyebrow: string;
    title: string;
    description: string;
    pillars: TechnicalPillarBlock[];
  };
  processSection: {
    id: string;
    eyebrow: string;
    title: string;
    description: string;
    steps: ProcessStageItem[];
  };
  whyChooseSection: {
    id: string;
    eyebrow: string;
    title: string;
    description: string;
    items: AdvantageItem[];
  };
  faqSection: {
    id: string;
    eyebrow: string;
    title: string;
    description: string;
    faqs: FaqEntry[];
  };
  relatedSection: {
    eyebrow: string;
    title: string;
    items: RelatedLinkItem[];
  };
  ctaSection: {
    eyebrow: string;
    headline: string;
    description: string;
    mailtoSubject: string;
    primaryButtonLabel: string;
  };
}
