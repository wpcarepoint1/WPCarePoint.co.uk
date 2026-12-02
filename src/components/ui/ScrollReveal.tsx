import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import {
  ensureMotionReadyClass,
  isWithinActiveHash,
  registerRevealTarget,
} from '../MotionPrimitives';

export interface ScrollRevealProps {
  children: ReactNode;
  enableBlur?: boolean;
  baseOpacity?: number;
  baseRotation?: number;
  blurStrength?: number;
  delay?: number;
  className?: string;
}

/**
 * Selective pure-CSS + shared IntersectionObserver ScrollReveal container.
 * Uses restrained opacity, rotation, and optional subtle blur with zero Framer Motion runtime,
 * JS-disabled readability preservation, hash/direct-load visibility, and reduced-motion bypass.
 */
export function ScrollReveal({
  children,
  enableBlur = false,
  baseOpacity = 0.22,
  baseRotation = 1.2,
  blurStrength = 2,
  delay = 0,
  className = '',
}: ScrollRevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ||
      typeof IntersectionObserver === 'undefined'
    ) {
      setVisible(true);
      return;
    }

    ensureMotionReadyClass();

    const el = ref.current;
    if (!el) {
      setVisible(true);
      return;
    }

    if (el.getBoundingClientRect().top <= window.innerHeight + 80 || isWithinActiveHash(el)) {
      setVisible(true);
      return;
    }

    let settled = false;
    const reveal = () => {
      if (settled) return;
      settled = true;
      setVisible(true);
    };

    const unregister = registerRevealTarget(el, reveal);
    const safetyTimer = window.setTimeout(() => {
      unregister();
      reveal();
    }, 1100);

    return () => {
      window.clearTimeout(safetyTimer);
      unregister();
    };
  }, []);

  const clampedOpacity = Math.min(0.85, Math.max(0.15, baseOpacity));
  const clampedRotate = Math.min(2.5, Math.max(-2.5, baseRotation));
  const clampedBlur = enableBlur ? Math.min(3, Math.max(0, blurStrength)) : 0;

  const style = {
    '--wpc-sr-opacity': String(clampedOpacity),
    '--wpc-sr-rotate': `${clampedRotate}deg`,
    '--wpc-sr-blur': `${clampedBlur}px`,
    ...(delay > 0 && visible ? { transitionDelay: `${Math.round(delay * 1000)}ms` } : {}),
  } as CSSProperties;

  return (
    <div
      ref={ref}
      data-visible={visible ? 'true' : 'false'}
      data-blur={enableBlur ? 'true' : 'false'}
      style={style}
      className={`wpc-scroll-reveal ${className}`.trim()}
    >
      {children}
    </div>
  );
}
