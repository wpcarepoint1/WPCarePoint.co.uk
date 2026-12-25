import { useState, type CSSProperties, type MouseEvent } from 'react';
import { ArrowRight, ArrowUpRight, Layers } from 'lucide-react';
import { BRAND_INFO, HERO_COMMITMENTS } from '../../data/homepageData';
import { useSiteContent } from '../../context/SiteContentContext';
import { reportConversionEvent } from '../../lib/visitorTelemetry';
import { prefetchRoute } from '../../routeLoader';
import { AuroraTextEffect } from '../home/AuroraTextEffect';
import { HeroMascot3D } from '../home/HeroMascot3D';
import { BorderBeam } from '../ui/BorderBeam';
import { Button } from '../ui/Button';
import { InteractiveTiltFrame } from '../ui/InteractiveTiltFrame';
import { SpotlightCard } from '../ui/SpotlightCard';
import { buildWebpSrcSet } from '../../utils/responsiveImage';

interface HeroSectionProps {
  onJumpToSection: (hash: string) => void;
  onNavigatePath?: (path: string) => void;
}

const HERO_CAPABILITIES = [
  'WordPress Engineering',
  'WooCommerce Retail',
  'Core Web Vitals Speed',
  'Technical SEO & AI Search',
  'Staging-First Delivery',
  'Full Code Ownership',
  'UK GDPR & WCAG 2.2 AA',
] as const;

