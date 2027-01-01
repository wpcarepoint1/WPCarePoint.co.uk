import { useEffect, useMemo, useState, type MouseEvent } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  CalendarCheck,
  Check,
  ChevronLeft,
  ChevronRight,
  Maximize2,
} from 'lucide-react';
import { BRAND_INFO } from '../../data/homepageData';
import {
  fetchPublicPortfolioCaseStudy,
  fetchPublicPortfolioProjects,
} from '../../lib/portfolioClient';
import {
  isSafeHttpUrl,
  PORTFOLIO_ATTRIBUTION_LABELS,
  PORTFOLIO_SERVICE_LABEL_BY_ROUTE,
  PORTFOLIO_SOURCE_LABELS,
  type PublicPortfolioCaseStudy,
} from '../../lib/portfolioTypes';
import { applyRouteSeo } from '../../utils/routeSeo';
import { Button } from '../ui/Button';
import { CtaSection } from '../ui/CtaSection';
import {
  PortfolioLightboxModal,
  type PortfolioLightboxSlide,
} from './PortfolioLightboxModal';
import { PortfolioProjectCard } from './PortfolioProjectCard';

interface PortfolioCaseStudyArticleProps {
  project: PublicPortfolioCaseStudy;
  relatedProjects?: PublicPortfolioCaseStudy[];
  onNavigateHome?: (hash?: string) => void;
  onNavigatePath?: (path: string) => void;
  isDraftPreview?: boolean;
}

