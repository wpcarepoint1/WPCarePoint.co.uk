import { useEffect, useRef, useState } from 'react';

const CLICKABLE_OR_INPUT_SELECTOR = [
  'a',
  'button',
  '[role="button"]',
  '[role="link"]',
  '[role="tab"]',
  '[role="menuitem"]',
  '[role="option"]',
  '[role="switch"]',
  '[role="checkbox"]',
  '[role="radio"]',
  'summary',
  'label[for]',
  'input',
  'textarea',
  'select',
  'option',
  '[contenteditable="true"]',
  '[onclick]',
  '[tabindex]:not([tabindex="-1"])',
  '[data-cursor="interactive"]',
  '[data-cursor="ai"]',
].join(', ');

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
const DOT_LERP = 0.28;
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

function isClickableTarget(target: Element | null): boolean {
  if (!target) return false;
  return Boolean(
    target.closest(CLICKABLE_OR_INPUT_SELECTOR) || target.closest('.cursor-pointer')
  );
}

export function AgencyCursorEffect() {
  const [enabled, setEnabled] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const dotRef = useRef<HTMLDivElement | null>(null);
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
    const burstLayer = burstLayerRef.current;
    if (!root || !dot || !burstLayer) return;

    let visible = false;
    let suppressed = false;
    let targetX = -100;
    let targetY = -100;
    let dotX = -100;
    let dotY = -100;
    let rafId = 0;
    let lastDark = false;

    const applyDotTransform = (x: number, y: number) => {
      dot.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    };

    const tick = () => {
      const dx = targetX - dotX;
      const dy = targetY - dotY;
      dotX += dx * DOT_LERP;
      dotY += dy * DOT_LERP;

      if (Math.abs(dx) < SETTLE_EPSILON && Math.abs(dy) < SETTLE_EPSILON) {
        dotX = targetX;
        dotY = targetY;
        applyDotTransform(dotX, dotY);
        rafId = 0;
        return;
      }

      applyDotTransform(dotX, dotY);
      rafId = window.requestAnimationFrame(tick);
    };

    const scheduleTick = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const updateContext = (rawTarget: EventTarget | null) => {
      const el = rawTarget instanceof Element ? rawTarget : null;
      const nextSuppressed = isClickableTarget(el);
      if (nextSuppressed !== suppressed) {
        suppressed = nextSuppressed;
        root.dataset.suppressed = suppressed ? 'true' : 'false';
      }
      const nextDark = detectDarkSurface(el);
      if (nextDark !== lastDark) {
        lastDark = nextDark;
        root.dataset.surface = nextDark ? 'dark' : 'light';
      }
    };

    const spawnClickDot = (x: number, y: number, isDark: boolean) => {
      while (burstLayer.childElementCount >= MAX_ACTIVE_BURSTS) {
        burstLayer.firstElementChild?.remove();
      }

      const burst = document.createElement('span');
      burst.className = 'wpc-click-burst';
      burst.dataset.surface = isDark ? 'dark' : 'light';
      burst.style.transform = `translate3d(${x}px, ${y}px, 0)`;

      const pulseDot = document.createElement('span');
      pulseDot.className = 'wpc-click-dot';
      burst.appendChild(pulseDot);
      burstLayer.appendChild(burst);

      let cleaned = false;
      const cleanup = () => {
        if (cleaned) return;
        cleaned = true;
        burst.remove();
      };

      pulseDot.addEventListener('animationend', cleanup, { once: true });
      window.setTimeout(cleanup, 520);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      targetX = e.clientX;
      targetY = e.clientY;

      if (!visible) {
        visible = true;
        dotX = targetX;
        dotY = targetY;
        applyDotTransform(dotX, dotY);
        root.dataset.visible = 'true';
      }

      updateContext(e.target);
      scheduleTick();
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType === 'touch' || e.button !== 0) return;
      updateContext(e.target);
      if (suppressed) return;

      targetX = e.clientX;
      targetY = e.clientY;
      if (!visible) {
        visible = true;
        dotX = targetX;
        dotY = targetY;
        applyDotTransform(dotX, dotY);
        root.dataset.visible = 'true';
      }
      root.dataset.pressed = 'true';
      spawnClickDot(e.clientX, e.clientY, lastDark);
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
      data-suppressed="false"
      data-pressed="false"
      data-surface="light"
      aria-hidden="true"
    >
      <div ref={dotRef} className="wpc-cursor-dot-wrap">
        <span className="wpc-cursor-dot" />
      </div>

      <div ref={burstLayerRef} className="wpc-click-burst-layer" />
    </div>
  );
}
