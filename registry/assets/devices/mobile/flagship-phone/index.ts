import * as THREE from 'three';
import {
  PBRMaterials,
  clamp,
  createBeveledBoxGeometry,
  createChamferedCylinderGeometry,
  createMachinedRingGeometry,
  createProceduralCanvasTexture,
  disposeObject3D,
  easeInOutCubic,
  normalizeAssetGroup,
  type SceneAssetFactory,
  type SceneAssetInstance,
} from '../../../../../src/core/index.js';

export interface FlagshipPhoneParams extends Record<string, unknown> {
  bodyColor: string;
  accentColor: string;
  screenBrightness: number;
  hoverAmplitude: number;
  turntableTurns: number;
}

export const defaultParams: FlagshipPhoneParams = {
  bodyColor: '#8d9299',
  accentColor: '#38bdf8',
  screenBrightness: 1.08,
  hoverAmplitude: 0.025,
  turntableTurns: 1,
};

function createPhoneScreenTexture(accentColor: string): THREE.Texture {
  return createProceduralCanvasTexture(
    720,
    1560,
    (ctx, w, h) => {
      // Deep obsidian OLED background with subtle aurora wave
      const bg = ctx.createLinearGradient(0, 0, w, h);
      bg.addColorStop(0, '#070b14');
      bg.addColorStop(0.45, '#0f172a');
      bg.addColorStop(1, '#090d16');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Subtle glowing volumetric rings
      const g1 = ctx.createRadialGradient(w * 0.68, h * 0.28, 20, w * 0.68, h * 0.28, 360);
      g1.addColorStop(0, accentColor);
      g1.addColorStop(0.4, 'rgba(56, 189, 248, 0.28)');
      g1.addColorStop(1, 'rgba(7, 11, 20, 0)');
      ctx.fillStyle = g1;
      ctx.fillRect(0, 0, w, h);

      const g2 = ctx.createRadialGradient(w * 0.22, h * 0.68, 10, w * 0.22, h * 0.68, 320);
      g2.addColorStop(0, 'rgba(139, 92, 246, 0.48)');
      g2.addColorStop(1, 'rgba(7, 11, 20, 0)');
      ctx.fillStyle = g2;
      ctx.fillRect(0, 0, w, h);

      // Dynamic Island capsule
      ctx.fillStyle = '#030407';
      ctx.beginPath();
      ctx.roundRect(w * 0.5 - 102, 42, 204, 54, 27);
      ctx.fill();

      // Status bar time & signal
      ctx.fillStyle = '#f8fafc';
      ctx.font = '600 32px -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.fillText('9:41', 56, 80);

      // Battery glyph
      ctx.strokeStyle = 'rgba(248,250,252,0.85)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(w - 116, 56, 54, 26, 7);
      ctx.stroke();
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(w - 110, 62, 40, 14);

      // Hero clock display
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(248,250,252,0.72)';
      ctx.font = '500 30px -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.fillText('SCENE STUDIO · PRO', w / 2, 210);

      ctx.fillStyle = '#ffffff';
      ctx.font = '700 156px -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.fillText('09:41', w / 2, 368);

      // Glassmorphic telemetry card 1
      ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(48, 490, w - 96, 360, 40);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = 'rgba(226, 232, 240, 0.72)';
      ctx.font = '600 24px -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.fillText('RENDER TELEMETRY', 84, 548);

      ctx.fillStyle = '#ffffff';
      ctx.font = '700 68px -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.fillText('4K · 60fps', 84, 632);

      // Deterministic sparkline curve inside card
      ctx.beginPath();
      ctx.strokeStyle = accentColor;
      ctx.lineWidth = 6;
      const pts = [0.22, 0.35, 0.31, 0.56, 0.49, 0.74, 0.68, 0.92, 0.85, 0.96];
      pts.forEach((v, i) => {
        const px = 84 + (i / (pts.length - 1)) * (w - 168);
        const py = 795 - v * 125;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();

      // Dual metric tiles
      const tileW = (w - 120) / 2;
      for (let i = 0; i < 2; i++) {
        const tx = 48 + i * (tileW + 24);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.07)';
        ctx.beginPath();
        ctx.roundRect(tx, 888, tileW, 250, 36);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = 'rgba(148, 163, 184, 0.9)';
        ctx.font = '600 22px -apple-system, BlinkMacSystemFont, sans-serif';
        ctx.fillText(i === 0 ? 'WEBGPU PT' : 'PBR TIER', tx + 32, 944);

        ctx.fillStyle = i === 0 ? accentColor : '#f8fafc';
        ctx.font = '700 58px -apple-system, BlinkMacSystemFont, sans-serif';
        ctx.fillText(i === 0 ? '64 spp' : 'S-Class', tx + 32, 1028);

        ctx.fillStyle = 'rgba(226,232,240,0.65)';
        ctx.font = '500 22px -apple-system, BlinkMacSystemFont, sans-serif';
        ctx.fillText(i === 0 ? 'Deterministic' : '1m Normalized', tx + 32, 1084);
      }

      // Dock bar
      ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
      ctx.beginPath();
      ctx.roundRect(56, h - 220, w - 112, 134, 48);
      ctx.fill();
      const dockColors = ['#38bdf8', '#818cf8', '#34d399', '#f59e0b'];
      dockColors.forEach((col, i) => {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.roundRect(96 + i * 144, h - 192, 88, 88, 24);
        ctx.fill();
      });

      // Home indicator pill
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath();
      ctx.roundRect(w * 0.5 - 125, h - 42, 250, 10, 5);
      ctx.fill();
    },
    '#0b1220',
  );
}

export function createFlagshipPhone(
  inputParams: Partial<FlagshipPhoneParams> = {},
): SceneAssetInstance<FlagshipPhoneParams> {
  const params: FlagshipPhoneParams = { ...defaultParams, ...inputParams };

  // Real flagship proportions: ~76.7mm x 159.9mm x 8.25mm scaled cleanly
  const W = 0.48;
  const H = 1.0;
  const D = 0.054;

  const assembly = new THREE.Group();
  assembly.name = 'flagship-phone-assembly';

  const pivot = new THREE.Group();
  pivot.name = 'phone-motion-pivot';
  assembly.add(pivot);

  const titaniumMat = PBRMaterials.brushedTitanium(params.bodyColor, 42);
  const darkTitaniumMat = PBRMaterials.brushedTitanium('#4d5259', 88);
  const backGlassMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(params.bodyColor).multiplyScalar(0.55),
    metalness: 0.12,
    roughness: 0.32,
    clearcoat: 0.72,
    clearcoatRoughness: 0.14,
    envMapIntensity: 1.15,
  });
  const bezelGlassMat = PBRMaterials.clearcoatLacquer('#090b10', 0.06);
  const lensHousingMat = PBRMaterials.matteChassisMetal('#0b0e14', 0.26);
  const chromeRingMat = PBRMaterials.polishedMetal(params.bodyColor, 0.1);
  const sapphireGlassMat = PBRMaterials.opticalGlass({
    color: '#d8e8ff',
    roughness: 0.02,
    ior: 1.76,
    thickness: 0.03,
    iridescence: 0.65,
  });
  const lensInnerOpticMat = new THREE.MeshPhysicalMaterial({
    color: '#0e172a',
    metalness: 0.4,
    roughness: 0.06,
    clearcoat: 1.0,
    iridescence: 0.9,
    iridescenceIOR: 1.45,
    envMapIntensity: 1.8,
  });
  const screenTex = createPhoneScreenTexture(params.accentColor);
  const screenMat = PBRMaterials.oledScreen(screenTex, clamp(params.screenBrightness, 0.2, 2.5));

  // 1. Machined Titanium Unibody Frame
  const frameGeom = createBeveledBoxGeometry(W, H, D, {
    cornerRadius: 0.072,
    bevelSize: 0.0085,
    bevelThickness: 0.0085,
    bevelSegments: 5,
    curveSegments: 24,
  });
  const frameMesh = new THREE.Mesh(frameGeom, titaniumMat);
  frameMesh.name = 'titanium-frame';
  pivot.add(frameMesh);

  // 2. Front Black Ceramic Shield Glass Bezel
  const frontGlassGeom = createBeveledBoxGeometry(W - 0.018, H - 0.018, 0.006, {
    cornerRadius: 0.064,
    bevelSize: 0.002,
    bevelThickness: 0.002,
    bevelSegments: 3,
    curveSegments: 20,
  });
  const frontGlass = new THREE.Mesh(frontGlassGeom, bezelGlassMat);
  frontGlass.position.z = D * 0.5 - 0.0018;
  pivot.add(frontGlass);

  // 3. Active OLED Display Surface (flush with ceramic glass)
  const screenW = W - 0.038;
  const screenH = H - 0.038;
  const screenShape = new THREE.Shape();
  const sr = 0.054;
  const shw = screenW / 2;
  const shh = screenH / 2;
  screenShape.moveTo(-shw + sr, -shh);
  screenShape.lineTo(shw - sr, -shh);
  screenShape.quadraticCurveTo(shw, -shh, shw, -shh + sr);
  screenShape.lineTo(shw, shh - sr);
  screenShape.quadraticCurveTo(shw, shh, shw - sr, shh);
  screenShape.lineTo(-shw + sr, shh);
  screenShape.quadraticCurveTo(-shw, shh, -shw, shh - sr);
  screenShape.lineTo(-shw, -shh + sr);
  screenShape.quadraticCurveTo(-shw, -shh, -shw + sr, -shh);

  const screenGeom = new THREE.ShapeGeometry(screenShape, 20);
  // Normalize UVs cleanly to [0, 1]
  const posAttr = screenGeom.getAttribute('position');
  const uvArr = new Float32Array(posAttr.count * 2);
  for (let i = 0; i < posAttr.count; i++) {
    uvArr[i * 2] = (posAttr.getX(i) + shw) / screenW;
    uvArr[i * 2 + 1] = (posAttr.getY(i) + shh) / screenH;
  }
  screenGeom.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
  const screenMesh = new THREE.Mesh(screenGeom, screenMat);
  screenMesh.position.z = D * 0.5 + 0.0016;
  pivot.add(screenMesh);

  // Earpiece micro-slit above Dynamic Island
  const earGeom = createBeveledBoxGeometry(0.072, 0.005, 0.002, {
    cornerRadius: 0.002,
    bevelSize: 0.0005,
  });
  const earMesh = new THREE.Mesh(earGeom, lensHousingMat);
  earMesh.position.set(0, H * 0.5 - 0.014, D * 0.5 + 0.0015);
  pivot.add(earMesh);

  // 4. Frosted Textured Back Glass Inset
  const backGlassGeom = createBeveledBoxGeometry(W - 0.022, H - 0.022, 0.005, {
    cornerRadius: 0.062,
    bevelSize: 0.0018,
    bevelThickness: 0.0018,
    bevelSegments: 3,
    curveSegments: 20,
  });
  const backGlass = new THREE.Mesh(backGlassGeom, backGlassMat);
  backGlass.position.z = -D * 0.5 + 0.0014;
  pivot.add(backGlass);

  // 5. Raised Frosted Camera Plateau (top-right when viewing rear -> -X on +Z front space)
  const islandSize = 0.215;
  const islandDepth = 0.015;
  const islandGeom = createBeveledBoxGeometry(islandSize, islandSize, islandDepth, {
    cornerRadius: 0.044,
    bevelSize: 0.005,
    bevelThickness: 0.004,
    bevelSegments: 4,
    curveSegments: 20,
  });
  const islandMesh = new THREE.Mesh(islandGeom, backGlassMat);
  const islandX = W * 0.5 - islandSize * 0.5 - 0.036;
  const islandY = H * 0.5 - islandSize * 0.5 - 0.036;
  const islandZ = -D * 0.5 - islandDepth * 0.42;
  islandMesh.position.set(islandX, islandY, islandZ);
  pivot.add(islandMesh);

  // Triple Pro Camera Modules (Triangular arrangement)
  const lensOffsets: Array<[number, number]> = [
    [-0.048, 0.048],
    [-0.048, -0.048],
    [0.048, 0.0],
  ];
  const outerRingGeom = createMachinedRingGeometry(0.043, 0.034, 0.016, {
    bevel: 0.0022,
    segments: 48,
  });
  const barrelGeom = createChamferedCylinderGeometry(0.034, 0.034, 0.013, {
    bevel: 0.0015,
    radialSegments: 40,
  });
  barrelGeom.rotateX(Math.PI / 2);

  const innerOpticGeom = new THREE.SphereGeometry(0.019, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.45);
  innerOpticGeom.rotateX(-Math.PI / 2);

  const lensCoverGeom = new THREE.CylinderGeometry(0.0335, 0.0335, 0.002, 40);
  lensCoverGeom.rotateX(Math.PI / 2);

  for (const [ox, oy] of lensOffsets) {
    const lx = islandX + ox;
    const ly = islandY + oy;
    const lz = islandZ - islandDepth * 0.5 - 0.0055;

    const ring = new THREE.Mesh(outerRingGeom, chromeRingMat);
    ring.position.set(lx, ly, lz);
    pivot.add(ring);

    const barrel = new THREE.Mesh(barrelGeom, lensHousingMat);
    barrel.position.set(lx, ly, lz + 0.002);
    pivot.add(barrel);

    const optic = new THREE.Mesh(innerOpticGeom, lensInnerOpticMat);
    optic.position.set(lx, ly, lz + 0.003);
    pivot.add(optic);

    const cover = new THREE.Mesh(lensCoverGeom, sapphireGlassMat);
    cover.position.set(lx, ly, lz - 0.0072);
    pivot.add(cover);
  }

  // LiDAR Scanner & True Tone Flash on Camera Plateau
  const lidarGeom = new THREE.CylinderGeometry(0.017, 0.017, 0.003, 32);
  lidarGeom.rotateX(Math.PI / 2);
  const lidarMesh = new THREE.Mesh(lidarGeom, lensHousingMat);
  lidarMesh.position.set(islandX + 0.048, islandY - 0.064, islandZ - islandDepth * 0.5 - 0.0008);
  pivot.add(lidarMesh);

  const flashMat = PBRMaterials.emissiveAccent('#fef3c7', 0.55);
  const flashGeom = new THREE.CylinderGeometry(0.015, 0.015, 0.003, 32);
  flashGeom.rotateX(Math.PI / 2);
  const flashMesh = new THREE.Mesh(flashGeom, flashMat);
  flashMesh.position.set(islandX + 0.048, islandY + 0.064, islandZ - islandDepth * 0.5 - 0.0008);
  pivot.add(flashMesh);

  // 6. Machined Side Buttons (Action + Volume Up/Down on left, Power on right)
  const addSideButton = (x: number, y: number, h: number) => {
    const btnGeom = createBeveledBoxGeometry(0.009, h, 0.015, {
      cornerRadius: 0.003,
      bevelSize: 0.0018,
      bevelThickness: 0.0018,
    });
    const btn = new THREE.Mesh(btnGeom, titaniumMat);
    btn.position.set(x, y, 0);
    pivot.add(btn);
  };
  addSideButton(-W * 0.5 - 0.0022, 0.24, 0.044); // Action button
  addSideButton(-W * 0.5 - 0.0022, 0.145, 0.072); // Volume Up
  addSideButton(-W * 0.5 - 0.0022, 0.055, 0.072); // Volume Down
  addSideButton(W * 0.5 + 0.0022, 0.11, 0.115); // Side Power button

  // Subtle antenna band inlays on left & right rails
  const antennaGeom = new THREE.BoxGeometry(0.004, 0.009, D * 0.62);
  for (const sx of [-1, 1]) {
    for (const sy of [0.38, -0.38]) {
      const band = new THREE.Mesh(antennaGeom, darkTitaniumMat);
      band.position.set(sx * (W * 0.5 - 0.001), sy, 0);
      pivot.add(band);
    }
  }

  // Bottom USB-C Port & Speaker Micro-Perforations
  const usbcGeom = createBeveledBoxGeometry(0.054, 0.005, 0.017, {
    cornerRadius: 0.006,
    bevelSize: 0.001,
  });
  const usbcPort = new THREE.Mesh(usbcGeom, lensHousingMat);
  usbcPort.position.set(0, -H * 0.5 + 0.001, 0);
  pivot.add(usbcPort);

  const dotGeom = new THREE.CylinderGeometry(0.0032, 0.0032, 0.004, 12);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const hole = new THREE.Mesh(dotGeom, lensHousingMat);
      hole.position.set(side * (0.068 + i * 0.014), -H * 0.5 + 0.001, 0);
      pivot.add(hole);
    }
  }

  // Slight dramatic hero lean so front & edge highlights catch studio softboxes
  pivot.rotation.set(-0.06, -0.22, 0.02);

  const { root, bounds } = normalizeAssetGroup(assembly, {
    targetMaxExtent: 1.0,
    scaleToFit: true,
    yOffset: 0.02,
  });
  root.name = 'openassets-3d:flagship-phone';

  const baseY = assembly.position.y;

  return {
    id: 'flagship-phone',
    group: root,
    params,
    bounds,
    update(time: number, progress: number) {
      const p = clamp(progress, 0, 1);
      const eased = easeInOutCubic(p);
      const turns = typeof params.turntableTurns === 'number' ? params.turntableTurns : 1;
      const amp = typeof params.hoverAmplitude === 'number' ? params.hoverAmplitude : 0.025;
      // Offset phase so canonical showcase beat (p=0.55) presents the crisp front OLED display at 3/4 keynote angle
      pivot.rotation.y = -0.26 + (eased - 0.573) * Math.PI * 2 * turns;
      pivot.rotation.x = -0.05 + Math.sin(p * Math.PI * 2) * 0.06;
      assembly.position.y = baseY + Math.sin(time * 1.4 + p * Math.PI * 2) * amp;
    },
    dispose() {
      disposeObject3D(root);
    },
  };
}

export const flagshipPhoneFactory: SceneAssetFactory<FlagshipPhoneParams> = {
  id: 'flagship-phone',
  defaultParams,
  create: createFlagshipPhone,
};

export default flagshipPhoneFactory;
