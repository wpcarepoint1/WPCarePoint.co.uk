import { Suspense, lazy, useEffect, useMemo, useState, type CSSProperties } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CalendarCheck,
  Check,
  Compass,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import {
  type DedicatedServicePageConfig,
  type ServiceProblemsSectionConfig,
  type ServiceSuitabilitySectionConfig,
} from '../../data/servicePageTypes';
import { BRAND_INFO } from '../../data/homepageData';
import type { ImageSeoAsset } from '../../data/imageSeoData';
import { mapPathToBookingContext } from '../../lib/marketingAttribution';
import { prefetchRoute } from '../../routeLoader';
import { FadeInUpOnScroll, StaggerItem, useScrollSpy } from '../MotionPrimitives';
import { BorderBeam } from '../ui/BorderBeam';
import { Button } from '../ui/Button';
import { FaqAccordion } from '../ui/FaqAccordion';
import { ResponsivePicture } from '../ui/ResponsivePicture';
import { ScrollReveal } from '../ui/ScrollReveal';
import { SectionHeading } from '../ui/SectionHeading';
import { SpotlightCard } from '../ui/SpotlightCard';
import { getServiceVisualTheme } from './serviceVisualTheme';

const ServiceVisualDiagram = lazy(() =>
  import('./ServiceVisualDiagrams').then((m) => ({
    default: m.ServiceVisualDiagram,
  }))
);

export type SectionSurface = 'white' | 'slate';

function getSectionSurfaceClasses(surface: SectionSurface): string {
  return surface === 'white'
    ? 'bg-white border-b border-[#dde6eb]'
    : 'bg-[#f7f9fa] border-b border-[#dde6eb]';
}

function getCardSurfaceClasses(surface: SectionSurface): string {
  return surface === 'white' ? 'bg-[#f7f9fa]' : 'bg-white';
}

