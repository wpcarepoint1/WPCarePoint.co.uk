import type { AnchorHTMLAttributes, ButtonHTMLAttributes, MouseEvent as ReactMouseEvent, ReactNode } from 'react';

type ButtonVariant = 'primary' | 'secondary' | 'onDark' | 'ghostOnDark';
type ButtonSize = 'sm' | 'md' | 'lg';

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'wpc-btn-shine wpc-btn-magnetic bg-[#00749c] text-white border border-transparent hover:bg-[#00b2d4] hover:text-[#003b4f] shadow-[0_8px_20px_-10px_rgba(0,116,156,0.55)] hover:shadow-[0_14px_28px_-12px_rgba(0,178,212,0.55)] hover:-translate-y-0.5 focus-visible:ring-[#00749c] focus-visible:ring-offset-white',
  secondary:
    'bg-white text-[#003b4f] border border-[#b9ccd6] hover:border-[#00749c] hover:bg-[#f7f9fa] hover:-translate-y-0.5 shadow-[0_4px_12px_-10px_rgba(0,59,79,0.2)] hover:shadow-[0_10px_22px_-14px_rgba(0,59,79,0.25)] focus-visible:ring-[#00749c] focus-visible:ring-offset-white',
  onDark:
    'wpc-btn-shine wpc-btn-magnetic bg-[#00749c] text-white border border-transparent hover:bg-[#00b2d4] hover:text-[#003b4f] shadow-[0_8px_20px_-10px_rgba(0,0,0,0.35)] hover:shadow-[0_14px_28px_-12px_rgba(0,178,212,0.45)] hover:-translate-y-0.5 focus-visible:ring-[#00b2d4] focus-visible:ring-offset-[#003b4f]',
  ghostOnDark:
    'bg-white/[0.04] text-white border border-white/25 hover:border-[#00b2d4] hover:bg-white/10 hover:-translate-y-0.5 focus-visible:ring-[#00b2d4] focus-visible:ring-offset-[#003b4f]',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'min-h-[44px] px-4.5 py-2 text-xs font-semibold rounded-full',
  md: 'min-h-[44px] px-5.5 py-2.5 text-sm font-semibold rounded-full',
  lg: 'min-h-[50px] px-7 py-3 text-sm font-semibold rounded-full',
};

const BASE_CLASSES =
  'inline-flex items-center justify-center gap-2.5 max-w-full text-center whitespace-normal sm:whitespace-nowrap sm:shrink-0 transition-[background-color,color,border-color,box-shadow,transform] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] active:translate-y-0 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 cursor-pointer';

type ButtonAsButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  href?: never;
  variant?: ButtonVariant;
  size?: ButtonSize;
  children: ReactNode;
};

type ButtonAsAnchorProps = AnchorHTMLAttributes<HTMLAnchorElement> & {
  href: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  children: ReactNode;
};

export type ButtonProps = ButtonAsButtonProps | ButtonAsAnchorProps;

function handleMagneticMove<T extends HTMLElement>(event: ReactMouseEvent<T>) {
  if (
    typeof window === 'undefined' ||
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ||
    !window.matchMedia?.('(hover: hover) and (pointer: fine)').matches
  ) {
    return;
  }
  const el = event.currentTarget;
  const rect = el.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  const relX = (event.clientX - rect.left) / rect.width - 0.5;
  const relY = (event.clientY - rect.top) / rect.height - 0.5;
  el.style.setProperty('--btn-mx', `${(relX * 4).toFixed(2)}px`);
  el.style.setProperty('--btn-my', `${(relY * 3).toFixed(2)}px`);
}

function resetMagneticMove<T extends HTMLElement>(event: ReactMouseEvent<T>) {
  const el = event.currentTarget;
  el.style.setProperty('--btn-mx', '0px');
  el.style.setProperty('--btn-my', '0px');
}

export function Button(props: ButtonProps) {
  const {
    variant = 'primary',
    size = 'md',
    className = '',
    children,
    ...rest
  } = props;

  const classes = `${BASE_CLASSES} ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`.trim();
  const isMagnetic = variant === 'primary' || variant === 'onDark';

  if ('href' in props && props.href !== undefined) {
    const { onMouseMove, onMouseLeave, ...anchorProps } = rest as AnchorHTMLAttributes<HTMLAnchorElement>;
    return (
      <a
        href={props.href}
        className={classes}
        onMouseMove={(e) => {
          if (isMagnetic) handleMagneticMove(e);
          onMouseMove?.(e);
        }}
        onMouseLeave={(e) => {
          if (isMagnetic) resetMagneticMove(e);
          onMouseLeave?.(e);
        }}
        {...anchorProps}
      >
        {children}
      </a>
    );
  }

  const { onMouseMove, onMouseLeave, type, ...buttonProps } = rest as ButtonHTMLAttributes<HTMLButtonElement>;
  return (
    <button
      type={type || 'button'}
      className={classes}
      onMouseMove={(e) => {
        if (isMagnetic) handleMagneticMove(e);
        onMouseMove?.(e);
      }}
      onMouseLeave={(e) => {
        if (isMagnetic) resetMagneticMove(e);
        onMouseLeave?.(e);
      }}
      {...buttonProps}
    >
      {children}
    </button>
  );
}
