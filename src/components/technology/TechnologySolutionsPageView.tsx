import { useEffect, useState, type CSSProperties } from 'react';
import {
  ArrowRight,
  Blocks,
  Briefcase,
  CalendarCheck,
  Code2,
  Database,
  Globe,
  Layers,
  PlugZap,
  Server,
  ShieldCheck,
  Workflow,
} from 'lucide-react';
import {
  PORTFOLIO_SERVICE_CATEGORIES,
  STACK_FIT_GUIDE,
  TECHNOLOGY_DIRECTORY_GROUPS,
  TECHNOLOGY_SELECTION_FACTORS,
  TECHNOLOGY_SOLUTIONS_PAGE_DATA,
  type PortfolioCategoryId,
  type TechnologyDirectoryGroupId,
} from '../../data/technologySolutionsData';
import { BRAND_INFO } from '../../data/homepageData';
import { getImageAssetByUrl, buildImageObjectJsonLd } from '../../data/imageSeoData';
import { applyRouteSeo } from '../../utils/routeSeo';
import { prefetchRoute } from '../../routeLoader';
import { buildAvifSrcSet, buildWebpSrcSet } from '../../utils/responsiveImage';
import { FadeInUpOnScroll, StaggerItem } from '../MotionPrimitives';
import { BorderBeam } from '../ui/BorderBeam';
import { Button } from '../ui/Button';
import { CtaSection } from '../ui/CtaSection';
import { FaqAccordion } from '../ui/FaqAccordion';
import { InteractiveTiltFrame } from '../ui/InteractiveTiltFrame';
import { SectionHeading } from '../ui/SectionHeading';
import { SpotlightCard } from '../ui/SpotlightCard';

interface TechnologySolutionsPageViewProps {
  onNavigateHome: (hash?: string) => void;
  onNavigatePath: (path: string) => void;
}

function getTechGroupIcon(id: TechnologyDirectoryGroupId) {
  switch (id) {
    case 'cms-platforms':
      return Globe;
    case 'frontend':
      return Code2;
    case 'backend':
      return Server;
    case 'full-stack':
      return Layers;
    case 'databases':
      return Database;
    case 'integrations':
      return PlugZap;
  }
}

function getPortfolioCategoryIcon(id: PortfolioCategoryId) {
  switch (id) {
    case 'websites':
      return Globe;
    case 'ecommerce':
      return Blocks;
    case 'cms-platforms':
      return Layers;
    case 'custom-software':
      return Code2;
    case 'ai-automation':
      return Workflow;
    case 'booking-systems':
      return CalendarCheck;
    case 'security-care':
      return ShieldCheck;
    case 'industries':
      return Briefcase;
  }
}

