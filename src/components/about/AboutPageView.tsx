import { useEffect, useState, type CSSProperties } from 'react';
import { ArrowRight, ArrowUpRight, Check, Layers } from 'lucide-react';
import { ABOUT_PAGE_DATA } from '../../data/aboutPageData';
import { BRAND_INFO, FIVERR_PROOF_LINKS } from '../../data/homepageData';
import {
  STUDIO_IMAGES,
  buildImageObjectJsonLd,
  getImageAssetByUrl,
} from '../../data/imageSeoData';
import { applyRouteSeo } from '../../utils/routeSeo';
import { buildAvifSrcSet, buildWebpSrcSet } from '../../utils/responsiveImage';
import { FadeInUpOnScroll, Reveal, StaggerItem } from '../MotionPrimitives';
import { BorderBeam } from '../ui/BorderBeam';
import { BRAND_LOGO_ABSOLUTE_URL } from '../ui/BrandLogo';
import { Button } from '../ui/Button';
import { CtaSection } from '../ui/CtaSection';
import { InteractiveTiltFrame } from '../ui/InteractiveTiltFrame';
import { ResponsivePicture } from '../ui/ResponsivePicture';
import { ScrollReveal } from '../ui/ScrollReveal';
import { SectionHeading } from '../ui/SectionHeading';
import { SpotlightCard } from '../ui/SpotlightCard';

interface AboutPageViewProps {
  onNavigateHome: (hash?: string) => void;
  onNavigatePath: (path: string) => void;
}

