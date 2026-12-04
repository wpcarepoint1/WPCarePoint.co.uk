import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { buildMascotRig } from '../home/mascotRig';

interface CareBotMiniCanvasProps {
  paused?: boolean;
  onWebglUnavailable?: () => void;
  onReady?: () => void;
}

function detectSoftwareGl(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl =
      probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

/**
 * Compact floating-assistant 3D mascot canvas reusing the canonical WPCarePoint mascot rig.
 * Renders cleanly at avatar size, pauses when offscreen/chat-open, and degrades gracefully.
 */
export default function CareBotMiniCanvas({
  paused = false,
  onWebglUnavailable,
  onReady,
}: CareBotMiniCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const pausedRef = useRef(paused);
  const targetRef = useRef({ x: 0, y: 0 });
  const callbacksRef = useRef({ onWebglUnavailable, onReady });
  callbacksRef.current = { onWebglUnavailable, onReady };

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    const mountEl = mountRef.current;
    if (!mountEl) return;

    const isSoftwareGl = detectSoftwareGl();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'default',
      });
    } catch {
      callbacksRef.current.onWebglUnavailable?.();
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
    renderer.shadowMap.enabled = false;

    const canvas = renderer.domElement;
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    mountEl.innerHTML = '';
    mountEl.appendChild(canvas);

    const width = Math.max(mountEl.clientWidth, 56);
    const height = Math.max(mountEl.clientHeight, 56);
    renderer.setSize(width, height, false);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(37, width / height, 0.1, 20);
    // Dead-center head & eyes framing so both glowing eyes sit cleanly inside circular badge
    camera.position.set(0, 1.44, 2.85);
    camera.lookAt(0, 1.42, 0.25);

    const hemiLight = new THREE.HemisphereLight(0xe5f8ff, 0x527382, 1.55);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.95);
    keyLight.position.set(1.8, 2.6, 3.6);
    scene.add(keyLight);

    const frontFill = new THREE.DirectionalLight(0xbef2ff, 1.15);
    frontFill.position.set(-1.5, 1.5, 3.2);
    scene.add(frontFill);

    const rimLight = new THREE.DirectionalLight(0x00b2d4, 1.2);
    rimLight.position.set(-2.2, 1.4, -1.8);
    scene.add(rimLight);

    const rig = buildMascotRig(renderer.capabilities.getMaxAnisotropy(), isSoftwareGl);
    rig.baseAccentRing.visible = false;
    rig.leftEye.eyelidTop.visible = false;
    rig.leftEye.eyelidBottom.visible = false;
    rig.rightEye.eyelidTop.visible = false;
    rig.rightEye.eyelidBottom.visible = false;
    scene.add(rig.root);

    let disposed = false;
    let rafId = 0;
    const smoothAim = { x: 0, y: 0 };
    const startTime = performance.now();
    let nextBlinkAt = 2400;
    let blinkProgress = -1;
    let contextLost = false;
    let tabHidden = document.hidden;

    const handlePointerMove = (e: PointerEvent) => {
      const rect = mountEl.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const nx = THREE.MathUtils.clamp((e.clientX - cx) / 420, -1, 1);
      const ny = THREE.MathUtils.clamp((cy - e.clientY) / 360, -1, 1);
      targetRef.current = { x: nx, y: ny };
    };

    const handlePointerLeave = () => {
      targetRef.current = { x: 0, y: 0 };
    };

    const handleVisibility = () => {
      tabHidden = document.hidden;
    };

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      contextLost = true;
      callbacksRef.current.onWebglUnavailable?.();
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    document.addEventListener('mouseleave', handlePointerLeave);
    document.addEventListener('visibilitychange', handleVisibility);
    canvas.addEventListener('webglcontextlost', handleContextLost);

    const resizeObserver = new ResizeObserver(() => {
      if (disposed || !mountEl) return;
      const w = Math.max(mountEl.clientWidth, 56);
      const h = Math.max(mountEl.clientHeight, 56);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    });
    resizeObserver.observe(mountEl);

    const renderFrame = (now: number) => {
      if (disposed) return;
      rafId = window.requestAnimationFrame(renderFrame);
      if (contextLost || tabHidden || pausedRef.current) return;

      const t = (now - startTime) * 0.001;
      smoothAim.x = THREE.MathUtils.lerp(smoothAim.x, targetRef.current.x, 0.09);
      smoothAim.y = THREE.MathUtils.lerp(smoothAim.y, targetRef.current.y, 0.09);

      rig.root.position.y = Math.sin(t * 2.1) * 0.018;
      rig.headGroup.rotation.y = THREE.MathUtils.clamp(smoothAim.x * 0.24, -0.26, 0.26);
      rig.headGroup.rotation.x = THREE.MathUtils.clamp(-smoothAim.y * 0.16, -0.18, 0.18);
      rig.headGroup.rotation.z = -smoothAim.x * 0.04;

      // Eyes turn & shift briskly toward visitor cursor while staying cleanly framed
      const eyeOffsetX = smoothAim.x * 0.028;
      const eyeOffsetY = smoothAim.y * 0.02;
      const eyeYaw = smoothAim.x * 0.24;
      const eyePitch = -smoothAim.y * 0.18;
      rig.leftEye.pupilGroup.position.set(eyeOffsetX, eyeOffsetY, 0.008);
      rig.leftEye.pupilGroup.rotation.set(eyePitch, eyeYaw, 0);
      rig.rightEye.pupilGroup.position.set(eyeOffsetX, eyeOffsetY, 0.008);
      rig.rightEye.pupilGroup.rotation.set(eyePitch, eyeYaw, 0);

      if (now >= nextBlinkAt && blinkProgress < 0) {
        blinkProgress = 0;
        nextBlinkAt = now + 3400 + Math.random() * 2600;
      }

      if (blinkProgress >= 0) {
        blinkProgress += 0.18;
        const closeFactor =
          blinkProgress < 0.5
            ? blinkProgress * 2
            : Math.max(0, 1 - (blinkProgress - 0.5) * 2);
        const showLid = closeFactor > 0.04;
        for (const eye of [rig.leftEye, rig.rightEye]) {
          eye.eyelidTop.visible = showLid;
          eye.eyelidTop.scale.y = Math.max(0.001, closeFactor);
          eye.eyelidTop.position.y = 0.142 - closeFactor * 0.072;
        }
        if (blinkProgress >= 1) {
          blinkProgress = -1;
          rig.leftEye.eyelidTop.visible = false;
          rig.rightEye.eyelidTop.visible = false;
        }
      }

      renderer.render(scene, camera);
    };

    renderer.render(scene, camera);
    callbacksRef.current.onReady?.();
    rafId = window.requestAnimationFrame(renderFrame);

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      window.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('mouseleave', handlePointerLeave);
      document.removeEventListener('visibilitychange', handleVisibility);
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      rig.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <div
      ref={mountRef}
      className="w-full h-full pointer-events-none select-none"
      aria-hidden="true"
    />
  );
}