export function TechnologySolutionsPageView({
  onNavigateHome,
  onNavigatePath,
}: TechnologySolutionsPageViewProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const [activeCategoryFilter, setActiveCategoryFilter] = useState<'all' | PortfolioCategoryId>('all');
  const heroAsset = getImageAssetByUrl(TECHNOLOGY_SOLUTIONS_PAGE_DATA.heroImageUrl);

  const visiblePortfolioCategories =
    activeCategoryFilter === 'all'
      ? PORTFOLIO_SERVICE_CATEGORIES
      : PORTFOLIO_SERVICE_CATEGORIES.filter((cat) => cat.id === activeCategoryFilter);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
    const activeHash = window.location.hash.replace(/^#/, '');
    if (activeHash) {
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => {
          document
            .getElementById(activeHash)
            ?.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth' });
        });
      });
    } else {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }

    applyRouteSeo({
      title: TECHNOLOGY_SOLUTIONS_PAGE_DATA.metaTitle,
      description: TECHNOLOGY_SOLUTIONS_PAGE_DATA.metaDescription,
      canonicalUrl: TECHNOLOGY_SOLUTIONS_PAGE_DATA.canonicalUrl,
      image: heroAsset,
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'CollectionPage',
            name: TECHNOLOGY_SOLUTIONS_PAGE_DATA.metaTitle,
            url: TECHNOLOGY_SOLUTIONS_PAGE_DATA.canonicalUrl,
            description: TECHNOLOGY_SOLUTIONS_PAGE_DATA.metaDescription,
            inLanguage: 'en-GB',
            primaryImageOfPage: {
              '@id': `${TECHNOLOGY_SOLUTIONS_PAGE_DATA.canonicalUrl}#primaryimage`,
            },
            provider: {
              '@type': 'ProfessionalService',
              name: BRAND_INFO.name,
              url: 'https://wpcarepoint.co.uk/',
              email: BRAND_INFO.email,
              areaServed: { '@type': 'Country', name: 'United Kingdom' },
            },
            mainEntity: {
              '@type': 'ItemList',
              numberOfItems: TECHNOLOGY_DIRECTORY_GROUPS.length,
              itemListElement: TECHNOLOGY_DIRECTORY_GROUPS.map((group, idx) => ({
                '@type': 'ListItem',
                position: idx + 1,
                name: group.title,
                description: group.summary,
              })),
            },
          },
          buildImageObjectJsonLd(heroAsset, TECHNOLOGY_SOLUTIONS_PAGE_DATA.canonicalUrl, {
            customAlt: TECHNOLOGY_SOLUTIONS_PAGE_DATA.heroImageAlt,
            customCaption: TECHNOLOGY_SOLUTIONS_PAGE_DATA.heroImageCaption,
          }),
          {
            '@type': 'FAQPage',
            mainEntity: TECHNOLOGY_SOLUTIONS_PAGE_DATA.faqs.map((faq) => ({
              '@type': 'Question',
              name: faq.question,
              acceptedAnswer: {
                '@type': 'Answer',
                text: faq.answer,
              },
            })),
          },
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              {
                '@type': 'ListItem',
                position: 1,
                name: 'Home',
                item: 'https://wpcarepoint.co.uk/',
              },
              {
                '@type': 'ListItem',
                position: 2,
                name: 'Services',
                item: 'https://wpcarepoint.co.uk/services/',
              },
              {
                '@type': 'ListItem',
                position: 3,
                name: 'Technology Solutions',
                item: TECHNOLOGY_SOLUTIONS_PAGE_DATA.canonicalUrl,
              },
            ],
          },
        ],
      },
    });
  }, [heroAsset]);

  const jumpTo = (id: string) => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
    document.getElementById(id)?.scrollIntoView({
      behavior: prefersReduced ? 'auto' : 'smooth',
    });
  };

  return (
    <article>
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#f7f9fa] via-[#f7f9fa] to-white bg-architectural-grid border-b border-[#dde6eb]">
        <div
          aria-hidden="true"
          className="wpc-hero-glow pointer-events-none hidden lg:block absolute -top-20 right-[max(0rem,calc(50%-42rem))] h-[360px] w-[360px] rounded-full"
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 pt-8 pb-14 sm:pt-10 sm:pb-16 lg:pt-12 lg:pb-20">
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-2 text-xs text-[#57626c] mb-6 sm:mb-8"
          >
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onNavigateHome();
              }}
              className="inline-flex items-center min-h-[44px] sm:min-h-[36px] text-[#57626c] hover:text-[#00749c] hover:underline transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] rounded-md"
            >
              Home
            </a>
            <span aria-hidden="true">/</span>
            <a
              href="/services/"
              onMouseEnter={() => prefetchRoute('/services/')}
              onClick={(e) => {
                e.preventDefault();
                onNavigatePath('/services/');
              }}
              className="inline-flex items-center min-h-[44px] sm:min-h-[36px] text-[#57626c] hover:text-[#00749c] hover:underline transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] rounded-md"
            >
              Services
            </a>
            <span aria-hidden="true">/</span>
            <span className="font-semibold text-[#003b4f]" aria-current="page">
              Technology Solutions
            </span>
          </nav>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-6">
              <div
                style={{ '--wpc-hero-delay': '0ms' } as CSSProperties}
                className="wpc-hero-stagger inline-flex items-center gap-3"
              >
                <span aria-hidden="true" className="h-px w-6 bg-[#b9ccd6]" />
                <p className="text-xs font-mono font-semibold tracking-[0.12em] uppercase text-[#00749c]">
                  {TECHNOLOGY_SOLUTIONS_PAGE_DATA.eyebrow}
                </p>
              </div>

              <h1
                className="wpc-hero-h1 font-semibold tracking-[-0.03em] text-[#003b4f] mt-3.5 text-balance"
                style={{
                  fontSize: 'clamp(2rem, 4vw, 3.45rem)',
                  lineHeight: 1.07,
                }}
              >
                {TECHNOLOGY_SOLUTIONS_PAGE_DATA.headline}
              </h1>

              <p
                style={{ '--wpc-hero-delay': '40ms' } as CSSProperties}
                className="wpc-hero-stagger text-base sm:text-[18px] text-[#2e2e2e] mt-5 leading-relaxed max-w-xl"
              >
                {TECHNOLOGY_SOLUTIONS_PAGE_DATA.description}
              </p>

              <div
                style={{ '--wpc-hero-delay': '75ms' } as CSSProperties}
                className="wpc-hero-stagger mt-8 flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3.5 sm:gap-4"
              >
                <Button
                  href="/book-appointment/?mode=enquiry&track=project-scoping&source=%2Ftechnology-solutions%2F"
                  onMouseEnter={() => prefetchRoute('/book-appointment/')}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigatePath('/book-appointment/?mode=enquiry&track=project-scoping&source=%2Ftechnology-solutions%2F');
                  }}
                  variant="primary"
                  size="lg"
                  className="group pr-3 pl-6"
                >
                  <span>Discuss Your Website or Software Project</span>
                  <span
                    aria-hidden="true"
                    className="h-8 w-8 rounded-full bg-white text-[#003b4f] inline-flex items-center justify-center transition-transform duration-200 ease-out group-hover:translate-x-1"
                  >
                    <ArrowRight className="h-4 w-4" />
                  </span>
                </Button>

                <Button
                  href="#technology-directory"
                  onClick={(e) => {
                    e.preventDefault();
                    jumpTo('technology-directory');
                  }}
                  variant="secondary"
                  size="lg"
                >
                  Browse Technologies
                </Button>
              </div>
            </div>

            <div
              style={{ '--wpc-hero-delay': '60ms' } as CSSProperties}
              className="wpc-hero-visual lg:col-span-6"
            >
              <InteractiveTiltFrame
                as="figure"
                className="group relative rounded-3xl overflow-hidden border border-[#dde6eb] bg-[#eef3f6] shadow-[0_20px_44px_-24px_rgba(0,59,79,0.22)]"
              >
                <BorderBeam durationSec={10} />
                <div className="aspect-[16/10] overflow-hidden bg-[#eef3f6]">
                  {imgFailed ? (
                    <div className="w-full h-full flex flex-col items-center justify-center p-8 text-[#57626c]">
                      <Layers className="h-8 w-8 mb-2 text-[#00749c]" aria-hidden="true" />
                      <p className="text-xs font-medium text-center">
                        {TECHNOLOGY_SOLUTIONS_PAGE_DATA.heroImageAlt}
                      </p>
                    </div>
                  ) : (
                    <picture>
                      <source
                        type="image/avif"
                        srcSet={buildAvifSrcSet(heroAsset.imageUrl, heroAsset.width)}
                        sizes="(max-width: 1024px) 100vw, 50vw"
                      />
                      <source
                        type="image/webp"
                        srcSet={buildWebpSrcSet(heroAsset.imageUrl, heroAsset.width)}
                        sizes="(max-width: 1024px) 100vw, 50vw"
                      />
                      <img
                        src={heroAsset.imageUrl}
                        alt={TECHNOLOGY_SOLUTIONS_PAGE_DATA.heroImageAlt}
                        width={heroAsset.width}
                        height={heroAsset.height}
                        loading="eager"
                        decoding="sync"
                        fetchPriority="high"
                        onError={() => setImgFailed(true)}
                        className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                      />
                    </picture>
                  )}
                </div>
                <figcaption className="px-6 py-4 bg-white border-t border-[#e9eff2] text-xs font-medium text-[#57626c]">
                  {TECHNOLOGY_SOLUTIONS_PAGE_DATA.heroImageCaption}
                </figcaption>
              </InteractiveTiltFrame>
            </div>
          </div>

          <dl className="mt-12 pt-8 border-t border-[#dde6eb] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
            {TECHNOLOGY_SOLUTIONS_PAGE_DATA.standards.map((item, idx) => (
              <div
                key={item.label}
                style={{ '--wpc-hero-delay': `${80 + idx * 30}ms` } as CSSProperties}
                className="wpc-hero-stagger wpc-ledger-row pb-3.5 border-b border-[#e9eff2]"
              >
                <dt className="text-[11px] font-medium tracking-[0.06em] uppercase text-[#57626c]">
                  {item.label}
                </dt>
                <dd className="text-base sm:text-[17px] font-semibold text-[#003b4f] mt-1.5">
                  {item.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Jump nav */}
      <nav aria-label="Page Sections" className="bg-white border-b border-[#dde6eb]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 flex items-center gap-6 overflow-x-auto wpc-no-scrollbar">
          {[
            { id: 'technology-directory', label: 'Technology Directory' },
            { id: 'stack-fit', label: 'Stack Fit Guide' },
            { id: 'service-portfolio', label: 'All 8 Service Categories' },
            { id: 'selection-guidance', label: 'How We Select' },
            { id: 'faqs', label: 'FAQs' },
          ].map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              onClick={(e) => {
                e.preventDefault();
                jumpTo(item.id);
              }}
              className="wpc-nav-link inline-flex items-center min-h-[44px] sm:min-h-[38px] text-xs font-semibold text-[#2e2e2e] hover:text-[#00749c] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] rounded-md px-0.5"
            >
              {item.label}
            </a>
          ))}
        </div>
      </nav>

      {/* Section 1: Technology Directory (6 Groups) */}
      <section
        id="technology-directory"
        className="scroll-mt-20 py-16 lg:py-24 bg-white border-b border-[#dde6eb]"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-14">
          <SectionHeading
            eyebrow="Technology & Platform Directory"
            title="Platforms, frameworks, databases, and integrations across our portfolio."
            description="Each entry states whether it is part of core recurring delivery or scoped transparently to project requirements before work begins."
          />

          {TECHNOLOGY_DIRECTORY_GROUPS.map((group) => {
            const GroupIcon = getTechGroupIcon(group.id);
            return (
              <div
                key={group.id}
                id={group.id}
                className="scroll-mt-24 space-y-6"
              >
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-4 border-b border-[#dde6eb]">
                  <div className="flex items-start gap-3.5 max-w-2xl">
                    <span
                      aria-hidden="true"
                      className="h-10 w-10 rounded-xl bg-[#e8f4f8] border border-[#00749c]/15 text-[#00749c] inline-flex items-center justify-center shrink-0 mt-0.5"
                    >
                      <GroupIcon className="h-5 w-5" strokeWidth={1.8} />
                    </span>
                    <div>
                      <p className="text-[11px] font-mono font-semibold text-[#00749c] uppercase tracking-[0.08em]">
                        {group.code} · Directory Group
                      </p>
                      <h3 className="text-xl sm:text-2xl font-semibold text-[#003b4f] tracking-tight mt-0.5">
                        {group.title}
                      </h3>
                      <p className="text-sm text-[#57626c] mt-1 leading-relaxed">
                        {group.summary}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-mono text-[#57626c] tabular-nums shrink-0">
                    {group.items.length} {group.items.length === 1 ? 'technology' : 'technologies'}
                  </span>
                </div>

                <FadeInUpOnScroll className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 items-stretch">
                  {group.items.map((tech, idx) => (
                    <StaggerItem key={tech.name} index={idx} className="flex">
                      <SpotlightCard
                        as="div"
                        className="group w-full rounded-2xl border border-[#dde6eb] bg-[#f7f9fa] hover:bg-white hover:border-[#00749c] p-5 flex flex-col justify-between gap-4 transition-colors"
                      >
                        <div className="space-y-2">
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <h4 className="text-base font-semibold text-[#003b4f] group-hover:text-[#00749c] transition-colors">
                                {tech.name}
                              </h4>
                              <p className="text-xs font-medium text-[#57626c] mt-0.5">
                                {tech.role}
                              </p>
                            </div>
                            <span
                              className={`text-[11px] font-mono font-medium shrink-0 ${
                                tech.availability === 'Core delivery'
                                  ? 'text-[#00749c]'
                                  : 'text-[#57626c]'
                              }`}
                            >
                              {tech.availability}
                            </span>
                          </div>
                          <p className="text-sm text-[#2e2e2e] leading-relaxed">
                            {tech.bestFor}
                          </p>
                        </div>

                        <a
                          href={tech.relatedHref}
                          onMouseEnter={() => prefetchRoute(tech.relatedHref)}
                          onClick={(e) => {
                            e.preventDefault();
                            onNavigatePath(tech.relatedHref);
                          }}
                          className="inline-flex items-center gap-1.5 min-h-[36px] text-xs font-semibold text-[#00749c] hover:text-[#003b4f] transition-colors pt-3 border-t border-[#e9eff2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] rounded-md"
                        >
                          <span>Related service</span>
                          <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        </a>
                      </SpotlightCard>
                    </StaggerItem>
                  ))}
                </FadeInUpOnScroll>
              </div>
            );
          })}
        </div>
      </section>

      {/* Section 2: Stack Fit Comparison */}
      <section
        id="stack-fit"
        className="scroll-mt-20 py-16 lg:py-24 bg-[#f7f9fa] border-b border-[#dde6eb]"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-10">
          <SectionHeading
            eyebrow="Matching Solutions to Needs"
            title="CMS, eCommerce platforms, web frameworks, and custom applications."
            description="Different project types benefit from different tools. Here is a straightforward overview of where each category fits best."
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-stretch">
            {STACK_FIT_GUIDE.map((row) => (
              <div
                key={row.category}
                className="rounded-2xl border border-[#dde6eb] bg-white p-6 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <p className="text-xs font-mono font-semibold text-[#00749c]">
                    {row.examples}
                  </p>
                  <h3 className="text-xl font-semibold text-[#003b4f]">
                    {row.category}
                  </h3>
                  <p className="text-sm text-[#2e2e2e] leading-relaxed">
                    {row.suits}
                  </p>
                </div>
                <a
                  href={row.href}
                  onMouseEnter={() => prefetchRoute(row.href)}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigatePath(row.href);
                  }}
                  className="inline-flex items-center gap-1.5 min-h-[36px] text-sm font-semibold text-[#00749c] hover:text-[#003b4f] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] rounded-md"
                >
                  <span>Explore {row.ctaLabel}</span>
                  <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                </a>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 3: Complete 8-Category Service Architecture */}
      <section
        id="service-portfolio"
        className="scroll-mt-20 py-16 lg:py-24 bg-white border-b border-[#dde6eb]"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
          <SectionHeading
            eyebrow="Complete Service Portfolio (A–H)"
            title="Every development capability organised into eight clear categories."
            description="Filter by discipline to locate the service matching your website, online store, software application, or integration brief."
          />

          <div
            role="tablist"
            aria-label="Filter service portfolio categories"
            className="flex flex-wrap items-center gap-2 pb-4 border-b border-[#e9eff2]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeCategoryFilter === 'all'}
              onClick={() => setActiveCategoryFilter('all')}
              className={`min-h-[40px] rounded-xl px-3.5 text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] ${
                activeCategoryFilter === 'all'
                  ? 'bg-[#003b4f] text-white'
                  : 'bg-[#f7f9fa] text-[#2e2e2e] border border-[#dde6eb] hover:border-[#00749c] hover:text-[#00749c]'
              }`}
            >
              All 8 Categories
            </button>
            {PORTFOLIO_SERVICE_CATEGORIES.map((cat) => {
              const selected = activeCategoryFilter === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActiveCategoryFilter(cat.id)}
                  className={`min-h-[40px] rounded-xl px-3.5 text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] ${
                    selected
                      ? 'bg-[#003b4f] text-white'
                      : 'bg-[#f7f9fa] text-[#2e2e2e] border border-[#dde6eb] hover:border-[#00749c] hover:text-[#00749c]'
                  }`}
                >
                  {cat.code}. {cat.shortLabel}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
            {visiblePortfolioCategories.map((cat) => {
              const CatIcon = getPortfolioCategoryIcon(cat.id);
              return (
                <article
                  key={cat.id}
                  id={`portfolio-${cat.id}`}
                  className="scroll-mt-24 rounded-2xl border border-[#dde6eb] bg-[#f7f9fa] p-6 flex flex-col justify-between gap-5"
                >
                  <div className="space-y-4">
                    <div className="flex items-start gap-3">
                      <span
                        aria-hidden="true"
                        className="h-9 w-9 rounded-xl bg-[#e8f4f8] border border-[#00749c]/15 text-[#00749c] inline-flex items-center justify-center shrink-0"
                      >
                        <CatIcon className="h-4.5 w-4.5" strokeWidth={1.85} />
                      </span>
                      <div>
                        <p className="text-[11px] font-mono font-semibold text-[#00749c]">
                          Category {cat.code}
                        </p>
                        <h3 className="text-lg font-semibold text-[#003b4f] leading-snug">
                          {cat.title}
                        </h3>
                        <p className="text-sm text-[#57626c] mt-1 leading-relaxed">
                          {cat.description}
                        </p>
                      </div>
                    </div>

                    <ul className="divide-y divide-[#e9eff2] border-t border-[#dde6eb]">
                      {cat.services.map((svc) => (
                        <li
                          key={`${cat.id}-${svc.name}`}
                          className="py-2 flex items-center justify-between gap-3 text-sm"
                        >
                          <a
                            href={svc.href}
                            onMouseEnter={() => prefetchRoute(svc.routePath)}
                            onClick={(e) => {
                              e.preventDefault();
                              onNavigatePath(svc.href);
                            }}
                            className="text-[#2e2e2e] hover:text-[#00749c] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] rounded"
                          >
                            {svc.name}
                          </a>
                          <span className="text-[11px] font-mono text-[#57626c] whitespace-nowrap shrink-0">
                            {svc.scopeNote}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <a
                    href={cat.primaryHref}
                    onMouseEnter={() => prefetchRoute(cat.primaryHref)}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigatePath(cat.primaryHref);
                    }}
                    className="inline-flex items-center gap-1.5 min-h-[36px] text-sm font-semibold text-[#00749c] hover:text-[#003b4f] transition-colors pt-3 border-t border-[#dde6eb] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] rounded-md"
                  >
                    <span>{cat.primaryCtaLabel}</span>
                    <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                  </a>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Section 4: Technology Selection Guidance */}
      <section
        id="selection-guidance"
        className="scroll-mt-20 py-16 lg:py-24 bg-[#003b4f] bg-deep-teal-grid text-white border-b border-white/10"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-12">
          <SectionHeading
            align="center"
            tone="dark"
            eyebrow="Technology Selection Approach"
            title="Nine practical factors we assess before recommending a stack."
            description="Every technology choice reflects project goals, maintenance discipline, existing tools, and long-term ownership costs."
          />

          <ol className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 items-stretch">
            {TECHNOLOGY_SELECTION_FACTORS.map((factor) => (
              <li
                key={factor.index}
                className="rounded-2xl border border-white/15 bg-[#064357] p-6 space-y-2.5"
              >
                <span className="font-mono text-xs font-semibold text-[#5ce1f7]">
                  {factor.index}
                </span>
                <h3 className="text-lg font-semibold text-white leading-snug">
                  {factor.title}
                </h3>
                <p className="text-sm text-white/80 leading-relaxed">
                  {factor.detail}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Verified Portfolio Band */}
      <section className="py-12 sm:py-14 bg-white border-b border-[#dde6eb]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5">
          <div className="max-w-2xl space-y-1.5">
            <p className="text-xs font-mono font-semibold uppercase tracking-[0.14em] text-[#00749c]">
              Portfolio &amp; Case Studies
            </p>
            <h2 className="text-xl sm:text-2xl font-semibold text-[#003b4f]">
              See verified builds across websites, eCommerce, and web applications.
            </h2>
            <p className="text-sm text-[#57626c]">
              Published case studies include verified technology stacks, accurate attribution, and approved screenshots only.
            </p>
          </div>
          <a
            href="/portfolio/"
            onClick={(e) => {
              e.preventDefault();
              onNavigatePath('/portfolio/');
            }}
            className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#003b4f] hover:bg-[#00749c] text-white px-5 py-2.5 text-sm font-semibold transition-colors shrink-0"
          >
            Explore Portfolio
          </a>
        </div>
      </section>

      {/* Section 5: FAQs */}
      <section id="faqs" className="scroll-mt-20 py-16 lg:py-24 bg-[#f7f9fa] border-b border-[#dde6eb]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-10">
          <SectionHeading
            align="center"
            eyebrow="Common Questions"
            title="Technology & scoping FAQs."
          />
          <FaqAccordion items={[...TECHNOLOGY_SOLUTIONS_PAGE_DATA.faqs]} />
        </div>
      </section>

      <CtaSection
        id="contact"
        eyebrow="Start Your Scoping Brief"
        headline={TECHNOLOGY_SOLUTIONS_PAGE_DATA.ctaHeadline}
        description={TECHNOLOGY_SOLUTIONS_PAGE_DATA.ctaDescription}
        mailtoSubject="Website or Software Project Enquiry"
        primaryButtonLabel="Book a Scoping Call"
        contactRouteHref="/contact/"
        contactRouteLabel="Visit Contact Page"
        onNavigatePath={onNavigatePath}
      />
    </article>
  );
}
