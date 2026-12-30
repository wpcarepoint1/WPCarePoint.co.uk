import { BrandLogo } from './BrandLogo';

interface NavigationSkeletonProps {
  brandName?: string;
}

/**
 * Lightweight, CSS-only navigation loading shell matched to SiteHeader's exact
 * h-16 / max-w-7xl floating rail dimensions. Preserves the real brand identity
 * and marks only decorative placeholder bars as aria-hidden.
 */
export function NavigationSkeleton({ brandName = 'WPCarePoint' }: NavigationSkeletonProps) {
  return (
    <header
      className="sticky top-0 z-40 pt-2.5 sm:pt-3 px-3 sm:px-6 pointer-events-none"
      aria-label="Loading navigation"
    >
      <div className="pointer-events-auto max-w-7xl mx-auto rounded-2xl bg-white border border-[#dde6eb]/90 shadow-[0_12px_32px_-16px_rgba(0,59,79,0.16)]">
        <div className="px-3 sm:px-5 lg:px-4 xl:px-6 h-16 flex items-center justify-between gap-2 sm:gap-4 lg:gap-4 xl:gap-8">
          <a
            href="/"
            className="inline-flex items-center gap-2 sm:gap-2.5 whitespace-nowrap shrink-0 min-h-[44px] rounded-xl py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]"
          >
            <BrandLogo size={34} surface="light" className="shrink-0" />
            <span className="font-display text-base sm:text-[17px] font-semibold tracking-tight text-[#003b4f]">
              {brandName}
            </span>
          </a>

          <div aria-hidden="true" className="hidden lg:flex items-center gap-4 xl:gap-6">
            <span className="wpc-skeleton h-4 w-16 rounded-md" />
            <span className="wpc-skeleton h-4 w-20 rounded-md" />
            <span className="wpc-skeleton h-4 w-14 rounded-md" />
            <span className="wpc-skeleton h-4 w-12 rounded-md" />
            <span className="wpc-skeleton h-4 w-16 rounded-md" />
          </div>

          <div aria-hidden="true" className="flex items-center gap-2 sm:gap-3 shrink-0">
            <span className="wpc-skeleton hidden lg:inline-block h-10 w-44 rounded-full" />
            <span className="wpc-skeleton hidden sm:inline-block lg:hidden h-11 w-40 rounded-full" />
            <span className="wpc-skeleton lg:hidden h-11 w-11 rounded-xl" />
          </div>
        </div>
      </div>
    </header>
  );
}
