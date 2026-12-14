import * as THREE from 'three';
import {
  PBRMaterials,
  clamp,
  createBeveledBoxGeometry,
  createChamferedCylinderGeometry,
  createRoundedSlabGeometry,
  createStoneTextures,
  disposeObject3D,
  easeInOutCubic,
  fbm2D,
  normalizeAssetGroup,
  valueNoise2D,
  type SceneAssetFactory,
  type SceneAssetInstance,
} from '../../../../../src/core/index.js';

export interface ArchitecturalTravertineConcreteParams extends Record<string, unknown> {
  stoneSeed: number;
  brassInlayColor: string;
  spinSpeed: number;
}

export const defaultParams: ArchitecturalTravertineConcreteParams = {
  stoneSeed: 904,
  brassInlayColor: '#c9a15a',
  spinSpeed: 1.0,
};

function createMicroCementMaps(seed: number): {
  map: THREE.DataTexture;
  roughnessMap: THREE.DataTexture;
  bumpMap: THREE.DataTexture;
} {
  const size = 256;
  const col = new Uint8Array(size * size * 4);
  const rough = new Uint8Array(size * size * 4);
  const bump = new Uint8Array(size * size * 4);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      // Seamless periodic torus projection eliminates all UV cross seams
      const au = (x / size) * Math.PI * 2;
      const av = (y / size) * Math.PI * 2;
      const px = Math.cos(au) * 1.6 + Math.sin(av) * 0.55 + 4.0;
      const py = Math.sin(au) * 1.6 + Math.cos(av) * 1.6 + 4.0;
      const cloud = fbm2D(px, py, 4, seed);
      const pit = valueNoise2D(Math.cos(au) * 10 + 15, Math.sin(av) * 10 + 15, seed + 29);
      const pore = pit < 0.16 ? -0.22 : 0;
      const tone = clamp(0.48 + (cloud - 0.5) * 0.24 + pore * 0.18, 0.22, 0.78);
      const base = Math.round(tone * 205);

      const idx = (y * size + x) * 4;
      col[idx] = base;
      col[idx + 1] = Math.round(base * 0.99);
      col[idx + 2] = Math.round(base * 0.96);
      col[idx + 3] = 255;

      const rVal = Math.round(clamp(0.74 + (1 - cloud) * 0.18 + (pore < 0 ? 0.14 : 0), 0.55, 0.96) * 255);
      rough[idx] = rVal;
      rough[idx + 1] = rVal;
      rough[idx + 2] = rVal;
      rough[idx + 3] = 255;

      const bVal = Math.round(clamp(cloud * 0.75 + (pore < 0 ? 0.05 : 0.25), 0, 1) * 255);
      bump[idx] = bVal;
      bump[idx + 1] = bVal;
      bump[idx + 2] = bVal;
      bump[idx + 3] = 255;
    }
  }

  const map = new THREE.DataTexture(col, size, size, THREE.RGBAFormat);
  map.colorSpace = THREE.SRGBColorSpace;
  const roughnessMap = new THREE.DataTexture(rough, size, size, THREE.RGBAFormat);
  const bumpMap = new THREE.DataTexture(bump, size, size, THREE.RGBAFormat);
  for (const t of [map, roughnessMap, bumpMap]) {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(1, 1);
    t.needsUpdate = true;
  }
  return { map, roughnessMap, bumpMap };
}

