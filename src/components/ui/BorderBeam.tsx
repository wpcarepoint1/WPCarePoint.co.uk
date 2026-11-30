interface BorderBeamProps {
  tone?: 'light' | 'dark';
  durationSec?: number;
  className?: string;
}

/**
 * Lightswind-inspired animated border beam rendered purely with CSS mask compositing
 * and @property angle rotation (zero layout shift, compositor-safe, disabled on reduced motion).
 */
export function BorderBeam({
  tone = 'light',
  durationSec = 7,
  className = '',
}: BorderBeamProps) {
  return (
    <span
      aria-hidden="true"
      data-tone={tone}
      style={{ '--wpc-beam-duration': `${durationSec}s` } as React.CSSProperties}
      className={`wpc-border-beam pointer-events-none absolute inset-0 rounded-[inherit] ${className}`}
    />
  );
}
