import { ArrowRight, Code2 } from 'lucide-react';
import { SERVICE_TECHNOLOGY_PROFILES } from '../../data/technologySolutionsData';
import { mapPathToBookingContext } from '../../lib/marketingAttribution';
import { buildProjectEnquiryHref } from '../../lib/serviceMatcher';
import { prefetchRoute } from '../../routeLoader';
import { FadeInUpOnScroll, StaggerItem } from '../MotionPrimitives';
import { SectionHeading } from '../ui/SectionHeading';
import { SpotlightCard } from '../ui/SpotlightCard';
import type { SectionSurface } from './ServiceSections';

interface ServiceTechnologyOptionsSectionProps {
  routePath: string;
  onNavigatePath?: (path: string) => void;
  surface?: SectionSurface;
}

export function ServiceTechnologyOptionsSection({
  routePath,
  onNavigatePath,
  surface = 'slate',
}: ServiceTechnologyOptionsSectionProps) {
  const profile = SERVICE_TECHNOLOGY_PROFILES[routePath];
  if (!profile) return null;

  const sectionBg =
    surface === 'white'
      ? 'bg-white border-b border-[#dde6eb]'
      : 'bg-[#f7f9fa] border-b border-[#dde6eb]';
  const cardBg = surface === 'white' ? 'bg-[#f7f9fa]' : 'bg-white';

  return (
    <section
      id="technology-options"
      className={`scroll-mt-20 py-14 lg:py-20 ${sectionBg}`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-10">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <SectionHeading
            eyebrow={profile.eyebrow}
            title={profile.title}
            description={profile.description}
          />
          <a
            href="/technology-solutions/"
            onMouseEnter={() => prefetchRoute('/technology-solutions/')}
            onFocus={() => prefetchRoute('/technology-solutions/')}
            onClick={(e) => {
              if (onNavigatePath) {
                e.preventDefault();
                onNavigatePath('/technology-solutions/');
              }
            }}
            className="group inline-flex items-center gap-2 min-h-[44px] text-sm font-semibold text-[#00749c] hover:text-[#003b4f] whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] rounded-md"
          >
            <Code2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Explore all technologies</span>
            <ArrowRight
              className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5 shrink-0"
              aria-hidden="true"
            />
          </a>
        </div>

        <FadeInUpOnScroll
          className={`grid grid-cols-1 sm:grid-cols-2 ${
            profile.options.length === 3 ? 'lg:grid-cols-3' : 'lg:grid-cols-4'
          } gap-4 sm:gap-5 items-stretch`}
        >
          {profile.options.map((opt, idx) => {
            const hint = mapPathToBookingContext(routePath);
            const optionHref = buildProjectEnquiryHref({
              mode: 'enquiry',
              track: hint.trackId,
              service: hint.service,
              sourcePage: routePath,
              technology: opt.name,
            });
            return (
              <StaggerItem key={opt.name} index={idx} className="flex">
                <SpotlightCard
                  as="div"
                  className={`w-full rounded-2xl border border-[#dde6eb] ${cardBg} p-5 flex flex-col justify-between gap-3 hover:border-[#00749c] transition-colors`}
                >
                  <div className="space-y-2">
                    <h3 className="text-base font-semibold text-[#003b4f] leading-snug">
                      {opt.name}
                    </h3>
                    <p className="text-sm text-[#2e2e2e] leading-relaxed">
                      {opt.context}
                    </p>
                  </div>
                  <a
                    href={optionHref}
                    onMouseEnter={() => prefetchRoute('/book-appointment/')}
                    onClick={(e) => {
                      if (onNavigatePath) {
                        e.preventDefault();
                        onNavigatePath(optionHref);
                      }
                    }}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#00749c] hover:text-[#003b4f] transition-colors pt-2 border-t border-[#e9eff2]"
                  >
                    <span>Discuss this option</span>
                    <ArrowRight className="h-3 w-3 shrink-0" aria-hidden="true" />
                  </a>
                </SpotlightCard>
              </StaggerItem>
            );
          })}
        </FadeInUpOnScroll>

        {profile.note && (
          <p className="text-sm text-[#57626c] max-w-3xl leading-relaxed">
            {profile.note}
          </p>
        )}
      </div>
    </section>
  );
}