export function ServiceJumpNav({
  links,
  routePath,
  onJumpToSection,
  onNavigatePath,
}: {
  links: DedicatedServicePageConfig['jumpLinks'];
  routePath?: string;
  onJumpToSection: (targetId: string) => void;
  onNavigatePath?: (path: string) => void;
}) {
  const sectionIds = useMemo(() => links.map((l) => l.targetId), [links]);
  const activeId = useScrollSpy(sectionIds, 210);
  const bookingHint = routePath ? mapPathToBookingContext(routePath) : null;
  const bookingHref = bookingHint
    ? `/book-appointment/?track=${encodeURIComponent(
        bookingHint.trackId
      )}&service=${encodeURIComponent(bookingHint.service)}&source=${encodeURIComponent(
        routePath || '/'
      )}`
    : null;

  return (
    <nav
      aria-label="Page Sections"
      className="bg-white border-b border-[#dde6eb]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 flex items-center justify-between gap-4">
        <div className="relative min-w-0 flex-1">
          <div className="flex items-center gap-6 overflow-x-auto wpc-no-scrollbar py-1 pr-6 sm:pr-0 min-w-0">
            {links.map((item) => {
              const isActive = activeId === item.targetId;
              return (
                <a
                  key={item.targetId}
                  href={`#${item.targetId}`}
                  aria-label={`${item.label} section on this page`}
                  aria-current={isActive ? 'location' : undefined}
                  data-active={isActive ? 'true' : 'false'}
                  onClick={(e) => {
                    e.preventDefault();
                    onJumpToSection(item.targetId);
                  }}
                  className={`wpc-nav-link inline-flex items-center min-h-[44px] sm:min-h-[38px] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] rounded-md px-0.5 ${
                    isActive || item.targetId === 'contact'
                      ? 'text-[#00749c] hover:text-[#003b4f]'
                      : 'text-[#2e2e2e] hover:text-[#00749c]'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </div>
          <div
            aria-hidden="true"
            className="pointer-events-none sm:hidden absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-white to-transparent"
          />
        </div>

        {bookingHref && (
          <a
            href={bookingHref}
            onMouseEnter={() => prefetchRoute('/book-appointment/')}
            onFocus={() => prefetchRoute('/book-appointment/')}
            onClick={(e) => {
              e.preventDefault();
              if (onNavigatePath) {
                onNavigatePath(bookingHref);
              } else {
                window.location.assign(bookingHref);
              }
            }}
            className="hidden md:inline-flex items-center gap-1.5 min-h-[36px] text-xs font-semibold text-[#003b4f] hover:text-[#00749c] whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] rounded-md"
          >
            <CalendarCheck className="h-3.5 w-3.5 text-[#00749c]" aria-hidden="true" />
            <span>Book Scoping</span>
          </a>
        )}
      </div>
    </nav>
  );
}

export function ServiceIntroSection({
  intro,
  surface = 'white',
}: {
  intro: DedicatedServicePageConfig['introSection'];
  surface?: SectionSurface;
}) {
  return (
    <section
      id={intro.id}
      className={`scroll-mt-20 overflow-x-clip py-16 lg:py-24 ${getSectionSurfaceClasses(surface)}`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
        <ScrollReveal
          enableBlur
          blurStrength={2}
          baseOpacity={0.22}
          baseRotation={0.8}
          className="lg:col-span-7 space-y-5"
        >
          <div className="inline-flex items-center gap-3">
            <span aria-hidden="true" className="wpc-rule-draw h-px w-6 bg-[#b9ccd6]" />
            <p className="text-xs font-semibold tracking-[0.04em] text-[#00749c]">
              {intro.eyebrow}
            </p>
          </div>
          <h2 className="text-2xl sm:text-3xl lg:text-[2.25rem] font-semibold tracking-[-0.025em] text-[#003b4f] leading-[1.15] text-balance">
            {intro.title}
          </h2>
          <div className="space-y-4 pt-2 max-w-[65ch]">
            {intro.paragraphs.map((paragraph) => (
              <p
                key={paragraph}
                className="text-base sm:text-[17px] text-[#2e2e2e] leading-relaxed"
              >
                {paragraph}
              </p>
            ))}
          </div>
        </ScrollReveal>

        <FadeInUpOnScroll delay={0.08} variant="right" className="lg:col-span-5">
          <SpotlightCard
            as="aside"
            className={`wpc-studio-card rounded-3xl border border-[#dde6eb] ${getCardSurfaceClasses(
              surface
            )} p-7 sm:p-8 shadow-[0_14px_34px_-24px_rgba(0,59,79,0.14)]`}
          >
            <BorderBeam durationSec={9} />
            <div className="flex items-center gap-2 text-[#00749c]">
              <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="text-xs font-semibold">{intro.asideEyebrow}</span>
            </div>

            <h3 className="text-lg sm:text-xl font-semibold text-[#003b4f] mt-2 leading-snug">
              {intro.asideTitle}
            </h3>

            <dl className="mt-5 divide-y divide-[#e9eff2] border-t border-[#dde6eb]">
              {intro.asidePoints.map((pt) => (
                <div key={pt.title} className="py-4 first:pt-4 last:pb-0">
                  <dt className="text-sm font-semibold text-[#003b4f]">{pt.title}</dt>
                  <dd className="text-sm text-[#2e2e2e] mt-1 leading-relaxed">
                    {pt.detail}
                  </dd>
                </div>
              ))}
            </dl>
          </SpotlightCard>
        </FadeInUpOnScroll>
      </div>
    </section>
  );
}

export function ServiceSuitabilitySection({
  suitability,
  onNavigatePath,
  surface = 'slate',
}: {
  suitability: ServiceSuitabilitySectionConfig;
  onNavigatePath: (path: string) => void;
  surface?: SectionSurface;
}) {
  return (
    <section
      id={suitability.id}
      className={`scroll-mt-20 py-16 lg:py-24 ${getSectionSurfaceClasses(surface)}`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <SectionHeading
          eyebrow={suitability.eyebrow}
          title={suitability.title}
          description={suitability.description}
        />

        {/* Flattened layout: zero nested boxes inside bordered boxes */}
        <FadeInUpOnScroll className="mt-12 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start pt-10 border-t border-[#dde6eb]">
          <StaggerItem index={0} className="lg:col-span-7">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#00749c]">
              <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{suitability.goodFitTitle}</span>
            </div>

            <dl className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-7">
              {suitability.goodFit.map((item) => (
                <div
                  key={item.title}
                  className="pb-5 border-b border-[#dde6eb] space-y-1.5"
                >
                  <dt className="text-base font-semibold text-[#003b4f] leading-snug">
                    {item.title}
                  </dt>
                  <dd className="text-sm text-[#2e2e2e] leading-relaxed">
                    {item.detail}
                  </dd>
                </div>
              ))}
            </dl>
          </StaggerItem>

          <StaggerItem index={1} className="lg:col-span-5">
            <aside className="space-y-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#00749c]">
                <Compass className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{suitability.considerOtherTitle}</span>
              </div>

              <ul className="space-y-3 pt-1">
                {suitability.considerOther.map((alt) => (
                  <li key={alt.label}>
                    <a
                      href={alt.routePath}
                      onMouseEnter={() => prefetchRoute(alt.routePath)}
                      onFocus={() => prefetchRoute(alt.routePath)}
                      onPointerDown={() => prefetchRoute(alt.routePath)}
                      onClick={(e) => {
                        e.preventDefault();
                        onNavigatePath(alt.routePath);
                      }}
                      className="group block rounded-2xl border border-[#dde6eb] bg-white hover:border-[#00749c] hover:-translate-y-0.5 transition-[border-color,transform] duration-200 p-5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-sm sm:text-base font-semibold text-[#003b4f] group-hover:text-[#00749c] transition-colors">
                          {alt.label}
                        </span>
                        <span
                          aria-hidden="true"
                          className="h-7 w-7 rounded-full bg-[#f7f9fa] border border-[#dde6eb] text-[#00749c] inline-flex items-center justify-center shrink-0 transition-[background-color,border-color,color,transform] duration-200 group-hover:bg-[#00749c] group-hover:border-[#00749c] group-hover:text-white group-hover:translate-x-0.5"
                        >
                          <ArrowRight className="h-3.5 w-3.5" />
                        </span>
                      </div>
                      <p className="text-sm text-[#57626c] mt-2 leading-relaxed">
                        {alt.note}
                      </p>
                    </a>
                  </li>
                ))}
              </ul>
            </aside>
          </StaggerItem>
        </FadeInUpOnScroll>
      </div>
    </section>
  );
}

export function ServiceProblemsSection({
  problems,
  surface = 'white',
}: {
  problems: ServiceProblemsSectionConfig;
  surface?: SectionSurface;
}) {
  const cardBg = getCardSurfaceClasses(surface);
  const [focusedIndex, setFocusedIndex] = useState<number | null>(null);

  useEffect(() => {
    setFocusedIndex(null);
  }, [problems]);

  return (
    <section
      id={problems.id}
      className={`scroll-mt-20 py-16 lg:py-24 ${getSectionSurfaceClasses(surface)}`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <SectionHeading
          eyebrow={problems.eyebrow}
          title={problems.title}
          description={problems.description}
        />

        {problems.layout === 'comparison-rows' ? (
          <FadeInUpOnScroll className="mt-10 divide-y divide-[#dde6eb] border-t border-b border-[#dde6eb]">
            {problems.items.map((item, idx) => {
              const isHighlighted = focusedIndex === idx;
              return (
                <StaggerItem key={item.index} index={idx}>
                  <article
                    className={`wpc-ledger-row group py-7 sm:py-8 px-4 sm:px-6 -mx-4 sm:-mx-6 rounded-2xl grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-8 items-start transition-colors ${
                      isHighlighted
                        ? surface === 'white'
                          ? 'bg-[#f2f8fa]'
                          : 'bg-white shadow-[0_12px_28px_-22px_rgba(0,59,79,0.2)]'
                        : 'hover:bg-[#f7f9fa]/80'
                    }`}
                  >
                    <div className="lg:col-span-4 space-y-1.5">
                      <p className="text-xs font-mono font-semibold text-[#00749c] tabular-nums">
                        {item.index} · Challenge
                      </p>
                      <h3 className="text-lg font-semibold text-[#003b4f] leading-snug">
                        <button
                          type="button"
                          aria-pressed={isHighlighted}
                          onClick={() => setFocusedIndex(isHighlighted ? null : idx)}
                          className="text-left hover:text-[#00749c] transition-colors cursor-pointer rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]"
                        >
                          {item.problem}
                        </button>
                      </h3>
                    </div>

                    <div className="lg:col-span-4 space-y-1.5">
                      <p className="text-xs font-semibold text-[#57626c]">
                        Practical Impact
                      </p>
                      <p className="text-sm text-[#2e2e2e] leading-relaxed">
                        {item.impact}
                      </p>
                    </div>

                    <div className="lg:col-span-4 rounded-xl bg-[#f7f9fa] border border-[#e9eff2] p-4 space-y-1.5">
                      <p className="text-xs font-semibold text-[#00749c]">
                        How We Address It
                      </p>
                      <p className="text-sm font-medium text-[#003b4f] leading-relaxed">
                        {item.solution}
                      </p>
                      {item.boundaryNote && (
                        <p className="text-xs font-mono text-[#57626c] pt-1">
                          {item.boundaryNote}
                        </p>
                      )}
                    </div>
                  </article>
                </StaggerItem>
              );
            })}
          </FadeInUpOnScroll>
        ) : problems.layout === 'guardrail-cards' ? (
          <FadeInUpOnScroll className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
            {problems.items.map((item, idx) => (
              <StaggerItem key={item.index} index={idx} className="flex">
                <SpotlightCard
                  as="article"
                  className={`w-full wpc-studio-card rounded-2xl border border-[#dde6eb] ${cardBg} hover:border-[#00749c] overflow-hidden flex flex-col justify-between`}
                >
                  <div className="px-6 sm:px-7 py-4 bg-[#003b4f]/[0.035] border-b border-[#dde6eb] flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-xs font-semibold text-[#00749c] tabular-nums">
                      <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{item.index} Safeguard &amp; Risk Control</span>
                    </div>
                    {item.boundaryNote && (
                      <span className="text-xs font-mono text-[#57626c]">
                        {item.boundaryNote}
                      </span>
                    )}
                  </div>

                  <div className="p-6 sm:p-7 flex-1 flex flex-col justify-between space-y-5">
                    <div>
                      <h3 className="text-lg font-semibold text-[#003b4f] leading-snug">
                        {item.problem}
                      </h3>
                      <p className="text-sm text-[#2e2e2e] mt-2 leading-relaxed">
                        {item.impact}
                      </p>
                    </div>

                    <div className="pt-4 border-t border-[#e9eff2]">
                      <p className="text-xs font-semibold text-[#00749c]">
                        Engineering Control
                      </p>
                      <p className="text-sm font-medium text-[#003b4f] mt-1.5 leading-relaxed">
                        {item.solution}
                      </p>
                    </div>
                  </div>
                </SpotlightCard>
              </StaggerItem>
            ))}
          </FadeInUpOnScroll>
        ) : (
          <FadeInUpOnScroll className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
            {problems.items.map((item, idx) => (
              <StaggerItem key={item.index} index={idx} className="flex">
                <SpotlightCard
                  as="article"
                  className={`w-full wpc-studio-card rounded-2xl border border-[#dde6eb] ${cardBg} hover:border-[#00749c] p-6 sm:p-7 flex flex-col justify-between`}
                >
                  <div>
                    <p className="text-xs font-mono font-semibold text-[#00749c] tabular-nums">
                      {item.index} · Common Friction
                    </p>
                    <h3 className="text-lg font-semibold text-[#003b4f] mt-2 leading-snug">
                      {item.problem}
                    </h3>
                    <p className="text-sm text-[#2e2e2e] mt-2 leading-relaxed">
                      {item.impact}
                    </p>
                  </div>

                  <div className="mt-5 pt-4 border-t border-[#e9eff2]">
                    <p className="text-xs font-semibold text-[#00749c]">Practical Fix</p>
                    <p className="text-sm font-medium text-[#003b4f] mt-1 leading-relaxed">
                      {item.solution}
                    </p>
                  </div>
                </SpotlightCard>
              </StaggerItem>
            ))}
          </FadeInUpOnScroll>
        )}
      </div>
    </section>
  );
}

