import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildMascotRig } from './mascotRig';

export interface HeroMascotCanvasProps {
  paused?: boolean;
  greetSignal?: number;
  resetSignal?: number;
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

export default function HeroMascotCanvas({
  paused = false,
  greetSignal = 0,
  resetSignal = 0,
  onWebglUnavailable,
  onReady,
}: HeroMascotCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const pausedRef = useRef(paused);
  const greetStartRef = useRef(-1);
  const targetGoalRef = useRef({ x: 0, y: 0 });
  const touchResetTimerRef = useRef<number | null>(null);
  const callbacksRef = useRef({ onWebglUnavailable, onReady });
  callbacksRef.current = { onWebglUnavailable, onReady };

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    if (greetSignal > 0) {
      greetStartRef.current = performance.now();
    }
  }, [greetSignal]);

  useEffect(() => {
    if (resetSignal > 0) {
      targetGoalRef.current = { x: 0, y: 0 };
    }
  }, [resetSignal]);

  useEffect(() => {
    const mountEl = mountRef.current;
    if (!mountEl) return;

    const isSoftwareGl = detectSoftwareGl();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      callbacksRef.current.onWebglUnavailable?.();
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvas = renderer.domElement;
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    canvas.style.touchAction = 'pan-y';
    mountEl.innerHTML = '';
    mountEl.appendChild(canvas);

    const scene = new THREE.Scene();

    const width = Math.max(mountEl.clientWidth, 260);
    const height = Math.max(mountEl.clientHeight, 240);

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 30);
    camera.position.set(0, 1.18, 3.85);
    camera.lookAt(0, 0.96, 0);
    renderer.setSize(width, height, false);

    // Procedural Studio IBL Environment on hardware GPUs (skipped on software WebGL to avoid multi-second PMREM stalls)
    let envTarget: THREE.WebGLRenderTarget | null = null;
    if (!isSoftwareGl) {
      const pmremGenerator = new THREE.PMREMGenerator(renderer);
      const roomEnv = new RoomEnvironment();
      envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
      scene.environment = envTarget.texture;
      roomEnv.dispose();
      pmremGenerator.dispose();
    }

    // 3-Point Warm/Cool Studio Lighting Rig
    const hemiLight = new THREE.HemisphereLight(
      0xd9f2fa,
      0x607e8c,
      isSoftwareGl ? 1.38 : 0.92
    );
    hemiLight.position.set(0, 6, 0);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff9f0, isSoftwareGl ? 1.95 : 1.85);
    keyLight.position.set(2.4, 3.7, 3.2);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 0.5;
      keyLight.shadow.camera.far = 12;
      keyLight.shadow.camera.left = -1.8;
      keyLight.shadow.camera.right = 1.8;
      keyLight.shadow.camera.top = 2.2;
      keyLight.shadow.camera.bottom = -1.2;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xbbeaf7, isSoftwareGl ? 1.0 : 0.72);
    fillLight.position.set(-2.8, 1.9, 2.1);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0x00b2d4, isSoftwareGl ? 1.35 : 1.25);
    rimLight.position.set(-1.9, 2.5, -2.6);
    scene.add(rimLight);

    const maxAnisotropy = isSoftwareGl
      ? 1
      : renderer.capabilities.getMaxAnisotropy();
    const mascot = buildMascotRig(maxAnisotropy, isSoftwareGl);
    mascot.root.position.set(0, 0.02, 0);
    scene.add(mascot.root);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Track resize cleanly via ResizeObserver
    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const nextW = Math.max(entry.contentRect.width, 200);
      const nextH = Math.max(entry.contentRect.height, 180);
      camera.aspect = nextW / nextH;
      camera.updateProjectionMatrix();
      renderer.setSize(nextW, nextH, false);
      if (pausedRef.current) {
        renderer.render(scene, camera);
      }
    });
    resizeObserver.observe(mountEl);

    // Smart Cursor Tracking relative to character face center
    const computeNormalizedCursor = (clientX: number, clientY: number) => {
      const rect = mountEl.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const faceCenterX = rect.left + rect.width * 0.5;
      const faceCenterY = rect.top + rect.height * 0.38;
      const spanX = Math.max(window.innerWidth * 0.42, 260);
      const spanY = Math.max(window.innerHeight * 0.42, 220);

      const nx = Math.tanh((clientX - faceCenterX) / spanX);
      const ny = Math.tanh((faceCenterY - clientY) / spanY);
      targetGoalRef.current.x = THREE.MathUtils.clamp(nx, -1, 1);
      targetGoalRef.current.y = THREE.MathUtils.clamp(ny, -1, 1);
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch' || pausedRef.current) return;
      computeNormalizedCursor(e.clientX, e.clientY);
    };

    const handleDocumentMouseLeave = () => {
      targetGoalRef.current.x = 0;
      targetGoalRef.current.y = 0;
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (pausedRef.current || e.touches.length === 0) return;
      if (touchResetTimerRef.current !== null) {
        window.clearTimeout(touchResetTimerRef.current);
        touchResetTimerRef.current = null;
      }
      const touch = e.touches[0];
      computeNormalizedCursor(touch.clientX, touch.clientY);
    };

    const handleTouchEnd = () => {
      if (touchResetTimerRef.current !== null) {
        window.clearTimeout(touchResetTimerRef.current);
      }
      touchResetTimerRef.current = window.setTimeout(() => {
        targetGoalRef.current.x = 0;
        targetGoalRef.current.y = 0;
      }, 1500);
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    document.documentElement.addEventListener(
      'mouseleave',
      handleDocumentMouseLeave
    );
    window.addEventListener('blur', handleDocumentMouseLeave);
    mountEl.addEventListener('touchstart', handleTouchMove, { passive: true });
    mountEl.addEventListener('touchmove', handleTouchMove, { passive: true });
    mountEl.addEventListener('touchend', handleTouchEnd, { passive: true });

    // WebGL context loss safety
    let contextLost = false;
    const handleContextLost = (e: Event) => {
      e.preventDefault();
      contextLost = true;
      stopLoop();
      callbacksRef.current.onWebglUnavailable?.();
    };
    const handleContextRestored = () => {
      contextLost = false;
      syncRunningState();
    };
    canvas.addEventListener('webglcontextlost', handleContextLost);
    canvas.addEventListener('webglcontextrestored', handleContextRestored);

    // Kinematic state (eyes move first, head follows with lag, torso aligns softly)
    const state = {
      eyeX: 0,
      eyeY: 0,
      headLagX: 0,
      headLagY: 0,
      headYaw: 0,
      headPitch: 0,
      headRoll: 0,
      bodyYaw: 0,
      bodyPitch: 0,
      blinkProgress: 0,
      nextBlinkAt: 2.6,
      isBlinking: false,
      elapsed: 0,
    };

    let rafId = 0;
    let timeoutId = 0;
    let isLoopRunning = false;
    let isDisposed = false;
    let inViewport = true;
    let lastTimestamp = performance.now();

    function stopLoop() {
      isLoopRunning = false;
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      if (timeoutId) {
        window.clearTimeout(timeoutId);
        timeoutId = 0;
      }
    }

    function afterDraw(cb: () => void) {
      if (isDisposed || !isLoopRunning) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (isDisposed || !isLoopRunning) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const status = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
          if (status === gl.UNSIGNALED) {
            timeoutId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            timeoutId = window.setTimeout(cb, 80);
          }
        };
        timeoutId = window.setTimeout(poll, 5);
      } else {
        timeoutId = window.setTimeout(cb, 80);
      }
    }

    function stepAndRender(now: number) {
      const dt = Math.min((now - lastTimestamp) / 1000, 0.08);
      lastTimestamp = now;

      if (!pausedRef.current) {
        state.elapsed += dt;
        const t = state.elapsed;
        const goal = targetGoalRef.current;

        // 1. Eyes react rapidly FIRST (high damping + immediate target)
        state.eyeX = THREE.MathUtils.damp(state.eyeX, goal.x, 16.0, dt);
        state.eyeY = THREE.MathUtils.damp(state.eyeY, goal.y, 16.0, dt);

        // 2. Head trails behind eyes with natural threshold + delayed lag
        const deltaX = goal.x - state.headLagX;
        const deltaY = goal.y - state.headLagY;
        const headLeadX = Math.abs(deltaX) > 0.04 ? goal.x : state.headLagX;
        const headLeadY = Math.abs(deltaY) > 0.04 ? goal.y : state.headLagY;
        state.headLagX = THREE.MathUtils.damp(state.headLagX, headLeadX, 5.2, dt);
        state.headLagY = THREE.MathUtils.damp(state.headLagY, headLeadY, 5.2, dt);

        // Natural idle breathing & micro curiosity
        const idleBreath = Math.sin(t * 1.65);
        const idleHeadYaw = Math.sin(t * 0.55) * 0.025;
        const idleHeadPitch = Math.cos(t * 0.72) * 0.016;

        // Interactive friendly wave / nod boost when triggered
        let greetNod = 0;
        let greetWave = 0;
        let greetSquint = 0;
        if (greetStartRef.current > 0) {
          const gElapsed = (now - greetStartRef.current) / 1000;
          if (gElapsed < 1.15) {
            const env = Math.sin((gElapsed / 1.15) * Math.PI);
            greetNod = Math.sin(gElapsed * Math.PI * 3.5) * 0.09 * env;
            greetWave = Math.sin(gElapsed * Math.PI * 4.5) * 0.38 * env;
            greetSquint = env * 0.42;
          } else {
            greetStartRef.current = -1;
          }
        }

        // Clamped natural head rotation
        const targetHeadYaw = THREE.MathUtils.clamp(
          state.headLagX * 0.34 + idleHeadYaw,
          -0.38,
          0.38
        );
        const targetHeadPitch = THREE.MathUtils.clamp(
          -state.headLagY * 0.19 + idleHeadPitch + greetNod,
          -0.22,
          0.2
        );
        const targetHeadRoll = THREE.MathUtils.clamp(
          -state.headLagX * 0.055 + Math.sin(t * 0.45) * 0.012,
          -0.08,
          0.08
        );

        state.headYaw = THREE.MathUtils.damp(state.headYaw, targetHeadYaw, 4.4, dt);
        state.headPitch = THREE.MathUtils.damp(state.headPitch, targetHeadPitch, 4.4, dt);
        state.headRoll = THREE.MathUtils.damp(state.headRoll, targetHeadRoll, 4.0, dt);

        mascot.headGroup.rotation.set(state.headPitch, state.headYaw, state.headRoll);

        // Expressive eye rotations + subtle socket XY offset for crystal-clear gaze tracking
        const eyeYaw = THREE.MathUtils.clamp(state.eyeX * 0.28, -0.32, 0.32);
        const eyePitch = THREE.MathUtils.clamp(-state.eyeY * 0.2, -0.22, 0.22);
        const eyeShiftX = THREE.MathUtils.clamp(state.eyeX * 0.022, -0.024, 0.024);
        const eyeShiftY = THREE.MathUtils.clamp(state.eyeY * 0.016, -0.018, 0.018);

        mascot.leftEye.pupilGroup.rotation.set(eyePitch, eyeYaw, 0);
        mascot.leftEye.pupilGroup.position.set(eyeShiftX, eyeShiftY, 0.004);
        mascot.rightEye.pupilGroup.rotation.set(eyePitch, eyeYaw, 0);
        mascot.rightEye.pupilGroup.position.set(eyeShiftX, eyeShiftY, 0.004);

        // Brow subtly elevates when looking up or greeting
        mascot.browGroup.position.y = 0.56 + state.eyeY * 0.012 + greetSquint * 0.01;
        mascot.browGroup.rotation.z = -state.eyeX * 0.03;

        // 3. Torso / shoulders align gently behind head
        const targetBodyYaw = THREE.MathUtils.clamp(state.headLagX * 0.11, -0.13, 0.13);
        const targetBodyPitch = THREE.MathUtils.clamp(
          -state.headLagY * 0.045 + idleBreath * 0.012,
          -0.06,
          0.06
        );
        state.bodyYaw = THREE.MathUtils.damp(state.bodyYaw, targetBodyYaw, 2.2, dt);
        state.bodyPitch = THREE.MathUtils.damp(state.bodyPitch, targetBodyPitch, 2.2, dt);

        mascot.bodyGroup.rotation.set(state.bodyPitch, state.bodyYaw, 0);
        mascot.bodyGroup.position.y = 0.16 + idleBreath * 0.014;

        // Arms counterbalance breathing and wave on greet
        mascot.leftArmGroup.rotation.z = 0.04 + idleBreath * 0.025;
        mascot.leftArmGroup.rotation.x = -state.bodyYaw * 0.25;
        mascot.rightArmGroup.rotation.z =
          -0.04 - idleBreath * 0.025 - greetWave * 0.85;
        mascot.rightArmGroup.rotation.x = state.bodyYaw * 0.25 - greetWave * 0.35;

        // Delicate orbital halo slow turn
        mascot.haloRing.rotation.z = t * 0.22;
        mascot.haloRing.position.y = 0.72 + Math.sin(t * 1.1) * 0.018;

        // Natural periodic blink controller
        if (!state.isBlinking && t >= state.nextBlinkAt) {
          state.isBlinking = true;
          state.blinkProgress = 0;
        }
        let blinkAmount = 0;
        if (state.isBlinking) {
          state.blinkProgress += dt / 0.16;
          if (state.blinkProgress >= 1) {
            state.isBlinking = false;
            state.blinkProgress = 0;
            state.nextBlinkAt = t + 3.2 + Math.random() * 2.4;
          } else {
            blinkAmount = Math.sin(state.blinkProgress * Math.PI);
          }
        }
        const lidClosure = Math.max(blinkAmount, greetSquint * 0.45);
        for (const eye of [mascot.leftEye, mascot.rightEye]) {
          eye.eyelidTop.scale.y = Math.max(0.001, lidClosure * 1.05);
          eye.eyelidTop.position.y = 0.13 - lidClosure * 0.068;
          eye.eyelidBottom.scale.y = Math.max(0.001, lidClosure * 0.85);
          eye.eyelidBottom.position.y = -0.13 + lidClosure * 0.056;
        }
      }

      renderer.render(scene, camera);
    }

    function tick() {
      if (isDisposed || !isLoopRunning) return;
      stepAndRender(performance.now());
      if (!isLoopRunning) return;
      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        rafId = requestAnimationFrame(tick);
      }
    }

    function scheduleNextTick() {
      if (isDisposed || !isLoopRunning) return;
      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        rafId = requestAnimationFrame(tick);
      }
    }

    function syncRunningState() {
      const shouldRun =
        !isDisposed && !contextLost && !document.hidden && inViewport;
      if (shouldRun && !isLoopRunning) {
        isLoopRunning = true;
        lastTimestamp = performance.now();
        scheduleNextTick();
      } else if (!shouldRun && isLoopRunning) {
        stopLoop();
      }
    }

    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        inViewport = Boolean(entry?.isIntersecting);
        syncRunningState();
      },
      { threshold: 0.05 }
    );
    intersectionObserver.observe(mountEl);

    const handleVisibilityChange = () => {
      syncRunningState();
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    // Draw initial crisp frame immediately & start loop
    stepAndRender(performance.now());
    callbacksRef.current.onReady?.();
    syncRunningState();

    return () => {
      isDisposed = true;
      stopLoop();
      if (touchResetTimerRef.current !== null) {
        window.clearTimeout(touchResetTimerRef.current);
      }
      intersectionObserver.disconnect();
      resizeObserver.disconnect();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pointermove', handlePointerMove);
      document.documentElement.removeEventListener(
        'mouseleave',
        handleDocumentMouseLeave
      );
      window.removeEventListener('blur', handleDocumentMouseLeave);
      mountEl.removeEventListener('touchstart', handleTouchMove);
      mountEl.removeEventListener('touchmove', handleTouchMove);
      mountEl.removeEventListener('touchend', handleTouchEnd);
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      canvas.removeEventListener('webglcontextrestored', handleContextRestored);

      mascot.dispose();
      envTarget?.dispose();
      renderer.dispose();
      if (canvas.parentNode === mountEl) {
        mountEl.removeChild(canvas);
      }
    };
  }, []);

  return (
    <div
      ref={mountRef}
      className="w-full h-full cursor-pointer"
      onClick={() => {
        greetStartRef.current = performance.now();
      }}
    />
  );
}
