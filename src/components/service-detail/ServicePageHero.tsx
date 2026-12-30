import { useEffect, useRef, useState, type CSSProperties, type MouseEvent } from 'react';
import { ArrowLeft, ArrowRight, CalendarCheck, Layers } from 'lucide-react';
import type { DedicatedServicePageConfig } from '../../data/servicePageTypes';
import { getImageAssetByUrl, type ImageSeoAsset } from '../../data/imageSeoData';
import { findServiceCategoryByPath } from '../../data/servicesHubData';
import { mapPathToBookingContext } from '../../lib/marketingAttribution';
import { prefetchRoute } from '../../routeLoader';
import { buildAvifSrcSet, buildWebpSrcSet } from '../../utils/responsiveImage';
import { BorderBeam } from '../ui/BorderBeam';
import { Button } from '../ui/Button';
import { InteractiveTiltFrame } from '../ui/InteractiveTiltFrame';
import { getServiceVisualTheme, type ServiceVisualTheme } from './serviceVisualTheme';

interface ServicePageHeroProps {
  page: DedicatedServicePageConfig;
  onNavigateHome: (hash?: string) => void;
  onNavigatePath?: (path: string) => void;
  onJumpToSection: (targetId: string) => void;
}

function HeroPicture({
  page,
  heroAsset,
  imgFailed,
  onError,
  aspectClass = 'aspect-[16/10]',
  sizes = '(max-width: 1024px) 100vw, 50vw',
}: {
  page: DedicatedServicePageConfig;
  heroAsset: ImageSeoAsset;
  imgFailed: boolean;
  onError: () => void;
  aspectClass?: string;
  sizes?: string;
}) {
  const imgRef = useRef<HTMLImageElement>(null);
  const [imgLoaded, setImgLoaded] = useState(false);

  useEffect(() => {
    const el = imgRef.current;
    if (el && el.complete && el.naturalWidth > 0) {
      setImgLoaded(true);
    } else {
      setImgLoaded(false);
    }
  }, [page.hero.imageUrl]);

  return (
    <div
      className={`${aspectClass} overflow-hidden ${
        !imgLoaded && !imgFailed ? 'wpc-media-skeleton' : 'bg-[#eef3f6]'
      }`}
    >
      {imgFailed ? (
        <div className="w-full h-full flex flex-col items-center justify-center p-8 text-[#57626c]">
          <Layers className="h-8 w-8 mb-2 text-[#00749c]" aria-hidden="true" />
          <p className="text-xs font-medium text-center">{page.hero.imageAlt}</p>
        </div>
      ) : (
        <picture key={page.hero.imageUrl}>
          <source
            type="image/avif"
            srcSet={buildAvifSrcSet(page.hero.imageUrl, heroAsset.width)}
            sizes={sizes}
          />
          <source
            type="image/webp"
            srcSet={buildWebpSrcSet(page.hero.imageUrl, heroAsset.width)}
            sizes={sizes}
          />
          <img
            ref={imgRef}
            src={page.hero.imageUrl}
            alt={page.hero.imageAlt}
            width={heroAsset.width}
            height={heroAsset.height}
            loading="eager"
            decoding="sync"
            fetchPriority="high"
            referrerPolicy="no-referrer"
            onLoad={() => setImgLoaded(true)}
            onError={() => {
              setImgLoaded(true);
              onError();
            }}
            className={`w-full h-full object-cover transition-[transform,opacity] duration-500 ease-out group-hover:scale-[1.03] ${
              imgLoaded ? 'opacity-100' : 'opacity-0'
            }`}
          />
        </picture>
      )}
    </div>
  );
}

