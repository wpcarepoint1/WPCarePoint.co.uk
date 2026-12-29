import { Suspense, lazy, useEffect, useState } from 'react';
import { Hand, Pause, Play } from 'lucide-react';
import { HeroMascotFallback } from './HeroMascotFallback';

const HeroMascotCanvas = lazy(() => import('./HeroMascotCanvas'));

export interface HeroMascot3DProps {
  className?: string;
}

function hasBrowserWebGLSupport(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return false;
  }
  try {
    const testCanvas = document.createElement('canvas');
    const gl =
      testCanvas.getContext('webgl2') || testCanvas.getContext('webgl');
    if (!gl) return false;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch {
    return false;
  }
}

export function HeroMascot3D({ className = '' }: HeroMascot3DProps) {
  const [mounted, setMounted] = useState(false);
  const [mountCanvas, setMountCanvas] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [webglReady, setWebglReady] = useState(true);
  const [canvasReady, setCanvasReady] = useState(false);
  const [paused, setPaused] = useState(false);
  const [greetSignal, setGreetSignal] = useState(0);

  const activate3D = () => {
    if (mountCanvas) return;
    if (!hasBrowserWebGLSupport()) {
      setWebglReady(false);
      return;
    }
    setMountCanvas(true);
  };

  useEffect(() => {
    setMounted(true);

    const mediaQuery = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const syncReduced = () => {
      setReducedMotion(Boolean(mediaQuery?.matches));
    };
    syncReduced();

    const nav = navigator as Navigator & {
      connection?: { saveData?: boolean; effectiveType?: string };
    };
    const isConstrainedNetwork =
      Boolean(nav.connection?.saveData) ||
      nav.connection?.effectiveType === '2g' ||
      nav.connection?.effectiveType === 'slow-2g';

    const enable3D = () => {
      if (!hasBrowserWebGLSupport()) {
        setWebglReady(false);
        return;
      }
      setMountCanvas(true);
    };

    let idleId: number | undefined;
    let pointerTimerId: number | undefined;
    let pointerMoveAttached = false;
    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };

    const attachPointerMove = () => {
      if (pointerMoveAttached || isConstrainedNetwork) return;
      pointerMoveAttached = true;
      window.addEventListener('pointermove', enable3D, { once: true, passive: true });
    };

    if (!isConstrainedNetwork) {
      window.addEventListener('pointerdown', enable3D, { once: true, passive: true });
      window.addEventListener('touchstart', enable3D, { once: true, passive: true });
      window.addEventListener('keydown', enable3D, { once: true, passive: true });
      window.addEventListener('scroll', enable3D, { once: true, passive: true });
      // Defer passive mouse-move trigger so initial LCP image/font/JS download is never starved by Three.js
      if (typeof w.requestIdleCallback === 'function') {
        idleId = w.requestIdleCallback(attachPointerMove, { timeout: 2200 });
      } else {
        pointerTimerId = window.setTimeout(attachPointerMove, 1600);
      }
    }

    const cleanupListeners = () => {
      if (idleId !== undefined && typeof w.cancelIdleCallback === 'function') {
        w.cancelIdleCallback(idleId);
      }
      if (pointerTimerId !== undefined) {
        window.clearTimeout(pointerTimerId);
      }
      window.removeEventListener('pointermove', enable3D);
      window.removeEventListener('pointerdown', enable3D);
      window.removeEventListener('touchstart', enable3D);
      window.removeEventListener('keydown', enable3D);
      window.removeEventListener('scroll', enable3D);
    };

    if (mediaQuery?.addEventListener) {
      mediaQuery.addEventListener('change', syncReduced);
      return () => {
        cleanupListeners();
        mediaQuery.removeEventListener('change', syncReduced);
      };
    }
    return cleanupListeners;
  }, []);

  const canRender3D = mounted && !reducedMotion && webglReady;
  const shouldMountCanvas = canRender3D && mountCanvas;
  const fallbackReason = reducedMotion
    ? 'reduced-motion'
    : !webglReady
      ? 'no-webgl'
      : 'loading';

  return (
    <div
      role="region"
      aria-label="Interactive WPCarePoint 3D companion"
      onPointerEnter={activate3D}
      onTouchStart={activate3D}
      className={`relative rounded-3xl border border-[#dde6eb] bg-gradient-to-b from-[#eef5f8] via-[#f7f9fa] to-white shadow-[0_20px_44px_-24px_rgba(0,59,79,0.2)] overflow-hidden flex flex-col ${className}`.trim()}
    >
      {/* Subtle architectural radial glow matching brand palette */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-6 top-4 h-44 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(0,178,212,0.14)_0%,rgba(0,116,156,0.04)_58%,transparent_80%)]"
      />

      {/* Fixed-height WebGL / Fallback Stage prevents cumulative layout shift */}
      <div className="relative w-full h-[290px] sm:h-[340px] lg:h-[380px]">
        {(!canRender3D || !canvasReady) && (
          <div className="absolute inset-0 z-0">
            <HeroMascotFallback reason={fallbackReason} />
          </div>
        )}

        {shouldMountCanvas && (
          <Suspense fallback={null}>
            <div
              className={`relative z-10 w-full h-full transition-opacity duration-300 ${
                canvasReady ? 'opacity-100' : 'opacity-0'
              }`}
            >
              <HeroMascotCanvas
                paused={paused}
                greetSignal={greetSignal}
                onReady={() => setCanvasReady(true)}
                onWebglUnavailable={() => {
                  setWebglReady(false);
                  setCanvasReady(false);
                }}
              />
            </div>
          </Suspense>
        )}
      </div>

      {/* Unobtrusive accessible footer bar: clean unboxed caption + keyboard controls */}
      <div className="relative z-10 flex items-center justify-between gap-3 border-t border-[#e5edf1] bg-white/95 px-4 sm:px-5 py-2.5">
        <p className="text-xs font-medium text-[#57626c] truncate">
          {reducedMotion
            ? 'WordPress Care Companion · Static view (reduced motion)'
            : !webglReady
              ? 'WordPress Care Companion · Studio illustration'
              : paused
                ? 'WordPress Care Companion · Tracking paused'
                : 'WordPress Care Companion · Interactive gaze'}
        </p>

        {canRender3D && (
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                activate3D();
                if (paused) setPaused(false);
                setGreetSignal((n) => n + 1);
              }}
              aria-label="Say hello to the WPCarePoint companion"
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-semibold text-[#003b4f] bg-[#f7f9fa] hover:bg-[#eef5f8] border border-[#dde6eb] hover:border-[#00749c] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] whitespace-nowrap shrink-0"
            >
              <Hand className="h-3.5 w-3.5 text-[#00749c]" aria-hidden="true" />
              <span>Wave</span>
            </button>

            <button
              type="button"
              onClick={() => {
                activate3D();
                setPaused((prev) => !prev);
              }}
              aria-pressed={paused}
              aria-label={paused ? 'Resume 3D companion animation' : 'Pause 3D companion animation'}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-semibold text-[#57626c] hover:text-[#003b4f] bg-white hover:bg-[#f7f9fa] border border-[#dde6eb] hover:border-[#00749c] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] whitespace-nowrap shrink-0"
            >
              {paused ? (
                <>
                  <Play className="h-3.5 w-3.5 text-[#00749c]" aria-hidden="true" />
                  <span>Resume</span>
                </>
              ) : (
                <>
                  <Pause className="h-3.5 w-3.5 text-[#00749c]" aria-hidden="true" />
                  <span>Pause</span>
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
