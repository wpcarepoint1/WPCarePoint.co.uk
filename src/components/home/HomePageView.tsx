import { ArrowRight } from 'lucide-react';
import { STUDIO_IMAGES } from '../../data/imageSeoData';
import { prefetchRoute } from '../../routeLoader';
import { HeroSection } from '../sections/HeroSection';
import { ServicesSections } from '../sections/ServicesSections';
import { TrustAndProcessSections } from '../sections/TrustAndProcessSections';
import { CtaSection } from '../ui/CtaSection';
import { ResponsivePicture } from '../ui/ResponsivePicture';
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
  const handleInternalLink = (
    event: React.MouseEvent<HTMLAnchorElement>,
    path: string
  ) => {
    event.preventDefault();
    onNavigatePath(path);
  };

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

      {/* Verified Portfolio Preview Strip */}
      <section
        aria-labelledby="home-portfolio-strip-heading"
        className="bg-white border-t border-[#dde6eb] py-12 sm:py-14"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row md:items-center md:justify-between gap-5">
          <div className="max-w-2xl space-y-1.5">
            <p className="text-xs font-mono font-semibold uppercase tracking-[0.14em] text-[#00749c]">
              Verified Portfolio
            </p>
            <h2
              id="home-portfolio-strip-heading"
              className="text-2xl sm:text-3xl font-semibold tracking-[-0.02em] text-[#003b4f]"
            >
              Our work: websites, eCommerce &amp; digital solutions.
            </h2>
            <p className="text-sm sm:text-[15px] text-[#57626c]">
              Explore published project case studies verified for evidence and client approval—kept distinct from our separate Fiverr profile reference above.
            </p>
          </div>
          <a
            href="/portfolio/"
            onMouseEnter={() => prefetchRoute('/portfolio/')}
            onFocus={() => prefetchRoute('/portfolio/')}
            onClick={(e) => handleInternalLink(e, '/portfolio/')}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#003b4f] hover:bg-[#00749c] text-white px-5 py-2.5 text-sm font-semibold transition-colors shrink-0"
          >
            <span>View Portfolio</span>
            <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
          </a>
        </div>
      </section>

      {/* Direct discovery strip for Agency Partnerships & UK Technical Guides */}
      <section
        aria-labelledby="agency-and-guides-heading"
        className="bg-[#f7f9fa] border-t border-[#dde6eb] py-16 md:py-20"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mx-auto text-center mb-9 md:mb-11">
            <div className="inline-flex items-center gap-3.5">
              <span aria-hidden="true" className="h-px w-8 bg-[#dde6eb]" />
              <p className="text-xs font-mono font-semibold uppercase tracking-[0.14em] text-[#00749c]">
                Partnerships &amp; Guides
              </p>
              <span aria-hidden="true" className="h-px w-8 bg-[#dde6eb]" />
            </div>
            <h2
              id="agency-and-guides-heading"
              className="mt-3 text-3xl sm:text-4xl font-semibold tracking-[-0.03em] text-[#003b4f] text-balance"
            >
              For UK agencies and site owners.
            </h2>
          </div>

          <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-7">
            <article className="group wpc-studio-card flex flex-col justify-between rounded-3xl bg-white border border-[#d6e2e8] hover:border-[#00749c]/60 p-6 sm:p-7 shadow-[0_14px_34px_-24px_rgba(0,59,79,0.22)]">
              <div>
                <a
                  href="/white-label-wordpress-support-uk/"
                  aria-hidden="true"
                  tabIndex={-1}
                  onClick={(e) =>
                    handleInternalLink(e, '/white-label-wordpress-support-uk/')
                  }
                  className="block rounded-xl focus-visible:outline-none"
                >
                  <ResponsivePicture
                    asset={STUDIO_IMAGES.whiteLabelStudio}
                    priority="lazy"
                    aspectClass="aspect-[16/9]"
                    sizes="(max-width: 768px) 100vw, 50vw"
                    figureClassName="mb-6 group rounded-xl overflow-hidden border border-[#e9eff2] bg-[#eef3f6]"
                    captionClassName="px-4 py-2.5 bg-[#f7f9fa] border-t border-[#e9eff2] text-xs font-medium text-[#57626c]"
                  />
                </a>
                <p className="text-xs font-mono font-semibold uppercase tracking-[0.14em] text-[#00749c]">
                  Agency Partnerships
                </p>
                <h3 className="mt-2.5 text-xl font-bold text-[#003b4f]">
                  White-Label WordPress Support UK
                </h3>
                <p className="mt-2.5 text-sm sm:text-[15px] leading-relaxed text-[#57626c]">
                  Confidential WordPress &amp; WooCommerce delivery under NDA.
                </p>
              </div>
              <div className="mt-5 pt-4 border-t border-[#e9eff2] flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs font-mono text-[#57626c]">
                  Enquire for Partner Pricing
                </span>
                <a
                  href="/white-label-wordpress-support-uk/"
                  onMouseEnter={() => prefetchRoute('/white-label-wordpress-support-uk/')}
                  onFocus={() => prefetchRoute('/white-label-wordpress-support-uk/')}
                  onClick={(e) =>
                    handleInternalLink(e, '/white-label-wordpress-support-uk/')
                  }
                  className="inline-flex min-h-[44px] items-center gap-2 text-sm font-semibold text-[#00749c] hover:text-[#003b4f] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] rounded-md px-1"
                >
                  <span>Explore White-Label Support</span>
                  <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                </a>
              </div>
            </article>

            <article className="group wpc-studio-card flex flex-col justify-between rounded-3xl bg-white border border-[#d6e2e8] hover:border-[#00749c]/60 p-6 sm:p-7 shadow-[0_14px_34px_-24px_rgba(0,59,79,0.22)]">
              <div>
                <a
                  href="/blog/"
                  aria-hidden="true"
                  tabIndex={-1}
                  onClick={(e) => handleInternalLink(e, '/blog/')}
                  className="block rounded-xl focus-visible:outline-none"
                >
                  <ResponsivePicture
                    asset={STUDIO_IMAGES.gutenbergSystem}
                    priority="lazy"
                    aspectClass="aspect-[16/9]"
                    sizes="(max-width: 768px) 100vw, 50vw"
                    figureClassName="mb-6 group rounded-xl overflow-hidden border border-[#e9eff2] bg-[#eef3f6]"
                    captionClassName="px-4 py-2.5 bg-[#f7f9fa] border-t border-[#e9eff2] text-xs font-medium text-[#57626c]"
                  />
                </a>
                <p className="text-xs font-mono font-semibold uppercase tracking-[0.14em] text-[#00749c]">
                  Engineering Blog
                </p>
                <h3 className="mt-2.5 text-xl font-bold text-[#003b4f]">
                  UK WordPress &amp; WooCommerce Guides
                </h3>
                <p className="mt-2.5 text-sm sm:text-[15px] leading-relaxed text-[#57626c]">
                  Practical checklists for staging updates, speed, and UK eCommerce.
                </p>
                <ul className="mt-3.5 flex flex-wrap gap-x-5 gap-y-2 text-sm">
                  <li>
                    <a
                      href="/blog/wordpress-maintenance-checklist-uk/"
                      onMouseEnter={() =>
                        prefetchRoute('/blog/wordpress-maintenance-checklist-uk/')
                      }
                      onFocus={() =>
                        prefetchRoute('/blog/wordpress-maintenance-checklist-uk/')
                      }
                      onClick={(e) =>
                        handleInternalLink(
                          e,
                          '/blog/wordpress-maintenance-checklist-uk/'
                        )
                      }
                      className="text-[#003b4f] hover:text-[#00749c] underline decoration-[#cbd8df] underline-offset-4 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] rounded"
                    >
                      UK WordPress Maintenance Checklist
                    </a>
                  </li>
                  <li>
                    <a
                      href="/blog/woocommerce-core-web-vitals-guide-uk/"
                      onMouseEnter={() =>
                        prefetchRoute('/blog/woocommerce-core-web-vitals-guide-uk/')
                      }
                      onFocus={() =>
                        prefetchRoute('/blog/woocommerce-core-web-vitals-guide-uk/')
                      }
                      onClick={(e) =>
                        handleInternalLink(
                          e,
                          '/blog/woocommerce-core-web-vitals-guide-uk/'
                        )
                      }
                      className="text-[#003b4f] hover:text-[#00749c] underline decoration-[#cbd8df] underline-offset-4 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] rounded"
                    >
                      WooCommerce Core Web Vitals Guide UK
                    </a>
                  </li>
                </ul>
              </div>
              <div className="mt-5 pt-4 border-t border-[#e9eff2] flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs font-mono text-[#57626c]">
                  Markdown · RSS Feed
                </span>
                <a
                  href="/blog/"
                  onMouseEnter={() => prefetchRoute('/blog/')}
                  onFocus={() => prefetchRoute('/blog/')}
                  onClick={(e) => handleInternalLink(e, '/blog/')}
                  className="inline-flex min-h-[44px] items-center gap-2 text-sm font-semibold text-[#00749c] hover:text-[#003b4f] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] rounded-md px-1"
                >
                  <span>Read All Guides</span>
                  <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                </a>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* Section 10: Contact CTA */}
      <CtaSection
        contactRouteHref="/contact/"
        contactRouteLabel="View Consultation Guides"
        onNavigatePath={onNavigatePath}
      />
    </div>
  );
}
