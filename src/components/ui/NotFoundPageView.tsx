import { ArrowRight, Compass, Home, Layers, Mail } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { BorderBeam } from './BorderBeam';
import { Button } from './Button';
import { SpotlightCard } from './SpotlightCard';

interface NotFoundPageViewProps {
  requestedPath: string;
  onNavigateHome: (hash?: string) => void;
  onNavigatePath: (path: string) => void;
}

export function NotFoundPageView({
  requestedPath,
  onNavigateHome,
  onNavigatePath,
}: NotFoundPageViewProps) {
  return (
    <section className="relative overflow-hidden py-20 lg:py-28 bg-gradient-to-b from-[#f7f9fa] to-white bg-architectural-grid border-b border-[#dde6eb]">
      <div
        aria-hidden="true"
        className="wpc-hero-glow pointer-events-none hidden lg:block absolute -top-24 right-12 h-80 w-80 rounded-full"
      />
      <div className="relative max-w-4xl mx-auto px-6">
        <SpotlightCard className="wpc-route-enter rounded-3xl border border-[#dde6eb] bg-white/95 backdrop-blur-sm p-8 sm:p-12 shadow-[0_18px_40px_-24px_rgba(0,59,79,0.16)]">
          <BorderBeam durationSec={9} />
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onNavigateHome();
              }}
              className="group inline-flex items-center gap-2.5 text-[#003b4f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] rounded-lg"
            >
              <BrandLogo
                size={36}
                surface="light"
                className="transition-transform duration-200 group-hover:scale-105"
              />
              <span className="font-display text-base font-semibold tracking-tight">
                WPCarePoint
              </span>
            </a>
            <div className="inline-flex items-center gap-2 text-xs font-mono font-semibold uppercase tracking-[0.12em] text-[#00749c]">
              <Compass className="h-4 w-4" aria-hidden="true" />
              <span>HTTP 404 · Page Not Found</span>
            </div>
          </div>

          <h1 className="wpc-hero-h1 font-display text-3xl sm:text-4xl lg:text-[2.65rem] font-semibold text-[#003b4f] tracking-[-0.03em] leading-[1.1]">
            The page you requested could not be found.
          </h1>

          <p className="mt-5 text-base sm:text-[17px] text-[#2e2e2e] leading-relaxed">
            The URL{' '}
            <code className="px-2 py-0.5 rounded-md bg-[#f7f9fa] border border-[#dde6eb] font-mono text-xs text-[#003b4f] break-all">
              {requestedPath}
            </code>{' '}
            is not an active page on WPCarePoint. It may have moved, been retired, or contain a typing mistake.
          </p>

          <div className="mt-8 flex flex-wrap gap-3.5">
            <Button
              variant="primary"
              size="lg"
              className="group"
              onClick={() => onNavigateHome()}
            >
              <Home className="h-4 w-4" aria-hidden="true" />
              <span>Return to Homepage</span>
            </Button>

            <Button
              variant="secondary"
              size="lg"
              onClick={() => onNavigatePath('/services/')}
            >
              <Layers className="h-4 w-4" aria-hidden="true" />
              <span>Browse All Services</span>
            </Button>

            <Button
              variant="secondary"
              size="lg"
              className="group"
              onClick={() => onNavigatePath('/contact/')}
            >
              <Mail className="h-4 w-4" aria-hidden="true" />
              <span>Contact WPCarePoint</span>
              <ArrowRight
                className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5 group-focus-visible:translate-x-0.5"
                aria-hidden="true"
              />
            </Button>
          </div>

          <div className="mt-10 pt-7 border-t border-[#e9eff2] grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
            <SpotlightCard
              as="a"
              href="/services/website-development/"
              onClick={(e) => {
                e.preventDefault();
                onNavigatePath('/services/website-development/');
              }}
              className="group wpc-studio-card p-4 rounded-xl border border-[#e9eff2] hover:border-[#00749c] text-[#003b4f] hover:text-[#00749c] font-semibold flex items-center justify-between gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]"
            >
              <span>Website Design &amp; Development</span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5" aria-hidden="true" />
            </SpotlightCard>
            <SpotlightCard
              as="a"
              href="/wordpress-speed-optimisation/"
              onClick={(e) => {
                e.preventDefault();
                onNavigatePath('/wordpress-speed-optimisation/');
              }}
              className="group wpc-studio-card p-4 rounded-xl border border-[#e9eff2] hover:border-[#00749c] text-[#003b4f] hover:text-[#00749c] font-semibold flex items-center justify-between gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]"
            >
              <span>WordPress Speed Optimisation</span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5" aria-hidden="true" />
            </SpotlightCard>
            <SpotlightCard
              as="a"
              href="/services/website-care-support/"
              onClick={(e) => {
                e.preventDefault();
                onNavigatePath('/services/website-care-support/');
              }}
              className="group wpc-studio-card p-4 rounded-xl border border-[#e9eff2] hover:border-[#00749c] text-[#003b4f] hover:text-[#00749c] font-semibold flex items-center justify-between gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]"
            >
              <span>Website Care &amp; Support</span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5" aria-hidden="true" />
            </SpotlightCard>
          </div>
        </SpotlightCard>
      </div>
    </section>
  );
}
