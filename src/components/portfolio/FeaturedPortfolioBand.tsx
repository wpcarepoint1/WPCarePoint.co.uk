import { useEffect, useState, type MouseEvent } from 'react';
import { ArrowRight } from 'lucide-react';
import { fetchPublicPortfolioProjects } from '../../lib/portfolioClient';
import {
  getFeaturedHomepageProjects,
  type PublicPortfolioCaseStudy,
} from '../../lib/portfolioTypes';
import { prefetchRoute } from '../../routeLoader';
import { PortfolioProjectCard } from './PortfolioProjectCard';

interface FeaturedPortfolioBandProps {
  id: string;
  eyebrow?: string;
  heading: string;
  description: string;
  emptyCtaLabel?: string;
  viewAllLabel?: string;
  enquirySource: string;
  surface?: 'white' | 'slate';
  limit?: number;
  layout?: 'showcase' | 'grid';
  onNavigatePath: (path: string) => void;
}

export function FeaturedPortfolioBand({
  id,
  eyebrow = 'Verified Portfolio',
  heading,
  description,
  emptyCtaLabel = 'View Portfolio',
  viewAllLabel = 'View All Projects',
  enquirySource,
  surface = 'white',
  limit = 3,
  layout = 'showcase',
  onNavigatePath,
}: FeaturedPortfolioBandProps) {
  const [projects, setProjects] = useState<PublicPortfolioCaseStudy[]>([]);
  const [totalPublished, setTotalPublished] = useState(0);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    void fetchPublicPortfolioProjects().then((all) => {
      if (!active) return;
      setTotalPublished(all.length);
      setProjects(getFeaturedHomepageProjects(all, limit));
      setLoaded(true);
    });
    return () => {
      active = false;
    };
  }, [limit]);

  const handleLink = (e: MouseEvent<HTMLAnchorElement>, path: string) => {
    e.preventDefault();
    onNavigatePath(path);
  };

  const bgClass = surface === 'slate' ? 'bg-[#f7f9fa]' : 'bg-white';
  const enquiryHref = `/book-appointment/?mode=enquiry&source=${encodeURIComponent(enquirySource)}`;

  // Avoid flashing empty grids while checking live snapshot
  const showShowcase = loaded && projects.length > 0;
  const lead = showShowcase && layout === 'showcase' ? projects[0] : null;
  const rest = lead ? projects.slice(1) : projects;

  return (
    <section
      id={id}
      aria-labelledby={`${id}-heading`}
      className={`${bgClass} border-t border-b border-[#dde6eb] py-12 sm:py-14 lg:py-16`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {showShowcase ? (
          <div className="space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
              <div className="max-w-2xl space-y-1.5">
                <p className="text-xs font-mono font-semibold uppercase tracking-[0.14em] text-[#00749c]">
                  {eyebrow}
                </p>
                <h2
                  id={`${id}-heading`}
                  className="text-2xl sm:text-3xl font-semibold tracking-[-0.02em] text-[#003b4f] text-balance"
                >
                  {heading}
                </h2>
                <p className="text-sm sm:text-[15px] text-[#57626c] leading-relaxed">
                  {description}
                </p>
              </div>
              <a
                href="/portfolio/"
                onMouseEnter={() => prefetchRoute('/portfolio/')}
                onFocus={() => prefetchRoute('/portfolio/')}
                onClick={(e) => handleLink(e, '/portfolio/')}
                className="inline-flex min-h-[44px] items-center gap-2 text-sm font-semibold text-[#00749c] hover:text-[#003b4f] transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] rounded-md px-1"
              >
                <span>
                  {viewAllLabel}
                  {totalPublished > projects.length ? ` (${totalPublished})` : ''}
                </span>
                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </a>
            </div>

            {lead && (
              <PortfolioProjectCard
                project={lead}
                variant="featured"
                onNavigatePath={onNavigatePath}
                priority="lazy"
              />
            )}

            {rest.length > 0 && (
              <div
                className={`grid grid-cols-1 gap-6 ${
                  rest.length === 1
                    ? 'md:grid-cols-1 max-w-2xl'
                    : rest.length === 2
                    ? 'md:grid-cols-2'
                    : 'md:grid-cols-2 lg:grid-cols-3'
                }`}
              >
                {rest.map((project) => (
                  <PortfolioProjectCard
                    key={project.slug}
                    project={project}
                    variant={layout === 'showcase' ? 'preview' : 'grid'}
                    onNavigatePath={onNavigatePath}
                    priority="lazy"
                  />
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-5">
            <div className="max-w-2xl space-y-1.5">
              <p className="text-xs font-mono font-semibold uppercase tracking-[0.14em] text-[#00749c]">
                {eyebrow}
              </p>
              <h2
                id={`${id}-heading`}
                className="text-2xl sm:text-3xl font-semibold tracking-[-0.02em] text-[#003b4f] text-balance"
              >
                {heading}
              </h2>
              <p className="text-sm sm:text-[15px] text-[#57626c] leading-relaxed">
                {description}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <a
                href="/portfolio/"
                onMouseEnter={() => prefetchRoute('/portfolio/')}
                onFocus={() => prefetchRoute('/portfolio/')}
                onClick={(e) => handleLink(e, '/portfolio/')}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#003b4f] hover:bg-[#00749c] text-white px-5 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] focus-visible:ring-offset-2"
              >
                <span>{emptyCtaLabel}</span>
                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </a>
              <a
                href={enquiryHref}
                onMouseEnter={() => prefetchRoute('/book-appointment/')}
                onFocus={() => prefetchRoute('/book-appointment/')}
                onClick={(e) => handleLink(e, enquiryHref)}
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[#c5d6de] bg-white hover:border-[#00749c] text-[#003b4f] hover:text-[#00749c] px-4 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] focus-visible:ring-offset-2"
              >
                Discuss a Project
              </a>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
