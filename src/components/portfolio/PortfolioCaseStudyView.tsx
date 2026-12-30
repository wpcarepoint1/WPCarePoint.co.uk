import { useEffect, useState, type MouseEvent } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  CalendarCheck,
  Check,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { BRAND_INFO } from '../../data/homepageData';
import {
  fetchPublicPortfolioCaseStudy,
  fetchPublicPortfolioProjects,
} from '../../lib/portfolioClient';
import {
  isSafeHttpUrl,
  PORTFOLIO_ATTRIBUTION_LABELS,
  PORTFOLIO_SOURCE_LABELS,
  type PublicPortfolioCaseStudy,
} from '../../lib/portfolioTypes';
import { applyRouteSeo } from '../../utils/routeSeo';
import { Button } from '../ui/Button';
import { CtaSection } from '../ui/CtaSection';

interface PortfolioCaseStudyViewProps {
  slug: string;
  onNavigateHome: (hash?: string) => void;
  onNavigatePath: (path: string) => void;
}

const SERVICE_LABEL_BY_ROUTE: Record<string, string> = {
  '/services/website-development/': 'Website Design & Development',
  '/services/ecommerce-development/': 'eCommerce & WooCommerce Development',
  '/services/ai-business-automation/': 'AI & Business Automation',
  '/services/website-care-support/': 'Website Care & Technical Support',
  '/services/ai-search-optimisation/': 'SEO & AI Search Optimisation',
  '/wordpress-speed-optimisation/': 'WordPress Speed Optimisation',
  '/services/search-engine-optimisation/': 'Search Engine Optimisation',
  '/services/custom-web-solutions-integrations/': 'Custom Web Solutions & Integrations',
  '/services/ai-powered-website-development/': 'AI-Powered Website Development',
  '/services/branding-brand-identity/': 'Branding & Brand Identity',
  '/services/digital-marketing-online-growth/': 'Digital Marketing & Online Growth',
  '/services/cybersecurity-website-protection/': 'Cybersecurity & Website Protection',
  '/services/booking-appointment-systems/': 'Booking & Appointment Systems',
  '/services/ai-chatbot-development/': 'AI Chatbot Development',
  '/services/custom-software-development/': 'Custom Software Development',
  '/services/erp-business-management-systems/': 'ERP & Business Management Systems',
  '/services/mobile-app-development/': 'Mobile App Development',
  '/industries/healthcare-solutions/': 'Healthcare Website & Software Solutions',
};

