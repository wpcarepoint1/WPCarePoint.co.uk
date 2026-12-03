import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';

let motionClassApplied = false;

export function ensureMotionReadyClass() {
  if (!motionClassApplied && typeof document !== 'undefined') {
    document.documentElement.classList.add('wpc-motion-ready');
    motionClassApplied = true;
  }
}

export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReduced(mq.matches);
    sync();
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', sync);
      return () => mq.removeEventListener('change', sync);
    }
    mq.addListener(sync);
    return () => mq.removeListener(sync);
  }, []);

  return reduced;
}

export function useScrolled(threshold = 24): boolean {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    let rafId = 0;

    const update = () => {
      rafId = 0;
      const next = window.scrollY > threshold;
      setScrolled((prev) => (prev === next ? prev : next));
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(update);
      }
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
    };
  }, [threshold]);

  return scrolled;
}

export function ScrollProgressBar() {
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    ensureMotionReadyClass();

    let rafId = 0;
    let cachedMaxScroll = Math.max(
      0,
      document.documentElement.scrollHeight - window.innerHeight
    );

    const drawProgress = () => {
      rafId = 0;
      const el = barRef.current;
      if (!el) return;
      const ratio =
        cachedMaxScroll > 0
          ? Math.min(1, Math.max(0, window.scrollY / cachedMaxScroll))
          : 0;
      el.style.transform = `scale3d(${ratio}, 1, 1)`;
    };

    const scheduleDraw = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(drawProgress);
      }
    };

    const syncMetricsAndDraw = () => {
      cachedMaxScroll = Math.max(
        0,
        document.documentElement.scrollHeight - window.innerHeight
      );
      scheduleDraw();
    };

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(syncMetricsAndDraw)
        : null;
    resizeObserver?.observe(document.documentElement);

    drawProgress();
    window.addEventListener('scroll', scheduleDraw, { passive: true });
    window.addEventListener('resize', syncMetricsAndDraw, { passive: true });

    return () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
      }
      resizeObserver?.disconnect();
      window.removeEventListener('scroll', scheduleDraw);
      window.removeEventListener('resize', syncMetricsAndDraw);
    };
  }, []);

  return (
    <div
      ref={barRef}
      aria-hidden="true"
      className="fixed top-0 left-0 right-0 z-50 h-[2px] bg-[var(--progress-bar)] origin-left pointer-events-none"
      style={{ transform: 'scale3d(0, 1, 1)' }}
    />
  );
}

// Single shared IntersectionObserver + passive scroll/hash fallback registry
// so pages with many sections avoid N independent observers and scroll listeners.
const pendingReveals = new Map<Element, () => void>();
let sharedObserver: IntersectionObserver | null = null;
let viewportListenersAttached = false;
let viewportCheckRaf = 0;

function detachViewportListenersIfEmpty() {
  if (pendingReveals.size > 0 || !viewportListenersAttached || typeof window === 'undefined') {
    return;
  }
  window.removeEventListener('scroll', scheduleViewportFlush);
  window.removeEventListener('hashchange', scheduleViewportFlush);
  viewportListenersAttached = false;
  if (viewportCheckRaf) {
    window.cancelAnimationFrame(viewportCheckRaf);
    viewportCheckRaf = 0;
  }
}

function checkPendingRevealsInViewport() {
  viewportCheckRaf = 0;
  if (typeof window === 'undefined' || pendingReveals.size === 0) return;
  const thresholdBottom = window.innerHeight + 80;
  for (const [el, trigger] of Array.from(pendingReveals.entries())) {
    if (el.getBoundingClientRect().top <= thresholdBottom) {
      pendingReveals.delete(el);
      sharedObserver?.unobserve(el);
      trigger();
    }
  }
  detachViewportListenersIfEmpty();
}

function scheduleViewportFlush() {
  if (!viewportCheckRaf && typeof window !== 'undefined') {
    viewportCheckRaf = window.requestAnimationFrame(checkPendingRevealsInViewport);
  }
}