export function HeroSection({ onJumpToSection, onNavigatePath }: HeroSectionProps) {
  const { brand } = useSiteContent();
  const [imgFailed, setImgFailed] = useState(false);
  const [archFailed, setArchFailed] = useState(false);
  const [workFailed, setWorkFailed] = useState(false);
  const isDefaultHeadline = brand.heroHeadline === BRAND_INFO.heroHeadline;

  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-[#f7f9fa] via-[#f7f9fa] to-white bg-architectural-grid border-b border-[#dde6eb]">
      {/* Selected subtle decorative accent frame & radial ambient bloom (desktop only, disabled on reduced motion) */}
      <div
        aria-hidden="true"
        className="wpc-hero-glow pointer-events-none hidden lg:block absolute -top-20 right-[max(0rem,calc(50%-42rem))] h-[380px] w-[380px] rounded-full"
      />
      <div
        aria-hidden="true"
        className="wpc-float-ambient pointer-events-none hidden lg:block absolute top-14 right-[max(2rem,calc(50%-39rem))] h-44 w-44 rounded-full border border-[#00749c]/15 bg-[radial-gradient(circle,rgba(0,178,212,0.08)_0%,rgba(0,178,212,0)_70%)]"
      />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 pt-8 pb-12 sm:pt-12 sm:pb-20 lg:pt-14 lg:pb-24">
        {/* Tier 1: Editorial Statement + Interactive 3D Companion Showcase */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 sm:gap-10 lg:gap-10 items-center">
          <div className="lg:col-span-7">
            <div
              style={{ '--wpc-hero-delay': '0ms' } as CSSProperties}
              className="wpc-hero-stagger inline-flex items-center gap-3"
            >
              <span aria-hidden="true" className="h-px w-6 bg-[#b9ccd6]" />
              <p className="text-xs font-mono font-semibold tracking-[0.12em] uppercase text-[#00749c]">
                {brand.positioning}
              </p>
            </div>

            <h1
              className="wpc-hero-h1 font-semibold tracking-[-0.03em] text-[#003b4f] mt-4 text-balance"
              style={{
                fontSize: 'clamp(2rem, 1.35rem + 2.7vw, 3.8rem)',
                lineHeight: 1.06,
              }}
            >
              {isDefaultHeadline ? (
                <>
                  Websites, WooCommerce &amp; AI engineered for{' '}
                  <AuroraTextEffect
                    text="UK businesses."
                    blurAmount="sm"
                    durationSec={10}
                    colors={{
                      first: '#003b4f',
                      second: '#00749c',
                      third: '#00688c',
                    }}
                  />
                </>
              ) : (
                brand.heroHeadline
              )}
            </h1>

            <p
              style={{ '--wpc-hero-delay': '70ms' } as CSSProperties}
              className="wpc-hero-stagger text-base sm:text-[18px] text-[#2e2e2e] mt-5 leading-relaxed max-w-xl"
            >
              UK WordPress builds, WooCommerce stores, Core Web Vitals speed, and
              staging-first care—with 100% code and hosting ownership.
            </p>

            <div
              style={{ '--wpc-hero-delay': '130ms' } as CSSProperties}
              className="wpc-hero-stagger mt-8 flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3.5 sm:gap-4"
            >
              <Button
                href="/book-appointment/"
                onMouseEnter={() => prefetchRoute('/book-appointment/')}
                onFocus={() => prefetchRoute('/book-appointment/')}
                onPointerDown={() => prefetchRoute('/book-appointment/')}
                onClick={(e: MouseEvent<HTMLAnchorElement>) => {
                  e.preventDefault();
                  reportConversionEvent('/', 'hero_primary_cta');
                  if (onNavigatePath) {
                    onNavigatePath('/book-appointment/');
                  } else {
                    onJumpToSection('#contact');
                  }
                }}
                variant="primary"
                size="lg"
                className="group pr-3 pl-6"
              >
                <span>Book a Consultation</span>
                <span
                  aria-hidden="true"
                  className="h-8 w-8 rounded-full bg-white text-[#003b4f] inline-flex items-center justify-center transition-transform duration-200 ease-out group-hover:translate-x-1 group-hover:scale-105 group-focus-visible:translate-x-1"
                >
                  <ArrowRight className="h-4 w-4" />
                </span>
              </Button>

              <Button
                href="#services-overview"
                onClick={(e: MouseEvent<HTMLAnchorElement>) => {
                  e.preventDefault();
                  onJumpToSection('#services-overview');
                }}
                variant="secondary"
                size="lg"
              >
                Explore Our Services
              </Button>
            </div>

            <div
              style={{ '--wpc-hero-delay': '180ms' } as CSSProperties}
              className="wpc-hero-stagger mt-3.5 space-y-1 text-sm text-[#57626c]"
            >
              <p className="text-xs sm:text-[13px] font-medium text-[#57626c]">
                Free scoping · UK weekday slots · Written plan before work starts
              </p>
              <p className="flex flex-wrap items-center gap-x-1.5">
                <span>Direct enquiries:</span>
                <a
                  href={`mailto:${brand.email}?subject=${encodeURIComponent(
                    'Consultation & Project Scoping Enquiry'
                  )}`}
                  aria-label={`${brand.email} — Consultation & Project Scoping Enquiry`}
                  className="inline-flex items-center min-h-[44px] font-semibold text-[#00749c] hover:text-[#003b4f] underline underline-offset-4 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] rounded"
                >
                  {brand.email}
                </a>
              </p>
            </div>
          </div>

          <div
            style={{ '--wpc-hero-delay': '100ms' } as CSSProperties}
            className="wpc-hero-stagger lg:col-span-5"
          >
            <HeroMascot3D />
          </div>
        </div>

        {/* Full-Width 4-Column Engineering Commitments Strip */}
        <div
          style={{ '--wpc-hero-delay': '140ms' } as CSSProperties}
          className="wpc-hero-stagger mt-8 lg:mt-10"
        >
          <SpotlightCard className="rounded-2xl border border-[#dde6eb]/90 bg-white/95 p-5 sm:px-7 sm:py-5 shadow-[0_16px_38px_-26px_rgba(0,59,79,0.14)]">
            <BorderBeam durationSec={9} />
            <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-4">
              {HERO_COMMITMENTS.map((item) => (
                <div
                  key={item.label}
                  className="wpc-ledger-row pb-3 lg:pb-1 border-b lg:border-b-0 border-[#e9eff2] transition-colors"
                >
                  <dt className="text-[11px] font-mono font-semibold uppercase tracking-[0.1em] text-[#57626c]">
                    {item.label}
                  </dt>
                  <dd className="text-base sm:text-[16px] font-semibold text-[#003b4f] mt-1 leading-snug">
                    {item.value}
                  </dd>
                </div>
              ))}
            </dl>
          </SpotlightCard>
        </div>

        {/* Tier 2: Multi-Plate Architectural Studio Showcase */}
        <div className="mt-8 lg:mt-10 grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-stretch">
          <div
            style={{ '--wpc-hero-delay': '100ms' } as CSSProperties}
            className="wpc-hero-visual lg:col-span-7"
          >
            <InteractiveTiltFrame className="group relative w-full h-full aspect-[16/10] lg:aspect-auto lg:min-h-[280px] rounded-3xl overflow-hidden border border-[#dde6eb] bg-[#eef3f6] shadow-[0_20px_44px_-24px_rgba(0,59,79,0.24)]">
              <BorderBeam durationSec={10} />
              {imgFailed ? (
                <div className="w-full h-full flex flex-col items-center justify-center p-8 text-[#57626c]">
                  <Layers className="h-8 w-8 mb-2 text-[#00749c]" aria-hidden="true" />
                  <p className="text-xs font-medium text-center">
                    {BRAND_INFO.heroImageAlt}
                  </p>
                </div>
              ) : (
                <picture>
                  <source
                    type="image/webp"
                    srcSet={buildWebpSrcSet(BRAND_INFO.heroImageUrl, 1376)}
                    sizes="(max-width: 640px) calc(100vw - 2rem), (max-width: 1024px) 92vw, 58vw"
                  />
                  <img
                    src={BRAND_INFO.heroImageUrl}
                    alt={BRAND_INFO.heroImageAlt}
                    width={1376}
                    height={768}
                    loading="eager"
                    decoding="async"
                    fetchPriority="high"
                    onError={() => setImgFailed(true)}
                    className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                  />
                </picture>
              )}
              <div
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#002837]/90 via-[#003b4f]/35 to-transparent"
              />
              <div className="absolute inset-x-0 bottom-0 bg-[#002837] border-t border-white/15 px-4 sm:px-6 py-2.5 sm:py-3.5 flex items-center justify-between gap-3">
                <p className="text-xs sm:text-sm font-medium text-white">
                  Nutfield, Surrey (RH1 4HW) · Serving Redhill, Gatwick, Crawley &amp; the UK
                </p>
              </div>
            </InteractiveTiltFrame>
          </div>

          <div
            style={{ '--wpc-hero-delay': '160ms' } as CSSProperties}
            className="wpc-hero-visual lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-5"
          >
            <SpotlightCard
              as="a"
              href="/services/"
              onMouseEnter={() => prefetchRoute('/services/')}
              onFocus={() => prefetchRoute('/services/')}
              onPointerDown={() => prefetchRoute('/services/')}
              onClick={(e) => {
                if (onNavigatePath) {
                  e.preventDefault();
                  onNavigatePath('/services/');
                } else {
                  e.preventDefault();
                  onJumpToSection('#services-overview');
                }
              }}
              className="group wpc-studio-card rounded-2xl border border-[#dde6eb] bg-white p-3.5 sm:p-5 grid grid-cols-12 gap-3 sm:gap-4 items-center hover:border-[#00749c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]"
            >
              <div className="col-span-4 sm:col-span-5 aspect-[4/3] rounded-xl overflow-hidden bg-[#eef3f6] border border-[#e9eff2]">
                {archFailed ? (
                  <div className="w-full h-full flex items-center justify-center text-[#00749c]">
                    <Layers className="h-5 w-5" aria-hidden="true" />
                  </div>
                ) : (
                  <picture>
                    <source
                      type="image/webp"
                      srcSet={buildWebpSrcSet(BRAND_INFO.architectureImageUrl, 1200)}
                      sizes="(max-width: 640px) 140px, 220px"
                    />
                    <img
                      src={BRAND_INFO.architectureImageUrl}
                      alt={BRAND_INFO.architectureImageAlt}
                      width={1200}
                      height={896}
                      loading="lazy"
                      decoding="async"
                      onError={() => setArchFailed(true)}
                      className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.05]"
                    />
                  </picture>
                )}
              </div>
              <div className="col-span-8 sm:col-span-7 space-y-1 sm:space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-mono font-semibold text-[#00749c]">
                    01 · Capabilities
                  </span>
                  <span
                    aria-hidden="true"
                    className="h-6 w-6 rounded-full bg-[#f7f9fa] border border-[#e9eff2] inline-flex items-center justify-center text-[#57626c] transition-all duration-200 group-hover:border-[#00749c] group-hover:bg-[#00749c] group-hover:text-white group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-focus-visible:border-[#00749c] group-focus-visible:bg-[#00749c] group-focus-visible:text-white"
                  >
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </span>
                </div>
                <p className="text-sm sm:text-base font-semibold text-[#003b4f] leading-snug group-hover:text-[#00749c] transition-colors">
                  Websites, WooCommerce &amp; Care
                </p>
                <p className="text-xs text-[#57626c] leading-relaxed">
                  Five core engineering and support tracks.
                </p>
              </div>
            </SpotlightCard>

            <SpotlightCard
              as="a"
              href="/#portfolio-preview"
              onClick={(e) => {
                e.preventDefault();
                onJumpToSection('#portfolio-preview');
              }}
              className="group wpc-studio-card rounded-2xl border border-[#dde6eb] bg-white p-3.5 sm:p-5 grid grid-cols-12 gap-3 sm:gap-4 items-center hover:border-[#00749c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]"
            >
              <div className="col-span-4 sm:col-span-5 aspect-[4/3] rounded-xl overflow-hidden bg-[#eef3f6] border border-[#e9eff2]">
                {workFailed ? (
                  <div className="w-full h-full flex items-center justify-center text-[#00749c]">
                    <Layers className="h-5 w-5" aria-hidden="true" />
                  </div>
                ) : (
                  <picture>
                    <source
                      type="image/webp"
                      srcSet={buildWebpSrcSet(BRAND_INFO.portfolioImageUrl, 1200)}
                      sizes="(max-width: 640px) 140px, 220px"
                    />
                    <img
                      src={BRAND_INFO.portfolioImageUrl}
                      alt={BRAND_INFO.portfolioImageAlt}
                      width={1200}
                      height={896}
                      loading="lazy"
                      decoding="async"
                      onError={() => setWorkFailed(true)}
                      className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.05]"
                    />
                  </picture>
                )}
              </div>
              <div className="col-span-8 sm:col-span-7 space-y-1 sm:space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-mono font-semibold text-[#00749c]">
                    02 · Official Proof
                  </span>
                  <span
                    aria-hidden="true"
                    className="h-6 w-6 rounded-full bg-[#f7f9fa] border border-[#e9eff2] inline-flex items-center justify-center text-[#57626c] transition-all duration-200 group-hover:border-[#00749c] group-hover:bg-[#00749c] group-hover:text-white group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-focus-visible:border-[#00749c] group-focus-visible:bg-[#00749c] group-focus-visible:text-white"
                  >
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </span>
                </div>
                <p className="text-sm sm:text-base font-semibold text-[#003b4f] leading-snug group-hover:text-[#00749c] transition-colors">
                  Verified Fiverr Portfolio &amp; Reviews
                </p>
                <p className="text-xs text-[#57626c] leading-relaxed">
                  Delivered work &amp; client reviews at source.
                </p>
              </div>
            </SpotlightCard>
          </div>
        </div>

        {/* Tier 3: Static Architectural Capabilities Strip */}
        <div
          style={{ '--wpc-hero-delay': '210ms' } as CSSProperties}
          className="wpc-hero-stagger mt-10 pt-6 border-t border-[#dde6eb]/80"
        >
          <ul
            aria-label="Core engineering capabilities"
            className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2.5 text-xs sm:text-sm font-mono text-[#003b4f]/85"
          >
            {HERO_CAPABILITIES.map((cap, idx) => (
              <li key={cap} className="inline-flex items-center gap-3">
                {idx > 0 && (
                  <span aria-hidden="true" className="text-[#00749c]/50">
                    ·
                  </span>
                )}
                <span className="font-medium tracking-tight">{cap}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