export function createArchitecturalTravertineConcrete(
  inputParams: Partial<ArchitecturalTravertineConcreteParams> = {},
): SceneAssetInstance<ArchitecturalTravertineConcreteParams> {
  const params: ArchitecturalTravertineConcreteParams = { ...defaultParams, ...inputParams };
  const seed = Math.round(typeof params.stoneSeed === 'number' ? params.stoneSeed : defaultParams.stoneSeed);

  const assembly = new THREE.Group();
  assembly.name = 'architectural-travertine-concrete-assembly';

  const travTex = createStoneTextures({
    size: 256,
    seed,
    baseColor: [212, 196, 174],
    veinColor: [132, 114, 94],
    repeat: [1, 1],
  });
  const travertineMat = new THREE.MeshPhysicalMaterial({
    map: travTex.map,
    roughnessMap: travTex.roughnessMap,
    bumpMap: travTex.bumpMap,
    bumpScale: 0.006,
    metalness: 0.02,
    roughness: 0.92,
    clearcoat: 0.08,
    clearcoatRoughness: 0.48,
    envMapIntensity: 0.95,
  });

  const cementTex = createMicroCementMaps(seed + 77);
  const concreteMat = new THREE.MeshPhysicalMaterial({
    map: cementTex.map,
    roughnessMap: cementTex.roughnessMap,
    bumpMap: cementTex.bumpMap,
    bumpScale: 0.0055,
    metalness: 0.03,
    roughness: 0.96,
    envMapIntensity: 0.85,
  });

  const brassMat = PBRMaterials.copperHeatsink(params.brassInlayColor);
  const slateMat = PBRMaterials.matteChassisMetal('#181c24', 0.42);

  // 1. Minimalist Museum Display Tray resting on y = 0
  const baseH = 0.05;
  const base = new THREE.Mesh(
    createRoundedSlabGeometry(0.86, baseH, 0.74, { cornerRadius: 0.04, bevelSize: 0.009 }),
    slateMat,
  );
  base.position.y = baseH * 0.5;
  assembly.add(base);

  // 2. Sculpted Split Architectural Shader Ball (Roman Travertine + Board-Formed Micro-Cement)
  const plinth = new THREE.Mesh(
    createChamferedCylinderGeometry(0.125, 0.155, 0.09, { bevel: 0.01, radialSegments: 48 }),
    concreteMat,
  );
  plinth.position.set(0, baseH + 0.045, -0.05);
  assembly.add(plinth);

  const orbGroup = new THREE.Group();
  orbGroup.position.set(0, baseH + 0.295, -0.05);
  assembly.add(orbGroup);

  const upperTrav = new THREE.Mesh(
    new THREE.SphereGeometry(0.195, 56, 28, 0, Math.PI * 2, 0, Math.PI * 0.49),
    travertineMat,
  );
  orbGroup.add(upperTrav);

  const lowerConc = new THREE.Mesh(
    new THREE.SphereGeometry(0.195, 56, 28, 0, Math.PI * 2, Math.PI * 0.51, Math.PI * 0.49),
    concreteMat,
  );
  orbGroup.add(lowerConc);

  // Recessed brushed-brass architectural reveal seam between stone hemispheres
  const seam = new THREE.Mesh(new THREE.TorusGeometry(0.195, 0.01, 14, 64), brassMat);
  seam.rotation.x = Math.PI / 2;
  orbGroup.add(seam);

  // Flanking carved architectural monolith slabs with clean 5cm air clearance from center sphere
  const monolithL = new THREE.Mesh(
    createBeveledBoxGeometry(0.12, 0.34, 0.11, { cornerRadius: 0.01, bevelSize: 0.005 }),
    travertineMat,
  );
  monolithL.position.set(-0.315, baseH + 0.17, -0.07);
  assembly.add(monolithL);

  const monolithR = new THREE.Mesh(
    createBeveledBoxGeometry(0.12, 0.28, 0.11, { cornerRadius: 0.01, bevelSize: 0.005 }),
    concreteMat,
  );
  monolithR.position.set(0.315, baseH + 0.14, -0.07);
  assembly.add(monolithR);

  // 3. Front Flat Architectural Sample Slabs with Brass Inlay Reveal
  const slabL = new THREE.Mesh(
    createBeveledBoxGeometry(0.26, 0.036, 0.14, { cornerRadius: 0.012, bevelSize: 0.005 }),
    travertineMat,
  );
  slabL.position.set(-0.15, baseH + 0.018, 0.21);
  assembly.add(slabL);

  const slabR = new THREE.Mesh(
    createBeveledBoxGeometry(0.26, 0.036, 0.14, { cornerRadius: 0.012, bevelSize: 0.005 }),
    concreteMat,
  );
  slabR.position.set(0.15, baseH + 0.018, 0.21);
  assembly.add(slabR);

  const brassDivider = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.038, 0.145), brassMat);
  brassDivider.position.set(0, baseH + 0.019, 0.21);
  assembly.add(brassDivider);

  const { root, bounds } = normalizeAssetGroup(assembly, {
    targetMaxExtent: 1.0,
    scaleToFit: true,
  });
  root.name = 'openassets-3d:architectural-travertine-concrete';

  return {
    id: 'architectural-travertine-concrete',
    group: root,
    params,
    bounds,
    update(_time: number, progress: number) {
      const p = clamp(progress, 0, 1);
      const spd = typeof params.spinSpeed === 'number' ? params.spinSpeed : 1.0;
      orbGroup.rotation.y = easeInOutCubic(p) * Math.PI * 2 * spd;
    },
    dispose() {
      disposeObject3D(root);
    },
  };
}

export const architecturalTravertineConcreteFactory: SceneAssetFactory<ArchitecturalTravertineConcreteParams> = {
  id: 'architectural-travertine-concrete',
  defaultParams,
  create: createArchitecturalTravertineConcrete,
};

export default architecturalTravertineConcreteFactory;