export function registerRevealTarget(el: Element, trigger: () => void): () => void {
  if (!sharedObserver) {
    sharedObserver = new IntersectionObserver(
      (entries) => {
        const thresholdBottom = window.innerHeight + 80;
        for (const entry of entries) {
          if (entry.isIntersecting || entry.boundingClientRect.top <= thresholdBottom) {
            const cb = pendingReveals.get(entry.target);
            if (cb) {
              pendingReveals.delete(entry.target);
              sharedObserver?.unobserve(entry.target);
              cb();
            }
          }
        }
        detachViewportListenersIfEmpty();
      },
      { rootMargin: '120px 0px 80px 0px', threshold: 0 }
    );
  }

  pendingReveals.set(el, trigger);
  sharedObserver.observe(el);

  if (!viewportListenersAttached && typeof window !== 'undefined') {
    window.addEventListener('scroll', scheduleViewportFlush, { passive: true });
    window.addEventListener('hashchange', scheduleViewportFlush, { passive: true });
    viewportListenersAttached = true;
  }
  scheduleViewportFlush();

  return () => {
    if (pendingReveals.has(el)) {
      pendingReveals.delete(el);
      sharedObserver?.unobserve(el);
    }
    detachViewportListenersIfEmpty();
  };
}

export function useScrollSpy(sectionIds: readonly string[], offsetPx = 180): string {
  const [activeId, setActiveId] = useState<string>(sectionIds[0] ?? '');

  useEffect(() => {
    if (typeof window === 'undefined' || sectionIds.length === 0) return;

    let rafId = 0;

    const updateActive = () => {
      rafId = 0;
      let current = sectionIds[0] ?? '';
      for (const id of sectionIds) {
        const el = document.getElementById(id);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= offsetPx) {
          current = id;
        }
      }
      setActiveId((prev) => (prev === current ? prev : current));
    };

    const scheduleUpdate = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateActive);
      }
    };

    updateActive();
    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate, { passive: true });
    window.addEventListener('hashchange', scheduleUpdate, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', scheduleUpdate);
      window.removeEventListener('hashchange', scheduleUpdate);
    };
  }, [sectionIds, offsetPx]);

  return activeId;
}

export type RevealVariant = 'up' | 'left' | 'right' | 'scale';

export function isWithinActiveHash(el: Element): boolean {
  if (typeof window === 'undefined' || !window.location.hash) {
    return false;
  }
  const hashId = window.location.hash.replace(/^#/, '');
  if (!hashId) {
    return false;
  }
  const target = document.getElementById(hashId);
  if (!target) {
    return false;
  }
  return target === el || target.contains(el) || el.contains(target);
}

/**
 * Progressive scroll-triggered section reveal using a shared IntersectionObserver + CSS transitions.
 * Never blocks readability when JS is disabled, reduced-motion is set, or the page loads mid-scroll.
 */
export function FadeInUpOnScroll({
  children,
  delay = 0,
  variant = 'up',
  className = '',
}: {
  children: ReactNode;
  delay?: number;
  distance?: number;
  variant?: RevealVariant;
  className?: string;
}) {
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

  return (
    <div
      ref={ref}
      data-visible={visible ? 'true' : 'false'}
      data-variant={variant}
      style={
        delay > 0 && visible ? { transitionDelay: `${Math.round(delay * 1000)}ms` } : undefined
      }
      className={`wpc-reveal ${className}`.trim()}
    >
      {children}
    </div>
  );
}

export function Reveal({
  children,
  delay = 0,
  variant = 'up',
  className = '',
}: {
  children: ReactNode;
  delay?: number;
  y?: number;
  variant?: RevealVariant;
  className?: string;
}) {
  return (
    <FadeInUpOnScroll delay={delay} variant={variant} className={className}>
      {children}
    </FadeInUpOnScroll>
  );
}

export function StaggerItem({
  children,
  index = 0,
  className = '',
}: {
  children: ReactNode;
  index?: number;
  className?: string;
}) {
  const style = { '--wpc-stagger-index': index } as CSSProperties;
  return (
    <div style={style} className={`wpc-stagger-child ${className}`.trim()}>
      {children}
    </div>
  );
}
