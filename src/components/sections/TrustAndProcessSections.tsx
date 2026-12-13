import { useState, type CSSProperties, type MouseEvent } from 'react';
import { ArrowUpRight, Mail, ShieldCheck } from 'lucide-react';
import {
  FIVERR_PORTFOLIO_SHOWCASE,
  WHY_CHOOSE_POINTS,
  WORKING_PROCESS_STEPS,
} from '../../data/homepageData';
import { useSiteContent } from '../../context/SiteContentContext';
import { STUDIO_IMAGES } from '../../data/imageSeoData';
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

export function TrustAndProcessSections({
  onNavigatePath,
}: TrustAndProcessSectionsProps) {
  const { brand, faqs, portfolio } = useSiteContent();
  const [activeStage, setActiveStage] = useState(0);
  const primaryPortfolio = portfolio[0] ?? FIVERR_PORTFOLIO_SHOWCASE;
  const extraPortfolio = portfolio.slice(1);

  return (
    <>
      {/* Section 6: Why Choose WPCarePoint (Editorial Ledger Layout) */}
      <section
        id="why-wpcarepoint"
        className="scroll-mt-24 overflow-x-clip py-18 lg:py-24 bg-white border-b border-[#dde6eb]"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          <ScrollReveal
            enableBlur
            blurStrength={2}
            baseOpacity={0.24}
            baseRotation={1}
            className="lg:col-span-5 lg:sticky lg:top-24"
          >
            <SectionHeading
              revealMode="none"
              eyebrow="Why Choose WPCarePoint"
              title="Direct engineering without page-builder bloat or agency lock-in."
              description="Work directly with senior UK engineers so your site stays fast and under your ownership."
            />

            <ResponsivePicture
              asset={STUDIO_IMAGES.surreyOfficeExterior}
              priority="lazy"
              aspectClass="aspect-[4/3]"
              sizes="(max-width: 1024px) 100vw, 40vw"
              figureClassName="mt-8 group relative rounded-2xl overflow-hidden border border-[#dde6eb] bg-[#eef3f6] shadow-[0_14px_34px_-22px_rgba(0,59,79,0.16)]"
            />
          </ScrollReveal>

          <FadeInUpOnScroll variant="right" className="lg:col-span-7 divide-y divide-[#e9eff2] border-t border-b border-[#e9eff2]">
            {WHY_CHOOSE_POINTS.map((point, idx) => (
              <StaggerItem key={point.index} index={idx}>
                <article className="wpc-ledger-row group py-6 sm:py-8 grid grid-cols-1 sm:grid-cols-12 gap-3 sm:gap-6 items-start transition-colors hover:bg-[#f7f9fa]/75 px-2 sm:px-3 -mx-2 sm:-mx-3 rounded-xl">
                  <div className="sm:col-span-2 flex items-center justify-between sm:block">
                    <span className="inline-block font-display text-2xl font-semibold text-[#00749c] group-hover:translate-x-0.5 transition-all duration-200 tabular-nums">
                      {point.index}
                    </span>
                  </div>
                  <div className="sm:col-span-10 space-y-2">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="text-lg sm:text-xl font-semibold text-[#003b4f] group-hover:text-[#00749c] transition-colors leading-snug">
                        {point.title}
                      </h3>
                      <span className="text-xs font-mono text-[#57626c]">
                        {point.standard}
                      </span>
                    </div>
                    <p className="text-sm sm:text-[15px] text-[#2e2e2e] leading-relaxed">
                      {point.description}
                    </p>
                  </div>
                </article>
              </StaggerItem>
            ))}
          </FadeInUpOnScroll>
        </div>
      </section>

      {/* Section 7: Our Working Process (Interactive .01 to .04 Panels + Animated Connecting Rail) */}
      <section
        id="our-process"
        className="scroll-mt-24 py-18 lg:py-24 bg-[#003b4f] bg-deep-teal-grid text-white border-b border-white/10"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <SectionHeading
            revealMode="scroll-reveal"
            align="center"
            eyebrow="Working Process"
            title="Staging-first delivery from audit to live UK release."
            description="Every milestone is verified on an isolated staging link before live rollout."
            tone="dark"
          />

          <FadeInUpOnScroll className="mt-12 relative">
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
                    className={`wpc-stagger-child group relative overflow-hidden w-full rounded-2xl border transition-all duration-200 backdrop-blur-xs flex ${
                      isSelected
                        ? 'border-[#00b2d4]/80 bg-white/[0.095] -translate-y-1 shadow-[0_20px_42px_-20px_rgba(0,178,212,0.35)]'
                        : 'border-white/15 bg-white/[0.045] hover:bg-white/[0.08] hover:border-[#00b2d4]/65 hover:-translate-y-1'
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
                      className="w-full h-full min-h-[210px] sm:min-h-[250px] p-5 sm:p-7 flex flex-col justify-between text-left cursor-pointer rounded-[inherit] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#00b2d4]"
                    >
                      <div>
                        <p className="text-xs font-mono text-[#00b2d4] transition-transform duration-200 group-hover:translate-x-0.5">
                          {item.deliverable}
                        </p>
                        <h3 className="text-xl font-semibold text-white mt-3 leading-snug">
                          {item.title}
                        </h3>
                        <p className="text-sm text-white/80 mt-3 leading-relaxed">
                          {item.summary}
                        </p>
                      </div>
                      <div className="w-full pt-6 mt-6 border-t border-white/10 flex items-end justify-between">
                        <span className="text-[11px] font-mono uppercase tracking-wider text-white/80">
                          Stage
                        </span>
                        <span
                          className={`font-display text-3xl font-semibold transition-all duration-200 origin-bottom-right tabular-nums leading-none ${
                            isSelected
                              ? 'text-[#00b2d4] scale-105'
                              : 'text-[#00b2d4]/80 group-hover:text-[#00b2d4] group-hover:scale-105'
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
        className="scroll-mt-24 py-18 lg:py-24 bg-[#f7f9fa] border-b border-[#dde6eb]"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-12">
          <SectionHeading
            align="center"
            eyebrow="Portfolio & Client Reviews"
            title="Verified work and client reviews on our official Fiverr profile."
            description="Review delivered WordPress and WooCommerce builds and genuine client feedback directly at source."
          />

          <FadeInUpOnScroll className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
            <StaggerItem index={0} className="lg:col-span-7 flex">
              <PortfolioCard item={primaryPortfolio} />
            </StaggerItem>

            <StaggerItem index={1} className="lg:col-span-5 flex">
              <SpotlightCard
                as="aside"
                id="testimonials"
                className="w-full scroll-mt-24 wpc-studio-card rounded-2xl border border-[#dde6eb] bg-white hover:border-[#00749c]/50 p-5 sm:p-8 flex flex-col justify-between gap-6"
              >
                <BorderBeam durationSec={8} />
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                    <ShieldCheck className="h-4 w-4 text-[#00749c] shrink-0" aria-hidden="true" />
                    <span className="font-semibold text-[#00749c]">Verified Fiverr Account</span>
                    <span className="text-[#57626c]" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-[#57626c]">@hdhiren</span>
                  </div>

                  <h3 className="text-xl sm:text-2xl font-semibold tracking-tight text-[#003b4f] leading-snug">
                    Authentic Client Reviews
                  </h3>

                  <p className="text-sm sm:text-[15px] text-[#2e2e2e] leading-relaxed">
                    Read unedited client feedback across WordPress builds, WooCommerce stores, and speed optimisation directly on Fiverr—with zero synthetic star widgets.
                  </p>
                </div>

                <div className="pt-4 border-t border-[#e9eff2] flex flex-col gap-3">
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
                    href={onNavigatePath ? '/contact/' : `mailto:${brand.email}`}
                    onClick={(e: MouseEvent<HTMLAnchorElement>) => {
                      if (onNavigatePath) {
                        e.preventDefault();
                        onNavigatePath('/contact/');
                      }
                    }}
                    variant="secondary"
                    size="md"
                    className="w-full"
                  >
                    <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Book a Consultation</span>
                  </Button>
                </div>
              </SpotlightCard>
            </StaggerItem>
          </FadeInUpOnScroll>

          {extraPortfolio.length > 0 && (
            <FadeInUpOnScroll className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8 items-stretch">
              {extraPortfolio.map((item, idx) => (
                <StaggerItem key={item.id} index={idx} className="flex">
                  <PortfolioCard item={item} />
                </StaggerItem>
              ))}
            </FadeInUpOnScroll>
          )}
        </div>
      </section>

      {/* Section 9: FAQ Section */}
      <section id="faq" className="scroll-mt-24 py-18 lg:py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          <div className="lg:col-span-4 lg:sticky lg:top-24">
            <SectionHeading
              eyebrow="Frequently Asked Questions"
              title="Clear answers on builds, care plans, and support."
              description="Practical detail on platforms, email scoping, and how we work."
            />
          </div>

          <FadeInUpOnScroll className="lg:col-span-8">
            <FaqAccordion items={faqs} />
          </FadeInUpOnScroll>
        </div>
      </section>
    </>
  );
}
