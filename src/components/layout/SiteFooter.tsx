import { ArrowUp, Mail, MapPin } from 'lucide-react';
import { useSiteContent } from '../../context/SiteContentContext';
import { prefetchRoute } from '../../routeLoader';
import {
  FadeInUpOnScroll,
  StaggerItem,
  usePrefersReducedMotion,
} from '../MotionPrimitives';
import { AnimatedCopyButton } from '../ui/AnimatedCopyButton';
import { BrandLogo } from '../ui/BrandLogo';

interface SiteFooterProps {
  onNavigateHome: (hash?: string) => void;
  onNavigatePath?: (path: string) => void;
}

const FOOTER_LINK_CLASS =
  'wpc-footer-link inline-flex min-h-[44px] md:min-h-[26px] py-1 md:py-0.5 items-center hover:text-[#5ce1f7] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5ce1f7] rounded-md';

export function SiteFooter({ onNavigateHome, onNavigatePath }: SiteFooterProps) {
  const { brand } = useSiteContent();
  const reducedMotion = usePrefersReducedMotion();

  const handleAnchor = (hash: string) => {
    onNavigateHome(hash);
  };

  const handleRoute = (path: string, fallbackHash: string) => {
    if (onNavigatePath) {
      onNavigatePath(path);
    } else {
      onNavigateHome(fallbackHash);
    }
  };

  const handleBackToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: reducedMotion ? 'auto' : 'smooth',
    });
  };

  return (
    <footer className="bg-[#003b4f] text-white border-t border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 lg:py-16">
        {/* 4 Concise Agency Footer Groups with Staggered Reveal */}
        <FadeInUpOnScroll className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 lg:gap-12 pb-10 border-b border-white/15">
          {/* Group 1: Brand & Official Contact */}
          <StaggerItem index={0} className="lg:col-span-4 space-y-4">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onNavigateHome();
              }}
              className="group inline-flex min-h-[44px] items-center gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00b2d4] rounded-xl"
            >
              <BrandLogo
                size={38}
                surface="dark"
                className="transition-transform duration-200 group-hover:scale-105 group-focus-visible:scale-105"
              />
              <span className="font-display text-xl font-semibold tracking-tight text-white">
                {brand.name}
              </span>
            </a>

            <p className="text-sm text-white/80 leading-relaxed max-w-sm">
              {brand.positioning}. {brand.tagline}
            </p>

            <div className="pt-2 space-y-2 text-xs text-white/80">
              <p className="flex items-start gap-2 leading-relaxed">
                <MapPin
                  className="h-3.5 w-3.5 text-[#5ce1f7] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span>{brand.address}</span>
              </p>
              <div className="flex flex-wrap items-center gap-2.5">
                <a
                  href={`mailto:${brand.email}`}
                  className="wpc-footer-link inline-flex min-h-[44px] md:min-h-[26px] py-1 md:py-0.5 items-center gap-2 text-[#5ce1f7] hover:text-white font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5ce1f7] rounded-md"
                >
                  <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{brand.email}</span>
                </a>
                <AnimatedCopyButton
                  textToCopy={brand.email}
                  label="Copy"
                  copiedLabel="Copied"
                  variant="subtleOnDark"
                  size="sm"
                  ariaLabel="Copy WPCarePoint email address"
                />
              </div>
              <p className="text-white/80">Email enquiries only · United Kingdom</p>
            </div>
          </StaggerItem>

          {/* Group 2: Four Service Categories & Flagship Tracks */}
          <StaggerItem index={1} className="lg:col-span-3 space-y-3">
            <nav aria-labelledby="footer-services-heading" className="space-y-3">
              <h2
                id="footer-services-heading"
                className="text-xs font-mono font-semibold uppercase tracking-[0.12em] text-[#5ce1f7]"
              >
                Services
              </h2>
              <ul className="space-y-1 md:space-y-2.5 text-sm text-white/80">
                <li>
                  <a
                    href="/services/"
                    onMouseEnter={() => prefetchRoute('/services/')}
                    onFocus={() => prefetchRoute('/services/')}
                    onPointerDown={() => prefetchRoute('/services/')}
                    onClick={(e) => {
                      e.preventDefault();
                      handleRoute('/services/', '#services-overview');
                    }}
                    className={FOOTER_LINK_CLASS}
                  >
                    View All Services
                  </a>
                </li>
                <li>
                  <a
                    href="/technology-solutions/"
                    onMouseEnter={() => prefetchRoute('/technology-solutions/')}
                    onFocus={() => prefetchRoute('/technology-solutions/')}
                    onPointerDown={() => prefetchRoute('/technology-solutions/')}
                    onClick={(e) => {
                      e.preventDefault();
                      handleRoute('/technology-solutions/', '#services-overview');
                    }}
                    className={FOOTER_LINK_CLASS}
                  >
                    Technology Solutions
                  </a>
                </li>
                <li>
                  <a
                    href="/services/#cat-wordpress"
                    onMouseEnter={() => prefetchRoute('/services/')}
                    onFocus={() => prefetchRoute('/services/')}
                    onClick={(e) => {
                      e.preventDefault();
                      handleRoute('/services/#cat-wordpress', '#services-overview');
                    }}
                    className={FOOTER_LINK_CLASS}
                  >
                    WordPress
                  </a>
                </li>
                <li>
                  <a
                    href="/services/#cat-business-solutions"
                    onMouseEnter={() => prefetchRoute('/services/')}
                    onFocus={() => prefetchRoute('/services/')}
                    onClick={(e) => {
                      e.preventDefault();
                      handleRoute('/services/#cat-business-solutions', '#services-overview');
                    }}
                    className={FOOTER_LINK_CLASS}
                  >
                    Business Solutions
                  </a>
                </li>
                <li>
                  <a
                    href="/services/#cat-security-care"
                    onMouseEnter={() => prefetchRoute('/services/')}
                    onFocus={() => prefetchRoute('/services/')}
                    onClick={(e) => {
                      e.preventDefault();
                      handleRoute('/services/#cat-security-care', '#services-overview');
                    }}
                    className={FOOTER_LINK_CLASS}
                  >
                    Security &amp; Care
                  </a>
                </li>
                <li>
                  <a
                    href="/services/#cat-industries"
                    onMouseEnter={() => prefetchRoute('/services/')}
                    onFocus={() => prefetchRoute('/services/')}
                    onClick={(e) => {
                      e.preventDefault();
                      handleRoute('/services/#cat-industries', '#services-overview');
                    }}
                    className={FOOTER_LINK_CLASS}
                  >
                    Industries
                  </a>
                </li>
                <li>
                  <a
                    href="/services/ecommerce-development/"
                    onMouseEnter={() => prefetchRoute('/services/ecommerce-development/')}
                    onFocus={() => prefetchRoute('/services/ecommerce-development/')}
                    onPointerDown={() => prefetchRoute('/services/ecommerce-development/')}
                    onClick={(e) => {
                      e.preventDefault();
                      handleRoute('/services/ecommerce-development/', '#ecommerce-development');
                    }}
                    className={FOOTER_LINK_CLASS}
                  >
                    WooCommerce Development
                  </a>
                </li>
                <li>
                  <a
                    href="/services/cybersecurity-website-protection/"
                    onMouseEnter={() => prefetchRoute('/services/cybersecurity-website-protection/')}
                    onFocus={() => prefetchRoute('/services/cybersecurity-website-protection/')}
                    onPointerDown={() => prefetchRoute('/services/cybersecurity-website-protection/')}
                    onClick={(e) => {
                      e.preventDefault();
                      handleRoute('/services/cybersecurity-website-protection/', '#services-overview');
                    }}
                    className={FOOTER_LINK_CLASS}
                  >
                    Website Security
                  </a>
                </li>
                <li>
                  <a
                    href="/wordpress-speed-optimisation/"
                    onMouseEnter={() => prefetchRoute('/wordpress-speed-optimisation/')}
                    onFocus={() => prefetchRoute('/wordpress-speed-optimisation/')}
                    onPointerDown={() => prefetchRoute('/wordpress-speed-optimisation/')}
                    onClick={(e) => {
                      e.preventDefault();
                      handleRoute('/wordpress-speed-optimisation/', '#seo-ai-search');
                    }}
                    className={FOOTER_LINK_CLASS}
                  >
                    Speed &amp; Performance
                  </a>
                </li>
              </ul>
            </nav>
          </StaggerItem>

          {/* Group 3: Care & Delivery */}
          <StaggerItem index={2} className="lg:col-span-3 space-y-3">
            <nav aria-labelledby="footer-agency-heading" className="space-y-3">
              <h2
                id="footer-agency-heading"
                className="text-xs font-mono font-semibold uppercase tracking-[0.12em] text-[#5ce1f7]"
              >
                Agency &amp; Care
              </h2>
              <ul className="space-y-1 md:space-y-2.5 text-sm text-white/80">
              <li>
                <a
                  href="/about/"
                  onMouseEnter={() => prefetchRoute('/about/')}
                  onFocus={() => prefetchRoute('/about/')}
                  onPointerDown={() => prefetchRoute('/about/')}
                  onClick={(e) => {
                    e.preventDefault();
                    handleRoute('/about/', '#why-wpcarepoint');
                  }}
                  className={FOOTER_LINK_CLASS}
                >
                  About WPCarePoint
                </a>
              </li>
              <li>
                <a
                  href="/portfolio/"
                  onMouseEnter={() => prefetchRoute('/portfolio/')}
                  onFocus={() => prefetchRoute('/portfolio/')}
                  onPointerDown={() => prefetchRoute('/portfolio/')}
                  onClick={(e) => {
                    e.preventDefault();
                    handleRoute('/portfolio/', '#portfolio-preview');
                  }}
                  className={FOOTER_LINK_CLASS}
                >
                  Portfolio &amp; Case Studies
                </a>
              </li>
              <li>
                <a
                  href="/white-label-wordpress-support-uk/"
                  onMouseEnter={() => prefetchRoute('/white-label-wordpress-support-uk/')}
                  onFocus={() => prefetchRoute('/white-label-wordpress-support-uk/')}
                  onPointerDown={() => prefetchRoute('/white-label-wordpress-support-uk/')}
                  onClick={(e) => {
                    e.preventDefault();
                    handleRoute('/white-label-wordpress-support-uk/', '#website-care');
                  }}
                  className={FOOTER_LINK_CLASS}
                >
                  White-Label Partner Support
                </a>
              </li>
              <li>
                <a
                  href="/blog/"
                  onMouseEnter={() => prefetchRoute('/blog/')}
                  onFocus={() => prefetchRoute('/blog/')}
                  onPointerDown={() => prefetchRoute('/blog/')}
                  onClick={(e) => {
                    e.preventDefault();
                    handleRoute('/blog/', '#services-overview');
                  }}
                  className={FOOTER_LINK_CLASS}
                >
                  Blog &amp; UK Guides
                </a>
              </li>
              <li>
                <a
                  href="/#why-wpcarepoint"
                  onClick={(e) => {
                    e.preventDefault();
                    handleAnchor('#why-wpcarepoint');
                  }}
                  className={FOOTER_LINK_CLASS}
                >
                  Why Choose WPCarePoint
                </a>
              </li>
              <li>
                <a
                  href="/#our-process"
                  onClick={(e) => {
                    e.preventDefault();
                    handleAnchor('#our-process');
                  }}
                  className={FOOTER_LINK_CLASS}
                >
                  Working Process
                </a>
              </li>
              <li>
                <a
                  href="/#quick-fix"
                  onClick={(e) => {
                    e.preventDefault();
                    handleAnchor('#quick-fix');
                  }}
                  className={FOOTER_LINK_CLASS}
                >
                  WordPress Quick Fix
                </a>
              </li>
              <li>
                <a
                  href="/#portfolio-preview"
                  onClick={(e) => {
                    e.preventDefault();
                    handleAnchor('#portfolio-preview');
                  }}
                  className={FOOTER_LINK_CLASS}
                >
                  Fiverr Portfolio
                </a>
              </li>
              <li>
                <a
                  href="/#testimonials"
                  onClick={(e) => {
                    e.preventDefault();
                    handleAnchor('#testimonials');
                  }}
                  className={FOOTER_LINK_CLASS}
                >
                  Client Reviews
                </a>
              </li>
              </ul>
            </nav>
          </StaggerItem>

          {/* Group 4: Support & Standards */}
          <StaggerItem index={3} className="lg:col-span-2 space-y-3">
            <nav aria-labelledby="footer-standards-heading" className="space-y-3">
              <h2
                id="footer-standards-heading"
                className="text-xs font-mono font-semibold uppercase tracking-[0.12em] text-[#5ce1f7]"
              >
                Standards
              </h2>
              <ul className="space-y-1 md:space-y-2.5 text-sm text-white/80">
              <li>
                <a
                  href="/#faq"
                  onClick={(e) => {
                    e.preventDefault();
                    handleAnchor('#faq');
                  }}
                  className={FOOTER_LINK_CLASS}
                >
                  FAQ
                </a>
              </li>
              <li>
                <a
                  href="/book-appointment/"
                  onMouseEnter={() => prefetchRoute('/book-appointment/')}
                  onFocus={() => prefetchRoute('/book-appointment/')}
                  onPointerDown={() => prefetchRoute('/book-appointment/')}
                  onClick={(e) => {
                    e.preventDefault();
                    handleRoute('/book-appointment/', '#contact');
                  }}
                  className={FOOTER_LINK_CLASS}
                >
                  Book an Appointment
                </a>
              </li>
              <li>
                <a
                  href="/contact/"
                  onMouseEnter={() => prefetchRoute('/contact/')}
                  onFocus={() => prefetchRoute('/contact/')}
                  onPointerDown={() => prefetchRoute('/contact/')}
                  onClick={(e) => {
                    e.preventDefault();
                    handleRoute('/contact/', '#contact');
                  }}
                  className={FOOTER_LINK_CLASS}
                >
                  Contact WPCarePoint
                </a>
              </li>
              <li>
                <a
                  href="/site-map/"
                  onMouseEnter={() => prefetchRoute('/site-map/')}
                  onFocus={() => prefetchRoute('/site-map/')}
                  onPointerDown={() => prefetchRoute('/site-map/')}
                  onClick={(e) => {
                    e.preventDefault();
                    handleRoute('/site-map/', '#services-overview');
                  }}
                  className={FOOTER_LINK_CLASS}
                >
                  Site Map
                </a>
              </li>
              <li className="text-xs text-white/80 pt-2">UK GDPR &amp; PECR Ready</li>
              <li className="text-xs text-white/80">WCAG 2.2 AA Focus</li>
              </ul>
            </nav>
          </StaggerItem>
        </FadeInUpOnScroll>

        <div className="pt-7 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 text-xs text-white/80">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <p>© {new Date().getFullYear()} {brand.name} · wpcarepoint.co.uk</p>
            <a
              href="#admin"
              className="inline-flex min-h-[44px] sm:min-h-[28px] items-center text-white/85 hover:text-[#5ce1f7] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5ce1f7] rounded"
            >
              Admin
            </a>
          </div>
          <div className="flex flex-wrap items-center justify-between sm:justify-end gap-3.5 sm:gap-5">
            <p>{brand.tagline}</p>
            <button
              type="button"
              onClick={handleBackToTop}
              className="group inline-flex min-h-[44px] sm:min-h-[36px] items-center gap-2 rounded-full border border-white/20 bg-white/[0.04] hover:bg-white/10 hover:border-[#00b2d4] px-3.5 py-1.5 text-xs font-semibold text-white transition-[background-color,border-color,color] duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00b2d4] cursor-pointer"
            >
              <span>Back to top</span>
              <span
                aria-hidden="true"
                className="h-5 w-5 rounded-full bg-white/15 inline-flex items-center justify-center transition-transform duration-200 group-hover:-translate-y-0.5 group-focus-visible:-translate-y-0.5"
              >
                <ArrowUp className="h-3 w-3" />
              </span>
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
