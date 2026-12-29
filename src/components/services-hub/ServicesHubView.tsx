import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { buildAvifSrcSet, buildWebpSrcSet } from '../../utils/responsiveImage';
import {
  ArrowRight,
  ArrowUpRight,
  Calendar,
  Check,
  Code2,
  Cpu,
  Layers,
  Search,
  SearchCheck,
  ShieldCheck,
  ShoppingBag,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import { SERVICES_HUB_DATA } from '../../data/servicesHubData';
import { BRAND_INFO, FIVERR_PROOF_LINKS } from '../../data/homepageData';
import {
  STUDIO_IMAGES,
  getImageAssetByUrl,
  type ImageSeoAsset,
} from '../../data/imageSeoData';
import { mapPathToBookingContext } from '../../lib/marketingAttribution';
import { applyRouteSeo } from '../../utils/routeSeo';
import { buildServicesHubJsonLd } from '../../utils/serviceSchema';
import { prefetchRoute } from '../../routeLoader';
import { FadeInUpOnScroll, StaggerItem } from '../MotionPrimitives';
import { BorderBeam } from '../ui/BorderBeam';
import { Button } from '../ui/Button';
import { CtaSection } from '../ui/CtaSection';
import { FaqAccordion } from '../ui/FaqAccordion';
import { InteractiveTiltFrame } from '../ui/InteractiveTiltFrame';
import { ResponsivePicture } from '../ui/ResponsivePicture';
import { ScrollReveal } from '../ui/ScrollReveal';
import { SectionHeading } from '../ui/SectionHeading';
import { SpotlightCard } from '../ui/SpotlightCard';

const SERVICES_HUB_TRACK_VISUALS: Record<string, ImageSeoAsset> = {
  'website-development': STUDIO_IMAGES.wpArchitecture,
  'ecommerce-development': STUDIO_IMAGES.ecommerceStudio,
  'ai-automation': STUDIO_IMAGES.aiAutomation,
  'website-care': STUDIO_IMAGES.wpCareDesk,
  'seo-ai-search': STUDIO_IMAGES.seoAiSearchGraph,
};

interface ServicesHubViewProps {
  onNavigateHome: (hash?: string) => void;
  onNavigatePath: (path: string) => void;
}

type DisciplineFilterId = 'all' | 'builds' | 'ai' | 'care' | 'growth';

const DISCIPLINE_FILTERS: ReadonlyArray<{
  id: DisciplineFilterId;
  label: string;
}> = [
  { id: 'all', label: 'All Disciplines' },
  { id: 'builds', label: 'Websites & WooCommerce' },
  { id: 'ai', label: 'AI & Automation' },
  { id: 'care', label: 'Care & Speed' },
  { id: 'growth', label: 'SEO & Growth' },
];

function matchesTrackDiscipline(trackId: string, filter: DisciplineFilterId): boolean {
  if (filter === 'all') return true;
  if (filter === 'builds') {
    return trackId === 'website-development' || trackId === 'ecommerce-development';
  }
  if (filter === 'ai') return trackId === 'ai-automation';
  if (filter === 'care') return trackId === 'website-care';
  return trackId === 'seo-ai-search';
}

function matchesSupportingDiscipline(category: string, title: string, filter: DisciplineFilterId): boolean {
  if (filter === 'all') return true;
  const hay = `${category} ${title}`.toLowerCase();
  if (filter === 'builds') return hay.includes('architecture') || hay.includes('integrations') || hay.includes('brand');
  if (filter === 'ai') return hay.includes('ai');
  if (filter === 'care') return hay.includes('speed') || hay.includes('performance');
  return hay.includes('seo') || hay.includes('marketing') || hay.includes('growth');
}

function getTrackIcon(id: string) {
  switch (id) {
    case 'website-development':
      return Code2;
    case 'ecommerce-development':
      return ShoppingBag;
    case 'ai-automation':
      return Cpu;
    case 'website-care':
      return ShieldCheck;
    case 'seo-ai-search':
      return SearchCheck;
    default:
      return Wrench;
  }
}

export function ServicesHubView({
  onNavigateHome,
  onNavigatePath,
}: ServicesHubViewProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const [activeDiscipline, setActiveDiscipline] = useState<DisciplineFilterId>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeStage, setActiveStage] = useState(0);
  const heroAsset = getImageAssetByUrl(SERVICES_HUB_DATA.heroImageUrl);

  const normalizedSearch = searchQuery.trim().toLowerCase();

  const filteredTracks = useMemo(() => {
    return SERVICES_HUB_DATA.coreTracksSection.tracks.filter((track) => {
      if (!matchesTrackDiscipline(track.id, activeDiscipline)) return false;
      if (!normalizedSearch) return true;
      return (
        track.title.toLowerCase().includes(normalizedSearch) ||
        track.description.toLowerCase().includes(normalizedSearch) ||
        track.deliverables.some((d) => d.toLowerCase().includes(normalizedSearch))
      );
    });
  }, [activeDiscipline, normalizedSearch]);

  const filteredSupportingItems = useMemo(() => {
    return SERVICES_HUB_DATA.supportingExpertiseSection.items.filter((item) => {
      if (!matchesSupportingDiscipline(item.category, item.title, activeDiscipline)) return false;
      if (!normalizedSearch) return true;
      return (
        item.title.toLowerCase().includes(normalizedSearch) ||
        item.summary.toLowerCase().includes(normalizedSearch) ||
        item.category.toLowerCase().includes(normalizedSearch)
      );
    });
  }, [activeDiscipline, normalizedSearch]);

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
      title: SERVICES_HUB_DATA.metaTitle,
      description: SERVICES_HUB_DATA.metaDescription,
      canonicalUrl: SERVICES_HUB_DATA.canonicalUrl,
      image: heroAsset,
      jsonLd: buildServicesHubJsonLd({
        metaTitle: SERVICES_HUB_DATA.metaTitle,
        metaDescription: SERVICES_HUB_DATA.metaDescription,
        canonicalUrl: SERVICES_HUB_DATA.canonicalUrl,
        heroAsset,
        heroImageAlt: SERVICES_HUB_DATA.heroImageAlt,
        heroImageCaption: SERVICES_HUB_DATA.heroImageCaption,
        listItems: [
          ...SERVICES_HUB_DATA.coreTracksSection.tracks.map((track) => ({
            name: track.title,
            url: `https://wpcarepoint.co.uk${track.routePath}`,
          })),
          ...SERVICES_HUB_DATA.supportingExpertiseSection.items
            .filter((item) => Boolean(item.href) && !item.href?.includes('#'))
            .map((item) => ({
              name: item.title,
              url: `https://wpcarepoint.co.uk${item.href}`,
            })),
        ],
        faqs: SERVICES_HUB_DATA.faqs,
      }),
    });
  }, [heroAsset]);

  const jumpToSection = (id: string) => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
    document.getElementById(id)?.scrollIntoView({
      behavior: prefersReduced ? 'auto' : 'smooth',
    });
  };

  return (
    <article>
      {/* Section 1: Studio Services Hero */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#f7f9fa] via-[#f7f9fa] to-white bg-architectural-grid border-b border-[#dde6eb]">
        <div
          aria-hidden="true"
          className="wpc-hero-glow pointer-events-none hidden lg:block absolute -top-20 right-[max(0rem,calc(50%-42rem))] h-[360px] w-[360px] rounded-full"
        />
        <div
          aria-hidden="true"
          className="wpc-float-ambient pointer-events-none hidden lg:block absolute top-12 right-[max(2rem,calc(50%-39rem))] h-40 w-40 rounded-full border border-[#00749c]/15 bg-[radial-gradient(circle,rgba(0,178,212,0.08)_0%,rgba(0,178,212,0)_70%)]"
        />

        <div className="relative max-w-7xl mx-auto px-6 pt-8 pb-14 sm:pt-10 sm:pb-16 lg:pt-12 lg:pb-20">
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
              className="inline-flex items-center min-h-[44px] text-[#57626c] hover:text-[#00749c] hover:underline transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] rounded-md"
            >
              Home
            </a>
            <span aria-hidden="true">/</span>
            <span className="font-semibold text-[#003b4f]" aria-current="page">
              Services
            </span>
          </nav>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-6">
              <div
                style={{ '--wpc-hero-delay': '0ms' } as CSSProperties}
                className="wpc-hero-stagger inline-flex items-center gap-3"
              >
                <span aria-hidden="true" className="h-px w-6 bg-[#b9ccd6]" />
                <p className="text-xs font-mono font-semibold tracking-[0.12em] uppercase text-[#00749c]">
                  {SERVICES_HUB_DATA.eyebrow}
                </p>
              </div>

              <h1
                className="wpc-hero-h1 font-semibold tracking-[-0.03em] text-[#003b4f] mt-3.5 text-balance"
                style={{
                  fontSize: 'clamp(2.15rem, 4vw, 3.45rem)',
                  lineHeight: 1.07,
                }}
              >
                {SERVICES_HUB_DATA.headline}
              </h1>

              <p
                style={{ '--wpc-hero-delay': '40ms' } as CSSProperties}
                className="wpc-hero-stagger text-base sm:text-[18px] text-[#2e2e2e] mt-5 leading-relaxed max-w-xl"
              >
                {SERVICES_HUB_DATA.description}
              </p>

              <div
                style={{ '--wpc-hero-delay': '75ms' } as CSSProperties}
                className="wpc-hero-stagger mt-8 flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3.5 sm:gap-4"
              >
                <Button
                  href="/book-appointment/"
                  onMouseEnter={() => prefetchRoute('/book-appointment/')}
                  onFocus={() => prefetchRoute('/book-appointment/')}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigatePath('/book-appointment/');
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
                  href="#core-services"
                  onClick={(e) => {
                    e.preventDefault();
                    jumpToSection('core-services');
                  }}
                  variant="secondary"
                  size="lg"
                >
                  Explore Core Categories
                </Button>
              </div>
            </div>

            <div
              style={{ '--wpc-hero-delay': '100ms' } as CSSProperties}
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
                        {SERVICES_HUB_DATA.heroImageAlt}
                      </p>
                    </div>
                  ) : (
                    <picture>
                      <source
                        type="image/avif"
                        srcSet={buildAvifSrcSet(SERVICES_HUB_DATA.heroImageUrl, heroAsset.width)}
                        sizes="(max-width: 1024px) 100vw, 50vw"
                      />
                      <source
                        type="image/webp"
                        srcSet={buildWebpSrcSet(SERVICES_HUB_DATA.heroImageUrl, heroAsset.width)}
                        sizes="(max-width: 1024px) 100vw, 50vw"
                      />
                      <img
                        src={SERVICES_HUB_DATA.heroImageUrl}
                        alt={SERVICES_HUB_DATA.heroImageAlt}
                        width={heroAsset.width}
                        height={heroAsset.height}
                        loading="eager"
                        decoding="sync"
                        fetchPriority="high"
                        referrerPolicy="no-referrer"
                        onError={() => setImgFailed(true)}
                        className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                      />
                    </picture>
                  )}
                </div>
                <figcaption className="px-6 py-4 bg-white border-t border-[#e9eff2] text-xs font-medium text-[#57626c]">
                  {SERVICES_HUB_DATA.heroImageCaption}
                </figcaption>
              </InteractiveTiltFrame>
            </div>
          </div>

        <dl className="mt-12 pt-8 border-t border-[#dde6eb] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
          {SERVICES_HUB_DATA.standards.map((item, idx) => (
            <div
              key={item.label}
              style={{ '--wpc-hero-delay': `${140 + idx * 45}ms` } as CSSProperties}
              className="wpc-hero-stagger wpc-ledger-row pb-3.5 border-b border-[#e9eff2] transition-colors"
            >
                <dt className="text-[11px] font-mono uppercase tracking-[0.1em] text-[#57626c]">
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

      {/* Section 2: Service Overview */}
      <section
        id={SERVICES_HUB_DATA.overview.id}
        className="scroll-mt-24 py-16 lg:py-20 bg-[#f7f9fa] border-b border-[#dde6eb]"
      >
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          <ScrollReveal
            enableBlur
            blurStrength={2}
            baseOpacity={0.24}
            baseRotation={1}
            className="lg:col-span-5"
          >
            <div className="inline-flex items-center gap-3">
              <span aria-hidden="true" className="wpc-rule-draw h-px w-6 bg-[#b9ccd6]" />
              <p className="text-xs font-mono font-semibold uppercase tracking-[0.12em] text-[#00749c]">
                {SERVICES_HUB_DATA.overview.eyebrow}
              </p>
            </div>
            <h2 className="text-2xl sm:text-3xl lg:text-[2.15rem] font-semibold tracking-[-0.025em] text-[#003b4f] mt-3 leading-[1.15] text-balance">
              {SERVICES_HUB_DATA.overview.title}
            </h2>
          </ScrollReveal>

          <ScrollReveal
            enableBlur={false}
            baseOpacity={0.28}
            baseRotation={0.8}
            delay={0.05}
            className="lg:col-span-7 space-y-4"
          >
            {SERVICES_HUB_DATA.overview.paragraphs.map((p) => (
              <p
                key={p}
                className="text-base text-[#2e2e2e] leading-relaxed"
              >
                {p}
              </p>
            ))}

            <div className="pt-2 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-[#dde6eb] text-sm">
              <a
                href={FIVERR_PROOF_LINKS.portfolioUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group inline-flex items-center gap-2 min-h-[44px] sm:min-h-[26px] font-semibold text-[#00749c] hover:text-[#003b4f] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] rounded-md"
              >
                <span>Inspect Fiverr Portfolio (@hdhiren)</span>
                <span
                  aria-hidden="true"
                  className="h-6 w-6 rounded-full bg-white border border-[#dde6eb] inline-flex items-center justify-center transition-[background-color,border-color,color,transform] duration-200 group-hover:bg-[#00749c] group-hover:border-[#00749c] group-hover:text-white group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                >
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </span>
              </a>
              <a
                href={FIVERR_PROOF_LINKS.profileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group inline-flex items-center gap-2 min-h-[44px] sm:min-h-[26px] font-semibold text-[#003b4f] hover:text-[#00749c] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] rounded-md"
              >
                <span>Read Client Reviews on Fiverr</span>
                <span
                  aria-hidden="true"
                  className="h-6 w-6 rounded-full bg-white border border-[#dde6eb] inline-flex items-center justify-center transition-[background-color,border-color,color,transform] duration-200 group-hover:bg-[#00749c] group-hover:border-[#00749c] group-hover:text-white group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                >
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </span>
              </a>
            </div>
          </ScrollReveal>
        </div>

        {/* 3-Pathway Quick Guide */}
        <div className="max-w-7xl mx-auto px-6 mt-12 pt-10 border-t border-[#dde6eb]">
          <p className="text-xs font-semibold text-[#00749c] text-center">
            Choose your starting point
          </p>
          <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
            {[
              {
                icon: Code2,
                title: 'Build or Redesign',
                desc: 'Custom WordPress, WooCommerce, or React builds engineered for UK speed and clarity.',
                cta: 'Explore Website Development',
                href: '/services/website-development/',
              },
              {
                icon: Zap,
                title: 'Speed, Care & Fixes',
                desc: 'Diagnostic Core Web Vitals tuning, staging-verified care plans, and one-off repairs.',
                cta: 'Explore Speed & Care',
                href: '/wordpress-speed-optimisation/',
              },
              {
                icon: Cpu,
                title: 'SEO, AI Search & Automation',
                desc: 'Structured schema clarity, Google UK hygiene, and human-supervised CRM workflows.',
                cta: 'Explore Automation & AI',
                href: '/services/ai-business-automation/',
              },
            ].map((path) => {
              const PathIcon = path.icon;
              return (
                <a
                  key={path.title}
                  href={path.href}
                  onMouseEnter={() => prefetchRoute(path.href)}
                  onFocus={() => prefetchRoute(path.href)}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigatePath(path.href);
                  }}
                  className="group wpc-studio-card rounded-2xl border border-[#dde6eb] bg-white hover:border-[#00749c] p-6 flex flex-col justify-between text-center items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]"
                >
                  <div className="flex flex-col items-center">
                    <span className="h-11 w-11 rounded-2xl bg-[#f2f8fa] border border-[#dde6eb] text-[#00749c] inline-flex items-center justify-center transition-transform duration-200 group-hover:scale-105">
                      <PathIcon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <h3 className="text-base sm:text-lg font-semibold text-[#003b4f] mt-4 group-hover:text-[#00749c] transition-colors">
                      {path.title}
                    </h3>
                    <p className="text-sm text-[#57626c] mt-2 leading-relaxed max-w-xs">
                      {path.desc}
                    </p>
                  </div>
                  <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#00749c]">
                    <span>{path.cta}</span>
                    <ArrowRight
                      className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </span>
                </a>
              );
            })}
          </div>
        </div>
      </section>

      {/* Section 3: Five Core Service Categories (Studio Bento) */}
      <section
        id={SERVICES_HUB_DATA.coreTracksSection.id}
        className="scroll-mt-24 py-18 lg:py-24 bg-white border-b border-[#dde6eb]"
      >
        <div className="max-w-7xl mx-auto px-6">
          <SectionHeading
            revealMode="scroll-reveal"
            eyebrow={SERVICES_HUB_DATA.coreTracksSection.eyebrow}
            title={SERVICES_HUB_DATA.coreTracksSection.title}
            description={SERVICES_HUB_DATA.coreTracksSection.description}
          />

          {/* Interactive Discipline Filter & Live Directory Search */}
          <div className="mt-8 rounded-2xl border border-[#dde6eb] bg-[#f7f9fa] p-4 sm:p-5 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div
                role="group"
                aria-label="Filter services by discipline"
                className="flex flex-wrap items-center gap-2"
              >
                {DISCIPLINE_FILTERS.map((f) => {
                  const isSelected = activeDiscipline === f.id;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => setActiveDiscipline(f.id)}
                      className={`min-h-[44px] sm:min-h-[40px] rounded-xl px-4 py-1.5 text-xs font-semibold border transition-[background-color,border-color,color,box-shadow] duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] ${
                        isSelected
                          ? 'bg-[#003b4f] border-[#003b4f] text-white shadow-sm'
                          : 'bg-white border-[#dde6eb] text-[#003b4f] hover:border-[#00749c] hover:text-[#00749c]'
                      }`}
                    >
                      {f.label}
                    </button>
                  );
                })}
              </div>

              <div className="relative w-full lg:w-72 shrink-0">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#57626c]"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  maxLength={120}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search services or deliverables..."
                  aria-label="Search core and supporting services"
                  className="w-full min-h-[44px] sm:min-h-[40px] rounded-xl border border-[#dde6eb] bg-white pl-9 pr-11 py-1.5 text-xs sm:text-sm text-[#003b4f] placeholder:text-[#57626c] focus:border-[#00749c] focus:outline-none focus:ring-2 focus:ring-[#00749c]/25 transition-colors"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear services search"
                    className="absolute right-1 top-1/2 -translate-y-1/2 h-9 w-9 rounded-lg inline-flex items-center justify-center text-[#57626c] hover:text-[#003b4f] hover:bg-[#f2f7f9] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-[#57626c]">
              <span role="status" aria-live="polite">
                Showing {filteredTracks.length} core tracks and {filteredSupportingItems.length} supporting capabilities
              </span>
              {(activeDiscipline !== 'all' || searchQuery) && (
                <button
                  type="button"
                  onClick={() => {
                    setActiveDiscipline('all');
                    setSearchQuery('');
                  }}
                  className="min-h-[44px] sm:min-h-[32px] px-1 text-xs font-semibold text-[#00749c] hover:text-[#003b4f] underline cursor-pointer rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]"
                >
                  Reset filters
                </button>
              )}
            </div>
          </div>

          {filteredTracks.length === 0 ? (
            <div className="wpc-panel-enter mt-10 rounded-2xl border border-[#dde6eb] bg-[#f7f9fa] p-8 text-center space-y-3">
              <p className="text-base font-semibold text-[#003b4f]">
                No core tracks matched your filter or query.
              </p>
              <button
                type="button"
                onClick={() => {
                  setActiveDiscipline('all');
                  setSearchQuery('');
                }}
                className="inline-flex items-center justify-center min-h-[44px] rounded-full bg-[#00749c] hover:bg-[#00b2d4] text-white hover:text-[#003b4f] px-5 py-2 text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] focus-visible:ring-offset-2"
              >
                Show All Core Services
              </button>
            </div>
          ) : (
            <FadeInUpOnScroll className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              {filteredTracks.map((track, idx) => {
                const Icon = getTrackIcon(track.id);
                const useTwoColBento = filteredTracks.length === 5 && idx < 2;
                const spanClass =
                  filteredTracks.length === 1
                    ? 'lg:col-span-12'
                    : filteredTracks.length === 2 || useTwoColBento
                      ? 'lg:col-span-6'
                      : 'lg:col-span-4';

                return (
                  <StaggerItem
                    key={track.id}
                    index={idx}
                    className={`wpc-panel-enter flex ${spanClass}`}
                  >
                    <SpotlightCard
                      as="article"
                      className="group wpc-studio-card w-full rounded-2xl border border-[#dde6eb] bg-[#f7f9fa] hover:bg-white hover:border-[#00749c] p-6 sm:p-8 flex flex-col justify-between"
                    >
                      {idx === 0 && <BorderBeam durationSec={9} />}
                      <div>
                        <ResponsivePicture
                          asset={SERVICES_HUB_TRACK_VISUALS[track.id] ?? STUDIO_IMAGES.wpArchitecture}
                          priority="lazy"
                          aspectClass="aspect-[16/10]"
                          sizes="(max-width: 1024px) 100vw, 40vw"
                          caption={false}
                          figureClassName="mb-5 group/img rounded-xl overflow-hidden border border-[#e9eff2] bg-[#eef3f6]"
                        />
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex items-center gap-2 text-xs font-mono">
                            <span className="font-bold text-[#00749c] tabular-nums">
                              {track.index}
                            </span>
                            <span aria-hidden="true" className="text-[#57626c]">
                              ·
                            </span>
                            <span className="font-medium text-[#57626c]">
                              {track.subtitle}
                            </span>
                          </div>
                          <span className="h-10 w-10 rounded-xl bg-white border border-[#dde6eb] group-hover:border-[#00749c]/40 group-hover:scale-105 text-[#00749c] inline-flex items-center justify-center shrink-0 transition-[border-color,transform] duration-200">
                            <Icon className="h-4 w-4" aria-hidden="true" />
                          </span>
                        </div>

                        <h3 className="text-xl sm:text-2xl font-semibold tracking-tight text-[#003b4f] mt-4 leading-snug group-hover:text-[#00749c] transition-colors">
                          {track.title}
                        </h3>

                        <p className="text-sm sm:text-[15px] text-[#2e2e2e] mt-3 leading-relaxed">
                          {track.description}
                        </p>

                        <ul className="mt-5 pt-5 border-t border-[#dde6eb] space-y-2.5">
                          {track.deliverables.map((item) => (
                            <li
                              key={item}
                              className="flex items-start gap-2.5 text-sm text-[#2e2e2e] leading-snug"
                            >
                              <Check
                                className="h-4 w-4 text-[#00749c] shrink-0 mt-0.5"
                                aria-hidden="true"
                              />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="mt-6 pt-5 border-t border-[#dde6eb] space-y-3">
                        <p className="text-xs font-mono text-[#57626c]">
                          {track.standards}
                        </p>
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <a
                            href={track.routePath || '/services/'}
                            onMouseEnter={() => prefetchRoute(track.routePath || '/services/')}
                            onFocus={() => prefetchRoute(track.routePath || '/services/')}
                            onPointerDown={() => prefetchRoute(track.routePath || '/services/')}
                            onClick={(e) => {
                              e.preventDefault();
                              onNavigatePath(track.routePath || '/services/');
                            }}
                            className="inline-flex items-center gap-2 min-h-[44px] sm:min-h-[40px] text-sm font-semibold text-[#00749c] hover:text-[#003b4f] transition-colors leading-snug focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] rounded-md"
                          >
                            <span>Explore {track.title}</span>
                            <span
                              aria-hidden="true"
                              className="h-6 w-6 rounded-full bg-white border border-[#dde6eb] inline-flex items-center justify-center shrink-0 transition-[background-color,border-color,color,transform] duration-200 group-hover:bg-[#00749c] group-hover:border-[#00749c] group-hover:text-white group-hover:translate-x-0.5"
                            >
                              <ArrowRight className="h-3.5 w-3.5" />
                            </span>
                          </a>

                          {track.routePath && (() => {
                            const hint = mapPathToBookingContext(track.routePath);
                            const bookHref = `/book-appointment/?track=${encodeURIComponent(
                              hint.trackId
                            )}&service=${encodeURIComponent(hint.service)}`;
                            return (
                              <a
                                href={bookHref}
                                onMouseEnter={() => prefetchRoute('/book-appointment/')}
                                onFocus={() => prefetchRoute('/book-appointment/')}
                                onClick={(e) => {
                                  e.preventDefault();
                                  onNavigatePath(bookHref);
                                }}
                                className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-[36px] text-xs font-semibold text-[#57626c] hover:text-[#003b4f] transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] rounded-md"
                              >
                                <Calendar className="h-3.5 w-3.5 text-[#00749c]" aria-hidden="true" />
                                <span>Book Scoping</span>
                              </a>
                            );
                          })()}
                        </div>
                      </div>
                    </SpotlightCard>
                  </StaggerItem>
                );
              })}
            </FadeInUpOnScroll>
          )}
        </div>
      </section>

      {/* Section 4: Supporting Technical Expertise */}
      <section
        id={SERVICES_HUB_DATA.supportingExpertiseSection.id}
        className="scroll-mt-24 py-18 lg:py-24 bg-[#f7f9fa] border-b border-[#dde6eb]"
      >
        <div className="max-w-7xl mx-auto px-6">
          <SectionHeading
            eyebrow={SERVICES_HUB_DATA.supportingExpertiseSection.eyebrow}
            title={SERVICES_HUB_DATA.supportingExpertiseSection.title}
            description={SERVICES_HUB_DATA.supportingExpertiseSection.description}
          />

          {filteredSupportingItems.length === 0 ? (
            <div className="wpc-panel-enter mt-10 rounded-2xl border border-[#dde6eb] bg-white p-8 text-center">
              <p className="text-sm text-[#57626c]">
                No supporting technical specialisms matched "{searchQuery}". Clear the filter above to view all seven supporting capabilities.
              </p>
            </div>
          ) : (
            <FadeInUpOnScroll className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
              {filteredSupportingItems.map((item, idx) => {
                const isLeadCard = idx === 0 && filteredSupportingItems.length > 2;
                return (
                  <StaggerItem
                    key={item.title}
                    index={idx}
                    className={`wpc-panel-enter flex ${isLeadCard ? 'md:col-span-2 lg:col-span-3' : ''}`}
                  >
                    <SpotlightCard
                      as="article"
                      className={`group wpc-studio-card w-full rounded-2xl border border-[#dde6eb] bg-white hover:border-[#00749c] p-6 sm:p-7 ${
                        isLeadCard
                          ? 'flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6'
                          : 'flex flex-col justify-between'
                      }`}
                    >
                      {isLeadCard && <BorderBeam durationSec={8} />}
                      <div className={isLeadCard ? 'max-w-3xl' : ''}>
                        <div className="flex items-center gap-2 text-xs font-mono">
                          <span className="font-bold text-[#00749c] tabular-nums">
                            {item.index}
                          </span>
                          <span aria-hidden="true" className="text-[#57626c]">
                            ·
                          </span>
                          <span className="text-[#57626c]">{item.category}</span>
                        </div>

                        <h3 className="text-lg sm:text-xl font-bold text-[#003b4f] mt-2.5 leading-snug group-hover:text-[#00749c] transition-colors">
                          {item.title}
                        </h3>

                        <p className="text-sm text-[#2e2e2e] mt-2.5 leading-relaxed">
                          {item.summary}
                        </p>
                      </div>

                      {item.href && item.ctaLabel ? (
                        <div
                          className={
                            isLeadCard
                              ? 'shrink-0 rounded-xl bg-[#f7f9fa] border border-[#e9eff2] px-5 py-3.5'
                              : 'mt-5 pt-4 border-t border-[#e9eff2]'
                          }
                        >
                          <a
                            href={item.href}
                            onMouseEnter={() => prefetchRoute(item.href!)}
                            onFocus={() => prefetchRoute(item.href!)}
                            onPointerDown={() => prefetchRoute(item.href!)}
                            onClick={(e) => {
                              e.preventDefault();
                              onNavigatePath(item.href!);
                            }}
                            className="inline-flex items-center gap-2 min-h-[44px] sm:min-h-[26px] text-xs font-semibold text-[#00749c] hover:text-[#003b4f] transition-colors leading-snug focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] rounded-md"
                          >
                            <span>{item.ctaLabel}</span>
                            <span
                              aria-hidden="true"
                              className="h-6 w-6 rounded-full bg-[#f7f9fa] border border-[#dde6eb] inline-flex items-center justify-center shrink-0 transition-[background-color,border-color,color,transform] duration-200 group-hover:bg-[#00749c] group-hover:border-[#00749c] group-hover:text-white group-hover:translate-x-0.5"
                            >
                              <ArrowRight className="h-3.5 w-3.5" />
                            </span>
                          </a>
                        </div>
                      ) : (
                        <div className="mt-5 pt-4 border-t border-[#e9eff2] text-xs font-mono text-[#57626c]">
                          Scoped directly per website requirements
                        </div>
                      )}
                    </SpotlightCard>
                  </StaggerItem>
                );
              })}
            </FadeInUpOnScroll>
          )}
        </div>
      </section>

      {/* Section 5: How We Work (Architectural Studio Cards + Connecting Rail) */}
      <section
        id={SERVICES_HUB_DATA.processSection.id}
        className="scroll-mt-24 py-18 lg:py-24 bg-[#003b4f] bg-deep-teal-grid text-white border-b border-white/10"
      >
        <div className="max-w-7xl mx-auto px-6">
          <SectionHeading
            revealMode="scroll-reveal"
            align="center"
            eyebrow={SERVICES_HUB_DATA.processSection.eyebrow}
            title={SERVICES_HUB_DATA.processSection.title}
            description={SERVICES_HUB_DATA.processSection.description}
            tone="dark"
          />

          <FadeInUpOnScroll className="mt-12 relative">
            <div aria-hidden="true" className="hidden lg:block relative mb-6 px-7">
              <div className="relative h-[2px] bg-white/10 overflow-hidden rounded-full">
                <div className="wpc-process-line h-full w-full bg-white/25" />
                <div
                  className="wpc-process-progress absolute inset-y-0 left-0 w-full bg-gradient-to-r from-[#00b2d4] via-[#4de1fa] to-[#00b2d4]"
                  style={{
                    transform: `scaleX(${(activeStage + 1) / Math.max(1, SERVICES_HUB_DATA.processSection.steps.length)})`,
                  }}
                />
              </div>
              <div className="grid grid-cols-4 gap-6 -mt-[6px]">
                {SERVICES_HUB_DATA.processSection.steps.map((step, idx) => {
                  const isCurrentOrPast = idx <= activeStage;
                  return (
                    <div key={step.step} className="flex items-center">
                      <span
                        data-active={idx === activeStage ? 'true' : 'false'}
                        style={{ '--wpc-stagger-index': idx } as CSSProperties}
                        className={`wpc-process-node h-2.5 w-2.5 rounded-full ring-4 ring-[#003b4f] ${
                          isCurrentOrPast ? 'bg-[#00b2d4]' : 'bg-white/35'
                        }`}
                      />
                    </div>
                  );
                })}
              </div>
            </div>

            <ol className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 lg:gap-6">
              {SERVICES_HUB_DATA.processSection.steps.map((step, idx) => {
                const isSelected = activeStage === idx;
                return (
                  <SpotlightCard
                    as="li"
                    tone="dark"
                    key={step.step}
                    onMouseEnter={() => setActiveStage(idx)}
                    style={{ '--wpc-stagger-index': idx } as CSSProperties}
                    className={`wpc-stagger-child group relative overflow-hidden rounded-2xl border transition-[border-color,background-color,box-shadow,transform] duration-200 flex min-h-[240px] ${
                      isSelected
                        ? 'border-[#00b2d4]/80 bg-[#0d4d63] -translate-y-1 shadow-[0_20px_42px_-20px_rgba(0,178,212,0.35)]'
                        : 'border-white/15 bg-[#064357] hover:bg-[#0b4a60] hover:border-[#00b2d4]/65 hover:-translate-y-1'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#00b2d4]/80 to-transparent transition-opacity duration-300 ${
                        isSelected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                      }`}
                    />
                    <button
                      type="button"
                      aria-pressed={isSelected}
                      onFocus={() => setActiveStage(idx)}
                      onClick={() => setActiveStage(idx)}
                      className="w-full h-full p-6 sm:p-7 flex flex-col justify-between text-left cursor-pointer rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#00b2d4]"
                    >
                      <div>
                        <p className="text-xs font-mono text-[#5ce1f7] transition-transform duration-200 group-hover:translate-x-0.5">
                          {step.deliverable}
                        </p>
                        <h3 className="text-xl font-semibold text-white mt-3 leading-snug">
                          {step.title}
                        </h3>
                        <p className="text-sm text-white/80 mt-3 leading-relaxed">
                          {step.summary}
                        </p>
                      </div>
                      <div className="w-full pt-6 mt-6 border-t border-white/10 flex items-end justify-between">
                        <span className="text-[11px] font-mono uppercase tracking-wider text-white/80">
                          Stage
                        </span>
                        <span
                          className={`font-display text-3xl font-semibold origin-bottom-right transition-[color,transform] duration-200 tabular-nums leading-none ${
                            isSelected
                              ? 'text-[#5ce1f7] scale-105'
                              : 'text-[#5ce1f7] group-hover:text-[#9ef0fc] group-hover:scale-105'
                          }`}
                        >
                          .{step.step.replace('.', '')}
                        </span>
                      </div>
                    </button>
                  </SpotlightCard>
                );
              })}
            </ol>
          </FadeInUpOnScroll>
        </div>
      </section>

      {/* Section 6: Why Choose WPCarePoint (Editorial Ledger) */}
      <section
        id={SERVICES_HUB_DATA.principlesSection.id}
        className="scroll-mt-24 py-18 lg:py-24 bg-[#f7f9fa] border-b border-[#dde6eb]"
      >
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          <div className="lg:col-span-5 lg:sticky lg:top-24">
            <SectionHeading
              eyebrow={SERVICES_HUB_DATA.principlesSection.eyebrow}
              title={SERVICES_HUB_DATA.principlesSection.title}
              description={SERVICES_HUB_DATA.principlesSection.description}
            />
          </div>

          <FadeInUpOnScroll className="lg:col-span-7 divide-y divide-[#dde6eb] border-t border-b border-[#dde6eb]">
            {SERVICES_HUB_DATA.principlesSection.items.map((item, idx) => (
              <StaggerItem key={item.index} index={idx}>
                <article className="wpc-ledger-row group py-7 sm:py-8 grid grid-cols-1 sm:grid-cols-12 gap-3 sm:gap-6 items-start transition-colors hover:bg-white/80 px-3 -mx-3 rounded-xl">
                  <div className="sm:col-span-2">
                    <span className="inline-block font-display text-2xl font-semibold text-[#00749c] group-hover:text-[#003b4f] group-hover:translate-x-0.5 transition-[color,transform] duration-200 tabular-nums">
                      {item.index}
                    </span>
                  </div>
                  <div className="sm:col-span-10 space-y-2">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="text-lg sm:text-xl font-semibold text-[#003b4f] group-hover:text-[#00749c] transition-colors leading-snug">
                        {item.title}
                      </h3>
                      <span className="text-xs font-mono text-[#57626c]">
                        {item.standard}
                      </span>
                    </div>
                    <p className="text-sm sm:text-[15px] text-[#2e2e2e] leading-relaxed">
                      {item.summary}
                    </p>
                  </div>
                </article>
              </StaggerItem>
            ))}
          </FadeInUpOnScroll>
        </div>
      </section>

      {/* Section 7: Frequently Asked Questions */}
      <section
        id="services-faq"
        className="scroll-mt-24 py-18 lg:py-24 bg-white border-b border-[#dde6eb]"
      >
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          <div className="lg:col-span-4 lg:sticky lg:top-24">
            <SectionHeading
              eyebrow="Services FAQ"
              title="Practical answers on choosing and scoping services."
              description="Clear detail on platform recommendations, fixed scoping, SEO care, and automation governance."
            />
          </div>

          <FadeInUpOnScroll className="lg:col-span-8">
            <FaqAccordion items={SERVICES_HUB_DATA.faqs} />
          </FadeInUpOnScroll>
        </div>
      </section>

      {/* Section 8: Final Contact CTA */}
      <CtaSection
        id="contact"
        eyebrow={SERVICES_HUB_DATA.cta.eyebrow}
        headline={SERVICES_HUB_DATA.cta.headline}
        description={SERVICES_HUB_DATA.cta.description}
        mailtoSubject={SERVICES_HUB_DATA.cta.mailtoSubject}
        primaryButtonLabel="Email wpcarepoint@gmail.com"
        contactRouteHref="/contact/"
        contactRouteLabel={SERVICES_HUB_DATA.cta.primaryButtonLabel}
        onNavigatePath={onNavigatePath}
      />
    </article>
  );
}
