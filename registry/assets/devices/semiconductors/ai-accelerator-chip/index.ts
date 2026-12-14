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
  normalizeAssetGroup,
  type SceneAssetFactory,
  type SceneAssetInstance,
} from '../../../../../src/core/index.js';

export interface AiAcceleratorChipParams extends Record<string, unknown> {
  substrateColor: string;
  glowColor: string;
  explodeLift: number;
  showHeatsink: boolean;
}

export const defaultParams: AiAcceleratorChipParams = {
  substrateColor: '#0e2824',
  glowColor: '#38bdf8',
  explodeLift: 0.24,
  showHeatsink: true,
};

function createSiliconDieTexture(glowColor: string): THREE.Texture {
  return createProceduralCanvasTexture(
    512,
    512,
    (ctx, w, h) => {
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, '#0f172a');
      grad.addColorStop(0.5, '#1e293b');
      grad.addColorStop(1, '#0c1222');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Tensor Core tile array lithography grid
      const cols = 8;
      const rows = 8;
      const pad = 28;
      const cellW = (w - pad * 2) / cols;
      const cellH = (h - pad * 2) / rows;

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = pad + c * cellW + 4;
          const y = pad + r * cellH + 4;
          const cw = cellW - 8;
          const ch = cellH - 8;
          ctx.fillStyle = (r + c) % 2 === 0 ? 'rgba(56, 189, 248, 0.16)' : 'rgba(129, 140, 248, 0.14)';
          ctx.fillRect(x, y, cw, ch);
          ctx.strokeStyle = glowColor;
          ctx.globalAlpha = 0.55;
          ctx.lineWidth = 1.5;
          ctx.strokeRect(x, y, cw, ch);

          // Micro bus lines inside each SM core
          ctx.globalAlpha = 0.25;
          for (let k = 1; k < 4; k++) {
            ctx.beginPath();
            ctx.moveTo(x + (cw * k) / 4, y + 3);
            ctx.lineTo(x + (cw * k) / 4, y + ch - 3);
            ctx.stroke();
          }
          ctx.globalAlpha = 1;
        }
      }

      // Central high-speed NVLink / interconnect spine
      ctx.fillStyle = glowColor;
      ctx.globalAlpha = 0.85;
      ctx.fillRect(w * 0.5 - 4, pad, 8, h - pad * 2);
      ctx.fillRect(pad, h * 0.5 - 4, w - pad * 2, 8);
      ctx.globalAlpha = 1;
    },
    '#16253b',
  );
}

