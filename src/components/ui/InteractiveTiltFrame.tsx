import {
  useRef,
  type HTMLAttributes,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';

interface InteractiveTiltFrameProps extends HTMLAttributes<HTMLDivElement> {
  as?: 'div' | 'figure';
  maxTiltDeg?: number;
  children: ReactNode;
}

/**
 * Lightswind-inspired 3D perspective tilt & specular glare frame.
 * Writes CSS custom properties directly on the DOM node so pointer tracking causes zero React re-renders.
 */
export function InteractiveTiltFrame({
  as = 'div',
  maxTiltDeg = 2.6,
  className = '',
  onPointerMove,
  onPointerLeave,
  children,
  ...rest
}: InteractiveTiltFrameProps) {
  const frameRef = useRef<HTMLDivElement>(null);

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const el = frameRef.current;
    if (
      el &&
      e.pointerType !== 'touch' &&
      !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const px = (e.clientX - rect.left) / rect.width;
        const py = (e.clientY - rect.top) / rect.height;
        const rx = (0.5 - py) * (maxTiltDeg * 2);
        const ry = (px - 0.5) * (maxTiltDeg * 2);
        el.style.setProperty('--tilt-rx', `${rx.toFixed(2)}deg`);
        el.style.setProperty('--tilt-ry', `${ry.toFixed(2)}deg`);
        el.style.setProperty('--tilt-gx', `${Math.round(px * 100)}%`);
        el.style.setProperty('--tilt-gy', `${Math.round(py * 100)}%`);
      }
    }
    onPointerMove?.(e);
  };

  const handlePointerLeave = (e: ReactPointerEvent<HTMLDivElement>) => {
    const el = frameRef.current;
    if (el) {
      el.style.setProperty('--tilt-rx', '0deg');
      el.style.setProperty('--tilt-ry', '0deg');
    }
    onPointerLeave?.(e);
  };

  const Tag = as as 'div';

  return (
    <Tag
      ref={frameRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`wpc-tilt-frame ${className}`}
      {...rest}
    >
      <span aria-hidden="true" className="wpc-tilt-glare" />
      {children}
    </Tag>
  );
}
