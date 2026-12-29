import { useState, type CSSProperties, type MouseEvent } from 'react';
import { ArrowUpRight, Check, Code2, KeyRound, Mail, ShieldCheck } from 'lucide-react';
import {
  FIVERR_PORTFOLIO_SHOWCASE,
  WHY_CHOOSE_POINTS,
  WORKING_PROCESS_STEPS,
} from '../../data/homepageData';
import { useSiteContent } from '../../context/SiteContentContext';
import { STUDIO_IMAGES } from '../../data/imageSeoData';
import { reportConversionEvent } from '../../lib/visitorTelemetry';
import { prefetchRoute } from '../../routeLoader';
import { FadeInUpOnScroll, StaggerItem } from '../MotionPrimitives';
import { BorderBeam } from '../ui/BorderBeam';
import { Button } from '../ui/Button';
import { FaqAccordion } from '../ui/FaqAccordion';
import { PortfolioCard } from '../ui/PortfolioCard';
import { ResponsivePicture } from '../ui/ResponsivePicture';
import { ScrollReveal } from '../ui/ScrollReveal';
import { SectionHeading } from '../ui/SectionHeading';
import { SpotlightCard } from '../ui/SpotlightCard';

interface TrustAndProcessSectionsProps {
  onNavigatePath?: (path: string) => void;
}

const WHY_ICONS = [KeyRound, Code2, ShieldCheck, Mail] as const;