export function createAiAcceleratorChip(
  inputParams: Partial<AiAcceleratorChipParams> = {},
): SceneAssetInstance<AiAcceleratorChipParams> {
  const params: AiAcceleratorChipParams = { ...defaultParams, ...inputParams };

  const W = 0.86;
  const D = 0.86;
  const pcbH = 0.042;

  const assembly = new THREE.Group();
  assembly.name = 'ai-accelerator-chip-assembly';

  const pcbMat = new THREE.MeshPhysicalMaterial({
    color: params.substrateColor,
    metalness: 0.15,
    roughness: 0.34,
    clearcoat: 0.65,
    clearcoatRoughness: 0.18,
    envMapIntensity: 1.05,
  });
  const goldMat = PBRMaterials.polishedMetal('#e6b95c', 0.12);
  const nickelFrameMat = PBRMaterials.brushedTitanium('#b6bec9', 71);
  const copperMat = PBRMaterials.copperHeatsink('#cf7b4b');
  const darkFinMat = PBRMaterials.matteChassisMetal('#171c26', 0.34);
  const hbmCapMat = PBRMaterials.anodizedAluminum('#6e7889', 0.22);
  const smdBodyMat = PBRMaterials.matteChassisMetal('#2a231c', 0.45);
  const dieTex = createSiliconDieTexture(params.glowColor);
  const dieMat = new THREE.MeshPhysicalMaterial({
    map: dieTex,
    emissive: new THREE.Color(params.glowColor),
    emissiveMap: dieTex,
    emissiveIntensity: 0.72,
    metalness: 0.82,
    roughness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    iridescence: 0.85,
    iridescenceIOR: 1.55,
    envMapIntensity: 1.6,
  });
  const accentLedMat = PBRMaterials.emissiveAccent(params.glowColor, 2.2);

  // 1. Multi-layer Substrate PCB resting cleanly on y = 0
  const pcbGeom = createRoundedSlabGeometry(W, pcbH, D, {
    cornerRadius: 0.028,
    bevelSize: 0.005,
    bevelThickness: 0.005,
    bevelSegments: 4,
  });
  const pcbMesh = new THREE.Mesh(pcbGeom, pcbMat);
  pcbMesh.position.y = pcbH * 0.5;
  assembly.add(pcbMesh);

  // Gold perimeter BGA edge contact strips
  const traceStripLong = new THREE.BoxGeometry(W - 0.12, 0.0025, 0.012);
  const traceStripSide = new THREE.BoxGeometry(0.012, 0.0025, D - 0.12);
  for (const s of [-1, 1]) {
    const tZ = new THREE.Mesh(traceStripLong, goldMat);
    tZ.position.set(0, pcbH + 0.001, s * (D * 0.5 - 0.032));
    assembly.add(tZ);

    const tX = new THREE.Mesh(traceStripSide, goldMat);
    tX.position.set(s * (W * 0.5 - 0.032), pcbH + 0.001, 0);
    assembly.add(tX);
  }

  // Corner mounting standoffs + Pin-1 gold indicator triangle
  const standoffGeom = createChamferedCylinderGeometry(0.028, 0.03, 0.024, { bevel: 0.003, radialSegments: 24 });
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const post = new THREE.Mesh(standoffGeom, nickelFrameMat);
      post.position.set(sx * (W * 0.5 - 0.068), pcbH + 0.011, sz * (D * 0.5 - 0.068));
      assembly.add(post);
    }
  }

  // 2. Interposer Silicon Base Layer
  const interposerH = 0.018;
  const interposer = new THREE.Mesh(
    createRoundedSlabGeometry(0.58, interposerH, 0.56, { cornerRadius: 0.014, bevelSize: 0.003 }),
    darkFinMat,
  );
  interposer.position.y = pcbH + interposerH * 0.5;
  assembly.add(interposer);

  // 3. Brushed Nickel Perimeter Retention Frame (4 mitered bars around interposer)
  const frameBarH = 0.026;
  const frameOuter = 0.65;
  const barThickness = 0.036;
  const barLong = createRoundedSlabGeometry(frameOuter, frameBarH, barThickness, {
    cornerRadius: 0.006,
    bevelSize: 0.0025,
  });
  const barShort = createRoundedSlabGeometry(barThickness, frameBarH, frameOuter - barThickness * 2, {
    cornerRadius: 0.006,
    bevelSize: 0.0025,
  });
  for (const s of [-1, 1]) {
    const fz = new THREE.Mesh(barLong, nickelFrameMat);
    fz.position.set(0, pcbH + frameBarH * 0.5, s * (frameOuter * 0.5 - barThickness * 0.5));
    assembly.add(fz);

    const fx = new THREE.Mesh(barShort, nickelFrameMat);
    fx.position.set(s * (frameOuter * 0.5 - barThickness * 0.5), pcbH + frameBarH * 0.5, 0);
    assembly.add(fx);
  }

  // 4. Central Exposed Iridescent Silicon Logic Die (Dual-reticle stitched tensor die)
  const dieY = pcbH + interposerH;
  const dieH = 0.022;
  for (const dx of [-0.072, 0.072]) {
    const dieBlock = new THREE.Mesh(
      createRoundedSlabGeometry(0.136, dieH, 0.34, { cornerRadius: 0.005, bevelSize: 0.002 }),
      dieMat,
    );
    dieBlock.position.set(dx, dieY + dieH * 0.5, 0);
    assembly.add(dieBlock);
  }

  // Glowing silicon interconnect bridge between dual dies
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.016, 0.32), accentLedMat);
  bridge.position.set(0, dieY + 0.01, 0);
  assembly.add(bridge);

  // 5. Eight Stacked HBM3e Memory Modules (4 left, 4 right of central die)
  const hbmGeom = createRoundedSlabGeometry(0.088, 0.024, 0.072, {
    cornerRadius: 0.004,
    bevelSize: 0.002,
  });
  for (const sx of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const hz = -0.135 + i * 0.09;
      const hbm = new THREE.Mesh(hbmGeom, hbmCapMat);
      hbm.position.set(sx * 0.215, dieY + 0.012, hz);
      assembly.add(hbm);
    }
  }

  // 6. Instanced Precision SMD Ceramic Capacitors around Substrate Perimeter
  const smdGeom = new THREE.BoxGeometry(0.024, 0.012, 0.012);
  const smdPositions: Array<[number, number, number]> = [];
  for (let i = 0; i < 12; i++) {
    const t = -0.275 + i * 0.05;
    smdPositions.push([t, pcbH + 0.006, 0.365]);
    smdPositions.push([t, pcbH + 0.006, -0.365]);
    smdPositions.push([0.365, pcbH + 0.006, t]);
    smdPositions.push([-0.365, pcbH + 0.006, t]);
  }
  const smdInst = new THREE.InstancedMesh(smdGeom, smdBodyMat, smdPositions.length);
  const capEndGeom = new THREE.BoxGeometry(0.026, 0.011, 0.008);
  const smdCaps = new THREE.InstancedMesh(capEndGeom, goldMat, smdPositions.length);
  const dummy = new THREE.Object3D();
  smdPositions.forEach(([x, y, z], idx) => {
    dummy.position.set(x, y, z);
    dummy.rotation.y = Math.abs(x) > Math.abs(z) ? Math.PI / 2 : 0;
    dummy.updateMatrix();
    smdInst.setMatrixAt(idx, dummy.matrix);
    smdCaps.setMatrixAt(idx, dummy.matrix);
  });
  smdInst.instanceMatrix.needsUpdate = true;
  smdCaps.instanceMatrix.needsUpdate = true;
  assembly.add(smdInst);
  assembly.add(smdCaps);

  // 7. Explodable Sculpted Copper & Matte-Black Vapor Chamber Heatsink Assembly
  const heatsinkGroup = new THREE.Group();
  heatsinkGroup.name = 'vapor-chamber-heatsink';
  const hsBaseY = dieY + dieH + 0.01;

  // Copper coldplate base
  const coldplate = new THREE.Mesh(
    createRoundedSlabGeometry(0.56, 0.018, 0.52, { cornerRadius: 0.014, bevelSize: 0.003 }),
    copperMat,
  );
  coldplate.position.y = 0.009;
  heatsinkGroup.add(coldplate);

  // 15 parallel precision anodized heatsink fins
  const finCount = 15;
  const finGeom = createBeveledBoxGeometry(0.52, 0.072, 0.009, {
    cornerRadius: 0.002,
    bevelSize: 0.001,
  });
  for (let i = 0; i < finCount; i++) {
    const fz = -0.224 + i * (0.448 / (finCount - 1));
    const fin = new THREE.Mesh(finGeom, i === 0 || i === finCount - 1 ? nickelFrameMat : darkFinMat);
    fin.position.set(0, 0.054, fz);
    heatsinkGroup.add(fin);
  }

  // Twin copper heatpipes running perpendicular through fins
  const pipeGeom = createChamferedCylinderGeometry(0.012, 0.012, 0.56, { bevel: 0.003, radialSegments: 20 });
  pipeGeom.rotateX(Math.PI / 2);
  for (const px of [-0.14, 0.14]) {
    const pipe = new THREE.Mesh(pipeGeom, copperMat);
    pipe.position.set(px, 0.058, 0);
    heatsinkGroup.add(pipe);
  }

  // Top sculpted brushed accent bar with glowing status strip
  const topAccent = new THREE.Mesh(
    createRoundedSlabGeometry(0.18, 0.012, 0.48, { cornerRadius: 0.008, bevelSize: 0.002 }),
    nickelFrameMat,
  );
  topAccent.position.set(0, 0.094, 0);
  heatsinkGroup.add(topAccent);

  const glowStrip = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.004, 0.42), accentLedMat);
  glowStrip.position.set(0, 0.101, 0);
  heatsinkGroup.add(glowStrip);

  heatsinkGroup.visible = Boolean(params.showHeatsink);
  // Start slightly lifted at hero rest pose so BOTH silicon die and vapor chamber show clearly!
  const heroLift = clamp(params.explodeLift, 0, 0.55) * 0.65;
  heatsinkGroup.position.y = hsBaseY + heroLift;
  assembly.add(heatsinkGroup);

  const { root, bounds } = normalizeAssetGroup(assembly, {
    targetMaxExtent: 1.0,
    scaleToFit: true,
  });
  root.name = 'openassets-3d:ai-accelerator-chip';

  return {
    id: 'ai-accelerator-chip',
    group: root,
    params,
    bounds,
    update(time: number, progress: number) {
      const p = clamp(progress, 0, 1);
      const liftMax = clamp(params.explodeLift, 0, 0.55);
      // Smooth exploded-view lift wave: rests low -> lifts to reveal silicon -> settles
      const liftWave = Math.sin(p * Math.PI);
      heatsinkGroup.visible = Boolean(params.showHeatsink);
      heatsinkGroup.position.y = hsBaseY + liftMax * (0.18 + 0.82 * easeInOutCubic(liftWave));
      dieMat.emissiveIntensity = 0.92 + 0.42 * (0.5 + 0.5 * Math.sin(time * 2.2 + p * Math.PI * 4));
      root.rotation.y = -0.4 + easeInOutCubic(p) * Math.PI * 0.65;
    },
    dispose() {
      disposeObject3D(root);
    },
  };
}

export const aiAcceleratorChipFactory: SceneAssetFactory<AiAcceleratorChipParams> = {
  id: 'ai-accelerator-chip',
  defaultParams,
  create: createAiAcceleratorChip,
};

export default aiAcceleratorChipFactory;
