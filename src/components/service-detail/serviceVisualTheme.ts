import {
  Bot,
  Briefcase,
  Code2,
  Cpu,
  Palette,
  SearchCheck,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  TrendingUp,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import type { DedicatedServicePageConfig } from '../../data/servicePageTypes';

export type ServiceHeroVariant =
  | 'editorial-split'
  | 'architectural-dark'
  | 'layered-showcase'
  | 'diagnostic-frame';

export type ServiceDiagramType =
  | 'architecture-layers'
  | 'speed-waterfall'
  | 'commerce-checkout'
  | 'automation-pipeline'
  | 'care-safety-loop'
  | 'search-entity-flow'
  | 'brand-token-system';

export interface ServiceVisualTheme {
  heroVariant: ServiceHeroVariant;
  patternClass: string;
  diagramType: ServiceDiagramType;
  diagramEyebrow: string;
  diagramTitle: string;
  diagramDescription: string;
  disciplineLabel: string;
  bookingCtaLabel: string;
  icon: LucideIcon;
}

export const SERVICE_VISUAL_THEMES: Record<
  DedicatedServicePageConfig['id'],
  ServiceVisualTheme
> = {
  'website-development': {
    heroVariant: 'editorial-split',
    patternClass: 'bg-architectural-grid',
    diagramType: 'architecture-layers',
    diagramEyebrow: 'Interactive Architecture Stack',
    diagramTitle: 'How a modern WordPress or React build is layered',
    diagramDescription:
      'Select any layer to inspect the engineering standards built into every stage before launch.',
    disciplineLabel: 'Web Engineering',
    bookingCtaLabel: 'Book Build Scoping',
    icon: Code2,
  },
  'wordpress-speed-optimisation': {
    heroVariant: 'architectural-dark',
    patternClass: 'bg-deep-teal-grid',
    diagramType: 'speed-waterfall',
    diagramEyebrow: 'Interactive Diagnostic Flow',
    diagramTitle: 'Four-stage Core Web Vitals tuning sequence',
    diagramDescription:
      'Step through each bottleneck layer to see how slowdowns are traced and resolved safely on staging.',
    disciplineLabel: 'Performance Engineering',
    bookingCtaLabel: 'Book Speed Audit',
    icon: Zap,
  },
  'ecommerce-development': {
    heroVariant: 'layered-showcase',
    patternClass: 'bg-service-dots',
    diagramType: 'commerce-checkout',
    diagramEyebrow: 'Interactive Checkout Architecture',
    diagramTitle: 'UK WooCommerce store flow from browse to order sync',
    diagramDescription:
      'Explore each retail stage to review cache exclusions, UK VAT logic, Stripe SCA, and post-order reliability.',
    disciplineLabel: 'eCommerce Engineering',
    bookingCtaLabel: 'Book Store Scoping',
    icon: ShoppingBag,
  },
  'ai-business-automation': {
    heroVariant: 'architectural-dark',
    patternClass: 'bg-deep-teal-grid',
    diagramType: 'automation-pipeline',
    diagramEyebrow: 'Interactive Workflow Map',
    diagramTitle: 'Human-supervised automation from enquiry to action',
    diagramDescription:
      'Inspect every pipeline node to see how validation, server-side secrets, and staff sign-off protect data.',
    disciplineLabel: 'Automation & APIs',
    bookingCtaLabel: 'Book Automation Review',
    icon: Bot,
  },
  'website-care-support': {
    heroVariant: 'diagnostic-frame',
    patternClass: 'bg-service-diagonal',
    diagramType: 'care-safety-loop',
    diagramEyebrow: 'Interactive Safety Protocol',
    diagramTitle: 'How every routine update stays isolated from live traffic',
    diagramDescription:
      'Click any step in the maintenance loop to review backup, staging verification, and rollback safeguards.',
    disciplineLabel: 'Care & Maintenance',
    bookingCtaLabel: 'Book Care Check',
    icon: ShieldCheck,
  },
  'ai-search-optimisation': {
    heroVariant: 'diagnostic-frame',
    patternClass: 'bg-service-blueprint',
    diagramType: 'search-entity-flow',
    diagramEyebrow: 'Interactive Search & AI Graph',
    diagramTitle: 'Connecting crawl clarity, schema entities, and user journeys',
    diagramDescription:
      'Select each stage to understand how technical SEO supports both traditional Google UK search and AI systems.',
    disciplineLabel: 'AI Search & Schema',
    bookingCtaLabel: 'Book Search Audit',
    icon: Sparkles,
  },
  'search-engine-optimisation': {
    heroVariant: 'editorial-split',
    patternClass: 'bg-service-dots',
    diagramType: 'search-entity-flow',
    diagramEyebrow: 'Interactive Technical SEO Flow',
    diagramTitle: 'Structured crawl foundations for sustainable UK visibility',
    diagramDescription:
      'Explore how site structure, canonical hygiene, and page speed work together without ranking gimmicks.',
    disciplineLabel: 'Technical SEO',
    bookingCtaLabel: 'Book SEO Audit',
    icon: SearchCheck,
  },
  'custom-web-solutions-integrations': {
    heroVariant: 'architectural-dark',
    patternClass: 'bg-deep-teal-grid',
    diagramType: 'automation-pipeline',
    diagramEyebrow: 'Interactive Integration Blueprint',
    diagramTitle: 'Clean API bridges between your site and internal software',
    diagramDescription:
      'Inspect how payloads are validated, synced to CRMs or billing tools, and monitored for graceful recovery.',
    disciplineLabel: 'Custom Engineering',
    bookingCtaLabel: 'Book Technical Scoping',
    icon: Cpu,
  },
  'ai-powered-website-development': {
    heroVariant: 'layered-showcase',
    patternClass: 'bg-service-blueprint',
    diagramType: 'architecture-layers',
    diagramEyebrow: 'Interactive Build Stack',
    diagramTitle: 'Integrating practical AI features into a fast web foundation',
    diagramDescription:
      'Select a layer to see how AI interactions remain optional, disclosed, fast, and server-side protected.',
    disciplineLabel: 'AI-Enhanced Web',
    bookingCtaLabel: 'Book AI Web Scoping',
    icon: Sparkles,
  },
  'branding-brand-identity': {
    heroVariant: 'editorial-split',
    patternClass: 'bg-service-diagonal',
    diagramType: 'brand-token-system',
    diagramEyebrow: 'Interactive Design Token Preview',
    diagramTitle: 'Visual identity built to scale cleanly across web components',
    diagramDescription:
      'Switch between typography, accessible colour tokens, and layout rhythm to preview how identity translates to code.',
    disciplineLabel: 'Brand & UI Systems',
    bookingCtaLabel: 'Book Brand Scoping',
    icon: Palette,
  },
  'digital-marketing-online-growth': {
    heroVariant: 'layered-showcase',
    patternClass: 'bg-architectural-grid',
    diagramType: 'search-entity-flow',
    diagramEyebrow: 'Interactive Conversion Pathway',
    diagramTitle: 'Turning qualified search visits into clear, trackable enquiries',
    diagramDescription:
      'Explore each stage from technical visibility and fast landing pages through to structured enquiry routing.',
    disciplineLabel: 'Digital Growth',
    bookingCtaLabel: 'Book Growth Review',
    icon: TrendingUp,
  },
};

export function getServiceVisualTheme(
  id: DedicatedServicePageConfig['id']
): ServiceVisualTheme {
  return (
    SERVICE_VISUAL_THEMES[id] ?? {
      heroVariant: 'editorial-split',
      patternClass: 'bg-architectural-grid',
      diagramType: 'architecture-layers',
      diagramEyebrow: 'Interactive Overview',
      diagramTitle: 'Structured delivery workflow',
      diagramDescription: 'Select each stage to inspect what is verified before release.',
      disciplineLabel: 'Digital Engineering',
      bookingCtaLabel: 'Book Consultation',
      icon: Briefcase,
    }
  );
}
