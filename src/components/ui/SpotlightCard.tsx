import { useRef, type HTMLAttributes, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';

type SpotlightTag = 'div' | 'article' | 'aside' | 'li' | 'a';

export interface SpotlightCardProps extends HTMLAttributes<HTMLElement> {
  as?: SpotlightTag;
  tone?: 'light' | 'dark';
  href?: string;
  target?: string;
  rel?: string;
  children: ReactNode;
}

/**
 * Lightswind-inspired interactive cursor spotlight surface.
 * Updates CSS custom properties directly on the DOM node to avoid React re-renders.
 */
export function SpotlightCard({
  as = 'div',
  tone = 'light',
  className = '',
  onPointerMove,
  children,
  ...rest
}: SpotlightCardProps) {
  const hostRef = useRef<HTMLElement>(null);

  const handlePointerMove = (e: ReactPointerEvent<HTMLElement>) => {
    const el = hostRef.current;
    if (el && e.pointerType !== 'touch') {
      const rect = el.getBoundingClientRect();
      el.style.setProperty('--spot-x', `${Math.round(e.clientX - rect.left)}px`);
      el.style.setProperty('--spot-y', `${Math.round(e.clientY - rect.top)}px`);
    }
    onPointerMove?.(e);
  };

  const Tag = as as 'div';

  return (
    <Tag
      ref={hostRef as React.RefObject<HTMLDivElement>}
      data-spotlight-tone={tone}
      onPointerMove={handlePointerMove}
      className={`wpc-spotlight-card ${className}`}
      {...rest}
    >
      {children}
    </Tag>
  );
}
