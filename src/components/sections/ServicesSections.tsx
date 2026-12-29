import { useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  Layers,
  Search,
  ShieldCheck,
  Wrench,
  Zap,
} from 'lucide-react';
import { useSiteContent } from '../../context/SiteContentContext';
import { STUDIO_IMAGES, type ImageSeoAsset } from '../../data/imageSeoData';
import { reportConversionEvent } from '../../lib/visitorTelemetry';
import { prefetchRoute } from '../../routeLoader';
import { FadeInUpOnScroll, StaggerItem } from '../MotionPrimitives';
import { BorderBeam } from '../ui/BorderBeam';
import { Button } from '../ui/Button';
import { ResponsivePicture } from '../ui/ResponsivePicture';
import { SectionHeading } from '../ui/SectionHeading';
import { SpotlightCard } from '../ui/SpotlightCard';

const TRACK_VISUAL_MAP: Record<string, ImageSeoAsset> = {
  'website-development': STUDIO_IMAGES.wpArchitecture,
  'ecommerce-development': STUDIO_IMAGES.ecommerceStudio,
  'ai-automation': STUDIO_IMAGES.aiAutomation,
  'website-care': STUDIO_IMAGES.wpCareDesk,
  'seo-ai-search': STUDIO_IMAGES.seoAiSearchGraph,
};

interface ServicesSectionsProps {
  onExploreService: (slug: string) => void;
  onNavigatePath?: (path: string) => void;
  onJumpToSection: (hash: string) => void;
}

