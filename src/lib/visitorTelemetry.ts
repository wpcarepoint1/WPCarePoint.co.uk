import { useEffect, useRef } from 'react';
import type { ConversionEventName } from './marketingAttribution';

function sendBeaconEvent(payload: Record<string, unknown>): void {
  if (typeof window === 'undefined') return;
  const host = window.location.hostname.toLowerCase();
  // Silently post only when backed by our Express origin (or localhost dev), never throws
  if (!host) return;
  try {
    const body = JSON.stringify(payload);
    if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
      const blob = new Blob([body], { type: 'application/json' });
      navigator.sendBeacon('/api/telemetry/beacon', blob);
      return;
    }
    void fetch('/api/telemetry/beacon', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
      keepalive: true,
    }).catch(() => {});
  } catch {
    // Telemetry is strictly best-effort and zero-cookie
  }
}

export function reportCtaEngagement(path: string, label: string): void {
  if (
    !path ||
    path.startsWith('/69admin') ||
    path.startsWith('/login') ||
    path.startsWith('/account')
  ) {
    return;
  }
  sendBeaconEvent({ type: 'cta', path, label: label.slice(0, 64) });
}

export function reportConversionEvent(path: string, event: ConversionEventName): void {
  const safePath = path && path.startsWith('/') ? path : '/';
  if (
    safePath.startsWith('/69admin') ||
    safePath.startsWith('/login') ||
    safePath.startsWith('/account')
  ) {
    return;
  }
  sendBeaconEvent({ type: 'conversion', path: safePath, event });
}

export function useVisitorTelemetry(currentPath: string, disabled: boolean): void {
  const maxScrollRef = useRef(0);
  const startTsRef = useRef<number>(Date.now());
  const reportedVitalsRef = useRef(false);

  // Record Web Vitals once per page session
  useEffect(() => {
    if (disabled || reportedVitalsRef.current || typeof PerformanceObserver === 'undefined') {
      return;
    }
    reportedVitalsRef.current = true;
    let latestLcp = 0;
    let cumulativeCls = 0;
    let maxInp = 0;

    const observers: PerformanceObserver[] = [];

    try {
      const lcpObs = new PerformanceObserver((list) => {
        const entries = list.getEntries();
        const last = entries[entries.length - 1];
        if (last && typeof last.startTime === 'number') {
          latestLcp = Math.round(last.startTime);
        }
      });
      lcpObs.observe({ type: 'largest-contentful-paint', buffered: true });
      observers.push(lcpObs);
    } catch {
      // Browser lacks LCP observer support
    }

    try {
      const clsObs = new PerformanceObserver((list) => {
        for (const entry of list.getEntries() as Array<
          PerformanceEntry & { hadRecentInput?: boolean; value?: number }
        >) {
          if (!entry.hadRecentInput && typeof entry.value === 'number') {
            cumulativeCls += entry.value;
          }
        }
      });
      clsObs.observe({ type: 'layout-shift', buffered: true });
      observers.push(clsObs);
    } catch {
      // Browser lacks CLS observer support
    }

    try {
      const inpObs = new PerformanceObserver((list) => {
        for (const entry of list.getEntries() as Array<
          PerformanceEntry & { duration?: number }
        >) {
          if (typeof entry.duration === 'number' && entry.duration > maxInp) {
            maxInp = Math.round(entry.duration);
          }
        }
      });
      inpObs.observe({ type: 'event', buffered: true });
      observers.push(inpObs);
    } catch {
      // Browser lacks event timing observer support
    }

    const flushVitals = () => {
      const path = window.location.pathname || '/';
      if (
        path.startsWith('/69admin') ||
        path.startsWith('/login') ||
        path.startsWith('/account')
      ) {
        return;
      }
      if (latestLcp > 0) {
        sendBeaconEvent({ type: 'vital', path, metric: 'LCP', value: latestLcp });
      }
      sendBeaconEvent({
        type: 'vital',
        path,
        metric: 'CLS',
        value: Math.round(cumulativeCls * 1000) / 1000,
      });
      if (maxInp > 0) {
        sendBeaconEvent({ type: 'vital', path, metric: 'INP', value: maxInp });
      }
    };

    const onHidden = () => {
      if (document.visibilityState === 'hidden') flushVitals();
    };
    document.addEventListener('visibilitychange', onHidden);
    window.addEventListener('pagehide', flushVitals);

    return () => {
      document.removeEventListener('visibilitychange', onHidden);
      window.removeEventListener('pagehide', flushVitals);
      observers.forEach((o) => {
        try {
          o.disconnect();
        } catch {
          // Ignore disconnect errors
        }
      });
    };
  }, [disabled]);

  // Track anonymous per-route view, scroll depth, and dwell time
  useEffect(() => {
    if (disabled || !currentPath || currentPath.startsWith('/69admin')) return;

    maxScrollRef.current = 0;
    startTsRef.current = Date.now();
    const viewport = window.innerWidth < 768 ? 'mobile' : 'desktop';

    sendBeaconEvent({
      type: 'pageview',
      path: currentPath,
      viewport,
    });

    const onScroll = () => {
      const doc = document.documentElement;
      const maxScrollable = Math.max(1, doc.scrollHeight - window.innerHeight);
      const pct = Math.min(100, Math.round((window.scrollY / maxScrollable) * 100));
      if (pct > maxScrollRef.current) {
        maxScrollRef.current = pct;
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });

    const flushEngagement = () => {
      const dwellSeconds = Math.max(
        1,
        Math.round((Date.now() - startTsRef.current) / 1000)
      );
      sendBeaconEvent({
        type: 'engagement',
        path: currentPath,
        scrollDepth: maxScrollRef.current,
        dwellSeconds,
      });
    };

    const onVisibility = () => {
      if (document.visibilityState === 'hidden') flushEngagement();
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('visibilitychange', onVisibility);
      flushEngagement();
    };
  }, [currentPath, disabled]);
}
