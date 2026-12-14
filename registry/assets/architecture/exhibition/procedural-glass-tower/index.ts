import * as THREE from 'three';
import {
  PBRMaterials,
  clamp,
  createBeveledBoxGeometry,
  createRoundedSlabGeometry,
  disposeObject3D,
  easeInOutCubic,
  normalizeAssetGroup,
  type SceneAssetFactory,
  type SceneAssetInstance,
} from '../../../../../src/core/index.js';

export interface ProceduralGlassTowerParams extends Record<string, unknown> {
  floors: number;
  glassTint: string;
  mullionColor: string;
  interiorGlowColor: string;
}

export const defaultParams: ProceduralGlassTowerParams = {
  floors: 12,
  glassTint: '#a5d8ff',
  mullionColor: '#c5a268',
  interiorGlowColor: '#ffe4b5',
};

/**
 * Modular setback floor-stacking architectural generator adapted from Albert Juhé Lluveras's
 * `Aljullu/threejs-procedural-building-generator` (MIT License), upgraded with honed travertine
 * plaza steps, bronze curtain-wall mullions, and physically based architectural glazing.
 */
export function createProceduralGlassTower(
  inputParams: Partial<ProceduralGlassTowerParams> = {},
): SceneAssetInstance<ProceduralGlassTowerParams> {
  const params: ProceduralGlassTowerParams = { ...defaultParams, ...inputParams };
  const totalFloors = Math.max(6, Math.min(18, Math.round(params.floors)));

  const assembly = new THREE.Group();
  assembly.name = 'procedural-glass-tower-assembly';

  const stoneMat = PBRMaterials.honedStone({
    seed: 615,
    baseColor: [215, 208, 198],
    veinColor: [176, 168, 155],
    repeat: [2, 2],
  });
  const darkSlateMat = PBRMaterials.matteChassisMetal('#1c222d', 0.4);
  const bronzeMat = PBRMaterials.brushedTitanium(params.mullionColor, 83);
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: params.glassTint,
    metalness: 0.14,
    roughness: 0.08,
    transmission: 0.62,
    ior: 1.52,
    thickness: 0.14,
    transparent: true,
    opacity: 0.85,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    envMapIntensity: 1.45,
  });
  const warmCoreMat = PBRMaterials.emissiveAccent(params.interiorGlowColor, 1.35);

  // 1. Two-Tier Honed Travertine Architectural Plaza resting on y = 0
  const plazaH = 0.09;
  const plaza1 = new THREE.Mesh(
    createRoundedSlabGeometry(1.75, plazaH * 0.55, 1.75, { cornerRadius: 0.04, bevelSize: 0.008 }),
    stoneMat,
  );
  plaza1.position.y = plazaH * 0.275;
  assembly.add(plaza1);

  const plaza2 = new THREE.Mesh(
    createRoundedSlabGeometry(1.48, plazaH * 0.45, 1.48, { cornerRadius: 0.032, bevelSize: 0.007 }),
    darkSlateMat,
  );
  plaza2.position.y = plazaH * 0.775;
  assembly.add(plaza2);

  // 2. Parametric Setback Tower Floor Stack (3 architectural setback tiers)
  const floorH = 0.115;
  const slabT = 0.018;
  let curY = plazaH;

  const tiers = [
    { endFloor: Math.floor(totalFloors * 0.42), w: 0.96, d: 0.96 },
    { endFloor: Math.floor(totalFloors * 0.76), w: 0.78, d: 0.78 },
    { endFloor: totalFloors, w: 0.6, d: 0.6 },
  ];

  const glowCoreMeshes: THREE.Mesh[] = [];

  for (let f = 0; f < totalFloors; f++) {
    const tierSpec = tiers.find((t) => f < t.endFloor) ?? tiers[tiers.length - 1];
    const w = tierSpec.w;
    const d = tierSpec.d;

    // Horizontal cantilevered floor slab spandrel
    const slab = new THREE.Mesh(
      createRoundedSlabGeometry(w + 0.04, slabT, d + 0.04, { cornerRadius: 0.018, bevelSize: 0.003 }),
      f % 3 === 0 ? bronzeMat : stoneMat,
    );
    slab.position.y = curY + floorH - slabT * 0.5;
    assembly.add(slab);

    // Outer optical curtain-wall glazing box
    const glazeH = floorH - slabT;
    const glaze = new THREE.Mesh(
      createBeveledBoxGeometry(w, glazeH, d, { cornerRadius: 0.014, bevelSize: 0.002 }),
      glassMat,
    );
    glaze.position.y = curY + glazeH * 0.5;
    assembly.add(glaze);

    // Illuminated interior architectural core band
    const core = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.68, glazeH * 0.55, d * 0.68),
      warmCoreMat,
    );
    core.position.y = curY + glazeH * 0.45;
    assembly.add(core);
    glowCoreMeshes.push(core);

    // Vertical bronze curtain-wall mullions along all 4 facades
    const mullionsPerSide = Math.max(4, Math.round(w * 6));
    const mullionGeom = new THREE.BoxGeometry(0.012, glazeH, 0.014);
    for (let m = 0; m < mullionsPerSide; m++) {
      const offset = -w * 0.44 + (m / (mullionsPerSide - 1)) * (w * 0.88);
      for (const sz of [-1, 1]) {
        const mf = new THREE.Mesh(mullionGeom, bronzeMat);
        mf.position.set(offset, curY + glazeH * 0.5, sz * (d * 0.5 + 0.004));
        assembly.add(mf);
      }
      for (const sx of [-1, 1]) {
        const ms = new THREE.Mesh(mullionGeom, bronzeMat);
        ms.rotation.y = Math.PI / 2;
        ms.position.set(sx * (w * 0.5 + 0.004), curY + glazeH * 0.5, offset);
        assembly.add(ms);
      }
    }

    curY += floorH;
  }

  // 3. Illuminated Penthouse Crown & Communication Spire
  const topW = tiers[tiers.length - 1].w;
  const crown = new THREE.Mesh(
    createRoundedSlabGeometry(topW * 0.82, 0.068, topW * 0.82, { cornerRadius: 0.016, bevelSize: 0.005 }),
    darkSlateMat,
  );
  crown.position.y = curY + 0.034;
  assembly.add(crown);

  const crownHalo = new THREE.Mesh(
    createRoundedSlabGeometry(topW * 0.86, 0.014, topW * 0.86, { cornerRadius: 0.016, bevelSize: 0.002 }),
    warmCoreMat,
  );
  crownHalo.position.y = curY + 0.072;
  assembly.add(crownHalo);

  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.018, 0.34, 16), bronzeMat);
  spire.position.y = curY + 0.24;
  assembly.add(spire);

  const { root, bounds } = normalizeAssetGroup(assembly, {
    scaleToFit: false,
  });
  root.name = 'openassets-3d:procedural-glass-tower';

  return {
    id: 'procedural-glass-tower',
    group: root,
    params,
    bounds,
    update(time: number, progress: number) {
      const p = clamp(progress, 0, 1);
      root.rotation.y = -0.45 + easeInOutCubic(p) * Math.PI * 0.65;
      warmCoreMat.emissiveIntensity = 1.05 + 0.5 * (0.5 + 0.5 * Math.sin(time * 1.6 + p * Math.PI * 2));
      glowCoreMeshes.forEach((m, idx) => {
        const wave = 0.85 + 0.15 * Math.sin(p * Math.PI * 4 - idx * 0.45);
        m.scale.set(1, wave, 1);
      });
    },
    dispose() {
      disposeObject3D(root);
    },
  };
}

export const proceduralGlassTowerFactory: SceneAssetFactory<ProceduralGlassTowerParams> = {
  id: 'procedural-glass-tower',
  defaultParams,
  create: createProceduralGlassTower,
};

export default proceduralGlassTowerFactory;