export function ServiceCapabilitiesSection({
  capabilities,
  layout = 'grid-2x2',
  surface = 'slate',
}: {
  capabilities: DedicatedServicePageConfig['capabilitiesSection'];
  layout?: 'grid-2x2' | 'bento-featured';
  surface?: SectionSurface;
}) {
  const cardBg = getCardSurfaceClasses(surface);
  const useBento = layout === 'bento-featured' && capabilities.items.length === 4;
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);

  useEffect(() => {
    setSelectedIdx(null);
  }, [capabilities]);

  return (
    <section
      id={capabilities.id}
      className={`scroll-mt-20 py-16 lg:py-24 ${getSectionSurfaceClasses(surface)}`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <SectionHeading
          revealMode="scroll-reveal"
          eyebrow={capabilities.eyebrow}
          title={capabilities.title}
          description={capabilities.description}
        />

        {/* Interactive Capability Focus Filter — all items stay in DOM for SEO */}
        {capabilities.items.length > 2 && (
          <div className="mt-8 flex justify-start">
            <div
              role="group"
              aria-label="Highlight capability"
              className={`inline-flex flex-wrap items-center gap-1 rounded-2xl border border-[#dde6eb] p-1 ${
                surface === 'white' ? 'bg-[#f7f9fa]' : 'bg-white'
              }`}
            >
              <button
                type="button"
                aria-pressed={selectedIdx === null}
                onClick={() => setSelectedIdx(null)}
                className={`min-h-[40px] rounded-xl px-4 py-1.5 text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] ${
                  selectedIdx === null
                    ? 'bg-[#003b4f] text-white'
                    : 'text-[#57626c] hover:text-[#003b4f]'
                }`}
              >
                All ({capabilities.items.length})
              </button>
              {capabilities.items.map((item, idx) => (
                <button
                  key={item.title}
                  type="button"
                  aria-pressed={selectedIdx === idx}
                  aria-label={`Highlight capability ${item.index}: ${item.title}`}
                  onClick={() => setSelectedIdx(idx)}
                  className={`min-h-[40px] min-w-[44px] rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] whitespace-nowrap ${
                    selectedIdx === idx
                      ? 'bg-[#00749c] text-white'
                      : 'text-[#57626c] hover:text-[#003b4f]'
                  }`}
                >
                  <span className="font-mono tabular-nums sm:mr-1.5 opacity-90">
                    {item.index}
                  </span>
                  <span className="hidden sm:inline">
                    {item.title.split('&')[0].trim().slice(0, 22)}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        <FadeInUpOnScroll
          className={`mt-8 grid gap-6 items-stretch ${
            useBento
              ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-6'
              : 'grid-cols-1 md:grid-cols-2'
          }`}
        >
          {capabilities.items.map((item, idx) => {
            const isHeroFeature = useBento && idx === 0;
            const isSpotlighted = selectedIdx === idx;
            const isDimmed = selectedIdx !== null && selectedIdx !== idx;
            const bentoSpan = !useBento
              ? ''
              : idx === 0
                ? 'md:col-span-2 lg:col-span-6'
                : idx === 3
                  ? 'md:col-span-2 lg:col-span-2'
                  : 'md:col-span-1 lg:col-span-2';

            return (
              <StaggerItem
                key={item.title}
                index={idx}
                className={`flex transition-opacity duration-200 ${
                  isDimmed ? 'opacity-75 hover:opacity-100 focus-within:opacity-100' : 'opacity-100'
                } ${bentoSpan}`}
              >
                <SpotlightCard
                  as="article"
                  onClick={() => setSelectedIdx(isSpotlighted ? null : idx)}
                  className={`w-full wpc-studio-card rounded-2xl border p-6 sm:p-8 cursor-pointer transition-[border-color,background-color,box-shadow] duration-200 ${
                    isSpotlighted
                      ? 'border-[#00749c] ring-1 ring-[#00749c]/25 bg-white shadow-[0_18px_36px_-22px_rgba(0,116,156,0.3)]'
                      : `border-[#dde6eb] ${cardBg} hover:border-[#00749c]`
                  } ${
                    isHeroFeature
                      ? 'grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-start'
                      : 'flex flex-col justify-between'
                  }`}
                >
                  {(isHeroFeature || isSpotlighted) && <BorderBeam durationSec={8} />}
                  <div className={isHeroFeature ? 'lg:col-span-6' : ''}>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-mono font-semibold text-[#00749c] tabular-nums">
                        {item.index}
                      </span>
                      <span className="text-[#57626c] font-medium">{item.subtitle}</span>
                    </div>

                    <h3 className="text-xl font-semibold text-[#003b4f] mt-2.5 leading-snug">
                      {item.title}
                    </h3>

                    <p className="text-sm sm:text-[15px] text-[#2e2e2e] mt-2.5 leading-relaxed">
                      {item.summary}
                    </p>
                  </div>

                  <ul
                    className={
                      isHeroFeature
                        ? 'lg:col-span-6 rounded-xl bg-white/80 border border-[#e9eff2] p-5 space-y-3'
                        : 'mt-5 pt-5 border-t border-[#e9eff2] space-y-2.5'
                    }
                  >
                    {item.points.map((point) => (
                      <li
                        key={point}
                        className="flex items-start gap-2.5 text-sm text-[#2e2e2e] leading-snug"
                      >
                        <Check
                          className="h-4 w-4 text-[#00749c] shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </SpotlightCard>
              </StaggerItem>
            );
          })}
        </FadeInUpOnScroll>
      </div>
    </section>
  );
}

export function ServiceCarePlansOverviewSection({
  carePlans,
  surface = 'white',
}: {
  carePlans: NonNullable<DedicatedServicePageConfig['carePlansSection']>;
  surface?: SectionSurface;
}) {
  const [careViewMode, setCareViewMode] = useState<'cards' | 'compare'>('cards');

  return (
    <section
      id={carePlans.id}
      className={`scroll-mt-20 py-16 lg:py-24 ${getSectionSurfaceClasses(surface)}`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <SectionHeading
          align="center"
          eyebrow={carePlans.eyebrow}
          title={carePlans.title}
          description={carePlans.description}
        />

        <div className="mt-8 flex justify-center">
          <div
            role="group"
            aria-label="Care tier view mode"
            className="inline-flex flex-wrap items-center justify-center gap-1 rounded-2xl border border-[#dde6eb] bg-[#f7f9fa] p-1.5"
          >
            <button
              type="button"
              aria-pressed={careViewMode === 'cards'}
              onClick={() => setCareViewMode('cards')}
              className={`min-h-[40px] rounded-xl px-4 py-1.5 text-xs font-semibold transition-[background-color,color,box-shadow] duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] ${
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
              className={`min-h-[40px] rounded-xl px-4 py-1.5 text-xs font-semibold transition-[background-color,color,box-shadow] duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] ${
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
          <FadeInUpOnScroll className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-7 items-stretch">
            {carePlans.plans.map((tier, idx) => (
              <StaggerItem key={tier.id} index={idx} className="flex">
                <SpotlightCard
                  as="article"
                  className={`wpc-studio-card w-full rounded-3xl border overflow-hidden flex flex-col justify-between ${
                    tier.highlighted
                      ? 'bg-[#f7f9fa] border-[#00749c] ring-1 ring-[#00749c]/25 shadow-[0_18px_40px_-24px_rgba(0,116,156,0.28)]'
                      : 'bg-white border-[#dde6eb] hover:border-[#00749c]/50'
                  }`}
                >
                  {tier.highlighted && <BorderBeam durationSec={6} />}
                  <div>
                    {tier.highlighted && (
                      <div className="bg-[#003b4f] px-6 py-2.5 flex items-center justify-between text-xs font-semibold">
                        <span className="text-[#5ce1f7]">Recommended Tier</span>
                        <span className="text-white/85">Growth &amp; Speed</span>
                      </div>
                    )}

                    <div className="p-7 sm:p-8">
                      <h3 className="text-xl sm:text-2xl font-semibold tracking-tight text-[#003b4f]">
                        {tier.name}
                      </h3>
                      <p className="text-xs text-[#57626c] mt-1">{tier.audience}</p>

                      <p className="mt-5 pb-5 border-b border-[#e9eff2] text-lg font-mono font-bold text-[#00749c]">
                        {tier.pricingLabel}
                      </p>

                      <p className="mt-4 text-sm text-[#2e2e2e] leading-relaxed">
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

                  <div className="px-7 sm:px-8 pb-7 sm:pb-8 pt-5 border-t border-[#e9eff2]">
                    <Button
                      href={`mailto:${BRAND_INFO.email}?subject=${encodeURIComponent(
                        `Website Care Enquiry — ${tier.name}`
                      )}`}
                      aria-label={`${tier.pricingLabel} — ${tier.name}`}
                      variant={tier.highlighted ? 'primary' : 'secondary'}
                      size="md"
                      className="group w-full"
                    >
                      <span>{tier.pricingLabel}</span>
                      <ArrowRight
                        className="h-4 w-4 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </Button>
                  </div>
                </SpotlightCard>
              </StaggerItem>
            ))}
          </FadeInUpOnScroll>
        ) : (
          <SpotlightCard className="wpc-panel-enter mt-10 rounded-3xl border border-[#dde6eb] bg-white overflow-hidden shadow-[0_14px_34px_-22px_rgba(0,59,79,0.16)]">
            <BorderBeam durationSec={9} />
            <div
              tabIndex={0}
              role="region"
              aria-label="Care plan coverage comparison table"
              className="overflow-x-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#00749c]"
            >
              <table className="w-full min-w-[640px] text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-[#003b4f] text-white">
                    <th
                      scope="col"
                      className="px-6 py-4 text-xs font-semibold text-white/85"
                    >
                      Operational Dimension
                    </th>
                    {carePlans.plans.map((tier) => (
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
                      values: carePlans.plans.map((t) => t.audience),
                    },
                    {
                      label: 'Core Focus',
                      values: carePlans.plans.map((t) => t.highlights[0] ?? t.summary),
                    },
                    {
                      label: 'Update & Verification',
                      values: carePlans.plans.map(
                        (t) => t.highlights[1] ?? 'Staging verified'
                      ),
                    },
                    {
                      label: 'Security & Performance',
                      values: carePlans.plans.map(
                        (t) => t.highlights[2] ?? 'Proactive monitoring'
                      ),
                    },
                    {
                      label: 'Additional Coverage',
                      values: carePlans.plans.map(
                        (t) => t.highlights[3] ?? 'Direct UK support'
                      ),
                    },
                  ].map((row) => (
                    <tr
                      key={row.label}
                      className="wpc-ledger-row hover:bg-[#f7f9fa] transition-colors"
                    >
                      <th
                        scope="row"
                        className="px-6 py-4 font-semibold text-[#003b4f] align-top"
                      >
                        {row.label}
                      </th>
                      {row.values.map((val, colIdx) => (
                        <td
                          key={`${row.label}-${colIdx}`}
                          className="px-6 py-4 text-[#2e2e2e] align-top"
                        >
                          <span className="inline-flex items-start gap-2">
                            <Check
                              className="h-4 w-4 text-[#00749c] shrink-0 mt-0.5"
                              aria-hidden="true"
                            />
                            <span>{val}</span>
                          </span>
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </SpotlightCard>
        )}

        <FadeInUpOnScroll delay={0.08}>
          <SpotlightCard
            as="aside"
            id="one-off-fixes"
            className="group scroll-mt-24 mt-8 wpc-studio-card rounded-3xl border border-[#b9ccd6] bg-[#f7f9fa] hover:border-[#00749c] p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6"
          >
            <div className="flex flex-col sm:flex-row items-start gap-4 max-w-2xl">
              <div className="h-12 w-12 rounded-2xl bg-[#003b4f] text-[#5ce1f7] flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105">
                <Wrench className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-xs font-semibold text-[#00749c]">
                  {carePlans.quickFixEyebrow}
                </p>
                <h3 className="text-lg sm:text-xl font-semibold text-[#003b4f] mt-1">
                  {carePlans.quickFixTitle}
                </h3>
                <p className="text-sm text-[#2e2e2e] mt-1.5 leading-relaxed">
                  {carePlans.quickFixDescription}
                </p>
              </div>
            </div>

            <div className="shrink-0">
              <Button
                href={`mailto:${BRAND_INFO.email}?subject=${encodeURIComponent(
                  carePlans.quickFixSubject
                )}`}
                variant="primary"
                size="md"
                className="group/btn w-full sm:w-auto"
              >
                <span>{carePlans.quickFixButtonLabel}</span>
                <ArrowRight
                  className="h-4 w-4 shrink-0 transition-transform duration-150 group-hover/btn:translate-x-0.5"
                  aria-hidden="true"
                />
              </Button>
            </div>
          </SpotlightCard>
        </FadeInUpOnScroll>
      </div>
    </section>
  );
}

export function ServiceTechnicalGridSection({
  technical,
  serviceId,
  surface = 'white',
}: {
  technical: DedicatedServicePageConfig['technicalSection'];
  serviceId?: DedicatedServicePageConfig['id'];
  surface?: SectionSurface;
}) {
  const cardBg = getCardSurfaceClasses(surface);
  const theme = serviceId ? getServiceVisualTheme(serviceId) : null;

  return (
    <section
      id={technical.id}
      className={`scroll-mt-20 py-16 lg:py-24 ${getSectionSurfaceClasses(surface)}`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <SectionHeading
          eyebrow={technical.eyebrow}
          title={technical.title}
          description={technical.description}
        />

        {theme && (
          <div className="mt-10">
            <Suspense
              fallback={
                <div
                  aria-label={theme.diagramTitle}
                  className="rounded-3xl border border-[#dde6eb] bg-white p-6 sm:p-8 min-h-[380px] sm:min-h-[330px] flex flex-col justify-between"
                >
                  <div className="space-y-2 max-w-2xl">
                    <p className="text-xs font-semibold text-[#00749c]">
                      {theme.diagramEyebrow}
                    </p>
                    <h3 className="text-xl font-semibold text-[#003b4f]">
                      {theme.diagramTitle}
                    </h3>
                    <p className="text-sm text-[#57626c]">{theme.diagramDescription}</p>
                  </div>
                  <div className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-3">
                    {[0, 1, 2, 3].map((slot) => (
                      <div
                        key={slot}
                        aria-hidden="true"
                        className="h-20 rounded-2xl border border-[#e9eff2] bg-[#f7f9fa]"
                      />
                    ))}
                  </div>
                </div>
              }
            >
              <ServiceVisualDiagram
                type={theme.diagramType}
                eyebrow={theme.diagramEyebrow}
                title={theme.diagramTitle}
                description={theme.diagramDescription}
              />
            </Suspense>
          </div>
        )}

        <FadeInUpOnScroll className="mt-8 grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
          {technical.pillars.map((pillar, idx) => {
            const isEmergencyTriage = pillar.id === 'care-emergency';
            return (
              <StaggerItem key={pillar.id} index={idx} className="flex">
                <SpotlightCard
                  as="article"
                  id={pillar.id}
                  className={`scroll-mt-24 w-full wpc-studio-card rounded-2xl border p-6 sm:p-8 flex flex-col justify-between ${
                    isEmergencyTriage
                      ? 'border-[#00749c] bg-[#f2f7f9] hover:border-[#003b4f]'
                      : `border-[#dde6eb] ${cardBg} hover:border-[#00749c]`
                  }`}
                >
                  {isEmergencyTriage && <BorderBeam durationSec={7} />}
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-mono font-semibold text-[#00749c] tabular-nums">
                        {pillar.index} ·{' '}
                        <span className="font-sans font-semibold text-[#57626c]">
                          {pillar.eyebrow}
                        </span>
                      </span>
                      {isEmergencyTriage && (
                        <span className="font-semibold text-[#00749c]">
                          Urgent Support Pathway
                        </span>
                      )}
                    </div>

                    <h3 className="text-xl font-semibold text-[#003b4f] mt-2.5 leading-snug">
                      {pillar.title}
                    </h3>

                    <p className="text-sm sm:text-[15px] text-[#2e2e2e] mt-2.5 leading-relaxed">
                      {pillar.summary}
                    </p>

                    <ul className="mt-5 pt-5 border-t border-[#e9eff2] space-y-2.5">
                      {pillar.bullets.map((bullet) => (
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

                  {pillar.calloutLabel && pillar.calloutText && (
                    <div className="mt-6 pt-4 border-t border-[#e9eff2] text-xs leading-relaxed">
                      <span className="font-semibold text-[#00749c]">
                        {pillar.calloutLabel}:{' '}
                      </span>
                      <span className="text-[#2e2e2e]">{pillar.calloutText}</span>
                    </div>
                  )}
                </SpotlightCard>
              </StaggerItem>
            );
          })}
        </FadeInUpOnScroll>
      </div>
    </section>
  );
}

export function ServiceProcessAndTrustSection({
  process,
  whyChoose,
  secondaryImage,
}: {
  process: DedicatedServicePageConfig['processSection'];
  whyChoose: DedicatedServicePageConfig['whyChooseSection'];
  secondaryImage?: ImageSeoAsset;
}) {
  const [activeStage, setActiveStage] = useState(0);

  useEffect(() => {
    setActiveStage(0);
  }, [process]);

  return (
    <>
      <section
        id={process.id}
        className="scroll-mt-24 py-18 lg:py-24 bg-[#003b4f] bg-deep-teal-grid text-white border-b border-white/10"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <SectionHeading
            revealMode="scroll-reveal"
            align="center"
            eyebrow={process.eyebrow}
            title={process.title}
            description={process.description}
            tone="dark"
          />

          <FadeInUpOnScroll className="mt-12 relative">
            <div aria-hidden="true" className="hidden lg:block relative mb-6 px-7">
              <div className="relative h-[2px] bg-white/10 overflow-hidden rounded-full">
                <div className="wpc-process-line h-full w-full bg-white/25" />
                <div
                  className="wpc-process-progress absolute inset-y-0 left-0 w-full bg-gradient-to-r from-[#00b2d4] via-[#4de1fa] to-[#00b2d4]"
                  style={{
                    transform: `scaleX(${(activeStage + 1) / Math.max(1, process.steps.length)})`,
                  }}
                />
              </div>
              <div className="grid grid-cols-4 gap-6 -mt-[6px]">
                {process.steps.map((step, idx) => {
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
              {process.steps.map((step, idx) => {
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
                        <p className="text-xs font-medium text-[#5ce1f7]">
                          {step.deliverable}
                        </p>
                        <h3 className="text-xl font-semibold text-white mt-3 leading-snug">
                          {step.title}
                        </h3>
                        <p className="text-sm text-white/85 mt-3 leading-relaxed">
                          {step.summary}
                        </p>
                      </div>
                      <div className="w-full pt-6 mt-6 border-t border-white/10 flex items-end justify-between">
                        <span className="text-xs font-medium text-white/75">Stage</span>
                        <span
                          className={`font-display text-3xl font-semibold transition-transform duration-200 origin-bottom-right tabular-nums leading-none ${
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

      <section
        id={whyChoose.id}
        className="scroll-mt-24 overflow-x-clip py-18 lg:py-24 bg-[#f7f9fa] border-b border-[#dde6eb]"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          <ScrollReveal
            enableBlur
            blurStrength={2}
            baseOpacity={0.24}
            baseRotation={0.8}
            className="lg:col-span-5 lg:sticky lg:top-24"
          >
            <SectionHeading
              revealMode="none"
              eyebrow={whyChoose.eyebrow}
              title={whyChoose.title}
              description={whyChoose.description}
            />

            {secondaryImage && (
              <ResponsivePicture
                asset={secondaryImage}
                priority="lazy"
                aspectClass="aspect-[4/3]"
                sizes="(max-width: 1024px) 100vw, 40vw"
                figureClassName="mt-8 group rounded-3xl overflow-hidden border border-[#dde6eb] bg-[#eef3f6] shadow-[0_14px_34px_-22px_rgba(0,59,79,0.16)]"
              />
            )}
          </ScrollReveal>

          <FadeInUpOnScroll
            variant="right"
            className="lg:col-span-7 divide-y divide-[#dde6eb] border-t border-b border-[#dde6eb]"
          >
            {whyChoose.items.map((item, idx) => (
              <StaggerItem key={item.title} index={idx}>
                <article className="wpc-ledger-row group py-7 sm:py-8 grid grid-cols-1 sm:grid-cols-12 gap-3 sm:gap-6 items-start transition-colors hover:bg-white/80 px-4 -mx-4 rounded-xl">
                  <div className="sm:col-span-2">
                    <span className="inline-block font-display text-2xl font-semibold text-[#00749c] group-hover:text-[#003b4f] transition-colors tabular-nums">
                      {item.index}
                    </span>
                  </div>
                  <div className="sm:col-span-10 space-y-2">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="text-lg sm:text-xl font-semibold text-[#003b4f] group-hover:text-[#00749c] transition-colors leading-snug">
                        {item.title}
                      </h3>
                      <span className="text-xs font-medium text-[#57626c]">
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
    </>
  );
}

export function ServiceFaqAndRelatedSection({
  faqSection,
  relatedSection,
  onNavigatePath,
  onNavigateHome,
}: {
  faqSection: DedicatedServicePageConfig['faqSection'];
  relatedSection: DedicatedServicePageConfig['relatedSection'];
  onNavigatePath: (path: string) => void;
  onNavigateHome: (hash?: string) => void;
}) {
  return (
    <>
      <section
        id={faqSection.id}
        className="scroll-mt-20 py-18 lg:py-24 bg-white border-b border-[#dde6eb]"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          <div className="lg:col-span-4 lg:sticky lg:top-24">
            <SectionHeading
              eyebrow={faqSection.eyebrow}
              title={faqSection.title}
              description={faqSection.description}
            />
          </div>

          <FadeInUpOnScroll className="lg:col-span-8">
            <FaqAccordion key={faqSection.title} items={faqSection.faqs} />
          </FadeInUpOnScroll>
        </div>
      </section>

      <section className="py-18 lg:py-24 bg-[#f7f9fa]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <SectionHeading
            eyebrow={relatedSection.eyebrow}
            title={relatedSection.title}
            actions={
              <Button
                href="/services/"
                onMouseEnter={() => prefetchRoute('/services/')}
                onFocus={() => prefetchRoute('/services/')}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigatePath('/services/');
                }}
                variant="secondary"
                size="sm"
              >
                All Services Hub
              </Button>
            }
          />

          <FadeInUpOnScroll className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
            {relatedSection.items.map((item, idx) => (
              <StaggerItem key={item.title} index={idx} className="flex">
                <SpotlightCard
                  as="a"
                  href={item.targetType === 'route' ? item.href : `/${item.href}`}
                  onMouseEnter={() => {
                    if (item.targetType === 'route') prefetchRoute(item.href);
                  }}
                  onFocus={() => {
                    if (item.targetType === 'route') prefetchRoute(item.href);
                  }}
                  onPointerDown={() => {
                    if (item.targetType === 'route') prefetchRoute(item.href);
                  }}
                  onClick={(e) => {
                    e.preventDefault();
                    if (item.targetType === 'route') {
                      onNavigatePath(item.href);
                    } else {
                      onNavigateHome(item.href);
                    }
                  }}
                  className="group w-full wpc-studio-card rounded-3xl border border-[#dde6eb] bg-white hover:border-[#00749c] p-7 flex flex-col justify-between focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]"
                >
                  <div>
                    <p className="text-xs font-semibold text-[#00749c]">
                      {item.eyebrow}
                    </p>
                    <h3 className="text-lg font-semibold text-[#003b4f] mt-2 group-hover:text-[#00749c] transition-colors leading-snug">
                      {item.title}
                    </h3>
                    <p className="text-sm text-[#2e2e2e] mt-2.5 leading-relaxed">
                      {item.description}
                    </p>
                  </div>

                  <span className="mt-6 pt-4 border-t border-[#e9eff2] inline-flex items-center justify-between gap-2 min-h-[40px] text-xs font-semibold text-[#00749c]">
                    <span>{item.ctaLabel}</span>
                    <span
                      aria-hidden="true"
                      className="h-7 w-7 rounded-full bg-[#f7f9fa] border border-[#dde6eb] inline-flex items-center justify-center transition-[background-color,border-color,color,transform] duration-200 group-hover:bg-[#00749c] group-hover:border-[#00749c] group-hover:text-white group-hover:translate-x-0.5"
                    >
                      <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </span>
                </SpotlightCard>
              </StaggerItem>
            ))}
          </FadeInUpOnScroll>
        </div>
      </section>
    </>
  );
}
