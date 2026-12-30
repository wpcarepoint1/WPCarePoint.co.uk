import { useEffect, useState, type MouseEvent } from 'react';
import { ArrowRight, FolderKanban } from 'lucide-react';
import { fetchPublicPortfolioProjects } from '../../lib/portfolioClient';
import {
  getRelatedProjectsForService,
  PORTFOLIO_ATTRIBUTION_LABELS,
  type PublicPortfolioCaseStudy,
} from '../../lib/portfolioTypes';
import { prefetchRoute } from '../../routeLoader';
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
      setProjects(getRelatedProjectsForService(all, routePath, 4));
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

  return (
    <section
      id="related-projects"
      aria-labelledby="related-projects-heading"
      className={`${bgClass} border-t border-[#dde6eb] py-14 sm:py-16 lg:py-20`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div className="max-w-2xl space-y-2.5">
            <p className="inline-flex items-center gap-2 text-xs font-mono font-semibold uppercase tracking-[0.14em] text-[#00749c]">
              <FolderKanban className="h-4 w-4" aria-hidden="true" />
              <span>Verified Delivery Proof</span>
            </p>
            <h2
              id="related-projects-heading"
              className="text-2xl sm:text-3xl font-semibold tracking-[-0.02em] text-[#003b4f]"
            >
              Related Projects &amp; Our Experience
            </h2>
          </div>

          <a
            href="/portfolio/"
            onMouseEnter={() => prefetchRoute('/portfolio/')}
            onFocus={() => prefetchRoute('/portfolio/')}
            onClick={(e) => handleLink(e, '/portfolio/')}
            className="inline-flex min-h-[44px] items-center gap-2 text-sm font-semibold text-[#00749c] hover:text-[#003b4f] transition-colors shrink-0"
          >
            <span>View All Projects</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </a>
        </div>

        {!loaded ? (
          <div className="h-28 rounded-2xl border border-[#e3edf2] wpc-skeleton" />
        ) : projects.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {projects.map((project) => (
              <article
                key={project.slug}
                className="group rounded-2xl border border-[#d6e2e8] bg-white hover:border-[#00749c] overflow-hidden flex flex-col justify-between transition-colors"
              >
                <div>
                  <a
                    href={`/portfolio/${project.slug}/`}
                    onClick={(e) => handleLink(e, `/portfolio/${project.slug}/`)}
                    className="block aspect-[16/10] overflow-hidden bg-[#eef3f6]"
                  >
                    <img
                      src={project.featuredImageUrl}
                      alt={project.featuredImageAlt}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  </a>
                  <div className="p-5 space-y-2">
                    <p className="text-[11px] font-mono uppercase tracking-wider text-[#00749c]">
                      {project.category}
                    </p>
                    <h3 className="text-base font-semibold text-[#003b4f]">
                      <a
                        href={`/portfolio/${project.slug}/`}
                        onClick={(e) => handleLink(e, `/portfolio/${project.slug}/`)}
                        className="hover:text-[#00749c] transition-colors"
                      >
                        {project.title}
                      </a>
                    </h3>
                    <p className="text-sm text-[#57626c] leading-relaxed line-clamp-2">
                      {project.summary}
                    </p>
                    <p className="text-[11px] text-[#57626c] pt-1">
                      {PORTFOLIO_ATTRIBUTION_LABELS[project.attributionType]}
                    </p>
                  </div>
                </div>
                <div className="px-5 pb-4 pt-2 border-t border-[#eef3f6]">
                  <a
                    href={`/portfolio/${project.slug}/`}
                    onClick={(e) => handleLink(e, `/portfolio/${project.slug}/`)}
                    className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-semibold text-[#00749c] hover:text-[#003b4f]"
                  >
                    <span>Read Case Study</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-[#d6e2e8] bg-[#f7f9fa] p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <p className="text-sm sm:text-[15px] text-[#57626c] leading-relaxed max-w-2xl">
              Verified {serviceLabel} case studies appear here once screenshots, technical stacks, and written client publication approvals are recorded. To request relevant anonymised walkthroughs for this service, get in touch directly.
            </p>
            <a
              href="/contact/"
              onClick={(e) => handleLink(e, '/contact/')}
              className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[#00749c] bg-white hover:bg-[#00749c] hover:text-white px-4 py-2 text-sm font-semibold text-[#00749c] transition-colors shrink-0"
            >
              Request Examples
            </a>
          </div>
        )}
      </div>
    </section>
  );
}
