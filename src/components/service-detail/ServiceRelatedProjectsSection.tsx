import { useEffect, useState, type MouseEvent } from 'react';
import { ArrowRight } from 'lucide-react';
import { fetchPublicPortfolioProjects } from '../../lib/portfolioClient';
import {
  getRelatedProjectsForService,
  type PublicPortfolioCaseStudy,
} from '../../lib/portfolioTypes';
import { prefetchRoute } from '../../routeLoader';
import { PortfolioProjectCard } from '../portfolio/PortfolioProjectCard';
import type { SectionSurface } from './ServiceSections';

interface ServiceRelatedProjectsSectionProps {
  routePath: string;
  serviceLabel: string;
  onNavigatePath: (path: string) => void;
  surface?: SectionSurface;
}

export function ServiceRelatedProjectsSection({
  routePath,
  serviceLabel,
  onNavigatePath,
  surface = 'white',
}: ServiceRelatedProjectsSectionProps) {
  const [projects, setProjects] = useState<PublicPortfolioCaseStudy[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    void fetchPublicPortfolioProjects().then((all) => {
      if (!active) return;
      setProjects(getRelatedProjectsForService(all, routePath, 3));
      setLoaded(true);
    });
    return () => {
      active = false;
    };
  }, [routePath]);

  const handleLink = (e: MouseEvent<HTMLAnchorElement>, path: string) => {
    e.preventDefault();
    onNavigatePath(path);
  };

  const bgClass = surface === 'slate' ? 'bg-[#f7f9fa]' : 'bg-white';
  const enquiryHref = `/book-appointment/?mode=enquiry&service=${encodeURIComponent(serviceLabel)}&source=${encodeURIComponent(routePath)}`;

  return (
    <section
      id="related-projects"
      aria-labelledby="related-projects-heading"
      className={`${bgClass} border-t border-[#dde6eb] py-14 sm:py-16 lg:py-20`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-7">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-mono font-semibold uppercase tracking-[0.14em] text-[#00749c]">
              Verified Portfolio
            </p>
            <h2
              id="related-projects-heading"
              className="text-2xl sm:text-3xl font-semibold tracking-[-0.02em] text-[#003b4f] text-balance"
            >
              Related Development Work
            </h2>
          </div>

          <a
            href="/portfolio/"
            onMouseEnter={() => prefetchRoute('/portfolio/')}
            onFocus={() => prefetchRoute('/portfolio/')}
            onClick={(e) => handleLink(e, '/portfolio/')}
            className="inline-flex min-h-[44px] items-center gap-2 text-sm font-semibold text-[#00749c] hover:text-[#003b4f] transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] rounded-md px-1"
          >
            <span>Explore Portfolio</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </a>
        </div>

        {!loaded ? (
          <div className="h-24 rounded-2xl border border-[#e3edf2] wpc-skeleton" />
        ) : projects.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {projects.map((project) => (
              <PortfolioProjectCard
                key={project.slug}
                project={project}
                variant="compact"
                onNavigatePath={onNavigatePath}
                priority="lazy"
              />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-[#d6e2e8] bg-[#f7f9fa] p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
            <p className="text-sm sm:text-[15px] text-[#57626c] leading-relaxed max-w-2xl">
              Published {serviceLabel} case studies appear here once screenshots, technical stacks, and written client publication approvals are confirmed. Share your project requirements to discuss relevant experience and recommended approaches.
            </p>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <a
                href={enquiryHref}
                onMouseEnter={() => prefetchRoute('/book-appointment/')}
                onFocus={() => prefetchRoute('/book-appointment/')}
                onClick={(e) => handleLink(e, enquiryHref)}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#003b4f] hover:bg-[#00749c] text-white px-5 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] focus-visible:ring-offset-2"
              >
                <span>Start Project Enquiry</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
              <a
                href="/portfolio/"
                onMouseEnter={() => prefetchRoute('/portfolio/')}
                onFocus={() => prefetchRoute('/portfolio/')}
                onClick={(e) => handleLink(e, '/portfolio/')}
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[#c5d6de] bg-white hover:border-[#00749c] text-[#003b4f] hover:text-[#00749c] px-4 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] focus-visible:ring-offset-2"
              >
                View Portfolio
              </a>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
