import {
  Bot,
  Briefcase,
  CalendarClock,
  Code2,
  Cpu,
  HeartPulse,
  LayoutGrid,
  MessageSquareText,
  Palette,
  SearchCheck,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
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
  | 'brand-token-system'
  | 'security-shield-layers'
  | 'booking-flow-matrix'
  | 'chatbot-handover-flow'
  | 'software-portal-stack'
  | 'erp-module-hub'
  | 'mobile-platform-flow'
  | 'healthcare-patient-journey';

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
  'cybersecurity-website-protection': {
    heroVariant: 'architectural-dark',
    patternClass: 'bg-deep-teal-grid',
    diagramType: 'security-shield-layers',
    diagramEyebrow: 'Interactive Defence Layers',
    diagramTitle: 'Four-layer WordPress & web security protection model',
    diagramDescription:
      'Inspect each protective control from initial vulnerability audit through hardening, firewall rules, and recovery planning.',
    disciplineLabel: 'Security & Protection',
    bookingCtaLabel: 'Book Security Review',
    icon: ShieldAlert,
  },
  'booking-appointment-systems': {
    heroVariant: 'editorial-split',
    patternClass: 'bg-service-dots',
    diagramType: 'booking-flow-matrix',
    diagramEyebrow: 'Interactive Scheduling Flow',
    diagramTitle: 'How online booking syncs calendars, reminders, and deposits',
    diagramDescription:
      'Select each step to see how double-bookings are prevented across staff schedules, rooms, and payment checkpoints.',
    disciplineLabel: 'Booking Systems',
    bookingCtaLabel: 'Book System Scoping',
    icon: CalendarClock,
  },
  'ai-chatbot-development': {
    heroVariant: 'diagnostic-frame',
    patternClass: 'bg-service-blueprint',
    diagramType: 'chatbot-handover-flow',
    diagramEyebrow: 'Interactive Assistant Architecture',
    diagramTitle: 'Grounded AI replies with safe lead capture and human handover',
    diagramDescription:
      'Explore how website chatbots answer strictly from approved knowledge, disclose AI clearly, and escalate to real staff.',
    disciplineLabel: 'AI Chatbots',
    bookingCtaLabel: 'Book Chatbot Scoping',
    icon: MessageSquareText,
  },
  'custom-software-development': {
    heroVariant: 'layered-showcase',
    patternClass: 'bg-architectural-grid',
    diagramType: 'software-portal-stack',
    diagramEyebrow: 'Interactive Application Stack',
    diagramTitle: 'How custom client portals, dashboards, and internal tools are built',
    diagramDescription:
      'Inspect the layers behind role-based web applications engineered for clarity, maintainability, and ownership.',
    disciplineLabel: 'Custom Software',
    bookingCtaLabel: 'Book Software Scoping',
    icon: Code2,
  },
  'erp-business-management-systems': {
    heroVariant: 'architectural-dark',
    patternClass: 'bg-deep-teal-grid',
    diagramType: 'erp-module-hub',
    diagramEyebrow: 'Interactive Operations Architecture',
    diagramTitle: 'Connecting inventory, CRM, staff workflows, and finance cleanly',
    diagramDescription:
      'Step through each operational module to see how data stays consistent across departments without spreadsheet sprawl.',
    disciplineLabel: 'ERP & Operations',
    bookingCtaLabel: 'Book Systems Review',
    icon: LayoutGrid,
  },
  'mobile-app-development': {
    heroVariant: 'layered-showcase',
    patternClass: 'bg-service-diagonal',
    diagramType: 'mobile-platform-flow',
    diagramEyebrow: 'Interactive Mobile Architecture',
    diagramTitle: 'Cross-platform mobile experiences connected to your core APIs',
    diagramDescription:
      'Select each layer to review shared code efficiency, secure API sync, responsive touch UX, and ongoing app care.',
    disciplineLabel: 'Mobile Applications',
    bookingCtaLabel: 'Book App Scoping',
    icon: Smartphone,
  },
  'healthcare-solutions': {
    heroVariant: 'editorial-split',
    patternClass: 'bg-service-dots',
    diagramType: 'healthcare-patient-journey',
    diagramEyebrow: 'Interactive Patient Journey',
    diagramTitle: 'Calm, accessible digital journeys for clinics and private practices',
    diagramDescription:
      'Inspect how clinic websites, practitioner profiles, booking flows, and privacy-conscious portals work together.',
    disciplineLabel: 'Healthcare Industry',
    bookingCtaLabel: 'Book Clinic Consultation',
    icon: HeartPulse,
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
