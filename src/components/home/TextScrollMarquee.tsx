import { Children, Fragment, type CSSProperties, type ReactNode } from 'react';

export interface TextScrollMarqueeProps {
  children?: ReactNode;
  items?: readonly string[];
  direction?: 'left' | 'right';
  durationSec?: number;
  className?: string;
  ariaLabel?: string;
  eyebrow?: string;
  staticSummary?: string;
}

/**
 * Selective single-band service marquee with seamless pure-CSS compositor transform loop,
 * accessible single-pass semantic list + sr-only fallback, hover/focus pause,
 * compact static mobile fallback (<768px), and full prefers-reduced-motion stop.
 */
export function TextScrollMarquee({
  children,
  items,
  direction = 'left',
  durationSec = 36,
  className = '',
  ariaLabel = 'Core WPCarePoint engineering capabilities',
  eyebrow = 'Service Disciplines',
  staticSummary,
}: TextScrollMarqueeProps) {
  const itemList = items && items.length > 0 ? [...items] : null;
  const childArray = !itemList ? Children.toArray(children) : null;

  const trackStyle = {
    '--wpc-marquee-duration': `${durationSec}s`,
    animationDirection: direction === 'right' ? 'reverse' : 'normal',
  } as CSSProperties;

  const renderTrackItems = (isClone: boolean) => {
    if (itemList) {
      return (
        <ul
          aria-hidden={isClone ? 'true' : undefined}
          className={
            isClone
              ? 'wpc-text-marquee-clone flex items-center shrink-0'
              : 'wpc-text-marquee-primary flex items-center'
          }
        >
          {itemList.map((label, idx) => {
            const isLast = idx === itemList.length - 1;
            return (
              <li
                key={isClone ? `clone-${idx}-${label}` : `item-${idx}-${label}`}
                className="inline-flex items-center whitespace-nowrap"
              >
                <span className="font-display font-semibold tracking-[-0.015em] text-white">
                  {label}
                </span>
                <span
                  aria-hidden="true"
                  className={`${
                    isLast ? 'wpc-text-marquee-last-dot ' : ''
                  }mx-3.5 md:mx-7 h-1.5 w-1.5 rounded-full bg-[#00b2d4] inline-block shrink-0`.trim()}
                />
              </li>
            );
          })}
        </ul>
      );
    }

    return (
      <div
        aria-hidden={isClone ? 'true' : undefined}
        className={
          isClone
            ? 'wpc-text-marquee-clone flex items-center shrink-0 gap-8 sm:gap-12 pr-8 sm:pr-12'
            : 'wpc-text-marquee-primary flex items-center shrink-0 gap-8 sm:gap-12 pr-8 sm:pr-12'
        }
      >
        {childArray?.map((child, idx) => (
          <Fragment key={isClone ? `clone-c-${idx}` : `item-c-${idx}`}>
            <span className="whitespace-nowrap">{child}</span>
          </Fragment>
        ))}
      </div>
    );
  };

  return (
    <section
      aria-label={ariaLabel}
      className={`wpc-text-marquee-band bg-[#003b4f] border-y border-[#00749c]/40 py-5 sm:py-6 overflow-hidden ${className}`.trim()}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 mb-3 flex items-center justify-between gap-4">
        <div className="inline-flex items-center gap-2.5">
          <span aria-hidden="true" className="h-px w-5 bg-[#00b2d4]/70" />
          <span className="text-[11px] font-mono font-semibold uppercase tracking-[0.14em] text-[#5ce1f7]">
            {eyebrow}
          </span>
        </div>
        <span className="text-[11px] font-mono text-white/85 hidden sm:inline">
          Hover or focus to pause
        </span>
      </div>

      {staticSummary && <p className="sr-only text-white">{staticSummary}</p>}

      <div className="max-w-[100vw] mx-auto">
        <div className="wpc-text-marquee-wrap px-4 sm:px-6 md:px-0">
          <div
            role="group"
            style={trackStyle}
            className="wpc-text-marquee-track text-lg sm:text-xl lg:text-2xl leading-snug"
            tabIndex={0}
            aria-label={
              staticSummary ||
              (itemList ? itemList.join(' · ') : 'WPCarePoint service disciplines')
            }
          >
            {renderTrackItems(false)}
            {renderTrackItems(true)}
          </div>
        </div>
      </div>
    </section>
  );
}
