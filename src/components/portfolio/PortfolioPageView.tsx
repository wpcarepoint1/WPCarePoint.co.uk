import { useEffect, useMemo, useState, type MouseEvent } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  CalendarCheck,
  CheckCircle2,
  FolderKanban,
  Mail,
  ShieldCheck,
} from 'lucide-react';
import { BRAND_INFO, FIVERR_PROOF_LINKS } from '../../data/homepageData';
import { STUDIO_IMAGES } from '../../data/imageSeoData';
import { fetchPublicPortfolioProjects } from '../../lib/portfolioClient';
import {
  getActivePortfolioCategories,
  isSafeHttpUrl,
  PORTFOLIO_ATTRIBUTION_LABELS,
  PORTFOLIO_PAGE_SEO,
  type PortfolioCategory,
  type PublicPortfolioCaseStudy,
} from '../../lib/portfolioTypes';
import { prefetchRoute } from '../../routeLoader';
import { applyRouteSeo } from '../../utils/routeSeo';
import { Button } from '../ui/Button';
import { CtaSection } from '../ui/CtaSection';

interface PortfolioPageViewProps {
  onNavigateHome: (hash?: string) => void;
  onNavigatePath: (path: string) => void;
}

const SERVICE_LABEL_BY_ROUTE: Record<string, string> = {
  '/services/website-development/': 'Website Development',
  '/services/ecommerce-development/': 'eCommerce & WooCommerce',
  '/services/ai-business-automation/': 'AI & Automation',
  '/services/website-care-support/': 'Website Care & Support',
  '/services/ai-search-optimisation/': 'SEO & AI Search',
  '/wordpress-speed-optimisation/': 'Speed Optimisation',
  '/services/search-engine-optimisation/': 'Technical SEO',
  '/services/custom-web-solutions-integrations/': 'Custom Integrations',
  '/services/ai-powered-website-development/': 'AI-Powered Websites',
  '/services/branding-brand-identity/': 'Branding & Identity',
  '/services/digital-marketing-online-growth/': 'Digital Growth',
  '/services/cybersecurity-website-protection/': 'Website Security',
  '/services/booking-appointment-systems/': 'Booking Systems',
  '/services/ai-chatbot-development/': 'AI Chatbots',
  '/services/custom-software-development/': 'Custom Software',
  '/services/erp-business-management-systems/': 'ERP & Business Systems',
  '/services/mobile-app-development/': 'Mobile Apps',
  '/industries/healthcare-solutions/': 'Healthcare Solutions',
};

