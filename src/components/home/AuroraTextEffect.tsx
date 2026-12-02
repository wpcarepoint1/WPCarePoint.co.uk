import type { CSSProperties } from 'react';

export interface AuroraTextColors {
  first?: string;
  second?: string;
  third?: string;
}

export interface AuroraTextEffectProps {
  text: string;
  className?: string;
  colors?: AuroraTextColors;
  blurAmount?: 'none' | 'sm' | 'md';
  durationSec?: number;
}

/**
 * Lightweight CSS-only Aurora text accent tuned to WPCarePoint brand contrast tokens
 * (#003b4f deep teal, #00749c primary, #005c7d ocean, #008eb3 teal cyan).
 * Renders real selectable inline text at opacity 1 with WCAG AA contrast on light surfaces
 * and falls back statically when prefers-reduced-motion: reduce is active.
 */
export function AuroraTextEffect({
  text,
  className = '',
  colors,
  blurAmount = 'sm',
  durationSec = 10,
}: AuroraTextEffectProps) {
  const blurClass =
    blurAmount === 'none'
      ? ''
      : blurAmount === 'md'
        ? 'blur-[12px]'
        : 'blur-[8px]';

  const style = {
    '--wpc-aurora-1': colors?.first ?? '#003b4f',
    '--wpc-aurora-2': colors?.second ?? '#00749c',
    '--wpc-aurora-3': colors?.third ?? '#008cb5',
    '--wpc-aurora-duration': `${durationSec}s`,
  } as CSSProperties;

  return (
    <span style={style} className={`wpc-aurora-wrap ${className}`.trim()}>
      {blurAmount !== 'none' && (
        <span
          aria-hidden="true"
          className={`wpc-aurora-glow pointer-events-none ${blurClass}`}
        />
      )}
      <span className="wpc-aurora-text">{text}</span>
    </span>
  );
}