export function TrustAndProcessSections({
  onNavigatePath,
}: TrustAndProcessSectionsProps) {
  const { brand, faqs, portfolio } = useSiteContent();
  const [activeStage, setActiveStage] = useState(0);
  const primaryPortfolio = portfolio[0] ?? FIVERR_PORTFOLIO_SHOWCASE;
  const extraPortfolio = portfolio.slice(1);

  return (
    <>
      {/* Section 6: Why Choose WPCarePoint (Centered Modern 2x2 Grid + Studio Photo) */}
      <section
        id="why-wpcarepoint"
        className="scroll-mt-24 overflow-x-clip py-16 lg:py-20 bg-white border-b border-[#dde6eb]"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-10">
          <SectionHeading
            align="center"
            revealMode="scroll-reveal"
            eyebrow="Why Choose WPCarePoint"
            title="Direct engineering without bloat or lock-in."
            description="Senior UK delivery while keeping 100% ownership."
          />

          <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
            <ScrollReveal
              enableBlur
              blurStrength={2}
              baseOpacity={0.24}
              baseRotation={1}
              className="lg:col-span-5 flex"
            >
              <ResponsivePicture
                asset={STUDIO_IMAGES.surreyOfficeExterior}
                priority="lazy"
                aspectClass="aspect-[4/3] lg:aspect-auto lg:flex-1 lg:min-h-[320px]"
                sizes="(max-width: 1024px) 100vw, 40vw"
                figureClassName="group relative w-full h-full flex flex-col rounded-3xl overflow-hidden border border-[#d6e2e8] bg-[#eef3f6] shadow-[0_16px_38px_-24px_rgba(0,59,79,0.16)]"
                captionClassName="px-5 py-4 bg-[#f7f9fa] border-t border-[#e9eff2] text-xs font-medium text-[#57626c] leading-relaxed"
              />
            </ScrollReveal>

            <FadeInUpOnScroll
              variant="right"
              className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5"
            >
              {WHY_CHOOSE_POINTS.map((point, idx) => {
                const Icon = WHY_ICONS[idx % WHY_ICONS.length];
                return (
                  <StaggerItem key={point.index} index={idx} className="flex">
                    <article className="group w-full rounded-2xl border border-[#dde6eb] bg-[#f7f9fa] hover:bg-white hover:border-[#00749c]/55 p-5 sm:p-6 flex flex-col justify-between gap-4 transition-[background-color,border-color,box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:shadow-[0_14px_30px_-22px_rgba(0,59,79,0.25)]">
                      <div className="space-y-3.5">
                        <div className="flex items-center justify-between gap-3">
                          <span className="wpc-icon-tile h-10 w-10 rounded-xl bg-[#003b4f] text-[#5ce1f7] inline-flex items-center justify-center shrink-0">
                            <Icon className="h-4.5 w-4.5" aria-hidden="true" />
                          </span>
                          <span className="text-[11px] font-mono text-[#57626c] text-right">
                            {point.index} · {point.standard}
                          </span>
                        </div>
                        <h3 className="text-lg font-semibold text-[#003b4f] group-hover:text-[#00749c] transition-colors leading-snug">
                          {point.title}
                        </h3>
                      </div>
                      <p className="text-sm text-[#57626c] leading-relaxed">
                        {point.description}
                      </p>
                    </article>
                  </StaggerItem>
                );
              })}
            </FadeInUpOnScroll>
          </div>

          <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-center gap-3.5 pt-2">
            <Button
              href="/book-appointment/"
              onMouseEnter={() => prefetchRoute('/book-appointment/')}
              onFocus={() => prefetchRoute('/book-appointment/')}
              onClick={(e: MouseEvent<HTMLAnchorElement>) => {
                if (onNavigatePath) {
                  e.preventDefault();
                  reportConversionEvent('/', 'service_cta');
                  onNavigatePath('/book-appointment/');
                }
              }}
              variant="primary"
              size="md"
            >
              Book a Consultation
            </Button>
            <Button
              href="#portfolio-preview"
              variant="secondary"
              size="md"
            >
              Inspect Verified Work on Fiverr
            </Button>
          </div>
        </div>
      </section>

      {/* Section 7: Our Working Process (Interactive .01 to .04 Panels + Animated Connecting Rail) */}
      <section
        id="our-process"
        className="scroll-mt-24 py-16 lg:py-20 bg-[#003b4f] bg-deep-teal-grid text-white border-b border-white/10"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <SectionHeading
            revealMode="scroll-reveal"
            align="center"
            eyebrow="Working Process"
            title="Staging-first delivery to live release."
            description="Every milestone is verified on staging before launch."
            tone="dark"
          />

          <FadeInUpOnScroll className="mt-12 max-w-6xl mx-auto relative">
            {/* Subtle desktop connecting progress rail synced to active/hovered stage */}
            <div aria-hidden="true" className="hidden lg:block relative mb-6 px-7">
              <div className="relative h-[2px] bg-white/10 overflow-hidden rounded-full">
                <div className="wpc-process-line h-full w-full bg-white/25" />
                <div
                  className="wpc-process-progress absolute inset-y-0 left-0 w-full bg-gradient-to-r from-[#00b2d4] via-[#4de1fa] to-[#00b2d4]"
                  style={{
                    transform: `scaleX(${(activeStage + 1) / WORKING_PROCESS_STEPS.length})`,
                  }}
                />
              </div>
              <div className="grid grid-cols-4 gap-6 -mt-[6px]">
                {WORKING_PROCESS_STEPS.map((item, idx) => {
                  const isCurrentOrPast = idx <= activeStage;
                  return (
                    <div key={item.step} className="flex items-center">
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
              {WORKING_PROCESS_STEPS.map((item, idx) => {
                const isSelected = activeStage === idx;
                return (
                  <SpotlightCard
                    as="li"
                    tone="dark"
                    key={item.step}
                    style={{ '--wpc-stagger-index': idx } as CSSProperties}
                    className={`wpc-stagger-child group relative overflow-hidden w-full rounded-2xl border transition-[border-color,background-color,box-shadow,transform] duration-200 flex ${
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
                      onMouseEnter={() => setActiveStage(idx)}
                      onFocus={() => setActiveStage(idx)}
                      onClick={() => setActiveStage(idx)}
                      className="w-full h-full min-h-[195px] sm:min-h-[220px] p-5 sm:p-6 flex flex-col justify-between text-left cursor-pointer rounded-[inherit] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#00b2d4]"
                    >
                      <div>
                        <p className="text-xs font-mono text-[#5ce1f7] transition-transform duration-200 group-hover:translate-x-0.5">
                          {item.deliverable}
                        </p>
                        <h3 className="text-xl font-semibold text-white mt-3 leading-snug">
                          {item.title}
                        </h3>
                        <p className="text-sm text-white/85 mt-3 leading-relaxed">
                          {item.summary}
                        </p>
                      </div>
                      <div className="w-full pt-6 mt-6 border-t border-white/10 flex items-end justify-between">
                        <span className="text-[11px] font-mono uppercase tracking-wider text-white/85">
                          Stage
                        </span>
                        <span
                          className={`font-display text-3xl font-semibold transition-[color,transform] duration-200 origin-bottom-right tabular-nums leading-none ${
                            isSelected
                              ? 'text-[#5ce1f7] scale-105'
                              : 'text-[#5ce1f7] group-hover:text-[#9ef0fc] group-hover:scale-105'
                          }`}
                        >
                          .{item.step.replace('.', '')}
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

      {/* Section 8: Genuine Fiverr Portfolio & Client Reviews */}
      <section
        id="portfolio-preview"
        className="scroll-mt-24 py-16 lg:py-20 bg-[#f7f9fa] border-b border-[#dde6eb]"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-10">
          <SectionHeading
            align="center"
            eyebrow="Portfolio & Client Reviews"
            title="Verified work and reviews on Fiverr."
            description="Inspect delivered builds and client feedback at source."
          />

          <FadeInUpOnScroll className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
            <StaggerItem index={0} className="lg:col-span-7 flex">
              <PortfolioCard item={primaryPortfolio} />
            </StaggerItem>

            <StaggerItem index={1} className="lg:col-span-5 flex">
              <SpotlightCard
                as="aside"
                id="testimonials"
                className="group w-full scroll-mt-24 wpc-studio-card rounded-3xl border border-[#d6e2e8] bg-white hover:border-[#00749c]/60 p-6 sm:p-8 flex flex-col justify-between gap-6 shadow-[0_16px_38px_-24px_rgba(0,59,79,0.16)]"
              >
                <BorderBeam durationSec={8} />
                <div className="flex-1 flex flex-col justify-center space-y-5">
                  <div className="flex flex-col items-center text-center space-y-3">
                    <div className="wpc-icon-tile h-12 w-12 rounded-2xl bg-[#003b4f] text-[#5ce1f7] flex items-center justify-center">
                      <ShieldCheck className="h-6 w-6" aria-hidden="true" />
                    </div>

                    <div className="flex flex-wrap items-center justify-center gap-2 text-xs font-mono">
                      <span className="font-semibold text-[#00749c]">Verified Fiverr Account</span>
                      <span className="text-[#57626c]" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-[#57626c]">@hdhiren</span>
                    </div>

                    <h3 className="text-2xl font-semibold tracking-tight text-[#003b4f] leading-snug">
                      Authentic Client Reviews
                    </h3>

                    <p className="text-sm text-[#57626c] leading-relaxed max-w-xs">
                      Unedited feedback directly on Fiverr—zero synthetic star widgets.
                    </p>
                  </div>

                  <ul className="divide-y divide-[#e9eff2] border-t border-b border-[#e9eff2]">
                    {[
                      'Unedited source reviews at @hdhiren',
                      'WordPress, WooCommerce & speed delivery',
                      'Zero invented ratings or widgets',
                    ].map((line) => (
                      <li key={line} className="flex items-center gap-3 py-3 text-sm text-[#2e2e2e]">
                        <Check
                          className="h-4 w-4 text-[#00749c] shrink-0"
                          aria-hidden="true"
                        />
                        <span>{line}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="pt-1 flex flex-col gap-3">
                  <Button
                    href={brand.fiverrProfileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    variant="primary"
                    size="md"
                    className="w-full group pr-3 pl-5 justify-between"
                  >
                    <span>Read Client Reviews on Fiverr</span>
                    <span
                      aria-hidden="true"
                      className="h-7 w-7 rounded-full bg-white text-[#003b4f] inline-flex items-center justify-center transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-focus-visible:translate-x-0.5 group-focus-visible:-translate-y-0.5"
                    >
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </span>
                  </Button>

                  <Button
                    href="/book-appointment/?track=project-scoping"
                    onMouseEnter={() => prefetchRoute('/book-appointment/')}
                    onFocus={() => prefetchRoute('/book-appointment/')}
                    onClick={(e: MouseEvent<HTMLAnchorElement>) => {
                      if (onNavigatePath) {
                        e.preventDefault();
                        reportConversionEvent('/', 'service_cta');
                        onNavigatePath('/book-appointment/?track=project-scoping');
                      }
                    }}
                    variant="secondary"
                    size="md"
                    className="w-full"
                  >
                    <span>Book a Scoping Slot</span>
                  </Button>

                  <a
                    href={onNavigatePath ? '/contact/' : `mailto:${brand.email}`}
                    onClick={(e) => {
                      if (onNavigatePath) {
                        e.preventDefault();
                        onNavigatePath('/contact/');
                      }
                    }}
                    className="inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-[40px] text-xs font-semibold text-[#57626c] hover:text-[#003b4f] underline underline-offset-4 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] rounded-md"
                  >
                    <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Or email WPCarePoint directly</span>
                  </a>
                </div>
              </SpotlightCard>
            </StaggerItem>
          </FadeInUpOnScroll>

          {extraPortfolio.length > 0 && (
            <FadeInUpOnScroll className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8 items-stretch">
              {extraPortfolio.map((item, idx) => (
                <StaggerItem key={item.id} index={idx} className="flex">
                  <PortfolioCard item={item} />
                </StaggerItem>
              ))}
            </FadeInUpOnScroll>
          )}
        </div>
      </section>

      {/* Section 9: FAQ Section (Centered Single-Column Layout) */}
      <section id="faq" className="scroll-mt-24 py-16 lg:py-20 bg-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-9">
          <SectionHeading
            align="center"
            eyebrow="Frequently Asked Questions"
            title="Clear answers on builds, care, and support."
            description="Quick answers on stack, scoping, and delivery."
          />

          <FadeInUpOnScroll>
            <FaqAccordion items={faqs} onNavigatePath={onNavigatePath} />
          </FadeInUpOnScroll>
        </div>
      </section>
    </>
  );
}
