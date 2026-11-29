import { useState, type KeyboardEvent, type MouseEvent } from 'react';
import { ArrowRight, Check, Wrench, Zap } from 'lucide-react';
import {
  BRAND_INFO,
  CARE_PLAN_TIERS,
  CORE_SERVICE_TRACKS,
} from '../../data/homepageData';
import { FadeInUpOnScroll, StaggerItem } from '../MotionPrimitives';
import { Button } from '../ui/Button';
import { SectionHeading } from '../ui/SectionHeading';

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
  const [activeTrackIndex, setActiveTrackIndex] = useState(0);
  const [archFailed, setArchFailed] = useState(false);

  const activeTrack = CORE_SERVICE_TRACKS[activeTrackIndex] ?? CORE_SERVICE_TRACKS[0];
  const seoAiSearchTrack = CORE_SERVICE_TRACKS[4];

  const handleTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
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
        <div className="max-w-7xl mx-auto px-6">
          <SectionHeading
            eyebrow="Capabilities"
            title="Five focused disciplines engineered cleanly together."
            description="Select a track to inspect deliverables and platform standards, or open its full specification."
            actions={
              onNavigatePath ? (
                <Button
                  href="/services/"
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
                  const isSelected = idx === activeTrackIndex;
                  return (
                    <button
                      key={track.id}
                      id={`tab-${track.id}`}
                      role="tab"
                      type="button"
                      aria-selected={isSelected}
                      aria-controls={`panel-${track.id}`}
                      tabIndex={isSelected ? 0 : -1}
                      onClick={() => setActiveTrackIndex(idx)}
                      onKeyDown={(e) => handleTabKeyDown(e, idx)}
                      className={`group relative w-full text-left px-6 py-5 transition-all duration-200 flex items-center justify-between gap-4 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#00749c] ${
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
                            isSelected ? 'text-[#00b2d4]' : 'text-[#00749c]'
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
                            : 'bg-[#f7f9fa] text-[#6c757d] group-hover:bg-white group-hover:text-[#00749c]'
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
              <div
                key={activeTrack.id}
                id={`panel-${activeTrack.id}`}
                role="tabpanel"
                aria-labelledby={`tab-${activeTrack.id}`}
                className="wpc-panel-enter rounded-2xl border border-[#dde6eb] bg-white p-7 sm:p-9 space-y-6 shadow-[0_12px_32px_-20px_rgba(0,59,79,0.14)]"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e9eff2] pb-5">
                  <div>
                    <p className="text-xs font-mono font-semibold uppercase tracking-wider text-[#00749c]">
                      {activeTrack.index} {activeTrack.subtitle}
                    </p>
                    <h3 className="text-2xl sm:text-[1.65rem] font-semibold tracking-tight text-[#003b4f] mt-1.5">
                      {activeTrack.title}
                    </h3>
                  </div>
                  <span className="text-xs font-mono text-[#6c757d]">
                    {activeTrack.standards}
                  </span>
                </div>

                <p className="text-base text-[#2e2e2e] leading-relaxed">
                  {activeTrack.description}
                </p>

                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                  {activeTrack.deliverables.map((item) => (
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

                <div className="pt-5 border-t border-[#e9eff2] flex flex-wrap items-center justify-between gap-4">
                  <Button
                    href={activeTrack.routePath || `/services/${activeTrack.serviceSlug}/`}
                    onClick={(e: MouseEvent<HTMLAnchorElement>) => {
                      e.preventDefault();
                      if (activeTrack.routePath && onNavigatePath) {
                        onNavigatePath(activeTrack.routePath);
                      } else if (activeTrack.serviceSlug) {
                        onExploreService(activeTrack.serviceSlug);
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
                    className="inline-flex items-center min-h-[44px] text-xs font-semibold text-[#6c757d] hover:text-[#003b4f] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] rounded-md px-2"
                  >
                    Book a consultation on this service →
                  </a>
                </div>
              </div>

              {/* Direct Crawlable Index Strip Across Core Routes */}
              <div className="group wpc-studio-card rounded-2xl border border-[#dde6eb] bg-white p-5 sm:p-6 grid grid-cols-1 sm:grid-cols-12 gap-5 items-center">
                <div className="sm:col-span-5 aspect-[16/10] rounded-xl overflow-hidden bg-[#eef3f6] border border-[#e9eff2]">
                  {archFailed ? (
                    <div className="w-full h-full flex items-center justify-center p-4 text-xs text-[#6c757d]">
                      {BRAND_INFO.architectureImageAlt}
                    </div>
                  ) : (
                    <img
                      src={BRAND_INFO.architectureImageUrl}
                      alt={BRAND_INFO.architectureImageAlt}
                      width={1200}
                      height={896}
                      loading="lazy"
                      decoding="async"
                      onError={() => setArchFailed(true)}
                      className="wpc-media-reveal w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                    />
                  )}
                </div>
                <div className="sm:col-span-7 space-y-2.5">
                  <p className="text-xs font-mono font-semibold uppercase tracking-wider text-[#00749c]">
                    Engineering Principle
                  </p>
                  <p className="text-base font-semibold text-[#003b4f] leading-snug">
                    Lean codebases engineered for direct team ownership.
                  </p>
                  <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs font-medium text-[#00749c]">
                    {CORE_SERVICE_TRACKS.map((t) => (
                      <li key={t.id}>
                        <a
                          href={t.routePath || '#'}
                          onClick={(e) => {
                            if (t.routePath && onNavigatePath) {
                              e.preventDefault();
                              onNavigatePath(t.routePath);
                            }
                          }}
                          className="inline-flex items-center min-h-[36px] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] rounded"
                        >
                          {t.title}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </StaggerItem>
          </FadeInUpOnScroll>
        </div>
      </section>

      {/* Section 4: Website Care & Technical Support */}
      <section
        id="website-care"
        className="scroll-mt-24 py-18 lg:py-24 bg-white border-b border-[#dde6eb]"
      >
        <div className="max-w-7xl mx-auto px-6">
          <SectionHeading
            align="center"
            eyebrow="Website Care & Support"
            title="Predictable maintenance to keep business sites backed up and stable."
            description="Three scoped tiers without hidden add-ons—plus one-off WordPress repairs and emergency triage."
            actions={
              onNavigatePath ? (
                <Button
                  href="/services/website-care-support/"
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

          <FadeInUpOnScroll className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-7 items-stretch">
            {CARE_PLAN_TIERS.map((tier, idx) => (
              <StaggerItem key={tier.id} index={idx} className="flex">
                <article
                  className={`group wpc-studio-card w-full rounded-2xl border overflow-hidden flex flex-col justify-between ${
                    tier.highlighted
                      ? 'bg-[#f7f9fa] border-[#00749c] ring-1 ring-[#00749c]/25'
                      : 'bg-white border-[#dde6eb] hover:border-[#00749c]/50'
                  }`}
                >
                  <div>
                    {tier.highlighted && (
                      <div className="bg-[#003b4f] px-6 py-2.5 flex items-center justify-between text-xs font-mono">
                        <span className="font-semibold uppercase tracking-wider text-[#00b2d4]">
                          Most Requested Tier
                        </span>
                        <span className="text-white/80">Growth &amp; Speed</span>
                      </div>
                    )}

                    <div className="p-7 sm:p-8">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-xl sm:text-2xl font-semibold tracking-tight text-[#003b4f]">
                          {tier.name}
                        </h3>
                      </div>
                      <p className="text-xs text-[#6c757d] mt-1">{tier.audience}</p>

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

                  <div className="px-7 sm:px-8 pb-7 sm:pb-8 pt-5 border-t border-[#e9eff2]">
                    <Button
                      href={`mailto:${BRAND_INFO.email}?subject=${encodeURIComponent(
                        `Website Care Enquiry — ${tier.name}`
                      )}`}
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
                </article>
              </StaggerItem>
            ))}
          </FadeInUpOnScroll>

          {/* Decision #16: Compact One-Off WordPress Quick Fix Pathway */}
          <FadeInUpOnScroll delay={0.08}>
            <aside
              id="quick-fix"
              className="group wpc-studio-card scroll-mt-24 mt-10 rounded-2xl border border-[#b9ccd6] bg-[#f7f9fa] hover:border-[#00749c] p-7 sm:p-8 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6"
            >
              <div className="flex items-start gap-4 max-w-2xl">
                <div className="h-12 w-12 rounded-2xl bg-[#003b4f] text-[#00b2d4] flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105 group-hover:-rotate-3">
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
                    Resolve plugin conflicts, fatal PHP errors, broken layouts, or suspected
                    security incidents without locking into a monthly retainer.
                  </p>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
                {onNavigatePath && (
                  <Button
                    href="/services/website-care-support/#care-emergency"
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
                  href={`mailto:${BRAND_INFO.email}?subject=${encodeURIComponent(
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
            </aside>
          </FadeInUpOnScroll>
        </div>
      </section>

      {/* Section 5: Speed, Technical SEO & AI Search Spotlight */}
      <section
        id="seo-ai-search"
        className="scroll-mt-24 py-18 lg:py-24 bg-[#f7f9fa] border-b border-[#dde6eb]"
      >
        <div className="max-w-7xl mx-auto px-6">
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
              <aside className="group wpc-studio-card rounded-2xl border border-[#b9ccd6] bg-white hover:border-[#00749c] p-7 sm:p-9 space-y-6">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-[#00749c]">
                    <Zap
                      className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:scale-110"
                      aria-hidden="true"
                    />
                    <span className="text-xs font-mono font-semibold uppercase tracking-wider">
                      WordPress Speed Optimisation
                    </span>
                  </div>
                  <span className="text-xs font-mono text-[#6c757d]">CWV · Staging Tested</span>
                </div>

                <h3 className="text-xl sm:text-2xl font-semibold tracking-tight text-[#003b4f] leading-snug">
                  Diagnostic Core Web Vitals tuning—without brittle caching tricks.
                </h3>

                <p className="text-sm sm:text-[15px] text-[#2e2e2e] leading-relaxed">
                  We trace genuine slowdowns across images, theme scripts, autoloaded SQL tables,
                  and UK server TTFB, then apply verified fixes safely in staging.
                </p>

                <dl className="divide-y divide-[#e9eff2] border-t border-b border-[#e9eff2] text-sm">
                  <div className="py-4">
                    <dt className="font-semibold text-[#003b4f]">
                      LCP, INP &amp; CLS Engineering
                    </dt>
                    <dd className="text-[#6c757d] mt-1">
                      Targeted image delivery, font preloads, and zero layout shift on mobile.
                    </dd>
                  </div>
                  <div className="py-4">
                    <dt className="font-semibold text-[#003b4f]">
                      WooCommerce-Safe Caching
                    </dt>
                    <dd className="text-[#6c757d] mt-1">
                      Dynamic baskets, forms, and nonces kept safely excluded and tested live.
                    </dd>
                  </div>
                </dl>

                <div className="pt-1 flex flex-wrap items-center justify-between gap-3">
                  <a
                    href="/wordpress-speed-optimisation/"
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
                    className="inline-flex items-center min-h-[44px] text-xs font-semibold text-[#6c757d] hover:text-[#003b4f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] rounded-md px-1"
                  >
                    Book a Speed Consultation
                  </a>
                </div>
              </aside>
            </StaggerItem>
          </FadeInUpOnScroll>
        </div>
      </section>
    </>
  );
}
