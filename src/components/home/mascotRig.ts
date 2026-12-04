import * as THREE from 'three';

export interface EyeRig {
  root: THREE.Group;
  pupilGroup: THREE.Group;
  eyelidTop: THREE.Mesh;
  eyelidBottom: THREE.Mesh;
}

export interface MascotRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  neckGroup: THREE.Group;
  leftArmGroup: THREE.Group;
  rightArmGroup: THREE.Group;
  browGroup: THREE.Group;
  haloRing: THREE.Mesh;
  baseAccentRing: THREE.Mesh;
  leftEye: EyeRig;
  rightEye: EyeRig;
  dispose: () => void;
}

function createRadialShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 128, 14, 128, 128, 122);
    grad.addColorStop(0, 'rgba(0, 42, 58, 0.34)');
    grad.addColorStop(0.48, 'rgba(0, 59, 79, 0.16)');
    grad.addColorStop(0.78, 'rgba(0, 59, 79, 0.05)');
    grad.addColorStop(1, 'rgba(0, 59, 79, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createEyeIrisTexture(
  maxAnisotropy: number,
  lightweight = false
): THREE.CanvasTexture {
  const size = lightweight ? 256 : 512;
  const scale = size / 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.scale(scale, scale);
    const cx = 256;
    const cy = 256;

    // Deep optical marine backdrop
    ctx.fillStyle = '#002333';
    ctx.fillRect(0, 0, 512, 512);

    // Outer radiant cyan-teal iris glow (#00b2d4 -> #8ef6ff) for magnetic eye presence
    const irisGrad = ctx.createRadialGradient(cx, cy, 42, cx, cy, 240);
    irisGrad.addColorStop(0, '#001018');
    irisGrad.addColorStop(0.28, '#00384f');
    irisGrad.addColorStop(0.5, '#008cb8');
    irisGrad.addColorStop(0.76, '#00d2f0');
    irisGrad.addColorStop(0.92, '#a3f6ff');
    irisGrad.addColorStop(1, '#00749c');
    ctx.fillStyle = irisGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, 238, 0, Math.PI * 2);
    ctx.fill();

    // Precision technical iris ticks for intelligent depth
    ctx.save();
    ctx.translate(cx, cy);
    for (let i = 0; i < 24; i += 1) {
      const isMajor = i % 3 === 0;
      ctx.rotate((Math.PI * 2) / 24);
      ctx.strokeStyle = isMajor ? 'rgba(240, 252, 255, 0.85)' : 'rgba(130, 242, 255, 0.52)';
      ctx.lineWidth = isMajor ? 5 : 2.5;
      ctx.beginPath();
      ctx.moveTo(0, isMajor ? 128 : 148);
      ctx.lineTo(0, 206);
      ctx.stroke();
    }
    ctx.restore();

    // Crisp luminous outer iris ring
    ctx.strokeStyle = '#bdf8ff';
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.arc(cx, cy, 208, 0, Math.PI * 2);
    ctx.stroke();

    // Deep centered pupil core
    ctx.fillStyle = '#000e16';
    ctx.beginPath();
    ctx.arc(cx, cy, 94, 0, Math.PI * 2);
    ctx.fill();

    // Subtle secondary inner reflection ring
    ctx.strokeStyle = 'rgba(0, 178, 212, 0.55)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, 94, 0, Math.PI * 2);
    ctx.stroke();

    // Crisp off-axis studio catchlight glints for lifelike focus
    ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
    ctx.beginPath();
    ctx.arc(cx - 46, cy - 48, 26, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(214, 248, 255, 0.78)';
    ctx.beginPath();
    ctx.arc(cx + 42, cy + 44, 11, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAnisotropy);
  return tex;
}