function BreadcrumbNav({
  label,
  category,
  tone,
  onNavigateHome,
  onNavigatePath,
  centered = false,
}: {
  label: string;
  category?: { id: string; title: string };
  tone: 'light' | 'dark';
  onNavigateHome: (hash?: string) => void;
  onNavigatePath?: (path: string) => void;
  centered?: boolean;
}) {
  const muted = tone === 'dark' ? 'text-white/75 hover:text-[#5ce1f7]' : 'text-[#57626c] hover:text-[#00749c]';
  const current = tone === 'dark' ? 'text-white' : 'text-[#003b4f]';
  const sep = tone === 'dark' ? 'text-white/60' : 'text-[#57626c]/70';
  const categoryHref = category ? `/services/#cat-${category.id}` : '';

  return (
    <nav
      aria-label="Breadcrumb"
      className={`flex flex-wrap items-center gap-2 text-xs mb-6 sm:mb-8 ${
        centered ? 'justify-center' : ''
      }`}
    >
      <a
        href="/"
        onClick={(e) => {
          e.preventDefault();
          onNavigateHome();
        }}
        className={`inline-flex items-center min-h-[44px] sm:min-h-[36px] ${muted} hover:underline transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00b2d4] rounded-md`}
      >
        Home
      </a>
      <span aria-hidden="true" className={sep}>
        /
      </span>
      <a
        href="/services/"
        onMouseEnter={() => prefetchRoute('/services/')}
        onFocus={() => prefetchRoute('/services/')}
        onClick={(e) => {
          e.preventDefault();
          if (onNavigatePath) {
            onNavigatePath('/services/');
          } else {
            onNavigateHome('#services-overview');
          }
        }}
        className={`inline-flex items-center min-h-[44px] sm:min-h-[36px] ${muted} hover:underline transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00b2d4] rounded-md`}
      >
        Services
      </a>
      {category && (
        <>
          <span aria-hidden="true" className={sep}>
            /
          </span>
          <a
            href={categoryHref}
            onMouseEnter={() => prefetchRoute('/services/')}
            onFocus={() => prefetchRoute('/services/')}
            onClick={(e) => {
              e.preventDefault();
              if (onNavigatePath) {
                onNavigatePath(categoryHref);
              } else {
                onNavigateHome(`#cat-${category.id}`);
              }
            }}
            className={`inline-flex items-center min-h-[44px] sm:min-h-[36px] ${muted} hover:underline transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00b2d4] rounded-md`}
          >
            {category.title}
          </a>
        </>
      )}
      <span aria-hidden="true" className={sep}>
        /
      </span>
      <span className={`font-semibold ${current}`} aria-current="page">
        {label}
      </span>
    </nav>
  );
}