export function ServicesSections({
  onExploreService,
  onNavigatePath,
  onJumpToSection,
}: ServicesSectionsProps) {
  const { brand, services: CORE_SERVICE_TRACKS, carePlans: CARE_PLAN_TIERS } = useSiteContent();
  const [activeTrackIndex, setActiveTrackIndex] = useState(0);
  const [careViewMode, setCareViewMode] = useState<'cards' | 'compare'>('cards');
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const trackCount = Math.max(1, CORE_SERVICE_TRACKS.length);
  const safeTrackIndex =
    activeTrackIndex < CORE_SERVICE_TRACKS.length ? activeTrackIndex : 0;
  const activeTrack = CORE_SERVICE_TRACKS[safeTrackIndex] ?? CORE_SERVICE_TRACKS[0];
  const seoAiSearchTrack =
    CORE_SERVICE_TRACKS.find((t) => t.id === 'seo-ai-search') ??
    CORE_SERVICE_TRACKS[4] ??
    CORE_SERVICE_TRACKS[0];

  const buildBookingHref = (track?: string, service?: string) => {
    const params = new URLSearchParams();
    if (track) params.set('track', track);
    if (service) params.set('service', service);
    const qs = params.toString();
    return qs ? `/book-appointment/?${qs}` : '/book-appointment/';
  };

  const handleBookingLinkClick = (
    e: MouseEvent<HTMLAnchorElement>,
    href: string
  ) => {
    e.preventDefault();
    reportConversionEvent('/', 'service_cta');
    if (onNavigatePath) {
      onNavigatePath(href);
    } else {
      onJumpToSection('#contact');
    }
  };

  const handleTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const count = CORE_SERVICE_TRACKS.length;
    if (count === 0) return;
    let nextIndex: number | null = null;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      nextIndex = (index + 1) % count;
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      nextIndex = (index - 1 + count) % count;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = count - 1;
    }
    if (nextIndex !== null) {
      event.preventDefault();
      setActiveTrackIndex(nextIndex);
      tabRefs.current[nextIndex]?.focus();
    }
  };

  return (
    <>
      {/* Section 3: Interactive Service Capabilities Explorer */}
      <section
        id="services-overview"
        className="scroll-mt-24 py-16 lg:py-20 bg-[#f7f9fa] border-b border-[#dde6eb]"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <SectionHeading
            align="center"
            revealMode="scroll-reveal"
            eyebrow="Capabilities"
            title="Five disciplines engineered cleanly together."
            description="Select a track to inspect deliverables or open its full page."
            actions={
              onNavigatePath ? (
                <Button
                  href="/services/"
                  onMouseEnter={() => prefetchRoute('/services/')}
                  onFocus={() => prefetchRoute('/services/')}
                  onClick={(e: MouseEvent<HTMLAnchorElement>) => {
                    e.preventDefault();
                    onNavigatePath('/services/');
                  }}
                  variant="secondary"
                  size="md"
                >
                  View Full Services Directory
                </Button>
              ) : undefined
            }
          />

          {/* Centered Horizontal Segmented Track Selector */}
          <FadeInUpOnScroll className="mt-10 lg:mt-12 space-y-6">
            <StaggerItem index={0} className="max-w-6xl mx-auto">
              <div
                role="tablist"
                aria-label="WPCarePoint Core Services"
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2 p-2 rounded-2xl border border-[#dde6eb] bg-white shadow-[0_8px_24px_-18px_rgba(0,59,79,0.12)]"
              >
                {CORE_SERVICE_TRACKS.map((track, idx) => {
                  const isSelected = idx === safeTrackIndex;
                  return (
                    <button
                      key={track.id}
                      id={`tab-${track.id}`}
                      ref={(el) => {
                        tabRefs.current[idx] = el;
                      }}
                      role="tab"
                      type="button"
                      aria-selected={isSelected}
                      aria-controls={isSelected ? `panel-${track.id}` : undefined}
                      tabIndex={isSelected ? 0 : -1}
                      onClick={() => setActiveTrackIndex(idx)}
                      onKeyDown={(e) => handleTabKeyDown(e, idx)}
                      className={`group relative w-full min-h-[60px] text-left sm:text-center px-3.5 py-3 rounded-xl transition-[background-color,color,box-shadow] duration-200 flex sm:flex-col items-center justify-between sm:justify-center gap-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] ${
                        isSelected
                          ? 'bg-[#003b4f] text-white shadow-[0_10px_22px_-14px_rgba(0,59,79,0.65)]'
                          : 'bg-transparent hover:bg-[#f2f7f9] text-[#003b4f]'
                      }`}
                    >
                      <span
                        className={`text-[11px] font-mono font-semibold tabular-nums transition-colors ${
                          isSelected ? 'text-[#5ce1f7]' : 'text-[#00749c]'
                        }`}
                      >
                        {track.index}
                      </span>
                      <span className="flex-1 sm:flex-none text-sm font-semibold leading-snug text-left sm:text-center">
                        {track.title}
                      </span>
                      <ArrowRight
                        className={`h-4 w-4 shrink-0 sm:hidden transition-transform duration-200 ${
                          isSelected
                            ? 'text-[#5ce1f7] translate-x-0.5'
                            : 'text-[#57626c]'
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  );
                })}
              </div>
            </StaggerItem>

            {/* Centered Balanced Showcase Panel */}
            <StaggerItem index={1} className="max-w-6xl mx-auto">
              <SpotlightCard
                id={`panel-${activeTrack.id}`}
                role="tabpanel"
                aria-labelledby={`tab-${activeTrack.id}`}
                className="relative rounded-3xl border border-[#dde6eb] bg-white overflow-hidden shadow-[0_18px_42px_-26px_rgba(0,59,79,0.18)]"
              >
                <BorderBeam durationSec={8} />
                {/* Thin Track Progress Hairline */}
                <div aria-hidden="true" className="h-1 w-full bg-[#eef3f6]">
                  <div
                    className="h-full w-full bg-gradient-to-r from-[#003b4f] via-[#00749c] to-[#00b2d4] origin-left transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
                    style={{
                      transform: `scaleX(${(safeTrackIndex + 1) / trackCount})`,
                    }}
                  />
                </div>

                <div
                  key={activeTrack.id}
                  className="wpc-panel-enter grid grid-cols-1 lg:grid-cols-12 items-stretch"
                >
                  <div className="lg:col-span-6 flex bg-[#eef3f6] border-b lg:border-b-0 lg:border-r border-[#e9eff2]">
                    <ResponsivePicture
                      asset={TRACK_VISUAL_MAP[activeTrack.id] ?? STUDIO_IMAGES.wpArchitecture}
                      priority="lazy"
                      aspectClass="aspect-[16/10] lg:aspect-auto lg:flex-1 lg:min-h-[340px]"
                      sizes="(max-width: 1024px) 100vw, 48vw"
                      figureClassName="group w-full h-full flex flex-col overflow-hidden bg-[#eef3f6]"
                      captionClassName="px-5 py-3.5 bg-[#f7f9fa] border-t border-[#e9eff2] text-xs font-medium text-[#57626c] leading-relaxed"
                    />
                  </div>

                  <div className="lg:col-span-6 p-6 sm:p-8 lg:p-9 flex flex-col justify-between gap-6">
                    <div className="space-y-5">
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#e9eff2]">
                        <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                          <span className="font-semibold uppercase tracking-wider text-[#00749c]">
                            {activeTrack.index} {activeTrack.subtitle}
                          </span>
                        </div>
                        <span className="text-xs font-mono text-[#57626c] tabular-nums">
                          Track {String(safeTrackIndex + 1).padStart(2, '0')} /{' '}
                          {String(trackCount).padStart(2, '0')}
                        </span>
                      </div>

                      <div>
                        <h3 className="text-2xl sm:text-[1.75rem] font-semibold tracking-tight text-[#003b4f] leading-tight">
                          {activeTrack.title}
                        </h3>
                        <p className="mt-3 text-sm sm:text-[15px] text-[#2e2e2e] leading-relaxed">
                          {activeTrack.description}
                        </p>
                      </div>

                      {(activeTrack.bestFor || activeTrack.problemsSolved) && (
                        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border border-[#e9eff2] bg-[#f7f9fa] px-4 py-3 text-xs leading-relaxed">
                          {activeTrack.bestFor && (
                            <div>
                              <dt className="font-mono font-semibold uppercase tracking-wider text-[#00749c]">
                                Best for
                              </dt>
                              <dd className="text-[#2e2e2e] mt-0.5">{activeTrack.bestFor}</dd>
                            </div>
                          )}
                          {activeTrack.problemsSolved && (
                            <div>
                              <dt className="font-mono font-semibold uppercase tracking-wider text-[#00749c]">
                                Solves
                              </dt>
                              <dd className="text-[#2e2e2e] mt-0.5">{activeTrack.problemsSolved}</dd>
                            </div>
                          )}
                        </dl>
                      )}

                      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {activeTrack.deliverables.map((item, itemIdx) => (
                          <li
                            key={item}
                            style={{ '--wpc-item-index': itemIdx } as CSSProperties}
                            className="wpc-panel-item flex items-start gap-2.5 rounded-xl border border-[#e9eff2] bg-[#f7f9fa] px-3.5 py-3 text-sm text-[#2e2e2e] leading-snug"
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

                    <div className="pt-5 border-t border-[#e9eff2] flex flex-wrap items-center justify-between gap-4">
                      <Button
                        href={
                          activeTrack.routePath ||
                          (activeTrack.serviceSlug
                            ? `/services/${activeTrack.serviceSlug}/`
                            : '/services/')
                        }
                        onMouseEnter={() => {
                          const target =
                            activeTrack.routePath ||
                            (activeTrack.serviceSlug
                              ? `/services/${activeTrack.serviceSlug}/`
                              : '/services/');
                          prefetchRoute(target);
                        }}
                        onFocus={() => {
                          const target =
                            activeTrack.routePath ||
                            (activeTrack.serviceSlug
                              ? `/services/${activeTrack.serviceSlug}/`
                              : '/services/');
                          prefetchRoute(target);
                        }}
                        onPointerDown={() => {
                          const target =
                            activeTrack.routePath ||
                            (activeTrack.serviceSlug
                              ? `/services/${activeTrack.serviceSlug}/`
                              : '/services/');
                          prefetchRoute(target);
                        }}
                        onClick={(e: MouseEvent<HTMLAnchorElement>) => {
                          e.preventDefault();
                          if (activeTrack.routePath && onNavigatePath) {
                            onNavigatePath(activeTrack.routePath);
                          } else if (activeTrack.serviceSlug) {
                            onExploreService(activeTrack.serviceSlug);
                          } else if (onNavigatePath) {
                            onNavigatePath('/services/');
                          }
                        }}
                        variant="primary"
                        size="md"
                        className="group"
                      >
                        <span>{activeTrack.ctaLabel || `Explore ${activeTrack.title}`}</span>
                        <ArrowRight
                          className="h-4 w-4 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5 group-focus-visible:translate-x-0.5"
                          aria-hidden="true"
                        />
                      </Button>

                      <a
                        href={buildBookingHref(
                          activeTrack.bookingTrack,
                          activeTrack.bookingService
                        )}
                        onMouseEnter={() => prefetchRoute('/book-appointment/')}
                        onFocus={() => prefetchRoute('/book-appointment/')}
                        onClick={(e) =>
                          handleBookingLinkClick(
                            e,
                            buildBookingHref(
                              activeTrack.bookingTrack,
                              activeTrack.bookingService
                            )
                          )
                        }
                        className="inline-flex items-center min-h-[44px] text-xs font-semibold text-[#00749c] hover:text-[#003b4f] underline underline-offset-4 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] rounded-md px-1"
                      >
                        Book a scoping slot →
                      </a>
                    </div>
                  </div>
                </div>
              </SpotlightCard>
            </StaggerItem>
          </FadeInUpOnScroll>
        </div>
      </section>

      {/* Section 4: Website Care & Technical Support */}
      <section
        id="website-care"
        className="scroll-mt-24 py-16 lg:py-20 bg-white border-b border-[#dde6eb]"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <SectionHeading
            align="center"
            eyebrow="Website Care & Support"
            title="Predictable care for business websites."
            description="Three scoped monthly tiers—plus standalone repairs."
            actions={
              onNavigatePath ? (
                <Button
                  href="/services/website-care-support/"
                  onMouseEnter={() => prefetchRoute('/services/website-care-support/')}
                  onFocus={() => prefetchRoute('/services/website-care-support/')}
                  onClick={(e: MouseEvent<HTMLAnchorElement>) => {
                    e.preventDefault();
                    onNavigatePath('/services/website-care-support/');
                  }}
                  variant="secondary"
                  size="md"
                >
                  Full Care Specification
                </Button>
              ) : undefined
            }
          />

          {/* Interactive Plan Cards / Side-by-Side Matrix View Switcher */}
          <div className="mt-8 flex justify-center">
            <div
              role="group"
              aria-label="Care plan display view"
              className="inline-flex flex-wrap justify-center items-center gap-1.5 rounded-2xl border border-[#dde6eb] bg-[#f7f9fa] p-1.5 shadow-[0_6px_16px_-12px_rgba(0,59,79,0.12)]"
            >
              <button
                type="button"
                aria-pressed={careViewMode === 'cards'}
                onClick={() => setCareViewMode('cards')}
                className={`min-h-[44px] rounded-xl px-3.5 sm:px-4 py-2 text-xs font-semibold transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] ${
                  careViewMode === 'cards'
                    ? 'bg-[#003b4f] text-white shadow-sm'
                    : 'text-[#003b4f] hover:bg-white'
                }`}
              >
                Plan Overview Cards
              </button>
              <button
                type="button"
                aria-pressed={careViewMode === 'compare'}
                onClick={() => setCareViewMode('compare')}
                className={`min-h-[44px] rounded-xl px-3.5 sm:px-4 py-2 text-xs font-semibold transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] ${
                  careViewMode === 'compare'
                    ? 'bg-[#003b4f] text-white shadow-sm'
                    : 'text-[#003b4f] hover:bg-white'
                }`}
              >
                Compare Plan Coverage
              </button>
            </div>
          </div>

          {careViewMode === 'cards' ? (
            <FadeInUpOnScroll
              className={`mt-8 grid grid-cols-1 gap-6 lg:gap-7 items-stretch mx-auto ${
                CARE_PLAN_TIERS.length === 1
                  ? 'md:grid-cols-1 max-w-md'
                  : CARE_PLAN_TIERS.length === 2
                  ? 'md:grid-cols-2 max-w-4xl'
                  : 'md:grid-cols-3 max-w-6xl'
              }`}
            >
              {CARE_PLAN_TIERS.map((tier, idx) => (
                <StaggerItem key={tier.id} index={idx} className="flex">
                  <SpotlightCard
                    as="article"
                    className={`group wpc-studio-card w-full rounded-2xl border overflow-hidden flex flex-col justify-between ${
                      tier.highlighted
                        ? 'bg-[#f7f9fa] border-[#00749c] ring-1 ring-[#00749c]/25'
                        : 'bg-white border-[#dde6eb] hover:border-[#00749c]/50'
                    }`}
                  >
                    {tier.highlighted && <BorderBeam durationSec={6} />}
                    <div>
                      {tier.highlighted && (
                        <div className="bg-[#003b4f] px-6 py-2.5 flex items-center justify-between text-xs font-mono relative">
                          <span className="font-semibold uppercase tracking-wider text-[#5ce1f7]">
                            Most Requested Tier
                          </span>
                          <span className="text-white/85">Growth &amp; Speed</span>
                          <span
                            aria-hidden="true"
                            className="wpc-shimmer-line pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-[#00b2d4]/25"
                          />
                        </div>
                      )}

                      <div className="p-5 sm:p-7">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="text-xl sm:text-2xl font-semibold tracking-tight text-[#003b4f]">
                            {tier.name}
                          </h3>
                        </div>
                        <p className="text-xs text-[#57626c] mt-1">{tier.audience}</p>

                        <p className="mt-4 pb-4 border-b border-[#e9eff2] text-lg font-mono font-bold text-[#00749c]">
                          {tier.pricingLabel}
                        </p>

                        <p className="mt-4 text-sm sm:text-[15px] text-[#2e2e2e] leading-relaxed">
                          {tier.summary}
                        </p>

                        <ul className="mt-5 space-y-2.5">
                          {tier.highlights.map((bullet) => (
                            <li
                              key={bullet}
                              className="flex items-start gap-2.5 text-sm text-[#2e2e2e] leading-snug"
                            >
                              <Check
                                className="h-4 w-4 text-[#00749c] shrink-0 mt-0.5"
                                aria-hidden="true"
                              />
                              <span>{bullet}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    <div className="px-5 sm:px-8 pb-5 sm:pb-8 pt-4 sm:pt-5 border-t border-[#e9eff2]">
                      <Button
                        href={`mailto:${brand.email}?subject=${encodeURIComponent(
                          `Website Care Enquiry — ${tier.name}`
                        )}`}
                        aria-label={`${tier.pricingLabel} — ${tier.name}`}
                        variant={tier.highlighted ? 'primary' : 'secondary'}
                        size="md"
                        className="group/btn w-full"
                      >
                        <span>{tier.pricingLabel}</span>
                        <ArrowRight
                          className="h-4 w-4 shrink-0 transition-transform duration-150 group-hover/btn:translate-x-0.5 group-focus-visible/btn:translate-x-0.5"
                          aria-hidden="true"
                        />
                      </Button>
                    </div>
                  </SpotlightCard>
                </StaggerItem>
              ))}
            </FadeInUpOnScroll>
          ) : (
            <SpotlightCard className="wpc-panel-enter mt-8 max-w-6xl mx-auto rounded-3xl border border-[#d6e2e8] bg-white overflow-hidden shadow-[0_16px_38px_-24px_rgba(0,59,79,0.16)]">
              <BorderBeam durationSec={9} />
              <div
                tabIndex={0}
                role="region"
                aria-label="Website care plan comparison table"
                className="overflow-x-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#00749c]"
              >
                <table className="w-full min-w-[640px] text-left border-collapse text-sm">
                  <thead>
                    <tr className="bg-[#003b4f] text-white">
                      <th scope="col" className="px-6 py-4 font-mono text-xs uppercase tracking-wider text-white/85">
                        Operational Dimension
                      </th>
                      {CARE_PLAN_TIERS.map((tier) => (
                        <th key={tier.id} scope="col" className="px-6 py-4">
                          <span className="block font-semibold text-base text-white">
                            {tier.name}
                          </span>
                          <span className="block font-mono text-xs text-[#5ce1f7] mt-0.5">
                            {tier.pricingLabel}
                          </span>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e9eff2]">
                    {[
                      {
                        label: 'Best Suited For',
                        values: CARE_PLAN_TIERS.map((t) => t.audience),
                      },
                      {
                        label: 'Core Focus',
                        values: CARE_PLAN_TIERS.map((t) => t.highlights[0] ?? t.summary),
                      },
                      {
                        label: 'Update & Verification',
                        values: CARE_PLAN_TIERS.map((t) => t.highlights[1] ?? 'Staging verified'),
                      },
                      {
                        label: 'Security & Performance',
                        values: CARE_PLAN_TIERS.map((t) => t.highlights[2] ?? 'Proactive monitoring'),
                      },
                      {
                        label: 'Additional Coverage',
                        values: CARE_PLAN_TIERS.map((t) => t.highlights[3] ?? 'Direct UK support'),
                      },
                    ].map((row) => (
                      <tr key={row.label} className="wpc-ledger-row hover:bg-[#f7f9fa] transition-colors">
                        <th scope="row" className="px-6 py-4 font-semibold text-[#003b4f] align-top">
                          {row.label}
                        </th>
                        {row.values.map((val, colIdx) => (
                          <td key={`${row.label}-${colIdx}`} className="px-6 py-4 text-[#2e2e2e] align-top">
                            <span className="inline-flex items-start gap-2">
                              <Check className="h-4 w-4 text-[#00749c] shrink-0 mt-0.5" aria-hidden="true" />
                              <span>{val}</span>
                            </span>
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="px-6 py-4 bg-[#f7f9fa] border-t border-[#e9eff2] flex flex-wrap items-center justify-between gap-4">
                <p className="text-xs text-[#57626c]">
                  All plans operate strictly under your own UK hosting and domain ownership.
                </p>
                <div className="flex flex-wrap gap-3">
                  {CARE_PLAN_TIERS.map((tier) => (
                    <a
                      key={tier.id}
                      href={`mailto:${brand.email}?subject=${encodeURIComponent(
                        `Website Care Enquiry — ${tier.name}`
                      )}`}
                      className="inline-flex items-center gap-1.5 min-h-[36px] px-1 text-xs font-semibold text-[#00749c] hover:text-[#003b4f] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] rounded-md"
                    >
                      <span>Enquire: {tier.name}</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  ))}
                </div>
              </div>
            </SpotlightCard>
          )}

          {/* Decision #16: Unified Security Visual + One-Off WordPress Quick Fix Pathway */}
          <FadeInUpOnScroll delay={0.08} className="mt-12 max-w-6xl mx-auto">
            <SpotlightCard
              as="aside"
              id="quick-fix"
              className="group wpc-studio-card scroll-mt-24 rounded-3xl border border-[#d6e2e8] bg-white hover:border-[#00749c] overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch shadow-[0_18px_42px_-26px_rgba(0,59,79,0.18)]"
            >
              <div className="lg:col-span-5 flex bg-[#eef3f6] border-b lg:border-b-0 lg:border-r border-[#e9eff2]">
                <ResponsivePicture
                  asset={STUDIO_IMAGES.wpSecurityLab}
                  priority="lazy"
                  aspectClass="aspect-[16/10] lg:aspect-auto lg:flex-1 lg:min-h-[280px]"
                  sizes="(max-width: 1024px) 100vw, 40vw"
                  figureClassName="group w-full h-full flex flex-col overflow-hidden bg-[#eef3f6]"
                  captionClassName="px-5 py-3.5 bg-[#f7f9fa] border-t border-[#e9eff2] text-xs font-medium text-[#57626c] leading-relaxed"
                />
              </div>

              <div className="lg:col-span-7 p-6 sm:p-8 lg:p-10 flex flex-col justify-center gap-5">
                <div className="space-y-4">
                  <div className="flex items-center gap-3.5">
                    <div className="wpc-icon-tile h-11 w-11 rounded-2xl bg-[#003b4f] text-[#5ce1f7] flex items-center justify-center shrink-0">
                      <Wrench className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <p className="text-xs font-mono font-semibold uppercase tracking-[0.12em] text-[#00749c]">
                      One-Off Repairs &amp; Triage
                    </p>
                  </div>

                  <div>
                    <h3 className="text-2xl sm:text-[1.6rem] font-semibold tracking-tight text-[#003b4f] leading-snug text-balance">
                      Need a standalone WordPress fix?
                    </h3>
                    <p className="text-sm sm:text-[15px] text-[#2e2e2e] mt-2 leading-relaxed max-w-xl">
                      Fix plugin conflicts, PHP errors, or malware incidents with written scope and no monthly contract.
                    </p>
                  </div>

                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                    {[
                      { label: 'Plugin & PHP errors', Icon: AlertTriangle },
                      { label: 'Malware triage & hardening', Icon: ShieldCheck },
                      { label: 'Isolated staging checks', Icon: Layers },
                      { label: 'Zero monthly lock-in', Icon: Check },
                    ].map(({ label, Icon }) => (
                      <li
                        key={label}
                        className="flex items-center gap-2.5 rounded-xl border border-[#e9eff2] bg-[#f7f9fa] px-3.5 py-2.5 text-sm font-medium text-[#2e2e2e]"
                      >
                        <Icon
                          className="h-4 w-4 text-[#00749c] shrink-0"
                          aria-hidden="true"
                        />
                        <span>{label}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="pt-5 border-t border-[#e9eff2] flex flex-wrap items-center gap-3">
                  <Button
                    href={buildBookingHref('quick-check', 'Website Care & Technical Support')}
                    onMouseEnter={() => prefetchRoute('/book-appointment/')}
                    onFocus={() => prefetchRoute('/book-appointment/')}
                    onClick={(e: MouseEvent<HTMLAnchorElement>) =>
                      handleBookingLinkClick(
                        e,
                        buildBookingHref('quick-check', 'Website Care & Technical Support')
                      )
                    }
                    variant="primary"
                    size="md"
                    className="group/btn"
                  >
                    <span>Book 15-Min Triage</span>
                    <ArrowRight
                      className="h-4 w-4 shrink-0 transition-transform duration-150 group-hover/btn:translate-x-0.5 group-focus-visible/btn:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </Button>
                  <Button
                    href={`mailto:${brand.email}?subject=${encodeURIComponent(
                      'WordPress Quick Fix Request'
                    )}`}
                    variant="secondary"
                    size="md"
                  >
                    Email Quick Fix Details
                  </Button>
                  {onNavigatePath && (
                    <a
                      href="/services/website-care-support/#care-emergency"
                      onMouseEnter={() => prefetchRoute('/services/website-care-support/')}
                      onFocus={() => prefetchRoute('/services/website-care-support/')}
                      onClick={(e) => {
                        e.preventDefault();
                        onNavigatePath('/services/website-care-support/#care-emergency');
                      }}
                      className="inline-flex items-center min-h-[44px] px-1 text-xs font-semibold text-[#57626c] hover:text-[#003b4f] underline underline-offset-4 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] rounded-md"
                    >
                      Emergency Triage Details →
                    </a>
                  )}
                </div>
              </div>
            </SpotlightCard>
          </FadeInUpOnScroll>
        </div>
      </section>

      {/* Section 5: Speed, Technical SEO & AI Search Spotlight */}
      <section
        id="seo-ai-search"
        className="scroll-mt-24 py-16 lg:py-20 bg-[#f7f9fa] border-b border-[#dde6eb]"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <SectionHeading
            align="center"
            revealMode="scroll-reveal"
            eyebrow="Speed, Technical SEO & AI Search"
            title="Faster Core Web Vitals and clearer structure."
            description="Built for real load speed, clean crawlability, and accurate search visibility."
          />

          <FadeInUpOnScroll className="mt-10 max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-7 items-stretch">
            {/* Left Balanced Card: Technical SEO & AI Search */}
            <StaggerItem index={0} className="flex">
              <SpotlightCard
                as="article"
                className="group wpc-studio-card w-full rounded-3xl border border-[#d6e2e8] bg-white hover:border-[#00749c] overflow-hidden flex flex-col justify-between shadow-[0_16px_38px_-24px_rgba(0,59,79,0.16)]"
              >
                <BorderBeam durationSec={9} />
                <div>
                  <ResponsivePicture
                    asset={STUDIO_IMAGES.seoAiSearchGraph}
                    priority="lazy"
                    aspectClass="aspect-[16/9]"
                    sizes="(max-width: 1024px) 100vw, 48vw"
                    figureClassName="group w-full overflow-hidden bg-[#eef3f6] border-b border-[#e9eff2]"
                    captionClassName="px-5 py-3 bg-[#f7f9fa] border-t border-[#e9eff2] text-xs font-medium text-[#57626c]"
                  />

                  <div className="p-6 sm:p-7 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 text-[#00749c]">
                        <span className="wpc-icon-tile h-8 w-8 rounded-xl bg-[#003b4f] text-[#5ce1f7] inline-flex items-center justify-center shrink-0">
                          <Search className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <span className="text-xs font-mono font-semibold uppercase tracking-wider">
                          Technical SEO &amp; AI Search
                        </span>
                      </div>
                      <span className="text-xs font-mono text-[#57626c]">Schema · AIO / GEO</span>
                    </div>

                    <div className="space-y-2">
                      <h3 className="text-xl sm:text-[1.4rem] font-semibold tracking-tight text-[#003b4f] leading-snug">
                        Structured clarity for Google UK and AI discovery.
                      </h3>
                      <p className="text-sm text-[#57626c] leading-relaxed">
                        {seoAiSearchTrack.description}
                      </p>
                    </div>

                    <ul className="divide-y divide-[#e9eff2] border-t border-b border-[#e9eff2]">
                      {seoAiSearchTrack.deliverables.map((item) => (
                        <li
                          key={item}
                          className="flex items-center gap-3 py-3 text-sm text-[#2e2e2e] leading-snug"
                        >
                          <Check
                            className="h-4 w-4 text-[#00749c] shrink-0"
                            aria-hidden="true"
                          />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="px-6 sm:px-8 py-4 bg-[#f7f9fa] border-t border-[#e9eff2] flex flex-wrap items-center justify-between gap-3">
                  <a
                    href="/services/ai-search-optimisation/"
                    onMouseEnter={() => prefetchRoute('/services/ai-search-optimisation/')}
                    onFocus={() => prefetchRoute('/services/ai-search-optimisation/')}
                    onClick={(e) => {
                      e.preventDefault();
                      if (onNavigatePath) {
                        onNavigatePath('/services/ai-search-optimisation/');
                      } else {
                        onExploreService('ai-search-optimisation');
                      }
                    }}
                    className="inline-flex items-center gap-1.5 min-h-[44px] text-sm font-semibold text-[#00749c] hover:text-[#003b4f] transition-colors group/link focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] rounded-md"
                  >
                    <span>SEO &amp; AI Search Details</span>
                    <ArrowRight
                      className="h-4 w-4 transition-transform duration-150 group-hover/link:translate-x-1 group-focus-visible/link:translate-x-1"
                      aria-hidden="true"
                    />
                  </a>
                  <a
                    href={buildBookingHref('architecture-audit', 'SEO & AI Search Optimisation')}
                    onMouseEnter={() => prefetchRoute('/book-appointment/')}
                    onFocus={() => prefetchRoute('/book-appointment/')}
                    onClick={(e) =>
                      handleBookingLinkClick(
                        e,
                        buildBookingHref('architecture-audit', 'SEO & AI Search Optimisation')
                      )
                    }
                    className="inline-flex items-center min-h-[44px] text-xs font-semibold text-[#57626c] hover:text-[#003b4f] underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] rounded-md px-1"
                  >
                    Book SEO &amp; AI Review
                  </a>
                </div>
              </SpotlightCard>
            </StaggerItem>

            {/* Right Balanced Card: WordPress Speed Optimisation */}
            <StaggerItem index={1} className="flex">
              <SpotlightCard
                as="aside"
                className="group wpc-studio-card w-full rounded-3xl border border-[#d6e2e8] bg-white hover:border-[#00749c] overflow-hidden flex flex-col justify-between shadow-[0_16px_38px_-24px_rgba(0,59,79,0.16)]"
              >
                <BorderBeam durationSec={9} />
                <div>
                  <ResponsivePicture
                    asset={STUDIO_IMAGES.wpSpeedAnalytics}
                    priority="lazy"
                    aspectClass="aspect-[16/9]"
                    sizes="(max-width: 1024px) 100vw, 48vw"
                    figureClassName="group w-full overflow-hidden bg-[#eef3f6] border-b border-[#e9eff2]"
                    captionClassName="px-5 py-3 bg-[#f7f9fa] border-t border-[#e9eff2] text-xs font-medium text-[#57626c]"
                  />

                  <div className="p-6 sm:p-7 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 text-[#00749c]">
                        <span className="wpc-icon-tile h-8 w-8 rounded-xl bg-[#00749c] text-white inline-flex items-center justify-center shrink-0">
                          <Zap className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <span className="text-xs font-mono font-semibold uppercase tracking-wider">
                          WordPress Speed Optimisation
                        </span>
                      </div>
                      <span className="text-xs font-mono text-[#57626c]">CWV · Staging Tested</span>
                    </div>

                    <div className="space-y-2">
                      <h3 className="text-xl sm:text-[1.4rem] font-semibold tracking-tight text-[#003b4f] leading-snug">
                        Diagnostic speed tuning without brittle caching tricks.
                      </h3>
                      <p className="text-sm text-[#57626c] leading-relaxed">
                        Bottlenecks across images, scripts, SQL, and TTFB fixed safely on staging.
                      </p>
                    </div>

                    <dl className="divide-y divide-[#e9eff2] border-t border-b border-[#e9eff2] text-sm">
                      <div className="py-3.5">
                        <dt className="font-semibold text-[#003b4f]">
                          LCP, INP &amp; CLS Engineering
                        </dt>
                        <dd className="text-[#57626c] mt-0.5">
                          WebP media, font preloads, and zero mobile layout shift.
                        </dd>
                      </div>
                      <div className="py-3.5">
                        <dt className="font-semibold text-[#003b4f]">
                          WooCommerce-Safe Caching
                        </dt>
                        <dd className="text-[#57626c] mt-0.5">
                          Dynamic baskets, forms, and nonces kept safely excluded.
                        </dd>
                      </div>
                    </dl>
                  </div>
                </div>

                <div className="px-6 sm:px-8 py-4 bg-[#f7f9fa] border-t border-[#e9eff2] flex flex-wrap items-center justify-between gap-3">
                  <a
                    href="/wordpress-speed-optimisation/"
                    onMouseEnter={() => prefetchRoute('/wordpress-speed-optimisation/')}
                    onFocus={() => prefetchRoute('/wordpress-speed-optimisation/')}
                    onPointerDown={() => prefetchRoute('/wordpress-speed-optimisation/')}
                    onClick={(e) => {
                      e.preventDefault();
                      if (onNavigatePath) {
                        onNavigatePath('/wordpress-speed-optimisation/');
                      } else {
                        onJumpToSection('#contact');
                      }
                    }}
                    className="inline-flex items-center gap-1.5 min-h-[44px] text-sm font-semibold text-[#00749c] hover:text-[#003b4f] transition-colors group/link focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] rounded-md"
                  >
                    <span>Explore WordPress Speed</span>
                    <ArrowRight
                      className="h-4 w-4 transition-transform duration-150 group-hover/link:translate-x-1 group-focus-visible/link:translate-x-1"
                      aria-hidden="true"
                    />
                  </a>
                  <a
                    href={buildBookingHref('architecture-audit', 'WordPress Speed Optimisation')}
                    onMouseEnter={() => prefetchRoute('/book-appointment/')}
                    onFocus={() => prefetchRoute('/book-appointment/')}
                    onClick={(e) =>
                      handleBookingLinkClick(
                        e,
                        buildBookingHref('architecture-audit', 'WordPress Speed Optimisation')
                      )
                    }
                    className="inline-flex items-center min-h-[44px] text-xs font-semibold text-[#57626c] hover:text-[#003b4f] underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] rounded-md px-1"
                  >
                    Book Speed Review
                  </a>
                </div>
              </SpotlightCard>
            </StaggerItem>
          </FadeInUpOnScroll>
        </div>
      </section>
    </>
  );
}