export function PortfolioCaseStudyArticle({
  project,
  relatedProjects = [],
  onNavigateHome,
  onNavigatePath,
  isDraftPreview = false,
}: PortfolioCaseStudyArticleProps) {
  const [galleryIndex, setGalleryIndex] = useState(0);
  const [compareMode, setCompareMode] = useState<'after' | 'before'>('after');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const handleLink = (e: MouseEvent<HTMLAnchorElement>, path: string) => {
    if (!onNavigatePath) return;
    e.preventDefault();
    onNavigatePath(path);
  };

  const standardGallery = useMemo(
    () => (project.gallery || []).filter((g) => !g.kind || g.kind === 'standard'),
    [project.gallery]
  );
  const beforeImg = (project.gallery || []).find((g) => g.kind === 'before');
  const afterImg = (project.gallery || []).find((g) => g.kind === 'after');
  const hasGenuineComparison = Boolean(beforeImg && afterImg);

  const safeGalleryIndex =
    standardGallery.length > 0 ? Math.min(galleryIndex, standardGallery.length - 1) : 0;
  const activeSlide = standardGallery[safeGalleryIndex];

  const lightboxSlides = useMemo<PortfolioLightboxSlide[]>(() => {
    const items: PortfolioLightboxSlide[] = [];
    if (project.featuredImageUrl) {
      items.push({
        url: project.featuredImageUrl,
        alt: project.featuredImageAlt || project.title,
        caption: project.featuredImageAlt || undefined,
      });
    }
    for (const slide of project.gallery || []) {
      if (slide.url) {
        items.push({
          url: slide.url,
          alt: slide.alt || project.title,
          caption: slide.caption || slide.alt || undefined,
        });
      }
    }
    return items;
  }, [project.featuredImageUrl, project.featuredImageAlt, project.gallery, project.title]);

  const openSlideInLightbox = (url: string) => {
    const idx = lightboxSlides.findIndex((s) => s.url === url);
    setLightboxIndex(idx >= 0 ? idx : 0);
  };

  const safeExternalUrl =
    project.externalUrl && isSafeHttpUrl(project.externalUrl) ? project.externalUrl : '';

  const enquiryHref = `/book-appointment/?mode=enquiry&source=${encodeURIComponent(
    `/portfolio/${project.slug}/`
  )}${project.technologies?.[0] ? `&technology=${encodeURIComponent(project.technologies[0])}` : ''}`;

  return (
    <article className="bg-white">
      {isDraftPreview && (
        <div
          role="status"
          className="bg-[#fef6e4] border-b border-[#f6dc9c] px-4 py-2.5 text-center text-xs font-semibold text-[#704400]"
        >
          Authenticated Administrator Preview — This view shows the exact public layout using sanitised fields. Unpublished drafts remain private.
        </div>
      )}

      {/* 1. Project Hero & Overview + 2. Category & Verified Platform */}
      <section className="bg-[#f7f9fa] border-b border-[#dde6eb] pt-20 pb-12 sm:pt-24 lg:pt-28 lg:pb-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs text-[#57626c]">
            <a
              href="/"
              onClick={(e) => {
                if (onNavigateHome) {
                  e.preventDefault();
                  onNavigateHome();
                } else {
                  handleLink(e, '/');
                }
              }}
              className="hover:text-[#00749c] transition-colors"
            >
              Home
            </a>
            <span aria-hidden="true">/</span>
            <a
              href="/portfolio/"
              onClick={(e) => handleLink(e, '/portfolio/')}
              className="hover:text-[#00749c] transition-colors"
            >
              Portfolio
            </a>
            <span aria-hidden="true">/</span>
            <span className="font-semibold text-[#003b4f]" aria-current="page">
              {project.title}
            </span>
          </nav>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
            <div className="lg:col-span-8 space-y-4">
              <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#57626c]">
                <span className="font-semibold text-[#00749c]">{project.category}</span>
                {project.clientIndustry && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{project.clientIndustry}</span>
                  </>
                )}
                {project.isAnonymousTitle && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>Anonymised case study</span>
                  </>
                )}
              </p>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-[-0.03em] text-[#003b4f] leading-[1.1] text-balance">
                {project.title}
              </h1>
              {project.summary && (
                <p className="text-base sm:text-lg text-[#57626c] leading-relaxed max-w-3xl">
                  {project.summary}
                </p>
              )}
            </div>

            <div className="lg:col-span-4 flex flex-wrap lg:justify-end gap-3">
              <Button
                href={enquiryHref}
                onClick={(e: MouseEvent<HTMLAnchorElement>) => handleLink(e, enquiryHref)}
                variant="primary"
                size="md"
                className="gap-2"
              >
                <CalendarCheck className="h-4 w-4" aria-hidden="true" />
                <span>Discuss Similar Work</span>
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-5 border-t border-[#dde6eb] text-sm">
            <div>
              <p className="text-xs text-[#57626c]">Attribution</p>
              <p className="mt-1 font-semibold text-[#003b4f]">
                {PORTFOLIO_ATTRIBUTION_LABELS[project.attributionType]}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#57626c]">Source</p>
              <p className="mt-1 font-semibold text-[#003b4f]">
                {PORTFOLIO_SOURCE_LABELS[project.sourceType]}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#57626c]">Project Link</p>
              {safeExternalUrl ? (
                <a
                  href={safeExternalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1 inline-flex items-center gap-1 font-semibold text-[#00749c] hover:text-[#003b4f]"
                >
                  <span>Visit Live Website</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              ) : (
                <p className="mt-1 text-[#57626c]">Not publicly linked</p>
              )}
            </div>
          </div>

          {/* Full-width Hero Screenshot */}
          {project.featuredImageUrl && (
            <figure className="relative group overflow-hidden rounded-3xl border border-[#d6e2e8] bg-[#eef3f6]">
              <button
                type="button"
                onClick={() => openSlideInLightbox(project.featuredImageUrl)}
                aria-label="Open full-size project screenshot"
                className="block w-full aspect-[16/9] cursor-zoom-in focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#00749c]"
              >
                <img
                  src={project.featuredImageUrl}
                  alt={project.featuredImageAlt}
                  width={1280}
                  height={720}
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.01] motion-reduce:transition-none"
                />
                <span
                  aria-hidden="true"
                  className="absolute right-4 bottom-4 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#001d28]/75 text-white opacity-90 transition-opacity group-hover:opacity-100"
                >
                  <Maximize2 className="h-4 w-4" />
                </span>
              </button>
            </figure>
          )}
        </div>
      </section>

      {/* Flexible Narrative Body (omits empty optional sections cleanly) */}
      <section className="py-14 sm:py-16 lg:py-20 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12">
          <div className="lg:col-span-8 space-y-10">
            {project.overview && (
              <section className="space-y-3">
                <h2 className="text-2xl font-semibold text-[#003b4f] tracking-tight">
                  Project overview
                </h2>
                <p className="text-sm sm:text-base text-[#2e2e2e] leading-relaxed whitespace-pre-line">
                  {project.overview}
                </p>
              </section>
            )}

            {/* 3. Industry & Project Context */}
            {project.background && (
              <section className="space-y-3 border-t border-[#eef3f6] pt-8">
                <h2 className="text-2xl font-semibold text-[#003b4f] tracking-tight">
                  Industry &amp; project context
                </h2>
                <p className="text-sm sm:text-base text-[#2e2e2e] leading-relaxed whitespace-pre-line">
                  {project.background}
                </p>
              </section>
            )}

            {/* 4. Client Requirements */}
            {project.requirements?.length > 0 && (
              <section className="space-y-4 border-t border-[#eef3f6] pt-8">
                <h2 className="text-2xl font-semibold text-[#003b4f] tracking-tight">
                  Client requirements
                </h2>
                <ul className="space-y-2.5">
                  {project.requirements.map((req) => (
                    <li
                      key={req}
                      className="flex items-start gap-2.5 text-sm sm:text-base text-[#2e2e2e]"
                    >
                      <Check className="h-4 w-4 text-[#00749c] shrink-0 mt-1" aria-hidden="true" />
                      <span>{req}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {/* 5. Technical Challenges */}
            {project.challenges && (
              <section className="space-y-3 border-t border-[#eef3f6] pt-8">
                <h2 className="text-2xl font-semibold text-[#003b4f] tracking-tight">
                  Technical challenges
                </h2>
                <p className="text-sm sm:text-base text-[#2e2e2e] leading-relaxed whitespace-pre-line">
                  {project.challenges}
                </p>
              </section>
            )}

            {/* 6. Implemented Solution */}
            {project.solution && (
              <section className="space-y-3 border-t border-[#eef3f6] pt-8">
                <h2 className="text-2xl font-semibold text-[#003b4f] tracking-tight">
                  Implemented solution
                </h2>
                <p className="text-sm sm:text-base text-[#2e2e2e] leading-relaxed whitespace-pre-line">
                  {project.solution}
                </p>
              </section>
            )}

            {/* 7. Key Functionality */}
            {project.deliveredFunctionality?.length > 0 && (
              <section className="space-y-4 border-t border-[#eef3f6] pt-8">
                <h2 className="text-2xl font-semibold text-[#003b4f] tracking-tight">
                  Key functionality
                </h2>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {project.deliveredFunctionality.map((feat) => (
                    <li
                      key={feat}
                      className="rounded-xl border border-[#e3edf2] bg-[#f7f9fa] px-4 py-3 text-sm text-[#003b4f] flex items-start gap-2.5"
                    >
                      <Check className="h-4 w-4 text-[#00749c] shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {/* 9. Verified Outcomes (only rendered when actually recorded) */}
            {project.verifiedOutcomes?.length > 0 && (
              <section className="space-y-4 border-t border-[#eef3f6] pt-8">
                <h2 className="text-2xl font-semibold text-[#003b4f] tracking-tight">
                  Verified project outcomes
                </h2>
                <ul className="space-y-2.5">
                  {project.verifiedOutcomes.map((outcome) => (
                    <li
                      key={outcome}
                      className="flex items-start gap-2.5 text-sm sm:text-base text-[#2e2e2e]"
                    >
                      <Check className="h-4 w-4 text-[#0d653b] shrink-0 mt-1" aria-hidden="true" />
                      <span>{outcome}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>

          {/* Sticky Sidebar: Verified Platform, Related Services, Contextual CTA */}
          <aside className="lg:col-span-4 space-y-6 lg:sticky lg:top-24 lg:self-start">
            {project.technologies?.length > 0 && (
              <div className="rounded-2xl border border-[#dde6eb] bg-[#f7f9fa] p-6 space-y-3">
                <h2 className="text-xs font-semibold text-[#00749c]">
                  Verified platform &amp; stack
                </h2>
                <p className="text-sm font-mono text-[#003b4f] leading-relaxed">
                  {project.technologies.join(' · ')}
                </p>
              </div>
            )}

            {/* 10. Related Services */}
            {project.relatedServiceRoutes?.length > 0 && (
              <div className="rounded-2xl border border-[#dde6eb] bg-[#f7f9fa] p-6 space-y-3">
                <h2 className="text-xs font-semibold text-[#00749c]">
                  Related services
                </h2>
                <ul className="space-y-2.5">
                  {project.relatedServiceRoutes.map((route) => (
                    <li key={route}>
                      <a
                        href={route}
                        onClick={(e) => handleLink(e, route)}
                        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#003b4f] hover:text-[#00749c] transition-colors"
                      >
                        <ArrowRight className="h-3.5 w-3.5 text-[#00749c] shrink-0" aria-hidden="true" />
                        <span>{PORTFOLIO_SERVICE_LABEL_BY_ROUTE[route] || route}</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="rounded-2xl bg-[#003b4f] p-6 text-white space-y-3.5">
              <h2 className="text-base font-semibold">Planning a similar project?</h2>
              <p className="text-xs sm:text-sm text-white/80 leading-relaxed">
                Share your goals and preferred platform for honest written scoping or a UK consultation call.
              </p>
              <Button
                href={enquiryHref}
                onClick={(e: MouseEvent<HTMLAnchorElement>) => handleLink(e, enquiryHref)}
                variant="primary"
                size="sm"
                className="w-full gap-2"
              >
                <CalendarCheck className="h-4 w-4" aria-hidden="true" />
                <span>Start Project Brief</span>
              </Button>
            </div>
          </aside>
        </div>

        {/* Authentic Before / After Comparison (only when BOTH approved images exist) */}
        {hasGenuineComparison && beforeImg && afterImg && (
          <section className="space-y-4 border-t border-[#dde6eb] pt-12">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-2xl font-semibold text-[#003b4f]">
                Before &amp; after comparison
              </h2>
              <div className="inline-flex rounded-xl border border-[#d6e2e8] bg-[#f7f9fa] p-1">
                <button
                  type="button"
                  aria-pressed={compareMode === 'before'}
                  onClick={() => setCompareMode('before')}
                  className={`min-h-[38px] rounded-lg px-4 text-xs font-semibold cursor-pointer transition-colors ${
                    compareMode === 'before' ? 'bg-[#003b4f] text-white' : 'text-[#003b4f]'
                  }`}
                >
                  Before
                </button>
                <button
                  type="button"
                  aria-pressed={compareMode === 'after'}
                  onClick={() => setCompareMode('after')}
                  className={`min-h-[38px] rounded-lg px-4 text-xs font-semibold cursor-pointer transition-colors ${
                    compareMode === 'after' ? 'bg-[#003b4f] text-white' : 'text-[#003b4f]'
                  }`}
                >
                  After
                </button>
              </div>
            </div>
            <figure className="overflow-hidden rounded-3xl border border-[#d6e2e8] bg-[#eef3f6]">
              <button
                type="button"
                onClick={() =>
                  openSlideInLightbox(compareMode === 'before' ? beforeImg.url : afterImg.url)
                }
                aria-label="Inspect comparison image full screen"
                className="block w-full cursor-zoom-in"
              >
                <img
                  src={compareMode === 'before' ? beforeImg.url : afterImg.url}
                  alt={compareMode === 'before' ? beforeImg.alt : afterImg.alt}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="w-full aspect-[16/9] object-cover"
                />
              </button>
              {(compareMode === 'before' ? beforeImg.caption : afterImg.caption) && (
                <figcaption className="px-5 py-3 text-xs text-[#57626c] bg-[#f7f9fa] border-t border-[#e3edf2]">
                  {compareMode === 'before' ? beforeImg.caption : afterImg.caption}
                </figcaption>
              )}
            </figure>
          </section>
        )}

        {/* 8. Approved Project Screenshots Gallery + Lightbox */}
        {standardGallery.length > 0 && activeSlide && (
          <section className="space-y-5 border-t border-[#dde6eb] pt-12">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h2 className="text-2xl font-semibold text-[#003b4f]">
                Approved project screenshots
              </h2>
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
                    className="h-10 w-10 rounded-xl border border-[#d6e2e8] flex items-center justify-center text-[#003b4f] hover:border-[#00749c] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <span className="text-xs font-mono text-[#57626c] tabular-nums">
                    {safeGalleryIndex + 1} / {standardGallery.length}
                  </span>
                  <button
                    type="button"
                    aria-label="Next screenshot"
                    onClick={() =>
                      setGalleryIndex((prev) => (prev + 1) % standardGallery.length)
                    }
                    className="h-10 w-10 rounded-xl border border-[#d6e2e8] flex items-center justify-center text-[#003b4f] hover:border-[#00749c] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]"
                  >
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>

            <figure className="relative group overflow-hidden rounded-3xl border border-[#d6e2e8] bg-[#eef3f6]">
              <button
                type="button"
                onClick={() => openSlideInLightbox(activeSlide.url)}
                aria-label="View screenshot full screen"
                className="block w-full cursor-zoom-in focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#00749c]"
              >
                <img
                  src={activeSlide.url}
                  alt={activeSlide.alt}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="w-full aspect-[16/9] object-cover"
                />
                <span
                  aria-hidden="true"
                  className="absolute right-4 bottom-12 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#001d28]/75 text-white opacity-90 group-hover:opacity-100"
                >
                  <Maximize2 className="h-4 w-4" />
                </span>
              </button>
              {activeSlide.caption && (
                <figcaption className="px-5 py-3 text-xs text-[#57626c] bg-[#f7f9fa] border-t border-[#e3edf2]">
                  {activeSlide.caption}
                </figcaption>
              )}
            </figure>

            {standardGallery.length > 1 && (
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
                {standardGallery.map((thumb, idx) => (
                  <button
                    key={`${thumb.url}-${idx}`}
                    type="button"
                    aria-label={`Show screenshot ${idx + 1}`}
                    aria-current={idx === safeGalleryIndex}
                    onClick={() => setGalleryIndex(idx)}
                    className={`overflow-hidden rounded-xl border aspect-[16/10] cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] ${
                      idx === safeGalleryIndex
                        ? 'border-[#00749c] ring-1 ring-[#00749c]'
                        : 'border-[#dde6eb] opacity-75 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={thumb.url}
                      alt={thumb.alt}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </section>
        )}

        {/* 11. Related Projects */}
        {relatedProjects.length > 0 && (
          <section className="space-y-6 border-t border-[#dde6eb] pt-12">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <h2 className="text-2xl font-semibold text-[#003b4f]">Related projects</h2>
              <a
                href="/portfolio/"
                onClick={(e) => handleLink(e, '/portfolio/')}
                className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-semibold text-[#00749c] hover:text-[#003b4f]"
              >
                <span>Browse all work</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {relatedProjects.map((rel) => (
                <PortfolioProjectCard
                  key={rel.slug}
                  project={rel}
                  variant="compact"
                  onNavigatePath={onNavigatePath}
                  showAttribution={false}
                />
              ))}
            </div>
          </section>
        )}

        <div className="pt-2">
          <a
            href="/portfolio/"
            onClick={(e) => handleLink(e, '/portfolio/')}
            className="inline-flex min-h-[44px] items-center gap-2 text-sm font-semibold text-[#00749c] hover:text-[#003b4f]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to Portfolio</span>
          </a>
        </div>
      </section>

      {/* 12. Consultation CTA */}
      {!isDraftPreview && (
        <CtaSection
          id="case-study-cta"
          eyebrow="Next Step"
          headline="Discuss Your Website or Software Project"
          description="Get candid written scoping feedback or book a UK consultation slot to talk through your goals."
          mailtoSubject={`Enquiry inspired by ${project.title}`}
          primaryButtonLabel="Book a Consultation"
          contactRouteHref="/contact/"
          contactRouteLabel="Visit Contact Page"
          onNavigatePath={onNavigatePath}
        />
      )}

      {lightboxIndex !== null && (
        <PortfolioLightboxModal
          slides={lightboxSlides}
          activeIndex={lightboxIndex}
          onChangeIndex={setLightboxIndex}
          onClose={() => setLightboxIndex(null)}
          projectTitle={project.title}
        />
      )}
    </article>
  );
}

interface PortfolioCaseStudyViewProps {
  slug: string;
  onNavigateHome: (hash?: string) => void;
  onNavigatePath: (path: string) => void;
}

export function PortfolioCaseStudyView({
  slug,
  onNavigateHome,
  onNavigatePath,
}: PortfolioCaseStudyViewProps) {
  const [project, setProject] = useState<PublicPortfolioCaseStudy | null>(null);
  const [relatedProjects, setRelatedProjects] = useState<PublicPortfolioCaseStudy[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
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
      imageUrlOverride: project.featuredImageUrl || undefined,
      imageAltOverride: project.featuredImageAlt || undefined,
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'CreativeWork',
            name: project.title,
            description: project.summary,
            url: canonicalUrl,
            ...(project.featuredImageUrl ? { image: project.featuredImageUrl } : {}),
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
              {
                '@type': 'ListItem',
                position: 2,
                name: 'Portfolio',
                item: 'https://wpcarepoint.co.uk/portfolio/',
              },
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
        <p className="text-xs font-medium tracking-[0.06em] text-[#00749c]">
          Portfolio Case Study
        </p>
        <h1 className="text-3xl font-semibold text-[#003b4f]">
          This project is not currently published.
        </h1>
        <p className="text-sm sm:text-base text-[#57626c]">
          Unverified, draft, or archived projects remain private. Explore published work or contact WPCarePoint directly for relevant examples.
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

  return (
    <PortfolioCaseStudyArticle
      project={project}
      relatedProjects={relatedProjects}
      onNavigateHome={onNavigateHome}
      onNavigatePath={onNavigatePath}
    />
  );
}
