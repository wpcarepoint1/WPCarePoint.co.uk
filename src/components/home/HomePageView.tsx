import { HeroSection } from '../sections/HeroSection';
import { ServicesSections } from '../sections/ServicesSections';
import { TrustAndProcessSections } from '../sections/TrustAndProcessSections';
import { CtaSection } from '../ui/CtaSection';
import { TextScrollMarquee } from './TextScrollMarquee';

interface HomePageViewProps {
  onJumpToSection: (hash?: string) => void;
  onExploreService: (slug: string) => void;
  onNavigatePath: (path: string) => void;
}

const MARQUEE_SERVICES = [
  'WordPress Design',
  'WooCommerce',
  'Website Redesign',
  'Website Care',
  'SEO & Performance',
] as const;

export function HomePageView({
  onJumpToSection,
  onExploreService,
  onNavigatePath,
}: HomePageViewProps) {
  return (
    <div key="wpcarepoint-homepage">
      {/* Section 2: Hero Section */}
      <HeroSection
        onJumpToSection={onJumpToSection}
        onNavigatePath={onNavigatePath}
      />

      {/* Sections 3-5: Interactive Core Services, Website Care + Quick Fix, Speed & SEO/AI Spotlight */}
      <ServicesSections
        onExploreService={onExploreService}
        onNavigatePath={onNavigatePath}
        onJumpToSection={onJumpToSection}
      />

      {/* Selective Service Discipline Marquee (bridges Services Overview and Process/Trust) */}
      <TextScrollMarquee
        eyebrow="Core Specialisms"
        ariaLabel="Core WPCarePoint disciplines marquee"
        direction="left"
        durationSec={34}
        items={MARQUEE_SERVICES}
        staticSummary="WordPress Design • WooCommerce • Website Redesign • Website Care • SEO & Performance"
      />

      {/* Sections 6-9: Why Choose Us, Working Process, Fiverr Portfolio & Reviews, FAQ */}
      <TrustAndProcessSections onNavigatePath={onNavigatePath} />

      {/* Section 10: Contact CTA */}
      <CtaSection
        contactRouteHref="/contact/"
        contactRouteLabel="View Consultation Guides"
        onNavigatePath={onNavigatePath}
      />
    </div>
  );
}