function StandardsStrip({
  standards,
  tone,
}: {
  standards: DedicatedServicePageConfig['hero']['standards'];
  tone: 'light' | 'dark';
}) {
  return (
    <dl
      className={`mt-12 pt-8 border-t grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8 ${
        tone === 'dark' ? 'border-white/15' : 'border-[#dde6eb]'
      }`}
    >
      {standards.map((item, idx) => (
        <div
          key={item.label}
          style={{ '--wpc-hero-delay': `${80 + idx * 30}ms` } as CSSProperties}
          className={`wpc-hero-stagger pb-3.5 border-b transition-colors ${
            tone === 'dark'
              ? 'border-white/10 hover:border-[#00b2d4]/60'
              : 'wpc-ledger-row border-[#e9eff2]'
          }`}
        >
          <dt
            className={`text-[11px] font-medium tracking-[0.06em] uppercase ${
              tone === 'dark' ? 'text-[#5ce1f7]' : 'text-[#57626c]'
            }`}
          >
            {item.label}
          </dt>
          <dd
            className={`text-base sm:text-[17px] font-semibold mt-1.5 ${
              tone === 'dark' ? 'text-white' : 'text-[#003b4f]'
            }`}
          >
            {item.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function HeroActions({
  page,
  theme,
  tone,
  onJumpToSection,
  onNavigatePath,
  onNavigateHome,
  centered = false,
}: {
  page: DedicatedServicePageConfig;
  theme: ServiceVisualTheme;
  tone: 'light' | 'dark';
  onJumpToSection: (targetId: string) => void;
  onNavigatePath?: (path: string) => void;
  onNavigateHome: (hash?: string) => void;
  centered?: boolean;
}) {
  const bookingHint = mapPathToBookingContext(page.routePath);
  const bookingHref = `/book-appointment/?track=${encodeURIComponent(
    bookingHint.trackId
  )}&service=${encodeURIComponent(bookingHint.service)}&source=${encodeURIComponent(
    page.routePath
  )}`;
  const enquiryHref = `/book-appointment/?mode=enquiry&track=${encodeURIComponent(
    bookingHint.trackId
  )}&service=${encodeURIComponent(bookingHint.service)}&source=${encodeURIComponent(
    page.routePath
  )}`;

  return (
    <div className={centered ? 'flex flex-col items-center' : ''}>
      <div
        style={{ '--wpc-hero-delay': '75ms' } as CSSProperties}
        className={`wpc-hero-stagger mt-8 flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3.5 sm:gap-4 ${
          centered ? 'justify-center' : ''
        }`}
      >
        <Button
          href="#contact"
          onClick={(e: MouseEvent<HTMLAnchorElement>) => {
            e.preventDefault();
            onJumpToSection('contact');
          }}
          variant={tone === 'dark' ? 'onDark' : 'primary'}
          size="lg"
          className="group pr-3 pl-6"
        >
          <span>{page.hero.primaryCtaLabel}</span>
          <span
            aria-hidden="true"
            className="h-8 w-8 rounded-full bg-white text-[#003b4f] inline-flex items-center justify-center transition-transform duration-200 ease-out group-hover:translate-x-1 group-hover:scale-105 group-focus-visible:translate-x-1"
          >
            <ArrowRight className="h-4 w-4" />
          </span>
        </Button>

        <Button
          href={bookingHref}
          onMouseEnter={() => prefetchRoute('/book-appointment/')}
          onFocus={() => prefetchRoute('/book-appointment/')}
          onClick={(e: MouseEvent<HTMLAnchorElement>) => {
            e.preventDefault();
            if (onNavigatePath) {
              onNavigatePath(bookingHref);
            } else {
              window.location.assign(bookingHref);
            }
          }}
          variant={tone === 'dark' ? 'ghostOnDark' : 'secondary'}
          size="lg"
        >
          <CalendarCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{theme.bookingCtaLabel}</span>
        </Button>
      </div>

      <div
        style={{ '--wpc-hero-delay': '105ms' } as CSSProperties}
        className={`wpc-hero-stagger mt-4 flex flex-wrap items-center gap-x-5 gap-y-1 ${
          centered ? 'justify-center' : ''
        }`}
      >
        <a
          href={`#${page.hero.secondaryCtaTargetId}`}
          onClick={(e) => {
            e.preventDefault();
            onJumpToSection(page.hero.secondaryCtaTargetId);
          }}
          className={`inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-[36px] text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00b2d4] rounded-md ${
            tone === 'dark'
              ? 'text-[#5ce1f7] hover:text-white'
              : 'text-[#00749c] hover:text-[#003b4f]'
          }`}
        >
          <span>{page.hero.secondaryCtaLabel}</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </a>

        <span
          aria-hidden="true"
          className={tone === 'dark' ? 'text-white/25' : 'text-[#dde6eb]'}
        >
          |
        </span>

        <a
          href="/services/"
          onMouseEnter={() => prefetchRoute('/services/')}
          onFocus={() => prefetchRoute('/services/')}
          onClick={(e) => {
            e.preventDefault();
            if (onNavigatePath) {
              onNavigatePath('/services/');
            } else {
              onNavigateHome('#services-overview');
            }
          }}
          className={`group inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-[36px] text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00b2d4] rounded-md ${
            tone === 'dark'
              ? 'text-white/75 hover:text-white'
              : 'text-[#57626c] hover:text-[#00749c]'
          }`}
        >
          <ArrowLeft
            className="h-3.5 w-3.5 transition-transform duration-150 group-hover:-translate-x-0.5"
            aria-hidden="true"
          />
          <span>All Services</span>
        </a>

        <span
          aria-hidden="true"
          className={tone === 'dark' ? 'text-white/25' : 'text-[#dde6eb]'}
        >
          |
        </span>

        <a
          href={enquiryHref}
          onMouseEnter={() => prefetchRoute('/book-appointment/')}
          onFocus={() => prefetchRoute('/book-appointment/')}
          onClick={(e) => {
            e.preventDefault();
            if (onNavigatePath) {
              onNavigatePath(enquiryHref);
            } else {
              window.location.assign(enquiryHref);
            }
          }}
          className={`inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-[36px] text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00b2d4] rounded-md ${
            tone === 'dark'
              ? 'text-[#5ce1f7] hover:text-white'
              : 'text-[#00749c] hover:text-[#003b4f]'
          }`}
        >
          <span>Submit Project Brief</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
      </div>
    </div>
  );
}

export function ServicePageHero({
  page,
  onNavigateHome,
  onNavigatePath,
  onJumpToSection,
}: ServicePageHeroProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const heroAsset = getImageAssetByUrl(page.hero.imageUrl);
  const theme = getServiceVisualTheme(page.id);
  const category = findServiceCategoryByPath(page.routePath);
  const categoryCrumb = category ? { id: category.id, title: category.title } : undefined;
  const Icon = theme.icon;

  useEffect(() => {
    setImgFailed(false);
  }, [page.hero.imageUrl]);

  /* Variant 1: Architectural Dark Hero (Speed, AI Automation, Custom Integrations) */
  if (theme.heroVariant === 'architectural-dark') {
    return (
      <section className="relative overflow-hidden bg-[#003b4f] bg-deep-teal-grid text-white border-b border-white/10">
        <div
          aria-hidden="true"
          className="pointer-events-none hidden lg:block absolute -top-24 right-[-6rem] h-[420px] w-[420px] rounded-full bg-[radial-gradient(circle,rgba(0,178,212,0.22)_0%,rgba(0,178,212,0)_70%)]"
        />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 pt-8 pb-14 sm:pt-10 sm:pb-16 lg:pt-12 lg:pb-20">
          <BreadcrumbNav
            label={page.breadcrumbLabel}
            category={categoryCrumb}
            tone="dark"
            onNavigateHome={onNavigateHome}
            onNavigatePath={onNavigatePath}
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-6">
              <div
                style={{ '--wpc-hero-delay': '0ms' } as CSSProperties}
                className="wpc-hero-stagger inline-flex items-center gap-2.5 text-xs font-semibold text-[#5ce1f7]"
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{page.hero.eyebrow}</span>
              </div>

              <h1
                className="wpc-hero-h1 font-semibold tracking-[-0.03em] text-white mt-3.5 text-balance"
                style={{
                  fontSize: 'clamp(2.15rem, 4vw, 3.45rem)',
                  lineHeight: 1.07,
                }}
              >
                {page.hero.headline}
              </h1>

              <p
                style={{ '--wpc-hero-delay': '40ms' } as CSSProperties}
                className="wpc-hero-stagger text-base sm:text-[18px] text-white/85 mt-5 leading-relaxed max-w-xl"
              >
                {page.hero.description}
              </p>

              <HeroActions
                page={page}
                theme={theme}
                tone="dark"
                onJumpToSection={onJumpToSection}
                onNavigatePath={onNavigatePath}
                onNavigateHome={onNavigateHome}
              />
            </div>

            <div
              style={{ '--wpc-hero-delay': '50ms' } as CSSProperties}
              className="wpc-hero-visual lg:col-span-6"
            >
              <InteractiveTiltFrame
                as="figure"
                className="group relative rounded-3xl overflow-hidden border border-white/15 bg-[#002836] shadow-[0_28px_60px_-24px_rgba(0,0,0,0.45)]"
              >
                <BorderBeam tone="dark" durationSec={9} />
                <div className="px-5 py-3 border-b border-white/10 flex items-center justify-between gap-2 text-xs text-white/75">
                  <span className="font-semibold text-[#5ce1f7]">{theme.disciplineLabel}</span>
                  <span>UK Engineering · Staging Verified</span>
                </div>
                <HeroPicture
                  page={page}
                  heroAsset={heroAsset}
                  imgFailed={imgFailed}
                  onError={() => setImgFailed(true)}
                />
                <figcaption className="px-6 py-4 bg-[#002836]/95 border-t border-white/10 text-xs font-medium text-white/80">
                  {page.hero.imageCaption}
                </figcaption>
              </InteractiveTiltFrame>
            </div>
          </div>

          <StandardsStrip standards={page.hero.standards} tone="dark" />
        </div>
      </section>
    );
  }

  /* Variant 2: Diagnostic Centered Frame Hero (Website Care, AI Search) */
  if (theme.heroVariant === 'diagnostic-frame') {
    return (
      <section
        className={`relative overflow-hidden bg-gradient-to-b from-[#f7f9fa] via-[#f7f9fa] to-white ${theme.patternClass} border-b border-[#dde6eb]`}
      >
        <div
          aria-hidden="true"
          className="wpc-hero-glow pointer-events-none hidden lg:block absolute -top-24 left-1/2 -translate-x-1/2 h-[380px] w-[640px] rounded-full"
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 pt-8 pb-14 sm:pt-10 sm:pb-16 lg:pt-12 lg:pb-20">
          <BreadcrumbNav
            label={page.breadcrumbLabel}
            category={categoryCrumb}
            tone="light"
            centered
            onNavigateHome={onNavigateHome}
            onNavigatePath={onNavigatePath}
          />

          <div className="max-w-3xl mx-auto text-center">
            <div
              style={{ '--wpc-hero-delay': '0ms' } as CSSProperties}
              className="wpc-hero-stagger inline-flex items-center justify-center gap-2.5 text-xs font-semibold text-[#00749c]"
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{page.hero.eyebrow}</span>
            </div>

            <h1
              className="wpc-hero-h1 font-semibold tracking-[-0.03em] text-[#003b4f] mt-3.5 text-balance"
              style={{
                fontSize: 'clamp(2.2rem, 4.3vw, 3.6rem)',
                lineHeight: 1.07,
              }}
            >
              {page.hero.headline}
            </h1>

            <p
              style={{ '--wpc-hero-delay': '40ms' } as CSSProperties}
              className="wpc-hero-stagger text-base sm:text-[18px] text-[#2e2e2e] mt-5 leading-relaxed max-w-2xl mx-auto text-balance"
            >
              {page.hero.description}
            </p>

            <HeroActions
              page={page}
              theme={theme}
              tone="light"
              centered
              onJumpToSection={onJumpToSection}
              onNavigatePath={onNavigatePath}
              onNavigateHome={onNavigateHome}
            />
          </div>

          <div
            style={{ '--wpc-hero-delay': '70ms' } as CSSProperties}
            className="wpc-hero-visual mt-10 max-w-5xl mx-auto"
          >
            <InteractiveTiltFrame
              as="figure"
              className="group relative rounded-3xl overflow-hidden border border-[#dde6eb] bg-white shadow-[0_24px_54px_-28px_rgba(0,59,79,0.22)]"
            >
              <BorderBeam durationSec={11} />
              <HeroPicture
                page={page}
                heroAsset={heroAsset}
                imgFailed={imgFailed}
                onError={() => setImgFailed(true)}
                aspectClass="aspect-[16/9] sm:aspect-[21/9]"
                sizes="(max-width: 1024px) 100vw, 1024px"
              />
              <figcaption className="px-6 py-4 bg-white border-t border-[#e9eff2] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs">
                <span className="font-medium text-[#57626c]">{page.hero.imageCaption}</span>
                <span className="font-semibold text-[#00749c] shrink-0">
                  {theme.disciplineLabel}
                </span>
              </figcaption>
            </InteractiveTiltFrame>
          </div>

          <StandardsStrip standards={page.hero.standards} tone="light" />
        </div>
      </section>
    );
  }

  /* Variant 3: Layered Showcase Hero (eCommerce, AI-Powered Web, Digital Marketing) */
  if (theme.heroVariant === 'layered-showcase') {
    return (
      <section
        className={`relative overflow-hidden bg-gradient-to-b from-white via-[#f7f9fa] to-white ${theme.patternClass} border-b border-[#dde6eb]`}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none hidden lg:block absolute top-0 right-0 bottom-0 w-[38%] bg-[#003b4f]/[0.035] border-l border-[#dde6eb]/70"
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 pt-8 pb-14 sm:pt-10 sm:pb-16 lg:pt-12 lg:pb-20">
          <BreadcrumbNav
            label={page.breadcrumbLabel}
            category={categoryCrumb}
            tone="light"
            onNavigateHome={onNavigateHome}
            onNavigatePath={onNavigatePath}
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Showcase Visual First on Large Screens for Distinct Rhythm */}
            <div
              style={{ '--wpc-hero-delay': '40ms' } as CSSProperties}
              className="wpc-hero-visual lg:col-span-6 lg:order-2"
            >
              <div className="relative">
                <InteractiveTiltFrame
                  as="figure"
                  className="group relative rounded-3xl overflow-hidden border border-[#dde6eb] bg-white shadow-[0_24px_50px_-26px_rgba(0,59,79,0.24)]"
                >
                  <BorderBeam durationSec={10} />
                  <HeroPicture
                    page={page}
                    heroAsset={heroAsset}
                    imgFailed={imgFailed}
                    onError={() => setImgFailed(true)}
                  />
                  <figcaption className="px-6 py-4 bg-white border-t border-[#e9eff2] text-xs font-medium text-[#57626c]">
                    {page.hero.imageCaption}
                  </figcaption>
                </InteractiveTiltFrame>

                {/* Subtle layered highlight card tucked beneath on desktop */}
                <div className="mt-4 grid grid-cols-2 gap-3 sm:gap-4">
                  {page.hero.standards.slice(0, 2).map((spec) => (
                    <div
                      key={spec.label}
                      className="rounded-2xl border border-[#dde6eb] bg-white/95 px-4 py-3.5 shadow-[0_12px_28px_-22px_rgba(0,59,79,0.2)]"
                    >
                      <p className="text-[11px] font-medium text-[#57626c]">{spec.label}</p>
                      <p className="text-sm font-semibold text-[#003b4f] mt-1 leading-snug">
                        {spec.value}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 lg:order-1">
              <div
                style={{ '--wpc-hero-delay': '0ms' } as CSSProperties}
                className="wpc-hero-stagger inline-flex items-center gap-2.5 text-xs font-semibold text-[#00749c]"
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{page.hero.eyebrow}</span>
              </div>

              <h1
                className="wpc-hero-h1 font-semibold tracking-[-0.03em] text-[#003b4f] mt-3.5 text-balance"
                style={{
                  fontSize: 'clamp(2.15rem, 4vw, 3.45rem)',
                  lineHeight: 1.07,
                }}
              >
                {page.hero.headline}
              </h1>

              <p
                style={{ '--wpc-hero-delay': '40ms' } as CSSProperties}
                className="wpc-hero-stagger text-base sm:text-[18px] text-[#2e2e2e] mt-5 leading-relaxed max-w-xl"
              >
                {page.hero.description}
              </p>

              <HeroActions
                page={page}
                theme={theme}
                tone="light"
                onJumpToSection={onJumpToSection}
                onNavigatePath={onNavigatePath}
                onNavigateHome={onNavigateHome}
              />

              {/* Remaining two standards paired cleanly beneath text */}
              <dl className="mt-8 pt-6 border-t border-[#dde6eb] grid grid-cols-1 sm:grid-cols-2 gap-5">
                {page.hero.standards.slice(2, 4).map((item) => (
                  <div key={item.label}>
                    <dt className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#57626c]">
                      {item.label}
                    </dt>
                    <dd className="text-sm sm:text-base font-semibold text-[#003b4f] mt-1">
                      {item.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </div>
      </section>
    );
  }

  /* Variant 4: Editorial Split Hero (Website Dev, Branding, Technical SEO) */
  return (
    <section
      className={`relative overflow-hidden bg-gradient-to-b from-[#f7f9fa] via-[#f7f9fa] to-white ${theme.patternClass} border-b border-[#dde6eb]`}
    >
      <div
        aria-hidden="true"
        className="wpc-hero-glow pointer-events-none hidden lg:block absolute -top-20 right-[max(0rem,calc(50%-42rem))] h-[360px] w-[360px] rounded-full"
      />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 pt-8 pb-14 sm:pt-10 sm:pb-16 lg:pt-12 lg:pb-20">
        <BreadcrumbNav
          label={page.breadcrumbLabel}
          category={categoryCrumb}
          tone="light"
          onNavigateHome={onNavigateHome}
          onNavigatePath={onNavigatePath}
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-6">
            <div
              style={{ '--wpc-hero-delay': '0ms' } as CSSProperties}
              className="wpc-hero-stagger inline-flex items-center gap-2.5 text-xs font-semibold text-[#00749c]"
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{page.hero.eyebrow}</span>
            </div>

            <h1
              className="wpc-hero-h1 font-semibold tracking-[-0.03em] text-[#003b4f] mt-3.5 text-balance"
              style={{
                fontSize: 'clamp(2.15rem, 4vw, 3.45rem)',
                lineHeight: 1.07,
              }}
            >
              {page.hero.headline}
            </h1>

            <p
              style={{ '--wpc-hero-delay': '40ms' } as CSSProperties}
              className="wpc-hero-stagger text-base sm:text-[18px] text-[#2e2e2e] mt-5 leading-relaxed max-w-xl"
            >
              {page.hero.description}
            </p>

            <HeroActions
              page={page}
              theme={theme}
              tone="light"
              onJumpToSection={onJumpToSection}
              onNavigatePath={onNavigatePath}
              onNavigateHome={onNavigateHome}
            />
          </div>

          <div
            style={{ '--wpc-hero-delay': '50ms' } as CSSProperties}
            className="wpc-hero-visual lg:col-span-6"
          >
            <InteractiveTiltFrame
              as="figure"
              className="group relative rounded-3xl overflow-hidden border border-[#dde6eb] bg-[#eef3f6] shadow-[0_20px_44px_-24px_rgba(0,59,79,0.22)]"
            >
              <BorderBeam durationSec={10} />
              <HeroPicture
                page={page}
                heroAsset={heroAsset}
                imgFailed={imgFailed}
                onError={() => setImgFailed(true)}
              />
              <figcaption className="px-6 py-4 bg-white border-t border-[#e9eff2] text-xs font-medium text-[#57626c]">
                {page.hero.imageCaption}
              </figcaption>
            </InteractiveTiltFrame>
          </div>
        </div>

        <StandardsStrip standards={page.hero.standards} tone="light" />
      </div>
    </section>
  );
}
