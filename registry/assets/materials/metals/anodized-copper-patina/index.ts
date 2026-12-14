import * as THREE from 'three';
import {
  PBRMaterials,
  clamp,
  createBeveledBoxGeometry,
  createChamferedCylinderGeometry,
  createRoundedSlabGeometry,
  disposeObject3D,
  easeInOutCubic,
  fbm2D,
  normalizeAssetGroup,
  smoothstep,
  valueNoise2D,
  type SceneAssetFactory,
  type SceneAssetInstance,
} from '../../../../../src/core/index.js';

export interface AnodizedCopperPatinaParams extends Record<string, unknown> {
  oxidationSeed: number;
  patinaCoverage: number;
  spinSpeed: number;
}

export const defaultParams: AnodizedCopperPatinaParams = {
  oxidationSeed: 618,
  patinaCoverage: 0.48,
  spinSpeed: 1.0,
};

function createCopperPatinaMaps(seed: number, coverage: number): {
  map: THREE.DataTexture;
  metalnessMap: THREE.DataTexture;
  roughnessMap: THREE.DataTexture;
  bumpMap: THREE.DataTexture;
} {
  const size = 256;
  const col = new Uint8Array(size * size * 4);
  const metal = new Uint8Array(size * size * 4);
  const rough = new Uint8Array(size * size * 4);
  const bump = new Uint8Array(size * size * 4);

  const copperRgb: [number, number, number] = [212, 128, 84];
  const bronzeEdgeRgb: [number, number, number] = [104, 62, 42];
  const patinaRgb: [number, number, number] = [74, 168, 152];
  const brightPatinaRgb: [number, number, number] = [122, 204, 186];

  const threshold = 1 - clamp(coverage, 0.08, 0.92);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      // Seamless periodic torus projection eliminates rectangular UV cross cuts
      const au = (x / size) * Math.PI * 2;
      const av = (y / size) * Math.PI * 2;
      const px = Math.cos(au) * 1.45 + Math.sin(av) * 0.5 + 3.5;
      const py = Math.sin(au) * 1.45 + Math.cos(av) * 1.45 + 3.5;
      const warp = fbm2D(px, py, 3, seed);
      const maskNoise = fbm2D(px * 1.15 + warp * 0.85, py * 1.15 + warp * 0.85, 5, seed + 23);
      const micro = valueNoise2D(Math.cos(au) * 9 + 12, Math.sin(av) * 9 + 12, seed + 89);

      const ox = smoothstep(threshold - 0.09, threshold + 0.09, maskNoise);
      // Dark bronze tarnish halo right along oxidation boundary
      const tarnishBand = Math.sin(ox * Math.PI);

      let r = copperRgb[0] * (1 - ox) + (patinaRgb[0] * 0.72 + brightPatinaRgb[0] * 0.28 * micro) * ox;
      let g = copperRgb[1] * (1 - ox) + (patinaRgb[1] * 0.72 + brightPatinaRgb[1] * 0.28 * micro) * ox;
      let b = copperRgb[2] * (1 - ox) + (patinaRgb[2] * 0.72 + brightPatinaRgb[2] * 0.28 * micro) * ox;

      r = r * (1 - tarnishBand * 0.42) + bronzeEdgeRgb[0] * (tarnishBand * 0.42);
      g = g * (1 - tarnishBand * 0.42) + bronzeEdgeRgb[1] * (tarnishBand * 0.42);
      b = b * (1 - tarnishBand * 0.42) + bronzeEdgeRgb[2] * (tarnishBand * 0.42);

      const idx = (y * size + x) * 4;
      col[idx] = Math.round(clamp(r, 0, 255));
      col[idx + 1] = Math.round(clamp(g, 0, 255));
      col[idx + 2] = Math.round(clamp(b, 0, 255));
      col[idx + 3] = 255;

      // Bare copper is highly metallic (0.96); mineral verdigris patina is dielectric (0.06)
      const mVal = Math.round(clamp(0.96 * (1 - ox) + 0.06 * ox, 0, 1) * 255);
      metal[idx] = mVal;
      metal[idx + 1] = mVal;
      metal[idx + 2] = mVal;
      metal[idx + 3] = 255;

      // Bare copper is sleek (0.20); chalky patina is matte (0.86)
      const rVal = Math.round(clamp(0.20 * (1 - ox) + (0.82 + micro * 0.12) * ox, 0.08, 0.96) * 255);
      rough[idx] = rVal;
      rough[idx + 1] = rVal;
      rough[idx + 2] = rVal;
      rough[idx + 3] = 255;

      const bVal = Math.round(clamp(0.28 + ox * 0.55 + micro * 0.17, 0, 1) * 255);
      bump[idx] = bVal;
      bump[idx + 1] = bVal;
      bump[idx + 2] = bVal;
      bump[idx + 3] = 255;
    }
  }

  const map = new THREE.DataTexture(col, size, size, THREE.RGBAFormat);
  map.colorSpace = THREE.SRGBColorSpace;
  const metalnessMap = new THREE.DataTexture(metal, size, size, THREE.RGBAFormat);
  const roughnessMap = new THREE.DataTexture(rough, size, size, THREE.RGBAFormat);
  const bumpMap = new THREE.DataTexture(bump, size, size, THREE.RGBAFormat);
  for (const t of [map, metalnessMap, roughnessMap, bumpMap]) {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(1, 1);
    t.needsUpdate = true;
  }
  return { map, metalnessMap, roughnessMap, bumpMap };
}

