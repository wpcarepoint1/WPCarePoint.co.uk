interface HeroSkeletonProps {
  variant?: 'split' | 'centered';
}

/**
 * Optional lightweight hero skeleton reserving explicit layout dimensions
 * (including 16:10 / 21:9 media aspect ratio) only when hero media or route
 * content is genuinely loading. Decorative placeholders are hidden from AT.
 */
export function HeroSkeleton({ variant = 'split' }: HeroSkeletonProps) {
  if (variant === 'centered') {
    return (
      <section
        aria-hidden="true"
        className="bg-gradient-to-b from-[#f7f9fa] via-[#f7f9fa] to-white border-b border-[#dde6eb]"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 pb-14 sm:pt-10 sm:pb-16 lg:pt-12 lg:pb-20">
          <div className="max-w-3xl mx-auto flex flex-col items-center gap-4">
            <span className="wpc-skeleton h-4 w-44 rounded-md" />
            <span className="wpc-skeleton h-12 sm:h-14 w-full max-w-2xl rounded-xl" />
            <span className="wpc-skeleton h-5 w-4/5 max-w-xl rounded-md" />
            <div className="mt-3 flex flex-wrap justify-center gap-3">
              <span className="wpc-skeleton h-12 w-48 rounded-full" />
              <span className="wpc-skeleton h-12 w-44 rounded-full" />
            </div>
          </div>
          <div className="mt-10 max-w-5xl mx-auto rounded-3xl overflow-hidden border border-[#dde6eb] bg-[#eef3f6]">
            <div className="wpc-skeleton aspect-[16/9] sm:aspect-[21/9] w-full" />
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-hidden="true"
      className="bg-gradient-to-b from-[#f7f9fa] via-[#f7f9fa] to-white border-b border-[#dde6eb]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 pb-14 sm:pt-10 sm:pb-16 lg:pt-12 lg:pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-6 space-y-4">
            <span className="wpc-skeleton block h-4 w-40 rounded-md" />
            <span className="wpc-skeleton block h-11 sm:h-14 w-full rounded-xl" />
            <span className="wpc-skeleton block h-11 sm:h-14 w-4/5 rounded-xl" />
            <span className="wpc-skeleton block h-5 w-full max-w-lg rounded-md mt-2" />
            <span className="wpc-skeleton block h-5 w-3/4 max-w-md rounded-md" />
            <div className="pt-4 flex flex-wrap gap-3">
              <span className="wpc-skeleton h-12 w-48 rounded-full" />
              <span className="wpc-skeleton h-12 w-44 rounded-full" />
            </div>
          </div>
          <div className="lg:col-span-6">
            <div className="rounded-3xl overflow-hidden border border-[#dde6eb] bg-[#eef3f6]">
              <div className="wpc-skeleton aspect-[16/10] w-full" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
