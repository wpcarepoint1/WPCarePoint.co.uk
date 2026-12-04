import { useEffect, useRef } from 'react';

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

export function HeroMascot() {
  const rootRef = useRef<HTMLDivElement>(null);
  const headRef = useRef<HTMLDivElement>(null);
  const eyesRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    const head = headRef.current;
    const eyes = eyesRef.current;
    if (!root || !head || !eyes) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
    if (reducedMotion.matches || !finePointer.matches) return;

    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;
    let frame = 0;
    let visible = true;
    let active = true;

    const onPointerMove = (event: PointerEvent) => {
      const rect = root.getBoundingClientRect();
      const inside = event.clientX >= rect.left && event.clientX <= rect.right &&
        event.clientY >= rect.top && event.clientY <= rect.bottom;
      if (!inside) {
        targetX = 0;
        targetY = 0;
        return;
      }
      const centerX = rect.left + rect.width * 0.5;
      const centerY = rect.top + rect.height * 0.38;
      targetX = clamp((event.clientX - centerX) / Math.max(rect.width * 0.9, 1), -1, 1);
      targetY = clamp((event.clientY - centerY) / Math.max(rect.height * 1.1, 1), -1, 1);
    };

    const onPointerLeave = () => {
      targetX = 0;
      targetY = 0;
    };

    const tick = () => {
      if (!active || !visible || document.hidden) {
        frame = 0;
        return;
      }
      currentX += (targetX - currentX) * 0.085;
      currentY += (targetY - currentY) * 0.085;
      eyes.style.transform = `translate3d(${currentX * 9}px, ${currentY * 6}px, 0)`;
      head.style.transform = `rotateX(${-currentY * 3.2}deg) rotateY(${currentX * 5.5}deg)`;
      if (Math.abs(targetX - currentX) + Math.abs(targetY - currentY) > 0.002) {
        frame = window.requestAnimationFrame(tick);
      } else {
        frame = 0;
      }
    };

    const requestTick = () => {
      if (!frame && active && visible && !document.hidden) frame = window.requestAnimationFrame(tick);
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) requestTick();
      else if (frame) window.cancelAnimationFrame(frame);
      frame = 0;
    }, { threshold: 0.05 });

    root.addEventListener('pointermove', onPointerMove);
    root.addEventListener('pointerleave', onPointerLeave);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('visibilitychange', requestTick);
    observer.observe(root);

    const follow = () => requestTick();
    window.addEventListener('pointermove', follow, { passive: true });

    return () => {
      active = false;
      observer.disconnect();
      if (frame) window.cancelAnimationFrame(frame);
      root.removeEventListener('pointermove', onPointerMove);
      root.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointermove', follow);
      document.removeEventListener('visibilitychange', requestTick);
    };
  }, []);

  return (
    <div ref={rootRef} className="wpc-mascot-stage" aria-hidden="true">
      <div className="wpc-mascot-orbit wpc-mascot-orbit-one" />
      <div className="wpc-mascot-orbit wpc-mascot-orbit-two" />
      <div className="wpc-mascot-shadow" />
      <div className="wpc-mascot-body">
        <div className="wpc-mascot-neck" />
        <div ref={headRef} className="wpc-mascot-head">
          <div className="wpc-mascot-ear wpc-mascot-ear-left" />
          <div className="wpc-mascot-ear wpc-mascot-ear-right" />
          <div className="wpc-mascot-face">
            <div className="wpc-mascot-brow" />
            <div ref={eyesRef} className="wpc-mascot-eyes">
              <span className="wpc-mascot-eye"><i /></span>
              <span className="wpc-mascot-eye"><i /></span>
            </div>
            <div className="wpc-mascot-smile" />
          </div>
          <div className="wpc-mascot-crown"><span /></div>
        </div>
        <div className="wpc-mascot-chest"><span>WP</span><i /></div>
        <div className="wpc-mascot-shoulder wpc-mascot-shoulder-left" />
        <div className="wpc-mascot-shoulder wpc-mascot-shoulder-right" />
      </div>
      <div className="wpc-mascot-caption"><span /> Your WordPress care companion</div>
      <style>{`
        .wpc-mascot-stage{position:relative;isolation:isolate;display:flex;align-items:center;justify-content:center;min-height:260px;overflow:hidden;border:1px solid rgba(0,116,156,.13);border-radius:24px;background:radial-gradient(ellipse at 50% 44%,rgba(0,178,212,.13),transparent 56%),linear-gradient(145deg,#fff 0%,#f2f7f9 100%);perspective:900px}
        .wpc-mascot-stage:before{content:"";position:absolute;inset:14px;border:1px solid rgba(0,116,156,.08);border-radius:17px;pointer-events:none}
        .wpc-mascot-orbit{position:absolute;width:220px;height:220px;border:1px solid rgba(0,116,156,.12);border-radius:50%;transform:rotateX(68deg) rotateZ(-18deg)}
        .wpc-mascot-orbit-two{width:175px;height:175px;border-color:rgba(0,178,212,.15);transform:rotateX(68deg) rotateZ(32deg)}
        .wpc-mascot-shadow{position:absolute;bottom:47px;width:130px;height:22px;border-radius:50%;background:rgba(0,59,79,.13);filter:blur(10px)}
        .wpc-mascot-body{position:relative;width:170px;height:218px;transform:translateY(7px);animation:wpc-mascot-float 5s ease-in-out infinite;transform-style:preserve-3d}
        .wpc-mascot-neck{position:absolute;z-index:1;top:111px;left:72px;width:27px;height:31px;border-radius:9px;background:linear-gradient(90deg,#8ebdca,#e7f3f5 48%,#6b9eae);box-shadow:0 4px 8px rgba(0,59,79,.15)}
        .wpc-mascot-head{position:absolute;z-index:3;top:16px;left:25px;width:120px;height:116px;border-radius:43% 43% 39% 39%;background:linear-gradient(145deg,#fff 5%,#e9f3f6 48%,#9fc5d1 100%);box-shadow:inset -9px -10px 18px rgba(0,59,79,.12),inset 5px 5px 12px #fff,0 13px 24px rgba(0,59,79,.18);transform-style:preserve-3d;transition:transform .12s linear}
        .wpc-mascot-face{position:absolute;inset:19px 11px 14px;border-radius:40%;background:linear-gradient(145deg,#073e52,#005c78 65%,#003b4f);box-shadow:inset 0 3px 8px rgba(255,255,255,.18),0 3px 8px rgba(0,59,79,.18);overflow:hidden}
        .wpc-mascot-brow{position:absolute;top:17px;left:23px;width:54px;height:2px;border-radius:5px;background:linear-gradient(90deg,transparent,#00b2d4,transparent);opacity:.8}
        .wpc-mascot-eyes{position:absolute;top:35px;left:15px;right:15px;display:flex;justify-content:space-between;transition:transform .1s linear}
        .wpc-mascot-eye{position:relative;display:block;width:24px;height:28px;border-radius:50%;background:linear-gradient(145deg,#fff,#bcecf4);box-shadow:0 0 12px rgba(0,178,212,.55),inset 0 -3px 4px rgba(0,116,156,.2);overflow:hidden}
        .wpc-mascot-eye i{position:absolute;top:7px;left:8px;width:9px;height:12px;border-radius:50%;background:#003b4f;box-shadow:2px -2px 0 2px rgba(255,255,255,.9)}
        .wpc-mascot-smile{position:absolute;left:43px;top:76px;width:17px;height:8px;border-bottom:2px solid #72dff0;border-radius:0 0 50% 50%;opacity:.9}
        .wpc-mascot-ear{position:absolute;top:42px;width:13px;height:31px;border-radius:8px;background:linear-gradient(90deg,#6c9faf,#e6f4f6);box-shadow:0 4px 7px rgba(0,59,79,.15)}
        .wpc-mascot-ear-left{left:-7px}.wpc-mascot-ear-right{right:-7px}
        .wpc-mascot-crown{position:absolute;top:-5px;left:47px;width:26px;height:13px;border-radius:12px 12px 5px 5px;background:linear-gradient(90deg,#00749c,#00b2d4);box-shadow:0 0 13px rgba(0,178,212,.45)}
        .wpc-mascot-crown span{position:absolute;left:10px;top:-4px;width:6px;height:6px;border-radius:50%;background:#fff;box-shadow:0 0 8px #00b2d4}
        .wpc-mascot-shoulder{position:absolute;top:140px;width:48px;height:55px;border-radius:22px 22px 14px 14px;background:linear-gradient(145deg,#eaf4f6,#9abfcb);box-shadow:inset 0 4px 6px #fff,0 8px 15px rgba(0,59,79,.13)}
        .wpc-mascot-shoulder-left{left:10px;transform:rotate(13deg)}.wpc-mascot-shoulder-right{right:10px;transform:rotate(-13deg)}
        .wpc-mascot-chest{position:absolute;z-index:2;left:39px;top:137px;width:92px;height:76px;border-radius:25px 25px 18px 18px;background:linear-gradient(145deg,#fff,#c2dce4 58%,#7caab9);box-shadow:inset 0 4px 8px #fff,0 10px 18px rgba(0,59,79,.15);display:flex;align-items:center;justify-content:center}
        .wpc-mascot-chest span{display:flex;align-items:center;justify-content:center;width:42px;height:42px;border-radius:13px;background:linear-gradient(145deg,#00749c,#003b4f);color:#fff;font:700 12px/1 system-ui;letter-spacing:-.05em;box-shadow:0 4px 10px rgba(0,59,79,.22)}
        .wpc-mascot-chest i{position:absolute;right:13px;top:13px;width:5px;height:5px;border-radius:50%;background:#00b2d4;box-shadow:0 0 8px #00b2d4}
        .wpc-mascot-caption{position:absolute;bottom:13px;left:0;right:0;display:flex;align-items:center;justify-content:center;gap:7px;color:#526b75;font:600 10px/1.4 system-ui;letter-spacing:.04em}
        .wpc-mascot-caption span{width:6px;height:6px;border-radius:50%;background:#00b2d4;box-shadow:0 0 7px #00b2d4}
        @keyframes wpc-mascot-float{0%,100%{transform:translateY(7px)}50%{transform:translateY(0)}}
        @media(max-width:1023px){.wpc-mascot-stage{min-height:235px}.wpc-mascot-body{transform:scale(.9) translateY(7px)}}
        @media(prefers-reduced-motion:reduce){.wpc-mascot-body{animation:none}.wpc-mascot-head,.wpc-mascot-eyes{transition:none}}
      `}</style>
    </div>
  );
}