export function createAnodizedCopperPatina(
  inputParams: Partial<AnodizedCopperPatinaParams> = {},
): SceneAssetInstance<AnodizedCopperPatinaParams> {
  const params: AnodizedCopperPatinaParams = { ...defaultParams, ...inputParams };
  const seed = Math.round(typeof params.oxidationSeed === 'number' ? params.oxidationSeed : 618);
  const coverage = clamp(typeof params.patinaCoverage === 'number' ? params.patinaCoverage : 0.48, 0.1, 0.9);

  const assembly = new THREE.Group();
  assembly.name = 'anodized-copper-patina-assembly';

  const patinaMaps = createCopperPatinaMaps(seed, coverage);
  const patinaMat = new THREE.MeshPhysicalMaterial({
    map: patinaMaps.map,
    metalnessMap: patinaMaps.metalnessMap,
    roughnessMap: patinaMaps.roughnessMap,
    bumpMap: patinaMaps.bumpMap,
    bumpScale: 0.0055,
    metalness: 1.0,
    roughness: 1.0,
    envMapIntensity: 1.35,
  });

  const rawCopperMat = PBRMaterials.copperHeatsink('#d68454');
  const slateMat = PBRMaterials.matteChassisMetal('#141821', 0.38);

  // 1. Foundry Calibration Base Plate resting on y = 0
  const baseH = 0.05;
  const base = new THREE.Mesh(
    createRoundedSlabGeometry(0.76, baseH, 0.72, { cornerRadius: 0.05, bevelSize: 0.01 }),
    slateMat,
  );
  base.position.y = baseH * 0.5;
  assembly.add(base);

  // 2. Oxidized Copper Patina Shader Orb on Machined Raw Copper Pedestal (ZERO ring clipping!)
  const pedestal = new THREE.Mesh(
    createChamferedCylinderGeometry(0.105, 0.138, 0.064, { bevel: 0.009, radialSegments: 48 }),
    rawCopperMat,
  );
  pedestal.position.set(0, baseH + 0.032, -0.05);
  assembly.add(pedestal);

  const heroGroup = new THREE.Group();
  heroGroup.position.set(0, baseH + 0.305, -0.05);
  assembly.add(heroGroup);

  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.205, 64, 48), patinaMat);
  heroGroup.add(orb);

  // Sculpted raw-copper machined meridian rib floating cleanly clear of pedestal
  const ribRing = new THREE.Mesh(new THREE.TorusGeometry(0.244, 0.014, 18, 64), rawCopperMat);
  ribRing.rotation.set(0.26, 0.3, 0);
  heroGroup.add(ribRing);

  // 3. Stepped Architectural Copper Ingot Swatches (Raw Polish Left vs Oxidized Verdigris Right)
  const ingotL = new THREE.Mesh(
    createBeveledBoxGeometry(0.25, 0.044, 0.13, { cornerRadius: 0.012, bevelSize: 0.006 }),
    rawCopperMat,
  );
  ingotL.position.set(-0.145, baseH + 0.024, 0.215);
  assembly.add(ingotL);

  const ingotR = new THREE.Mesh(
    createBeveledBoxGeometry(0.25, 0.044, 0.13, { cornerRadius: 0.012, bevelSize: 0.006 }),
    patinaMat,
  );
  ingotR.position.set(0.145, baseH + 0.024, 0.215);
  assembly.add(ingotR);

  const { root, bounds } = normalizeAssetGroup(assembly, {
    targetMaxExtent: 1.0,
    scaleToFit: true,
  });
  root.name = 'openassets-3d:anodized-copper-patina';

  return {
    id: 'anodized-copper-patina',
    group: root,
    params,
    bounds,
    update(_time: number, progress: number) {
      const p = clamp(progress, 0, 1);
      const spd = typeof params.spinSpeed === 'number' ? params.spinSpeed : 1.0;
      const eased = easeInOutCubic(p);
      heroGroup.rotation.y = eased * Math.PI * 2 * spd;
      ribRing.rotation.z = eased * Math.PI * 2 * spd;
    },
    dispose() {
      disposeObject3D(root);
    },
  };
}

export const anodizedCopperPatinaFactory: SceneAssetFactory<AnodizedCopperPatinaParams> = {
  id: 'anodized-copper-patina',
  defaultParams,
  create: createAnodizedCopperPatina,
};

export default anodizedCopperPatinaFactory;