export function PortfolioPageView({
  onNavigateHome,
  onNavigatePath,
}: PortfolioPageViewProps) {
  const [projects, setProjects] = useState<PublicPortfolioCaseStudy[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [activeCategory, setActiveCategory] = useState<'all' | PortfolioCategory>('all');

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

  const visibleProjects = useMemo(() => {
    if (activeCategory === 'all') return projects;
    return projects.filter((p) => p.category === activeCategory);
  }, [projects, activeCategory]);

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

  return (
    <article className="bg-white">
      {/* Hero */}
      <section className="relative overflow-hidden bg-[#f7f9fa] border-b border-[#dde6eb] pt-24 pb-16 sm:pt-28 lg:pt-32 lg:pb-20">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(0,178,212,0.12),transparent_48%)]"
        />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-2 text-xs text-[#57626c]">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onNavigateHome();
              }}
              className="hover:text-[#00749c] transition-colors"
            >
              Home
            </a>
            <span aria-hidden="true">/</span>
            <span className="font-semibold text-[#003b4f]" aria-current="page">
              Portfolio
            </span>
          </nav>

          <div className="max-w-3xl space-y-5">
            <p className="inline-flex items-center gap-2 text-xs font-mono font-semibold uppercase tracking-[0.14em] text-[#00749c]">
              <FolderKanban className="h-4 w-4" aria-hidden="true" />
              <span>{PORTFOLIO_PAGE_SEO.eyebrow}</span>
            </p>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-[-0.03em] text-[#003b4f] text-balance leading-[1.12]">
              {PORTFOLIO_PAGE_SEO.headline}
            </h1>
            <p className="text-base sm:text-lg text-[#57626c] leading-relaxed">
              Every project published here passes evidence verification, accurate source attribution, and client publication approval—covering website development, WordPress, WooCommerce, redesigns, speed optimisation, and custom web applications.
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-3">
              <Button
                href="/book-appointment/?track=project-scoping"
                onMouseEnter={() => prefetchRoute('/book-appointment/')}
                onClick={(e: MouseEvent<HTMLAnchorElement>) =>
                  handleLink(e, '/book-appointment/?track=project-scoping')
                }
                variant="primary"
                size="md"
                className="gap-2"
              >
                <CalendarCheck className="h-4 w-4" aria-hidden="true" />
                <span>Book a Consultation</span>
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
        </div>
      </section>

      {/* Main Verified Portfolio Section */}
      <section className="py-14 sm:py-16 lg:py-20 bg-white border-b border-[#dde6eb]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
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
              {/* Only show filters for categories containing published projects */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-[#dde6eb] pb-5">
                <div
                  role="tablist"
                  aria-label="Filter portfolio by category"
                  className="flex flex-wrap gap-2"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeCategory === 'all'}
                    onClick={() => setActiveCategory('all')}
                    className={`min-h-[40px] rounded-xl px-4 py-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                      activeCategory === 'all'
                        ? 'bg-[#003b4f] text-white'
                        : 'bg-[#f4f8fa] text-[#003b4f] hover:bg-[#e5f1f6] border border-[#d6e2e8]'
                    }`}
                  >
                    All Projects ({projects.length})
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
                        className={`min-h-[40px] rounded-xl px-4 py-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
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
                <p className="text-xs font-mono text-[#57626c]">
                  Showing {visibleProjects.length} verified case {visibleProjects.length === 1 ? 'study' : 'studies'}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-7">
                {visibleProjects.map((project) => {
                  const primaryServiceRoute = project.relatedServiceRoutes[0];
                  const primaryServiceLabel = primaryServiceRoute
                    ? SERVICE_LABEL_BY_ROUTE[primaryServiceRoute] || 'Web Development'
                    : null;
                  return (
                    <article
                      key={project.slug}
                      className="group flex flex-col justify-between rounded-2xl border border-[#d6e2e8] bg-white hover:border-[#00749c]/70 overflow-hidden shadow-[0_12px_30px_-24px_rgba(0,59,79,0.22)] transition-[border-color,box-shadow,transform] duration-200 hover:-translate-y-0.5"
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
                            width={800}
                            height={500}
                            loading="lazy"
                            decoding="async"
                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                          />
                        </a>

                        <div className="p-5 sm:p-6 space-y-3">
                          <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
                            <span className="font-semibold uppercase tracking-wider text-[#00749c]">
                              {project.category}
                            </span>
                            {primaryServiceLabel && (
                              <>
                                <span aria-hidden="true" className="text-[#57626c]">·</span>
                                <span className="text-[#57626c]">{primaryServiceLabel}</span>
                              </>
                            )}
                          </div>

                          <h2 className="text-lg font-semibold text-[#003b4f] leading-snug">
                            <a
                              href={`/portfolio/${project.slug}/`}
                              onClick={(e) => handleLink(e, `/portfolio/${project.slug}/`)}
                              className="hover:text-[#00749c] transition-colors"
                            >
                              {project.title}
                            </a>
                          </h2>

                          <p className="text-sm text-[#57626c] leading-relaxed line-clamp-3">
                            {project.summary}
                          </p>

                          {project.technologies.length > 0 && (
                            <p className="text-xs font-mono text-[#003b4f] pt-1">
                              {project.technologies.slice(0, 4).join(' · ')}
                            </p>
                          )}

                          <p className="text-[11px] text-[#57626c]">
                            Attribution: {PORTFOLIO_ATTRIBUTION_LABELS[project.attributionType]}
                          </p>
                        </div>
                      </div>

                      <div className="px-5 sm:px-6 pb-5 pt-3 border-t border-[#eef3f6] flex items-center justify-between gap-3">
                        <a
                          href={`/portfolio/${project.slug}/`}
                          onClick={(e) => handleLink(e, `/portfolio/${project.slug}/`)}
                          className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-semibold text-[#00749c] hover:text-[#003b4f] transition-colors"
                        >
                          <span>Read Case Study</span>
                          <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </a>
                        {project.externalUrl && isSafeHttpUrl(project.externalUrl) && (
                          <a
                            href={project.externalUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-[40px] items-center gap-1 text-xs font-semibold text-[#57626c] hover:text-[#003b4f] transition-colors"
                          >
                            <span>Live Site</span>
                            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </a>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="rounded-3xl border border-[#d6e2e8] bg-[#f7f9fa] p-6 sm:p-10 space-y-6">
              <div className="max-w-3xl space-y-3">
                <p className="text-xs font-mono font-semibold uppercase tracking-[0.14em] text-[#00749c]">
                  Verification-First Publication
                </p>
                <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#003b4f]">
                  Case studies are published strictly after verification and client permission.
                </h2>
                <p className="text-sm sm:text-base text-[#57626c] leading-relaxed">
                  We do not publish placeholder builds, synthetic screenshots, or unverified client claims. Individual WPCarePoint and approved founder-led project case studies appear on this page once screenshots, technical stacks, and written publication permissions are confirmed.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
                {[
                  {
                    title: 'Evidence Checked',
                    text: 'Every published project records its actual implementation, verified stack, and source attribution.',
                  },
                  {
                    title: 'Client Privacy Respected',
                    text: 'Confidential engagements remain unpublished or anonymised with approved titles and redacted imagery.',
                  },
                  {
                    title: 'Direct Examples Available',
                    text: 'Request relevant anonymised walkthroughs during a scoping reply or consultation call.',
                  },
                ].map((item) => (
                  <div
                    key={item.title}
                    className="rounded-2xl border border-[#dde6eb] bg-white p-5 space-y-2"
                  >
                    <CheckCircle2 className="h-4 w-4 text-[#00749c]" aria-hidden="true" />
                    <h3 className="text-sm font-semibold text-[#003b4f]">{item.title}</h3>
                    <p className="text-xs sm:text-sm text-[#57626c] leading-relaxed">
                      {item.text}
                    </p>
                  </div>
                ))}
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
              <div className="inline-flex items-center gap-2 text-xs font-mono font-semibold uppercase tracking-[0.14em] text-[#00749c]">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                <span>Separate External Profile Reference · Fiverr @hdhiren</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#003b4f]">
                Founder-led freelance history on Fiverr
              </h2>
              <p className="text-sm sm:text-base text-[#57626c] leading-relaxed">
                Alongside direct WPCarePoint UK agency engagements, you can inspect the founder’s separate public Fiverr profile and portfolio directly at source. Fiverr listings and feedback are external profile information—kept separate from direct WPCarePoint website testimonials and never converted into agency project counts or synthetic review widgets.
              </p>
              <p className="text-xs text-[#57626c]">
                Please verify live figures and availability directly on Fiverr before relying on them.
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
        description="Share your goals, existing platform, and any technical priorities for a clear written scoping reply or consultation call."
        mailtoSubject="Portfolio & Project Scoping Enquiry"
        primaryButtonLabel="Book a Consultation"
        contactRouteHref="/contact/"
        contactRouteLabel="Visit Contact Page"
        onNavigatePath={onNavigatePath}
      />
    </article>
  );
}
