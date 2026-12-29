import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  FileText,
  Layers,
  Mail,
  MapPin,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { CONTACT_PAGE_DATA } from '../../data/contactPageData';
import { BRAND_INFO } from '../../data/homepageData';
import { BRAND_LOGO_ABSOLUTE_URL } from '../ui/BrandLogo';
import {
  STUDIO_IMAGES,
  buildImageObjectJsonLd,
  getImageAssetByUrl,
} from '../../data/imageSeoData';
import { useSiteContent } from '../../context/SiteContentContext';
import { applyRouteSeo } from '../../utils/routeSeo';
import { buildAvifSrcSet, buildWebpSrcSet } from '../../utils/responsiveImage';
import { FadeInUpOnScroll, Reveal, StaggerItem } from '../MotionPrimitives';
import { AnimatedCopyButton } from '../ui/AnimatedCopyButton';
import { BorderBeam } from '../ui/BorderBeam';
import { Button } from '../ui/Button';
import { FaqAccordion } from '../ui/FaqAccordion';
import { InteractiveTiltFrame } from '../ui/InteractiveTiltFrame';
import { ResponsivePicture } from '../ui/ResponsivePicture';
import { SectionHeading } from '../ui/SectionHeading';
import { SpotlightCard } from '../ui/SpotlightCard';

interface ContactPageViewProps {
  onNavigateHome: (hash?: string) => void;
  onNavigatePath: (path: string) => void;
}

const BRIEF_TRACK_OPTIONS = [
  'Website Development',
  'WooCommerce Store',
  'Website Care & Security',
  'Speed & SEO Optimisation',
  'AI Workflow Automation',
] as const;

const BRIEF_PLATFORM_OPTIONS = [
  'WordPress / Block Theme',
  'WooCommerce',
  'Next.js / React',
  'Unsure — Advise Me',
] as const;

const BRIEF_URGENCY_OPTIONS = [
  'Planned New Project (2–6 Weeks)',
  'Ongoing Monthly Care',
  'Urgent Issue / Bug Triage',
] as const;

