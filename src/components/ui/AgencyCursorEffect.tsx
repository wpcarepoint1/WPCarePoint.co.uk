import { useEffect, useRef, useState } from 'react';

const SVG_NS = 'http://www.w3.org/2000/svg';

const INTERACTIVE_SELECTOR =
  'a, button, [role="button"], [role="link"], [role="tab"], [role="menuitem"], summary, label[for], [data-cursor="interactive"], [data-cursor="ai"]';
const AI_CONTEXT_SELECTOR =
  '#carebot-launcher-btn, #carebot-dialog, [data-cursor="ai"], a[href*="/ai-"], a[href*="ai-business-automation"], a[href*="ai-search"], a[href*="ai-powered"]';
const CARD_SELECTOR = '.wpc-studio-card, .wpc-spotlight-card';
const TEXT_INPUT_SELECTOR =
  'input:not([type="button"]):not([type="submit"]):not([type="reset"]):not([type="checkbox"]):not([type="radio"]):not([type="range"]), textarea, select, [contenteditable="true"]';
const DARK_SURFACE_SELECTOR =
  'footer, [data-spotlight-tone="dark"], [data-cursor-tone="dark"], #carebot-launcher-btn, #carebot-dialog header, .bg-deep-teal-grid';

const DARK_CLASS_TOKENS = [
  'bg-[#003b4f]',
  'bg-[#002938]',
  'bg-[#002b3a]',
  'bg-[#002633]',
  'bg-[#001a24]',
  'bg-[#00749c]',
  'from-[#004c66]',
  'from-[#003b4f]',
];

const MAX_ACTIVE_BURSTS = 6;
const RING_LERP = 0.18;
const SETTLE_EPSILON = 0.1;

function detectDarkSurface(target: Element | null): boolean {
  if (!target) return false;
  if (target.closest(DARK_SURFACE_SELECTOR)) return true;

  let node: Element | null = target;
  for (let depth = 0; depth < 5 && node; depth += 1) {
    const cls = typeof node.className === 'string' ? node.className : '';
    if (cls) {
      for (let i = 0; i < DARK_CLASS_TOKENS.length; i += 1) {
        if (cls.includes(DARK_CLASS_TOKENS[i])) return true;
      }
    }
    node = node.parentElement;
  }
  return false;
}

type HoverMode = 'default' | 'interactive' | 'ai' | 'card' | 'text';

function detectHoverMode(target: Element | null): HoverMode {
  if (!target) return 'default';
  if (target.closest(TEXT_INPUT_SELECTOR)) return 'text';
  if (target.closest(INTERACTIVE_SELECTOR)) {
    if (target.closest(AI_CONTEXT_SELECTOR)) return 'ai';
    return 'interactive';
  }
  if (target.closest(CARD_SELECTOR)) return 'card';
  return 'default';
}

function createClickStarSvg(): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('class', 'wpc-click-star');

  const path = document.createElementNS(SVG_NS, 'path');
  path.setAttribute(
    'd',
    'M12 1.5C12.9 7.8 16.2 11.1 22.5 12C16.2 12.9 12.9 16.2 12 22.5C11.1 16.2 7.8 12.9 1.5 12C7.8 11.1 11.1 7.8 12 1.5Z'
  );
  path.setAttribute('fill', 'currentColor');
  svg.appendChild(path);
  return svg;
}

function createClickBracketSvg(side: 'l' | 'r'): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 12 18');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('class', `wpc-click-bracket wpc-click-bracket-${side}`);

  const path = document.createElementNS(SVG_NS, 'path');
  path.setAttribute('d', side === 'l' ? 'M9 3L3 9L9 15' : 'M3 3L9 9L3 15');
  path.setAttribute('fill', 'none');
  path.setAttribute('stroke', 'currentColor');
  path.setAttribute('stroke-width', '2.1');
  path.setAttribute('stroke-linecap', 'round');
  path.setAttribute('stroke-linejoin', 'round');
  svg.appendChild(path);
  return svg;
}