export function AboutPageView({
  onNavigateHome,
  onNavigatePath,
}: AboutPageViewProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const [activeStage, setActiveStage] = useState(0);
  const heroAsset = getImageAssetByUrl(ABOUT_PAGE_DATA.heroImageUrl);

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
      title: ABOUT_PAGE_DATA.metaTitle,
      description: ABOUT_PAGE_DATA.metaDescription,
      canonicalUrl: ABOUT_PAGE_DATA.canonicalUrl,
      image: heroAsset,
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'AboutPage',
            name: ABOUT_PAGE_DATA.metaTitle,
            url: ABOUT_PAGE_DATA.canonicalUrl,
            description: ABOUT_PAGE_DATA.metaDescription,
            inLanguage: 'en-GB',
            primaryImageOfPage: {
              '@id': `${ABOUT_PAGE_DATA.canonicalUrl}#primaryimage`,
            },
            mainEntity: {
              '@type': 'Organization',
              name: BRAND_INFO.name,
              url: 'https://wpcarepoint.co.uk/',
              logo: BRAND_LOGO_ABSOLUTE_URL,
              email: BRAND_INFO.email,
              address: {
                '@type': 'PostalAddress',
                streetAddress: 'Robert Denholm House, Bletchingley Road',
                addressLocality: 'Nutfield',
                addressRegion: 'Surrey',
                postalCode: 'RH1 4HW',
                addressCountry: 'GB',
              },
            },
          },
          buildImageObjectJsonLd(heroAsset, ABOUT_PAGE_DATA.canonicalUrl, {
            customAlt: ABOUT_PAGE_DATA.heroImageAlt,
            customCaption: ABOUT_PAGE_DATA.heroImageCaption,
          }),
          buildImageObjectJsonLd(
            STUDIO_IMAGES.surreyOfficeExterior,
            ABOUT_PAGE_DATA.canonicalUrl,
            {
              idSuffix: 'secondaryimage',
              representativeOfPage: false,
            }
          ),
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              {
                '@type': 'ListItem',
                position: 1,
                name: 'Home',
                item: 'https://wpcarepoint.co.uk/',
              },
              {
                '@type': 'ListItem',
                position: 2,
                name: 'About',
                item: ABOUT_PAGE_DATA.canonicalUrl,
              },
            ],
          },
        ],
      },
    });
  }, [heroAsset]);

  return (
    <article>
      {/* Section 1: Studio About Hero */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#f7f9fa] via-[#f7f9fa] to-white bg-architectural-grid border-b border-[#dde6eb]">
        <div
          aria-hidden="true"
          className="wpc-hero-glow pointer-events-none hidden lg:block absolute -top-20 right-[max(0rem,calc(50%-42rem))] h-[360px] w-[360px] rounded-full"
        />
        <div
          aria-hidden="true"
          className="wpc-float-ambient pointer-events-none hidden lg:block absolute top-12 right-[max(2rem,calc(50%-39rem))] h-40 w-40 rounded-full border border-[#00749c]/15 bg-[radial-gradient(circle,rgba(0,178,212,0.08)_0%,rgba(0,178,212,0)_70%)]"
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 pt-8 pb-14 sm:pt-10 sm:pb-16 lg:pt-12 lg:pb-20">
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
              About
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
                  {ABOUT_PAGE_DATA.eyebrow}
                </p>
              </div>

              <h1
                className="wpc-hero-h1 font-semibold tracking-[-0.03em] text-[#003b4f] mt-3.5 text-balance"
                style={{
                  fontSize: 'clamp(2.15rem, 4vw, 3.45rem)',
                  lineHeight: 1.07,
                }}
              >
                {ABOUT_PAGE_DATA.headline}
              </h1>

              <p
                style={{ '--wpc-hero-delay': '70ms' } as CSSProperties}
                className="wpc-hero-stagger text-base sm:text-[18px] text-[#2e2e2e] mt-5 leading-relaxed max-w-xl"
              >
                {ABOUT_PAGE_DATA.description}
              </p>

              <div
                style={{ '--wpc-hero-delay': '130ms' } as CSSProperties}
                className="wpc-hero-stagger mt-8 flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3.5 sm:gap-4"
              >
                <Button
                  href="/contact/"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigatePath('/contact/');
                  }}
                  variant="primary"
                  size="lg"
                  className="group pr-3 pl-6"
                >
                  <span>Contact WPCarePoint</span>
                  <span
                    aria-hidden="true"
                    className="h-8 w-8 rounded-full bg-white text-[#003b4f] inline-flex items-center justify-center transition-transform duration-200 ease-out group-hover:translate-x-1 group-hover:scale-105 group-focus-visible:translate-x-1"
                  >
                    <ArrowRight className="h-4 w-4" />
                  </span>
                </Button>

                <Button
                  href="/services/"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigatePath('/services/');
                  }}
                  variant="secondary"
                  size="lg"
                >
                  Explore Our Services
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
                        {ABOUT_PAGE_DATA.heroImageAlt}
                      </p>
                    </div>
                  ) : (
                    <picture>
                      <source
                        type="image/avif"
                        srcSet={buildAvifSrcSet(ABOUT_PAGE_DATA.heroImageUrl, heroAsset.width)}
                        sizes="(max-width: 1024px) 100vw, 50vw"
                      />
                      <source
                        type="image/webp"
                        srcSet={buildWebpSrcSet(ABOUT_PAGE_DATA.heroImageUrl, heroAsset.width)}
                        sizes="(max-width: 1024px) 100vw, 50vw"
                      />
                      <img
                        src={ABOUT_PAGE_DATA.heroImageUrl}
                        alt={ABOUT_PAGE_DATA.heroImageAlt}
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
                  {ABOUT_PAGE_DATA.heroImageCaption}
                </figcaption>
              </InteractiveTiltFrame>
            </div>
          </div>

          <dl className="mt-12 pt-8 border-t border-[#dde6eb] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
            {ABOUT_PAGE_DATA.standards.map((item, idx) => (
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

      {/* Section 2: Our Story */}
      <section
        id={ABOUT_PAGE_DATA.storySection.id}
        className="scroll-mt-24 overflow-x-clip py-18 lg:py-24 bg-[#f7f9fa] border-b border-[#dde6eb]"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          <ScrollReveal
            enableBlur
            blurStrength={2}
            baseOpacity={0.24}
            baseRotation={1}
            className="lg:col-span-7 space-y-5"
          >
            <div className="inline-flex items-center gap-3">
              <span aria-hidden="true" className="wpc-rule-draw h-px w-6 bg-[#b9ccd6]" />
              <p className="text-xs font-mono font-semibold uppercase tracking-[0.12em] text-[#00749c]">
                {ABOUT_PAGE_DATA.storySection.eyebrow}
              </p>
            </div>
            <h2 className="text-2xl sm:text-3xl lg:text-[2.15rem] font-semibold tracking-[-0.025em] text-[#003b4f] leading-[1.15] text-balance">
              {ABOUT_PAGE_DATA.storySection.title}
            </h2>
            <div className="space-y-4">
              {ABOUT_PAGE_DATA.storySection.paragraphs.map((p) => (
                <p key={p} className="text-base text-[#2e2e2e] leading-relaxed">
                  {p}
                </p>
              ))}
            </div>
          </ScrollReveal>

          <Reveal delay={0.05} variant="right" className="lg:col-span-5 space-y-6">
            <ResponsivePicture
              asset={STUDIO_IMAGES.surreyOfficeExterior}
              priority="lazy"
              aspectClass="aspect-[4/3]"
              sizes="(max-width: 1024px) 100vw, 40vw"
              figureClassName="group rounded-2xl overflow-hidden border border-[#dde6eb] bg-[#eef3f6] shadow-[0_14px_34px_-24px_rgba(0,59,79,0.14)]"
            />
            <SpotlightCard
              as="aside"
              className="wpc-studio-card rounded-2xl border border-[#dde6eb] bg-white p-6 sm:p-8 space-y-5 shadow-[0_14px_34px_-24px_rgba(0,59,79,0.14)]"
            >
              <BorderBeam durationSec={8} />
              <div>
                <p className="text-xs font-mono font-semibold uppercase tracking-wider text-[#00749c]">
                  {ABOUT_PAGE_DATA.storySection.summaryCard.eyebrow}
                </p>
                <h3 className="text-xl font-bold text-[#003b4f] mt-2">
                  {ABOUT_PAGE_DATA.storySection.summaryCard.title}
                </h3>
              </div>

              <ul className="pt-4 border-t border-[#e9eff2] space-y-3">
                {ABOUT_PAGE_DATA.storySection.summaryCard.points.map((pt) => (
                  <li
                    key={pt}
                    className="flex items-start gap-2.5 text-sm text-[#2e2e2e] leading-relaxed"
                  >
                    <Check
                      className="h-4 w-4 text-[#00749c] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </SpotlightCard>
          </Reveal>
        </div>
      </section>

      {/* Section 3: What We Do */}
      <section
        id={ABOUT_PAGE_DATA.whatWeDoSection.id}
        className="scroll-mt-24 py-18 lg:py-24 bg-white border-b border-[#dde6eb]"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <SectionHeading
            eyebrow={ABOUT_PAGE_DATA.whatWeDoSection.eyebrow}
            title={ABOUT_PAGE_DATA.whatWeDoSection.title}
            description={ABOUT_PAGE_DATA.whatWeDoSection.description}
            actions={
              <Button
                href="/services/"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigatePath('/services/');
                }}
                variant="secondary"
                size="sm"
              >
                View Full Services Hub
              </Button>
            }
          />

          <FadeInUpOnScroll className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
            {ABOUT_PAGE_DATA.whatWeDoSection.tracks.map((track, idx) => (
              <StaggerItem
                key={track.id}
                index={idx}
                className={`flex ${idx === 0 ? 'lg:col-span-2' : ''}`}
              >
                <SpotlightCard
                  as="a"
                  href={track.routePath || '/services/'}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigatePath(track.routePath || '/services/');
                  }}
                  className="group wpc-studio-card w-full rounded-2xl border border-[#dde6eb] bg-[#f7f9fa] hover:bg-white hover:border-[#00749c] p-6 sm:p-7 flex flex-col justify-between focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]"
                >
                  {idx === 0 && <BorderBeam durationSec={9} />}
                  <div>
                    <div className="flex items-center gap-2 text-xs font-mono">
                      <span className="font-bold text-[#00749c] tabular-nums">
                        {track.index}
                      </span>
                      <span aria-hidden="true" className="text-[#57626c]">
                        ·
                      </span>
                      <span className="text-[#57626c]">{track.subtitle}</span>
                    </div>

                    <h3 className="text-lg sm:text-xl font-bold text-[#003b4f] mt-2.5 group-hover:text-[#00749c] transition-colors leading-snug">
                      {track.title}
                    </h3>

                    <p className="text-sm text-[#2e2e2e] mt-2.5 leading-relaxed">
                      {track.description}
                    </p>
                  </div>

                  <span className="mt-5 pt-4 border-t border-[#dde6eb] inline-flex items-center justify-between gap-2 min-h-[44px] sm:min-h-[26px] text-xs font-semibold text-[#00749c]">
                    <span>Explore {track.title}</span>
                    <span
                      aria-hidden="true"
                      className="h-6 w-6 rounded-full bg-white border border-[#dde6eb] inline-flex items-center justify-center shrink-0 transition-[background-color,border-color,color,transform] duration-200 group-hover:bg-[#00749c] group-hover:border-[#00749c] group-hover:text-white group-hover:translate-x-0.5"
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

      {/* Section 4: Our Practical Approach (5 Steps) */}
      <section
        id={ABOUT_PAGE_DATA.approachSection.id}
        className="scroll-mt-24 py-18 lg:py-24 bg-[#f7f9fa] border-b border-[#dde6eb]"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <SectionHeading
            eyebrow={ABOUT_PAGE_DATA.approachSection.eyebrow}
            title={ABOUT_PAGE_DATA.approachSection.title}
            description={ABOUT_PAGE_DATA.approachSection.description}
          />

          <FadeInUpOnScroll className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-5 items-stretch">
            {ABOUT_PAGE_DATA.approachSection.steps.map((step, idx) => (
              <StaggerItem key={step.step} index={idx} className="flex">
                <SpotlightCard
                  as="article"
                  className="group wpc-studio-card w-full rounded-2xl border border-[#dde6eb] bg-white hover:border-[#00749c] p-6 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-display text-lg font-semibold text-[#00749c] group-hover:text-[#003b4f] transition-colors tabular-nums">
                        {step.step}
                      </p>
                      <span
                        aria-hidden="true"
                        className="h-2 w-2 rounded-full bg-[#b9ccd6] group-hover:bg-[#00b2d4] transition-colors"
                      />
                    </div>
                    <h3 className="text-base font-semibold text-[#003b4f] mt-2 leading-snug">
                      {step.title}
                    </h3>
                    <p className="text-sm text-[#2e2e2e] mt-2.5 leading-relaxed">
                      {step.summary}
                    </p>
                  </div>
                </SpotlightCard>
              </StaggerItem>
            ))}
          </FadeInUpOnScroll>
        </div>
      </section>

      {/* Section 5: Our Values */}
      <section
        id={ABOUT_PAGE_DATA.valuesSection.id}
        className="scroll-mt-24 py-18 lg:py-24 bg-white border-b border-[#dde6eb]"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <SectionHeading
            eyebrow={ABOUT_PAGE_DATA.valuesSection.eyebrow}
            title={ABOUT_PAGE_DATA.valuesSection.title}
            description={ABOUT_PAGE_DATA.valuesSection.description}
          />

          <FadeInUpOnScroll className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
            {ABOUT_PAGE_DATA.valuesSection.items.map((val, idx) => (
              <StaggerItem key={val.index} index={idx} className="flex">
                <SpotlightCard
                  as="article"
                  className="group wpc-studio-card w-full rounded-2xl border border-[#dde6eb] bg-[#f7f9fa] hover:bg-white hover:border-[#00749c] p-6 sm:p-7 flex flex-col justify-between"
                >
                  <div>
                    <p className="text-xs font-mono font-bold text-[#00749c] tabular-nums">
                      {val.index}
                    </p>
                    <h3 className="text-lg font-semibold text-[#003b4f] mt-2 leading-snug group-hover:text-[#00749c] transition-colors">
                      {val.title}
                    </h3>
                    <p className="text-sm text-[#2e2e2e] mt-2.5 leading-relaxed">
                      {val.summary}
                    </p>
                  </div>
                  <p className="mt-5 pt-4 border-t border-[#dde6eb] text-xs font-mono text-[#57626c]">
                    {val.standard}
                  </p>
                </SpotlightCard>
              </StaggerItem>
            ))}
          </FadeInUpOnScroll>
        </div>
      </section>

      {/* Section 6: Technology & Expertise */}
      <section
        id={ABOUT_PAGE_DATA.techSection.id}
        className="scroll-mt-24 py-18 lg:py-24 bg-[#f7f9fa] border-b border-[#dde6eb]"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <SectionHeading
            eyebrow={ABOUT_PAGE_DATA.techSection.eyebrow}
            title={ABOUT_PAGE_DATA.techSection.title}
            description={ABOUT_PAGE_DATA.techSection.description}
          />

          <FadeInUpOnScroll className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
            {ABOUT_PAGE_DATA.techSection.items.map((tech, idx) => (
              <StaggerItem
                key={tech.name}
                index={idx}
                className={`flex ${idx === 6 ? 'md:col-span-2 lg:col-span-3' : ''}`}
              >
                <SpotlightCard
                  as="article"
                  className="group wpc-studio-card w-full rounded-2xl border border-[#dde6eb] bg-white hover:border-[#00749c] p-6 sm:p-7 flex flex-col justify-between"
                >
                  {idx === 6 && <BorderBeam durationSec={8} />}
                  <div>
                    <div className="flex items-center gap-2 text-xs font-mono">
                      <span className="font-bold text-[#00749c] tabular-nums">
                        {tech.index}
                      </span>
                      <span aria-hidden="true" className="text-[#57626c]">
                        ·
                      </span>
                      <span className="text-[#57626c]">{tech.role}</span>
                    </div>
                    <h3 className="text-lg font-semibold text-[#003b4f] mt-2 group-hover:text-[#00749c] transition-colors">
                      {tech.name}
                    </h3>
                    <p className="text-sm text-[#2e2e2e] mt-2.5 leading-relaxed">
                      {tech.summary}
                    </p>
                  </div>
                </SpotlightCard>
              </StaggerItem>
            ))}
          </FadeInUpOnScroll>
        </div>
      </section>

      {/* Section 7: Our Working Process (Architectural Studio Cards + Connecting Rail) */}
      <section
        id={ABOUT_PAGE_DATA.processSection.id}
        className="scroll-mt-24 py-18 lg:py-24 bg-[#003b4f] bg-deep-teal-grid text-white border-b border-white/10"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <SectionHeading
            align="center"
            eyebrow={ABOUT_PAGE_DATA.processSection.eyebrow}
            title={ABOUT_PAGE_DATA.processSection.title}
            description={ABOUT_PAGE_DATA.processSection.description}
            tone="dark"
          />

          <FadeInUpOnScroll className="mt-12 relative">
            <div aria-hidden="true" className="hidden lg:block relative mb-6 px-7">
              <div className="relative h-[2px] bg-white/10 overflow-hidden rounded-full">
                <div className="wpc-process-line h-full w-full bg-white/25" />
                <div
                  className="wpc-process-progress absolute inset-y-0 left-0 w-full bg-gradient-to-r from-[#00b2d4] via-[#4de1fa] to-[#00b2d4]"
                  style={{
                    transform: `scaleX(${(activeStage + 1) / Math.max(1, ABOUT_PAGE_DATA.processSection.steps.length)})`,
                  }}
                />
              </div>
              <div className="grid grid-cols-4 gap-6 -mt-[6px]">
                {ABOUT_PAGE_DATA.processSection.steps.map((step, idx) => {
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
              {ABOUT_PAGE_DATA.processSection.steps.map((step, idx) => {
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
                        <p className="text-sm text-white/85 mt-3 leading-relaxed">
                          {step.summary}
                        </p>
                      </div>
                      <div className="w-full pt-6 mt-6 border-t border-white/10 flex items-end justify-between">
                        <span className="text-[11px] font-mono uppercase tracking-wider text-white/85">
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

      {/* Section 8: Why Businesses Work With Us (Editorial Ledger) */}
      <section
        id={ABOUT_PAGE_DATA.whyWorkWithUsSection.id}
        className="scroll-mt-24 py-18 lg:py-24 bg-white"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-6">
            <SectionHeading
              eyebrow={ABOUT_PAGE_DATA.whyWorkWithUsSection.eyebrow}
              title={ABOUT_PAGE_DATA.whyWorkWithUsSection.title}
              description={ABOUT_PAGE_DATA.whyWorkWithUsSection.description}
            />

            <FadeInUpOnScroll delay={0.08}>
              <SpotlightCard className="wpc-studio-card rounded-2xl border border-[#dde6eb] bg-[#f7f9fa] p-6 space-y-3">
                <BorderBeam durationSec={8} />
                <p className="text-xs font-mono font-semibold uppercase tracking-wider text-[#00749c]">
                  Official Fiverr Portfolio &amp; Reviews
                </p>
                <p className="text-sm text-[#2e2e2e] leading-relaxed">
                  Verify real WordPress and WooCommerce work examples and client feedback
                  directly on our official Fiverr profile ({FIVERR_PROOF_LINKS.handle}).
                </p>
                <div className="flex flex-col sm:flex-row sm:flex-wrap gap-3 pt-1">
                  <a
                    href={FIVERR_PROOF_LINKS.portfolioUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group inline-flex items-center gap-2 min-h-[44px] sm:min-h-[26px] text-sm font-semibold text-[#00749c] hover:text-[#003b4f] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] rounded-md"
                  >
                    <span>View Fiverr Portfolio</span>
                    <span
                      aria-hidden="true"
                      className="h-6 w-6 rounded-full bg-white border border-[#dde6eb] inline-flex items-center justify-center shrink-0 transition-[background-color,border-color,color,transform] duration-200 group-hover:bg-[#00749c] group-hover:border-[#00749c] group-hover:text-white group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    >
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </span>
                  </a>
                  <a
                    href={FIVERR_PROOF_LINKS.profileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group inline-flex items-center gap-2 min-h-[44px] sm:min-h-[26px] text-sm font-semibold text-[#003b4f] hover:text-[#00749c] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] rounded-md"
                  >
                    <span>Read Client Reviews</span>
                    <span
                      aria-hidden="true"
                      className="h-6 w-6 rounded-full bg-white border border-[#dde6eb] inline-flex items-center justify-center shrink-0 transition-[background-color,border-color,color,transform] duration-200 group-hover:bg-[#00749c] group-hover:border-[#00749c] group-hover:text-white group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    >
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </span>
                  </a>
                </div>
              </SpotlightCard>
            </FadeInUpOnScroll>
          </div>

          <FadeInUpOnScroll className="lg:col-span-7 divide-y divide-[#e9eff2] border-t border-b border-[#e9eff2]">
            {ABOUT_PAGE_DATA.whyWorkWithUsSection.points.map((pt, idx) => (
              <StaggerItem key={pt.index} index={idx}>
                <article className="wpc-ledger-row group py-7 sm:py-8 grid grid-cols-1 sm:grid-cols-12 gap-3 sm:gap-6 items-start transition-colors hover:bg-[#f7f9fa]/75 px-3 -mx-3 rounded-xl">
                  <div className="sm:col-span-2">
                    <span className="inline-block font-display text-2xl font-semibold text-[#00749c] group-hover:text-[#003b4f] group-hover:translate-x-0.5 transition-[color,transform] duration-200 tabular-nums">
                      {pt.index}
                    </span>
                  </div>
                  <div className="sm:col-span-10 space-y-2">
                    <h3 className="text-lg sm:text-xl font-semibold text-[#003b4f] group-hover:text-[#00749c] transition-colors leading-snug">
                      {pt.title}
                    </h3>
                    <p className="text-sm sm:text-[15px] text-[#2e2e2e] leading-relaxed">
                      {pt.summary}
                    </p>
                  </div>
                </article>
              </StaggerItem>
            ))}
          </FadeInUpOnScroll>
        </div>
      </section>

      {/* Section 9: Final CTA */}
      <CtaSection
        id="contact"
        eyebrow={ABOUT_PAGE_DATA.cta.eyebrow}
        headline={ABOUT_PAGE_DATA.cta.headline}
        description={ABOUT_PAGE_DATA.cta.description}
        mailtoSubject={ABOUT_PAGE_DATA.cta.mailtoSubject}
        primaryButtonLabel="Email wpcarepoint@gmail.com"
        contactRouteHref="/contact/"
        contactRouteLabel={ABOUT_PAGE_DATA.cta.primaryButtonLabel}
        onNavigatePath={onNavigatePath}
      />
    </article>
  );
}
