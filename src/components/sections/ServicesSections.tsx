import { useState, type CSSProperties, type KeyboardEvent, type MouseEvent } from 'react';
import { ArrowRight, Check, Wrench, Zap } from 'lucide-react';
import { useSiteContent } from '../../context/SiteContentContext';
import { STUDIO_IMAGES, type ImageSeoAsset } from '../../data/imageSeoData';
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

  const trackCount = Math.max(1, CORE_SERVICE_TRACKS.length);
  const safeTrackIndex =
    activeTrackIndex < CORE_SERVICE_TRACKS.length ? activeTrackIndex : 0;
  const activeTrack = CORE_SERVICE_TRACKS[safeTrackIndex] ?? CORE_SERVICE_TRACKS[0];
  const seoAiSearchTrack =
    CORE_SERVICE_TRACKS.find((t) => t.id === 'seo-ai-search') ??
    CORE_SERVICE_TRACKS[4] ??
    CORE_SERVICE_TRACKS[0];

  const handleTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (CORE_SERVICE_TRACKS.length === 0) return;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveTrackIndex((index + 1) % CORE_SERVICE_TRACKS.length);
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveTrackIndex(
        (index - 1 + CORE_SERVICE_TRACKS.length) % CORE_SERVICE_TRACKS.length
      );
    }
  };

  return (
    <>
      {/* Section 3: Interactive Service Capabilities Explorer */}
      <section
        id="services-overview"
        className="scroll-mt-24 py-18 lg:py-24 bg-[#f7f9fa] border-b border-[#dde6eb]"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <SectionHeading
            revealMode="scroll-reveal"
            eyebrow="Capabilities"
            title="Five focused disciplines engineered cleanly together."
            description="Select a track to inspect deliverables or open its full specification."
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

          {/* Interactive Tablist + Active Specification Panel */}
          <FadeInUpOnScroll className="mt-12 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
            <StaggerItem
              index={0}
              className="lg:col-span-5 rounded-2xl border border-[#dde6eb] bg-white divide-y divide-[#e9eff2] overflow-hidden shadow-[0_8px_24px_-18px_rgba(0,59,79,0.12)]"
            >
              <div role="tablist" aria-label="WPCarePoint Core Services" className="divide-y divide-[#e9eff2]">
                {CORE_SERVICE_TRACKS.map((track, idx) => {
                  const isSelected = idx === safeTrackIndex;
                  return (
                    <button
                      key={track.id}
                      id={`tab-${track.id}`}
                      role="tab"
                      type="button"
                      aria-selected={isSelected}
                      aria-controls={isSelected ? `panel-${track.id}` : undefined}
                      tabIndex={isSelected ? 0 : -1}
                      onClick={() => setActiveTrackIndex(idx)}
                      onKeyDown={(e) => handleTabKeyDown(e, idx)}
                      className={`group relative w-full text-left px-4 sm:px-6 py-4 sm:py-5 transition-all duration-200 flex items-center justify-between gap-3 sm:gap-4 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#00749c] ${
                        isSelected
                          ? 'bg-[#003b4f] text-white'
                          : 'bg-white hover:bg-[#f2f7f9] text-[#003b4f]'
                      }`}
                    >
                      {/* Animated active-state indicator bar */}
                      <span
                        aria-hidden="true"
                        className={`absolute left-0 top-3 bottom-3 w-1 rounded-r-full bg-[#00b2d4] transition-transform duration-200 origin-center ${
                          isSelected ? 'scale-y-100' : 'scale-y-0 group-hover:scale-y-50'
                        }`}
                      />
                      <div className="min-w-0 pl-1">
                        <span
                          className={`text-xs font-mono font-semibold tabular-nums transition-colors ${
                            isSelected ? 'text-[#5ce1f7]' : 'text-[#00749c]'
                          }`}
                        >
                          {track.index} {track.subtitle}
                        </span>
                        <p className="text-base sm:text-[17px] font-semibold mt-1 leading-snug">
                          {track.title}
                        </p>
                      </div>
                      <span
                        aria-hidden="true"
                        className={`h-8 w-8 rounded-full inline-flex items-center justify-center shrink-0 transition-all duration-200 ${
                          isSelected
                            ? 'bg-[#00749c] text-white scale-105'
                            : 'bg-[#f7f9fa] text-[#57626c] group-hover:bg-white group-hover:text-[#00749c]'
                        }`}
                      >
                        <ArrowRight
                          className={`h-4 w-4 transition-transform duration-200 ${
                            isSelected
                              ? 'translate-x-0.5'
                              : 'group-hover:translate-x-0.5 group-focus-visible:translate-x-0.5'
                          }`}
                        />
                      </span>
                    </button>
                  );
                })}
              </div>
            </StaggerItem>

            <StaggerItem index={1} className="lg:col-span-7 space-y-5">
              <SpotlightCard
                id={`panel-${activeTrack.id}`}
                role="tabpanel"
                aria-labelledby={`tab-${activeTrack.id}`}
                className="relative rounded-2xl border border-[#dde6eb] bg-white p-5 sm:p-8 lg:p-9 space-y-6 shadow-[0_14px_34px_-22px_rgba(0,59,79,0.16)]"
              >
                <BorderBeam durationSec={8} />
                {/* Animated Track Blueprint Progress Bar */}
                <div aria-hidden="true" className="h-1 w-full rounded-full bg-[#eef3f6] overflow-hidden">
                  <div
                    className="h-full w-full bg-gradient-to-r from-[#003b4f] via-[#00749c] to-[#00b2d4] origin-left transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
                    style={{
                      transform: `scaleX(${(safeTrackIndex + 1) / trackCount})`,
                    }}
                  />
                </div>
                <div key={activeTrack.id} className="wpc-panel-enter space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e9eff2] pb-5">
                    <div>
                      <div className="flex items-center gap-2.5 text-xs font-mono">
                        <span className="font-semibold uppercase tracking-wider text-[#00749c]">
                          {activeTrack.index} {activeTrack.subtitle}
                        </span>
                        <span aria-hidden="true" className="text-[#57626c]">
                          /
                        </span>
                        <span className="text-[#57626c] tabular-nums">
                          Track {String(safeTrackIndex + 1).padStart(2, '0')} of{' '}
                          {String(trackCount).padStart(2, '0')}
                        </span>
                      </div>
                      <h3 className="text-2xl sm:text-[1.65rem] font-semibold tracking-tight text-[#003b4f] mt-1.5">
                        {activeTrack.title}
                      </h3>
                    </div>
                    <span className="text-xs font-mono text-[#57626c]">
                      {activeTrack.standards}
                    </span>
                  </div>

                  <p className="text-base text-[#2e2e2e] leading-relaxed">
                    {activeTrack.description}
                  </p>

                  <ResponsivePicture
                    asset={TRACK_VISUAL_MAP[activeTrack.id] ?? STUDIO_IMAGES.wpArchitecture}
                    priority="lazy"
                    aspectClass="aspect-[16/9]"
                    sizes="(max-width: 1024px) 100vw, 55vw"
                    figureClassName="group rounded-xl overflow-hidden border border-[#e9eff2] bg-[#eef3f6]"
                    captionClassName="px-4 py-2.5 bg-[#f7f9fa] border-t border-[#e9eff2] text-xs font-medium text-[#5a6570]"
                  />

                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
                    {activeTrack.deliverables.map((item, itemIdx) => (
                      <li
                        key={item}
                        style={{ '--wpc-item-index': itemIdx } as CSSProperties}
                        className="wpc-panel-item flex items-start gap-2.5 rounded-xl border border-[#e9eff2] bg-[#f7f9fa]/70 hover:bg-white hover:border-[#00749c]/45 transition-colors px-4 py-3 text-sm text-[#2e2e2e] leading-snug"
                      >
                        <Check
                          className="h-4 w-4 text-[#00749c] shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>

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
                      <span>Explore {activeTrack.title}</span>
                      <ArrowRight
                        className="h-4 w-4 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5 group-focus-visible:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </Button>

                    <a
                      href="#contact"
                      onClick={(e) => {
                        e.preventDefault();
                        onJumpToSection('#contact');
                      }}
                      className="inline-flex items-center min-h-[44px] text-xs font-semibold text-[#57626c] hover:text-[#003b4f] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] rounded-md px-2"
                    >
                      Book a consultation on this service →
                    </a>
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
        className="scroll-mt-24 py-18 lg:py-24 bg-white border-b border-[#dde6eb]"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <SectionHeading
            align="center"
            eyebrow="Website Care & Support"
            title="Predictable care keeping business sites backed up and stable."
            description="Three scoped monthly tiers—plus standalone one-off WordPress repairs."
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
              className={`mt-8 grid grid-cols-1 gap-6 lg:gap-7 items-stretch ${
                CARE_PLAN_TIERS.length === 1
                  ? 'md:grid-cols-1 max-w-md mx-auto'
                  : CARE_PLAN_TIERS.length === 2
                  ? 'md:grid-cols-2 max-w-4xl mx-auto'
                  : 'md:grid-cols-3'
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

                      <div className="p-5 sm:p-8">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="text-xl sm:text-2xl font-semibold tracking-tight text-[#003b4f]">
                            {tier.name}
                          </h3>
                        </div>
                        <p className="text-xs text-[#57626c] mt-1">{tier.audience}</p>

                        <p className="mt-5 pb-5 border-b border-[#e9eff2] text-lg font-mono font-bold text-[#00749c]">
                          {tier.pricingLabel}
                        </p>

                        <p className="mt-5 text-sm sm:text-[15px] text-[#2e2e2e] leading-relaxed">
                          {tier.summary}
                        </p>

                        <ul className="mt-6 space-y-3">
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
            <SpotlightCard className="wpc-panel-enter mt-8 rounded-2xl border border-[#dde6eb] bg-white overflow-hidden shadow-[0_14px_34px_-22px_rgba(0,59,79,0.16)]">
              <BorderBeam durationSec={9} />
              <div className="overflow-x-auto">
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

          {/* Decision #16: Security Visual + One-Off WordPress Quick Fix Pathway */}
          <FadeInUpOnScroll delay={0.08} className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-5 flex">
              <ResponsivePicture
                asset={STUDIO_IMAGES.wpSecurityLab}
                priority="lazy"
                aspectClass="aspect-[16/10]"
                sizes="(max-width: 1024px) 100vw, 40vw"
                figureClassName="group w-full rounded-2xl overflow-hidden border border-[#dde6eb] bg-[#eef3f6] flex flex-col justify-between"
                captionClassName="px-4 py-3 bg-[#f7f9fa] border-t border-[#e9eff2] text-xs font-medium text-[#5a6570] leading-relaxed"
              />
            </div>

            <SpotlightCard
              as="aside"
              id="quick-fix"
              className="lg:col-span-7 group wpc-studio-card scroll-mt-24 rounded-2xl border border-[#b9ccd6] bg-[#f7f9fa] hover:border-[#00749c] p-5 sm:p-8 flex flex-col justify-between gap-6"
            >
              <div className="flex items-start gap-4 max-w-2xl">
                <div className="h-12 w-12 rounded-2xl bg-[#003b4f] text-[#5ce1f7] flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105 group-hover:-rotate-3">
                  <Wrench className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-xs font-mono font-semibold uppercase tracking-wider text-[#00749c]">
                    One-Off Repairs &amp; Emergency Triage
                  </p>
                  <h3 className="text-lg sm:text-xl font-semibold text-[#003b4f] mt-1">
                    Need a standalone WordPress fix or malware triage?
                  </h3>
                  <p className="text-sm text-[#2e2e2e] mt-1.5 leading-relaxed">
                    Resolve plugin conflicts, fatal PHP errors, or security incidents without a monthly contract.
                  </p>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0 pt-2 border-t border-[#e9eff2]">
                {onNavigatePath && (
                  <Button
                    href="/services/website-care-support/#care-emergency"
                    onMouseEnter={() => prefetchRoute('/services/website-care-support/')}
                    onFocus={() => prefetchRoute('/services/website-care-support/')}
                    onClick={(e: MouseEvent<HTMLAnchorElement>) => {
                      e.preventDefault();
                      onNavigatePath('/services/website-care-support/#care-emergency');
                    }}
                    variant="secondary"
                    size="md"
                  >
                    Emergency Triage Details
                  </Button>
                )}
                <Button
                  href={`mailto:${brand.email}?subject=${encodeURIComponent(
                    'WordPress Quick Fix Request'
                  )}`}
                  variant="primary"
                  size="md"
                  className="group/btn"
                >
                  <span>Request Quick Fix</span>
                  <ArrowRight
                    className="h-4 w-4 shrink-0 transition-transform duration-150 group-hover/btn:translate-x-0.5 group-focus-visible/btn:translate-x-0.5"
                    aria-hidden="true"
                  />
                </Button>
              </div>
            </SpotlightCard>
          </FadeInUpOnScroll>
        </div>
      </section>

      {/* Section 5: Speed, Technical SEO & AI Search Spotlight */}
      <section
        id="seo-ai-search"
        className="scroll-mt-24 py-18 lg:py-24 bg-[#f7f9fa] border-b border-[#dde6eb]"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <FadeInUpOnScroll className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            <StaggerItem index={0} className="lg:col-span-6 space-y-5">
              <div className="inline-flex items-center gap-3">
                <span aria-hidden="true" className="wpc-rule-draw h-px w-6 bg-[#dde6eb]" />
                <p className="text-xs font-mono font-semibold uppercase tracking-[0.12em] text-[#00749c]">
                  Speed, Technical SEO &amp; AI Search
                </p>
              </div>
              <h2 className="text-3xl sm:text-4xl font-semibold tracking-[-0.03em] text-[#003b4f] leading-[1.1] text-balance">
                Faster Core Web Vitals and structured clarity for Google UK and AI search.
              </h2>
              <p className="text-base sm:text-[17px] text-[#2e2e2e] leading-relaxed">
                {seoAiSearchTrack.description}
              </p>
              <ul className="space-y-3 pt-2">
                {seoAiSearchTrack.deliverables.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2.5 text-sm sm:text-[15px] text-[#2e2e2e] leading-snug"
                  >
                    <Check
                      className="h-4 w-4 text-[#00749c] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <div className="pt-4 flex flex-wrap gap-4">
                <Button
                  href="/services/ai-search-optimisation/"
                  onMouseEnter={() => prefetchRoute('/services/ai-search-optimisation/')}
                  onFocus={() => prefetchRoute('/services/ai-search-optimisation/')}
                  onClick={(e: MouseEvent<HTMLAnchorElement>) => {
                    e.preventDefault();
                    if (onNavigatePath) {
                      onNavigatePath('/services/ai-search-optimisation/');
                    } else {
                      onExploreService('ai-search-optimisation');
                    }
                  }}
                  variant="secondary"
                  size="md"
                  className="group"
                >
                  <span>SEO &amp; AI Search Details</span>
                  <ArrowRight
                    className="h-4 w-4 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5 group-focus-visible:translate-x-0.5"
                    aria-hidden="true"
                  />
                </Button>
              </div>
            </StaggerItem>

            <StaggerItem index={1} className="lg:col-span-6">
              <SpotlightCard
                as="aside"
                className="group wpc-studio-card rounded-2xl border border-[#b9ccd6] bg-white hover:border-[#00749c] p-5 sm:p-8 lg:p-9 space-y-6 shadow-[0_14px_34px_-24px_rgba(0,59,79,0.16)]"
              >
                <BorderBeam durationSec={9} />
                <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3">
                  <div className="flex items-center gap-2 text-[#00749c]">
                    <Zap
                      className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:scale-110"
                      aria-hidden="true"
                    />
                    <span className="text-xs font-mono font-semibold uppercase tracking-wider">
                      WordPress Speed Optimisation
                    </span>
                  </div>
                  <span className="text-xs font-mono text-[#57626c]">CWV · Staging Tested</span>
                </div>

                <ResponsivePicture
                  asset={STUDIO_IMAGES.seoAiSearchGraph}
                  priority="lazy"
                  aspectClass="aspect-[16/9]"
                  sizes="(max-width: 1024px) 100vw, 45vw"
                  figureClassName="group rounded-xl overflow-hidden border border-[#e9eff2] bg-[#eef3f6]"
                  captionClassName="px-4 py-2.5 bg-[#f7f9fa] border-t border-[#e9eff2] text-xs font-medium text-[#5a6570]"
                />

                <h3 className="text-xl sm:text-2xl font-semibold tracking-tight text-[#003b4f] leading-snug">
                  Diagnostic Core Web Vitals tuning—without brittle caching tricks.
                </h3>

                <p className="text-sm sm:text-[15px] text-[#2e2e2e] leading-relaxed">
                  We trace slowdowns across images, scripts, SQL tables, and TTFB—applying fixes safely in staging.
                </p>

                <dl className="divide-y divide-[#e9eff2] border-t border-b border-[#e9eff2] text-sm">
                  <div className="wpc-ledger-row py-4">
                    <dt className="font-semibold text-[#003b4f]">
                      LCP, INP &amp; CLS Engineering
                    </dt>
                    <dd className="text-[#57626c] mt-1">
                      WebP media, font preloads, and zero mobile layout shift.
                    </dd>
                  </div>
                  <div className="wpc-ledger-row py-4">
                    <dt className="font-semibold text-[#003b4f]">
                      WooCommerce-Safe Caching
                    </dt>
                    <dd className="text-[#57626c] mt-1">
                      Dynamic baskets, forms, and nonces kept safely excluded.
                    </dd>
                  </div>
                </dl>

                <div className="pt-1 flex flex-wrap items-center justify-between gap-3">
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
                    href="#contact"
                    onClick={(e) => {
                      e.preventDefault();
                      onJumpToSection('#contact');
                    }}
                    className="inline-flex items-center min-h-[44px] text-xs font-semibold text-[#57626c] hover:text-[#003b4f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] rounded-md px-1"
                  >
                    Book a Speed Consultation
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