export function AgencyCursorEffect() {
  const [enabled, setEnabled] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const dotRef = useRef<HTMLDivElement | null>(null);
  const ringRef = useRef<HTMLDivElement | null>(null);
  const burstLayerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;

    const pointerMq = window.matchMedia('(hover: hover) and (pointer: fine)');
    const motionMq = window.matchMedia('(prefers-reduced-motion: reduce)');

    const evaluate = () => {
      setEnabled(pointerMq.matches && !motionMq.matches);
    };

    evaluate();
    pointerMq.addEventListener?.('change', evaluate);
    motionMq.addEventListener?.('change', evaluate);

    return () => {
      pointerMq.removeEventListener?.('change', evaluate);
      motionMq.removeEventListener?.('change', evaluate);
    };
  }, []);

  useEffect(() => {
    if (!enabled) return;

    const root = rootRef.current;
    const dot = dotRef.current;
    const ring = ringRef.current;
    const burstLayer = burstLayerRef.current;
    if (!root || !dot || !ring || !burstLayer) return;

    let visible = false;
    let targetX = -100;
    let targetY = -100;
    let ringX = -100;
    let ringY = -100;
    let rafId = 0;
    let lastHover: HoverMode = 'default';
    let lastDark = false;

    const applyDotTransform = (x: number, y: number) => {
      dot.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    };

    const applyRingTransform = (x: number, y: number) => {
      ring.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    };

    const tick = () => {
      const dx = targetX - ringX;
      const dy = targetY - ringY;
      ringX += dx * RING_LERP;
      ringY += dy * RING_LERP;

      if (Math.abs(dx) < SETTLE_EPSILON && Math.abs(dy) < SETTLE_EPSILON) {
        ringX = targetX;
        ringY = targetY;
        applyRingTransform(ringX, ringY);
        rafId = 0;
        return;
      }

      applyRingTransform(ringX, ringY);
      rafId = window.requestAnimationFrame(tick);
    };

    const scheduleTick = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const updateContext = (rawTarget: EventTarget | null) => {
      const el = rawTarget instanceof Element ? rawTarget : null;
      const nextHover = detectHoverMode(el);
      if (nextHover !== lastHover) {
        lastHover = nextHover;
        root.dataset.hover = nextHover;
      }
      const nextDark = detectDarkSurface(el);
      if (nextDark !== lastDark) {
        lastDark = nextDark;
        root.dataset.surface = nextDark ? 'dark' : 'light';
      }
    };

    const spawnClickBurst = (x: number, y: number, isDark: boolean) => {
      while (burstLayer.childElementCount >= MAX_ACTIVE_BURSTS) {
        burstLayer.firstElementChild?.remove();
      }

      const burst = document.createElement('span');
      burst.className = 'wpc-click-burst';
      burst.dataset.surface = isDark ? 'dark' : 'light';
      burst.style.transform = `translate3d(${x}px, ${y}px, 0)`;

      const outerRing = document.createElement('span');
      outerRing.className = 'wpc-click-ring';
      const star = createClickStarSvg();
      const leftBracket = createClickBracketSvg('l');
      const rightBracket = createClickBracketSvg('r');

      burst.append(outerRing, star, leftBracket, rightBracket);
      burstLayer.appendChild(burst);

      let cleaned = false;
      const cleanup = () => {
        if (cleaned) return;
        cleaned = true;
        burst.remove();
      };

      outerRing.addEventListener('animationend', cleanup, { once: true });
      window.setTimeout(cleanup, 680);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      targetX = e.clientX;
      targetY = e.clientY;

      if (!visible) {
        visible = true;
        ringX = targetX;
        ringY = targetY;
        applyRingTransform(ringX, ringY);
        root.dataset.visible = 'true';
      }

      applyDotTransform(targetX, targetY);
      updateContext(e.target);
      scheduleTick();
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType === 'touch' || e.button !== 0) return;
      targetX = e.clientX;
      targetY = e.clientY;
      if (!visible) {
        visible = true;
        ringX = targetX;
        ringY = targetY;
        applyRingTransform(ringX, ringY);
        root.dataset.visible = 'true';
      }
      applyDotTransform(targetX, targetY);
      updateContext(e.target);
      root.dataset.pressed = 'true';
      spawnClickBurst(e.clientX, e.clientY, lastDark);
      scheduleTick();
    };

    const onPointerUp = () => {
      root.dataset.pressed = 'false';
    };

    const hideCursor = () => {
      visible = false;
      root.dataset.visible = 'false';
      root.dataset.pressed = 'false';
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const onDocumentMouseOut = (e: MouseEvent) => {
      if (!e.relatedTarget) {
        hideCursor();
      }
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    window.addEventListener('pointercancel', onPointerUp, { passive: true });
    window.addEventListener('blur', hideCursor, { passive: true });
    document.addEventListener('mouseout', onDocumentMouseOut, { passive: true });

    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      window.removeEventListener('blur', hideCursor);
      document.removeEventListener('mouseout', onDocumentMouseOut);
      if (rafId) window.cancelAnimationFrame(rafId);
      burstLayer.replaceChildren();
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div
      ref={rootRef}
      id="wpc-cursor-layer"
      className="wpc-cursor-layer"
      data-visible="false"
      data-hover="default"
      data-pressed="false"
      data-surface="light"
      aria-hidden="true"
    >
      <div ref={ringRef} className="wpc-cursor-ring-wrap">
        <span className="wpc-cursor-ring">
          {/* Code brackets < > representing WPCarePoint web engineering */}
          <svg
            viewBox="0 0 12 20"
            className="wpc-cursor-bracket wpc-cursor-bracket-l"
            aria-hidden="true"
          >
            <path
              d="M9.5 3.5L3 10L9.5 16.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <svg
            viewBox="0 0 12 20"
            className="wpc-cursor-bracket wpc-cursor-bracket-r"
            aria-hidden="true"
          >
            <path
              d="M2.5 3.5L9 10L2.5 16.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>

          {/* 4-point geometric AI spark satellite */}
          <svg
            viewBox="0 0 24 24"
            className="wpc-cursor-ai-star"
            aria-hidden="true"
          >
            <path
              d="M12 1.5C12.9 7.8 16.2 11.1 22.5 12C16.2 12.9 12.9 16.2 12 22.5C11.1 16.2 7.8 12.9 1.5 12C7.8 11.1 11.1 7.8 12 1.5Z"
              fill="currentColor"
            />
          </svg>
        </span>
      </div>

      <div ref={dotRef} className="wpc-cursor-dot-wrap">
        <span className="wpc-cursor-dot" />
      </div>

      <div ref={burstLayerRef} className="wpc-click-burst-layer" />
    </div>
  );
}