export function ContactPageView({
  onNavigateHome,
  onNavigatePath,
}: ContactPageViewProps) {
  const { brand } = useSiteContent();
  const contactEmail = brand.email || BRAND_INFO.email;
  const contactChannelNote = brand.channelNote || BRAND_INFO.channelNote;

  const [imgFailed, setImgFailed] = useState(false);
  const heroAsset = getImageAssetByUrl(CONTACT_PAGE_DATA.imageUrl);
  const [selectedTrack, setSelectedTrack] = useState<string>(BRIEF_TRACK_OPTIONS[0]);
  const [selectedPlatform, setSelectedPlatform] = useState<string>(BRIEF_PLATFORM_OPTIONS[0]);
  const [selectedUrgency, setSelectedUrgency] = useState<string>(BRIEF_URGENCY_OPTIONS[0]);
  const [siteUrlInput, setSiteUrlInput] = useState('');
  const [activeStage, setActiveStage] = useState(0);

  const emailRef = useRef<HTMLAnchorElement>(null);
  const templateRef = useRef<HTMLPreElement>(null);

  const dynamicBrief = useMemo(() => {
    const cleanUrl = siteUrlInput.trim() || 'https://';
    return [
      'Organisation / Name:',
      `Current Website URL: ${cleanUrl}`,
      `Primary Service Interest: ${selectedTrack}`,
      `Platform / Current Stack: ${selectedPlatform}`,
      `Priority / Timeline: ${selectedUrgency}`,
      'Key Objectives or Issues:',
      '',
    ].join('\n');
  }, [selectedTrack, selectedPlatform, selectedUrgency, siteUrlInput]);

  const dynamicMailtoHref = useMemo(() => {
    const subject = `${selectedTrack} Enquiry${siteUrlInput.trim() ? ` — ${siteUrlInput.trim()}` : ''}`;
    return `mailto:${contactEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(dynamicBrief)}`;
  }, [contactEmail, selectedTrack, siteUrlInput, dynamicBrief]);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
    const activeHash = window.location.hash.replace(/^#/, '');
    if (activeHash && activeHash !== 'contact') {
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
      title: CONTACT_PAGE_DATA.metaTitle,
      description: CONTACT_PAGE_DATA.metaDescription,
      canonicalUrl: CONTACT_PAGE_DATA.canonicalUrl,
      image: heroAsset,
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'ContactPage',
            name: CONTACT_PAGE_DATA.metaTitle,
            url: CONTACT_PAGE_DATA.canonicalUrl,
            description: CONTACT_PAGE_DATA.metaDescription,
            primaryImageOfPage: {
              '@id': `${CONTACT_PAGE_DATA.canonicalUrl}#primaryimage`,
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
          buildImageObjectJsonLd(heroAsset, CONTACT_PAGE_DATA.canonicalUrl, {
            customAlt: CONTACT_PAGE_DATA.imageAlt,
            customCaption: CONTACT_PAGE_DATA.imageCaption,
          }),
          buildImageObjectJsonLd(
            STUDIO_IMAGES.surreyOfficeExterior,
            CONTACT_PAGE_DATA.canonicalUrl,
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
                name: 'Contact',
                item: CONTACT_PAGE_DATA.canonicalUrl,
              },
            ],
          },
          {
            '@type': 'FAQPage',
            mainEntity: CONTACT_PAGE_DATA.faqs.map((faq) => ({
              '@type': 'Question',
              name: faq.question,
              acceptedAnswer: {
                '@type': 'Answer',
                text: faq.answer,
              },
            })),
          },
        ],
      },
    });
  }, [heroAsset]);

  return (
    <article id="contact">
      {/* Studio Contact Hero */}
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
              Contact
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
                  {CONTACT_PAGE_DATA.eyebrow}
                </p>
              </div>

              <h1
                className="wpc-hero-h1 font-semibold tracking-[-0.03em] text-[#003b4f] mt-3.5 text-balance"
                style={{
                  fontSize: 'clamp(2.15rem, 4vw, 3.45rem)',
                  lineHeight: 1.07,
                }}
              >
                {CONTACT_PAGE_DATA.headline}
              </h1>

              <p
                style={{ '--wpc-hero-delay': '70ms' } as CSSProperties}
                className="wpc-hero-stagger text-base sm:text-[18px] text-[#2e2e2e] mt-5 leading-relaxed max-w-xl"
              >
                {CONTACT_PAGE_DATA.description}
              </p>

              <div
                style={{ '--wpc-hero-delay': '130ms' } as CSSProperties}
                className="wpc-hero-stagger mt-8 flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3.5 sm:gap-4"
              >
                <Button
                  href={`mailto:${contactEmail}?subject=${encodeURIComponent(
                    'WPCarePoint Project & Support Enquiry'
                  )}`}
                  variant="primary"
                  size="lg"
                  className="group pr-3 pl-6"
                >
                  <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Email WPCarePoint</span>
                  <span
                    aria-hidden="true"
                    className="h-8 w-8 rounded-full bg-white text-[#003b4f] inline-flex items-center justify-center transition-transform duration-200 ease-out group-hover:translate-x-1 group-hover:scale-105 group-focus-visible:translate-x-1"
                  >
                    <ArrowRight className="h-4 w-4" />
                  </span>
                </Button>

                <Button
                  href="/book-appointment/"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigatePath('/book-appointment/');
                  }}
                  variant="secondary"
                  size="lg"
                >
                  <Calendar className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Book an Appointment Slot</span>
                </Button>

                <AnimatedCopyButton
                  textToCopy={contactEmail}
                  label="Copy Email Address"
                  copiedLabel="Email Address Copied"
                  manualLabel="Email Selected — Press Ctrl+C"
                  variant="secondary"
                  size="lg"
                  fallbackRef={emailRef}
                />
              </div>

              <div
                style={{ '--wpc-hero-delay': '180ms' } as CSSProperties}
                className="wpc-hero-stagger mt-5"
              >
                <a
                  href="/"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigateHome();
                  }}
                  className="group inline-flex items-center gap-1.5 min-h-[44px] text-xs font-semibold text-[#57626c] hover:text-[#00749c] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] rounded-md"
                >
                  <ArrowLeft
                    className="h-3.5 w-3.5 transition-transform duration-150 group-hover:-translate-x-0.5"
                    aria-hidden="true"
                  />
                  <span>Return to WPCarePoint homepage</span>
                </a>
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
                        {CONTACT_PAGE_DATA.imageAlt}
                      </p>
                    </div>
                  ) : (
                    <picture>
                      <source
                        type="image/avif"
                        srcSet={buildAvifSrcSet(CONTACT_PAGE_DATA.imageUrl, heroAsset.width)}
                        sizes="(max-width: 1024px) 100vw, 50vw"
                      />
                      <source
                        type="image/webp"
                        srcSet={buildWebpSrcSet(CONTACT_PAGE_DATA.imageUrl, heroAsset.width)}
                        sizes="(max-width: 1024px) 100vw, 50vw"
                      />
                      <img
                        src={CONTACT_PAGE_DATA.imageUrl}
                        alt={CONTACT_PAGE_DATA.imageAlt}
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
                  {CONTACT_PAGE_DATA.imageCaption}
                </figcaption>
              </InteractiveTiltFrame>
            </div>
          </div>

          <dl className="mt-12 pt-8 border-t border-[#dde6eb] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
            {CONTACT_PAGE_DATA.standards.map((item, idx) => (
              <div
                key={item.label}
                style={{ '--wpc-hero-delay': `${140 + idx * 45}ms` } as CSSProperties}
                className="wpc-hero-stagger wpc-ledger-row pb-3.5 border-b border-[#e9eff2] transition-colors"
              >
                <dt className="text-[11px] font-mono uppercase tracking-[0.1em] text-[#57626c]">
                  {item.label}
                </dt>
                <dd className="text-base sm:text-[17px] font-semibold text-[#003b4f] mt-1.5 break-words">
                  {item.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Direct Correspondence Details & Structured Brief Helper */}
      <section className="py-18 lg:py-24 bg-[#f7f9fa] border-b border-[#dde6eb]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* Primary Contact Information */}
          <Reveal className="lg:col-span-5 space-y-6">
            <SpotlightCard className="wpc-studio-card rounded-2xl border border-[#dde6eb] bg-white p-6 sm:p-8 space-y-6">
              <BorderBeam durationSec={9} />
              <div>
                <p className="text-xs font-mono font-semibold uppercase tracking-wider text-[#00749c]">
                  Direct Email Correspondence
                </p>
                <h2 className="text-xl font-semibold text-[#003b4f] mt-2">
                  Official Contact Details
                </h2>
                <p className="text-sm text-[#2e2e2e] mt-2 leading-relaxed">
                  Enquiries, diagnostics, and scoping are handled directly in writing.
                </p>
              </div>

              <div className="pt-5 border-t border-[#e9eff2] space-y-4">
                <div>
                  <p className="text-xs font-mono uppercase tracking-wider text-[#57626c]">
                    Email Address
                  </p>
                  <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
                    <a
                      ref={emailRef}
                      href={`mailto:${contactEmail}`}
                      className="inline-flex min-h-[44px] items-center gap-2 text-lg font-bold text-[#00749c] hover:text-[#003b4f] transition-colors break-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] rounded-md"
                    >
                      <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{contactEmail}</span>
                    </a>
                    <AnimatedCopyButton
                      textToCopy={contactEmail}
                      label="Copy"
                      copiedLabel="Copied"
                      variant="subtle"
                      size="sm"
                      fallbackRef={emailRef}
                      ariaLabel="Copy contact email address"
                    />
                  </div>
                  <p className="text-xs text-[#57626c] leading-relaxed mt-1">
                    {contactChannelNote}
                  </p>
                </div>

                <div className="pt-4 border-t border-[#e9eff2] space-y-4">
                  <ResponsivePicture
                    asset={STUDIO_IMAGES.surreyOfficeExterior}
                    priority="lazy"
                    aspectClass="aspect-[16/9]"
                    sizes="(max-width: 1024px) 100vw, 40vw"
                    figureClassName="group rounded-xl overflow-hidden border border-[#e9eff2] bg-[#eef3f6]"
                    captionClassName="px-4 py-2.5 bg-[#f7f9fa] border-t border-[#e9eff2] text-xs font-medium text-[#57626c]"
                  />
                  <div>
                    <p className="text-xs font-mono uppercase tracking-wider text-[#57626c]">
                      United Kingdom Business Address
                    </p>
                    <address className="not-italic mt-2 flex items-start gap-2.5 text-sm text-[#2e2e2e] leading-relaxed">
                      <MapPin
                        className="h-4 w-4 text-[#00749c] shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <span>
                        Robert Denholm House,
                        <br />
                        Bletchingley Road,
                        <br />
                        Nutfield RH1 4HW,
                        <br />
                        United Kingdom
                      </span>
                    </address>
                  </div>
                </div>

                <div className="pt-4 border-t border-[#e9eff2] flex items-start gap-2.5 text-xs text-[#57626c] leading-relaxed">
                  <ShieldCheck
                    className="h-4 w-4 text-[#00749c] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>
                    Email-first workflow only—no unverified phone lines, bots, or web-form black boxes.
                  </span>
                </div>
              </div>
            </SpotlightCard>

            {/* Interactive Email Brief Configurator (Zero Forms — Client-side Mailto & Copy Composer) */}
            <SpotlightCard className="wpc-studio-card rounded-2xl border border-[#dde6eb] bg-white p-6 sm:p-7 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-[#003b4f]">
                  <FileText className="h-4 w-4 text-[#00749c] shrink-0" aria-hidden="true" />
                  <h3 className="text-base font-semibold">Interactive Email Brief Composer</h3>
                </div>
                <AnimatedCopyButton
                  textToCopy={dynamicBrief}
                  label="Copy Brief"
                  copiedLabel="Brief Copied"
                  manualLabel="Brief Selected — Press Ctrl+C"
                  variant="subtle"
                  size="sm"
                  fallbackRef={templateRef}
                />
              </div>

              <p className="text-xs text-[#57626c] leading-relaxed">
                Select your scope to pre-fill an email or copy a clean brief.
              </p>

              <div className="space-y-4">
                <div>
                  <p className="text-[11px] font-mono font-semibold uppercase tracking-wider text-[#00749c] mb-2">
                    1. Service Focus
                  </p>
                  <div className="flex flex-wrap gap-1.5" role="group" aria-label="Select service focus">
                    {BRIEF_TRACK_OPTIONS.map((opt) => {
                      const active = selectedTrack === opt;
                      return (
                        <button
                          key={opt}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setSelectedTrack(opt)}
                          className={`min-h-[44px] sm:min-h-[36px] rounded-xl px-3 py-1 text-xs font-medium border transition-[background-color,border-color,color,box-shadow] duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] ${
                            active
                              ? 'bg-[#003b4f] border-[#003b4f] text-white shadow-xs'
                              : 'bg-[#f7f9fa] border-[#dde6eb] text-[#003b4f] hover:border-[#00749c] hover:bg-white'
                          }`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <p className="text-[11px] font-mono font-semibold uppercase tracking-wider text-[#00749c] mb-2">
                    2. Platform Stack
                  </p>
                  <div className="flex flex-wrap gap-1.5" role="group" aria-label="Select platform stack">
                    {BRIEF_PLATFORM_OPTIONS.map((opt) => {
                      const active = selectedPlatform === opt;
                      return (
                        <button
                          key={opt}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setSelectedPlatform(opt)}
                          className={`min-h-[44px] sm:min-h-[36px] rounded-xl px-3 py-1 text-xs font-medium border transition-[background-color,border-color,color,box-shadow] duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] ${
                            active
                              ? 'bg-[#00749c] border-[#00749c] text-white shadow-xs'
                              : 'bg-[#f7f9fa] border-[#dde6eb] text-[#003b4f] hover:border-[#00749c] hover:bg-white'
                          }`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <p className="text-[11px] font-mono font-semibold uppercase tracking-wider text-[#00749c] mb-2">
                    3. Priority &amp; Timing
                  </p>
                  <div className="flex flex-wrap gap-1.5" role="group" aria-label="Select priority or timeline">
                    {BRIEF_URGENCY_OPTIONS.map((opt) => {
                      const active = selectedUrgency === opt;
                      return (
                        <button
                          key={opt}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setSelectedUrgency(opt)}
                          className={`min-h-[44px] sm:min-h-[36px] rounded-xl px-3 py-1 text-xs font-medium border transition-[background-color,border-color,color,box-shadow] duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] ${
                            active
                              ? 'bg-[#003b4f] border-[#003b4f] text-white shadow-xs'
                              : 'bg-[#f7f9fa] border-[#dde6eb] text-[#003b4f] hover:border-[#00749c] hover:bg-white'
                          }`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="wpc-brief-domain"
                    className="block text-[11px] font-mono font-semibold uppercase tracking-wider text-[#00749c] mb-1.5"
                  >
                    4. Website Domain (Optional)
                  </label>
                  <input
                    id="wpc-brief-domain"
                    type="text"
                    maxLength={120}
                    value={siteUrlInput}
                    onChange={(e) => setSiteUrlInput(e.target.value)}
                    placeholder="e.g. yourbusiness.co.uk"
                    className="w-full min-h-[44px] sm:min-h-[40px] rounded-xl border border-[#dde6eb] bg-[#f7f9fa] px-3.5 py-2 text-xs font-mono text-[#003b4f] placeholder:text-[#57626c] focus:bg-white focus:border-[#00749c] focus:outline-none focus:ring-2 focus:ring-[#00749c]/25 transition-colors"
                  />
                </div>
              </div>

              <pre
                ref={templateRef}
                className="rounded-xl bg-[#f7f9fa] border border-[#e9eff2] p-4 text-xs font-mono text-[#2e2e2e] whitespace-pre-wrap leading-relaxed overflow-x-auto"
              >
                {dynamicBrief}
              </pre>

              <Button
                href={dynamicMailtoHref}
                variant="primary"
                size="md"
                className="group w-full justify-between pr-3 pl-5"
              >
                <span className="inline-flex items-center gap-2">
                  <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Open Pre-Filled Email in Client</span>
                </span>
                <span
                  aria-hidden="true"
                  className="h-7 w-7 rounded-full bg-white text-[#003b4f] inline-flex items-center justify-center transition-transform duration-200 group-hover:translate-x-0.5"
                >
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </Button>
            </SpotlightCard>
          </Reveal>

          {/* What to Send by Topic */}
          <div className="lg:col-span-7 space-y-6">
            <div>
              <div className="inline-flex items-center gap-3">
                <span aria-hidden="true" className="h-px w-6 bg-[#b9ccd6]" />
                <p className="text-xs font-mono font-semibold uppercase tracking-[0.12em] text-[#00749c]">
                  Enquiry Guidance by Service Track
                </p>
              </div>
              <h2 className="text-2xl sm:text-3xl lg:text-[2.15rem] font-semibold tracking-[-0.025em] text-[#003b4f] mt-3 leading-[1.15] text-balance">
                Helpful details to include when emailing our team.
              </h2>
              <p className="text-sm sm:text-base text-[#2e2e2e] mt-2 leading-relaxed">
                Pick the closest topic below to pre-fill your email, or write to {contactEmail}.
              </p>
            </div>

            <FadeInUpOnScroll className="space-y-5">
              {CONTACT_PAGE_DATA.enquiryGuides.map((guide, idx) => (
                <StaggerItem key={guide.index} index={idx}>
                  <SpotlightCard
                    as="article"
                    className="wpc-studio-card rounded-2xl border border-[#dde6eb] bg-white hover:border-[#00749c] p-6 sm:p-7"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                      <div>
                        <p className="text-xs font-mono font-semibold text-[#00749c] tabular-nums">
                          {guide.index}
                        </p>
                        <h3 className="text-lg font-semibold text-[#003b4f] mt-1">
                          {guide.title}
                        </h3>
                        <p className="text-sm text-[#2e2e2e] mt-2 leading-relaxed">
                          {guide.description}
                        </p>
                      </div>

                      <Button
                        href={`mailto:${contactEmail}?subject=${encodeURIComponent(
                          guide.mailtoSubject
                        )}`}
                        aria-label={`Compose Email — ${guide.title}`}
                        variant="secondary"
                        size="sm"
                        className="shrink-0"
                      >
                        <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>Compose Email</span>
                      </Button>
                    </div>

                    <ul className="mt-5 pt-4 border-t border-[#e9eff2] space-y-2">
                      {guide.suggestedPoints.map((pt) => (
                        <li
                          key={pt}
                          className="flex items-start gap-2.5 text-sm text-[#2e2e2e]"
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
                </StaggerItem>
              ))}
            </FadeInUpOnScroll>
          </div>
        </div>
      </section>

      {/* Enquiry Process (Architectural Dark Studio Cards + Connecting Rail) */}
      <section className="py-18 lg:py-24 bg-[#003b4f] bg-deep-teal-grid text-white border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <SectionHeading
            align="center"
            eyebrow="How We Respond"
            title="Transparent written scoping from first email to staging plan."
            description="No sales calls or inflated claims—just written technical feedback."
            tone="dark"
          />

          <FadeInUpOnScroll className="mt-12 relative">
            <div aria-hidden="true" className="hidden lg:block relative mb-6 px-7">
              <div className="relative h-[2px] bg-white/10 overflow-hidden rounded-full">
                <div className="wpc-process-line h-full w-full bg-white/25" />
                <div
                  className="wpc-process-progress absolute inset-y-0 left-0 w-full bg-gradient-to-r from-[#00b2d4] via-[#4de1fa] to-[#00b2d4]"
                  style={{
                    transform: `scaleX(${(activeStage + 1) / Math.max(1, CONTACT_PAGE_DATA.processSteps.length)})`,
                  }}
                />
              </div>
              <div className="grid grid-cols-3 gap-6 -mt-[6px]">
                {CONTACT_PAGE_DATA.processSteps.map((step, idx) => {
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

            <ol className="grid grid-cols-1 md:grid-cols-3 gap-5 lg:gap-6">
              {CONTACT_PAGE_DATA.processSteps.map((step, idx) => {
                const isSelected = activeStage === idx;
                return (
                  <SpotlightCard
                    as="li"
                    tone="dark"
                    key={step.step}
                    onMouseEnter={() => setActiveStage(idx)}
                    style={{ '--wpc-stagger-index': idx } as CSSProperties}
                    className={`wpc-stagger-child group relative overflow-hidden rounded-2xl border transition-[border-color,background-color,box-shadow,transform] duration-200 flex min-h-[210px] ${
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
                        <h3 className="text-xl font-semibold text-white leading-snug">
                          {step.title}
                        </h3>
                        <p className="text-sm text-white/85 mt-3 leading-relaxed">
                          {step.summary}
                        </p>
                      </div>
                      <div className="w-full pt-6 mt-6 border-t border-white/10 flex items-end justify-between">
                        <span className="text-[11px] font-mono uppercase tracking-wider text-white/85">
                          Step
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

      {/* Contact FAQs */}
      <section className="py-18 lg:py-24 bg-white border-b border-[#dde6eb]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          <div className="lg:col-span-4 lg:sticky lg:top-24">
            <SectionHeading
              eyebrow="Contact FAQ"
              title="Practical questions before reaching out."
              description="Clarity on our email-only workflow, scoping process, and UK service footprint."
            />
          </div>

          <FadeInUpOnScroll className="lg:col-span-8">
            <FaqAccordion items={CONTACT_PAGE_DATA.faqs} />
          </FadeInUpOnScroll>
        </div>
      </section>

      {/* Explore Core Services */}
      <section className="py-18 lg:py-24 bg-[#f7f9fa]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <SectionHeading
            eyebrow="Explore Service Details"
            title="Inspect technical capabilities before sending your brief"
            actions={
              <Button
                href="/#services-overview"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigateHome('#services-overview');
                }}
                variant="secondary"
                size="sm"
              >
                All Homepage Services
              </Button>
            }
          />

          <FadeInUpOnScroll className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
            {CONTACT_PAGE_DATA.relatedLinks.map((item, idx) => (
              <StaggerItem key={item.title} index={idx} className="flex">
                <SpotlightCard
                  as="a"
                  href={item.href}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigatePath(item.href);
                  }}
                  className="group wpc-studio-card w-full rounded-2xl border border-[#dde6eb] bg-white hover:border-[#00749c] p-6 sm:p-7 flex flex-col justify-between focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]"
                >
                  <div>
                    <p className="text-xs font-mono font-semibold text-[#00749c] uppercase tracking-wider">
                      {item.eyebrow}
                    </p>
                    <h3 className="text-lg font-semibold text-[#003b4f] mt-2 group-hover:text-[#00749c] transition-colors leading-snug">
                      {item.title}
                    </h3>
                    <p className="text-sm text-[#2e2e2e] mt-2.5 leading-relaxed">
                      {item.description}
                    </p>
                  </div>

                  <span className="mt-5 pt-4 border-t border-[#e9eff2] inline-flex items-center justify-between gap-2 min-h-[44px] text-xs font-semibold text-[#00749c]">
                    <span>{item.ctaLabel}</span>
                    <span
                      aria-hidden="true"
                      className="h-6 w-6 rounded-full bg-[#f7f9fa] border border-[#dde6eb] inline-flex items-center justify-center shrink-0 transition-[background-color,border-color,color,transform] duration-200 group-hover:bg-[#00749c] group-hover:border-[#00749c] group-hover:text-white group-hover:translate-x-0.5"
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
    </article>
  );
}
