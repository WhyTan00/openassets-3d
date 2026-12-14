import * as THREE from 'three';
import {
  PBRMaterials,
  clamp,
  createBeveledBoxGeometry,
  createChamferedCylinderGeometry,
  createProceduralCanvasTexture,
  createRoundedSlabGeometry,
  disposeObject3D,
  easeInOutCubic,
  lerp,
  normalizeAssetGroup,
  type SceneAssetFactory,
  type SceneAssetInstance,
} from '../../../../../src/core/index.js';

export interface UltrabookLaptopParams extends Record<string, unknown> {
  chassisColor: string;
  accentColor: string;
  openAngleDeg: number;
  animateLid: boolean;
  screenBrightness: number;
}

export const defaultParams: UltrabookLaptopParams = {
  chassisColor: '#c7ccd4',
  accentColor: '#38bdf8',
  openAngleDeg: 108,
  animateLid: true,
  screenBrightness: 1.05,
};

function createLaptopScreenTexture(accentColor: string): THREE.Texture {
  return createProceduralCanvasTexture(
    1440,
    900,
    (ctx, w, h) => {
      // Deep studio IDE background
      ctx.fillStyle = '#090d16';
      ctx.fillRect(0, 0, w, h);

      // Top macOS-style bar
      ctx.fillStyle = '#111827';
      ctx.fillRect(0, 0, w, 46);
      const dots = ['#ef4444', '#f59e0b', '#22c55e'];
      dots.forEach((c, i) => {
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.arc(32 + i * 24, 23, 7, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.fillStyle = '#94a3b8';
      ctx.font = '600 18px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillText('OpenAssets-3D studio — flagship-reveal.ts', 120, 29);

      // Left code editor pane
      ctx.fillStyle = '#0d1320';
      ctx.fillRect(20, 66, 540, 580);
      ctx.strokeStyle = 'rgba(148,163,184,0.16)';
      ctx.lineWidth = 2;
      ctx.strokeRect(20, 66, 540, 580);

      const codeLines = [
        ['import', ' { createFlagshipPhone } ', 'from', " './3d/phone'"],
        ['import', ' { createStudioRig } ', 'from', " './3d/core'"],
        ['', '', '', ''],
        ['export function', ' renderFrame(frame: number) {'],
        ['  const', ' progress = frame / 180;'],
        ['  const', ' phone = createFlagshipPhone({'],
        ['    bodyColor:', " '#8d9299',"],
        ['    accentColor:', ` '${accentColor}',`],
        ['  });'],
        ['  phone.update(frame / 60, progress);'],
        ['  return', ' studio.capture({ mode: "pathtraced" });'],
        ['}'],
      ];

      ctx.font = '500 20px ui-monospace, SFMono-Regular, Menlo, monospace';
      codeLines.forEach((tokens, idx) => {
        const y = 112 + idx * 42;
        ctx.fillStyle = '#475569';
        ctx.fillText(String(idx + 1).padStart(2, ' '), 38, y);
        let x = 82;
        tokens.forEach((tok, tIdx) => {
          ctx.fillStyle =
            tIdx === 0 ? '#c084fc' : tIdx === 2 ? '#38bdf8' : tok.includes("'") ? '#34d399' : '#e2e8f0';
          ctx.fillText(tok, x, y);
          x += ctx.measureText(tok).width;
        });
      });

      // Right 3D viewport pane
      const vx = 584;
      const vy = 66;
      const vw = w - vx - 24;
      const vh = 580;
      const grad = ctx.createRadialGradient(vx + vw * 0.52, vy + vh * 0.44, 24, vx + vw * 0.52, vy + vh * 0.44, 380);
      grad.addColorStop(0, 'rgba(56, 189, 248, 0.25)');
      grad.addColorStop(0.55, '#111827');
      grad.addColorStop(1, '#070b14');
      ctx.fillStyle = grad;
      ctx.fillRect(vx, vy, vw, vh);
      ctx.strokeStyle = 'rgba(148,163,184,0.22)';
      ctx.strokeRect(vx, vy, vw, vh);

      // Stylized 3D wireframe prism & glowing core inside viewport
      const cx = vx + vw * 0.5;
      const cy = vy + vh * 0.47;
      ctx.strokeStyle = accentColor;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx, cy - 150);
      ctx.lineTo(cx + 145, cy - 55);
      ctx.lineTo(cx + 145, cy + 95);
      ctx.lineTo(cx, cy + 165);
      ctx.lineTo(cx - 145, cy + 95);
      ctx.lineTo(cx - 145, cy - 55);
      ctx.closePath();
      ctx.stroke();

      ctx.strokeStyle = 'rgba(226, 232, 240, 0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy - 150);
      ctx.lineTo(cx, cy + 165);
      ctx.moveTo(cx - 145, cy - 55);
      ctx.lineTo(cx, cy + 18);
      ctx.lineTo(cx + 145, cy - 55);
      ctx.stroke();

      // Viewport HUD badge
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.beginPath();
      ctx.roundRect(vx + 22, vy + 20, 260, 42, 10);
      ctx.fill();
      ctx.fillStyle = accentColor;
      ctx.font = '600 17px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillText('● WEBGPU PT · 64 SPP', vx + 40, vy + 47);

      // Bottom keyframe timeline track
      ctx.fillStyle = '#0d1320';
      ctx.fillRect(20, 668, w - 40, 206);
      ctx.strokeStyle = 'rgba(148,163,184,0.16)';
      ctx.strokeRect(20, 668, w - 40, 206);

      const tracks = [
        { label: 'CAMERA DOLLY', color: '#38bdf8', start: 0.08, end: 0.88 },
        { label: 'LID REVEAL', color: '#818cf8', start: 0.14, end: 0.62 },
        { label: 'STUDIO RIM', color: '#34d399', start: 0.28, end: 0.94 },
      ];
      tracks.forEach((tr, idx) => {
        const ty = 716 + idx * 48;
        ctx.fillStyle = '#94a3b8';
        ctx.font = '600 15px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.fillText(tr.label, 42, ty + 18);

        const barX = 220;
        const barW = w - 270;
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.roundRect(barX, ty, barW, 26, 7);
        ctx.fill();

        ctx.fillStyle = tr.color;
        ctx.beginPath();
        ctx.roundRect(barX + barW * tr.start, ty + 3, barW * (tr.end - tr.start), 20, 5);
        ctx.fill();
      });

      // Playhead line
      const px = 220 + (w - 270) * 0.46;
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(px, 684);
      ctx.lineTo(px, 862);
      ctx.stroke();
    },
    '#090d16',
  );
}

export function createUltrabookLaptop(
  inputParams: Partial<UltrabookLaptopParams> = {},
): SceneAssetInstance<UltrabookLaptopParams> {
  const params: UltrabookLaptopParams = { ...defaultParams, ...inputParams };

  const W = 0.96;
  const D = 0.66;
  const baseH = 0.032;
  const lidH = 0.61;
  const lidT = 0.015;

  const assembly = new THREE.Group();
  assembly.name = 'ultrabook-laptop-assembly';

  const aluminumMat = PBRMaterials.anodizedAluminum(params.chassisColor, 0.25);
  const darkRecessMat = PBRMaterials.matteChassisMetal('#161920', 0.48);
  const keycapMat = PBRMaterials.matteChassisMetal('#14171f', 0.42);
  const rubberMat = new THREE.MeshStandardMaterial({ color: '#111318', roughness: 0.85, metalness: 0.05 });
  const trackpadMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(params.chassisColor).multiplyScalar(0.94),
    metalness: 0.55,
    roughness: 0.2,
    clearcoat: 0.65,
    clearcoatRoughness: 0.12,
  });
  const bezelGlassMat = PBRMaterials.clearcoatLacquer('#07090d', 0.05);
  const screenTex = createLaptopScreenTexture(params.accentColor);
  const screenMat = PBRMaterials.oledScreen(screenTex, clamp(params.screenBrightness, 0.2, 2.2));
  const backlightMat = PBRMaterials.emissiveAccent('#bae6fd', 0.16);

  // 1. Four low-profile rubber feet resting on y = 0
  const footH = 0.008;
  const footGeom = createChamferedCylinderGeometry(0.032, 0.034, footH, { bevel: 0.002, radialSegments: 24 });
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const foot = new THREE.Mesh(footGeom, rubberMat);
      foot.position.set(sx * (W * 0.5 - 0.09), footH * 0.5, sz * (D * 0.5 - 0.08));
      assembly.add(foot);
    }
  }

  // 2. Unibody Base Deck
  const baseCenterY = footH + baseH * 0.5;
  const baseGeom = createRoundedSlabGeometry(W, baseH, D, {
    cornerRadius: 0.036,
    bevelSize: 0.0055,
    bevelThickness: 0.0055,
    bevelSegments: 4,
    curveSegments: 20,
  });
  const baseMesh = new THREE.Mesh(baseGeom, aluminumMat);
  baseMesh.position.y = baseCenterY;
  assembly.add(baseMesh);

  const deckTopY = footH + baseH;

  // Front thumb opening notch indentation
  const notchGeom = createRoundedSlabGeometry(0.14, 0.006, 0.022, { cornerRadius: 0.006, bevelSize: 0.001 });
  const notchMesh = new THREE.Mesh(notchGeom, darkRecessMat);
  notchMesh.position.set(0, deckTopY - 0.003, D * 0.5 - 0.008);
  assembly.add(notchMesh);

  // 3. Recessed Keyboard Well + Subtle Under-glow Plate
  const kbW = 0.72;
  const kbD = 0.285;
  const kbCenterZ = -0.055;
  const kbWellGeom = createRoundedSlabGeometry(kbW, 0.004, kbD, { cornerRadius: 0.012, bevelSize: 0.001 });
  const kbWell = new THREE.Mesh(kbWellGeom, darkRecessMat);
  kbWell.position.set(0, deckTopY - 0.0012, kbCenterZ);
  assembly.add(kbWell);

  const glowPlaneGeom = new THREE.PlaneGeometry(kbW - 0.02, kbD - 0.02);
  glowPlaneGeom.rotateX(-Math.PI / 2);
  const glowPlane = new THREE.Mesh(glowPlaneGeom, backlightMat);
  glowPlane.position.set(0, deckTopY + 0.001, kbCenterZ);
  assembly.add(glowPlane);

  // 4. Instanced Beveled Chiclet Keycaps (5 rows × 14 cols + wide spacebar)
  const keyRows = 5;
  const keyCols = 14;
  const keyGeom = createRoundedSlabGeometry(0.043, 0.005, 0.043, {
    cornerRadius: 0.004,
    bevelSize: 0.001,
    bevelThickness: 0.001,
    bevelSegments: 2,
  });
  const keyCount = keyRows * keyCols;
  const keysInstanced = new THREE.InstancedMesh(keyGeom, keycapMat, keyCount);
  const dummy = new THREE.Object3D();
  let kIdx = 0;
  for (let r = 0; r < keyRows; r++) {
    for (let c = 0; c < keyCols; c++) {
      // Leave spacebar center slots slightly merged visually via dedicated spacebar
      const x = -kbW * 0.5 + 0.036 + c * ((kbW - 0.072) / (keyCols - 1));
      const z = kbCenterZ - kbD * 0.5 + 0.032 + r * ((kbD - 0.064) / (keyRows - 1));
      const isSpaceGap = r === 4 && c >= 4 && c <= 9;
      dummy.position.set(x, isSpaceGap ? deckTopY - 0.01 : deckTopY + 0.0032, z);
      dummy.scale.set(1, r === 0 ? 0.72 : 1, r === 0 ? 0.65 : 1);
      dummy.updateMatrix();
      keysInstanced.setMatrixAt(kIdx++, dummy.matrix);
    }
  }
  keysInstanced.instanceMatrix.needsUpdate = true;
  assembly.add(keysInstanced);

  // Dedicated spacebar
  const spaceGeom = createRoundedSlabGeometry(0.28, 0.005, 0.043, {
    cornerRadius: 0.004,
    bevelSize: 0.001,
    bevelThickness: 0.001,
  });
  const spaceMesh = new THREE.Mesh(spaceGeom, keycapMat);
  spaceMesh.position.set(0, deckTopY + 0.0032, kbCenterZ + kbD * 0.5 - 0.032);
  assembly.add(spaceMesh);

  // 5. Speaker Grille Strips Flanking Keyboard
  const spkGeom = createRoundedSlabGeometry(0.056, 0.002, kbD - 0.01, { cornerRadius: 0.006, bevelSize: 0.0005 });
  for (const sx of [-1, 1]) {
    const spk = new THREE.Mesh(spkGeom, darkRecessMat);
    spk.position.set(sx * (kbW * 0.5 + 0.056), deckTopY + 0.0004, kbCenterZ);
    assembly.add(spk);
  }

  // 6. Force-Touch Precision Glass Trackpad
  const tpGeom = createRoundedSlabGeometry(0.32, 0.0025, 0.195, {
    cornerRadius: 0.014,
    bevelSize: 0.0008,
    bevelThickness: 0.0008,
  });
  const trackpad = new THREE.Mesh(tpGeom, trackpadMat);
  trackpad.position.set(0, deckTopY + 0.0006, 0.205);
  assembly.add(trackpad);

  // 7. Side Thunderbolt USB-C & Audio Ports
  const portGeom = createBeveledBoxGeometry(0.006, 0.009, 0.028, { cornerRadius: 0.003, bevelSize: 0.001 });
  for (const zPos of [-0.17, -0.12]) {
    const portL = new THREE.Mesh(portGeom, darkRecessMat);
    portL.position.set(-W * 0.5 + 0.001, baseCenterY, zPos);
    assembly.add(portL);
  }
  const portR = new THREE.Mesh(portGeom, darkRecessMat);
  portR.position.set(W * 0.5 - 0.001, baseCenterY, -0.15);
  assembly.add(portR);

  // 8. Rear Hinge Clutch Barrel
  const hingeZ = -D * 0.5 + 0.022;
  const hingeY = deckTopY + 0.002;
  const hingeGeom = createChamferedCylinderGeometry(0.011, 0.011, W * 0.62, { bevel: 0.002, radialSegments: 24 });
  hingeGeom.rotateZ(Math.PI / 2);
  const hingeBarrel = new THREE.Mesh(hingeGeom, darkRecessMat);
  hingeBarrel.position.set(0, hingeY, hingeZ);
  assembly.add(hingeBarrel);

  // 9. Articulated Display Lid Assembly (pivots cleanly around hinge!)
  const lidPivot = new THREE.Group();
  lidPivot.name = 'lid-hinge-pivot';
  lidPivot.position.set(0, hingeY, hingeZ);
  assembly.add(lidPivot);

  const lidShellGeom = createBeveledBoxGeometry(W, lidH, lidT, {
    cornerRadius: 0.034,
    bevelSize: 0.004,
    bevelThickness: 0.0035,
    bevelSegments: 4,
    curveSegments: 20,
  });
  const lidShell = new THREE.Mesh(lidShellGeom, aluminumMat);
  lidShell.position.set(0, lidH * 0.5 + 0.006, 0);
  lidPivot.add(lidShell);

  // Front Black Glass Display Bezel
  const bezelGeom = createBeveledBoxGeometry(W - 0.014, lidH - 0.014, 0.003, {
    cornerRadius: 0.028,
    bevelSize: 0.001,
    bevelThickness: 0.001,
  });
  const bezelMesh = new THREE.Mesh(bezelGeom, bezelGlassMat);
  bezelMesh.position.set(0, lidH * 0.5 + 0.006, lidT * 0.5 + 0.0006);
  lidPivot.add(bezelMesh);

  // Active Display Surface
  const dispW = W - 0.056;
  const dispH = lidH - 0.068;
  const dispGeom = new THREE.PlaneGeometry(dispW, dispH);
  const dispMesh = new THREE.Mesh(dispGeom, screenMat);
  dispMesh.position.set(0, lidH * 0.5 + 0.012, lidT * 0.5 + 0.0024);
  lidPivot.add(dispMesh);

  // Camera Notch at top-center of display
  const camNotchGeom = new THREE.BoxGeometry(0.088, 0.018, 0.002);
  const camNotch = new THREE.Mesh(camNotchGeom, bezelGlassMat);
  camNotch.position.set(0, lidH - 0.029, lidT * 0.5 + 0.0028);
  lidPivot.add(camNotch);

  // Set default hero open angle before normalizing bounds so bounding box reflects open laptop!
  const setLidOpenDeg = (deg: number) => {
    const clampedDeg = clamp(deg, 0, 132);
    // 0 deg = closed flat forward (+PI/2 around X), 90 deg = upright (0), 108 deg = tilted slightly back (-18 deg)
    lidPivot.rotation.x = THREE.MathUtils.degToRad(90 - clampedDeg);
  };
  setLidOpenDeg(params.openAngleDeg);

  const { root, bounds } = normalizeAssetGroup(assembly, {
    targetMaxExtent: 1.0,
    scaleToFit: true,
  });
  root.name = 'openassets-3d:ultrabook-laptop';

  return {
    id: 'ultrabook-laptop',
    group: root,
    params,
    bounds,
    update(_time: number, progress: number) {
      const p = clamp(progress, 0, 1);
      if (params.animateLid) {
        // Smooth keynote open from 22 deg -> target openAngleDeg -> subtle breathing settle
        const openEase = easeInOutCubic(clamp(p / 0.55, 0, 1));
        const angle = lerp(24, params.openAngleDeg, openEase);
        setLidOpenDeg(angle);
      } else {
        setLidOpenDeg(params.openAngleDeg);
      }
      // Subtle showcase yaw
      root.rotation.y = (easeInOutCubic(p) - 0.5) * 0.52;
    },
    dispose() {
      disposeObject3D(root);
    },
  };
}

export const ultrabookLaptopFactory: SceneAssetFactory<UltrabookLaptopParams> = {
  id: 'ultrabook-laptop',
  defaultParams,
  create: createUltrabookLaptop,
};

export default ultrabookLaptopFactory;
