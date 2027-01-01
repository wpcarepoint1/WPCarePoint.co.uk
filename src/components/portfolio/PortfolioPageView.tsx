import { useEffect, useMemo, useState, type MouseEvent } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  CalendarCheck,
  CheckCircle2,
  Mail,
  RotateCcw,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { BRAND_INFO, FIVERR_PROOF_LINKS } from '../../data/homepageData';
import { STUDIO_IMAGES } from '../../data/imageSeoData';
import { fetchPublicPortfolioProjects } from '../../lib/portfolioClient';
import {
  filterPublishedPortfolioProjects,
  getActivePortfolioCategories,
  getActivePortfolioServices,
  getActivePortfolioTechnologies,
  getFeaturedHomepageProjects,
  PORTFOLIO_PAGE_SEO,
  type PortfolioCategory,
  type PublicPortfolioCaseStudy,
} from '../../lib/portfolioTypes';
import { prefetchRoute } from '../../routeLoader';
import { applyRouteSeo } from '../../utils/routeSeo';
import { Button } from '../ui/Button';
import { CtaSection } from '../ui/CtaSection';
import { PortfolioProjectCard } from './PortfolioProjectCard';

interface PortfolioPageViewProps {
  onNavigateHome: (hash?: string) => void;
  onNavigatePath: (path: string) => void;
}

const SERVICE_DISCOVERY_LINKS = [
  {
    route: '/services/website-development/',
    title: 'Website Design & Development',
    summary: 'Accessible WordPress, React, and modern business websites engineered for clarity and speed.',
  },
  {
    route: '/services/ecommerce-development/',
    title: 'eCommerce & WooCommerce',
    summary: 'Online stores with structured checkout flows, payment integrations, and conversion-ready UX.',
  },
  {
    route: '/services/custom-software-development/',
    title: 'Custom Web Applications',
    summary: 'Tailored portals, booking systems, ERP tools, and internal workflow software.',
  },
  {
    route: '/wordpress-speed-optimisation/',
    title: 'Speed & Core Web Vitals',
    summary: 'Performance diagnostics, asset optimisation, and technical improvements for UK visitors.',
  },
] as const;

const DISCIPLINE_ITEMS = [
  'Website Development',
  'WordPress',
  'eCommerce',
  'Custom Development',
  'Website Redesign',
  'Bug Fixes & Technical Improvements',
  'Speed & SEO',
  'Business Solutions',
] as const;

