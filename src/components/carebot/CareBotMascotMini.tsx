import { Suspense, lazy, useEffect, useState } from 'react';

const CareBotMiniCanvas = lazy(() => import('./CareBotMiniCanvas'));

interface CareBotMascotMiniProps {
  enable3d?: boolean;
  paused?: boolean;
  size?: 'launcher' | 'header';
}

export function CareBotMascotMini({
  enable3d = false,
  paused = false,
  size = 'launcher',
}: CareBotMascotMiniProps) {
  const [reducedMotion, setReducedMotion] = useState(true);
  const [webglReady, setWebglReady] = useState(false);
  const [webglUnavailable, setWebglUnavailable] = useState(false);
  const [eyeShift, setEyeShift] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const update = () => setReducedMotion(Boolean(mq?.matches));
    update();
    mq?.addEventListener?.('change', update);
    return () => mq?.removeEventListener?.('change', update);
  }, []);

  // Gentle 2D pupil tracking when SVG fallback is shown without reduced-motion
  useEffect(() => {
    if (reducedMotion || (enable3d && webglReady) || paused) return;
    const onMove = (e: PointerEvent) => {
      const nx = Math.max(-1, Math.min(1, (e.clientX - window.innerWidth / 2) / 500));
      const ny = Math.max(-1, Math.min(1, (e.clientY - window.innerHeight / 2) / 400));
      setEyeShift({ x: nx * 2.2, y: ny * 1.8 });
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, [reducedMotion, enable3d, webglReady, paused]);

  const show3dCanvas = enable3d && !reducedMotion && !webglUnavailable;
  const dimClass = size === 'header' ? 'w-10 h-10' : 'w-11 h-11';

  return (
    <div
      className={`relative ${dimClass} shrink-0 rounded-full overflow-hidden flex items-center justify-center bg-gradient-to-br from-[#f7f9fa] to-[#dde8ee] border-[1.5px] border-[#7fe8fa]/80 shadow-[0_0_12px_rgba(0,178,212,0.32)]`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 64 64"
        className={`w-full h-full transition-opacity duration-300 ${
          webglReady && show3dCanvas && !paused ? 'opacity-0' : 'opacity-100'
        }`}
      >
        <defs>
          <linearGradient id="cb-head" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="100%" stopColor="#d4e0e6" />
          </linearGradient>
          <radialGradient id="cb-eye-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#00111a" />
            <stop offset="38%" stopColor="#001622" />
            <stop offset="56%" stopColor="#0090bd" />
            <stop offset="86%" stopColor="#00d8f7" />
            <stop offset="100%" stopColor="#b5f8ff" />
          </radialGradient>
        </defs>
        {/* Shoulders hint */}
        <path
          d="M16 60 C16 49, 48 49, 48 60 Z"
          fill="#003b4f"
        />
        {/* Ear pods */}
        <rect x="6" y="21" width="6" height="15" rx="3" fill="#00749c" />
        <rect x="52" y="21" width="6" height="15" rx="3" fill="#00749c" />
        {/* Head */}
        <rect
          x="10"
          y="9"
          width="44"
          height="38"
          rx="15"
          fill="url(#cb-head)"
          stroke="#9ab7c5"
          strokeWidth="1.5"
        />
        {/* Visor bezel & screen */}
        <rect x="13.5" y="14" width="37" height="26" rx="10" fill="#00749c" />
        <rect x="15" y="15.5" width="34" height="23" rx="8.5" fill="#001924" />
        {/* Bright expressive eyes */}
        <g transform={`translate(${eyeShift.x}, ${eyeShift.y})`}>
          <circle cx="24" cy="26.5" r="5.9" fill="url(#cb-eye-glow)" />
          <circle cx="24" cy="26.5" r="2.3" fill="#000e16" />
          <circle cx="22.4" cy="24.6" r="1.4" fill="#ffffff" />
          <circle cx="25.6" cy="28.1" r="0.65" fill="#bdf8ff" />

          <circle cx="40" cy="26.5" r="5.9" fill="url(#cb-eye-glow)" />
          <circle cx="40" cy="26.5" r="2.3" fill="#000e16" />
          <circle cx="38.4" cy="24.6" r="1.4" fill="#ffffff" />
          <circle cx="41.6" cy="28.1" r="0.65" fill="#bdf8ff" />
        </g>
        {/* Friendly smile arc */}
        <path
          d="M27.5 34.5 Q32 37.5 36.5 34.5"
          fill="none"
          stroke="#8ef6ff"
          strokeWidth="1.7"
          strokeLinecap="round"
        />
      </svg>

      {show3dCanvas && (
        <div
          className={`absolute inset-0 transition-opacity duration-300 ${
            webglReady && !paused ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <Suspense fallback={null}>
            <CareBotMiniCanvas
              paused={paused}
              onReady={() => setWebglReady(true)}
              onWebglUnavailable={() => setWebglUnavailable(true)}
            />
          </Suspense>
        </div>
      )}
    </div>
  );
}