function createRoundedRectShape(width: number, height: number, radius: number): THREE.Shape {
  const shape = new THREE.Shape();
  const hw = width / 2;
  const hh = height / 2;
  const r = Math.min(radius, hw * 0.9, hh * 0.9);
  shape.moveTo(-hw + r, -hh);
  shape.lineTo(hw - r, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
  shape.lineTo(hw, hh - r);
  shape.quadraticCurveTo(hw, hh, hw - r, hh);
  shape.lineTo(-hw + r, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
  shape.lineTo(-hw, -hh + r);
  shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  return shape;
}

function createWChevronShape(): THREE.Shape {
  // Architectural precision 'W' crest proportional to WPCarePoint chest housing
  const s = new THREE.Shape();
  s.moveTo(-0.155, 0.085);
  s.lineTo(-0.112, 0.085);
  s.lineTo(-0.068, -0.042);
  s.lineTo(-0.022, 0.068);
  s.lineTo(0.022, 0.068);
  s.lineTo(0.068, -0.042);
  s.lineTo(0.112, 0.085);
  s.lineTo(0.155, 0.085);
  s.lineTo(0.092, -0.092);
  s.lineTo(0.046, -0.092);
  s.lineTo(0.0, 0.015);
  s.lineTo(-0.046, -0.092);
  s.lineTo(-0.092, -0.092);
  s.closePath();
  return s;
}

export function buildMascotRig(maxAnisotropy = 4, lightweight = false): MascotRig {
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    textures.push(t);
    return t;
  };

  // Curated WPCarePoint Material Library (calibrated roughness & metalness contrast >= 0.25)
  const ceramicWhiteMat = trackMat(
    lightweight
      ? new THREE.MeshStandardMaterial({
          color: 0xf7f9fa,
          roughness: 0.26,
          metalness: 0.05,
        })
      : new THREE.MeshPhysicalMaterial({
          color: 0xf7f9fa,
          roughness: 0.28,
          metalness: 0.04,
          clearcoat: 0.65,
          clearcoatRoughness: 0.16,
        })
  );

  const primaryTealMat = trackMat(
    lightweight
      ? new THREE.MeshStandardMaterial({
          color: 0x00749c,
          roughness: 0.34,
          metalness: 0.16,
        })
      : new THREE.MeshPhysicalMaterial({
          color: 0x00749c,
          roughness: 0.34,
          metalness: 0.18,
          clearcoat: 0.45,
          clearcoatRoughness: 0.22,
        })
  );

  const deepMarineMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x003b4f,
      roughness: 0.42,
      metalness: lightweight ? 0.32 : 0.52,
    })
  );

  const brushedAlloyMat = trackMat(
    lightweight
      ? new THREE.MeshStandardMaterial({
          color: 0xd4e0e6,
          roughness: 0.28,
          metalness: 0.38,
        })
      : new THREE.MeshPhysicalMaterial({
          color: 0xd4e0e6,
          roughness: 0.22,
          metalness: 0.86,
          anisotropy: 0.55,
        })
  );

  const visorGlassMat = trackMat(
    lightweight
      ? new THREE.MeshStandardMaterial({
          color: 0x001b26,
          roughness: 0.14,
          metalness: 0.15,
        })
      : new THREE.MeshPhysicalMaterial({
          color: 0x001b26,
          roughness: 0.12,
          metalness: 0.22,
          clearcoat: 0.95,
          clearcoatRoughness: 0.06,
        })
  );

  const accentCyanMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x00b2d4,
      emissive: 0x00749c,
      emissiveIntensity: 0.38,
      roughness: 0.2,
      metalness: lightweight ? 0.25 : 0.4,
    })
  );

  const eyelidMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x002432,
      roughness: 0.28,
      metalness: 0.15,
    })
  );

  const irisTex = trackTex(createEyeIrisTexture(maxAnisotropy, lightweight));
  const irisMat = trackMat(
    lightweight
      ? new THREE.MeshStandardMaterial({
          map: irisTex,
          emissive: 0x00a8cc,
          emissiveMap: irisTex,
          emissiveIntensity: 0.85,
          roughness: 0.12,
          metalness: 0.04,
        })
      : new THREE.MeshPhysicalMaterial({
          map: irisTex,
          emissive: 0x00a8cc,
          emissiveMap: irisTex,
          emissiveIntensity: 0.82,
          roughness: 0.1,
          metalness: 0.04,
          clearcoat: 0.98,
          clearcoatRoughness: 0.04,
        })
  );

  const shadowTex = trackTex(createRadialShadowTexture());
  const shadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.5,
    })
  );

  const haloMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x00b2d4,
      emissive: 0x00749c,
      emissiveIntensity: 0.2,
      roughness: 0.25,
      metalness: 0.75,
      transparent: true,
      opacity: 0.32,
    })
  );

  const root = new THREE.Group();

  // 1. Contact Shadow Grounding Plane (prevents floating appearance)
  const shadowPlane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2.6, 2.6)), shadowMat);
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.004;
  root.add(shadowPlane);

  // 2. Grounded Architectural Pedestal Base (LatheGeometry, y = 0 flush)
  const plinthPoints = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.76, 0.0),
    new THREE.Vector2(0.78, 0.03),
    new THREE.Vector2(0.72, 0.09),
    new THREE.Vector2(0.62, 0.115),
    new THREE.Vector2(0.0, 0.115),
  ];
  const plinthMesh = new THREE.Mesh(
    trackGeo(new THREE.LatheGeometry(plinthPoints, 56)),
    deepMarineMat
  );
  plinthMesh.castShadow = true;
  plinthMesh.receiveShadow = true;
  root.add(plinthMesh);

  const plinthTopCap = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.58, 0.62, 0.038, 48)),
    brushedAlloyMat
  );
  plinthTopCap.position.y = 0.125;
  plinthTopCap.receiveShadow = true;
  root.add(plinthTopCap);

  const baseAccentRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.615, 0.012, 16, 64)),
    accentCyanMat
  );
  baseAccentRing.rotation.x = Math.PI / 2;
  baseAccentRing.position.y = 0.116;
  root.add(baseAccentRing);

  // 3. Body / Torso Assembly (pivots from pedestal waist gimbal)
  const bodyGroup = new THREE.Group();
  bodyGroup.position.set(0, 0.16, 0);
  root.add(bodyGroup);

  const waistCollar = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.24, 0.28, 0.12, 36)),
    deepMarineMat
  );
  waistCollar.position.y = 0.06;
  bodyGroup.add(waistCollar);

  // Sculpted tapered ceramic torso
  const torsoProfile = [
    new THREE.Vector2(0.0, 0.09),
    new THREE.Vector2(0.27, 0.1),
    new THREE.Vector2(0.42, 0.24),
    new THREE.Vector2(0.47, 0.48),
    new THREE.Vector2(0.43, 0.69),
    new THREE.Vector2(0.29, 0.8),
    new THREE.Vector2(0.0, 0.81),
  ];
  const torsoGeo = trackGeo(new THREE.LatheGeometry(torsoProfile, 52));
  torsoGeo.scale(1.08, 1.0, 0.84); // Ergonomic broad shoulders, slim front-to-back depth
  const torsoMesh = new THREE.Mesh(torsoGeo, ceramicWhiteMat);
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;
  bodyGroup.add(torsoMesh);

  // Upper teal shoulder yoke collar
  const shoulderYoke = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.275, 0.028, 16, 48)),
    primaryTealMat
  );
  shoulderYoke.rotation.x = Math.PI / 2;
  shoulderYoke.scale.set(1.06, 0.88, 1);
  shoulderYoke.position.set(0, 0.77, 0);
  bodyGroup.add(shoulderYoke);

  // Chest architectural emblem plate & W-chevron crest
  const chestPlateShape = createRoundedRectShape(0.44, 0.3, 0.09);
  const chestPlateGeo = trackGeo(
    new THREE.ExtrudeGeometry(chestPlateShape, {
      depth: 0.035,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.015,
      bevelSegments: 4,
      curveSegments: 16,
    })
  );
  chestPlateGeo.center();
  const chestPlate = new THREE.Mesh(chestPlateGeo, deepMarineMat);
  chestPlate.position.set(0, 0.47, 0.375);
  chestPlate.castShadow = true;
  bodyGroup.add(chestPlate);

  const crestGeo = trackGeo(
    new THREE.ExtrudeGeometry(createWChevronShape(), {
      depth: 0.018,
      bevelEnabled: true,
      bevelThickness: 0.004,
      bevelSize: 0.004,
      bevelSegments: 2,
    })
  );
  crestGeo.center();
  const crestMesh = new THREE.Mesh(crestGeo, accentCyanMat);
  crestMesh.position.set(0, 0.47, 0.408);
  bodyGroup.add(crestMesh);

  // 4. Sculpted Side Arms / Stabilisers (left & right articulated groups)
  const buildArm = (side: -1 | 1): THREE.Group => {
    const armPivot = new THREE.Group();
    armPivot.position.set(side * 0.51, 0.62, 0.02);

    const jointRing = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.09, 0.09, 0.075, 28)),
      brushedAlloyMat
    );
    jointRing.rotation.z = Math.PI / 2;
    armPivot.add(jointRing);

    const jointCap = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.052, 0.052, 0.095, 24)),
      primaryTealMat
    );
    jointCap.rotation.z = Math.PI / 2;
    armPivot.add(jointCap);

    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.03, -0.02, 0.0),
      new THREE.Vector3(side * 0.11, -0.17, 0.04),
      new THREE.Vector3(side * 0.09, -0.37, 0.09),
    ]);
    const armTube = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(armCurve, 24, 0.062, 18, false)),
      ceramicWhiteMat
    );
    armTube.castShadow = true;
    armPivot.add(armTube);

    const handTip = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.064, 24, 20)),
      primaryTealMat
    );
    handTip.position.set(side * 0.09, -0.375, 0.09);
    handTip.scale.set(0.95, 1.15, 0.95);
    handTip.castShadow = true;
    armPivot.add(handTip);

    return armPivot;
  };

  const leftArmGroup = buildArm(-1);
  const rightArmGroup = buildArm(1);
  bodyGroup.add(leftArmGroup);
  bodyGroup.add(rightArmGroup);

  // 5. Articulated Neck Column
  const neckGroup = new THREE.Group();
  neckGroup.position.set(0, 0.81, 0.01);
  bodyGroup.add(neckGroup);

  const neckShaft = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.125, 0.15, 0.2, 32)),
    brushedAlloyMat
  );
  neckShaft.position.y = 0.09;
  neckGroup.add(neckShaft);

  const neckGasket = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.145, 0.02, 12, 32)),
    deepMarineMat
  );
  neckGasket.rotation.x = Math.PI / 2;
  neckGasket.position.y = 0.085;
  neckGroup.add(neckGasket);

  // 6. Sculpted Head Assembly (pivots smoothly at neck gimbal)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.23, 0.01);
  neckGroup.add(headGroup);

  // Ceramic rounded architectural head enclosure
  const headShape = createRoundedRectShape(1.18, 0.78, 0.28);
  const headGeo = trackGeo(
    new THREE.ExtrudeGeometry(headShape, {
      depth: 0.64,
      bevelEnabled: true,
      bevelThickness: 0.15,
      bevelSize: 0.11,
      bevelSegments: 8,
      curveSegments: 24,
    })
  );
  headGeo.center();
  const headShell = new THREE.Mesh(headGeo, ceramicWhiteMat);
  headShell.position.y = 0.25;
  headShell.castShadow = true;
  headShell.receiveShadow = true;
  headGroup.add(headShell);

  // Subtle top crown crest / sensor cap
  const crownCap = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.22, 0.28, 0.055, 36)),
    brushedAlloyMat
  );
  crownCap.scale.set(1.4, 1, 0.75);
  crownCap.position.set(0, 0.79, -0.02);
  headGroup.add(crownCap);

  // Twin side sensor ear-pods (#00749c trim + brushed silver cap)
  for (const side of [-1, 1] as const) {
    const podRim = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.165, 0.165, 0.08, 32)),
      primaryTealMat
    );
    podRim.rotation.z = Math.PI / 2;
    podRim.position.set(side * 0.72, 0.26, 0.0);
    podRim.castShadow = true;
    headGroup.add(podRim);

    const podCap = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.115, 0.135, 0.06, 32)),
      brushedAlloyMat
    );
    podCap.rotation.z = Math.PI / 2;
    podCap.position.set(side * 0.76, 0.26, 0.0);
    headGroup.add(podCap);

    const podCore = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.048, 0.048, 0.072, 20)),
      accentCyanMat
    );
    podCore.rotation.z = Math.PI / 2;
    podCore.position.set(side * 0.768, 0.26, 0.0);
    headGroup.add(podCore);
  }

  // Front Optical Visor Bezel + Smoked Glass Screen
  const visorBezelShape = createRoundedRectShape(1.04, 0.56, 0.21);
  const visorBezelGeo = trackGeo(
    new THREE.ExtrudeGeometry(visorBezelShape, {
      depth: 0.055,
      bevelEnabled: true,
      bevelThickness: 0.022,
      bevelSize: 0.022,
      bevelSegments: 4,
      curveSegments: 22,
    })
  );
  visorBezelGeo.center();
  const visorBezel = new THREE.Mesh(visorBezelGeo, primaryTealMat);
  visorBezel.position.set(0, 0.25, 0.435);
  headGroup.add(visorBezel);

  const visorGlassShape = createRoundedRectShape(0.95, 0.47, 0.18);
  const visorGlassGeo = trackGeo(
    new THREE.ExtrudeGeometry(visorGlassShape, {
      depth: 0.036,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.01,
      bevelSegments: 4,
      curveSegments: 22,
    })
  );
  visorGlassGeo.center();
  const visorGlass = new THREE.Mesh(visorGlassGeo, visorGlassMat);
  visorGlass.position.set(0, 0.25, 0.462);
  headGroup.add(visorGlass);

  // Subtle expressive brow ridge over visor
  const browGroup = new THREE.Group();
  browGroup.position.set(0, 0.56, 0.47);
  headGroup.add(browGroup);
  const browCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.34, -0.02, 0),
    new THREE.Vector3(0, 0.025, 0.02),
    new THREE.Vector3(0.34, -0.02, 0),
  ]);
  const browMesh = new THREE.Mesh(
    trackGeo(new THREE.TubeGeometry(browCurve, 24, 0.013, 10, false)),
    accentCyanMat
  );
  browGroup.add(browMesh);

  // 7. Expressive Dual Eye Assemblies (independent eye saccades BEFORE head turns!)
  const irisRadius = 0.138;
  const irisSphereGeo = trackGeo(
    new THREE.SphereGeometry(irisRadius, 36, 24, 0, Math.PI * 2, 0, Math.PI * 0.48)
  );
  const irisPosAttr = irisSphereGeo.attributes.position;
  const irisUvAttr = irisSphereGeo.attributes.uv;
  for (let i = 0; i < irisPosAttr.count; i += 1) {
    const vx = irisPosAttr.getX(i);
    const vz = irisPosAttr.getZ(i);
    irisUvAttr.setXY(
      i,
      0.5 + vx / (irisRadius * 2.08),
      0.5 + -vz / (irisRadius * 2.08)
    );
  }
  irisUvAttr.needsUpdate = true;

  const buildEye = (xOffset: number): EyeRig => {
    const eyeRoot = new THREE.Group();
    eyeRoot.position.set(xOffset, 0.255, 0.494);
    headGroup.add(eyeRoot);

    // Subtle luminous cyan socket halo collar so eyes remain vivid against smoked glass visor
    const socketRing = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.146, 0.009, 14, 36)),
      accentCyanMat
    );
    socketRing.position.z = 0.004;
    eyeRoot.add(socketRing);

    // Rotating + slightly translating pupil/iris eyeball group
    const pupilGroup = new THREE.Group();
    pupilGroup.position.z = 0.008;
    eyeRoot.add(pupilGroup);

    const irisDisc = new THREE.Mesh(irisSphereGeo, irisMat);
    // Orient sphere pole (+Y) directly forward along +Z and scale depth so it forms a sleek convex optical lens
    irisDisc.rotation.x = Math.PI / 2;
    irisDisc.scale.set(1, 0.36, 1);
    pupilGroup.add(irisDisc);

    // Upper and lower eyelid shutters positioned clear of open eye
    const eyelidGeo = trackGeo(new THREE.PlaneGeometry(0.32, 0.17));
    const eyelidTop = new THREE.Mesh(eyelidGeo, eyelidMat);
    eyelidTop.position.set(0, 0.142, 0.068);
    eyelidTop.scale.y = 0.001;
    eyeRoot.add(eyelidTop);

    const eyelidBottom = new THREE.Mesh(eyelidGeo, eyelidMat);
    eyelidBottom.position.set(0, -0.142, 0.068);
    eyelidBottom.scale.y = 0.001;
    eyeRoot.add(eyelidBottom);

    return {
      root: eyeRoot,
      pupilGroup,
      eyelidTop,
      eyelidBottom,
    };
  };

  const leftEye = buildEye(-0.225);
  const rightEye = buildEye(0.225);

  // Subtle expressive friendly mouth/telemetry arc inside lower visor
  const mouthCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.075, 0.014, 0),
    new THREE.Vector3(0, -0.012, 0.006),
    new THREE.Vector3(0.075, 0.014, 0),
  ]);
  const mouthArc = new THREE.Mesh(
    trackGeo(new THREE.TubeGeometry(mouthCurve, 20, 0.009, 8, false)),
    accentCyanMat
  );
  mouthArc.position.set(0, 0.092, 0.494);
  headGroup.add(mouthArc);

  // 8. Delicate Architectural Orbital Ring around torso silhouette
  const haloRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.88, 0.008, 12, 80)),
    haloMat
  );
  haloRing.position.set(0, 0.72, -0.05);
  haloRing.rotation.x = Math.PI * 0.44;
  haloRing.rotation.y = -0.18;
  root.add(haloRing);

  return {
    root,
    bodyGroup,
    headGroup,
    neckGroup,
    leftArmGroup,
    rightArmGroup,
    browGroup,
    haloRing,
    baseAccentRing,
    leftEye,
    rightEye,
    dispose: () => {
      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
      for (const t of textures) t.dispose();
    },
  };
}