export function PortfolioPageView({
  onNavigateHome,
  onNavigatePath,
}: PortfolioPageViewProps) {
  const [projects, setProjects] = useState<PublicPortfolioCaseStudy[]>([]);
  const [loaded, setLoaded] = useState(false);

  const [activeCategory, setActiveCategory] = useState<'all' | PortfolioCategory>('all');
  const [activeTech, setActiveTech] = useState<string>('all');
  const [activeService, setActiveService] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    let active = true;
    void fetchPublicPortfolioProjects(true).then((list) => {
      if (!active) return;
      setProjects(list);
      setLoaded(true);
    });
    return () => {
      active = false;
    };
  }, []);

  const activeCategories = useMemo(
    () => getActivePortfolioCategories(projects),
    [projects]
  );

  const activeTechnologies = useMemo(
    () => getActivePortfolioTechnologies(projects),
    [projects]
  );

  const activeServices = useMemo(
    () => getActivePortfolioServices(projects),
    [projects]
  );

  const featuredProjects = useMemo(
    () => getFeaturedHomepageProjects(projects, 3),
    [projects]
  );

  const hasActiveFilters =
    activeCategory !== 'all' ||
    activeTech !== 'all' ||
    activeService !== 'all' ||
    searchQuery.trim().length > 0;

  const visibleProjects = useMemo(
    () =>
      filterPublishedPortfolioProjects(projects, {
        category: activeCategory,
        technology: activeTech === 'all' ? undefined : activeTech,
        serviceRoute: activeService === 'all' ? undefined : activeService,
        query: searchQuery,
      }),
    [projects, activeCategory, activeTech, activeService, searchQuery]
  );

  const resetFilters = () => {
    setActiveCategory('all');
    setActiveTech('all');
    setActiveService('all');
    setSearchQuery('');
  };

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    const graph: Record<string, unknown>[] = [
      {
        '@type': 'CollectionPage',
        name: PORTFOLIO_PAGE_SEO.metaTitle,
        url: PORTFOLIO_PAGE_SEO.canonicalUrl,
        description: PORTFOLIO_PAGE_SEO.metaDescription,
        inLanguage: 'en-GB',
        isPartOf: {
          '@type': 'WebSite',
          name: BRAND_INFO.name,
          url: 'https://wpcarepoint.co.uk/',
        },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://wpcarepoint.co.uk/' },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'Portfolio',
            item: PORTFOLIO_PAGE_SEO.canonicalUrl,
          },
        ],
      },
    ];

    if (projects.length > 0) {
      graph.push({
        '@type': 'ItemList',
        name: 'Published WPCarePoint Portfolio Case Studies',
        itemListElement: projects.map((p, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: p.title,
          url: `https://wpcarepoint.co.uk/portfolio/${p.slug}/`,
        })),
      });
    }

    applyRouteSeo({
      title: PORTFOLIO_PAGE_SEO.metaTitle,
      description: PORTFOLIO_PAGE_SEO.metaDescription,
      canonicalUrl: PORTFOLIO_PAGE_SEO.canonicalUrl,
      image: STUDIO_IMAGES.ecommerceStudio,
      jsonLd: { '@context': 'https://schema.org', '@graph': graph },
    });
  }, [projects]);

  const handleLink = (e: MouseEvent<HTMLAnchorElement>, path: string) => {
    e.preventDefault();
    onNavigatePath(path);
  };

  const leadFeatured = !hasActiveFilters ? featuredProjects[0] : undefined;
  const secondaryFeatured = !hasActiveFilters ? featuredProjects.slice(1, 3) : [];
  const featuredSlugs = new Set(
    leadFeatured ? [leadFeatured.slug, ...secondaryFeatured.map((p) => p.slug)] : []
  );
  const gridProjects = hasActiveFilters
    ? visibleProjects
    : visibleProjects.filter((p) => !featuredSlugs.has(p.slug));

  return (
    <article className="bg-white">
      {/* Split-Screen Editorial Hero */}
      <section className="relative overflow-hidden bg-[#f7f9fa] border-b border-[#dde6eb] pt-24 pb-16 sm:pt-28 lg:pt-32 lg:pb-20">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(0,178,212,0.12),transparent_52%)]"
        />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-[#57626c]">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onNavigateHome();
              }}
              className="hover:text-[#00749c] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] rounded"
            >
              Home
            </a>
            <span aria-hidden="true">/</span>
            <span className="font-semibold text-[#003b4f]" aria-current="page">
              Portfolio
            </span>
          </nav>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-7 flex flex-col justify-center space-y-5">
              <p className="text-xs font-medium tracking-[0.06em] text-[#00749c]">
                Verified Delivery Portfolio · WPCarePoint UK
              </p>
              <h1 className="text-3xl sm:text-4xl lg:text-[3.25rem] font-semibold tracking-[-0.03em] text-[#003b4f] text-balance leading-[1.08]">
                {PORTFOLIO_PAGE_SEO.headline}
              </h1>
              <p className="text-base sm:text-lg text-[#57626c] leading-relaxed max-w-2xl">
                Every case study published here passes evidence verification, accurate source attribution, and written client approval—covering WordPress, WooCommerce, redesigns, speed engineering, and custom web applications.
              </p>

              <div className="pt-2 flex flex-wrap items-center gap-3">
                <Button
                  href="/book-appointment/?mode=enquiry&source=%2Fportfolio%2F"
                  onMouseEnter={() => prefetchRoute('/book-appointment/')}
                  onClick={(e: MouseEvent<HTMLAnchorElement>) =>
                    handleLink(e, '/book-appointment/?mode=enquiry&source=%2Fportfolio%2F')
                  }
                  variant="primary"
                  size="md"
                  className="gap-2"
                >
                  <CalendarCheck className="h-4 w-4" aria-hidden="true" />
                  <span>Start a Project Brief</span>
                </Button>
                <Button
                  href="/services/"
                  onMouseEnter={() => prefetchRoute('/services/')}
                  onClick={(e: MouseEvent<HTMLAnchorElement>) =>
                    handleLink(e, '/services/')
                  }
                  variant="secondary"
                  size="md"
                  className="gap-2"
                >
                  <span>Explore Services</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
            </div>

            {/* Right editorial panel — honest publication standard & focus areas (no fake counters or AI client mockups) */}
            <div className="lg:col-span-5 rounded-3xl border border-[#d6e2e8] bg-white p-6 sm:p-8 flex flex-col justify-between gap-6 shadow-[0_18px_40px_-28px_rgba(0,59,79,0.2)]">
              <div className="space-y-4">
                <p className="text-xs font-semibold text-[#00749c]">
                  How we publish project work
                </p>
                <ol className="divide-y divide-[#edf2f5] text-sm">
                  <li className="py-3 first:pt-0 flex items-start gap-3">
                    <span className="font-mono text-xs text-[#00749c] tabular-nums mt-0.5">01.</span>
                    <div>
                      <p className="font-semibold text-[#003b4f]">Delivery Evidence Verified</p>
                      <p className="text-xs text-[#57626c] mt-0.5 leading-relaxed">
                        Actual screenshots, real tech stacks, and clear attribution checked before publication.
                      </p>
                    </div>
                  </li>
                  <li className="py-3 flex items-start gap-3">
                    <span className="font-mono text-xs text-[#00749c] tabular-nums mt-0.5">02.</span>
                    <div>
                      <p className="font-semibold text-[#003b4f]">Client Permission Confirmed</p>
                      <p className="text-xs text-[#57626c] mt-0.5 leading-relaxed">
                        Confidential builds remain private or anonymised with approved titles and redacted imagery.
                      </p>
                    </div>
                  </li>
                  <li className="py-3 last:pb-0 flex items-start gap-3">
                    <span className="font-mono text-xs text-[#00749c] tabular-nums mt-0.5">03.</span>
                    <div>
                      <p className="font-semibold text-[#003b4f]">Outcomes Only When Measured</p>
                      <p className="text-xs text-[#57626c] mt-0.5 leading-relaxed">
                        Zero placeholder metrics, fabricated reviews, or synthetic before-and-after results.
                      </p>
                    </div>
                  </li>
                </ol>
              </div>

              <div className="pt-4 border-t border-[#e9eff2] flex flex-wrap items-center justify-between gap-2 text-xs text-[#57626c]">
                <span>8 core delivery disciplines</span>
                <a
                  href="/technology-solutions/"
                  onMouseEnter={() => prefetchRoute('/technology-solutions/')}
                  onClick={(e) => handleLink(e, '/technology-solutions/')}
                  className="font-semibold text-[#00749c] hover:text-[#003b4f] inline-flex items-center gap-1"
                >
                  <span>Technology Directory</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Verified Portfolio Section */}
      <section className="py-14 sm:py-16 lg:py-20 bg-white border-b border-[#dde6eb]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          {!loaded ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" aria-busy="true">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="rounded-2xl border border-[#e3edf2] bg-[#f7f9fa] h-80 wpc-skeleton"
                />
              ))}
            </div>
          ) : projects.length > 0 ? (
            <>
              {/* Editorial Featured Showcase (hidden when narrowing via filters) */}
              {leadFeatured && (
                <div className="space-y-6">
                  <div className="flex flex-wrap items-end justify-between gap-3">
                    <div>
                      <p className="text-xs font-medium text-[#00749c]">Featured Showcase</p>
                      <h2 className="text-2xl sm:text-3xl font-semibold tracking-[-0.02em] text-[#003b4f] mt-1">
                        Selected projects
                      </h2>
                    </div>
                  </div>
                  <PortfolioProjectCard
                    project={leadFeatured}
                    variant="featured"
                    onNavigatePath={onNavigatePath}
                    priority="eager"
                  />
                  {secondaryFeatured.length > 0 && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {secondaryFeatured.map((proj) => (
                        <PortfolioProjectCard
                          key={proj.slug}
                          project={proj}
                          variant="preview"
                          onNavigatePath={onNavigatePath}
                        />
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Discovery & Filtering Controls (active-only options) */}
              <div className="space-y-5 border-t border-b border-[#dde6eb] py-6">
                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                  <div
                    role="tablist"
                    aria-label="Filter portfolio by category"
                    className="flex flex-wrap items-center gap-1.5"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={activeCategory === 'all'}
                      onClick={() => setActiveCategory('all')}
                      className={`min-h-[40px] rounded-xl px-4 py-2 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] ${
                        activeCategory === 'all'
                          ? 'bg-[#003b4f] text-white'
                          : 'bg-[#f4f8fa] text-[#003b4f] hover:bg-[#e5f1f6] border border-[#d6e2e8]'
                      }`}
                    >
                      All ({projects.length})
                    </button>
                    {activeCategories.map((cat) => {
                      const count = projects.filter((p) => p.category === cat).length;
                      const selected = activeCategory === cat;
                      return (
                        <button
                          key={cat}
                          type="button"
                          role="tab"
                          aria-selected={selected}
                          onClick={() => setActiveCategory(cat)}
                          className={`min-h-[40px] rounded-xl px-3.5 py-2 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] ${
                            selected
                              ? 'bg-[#003b4f] text-white'
                              : 'bg-[#f4f8fa] text-[#003b4f] hover:bg-[#e5f1f6] border border-[#d6e2e8]'
                          }`}
                        >
                          {cat} ({count})
                        </button>
                      );
                    })}
                  </div>

                  <p className="text-xs font-mono text-[#57626c] tabular-nums shrink-0" aria-live="polite">
                    {visibleProjects.length} published {visibleProjects.length === 1 ? 'case study' : 'case studies'}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-center">
                  <label className="relative lg:col-span-5 block">
                    <Search
                      className="h-4 w-4 text-[#57626c] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search project titles, summaries, or technologies..."
                      aria-label="Search published case studies"
                      className="w-full min-h-[44px] rounded-xl border border-[#ccd9e0] bg-[#f7f9fa] pl-10 pr-3.5 text-sm text-[#003b4f] placeholder:text-[#57626c] focus:bg-white focus:border-[#00749c] focus:outline-none focus:ring-2 focus:ring-[#00749c]/25"
                    />
                  </label>

                  {activeTechnologies.length > 0 && (
                    <div className="lg:col-span-3">
                      <select
                        value={activeTech}
                        onChange={(e) => setActiveTech(e.target.value)}
                        aria-label="Filter by verified technology"
                        className="w-full min-h-[44px] rounded-xl border border-[#ccd9e0] bg-[#f7f9fa] px-3 text-sm text-[#003b4f] focus:bg-white focus:border-[#00749c] focus:outline-none focus:ring-2 focus:ring-[#00749c]/25"
                      >
                        <option value="all">All technologies</option>
                        {activeTechnologies.map((tech) => (
                          <option key={tech.name} value={tech.name}>
                            {tech.name} ({tech.count})
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {activeServices.length > 0 && (
                    <div className="lg:col-span-3">
                      <select
                        value={activeService}
                        onChange={(e) => setActiveService(e.target.value)}
                        aria-label="Filter by related service"
                        className="w-full min-h-[44px] rounded-xl border border-[#ccd9e0] bg-[#f7f9fa] px-3 text-sm text-[#003b4f] focus:bg-white focus:border-[#00749c] focus:outline-none focus:ring-2 focus:ring-[#00749c]/25"
                      >
                        <option value="all">All services</option>
                        {activeServices.map((svc) => (
                          <option key={svc.route} value={svc.route}>
                            {svc.label} ({svc.count})
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {hasActiveFilters && (
                    <div className="lg:col-span-1 flex justify-end">
                      <button
                        type="button"
                        onClick={resetFilters}
                        className="inline-flex min-h-[44px] w-full lg:w-auto items-center justify-center gap-1.5 rounded-xl border border-[#ccd9e0] bg-white px-3.5 text-xs font-semibold text-[#003b4f] hover:border-[#00749c] hover:text-[#00749c] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]"
                      >
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Reset</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Results Grid / Useful No-Result State */}
              {visibleProjects.length === 0 ? (
                <div className="rounded-3xl border border-[#d6e2e8] bg-[#f7f9fa] p-8 sm:p-10 text-center space-y-4">
                  <h3 className="text-xl font-semibold text-[#003b4f]">
                    No published case studies match those filters
                  </h3>
                  <p className="text-sm text-[#57626c] max-w-lg mx-auto">
                    Try clearing one of your category, technology, or keyword filters to browse all verified projects.
                  </p>
                  <Button type="button" variant="secondary" size="md" onClick={resetFilters} className="gap-2">
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                    <span>Clear all filters</span>
                  </Button>
                </div>
              ) : gridProjects.length > 0 ? (
                <div className="space-y-6">
                  {!hasActiveFilters && leadFeatured && (
                    <h2 className="text-xl sm:text-2xl font-semibold text-[#003b4f]">
                      More verified case studies
                    </h2>
                  )}
                  <div
                    className={`grid grid-cols-1 gap-6 lg:gap-7 ${
                      gridProjects.length === 2
                        ? 'md:grid-cols-2'
                        : 'md:grid-cols-2 lg:grid-cols-3'
                    }`}
                  >
                    {gridProjects.map((project, idx) => (
                      <PortfolioProjectCard
                        key={project.slug}
                        project={project}
                        variant={gridProjects.length <= 2 ? 'editorial' : 'grid'}
                        onNavigatePath={onNavigatePath}
                        priority={!leadFeatured && idx === 0 ? 'eager' : 'lazy'}
                      />
                    ))}
                  </div>
                </div>
              ) : null}
            </>
          ) : (
            /* Honest Verification-First Empty Showcase (0 published projects) */
            <div className="space-y-12">
              <div className="rounded-3xl border border-[#d6e2e8] bg-[#f7f9fa] p-7 sm:p-10 lg:p-12 space-y-8">
                <div className="max-w-3xl space-y-3">
                  <p className="text-xs font-medium tracking-[0.06em] text-[#00749c]">
                    Verification-First Publication
                  </p>
                  <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#003b4f] text-balance">
                    Case studies appear here once evidence and client approval are confirmed.
                  </h2>
                  <p className="text-sm sm:text-base text-[#57626c] leading-relaxed">
                    We do not display placeholder builds, fabricated client names, or synthetic screenshots. Published case studies are added as screenshots, technical stacks, and written client permissions are approved—and relevant anonymised examples can be shared directly during consultation.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-2">
                  {[
                    {
                      title: 'Verified Delivery Evidence',
                      text: 'Each published study documents its real architecture, verified stack, and engagement attribution.',
                    },
                    {
                      title: 'Client Privacy Protected',
                      text: 'Confidential agency and partner work stays private or anonymised with approved display notes.',
                    },
                    {
                      title: 'Walkthroughs on Request',
                      text: 'Share your project goals via email or booking to discuss relevant anonymised project examples.',
                    },
                  ].map((item) => (
                    <div
                      key={item.title}
                      className="rounded-2xl border border-[#dde6eb] bg-white p-6 space-y-2"
                    >
                      <CheckCircle2 className="h-4 w-4 text-[#00749c]" aria-hidden="true" />
                      <h3 className="text-sm font-semibold text-[#003b4f]">{item.title}</h3>
                      <p className="text-xs sm:text-sm text-[#57626c] leading-relaxed">
                        {item.text}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="pt-2 border-t border-[#dde6eb] space-y-2.5">
                  <p className="text-xs font-medium text-[#57626c]">
                    Project disciplines covered across WPCarePoint
                  </p>
                  <p className="text-sm text-[#003b4f] leading-relaxed">
                    {DISCIPLINE_ITEMS.join(' · ')}
                  </p>
                </div>
              </div>

              {/* Service Discovery Band while published archive is awaiting owner approval */}
              <div className="space-y-6">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <p className="text-xs font-medium text-[#00749c]">Explore Capabilities</p>
                    <h2 className="text-2xl sm:text-3xl font-semibold tracking-[-0.02em] text-[#003b4f] mt-1">
                      Discover how we build and support digital products
                    </h2>
                  </div>
                  <a
                    href="/services/"
                    onMouseEnter={() => prefetchRoute('/services/')}
                    onClick={(e) => handleLink(e, '/services/')}
                    className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-[#00749c] hover:text-[#003b4f] transition-colors"
                  >
                    <span>View All Services</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </a>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                  {SERVICE_DISCOVERY_LINKS.map((item) => (
                    <a
                      key={item.route}
                      href={item.route}
                      onMouseEnter={() => prefetchRoute(item.route)}
                      onClick={(e) => handleLink(e, item.route)}
                      className="group rounded-2xl border border-[#d6e2e8] bg-white hover:border-[#00749c]/70 p-6 flex flex-col justify-between gap-4 transition-[border-color,transform] duration-200 hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:hover:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]"
                    >
                      <div className="space-y-2">
                        <h3 className="text-base font-semibold text-[#003b4f] group-hover:text-[#00749c] transition-colors leading-snug">
                          {item.title}
                        </h3>
                        <p className="text-xs sm:text-sm text-[#57626c] leading-relaxed">
                          {item.summary}
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#00749c]">
                        <span>Explore service</span>
                        <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 motion-reduce:transition-none" aria-hidden="true" />
                      </span>
                    </a>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Clearly Separated Fiverr Profile Reference (NOT agency testimonials or project counts) */}
      <section
        id="fiverr-profile-reference"
        className="py-14 sm:py-16 lg:py-20 bg-[#f7f9fa] border-b border-[#dde6eb]"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl border border-[#d6e2e8] bg-white p-6 sm:p-9 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center shadow-[0_14px_34px_-24px_rgba(0,59,79,0.16)]">
            <div className="lg:col-span-8 space-y-4">
              <div className="inline-flex items-center gap-2 text-xs font-medium tracking-[0.04em] text-[#00749c]">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                <span>Separate External Profile Reference · Fiverr @hdhiren</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#003b4f]">
                Founder-led freelance history on Fiverr
              </h2>
              <p className="text-sm sm:text-base text-[#57626c] leading-relaxed">
                Alongside direct WPCarePoint UK agency engagements, you can inspect the founder’s separate public Fiverr profile and portfolio directly at source. Fiverr listings and feedback remain external profile information—kept separate from direct WPCarePoint case studies and never turned into synthetic ratings or project counts.
              </p>
              <p className="text-xs text-[#57626c]">
                Verify live listings and availability directly on Fiverr before relying on them.
              </p>
            </div>
            <div className="lg:col-span-4 flex flex-col gap-3">
              <Button
                href={FIVERR_PROOF_LINKS.portfolioUrl}
                target="_blank"
                rel="noopener noreferrer"
                variant="primary"
                size="md"
                className="w-full justify-between"
              >
                <span>Open Fiverr Portfolio</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </Button>
              <Button
                href={FIVERR_PROOF_LINKS.profileUrl}
                target="_blank"
                rel="noopener noreferrer"
                variant="secondary"
                size="md"
                className="w-full justify-between"
              >
                <span>Inspect Fiverr Profile</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </Button>
              <a
                href="/contact/"
                onClick={(e) => handleLink(e, '/contact/')}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 text-xs font-semibold text-[#57626c] hover:text-[#003b4f] underline underline-offset-4"
              >
                <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Request relevant project examples by email</span>
              </a>
            </div>
          </div>
        </div>
      </section>

      <CtaSection
        id="portfolio-cta"
        eyebrow="Start a Project Conversation"
        headline="Discuss Your Website, Store or Custom Build"
        description="Share your goals, existing platform, and technical priorities for a clear written scoping reply or UK consultation call."
        mailtoSubject="Portfolio & Project Scoping Enquiry"
        primaryButtonLabel="Book a Consultation"
        contactRouteHref="/contact/"
        contactRouteLabel="Visit Contact Page"
        onNavigatePath={onNavigatePath}
      />
    </article>
  );
}
