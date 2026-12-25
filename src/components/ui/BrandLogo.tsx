export const BRAND_LOGO_SRC = '/assets/aistudio/WPCarePoint_logo_aa1597be.png';
export const BRAND_LOGO_ABSOLUTE_URL =
  'https://wpcarepoint.co.uk/assets/aistudio/WPCarePoint_logo_aa1597be.png';

export interface BrandLogoProps {
  size?: number;
  surface?: 'light' | 'dark';
  decorative?: boolean;
  alt?: string;
  className?: string;
  imgClassName?: string;
  loading?: 'eager' | 'lazy';
}

export function BrandLogo({
  size = 36,
  surface = 'light',
  decorative = true,
  alt = 'WPCarePoint logo',
  className = '',
  imgClassName = '',
  loading = 'eager',
}: BrandLogoProps) {
  const surfaceClasses =
    surface === 'dark'
      ? 'bg-white border border-white/25 rounded-xl p-1 shadow-[0_2px_8px_rgba(0,0,0,0.18)]'
      : 'rounded-xl';

  return (
    <span
      aria-hidden={decorative ? 'true' : undefined}
      style={{ width: size, height: size }}
      className={`inline-flex shrink-0 items-center justify-center overflow-hidden ${surfaceClasses} ${className}`.trim()}
    >
      <img
        src={BRAND_LOGO_SRC}
        alt={decorative ? '' : alt}
        width={size}
        height={size}
        loading={loading}
        decoding="async"
        className={`h-full w-full object-contain select-none ${imgClassName}`.trim()}
      />
    </span>
  );
}