export function PortfolioCaseStudyView({
  slug,
  onNavigateHome,
  onNavigatePath,
}: PortfolioCaseStudyViewProps) {
  const [project, setProject] = useState<PublicPortfolioCaseStudy | null>(null);
  const [relatedProjects, setRelatedProjects] = useState<PublicPortfolioCaseStudy[]>([]);
  const [loading, setLoading] = useState(true);
  const [galleryIndex, setGalleryIndex] = useState(0);
  const [compareMode, setCompareMode] = useState<'after' | 'before'>('after');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setGalleryIndex(0);
    window.scrollTo({ top: 0, behavior: 'instant' });

    void Promise.all([
      fetchPublicPortfolioCaseStudy(slug),
      fetchPublicPortfolioProjects(),
    ]).then(([found, all]) => {
      if (!active) return;
      setProject(found);
      if (found) {
        const picked =
          found.relatedProjectSlugs.length > 0
            ? all.filter(
                (p) => p.slug !== found.slug && found.relatedProjectSlugs.includes(p.slug)
              )
            : all.filter((p) => p.slug !== found.slug && p.category === found.category);
        setRelatedProjects(picked.slice(0, 3));
      } else {
        setRelatedProjects([]);
      }
      setLoading(false);
    });

    return () => {
      active = false;
    };
  }, [slug]);

  useEffect(() => {
    if (!project) return;
    const canonicalUrl = `https://wpcarepoint.co.uk/portfolio/${project.slug}/`;
    applyRouteSeo({
      title: project.seoTitle || `${project.title} | WPCarePoint Portfolio`,
      description: project.seoDescription || project.summary.slice(0, 155),
      canonicalUrl,
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'CreativeWork',
            name: project.title,
            description: project.summary,
            url: canonicalUrl,
            creator: {
              '@type': 'Organization',
              name: BRAND_INFO.name,
              url: 'https://wpcarepoint.co.uk/',
            },
            keywords: project.technologies.join(', '),
          },
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://wpcarepoint.co.uk/' },
              { '@type': 'ListItem', position: 2, name: 'Portfolio', item: 'https://wpcarepoint.co.uk/portfolio/' },
              { '@type': 'ListItem', position: 3, name: project.title, item: canonicalUrl },
            ],
          },
        ],
      },
    });
  }, [project]);

  const handleLink = (e: MouseEvent<HTMLAnchorElement>, path: string) => {
    e.preventDefault();
    onNavigatePath(path);
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-28 pb-20 space-y-6" aria-busy="true">
        <div className="h-8 w-40 rounded-lg wpc-skeleton" />
        <div className="h-12 w-3/4 rounded-lg wpc-skeleton" />
        <div className="aspect-[16/9] w-full rounded-2xl wpc-skeleton" />
      </div>
    );
  }

  if (!project) {
    return (
      <section className="pt-28 pb-24 px-4 sm:px-6 max-w-3xl mx-auto text-center space-y-5">
        <p className="text-xs font-mono font-semibold uppercase tracking-[0.14em] text-[#00749c]">
          Portfolio Case Study
        </p>
        <h1 className="text-3xl font-semibold text-[#003b4f]">
          This project is not currently published.
        </h1>
        <p className="text-sm sm:text-base text-[#57626c]">
          Unverified, draft, or archived projects are not publicly accessible. Explore verified published work or contact WPCarePoint directly.
        </p>
        <div className="pt-2 flex flex-wrap justify-center gap-3">
          <Button
            href="/portfolio/"
            onClick={(e: MouseEvent<HTMLAnchorElement>) => handleLink(e, '/portfolio/')}
            variant="primary"
            size="md"
          >
            Back to Portfolio
          </Button>
          <Button
            href="/services/"
            onClick={(e: MouseEvent<HTMLAnchorElement>) => handleLink(e, '/services/')}
            variant="secondary"
            size="md"
          >
            Explore Services
          </Button>
        </div>
      </section>
    );
  }

  const standardGallery = project.gallery.filter((g) => !g.kind || g.kind === 'standard');
  const beforeImg = project.gallery.find((g) => g.kind === 'before');
  const afterImg = project.gallery.find((g) => g.kind === 'after');
  const hasGenuineComparison = Boolean(beforeImg && afterImg);

  const activeSlide = standardGallery[galleryIndex];

  return (
    <article className="bg-white">
      {/* Header & Overview */}
      <section className="bg-[#f7f9fa] border-b border-[#dde6eb] pt-24 pb-12 sm:pt-28 lg:pt-32 lg:pb-16">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-6">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs text-[#57626c]">
            <a href="/" onClick={(e) => { e.preventDefault(); onNavigateHome(); }} className="hover:text-[#00749c]">
              Home
            </a>
            <span aria-hidden="true">/</span>
            <a href="/portfolio/" onClick={(e) => handleLink(e, '/portfolio/')} className="hover:text-[#00749c]">
              Portfolio
            </a>
            <span aria-hidden="true">/</span>
            <span className="font-semibold text-[#003b4f]" aria-current="page">
              {project.title}
            </span>
          </nav>

          <div className="space-y-4">
            <p className="text-xs font-mono font-semibold uppercase tracking-[0.14em] text-[#00749c]">
              {project.category}
              {project.clientIndustry ? ` · ${project.clientIndustry}` : ''}
            </p>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-[-0.03em] text-[#003b4f] leading-[1.12]">
              {project.title}
            </h1>
            <p className="text-base sm:text-lg text-[#57626c] leading-relaxed max-w-3xl">
              {project.summary}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-[#dde6eb]">
            <div>
              <p className="text-[11px] font-mono uppercase tracking-wider text-[#57626c]">
                Attribution
              </p>
              <p className="mt-1 text-sm font-semibold text-[#003b4f]">
                {PORTFOLIO_ATTRIBUTION_LABELS[project.attributionType]}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-mono uppercase tracking-wider text-[#57626c]">
                Source
              </p>
              <p className="mt-1 text-sm font-semibold text-[#003b4f]">
                {PORTFOLIO_SOURCE_LABELS[project.sourceType]}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-mono uppercase tracking-wider text-[#57626c]">
                Verified Project Link
              </p>
              {project.externalUrl && isSafeHttpUrl(project.externalUrl) ? (
                <a
                  href={project.externalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1 inline-flex items-center gap-1 text-sm font-semibold text-[#00749c] hover:text-[#003b4f]"
                >
                  <span>Visit Live Website</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              ) : (
                <p className="mt-1 text-sm text-[#57626c]">Not publicly linked</p>
              )}
            </div>
          </div>

          <figure className="overflow-hidden rounded-2xl border border-[#d6e2e8] bg-[#eef3f6] aspect-[16/9]">
            <img
              src={project.featuredImageUrl}
              alt={project.featuredImageAlt}
              width={1280}
              height={720}
              decoding="async"
              className="h-full w-full object-cover"
            />
          </figure>
        </div>
      </section>

      {/* Narrative Body */}
      <section className="py-14 sm:py-16 lg:py-20 max-w-5xl mx-auto px-4 sm:px-6 space-y-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-8 space-y-9">
            <div className="space-y-3">
              <h2 className="text-2xl font-semibold text-[#003b4f]">Project Overview</h2>
              <p className="text-sm sm:text-base text-[#2e2e2e] leading-relaxed whitespace-pre-line">
                {project.overview}
              </p>
            </div>

            {project.background && (
              <div className="space-y-3">
                <h2 className="text-2xl font-semibold text-[#003b4f]">Project Background</h2>
                <p className="text-sm sm:text-base text-[#2e2e2e] leading-relaxed whitespace-pre-line">
                  {project.background}
                </p>
              </div>
            )}

            {project.requirements.length > 0 && (
              <div className="space-y-3">
                <h2 className="text-2xl font-semibold text-[#003b4f]">Requirements</h2>
                <ul className="space-y-2">
                  {project.requirements.map((req) => (
                    <li key={req} className="flex items-start gap-2.5 text-sm sm:text-base text-[#2e2e2e]">
                      <Check className="h-4 w-4 text-[#00749c] shrink-0 mt-1" aria-hidden="true" />
                      <span>{req}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {project.challenges && (
              <div className="space-y-3">
                <h2 className="text-2xl font-semibold text-[#003b4f]">Technical Challenges</h2>
                <p className="text-sm sm:text-base text-[#2e2e2e] leading-relaxed whitespace-pre-line">
                  {project.challenges}
                </p>
              </div>
            )}

            <div className="space-y-3">
              <h2 className="text-2xl font-semibold text-[#003b4f]">Implemented Solution</h2>
              <p className="text-sm sm:text-base text-[#2e2e2e] leading-relaxed whitespace-pre-line">
                {project.solution}
              </p>
            </div>

            {project.deliveredFunctionality.length > 0 && (
              <div className="space-y-3">
                <h2 className="text-2xl font-semibold text-[#003b4f]">Delivered Functionality</h2>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {project.deliveredFunctionality.map((feat) => (
                    <li
                      key={feat}
                      className="rounded-xl border border-[#e3edf2] bg-[#f7f9fa] px-4 py-3 text-sm text-[#003b4f] flex items-start gap-2"
                    >
                      <Check className="h-4 w-4 text-[#00749c] shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="space-y-3">
              <h2 className="text-2xl font-semibold text-[#003b4f]">
                {project.verifiedOutcomes.length > 0
                  ? 'Verified Outcomes'
                  : 'Delivery Summary'}
              </h2>
              {project.verifiedOutcomes.length > 0 ? (
                <ul className="space-y-2">
                  {project.verifiedOutcomes.map((outcome) => (
                    <li key={outcome} className="flex items-start gap-2.5 text-sm sm:text-base text-[#2e2e2e]">
                      <Check className="h-4 w-4 text-[#0d653b] shrink-0 mt-1" aria-hidden="true" />
                      <span>{outcome}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm sm:text-base text-[#57626c] leading-relaxed">
                  Quantitative post-launch performance or revenue metrics are not recorded for this case study; the summary above documents the verified implementation and functionality delivered.
                </p>
              )}
            </div>
          </div>

          <aside className="lg:col-span-4 space-y-6">
            {project.technologies.length > 0 && (
              <div className="rounded-2xl border border-[#dde6eb] bg-[#f7f9fa] p-5 space-y-3">
                <h2 className="text-sm font-mono font-semibold uppercase tracking-wider text-[#00749c]">
                  Verified Technology Stack
                </h2>
                <ul className="flex flex-wrap gap-2">
                  {project.technologies.map((tech) => (
                    <li
                      key={tech}
                      className="rounded-lg border border-[#d6e2e8] bg-white px-3 py-1.5 text-xs font-semibold text-[#003b4f]"
                    >
                      {tech}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {project.relatedServiceRoutes.length > 0 && (
              <div className="rounded-2xl border border-[#dde6eb] bg-[#f7f9fa] p-5 space-y-3">
                <h2 className="text-sm font-mono font-semibold uppercase tracking-wider text-[#00749c]">
                  Related Services
                </h2>
                <ul className="space-y-2">
                  {project.relatedServiceRoutes.map((route) => (
                    <li key={route}>
                      <a
                        href={route}
                        onClick={(e) => handleLink(e, route)}
                        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#003b4f] hover:text-[#00749c] transition-colors"
                      >
                        <ArrowRight className="h-3.5 w-3.5 text-[#00749c]" aria-hidden="true" />
                        <span>{SERVICE_LABEL_BY_ROUTE[route] || route}</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="rounded-2xl border border-[#00749c]/30 bg-[#003b4f] p-5 text-white space-y-3">
              <h2 className="text-base font-semibold">Planning a similar build?</h2>
              <p className="text-xs sm:text-sm text-white/80 leading-relaxed">
                Share your goals and preferred platform for candid written scoping.
              </p>
              <Button
                href="/book-appointment/?track=project-scoping"
                onClick={(e: MouseEvent<HTMLAnchorElement>) =>
                  handleLink(e, '/book-appointment/?track=project-scoping')
                }
                variant="primary"
                size="sm"
                className="w-full gap-2"
              >
                <CalendarCheck className="h-4 w-4" aria-hidden="true" />
                <span>Book a Consultation</span>
              </Button>
            </div>
          </aside>
        </div>

        {/* Genuine Before / After Comparison (only when BOTH approved images exist) */}
        {hasGenuineComparison && beforeImg && afterImg && (
          <div className="space-y-4 border-t border-[#dde6eb] pt-10">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-2xl font-semibold text-[#003b4f]">
                Approved Before &amp; After Comparison
              </h2>
              <div className="inline-flex rounded-xl border border-[#d6e2e8] bg-[#f7f9fa] p-1">
                <button
                  type="button"
                  aria-pressed={compareMode === 'before'}
                  onClick={() => setCompareMode('before')}
                  className={`min-h-[36px] rounded-lg px-4 text-xs font-semibold cursor-pointer ${
                    compareMode === 'before' ? 'bg-[#003b4f] text-white' : 'text-[#003b4f]'
                  }`}
                >
                  Before
                </button>
                <button
                  type="button"
                  aria-pressed={compareMode === 'after'}
                  onClick={() => setCompareMode('after')}
                  className={`min-h-[36px] rounded-lg px-4 text-xs font-semibold cursor-pointer ${
                    compareMode === 'after' ? 'bg-[#003b4f] text-white' : 'text-[#003b4f]'
                  }`}
                >
                  After
                </button>
              </div>
            </div>
            <figure className="overflow-hidden rounded-2xl border border-[#d6e2e8] bg-[#eef3f6]">
              <img
                src={compareMode === 'before' ? beforeImg.url : afterImg.url}
                alt={compareMode === 'before' ? beforeImg.alt : afterImg.alt}
                loading="lazy"
                className="w-full aspect-[16/9] object-cover"
              />
              {(compareMode === 'before' ? beforeImg.caption : afterImg.caption) && (
                <figcaption className="px-4 py-2.5 text-xs text-[#57626c] bg-[#f7f9fa] border-t border-[#e3edf2]">
                  {compareMode === 'before' ? beforeImg.caption : afterImg.caption}
                </figcaption>
              )}
            </figure>
          </div>
        )}

        {/* Accessible Standard Gallery */}
        {standardGallery.length > 0 && activeSlide && (
          <div className="space-y-4 border-t border-[#dde6eb] pt-10">
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-2xl font-semibold text-[#003b4f]">Project Gallery</h2>
              {standardGallery.length > 1 && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label="Previous screenshot"
                    onClick={() =>
                      setGalleryIndex(
                        (prev) => (prev - 1 + standardGallery.length) % standardGallery.length
                      )
                    }
                    className="h-10 w-10 rounded-xl border border-[#d6e2e8] flex items-center justify-center text-[#003b4f] hover:border-[#00749c] cursor-pointer"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <span className="text-xs font-mono text-[#57626c]">
                    {galleryIndex + 1} / {standardGallery.length}
                  </span>
                  <button
                    type="button"
                    aria-label="Next screenshot"
                    onClick={() =>
                      setGalleryIndex((prev) => (prev + 1) % standardGallery.length)
                    }
                    className="h-10 w-10 rounded-xl border border-[#d6e2e8] flex items-center justify-center text-[#003b4f] hover:border-[#00749c] cursor-pointer"
                  >
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>
            <figure className="overflow-hidden rounded-2xl border border-[#d6e2e8] bg-[#eef3f6]">
              <img
                src={activeSlide.url}
                alt={activeSlide.alt}
                loading="lazy"
                className="w-full aspect-[16/9] object-cover"
              />
              {activeSlide.caption && (
                <figcaption className="px-4 py-2.5 text-xs text-[#57626c] bg-[#f7f9fa] border-t border-[#e3edf2]">
                  {activeSlide.caption}
                </figcaption>
              )}
            </figure>
          </div>
        )}

        {/* Related Projects */}
        {relatedProjects.length > 0 && (
          <div className="space-y-6 border-t border-[#dde6eb] pt-10">
            <h2 className="text-2xl font-semibold text-[#003b4f]">Related Projects</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {relatedProjects.map((rel) => (
                <a
                  key={rel.slug}
                  href={`/portfolio/${rel.slug}/`}
                  onClick={(e) => handleLink(e, `/portfolio/${rel.slug}/`)}
                  className="group rounded-2xl border border-[#d6e2e8] hover:border-[#00749c] overflow-hidden bg-white transition-colors"
                >
                  <div className="aspect-[16/10] bg-[#eef3f6] overflow-hidden">
                    <img
                      src={rel.featuredImageUrl}
                      alt={rel.featuredImageAlt}
                      loading="lazy"
                      className="h-full w-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                    />
                  </div>
                  <div className="p-4 space-y-1.5">
                    <p className="text-[11px] font-mono uppercase tracking-wider text-[#00749c]">
                      {rel.category}
                    </p>
                    <h3 className="text-sm font-semibold text-[#003b4f]">{rel.title}</h3>
                  </div>
                </a>
              ))}
            </div>
          </div>
        )}

        <div className="pt-4">
          <a
            href="/portfolio/"
            onClick={(e) => handleLink(e, '/portfolio/')}
            className="inline-flex min-h-[44px] items-center gap-2 text-sm font-semibold text-[#00749c] hover:text-[#003b4f]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>View All Projects</span>
          </a>
        </div>
      </section>

      <CtaSection
        id="case-study-cta"
        eyebrow="Next Step"
        headline="Discuss Your Website or Software Project"
        description="Get direct written feedback or book a consultation slot to scope your requirements."
        mailtoSubject={`Enquiry inspired by ${project.title}`}
        primaryButtonLabel="Book a Consultation"
        contactRouteHref="/contact/"
        contactRouteLabel="Visit Contact Page"
        onNavigatePath={onNavigatePath}
      />
    </article>
  );
}
