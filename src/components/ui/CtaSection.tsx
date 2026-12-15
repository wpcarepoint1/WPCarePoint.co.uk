import { useRef, type MouseEvent as ReactMouseEvent } from 'react';
import { ArrowRight, Mail, MapPin } from 'lucide-react';
import { useSiteContent } from '../../context/SiteContentContext';
import { BRAND_INFO } from '../../data/homepageData';
import { prefetchRoute } from '../../routeLoader';
import { FadeInUpOnScroll, StaggerItem } from '../MotionPrimitives';
import { AnimatedCopyButton } from './AnimatedCopyButton';
import { BorderBeam } from './BorderBeam';
import { Button } from './Button';
import { SpotlightCard } from './SpotlightCard';

interface CtaSectionProps {
  id?: string;
  eyebrow?: string;
  headline?: string;
  description?: string;
  mailtoSubject?: string;
  primaryButtonLabel?: string;
  contactRouteHref?: string;
  contactRouteLabel?: string;
  onNavigatePath?: (path: string) => void;
}

export function CtaSection({
  id = 'contact',
  eyebrow = 'Book a Consultation',
  headline = 'Start a scoping enquiry directly by email.',
  description = 'Send your website URL, objectives, or technical issue to contact@wpcarepoint.co.uk for a clear written reply.',
  mailtoSubject = 'WPCarePoint Consultation & Project Scoping',
  primaryButtonLabel,
  contactRouteHref,
  contactRouteLabel,
  onNavigatePath,
}: CtaSectionProps) {
  const { brand } = useSiteContent();
  const emailLinkRef = useRef<HTMLAnchorElement>(null);
  const contactEmail = brand.email || BRAND_INFO.email;
  const resolvedPrimaryButtonLabel = primaryButtonLabel || `Email ${contactEmail}`;

  return (
    <section
      id={id}
      className="relative overflow-hidden scroll-mt-24 py-20 lg:py-24 bg-[#003b4f] bg-deep-teal-grid text-white border-t border-white/10"
    >
      {/* Subtle decorative radial ambient glow (desktop-only, disabled under prefers-reduced-motion) */}
      <div
        aria-hidden="true"
        className="wpc-cta-ambient pointer-events-none hidden md:block absolute -top-24 right-[-6rem] h-80 w-80 rounded-full bg-[radial-gradient(circle,rgba(0,178,212,0.18)_0%,rgba(0,178,212,0)_70%)]"
      />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6">
        <FadeInUpOnScroll className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <StaggerItem index={0} className="lg:col-span-7 space-y-5">
            <div className="inline-flex items-center gap-3">
              <span aria-hidden="true" className="wpc-rule-draw h-px w-6 bg-white/25" />
              <p className="text-xs font-mono font-semibold tracking-[0.12em] uppercase text-[#5ce1f7]">
                {eyebrow}
              </p>
            </div>
            <h2 className="text-3xl sm:text-4xl lg:text-[2.65rem] font-semibold tracking-[-0.03em] leading-[1.1] text-white text-balance">
              {headline}
            </h2>
            <p className="text-base sm:text-[17px] text-white/85 leading-relaxed max-w-2xl">
              {description}
            </p>

            <div className="pt-4 flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3.5 sm:gap-4">
              {contactRouteHref && contactRouteLabel && (
                <Button
                  href={contactRouteHref}
                  onMouseEnter={() => prefetchRoute(contactRouteHref)}
                  onFocus={() => prefetchRoute(contactRouteHref)}
                  onClick={(e: ReactMouseEvent<HTMLAnchorElement>) => {
                    if (onNavigatePath) {
                      e.preventDefault();
                      onNavigatePath(contactRouteHref);
                    }
                  }}
                  variant="onDark"
                  size="lg"
                  className="group"
                >
                  <span>{contactRouteLabel}</span>
                  <ArrowRight
                    className="h-4 w-4 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5 group-focus-visible:translate-x-0.5"
                    aria-hidden="true"
                  />
                </Button>
              )}

              <Button
                href={`mailto:${contactEmail}?subject=${encodeURIComponent(
                  mailtoSubject
                )}`}
                variant={contactRouteHref ? 'ghostOnDark' : 'onDark'}
                size="lg"
                className="group"
              >
                <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{resolvedPrimaryButtonLabel}</span>
                {!contactRouteHref && (
                  <ArrowRight
                    className="h-4 w-4 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5 group-focus-visible:translate-x-0.5"
                    aria-hidden="true"
                  />
                )}
              </Button>

              <AnimatedCopyButton
                textToCopy={contactEmail}
                label="Copy Email Address"
                copiedLabel="Email Address Copied"
                manualLabel="Email Selected — Press Ctrl+C"
                variant="ghostOnDark"
                size="lg"
                fallbackRef={emailLinkRef}
              />
            </div>
          </StaggerItem>

          <StaggerItem index={1} className="lg:col-span-5">
            <SpotlightCard
              as="aside"
              tone="dark"
              className="rounded-2xl border border-white/15 bg-white/[0.05] hover:bg-white/[0.08] hover:border-[#00b2d4]/45 hover:-translate-y-0.5 transition-all duration-200 backdrop-blur-md p-5 sm:p-8 space-y-6 shadow-[0_24px_48px_-28px_rgba(0,0,0,0.45)]"
            >
              <BorderBeam tone="dark" durationSec={8} />
              <div>
                <p className="text-xs font-mono uppercase tracking-[0.12em] text-[#5ce1f7]">
                  Official Contact Channel
                </p>
                <a
                  ref={emailLinkRef}
                  href={`mailto:${contactEmail}`}
                  className="wpc-footer-link mt-2 inline-flex min-h-[44px] items-center gap-2.5 text-base sm:text-xl font-semibold text-white hover:text-[#5ce1f7] transition-colors break-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5ce1f7] rounded-md"
                >
                  <Mail className="h-4 w-4 shrink-0 text-[#5ce1f7]" aria-hidden="true" />
                  <span>{contactEmail}</span>
                </a>
                <p className="text-xs sm:text-sm text-white/85 mt-1.5 leading-relaxed">
                  {brand.channelNote || BRAND_INFO.channelNote}
                </p>
              </div>

              <div className="pt-6 border-t border-white/15">
                <p className="text-xs font-mono uppercase tracking-[0.12em] text-[#5ce1f7]">
                  United Kingdom Address
                </p>
                <p className="mt-2 text-sm text-white/90 leading-relaxed flex items-start gap-2.5">
                  <MapPin
                    className="h-4 w-4 shrink-0 text-[#5ce1f7] mt-0.5"
                    aria-hidden="true"
                  />
                  <span>{brand.address || BRAND_INFO.address}</span>
                </p>
              </div>
            </SpotlightCard>
          </StaggerItem>
        </FadeInUpOnScroll>
      </div>
    </section>
  );
}
